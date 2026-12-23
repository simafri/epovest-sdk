"""The transport of the SDK: one place that knows about the API key, the base URL, the JSON
envelopes and the refusals.

Everything above it is generated from ``docs/openapi.yaml`` (see ``_operations.py``), so this
module is the only hand-written runtime code: it is where a behaviour is decided, and the
generated layer never argues with it. The synchronous and the asynchronous clients share every
decision, because they are the same decisions: the pure helpers below are what both call.
"""

from __future__ import annotations

import time
from collections.abc import AsyncIterator, Awaitable, Callable, Iterator, Mapping
from typing import Any, Self, TypeVar
from urllib.parse import quote

import anyio
import httpx

__all__ = [
    "DEFAULT_BASE_URL",
    "DEFAULT_TIMEOUT",
    "VERSION",
    "AsyncEpovestClient",
    "EpovestClient",
    "EpovestConnectionError",
    "EpovestError",
]

#: The version this client announces in its ``User-Agent``. Kept level with pyproject.toml by a test.
VERSION = "1.1.0"

#: The canonical base URL of the REST API v1.
DEFAULT_BASE_URL = "https://api.epovest.com/v1"

#: Seconds each phase of a request may stay silent before it is abandoned: connecting, sending, and
#: every wait between two pieces of the answer.
DEFAULT_TIMEOUT = 30.0

#: The longest ``Retry-After`` the client waits out on its own. The per-minute budget of the API
#: always fits in it; a daily one, such as the support channel, asks for hours, and a program frozen
#: for hours is not an answer: the refusal comes back at once, with ``retry_after`` on it.
_MAX_RETRY_AFTER = 60.0

_RETRYABLE_STATUSES = frozenset({429, 500, 502, 503, 504})

T = TypeVar("T")


class EpovestError(Exception):
    """A refusal of the API, carrying the envelope it answers with.

    ``code`` is the slug (``insufficient_credits``, ``not_editable``, ``duplicate``...): branch on
    it rather than on the message, which is written for a person. It is ``http_error`` when the
    answer carried no envelope, and ``invalid_response`` when a successful answer was not the JSON
    the API speaks, as a proxy standing in between would send. The fields an envelope adds next
    to the two of the envelope stay readable in ``body``, such as ``top_up_url`` on a ``402``,
    ``keyword_cap`` on a ``409 keyword_cap_reached`` or ``violations`` on a
    ``422 validation_failed``.
    """

    def __init__(
        self,
        status: int,
        code: str,
        message: str,
        body: Mapping[str, Any] | None = None,
        retry_after: float | None = None,
    ) -> None:
        super().__init__(message)
        self.status = status
        self.code = code
        self.message = message
        self.body: Mapping[str, Any] = body or {}
        self.retry_after = retry_after

    def __repr__(self) -> str:
        return f"EpovestError(status={self.status}, code={self.code!r}, message={self.message!r})"


class EpovestConnectionError(Exception):
    """A request that got no whole answer from the API.

    It may never have arrived, and it may have landed: read before you send a write again.
    """


#: Ce que httpx accepte en `params`. On n'y met que des `str`, mais la liste est INVARIANTE : la
#: déclarer plus étroite ferait refuser l'appel, alors que la valeur est bien de ce type-là.
QueryPairs = list[tuple[str, "str | int | float | bool | None"]]


def _clean_query(query: Mapping[str, Any] | None) -> QueryPairs:
    """The query string: what was not set is left out, and a list is repeated."""
    if not query:
        return []

    pairs: QueryPairs = []
    for key, value in query.items():
        if value is None:
            continue
        values = value if isinstance(value, (list, tuple)) else [value]
        for one in values:
            pairs.append((key, "true" if one is True else "false" if one is False else str(one)))

    return pairs


def _headers(api_key: str, extra: Mapping[str, str] | None) -> httpx.Headers:
    """The headers of every request, the later ones winning.

    ``httpx.Headers`` compares names the way HTTP does: a ``user-agent`` of the caller REPLACES the
    default ``User-Agent``, where a dict would send the two side by side.
    """
    headers = httpx.Headers({"User-Agent": f"epovest-python/{VERSION}"})
    headers.update(dict(extra) if extra else {})
    headers.update({"Authorization": f"Bearer {api_key}", "Accept": "application/json"})

    return headers


def segment(name: str, value: str) -> str:
    """One value of a path, escaped so that it stays inside its own segment.

    An empty id, and the two names a URL reads as "here" and "above", are refused before anything
    leaves: ``/trackers/`` is another route than ``/trackers/{id}``, and it would answer in its
    place.
    """
    text = "" if value is None else str(value)
    if not text.strip() or text in (".", ".."):
        raise ValueError(f"The path parameter `{name}` takes an id, and got {value!r}.")

    return quote(text, safe="")


def _decode(response: httpx.Response) -> Any:
    """The body of a successful answer: nothing on an empty one, and JSON on the rest."""
    if not response.content.strip():
        return None
    try:
        return response.json()
    except ValueError as cause:
        raise EpovestError(
            response.status_code,
            "invalid_response",
            f"{response.request.method} {response.request.url.path} answered"
            f" {response.status_code} with something other than JSON.",
        ) from cause


def _redirect(response: httpx.Response) -> str:
    location = response.headers.get("Location")

    return "" if location is None else f", a redirect to {location}"


def _refusal(response: httpx.Response) -> EpovestError:
    try:
        decoded = response.json()
    except ValueError:
        decoded = None
    body = decoded if isinstance(decoded, dict) else {}

    code = body.get("error") if isinstance(body.get("error"), str) else "http_error"
    message = (
        body["message"]
        if isinstance(body.get("message"), str)
        else f"{response.request.method} {response.request.url.path} answered"
        f" {response.status_code}{_redirect(response)}."
    )

    header = response.headers.get("Retry-After")
    retry_after = float(header) if header and header.isascii() and header.isdigit() else None

    return EpovestError(response.status_code, str(code), message, body, retry_after)


def _no_answer(method: str, path: str) -> EpovestConnectionError:
    landed = "" if method == "GET" else ", and it may have landed: read before you send it again"

    return EpovestConnectionError(f"{method} {path} got no whole answer from Epovest{landed}.")


def _worth_retrying(error: EpovestError, method: str, attempt: int, max_retries: int) -> bool:
    """A ``429`` is sent again whatever the verb, since the budget refuses the call before it runs.
    A ``5xx`` is sent again on reads alone: a write may well have landed before the answer went
    missing, and sending it again would be deciding for the caller that it did not.
    """
    if attempt >= max_retries or error.status not in _RETRYABLE_STATUSES:
        return False
    if (error.retry_after or 0) > _MAX_RETRY_AFTER:
        return False

    return error.status == 429 or method == "GET"


def _backoff(attempt: int) -> float:
    return min(8.0, 0.5 * 2**attempt)


def _validated(api_key: str) -> str:
    if not isinstance(api_key, str) or not api_key.strip():
        raise ValueError(
            "An Epovest API key is required: create one in the app, at /account/api-keys."
        )

    return api_key.strip()


class EpovestClient:
    """The synchronous transport. :class:`Epovest` adds one method per operation on top of it."""

    def __init__(
        self,
        api_key: str,
        *,
        base_url: str = DEFAULT_BASE_URL,
        timeout: float = DEFAULT_TIMEOUT,
        max_retries: int = 2,
        headers: Mapping[str, str] | None = None,
        http_client: httpx.Client | None = None,
    ) -> None:
        self._api_key = _validated(api_key)
        self._base_url = base_url.rstrip("/")
        self._max_retries = max(0, max_retries)
        self._headers = _headers(self._api_key, headers)
        self._owns_client = http_client is None
        self._http = http_client or httpx.Client(timeout=timeout)

    def __enter__(self) -> Self:
        return self

    def __exit__(self, *exc: object) -> None:
        self.close()

    def close(self) -> None:
        """Closes the underlying connection pool, unless it was handed in."""
        if self._owns_client:
            self._http.close()

    def paginate(self, read: Callable[[int], T]) -> Iterator[T]:
        """Walks a paginated route page by page, and stops where the API says the last page is.

        ``page`` is CLAMPED and never rejected, so asking for page 99 of 3 answers page 3: a loop
        that stops on an empty answer never stops. This one stops on
        ``pagination.page >= pagination.pages``, which is the reading the API asks for.

        .. code-block:: python

            for page in epovest.paginate(lambda page: epovest.list_sources(page=page, per_page=100)):
                for source in page["sources"]:
                    print(source["domain"])
        """
        page = 1
        while True:
            answer = read(page)
            yield answer

            pagination = answer["pagination"] if isinstance(answer, dict) else {}
            current, pages = int(pagination["page"]), int(pagination["pages"])
            if current >= pages:
                return

            page = current + 1

    def request(
        self,
        method: str,
        path: str,
        *,
        query: Mapping[str, Any] | None = None,
        body: Any = None,
    ) -> Any:
        """Sends one request and gives back its decoded body."""
        url = self._base_url + path
        params = _clean_query(query)

        for attempt in range(self._max_retries + 1):
            try:
                # A redirect is reported and never followed, whatever the client handed in does: on
                # a 301 or a 302 a POST would be replayed as a GET, and the answer of another route
                # would come back as the success of this one.
                response = self._http.request(
                    method,
                    url,
                    params=params,
                    headers=self._headers,
                    json=body,
                    follow_redirects=False,
                )
            except httpx.HTTPError as cause:
                if method == "GET" and attempt < self._max_retries:
                    time.sleep(_backoff(attempt))
                    continue
                raise _no_answer(method, path) from cause

            if response.is_success:
                return _decode(response)

            error = _refusal(response)
            if not _worth_retrying(error, method, attempt, self._max_retries):
                raise error

            time.sleep(error.retry_after if error.retry_after is not None else _backoff(attempt))

        raise AssertionError("unreachable")  # pragma: no cover


class AsyncEpovestClient:
    """The asynchronous transport. :class:`AsyncEpovest` adds one method per operation on top."""

    def __init__(
        self,
        api_key: str,
        *,
        base_url: str = DEFAULT_BASE_URL,
        timeout: float = DEFAULT_TIMEOUT,
        max_retries: int = 2,
        headers: Mapping[str, str] | None = None,
        http_client: httpx.AsyncClient | None = None,
    ) -> None:
        self._api_key = _validated(api_key)
        self._base_url = base_url.rstrip("/")
        self._max_retries = max(0, max_retries)
        self._headers = _headers(self._api_key, headers)
        self._owns_client = http_client is None
        self._http = http_client or httpx.AsyncClient(timeout=timeout)

    async def __aenter__(self) -> Self:
        return self

    async def __aexit__(self, *exc: object) -> None:
        await self.aclose()

    async def aclose(self) -> None:
        """Closes the underlying connection pool, unless it was handed in."""
        if self._owns_client:
            await self._http.aclose()

    async def paginate(self, read: Callable[[int], Awaitable[T]]) -> AsyncIterator[T]:
        """Walks a paginated route page by page, and stops where the API says the last page is.

        .. code-block:: python

            async for page in epovest.paginate(lambda page: epovest.list_sources(page=page)):
                ...
        """
        page = 1
        while True:
            answer = await read(page)
            yield answer

            pagination = answer["pagination"] if isinstance(answer, dict) else {}
            current, pages = int(pagination["page"]), int(pagination["pages"])
            if current >= pages:
                return

            page = current + 1

    async def request(
        self,
        method: str,
        path: str,
        *,
        query: Mapping[str, Any] | None = None,
        body: Any = None,
    ) -> Any:
        """Sends one request and gives back its decoded body."""
        url = self._base_url + path
        params = _clean_query(query)

        for attempt in range(self._max_retries + 1):
            try:
                response = await self._http.request(
                    method,
                    url,
                    params=params,
                    headers=self._headers,
                    json=body,
                    follow_redirects=False,
                )
            except httpx.HTTPError as cause:
                if method == "GET" and attempt < self._max_retries:
                    await anyio.sleep(_backoff(attempt))
                    continue
                raise _no_answer(method, path) from cause

            if response.is_success:
                return _decode(response)

            error = _refusal(response)
            if not _worth_retrying(error, method, attempt, self._max_retries):
                raise error

            await anyio.sleep(
                error.retry_after if error.retry_after is not None else _backoff(attempt)
            )

        raise AssertionError("unreachable")  # pragma: no cover
