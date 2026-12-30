// What of the wider world can be seen from the town today: dealers on the market and the quay, families camped at the gate, a column on
// the road in a year of war, watchers on a hill before a raid, and smoke standing over a neighbour's fields. Read from the record;
// happenings.js gives each its place.
import { STAY, atMarket, visitLine } from './border-trade.js';
import { callers, whence } from './callers.js';
import { upper } from './kernel.js';
import { tally } from './number-words.js';
import { armiesHere, stateOf } from './peers.js';
import { named } from './wars.js';
import { cultureOf } from './place-look.js';
import { peopleDef } from './realm.js';
import { daysPlayed } from './towns.js';
import { HOME, threatName } from './settlement-world.js';
import { PLACE_COORDINATES } from './settlement-catalog.js';

const COLUMN_EVERY = 45, COLUMN_DAYS = 4;
const list = names => names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
/** The way to a neighbour from the town, as a unit vector on the map (north is up). */
function wayTo(w, i) {
  const a = PLACE_COORDINATES[HOME[w.options.scenario]], b = PLACE_COORDINATES[w.neighbors[i].name], angle = a && b ? Math.atan2(-(b[1] - a[1]), (b[0] - a[0]) * Math.cos(a[1] * Math.PI / 180)) : (i + .5) * Math.PI / 2;
  return [Math.cos(angle), Math.sin(angle)];
}
const goods = (w, c) => c.sells ? `${c.quantity} ${(w.content.commodities?.[c.good]?.name ?? c.good).toLowerCase()} for ${c.ask} coins` : `${c.ask} coins for ${c.quantity} grain`;
/** The dress of the border peoples, as near as the street has it. */
const DRESS = { ligurian: 'gallic', sardinian: 'italic', corsican: 'italic', '': 'gallic' };
export const dressOf = def => { const culture = cultureOf(def); return DRESS[culture] ?? culture; };
export function gateScenes(w) {
  const out = [], add = (scene, where, from, until, title, text, more = {}) => out.push({ scene, where, from, until, title, text, ...more });
  // Those from across the border who have come to market of their own accord.
  const guests = atMarket(w);
  if (guests.length) add('hillfolk', 'market', guests[0].day, guests[0].day + STAY, `${upper(list(guests.map(g => `the ${g.def.name}`)))} at market`, guests.map(g => `The ${g.def.name} brought ${visitLine(g)}.`).join(' '), { folk: guests.map(({ def, brought }) => ({ speech: dressOf(def), goods: brought.map(b => b.good) })), weight: 3, tag: guests.map(g => g.people).join('+') });
  if (!w.peers) return out;
  // The dealers, by where they stand.
  const dealers = callers(w).filter(c => !c.done);
  for (const [scene, place] of [['pedlars', 'market'], ['captain', 'quay'], ['drover', 'gate']]) {
    const here = dealers.filter(c => c.place === place); if (!here.length) continue;
    add(scene, place, w.day, Math.max(...here.map(c => c.leaves)), scene === 'captain' ? `${list(here.map(c => `${c.name} of ${whence(c)}`))} at the quay` : scene === 'drover' ? `${list(here.map(c => c.home))} ${here.length > 1 ? 'want' : 'wants'} grain` : `Dealers from ${list(here.map(whence))}`,
      here.map(c => `${c.name} offers ${goods(w, c)}.`).join(' '), { callers: here.map(c => c.k), who: here.map(({ speech, good, sells }) => ({ speech, good, sells })), weight: 2, tag: here.map(c => c.k).join('+') });
  }
  const camp = w.peers.refugees;
  if (camp) add('refuge', 'country', camp.until - (camp.fed ? 60 : 25), camp.until, `Families from ${w.neighbors[camp.from].name}`, `${camp.heads} people are camped outside the walls. ${camp.fed ? 'Bread is carried out to them every morning.' : 'They have eaten what they brought.'}`, { size: Math.min(3, camp.heads / 18), weight: 4, petition: w.decisions.find(d => d.kind === 'peer-refugees')?.id });
  // While an enemy stands within reach, Roman columns pass every few weeks.
  const near = armiesHere(w), since = w.day % COLUMN_EVERY;
  if (near.length && daysPlayed(w) > 20 && since < COLUMN_DAYS) add('column', 'country', w.day - since, w.day - since + COLUMN_DAYS, 'A column on the road', `Two maniples and their baggage, marching against ${named(near[0].label)}, ${tally(near[0].miles, 'miles')} off. They will not stop for more than water.`, { weight: 4 });
  const t = w.settlement.world.threats[0], left = t ? t.arrives - w.day : 0;
  if (t && left > 8 && t.from !== 'sea') add('watchers', 'country', w.day, t.arrives - 8, 'Strangers on the rise', `Two riders have sat there since morning, counting the gates. ${threatName(t)}: ${left} days off, by the scouts.`, { weight: 4, foe: true });
  else {
    const hostile = w.settlement.realm.peoples.find(p => p.stance === 'hostile');
    if (hostile && w.day % 30 < 4) add('watchers', 'country', w.day - w.day % 30, w.day - w.day % 30 + 4, `Some of the ${peopleDef(w, hostile.id).name}`, 'They water their mules at your stream, armed, and look at the walls. Nobody has sent them, they say.', { weight: 2 });
  }
  const smoke = w.neighbors.flatMap((n, i) => { const s = stateOf(w, i); return s === 'siege' || s === 'taken' ? [{ way: wayTo(w, i), why: `${n.name} is ${s === 'siege' ? 'under siege' : 'in enemy hands'}.` }] : w.peers.quarrel && [w.peers.quarrel.a, w.peers.quarrel.b].includes(i) && w.day % 30 < 6 ? [{ way: wayTo(w, i), why: `Barns are burning in the country of ${n.name}.` }] : []; });
  if (t && Number.isInteger(t.from) && left > 0 && left <= 20) smoke.push({ way: wayTo(w, t.from), why: 'Farms are burning along the road they are taking.' });
  if (smoke.length) add('horizon', 'horizon', w.day, w.day + 1, 'Smoke on the horizon', smoke.map(s => s.why).join(' '), { ways: smoke.map(s => s.way), weight: 3, tag: smoke.map(s => s.way[0].toFixed(2)).join('+') });
  return out;
}
