// The journal of an earlier release names the matters of the town by number. While it is played on, nobody comes to the door who
// did not come in that release, so that its orders still find the matters they were given for (local-recovery.js).
const releases = new WeakMap();
/** Releases in their order: 6.10 comes after 6.9. */
const rank = release => { const [major, minor = 0] = String(release ?? 0).split('.').map(Number); return major * 1000 + minor || 0; };
/** Plays on in a town by the callers of another release, as long as `run` lasts. */
export function playedAs(w, release, run) { releases.set(w, rank(release)); try { return run(); } finally { releases.delete(w); } }
/** Whether the callers of a release belong to this town today: always, unless the journal of an earlier one is being played on. */
export const knows = (w, release) => (releases.get(w) ?? Infinity) >= rank(release);
