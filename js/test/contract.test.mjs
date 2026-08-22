/**
 * Le SDK contre sa SOURCE, `docs/openapi.yaml`.
 *
 * Le fichier generique est reecrit par `npm run generate`, et la CI rejoue le
 * script pour verifier que ce qui est committe est ce qu'il produit. Ce test-ci
 * garde l'autre bout : ce que le paquet PUBLIE expose, une fois construit, doit
 * nommer exactement les operations de la description. Un SDK qui derive du
 * contrat est pire que pas de SDK, parce qu'on le croit.
 */

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { parse } from 'yaml';

import { Epovest, VERSION } from '../dist/index.js';

const VERBS = ['get', 'post', 'put', 'patch', 'delete'];

const spec = parse(await readFile(new URL('../../../docs/openapi.yaml', import.meta.url), 'utf8'));
const manifest = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));

function operationIds() {
  const ids = [];
  for (const item of Object.values(spec.paths)) {
    for (const verb of VERBS) {
      if (item[verb] !== undefined) {
        ids.push(item[verb].operationId);
      }
    }
  }

  return ids.sort();
}

function methods() {
  return Object.getOwnPropertyNames(Epovest.prototype)
    .filter((name) => name !== 'constructor')
    .sort();
}

test('the published client carries one method per operation, and nothing else', () => {
  assert.deepEqual(methods(), operationIds());
});

test('every operation of the description is described to the caller', () => {
  for (const [path, item] of Object.entries(spec.paths)) {
    for (const verb of VERBS) {
      const operation = item[verb];
      if (operation === undefined) {
        continue;
      }

      const where = `${verb.toUpperCase()} ${path}`;
      assert.ok(typeof operation.summary === 'string' && operation.summary !== '', `${where} : summary`);
      assert.ok(['read', 'write'].includes(operation['x-scope']), `${where} : x-scope`);
    }
  }
});

test('the version the client announces is the version that is published', () => {
  assert.equal(VERSION, manifest.version);
});

test('the SDK ships without a runtime dependency', () => {
  assert.equal(manifest.dependencies, undefined);
});
