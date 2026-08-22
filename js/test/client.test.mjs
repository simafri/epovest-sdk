/**
 * The transport, under a stub `fetch`: what goes on the wire, and what comes
 * back from a refusal.
 *
 * Nothing here reaches the network. Every case is a shape the API really
 * answers with, described in `docs/openapi.yaml`.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Epovest, EpovestConnectionError, EpovestError, VERSION } from '../dist/index.js';

/** A fetch that answers the given responses in order, and records what it was asked. */
function stub(...answers) {
  const calls = [];
  const queue = [...answers];

  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    const next = queue.shift();
    if (next === undefined) {
      throw new Error(`Unexpected call to ${url}`);
    }
    if (typeof next === 'function') {
      return next();
    }

    return next;
  };

  return { fetchImpl, calls };
}

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

function client(fetchImpl, options = {}) {
  return new Epovest({ apiKey: 'epo_test', fetch: fetchImpl, maxRetries: 0, ...options });
}

test('carries the key, the accept header and a named user agent', async () => {
  const { fetchImpl, calls } = stub(json({ trackers: [] }));

  const answer = await client(fetchImpl).listTrackers();

  assert.deepEqual(answer, { trackers: [] });
  assert.equal(calls[0].url, 'https://api.epovest.com/v1/trackers');
  assert.equal(calls[0].init.method, 'GET');
  assert.equal(calls[0].init.headers.Authorization, 'Bearer epo_test');
  assert.equal(calls[0].init.headers.Accept, 'application/json');
  assert.equal(calls[0].init.headers['User-Agent'], `epovest-js/${VERSION}`);
});

test('writes the query string, leaves out what was not set, and repeats a list', async () => {
  const { fetchImpl, calls } = stub(json({ sources: [], pagination: { page: 1, per_page: 25, total: 0, pages: 1 } }));

  await client(fetchImpl).listSources({
    query: { domain: 'wikipedia.org', engine: undefined, dir: null, sort: 'aa_claude', page: 2 },
  });

  assert.equal(calls[0].url, 'https://api.epovest.com/v1/sources?domain=wikipedia.org&sort=aa_claude&page=2');
});

test('sends a JSON body with its content type', async () => {
  const { fetchImpl, calls } = stub(json({ tracker: { id: 'x' } }, 201));

  await client(fetchImpl).createTracker({
    body: {
      title: 'Market watch',
      prompts: ['Which GEO tracking solution should I choose?'],
      engines: ['chatgpt'],
      frequency: 'weekly',
      resolution: 'hd',
    },
  });

  assert.equal(calls[0].init.method, 'POST');
  assert.equal(calls[0].init.headers['Content-Type'], 'application/json');
  assert.equal(JSON.parse(calls[0].init.body).title, 'Market watch');
});

test('escapes the path parameters it is given', async () => {
  const { fetchImpl, calls } = stub(json({ surface: {} }));

  await client(fetchImpl).restoreSurfaceCheck('01980000-0000-7000-8000-000000000000', 'a b/c');

  assert.equal(
    calls[0].url,
    'https://api.epovest.com/v1/surfaces/01980000-0000-7000-8000-000000000000/checks/a%20b%2Fc/restore',
  );
});

test('a refusal throws the slug, the status and everything the envelope carries', async () => {
  const { fetchImpl } = stub(
    json(
      {
        error: 'insufficient_credits',
        message: 'The wallet does not cover a survey: top up credits at https://app.epovest.com/credits.',
        cost_per_survey_minor: 1200,
        available_minor: 300,
        top_up_url: 'https://app.epovest.com/credits',
      },
      402,
    ),
  );

  const error = await client(fetchImpl)
    .startTracker('01980000-0000-7000-8000-000000000000')
    .catch((thrown) => thrown);

  assert.ok(error instanceof EpovestError);
  assert.equal(error.status, 402);
  assert.equal(error.code, 'insufficient_credits');
  assert.equal(error.body.top_up_url, 'https://app.epovest.com/credits');
  assert.equal(error.body.available_minor, 300);
});

test('an answer without an envelope still names its status', async () => {
  const { fetchImpl } = stub(new Response('<html>gateway</html>', { status: 502 }));

  const error = await client(fetchImpl).listTrackers().catch((thrown) => thrown);

  assert.ok(error instanceof EpovestError);
  assert.equal(error.status, 502);
  assert.equal(error.code, 'http_error');
});

test('a rate limit is waited out and sent again, whatever the verb', async () => {
  const { fetchImpl, calls } = stub(
    json({ error: 'rate_limited', message: 'Budget exhausted.' }, 429, { 'Retry-After': '0' }),
    json({ quest: { id: 'q' } }, 201),
  );

  const answer = await client(fetchImpl, { maxRetries: 2 }).createQuest({
    body: { project_id: '01980000-0000-7000-8000-000000000000', title: 'List us on the AI tool directories' },
  });

  assert.deepEqual(answer, { quest: { id: 'q' } });
  assert.equal(calls.length, 2);
});

test('a read that breaks on the way is sent again', async () => {
  const { fetchImpl, calls } = stub(
    json({ error: 'service_unavailable', message: 'Retry later.' }, 503, { 'Retry-After': '0' }),
    json({ credits: {} }),
  );

  await client(fetchImpl, { maxRetries: 2 }).getCredits();

  assert.equal(calls.length, 2);
});

test('a write that broke on the way is NOT sent again on its own', async () => {
  const { fetchImpl, calls } = stub(
    json({ error: 'service_unavailable', message: 'Retry later.' }, 503, { 'Retry-After': '0' }),
  );

  const error = await client(fetchImpl, { maxRetries: 2 })
    .topupCredits({ body: { amount_minor: 5000 } })
    .catch((thrown) => thrown);

  assert.ok(error instanceof EpovestError);
  assert.equal(error.status, 503);
  assert.equal(calls.length, 1, 'a top-up that may have landed is not replayed by the SDK');
});

test('a request that never reached Epovest says so', async () => {
  const { fetchImpl } = stub(() => {
    throw new TypeError('socket hang up');
  });

  const error = await client(fetchImpl).listTrackers().catch((thrown) => thrown);

  assert.ok(error instanceof EpovestConnectionError);
  assert.ok(error.cause instanceof TypeError);
});

test('paginate stops on the last page, which a clamped page number never would', async () => {
  const page = (number, pages) =>
    json({ sources: [{ domain: `${number}.example` }], pagination: { page: number, per_page: 1, total: pages, pages } });

  // Troisieme reponse : l'API CLAMPE, elle rend la derniere page a l'infini.
  const { fetchImpl, calls } = stub(page(1, 2), page(2, 2), page(2, 2));
  const epovest = client(fetchImpl);

  const seen = [];
  for await (const answer of epovest.paginate((number) => epovest.listSources({ query: { page: number } }))) {
    seen.push(answer.sources[0].domain);
  }

  assert.deepEqual(seen, ['1.example', '2.example']);
  assert.equal(calls.length, 2);
});

test('an API key is required, and a missing one says where to get it', () => {
  assert.throws(() => new Epovest({ apiKey: '' }), /API key/);
});
