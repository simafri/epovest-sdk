/**
 * Writes the public Postman collection from `docs/openapi.yaml`.
 *
 *   node scripts/postman.mjs
 *
 * It lands in `sdk/postman/`, next to the SDKs and inside the public mirror, because it is the same
 * kind of thing: an artefact of the description, not a document someone maintains. Postman itself
 * does the conversion (`openapi-to-postmanv2`, their own library), so the collection reads the way a
 * Postman user expects rather than the way we would have guessed.
 *
 * What we settle here rather than leave to the converter:
 *
 * - the API key is a COLLECTION variable, so it is typed once and never in a request;
 * - the base URL is a variable too, so the canonical host can be swapped for a test one;
 * - the collection is named and described from the description, so the page it becomes on
 *   postman.com says what Epovest is;
 * - the output is made REPRODUCIBLE (see {@link stabilise}), because the converter mints a fresh
 *   uuid for the collection, for every item and for every path variable it fills in. Two runs would
 *   otherwise differ on hundreds of lines that say nothing, and the drift guard would read the
 *   random number generator instead of the contract.
 */

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import Converter from 'openapi-to-postmanv2';
import { parse } from 'yaml';

const SPEC = new URL('../../../docs/openapi.yaml', import.meta.url);
const TARGET = new URL('../../postman/epovest.postman_collection.json', import.meta.url);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The id every path parameter shows: one to replace, not one to trust. */
const EXAMPLE_ID = '01980000-0000-7000-8000-000000000000';

const source = await readFile(SPEC, 'utf8');
const spec = parse(source);

const collection = await convert(source);

collection.info.name = 'Epovest API v1';
collection.info.description = {
  content: [
    spec.info.summary,
    '',
    'Every call carries an API key of your Epovest account in the `Authorization` header. Set it once,',
    'in the `apiKey` variable of this collection: the owner of the account creates one in the app, at',
    'https://app.epovest.com/account/api-keys.',
    '',
    'This collection is generated from the OpenAPI 3.1 description the API serves at',
    'https://epovest.com/docs/openapi.json. The prose reference is at https://epovest.com/docs/api.md,',
    'and the task recipes at https://epovest.com/docs/recipes.md.',
  ].join('\n'),
  type: 'text/markdown',
};

collection.auth = {
  type: 'bearer',
  bearer: [{ key: 'token', value: '{{apiKey}}', type: 'string' }],
};

collection.variable = [
  {
    key: 'baseUrl',
    value: spec.servers[0].url,
    type: 'string',
    description: 'The base URL of the REST API v1.',
  },
  {
    key: 'apiKey',
    value: '',
    type: 'string',
    description: 'Your Epovest API key, `epo_...`. Created by the owner of the account in the app.',
  },
];

stabilise(collection);

await mkdir(new URL('./', TARGET), { recursive: true });
await writeFile(TARGET, JSON.stringify(collection, null, 2) + '\n');

console.log(
  `Generated from ${fileURLToPath(SPEC)}: ${count(collection.item)} requests in ${collection.item.length} folders.`,
);

function convert(definition) {
  return new Promise((resolve, reject) => {
    Converter.convert(
      { type: 'string', data: definition },
      {
        folderStrategy: 'Tags',
        // `Schema` et non `Example` : sans exemple dans la description, le convertisseur INVENTE
        // des valeurs avec faker, donc une date de 1953 par champ et un fichier different a chaque
        // passe. En mode schema, chaque champ montre son TYPE (`<string>`, `<uuid>`), ce qui se lit
        // comme un emplacement a remplir et s'ecrit deux fois pareil.
        requestParametersResolution: 'Schema',
        exampleParametersResolution: 'Schema',
        includeAuthInfoInExample: false,
        enableOptionalParameters: false,
      },
      (error, result) => {
        if (error) {
          reject(error);

          return;
        }
        if (!result.result) {
          reject(new Error(result.reason));

          return;
        }

        resolve(result.output[0].data);
      },
    );
  });
}

function count(items) {
  return items.reduce((total, item) => total + (item.item === undefined ? 1 : count(item.item)), 0);
}

/**
 * Takes the chance out of the collection, so that two runs write the same bytes.
 *
 * The converter mints a uuid for the collection and for every item, and fills a path parameter
 * declared as a uuid with a fresh random one. None of the three carries meaning: Postman assigns its
 * own ids on import, and an example id is there to be replaced. What is left is the contract.
 */
function stabilise(node) {
  if (Array.isArray(node)) {
    node.forEach(stabilise);

    return;
  }
  if (node === null || typeof node !== 'object') {
    return;
  }

  delete node.id;
  delete node._postman_id;

  // Les REPONSES d'exemple partent. Le convertisseur les fabrique en descendant le schema, renonce
  // passe une certaine profondeur (« Too many levels of nesting to fake this schema ») et invente un
  // nombre variable de cles pour une table libre : illisible pour un lecteur, et different a chaque
  // passe. La forme des reponses se lit dans la description et dans /docs/api.md, qui la disent
  // juste. Ce que la collection apporte, ce sont les requetes.
  if (node.request !== undefined) {
    delete node.response;
  }

  if (typeof node.value === 'string' && UUID.test(node.value)) {
    node.value = EXAMPLE_ID;
  }

  Object.values(node).forEach(stabilise);
}
