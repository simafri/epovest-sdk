"""The transport, under a stubbed httpx transport: what goes on the wire, and what comes back from
a refusal.

Nothing here reaches the network. Every case is a shape the API really answers with, described in
``docs/openapi.yaml``.
"""

from __future__ import annotations

import asyncio
import json

import httpx
import pytest

from epovest import (
    VERSION,
    AsyncEpovest,
    Epovest,
    EpovestConnectionError,
    EpovestError,
)


def stub(*answers):
    """A transport that answers in order, and records what it was asked."""
    calls: list[httpx.Request] = []
    queue = list(answers)

    def handle(request: httpx.Request) -> httpx.Response:
        calls.append(request)
        if not queue:
            raise AssertionError(f"Unexpected call to {request.url}")
        answer = queue.pop(0)
        if isinstance(answer, Exception):
            raise answer

        return answer

    return httpx.MockTransport(handle), calls


def ok(body, status: int = 200, headers: dict[str, str] | None = None) -> httpx.Response:
    return httpx.Response(status, json=body, headers=headers)


def client(transport, **options) -> Epovest:
    return Epovest(
        "epo_test",
        max_retries=options.pop("max_retries", 0),
        http_client=httpx.Client(transport=transport),
        **options,
    )


def test_carries_the_key_the_accept_header_and_a_named_user_agent():
    transport, calls = stub(ok({"trackers": []}))

    assert client(transport).list_trackers() == {"trackers": []}

    request = calls[0]
    assert str(request.url) == "https://api.epovest.com/v1/trackers"
    assert request.method == "GET"
    assert request.headers["Authorization"] == "Bearer epo_test"
    assert request.headers["Accept"] == "application/json"
    assert request.headers["User-Agent"] == f"epovest-python/{VERSION}"


def test_writes_the_query_string_and_leaves_out_what_was_not_set():
    transport, calls = stub(ok({"sources": [], "pagination": {"page": 1, "pages": 1}}))

    client(transport).list_sources(domain="wikipedia.org", sort="aa_claude", page=2)

    assert str(calls[0].url) == (
        "https://api.epovest.com/v1/sources?domain=wikipedia.org&sort=aa_claude&page=2"
    )


def test_sends_a_json_body():
    transport, calls = stub(ok({"tracker": {"id": "x"}}, 201))

    client(transport).create_tracker(
        body={
            "title": "Market watch",
            "prompts": ["Which GEO tracking solution should I choose?"],
            "engines": ["chatgpt"],
            "frequency": "weekly",
            "resolution": "hd",
        }
    )

    assert calls[0].method == "POST"
    assert json.loads(calls[0].content)["title"] == "Market watch"


def test_escapes_the_path_parameters_it_is_given():
    transport, calls = stub(ok({"surface": {}}))

    client(transport).restore_surface_check("01980000-0000-7000-8000-000000000000", "a b/c")

    assert str(calls[0].url) == (
        "https://api.epovest.com/v1/surfaces/01980000-0000-7000-8000-000000000000"
        "/checks/a%20b%2Fc/restore"
    )


def test_a_refusal_raises_the_slug_the_status_and_the_whole_envelope():
    transport, _ = stub(
        ok(
            {
                "error": "insufficient_credits",
                "message": "The wallet does not cover a survey.",
                "cost_per_survey_minor": 1200,
                "available_minor": 300,
                "top_up_url": "https://app.epovest.com/credits",
            },
            402,
        )
    )

    with pytest.raises(EpovestError) as raised:
        client(transport).start_tracker("01980000-0000-7000-8000-000000000000")

    error = raised.value
    assert error.status == 402
    assert error.code == "insufficient_credits"
    assert error.body["top_up_url"] == "https://app.epovest.com/credits"
    assert error.body["available_minor"] == 300


def test_an_answer_without_an_envelope_still_names_its_status():
    transport, _ = stub(httpx.Response(502, text="<html>gateway</html>"))

    with pytest.raises(EpovestError) as raised:
        client(transport).list_trackers()

    assert raised.value.status == 502
    assert raised.value.code == "http_error"


def test_a_rate_limit_is_waited_out_and_sent_again_whatever_the_verb():
    transport, calls = stub(
        ok({"error": "rate_limited", "message": "Budget exhausted."}, 429, {"Retry-After": "0"}),
        ok({"quest": {"id": "q"}}, 201),
    )

    answer = client(transport, max_retries=2).create_quest(
        body={"project_id": "01980000-0000-7000-8000-000000000000", "title": "List us"}
    )

    assert answer == {"quest": {"id": "q"}}
    assert len(calls) == 2


def test_a_read_that_breaks_on_the_way_is_sent_again():
    transport, calls = stub(
        ok({"error": "service_unavailable", "message": "Retry later."}, 503, {"Retry-After": "0"}),
        ok({"available_minor": 0}),
    )

    client(transport, max_retries=2).get_credits()

    assert len(calls) == 2


def test_a_write_that_broke_on_the_way_is_not_sent_again_on_its_own():
    transport, calls = stub(
        ok({"error": "service_unavailable", "message": "Retry later."}, 503, {"Retry-After": "0"}),
    )

    with pytest.raises(EpovestError) as raised:
        client(transport, max_retries=2).topup_credits(body={"amount_minor": 5000})

    assert raised.value.status == 503
    assert len(calls) == 1, "a top-up that may have landed is not replayed by the SDK"


def test_a_request_that_never_reached_epovest_says_so():
    transport, _ = stub(httpx.ConnectError("socket hang up"))

    with pytest.raises(EpovestConnectionError):
        client(transport).list_trackers()


def test_paginate_stops_on_the_last_page_which_a_clamped_page_number_never_would():
    def page(number: int, pages: int) -> httpx.Response:
        return ok(
            {
                "sources": [{"domain": f"{number}.example"}],
                "pagination": {"page": number, "per_page": 1, "total": pages, "pages": pages},
            }
        )

    # Troisieme reponse : l'API CLAMPE, elle rend la derniere page a l'infini.
    transport, calls = stub(page(1, 2), page(2, 2), page(2, 2))
    epovest = client(transport)

    seen = [
        answer["sources"][0]["domain"]
        for answer in epovest.paginate(lambda number: epovest.list_sources(page=number))
    ]

    assert seen == ["1.example", "2.example"]
    assert len(calls) == 2


def test_an_api_key_is_required_and_a_missing_one_says_where_to_get_it():
    with pytest.raises(ValueError, match="API key"):
        Epovest("")


def test_the_asynchronous_client_speaks_the_same_api():
    transport, calls = stub(ok({"trackers": []}))

    async def run():
        async with AsyncEpovest(
            "epo_test", max_retries=0, http_client=httpx.AsyncClient(transport=transport)
        ) as epovest:
            return await epovest.list_trackers()

    assert asyncio.run(run()) == {"trackers": []}
    assert calls[0].headers["Authorization"] == "Bearer epo_test"


def test_the_asynchronous_client_paginates_the_same_way():
    def page(number: int, pages: int) -> httpx.Response:
        return ok(
            {
                "sources": [],
                "pagination": {"page": number, "per_page": 1, "total": pages, "pages": pages},
            }
        )

    transport, calls = stub(page(1, 2), page(2, 2), page(2, 2))

    async def run():
        epovest = AsyncEpovest(
            "epo_test", max_retries=0, http_client=httpx.AsyncClient(transport=transport)
        )
        pages = [
            answer
            async for answer in epovest.paginate(lambda number: epovest.list_sources(page=number))
        ]
        await epovest.aclose()

        return pages

    assert len(asyncio.run(run())) == 2
    assert len(calls) == 2


def test_a_successful_answer_that_is_not_json_is_an_error_never_data():
    transport, _ = stub(httpx.Response(200, text="<html>Sign in to the Wi-Fi</html>"))

    with pytest.raises(EpovestError) as raised:
        client(transport).list_trackers()

    assert raised.value.status == 200
    assert raised.value.code == "invalid_response"


def test_a_header_of_the_caller_replaces_the_default_one_whatever_its_case_and_never_the_key():
    transport, calls = stub(ok({"trackers": []}))

    client(
        transport, headers={"user-agent": "acme/1", "authorization": "Bearer other"}
    ).list_trackers()

    assert calls[0].headers.get_list("User-Agent") == ["acme/1"]
    assert calls[0].headers.get_list("Authorization") == ["Bearer epo_test"]


@pytest.mark.parametrize("value", ["", "  ", ".", "..", None])
def test_an_id_that_would_change_the_route_is_refused_before_anything_leaves(value):
    transport, calls = stub()

    with pytest.raises(ValueError, match="`id` takes an id"):
        client(transport).get_tracker(value)

    assert calls == []


def test_a_wait_of_hours_is_handed_back_at_once_with_what_the_api_asked():
    transport, calls = stub(
        ok({"error": "rate_limited", "message": "Later."}, 429, {"Retry-After": "43200"})
    )

    with pytest.raises(EpovestError) as raised:
        client(transport, max_retries=2).contact_support(body={"message": "Hello"})

    assert raised.value.retry_after == 43200
    assert len(calls) == 1


def test_a_redirect_is_an_error_even_on_a_client_that_follows_them():
    transport, calls = stub(httpx.Response(301, headers={"Location": "https://elsewhere.example/"}))
    epovest = Epovest(
        "epo_test", http_client=httpx.Client(transport=transport, follow_redirects=True)
    )

    with pytest.raises(EpovestError, match="redirect to https://elsewhere.example/") as raised:
        epovest.create_tracker(body={"title": "x"})

    assert raised.value.status == 301
    assert len(calls) == 1


def test_a_write_without_an_answer_says_it_may_have_landed():
    transport, calls = stub(httpx.ReadTimeout("silence"))

    with pytest.raises(EpovestConnectionError, match="may have landed"):
        client(transport, max_retries=2).topup_credits(body={"amount_minor": 5000})

    assert len(calls) == 1
