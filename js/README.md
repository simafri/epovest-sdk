# epovest

The official JavaScript and TypeScript SDK, and command line, for the [Epovest](https://epovest.com)
API.

With Epovest, businesses make AIs recommend them. From the questions their customers ask to the
sources that shape the answers, everything is measured, dated and verifiable. And everything leads to
action: where to appear, what to fix, and proof of what changed.

The assistants it measures are ChatGPT, Claude, Gemini, Perplexity, Mistral and Grok.

The whole REST API v1 is here, one method per route, generated from the OpenAPI 3.1 description the
API serves at [epovest.com/docs/openapi.json](https://epovest.com/docs/openapi.json).

- Fully typed: request bodies, query parameters and responses, from the description itself.
- Zero runtime dependencies, on the platform `fetch`. Node 18 and above, Bun, Deno, Cloudflare Workers.
- ESM and CommonJS.
- The same 70 routes on the command line, for a shell, a cron or a CI job.

## Install

```bash
npm install epovest
```

The package also carries the `epovest` command. Run it without installing anything:

```bash
npx epovest list-trackers
```

## Quickstart

```ts
import { Epovest } from 'epovest';

const epovest = new Epovest({ apiKey: process.env.EPOVEST_API_KEY! });

// What is already measured
const { trackers } = await epovest.listTrackers();

// Set up a new measurement, and start it
const { tracker } = await epovest.createTracker({
  body: {
    title: 'Market watch',
    prompts: ['Which GEO tracking solution should I choose?'],
    engines: ['chatgpt', 'claude'],
    frequency: 'weekly',
    resolution: 'hd',
    keywords: [{ keyword: 'Epovest', favorite: true }],
    analysts: ['keyword_presence', 'share_of_voice'],
  },
});

await epovest.startTracker(tracker.id);

// Read the series
const { scores } = await epovest.getResults(tracker.id, {
  query: { analyst: 'keyword_presence' },
});
```

## Authentication

Every call carries an API key of your account. The owner creates one in the app, at
`/account/api-keys`; the secret starts with `epo_` and is shown once, at creation.

Scopes are chosen at creation: `read`, which every key has, and `write`, for creating and changing
things. Each method of this SDK names the scope it takes in its documentation, so your editor tells
you before the call does.

The key opens your account: keep it on your server, in an environment variable or a secret store.

```ts
const epovest = new Epovest({
  apiKey: process.env.EPOVEST_API_KEY!,
  timeoutMs: 30_000, // the whole answer included; 0 waits as long as it takes
  maxRetries: 2,
  headers: { 'User-Agent': 'acme-dashboard/2.1' },
});
```

## What you can call

70 methods, named after the operation they wrap:

| Area | Methods |
|---|---|
| Trackers | `listTrackers`, `getTracker`, `createTracker`, `updateTracker`, `startTracker`, `surveyNow`, `pauseTracker`, `archiveTracker` |
| Results | `listSurveys`, `getResults`, `getResponses` |
| Keyword discovery | `listKeywordDiscoveries`, `acceptKeywordDiscovery`, `dismissKeywordDiscovery`, `restoreKeywordDiscovery` |
| Projects and canon | `listProjects`, `createProject`, `renameProject`, `getCanon`, `updateProjectCanon`, `archiveProject`, `getLinkTargets`, `setLinkTargets` |
| Surfaces | `listSurfaces`, `createSurface`, `updateSurface`, `tickSurfaceChecklist`, `addSurfaceCheck`, `updateSurfaceCheck`, `deleteSurfaceCheck`, `restoreSurfaceCheck`, `deleteSurface`, `restoreSurface`, `convertSurfaceToCorroboration` |
| Corroborations | `listCorroborations`, `createCorroboration`, `updateCorroboration`, `verifyCorroboration`, `setRegistryMonitoring`, `archiveCorroboration`, `convertCorroborationToSurface`, `listCorroborationCandidates`, `dismissCorroborationCandidate` |
| Logbook | `getLogbook`, `createLogbookEntry`, `updateLogbookEntry`, `deleteLogbookEntry`, `restoreLogbookEntry` |
| Quests | `listQuests`, `createQuest`, `updateQuest`, `completeQuest`, `dismissQuest`, `reopenQuest` |
| Competitor scans | `listCompetitorScans`, `getCompetitorScan`, `createCompetitorScan`, `startCompetitorScan`, `updateCompetitorScan` |
| Atlas of sources | `listSources`, `getSource`, `listSourceChannels` |
| Account, credits, usage | `getAccountSettings`, `updateAccountSettings`, `getCredits`, `topupCredits`, `getUsage` |
| Support | `contactSupport`, `listSupportThreads`, `getSupportThread` |

Path parameters come first, then a single options object: `query` for the query string, `body` for
the JSON body, plus `signal` and `headers`.

```ts
await epovest.updateSurface(surfaceId, { body: { languages: ['en', 'pt-br'] } });
await epovest.getResponses(trackerId, { query: { engine: 'claude', tone: 'negative' } });
```

## Types

Every object of the API is exported, so you can hold one without unwrapping a call:

```ts
import type { Tracker, Score, Surface, Corroboration, Credits } from 'epovest';

function shortfall(credits: Credits): number {
  return Math.max(0, credits.min_topup_minor - credits.available_minor);
}
```

The request and response types of any operation are reachable by its name:

```ts
import type { BodyOf, QueryOf, ResultOf } from 'epovest';

type NewTracker = BodyOf<'createTracker'>;
type Atlas = ResultOf<'listSources'>;
type ResponseFilters = QueryOf<'getResponses'>;
```

## Pagination

`GET /sources`, `GET /trackers/{id}/responses` and `GET /usage` are paginated, and `page` is
**clamped**: asking for page 99 of 3 answers page 3. `paginate` reads that the way the API intends,
and stops on the last page:

```ts
for await (const page of epovest.paginate((page) => epovest.listSources({ query: { page, per_page: 100 } }))) {
  for (const source of page.sources) {
    console.log(source.domain, source.engines);
  }
}
```

## Errors

A refused call throws an `EpovestError` carrying the slug of the refusal. Branch on `code`, which is
stable, rather than on the message, which is written for a person. Everything the envelope carries
next to the two of the envelope stays readable in `body`:

```ts
import { Epovest, EpovestError } from 'epovest';

try {
  await epovest.startTracker(trackerId);
} catch (error) {
  if (error instanceof EpovestError && error.code === 'insufficient_credits') {
    // The answer carries what a survey costs, what is available, and where to top up.
    console.log(error.body.cost_per_survey_minor, error.body.available_minor, error.body.top_up_url);
  }
  throw error;
}
```

A request that got no whole answer from Epovest throws an `EpovestConnectionError`, whose `cause`
carries what the platform reported. An answer that is not the JSON the API speaks, the sign-in page
of a proxy for instance, throws an `EpovestError` whose `code` is `invalid_response`.

**Retries.** A `429 rate_limited` is sent again whatever the verb, after the wait the `Retry-After`
header names: the budget refuses the call before it runs. A network failure or a `5xx` is sent again
on reads alone, so a write that may have landed is yours to replay, when you decide it should be.
When the header asks for more than 60 seconds, the refusal is thrown at once, and `retryAfter` says how
long to wait. `maxRetries` sets how many times, and `0` turns it off.

## On the command line

The package installs the `epovest` command, which is the same 70 routes with one command each. The
name of a command is the name of its method, in kebab-case, and the name of its MCP tool works just
as well, so `get-results` and `get_results` are the same call.

```bash
export EPOVEST_API_KEY=epo_...

epovest list-trackers
epovest get-tracker 018f2c1e-...
epovest get-results 018f2c1e-... --analyst keyword_presence --engine claude
epovest create-tracker --body @tracker.json
```

Arguments of the route come first, its query parameters are flags, and a JSON body is passed with
`--body`, written on the line, as `@file.json`, or as `-` to read the standard input:

```bash
jq '.title = "Market watch"' template.json | epovest create-tracker --body -
```

The answer is JSON on the standard output, indented for reading and on one line with `--compact`,
so it pipes straight into `jq`:

```bash
epovest list-sources --sort detections --per-page 100 --compact | jq -r '.sources[].domain'
```

### Finding your way

`epovest --help` lists every command grouped by area, and `epovest help <command>` says what one
takes, what each flag accepts and which MCP tool wraps it. Both read from the same OpenAPI
description the API serves, so they say what the API says:

```console
$ epovest help get-responses
get-responses: Read the raw answers of one engine

  epovest get-responses <id> --engine <value> [flags]

Flags:
  --engine <value>    Required. One of: chatgpt, claude, gemini, perplexity,
                      mistral, grok.
  --tone <value>      The answers where the sentiment analyst judged a
                      keyword mention with that tone, so a week's negative
                      answers come back in one call. One of: positive,
                      neutral, negative.
  ...

GET /trackers/{id}/responses. Scope: read. MCP tool: get_responses.
```

### Options, on every command

| Option | What it does |
|---|---|
| `--api-key <key>` | The API key. Defaults to `EPOVEST_API_KEY`. |
| `--base-url <url>` | The base URL of the API. Defaults to `EPOVEST_BASE_URL`. |
| `--body <json>` | The JSON body: written here, as `@file.json`, or as `-` for the standard input. |
| `--timeout <ms>` | Milliseconds before a request is abandoned. `0` waits as long as it takes. |
| `--retries <n>` | How many times a refused request is sent again. |
| `--compact` | One line of JSON instead of an indented document. |
| `--help`, `-h` | What a command does, what it takes and what its flags accept. |
| `--version` | The version of the command. |

### In a CI job

The command answers with a code a script can branch on, and a refusal of the API arrives on the
standard error as the envelope itself, so the slug stays readable in a log:

| Code | What happened |
|---|---|
| `0` | The API answered, and the answer is on the standard output. |
| `1` | The call did not succeed. A refusal of the API puts its envelope on the standard error. |
| `2` | The command line was wrong, or no API key was given. |
| `3` | The request got no whole answer from Epovest. A write may have landed: read before you send it again. |

```bash
code=0
scores=$(epovest get-results "$TRACKER" --analyst keyword_presence --compact) || code=$?

case $code in
  0) echo "$scores" | jq '.scores | length' ;;
  2) echo 'Check the command line.' >&2 ; exit 1 ;;
  *) echo 'Epovest did not answer the scores.' >&2 ; exit 1 ;;
esac
```

### In GitHub Actions

`npx` runs the command straight from the registry, so a workflow needs no install step of its own.
Put the key in a repository secret and read it from the environment:

```yaml
name: ai-visibility

on:
  schedule:
    - cron: '0 6 * * 1'
  workflow_dispatch:

jobs:
  measure:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/setup-node@v4
        with:
          node-version: '22'

      - name: Read the citation rate of the latest period
        env:
          EPOVEST_API_KEY: ${{ secrets.EPOVEST_API_KEY }}
          TRACKER: ${{ vars.EPOVEST_TRACKER_ID }}
        run: |
          rate=$(npx --yes epovest get-results "$TRACKER" --analyst keyword_presence --compact \
            | jq '[.scores[] | select(.favorite and .citation_rate != null)]
                  | sort_by(.period_start) | last | .citation_rate // empty')

          echo "Citation rate: ${rate:-not measured yet}" >> "$GITHUB_STEP_SUMMARY"
          awk -v rate="${rate:-0}" 'BEGIN { exit (rate >= 0.4 ? 0 : 1) }'
```

Two more shapes that fit a workflow: `epovest survey-now "$TRACKER"` measures on the day a release
goes out, and `epovest create-logbook-entry "$PROJECT" --body @release.json` records what changed,
so the curve carries the reason next to the date.

## Also available as MCP

The same surface is served as MCP tools at `https://mcp.epovest.com/mcp`, for agents that speak the
Model Context Protocol: one tool per route, the same keys and the same error envelopes. Each method
of this SDK names its tool in its documentation. See
[epovest.com/docs/api.md](https://epovest.com/docs/api.md).

## Reference

- API and MCP reference: [epovest.com/docs/api.md](https://epovest.com/docs/api.md)
- OpenAPI 3.1 description: [epovest.com/docs/openapi.json](https://epovest.com/docs/openapi.json)
- Task recipes for an agent: [epovest.com/docs/recipes.md](https://epovest.com/docs/recipes.md)
- Connecting an assistant: [epovest.com/docs/setup.md](https://epovest.com/docs/setup.md)
- Source of every Epovest SDK: [github.com/simafri/epovest-sdk](https://github.com/simafri/epovest-sdk)

## License

MIT
