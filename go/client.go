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
//	        fmt.Println(tracker.Title)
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
	"reflect"
	"strconv"
	"strings"
	"time"
)

// Version is what this client announces in its User-Agent. The release that carries it is tagged
// go/v<Version> on the public mirror, which is how the Go module proxy names it.
const Version = "1.1.0"

// DefaultBaseURL is the canonical base URL of the REST API v1.
const DefaultBaseURL = "https://api.epovest.com/v1"

// DefaultTimeout is how long a request waits before it is abandoned.
const DefaultTimeout = 30 * time.Second

// DefaultMaxRetries is how many times a request worth sending again is sent again.
const DefaultMaxRetries = 2

// maxRetryAfter is the longest Retry-After the client waits out on its own. The per-minute budget of
// the API always fits in it; a daily one, such as the support channel, asks for hours, and a program
// frozen for hours is not an answer: the refusal comes back at once, with RetryAfter on it.
const maxRetryAfter = 60 * time.Second

// APIError is a refusal of the API, carrying the envelope it answers with. Error, next door in
// models_gen.go, is that envelope as the description declares it; this is the Go error that wraps it.
//
// Code is the slug (insufficient_credits, not_editable, duplicate...): branch on it rather than on
// the message, which is written for a person. It is http_error when the answer carried no envelope,
// and invalid_response when a successful answer was not JSON. The fields an envelope adds next to the two of the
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

// ConnectionError is a request that got no whole answer from the API: it may never have arrived, and it
// may have landed. Read before you send a write again.
type ConnectionError struct {
	Method string
	Path   string
	Err    error
}

func (e *ConnectionError) Error() string {
	return fmt.Sprintf("epovest: %s %s got no whole answer from Epovest: %v", e.Method, e.Path, e.Err)
}

func (e *ConnectionError) Unwrap() error { return e.Err }

// Client is the transport. The generated methods of this package add one call per operation on top
// of it. A Client is safe for concurrent use.
type Client struct {
	// Un pointeur : imprimer un *Client (%+v, un journal) montre alors une adresse, jamais la clef.
	apiKey     *string
	baseURL    string
	maxRetries int
	headers    map[string]string
	timeout    time.Duration
	http       *http.Client
	sleep      func(context.Context, time.Duration) error
}

// An Option changes a setting of the client at construction.
type Option func(*Client)

// WithBaseURL points the client at another host, for a staging environment or a proxy.
func WithBaseURL(baseURL string) Option {
	return func(c *Client) { c.baseURL = strings.TrimRight(baseURL, "/") }
}

// WithTimeout sets how long a request waits, zero waiting as long as it takes. It is ignored when
// WithHTTPClient hands in a client of its own, which carries its own timeout.
func WithTimeout(timeout time.Duration) Option {
	return func(c *Client) { c.timeout = timeout }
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
		apiKey:     &key,
		baseURL:    DefaultBaseURL,
		maxRetries: DefaultMaxRetries,
		headers:    map[string]string{},
		timeout:    DefaultTimeout,
		sleep:      sleep,
	}

	for _, apply := range opts {
		apply(client)
	}

	// The client of the caller is taken as it is, whatever the order of the options: its settings
	// belong to the program that made it, and may be shared with the rest of it.
	if client.http == nil {
		client.http = &http.Client{Timeout: client.timeout}
	}

	// A redirect is reported and never followed, unless the client of the caller says otherwise: on a
	// 301 or a 302 net/http replays a POST as a GET, and the answer of another route would come back
	// as the success of this one. The copy keeps the client of the caller as it was.
	if client.http.CheckRedirect == nil {
		own := *client.http
		own.CheckRedirect = func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }
		client.http = &own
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
			if len(bytes.TrimSpace(payload)) > 0 && !json.Valid(payload) {
				// A proxy or a captive portal answered in the place of the API.
				return &APIError{
					Status:  status,
					Code:    "invalid_response",
					Message: fmt.Sprintf("%s %s answered %d with something other than JSON.", method, path, status),
					Body:    map[string]any{},
				}
			}

			return decode(payload, out)
		}

		refusal := refusal(method, path, response)
		if !worthRetrying(status, method, attempt, c.maxRetries) || refusal.RetryAfter > maxRetryAfter {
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
	location   string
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
	request.Header.Set("Authorization", "Bearer "+*c.apiKey)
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

	return &answer{
		status:     response.StatusCode,
		body:       payload,
		retryAfter: retryAfter(response),
		location:   response.Header.Get("Location"),
	}, nil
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

// flatten renders one value as the texts of its query parameter: none when it was not set, one for a
// scalar, one per item for a list.
//
// It reads the KIND of the value and not its exact type, because the description names some of its
// values: an engine is a *Engine, not a *string, and a switch on types would let it fall through to
// the address of the pointer.
func flatten(value any) []string {
	return texts(reflect.ValueOf(value))
}

func texts(value reflect.Value) []string {
	switch value.Kind() {
	case reflect.Invalid:
		return nil
	case reflect.Pointer, reflect.Interface:
		if value.IsNil() {
			return nil
		}
		return texts(value.Elem())
	case reflect.Slice, reflect.Array:
		all := []string{}
		for i := range value.Len() {
			all = append(all, texts(value.Index(i))...)
		}
		return all
	case reflect.String:
		return []string{value.String()}
	case reflect.Bool:
		return []string{strconv.FormatBool(value.Bool())}
	case reflect.Float32, reflect.Float64:
		return []string{strconv.FormatFloat(value.Float(), 'f', -1, 64)}
	default:
		return []string{fmt.Sprint(value.Interface())}
	}
}

// segment escapes one value of a path, so that it stays inside its own segment.
//
// An empty id, and the two names a URL reads as "here" and "above", are refused before anything
// leaves: /trackers/ is another route than /trackers/{id}, and it would answer in its place.
func segment(name, value string) (string, error) {
	if trimmed := strings.TrimSpace(value); trimmed == "" || value == "." || value == ".." {
		return "", fmt.Errorf("epovest: the path parameter %s takes an id, and got %q", name, value)
	}

	return url.PathEscape(value), nil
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

func refusal(method, path string, response *answer) *APIError {
	body := map[string]any{}
	_ = json.Unmarshal(response.body, &body)

	code, _ := body["error"].(string)
	if code == "" {
		code = "http_error"
	}

	message, _ := body["message"].(string)
	if message == "" {
		message = fmt.Sprintf("%s %s answered %d.", method, path, response.status)
		if response.location != "" {
			message = fmt.Sprintf("%s %s answered %d, a redirect to %s.", method, path, response.status, response.location)
		}
	}

	return &APIError{
		Status:     response.status,
		Code:       code,
		Message:    message,
		Body:       body,
		RetryAfter: response.retryAfter,
	}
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
