// What of the wider world can be seen from the town today: dealers on the market and the quay, families camped at the gate, a column on
// the road in a year of war, watchers on a hill before a raid, and smoke standing over a neighbour's fields. Read from the record;
// happenings.js gives each its place.
import { callers } from './callers.js';
import { armiesHere, stateOf } from './peers.js';
import { atTheWall } from './battle.js';
import { named } from './wars.js';
import { peopleDef } from './realm.js';
import { THREAT_NAMES, HOME } from './settlement-world.js';
import { PLACE_COORDINATES } from './settlement-catalog.js';

const COLUMN_EVERY = 45, COLUMN_DAYS = 4;
const list = names => names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
/** The way to a neighbour from the town, as a unit vector on the map (north is up). */
export function wayTo(w, i) {
  const a = PLACE_COORDINATES[HOME[w.options.scenario]], b = PLACE_COORDINATES[w.neighbors[i].name], angle = a && b ? Math.atan2(-(b[1] - a[1]), (b[0] - a[0]) * Math.cos(a[1] * Math.PI / 180)) : (i + .5) * Math.PI / 2;
  return [Math.cos(angle), Math.sin(angle)];
}
const goods = (w, c) => c.sells ? `${c.quantity} ${(w.content.commodities?.[c.good]?.name ?? c.good).toLowerCase()} for ${c.ask} coins` : `${c.ask} coins for ${c.quantity} grain`;
export function gateScenes(w) {
  if (!w.peers) return [];
  const out = [], add = (scene, where, from, until, title, text, more = {}) => out.push({ scene, where, from, until, title, text, ...more });
  // The dealers, by where they stand.
  const dealers = callers(w).filter(c => !c.done);
  for (const [scene, place] of [['pedlars', 'market'], ['captain', 'quay'], ['drover', 'gate']]) {
    const here = dealers.filter(c => c.place === place); if (!here.length) continue;
    add(scene, place, w.day, Math.max(...here.map(c => c.leaves)), scene === 'captain' ? `${list(here.map(c => `${c.name} of ${c.home}`))} at the quay` : scene === 'drover' ? `${list(here.map(c => c.home))} ${here.length > 1 ? 'want' : 'wants'} grain` : `Dealers from ${list(here.map(c => c.home))}`,
      here.map(c => `${c.name} offers ${goods(w, c)}.`).join(' '), { callers: here.map(c => c.k), who: here.map(({ speech, good, sells }) => ({ speech, good, sells })), weight: 2, tag: here.map(c => c.k).join('+') });
  }
  const camp = w.peers.refugees;
  if (camp) add('refuge', 'country', camp.until - (camp.fed ? 60 : 25), camp.until, `Families from ${w.neighbors[camp.from].name}`, `${camp.heads} people are camped outside the walls. ${camp.fed ? 'Bread is carried out to them every morning.' : 'They have eaten what they brought.'}`, { size: Math.min(3, camp.heads / 18), weight: 4, petition: w.decisions.find(d => d.kind === 'peer-refugees')?.id });
  // In a year when an enemy stands within reach, Roman columns pass every few weeks.
  const near = armiesHere(w), since = w.day % COLUMN_EVERY;
  if (near.length && w.day > 20 && since < COLUMN_DAYS) add('column', 'country', w.day - since, w.day - since + COLUMN_DAYS, 'A column on the road', `Two maniples and their baggage, marching against ${named(near[0].label)}, ${near[0].miles} miles off. They will not stop for more than water.`, { weight: 4 });
  const t = w.settlement.world.threats[0], left = t ? t.arrives - w.day : 0;
  if (atTheWall(w)) add('ladders', 'gate', w.day, t.arrives, 'They are before the walls', `About ${t.strength} of them. The men on the wall look round for whoever commands.`, { weight: 6, wall: true });
  else if (t && left > 8 && t.from !== 'sea') add('watchers', 'country', w.day, t.arrives - 8, 'Strangers on the rise', `Two riders have sat there since morning, counting the gates. ${THREAT_NAMES[t.kind]}: ${left} days off, by the scouts.`, { weight: 4, foe: true });
  else {
    const hostile = w.settlement.realm.peoples.find(p => p.stance === 'hostile');
    if (hostile && w.day % 30 < 4) add('watchers', 'country', w.day - w.day % 30, w.day - w.day % 30 + 4, `Men of the ${peopleDef(w, hostile.id).name}`, 'They water their mules at your stream, armed, and look at the walls. Nobody has sent them, they say.', { weight: 2 });
  }
  const smoke = w.neighbors.flatMap((n, i) => { const s = stateOf(w, i); return s === 'siege' || s === 'taken' ? [{ way: wayTo(w, i), why: `${n.name} is ${s === 'siege' ? 'under siege' : 'in enemy hands'}.` }] : w.peers.quarrel && [w.peers.quarrel.a, w.peers.quarrel.b].includes(i) && w.day % 30 < 6 ? [{ way: wayTo(w, i), why: `Barns are burning in the country of ${n.name}.` }] : []; });
  if (t && Number.isInteger(t.from) && left > 0 && left <= 20) smoke.push({ way: wayTo(w, t.from), why: 'Farms are burning along the road they are taking.' });
  if (smoke.length) add('horizon', 'horizon', w.day, w.day + 1, 'Smoke on the horizon', smoke.map(s => s.why).join(' '), { ways: smoke.map(s => s.way), weight: 3, tag: smoke.map(s => s.way[0].toFixed(2)).join('+') });
  return out;
}
