// Within doors: the plans behind the doors of a town. Pure checks: that every door opens on rooms a body can
// walk, that what stands in them follows the year and the state of the town, and that looking changes nothing.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,advance,stateHash,getBuildings} from '../src/sim.js';
import {surveyedContent} from '../src/surveyed-towns.js';
import {bundledContent} from '../src/bundled-content.js';
import {frontierContent} from '../src/frontier-cities.js';
import {expandedContent} from '../src/expansion.js';
import {enlargedContent} from '../src/enlarged-content.js';
import {housingStanding} from '../src/scene-model.js';
import {interiorPlan,interiorKind,doorBefore,householdOf,voiceOf,eraOf,yearOf,walkable,standable,roomAt,BULK} from '../src/interior-plan.js';

const catalog = enlargedContent(expandedContent(frontierContent(bundledContent())));
const RULES = { rules: 'living', chronicleRevision: 'local-v1', hazardRevision: 'spatial-v1', contractRevision: 'contracts-v1', populationRevision: 'legal-populations-v1', governanceRevision: 'republican-governance-v1', settlementRevision: 'settlement-v6' };
function town(scenario, seed = 240) {
  const options = { ...RULES, scenario, content: catalog }, before = createWorld(seed, options), content = surveyedContent(catalog, before), world = createWorld(seed, { ...options, content });
  return { world, definitions: getBuildings(world) };
}
const doors = (world, definitions) => world.map.tiles.filter(t => interiorKind(world, definitions, t.id));

test('every door of Ostia opens on rooms that can be walked from the threshold to every piece of furniture', () => {
  const { world, definitions } = town('colony'), all = doors(world, definitions), types = new Set();
  assert.ok(all.length > 30, 'houses, the granaries and the sanctuary can be entered');
  for (const t of all) {
    const plan = interiorPlan(world, definitions, t.id), areas = walkable(plan); types.add(plan.type);
    assert.ok(plan.title && plan.latin && plan.lead && plan.source, `${plan.type} is named and sourced`);
    assert.equal(plan.openings.filter(o => o.a === 'street').length, 1, 'one street door');
    assert.ok(standable(plan, plan.start.x, plan.start.z, areas), `${plan.type}: the walker is set down on open floor`);
    // Flood from the start over a quarter-metre grid: every room is reached, and so is the street.
    const seen = new Set(), queue = [[Math.round(plan.start.x * 4), Math.round(plan.start.z * 4)]], rooms = new Set(); let out = false;
    while (queue.length) {
      const [i, j] = queue.pop(), key = i + '/' + j; if (seen.has(key)) continue; const x = i / 4, z = j / 4; if (!standable(plan, x, z, areas)) continue; seen.add(key);
      const r = roomAt(plan, x, z); if (r) rooms.add(r.id); if (z < -.3) out = true;
      queue.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
    }
    assert.equal(rooms.size, plan.rooms.length, `${plan.type}: every room can be reached (${[...rooms]})`);
    assert.ok(out, `${plan.type}: the way out is open`);
    for (const p of plan.props) {
      assert.ok(Object.hasOwn(BULK, p.type), `${p.type} has a bulk`);
      assert.ok(roomAt(plan, p.x, p.z), `${plan.type}: ${p.type} stands inside a room`);
      if (p.label) assert.ok(p.text.length > 5, `${p.type} says what it is`);
    }
  }
  for (const type of ['domus', 'casa', 'horreum', 'templum']) assert.ok(types.has(type), `Ostia has a ${type}`);
});

test('the plan behind a door is the same each time it is opened, and looking changes nothing', () => {
  const { world, definitions } = town('colony'), hash = stateHash(world), all = doors(world, definitions);
  const first = all.map(t => JSON.stringify(interiorPlan(world, definitions, t.id)));
  assert.deepEqual(all.map(t => JSON.stringify(interiorPlan(world, definitions, t.id))), first);
  for (const t of all) { householdOf(world, definitions, t.id); doorBefore(world, definitions, t.x + .5, t.y + 1.2, Math.PI); }
  assert.equal(stateHash(world), hash, 'reading the houses leaves the campaign as it was');
  const other = town('colony', 241);
  assert.notDeepEqual(doors(other.world, other.definitions).map(t => interiorPlan(other.world, other.definitions, t.id).title), all.map(t => interiorPlan(world, definitions, t.id).title), 'another seed, other neighbours');
});

test('the house by the forum is the player\'s own, the stately houses are the leading families\'', () => {
  const { world, definitions } = town('colony'), standing = housingStanding(world.map, definitions);
  const family = [...standing].find(([, s]) => s === 'family')[0], own = interiorPlan(world, definitions, family);
  assert.equal(own.type, 'domus'); assert.equal(own.title, 'Your own house'); assert.equal(own.voice, null, 'no one canvasses his own house');
  assert.equal(own.household.name, world.settlement.realm.house.members.find(m => m.id === world.settlement.realm.house.head).name);
  assert.ok(own.rooms.some(r => r.roof === 'compluvium' && r.hole) && own.props.some(p => p.type === 'impluvium'), 'a Tuscan atrium: a roof opening over a basin');
  const names = new Set(world.settlement.realm.houses.map(h => h.name));
  for (const [id, s] of standing) if (s === 'stately') { const plan = interiorPlan(world, definitions, id); assert.equal(plan.type, 'domus'); assert.ok(names.has(plan.household.name), plan.title); assert.ok(plan.voice.text.length > 10); }
  // Households are dealt out among the groups that have doors of their own: no house is the enslaved people's.
  for (const t of doors(world, definitions)) { const h = householdOf(world, definitions, t.id); if (h?.group) assert.notEqual(h.group.legalCondition === 'enslaved' && !h.own, true); }
});

test('plaster, jars and mills keep to their dates', () => {
  const early = town('colony').world;
  assert.equal(yearOf(early), 240);
  assert.deepEqual([eraOf(early).walls, eraOf(early).amphora, eraOf(early).mill, eraOf(early).hearthInAtrium], ['plain', 'grecoitalic', 'saddle', true]);
  const at = year => eraOf({ ...early, day: (240 - year) * 360 });
  assert.equal(at(199).walls, 'first'); assert.equal(at(199).mill, 'rotary'); assert.equal(at(141).amphora, 'grecoitalic'); assert.equal(at(140).amphora, 'dressel');
  assert.equal(at(81).walls, 'first'); assert.equal(at(80).walls, 'second'); assert.equal(at(170).hearthInAtrium, false);
  // A wall of the Second Style is painted architecture at first; pictures are set into it a generation later.
  assert.deepEqual([at(80).pictures, at(51).pictures, at(50).pictures], [false, false, true]);
  // White tesserae in red mortar round the basin, then black and white.
  assert.deepEqual([at(150).border, at(101).border, at(100).border], ['inlaid', 'inlaid', 'tessellated']);
  // Greek and Punic towns had moulded stucco before Italy did.
  assert.equal(eraOf({ startYearBCE: 240, day: 0, geography: { placeId: 'corinth' } }).walls, 'first');
  assert.equal(eraOf({ startYearBCE: 240, day: 0, geography: { placeId: 'carthage' } }).walls, 'first');
  const { world, definitions } = town('colony'), later = { ...world, day: 100 * 360 }, family = [...housingStanding(world.map, definitions)].find(([, s]) => s === 'family')[0];
  assert.ok(interiorPlan(world, definitions, family).props.some(p => p.type === 'hearth'), 'in 240 the hearth is in the atrium');
  assert.ok(interiorPlan(later, definitions, family).props.some(p => p.type === 'shrine') && !interiorPlan(later, definitions, family).props.some(p => p.type === 'hearth'), 'in 140 the fire has moved to the kitchen and the Lar has a shrine');
  const temple = world.map.tiles.find(t => interiorKind(world, definitions, t.id) === 'templum');
  assert.ok(interiorPlan(world, definitions, temple.id).props.some(p => p.type === 'votives')); assert.ok(!interiorPlan({ ...world, day: 150 * 360 }, definitions, temple.id).props.some(p => p.type === 'votives'), 'clay votives are no longer given by the first century');
});

test('what stands in a room follows the town: grain in the bins, jars in the larder, a hearth without fire', () => {
  const { world, definitions } = town('colony'), granary = world.map.tiles.find(t => interiorKind(world, definitions, t.id) === 'horreum');
  const level = w => interiorPlan(w, definitions, granary.id).props.filter(p => p.type === 'bin').reduce((n, p) => n + p.level, 0);
  assert.ok(level({ ...world, grain: 0 }) === 0 && level({ ...world, grain: 2000 }) > 0 && level({ ...world, grain: 2000 }) < level({ ...world, grain: 60000 }));
  assert.match(interiorPlan({ ...world, grain: 0 }, definitions, granary.id).facts.find(f => f[0] === 'The bins stand')[1], /empty/);
  const house = world.map.tiles.find(t => interiorPlan(world, definitions, t.id)?.type === 'casa'), group = householdOf(world, definitions, house.id).group;
  const hungry = { ...world, society: { ...world.society, groups: world.society.groups.map(g => g.id === group.id ? { ...g, food: 10, hungryMonths: 3 } : g) } };
  const fed = interiorPlan(world, definitions, house.id), starved = interiorPlan(hungry, definitions, house.id);
  assert.ok(fed.props.filter(p => p.type === 'dolium' && !p.fallen).length > starved.props.filter(p => p.type === 'dolium' && !p.fallen).length);
  assert.equal(starved.props.find(p => p.type === 'hearth').lit, false);
  assert.match(starved.voice.latin, /Esurimus|Fames/); assert.notEqual(fed.voice.text, starved.voice.text);
});

test('a householder speaks of what weighs most', () => {
  const { world, definitions } = town('colony'), house = world.map.tiles.find(t => interiorPlan(world, definitions, t.id)?.type === 'casa'), h = householdOf(world, definitions, house.id);
  const calm = { ...h, water: 1 }, base = { ...world, activeLevy: null, taxRate: 5, weather: 'fair', festivalUntil: 0, factions: world.factions.map(f => ({ ...f, support: 55 })) };
  assert.equal(voiceOf(base, { ...calm, group: { ...h.group, food: 100, debt: 0, health: 95, tenure: 'owner' } }).latin, 'Salve.');
  assert.match(voiceOf(base, { ...calm, water: 9, group: { ...h.group, food: 100, debt: 0, health: 95, tenure: 'owner' } }).latin, /Aqua/);
  assert.match(voiceOf({ ...base, activeLevy: { men: 20 } }, { ...calm, group: { ...h.group, food: 100, debt: 0, health: 95, tenure: 'owner' } }).latin, /militat/);
  assert.match(voiceOf({ ...base, factions: base.factions.map(f => ({ ...f, support: 30 })) }, { ...calm, group: { ...h.group, food: 100, debt: 0, health: 95, tenure: 'owner' } }).latin, /Male audis/);
  assert.match(voiceOf(base, { ...calm, group: { ...h.group, food: 100, debt: 900, wealth: 100, health: 95 } }).latin, /Aes alienum premit/);
  assert.match(voiceOf(base, { ...calm, group: { ...h.group, food: 30, debt: 900, wealth: 100, health: 40 } }).latin, /Esurimus/, 'hunger comes before debt and sickness');
});

test('a door is found in front of the walker, not behind', () => {
  const { world, definitions } = town('colony'), t = world.map.tiles.find(x => x.building?.type === 'granary');
  assert.ok(world.map.tiles[t.id - world.map.width].road, 'the north approach is a street');
  const north = doorBefore(world, definitions, t.x + .5, t.y - .45, 0);
  assert.equal(north?.tile, t.id, 'facing south towards the granary from its north side');
  const away = doorBefore(world, definitions, t.x + .5, t.y - .45, Math.PI);
  assert.notEqual(away?.tile, t.id, 'with the back turned the door is not offered');
  assert.equal(doorBefore(world, definitions, -4, 2, 0), null);
  assert.equal(interiorKind(world, definitions, world.map.tiles.find(x => x.building?.type === 'forum').id), null, 'the forum is walked across, not entered');
  const unfinished = { ...world, map: { ...world.map, tiles: world.map.tiles.map(x => x.id === t.id ? { ...x, building: { ...x.building, progress: 40 } } : x) } };
  assert.equal(interiorKind(unfinished, definitions, t.id), null, 'a building site has no inside yet');
});

test('the plans stand in every town and survive a year of play', () => {
  for (const scenario of ['colony', 'cosa-218', 'aquileia-181', 'corinth-44', 'carthage-122', 'lugdunum-43']) {
    const { world, definitions } = town(scenario); assert.ok(doors(world, definitions).length > 5, scenario);
    for (let day = 0; day < 360; day += 90) {
      for (const t of doors(world, definitions)) { const plan = interiorPlan(world, definitions, t.id); assert.ok(plan.rooms.length && standable(plan, plan.start.x, plan.start.z), `${scenario} day ${day}: ${plan.type}`); }
      if (day < 270) advance(world, 90);
    }
  }
});

// ---- 1.67: who is at home -------------------------------------------------------------------------------------
import {ownHouse,hourNumber} from '../src/interior-plan.js';
const HOURS = [...Array.from({ length: 12 }, (_, i) => ({ night: false, index: i + 1 })), ...Array.from({ length: 4 }, (_, i) => ({ night: true, index: i + 1 }))];

test('people keep the Roman hour: clients at first light, the loom by day, sleep in the watches', () => {
  const { world, definitions } = town('colony'), standing = housingStanding(world.map, definitions), stately = [...standing].find(([, s]) => s === 'stately')[0];
  const at = (id, hour) => interiorPlan(world, definitions, id, { hour }).people.map(p => p.id);
  assert.deepEqual(HOURS.map(hourNumber), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]); assert.equal(hourNumber(null), 4);
  assert.ok(at(stately, HOURS[0]).some(id => id.startsWith('cliens')), 'clients greet their patron in the first hour');
  assert.ok(!at(stately, HOURS[5]).some(id => id.startsWith('cliens')), 'and are gone by midday');
  assert.ok(at(stately, HOURS[5]).includes('lanifica') && !at(stately, HOURS[0]).includes('lanifica'));
  assert.ok(at(stately, HOURS[2]).includes('dominus') && at(stately, HOURS[8]).includes('domina'), 'he is at his accounts in the morning and at the forum after it');
  for (const night of HOURS.slice(12)) { const plan = interiorPlan(world, definitions, stately, { hour: night }); assert.deepEqual(plan.people, []); assert.match(plan.quiet, /asleep/); }
  const casa = world.map.tiles.find(t => interiorPlan(world, definitions, t.id)?.type === 'casa').id;
  const grown = list => list.filter(id => !id.startsWith('child')); assert.deepEqual(grown(at(casa, HOURS[5])), ['mater'], 'the men are in the fields'); assert.deepEqual(grown(at(casa, HOURS[11])), ['mater', 'pater']);
  assert.equal(interiorPlan(world, definitions, casa, { hour: HOURS[0] }).people[0].act, 'stir'); assert.equal(interiorPlan(world, definitions, casa, { hour: HOURS[5] }).people[0].act, 'weave');
  // At every hour, in every building, the walker has floor to stand on, every room can still be reached past the
  // people in it, and nobody stands in a wall.
  for (const t of doors(world, definitions)) for (const hour of HOURS) {
    const plan = interiorPlan(world, definitions, t.id, { hour }), areas = walkable(plan);
    assert.ok(standable(plan, plan.start.x, plan.start.z, areas), `${plan.type} at ${hourNumber(hour)}`);
    for (const p of plan.people) { assert.ok(roomAt(plan, p.x, p.z), `${plan.type}: ${p.id} is in a room`); assert.ok(p.id && p.pose && p.dress && typeof p.label === 'string'); }
    assert.equal(new Set(plan.people.map(p => p.id)).size, plan.people.length);
    if (hour.index !== 1 && hour.index !== 6) continue;
    const seen = new Set(), queue = [[Math.round(plan.start.x * 4), Math.round(plan.start.z * 4)]], rooms = new Set();
    while (queue.length) { const [i, j] = queue.pop(), key = i + '/' + j; if (seen.has(key)) continue; if (!standable(plan, i / 4, j / 4, areas)) continue; seen.add(key); const r = roomAt(plan, i / 4, j / 4); if (r) rooms.add(r.id); queue.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); }
    assert.equal(rooms.size, plan.rooms.length, `${plan.type} at ${hourNumber(hour)}: people do not shut a room off`);
  }
});

test('petitions wait as people in the magistrate\'s own atrium, by day, and nowhere else', () => {
  const { world, definitions } = town('colony'), own = ownHouse(world, definitions), standing = housingStanding(world.map, definitions);
  assert.equal(standing.get(own), 'family');
  assert.equal(interiorPlan(world, definitions, own).people.filter(p => p.petition !== undefined).length, 0, 'no petitions, no petitioners');
  const decisions = [{ id: 'petition-0', kind: 'festival', title: 'A feast for the community', text: '…', choices: [{ id: 'fund' }, { id: 'postpone' }], expires: 120 }, { id: 'petition-1', kind: 'wolves', title: 'Wolves in the folds', text: '…', choices: [{ id: 'a' }, { id: 'b' }], expires: 90 }];
  const busy = { ...world, decisions }, hash = stateHash(world), plan = interiorPlan(busy, definitions, own, { hour: HOURS[2] }), waiting = plan.people.filter(p => p.petition !== undefined);
  assert.deepEqual(waiting.map(p => p.petition), ['petition-0', 'petition-1']); assert.deepEqual(waiting.map(p => p.label), decisions.map(d => d.title));
  assert.equal(waiting[0].dress, 'toga', 'the priests\' man comes in his toga'); assert.equal(waiting[1].dress, 'tunic', 'a shepherd in his tunic');
  for (const p of waiting) { assert.equal(roomAt(plan, p.x, p.z).id, 'atrium'); assert.ok(standable({ ...plan, people: [] }, p.x, p.z), 'he stands on open floor'); assert.ok(standable(plan, p.x, p.z - 1.1), 'and can be walked up to'); }
  assert.ok(plan.wayOut.length >= 2 && plan.wayOut.at(-1)[1] < 1, 'the way out ends at the door');
  // However many callers the house has, the first petitioner finds a place among them.
  const callers = Array.from({ length: 4 }, (_, i) => ({ id: `caller-${i}`, role: 'client', name: `Caller ${i}`, text: '…' })), full = interiorPlan(busy, definitions, own, { hour: HOURS[2], visitors: callers }).people;
  assert.deepEqual(full.filter(p => p.petition !== undefined).map(p => p.petition), ['petition-0']); assert.equal(full.filter(p => p.id.startsWith('caller-')).length, 3); assert.equal(new Set(full.map(p => `${p.x}/${p.z}`)).size, full.length, 'nobody stands on another');
  for (const q of plan.wayOut) assert.ok(standable({ ...plan, people: [] }, q[0], q[1]), 'the way out is clear of furniture');
  assert.equal(interiorPlan(busy, definitions, own, { hour: HOURS[13] }).people.length, 0, 'nobody waits through the night');
  assert.equal(interiorPlan({ ...world, decisions: Array.from({ length: 9 }, (_, i) => ({ ...decisions[0], id: 'p' + i })) }, definitions, own).people.filter(p => p.petition !== undefined).length, 4, 'the atrium holds four at a time');
  const stately = [...standing].find(([, s]) => s === 'stately')[0];
  assert.equal(interiorPlan(busy, definitions, stately).people.filter(p => p.petition !== undefined).length, 0, 'they come to the magistrate, not to his neighbour');
  assert.equal(stateHash(world), hash);
  assert.equal(ownHouse({ ...world, settlement: { ...world.settlement, realm: null } }, definitions), null);
});
