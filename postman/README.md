# Epovest in Postman

`epovest.postman_collection.json` is the whole REST API v1 as a Postman collection: 70 requests in
14 folders, with the description of every parameter and an example body where a route takes one.

## Use it

1. In Postman, **Import** and drop the file in (or paste the raw URL of this file).
2. Open the collection variables and set **`apiKey`** to your key, `epo_...`. The owner of the
   account creates one in the app, at https://app.epovest.com/account/api-keys.
3. Send a request. `baseUrl` is already the canonical `https://api.epovest.com/v1`.

Authentication is set on the collection, so every request inherits it: nothing to paste per request.

## It is generated

Like the SDKs, the collection is written from the OpenAPI 3.1 description the API serves at
[epovest.com/docs/openapi.json](https://epovest.com/docs/openapi.json), by the converter Postman
publishes. The continuous integration replays that conversion and refuses a difference, so what you
import is what the description says.

Corrections go to the description, in the application repository, never to this file.
