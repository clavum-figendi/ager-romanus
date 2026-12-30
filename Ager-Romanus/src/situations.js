// What the town and its magistrate are in the middle of, for the music (situation-score.js). Read from the record and never written to it.
import { journeyTo, kindOf } from './visit.js';
import { feastNow } from './feasts.js';

const crossings = new WeakMap();
/** Days left at sea when the magistrate himself is on a ship, or null. */
export function atSea(w) {
  const v = w.peers?.visit, end = v && (v.home ?? v.arrive); if (!v || end <= w.day) return null;
  if (!crossings.has(v)) crossings.set(v, kindOf(v.to) === 'port' || !!journeyTo(w, v.to)?.legs?.some(l => l.mode === 'sea'));
  return crossings.get(v) ? end - w.day : null;
}

/**
 * The situations the town is in, as `{name: {seconds, waits}}`: how long each will last at the present pace, and whether it waits for the clock
 * to run. Scenes the player enters (the wall, the race, the play, the senate, a bargain) announce themselves: Soundscape.enterScene.
 */
export function situationsOf(w, { view = 'city', panel = null, matter = null, night = null, rate = 0, combat = null, canvassing = false } = {}) {
  const found = {}, lasting = days => ({ seconds: rate > 0 ? days / rate : Infinity, waits: true }), open = { seconds: Infinity, waits: false };
  const world = w.settlement?.world, reaped = w.stats?.harvestHistory?.at(-1)?.day, since = reaped === undefined ? Infinity : w.day - reaped, sea = atSea(w);
  if (combat !== null) found.raid = { ...lasting(combat), waits: false };
  if (w.fires?.length) found.fire = open;
  // A feast of the calendar sounds as it is kept: merry, of the vintage, or for the dead. Whoever is at sea does not hear it.
  const feast = sea === null && feastNow(w); if (feast) found[feast.sound] = lasting(feast.day + feast.days - w.day);
  if (w.festivalUntil > w.day) found.festival = lasting(w.festivalUntil - w.day);
  if (matter === 'hearing') found.senate = open;
  if (canvassing) found.canvass = open;
  if (panel === 'comitia') found.election = open;
  const ship = view === 'world' && w.settlement?.realm?.voyages.find(v => v.mode === 'sea' && v.returns > w.day);
  if (sea !== null) found.voyage = lasting(sea); else if (ship) found.voyage = lasting(ship.returns - w.day);
  if (world?.epidemic) found.plague = panel === 'council' && w.decisions?.some(d => d.kind === 'pestilence') ? open : lasting(world.epidemic.until - w.day);
  // The crop is in: for a fortnight in the fields, and for a month to whoever opens the survey or the farmer's year.
  if (matter === 'dry-week' || since < 30 && ['fields', 'almanac'].includes(panel)) found.harvest = open; else if (since < 14) found.harvest = lasting(14 - since);
  if (panel === 'quarter') found.night = open; else if (night !== null && view === 'city' && !panel) found.night = { seconds: night, waits: true };
  return found;
}
