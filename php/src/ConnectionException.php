<?php

declare(strict_types=1);

namespace Epovest;

/**
 * A request that never reached the API: no answer, so nothing is known about what happened.
 */
final class ConnectionException extends \RuntimeException
{
}
