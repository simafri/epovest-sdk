# epovest

The official JavaScript and TypeScript SDK for the [Epovest](https://epovest.com) API.

With Epovest, businesses make AIs recommend them. From the questions their customers ask to the
sources that shape the answers, everything is measured, dated and verifiable. And everything leads to
action: where to appear, what to fix, and proof of what changed.

The assistants it measures are ChatGPT, Claude, Gemini, Perplexity, Mistral and Grok.

The whole REST API v1 is here, one method per route, generated from the OpenAPI 3.1 description the
API serves at [epovest.com/docs/openapi.json](https://epovest.com/docs/openapi.json).

- Fully typed: request bodies, query parameters and responses, from the description itself.
- Zero runtime dependencies, on the platform `fetch`. Node 18 and above, Bun, Deno, workers, browsers.
- ESM and CommonJS.

## Install

```bash
npm install epovest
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

```ts
const epovest = new Epovest({
  apiKey: process.env.EPOVEST_API_KEY!,
  timeoutMs: 30_000, // 0 waits as long as it takes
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

A request that never reached Epovest throws an `EpovestConnectionError`, whose `cause` carries what
the platform reported.

**Retries.** A `429 rate_limited` is sent again whatever the verb, after the wait the `Retry-After`
header names: the budget refuses the call before it runs. A network failure or a `5xx` is sent again
on reads alone, so a write that may have landed is yours to replay, when you decide it should be.
`maxRetries` sets how many times, and `0` turns it off.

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
