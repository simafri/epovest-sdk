// Les exemples du README, mais COMPILES.
//
// Un extrait de README ne se verifie nulle part et vieillit en silence : le jour ou un champ change
// de nom dans la description, l'extrait continue de se lire et ment. Ici, le compilateur le lit
// avant nous, et godoc les montre a cote des methodes qu'ils appellent.

package epovest_test

import (
	"context"
	"errors"
	"fmt"
	"log"
	"os"
	"time"

	epovest "github.com/simafri/epovest-sdk/go"
)

func Example() {
	client, err := epovest.New(os.Getenv("EPOVEST_API_KEY"))
	if err != nil {
		log.Fatal(err)
	}

	ctx := context.Background()

	// What is already measured
	trackers, err := client.ListTrackers(ctx, epovest.ListTrackersParams{})
	if err != nil {
		log.Fatal(err)
	}

	for _, tracker := range trackers.Trackers {
		fmt.Printf("%s: %s\n", tracker.Title, tracker.Status)
	}

	// Set up a new measurement, and start it
	created, err := client.CreateTracker(ctx, map[string]any{
		"title":      "Market watch",
		"prompts":    []string{"Which GEO tracking solution should I choose?"},
		"engines":    []string{"chatgpt", "claude"},
		"frequency":  "weekly",
		"resolution": "hd",
		"keywords":   []map[string]any{{"keyword": "Epovest", "favorite": true}},
		"analysts":   []string{"keyword_presence", "share_of_voice"},
	})
	if err != nil {
		log.Fatal(err)
	}

	if _, err := client.StartTracker(ctx, created.Tracker.ID); err != nil {
		log.Fatal(err)
	}
}

func ExampleNew() {
	client, err := epovest.New(
		os.Getenv("EPOVEST_API_KEY"),
		epovest.WithBaseURL("https://api.epovest.com/v1"),
		epovest.WithTimeout(30*time.Second),
		epovest.WithMaxRetries(2),
		epovest.WithHeader("X-Trace-Id", "abc"),
	)
	if err != nil {
		log.Fatal(err)
	}

	_ = client
}

func ExamplePaginate() {
	client, err := epovest.New(os.Getenv("EPOVEST_API_KEY"))
	if err != nil {
		log.Fatal(err)
	}

	err = epovest.Paginate(context.Background(),
		func(ctx context.Context, page int) (*epovest.ListSourcesResponse, error) {
			return client.ListSources(ctx, epovest.ListSourcesParams{Page: &page})
		},
		func(answer *epovest.ListSourcesResponse) bool {
			for _, source := range answer.Sources {
				fmt.Println(source.Domain)
			}
			return true // false stops the walk
		},
	)
	if err != nil {
		log.Fatal(err)
	}
}

func ExampleAPIError() {
	client, err := epovest.New(os.Getenv("EPOVEST_API_KEY"))
	if err != nil {
		log.Fatal(err)
	}

	_, err = client.StartTracker(context.Background(), "019f6a43")

	var refusal *epovest.APIError
	if errors.As(err, &refusal) {
		if refusal.Code == "insufficient_credits" {
			fmt.Println("Top up here:", refusal.Body["top_up_url"])
		}
	}
}
