// The larger campaign maps: every atlas scenario of a catalogue set on a 96×96 map (see enlarge-map.js).
import { canonicalHash } from './kernel.js';
import { validateContent, deepFreeze } from './content.js';

/** Side of a campaign map, and the belt of country round the 64-tile site. */
export const SIZE = 96, PAD = (SIZE - 64) / 2;
const cache = new WeakMap();
/** A catalogue whose 64×64 atlas scenarios start on 96×96 maps; initial parcels keep their place in the inner map. */
export function enlargedContent(base) {
  if (cache.has(base)) return cache.get(base);
  const db = structuredClone(base);
  for (const sc of Object.values(db.scenarios)) {
    const initial = sc.initial;
    if (initial.mapSize !== 64 || !initial.atlasId) continue;
    initial.mapSize = SIZE;
    for (const parcel of initial.parcels ?? []) parcel.tile = (Math.floor(parcel.tile / 64) + PAD) * SIZE + (parcel.tile % 64) + PAD;
  }
  delete db.hash; db.hash = canonicalHash(db); validateContent(db);
  const result = deepFreeze(db); cache.set(base, result); cache.set(result, result);
  return result;
}
