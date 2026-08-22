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

    /** The version this client announces in its `User-Agent`. Kept level with composer.json by a test. */
    public const VERSION = '1.0.0';

    /** The canonical base URL of the REST API v1. */
    public const DEFAULT_BASE_URL = 'https://api.epovest.com/v1';

    private const RETRYABLE_STATUSES = [429, 500, 502, 503, 504];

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
     * @param array<string, string> $headers    headers added to every request
     */
    public function __construct(
        string $apiKey,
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
        $this->headers = ['User-Agent' => 'epovest-php/'.self::VERSION] + $headers;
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
     * @throws ConnectionException the request never reached Epovest
     */
    public function request(string $method, string $path, array $query = [], ?array $body = null): array
    {
        $url = $this->baseUrl.$path.self::queryString($query);
        $payload = null === $body ? null : json_encode($body, \JSON_THROW_ON_ERROR);

        for ($attempt = 0; ; ++$attempt) {
            $request = $this->requests->createRequest($method, $url)
                ->withHeader('Authorization', 'Bearer '.$this->apiKey)
                ->withHeader('Accept', 'application/json');

            foreach ($this->headers as $name => $value) {
                $request = $request->withHeader($name, $value);
            }

            if (null !== $payload) {
                $request = $request
                    ->withHeader('Content-Type', 'application/json')
                    ->withBody($this->streams->createStream($payload));
            }

            try {
                $response = $this->http->sendRequest($request);
            } catch (ClientExceptionInterface $cause) {
                if ('GET' === $method && $attempt < $this->maxRetries) {
                    self::wait(self::backoff($attempt));
                    continue;
                }

                throw new ConnectionException(
                    sprintf('The request to %s %s did not reach Epovest.', $method, $path),
                    previous: $cause,
                );
            }

            $status = $response->getStatusCode();
            if ($status >= 200 && $status < 300) {
                return self::decode($response);
            }

            $error = self::refusal($response, $method, $path);
            if (!self::worthRetrying($status, $method, $attempt, $this->maxRetries)) {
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
     * @return array<string, mixed>
     */
    private static function decode(ResponseInterface $response): array
    {
        $text = (string) $response->getBody();
        if ('' === $text) {
            return [];
        }

        try {
            $decoded = json_decode($text, true, flags: \JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            return [];
        }

        if (!\is_array($decoded)) {
            return [];
        }

        // Les cles sont des CHAINES, ce que le reste du SDK annonce : l'API repond un objet, et un
        // tableau JSON au premier niveau ressortirait indexe par des entiers.
        $body = [];
        foreach ($decoded as $key => $value) {
            $body[(string) $key] = $value;
        }

        return $body;
    }

    private static function refusal(ResponseInterface $response, string $method, string $path): ApiException
    {
        $body = self::decode($response);

        $code = \is_string($body['error'] ?? null) ? $body['error'] : 'http_error';
        $message = \is_string($body['message'] ?? null)
            ? $body['message']
            : sprintf('%s %s answered %d.', $method, $path, $response->getStatusCode());

        $header = $response->getHeaderLine('Retry-After');
        $retryAfter = 1 === preg_match('/^\d+$/', $header) ? (int) $header : null;

        return new ApiException($response->getStatusCode(), $code, $message, $body, $retryAfter);
    }

    /**
     * A `429` is sent again whatever the verb, since the budget refuses the call before it runs. A
     * `5xx` is sent again on reads alone: a write may well have landed before the answer went
     * missing, and sending it again would be deciding for the caller that it did not.
     */
    private static function worthRetrying(int $status, string $method, int $attempt, int $maxRetries): bool
    {
        if ($attempt >= $maxRetries || !\in_array($status, self::RETRYABLE_STATUSES, true)) {
            return false;
        }

        return 429 === $status || 'GET' === $method;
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
