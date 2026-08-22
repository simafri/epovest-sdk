/**
 * Rewrites the generated part of the SDK from `docs/openapi.yaml`.
 *
 *   node scripts/generate.mjs
 *
 * Three files come out, and none of them is edited by hand:
 *
 * - `src/schema.d.ts`, the types of every route and every object (openapi-typescript);
 * - `src/models.ts`, one friendly alias per named object, so a consumer writes
 *   `import type { Tracker } from 'epovest'` rather than walking the schema;
 * - `src/operations.ts`, the `Epovest` class: one method per operation, named by
 *   its `operationId`, carrying its summary, its scope and its MCP tool.
 *
 * The description is the SOURCE, and the CI replays this script to check that
 * what is committed is what it produces: an SDK that drifts from the contract is
 * worse than no SDK, because it is believed.
 */

import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import openapiTS, { astToString } from 'openapi-typescript';
import { parse } from 'yaml';

const SPEC = new URL('../../../docs/openapi.yaml', import.meta.url);
const SRC = new URL('../src/', import.meta.url);

const VERBS = ['get', 'post', 'put', 'patch', 'delete'];

const spec = parse(await readFile(SPEC, 'utf8'));

await writeFile(new URL('schema.d.ts', SRC), astToString(await openapiTS(SPEC)));

await writeFile(new URL('models.ts', SRC), models(spec));

const operations = collect(spec);
await writeFile(new URL('operations.ts', SRC), client(operations));

console.log(
  `Generated from ${fileURLToPath(SPEC)}: ${operations.length} operations, ` +
    `${Object.keys(spec.components.schemas).length} models.`,
);

/**
 * Every operation of the description, in the order the paths declare them: the
 * generated class then reads like the API, trackers first.
 */
function collect(spec) {
  const operations = [];

  for (const [path, item] of Object.entries(spec.paths)) {
    for (const verb of VERBS) {
      const operation = item[verb];
      if (operation === undefined) {
        continue;
      }

      operations.push({
        path,
        method: verb.toUpperCase(),
        id: operation.operationId,
        summary: operation.summary,
        description: operation.description ?? '',
        scope: operation['x-scope'],
        tool: operation['x-mcp-tool'],
        params: [...path.matchAll(/\{(\w+)\}/g)].map((match) => match[1]),
        query: hasQuery(item, operation),
        body: operation.requestBody,
      });
    }
  }

  return operations;
}

/** The query parameters of an operation live on it, on its path item, or on both. */
function hasQuery(item, operation) {
  return [...(item.parameters ?? []), ...(operation.parameters ?? [])].some(
    (parameter) => parameter.in === 'query',
  );
}

function models(spec) {
  const lines = [
    banner(),
    "import type { components } from './schema.js';",
    '',
    '/** Every named object of the API, one alias per schema of the description. */',
  ];

  for (const name of Object.keys(spec.components.schemas)) {
    lines.push(`export type ${name} = components['schemas']['${name}'];`);
  }

  return lines.join('\n') + '\n';
}

function client(operations) {
  const lines = [
    banner(),
    "import { EpovestClient } from './client.js';",
    "import type { BodyOf, QueryOf, ResultOf } from './types.js';",
    '',
    '/**',
    ' * The Epovest API, one method per operation.',
    ' *',
    ' * ```ts',
    " * const epovest = new Epovest({ apiKey: process.env.EPOVEST_API_KEY! });",
    ' * const { trackers } = await epovest.listTrackers();',
    ' * ```',
    ' *',
    ' * Path parameters come first, then a single options object: `query` for the',
    ' * query string, `body` for the JSON body, plus `signal` and `headers`. A',
    ' * refused call throws an {@link EpovestError} carrying the slug of the refusal.',
    ' */',
    'export class Epovest extends EpovestClient {',
  ];

  for (const operation of operations) {
    lines.push(...method(operation));
  }

  lines.push('}', '');

  return lines.join('\n');
}

function method(operation) {
  const members = [];
  if (operation.query) {
    members.push(`query?: QueryOf<'${operation.id}'>;`);
  }
  if (operation.body !== undefined) {
    members.push(`body${operation.body.required === true ? '' : '?'}: BodyOf<'${operation.id}'>;`);
  }
  members.push('signal?: AbortSignal;', 'headers?: Record<string, string>;');

  const required = operation.body?.required === true;
  const options = `options${required ? '' : '?'}: { ${members.join(' ')} }`;
  const args = [...operation.params.map((name) => `${name}: string`), options].join(', ');
  const url = operation.params.length === 0 ? `'${operation.path}'` : template(operation.path);

  return [
    '',
    ...docblock(operation),
    `  ${operation.id}(${args}): Promise<ResultOf<'${operation.id}'>> {`,
    `    return this.request('${operation.method}', ${url}, options);`,
    '  }',
  ];
}

/** `/surfaces/{id}/checks/{key}` reads back as a template literal, each value escaped. */
function template(path) {
  return '`' + path.replace(/\{(\w+)\}/g, (_, name) => `\${encodeURIComponent(${name})}`) + '`';
}

function docblock(operation) {
  const lines = ['  /**', `   * ${operation.summary}`];

  const description = operation.description.trim();
  if (description !== '') {
    lines.push('   *');
    for (const line of description.split('\n')) {
      lines.push(`   * ${line}`.trimEnd());
    }
  }

  lines.push('   *');
  lines.push(
    `   * \`${operation.method} ${operation.path}\`. Scope: \`${operation.scope}\`.` +
      (operation.tool === undefined ? '' : ` MCP tool: \`${operation.tool}\`.`),
  );
  lines.push('   */');

  return lines;
}

function banner() {
  return [
    '/**',
    ' * GENERATED FILE, do not edit: `npm run generate` rewrites it from',
    ' * `docs/openapi.yaml`, the description of the API this SDK speaks.',
    ' */',
    '',
  ].join('\n');
}
