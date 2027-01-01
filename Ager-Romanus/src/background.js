// The heavy work that need not be done in the page: a snapshot proved, hashed and packed, the fight of tomorrow
// played beforehand, and an opponent's thoughts over a board. It is given a plain copy of the world, and answers; it never decides anything.
import { advance, loadWorld, snapshot } from './sim.js';
import { lastFought } from './combat.js';
import { parcel } from './save-shelf.js';
import { reply } from './boards/opponents.js';

import { makeOpening } from './opening-world.js';

export const JOBS = {
  opening: makeOpening,
  save(w) { const {text,base} = snapshot(w); loadWorld(text); return { text, base, stored: parcel(text, w) }; },
  /** The other side's move in a board game: here the plain copy is a position and not a world. */
  board: reply,
  rehearse(w) { const before = lastFought(); advance(w, 1); const now = lastFought(); return now === before ? null : now; },
};
if (typeof document === 'undefined' && typeof self !== 'undefined' && typeof self.postMessage === 'function') {
  self.onmessage = ({ data: { id, job, world } }) => {
    try { self.postMessage({ id, result: JOBS[job](world) }); } catch (err) { self.postMessage({ id, error: String(err?.message ?? err) }); }
  };
  self.postMessage({}); // it is there
}
