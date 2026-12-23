<?php

declare(strict_types=1);

namespace Epovest;

/**
 * A refusal of the API, carrying the envelope it answers with.
 *
 * `$error->errorCode` is the slug (`insufficient_credits`, `not_editable`, `duplicate`...): branch on
 * it rather than on the message, which is written for a person. The fields an envelope adds next to
 * the two of the envelope stay readable in `$error->body`, such as `top_up_url` on a `402`,
 * `keyword_cap` on a `409 keyword_cap_reached` or `violations` on a `422 validation_failed`.
 *
 * The slug is `errorCode` and not `code`, which the other Epovest SDKs call it: `$code` is already
 * an integer on every `Throwable`, and PHP forbids redeclaring it. `getCode()` therefore answers the
 * HTTP status, like `$status`.
 */
final class ApiException extends \RuntimeException
{
    /**
     * @param int                  $status     the HTTP status of the answer
     * @param string               $errorCode  the slug of the refusal, `http_error` when the answer carried no envelope,
     *                                         `invalid_response` when a successful answer was not JSON
     * @param array<string, mixed> $body       the decoded answer, envelope and everything it carries next to it
     * @param int|null             $retryAfter the seconds the API asked to wait, when it did
     */
    public function __construct(
        public readonly int $status,
        public readonly string $errorCode,
        string $message,
        public readonly array $body = [],
        public readonly ?int $retryAfter = null,
    ) {
        parent::__construct($message, $status);
    }
}
