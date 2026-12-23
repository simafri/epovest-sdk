<?php

declare(strict_types=1);

/*
 * Rewrites the generated part of the SDK from `docs/openapi.yaml`.
 *
 *     composer generate
 *
 * One file comes out, and it is never edited by hand: `php/src/Generated/Operations.php`, the trait
 * `Client` uses. It carries one method per operation, named by its `operationId`, with its summary,
 * its query parameters spelled out as arguments, the shape of what it answers, the scope of API key
 * it takes and the name of the matching MCP tool.
 *
 * The description is the SOURCE, and the CI replays this script to check that what is committed is
 * what it produces: an SDK that drifts from the contract is worse than no SDK, because it is
 * believed.
 */

use Symfony\Component\Yaml\Yaml;

require __DIR__.'/../../vendor/autoload.php';

const VERBS = ['get', 'post', 'put', 'patch', 'delete'];
const SUCCESS = [200, 201];

$specPath = __DIR__.'/../../../docs/openapi.yaml';
$target = __DIR__.'/../src/Generated/Operations.php';

$spec = Yaml::parseFile($specPath);
$operations = collect($spec);

file_put_contents($target, render($operations));

printf(
    "Generated from %s: %d operations.\n",
    realpath($specPath),
    \count($operations),
);

/**
 * Every operation of the description, in the order the paths declare them.
 *
 * @param array<string, mixed> $spec
 *
 * @return list<array<string, mixed>>
 */
function collect(array $spec): array
{
    $found = [];

    foreach ($spec['paths'] as $path => $item) {
        foreach (VERBS as $verb) {
            $operation = $item[$verb] ?? null;
            if (null === $operation) {
                continue;
            }

            preg_match_all('/\{(\w+)\}/', (string) $path, $matches);

            $found[] = [
                'path' => $path,
                'method' => strtoupper($verb),
                'name' => $operation['operationId'],
                'summary' => $operation['summary'],
                'description' => $operation['description'] ?? '',
                'scope' => $operation['x-scope'],
                'tool' => $operation['x-mcp-tool'] ?? null,
                'params' => $matches[1],
                'query' => queryParameters($spec, $item, $operation),
                'body' => $operation['requestBody'] ?? null,
                'response' => successSchema($operation),
            ];
        }
    }

    return $found;
}

/**
 * The query parameters of an operation: the shared ones travel by reference (`Page`, `TrackerId`).
 *
 * @param array<string, mixed> $spec
 * @param array<string, mixed> $item
 * @param array<string, mixed> $operation
 *
 * @return list<array<string, mixed>>
 */
function queryParameters(array $spec, array $item, array $operation): array
{
    $parameters = [];

    foreach ([...$item['parameters'] ?? [], ...$operation['parameters'] ?? []] as $parameter) {
        if (isset($parameter['$ref'])) {
            $name = substr((string) $parameter['$ref'], strrpos((string) $parameter['$ref'], '/') + 1);
            $parameter = $spec['components']['parameters'][$name];
        }

        if ('query' === $parameter['in']) {
            $parameters[] = $parameter;
        }
    }

    return $parameters;
}

/**
 * What the operation answers when it succeeds.
 *
 * A route that answers 201 on a creation and 200 on a replay describes the same body twice: one
 * shape comes out. Two shapes that really differ leave the answer open rather than picking one.
 *
 * @param array<string, mixed> $operation
 *
 * @return array<string, mixed>|null
 */
function successSchema(array $operation): ?array
{
    $shapes = [];

    foreach (SUCCESS as $status) {
        $schema = $operation['responses'][$status]['content']['application/json']['schema'] ?? null;
        if (null !== $schema && !\in_array($schema, $shapes, true)) {
            $shapes[] = $schema;
        }
    }

    return 1 === \count($shapes) ? $shapes[0] : null;
}

/**
 * @param list<array<string, mixed>> $operations
 */
function render(array $operations): string
{
    $lines = [
        '<?php',
        '',
        'declare(strict_types=1);',
        '',
        'namespace Epovest\Generated;',
        '',
        '/**',
        ' * GENERATED FILE, do not edit: `composer generate` rewrites it from `docs/openapi.yaml`,',
        ' * the description of the API this SDK speaks.',
        ' *',
        ' * One method per operation, named by its `operationId`. The parameters keep the names the API',
        ' * gives them, `per_page` and not `perPage`: one thing, one name, whichever surface you read.',
        ' */',
        'trait Operations',
        '{',
        '    /**',
        '     * The transport, provided by the class that uses this trait.',
        '     *',
        '     * @param array<string, mixed> $query',
        '     * @param array<string, mixed> $body',
        '     *',
        '     * @return array<string, mixed>',
        '     */',
        '    abstract public function request(string $method, string $path, array $query = [], ?array $body = null): array;',
        '',
        '    /** One value of a path, escaped, provided by the class that uses this trait. */',
        '    abstract private static function segment(string $name, string $value): string;',
    ];

    foreach ($operations as $operation) {
        $lines[] = '';
        $lines = [...$lines, ...method($operation)];
    }

    $lines[] = '}';
    $lines[] = '';

    return implode("\n", $lines);
}

/**
 * @param array<string, mixed> $operation
 *
 * @return list<string>
 */
function method(array $operation): array
{
    $required = [];
    $optional = [];

    foreach ($operation['params'] as $name) {
        $required[] = 'string $'.$name;
    }

    foreach ($operation['query'] as $parameter) {
        $hint = phpType($parameter['schema'] ?? null);
        if ($parameter['required'] ?? false) {
            $required[] = $hint.' $'.$parameter['name'];
        } else {
            $optional[] = '?'.$hint.' $'.$parameter['name'].' = null';
        }
    }

    if (null !== $operation['body']) {
        if ($operation['body']['required'] ?? false) {
            $required[] = 'array $body';
        } else {
            $optional[] = '?array $body = null';
        }
    }

    $arguments = [...$required, ...$optional];
    $signature = implode(', ', $arguments);

    $url = [] === $operation['params']
        ? var_export($operation['path'], true)
        : "'".preg_replace('/\{(\w+)\}/', "'.self::segment('$1', \$$1).'", (string) $operation['path'])."'";
    // Un parametre en fin de chemin laisse une concatenation vide derriere lui.
    $url = str_replace(".''", '', $url);

    $call = ["        return \$this->request('{$operation['method']}', {$url}"];
    if ([] !== $operation['query']) {
        $pairs = array_map(
            static fn (array $p): string => "'{$p['name']}' => \${$p['name']}",
            $operation['query'],
        );
        $call[0] .= ', ['.implode(', ', $pairs).']';
    }
    if (null !== $operation['body']) {
        $call[0] .= ([] === $operation['query'] ? ', []' : '').', $body';
    }
    $call[0] .= ');';

    // Une signature qui deborde se lit un argument par ligne : le fichier est genere, il n'en est
    // pas moins lu.
    $head = \strlen("    public function {$operation['name']}({$signature}): array") > 110
        ? [
            "    public function {$operation['name']}(",
            ...array_map(static fn (string $argument): string => '        '.$argument.',', $arguments),
            '    ): array',
        ]
        : ["    public function {$operation['name']}({$signature}): array"];

    return [
        ...docblock($operation),
        ...$head,
        '    {',
        ...$call,
        '    }',
    ];
}

/**
 * @param array<string, mixed> $operation
 *
 * @return list<string>
 */
function docblock(array $operation): array
{
    $lines = ['    /**', '     * '.rtrim($operation['summary'], '.').'.'];

    $description = trim((string) $operation['description']);
    if ('' !== $description) {
        $lines[] = '     *';
        foreach (explode("\n", $description) as $line) {
            $lines[] = rtrim('     * '.$line);
        }
    }

    $lines[] = '     *';
    $lines[] = sprintf(
        '     * `%s %s`. Scope: `%s`.%s',
        $operation['method'],
        $operation['path'],
        $operation['scope'],
        null === $operation['tool'] ? '' : " MCP tool: `{$operation['tool']}`.",
    );

    if (null !== $operation['body']) {
        $lines[] = '     *';
        $lines[] = '     * @param array<string, mixed>'.(($operation['body']['required'] ?? false) ? '' : '|null').' $body';
    }

    $keys = responseKeys($operation['response']);
    if ('' !== $keys) {
        $lines[] = '     *';
        $lines[] = '     * Keys of the answer: '.$keys.'.';
    }

    $lines[] = '     *';
    $lines[] = '     * @return array<string, mixed>';
    $lines[] = '     *';
    $lines[] = '     * @throws \Epovest\ApiException        the API refused the call, and `$error->errorCode` names the refusal';
    $lines[] = '     * @throws \Epovest\ConnectionException the request got no whole answer from Epovest';
    if ([] !== $operation['params']) {
        $lines[] = '     * @throws \InvalidArgumentException    an id is empty, or would name another route';
    }
    $lines[] = '     */';

    return $lines;
}

/**
 * Les cles de la reponse, en PROSE.
 *
 * 🚫 Pas une forme PHPStan (`array{trackers: ...}`) : le JSON decode est `array<string, mixed>`, et
 * annoncer une forme que rien ne verifie ferait echouer l'analyse au niveau max sur tout le fichier.
 * Ce que le lecteur veut savoir, ce sont les cles ; il les lit ici, et la description servie porte
 * le detail.
 *
 * @param array<string, mixed>|null $schema
 */
function responseKeys(?array $schema): string
{
    if (null === $schema || 'object' !== ($schema['type'] ?? null) || [] === ($schema['properties'] ?? [])) {
        return '';
    }

    $required = $schema['required'] ?? [];
    $keys = [];
    foreach (array_keys($schema['properties']) as $key) {
        $keys[] = '`'.$key.'`'.(\in_array($key, $required, true) ? '' : ' (when there is one)');
    }

    return implode(', ', $keys);
}

/**
 * The PHP type of a query parameter.
 *
 * @param array<string, mixed>|null $schema
 */
function phpType(?array $schema): string
{
    if (null === $schema || isset($schema['$ref'])) {
        return 'string';
    }

    return match ($schema['type'] ?? 'string') {
        'integer' => 'int',
        'number' => 'float',
        'boolean' => 'bool',
        default => 'string',
    };
}
