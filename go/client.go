// Package epovest is the official Go client for the Epovest API.
//
// With Epovest, businesses make AIs recommend them. From the questions their customers ask to the
// sources that shape the answers, everything is measured, dated and verifiable. And everything
// leads to action: where to appear, what to fix, and proof of what changed.
//
// One method per route of the REST API v1, each named after the capability it carries, so the same
// name reads across the API, the MCP server, the command line and every other SDK.
//
//	client, err := epovest.New(os.Getenv("EPOVEST_API_KEY"))
//	if err != nil {
//	        return err
//	}
//
//	trackers, err := client.ListTrackers(ctx, epovest.ListTrackersParams{})
//	if err != nil {
//	        return err
//	}
//
//	for _, tracker := range trackers.Trackers {
//	        fmt.Println(tracker.Name)
//	}
//
// Keys belong to an Epovest account and are created by its owner in the app, at
// https://app.epovest.com/account/api-keys.
package epovest

// Ce fichier est le TRANSPORT, et il est le seul code ecrit a la main dans ce paquet : la clef,
// l'adresse de base, les enveloppes JSON et les refus. Tout ce qui est au-dessus est genere depuis
// docs/openapi.yaml (voir operations_gen.go), et la couche generee ne discute jamais une decision
// prise ici.

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"math"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"
)

// Version is what this client announces in its User-Agent. The release that carries it is tagged
// go/v<Version> on the public mirror, which is how the Go module proxy names it.
const Version = "1.0.0"

// DefaultBaseURL is the canonical base URL of the REST API v1.
const DefaultBaseURL = "https://api.epovest.com/v1"

// DefaultTimeout is how long a request waits before it is abandoned.
const DefaultTimeout = 30 * time.Second

// DefaultMaxRetries is how many times a request worth sending again is sent again.
const DefaultMaxRetries = 2

// APIError is a refusal of the API, carrying the envelope it answers with. Error, next door in
// models_gen.go, is that envelope as the description declares it; this is the Go error that wraps it.
//
// Code is the slug (insufficient_credits, not_editable, duplicate...): branch on it rather than on
// the message, which is written for a person. The fields an envelope adds next to the two of the
// envelope stay readable in Body, such as top_up_url on a 402, keyword_cap on a 409
// keyword_cap_reached or violations on a 422 validation_failed.
type APIError struct {
	Status     int
	Code       string
	Message    string
	Body       map[string]any
	RetryAfter time.Duration
}

func (e *APIError) Error() string {
	return fmt.Sprintf("epovest: %s (%s, HTTP %d)", e.Message, e.Code, e.Status)
}

// ConnectionError is a request that never reached the API: no answer, so nothing is known about
// what happened, and in particular not whether a write landed.
type ConnectionError struct {
	Method string
	Path   string
	Err    error
}

func (e *ConnectionError) Error() string {
	return fmt.Sprintf("epovest: the request to %s %s did not reach Epovest: %v", e.Method, e.Path, e.Err)
}

func (e *ConnectionError) Unwrap() error { return e.Err }

// Client is the transport. The generated methods of this package add one call per operation on top
// of it. A Client is safe for concurrent use.
type Client struct {
	apiKey     string
	baseURL    string
	maxRetries int
	headers    map[string]string
	http       *http.Client
	sleep      func(context.Context, time.Duration) error
}

// An Option changes a setting of the client at construction.
type Option func(*Client)

// WithBaseURL points the client at another host, for a staging environment or a proxy.
func WithBaseURL(baseURL string) Option {
	return func(c *Client) { c.baseURL = strings.TrimRight(baseURL, "/") }
}

// WithTimeout sets how long a request waits. It is ignored when WithHTTPClient hands in a client of
// its own, which carries its own timeout.
func WithTimeout(timeout time.Duration) Option {
	return func(c *Client) { c.http.Timeout = timeout }
}

// WithMaxRetries sets how many times a request worth sending again is sent again. Zero turns
// retrying off.
func WithMaxRetries(retries int) Option {
	return func(c *Client) { c.maxRetries = max(0, retries) }
}

// WithHeader adds a header to every request. Authorization, Accept and User-Agent are set by the
// client itself and cannot be replaced here.
func WithHeader(name, value string) Option {
	return func(c *Client) { c.headers[name] = value }
}

// WithHTTPClient hands the transport an *http.Client of your own: your own timeout, your own proxy,
// your own instrumentation.
func WithHTTPClient(client *http.Client) Option {
	return func(c *Client) {
		if client != nil {
			c.http = client
		}
	}
}

// New builds a client for one API key.
func New(apiKey string, opts ...Option) (*Client, error) {
	key := strings.TrimSpace(apiKey)
	if key == "" {
		return nil, errors.New("epovest: an API key is required: create one in the app, at /account/api-keys")
	}

	client := &Client{
		apiKey:     key,
		baseURL:    DefaultBaseURL,
		maxRetries: DefaultMaxRetries,
		headers:    map[string]string{},
		http:       &http.Client{Timeout: DefaultTimeout},
		sleep:      sleep,
	}

	for _, apply := range opts {
		apply(client)
	}

	return client, nil
}

// Do sends one request and decodes its body into out, which may be nil when the answer is not read.
//
// The generated methods call it, and so can you for a route this version of the SDK does not carry
// yet: the contract is the same one.
func (c *Client) Do(ctx context.Context, method, path string, query url.Values, body, out any) error {
	if ctx == nil {
		ctx = context.Background()
	}

	encoded, err := encode(body)
	if err != nil {
		return err
	}

	target := c.baseURL + path
	if len(query) > 0 {
		target += "?" + query.Encode()
	}

	for attempt := 0; ; attempt++ {
		response, err := c.send(ctx, method, target, encoded)
		if err != nil {
			// Une lecture qui n'aboutit pas se rejoue : elle ne peut rien avoir change. Une
			// ECRITURE, non : elle a pu atterrir avant que la reponse se perde, et la renvoyer
			// serait decider a la place de l'appelant qu'elle n'a pas eu lieu.
			if method == http.MethodGet && attempt < c.maxRetries {
				if err := c.sleep(ctx, backoff(attempt)); err != nil {
					return err
				}
				continue
			}

			return &ConnectionError{Method: method, Path: path, Err: err}
		}

		payload, status := response.body, response.status
		if status >= 200 && status < 300 {
			return decode(payload, out)
		}

		refusal := refusal(method, path, status, payload, response.retryAfter)
		if !worthRetrying(status, method, attempt, c.maxRetries) {
			return refusal
		}

		wait := refusal.RetryAfter
		if wait <= 0 {
			wait = backoff(attempt)
		}
		if err := c.sleep(ctx, wait); err != nil {
			return err
		}
	}
}

type answer struct {
	status     int
	body       []byte
	retryAfter time.Duration
}

func (c *Client) send(ctx context.Context, method, target string, body []byte) (*answer, error) {
	var reader io.Reader
	if body != nil {
		reader = bytes.NewReader(body)
	}

	request, err := http.NewRequestWithContext(ctx, method, target, reader)
	if err != nil {
		return nil, err
	}

	for name, value := range c.headers {
		request.Header.Set(name, value)
	}
	request.Header.Set("Authorization", "Bearer "+c.apiKey)
	request.Header.Set("Accept", "application/json")
	request.Header.Set("User-Agent", "epovest-go/"+Version)
	if body != nil {
		request.Header.Set("Content-Type", "application/json")
	}

	response, err := c.http.Do(request)
	if err != nil {
		return nil, err
	}
	defer response.Body.Close()

	payload, err := io.ReadAll(response.Body)
	if err != nil {
		return nil, err
	}

	return &answer{status: response.StatusCode, body: payload, retryAfter: retryAfter(response)}, nil
}

// Query builds a query string, leaving out what was not set and repeating a list.
//
// The generated methods use it, and it is exported because a hand-written call through Do wants the
// same rules.
func Query(pairs map[string]any) url.Values {
	values := url.Values{}
	for key, value := range pairs {
		for _, one := range flatten(value) {
			values.Add(key, one)
		}
	}

	return values
}

func flatten(value any) []string {
	switch typed := value.(type) {
	case nil:
		return nil
	case string:
		return []string{typed}
	case *string:
		if typed == nil {
			return nil
		}
		return []string{*typed}
	case bool:
		return []string{strconv.FormatBool(typed)}
	case *bool:
		if typed == nil {
			return nil
		}
		return []string{strconv.FormatBool(*typed)}
	case int:
		return []string{strconv.Itoa(typed)}
	case *int:
		if typed == nil {
			return nil
		}
		return []string{strconv.Itoa(*typed)}
	case float64:
		return []string{strconv.FormatFloat(typed, 'f', -1, 64)}
	case *float64:
		if typed == nil {
			return nil
		}
		return []string{strconv.FormatFloat(*typed, 'f', -1, 64)}
	case []string:
		return typed
	default:
		return []string{fmt.Sprint(typed)}
	}
}

func encode(body any) ([]byte, error) {
	if body == nil {
		return nil, nil
	}

	encoded, err := json.Marshal(body)
	if err != nil {
		return nil, fmt.Errorf("epovest: the request body cannot be encoded as JSON: %w", err)
	}

	return encoded, nil
}

func decode(payload []byte, out any) error {
	if out == nil || len(bytes.TrimSpace(payload)) == 0 {
		return nil
	}

	if err := json.Unmarshal(payload, out); err != nil {
		return fmt.Errorf("epovest: the answer of the API is not the JSON this SDK expects: %w", err)
	}

	return nil
}

func refusal(method, path string, status int, payload []byte, header time.Duration) *APIError {
	body := map[string]any{}
	_ = json.Unmarshal(payload, &body)

	code, _ := body["error"].(string)
	if code == "" {
		code = "http_error"
	}

	message, _ := body["message"].(string)
	if message == "" {
		message = fmt.Sprintf("%s %s answered %d.", method, path, status)
	}

	return &APIError{Status: status, Code: code, Message: message, Body: body, RetryAfter: header}
}

// Un 429 se renvoie quel que soit le verbe, puisque le budget refuse l'appel AVANT qu'il ne
// s'execute. Un 5xx ne se renvoie que sur une lecture, pour la raison dite plus haut.
func worthRetrying(status int, method string, attempt, maxRetries int) bool {
	if attempt >= maxRetries {
		return false
	}

	switch status {
	case http.StatusTooManyRequests:
		return true
	case http.StatusInternalServerError, http.StatusBadGateway, http.StatusServiceUnavailable, http.StatusGatewayTimeout:
		return method == http.MethodGet
	default:
		return false
	}
}

func backoff(attempt int) time.Duration {
	return time.Duration(math.Min(8, 0.5*math.Pow(2, float64(attempt))) * float64(time.Second))
}

func retryAfter(response *http.Response) time.Duration {
	header := response.Header.Get("Retry-After")
	if header == "" {
		return 0
	}

	seconds, err := strconv.Atoi(header)
	if err != nil || seconds < 0 {
		return 0
	}

	return time.Duration(seconds) * time.Second
}

func sleep(ctx context.Context, wait time.Duration) error {
	timer := time.NewTimer(wait)
	defer timer.Stop()

	select {
	case <-ctx.Done():
		return ctx.Err()
	case <-timer.C:
		return nil
	}
}

// Paginate walks a paginated route page by page, and stops where the API says the last page is.
//
// page is CLAMPED by the API and never rejected, so asking for page 99 of 3 answers page 3: a loop
// that stops on an empty answer never stops. This one stops on page >= pages, which is the reading
// the API asks for. Returning false from visit stops the walk early.
//
//	err := epovest.Paginate(ctx, func(ctx context.Context, page int) (*epovest.ListSourcesResponse, error) {
//	        return client.ListSources(ctx, epovest.ListSourcesParams{Page: &page})
//	}, func(answer *epovest.ListSourcesResponse) bool {
//	        for _, source := range answer.Sources {
//	                fmt.Println(source.Domain)
//	        }
//	        return true
//	})
func Paginate[T any](
	ctx context.Context,
	read func(ctx context.Context, page int) (T, error),
	visit func(T) bool,
) error {
	for page := 1; ; {
		answer, err := read(ctx, page)
		if err != nil {
			return err
		}

		if !visit(answer) {
			return nil
		}

		current, pages := pagination(answer)
		if current >= pages {
			return nil
		}

		page = current + 1
	}
}

// pagination reads the envelope of a paginated answer without the caller having to say where it
// sits: every paginated route of the API carries the same object under the same name.
func pagination(answer any) (int, int) {
	encoded, err := json.Marshal(answer)
	if err != nil {
		return 1, 1
	}

	var envelope struct {
		Pagination struct {
			Page  int `json:"page"`
			Pages int `json:"pages"`
		} `json:"pagination"`
	}
	if err := json.Unmarshal(encoded, &envelope); err != nil {
		return 1, 1
	}

	if envelope.Pagination.Pages < 1 {
		return 1, 1
	}

	return envelope.Pagination.Page, envelope.Pagination.Pages
}
