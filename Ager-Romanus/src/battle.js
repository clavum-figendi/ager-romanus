// On the wall. When raiders reach the town the magistrate may take the command himself; how well the wall was held (0 to 4) is entered
// as an order, and counts for or against the town when the attack is decided.
import { cityEncounter } from './encounter.js';

export const WALL_ORDER = 'wall.stand';
/** What the day on the wall adds to the defence, by how it went. */
export const WORTH = Object.freeze([-14, 0, 10, 20, 32]);
export const HELD = Object.freeze(['The gate was forced', 'The wall barely held', 'The wall held', 'They broke on the wall', 'They fled from the wall']);
const stood = (w, t) => w.journal.find(e => e.command.type === WALL_ORDER && e.command.threat === t.id);
/** Points of defence, for or against, earned on the wall against this band; and the men an ally has sworn to send. */
export function standing(w, t) {
  if (!w.peers) return 0;
  const held = stood(w, t), town = cityEncounter(t, w.day);
  return (held ? WORTH[held.command.score] : 0) + (town ? 12 * w.peers.towns.filter(n => n.pact > w.day && n.mood === 'well').length : 0);
}
/** The band that stands before the town today and has not yet been met: null where there is none. */
export function atTheWall(w) {
  if (!w.peers || !w.authority.levy) return null;
  const t = w.settlement.world.threats.find(t => cityEncounter(t, w.day) && t.arrives > w.day && t.arrives - w.day <= 3 && t.prepared !== 'tribute');
  return t && !stood(w, t) ? t : null;
}
export const wall = Object.freeze({
  syntax: c => Object.keys(c).length === 3 && Number.isSafeInteger(c.threat) && c.threat >= 0 && Number.isInteger(c.score) && c.score >= 0 && c.score <= 4,
  issue: (w, c) => atTheWall(w)?.id === c.threat ? '' : 'No enemy stands before the wall.',
  run(w, c, ctx) {
    const people = [-3, 0, 2, 4, 6][c.score], g = w.civic.watch;
    w.factions[0].support = Math.max(0, Math.min(100, w.factions[0].support + people));
    g.morale = Math.max(0, Math.min(100, g.morale + [-10, 0, 4, 8, 12][c.score]));
    ctx.report('region', HELD[c.score], ['They got a ladder up beside the gate and were among the houses before the reserve came. The rest will come tomorrow, and they will come gladly.',
      'It was a near thing. The reserve ran from one ladder to the next all morning, and the enemy is still there.', 'Ladders thrown down, stones carried up again. They have drawn off out of bowshot to think it over.',
      'You were seen everywhere along the wall. They have left their ladders in the ditch and their courage with them.', 'They ran, and the boys of the town ran after them with stones. Your name was shouted from the gate.'][c.score], 'significant');
  }
});
