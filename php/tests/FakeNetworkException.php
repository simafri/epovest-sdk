<?php

declare(strict_types=1);

namespace Epovest\Tests;

use Psr\Http\Client\ClientExceptionInterface;

/**
 * Ce qu'un client PSR-18 leve quand la requete n'arrive pas : le contrat est l'INTERFACE, et le SDK
 * ne connait qu'elle. Le declarer ici evite de dependre de l'implementation d'un client particulier.
 */
final class FakeNetworkException extends \RuntimeException implements ClientExceptionInterface
{
}
