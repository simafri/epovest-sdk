/**
 * What the README shows, COMPILED: `npm run typecheck` reads this file and nothing runs it.
 *
 * An excerpt of a README is checked nowhere, and the types are the part of this SDK that a test at
 * run time never sees: a body the API accepts and the compiler refuses is a method nobody can call.
 */

import { Epovest, type BodyOf } from '../src/index.js';

export async function quickstart(): Promise<void> {
  const epovest = new Epovest({ apiKey: 'epo_...' });

  const { tracker } = await epovest.createTracker({
    body: {
      title: 'Market watch',
      prompts: ['Which GEO tracking solution should I choose?'],
      engines: ['chatgpt', 'claude'],
      frequency: 'weekly',
      resolution: 'hd',
      keywords: [{ keyword: 'Epovest', favorite: true }],
      analysts: ['keyword_presence', 'share_of_voice'],
    },
  });

  await epovest.startTracker(tracker.id);

  const { scores } = await epovest.getResults(tracker.id, { query: { analyst: 'keyword_presence' } });
  scores[0]?.citation_rate?.toFixed(2);

  // Only the fields that change: an update asks for none of what a creation requires.
  await epovest.updateTracker(tracker.id, { body: { title: 'Market watch, 2027' } });
  await epovest.archiveTracker(tracker.id);
  await epovest.archiveTracker(tracker.id, { body: { archived: false } });
  await epovest.updateSurface('surface', { body: { languages: ['en', 'pt-br'] } });
  await epovest.getResponses(tracker.id, { query: { engine: 'claude', tone: 'negative' } });
  await epovest.acceptKeywordDiscovery(tracker.id, { body: { domain: 'example.com' } });

  // @ts-expect-error The route refuses the call without an engine, and so does the compiler.
  await epovest.getResponses(tracker.id);
}

export const created: BodyOf<'createTracker'> = {
  title: 'Market watch',
  prompts: ['Which GEO tracking solution should I choose?'],
  engines: ['chatgpt'],
  frequency: 'weekly',
  resolution: 'hd',
};
