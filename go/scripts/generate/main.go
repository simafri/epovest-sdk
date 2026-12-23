// Commande generate reecrit la partie generee du SDK Go depuis docs/openapi.yaml.
//
//	cd sdk/go/scripts/generate && go run .
//
// Trois fichiers en sortent, et aucun ne s'edite a la main :
//
//   - models_gen.go, un type Go par objet nomme de l'API, les enumerations comprises ;
//   - responses_gen.go, un type par operation, pour qu'un appel soit type par ce qu'il repond ;
//   - operations_gen.go, une methode par operation sur *Client, ses parametres de requete
//     epeles, portant son resume, sa portee et son outil MCP.
//
// La description est la SOURCE, et la CI rejoue ce programme pour verifier que ce qui est committe
// est ce qu'il produit : un SDK qui derive du contrat est pire que pas de SDK, parce qu'on le croit.
//
// Ce programme vit dans SON PROPRE MODULE : il lui faut un lecteur YAML, et le module publie, lui,
// ne depend de rien.
package main

import (
	"bytes"
	"fmt"
	"go/format"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"

	"gopkg.in/yaml.v3"
)

var verbs = []string{"get", "post", "put", "patch", "delete"}

const banner = "// FICHIER GENERE, ne pas editer : `go run .` dans scripts/generate le reecrit depuis\n" +
	"// docs/openapi.yaml, la description de l'API que ce SDK parle.\n\npackage epovest\n"

// Les sigles que Go veut voir en capitales, sans quoi `UrlHttpApi` traverserait toute la surface
// publique du paquet.
var initialisms = map[string]string{
	"id": "ID", "ids": "IDs", "url": "URL", "urls": "URLs", "api": "API", "http": "HTTP",
	"https": "HTTPS", "html": "HTML", "json": "JSON", "uuid": "UUID", "ai": "AI", "mcp": "MCP",
	"seo": "SEO", "geo": "GEO", "aa": "AA", "utc": "UTC", "iso": "ISO", "css": "CSS",
}

type spec struct {
	Paths      map[string]yaml.Node `yaml:"paths"`
	Components struct {
		Schemas    yaml.Node            `yaml:"schemas"`
		Parameters map[string]parameter `yaml:"parameters"`
	} `yaml:"components"`
}

type parameter struct {
	Ref         string `yaml:"$ref"`
	Name        string `yaml:"name"`
	In          string `yaml:"in"`
	Required    bool   `yaml:"required"`
	Description string `yaml:"description"`
	Schema      schema `yaml:"schema"`
}

type schema struct {
	Ref                  string             `yaml:"$ref"`
	Type                 any                `yaml:"type"`
	Format               string             `yaml:"format"`
	Description          string             `yaml:"description"`
	Enum                 []any              `yaml:"enum"`
	Items                *schema            `yaml:"items"`
	Properties           map[string]*schema `yaml:"properties"`
	PropertyOrder        []string           `yaml:"-"`
	Required             []string           `yaml:"required"`
	Nullable             bool               `yaml:"nullable"`
	AdditionalProperties yaml.Node          `yaml:"additionalProperties"`
	OneOf                []*schema          `yaml:"oneOf"`
	AnyOf                []*schema          `yaml:"anyOf"`
	AllOf                []*schema          `yaml:"allOf"`
}

type operation struct {
	Path        string
	Method      string
	ID          string
	Name        string
	Summary     string
	Description string
	Scope       string
	Tool        string
	PathParams  []string
	Query       []parameter
	HasBody     bool
	Response    *schema
}

func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}

func run() error {
	root, err := repository()
	if err != nil {
		return err
	}
	target := filepath.Join(root, "sdk", "go")

	raw, err := os.ReadFile(filepath.Join(root, "docs", "openapi.yaml"))
	if err != nil {
		return fmt.Errorf("la description ne se lit pas: %w", err)
	}

	var document spec
	if err := yaml.Unmarshal(raw, &document); err != nil {
		return fmt.Errorf("la description ne s'analyse pas: %w", err)
	}

	schemas, order, err := namedSchemas(&document)
	if err != nil {
		return err
	}

	operations, err := collect(&document)
	if err != nil {
		return err
	}

	if err := write(filepath.Join(target, "models_gen.go"), models(schemas, order)); err != nil {
		return err
	}
	if err := write(filepath.Join(target, "responses_gen.go"), responses(operations)); err != nil {
		return err
	}
	if err := write(filepath.Join(target, "operations_gen.go"), clients(operations)); err != nil {
		return err
	}

	fmt.Printf("Genere depuis %s : %d operations, %d objets nommes.\n",
		filepath.Join(root, "docs", "openapi.yaml"), len(operations), len(order))

	return nil
}

// namedSchemas rend les objets nommes DANS L'ORDRE de la description : un ordre alphabetique
// melangerait les enumerations aux objets, et une sortie stable est ce que le garde de derive
// compare.
func namedSchemas(document *spec) (map[string]*schema, []string, error) {
	node := document.Components.Schemas
	if node.Kind != yaml.MappingNode {
		return nil, nil, fmt.Errorf("components.schemas n'est pas une table")
	}

	schemas := map[string]*schema{}
	order := make([]string, 0, len(node.Content)/2)

	for i := 0; i+1 < len(node.Content); i += 2 {
		name := node.Content[i].Value
		one := &schema{}
		if err := node.Content[i+1].Decode(one); err != nil {
			return nil, nil, fmt.Errorf("le schema %s ne s'analyse pas: %w", name, err)
		}
		one.PropertyOrder = keysInOrder(node.Content[i+1])
		orderNested(node.Content[i+1], one)

		schemas[name] = one
		order = append(order, name)
	}

	return schemas, order, nil
}

// keysInOrder rend les noms de proprietes tels que le YAML les pose. Le decodage en table les
// perdrait, et un ordre qui bouge d'une execution a l'autre rendrait le garde de derive ininterpretable.
func keysInOrder(node *yaml.Node) []string {
	properties := child(node, "properties")
	if properties == nil {
		return nil
	}

	names := make([]string, 0, len(properties.Content)/2)
	for i := 0; i+1 < len(properties.Content); i += 2 {
		names = append(names, properties.Content[i].Value)
	}

	return names
}

// orderNested descend l'ordre des cles dans les objets imbriques, aussi loin qu'ils vont.
func orderNested(node *yaml.Node, target *schema) {
	if properties := child(node, "properties"); properties != nil {
		for i := 0; i+1 < len(properties.Content); i += 2 {
			name := properties.Content[i].Value
			if nested, ok := target.Properties[name]; ok {
				nested.PropertyOrder = keysInOrder(properties.Content[i+1])
				orderNested(properties.Content[i+1], nested)
			}
		}
	}

	if items := child(node, "items"); items != nil && target.Items != nil {
		target.Items.PropertyOrder = keysInOrder(items)
		orderNested(items, target.Items)
	}
}

func child(node *yaml.Node, key string) *yaml.Node {
	if node == nil || node.Kind != yaml.MappingNode {
		return nil
	}
	for i := 0; i+1 < len(node.Content); i += 2 {
		if node.Content[i].Value == key {
			// Une ANCRE reprise ailleurs (`properties: *trackerFields`) se lit comme ce qu'elle
			// designe : le noeud alias, lui, ne porte aucun contenu.
			if node.Content[i+1].Kind == yaml.AliasNode {
				return node.Content[i+1].Alias
			}
			return node.Content[i+1]
		}
	}

	return nil
}

// collect rend toutes les operations de la description, dans l'ordre ou les chemins les declarent.
func collect(document *spec) ([]operation, error) {
	found := []operation{}
	paths := document.Paths

	// L'ordre des chemins est celui du document : yaml.Node le garde, une map ne le garderait pas.
	names := make([]string, 0, len(paths))
	for path := range paths {
		names = append(names, path)
	}
	sort.Strings(names)

	for _, path := range names {
		item := paths[path]

		var shared []parameter
		if node := child(&item, "parameters"); node != nil {
			if err := node.Decode(&shared); err != nil {
				return nil, err
			}
		}

		for _, verb := range verbs {
			node := child(&item, verb)
			if node == nil {
				continue
			}

			var raw struct {
				OperationID string      `yaml:"operationId"`
				Summary     string      `yaml:"summary"`
				Description string      `yaml:"description"`
				Scope       string      `yaml:"x-scope"`
				Tool        string      `yaml:"x-mcp-tool"`
				Parameters  []parameter `yaml:"parameters"`
				RequestBody *struct{}   `yaml:"requestBody"`
				Responses   yaml.Node   `yaml:"responses"`
			}
			if err := node.Decode(&raw); err != nil {
				return nil, fmt.Errorf("%s %s ne s'analyse pas: %w", verb, path, err)
			}

			name := pascal(raw.OperationID)
			if raw.Tool != "" && pascal(raw.Tool) != name {
				return nil, fmt.Errorf(
					"%s s'appellerait %s, et son outil MCP est %s : les deux noms sont censes n'en faire qu'un",
					raw.OperationID, name, raw.Tool)
			}

			query := []parameter{}
			for _, one := range append(append([]parameter{}, shared...), raw.Parameters...) {
				resolved, err := resolve(document, one)
				if err != nil {
					return nil, err
				}
				if resolved.In == "query" {
					query = append(query, resolved)
				}
			}

			response, err := successSchema(&raw.Responses)
			if err != nil {
				return nil, fmt.Errorf("%s: %w", raw.OperationID, err)
			}

			found = append(found, operation{
				Path:        path,
				Method:      strings.ToUpper(verb),
				ID:          raw.OperationID,
				Name:        name,
				Summary:     raw.Summary,
				Description: raw.Description,
				Scope:       raw.Scope,
				Tool:        raw.Tool,
				PathParams:  placeholders(path),
				Query:       query,
				HasBody:     raw.RequestBody != nil,
				Response:    response,
			})
		}
	}

	return found, nil
}

// resolve suit la reference d'un parametre partage (Page, TrackerId...).
func resolve(document *spec, one parameter) (parameter, error) {
	if one.Ref == "" {
		return one, nil
	}

	name := one.Ref[strings.LastIndex(one.Ref, "/")+1:]
	shared, ok := document.Components.Parameters[name]
	if !ok {
		return parameter{}, fmt.Errorf("le parametre partage %s n'existe pas", name)
	}

	return shared, nil
}

// successSchema rend ce que l'operation repond quand elle reussit.
//
// Une route qui repond 201 a la creation et 200 au rejeu decrit deux fois le meme corps : une seule
// forme en sort. Deux formes qui different vraiment laissent la reponse ouverte plutot que d'en
// choisir une.
func successSchema(responses *yaml.Node) (*schema, error) {
	shapes := []*schema{}
	encoded := map[string]bool{}

	for _, status := range []string{"200", "201"} {
		answer := child(responses, status)
		if answer == nil {
			continue
		}

		node := child(child(child(answer, "content"), "application/json"), "schema")
		if node == nil {
			continue
		}

		one := &schema{}
		if err := node.Decode(one); err != nil {
			return nil, err
		}
		one.PropertyOrder = keysInOrder(node)
		orderNested(node, one)

		// Le YAML re-ecrit, et jamais `fmt.Sprint(node)` : un noeud porte sa LIGNE, donc deux corps
		// identiques ne se reconnaissaient pas, et six reponses sortaient en table sans type.
		text, err := yaml.Marshal(node)
		if err != nil {
			return nil, err
		}
		fingerprint := string(text)
		if encoded[fingerprint] {
			continue
		}
		encoded[fingerprint] = true
		shapes = append(shapes, one)
	}

	if len(shapes) == 1 {
		return shapes[0], nil
	}

	return nil, nil
}

var placeholder = regexp.MustCompile(`\{(\w+)\}`)

func placeholders(path string) []string {
	names := []string{}
	for _, match := range placeholder.FindAllStringSubmatch(path, -1) {
		names = append(names, match[1])
	}

	return names
}

// --------------------------------------------------------------------------------------
// models_gen.go
// --------------------------------------------------------------------------------------

func models(schemas map[string]*schema, order []string) string {
	out := &bytes.Buffer{}
	out.WriteString(banner)

	for _, name := range order {
		one := schemas[name]
		out.WriteString("\n")
		out.WriteString(comment(name, one.Description))

		if len(one.Enum) > 0 {
			out.WriteString(fmt.Sprintf("type %s string\n\n", name))
			out.WriteString("const (\n")
			for _, value := range one.Enum {
				// Un `null` dans une enumeration dit que le CHAMP peut etre absent, jamais qu'il
				// existe une valeur nommee « null » : il se lit sur le type du champ, qui se
				// pointe, et n'a aucune constante a lui.
				if value == nil {
					continue
				}
				text := fmt.Sprint(value)
				out.WriteString(fmt.Sprintf("\t%s%s %s = %q\n", name, pascal(text), name, text))
			}
			out.WriteString(")\n")
			continue
		}

		out.WriteString(fmt.Sprintf("type %s %s\n", name, goType(one, true, 0)))
	}

	return gofmt(out.String())
}

// --------------------------------------------------------------------------------------
// responses_gen.go
// --------------------------------------------------------------------------------------

func responses(operations []operation) string {
	out := &bytes.Buffer{}
	out.WriteString(banner)

	for _, one := range operations {
		name := one.Name + "Response"
		out.WriteString("\n")
		out.WriteString(comment(name, fmt.Sprintf("what %s answers.", one.Name)))

		if one.Response == nil {
			// La description ne s'engage pas sur UNE forme : le SDK ne s'engage pas non plus, et
			// rend la carte JSON telle quelle plutot que d'inventer un contrat.
			out.WriteString(fmt.Sprintf("type %s map[string]any\n", name))
			continue
		}

		out.WriteString(fmt.Sprintf("type %s %s\n", name, goType(one.Response, true, 0)))
	}

	return gofmt(out.String())
}

// --------------------------------------------------------------------------------------
// operations_gen.go
// --------------------------------------------------------------------------------------

func clients(operations []operation) string {
	out := &bytes.Buffer{}
	out.WriteString(banner)
	out.WriteString("\nimport (\n\t\"context\"\n\t\"net/url\"\n)\n")

	for _, one := range operations {
		if len(one.Query) > 0 {
			out.WriteString("\n")
			out.WriteString(comment(one.Name+"Params",
				fmt.Sprintf("the query parameters of %s. What is left at nil is left out of the request.", one.Name)))
			out.WriteString(fmt.Sprintf("type %sParams struct {\n", one.Name))
			for _, parameter := range one.Query {
				field := pascal(parameter.Name)
				description := parameter.Description
				if parameter.Required {
					description = strings.TrimSpace("Required. " + description)
				}
				out.WriteString(fieldComment(field, description, 1))
				out.WriteString(fmt.Sprintf("\t%s %s\n", field, queryType(parameter)))
			}
			out.WriteString("}\n")
		}
	}

	for _, one := range operations {
		out.WriteString("\n")
		out.WriteString(method(one))
	}

	return gofmt(out.String())
}

func method(one operation) string {
	arguments := []string{"ctx context.Context"}
	for _, name := range one.PathParams {
		arguments = append(arguments, fmt.Sprintf("%s string", lowerCamel(name)))
	}
	if len(one.Query) > 0 {
		arguments = append(arguments, fmt.Sprintf("params %sParams", one.Name))
	}
	if one.HasBody {
		arguments = append(arguments, "body any")
	}

	out := &bytes.Buffer{}
	out.WriteString(methodComment(one))
	out.WriteString(fmt.Sprintf("func (c *Client) %s(%s) (*%sResponse, error) {\n",
		one.Name, strings.Join(arguments, ", "), one.Name))

	for _, name := range one.PathParams {
		variable := lowerCamel(name)
		out.WriteString(fmt.Sprintf("\t%sSegment, err := segment(%q, %s)\n", variable, name, variable))
		out.WriteString("\tif err != nil {\n\t\treturn nil, err\n\t}\n\n")
	}
	out.WriteString(fmt.Sprintf("\tpath := %s\n", pathExpression(one.Path)))

	if len(one.Query) > 0 {
		out.WriteString("\tquery := Query(map[string]any{\n")
		for _, parameter := range one.Query {
			out.WriteString(fmt.Sprintf("\t\t%q: params.%s,\n", parameter.Name, pascal(parameter.Name)))
		}
		out.WriteString("\t})\n")
	} else {
		out.WriteString("\tvar query url.Values\n")
	}

	body := "nil"
	if one.HasBody {
		body = "body"
	}

	out.WriteString(fmt.Sprintf("\n\tout := &%sResponse{}\n", one.Name))
	out.WriteString(fmt.Sprintf("\tif err := c.Do(ctx, %q, path, query, %s, out); err != nil {\n", one.Method, body))
	out.WriteString("\t\treturn nil, err\n\t}\n\n\treturn out, nil\n}\n")

	return out.String()
}

// pathExpression rend le chemin, a partir des segments que `segment` a deja echappes et controles :
// un identifiant est une donnee, jamais un morceau d'URL a coller tel quel.
func pathExpression(path string) string {
	if !strings.Contains(path, "{") {
		return fmt.Sprintf("%q", path)
	}

	parts := []string{}
	rest := path
	for {
		open := strings.Index(rest, "{")
		if open < 0 {
			break
		}
		closing := strings.Index(rest[open:], "}") + open

		if open > 0 {
			parts = append(parts, fmt.Sprintf("%q", rest[:open]))
		}
		parts = append(parts, lowerCamel(rest[open+1:closing])+"Segment")
		rest = rest[closing+1:]
	}
	if rest != "" {
		parts = append(parts, fmt.Sprintf("%q", rest))
	}

	return strings.Join(parts, " + ")
}

// methodComment ecrit le commentaire godoc d'une methode : le NOM d'abord, comme Go le demande, et
// le resume conjugue a la troisieme personne. Les resumes de la description sont tous a
// l'imperatif (« List the trackers »), et le nom de l'operation porte le meme verbe : la seule
// chose a faire est de l'accorder.
func methodComment(one operation) string {
	summary := strings.TrimSuffix(strings.TrimSpace(one.Summary), ".")
	lines := []string{strings.TrimSpace(fmt.Sprintf("%s %s.", one.Name, thirdPerson(summary)))}

	if trimmed := unwrap(one.Description); trimmed != "" {
		lines = append(lines, "", trimmed)
	}

	contract := fmt.Sprintf("%s %s. Scope: %s.", one.Method, one.Path, one.Scope)
	if one.Tool != "" {
		contract += fmt.Sprintf(" MCP tool: %s.", one.Tool)
	}
	lines = append(lines, "", contract)

	return commentLines(lines, 0)
}

// comment et fieldComment posent « Nom: description ». Le nom d'abord satisfait godoc, et les
// deux points evitent de fabriquer une grammaire : les descriptions de la source commencent tantot
// par un verbe, tantot par un article, et aucune tournure unique ne les accorde toutes.
func comment(name, text string) string {
	trimmed := unwrap(text)
	if trimmed == "" {
		return fmt.Sprintf("// %s.\n", name)
	}

	return commentLines([]string{fmt.Sprintf("%s: %s", name, trimmed)}, 0)
}

func fieldComment(name, text string, indent int) string {
	trimmed := unwrap(text)
	if trimmed == "" {
		return ""
	}

	return commentLines([]string{fmt.Sprintf("%s: %s", name, trimmed)}, indent)
}

// thirdPerson accorde le verbe de tete : « List » devient « lists », « Archive » « archives ».
func thirdPerson(text string) string {
	fields := strings.Fields(text)
	if len(fields) == 0 {
		return text
	}

	verb := strings.ToLower(fields[0])
	switch {
	case strings.HasSuffix(verb, "s"), strings.HasSuffix(verb, "x"), strings.HasSuffix(verb, "z"),
		strings.HasSuffix(verb, "ch"), strings.HasSuffix(verb, "sh"):
		verb += "es"
	case strings.HasSuffix(verb, "y") && len(verb) > 1 && !strings.ContainsRune("aeiou", rune(verb[len(verb)-2])):
		verb = verb[:len(verb)-1] + "ies"
	default:
		verb += "s"
	}

	return strings.Join(append([]string{verb}, fields[1:]...), " ")
}

// unwrap rend un texte en PARAGRAPHES : les retours a la ligne de la description YAML sont une
// mise en forme de la source, pas des coupures voulues, et les garder ferait des commentaires
// hachés. Une ligne vide reste une ligne vide.
func unwrap(text string) string {
	paragraphs := []string{}
	for _, paragraph := range strings.Split(strings.TrimSpace(text), "\n\n") {
		joined := strings.Join(strings.Fields(paragraph), " ")
		if joined != "" {
			paragraphs = append(paragraphs, joined)
		}
	}

	return strings.Join(paragraphs, "\n\n")
}

func commentLines(lines []string, indent int) string {
	tabs := strings.Repeat("\t", indent)
	out := &bytes.Buffer{}
	for _, line := range lines {
		for _, wrapped := range wrap(line) {
			if wrapped == "" {
				out.WriteString(tabs + "//\n")
				continue
			}
			out.WriteString(tabs + "// " + wrapped + "\n")
		}
	}

	return out.String()
}

// wrap plie a une largeur fixe : le commentaire genere se relit dans un diff, et une ligne qui
// s'allonge parce qu'une phrase a bouge ne reecrit pas le fichier entier.
func wrap(text string) []string {
	lines := []string{}
	for _, paragraph := range strings.Split(strings.TrimSpace(text), "\n") {
		paragraph = strings.TrimSpace(paragraph)
		if paragraph == "" {
			lines = append(lines, "")
			continue
		}

		current := ""
		for _, word := range strings.Fields(paragraph) {
			if current == "" {
				current = word
				continue
			}
			if len(current)+1+len(word) > 96 {
				lines = append(lines, current)
				current = word
				continue
			}
			current += " " + word
		}
		if current != "" {
			lines = append(lines, current)
		}
	}

	return lines
}

// --------------------------------------------------------------------------------------
// Le typage
// --------------------------------------------------------------------------------------

// goType rend le type Go d'un schema. `required` dit si le champ est obligatoire : un champ
// optionnel se pointe, pour que « absent » et « valeur nulle » ne se confondent pas.
func goType(one *schema, required bool, depth int) string {
	if one == nil {
		return "any"
	}

	if one.Ref != "" {
		return pointerIf(!required, one.Ref[strings.LastIndex(one.Ref, "/")+1:])
	}

	if only, nullable := single(one); only != nil {
		return goType(only, required && !nullable, depth)
	}
	if len(one.OneOf) > 0 || len(one.AnyOf) > 0 || len(one.AllOf) > 0 {
		return "any"
	}

	kind, nullable := typeOf(one)
	optional := !required || nullable || one.Nullable

	switch kind {
	case "string":
		return pointerIf(optional, "string")
	case "integer":
		return pointerIf(optional, "int")
	case "number":
		return pointerIf(optional, "float64")
	case "boolean":
		return pointerIf(optional, "bool")
	case "array":
		// Une liste absente et une liste vide se lisent pareil en Go, et `nil` est deja le zero
		// d'une tranche : la pointer n'ajouterait rien.
		return "[]" + goType(one.Items, true, depth)
	case "object":
		if len(one.Properties) == 0 {
			// Une table libre dit parfois ce que valent ses entrees : le type le repete.
			values := &schema{}
			if one.AdditionalProperties.Kind == yaml.MappingNode && one.AdditionalProperties.Decode(values) == nil {
				return "map[string]" + goType(values, true, depth)
			}
			return "map[string]any"
		}

		return pointerIf(optional && depth > 0, structOf(one, depth))
	default:
		return "any"
	}
}

// single rend le seul schema qu'une composition designe vraiment : `oneOf: [X, null]` dit « X, ou
// rien », et `allOf: [X]` ne sert qu'a poser une description a cote d'une reference. nil quand la
// composition en melange plusieurs.
func single(one *schema) (*schema, bool) {
	var only *schema
	nullable := false

	for _, part := range append(append(append([]*schema{}, one.OneOf...), one.AnyOf...), one.AllOf...) {
		if kind, _ := typeOf(part); kind == "null" {
			nullable = true
			continue
		}
		if only != nil {
			return nil, false
		}
		only = part
	}

	return only, nullable
}

func typeOf(one *schema) (string, bool) {
	switch typed := one.Type.(type) {
	case string:
		return typed, false
	case []any:
		kind, nullable := "", false
		for _, value := range typed {
			text := fmt.Sprint(value)
			if text == "null" {
				nullable = true
				continue
			}
			kind = text
		}
		return kind, nullable
	default:
		return "", false
	}
}

func structOf(one *schema, depth int) string {
	required := map[string]bool{}
	for _, name := range one.Required {
		required[name] = true
	}

	names := one.PropertyOrder
	if len(names) == 0 {
		names = make([]string, 0, len(one.Properties))
		for name := range one.Properties {
			names = append(names, name)
		}
		sort.Strings(names)
	}

	out := &bytes.Buffer{}
	out.WriteString("struct {\n")
	for _, name := range names {
		property, ok := one.Properties[name]
		if !ok {
			continue
		}

		field := pascal(name)
		out.WriteString(fieldComment(field, property.Description, depth+1))

		tag := name
		if !required[name] {
			tag += ",omitempty"
		}
		out.WriteString(fmt.Sprintf("%s%s %s `json:%q`\n",
			strings.Repeat("\t", depth+1), field, goType(property, required[name], depth+1), tag))
	}
	out.WriteString(strings.Repeat("\t", depth) + "}")

	return out.String()
}

// queryType rend le type d'un parametre de requete : pointe quand il est facultatif, pour que nil dise
// « pas pose », et nu quand la route le demande, pour que l'editeur le dise avant l'API.
func queryType(one parameter) string {
	kind := optionalType(one)
	if one.Required {
		return strings.TrimPrefix(kind, "*")
	}

	return kind
}

func optionalType(one parameter) string {
	kind, _ := typeOf(&one.Schema)
	switch kind {
	case "integer":
		return "*int"
	case "number":
		return "*float64"
	case "boolean":
		return "*bool"
	case "array":
		return "[]string"
	default:
		if one.Schema.Ref != "" {
			return "*" + one.Schema.Ref[strings.LastIndex(one.Schema.Ref, "/")+1:]
		}
		return "*string"
	}
}

func pointerIf(condition bool, kind string) string {
	if condition {
		return "*" + kind
	}

	return kind
}

// --------------------------------------------------------------------------------------
// Les noms
// --------------------------------------------------------------------------------------

var separators = regexp.MustCompile(`[_\-\s.]+`)

func pascal(text string) string {
	out := &bytes.Buffer{}
	for _, word := range words(text) {
		if fixed, ok := initialisms[strings.ToLower(word)]; ok {
			out.WriteString(fixed)
			continue
		}
		out.WriteString(strings.ToUpper(word[:1]) + word[1:])
	}

	return out.String()
}

func lowerCamel(text string) string {
	name := pascal(text)
	if name == "" {
		return name
	}

	// Un sigle en tete se met en minuscules en ENTIER (`ID` devient `id`), sans quoi `iD` sortirait.
	for _, sigil := range initialisms {
		if strings.HasPrefix(name, sigil) {
			rest := name[len(sigil):]
			if rest == "" || strings.ToUpper(rest[:1]) == rest[:1] {
				return strings.ToLower(sigil) + rest
			}
		}
	}

	lowered := strings.ToLower(name[:1]) + name[1:]
	if reserved[lowered] {
		return lowered + "_"
	}

	return lowered
}

var reserved = map[string]bool{
	"type": true, "range": true, "func": true, "map": true, "chan": true, "var": true,
	"const": true, "package": true, "import": true, "return": true, "default": true,
	"select": true, "case": true, "go": true, "if": true, "for": true, "interface": true,
	"struct": true, "switch": true, "break": true, "continue": true, "else": true,
	"defer": true, "fallthrough": true, "goto": true, "len": true, "cap": true, "copy": true,
}

// words decoupe un identifiant, qu'il soit en snake_case, en camelCase ou en kebab-case.
func words(text string) []string {
	pieces := separators.Split(strings.TrimSpace(text), -1)

	out := []string{}
	for _, piece := range pieces {
		if piece == "" {
			continue
		}

		current := ""
		for i, letter := range piece {
			isUpper := letter >= 'A' && letter <= 'Z'
			if isUpper && i > 0 && current != "" {
				previous := rune(piece[i-1])
				if previous < 'A' || previous > 'Z' {
					out = append(out, current)
					current = ""
				}
			}
			current += string(letter)
		}
		if current != "" {
			out = append(out, current)
		}
	}

	return out
}

// --------------------------------------------------------------------------------------
// L'ecriture
// --------------------------------------------------------------------------------------

func gofmt(source string) string {
	formatted, err := format.Source([]byte(source))
	if err != nil {
		// Rendre la source NON formatee plutot que rien : l'erreur du compilateur qui suit nomme la
		// ligne fautive, ce qu'un message de gofmt ne fait pas toujours.
		fmt.Fprintf(os.Stderr, "gofmt: %v\n", err)
		return source
	}

	return string(formatted)
}

// write pose le fichier avec des fins de ligne LF, quelle que soit la plateforme ou le generateur
// tourne : un `\r` de plus ferait voir au garde de derive un fichier entier reecrit la ou rien n'a
// bouge.
func write(name, content string) error {
	return os.WriteFile(name, []byte(strings.ReplaceAll(content, "\r\n", "\n")), 0o644)
}

// repository remonte depuis le dossier courant jusqu'a celui qui porte docs/openapi.yaml.
//
// Le generateur vit dans un module IMBRIQUE, donc il se lance depuis son propre dossier
// (`cd scripts/generate && go run .`) et jamais depuis la racine du SDK : un chemin relatif ecrit
// en dur casserait au premier deplacement du fichier. Chercher la description, elle, marche d'ou
// qu'on parte.
func repository() (string, error) {
	current, err := os.Getwd()
	if err != nil {
		return "", err
	}

	for {
		if _, err := os.Stat(filepath.Join(current, "docs", "openapi.yaml")); err == nil {
			return current, nil
		}

		parent := filepath.Dir(current)
		if parent == current {
			return "", fmt.Errorf("docs/openapi.yaml est introuvable en remontant depuis le dossier courant")
		}
		current = parent
	}
}
