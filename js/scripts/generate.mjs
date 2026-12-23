/**
 * Rewrites the generated part of the SDK from `docs/openapi.yaml`.
 *
 *   node scripts/generate.mjs
 *
 * Four files come out, and none of them is edited by hand:
 *
 * - `src/schema.d.ts`, the types of every route and every object (openapi-typescript);
 * - `src/models.ts`, one friendly alias per named object, so a consumer writes
 *   `import type { Tracker } from 'epovest'` rather than walking the schema;
 * - `src/operations.ts`, the `Epovest` class: one method per operation, named by
 *   its `operationId`, carrying its summary, its scope and its MCP tool;
 * - `src/commands.ts`, the same operations as the table the CLI runs on: one
 *   command per route, its arguments, its flags and the values each flag takes.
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

// `defaultNonNullable: false` : par défaut, l'outil rend OBLIGATOIRE tout champ qui porte un `default`.
// C'est juste d'une réponse, et faux d'un corps qu'on envoie : `notify_on_survey` devenait requis pour
// créer un suivi, et l'exemple du README ne compilait pas.
await writeFile(new URL('schema.d.ts', SRC), astToString(await openapiTS(SPEC, { defaultNonNullable: false })));

await writeFile(new URL('models.ts', SRC), models(spec));

const operations = collect(spec);
await writeFile(new URL('operations.ts', SRC), client(operations));
await writeFile(new URL('commands.ts', SRC), commands(operations));

console.log(
  `Generated from ${fileURLToPath(SPEC)}: ${operations.length} operations, ` +
    `${operations.length} CLI commands, ${Object.keys(spec.components.schemas).length} models.`,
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

      const parameters = [...(item.parameters ?? []), ...(operation.parameters ?? [])].map((parameter) =>
        resolve(parameter),
      );

      operations.push({
        path,
        method: verb.toUpperCase(),
        id: operation.operationId,
        summary: operation.summary,
        description: operation.description ?? '',
        area: operation.tags?.[0] ?? 'API',
        scope: operation['x-scope'],
        tool: operation['x-mcp-tool'],
        params: [...path.matchAll(/\{(\w+)\}/g)].map((match) =>
          flag(
            match[1],
            parameters.find((parameter) => parameter.in === 'path' && parameter.name === match[1]),
          ),
        ),
        query: parameters
          .filter((parameter) => parameter.in === 'query')
          .map((parameter) => flag(parameter.name, parameter)),
        body: operation.requestBody,
      });
    }
  }

  return operations;
}

/** Follows a local `$ref`, so a parameter written once in `components` reads like an inline one. */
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

/**
 * One parameter of a route, told the way a command line tells it: the type of
 * value it takes, and the values it accepts when the description names them.
 */
function flag(name, declared) {
  const schema = resolve(declared?.schema) ?? { type: 'string' };
  const items = resolve(schema.items);
  const array = schema.type === 'array';

  return {
    name,
    type: array ? 'array' : (schema.type ?? 'string'),
    items: array ? (items?.type ?? 'string') : undefined,
    required: declared?.in === 'query' && declared.required === true,
    values: (array ? items?.enum : schema.enum) ?? undefined,
    description: (declared?.description ?? '').trim(),
  };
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
    "import { EpovestClient, segment } from './client.js';",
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
  if (operation.query.length > 0) {
    members.push(`query${operation.query.some((one) => one.required) ? '' : '?'}: QueryOf<'${operation.id}'>;`);
  }
  if (operation.body !== undefined) {
    members.push(`body${operation.body.required === true ? '' : '?'}: BodyOf<'${operation.id}'>;`);
  }
  members.push('signal?: AbortSignal;', 'headers?: Record<string, string>;');

  const required = operation.body?.required === true || operation.query.some((one) => one.required);
  const options = `options${required ? '' : '?'}: { ${members.join(' ')} }`;
  const args = [...operation.params.map((parameter) => `${parameter.name}: string`), options].join(', ');
  const url = operation.params.length === 0 ? `'${operation.path}'` : template(operation.path);

  return [
    '',
    ...docblock(operation),
    // `async`, so that an id refused by `segment` rejects the promise like every other failure.
    `  async ${operation.id}(${args}): Promise<ResultOf<'${operation.id}'>> {`,
    `    return this.request('${operation.method}', ${url}, options);`,
    '  }',
  ];
}

/**
 * The same operations, as the table the CLI runs on: one command per route, so
 * `epovest --help` lists the API itself, and a route added to the description
 * gains its command without anyone writing one.
 */
function commands(operations) {
  const lines = [
    banner(),
    '/** What an argument or a flag takes: its type, and the values the description names. */',
    'export interface CommandParameter {',
    '  readonly name: string;',
    "  readonly type: 'string' | 'integer' | 'number' | 'boolean' | 'array';",
    '  /** The type of each value, when the parameter takes a list. */',
    "  readonly items?: 'string' | 'integer' | 'number' | 'boolean';",
    '  /** The accepted values, when the description enumerates them. */',
    '  readonly values?: readonly string[];',
    '  /** Whether the route refuses the call without it. */',
    '  readonly required?: boolean;',
    '  readonly description: string;',
    '}',
    '',
    '/** One command of the CLI, which is one operation of the API. */',
    'export interface Command {',
    '  /** The name typed on the command line: the operation, in kebab-case. */',
    '  readonly name: string;',
    '  readonly operationId: string;',
    '  readonly method: string;',
    '  readonly path: string;',
    '  /** The area of the API it belongs to, which is how `--help` groups the list. */',
    '  readonly area: string;',
    "  readonly scope: 'read' | 'write';",
    '  /** The MCP tool that wraps the same route, when there is one. */',
    '  readonly tool?: string;',
    '  readonly summary: string;',
    '  readonly description: string;',
    '  /** Path arguments, positional, in the order the route takes them. */',
    '  readonly args: readonly CommandParameter[];',
    '  /** Query parameters, passed as flags. */',
    '  readonly query: readonly CommandParameter[];',
    "  readonly body: 'none' | 'optional' | 'required';",
    '}',
    '',
    '/** Every operation of the API, in the order the description declares them. */',
    'export const COMMANDS: readonly Command[] = [',
  ];

  for (const operation of operations) {
    lines.push(...command(operation));
  }

  lines.push('];', '');

  return lines.join('\n');
}

function command(operation) {
  const lines = [
    '  {',
    `    name: ${JSON.stringify(kebab(operation.id))},`,
    `    operationId: ${JSON.stringify(operation.id)},`,
    `    method: ${JSON.stringify(operation.method)},`,
    `    path: ${JSON.stringify(operation.path)},`,
    `    area: ${JSON.stringify(operation.area)},`,
    `    scope: ${JSON.stringify(operation.scope)},`,
  ];

  if (operation.tool !== undefined) {
    lines.push(`    tool: ${JSON.stringify(operation.tool)},`);
  }

  lines.push(
    `    summary: ${JSON.stringify(operation.summary)},`,
    `    description: ${JSON.stringify(operation.description.trim())},`,
    `    args: [${operation.params.map(parameter).join('')}],`,
    `    query: [${operation.query.map(parameter).join('')}],`,
    `    body: ${JSON.stringify(bodyKind(operation))},`,
    '  },',
  );

  return lines;
}

function parameter(flag) {
  const members = [`name: ${JSON.stringify(flag.name)}`, `type: ${JSON.stringify(flag.type)}`];

  if (flag.items !== undefined) {
    members.push(`items: ${JSON.stringify(flag.items)}`);
  }
  if (flag.values !== undefined) {
    members.push(`values: ${JSON.stringify(flag.values)}`);
  }
  if (flag.required) {
    members.push('required: true');
  }
  members.push(`description: ${JSON.stringify(flag.description)}`);

  return `{ ${members.join(', ')} }, `;
}

function bodyKind(operation) {
  if (operation.body === undefined) {
    return 'none';
  }

  return operation.body.required === true ? 'required' : 'optional';
}

/** `listTrackers` types as `list-trackers`, the name the CLI answers to. */
function kebab(id) {
  return id.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
}

/** `/surfaces/{id}/checks/{key}` reads back as a template literal, each value escaped. */
function template(path) {
  return '`' + path.replace(/\{(\w+)\}/g, (_, name) => `\${segment('${name}', ${name})}`) + '`';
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
