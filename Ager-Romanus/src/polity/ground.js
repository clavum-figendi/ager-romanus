// The ground of an opening at its own date. A camp has a ditch, stakes and a store, not a finished forum with houses round
// it; and no opening shows a building that the excavators date later.
import { getBuildings } from '../content.js';
import { recordFor } from './state.js';

/** Works that did not stand yet, by opening. Cosa’s harbour industry belongs to the last quarter of the second century (excavation). */
const CAMP = ['market', 'temple', 'foundry', 'pottery', 'smithy', 'weaver', 'emporium', 'shipyard', 'compitum', 'dyeworks', 'winepress', 'oilpress', 'wall', 'fishery', 'garum', 'barracks', 'cistern', 'claypit'];
const ABSENT = Object.freeze({
  'cosa-197': ['fishery', 'garum', 'compitum'], 'cosa-218': ['fishery', 'garum', 'compitum'], 'alba-303': CAMP, 'alba-209': ['weaver', 'compitum'], 'placentia-218': CAMP, 'placentia-190': ['temple', 'foundry', 'compitum'], 'aquileia-181': CAMP, 'aquileia-169': ['foundry'],
  'narbo-118': CAMP, 'palma-123': CAMP, 'carthage-122': [...CAMP, 'tower'], 'puteoli-194': ['emporium', 'shipyard', 'pottery', 'compitum'], 'lugdunum-43': CAMP.filter(x => x !== 'smithy'), 'brundisium-244': ['emporium', 'shipyard', 'dyeworks', 'harbor', 'compitum'], 'paestum-273': ['compitum'], 'carteia-171': ['compitum'],
  'ostia-240': ['emporium'], 'ostia-240-harbour': ['emporium', 'dyeworks', 'fishery'], 'ostia-218': [],
});
/** Clears what is too early and leaves as many houses as the townspeople need, with a few to spare. */
export function prepareGround(w, options) {
  const rec = recordFor(options, w.startYearBCE); if (!rec) return;
  const defs = getBuildings(w), absent = new Set(ABSENT[rec.id] ?? []), forum = w.map.tiles.find(t => t.building?.type === 'forum') ?? w.map.tiles[Math.floor(w.map.tiles.length / 2)], gone = new Set();
  const clear = t => { gone.add(t.id); t.building = null; };
  for (const t of w.map.tiles) if (t.building && absent.has(t.building.type)) clear(t);
  const homes = w.map.tiles.filter(t => defs[t.building?.type]?.role === 'housing').sort((a, b) => Math.hypot(a.x - forum.x, a.y - forum.y) - Math.hypot(b.x - forum.x, b.y - forum.y) || a.id - b.id), size = w.content.scenarios[w.options.scenario].initial.districtHouse ?? 28, people = w.cohorts.reduce((n, c) => n + c.count, 0);
  for (const t of homes.slice(Math.max(4, Math.ceil(people * 118 / 100 / size)))) clear(t);
  for (const t of w.map.tiles) if (t.building?.type === 'annex' && gone.has(t.building.of)) t.building = null;
}
