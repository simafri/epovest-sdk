# epovest-sdk/go

The official Go SDK for the [Epovest](https://epovest.com) API.

With Epovest, businesses make AIs recommend them. From the questions their customers ask to the
sources that shape the answers, everything is measured, dated and verifiable. And everything leads to
action: where to appear, what to fix, and proof of what changed.

The assistants it measures are ChatGPT, Claude, Gemini, Perplexity, Mistral and Grok.

The whole REST API v1 is here, one method per route, generated from the OpenAPI 3.1 description the
API serves at [epovest.com/docs/openapi.json](https://epovest.com/docs/openapi.json).

- No dependencies: the standard library alone, so it drops into any build.
- Typed: every named object of the API is a Go type, and every method answers its own.
- Query parameters are a struct per operation, so your editor lists them and what is left at `nil`
  is left out of the request.
- Every call takes a `context.Context`, so a timeout or a cancellation reaches the request.

## Install

```bash
go get github.com/simafri/epovest-sdk/go
```

Go 1.22 and above. The import path ends in `go`, so name it in the import:

```go
import epovest "github.com/simafri/epovest-sdk/go"
```

## Quickstart

```go
package main

import (
        "context"
        "fmt"
        "log"
        "os"

        epovest "github.com/simafri/epovest-sdk/go"
)

func main() {
        client, err := epovest.New(os.Getenv("EPOVEST_API_KEY"))
        if err != nil {
                log.Fatal(err)
        }

        ctx := context.Background()

        // What is already measured
        trackers, err := client.ListTrackers(ctx, epovest.ListTrackersParams{})
        if err != nil {
                log.Fatal(err)
        }

        for _, tracker := range trackers.Trackers {
                fmt.Printf("%s: %s\n", tracker.Title, tracker.Status)
        }

        // Set up a new measurement, and start it
        created, err := client.CreateTracker(ctx, map[string]any{
                "title":      "Market watch",
                "prompts":    []string{"Which GEO tracking solution should I choose?"},
                "engines":    []string{"chatgpt", "claude"},
                "frequency":  "weekly",
                "resolution": "hd",
                "keywords":   []map[string]any{{"keyword": "Epovest", "favorite": true}},
                "analysts":   []string{"keyword_presence", "share_of_voice"},
        })
        if err != nil {
                log.Fatal(err)
        }

        if _, err := client.StartTracker(ctx, created.Tracker.ID); err != nil {
                log.Fatal(err)
        }
}
```

## Authentication

```go
client, err := epovest.New("epo_...")
```

Keys belong to an Epovest account and are created by its owner in the app, at
[app.epovest.com/account/api-keys](https://app.epovest.com/account/api-keys). Scopes are chosen at
creation: `read`, which every key has, and `write`, for creating and changing things. Each method
says the scope it takes in its documentation.

The options change what the transport does:

```go
client, err := epovest.New(
        os.Getenv("EPOVEST_API_KEY"),
        epovest.WithBaseURL("https://api.epovest.com/v1"),
        epovest.WithTimeout(30*time.Second),
        epovest.WithMaxRetries(2),
        epovest.WithHeader("X-Trace-Id", trace),
        epovest.WithHTTPClient(myClient),
)
```

## What you can call

One method per route, named after the capability it carries. The same name reads across the REST
API, the MCP server, the `epovest` command line and every other SDK, so an agent that moves from one
surface to another learns nothing twice.

```go
client.ListTrackers(ctx, epovest.ListTrackersParams{})
client.GetResults(ctx, trackerID, epovest.GetResultsParams{})
client.UpdateProjectCanon(ctx, projectID, body)
client.GetCredits(ctx)
```

A method takes its path parameters first, then its query struct when the route has query parameters,
then its body when the route takes one. It answers a pointer to its own response type and an error.

The full list, with what each route expects and answers, is in the
[API reference](https://epovest.com/docs/api.md).

## Pagination

`page` is clamped by the API and never rejected, so asking for page 99 of 3 answers page 3: a loop
that stops on an empty answer never stops. `Paginate` stops where the API says the last page is.

```go
err := epovest.Paginate(ctx,
        func(ctx context.Context, page int) (*epovest.ListSourcesResponse, error) {
                return client.ListSources(ctx, epovest.ListSourcesParams{Page: &page})
        },
        func(answer *epovest.ListSourcesResponse) bool {
                for _, source := range answer.Sources {
                        fmt.Println(source.Domain)
                }
                return true // false stops the walk
        },
)
```

## Errors

A refusal of the API comes back as `*epovest.APIError`, carrying the envelope it answers with.
Branch on `Code`, the slug, rather than on `Message`, which is written for a person.

```go
_, err := client.StartTracker(ctx, id)

var refusal *epovest.APIError
if errors.As(err, &refusal) {
        if refusal.Code == "insufficient_credits" {
                fmt.Println("Top up here:", refusal.Body["top_up_url"])
        }
}
```

`*epovest.ConnectionError` is the other one: the request got no whole answer from the API, so nothing
is known about what happened, and in particular not whether a write landed. An answer that is not the
JSON the API speaks, the sign-in page of a proxy for instance, is an `*epovest.APIError` whose `Code`
is `invalid_response`.

A request worth sending again is sent again, twice by default. A `429` is sent again whatever the
verb, after the wait its `Retry-After` names, since the budget refuses the call before it runs; past
60 seconds the refusal comes back at once, with `RetryAfter` on it. A `5xx` is sent again on reads
alone, because a write may well have landed before the answer went missing.

## Also available as MCP

The same surface is served as MCP tools at `https://mcp.epovest.com/mcp`, for agents that speak the
Model Context Protocol. Same keys, same names, same scopes. Connecting an assistant:
[epovest.com/docs/setup.md](https://epovest.com/docs/setup.md).

## Reference

- API and MCP reference: [epovest.com/docs/api.md](https://epovest.com/docs/api.md)
- OpenAPI 3.1 description: [epovest.com/docs/openapi.json](https://epovest.com/docs/openapi.json)
- Task recipes for an agent: [epovest.com/docs/recipes.md](https://epovest.com/docs/recipes.md)

## It is generated

`models_gen.go`, `responses_gen.go` and `operations_gen.go` are written from the OpenAPI description
by `scripts/generate`, and the continuous integration replays it and refuses a difference: what is
published is what the description says. Corrections go to the description, in the application
repository, never to the generated files.

The generator is a module of its own, so the published module keeps no dependency at all.

## License

MIT. Epovest is a brand operated by Sels de Rehy, LLC, a limited liability company incorporated in
the State of Delaware, United States.
