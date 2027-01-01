// The ground of an opening at its own date. A camp has a ditch, stakes and a store, not a finished forum with houses round
// it; and no opening shows a building that the excavators date later.
import { getBuildings } from '../content.js';
import { recordFor } from './state.js';

/** Works that did not stand yet, by opening. Cosa’s harbour industry belongs to the last quarter of the second century (excavation). */
const CAMP = ['market', 'temple', 'foundry', 'pottery', 'smithy', 'weaver', 'emporium', 'shipyard', 'compitum', 'dyeworks', 'winepress', 'oilpress', 'wall', 'fishery', 'garum', 'barracks', 'cistern', 'claypit'];
// Anxur has an existing settlement, Fregellae a first camp. Both may beach boats.
const LATER_WORKS = ['basilica', 'theatre', 'amphitheatre', 'baths', 'macellum', 'aqueduct', 'harbor', 'warehouse', 'curia', 'comitium', 'capitolium', 'porticus', 'arch'];
const ABSENT = Object.freeze({
  'fregellae-328': [...LATER_WORKS, ...CAMP, 'tower'],
  'tarracina-329': [...LATER_WORKS, ...CAMP.filter(x => !['market', 'temple', 'wall', 'fishery'].includes(x)), 'tower'],
  'cosa-197': ['fishery', 'garum', 'compitum'], 'cosa-218': ['fishery', 'garum', 'compitum'], 'alba-303': CAMP, 'alba-209': ['weaver', 'compitum'], 'placentia-218': CAMP, 'placentia-190': ['temple', 'foundry', 'compitum'], 'aquileia-181': CAMP, 'aquileia-169': ['foundry'],
  'narbo-118': CAMP, 'palma-123': CAMP, 'carthage-122': [...CAMP, 'tower'], 'puteoli-194': ['emporium', 'shipyard', 'pottery', 'compitum'], 'lugdunum-43': CAMP.filter(x => x !== 'smithy'), 'equestris-45': CAMP.filter(x => x !== 'smithy'), 'muranum-132': CAMP.filter(x => !['smithy', 'compitum', 'weaver'].includes(x)), 'luna-177': CAMP, 'copia-193': ['emporium', 'shipyard', 'dyeworks', 'compitum'], 'turris-41': CAMP, 'buthrotum-43': ['emporium', 'shipyard', 'compitum'], 'aleria-81': ['emporium', 'shipyard', 'dyeworks', 'barracks', 'compitum'], 'brundisium-244': ['emporium', 'shipyard', 'dyeworks', 'harbor', 'compitum'], 'paestum-273': ['compitum'], 'carteia-171': ['compitum'],
  'ostia-240': ['emporium'], 'ostia-240-harbour': ['emporium', 'dyeworks', 'fishery'], 'ostia-218': [],
});
/**
 * What a later opening has that an earlier one has not, and what lies in ruins there. `built` stands near the forum; `ruins`
 * is the number of burnt or fallen houses. Attested: Diodorus on the theatre and council house of Agyrium (16.83), Strabo on
 * Sinope's harbours, ship-sheds and walls (12.3.11), the temple of Serapis at Puteoli (the wall contract of 105), the baths,
 * council house and meeting place of Fregellae, the basilica and provisions market of Alba (excavation; both late second or
 * early first century), Placentia burnt in 200 (Livy 31.10), Corinth in ruins until 44. The numbers of ruins are invented.
 */
const STATES = Object.freeze({
  'cosa-197': { built: ['cistern', 'tower'], ruins: 5 }, 'tarraco-197': { built: ['wall'] },
  'fregellae-209': { built: ['comitium', 'curia', 'wall'] }, 'fregellae-177': { built: ['comitium', 'curia', 'wall', 'baths', 'temple'] },
  'alba-209': { built: ['comitium', 'tower'] }, 'alba-167': { built: ['comitium', 'curia', 'tower', 'cistern'] }, 'alba-91': { built: ['comitium', 'curia', 'tower', 'cistern', 'basilica', 'macellum', 'temple'] },
  'paestum-216': { built: ['comitium', 'curia'] }, 'brundisium-200': { built: ['temple', 'barracks', 'wall'] }, 'placentia-190': { ruins: 11 }, 'aquileia-169': { built: ['curia'] },
  'generated-mature': { built: ['curia', 'temple', 'warehouse', 'macellum'] }, 'generated-caesarian': { built: ['curia', 'warehouse', 'bakery'] }, 'generated-post': { built: ['wall', 'barracks', 'tower'] }, 'generated-greek': { built: ['theatre', 'curia', 'temple'] },
  'puteoli-105': { built: ['temple', 'harbor', 'warehouse', 'curia'] }, 'narbo-45': { built: ['curia', 'warehouse', 'bakery', 'tavern'] }, 'carthage-44': { ruins: 6 }, 'corinth-44': { ruins: 9 },
  'copia-72': { built: ['comitium', 'curia', 'wall', 'temple', 'warehouse'] }, 'buthrotum-43': { built: ['wall'] }, 'aleria-81': { built: ['wall'] }, 'muranum-132': { built: ['compitum'] },
  'sinope-45': { built: ['harbor', 'shipyard', 'wall', 'curia'] }, 'agyrium-73': { built: ['theatre', 'curia', 'temple'] }, 'carteia-171': { built: ['wall'] },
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
  // A campaign is made twice: once to survey the ground (opening-content.js), then to be played. Only the second has a past.
  const state = STATES[rec.id]; if (!state || w.content.scenarios[w.options.scenario].initial.settling === undefined) return;
  const { width, tiles } = w.map, at = (x, y) => x >= 0 && y >= 0 && x < width && y < w.map.height ? tiles[y * width + x] : null, away = t => Math.hypot(t.x - forum.x, t.y - forum.y), open = t => !!t && t.terrain === 'grass' && !t.building && !t.road && t.estateId === undefined && t.owner !== 'sacred';
  const beside = t => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, y]) => at(t.x + x, t.y + y)?.road), near = tiles.filter(t => open(t) && away(t) >= 2 && away(t) < 22).sort((a, b) => away(a) - away(b) || a.id - b.id), water = t => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, y]) => at(t.x + x, t.y + y)?.terrain === 'water');
  const raise = (t, type, condition = 100) => { t.building = { type, progress: 100, level: 1, condition }; };
  for (const type of state.built ?? []) {
    // Works by the water keep to the shore; defences stand at the edge of the town; the rest gathers round the forum.
    const def = defs[type]; if (!def) continue; const big = def.footprint === 2, block = t => big ? [t, at(t.x + 1, t.y), at(t.x, t.y + 1), at(t.x + 1, t.y + 1)] : [t], shore = ['harbor', 'shipyard', 'landing'].includes(def.role), edge = ['wall', 'tower', 'barracks'].includes(type);
    const pool = shore ? tiles.filter(t => open(t) && water(t) && away(t) < 40).sort((a, b) => away(a) - away(b) || a.id - b.id) : edge ? near.filter(t => away(t) >= 7) : near, t = pool.find(x => block(x).every(open) && (shore || block(x).some(beside))) ?? pool.find(x => block(x).every(open)); if (!t) continue;
    raise(t, type); t.owner = 'public'; if (big) for (const o of block(t).slice(1)) { o.owner = 'public'; o.building = { type: 'annex', progress: 100, level: 1, condition: 100, of: t.id }; }
  }
  for (const t of near.filter(t => open(t) && away(t) >= 3 && beside(t)).slice(0, state.ruins ?? 0)) { raise(t, 'housing', 0); t.owner = 'private'; }
}
