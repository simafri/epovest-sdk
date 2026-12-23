<?php

declare(strict_types=1);

namespace Epovest;

use Epovest\Generated\Operations;
use Http\Discovery\Psr17FactoryDiscovery;
use Http\Discovery\Psr18ClientDiscovery;
use Psr\Http\Client\ClientExceptionInterface;
use Psr\Http\Client\ClientInterface;
use Psr\Http\Message\RequestFactoryInterface;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\StreamFactoryInterface;

/**
 * The Epovest API, one method per operation.
 *
 * ```php
 * $epovest = new Epovest\Client(apiKey: getenv('EPOVEST_API_KEY'));
 * $trackers = $epovest->listTrackers()['trackers'];
 * ```
 *
 * The 70 methods come from {@see Operations}, generated from `docs/openapi.yaml`. This class is the
 * only hand-written runtime code of the SDK: it is where a behaviour is decided, and the generated
 * layer never argues with it.
 *
 * The HTTP client is anything that speaks PSR-18: pass one, or let discovery find the one already
 * installed (Guzzle, Symfony HttpClient, and the rest).
 */
final class Client
{
    use Operations;

    /**
     * The version this client announces in its `User-Agent`. The release that carries it is tagged
     * `v<VERSION>` on the public repository, and the script that sets the tag refuses another number.
     */
    public const VERSION = '1.1.0';

    /** The canonical base URL of the REST API v1. */
    public const DEFAULT_BASE_URL = 'https://api.epovest.com/v1';

    private const RETRYABLE_STATUSES = [429, 500, 502, 503, 504];

    /**
     * The longest `Retry-After` the client waits out on its own. The per-minute budget of the API
     * always fits in it; a daily one, such as the support channel, asks for hours, and a program
     * frozen for hours is not an answer: the refusal is thrown at once, with `retryAfter` on it.
     */
    private const MAX_RETRY_AFTER = 60;

    private readonly string $apiKey;
    private readonly string $baseUrl;
    private readonly int $maxRetries;
    private readonly ClientInterface $http;
    private readonly RequestFactoryInterface $requests;
    private readonly StreamFactoryInterface $streams;

    /** @var array<string, string> */
    private readonly array $headers;

    /**
     * @param string                $apiKey     the API key of the account, `epo_...`, created by its owner in the app
     * @param int                   $maxRetries how many times a refused request is sent again; `0` turns it off
     * @param array<string, string> $headers    headers added to every request, such as a `User-Agent` of your own in
     *                                          place of the default one; `Authorization` and `Accept` belong to the client
     * @param ClientInterface|null  $httpClient the PSR-18 client to send with, which carries the timeout: left out,
     *                                          discovery finds the one the project already has, with its own defaults
     */
    public function __construct(
        #[\SensitiveParameter] string $apiKey,
        string $baseUrl = self::DEFAULT_BASE_URL,
        int $maxRetries = 2,
        array $headers = [],
        ?ClientInterface $httpClient = null,
        ?RequestFactoryInterface $requestFactory = null,
        ?StreamFactoryInterface $streamFactory = null,
    ) {
        if ('' === trim($apiKey)) {
            throw new \InvalidArgumentException(
                'An Epovest API key is required: create one in the app, at /account/api-keys.'
            );
        }

        $this->apiKey = trim($apiKey);
        $this->baseUrl = rtrim($baseUrl, '/');
        $this->maxRetries = max(0, $maxRetries);
        $this->http = $httpClient ?? Psr18ClientDiscovery::find();
        $this->requests = $requestFactory ?? Psr17FactoryDiscovery::findRequestFactory();
        $this->streams = $streamFactory ?? Psr17FactoryDiscovery::findStreamFactory();
        $this->headers = $headers;
    }

    /**
     * What `var_dump` and `print_r` show: the settings of the client, never the key.
     *
     * @return array<string, mixed>
     */
    public function __debugInfo(): array
    {
        return ['apiKey' => '(hidden)', 'baseUrl' => $this->baseUrl, 'maxRetries' => $this->maxRetries];
    }

    /**
     * Walks a paginated route page by page, and stops where the API says the last page is.
     *
     * `page` is CLAMPED and never rejected, so asking for page 99 of 3 answers page 3: a loop that
     * stops on an empty answer never stops. This one stops on `pagination.page >= pagination.pages`,
     * which is the reading the API asks for.
     *
     * ```php
     * foreach ($epovest->paginate(fn (int $page) => $epovest->listSources(page: $page)) as $answer) {
     *     foreach ($answer['sources'] as $source) {
     *         echo $source['domain'], "\n";
     *     }
     * }
     * ```
     *
     * @param callable(int): array<string, mixed> $read
     *
     * @return \Generator<int, array<string, mixed>>
     */
    public function paginate(callable $read): \Generator
    {
        $page = 1;

        while (true) {
            /** @var array<string, mixed> $answer */
            $answer = $read($page);
            yield $answer;

            /** @var array{page: int, pages: int} $pagination */
            $pagination = $answer['pagination'] ?? ['page' => 1, 'pages' => 1];
            if ($pagination['page'] >= $pagination['pages']) {
                return;
            }

            $page = $pagination['page'] + 1;
        }
    }

    /**
     * Sends one request and gives back its decoded body. The generated methods all come down to this.
     *
     * @param array<string, mixed> $query
     * @param array<string, mixed> $body
     *
     * @return array<string, mixed>
     *
     * @throws ApiException        the API refused the call, and `$error->errorCode` names the refusal
     * @throws ConnectionException the request got no whole answer from Epovest
     */
    public function request(string $method, string $path, array $query = [], ?array $body = null): array
    {
        $url = $this->baseUrl.$path.self::queryString($query);
        $payload = null === $body ? null : json_encode($body, \JSON_THROW_ON_ERROR);

        for ($attempt = 0; ; ++$attempt) {
            $request = $this->requests->createRequest($method, $url)
                ->withHeader('User-Agent', 'epovest-php/'.self::VERSION);

            foreach ($this->headers as $name => $value) {
                $request = $request->withHeader($name, $value);
            }

            // Last, so that no header of the caller takes the place of the key.
            $request = $request
                ->withHeader('Authorization', 'Bearer '.$this->apiKey)
                ->withHeader('Accept', 'application/json');

            if (null !== $payload) {
                $request = $request
                    ->withHeader('Content-Type', 'application/json')
                    ->withBody($this->streams->createStream($payload));
            }

            try {
                $response = $this->http->sendRequest($request);
                // The body is read HERE: some clients (Symfony HttpClient) answer as soon as the
                // headers are in, and a cut connection only shows while reading what follows.
                $text = (string) $response->getBody();
            } catch (ClientExceptionInterface|\RuntimeException $cause) {
                if ('GET' === $method && $attempt < $this->maxRetries) {
                    self::wait(self::backoff($attempt));
                    continue;
                }

                throw new ConnectionException(
                    sprintf(
                        '%s %s got no whole answer from Epovest%s.',
                        $method,
                        $path,
                        'GET' === $method ? '' : ', and it may have landed: read before you send it again',
                    ),
                    previous: $cause,
                );
            }

            $status = $response->getStatusCode();
            if ($status >= 200 && $status < 300) {
                return self::answered($status, $text, $method, $path);
            }

            $error = self::refusal($response, $text, $method, $path);
            if (!self::worthRetrying($error, $method, $attempt, $this->maxRetries)) {
                throw $error;
            }

            self::wait($error->retryAfter ?? self::backoff($attempt));
        }
    }

    /**
     * The query string: what was not set is left out, and a list is repeated.
     *
     * @param array<string, mixed> $query
     */
    private static function queryString(array $query): string
    {
        $pairs = [];
        foreach ($query as $key => $value) {
            if (null === $value) {
                continue;
            }

            foreach (\is_array($value) ? $value : [$value] as $one) {
                $pairs[] = rawurlencode($key).'='.rawurlencode(match (true) {
                    true === $one => 'true',
                    false === $one => 'false',
                    \is_scalar($one) => (string) $one,
                    default => throw new \InvalidArgumentException(sprintf(
                        'The query parameter `%s` takes a scalar, or a list of scalars.',
                        $key,
                    )),
                });
            }
        }

        return [] === $pairs ? '' : '?'.implode('&', $pairs);
    }

    /**
     * One value of a path, escaped so that it stays inside its own segment.
     *
     * An empty id, and the two names a URL reads as "here" and "above", are refused before anything
     * leaves: `/trackers/` is another route than `/trackers/{id}`, and it would answer in its place.
     */
    private static function segment(string $name, string $value): string
    {
        if ('' === trim($value) || '.' === $value || '..' === $value) {
            throw new \InvalidArgumentException(sprintf(
                'The path parameter `%s` takes an id, and got "%s".',
                $name,
                $value,
            ));
        }

        return rawurlencode($value);
    }

    /**
     * The body of a successful answer: nothing on an empty one, and JSON on the rest. An answer that
     * is not JSON is an ERROR and never an empty array, which would read as "nothing here".
     *
     * @return array<string, mixed>
     */
    private static function answered(int $status, string $text, string $method, string $path): array
    {
        if ('' === trim($text)) {
            return [];
        }

        return self::decode($text) ?? throw new ApiException(
            $status,
            'invalid_response',
            sprintf('%s %s answered %d with something other than JSON.', $method, $path, $status),
        );
    }

    /**
     * @return array<string, mixed>|null null when the text is not a JSON object
     */
    private static function decode(string $text): ?array
    {
        $decoded = json_decode($text, true);
        if (!\is_array($decoded)) {
            return null;
        }

        // Les cles sont des CHAINES, ce que le reste du SDK annonce : l'API repond un objet, et un
        // tableau JSON au premier niveau ressortirait indexe par des entiers.
        $body = [];
        foreach ($decoded as $key => $value) {
            $body[(string) $key] = $value;
        }

        return $body;
    }

    private static function refusal(ResponseInterface $response, string $text, string $method, string $path): ApiException
    {
        $body = self::decode($text) ?? [];

        $code = \is_string($body['error'] ?? null) ? $body['error'] : 'http_error';
        $message = \is_string($body['message'] ?? null)
            ? $body['message']
            : sprintf(
                '%s %s answered %d%s.',
                $method,
                $path,
                $response->getStatusCode(),
                $response->hasHeader('Location') ? ', a redirect to '.$response->getHeaderLine('Location') : '',
            );

        $header = $response->getHeaderLine('Retry-After');
        $retryAfter = 1 === preg_match('/^\d+$/', $header) ? (int) $header : null;

        return new ApiException($response->getStatusCode(), $code, $message, $body, $retryAfter);
    }

    /**
     * A `429` is sent again whatever the verb, since the budget refuses the call before it runs. A
     * `5xx` is sent again on reads alone: a write may well have landed before the answer went
     * missing, and sending it again would be deciding for the caller that it did not.
     */
    private static function worthRetrying(ApiException $error, string $method, int $attempt, int $maxRetries): bool
    {
        if ($attempt >= $maxRetries || !\in_array($error->status, self::RETRYABLE_STATUSES, true)) {
            return false;
        }
        if (($error->retryAfter ?? 0) > self::MAX_RETRY_AFTER) {
            return false;
        }

        return 429 === $error->status || 'GET' === $method;
    }

    private static function backoff(int $attempt): float
    {
        return min(8.0, 0.5 * 2 ** $attempt);
    }

    private static function wait(float $seconds): void
    {
        if ($seconds > 0) {
            usleep((int) round($seconds * 1_000_000));
        }
    }
}
