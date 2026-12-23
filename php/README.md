# epovest/epovest-php

The official PHP SDK for the [Epovest](https://epovest.com) API. The manifest of this package is the
[`composer.json`](../composer.json) at the root of the repository, so Composer and Packagist read one
package from one repository, and the code lives here.

```bash
composer require epovest/epovest-php
```

PHP 8.1 and above. The HTTP client is anything that speaks PSR-18: pass one, or let discovery find
the one your project already has (Guzzle, Symfony HttpClient, and the rest).

```php
use Epovest\ApiException;
use Epovest\Client;

$epovest = new Client(apiKey: getenv('EPOVEST_API_KEY'));

$trackers = $epovest->listTrackers()['trackers'];

$tracker = $epovest->createTracker([
    'title' => 'Market watch',
    'prompts' => ['Which GEO tracking solution should I choose?'],
    'engines' => ['chatgpt', 'claude'],
    'frequency' => 'weekly',
    'resolution' => 'hd',
    'keywords' => [['keyword' => 'Epovest', 'favorite' => true]],
    'analysts' => ['keyword_presence'],
])['tracker'];

try {
    $epovest->startTracker($tracker['id']);
} catch (ApiException $error) {
    if ('insufficient_credits' === $error->errorCode) {
        // The answer carries what a survey costs, what is available, and where to top up.
        echo $error->body['top_up_url'];
    }
    throw $error;
}
```

70 methods, named after the operation they wrap, and the name is the one the MCP tool carries:
`listTrackers`, `getResults`, `surveyNow`, `tickSurfaceChecklist`, `topupCredits`. Path parameters
come first, the query parameters follow as named arguments, and a request body is an array:

```php
$epovest->getResponses($trackerId, engine: 'claude', tone: 'negative');
$epovest->updateSurface($surfaceId, body: ['languages' => ['en', 'pt-br']]);
```

The parameters keep the names the API gives them, `per_page` and not `perPage`: one thing, one name,
whichever surface you read.

## Your own HTTP client

The client you pass carries the timeout, the proxy and the instrumentation. Give it a timeout, since
Guzzle waits as long as it takes when none is set:

```php
$epovest = new Client(
    apiKey: getenv('EPOVEST_API_KEY'),
    maxRetries: 2,
    headers: ['User-Agent' => 'acme-reporting/2.1'],
    httpClient: new \GuzzleHttp\Client(['timeout' => 30]),
);
```

The key opens your account: keep it on your server, in an environment variable or a secret store.

## Pagination

`GET /sources`, `GET /trackers/{id}/responses` and `GET /usage` are paginated, and `page` is
**clamped**: asking for page 99 of 3 answers page 3. `paginate` reads that the way the API intends,
and stops on the last page:

```php
foreach ($epovest->paginate(fn (int $page) => $epovest->listSources(page: $page, per_page: 100)) as $answer) {
    foreach ($answer['sources'] as $source) {
        echo $source['domain'], "\n";
    }
}
```

## Errors

A refused call throws an `Epovest\ApiException` carrying `$error->errorCode`, the slug of the
refusal: branch on it rather than on the message, which is written for a person. Everything the
envelope carries next to the two of the envelope stays readable in `$error->body`.

The slug is `errorCode` and not `code`, which the other Epovest SDKs call it: `$code` is already an
integer on every `Throwable`, and PHP forbids redeclaring it. `getCode()` therefore answers the HTTP
status, like `$error->status`.

A request that got no whole answer from Epovest throws an `Epovest\ConnectionException`. An answer
that is not the JSON the API speaks, the sign-in page of a proxy for instance, throws an
`ApiException` whose `errorCode` is `invalid_response`.

**Retries.** A `429 rate_limited` is sent again whatever the verb, after the wait the `Retry-After`
header names: the budget refuses the call before it runs. A network failure or a `5xx` is sent again
on reads alone, so a write that may have landed is yours to replay, when you decide it should be.
When the header asks for more than 60 seconds, the refusal is thrown at once, and `retryAfter` says how
long to wait. `maxRetries` sets how many times, and `0` turns it off.

## Working on this package

```bash
composer install
composer check   # generate, PHPStan, PHPUnit
```

`php/src/Generated/Operations.php` is written by `composer generate` from `docs/openapi.yaml` in the
application repository: correct the description, never the generated file.
