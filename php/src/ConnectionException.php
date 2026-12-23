<?php

declare(strict_types=1);

namespace Epovest;

/**
 * A request that got no whole answer from the API: it may never have arrived, and it may have landed.
 * Read before you send a write again.
 */
final class ConnectionException extends \RuntimeException
{
}
