// The journal of an earlier release names the matters of the town by number. While it is played on, nobody comes to the door who
// did not come in that release, so that its orders still find the matters they were given for (local-recovery.js).
const releases = new WeakMap();
/** Plays on in a town by the callers of another release, as long as `run` lasts. */
export function playedAs(w, release, run) { releases.set(w, Number.parseFloat(release) || 0); try { return run(); } finally { releases.delete(w); } }
/** Whether the callers of a release belong to this town today: always, unless the journal of an earlier one is being played on. */
export const knows = (w, release) => (releases.get(w) ?? Infinity) >= release;
