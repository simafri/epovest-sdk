/**
 * The glue between the types generated from `docs/openapi.yaml` (`schema.d.ts`,
 * written by openapi-typescript) and the methods generated on top of them
 * (`operations.ts`).
 *
 * Three helpers, one per part of a call: what goes in the query string, what
 * goes in the body, and what comes back. They are named after the operation, so
 * a consumer can hold a payload without knowing the shape of the generated file:
 * `QueryOf<'listSources'>`, `BodyOf<'createTracker'>`, `ResultOf<'getResults'>`.
 */

import type { components, operations } from './schema.js';

/** Every operation of the API, by name: the same names the methods carry. */
export type OperationName = keyof operations;

/** The query parameters of an operation. */
export type QueryOf<O extends OperationName> = operations[O] extends {
  parameters: { query?: infer Q };
}
  ? Q
  : never;

/** The path parameters of an operation. */
export type PathOf<O extends OperationName> = operations[O] extends {
  parameters: { path?: infer P };
}
  ? P
  : never;

/** The JSON body an operation takes. */
export type BodyOf<O extends OperationName> = operations[O] extends {
  requestBody?: { content: { 'application/json': infer B } };
}
  ? B
  : never;

/** The statuses this API answers a successful call with. */
type SuccessStatus = 200 | 201;

/**
 * What an operation answers when it succeeds. Where a route answers `201` on a
 * creation and `200` on a replay, this is the union of the two, which is exactly
 * what the caller has to be ready for.
 */
export type ResultOf<O extends OperationName> = operations[O]['responses'] extends infer R
  ? {
      [S in SuccessStatus & keyof R]: R[S] extends { content: { 'application/json': infer T } } ? T : never;
    }[SuccessStatus & keyof R]
  : never;

export type { components, operations, paths } from './schema.js';

/** Every named object of the API, straight from the description. */
export type Schemas = components['schemas'];
