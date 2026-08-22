<?php

declare(strict_types=1);

namespace Epovest\Tests;

use Psr\Http\Client\ClientExceptionInterface;
use Psr\Http\Client\ClientInterface;
use Psr\Http\Message\RequestInterface;
use Psr\Http\Message\ResponseInterface;

/**
 * A PSR-18 client that answers what it was queued with, and records what it was asked.
 *
 * Nothing reaches the network: every case of the suite is a shape the API really answers with,
 * described in `docs/openapi.yaml`.
 */
final class FakeHttpClient implements ClientInterface
{
    /** @var list<RequestInterface> */
    public array $calls = [];

    /** @var list<ResponseInterface|ClientExceptionInterface> */
    private array $queue;

    /**
     * @param ResponseInterface|ClientExceptionInterface ...$answers
     */
    public function __construct(...$answers)
    {
        $this->queue = array_values($answers);
    }

    public function sendRequest(RequestInterface $request): ResponseInterface
    {
        $this->calls[] = $request;

        $answer = array_shift($this->queue);
        if (null === $answer) {
            throw new \LogicException('Unexpected call to '.$request->getUri());
        }

        if ($answer instanceof ClientExceptionInterface) {
            throw $answer;
        }

        return $answer;
    }
}
