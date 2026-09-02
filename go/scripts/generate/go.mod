// Le generateur est un module A PART, et c'est voulu : il lui faut un lecteur YAML, et le module
// publie (github.com/simafri/epovest-sdk/go) ne depend de rien. Un module imbrique est exclu du
// module parent, donc `go build ./...` sur le SDK ne le voit meme pas.
module github.com/simafri/epovest-sdk/go/scripts/generate

go 1.22

require gopkg.in/yaml.v3 v3.0.1
