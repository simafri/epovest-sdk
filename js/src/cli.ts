/**
 * The `epovest` command: the whole REST API v1 on a command line, one command
 * per route.
 *
 *   epovest list-trackers
 *   epovest get-results 018f... --analyst keyword_presence
 *   epovest create-tracker --body @tracker.json
 *
 * The commands come from `src/commands.ts`, which the generator writes from
 * `docs/openapi.yaml`: a route added to the description gains its command, its
 * arguments and its flags without anyone writing one here. This file holds only
 * what a command line adds to the API, which is how a person types a call and
 * how a script reads the answer.
 *
 * It sends what it is given and lets the API be the judge of it: the values a
 * flag accepts are listed in `--help` for the person, and never checked here,
 * so a value the API accepts is never refused on the way out.
 */

import { readFileSync } from 'node:fs';

import { EpovestClient, EpovestConnectionError, EpovestError, VERSION, segment } from './client.js';
import { COMMANDS, type Command, type CommandParameter } from './commands.js';

/** What the process answers with, so a script can branch without reading the text. */
const EXIT = {
  /** The API answered. */
  ok: 0,
  /** The call did not succeed. A refusal of the API puts its envelope on stderr. */
  failed: 1,
  /** The command line was wrong, or no API key was given. */
  usage: 2,
  /** No whole answer came from Epovest, so nothing is known about what happened. */
  unreachable: 3,
} as const;

/** A command line that cannot be run: the message is for the person who typed it. */
class UsageError extends Error {}

const DOCS = 'https://epovest.com/docs/api.md';

// A reader that stops early (`epovest list-sources | head -1`) closes the pipe: that is the end of
// the job, not a failure to report.
process.stdout.on('error', (error: NodeJS.ErrnoException) => {
  if (error.code === 'EPIPE') {
    process.exit(EXIT.ok);
  }
  throw error;
});

void call(process.argv.slice(2)).catch(finish);

async function call(argv: string[]): Promise<void> {
  const first = argv[0];

  if (first === undefined || first === '--help' || first === '-h' || first === 'help') {
    const named = first === 'help' ? argv[1] : undefined;
    process.stdout.write(named === undefined ? overview() : detail(find(named)));
    return;
  }

  if (first === '--version') {
    process.stdout.write(`${VERSION}\n`);
    return;
  }

  const command = find(first);
  const rest = argv.slice(1);

  if (rest.includes('--help') || rest.includes('-h')) {
    process.stdout.write(detail(command));
    return;
  }

  const request = parse(command, rest);
  const client = new EpovestClient({
    apiKey: request.apiKey,
    ...(request.baseUrl === undefined ? {} : { baseUrl: request.baseUrl }),
    ...(request.timeoutMs === undefined ? {} : { timeoutMs: request.timeoutMs }),
    ...(request.maxRetries === undefined ? {} : { maxRetries: request.maxRetries }),
    headers: { 'User-Agent': `epovest-cli/${VERSION}` },
  });

  const answer = await client.request<unknown>(command.method, path(command, request.args), {
    query: request.query,
    ...(request.body === undefined ? {} : { body: request.body }),
  });

  if (answer !== undefined) {
    process.stdout.write(`${JSON.stringify(answer, null, request.compact ? undefined : 2)}\n`);
  }
}

/** Says what happened on stderr, and sets the code the shell reads. */
function finish(error: unknown): void {
  if (error instanceof UsageError) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = EXIT.usage;
    return;
  }

  if (error instanceof EpovestError) {
    // The slug and the message come first, so an answer without an envelope still says what happened.
    const envelope = { status: error.status, error: error.code, message: error.message, ...error.body };
    process.stderr.write(`${JSON.stringify(envelope, null, 2)}\n`);
    process.exitCode = EXIT.failed;
    return;
  }

  if (error instanceof EpovestConnectionError) {
    process.stderr.write(`${error.message}${because(error.cause)}\n`);
    process.exitCode = EXIT.unreachable;
    return;
  }

  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = EXIT.failed;
}

/** What the platform said, the deepest cause first: "fetch failed" alone names nothing. */
function because(cause: unknown): string {
  let deepest = cause;
  while (deepest instanceof Error && deepest.cause instanceof Error) {
    deepest = deepest.cause;
  }

  return deepest instanceof Error && deepest.message !== '' ? ` (${deepest.message})` : '';
}

interface Request {
  apiKey: string;
  baseUrl: string | undefined;
  timeoutMs: number | undefined;
  maxRetries: number | undefined;
  compact: boolean;
  args: string[];
  query: Record<string, string | string[] | boolean>;
  body: unknown;
}

/**
 * Reads a command line: the arguments of the route in the order it takes them,
 * its query parameters as flags, and the options that hold for every command.
 */
function parse(command: Command, argv: string[]): Request {
  const flags = new Map<string, CommandParameter>(command.query.map((parameter) => [parameter.name, parameter]));
  const query: Record<string, string | string[] | boolean> = {};
  const args: string[] = [];

  let apiKey = environment('EPOVEST_API_KEY') ?? '';
  let baseUrl = environment('EPOVEST_BASE_URL');
  let timeoutMs: number | undefined;
  let maxRetries: number | undefined;
  let compact = false;
  let rawBody: string | undefined;
  let positional = false;

  for (let index = 0; index < argv.length; index++) {
    const token = argv[index] as string;

    if (positional || !token.startsWith('-') || token === '-') {
      args.push(token);
      continue;
    }

    if (token === '--') {
      positional = true;
      continue;
    }

    const split = token.indexOf('=');
    const name = (split === -1 ? token : token.slice(0, split)).replace(/^--?/, '').replace(/_/g, '-');
    const inline = split === -1 ? undefined : token.slice(split + 1);
    const value = (): string => {
      if (inline !== undefined) {
        return inline;
      }

      const next = argv[++index];
      if (next === undefined) {
        throw new UsageError(`The flag --${name} takes a value. Try: epovest ${command.name} --help`);
      }

      return next;
    };

    switch (name) {
      case 'api-key':
        apiKey = value();
        continue;
      case 'base-url':
        baseUrl = value();
        continue;
      case 'timeout':
        timeoutMs = count(name, value());
        continue;
      case 'retries':
        maxRetries = count(name, value());
        continue;
      case 'compact':
        compact = inline === undefined ? true : inline !== 'false';
        continue;
      case 'body':
        rawBody = value();
        continue;
    }

    const parameter = flags.get(name.replace(/-/g, '_')) ?? flags.get(name);
    if (parameter === undefined) {
      throw new UsageError(
        `epovest ${command.name} takes no flag called --${name}.` +
          (command.query.length === 0
            ? ''
            : ` It takes ${list(command.query.map((one) => `--${one.name}`))}.`) +
          ` Try: epovest ${command.name} --help`,
      );
    }

    record(query, parameter, parameter.type === 'boolean' && inline === undefined ? 'true' : value());
  }

  if (apiKey === '') {
    throw new UsageError(
      'No API key. Set EPOVEST_API_KEY, or pass --api-key. The owner of the account creates one ' +
        'in the app, at /account/api-keys.',
    );
  }

  if (args.length !== command.args.length) {
    throw new UsageError(
      `epovest ${command.name} takes ${command.args.length === 0 ? 'no argument' : list(command.args.map((one) => `<${one.name}>`))}` +
        `, and got ${args.length}. Try: epovest ${command.name} --help`,
    );
  }

  const missing = command.query.filter((one) => one.required === true && query[one.name] === undefined);
  if (missing.length > 0) {
    throw new UsageError(
      `epovest ${command.name} takes ${list(missing.map((one) => `--${one.name}`))}` +
        `${missing[0]?.values === undefined ? '' : `, one of ${missing[0].values.join(', ')}`}.` +
        ` Try: epovest ${command.name} --help`,
    );
  }

  if (rawBody !== undefined && command.body === 'none') {
    throw new UsageError(`epovest ${command.name} takes no body. Try: epovest ${command.name} --help`);
  }

  if (rawBody === undefined && command.body === 'required') {
    throw new UsageError(
      `epovest ${command.name} takes a JSON body: pass it with --body, as text, as @file.json, ` +
        `or as - to read it from the input. Try: epovest ${command.name} --help`,
    );
  }

  return {
    apiKey,
    baseUrl,
    timeoutMs,
    maxRetries,
    compact,
    args,
    query,
    body: rawBody === undefined ? undefined : body(rawBody),
  };
}

/** Adds one value to the query, keeping every value a repeated flag carries. */
function record(query: Record<string, string | string[] | boolean>, parameter: CommandParameter, value: string): void {
  if (parameter.type === 'boolean') {
    query[parameter.name] = value !== 'false';
    return;
  }

  const held = query[parameter.name];
  if (held === undefined) {
    query[parameter.name] = parameter.type === 'array' ? [value] : value;
    return;
  }

  query[parameter.name] = Array.isArray(held) ? [...held, value] : [String(held), value];
}

/** A variable of the environment, an empty one counting as one that was never set. */
function environment(name: string): string | undefined {
  const held = process.env[name];

  return held === undefined || held.trim() === '' ? undefined : held;
}

function count(name: string, value: string): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new UsageError(`The flag --${name} takes a number of at least 0, and got ${JSON.stringify(value)}.`);
  }

  return parsed;
}

/** The JSON body, written on the line, held in a file, or read from the input. */
function body(raw: string): unknown {
  let text = raw;

  try {
    if (raw === '-') {
      text = decoded(readFileSync(0));
    } else if (raw.startsWith('@')) {
      text = decoded(readFileSync(raw.slice(1)));
    }
  } catch (error) {
    throw new UsageError(`Could not read the body: ${error instanceof Error ? error.message : String(error)}`);
  }

  try {
    return JSON.parse(text) as unknown;
  } catch (error) {
    throw new UsageError(`The body is not valid JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/** The text of a file, whatever Windows PowerShell wrote it as: UTF-8 with a mark, or UTF-16. */
function decoded(bytes: Buffer): string {
  const utf16 = bytes[0] === 0xff && bytes[1] === 0xfe;

  return bytes.toString(utf16 ? 'utf16le' : 'utf8').replace(/^\uFEFF/, '');
}

function path(command: Command, args: string[]): string {
  let index = 0;

  return command.path.replace(/\{(\w+)\}/g, (_, name: string) => {
    try {
      return segment(name, args[index++] as string);
    } catch (error) {
      throw new UsageError(`${(error as Error).message} Try: epovest ${command.name} --help`);
    }
  });
}

/** The command a name asks for, whether it is typed with dashes or with the underscores of its MCP tool. */
function find(name: string): Command {
  const wanted = name.toLowerCase().replace(/_/g, '-');
  const command = COMMANDS.find((one) => one.name === wanted);

  if (command !== undefined) {
    return command;
  }

  const near = COMMANDS.map((one) => one.name).filter(
    (one) => one.includes(wanted) || wanted.includes(one) || one.split('-').some((word) => wanted.includes(word)),
  );

  throw new UsageError(
    `There is no command called ${JSON.stringify(name)}.` +
      (near.length === 0 ? '' : ` Did you mean ${list(near.slice(0, 4))}?`) +
      ' Run epovest --help for the whole list.',
  );
}

function overview(): string {
  const lines = [
    'epovest: the Epovest API on a command line, one command per route.',
    '',
    'With Epovest, businesses make AIs recommend them: it measures how ChatGPT, Claude, Gemini,',
    'Perplexity, Mistral and Grok answer the questions a market asks, and gives the levers to',
    'shape those answers.',
    '',
    'Usage:',
    '  epovest <command> [arguments] [flags]',
    '  epovest help <command>',
    '',
    'The key comes from EPOVEST_API_KEY, or from --api-key. The answer is JSON on the output, so',
    'it pipes straight into jq.',
    '',
    'Options, on every command:',
    '  --api-key <key>    The API key of the account. Defaults to EPOVEST_API_KEY.',
    '  --base-url <url>   The base URL of the API. Defaults to EPOVEST_BASE_URL.',
    '  --body <json>      The JSON body: written here, as @file.json, or as - to read the input.',
    '  --timeout <ms>     Milliseconds before a request is abandoned. 0 waits as long as it takes.',
    '  --retries <n>      How many times a refused request is sent again.',
    '  --compact          One line of JSON instead of an indented document.',
    '  --help, -h         What a command does, what it takes and what its flags accept.',
    '  --version          The version of this CLI.',
    '',
    'It answers 0 when the API answered, 1 when the call did not succeed (a refusal puts its',
    'envelope on the error output), 2 when the command line was wrong, and 3 when the request',
    'got no whole answer from Epovest.',
    '',
    `Commands (${COMMANDS.length}):`,
  ];

  const width = Math.max(...COMMANDS.map((command) => command.name.length));

  for (const area of [...new Set(COMMANDS.map((command) => command.area))]) {
    lines.push('', `  ${area}`);

    for (const command of COMMANDS.filter((one) => one.area === area)) {
      lines.push(`    ${command.name.padEnd(width)}  ${command.summary}`);
    }
  }

  lines.push('', `Reference: ${DOCS}`, '');

  return lines.join('\n');
}

function detail(command: Command): string {
  const usage = [
    'epovest',
    command.name,
    ...command.args.map((one) => `<${one.name}>`),
    ...(command.body === 'none' ? [] : [command.body === 'required' ? '--body <json>' : '[--body <json>]']),
    ...command.query.filter((one) => one.required === true).map((one) => `--${one.name} <value>`),
    ...(command.query.every((one) => one.required === true) ? [] : ['[flags]']),
  ].join(' ');

  const lines = [`${command.name}: ${command.summary}`, '', `  ${usage}`, ''];

  if (command.description !== '') {
    lines.push(...wrap(command.description), '');
  }

  if (command.args.length > 0) {
    lines.push('Arguments:');
    for (const argument of command.args) {
      lines.push(...describe(`<${argument.name}>`, argument));
    }
    lines.push('');
  }

  if (command.query.length > 0) {
    lines.push('Flags:');
    for (const parameter of command.query) {
      lines.push(...describe(`--${parameter.name}${parameter.type === 'boolean' ? '' : ' <value>'}`, parameter));
    }
    lines.push('');
  }

  if (command.body !== 'none') {
    lines.push(
      'Body:',
      `  --body <json>       The JSON body of the call${command.body === 'optional' ? ', which this command can also do without' : ''}.`,
      '                      Written on the line, as @file.json, or as - to read the input.',
      `                      Its fields are described at ${DOCS}`,
      '',
    );
  }

  lines.push(
    `${command.method} ${command.path}. Scope: ${command.scope}.` +
      (command.tool === undefined ? '' : ` MCP tool: ${command.tool}.`),
    '',
  );

  return lines.join('\n');
}

function describe(head: string, parameter: CommandParameter): string[] {
  const lines: string[] = [];
  const text = parameter.description.replace(/\s+/g, ' ').trim();
  const accepted = parameter.values === undefined ? '' : `One of: ${parameter.values.join(', ')}.`;
  const said = [parameter.required === true ? 'Required.' : '', text, accepted]
    .filter((one) => one !== '')
    .join(' ');

  const wrapped = wrap(said === '' ? typeOf(parameter) : said, 76 - 22);
  lines.push(`  ${head.padEnd(20)}${wrapped[0] === undefined ? '' : wrapped[0].trim()}`);

  for (const line of wrapped.slice(1)) {
    lines.push(`  ${''.padEnd(20)}${line.trim()}`);
  }

  return lines;
}

function typeOf(parameter: CommandParameter): string {
  if (parameter.type === 'array') {
    return 'A list: repeat the flag to add values.';
  }

  return `${/^[aeiou]/.test(parameter.type) ? 'An' : 'A'} ${parameter.type}.`;
}

/**
 * Folds a text to the given width. The description of a route is soft wrapped in
 * `docs/openapi.yaml`, so a single newline there is a space here, and a blank
 * line is what separates two paragraphs.
 */
function wrap(text: string, width = 92): string[] {
  const lines: string[] = [];

  for (const paragraph of text.split(/\n\s*\n/)) {
    if (lines.length > 0) {
      lines.push('');
    }

    let line = '';

    for (const word of paragraph.replace(/\s+/g, ' ').trim().split(' ')) {
      if (line !== '' && `${line} ${word}`.length > width) {
        lines.push(line);
        line = word;
        continue;
      }

      line = line === '' ? word : `${line} ${word}`;
    }

    lines.push(line);
  }

  return lines;
}

/** `a`, `a and b`, `a, b and c`: a list the way a sentence says it. */
function list(items: string[]): string {
  if (items.length <= 1) {
    return items[0] ?? '';
  }

  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1] as string}`;
}
