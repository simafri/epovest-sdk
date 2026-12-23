// Le module publie ne depend de RIEN : bibliotheque standard seule. C'est ce qu'un client Go
// attend d'un SDK d'API, et c'est ce qui permet de l'ajouter a un binaire sans avoir a discuter sa
// chaine de dependances. Le generateur, lui, a besoin d'un lecteur YAML : il vit dans son propre
// module, sous scripts/generate, et n'entre donc jamais dans celui-ci.
module github.com/simafri/epovest-sdk/go

go 1.22

// v1.0.0 envoyait `engine=<nil>` des qu'un parametre enumere restait vide : GetResults, GetResponses,
// ListSources, ListQuests et GetLogbook etaient refuses par l'API.
retract v1.0.0
