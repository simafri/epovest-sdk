/**
 * The `epovest` command, run the way a person and a CI job run it.
 *
 * Nothing here imports the source: each case SPAWNS `dist/cli.js`, which is the
 * file `npm publish` sends, against a local server standing in for the API. So
 * what is checked is what a shell really gets, exit code and error output
 * included, which is the whole of what a script can read.
 */

import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const CLI = fileURLToPath(new URL('../dist/cli.js', import.meta.url));
const spec = parse(await readFile(new URL('../../../docs/openapi.yaml', import.meta.url), 'utf8'));
const manifest = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));

/**
 * A server that answers every call the same way, and records what it was asked.
 * It stands where the API stands, so the CLI is exercised over a real socket.
 */
async function api({ status = 200, body = { ok: true } } = {}) {
  const calls = [];

  const server = createServer((request, response) => {
    const chunks = [];
    request.on('data', (chunk) => chunks.push(chunk));
    request.on('end', () => {
      calls.push({
        method: request.method,
        url: request.url,
        authorization: request.headers.authorization,
        userAgent: request.headers['user-agent'],
        body: chunks.length === 0 ? undefined : Buffer.concat(chunks).toString('utf8'),
      });

      response.writeHead(status, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify(body));
    });
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  servers.push(server);

  return { calls, baseUrl: `http://127.0.0.1:${server.address().port}/v1` };
}

const servers = [];

after(async () => {
  for (const server of servers) {
    await new Promise((resolve) => server.close(resolve));
  }
});

/** Runs the command, and gives back everything the shell would see. */
function run(args, { env = {}, input } = {}) {
  return new Promise((resolve) => {
    const child = execFile(
      process.execPath,
      [CLI, ...args],
      {
        env: { ...process.env, EPOVEST_API_KEY: 'epo_test', EPOVEST_BASE_URL: '', ...env },
        maxBuffer: 8 * 1024 * 1024,
      },
      (error, stdout, stderr) => {
        resolve({ code: error?.code ?? 0, stdout, stderr });
      },
    );

    child.stdin.end(input ?? '');
  });
}

test('a read runs the route of the command, with the key and a CLI user agent', async () => {
  const { calls, baseUrl } = await api({ body: { trackers: [{ id: 'a' }] } });

  const { code, stdout, stderr } = await run(['list-trackers'], { env: { EPOVEST_BASE_URL: baseUrl } });

  assert.equal(stderr, '');
  assert.equal(code, 0);
  assert.deepEqual(JSON.parse(stdout), { trackers: [{ id: 'a' }] });
  assert.match(stdout, /\n {2}"trackers"/, 'the answer is indented unless --compact says otherwise');

  assert.equal(calls.length, 1);
  assert.equal(calls[0].method, 'GET');
  assert.equal(calls[0].url, '/v1/trackers');
  assert.equal(calls[0].authorization, 'Bearer epo_test');
  assert.match(calls[0].userAgent, /^epovest-cli\/\d+\.\d+\.\d+$/);
});

test('arguments fill the path and flags fill the query string', async () => {
  const { calls, baseUrl } = await api({ body: { scores: [] } });

  const { code } = await run(
    ['get-results', 'a b/c', '--analyst', 'keyword_presence', '--engine=claude'],
    { env: { EPOVEST_BASE_URL: baseUrl } },
  );

  assert.equal(code, 0);
  assert.equal(calls[0].url, '/v1/trackers/a%20b%2Fc/scores?analyst=keyword_presence&engine=claude');
});

test('a flag repeated carries every value, and a dashed flag reaches its snake_case parameter', async () => {
  const { calls, baseUrl } = await api({ body: { sources: [], pagination: {} } });

  const { code } = await run(['list-sources', '--engine', 'claude', '--engine', 'grok', '--per-page', '100'], {
    env: { EPOVEST_BASE_URL: baseUrl },
  });

  assert.equal(code, 0);
  assert.equal(calls[0].url, '/v1/sources?engine=claude&engine=grok&per_page=100');
});

test('a command answers to the name of its MCP tool as well', async () => {
  const { calls, baseUrl } = await api({ body: { trackers: [] } });

  const { code } = await run(['list_trackers'], { env: { EPOVEST_BASE_URL: baseUrl } });

  assert.equal(code, 0);
  assert.equal(calls[0].url, '/v1/trackers');
});

test('--compact answers on a single line, which is what a pipe wants', async () => {
  const { baseUrl } = await api({ body: { credits: { available_minor: 4200 } } });

  const { code, stdout } = await run(['get-credits', '--compact'], { env: { EPOVEST_BASE_URL: baseUrl } });

  assert.equal(code, 0);
  assert.equal(stdout, '{"credits":{"available_minor":4200}}\n');
});

test('a body is taken from the line, from a file, or from the input', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'epovest-cli-'));
  const file = join(directory, 'tracker.json');
  await writeFile(file, JSON.stringify({ title: 'From a file' }));

  const { calls, baseUrl } = await api({ status: 201, body: { tracker: { id: 'a' } } });
  const env = { EPOVEST_BASE_URL: baseUrl };

  assert.equal((await run(['create-tracker', '--body', '{"title":"On the line"}'], { env })).code, 0);
  assert.equal((await run(['create-tracker', '--body', `@${file}`], { env })).code, 0);
  assert.equal((await run(['create-tracker', '--body', '-'], { env, input: '{"title":"From the input"}' })).code, 0);

  assert.deepEqual(
    calls.map((call) => JSON.parse(call.body).title),
    ['On the line', 'From a file', 'From the input'],
  );
  assert.deepEqual(new Set(calls.map((call) => call.method)), new Set(['POST']));
});

test('a body written by Windows PowerShell reads like any other', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'epovest-cli-'));
  const { calls, baseUrl } = await api({ status: 201, body: { tracker: { id: 'a' } } });
  const text = '\uFEFF{"title":"Été"}';

  for (const encoding of ['utf8', 'utf16le']) {
    const file = join(directory, `${encoding}.json`);
    await writeFile(file, text, encoding);
    const { code, stderr } = await run(['create-tracker', '--body', `@${file}`], { env: { EPOVEST_BASE_URL: baseUrl } });
    assert.equal(code, 0, stderr);
  }

  assert.deepEqual(calls.map((call) => JSON.parse(call.body).title), ['Été', 'Été']);
});

test('a refusal of the API answers 1, with its envelope on the error output and nothing on the output', async () => {
  const { baseUrl } = await api({
    status: 402,
    body: { error: 'insufficient_credits', message: 'Not enough credits.', top_up_url: 'https://epovest.com/x' },
  });

  const { code, stdout, stderr } = await run(['start-tracker', 'a'], { env: { EPOVEST_BASE_URL: baseUrl } });

  assert.equal(code, 1);
  assert.equal(stdout, '');

  const envelope = JSON.parse(stderr);
  assert.equal(envelope.status, 402);
  assert.equal(envelope.error, 'insufficient_credits');
  assert.equal(envelope.top_up_url, 'https://epovest.com/x');
});

test('an answer without an envelope still says what happened', async () => {
  const { baseUrl } = await api({ status: 404, body: 'gateway' });

  const { code, stderr } = await run(['list-trackers'], { env: { EPOVEST_BASE_URL: baseUrl } });

  assert.equal(code, 1);
  assert.deepEqual(JSON.parse(stderr), {
    status: 404,
    error: 'http_error',
    message: 'GET /trackers answered 404.',
  });
});

test('a reader that stops early ends the command without an error', async () => {
  const trackers = Array.from({ length: 40_000 }, (_, id) => ({ id, title: 'x'.repeat(40) }));
  const { baseUrl } = await api({ body: { trackers } });

  const child = spawn(process.execPath, [CLI, 'list-trackers'], {
    env: { ...process.env, EPOVEST_API_KEY: 'epo_test', EPOVEST_BASE_URL: baseUrl },
  });
  let stderr = '';
  child.stderr.on('data', (chunk) => (stderr += chunk));
  child.stdout.once('data', () => child.stdout.destroy());
  const code = await new Promise((resolve) => child.on('close', resolve));

  assert.equal(stderr, '');
  assert.equal(code, 0);
});

test('a request that never reaches Epovest answers 3', async () => {
  const { code, stdout, stderr } = await run(['list-trackers', '--retries', '0'], {
    env: { EPOVEST_BASE_URL: 'http://127.0.0.1:1/v1' },
  });

  assert.equal(code, 3);
  assert.equal(stdout, '');
  assert.match(stderr, /got no whole answer from Epovest/);
});

test('a command line that cannot be run answers 2, and says what to type', async () => {
  const cases = [
    { args: ['list-trackrs'], expected: /no command called "list-trackrs".*list-trackers/s },
    { args: ['list-trackers', '--projet', 'x'], expected: /takes no flag called --projet.*--project/s },
    { args: ['get-tracker'], expected: /takes <id>, and got 0/ },
    { args: ['get-tracker', 'a', 'b'], expected: /takes <id>, and got 2/ },
    { args: ['tick-surface-checklist', 'a'], expected: /takes a JSON body/ },
    { args: ['create-tracker', '--body', '{oops'], expected: /not valid JSON/ },
    { args: ['create-tracker', '--body', '@no-such-file.json'], expected: /Could not read the body/ },
    { args: ['list-trackers', '--timeout', 'soon'], expected: /--timeout takes a number/ },
    { args: ['list-trackers', '--project'], expected: /--project takes a value/ },
    { args: ['list-trackers', '--body', '{}'], expected: /list-trackers takes no body/ },
    { args: ['get-responses', 'a'], expected: /takes --engine, one of chatgpt, claude/ },
    { args: ['get-tracker', ''], expected: /`id` takes an id, and got ""/ },
    { args: ['get-results', '..'], expected: /`id` takes an id, and got "\.\."/ },
  ];

  for (const { args, expected } of cases) {
    const { code, stdout, stderr } = await run(args, { env: { EPOVEST_BASE_URL: 'http://127.0.0.1:1/v1' } });

    assert.equal(code, 2, `${args.join(' ')} answers 2`);
    assert.equal(stdout, '', `${args.join(' ')} writes nothing on the output`);
    assert.match(stderr, expected);
  }
});

test('a call without a key answers 2, and says where a key comes from', async () => {
  const { code, stderr } = await run(['list-trackers'], { env: { EPOVEST_API_KEY: '' } });

  assert.equal(code, 2);
  assert.match(stderr, /EPOVEST_API_KEY.*--api-key.*\/account\/api-keys/s);
});

test('--api-key is taken over the environment', async () => {
  const { calls, baseUrl } = await api({ body: { trackers: [] } });

  await run(['list-trackers', '--api-key', 'epo_typed'], { env: { EPOVEST_BASE_URL: baseUrl } });

  assert.equal(calls[0].authorization, 'Bearer epo_typed');
});

test('the help lists every command, and needs neither a key nor a network', async () => {
  const { code, stdout, stderr } = await run(['--help'], { env: { EPOVEST_API_KEY: '' } });

  assert.equal(stderr, '');
  assert.equal(code, 0);
  assert.match(stdout, /list-trackers\s+List the trackers of the account/);
});

test('the CLI carries one command per operation of the description, and each one is listed', async () => {
  const { stdout } = await run(['--help'], { env: { EPOVEST_API_KEY: '' } });

  const wanted = operations().map((operation) => ({
    name: operation.operationId.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase(),
    summary: operation.summary,
  }));

  assert.match(stdout, new RegExp(`Commands \\(${wanted.length}\\):`));

  for (const { name, summary } of wanted) {
    assert.match(stdout, new RegExp(`\\n\\s+${name}\\s+${escape(summary)}\\n`), `${name} is listed`);
  }
});

test('no query parameter of the API is hidden by an option of the CLI', async () => {
  // The options below hold on every command, so a route that one day takes a query parameter of
  // the same name would see the CLI keep it for itself. The description is the one that moves,
  // so this is checked here rather than remembered.
  const held = new Set(['api-key', 'base-url', 'body', 'timeout', 'retries', 'compact', 'help', 'version']);

  for (const operation of operations()) {
    for (const parameter of operation.parameters ?? []) {
      const name = (parameter.name ?? '').replace(/_/g, '-');
      assert.ok(!held.has(name), `${operation.operationId} takes a parameter called ${name}`);
    }
  }
});

/** Every operation of `docs/openapi.yaml`, with the parameters of its path item folded in. */
function operations() {
  const found = [];

  for (const item of Object.values(spec.paths)) {
    for (const verb of ['get', 'post', 'put', 'patch', 'delete']) {
      if (item[verb] !== undefined) {
        found.push({
          ...item[verb],
          parameters: [...(item.parameters ?? []), ...(item[verb].parameters ?? [])]
            .map(resolve)
            .filter((parameter) => parameter.in === 'query'),
        });
      }
    }
  }

  return found;
}

/** Follows a local `$ref`, so a parameter written once in `components` is read like an inline one. */
function resolve(node) {
  if (node === null || typeof node !== 'object' || typeof node.$ref !== 'string') {
    return node;
  }

  let target = spec;
  for (const step of node.$ref.replace(/^#\//, '').split('/')) {
    target = target[step];
  }

  return resolve(target);
}

function escape(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

test('the help of a command says what it takes, what its flags accept, and which tool wraps it', async () => {
  const { code, stdout } = await run(['get-responses', '--help'], { env: { EPOVEST_API_KEY: '' } });

  assert.equal(code, 0);
  assert.match(stdout, /epovest get-responses <id> --engine <value> \[flags\]/);
  assert.match(stdout, /Required\. One of: chatgpt, claude, gemini, perplexity,\s+mistral, grok\./);
  assert.match(stdout, /GET \/trackers\/\{id\}\/responses\. Scope: read\. MCP tool: get_responses\./);
  assert.equal((await run(['help', 'get-responses'], { env: { EPOVEST_API_KEY: '' } })).stdout, stdout);
});

test('--version answers the version that is published', async () => {
  const { code, stdout } = await run(['--version'], { env: { EPOVEST_API_KEY: '' } });

  assert.equal(code, 0);
  assert.equal(stdout.trim(), manifest.version);
});

test('the manifest points the command at the file the build writes', () => {
  assert.deepEqual(manifest.bin, { epovest: './dist/cli.js' });
  assert.ok(manifest.files.includes('dist'), 'the built command ships with the package');
});

test('each module system reads the types of its own build', async () => {
  const { import: esm, require: cjs } = manifest.exports['.'];

  assert.deepEqual(esm, { types: './dist/index.d.ts', default: './dist/index.js' });
  assert.deepEqual(cjs, { types: './dist/index.d.cts', default: './dist/index.cjs' });
  for (const target of [...Object.values(esm), ...Object.values(cjs)]) {
    await readFile(new URL(`../${target}`, import.meta.url));
  }
});
