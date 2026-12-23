/**
 * The transport of the SDK: one place that knows about the API key, the base
 * URL, the JSON envelopes and the refusals.
 *
 * Everything above it is generated from `docs/openapi.yaml` (see
 * `src/operations.ts`), so this file is the only hand-written runtime code: it
 * is where a behaviour is decided, and the generated layer never argues with it.
 */

/** The version this client announces in its `User-Agent`. Kept level with package.json by a test. */
export const VERSION = '1.2.0';

/** The canonical base URL of the REST API v1. */
export const DEFAULT_BASE_URL = 'https://api.epovest.com/v1';

/** How long a request waits before it is abandoned, when no signal of your own is given. */
export const DEFAULT_TIMEOUT_MS = 30_000;

/** The longest delay a timer holds: past it the platform fires at once, which is the opposite of a long wait. */
const MAX_DELAY_MS = 2_147_483_647;

/**
 * The longest `Retry-After` the client waits out on its own. The per-minute budget of the API always
 * fits in it; a daily one, such as the support channel, asks for hours, and a program frozen for
 * hours is not an answer: the refusal comes back at once, with `retryAfter` on it.
 */
const MAX_RETRY_AFTER_SECONDS = 60;

export interface EpovestOptions {
  /**
   * The API key of the account, `epo_...`. It is created by the owner of the
   * account in the app, and shown once, at creation.
   */
  apiKey: string;

  /** The base URL of the API. Defaults to {@link DEFAULT_BASE_URL}. */
  baseUrl?: string;

  /** The fetch implementation to call. Defaults to the global one (Node 18 and above, Bun, Deno, Cloudflare Workers). */
  fetch?: typeof globalThis.fetch;

  /**
   * Milliseconds before a request is abandoned, the reading of its answer included. Defaults to
   * {@link DEFAULT_TIMEOUT_MS}; `0` waits as long as it takes.
   */
  timeoutMs?: number;

  /**
   * How many times a refused request is sent again. Defaults to 2.
   *
   * A `429 rate_limited` is retried whatever the verb, since the budget refuses
   * the call before it runs, and the wait comes from the `Retry-After` header
   * the API sends; past 60 seconds the refusal is thrown at once, with
   * `retryAfter` on it. A network failure or a `5xx` is retried on reads alone: a
   * write may well have landed before the answer went missing, and sending it
   * again would be deciding for you that it did not.
   */
  maxRetries?: number;

  /**
   * Headers added to every request, such as a `User-Agent` of your own in place of the default one.
   * `Authorization` and `Accept` belong to the client.
   */
  headers?: Record<string, string>;
}

/** The options every generated method takes, on top of its own path arguments. */
export interface RequestOptions {
  /** Query parameters, as the operation declares them. */
  query?: unknown;
  /** The JSON body, as the operation declares it. */
  body?: unknown;
  /** Cancels the request, the wait before it is sent again included, and turns off the default timeout. */
  signal?: AbortSignal;
  /** Headers for this call alone. */
  headers?: Record<string, string>;
}

/** `{page, per_page, total, pages}`, the shape every paginated route answers with. */
export interface Pagination {
  page: number;
  per_page: number;
  total: number;
  pages: number;
}

/**
 * A refusal of the API, carrying the envelope it answers with.
 *
 * `code` is the slug (`insufficient_credits`, `not_editable`, `duplicate`...):
 * branch on it rather than on the message, which is written for a person. The
 * fields an envelope adds to the two of the envelope stay readable in `body`,
 * such as `top_up_url` on `402`, `keyword_cap` on `409 keyword_cap_reached` or
 * `violations` on `422 validation_failed`.
 */
export class EpovestError extends Error {
  override readonly name = 'EpovestError';

  constructor(
    /** The HTTP status of the answer. */
    readonly status: number,
    /**
     * The slug of the refusal, `http_error` when the answer carried no envelope, and
     * `invalid_response` when a successful answer was not the JSON the API speaks, as a proxy or a
     * captive portal standing in between would send.
     */
    readonly code: string,
    message: string,
    /** The decoded answer, envelope and everything it carries next to it. */
    readonly body: Record<string, unknown> = {},
    /** The seconds the API asked to wait, when it did. */
    readonly retryAfter?: number,
  ) {
    super(message);
  }
}

/**
 * A request that got no whole answer from the API: it may never have arrived, and it may have
 * landed. Read before you send a write again.
 */
export class EpovestConnectionError extends Error {
  override readonly name = 'EpovestConnectionError';

  constructor(message: string, cause?: unknown) {
    super(message, { cause });
  }
}

const RETRYABLE_STATUSES = new Set([429, 500, 502, 503, 504]);

export class EpovestClient {
  /** Private at run time too, so that printing the client never prints the key. */
  readonly #apiKey: string;
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof globalThis.fetch;
  private readonly timeoutMs: number;
  private readonly maxRetries: number;
  private readonly baseHeaders: Record<string, string>;

  constructor(options: EpovestOptions) {
    if (typeof options?.apiKey !== 'string' || options.apiKey.trim() === '') {
      throw new TypeError('An Epovest API key is required: create one in the app, at /account/api-keys.');
    }

    const fetchImpl = options.fetch ?? globalThis.fetch;
    if (typeof fetchImpl !== 'function') {
      throw new TypeError('No fetch implementation available: pass one as `fetch`, or run on Node 18 or above.');
    }

    this.#apiKey = options.apiKey.trim();
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, '');
    this.fetchImpl = fetchImpl;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.maxRetries = Math.max(0, options.maxRetries ?? 2);
    this.baseHeaders = mergeHeaders({ 'User-Agent': `epovest-js/${VERSION}` }, options.headers);
  }

  /**
   * Walks a paginated route page by page, and stops where the API says the last
   * page is.
   *
   * `page` is CLAMPED and never rejected, so asking for page 99 of 3 answers
   * page 3: a loop that stops on an empty answer never stops. This one stops on
   * `pagination.page >= pagination.pages`, which is the reading the API asks for.
   *
   * ```ts
   * for await (const page of epovest.paginate((page) => epovest.listSources({ query: { page } }))) {
   *   for (const source of page.sources) console.log(source.domain);
   * }
   * ```
   */
  async *paginate<T extends { pagination: Pagination }>(
    read: (page: number) => Promise<T>,
  ): AsyncGenerator<T, void, undefined> {
    let page = 1;

    for (;;) {
      const answer = await read(page);
      yield answer;

      const { page: current, pages } = answer.pagination;
      if (current >= pages) {
        return;
      }

      page = current + 1;
    }
  }

  /**
   * Sends one request and gives back its decoded body. The generated methods of
   * {@link Epovest} all come down to this.
   */
  async request<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
    const url = this.baseUrl + path + queryString(options.query);
    const headers = mergeHeaders(this.baseHeaders, options.headers, {
      Authorization: `Bearer ${this.#apiKey}`,
      Accept: 'application/json',
      ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }),
    });

    // A redirect is reported and never followed: on a 301 or a 302 the platform would replay a POST
    // as a GET, and the answer of another route would come back as the success of this one.
    const init: RequestInit = { method, headers, redirect: 'manual' };
    if (options.body !== undefined) {
      init.body = JSON.stringify(options.body);
    }

    const retryable = method === 'GET';

    // Called on its own and never as `this.fetchImpl(...)`: the global fetch of a browser or of a
    // Cloudflare Worker refuses any other `this` than its own ("Illegal invocation").
    const fetchImpl = this.fetchImpl;

    for (let attempt = 0; ; attempt++) {
      const timeout = this.armTimeout(options.signal);
      init.signal = timeout.signal;

      let response: Response;
      let text: string;
      try {
        response = await fetchImpl(url, init);
        // The body is read UNDER the same timeout: an answer whose headers arrive and whose body
        // stalls is an answer that never comes.
        text = await response.text();
      } catch (cause) {
        if (options.signal?.aborted === true) {
          throw cause;
        }
        if (retryable && attempt < this.maxRetries) {
          await sleep(backoffMs(attempt), options.signal);
          continue;
        }
        throw new EpovestConnectionError(
          `${method} ${path} got no whole answer from Epovest` +
            (retryable ? '.' : ', and it may have landed: read before you send it again.'),
          cause,
        );
      } finally {
        timeout.clear();
      }

      if (response.ok) {
        return answered(response, text, method, path) as T;
      }

      const error = refusal(response, text, method, path);
      const worthRetrying =
        attempt < this.maxRetries &&
        RETRYABLE_STATUSES.has(response.status) &&
        (response.status === 429 || retryable) &&
        (error.retryAfter ?? 0) <= MAX_RETRY_AFTER_SECONDS;

      if (!worthRetrying) {
        throw error;
      }

      await sleep(error.retryAfter !== undefined ? error.retryAfter * 1000 : backoffMs(attempt), options.signal);
    }
  }

  /**
   * The signal a request runs under: the caller's when there is one, and the
   * default timeout otherwise. A signal of your own turns the timeout off, since
   * the caller is then the one deciding how long to wait.
   */
  private armTimeout(signal?: AbortSignal): { signal: AbortSignal | undefined; clear: () => void } {
    if (signal !== undefined || !(this.timeoutMs > 0) || this.timeoutMs === Infinity) {
      return { signal, clear: () => {} };
    }

    const controller = new AbortController();
    const timer = setTimeout(
      () => controller.abort(new Error(`Nothing whole came back within ${this.timeoutMs} ms.`)),
      Math.min(this.timeoutMs, MAX_DELAY_MS),
    );

    return { signal: controller.signal, clear: () => clearTimeout(timer) };
  }
}

/**
 * One value of a path, escaped so that it stays inside its own segment.
 *
 * An empty id, and the two names a URL reads as "here" and "above", are refused before anything
 * leaves: `/trackers/` is another route than `/trackers/{id}`, and it would answer in its place.
 */
export function segment(name: string, value: string): string {
  const text = value === undefined || value === null ? '' : String(value);
  if (text.trim() === '' || text === '.' || text === '..') {
    throw new TypeError(`The path parameter \`${name}\` takes an id, and got ${JSON.stringify(value) ?? 'undefined'}.`);
  }

  return encodeURIComponent(text);
}

/**
 * The headers of a request, the later ones winning. Names are compared the way HTTP compares them:
 * a `user-agent` of the caller REPLACES the default `User-Agent`, where two entries side by side
 * would reach the wire as one header carrying both values.
 */
function mergeHeaders(...layers: (Record<string, string> | undefined)[]): Record<string, string> {
  const merged = new Map<string, [string, string]>();
  for (const layer of layers) {
    for (const [name, value] of Object.entries(layer ?? {})) {
      merged.set(name.toLowerCase(), [name, value]);
    }
  }

  return Object.fromEntries(merged.values());
}

function queryString(query: unknown): string {
  if (typeof query !== 'object' || query === null) {
    return '';
  }

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) {
      continue;
    }
    for (const one of Array.isArray(value) ? value : [value]) {
      params.append(key, String(one));
    }
  }

  const rendered = params.toString();

  return rendered === '' ? '' : `?${rendered}`;
}

/** The body of a successful answer: nothing on an empty one, and JSON or a refusal to guess on the rest. */
function answered(response: Response, text: string, method: string, path: string): unknown {
  if (text.trim() === '') {
    return undefined;
  }

  try {
    return JSON.parse(text);
  } catch {
    throw new EpovestError(
      response.status,
      'invalid_response',
      `${method} ${path} answered ${response.status} with something other than JSON.`,
    );
  }
}

function refusal(response: Response, text: string, method: string, path: string): EpovestError {
  let decoded: unknown;
  try {
    decoded = JSON.parse(text);
  } catch {
    decoded = undefined;
  }
  const body = typeof decoded === 'object' && decoded !== null ? (decoded as Record<string, unknown>) : {};

  const code = typeof body.error === 'string' ? body.error : 'http_error';
  const location = response.headers.get('Location');
  const message =
    typeof body.message === 'string'
      ? body.message
      : `${method} ${path} answered ${response.status}${location === null ? '' : `, a redirect to ${location}`}.`;

  const header = response.headers.get('Retry-After');
  const retryAfter = header !== null && /^\d+$/.test(header) ? Number(header) : undefined;

  return new EpovestError(response.status, code, message, body, retryAfter);
}

function backoffMs(attempt: number): number {
  return Math.min(8_000, 500 * 2 ** attempt);
}

/** Waits, and stops waiting when the caller cancels: the wait is part of the call they cancelled. */
function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted === true) {
      reject(signal.reason as Error);
      return;
    }

    const cancel = (): void => {
      clearTimeout(timer);
      reject(signal?.reason as Error);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', cancel);
      resolve();
    }, Math.min(ms, MAX_DELAY_MS));

    signal?.addEventListener('abort', cancel, { once: true });
  });
}
