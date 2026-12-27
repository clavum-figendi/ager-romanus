// The heavy work that need not be done in the page: a snapshot proved, hashed and packed, and the fight of tomorrow
// played beforehand. It is given a plain copy of the world, and answers; it never decides anything.
import { advance, loadWorld, saveWorld, stateHash } from './sim.js';
import { lastFought } from './combat.js';
import { parcel } from './save-shelf.js';

export const JOBS = {
  save(w) { const text = saveWorld(w); loadWorld(text); return { text, base: stateHash(w), stored: parcel(text, w) }; },
  rehearse(w) { const before = lastFought(); advance(w, 1); const now = lastFought(); return now === before ? null : now; },
};
if (typeof document === 'undefined' && typeof self !== 'undefined' && typeof self.postMessage === 'function') self.onmessage = ({ data: { id, job, world } }) => {
  try { self.postMessage({ id, result: JOBS[job](world) }); } catch (err) { self.postMessage({ id, error: String(err?.message ?? err) }); }
};
