"""The transport of the SDK: one place that knows about the API key, the base URL, the JSON
envelopes and the refusals.

Everything above it is generated from ``docs/openapi.yaml`` (see ``_operations.py``), so this
module is the only hand-written runtime code: it is where a behaviour is decided, and the
generated layer never argues with it. The synchronous and the asynchronous clients share every
decision, because they are the same decisions: the pure helpers below are what both call.
"""

from __future__ import annotations

import json
import time
from collections.abc import AsyncIterator, Awaitable, Callable, Iterator, Mapping
from typing import Any, TypeVar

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
VERSION = "1.0.1"

#: The canonical base URL of the REST API v1.
DEFAULT_BASE_URL = "https://api.epovest.com/v1"

#: How long a request waits before it is abandoned.
DEFAULT_TIMEOUT = 30.0

_RETRYABLE_STATUSES = frozenset({429, 500, 502, 503, 504})

T = TypeVar("T")


class EpovestError(Exception):
    """A refusal of the API, carrying the envelope it answers with.

    ``code`` is the slug (``insufficient_credits``, ``not_editable``, ``duplicate``...): branch on
    it rather than on the message, which is written for a person. The fields an envelope adds next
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
    """A request that never reached the API: no answer, so nothing is known about what happened."""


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


def _headers(api_key: str, extra: Mapping[str, str] | None) -> dict[str, str]:
    return {
        "User-Agent": f"epovest-python/{VERSION}",
        **(dict(extra) if extra else {}),
        "Authorization": f"Bearer {api_key}",
        "Accept": "application/json",
    }


def _decode(response: httpx.Response) -> Any:
    if not response.content:
        return None
    try:
        return response.json()
    except (json.JSONDecodeError, ValueError):
        return response.text


def _refusal(response: httpx.Response) -> EpovestError:
    decoded = _decode(response)
    body = decoded if isinstance(decoded, dict) else {}

    code = body.get("error") if isinstance(body.get("error"), str) else "http_error"
    message = (
        body["message"]
        if isinstance(body.get("message"), str)
        else f"{response.request.method} {response.request.url.path} answered {response.status_code}."
    )

    header = response.headers.get("Retry-After")
    retry_after = float(header) if header is not None and header.isdigit() else None

    return EpovestError(response.status_code, str(code), message, body, retry_after)


def _worth_retrying(status: int, method: str, attempt: int, max_retries: int) -> bool:
    """A ``429`` is sent again whatever the verb, since the budget refuses the call before it runs.
    A ``5xx`` is sent again on reads alone: a write may well have landed before the answer went
    missing, and sending it again would be deciding for the caller that it did not.
    """
    if attempt >= max_retries or status not in _RETRYABLE_STATUSES:
        return False

    return status == 429 or method == "GET"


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

    def __enter__(self) -> EpovestClient:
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
                response = self._http.request(
                    method, url, params=params, headers=self._headers, json=body
                )
            except httpx.HTTPError as cause:
                if method == "GET" and attempt < self._max_retries:
                    time.sleep(_backoff(attempt))
                    continue
                raise EpovestConnectionError(
                    f"The request to {method} {path} did not reach Epovest."
                ) from cause

            if response.is_success:
                return _decode(response)

            error = _refusal(response)
            if not _worth_retrying(response.status_code, method, attempt, self._max_retries):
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

    async def __aenter__(self) -> AsyncEpovestClient:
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
                    method, url, params=params, headers=self._headers, json=body
                )
            except httpx.HTTPError as cause:
                if method == "GET" and attempt < self._max_retries:
                    await anyio.sleep(_backoff(attempt))
                    continue
                raise EpovestConnectionError(
                    f"The request to {method} {path} did not reach Epovest."
                ) from cause

            if response.is_success:
                return _decode(response)

            error = _refusal(response)
            if not _worth_retrying(response.status_code, method, attempt, self._max_retries):
                raise error

            await anyio.sleep(
                error.retry_after if error.retry_after is not None else _backoff(attempt)
            )

        raise AssertionError("unreachable")  # pragma: no cover
