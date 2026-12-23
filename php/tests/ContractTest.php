<?php

declare(strict_types=1);

namespace Epovest\Tests;

use Epovest\Client;
use PHPUnit\Framework\Attributes\Test;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Yaml\Yaml;

/**
 * Le SDK contre sa SOURCE, `docs/openapi.yaml`.
 *
 * Le fichier generique est reecrit par `composer generate`, et la CI rejoue le script pour verifier
 * que ce qui est committe est ce qu'il produit. Ce test-ci garde l'autre bout : ce que la classe
 * EXPOSE doit nommer exactement les operations de la description. Un SDK qui derive du contrat est
 * pire que pas de SDK, parce qu'on le croit.
 */
final class ContractTest extends TestCase
{
    private const VERBS = ['get', 'post', 'put', 'patch', 'delete'];

    private const TRANSPORT = ['__construct', '__debugInfo', 'request', 'paginate'];

    /**
     * @return array<string, mixed>
     */
    private static function spec(): array
    {
        return Yaml::parseFile(__DIR__.'/../../../docs/openapi.yaml');
    }

    /**
     * @return list<string>
     */
    private static function operationIds(): array
    {
        $names = [];
        foreach (self::spec()['paths'] as $item) {
            foreach (self::VERBS as $verb) {
                if (isset($item[$verb])) {
                    $names[] = $item[$verb]['operationId'];
                }
            }
        }

        sort($names);

        return $names;
    }

    #[Test]
    public function the_client_carries_one_method_per_operation_and_nothing_else(): void
    {
        $methods = [];
        foreach ((new \ReflectionClass(Client::class))->getMethods(\ReflectionMethod::IS_PUBLIC) as $method) {
            if (!\in_array($method->getName(), self::TRANSPORT, true)) {
                $methods[] = $method->getName();
            }
        }

        sort($methods);

        self::assertSame(self::operationIds(), $methods);
    }

    #[Test]
    public function every_operation_of_the_description_is_described_to_the_caller(): void
    {
        foreach (self::spec()['paths'] as $path => $item) {
            foreach (self::VERBS as $verb) {
                $operation = $item[$verb] ?? null;
                if (null === $operation) {
                    continue;
                }

                $where = strtoupper($verb).' '.$path;
                self::assertNotSame('', (string) ($operation['summary'] ?? ''), $where);
                self::assertContains($operation['x-scope'] ?? null, ['read', 'write'], $where);
            }
        }
    }

    /**
     * Une seule capacite, un seul nom : l'agent qui passe du MCP au SDK ne reapprend rien. Le nom
     * d'outil est en snake_case, le nom de methode en camelCase, et c'est la MEME chaine.
     */
    #[Test]
    public function the_method_names_are_the_mcp_tool_names(): void
    {
        foreach (self::spec()['paths'] as $item) {
            foreach (self::VERBS as $verb) {
                $tool = $item[$verb]['x-mcp-tool'] ?? null;
                if (null === $tool) {
                    continue;
                }

                $camel = lcfirst(str_replace(' ', '', ucwords(str_replace('_', ' ', (string) $tool))));
                self::assertTrue(method_exists(Client::class, $camel), $tool);
            }
        }
    }
}
