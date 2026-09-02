// Le SDK contre sa SOURCE, docs/openapi.yaml.
//
// Les trois fichiers _gen.go sont reecrits par `go run .` dans scripts/generate, et la CI rejoue le
// generateur pour verifier que ce qui est committe est ce qu'il produit. Ce test-ci garde l'autre
// bout : ce que le paquet EXPOSE doit nommer exactement les operations de la description. Un SDK qui
// derive du contrat est pire que pas de SDK, parce qu'on le croit.
//
// 🚫 Pas de lecteur YAML ici, et c'est deliberé : une dependance de TEST entre quand meme dans le
// graphe de modules de qui nous installe, et le module publie ne depend de rien. Ce que ce test a
// besoin de lire, ce sont des lignes plates (`operationId:`, `x-mcp-tool:`), donc un balayage suffit.

package epovest

import (
	"os"
	"path/filepath"
	"reflect"
	"regexp"
	"strings"
	"testing"
)

// Les methodes du TRANSPORT, ecrites a la main : elles ne sortent d'aucune operation, et le test de
// recouvrement ci-dessous doit donc les mettre de cote.
var transport = map[string]bool{"Do": true}

var (
	operationLine = regexp.MustCompile(`(?m)^\s+operationId:\s*(\w+)\s*$`)
	toolLine      = regexp.MustCompile(`(?m)^\s+x-mcp-tool:\s*([\w-]+)\s*$`)
	semver        = regexp.MustCompile(`^\d+\.\d+\.\d+$`)
)

func description(t *testing.T) string {
	t.Helper()

	current, err := os.Getwd()
	if err != nil {
		t.Fatalf("le dossier courant ne se lit pas: %v", err)
	}

	for {
		candidate := filepath.Join(current, "docs", "openapi.yaml")
		if raw, err := os.ReadFile(candidate); err == nil {
			return string(raw)
		}

		parent := filepath.Dir(current)
		if parent == current {
			t.Skip("docs/openapi.yaml est hors de portee: le SDK est lu depuis son miroir publie, pas depuis le depot applicatif")
		}
		current = parent
	}
}

func operationIDs(t *testing.T) []string {
	names := []string{}
	for _, match := range operationLine.FindAllStringSubmatch(description(t), -1) {
		names = append(names, match[1])
	}

	if len(names) == 0 {
		t.Fatal("aucune operation lue dans la description: le balayage ne voit plus ce qu'il lisait")
	}

	return names
}

func pascal(text string) string {
	out := &strings.Builder{}
	for _, word := range strings.Split(text, "_") {
		if word == "" {
			continue
		}
		if fixed, ok := map[string]string{"id": "ID", "url": "URL", "api": "API", "mcp": "MCP"}[word]; ok {
			out.WriteString(fixed)
			continue
		}
		out.WriteString(strings.ToUpper(word[:1]) + word[1:])
	}

	return out.String()
}

func TestTheClientCarriesOneMethodPerOperation(t *testing.T) {
	client := reflect.TypeOf(&Client{})

	for _, id := range operationIDs(t) {
		name := strings.ToUpper(id[:1]) + id[1:]
		if _, ok := client.MethodByName(name); !ok {
			t.Errorf("l'operation %s n'a pas de methode %s sur *Client", id, name)
		}
	}
}

func TestTheClientCarriesNothingBeyondTheOperations(t *testing.T) {
	expected := map[string]bool{}
	for _, id := range operationIDs(t) {
		expected[strings.ToUpper(id[:1])+id[1:]] = true
	}

	client := reflect.TypeOf(&Client{})
	for i := 0; i < client.NumMethod(); i++ {
		name := client.Method(i).Name
		if !expected[name] && !transport[name] {
			t.Errorf("*Client expose %s, qui ne sort d'aucune operation de la description", name)
		}
	}
}

func TestTheMethodNamesAreTheMCPToolNames(t *testing.T) {
	// Une seule capacite, un seul nom : l'agent qui passe du MCP au SDK ne reapprend rien. Go ecrit
	// ce nom en capitales initiales, comme PHP et TypeScript l'ecrivent en camel : ce sont les MOTS
	// qui doivent etre les memes, jamais la casse.
	client := reflect.TypeOf(&Client{})

	for _, match := range toolLine.FindAllStringSubmatch(description(t), -1) {
		name := pascal(match[1])
		if _, ok := client.MethodByName(name); !ok {
			t.Errorf("l'outil MCP %s devrait se retrouver en %s sur *Client", match[1], name)
		}
	}
}

func TestEveryOperationAnswersItsOwnNamedType(t *testing.T) {
	// Le type de reponse se prouve par la SIGNATURE : une methode qui rendrait `map[string]any` ou
	// le type d'une autre operation passerait les tests precedents sans que rien ne le dise.
	client := reflect.TypeOf(&Client{})

	for _, id := range operationIDs(t) {
		name := strings.ToUpper(id[:1]) + id[1:]
		method, ok := client.MethodByName(name)
		if !ok {
			continue
		}

		if method.Type.NumOut() != 2 {
			t.Errorf("%s ne rend pas (reponse, erreur)", name)
			continue
		}

		answer := method.Type.Out(0)
		if answer.Kind() != reflect.Pointer || answer.Elem().Name() != name+"Response" {
			t.Errorf("%s rend %s, et non *%sResponse", name, answer, name)
		}
	}
}

func TestTheVersionTheClientAnnouncesReadsAsAVersion(t *testing.T) {
	// L'etiquette du miroir est `go/v<Version>` : c'est elle que le proxy de modules Go sert, donc
	// une chaine qui n'est pas un numero de version ne pourrait jamais etre publiee.
	if !semver.MatchString(Version) {
		t.Errorf("Version vaut %q, qui ne se lit pas comme X.Y.Z", Version)
	}
}
