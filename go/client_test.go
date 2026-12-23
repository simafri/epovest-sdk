// Le TRANSPORT, sur un serveur de test : ce que le client envoie, ce qu'il relit d'un refus, et ce
// qu'il rejoue. Les decisions verifiees ici sont celles que la couche generee ne discute jamais.

package epovest

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"reflect"
	"strings"
	"testing"
	"time"
)

// client rend un client pointe sur un serveur de test, sans attente entre deux essais : le rejeu se
// verifie sur son COMPTE d'appels, jamais en dormant vraiment.
func client(t *testing.T, handler http.HandlerFunc, opts ...Option) *Client {
	t.Helper()

	server := httptest.NewServer(handler)
	t.Cleanup(server.Close)

	built, err := New("epo_test", append([]Option{WithBaseURL(server.URL)}, opts...)...)
	if err != nil {
		t.Fatalf("le client ne se construit pas: %v", err)
	}
	built.sleep = func(context.Context, time.Duration) error { return nil }

	return built
}

func TestAKeyIsRequired(t *testing.T) {
	for _, key := range []string{"", "   "} {
		if _, err := New(key); err == nil {
			t.Errorf("une clef %q devrait etre refusee", key)
		}
	}
}

func TestEveryRequestCarriesTheKeyAndTheUserAgent(t *testing.T) {
	seen := http.Header{}
	epovest := client(t, func(w http.ResponseWriter, r *http.Request) {
		seen = r.Header.Clone()
		w.Write([]byte(`{"trackers":[]}`))
	})

	if _, err := epovest.ListTrackers(context.Background(), ListTrackersParams{}); err != nil {
		t.Fatalf("appel refuse: %v", err)
	}

	if got := seen.Get("Authorization"); got != "Bearer epo_test" {
		t.Errorf("Authorization vaut %q", got)
	}
	if got := seen.Get("User-Agent"); got != "epovest-go/"+Version {
		t.Errorf("User-Agent vaut %q", got)
	}
	if got := seen.Get("Accept"); got != "application/json" {
		t.Errorf("Accept vaut %q", got)
	}
}

func TestAHeaderOfTheCallerTravelsButNeverReplacesTheKey(t *testing.T) {
	seen := http.Header{}
	epovest := client(t, func(w http.ResponseWriter, r *http.Request) {
		seen = r.Header.Clone()
		w.Write([]byte(`{"trackers":[]}`))
	}, WithHeader("X-Trace", "abc"), WithHeader("Authorization", "Bearer stolen"))

	if _, err := epovest.ListTrackers(context.Background(), ListTrackersParams{}); err != nil {
		t.Fatalf("appel refuse: %v", err)
	}

	if got := seen.Get("X-Trace"); got != "abc" {
		t.Errorf("X-Trace vaut %q", got)
	}
	if got := seen.Get("Authorization"); got != "Bearer epo_test" {
		t.Errorf("un en-tete du client a remplace la clef: %q", got)
	}
}

func TestWhatIsNotSetIsLeftOutOfTheQuery(t *testing.T) {
	raw := ""
	epovest := client(t, func(w http.ResponseWriter, r *http.Request) {
		raw = r.URL.RawQuery
		w.Write([]byte(`{"trackers":[]}`))
	})

	if _, err := epovest.ListTrackers(context.Background(), ListTrackersParams{}); err != nil {
		t.Fatalf("appel refuse: %v", err)
	}
	if raw != "" {
		t.Errorf("un parametre laisse a nil est parti quand meme: %q", raw)
	}

	project := "019f6a43"
	if _, err := epovest.ListTrackers(context.Background(), ListTrackersParams{Project: &project}); err != nil {
		t.Fatalf("appel refuse: %v", err)
	}
	if raw != "project=019f6a43" {
		t.Errorf("la requete vaut %q", raw)
	}
}

func TestAnIdentifierIsEscapedIntoThePath(t *testing.T) {
	path := ""
	epovest := client(t, func(w http.ResponseWriter, r *http.Request) {
		path = r.URL.EscapedPath()
		w.Write([]byte(`{}`))
	})

	if _, err := epovest.GetTracker(context.Background(), "../../credits"); err != nil {
		t.Fatalf("appel refuse: %v", err)
	}

	// Un identifiant est une DONNEE, jamais un morceau d'URL : les barres obliques sortent
	// echappees, donc l'appel reste sur la route qu'il nomme.
	if path != "/trackers/..%2F..%2Fcredits" {
		t.Errorf("le chemin envoye vaut %q", path)
	}
}

func TestARefusalCarriesItsCodeAndItsEnvelope(t *testing.T) {
	epovest := client(t, func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusPaymentRequired)
		w.Write([]byte(`{"error":"insufficient_credits","message":"Not enough credits.","top_up_url":"https://pay"}`))
	})

	_, err := epovest.ListTrackers(context.Background(), ListTrackersParams{})

	var refusal *APIError
	if !errors.As(err, &refusal) {
		t.Fatalf("l'erreur rendue est %T, et non *APIError", err)
	}
	if refusal.Status != 402 || refusal.Code != "insufficient_credits" {
		t.Errorf("refus lu comme %d %s", refusal.Status, refusal.Code)
	}
	if refusal.Body["top_up_url"] != "https://pay" {
		t.Errorf("le champ que l'enveloppe ajoute est perdu: %v", refusal.Body)
	}
}

func TestARefusalWithoutAnEnvelopeStillReads(t *testing.T) {
	epovest := client(t, func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusBadGateway)
		w.Write([]byte(`<html>gateway</html>`))
	}, WithMaxRetries(0))

	_, err := epovest.CreateTracker(context.Background(), map[string]any{})

	var refusal *APIError
	if !errors.As(err, &refusal) {
		t.Fatalf("l'erreur rendue est %T", err)
	}
	if refusal.Code != "http_error" || !strings.Contains(refusal.Message, "502") {
		t.Errorf("refus lu comme %s / %s", refusal.Code, refusal.Message)
	}
}

func TestA429IsSentAgainWhateverTheVerb(t *testing.T) {
	calls := 0
	epovest := client(t, func(w http.ResponseWriter, r *http.Request) {
		calls++
		if calls == 1 {
			w.Header().Set("Retry-After", "1")
			w.WriteHeader(http.StatusTooManyRequests)
			w.Write([]byte(`{"error":"rate_limited","message":"Slow down."}`))
			return
		}
		w.Write([]byte(`{"id":"t1"}`))
	})

	if _, err := epovest.CreateTracker(context.Background(), map[string]any{"title": "x"}); err != nil {
		t.Fatalf("le 429 n'a pas ete rejoue: %v", err)
	}
	if calls != 2 {
		t.Errorf("%d appels, 2 attendus", calls)
	}
}

func TestA5xxIsSentAgainOnAReadAndNeverOnAWrite(t *testing.T) {
	reads := 0
	epovest := client(t, func(w http.ResponseWriter, r *http.Request) {
		reads++
		w.WriteHeader(http.StatusServiceUnavailable)
		w.Write([]byte(`{"error":"unavailable","message":"Later."}`))
	})

	if _, err := epovest.ListTrackers(context.Background(), ListTrackersParams{}); err == nil {
		t.Fatal("un 503 repete devrait finir par etre rendu")
	}
	if reads != DefaultMaxRetries+1 {
		t.Errorf("%d lectures, %d attendues", reads, DefaultMaxRetries+1)
	}

	writes := 0
	epovest = client(t, func(w http.ResponseWriter, r *http.Request) {
		writes++
		w.WriteHeader(http.StatusServiceUnavailable)
		w.Write([]byte(`{"error":"unavailable","message":"Later."}`))
	})

	if _, err := epovest.CreateTracker(context.Background(), map[string]any{}); err == nil {
		t.Fatal("un 503 devrait etre rendu")
	}
	// Une ecriture a pu ATTERRIR avant que la reponse se perde : la renvoyer serait decider a la
	// place de l'appelant qu'elle n'a pas eu lieu.
	if writes != 1 {
		t.Errorf("une ecriture a ete rejouee: %d appels", writes)
	}
}

func TestAnUnreachableAPIIsItsOwnError(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(http.ResponseWriter, *http.Request) {}))
	address := server.URL
	server.Close()

	epovest, err := New("epo_test", WithBaseURL(address), WithMaxRetries(0))
	if err != nil {
		t.Fatalf("le client ne se construit pas: %v", err)
	}

	_, err = epovest.ListTrackers(context.Background(), ListTrackersParams{})

	var unreachable *ConnectionError
	if !errors.As(err, &unreachable) {
		t.Fatalf("l'erreur rendue est %T, et non *ConnectionError", err)
	}
	if unreachable.Path != "/trackers" {
		t.Errorf("le chemin manquant est %q", unreachable.Path)
	}
}

func TestACancelledContextStopsTheCall(t *testing.T) {
	epovest := client(t, func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte(`{"trackers":[]}`))
	})

	ctx, cancel := context.WithCancel(context.Background())
	cancel()

	if _, err := epovest.ListTrackers(ctx, ListTrackersParams{}); err == nil {
		t.Fatal("un contexte annule devrait arreter l'appel")
	}
}

func TestPaginateStopsOnTheLastPageTheAPINames(t *testing.T) {
	// La page est BORNEE par l'API et jamais refusee : demander la page 99 sur 3 repond la page 3,
	// donc une boucle qui s'arrete sur une reponse vide ne s'arrete jamais.
	asked := []string{}
	epovest := client(t, func(w http.ResponseWriter, r *http.Request) {
		page := r.URL.Query().Get("page")
		asked = append(asked, page)
		if page == "" {
			page = "1"
		}
		current := page
		w.Write([]byte(`{"sources":[],"pagination":{"page":` + current + `,"per_page":50,"pages":3,"total":120}}`))
	})

	seen := 0
	err := Paginate(context.Background(),
		func(ctx context.Context, page int) (*ListSourcesResponse, error) {
			return epovest.ListSources(ctx, ListSourcesParams{Page: &page})
		},
		func(*ListSourcesResponse) bool { seen++; return true },
	)
	if err != nil {
		t.Fatalf("la pagination a echoue: %v", err)
	}

	if seen != 3 {
		t.Errorf("%d pages parcourues, 3 attendues", seen)
	}
	if strings.Join(asked, ",") != "1,2,3" {
		t.Errorf("pages demandees: %v", asked)
	}
}

func TestPaginateStopsWhenTheCallerSaysSo(t *testing.T) {
	epovest := client(t, func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte(`{"sources":[],"pagination":{"page":1,"per_page":50,"pages":9,"total":450}}`))
	})

	seen := 0
	err := Paginate(context.Background(),
		func(ctx context.Context, page int) (*ListSourcesResponse, error) {
			return epovest.ListSources(ctx, ListSourcesParams{Page: &page})
		},
		func(*ListSourcesResponse) bool { seen++; return false },
	)
	if err != nil {
		t.Fatalf("la pagination a echoue: %v", err)
	}
	if seen != 1 {
		t.Errorf("%d pages parcourues, 1 attendue", seen)
	}
}

func TestABodyTravelsAsJSON(t *testing.T) {
	var sent map[string]any
	contentType := ""
	epovest := client(t, func(w http.ResponseWriter, r *http.Request) {
		contentType = r.Header.Get("Content-Type")
		json.NewDecoder(r.Body).Decode(&sent)
		w.WriteHeader(http.StatusCreated)
		w.Write([]byte(`{"id":"t1"}`))
	})

	if _, err := epovest.CreateTracker(context.Background(), map[string]any{"title": "Ma marque"}); err != nil {
		t.Fatalf("appel refuse: %v", err)
	}

	if contentType != "application/json" {
		t.Errorf("Content-Type vaut %q", contentType)
	}
	if sent["title"] != "Ma marque" {
		t.Errorf("corps recu: %v", sent)
	}
}

func TestAnEmptyAnswerIsNotAnError(t *testing.T) {
	epovest := client(t, func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusNoContent)
	})

	if _, err := epovest.ListTrackers(context.Background(), ListTrackersParams{}); err != nil {
		t.Fatalf("un 204 devrait passer: %v", err)
	}
}

func TestANamedValueTravelsAsItsTextAndNeverAsItsAddress(t *testing.T) {
	raw := ""
	epovest := client(t, func(w http.ResponseWriter, r *http.Request) {
		raw = r.URL.RawQuery
		w.Write([]byte(`{}`))
	})

	// Un moteur est un *Engine et non un *string : un aiguillage sur le type exact l'envoyait en
	// `<nil>` quand il etait absent, et en adresse memoire quand il etait pose.
	if _, err := epovest.GetResults(context.Background(), "t1", GetResultsParams{}); err != nil {
		t.Fatalf("appel refuse: %v", err)
	}
	if raw != "" {
		t.Errorf("un moteur laisse a nil est parti quand meme: %q", raw)
	}

	engine, tone := EngineClaude, MentionSentimentNegative
	if _, err := epovest.GetResponses(context.Background(), "t1", GetResponsesParams{Engine: engine, Tone: &tone}); err != nil {
		t.Fatalf("appel refuse: %v", err)
	}
	if raw != "engine=claude&tone=negative" {
		t.Errorf("la requete vaut %q", raw)
	}
}

// Chaque methode de lecture, appelee sans rien poser, n'envoie AUCUN parametre : le balayage couvre
// les types d'aujourd'hui et ceux qu'une prochaine description nommera.
func TestNoMethodSendsWhatWasNotSet(t *testing.T) {
	raw := ""
	epovest := client(t, func(w http.ResponseWriter, r *http.Request) {
		raw = r.URL.RawQuery
		w.Write([]byte(`{}`))
	})

	seen := 0
	built := reflect.ValueOf(epovest)
	for i := range built.NumMethod() {
		name, method := built.Type().Method(i).Name, built.Method(i)
		if transport[name] {
			continue
		}

		arguments := []reflect.Value{reflect.ValueOf(context.Background())}
		for position := 1; position < method.Type().NumIn(); position++ {
			kind := method.Type().In(position)
			if kind.Kind() == reflect.String {
				arguments = append(arguments, reflect.ValueOf("x"))
				continue
			}
			arguments = append(arguments, reflect.Zero(kind))
		}

		// La seule exception : un parametre que la route EXIGE part toujours, et l'API dit qu'il manque.
		expected := map[string]string{"GetResponses": "engine="}[name]

		raw = ""
		answer := method.Call(arguments)
		if err := answer[1].Interface(); err != nil {
			t.Errorf("%s: %v", name, err)
		}
		if raw != expected {
			t.Errorf("%s envoie %q sans que rien ne soit pose", name, raw)
		}
		seen++
	}

	if seen != len(operationIDs(t)) {
		t.Errorf("%d methodes balayees, %d operations decrites", seen, len(operationIDs(t)))
	}
}

func TestAnIdThatWouldChangeTheRouteIsRefused(t *testing.T) {
	calls := 0
	epovest := client(t, func(w http.ResponseWriter, r *http.Request) {
		calls++
		w.Write([]byte(`{}`))
	})

	for _, id := range []string{"", "  ", ".", ".."} {
		if _, err := epovest.GetTracker(context.Background(), id); err == nil {
			t.Errorf("l'identifiant %q devrait etre refuse", id)
		}
	}
	if calls != 0 {
		t.Errorf("%d appels sont partis", calls)
	}
}

func TestASuccessfulAnswerThatIsNotJSONIsAnError(t *testing.T) {
	epovest := client(t, func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte(`<html>Sign in to the Wi-Fi</html>`))
	})

	_, err := epovest.ListTrackers(context.Background(), ListTrackersParams{})

	var refusal *APIError
	if !errors.As(err, &refusal) || refusal.Code != "invalid_response" || refusal.Status != 200 {
		t.Fatalf("l'erreur rendue est %v", err)
	}
}

func TestTheClientOfTheCallerIsNeverChanged(t *testing.T) {
	own := &http.Client{Timeout: time.Minute}

	for _, opts := range [][]Option{
		{WithHTTPClient(own), WithTimeout(time.Second)},
		{WithTimeout(time.Second), WithHTTPClient(own)},
	} {
		built, err := New("epo_test", opts...)
		if err != nil {
			t.Fatalf("le client ne se construit pas: %v", err)
		}
		if built.http.Timeout != time.Minute {
			t.Errorf("le delai du client du programme est perdu: %v", built.http.Timeout)
		}
		if own.Timeout != time.Minute || own.CheckRedirect != nil {
			t.Errorf("le client du programme a change: %+v", own)
		}
	}

	built, err := New("epo_test", WithTimeout(time.Second))
	if err != nil {
		t.Fatalf("le client ne se construit pas: %v", err)
	}
	if built.http.Timeout != time.Second {
		t.Errorf("le delai vaut %v", built.http.Timeout)
	}
}

func TestAWaitOfHoursIsHandedBackAtOnce(t *testing.T) {
	calls := 0
	epovest := client(t, func(w http.ResponseWriter, r *http.Request) {
		calls++
		w.Header().Set("Retry-After", "43200")
		w.WriteHeader(http.StatusTooManyRequests)
		w.Write([]byte(`{"error":"rate_limited","message":"Too many support messages."}`))
	})

	_, err := epovest.ContactSupport(context.Background(), map[string]any{"message": "Hello"})

	var refusal *APIError
	if !errors.As(err, &refusal) || refusal.RetryAfter != 12*time.Hour {
		t.Fatalf("l'erreur rendue est %v", err)
	}
	if calls != 1 {
		t.Errorf("%d appels, 1 attendu", calls)
	}
}

func TestARedirectIsAnErrorNeverTheAnswerOfAnotherRoute(t *testing.T) {
	seen := []string{}
	handler := func(w http.ResponseWriter, r *http.Request) {
		seen = append(seen, r.Method+" "+r.URL.Path)
		if r.URL.Path == "/trackers" {
			http.Redirect(w, r, "/new/trackers", http.StatusMovedPermanently)
			return
		}
		w.Write([]byte(`{"trackers":[]}`))
	}

	for _, opts := range [][]Option{nil, {WithHTTPClient(&http.Client{})}} {
		seen = nil
		_, err := client(t, handler, opts...).CreateTracker(context.Background(), map[string]any{"title": "x"})

		var refusal *APIError
		if !errors.As(err, &refusal) || refusal.Status != 301 || !strings.Contains(refusal.Message, "/new/trackers") {
			t.Fatalf("l'erreur rendue est %v", err)
		}
		if strings.Join(seen, ",") != "POST /trackers" {
			t.Errorf("appels recus: %v", seen)
		}
	}
}

func TestPrintingTheClientNeverPrintsTheKey(t *testing.T) {
	built, err := New("epo_secret")
	if err != nil {
		t.Fatalf("le client ne se construit pas: %v", err)
	}

	for _, verb := range []string{"%v", "%+v", "%#v"} {
		if printed := fmt.Sprintf(verb, built); strings.Contains(printed, "epo_secret") {
			t.Errorf("%s montre la clef: %s", verb, printed)
		}
	}
}
