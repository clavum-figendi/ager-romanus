import { tally } from './number-words.js';
import { MARKET_WALK, townSupply } from './town-supply.js';
// Plain-language fact sheets for the inspector: what a work does, how it is doing right now,
// and what the ground under it means. Read-only: every figure comes from the world state or
// the rules that act on it, so the sheet never promises an effect the simulation lacks.
import { seaParcels } from './water-bodies.js';
import { getBuildings } from './content.js';
import { hasRoadAccess, connectedRoads } from './transport-graph.js';
import {houseCapacity} from './settlement.js';
import { RADIUS, goodName } from './settlement-catalog.js';
import { publicStock } from './logistics.js';
import { functioning } from './built.js';

const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
/** “24 clay + 4 timber”: wares and how much of each, by their names. */
const amount = (key, n) => `${n} ${goodName(key).toLowerCase()}`, amounts = items => Object.entries(items ?? {}).map(([key, n]) => amount(key, n)).join(' + ');

/** What each kind of work is for, in a sentence the player can act on. Works that serve like another have their own words. */
const GUIDE = {
  road: 'A street. Worksites haul their materials along it if it leads to the forum, and an owner with a vacant plot beside it may build.',
  well: 'Fresh water. A working well keeps households healthier, lowers the chance of disaster and limits fire damage.',
  cistern: 'A covered water tank. Like a well, it waters the houses around it.',
  granary: 'The public grain store. With a working granary a thousandth of the reserve spoils each month; without one, a hundredth.',
  market: 'Where households buy food and goods. Markets let families turn their wealth into meals.',
  temple: 'A sanctuary. Common feasts are kept here.',
  forum: 'The civic heart. The street network starts here: owners build, and worksites haul, along streets that lead to it.',
  quarry: 'Cuts stone from the hillside it stands on. Needs tools and a crew.',
  mine: 'Digs ore from the hill. Needs tools, timber for fuel and a crew.',
  forester: 'Fells timber from the woodland on or beside it. Needs tools and a crew.',
  smithy: 'Turns ore and timber into iron, and iron into tools.',
  pasture: 'Managed grazing: each one feeds more cattle and sheep before the grass gives out.',
  landing: 'Boats load and unload here, so grain and goods can come by water in loads far larger than carts carry.',
  clinic: 'A room where the sick are nursed. Fewer die in a bad season.',
  firewatch: 'Night watchmen with buckets. Fires near a watch do far less damage.',
  housing: 'Private homes. The household’s comfort, and the room in the house, grow with services nearby.',
  farm: 'An estate farmstead. Its owners work the fields around it.',
  producer: 'A workshop that turns stored materials into goods each month.',
  harbor: 'A sea harbour for coasting ships.',
  shipyard: 'Keeps boats and water routes in repair, using timber each month.',
  fishery: 'A fish-salting house. Its boat’s catch is sold in town.',
  tower: 'A watchtower. Raiders think twice about a town that can see them coming.',
  barracks: 'Ground where the men of military age drill, adding to the town’s defence.',
  baths: 'Public baths. Burns timber; keeps the town healthier and lets houses near it grow.',
  theatre: 'A theatre for the festival plays. The best houses want one nearby.',
  tavern: 'A tavern. Pours wine each month; lets houses near it grow more comfortable.',
  warehouse: 'Storage for trade goods: more room before surplus spoils.',
  bakery: 'A mill-bakery. Bread within reach lets houses grow.',
  monument: 'A statue in honour of somebody who did the town good.',
  ludus: 'Boys and girls of the quarter learn letters and sums here. The best houses want one nearby.',
  arch: 'It stands over the street and honours the town. The best houses want one nearby.',
  porticus: 'People walk here out of the sun and the rain, and buy at the shops. The best houses want one nearby.',
  amphitheatre: 'Gladiators fight here, and beasts are hunted. The best houses want one nearby.',
  fountain: 'Water for everybody in the street. Like a well, it serves the houses around it.',
  aqueduct: 'It brings a spring from the hills, and water runs to the houses all around.',
  capitolium: 'The temple of the town itself. Common feasts are kept here.',
  stabulum: 'Carters and travellers stay the night here. Pours wine each month; lets houses near it grow more comfortable.',
  necropolis: 'The burial ground, outside the walls as Roman law required.',
};
const SERVICE_RADIUS = { well: RADIUS.water, cistern: RADIUS.water, market: RADIUS.market, temple: RADIUS.temple, granary: RADIUS.granary, bakery: RADIUS.bakery, baths: RADIUS.baths, tavern: RADIUS.tavern, theatre: RADIUS.theatre, monument: RADIUS.monument, shrine: RADIUS.shrine, macellum: RADIUS.macellum };
const serviceRadius = def => def?.reach ?? SERVICE_RADIUS[def?.role] ?? 0;
const RESOURCE = { quarry: 'stone', mine: 'ore', forester: 'timber' };
/** The works a street matters to: what a worksite cuts is hauled to the public store along it (logistics.js). Wells, shrines and the rest serve by distance alone. */
export const needsStreet = def => Object.hasOwn(RESOURCE, def?.role);
function depositStock(world, at, key) {
  let left = 0;
  for (const d of world.logistics.deposits) {
    const t = world.map.tiles[d.tile];
    if (d.commodity !== key || t.owner !== 'public') continue;
    if (t === at || (key === 'timber' && Math.abs(t.x - at.x) + Math.abs(t.y - at.y) === 1)) left += d.remaining;
  }
  return left;
}

export function placementBenefit(world, type, id) {
  const def = getBuildings(world)[type], at = world.map.tiles[id];
  if (def.production) {
    const { inputs, outputs, labor } = def.production;
    return `Up to ${amounts(outputs)}/month · needs ${[amounts(inputs), plural(labor, 'worker')].filter(Boolean).join(' and ')}`;
  }
  const resource = RESOURCE[def.role];
  if (at && resource && world.logistics) {
    const left = depositStock(world, at, resource), where = resource === 'timber' ? 'within reach' : 'left here';
    return left ? `${left.toLocaleString('en')} ${resource} ${where} · needs tools${resource === 'ore' ? ' and timber' : ''}` : `No ${resource} ${where}`;
  }
  return def.description;
}

/** Ground of its own kind says so before what grows on it. */
const GROUND = { marsh: 'Wet ground. Summer fever comes out of it until it is drained.', shore: 'Low ground by the water.' };
const TERRAIN = { grass: 'Open grassland, easy to build on.', field: 'On the edge of town. The wider holdings are on the Country map.', forest: 'Timber for woodcutters, cover for game.', hill: 'Quarries and mines must stand on hills.' };
/** What the country people have put up on open ground (wayside.js), in a sentence each. */
export const WAYSIDE = Object.freeze({
  tumulus: 'An old burial mound.', tombs: 'Graves, outside the town as the law requires.', stelai: 'Gravestones by the road.', tophet: 'An old Punic burial ground.', pillar: 'A pillar over an Iberian grave.', barrow: 'The burial mound of a Gaul.',
  limekiln: 'A kiln where limestone is burned for mortar.', clamp: 'A charcoal burner’s pile, smouldering under earth.', threshing: 'A threshing floor.', stacks: 'Haystacks.', beehives: 'Beehives.', fold: 'A sheepfold.', terraces: 'Old terraces, held by dry walls.', hayrack: 'A rack for drying hay.', sawpit: 'Here trunks are sawn into boards.', quarry: 'An old quarry.', nets: 'Fishing nets, hung up to dry.', reedhut: 'A fisherman’s hut of reeds.', saltstacks: 'Heaps of sea salt, left to dry.',
  wayaltar: 'An altar by the road.', milestone: 'A milestone.', herm: 'A pillar with the head of Hermes, who looks after travellers.', spring: 'A spring in a stone basin.',
  talayot: 'A talayot: a stone tower older than anybody remembers.', nuraghe: 'A nuraghe: a stone tower older than anybody remembers.', statuestele: 'Stones carved as people, older than anybody remembers.', menhir: 'Standing stones, older than anybody remembers.', ruin: 'Ruins of the old city.', fumarole: 'Steam and sulphur come out of the ground here.', snag: 'A dead tree.'
});

/** A fact sheet for a parcel: a lead sentence and lines of live facts, each with an icon. */
// The worth of a hill's iron, against the town's average share: poor, fair, good or rich (logistics.js, LODE_WEIGHTS).
function lodeOf(world, id) {
  const ores = world.logistics.deposits.filter(d => d.commodity === 'ore'), d = ores.find(o => o.tile === id);
  if (!d) return 'No iron here.';
  if (d.capacity < 16) return 'Iron: only traces, less than a month’s digging.';
  const mean = ores.reduce((n, o) => n + o.capacity, 0) / ores.length, k = d.capacity / mean, worth = k >= 2 ? 'a rich lode' : k >= 1.25 ? 'a good lode' : k >= .75 ? 'a fair lode' : 'a poor lode';
  return `Iron: ${worth}, ${d.remaining.toLocaleString('en')} of ${d.capacity.toLocaleString('en')} ore left.`;
}
export function parcelFacts(world, id, wayside) {
  const map = world.map, t = map.tiles[id]; if (!t) return null;
  const defs = getBuildings(world), b = t.building, d = b ? defs[b.type] : null, role = d?.role, lines = [];
  const add = (icon, text, tone = '') => lines.push({ icon, text, tone });
  const houses = r => map.tiles.filter(o => functioning(o) && defs[o.building.type]?.role === 'housing' && Math.max(Math.abs(o.x - t.x), Math.abs(o.y - t.y)) <= r).length;
  let lead;
  if (b) {
    lead = GUIDE[b.type] ?? GUIDE[role] ?? d?.description ?? 'A work of the town.';
    if (b.progress < 100) add('clepsydra', `Under construction: ${b.progress}% done. A crew of six works on it each day while free hands allow.`);
    else {
      const reached = connectedRoads(map), road = hasRoadAccess(map, id, reached);
      // A forum with no street beside it cuts every work off at once: the fault is named at the forum, and each work says where to look.
      const forumCut = reached.size === 0, supply = ['granary', 'market', 'macellum', 'farm'].includes(role) ? townSupply(world) : null;
      if (role === 'forum') { if (forumCut) add('road', 'No street touches the forum. Draw a road from here to the nearest street: until then no work counts as joined to the town.', 'bad'); }
      // Only a worksite depends on its street. Everything else serves by distance, so a well in a courtyard is not at fault.
      else if (needsStreet(d) && t.owner !== 'private') add('road', road ? 'A street joins it to the forum: its materials are hauled to the public store.' : forumCut ? 'No street touches the forum yet, so nothing can be hauled from here.' : 'No street to the forum: what it cuts cannot be hauled to the public store. Draw a road to it.', road ? 'ok' : 'bad');
      if (t.owner !== 'private') add('coin', `Upkeep 3 coins a month${b.condition < 100 ? ', which mends it by 2%' : ''}. Unpaid, it decays.`, b.condition < 25 ? 'bad' : b.condition < 60 ? 'warn' : '');
      if (world.settlement && serviceRadius(d)) { const radius = serviceRadius(d), n = houses(radius); add('housing', `Serves ${plural(n, 'house')} within ${tally(radius, 'parcels')}.`, n ? 'ok' : 'warn'); }
      if (role === 'granary') add('grain', `Keeps ${world.grain.toLocaleString('en')} grain. About ${Math.floor(world.grain / 1000)} spoils each month, instead of ${Math.floor(world.grain / 100)} without it.`);
      if (supply && role === 'granary') add('granary', `The town has dry room for ${supply.room.toLocaleString('en')}. What lies beyond that loses a tenth each month.`, world.grain > supply.room ? 'bad' : 'ok');
      if (supply && ['market', 'macellum'].includes(role)) add('bread', road ? `${supply.served} of ${plural(supply.homes, 'home')} are within ${tally(MARKET_WALK, 'parcels')} of a market and on a street.` : 'No street joins it to the forum, so no bread is sold here.', !road ? 'bad' : supply.market < 100 ? 'warn' : 'ok');
      if (supply && role === 'farm') add('road', road ? 'Its grain goes to town by cart.' : 'No road to the forum. Only mules carry its grain, a little each month.', road ? 'ok' : 'warn');
      if (role === 'housing') {
        const capacity = world.settlement ? houseCapacity(world, b.level) : 28;
        // The comfort card below gives the house's own room where houses grow; the sheet gives the town's.
        add('people', `${world.settlement ? '' : `Room for ${tally(capacity, 'residents')}. `}The town has ${tally(world.population.toLocaleString('en'), 'people')} and room for ${world.housing.toLocaleString('en')}.`, world.population > world.housing ? 'warn' : '');
      }
      if (d?.production) {
        const p = d.production, inputs = Object.entries(p.inputs ?? {});
        add('tools', `Each month: ${inputs.length ? `${amounts(p.inputs)} → ` : ''}${amounts(p.outputs)}, with ${plural(p.labor ?? 0, 'worker')}.`);
        const short = inputs.filter(([k, q]) => publicStock(world, k) < q);
        if (inputs.length) add('resources', short.length ? `Short of ${short.map(([k, q]) => `${goodName(k).toLowerCase()} (${publicStock(world, k)} of ${q})`).join(', ')}.` : `Inputs in store: ${inputs.map(([k]) => amount(k, publicStock(world, k))).join(', ')}.`, short.length ? 'bad' : 'ok');
      }
      if (RESOURCE[role] && world.logistics) {
        const k = RESOURCE[role], left = depositStock(world, t, k);
        add('resources', `${left.toLocaleString('en')} ${k} left within reach. Crew: ${world.logistics.workers[id] ?? 8}; tools in store: ${world.tools}.`, left ? '' : 'bad');
        if (k === 'ore') add('mine', lodeOf(world, id));
      }
      if (role === 'forum') {
        const works = map.tiles.filter(o => o.building && o.owner !== 'private' && o.building.progress === 100 && needsStreet(defs[o.building.type]));
        const cut = works.filter(o => !hasRoadAccess(map, o.id, reached)).length;
        if (!forumCut && works.length) add('road', `${works.length - cut} of ${plural(works.length, 'worksite')} can haul to the forum by street.`, cut ? 'warn' : 'ok');
      }
      if (role === 'pasture') add('pasture', `${(world.herds ?? []).map(h => `${h.count} ${h.species}`).join(' and ')} graze the town’s land.`);
      if (role === 'landing') add('landing', 'Moored boats show it is working; click one to see what it carries.');
      if (['tower', 'barracks'].includes(role) && world.settlement?.world) add('fort', `Adds ${role === 'tower' ? 15 : 10} to the town’s defence against raiders.`);
    }
  } else {
    lead = t.road ? GUIDE.road : t.terrain === 'water' ? (seaParcels(map).has(t.id) ? 'Sea water: boats and ships only.' : 'River water: boats only.') : [WAYSIDE[wayside], GROUND[t.ground] ?? (wayside && t.terrain === 'grass' ? null : TERRAIN[t.terrain] ?? 'Open ground.')].filter(Boolean).join(' ');
    if (t.owner === 'public' && t.terrain !== 'water' && !t.road) add('ownership', 'Public land: a public work may stand here.', 'ok');
    if (t.terrain === 'hill' && world.logistics) add('mine', lodeOf(world, id), /rich|good/.test(lodeOf(world, id)) ? 'ok' : '');
    else if (t.owner === 'private') add('coin', t.terrain === 'field' ? 'Part of a private estate; not for sale.' : 'A private parcel: buy it for 120 coins to build on it, or leave it for owners to add houses.');
    else if (t.owner === 'sacred') add('temple', 'Sacred ground: it cannot be taken for building.');
    if (t.terrain !== 'water' && !t.road) add('farm', `Soil fertility ${t.fertility}%.`);
    const road = map.tiles.reduce((m, o) => (o.road ? Math.min(m, Math.abs(o.x - t.x) + Math.abs(o.y - t.y)) : m), 99);
    if (t.owner === 'private' && t.terrain === 'grass' && !t.road) add('road', ...hasRoadAccess(map, id, connectedRoads(map)) ? ['A street reaches it: its owner can build.', 'ok'] : ['No street from the forum reaches it yet. Lay one beside it and its owner can build.', 'warn']);
    else if (!t.road && t.terrain !== 'water') add('road', road <= 1 ? 'Beside a street.' : road < 99 ? `${tally(road, 'parcels')} from the nearest street.` : 'No street anywhere near.', road <= 1 ? 'ok' : road <= 3 ? '' : 'warn');
  }
  if (world.settlement && t.terrain !== 'water' && b?.type !== 'annex' && !t.road && t.terrain !== 'field' && (!b || role === 'housing')) {
    const near = (r, roles) => map.tiles.some(o => functioning(o) && roles.includes(defs[o.building.type]?.role) && Math.max(Math.abs(o.x - t.x), Math.abs(o.y - t.y)) <= (defs[o.building.type].reach ?? r));
    const reach = [['Water', near(RADIUS.water, ['well', 'cistern'])], ['Market', near(RADIUS.market, ['market', 'macellum'])], ['Sanctuary', near(RADIUS.temple, ['temple']) || near(RADIUS.shrine, ['shrine'])]];
    const has = reach.filter(([, ok]) => ok).map(([k]) => k.toLowerCase()), lacks = reach.filter(([, ok]) => !ok).map(([k]) => k.toLowerCase());
    add(lacks.length ? 'housing' : 'check', lacks.length ? `${has.length ? `In reach: ${has.join(', ')}. ` : ''}Out of reach: ${lacks.join(', ')}.` : 'Water, market and sanctuary are all in reach.', lacks.length ? '' : 'ok');
  }
  return { lead, lines };
}
