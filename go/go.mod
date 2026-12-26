// Le module publie ne depend de RIEN : bibliotheque standard seule. C'est ce qu'un client Go
// attend d'un SDK d'API, et c'est ce qui permet de l'ajouter a un binaire sans avoir a discuter sa
// chaine de dependances. Le generateur, lui, a besoin d'un lecteur YAML : il vit dans son propre
// module, sous scripts/generate, et n'entre donc jamais dans celui-ci.
module github.com/simafri/epovest-sdk/go

go 1.22

// Le commentaire collé à `retract` est ce que la commande `go` AFFICHE à qui installe la version
// retirée : il se lit chez le client, donc en anglais comme le reste du module. La ligne vide le
// sépare de cette note, qui sinon partirait avec lui.

// v1.0.0 sent `engine=<nil>` whenever an enum parameter was left unset, so the API refused
// GetResults, GetResponses, ListSources, ListQuests and GetLogbook.
retract v1.0.0
