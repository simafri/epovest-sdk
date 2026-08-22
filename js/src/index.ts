/**
 * The official JavaScript and TypeScript SDK for the Epovest API.
 *
 * ```ts
 * import { Epovest } from 'epovest';
 *
 * const epovest = new Epovest({ apiKey: process.env.EPOVEST_API_KEY! });
 * const { trackers } = await epovest.listTrackers();
 * ```
 *
 * The whole REST API v1 is here, one method per route, generated from the same
 * OpenAPI description the API serves at https://epovest.com/docs/openapi.json.
 */

export { Epovest } from './operations.js';

export {
  DEFAULT_BASE_URL,
  DEFAULT_TIMEOUT_MS,
  EpovestClient,
  EpovestConnectionError,
  EpovestError,
  VERSION,
} from './client.js';

export type { EpovestOptions, RequestOptions } from './client.js';

export type * from './models.js';

export type { BodyOf, OperationName, PathOf, QueryOf, ResultOf, Schemas } from './types.js';

export type { components, operations, paths } from './schema.js';
