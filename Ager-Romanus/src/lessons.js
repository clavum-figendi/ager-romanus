// Starter lessons and campaign goals. Lessons are ordinary scenarios in a separate content layer
// (so released content hashes are unchanged), played under the base rules on the small 28×28 map.
// Each brings in one part of the game, with only the relevant tools, panels and views shown.
// Goals and standing are read-only judgements of the world; the simulation never sees them.
import { aimsFor } from './polity/aims.js';
import { personOf, you } from './polity/state.js';
import { deepFreeze, validateContent, getBuildings } from './content.js';
import { canonicalHash } from './kernel.js';
import { foodSummary } from './food-summary.js';
import { hasRoadAccess, connectedRoads } from './transport-graph.js';
import { TOWNS } from './towns.js';

const W = 28, at = (x, y) => y * W + x;
const parcel = (x, y, terrain = 'grass', owner = 'public', road = false, building = null) => ({ tile: at(x, y), terrain, owner, road, building });
const working = (w, role) => w.map.tiles.filter(t => t.building?.progress === 100 && (t.building.condition ?? 100) >= 25 && getBuildings(w)[t.building.type]?.role === role).length;
const commands = (w, type) => w.journal.filter(j => j.command?.type === type);
const roads = w => w.map.tiles.filter(t => t.road).length;

// Base-map parcels (see makeMap): the southern lane, the southern stub of the cardo and the central well.
const SOUTH_LANE = [...Array.from({ length: 12 }, (_, i) => [8 + i, 17]), ...Array.from({ length: 6 }, (_, i) => [13, 18 + i])];
const SOUTH_HOUSES = [[9, 18], [11, 18], [14, 18], [16, 18], [12, 20], [14, 20]];

export function missingLane(w) {
  const reached = connectedRoads(w.map);
  return SOUTH_HOUSES.map(([x, y]) => at(x, y)).filter(id => !hasRoadAccess(w.map, id, reached));
}

/** The lesson ladder. `tools`, `panels` and `views` list what the interface shows during the lesson. */
export const LESSONS = deepFreeze([
  {
    id: 'lesson-1', title: 'A well and a street', teaches: 'Building, streets, water and upkeep',
    briefing: [
      'This small town has lost its well, and the lane to the southern houses has washed out.',
      'Pick the well from the tray at the bottom and click open public land near the houses. Then draw a street from the forum to the southern houses: open the Roads tray, pick the gravel road, drag along the route and confirm the plan.',
      'Press ▶ to let time pass. Builders need days to finish, and every public work adds to the monthly upkeep.',
    ],
    tools: ['road', 'well'], panels: [], views: ['city'],
    initial: { treasury: 1400, parcels: [...SOUTH_LANE.map(([x, y]) => parcel(x, y)), parcel(14, 14)] },
    goals: [
      { id: 'well', text: 'Build a well', hint: 'Water tray → well → click public land.', done: w => working(w, 'well') >= 1 },
      { id: 'lane', text: 'Reconnect the six southern houses to the forum', hint: 'Roads tray → Gravel road, then drag a street from the cardo to the houses.', done: w => !missingLane(w).length },
      { id: 'upkeep', text: 'Pay upkeep for two months', hint: 'Let time run to the start of the third month with coins in the treasury.', done: w => w.day >= 60 && w.treasury > 0 },
    ],
    success: 'Water and streets are the bones of a town. Every house you connect can be reached by markets, services and builders.',
  },
  {
    id: 'lesson-2', title: 'The first harvest', teaches: 'Food, granary, distributions and prices',
    briefing: [
      'Households buy grain from the market with their own money; the poorest run short first. The public reserve is yours, and it is finite.',
      'Build a granary: without one, a tenth of the reserve rots each year. Open Households to see who eats, and Accounts to distribute grain.',
      'The harvest comes in on 1 November. Speed up time and see the town through it.',
    ],
    tools: ['road', 'well', 'granary'], panels: ['people', 'economy'], views: ['city'],
    initial: { treasury: 1800, grain: 2600, parcels: [parcel(10, 14)] },
    goals: [
      { id: 'granary', text: 'Build a granary', hint: 'Food tray → granary.', done: w => working(w, 'granary') >= 1 },
      { id: 'release', text: 'Distribute public grain to households once', hint: 'Accounts → Distribute.', done: w => commands(w, 'release').length > 0 },
      { id: 'harvest', text: 'Bring in the harvest with 90% of households fed', hint: 'Watch Households; distribute again if food access falls.', done: w => w.stats.harvestHistory.length > 0 && foodSummary(w) >= 90 },
    ],
    success: 'A full granary is not the same as fed households. Prices, wages and distributions decide who eats.',
  },
  {
    id: 'lesson-3', title: 'Stone and timber', teaches: 'Worksites, crews and materials',
    briefing: [
      'Public works need stone and timber as well as coin. Both come from finite deposits worked by crews.',
      'Build a quarry on the hill to the north-west and a woodcutter in the western woods; lanes already reach both. Then assign a crew to the quarry from its inspector.',
      'Materials travel to the town stores. Open Materials to follow them.',
    ],
    tools: ['road', 'quarry', 'forester'], panels: ['resources', 'economy'], views: ['city'],
    initial: { treasury: 1600, stone: 60, timber: 200, parcels: [[5, 9], [5, 10], [5, 11], [5, 12], [3, 13], [4, 13]].map(([x, y]) => parcel(x, y, 'grass', 'public', true)) },
    goals: [
      { id: 'quarry', text: 'Build a quarry on the hill', hint: 'Industry tray → quarry → a hill parcel by the lane at the top of the hill.', done: w => working(w, 'quarry') >= 1 },
      { id: 'forester', text: 'Build a woodcutter in the woods', hint: 'Industry tray → woodcutter → a wooded parcel by the western lane.', done: w => working(w, 'forester') >= 1 },
      { id: 'crew', text: 'Assign a crew to a worksite', hint: 'Click the quarry → Details → Crew → Assign.', done: w => commands(w, 'logistics.extract').length > 0 },
      { id: 'stone', text: 'Quarry 100 stone', hint: 'Let time pass; crews cut stone each month.', done: w => (w.stats.resourceProduced?.stone ?? 0) >= 100 },
    ],
    success: 'Deposits run out and crews draw on the same free hands as builders. Plan materials before you plan monuments.',
  },
  {
    id: 'lesson-4', title: 'Owners and tenants', teaches: 'Private land, streets and housing growth',
    briefing: [
      'You cannot build houses. Private owners do, on their own parcels beside streets, when the town is fed and has room to grow.',
      'Switch the lens to Ownership to see public, private and sacred land. Lay new streets past private parcels and watch owners build.',
      'You may also buy a private parcel for the town.',
    ],
    tools: ['road', 'well', 'market'], panels: ['land', 'people', 'economy'], views: ['city'], overlays: ['ownership', 'access'],
    initial: { treasury: 2200, timber: 320, stone: 260 },
    goals: [
      { id: 'streets', text: 'Lay 8 new street parcels', hint: 'Roads tray → Gravel road, then drag it over public land beside private parcels.', done: w => roads(w) >= START_ROADS + 8 },
      { id: 'houses', text: 'See owners build 2 new houses', hint: 'Houses rise beside streets on private parcels; give it a few months.', done: w => w.stats.privateBuildings >= 2 },
      { id: 'purchase', text: 'Buy a private parcel', hint: 'Click a private parcel → Buy parcel.', done: w => commands(w, 'purchase').length > 0 },
    ],
    success: 'The town grows through other people’s decisions. Streets, food and room to build are your levers.',
  },
  {
    id: 'lesson-5', title: 'The river road', teaches: 'Trade, routes and boats',
    briefing: [
      'Neighbouring communities sell grain from their own finite stocks. Carts are slow and small; river boats carry far more.',
      'Build a river landing on the bank at the east end of the main street. Then open Region & trade and buy grain.',
      'Boats on the river are real cargoes: click one to see what it carries and when it docks. The Region map shows your neighbours.',
    ],
    tools: ['road', 'landing', 'granary'], panels: ['region', 'economy'], views: ['city', 'world'],
    initial: { treasury: 3200, grain: 1500, parcels: [parcel(22, 13, 'grass', 'public', true), parcel(23, 13)] },
    goals: [
      { id: 'landing', text: 'Build a river landing', hint: 'Harbour tray → landing → the bank beside the river.', done: w => working(w, 'landing') >= 1 },
      { id: 'import', text: 'Bring 400 grain into the town', hint: 'Region & trade → buy from a neighbour.', done: w => w.stats.imported >= 400 },
      { id: 'region', text: 'Look at the region map', hint: 'The globe button at the top switches to the region.', done: (w, ui) => !!ui?.seen?.has('view:world') },
    ],
    success: 'Every load has a route, a time and a cost. Rivers and seas let a town reach far beyond its own fields.',
  },
  {
    id: 'lesson-6', title: 'The council', teaches: 'Petitions, factions and feasts',
    briefing: [
      'Common households, landowners and priests each judge you. Their petitions arrive at the council with two choices and a deadline.',
      'Open the Council when the badge appears, weigh the costs and decide. A civic feast pleases the priesthood and neighbours, but stops work for three days.',
      'Keep every faction’s support at 50 or more.',
    ],
    tools: ['road', 'well', 'market', 'temple'], panels: ['council', 'chronicle', 'people', 'economy'], views: ['city'],
    initial: { treasury: 2600, grain: 4200 },
    goals: [
      { id: 'decide', text: 'Answer two petitions', hint: 'Council → choose one option on each petition.', done: w => commands(w, 'decide').length >= 2 },
      { id: 'feast', text: 'Hold a civic feast', hint: 'Fund the priesthood’s petition, or Accounts → Feast.', done: w => w.lastFestival >= 0 },
      { id: 'support', text: 'Reach day 180 with every faction at 50 or more', hint: 'Petitions and feasts move support; so do hunger and unpaid upkeep.', done: w => w.day >= 180 && w.factions.every(f => f.support >= 50) },
    ],
    success: 'Authority rests on consent. A choice that pleases one group usually costs another.',
  },
  {
    id: 'lesson-7', title: 'Fire, fever and war', teaches: 'Hazards, health and levies',
    briefing: [
      'It is 218 BCE. Rome calls for men, the summer is dry, and timber houses burn.',
      'Fires spread between crowded buildings: build a watch house, keep wells near houses, and send a bucket chain to any blaze (the red alert at the top).',
      'A care house helps the sick. Keep the town healthy and fed until the harvest.',
    ],
    tools: ['road', 'well', 'firewatch', 'clinic', 'granary'], panels: ['people', 'economy', 'council', 'chronicle'], views: ['city'], overlays: ['risk'],
    options: { hazardRevision: 'spatial-v1' }, startYearBCE: 218, climate: 'dry',
    initial: { treasury: 2400, grain: 3600, levy: { workers: 40, days: 150 } },
    goals: [
      { id: 'watch', text: 'Build a watch house', hint: 'Defence tray → watch house, among the houses.', done: w => working(w, 'firewatch') >= 1 },
      { id: 'clinic', text: 'Build a care house', hint: 'Civic tray → care house.', done: w => working(w, 'clinic') >= 1 },
      { id: 'health', text: 'Reach the harvest with health at 80% or more', hint: 'Wells, a care house and full bellies keep households healthy.', done: w => w.stats.harvestHistory.length > 0 && health(w) >= 80 },
    ],
    success: 'Disasters are certain; their size is not. Water, watchmen and reserves turn catastrophes into setbacks.',
  },
]);
const START_ROADS = (() => { let n = 0; for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const riverX = 22 + Math.floor((y % 14) / 5) - (y > 17 ? 1 : 0), water = x >= riverX && x <= riverX + 1; if (!water && ((y === 13 && x >= 5 && x <= 21) || (x === 13 && y >= 6 && y <= 23) || (y === 17 && x >= 8 && x <= 19))) n++; } return n; })();

export const lessonOf = w => LESSONS.find(l => l.id === w?.options?.scenario && w.content?.scenarios?.[l.id]?.office === 'lesson-office') ?? null;
export const nextLesson = lesson => LESSONS[LESSONS.indexOf(lesson) + 1] ?? null;
const health = w => Math.round(w.cohorts.reduce((s, c) => s + c.health * c.count, 0) / Math.max(1, w.cohorts.reduce((s, c) => s + c.count, 0)));

const cache = new WeakMap();
/** Adds the lesson scenarios to a content database. Kept apart from the campaign catalogue. */
export function lessonContent(base) {
  if (cache.has(base)) return cache.get(base);
  const db = structuredClone(base);
  db.offices['lesson-office'] = { name: 'Apprentice magistrate', capabilities: ['construct', 'spend', 'tax', 'trade', 'ritual', 'levy'], termDays: 360 };
  for (const l of LESSONS) db.scenarios[l.id] = { id: l.id, name: `Lesson ${LESSONS.indexOf(l) + 1} · ${l.title}`, geography: 'A small Latin town (teaching map)', office: 'lesson-office', startYearBCE: l.startYearBCE ?? 240, history: [], climate: l.climate ?? 'normal', initial: structuredClone(l.initial) };
  delete db.hash; db.hash = canonicalHash(db); validateContent(db);
  const result = deepFreeze(db); cache.set(base, result); cache.set(result, result); return result;
}

/** Goal status for the current world; `ui.seen` holds interface milestones such as 'view:world'. */
export const goalStatus = (w, goals, ui) => goals.map(g => ({ ...g, met: !!g.done(w, ui) }));

// Campaign goals for the real towns, judged against the term of office.
const residents = n => ({ id: 'residents', text: `Grow to ${n.toLocaleString('en')} residents`, now: w => w.population, done: w => w.population >= n });
const fed = p => ({ id: 'fed', text: `Feed ${p}% of households after the first year`, done: w => w.day >= 360 && foodSummary(w) >= p });
const works = roles => ({ id: 'works', text: `Run ${roles.map(r => `a ${ROLE_NAMES[r] ?? r}`).join(' and ')}`, done: w => roles.every(r => working(w, r) >= 1) });
const coin = n => ({ id: 'coin', text: `Hold ${n.toLocaleString('en')} coins in the treasury`, now: w => w.treasury, done: w => w.treasury >= n });
const reserve = n => ({ id: 'reserve', text: `Hold ${n.toLocaleString('en')} grain in reserve after two years`, done: w => w.day >= 720 && w.grain >= n });
const ROLE_NAMES = { clinic: 'care house', market: 'market', firewatch: 'watch house', landing: 'landing', granary: 'granary', temple: 'temple', well: 'well', tower: 'watchtower', pasture: 'managed pasture', harbor: 'stone quay', barracks: 'drill ground', warehouse: 'warehouse', shipyard: 'shipyard' };
const GOAL_KINDS = { residents, fed, works, reserve, coin };
export const CAMPAIGN_GOALS = deepFreeze({
  colony: { years: 5, goals: [residents(650), fed(90), works(['clinic', 'firewatch']), coin(5000)] },
  harbor: { years: 5, goals: [residents(650), { id: 'imports', text: 'Bring 3,000 grain in by trade', done: w => w.stats.imported >= 3000 }, fed(90), coin(7000)] },
  'wartime-218': { years: 3, goals: [reserve(1500), fed(85), { id: 'levy', text: 'Answer Rome’s dilectus', done: w => w.stats.levied > 0 }, works(['clinic'])] },
  'cosa-218': { years: 4, goals: [residents(600), fed(85), works(['market', 'clinic']), reserve(3000)] },
  'fregellae-209': { years: 4, goals: [residents(600), reserve(4000), fed(90), works(['market', 'firewatch'])] },
  'sicily-agyrium': { years: 4, goals: [residents(560), fed(90), coin(8000), works(['clinic'])] },
  ...Object.fromEntries(Object.entries(TOWNS).filter(([, t]) => t.lessons).map(([id, t]) => [id, { years: t.lessons.years, goals: t.lessons.goals.map(([kind, n]) => GOAL_KINDS[kind](n)) }])),
});
export const campaignGoals = w => w?.constitution ? aimsFor(w) : CAMPAIGN_GOALS[w?.options?.scenario] ?? null;

const NAMES_FOR = [[70, 'Highly thought of'], [55, 'Respected'], [40, 'Of ordinary name'], [25, 'Talked about'], [0, 'In bad odour']];
const RANKS = [[90, 'Celebrated'], [80, 'Esteemed'], [65, 'Respected'], [45, 'Tolerated'], [0, 'Disgraced']];
const share = v => Math.max(0, Math.min(1, v));
/** Standing out of 100 from food, a year's growth, health, upkeep covered, condition of works and faction support. */
export function standing(w) {
  // Under a constitution standing is not worked out from the town’s accounts: it is what people think of you.
  if (w.constitution) { const score = personOf(w, you(w))?.standing ?? 0; return { score, rank: NAMES_FOR.find(([min]) => score >= min)[1], parts: [] }; }
  const defs = getBuildings(w), works = w.map.tiles.filter(t => t.owner !== 'private' && t.building?.progress === 100 && !['road', 'forum', 'annex', 'farm'].includes(defs[t.building.type]?.role));
  const upkeep = 8 + works.length * 3 + Math.floor(roads(w) / 8), yearAgo = w.stats.populationHistory.find(h => h.day >= w.day - 360)?.count ?? w.population;
  const parts = [
    ['Food', 20, share((foodSummary(w) - 60) / 40)],
    ['Growth', 25, share(.4 + (w.population - yearAgo) / Math.max(1, yearAgo) * 6)],
    ['Health', 15, share((health(w) - 60) / 40)],
    ['Solvency', 15, share(w.treasury / (upkeep * 24))],
    ['Upkeep', 10, works.length ? works.reduce((s, t) => s + (t.building.condition ?? 100), 0) / works.length / 100 : 1],
    ['Support', 15, share((w.factions.reduce((s, f) => s + f.support, 0) / Math.max(1, w.factions.length) - 40) / 40)],
  ].map(([label, weight, part]) => ({ label, weight, points: Math.round(weight * part) }));
  const score = parts.reduce((s, p) => s + p.points, 0);
  return { score, rank: RANKS.find(([min]) => score >= min)[1], parts };
}
