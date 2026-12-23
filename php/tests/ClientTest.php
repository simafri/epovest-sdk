<?php

declare(strict_types=1);

namespace Epovest\Tests;

use Epovest\ApiException;
use Epovest\Client;
use Epovest\ConnectionException;
use GuzzleHttp\Psr7\PumpStream;
use GuzzleHttp\Psr7\Response;
use PHPUnit\Framework\Attributes\Test;
use PHPUnit\Framework\TestCase;

/**
 * Le transport, sous un client PSR-18 bouchonne : ce qui part sur le fil, et ce qui revient d'un
 * refus.
 */
final class ClientTest extends TestCase
{
    /**
     * @param array<string, mixed> $body
     * @param array<string, string> $headers
     */
    private static function answer(array $body, int $status = 200, array $headers = []): Response
    {
        return new Response($status, ['Content-Type' => 'application/json'] + $headers, json_encode($body));
    }

    private static function client(FakeHttpClient $http, int $maxRetries = 0): Client
    {
        return new Client('epo_test', maxRetries: $maxRetries, httpClient: $http);
    }

    #[Test]
    public function it_carries_the_key_the_accept_header_and_a_named_user_agent(): void
    {
        $http = new FakeHttpClient(self::answer(['trackers' => []]));

        self::assertSame(['trackers' => []], self::client($http)->listTrackers());

        $request = $http->calls[0];
        self::assertSame('https://api.epovest.com/v1/trackers', (string) $request->getUri());
        self::assertSame('GET', $request->getMethod());
        self::assertSame('Bearer epo_test', $request->getHeaderLine('Authorization'));
        self::assertSame('application/json', $request->getHeaderLine('Accept'));
        self::assertSame('epovest-php/'.Client::VERSION, $request->getHeaderLine('User-Agent'));
    }

    #[Test]
    public function it_writes_the_query_string_and_leaves_out_what_was_not_set(): void
    {
        $http = new FakeHttpClient(self::answer(['sources' => [], 'pagination' => ['page' => 1, 'pages' => 1]]));

        self::client($http)->listSources(domain: 'wikipedia.org', sort: 'aa_claude', page: 2);

        self::assertSame(
            'https://api.epovest.com/v1/sources?domain=wikipedia.org&sort=aa_claude&page=2',
            (string) $http->calls[0]->getUri(),
        );
    }

    #[Test]
    public function it_sends_a_json_body(): void
    {
        $http = new FakeHttpClient(self::answer(['tracker' => ['id' => 'x']], 201));

        self::client($http)->createTracker([
            'title' => 'Market watch',
            'prompts' => ['Which GEO tracking solution should I choose?'],
            'engines' => ['chatgpt'],
            'frequency' => 'weekly',
            'resolution' => 'hd',
        ]);

        $request = $http->calls[0];
        self::assertSame('POST', $request->getMethod());
        self::assertSame('application/json', $request->getHeaderLine('Content-Type'));
        self::assertSame('Market watch', json_decode((string) $request->getBody(), true)['title']);
    }

    #[Test]
    public function it_escapes_the_path_parameters_it_is_given(): void
    {
        $http = new FakeHttpClient(self::answer(['surface' => []]));

        self::client($http)->restoreSurfaceCheck('01980000-0000-7000-8000-000000000000', 'a b/c');

        self::assertSame(
            'https://api.epovest.com/v1/surfaces/01980000-0000-7000-8000-000000000000/checks/a%20b%2Fc/restore',
            (string) $http->calls[0]->getUri(),
        );
    }

    #[Test]
    public function a_refusal_throws_the_slug_the_status_and_the_whole_envelope(): void
    {
        $http = new FakeHttpClient(self::answer([
            'error' => 'insufficient_credits',
            'message' => 'The wallet does not cover a survey.',
            'cost_per_survey_minor' => 1200,
            'available_minor' => 300,
            'top_up_url' => 'https://app.epovest.com/credits',
        ], 402));

        try {
            self::client($http)->startTracker('01980000-0000-7000-8000-000000000000');
            self::fail('A 402 answer must throw.');
        } catch (ApiException $error) {
            self::assertSame(402, $error->status);
            self::assertSame('insufficient_credits', $error->errorCode);
            self::assertSame('https://app.epovest.com/credits', $error->body['top_up_url']);
            self::assertSame(300, $error->body['available_minor']);
        }
    }

    #[Test]
    public function an_answer_without_an_envelope_still_names_its_status(): void
    {
        $http = new FakeHttpClient(new Response(502, [], '<html>gateway</html>'));

        try {
            self::client($http)->listTrackers();
            self::fail('A 502 answer must throw.');
        } catch (ApiException $error) {
            self::assertSame(502, $error->status);
            self::assertSame('http_error', $error->errorCode);
        }
    }

    #[Test]
    public function a_rate_limit_is_waited_out_and_sent_again_whatever_the_verb(): void
    {
        $http = new FakeHttpClient(
            self::answer(['error' => 'rate_limited', 'message' => 'Budget exhausted.'], 429, ['Retry-After' => '0']),
            self::answer(['quest' => ['id' => 'q']], 201),
        );

        $answer = self::client($http, maxRetries: 2)->createQuest([
            'project_id' => '01980000-0000-7000-8000-000000000000',
            'title' => 'List us',
        ]);

        self::assertSame(['quest' => ['id' => 'q']], $answer);
        self::assertCount(2, $http->calls);
    }

    #[Test]
    public function a_read_that_breaks_on_the_way_is_sent_again(): void
    {
        $http = new FakeHttpClient(
            self::answer(['error' => 'service_unavailable', 'message' => 'Retry later.'], 503, ['Retry-After' => '0']),
            self::answer(['available_minor' => 0]),
        );

        self::client($http, maxRetries: 2)->getCredits();

        self::assertCount(2, $http->calls);
    }

    #[Test]
    public function a_write_that_broke_on_the_way_is_not_sent_again_on_its_own(): void
    {
        $http = new FakeHttpClient(
            self::answer(['error' => 'service_unavailable', 'message' => 'Retry later.'], 503, ['Retry-After' => '0']),
        );

        try {
            self::client($http, maxRetries: 2)->topupCredits(['amount_minor' => 5000]);
            self::fail('A 503 answer must throw.');
        } catch (ApiException $error) {
            self::assertSame(503, $error->status);
        }

        self::assertCount(1, $http->calls, 'a top-up that may have landed is not replayed by the SDK');
    }

    #[Test]
    public function a_request_that_never_reached_epovest_says_so(): void
    {
        $http = new FakeHttpClient(new FakeNetworkException('socket hang up'));

        $this->expectException(ConnectionException::class);
        self::client($http)->listTrackers();
    }

    #[Test]
    public function paginate_stops_on_the_last_page_which_a_clamped_page_number_never_would(): void
    {
        $page = static fn (int $number, int $pages): Response => self::answer([
            'sources' => [['domain' => $number.'.example']],
            'pagination' => ['page' => $number, 'per_page' => 1, 'total' => $pages, 'pages' => $pages],
        ]);

        // Troisieme reponse : l'API CLAMPE, elle rend la derniere page a l'infini.
        $http = new FakeHttpClient($page(1, 2), $page(2, 2), $page(2, 2));
        $epovest = self::client($http);

        $seen = [];
        foreach ($epovest->paginate(static fn (int $number): array => $epovest->listSources(page: $number)) as $answer) {
            $seen[] = $answer['sources'][0]['domain'];
        }

        self::assertSame(['1.example', '2.example'], $seen);
        self::assertCount(2, $http->calls);
    }

    #[Test]
    public function an_api_key_is_required_and_a_missing_one_says_where_to_get_it(): void
    {
        $this->expectException(\InvalidArgumentException::class);
        $this->expectExceptionMessageMatches('/API key/');

        new Client('', httpClient: new FakeHttpClient());
    }

    #[Test]
    public function a_successful_answer_that_is_not_json_is_an_error_never_an_empty_list(): void
    {
        $http = new FakeHttpClient(new Response(200, [], '<html>Sign in to the Wi-Fi</html>'));

        try {
            self::client($http)->listTrackers();
            self::fail('An answer that is not JSON must throw.');
        } catch (ApiException $error) {
            self::assertSame(200, $error->status);
            self::assertSame('invalid_response', $error->errorCode);
        }
    }

    #[Test]
    public function a_header_of_the_caller_replaces_the_default_one_and_never_the_key(): void
    {
        $http = new FakeHttpClient(self::answer(['trackers' => []]));

        (new Client(
            'epo_test',
            headers: ['User-Agent' => 'acme/1', 'authorization' => 'Bearer other'],
            httpClient: $http,
        ))->listTrackers();

        self::assertSame(['acme/1'], $http->calls[0]->getHeader('User-Agent'));
        self::assertSame(['Bearer epo_test'], $http->calls[0]->getHeader('Authorization'));
    }

    #[Test]
    public function an_id_that_would_change_the_route_is_refused_before_anything_leaves(): void
    {
        $http = new FakeHttpClient();
        $epovest = self::client($http);

        foreach (['', '  ', '.', '..'] as $id) {
            try {
                $epovest->getTracker($id);
                self::fail(sprintf('The id "%s" must be refused.', $id));
            } catch (\InvalidArgumentException $error) {
                self::assertStringContainsString('`id` takes an id', $error->getMessage());
            }
        }

        self::assertSame([], $http->calls);
    }

    #[Test]
    public function a_wait_of_hours_is_handed_back_at_once_with_what_the_api_asked(): void
    {
        $http = new FakeHttpClient(
            self::answer(['error' => 'rate_limited', 'message' => 'Later.'], 429, ['Retry-After' => '43200']),
        );

        try {
            self::client($http, maxRetries: 2)->contactSupport(['message' => 'Hello']);
            self::fail('A 429 answer must throw.');
        } catch (ApiException $error) {
            self::assertSame(43200, $error->retryAfter);
        }

        self::assertCount(1, $http->calls);
    }

    #[Test]
    public function an_answer_cut_while_it_is_read_is_a_connection_failure(): void
    {
        $broken = static function (): string {
            throw new \RuntimeException('End of response with 987 bytes missing.');
        };
        $cut = static fn (): Response => new Response(200, [], new PumpStream($broken));

        $http = new FakeHttpClient($cut(), self::answer(['trackers' => []]));
        self::assertSame(['trackers' => []], self::client($http, maxRetries: 1)->listTrackers());

        $http = new FakeHttpClient($cut());
        try {
            self::client($http, maxRetries: 1)->topupCredits(['amount_minor' => 5000]);
            self::fail('A cut answer must throw.');
        } catch (ConnectionException $error) {
            self::assertStringContainsString('may have landed', $error->getMessage());
        }
        self::assertCount(1, $http->calls);
    }

    #[Test]
    public function printing_the_client_never_prints_the_key(): void
    {
        $epovest = self::client(new FakeHttpClient());

        self::assertStringNotContainsString('epo_test', print_r($epovest, true));
    }
}
