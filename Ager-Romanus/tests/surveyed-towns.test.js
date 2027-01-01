import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,advance,validateWorld,stateHash,saveWorld,loadWorld,exportReplay,playReplay} from '../src/sim.js';
import {surveyedContent,surveyOf,SURVEYED,SURVEYED_GREEK_TEMPLES} from '../src/surveyed-towns.js';
import {sheet,SIZE,noise,distance} from '../src/survey-sheet.js';
import {validateContent} from '../src/content.js';
import {greekTemples} from '../src/scene-model.js';
import {townWalls} from '../src/town-circuit.js';
import {bundledContent} from '../src/bundled-content.js';
import {frontierContent} from '../src/frontier-cities.js';
import {expandedContent} from '../src/expansion.js';
import {enlargedContent} from '../src/enlarged-content.js';

const catalog = enlargedContent(expandedContent(frontierContent(bundledContent())));
const RULES = { rules: 'living', chronicleRevision: 'local-v1', hazardRevision: 'spatial-v1', contractRevision: 'contracts-v1', populationRevision: 'legal-populations-v1', governanceRevision: 'republican-governance-v1', settlementRevision: 'settlement-v6' };
const cache = new Map();
function town(scenario, seed = 240) {
  const key = scenario + seed; if (cache.has(key)) return cache.get(key);
  const options = { ...RULES, scenario, content: catalog }, before = createWorld(seed, options), content = surveyedContent(catalog, before), after = createWorld(seed, { ...options, content });
  const made = { before, after, content, options }; cache.set(key, made); return made;
}
const count = w => { const n = {}; for (const t of w.map.tiles) if (t.building) n[t.building.type] = (n[t.building.type] ?? 0) + 1; return n; };
const at = (w, x, y) => w.map.tiles[y * w.map.width + x];
const forumOf = w => w.map.tiles.find(t => t.building?.type === 'forum');
/** Is there water within `reach` parcels of the forum in a direction (dx, dy)? */
const waterToward = (w, dx, dy, reach) => { const f = forumOf(w); for (let k = 1; k <= reach; k++) { const t = at(w, Math.round(f.x + dx * k), Math.round(f.y + dy * k)); if (!t) return false; if (t.terrain === 'water') return true; } return false; };
const hillToward = (w, dx, dy, from, reach) => { const f = forumOf(w); for (let k = from; k <= reach; k++) { const t = at(w, Math.round(f.x + dx * k), Math.round(f.y + dy * k)); if (t?.terrain === 'hill') return true; } return false; };

test('every campaign town has a surveyed sheet that both rules and renderer accept', () => {
  assert.equal(SURVEYED.length, 29);
  for (const scenario of SURVEYED) {
    const { before, after, content } = town(scenario);
    assert.notEqual(content, catalog, `${scenario} is redrawn`);
    validateWorld(after);
    assert.deepEqual(Object.entries(count(after)).sort(), Object.entries(count(before)).sort(), `${scenario} keeps exactly the buildings it had`);
    assert.equal(after.population, before.population); assert.equal(after.treasury, before.treasury); assert.equal(after.grain, before.grain);
    const estates = after.map.tiles.filter(t => t.estateId !== undefined);
    assert.deepEqual(estates.map(t => t.estateId).sort((a, b) => a - b), Array.from({ length: 20 }, (_, i) => i), `${scenario} has its twenty estates`);
    for (const t of estates) assert.ok(t.terrain === 'field' && t.owner === 'private' && !t.building && !t.road, `${scenario} estate ${t.estateId} stands on its own ploughland`);
    assert.ok(after.map.tiles.some(t => t.terrain === 'hill') && after.map.tiles.some(t => t.terrain === 'forest'), `${scenario} has stone and timber`);
    const forum = forumOf(after), homes = after.map.tiles.filter(t => t.building?.type === 'housing');
    assert.ok(forum, `${scenario} has its forum`);
    // The lots round the forum are its open square.
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) { const t = at(after, forum.x + dx, forum.y + dy); assert.ok(!t.building && t.terrain === 'grass', `${scenario}: the forum square is open`); }
    const onStreet = homes.filter(t => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => at(after, t.x + dx, t.y + dy)?.road)).length;
    assert.ok(onStreet >= homes.length * .6, `${scenario}: ${onStreet} of ${homes.length} houses front a street`);
    for (const t of after.map.tiles) { assert.ok(!(t.terrain === 'water' && t.building), `${scenario}: nothing stands in the water`); if (t.building?.type === 'landing') assert.ok([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => at(after, t.x + dx, t.y + dy)?.terrain === 'water'), `${scenario}: the landing is on the water`); }
    const walls = townWalls(after.map); assert.ok(walls.length >= 1, `${scenario} has a circuit`);
    assert.ok(surveyOf(scenario, count(before)).warnings.length === 0, `${scenario}: ${surveyOf(scenario, count(before)).warnings.join('; ')}`);
  }
});
test('a sheet is drawn the same way every time, and only for a full campaign map', () => {
  const { before, content, options } = town('cosa-218');
  assert.equal(surveyedContent(catalog, createWorld(240, options)).hash, content.hash);
  assert.deepEqual(surveyOf('cosa-218', count(before)), surveyOf('cosa-218', count(before)));
  assert.equal(surveyOf('nowhere', {}), null);
  const small = createWorld(240, { scenario: 'colony' }); assert.equal(small.map.width, 28);
  assert.equal(surveyedContent(small.content, small), small.content, 'the small lesson map keeps its plan');
  const invented = createWorld(240, { ...RULES, scenario: 'generated-colony', content: catalog });
  assert.equal(surveyedContent(catalog, invented), catalog, 'an invented site has no survey');
  // Another seed has other soil and other outlying farms, and the same ground.
  const other = town('cosa-218', 7), same = town('cosa-218');
  assert.deepEqual(other.after.map.tiles.map(t => t.terrain === 'water'), same.after.map.tiles.map(t => t.terrain === 'water'));
  assert.deepEqual(other.after.map.tiles.map(t => t.terrain === 'hill' && !t.building), same.after.map.tiles.map(t => t.terrain === 'hill' && !t.building));
});
test('the surveyed world plays, saves, loads and replays', () => {
  for (const scenario of ['colony', 'sinope-45']) {
    const { options, content } = town(scenario), w = createWorld(240, { ...options, content });
    advance(w, 400); validateWorld(w);
    assert.equal(stateHash(loadWorld(saveWorld(w))), stateHash(w));
    assert.equal(stateHash(playReplay(exportReplay(w))), stateHash(w));
    assert.ok(w.population > 400);
  }
});
test('each town stands on its own ground', () => {
  const w = id => town(id).after;
  // Ostia: the sea on the west, the Tiber passing north of the fort, a lagoon to the east, and not a hill near it.
  for (const id of ['colony', 'harbor', 'wartime-218']) {
    assert.equal(at(w(id), 2, 50).ground, 'sea'); assert.ok(waterToward(w(id), 0, -1, 14), 'the river is north of the fort'); assert.ok(!waterToward(w(id), 0, 1, 20));
    assert.ok(waterToward(w(id), 1, .45, 46), 'the lagoon lies east'); const f = forumOf(w(id));
    assert.ok(!w(id).map.tiles.some(t => t.terrain === 'hill' && Math.hypot(t.x - f.x, t.y - f.y) < 36), 'the delta is flat');
  }
  // Agyrium: an inland height with the river in the valley to the south.
  assert.ok(!w('sicily-agyrium').map.tiles.some(t => t.ground === 'sea')); assert.ok(hillToward(w('sicily-agyrium'), 0, 1, 6, 16) && hillToward(w('sicily-agyrium'), 0, -1, 6, 16)); assert.ok(waterToward(w('sicily-agyrium'), 0, 1, 46));
  // Cosa: a hill above the sea on the south, the lagoon behind its bar to the east.
  assert.ok(waterToward(w('cosa-218'), 0, 1, 20) && !waterToward(w('cosa-218'), 0, -1, 40) && hillToward(w('cosa-218'), -1, 0, 6, 16)); assert.ok(waterToward(w('cosa-218'), 1, .15, 40));
  // Fregellae: the Liris to the west. Alba Fucens: mountains north, the lake south-east.
  assert.ok(waterToward(w('fregellae-209'), -1, 0, 26) && !waterToward(w('fregellae-209'), 1, 0, 40));
  assert.ok(hillToward(w('alba-fucens-303'), 0, -1, 20, 46) && waterToward(w('alba-fucens-303'), 1, 1, 46) && !waterToward(w('alba-fucens-303'), -1, 0, 46));
  // Paestum: the sea west, the mountains east, a river under the south wall and another far to the north.
  assert.ok(waterToward(w('paestum-273'), -1, 0, 46) && hillToward(w('paestum-273'), 1, 0, 20, 46) && waterToward(w('paestum-273'), 0, 1, 16) && waterToward(w('paestum-273'), 0, -1, 46));
  // Placentia: the Po to the north. Aquileia: the river along the east side, the lagoon south.
  assert.ok(waterToward(w('placentia-218'), 0, -1, 24) && !waterToward(w('placentia-218'), 0, 1, 40));
  assert.ok(waterToward(w('aquileia-181'), 1, 0, 18) && !waterToward(w('aquileia-181'), -1, 0, 40) && at(w('aquileia-181'), 20, 94).terrain === 'water');
  // Brundisium: the harbour's arms on the north and the south-east, the open sea east, land to the west.
  assert.ok(waterToward(w('brundisium-244'), 0, -1, 16) && waterToward(w('brundisium-244'), 1, .6, 20) && waterToward(w('brundisium-244'), 1, 0, 46) && !waterToward(w('brundisium-244'), -1, 0, 46));
  // Tarraco, Puteoli, Carteia: the sea to the south.
  for (const id of ['tarraco-218', 'puteoli-194', 'carteia-171']) assert.ok(waterToward(w(id), 0, 1, 30) && !waterToward(w(id), 0, -1, 30), id);
  assert.ok(at(w('carteia-171'), 89, 86).terrain === 'hill', 'the Rock of Calpe closes the bay');
  // Puteoli: Avernus is a lake inside its crater.
  assert.equal(at(w('puteoli-194'), 18, 49).terrain, 'water'); assert.equal(at(w('puteoli-194'), 18, 49).ground, undefined); assert.equal(at(w('puteoli-194'), 11, 49).terrain, 'hill');
  // Narbo: the river on the east, the lagoon south. Corinth: the Gulf north, Acrocorinth south, a second sea east.
  assert.ok(waterToward(w('narbo-118'), 1, 0, 22) && waterToward(w('narbo-118'), 0, 1, 40) && !waterToward(w('narbo-118'), -1, 0, 46));
  assert.ok(waterToward(w('corinth-44'), 0, -1, 40) && hillToward(w('corinth-44'), 0, 1, 12, 30) && waterToward(w('corinth-44'), 1, .1, 46));
  assert.equal(w('corinth-44').map.tiles.filter(t => t.building?.type === 'landing').length, 2, 'Lechaeum and Cenchreae');
  // Carthage: the sea east, the lake south-west. Palma: the bay south, the mountains north-west.
  assert.ok(waterToward(w('carthage-122'), 1, 0, 24) && waterToward(w('carthage-122'), -1, 1, 46));
  assert.ok(waterToward(w('palma-123'), 0, 1, 16) && hillToward(w('palma-123'), -1, -1, 14, 46) && !hillToward(w('palma-123'), 1, 0, 1, 40));
  // Sinope: a harbour on each side of the neck, the headland beyond, the mainland behind.
  assert.ok(waterToward(w('sinope-45'), 0, -1, 9) && waterToward(w('sinope-45'), 0, 1, 9) && hillToward(w('sinope-45'), 1, 0, 14, 40) && !waterToward(w('sinope-45'), -1, 0, 46));
  // Lugdunum: on the height west of the Saône, with the Rhône beyond it.
  const lug = w('lugdunum-43'), f = forumOf(lug); let rivers = 0, wet = false;
  for (let x = f.x; x < 96; x++) { const now = at(lug, x, f.y).terrain === 'water'; if (now && !wet) rivers++; wet = now; }
  assert.equal(rivers, 2, 'two rivers east of the hill'); assert.ok(!waterToward(lug, -1, 0, 30));
  // Luna: the sea south, the Macra west with a ridge and the gulf beyond it, the Apuan mountains north-east, the lagoon south-east, the port at the south-west corner.
  const luna = w('luna-177'), quay = town => town.map.tiles.find(t => t.building?.type === 'landing');
  assert.ok(waterToward(luna, 0, 1, 22) && waterToward(luna, -1, 0, 28) && hillToward(luna, -1, 0, 30, 46) && !waterToward(luna, 0, -1, 46) && hillToward(luna, 1, -1, 14, 46));
  assert.equal(at(luna, 1, 40).terrain, 'water', 'the gulf behind the ridge'); assert.equal(at(luna, 74, 63).terrain, 'water', 'the lagoon'); assert.ok(quay(luna).x < forumOf(luna).x - 8 && quay(luna).y > forumOf(luna).y + 6);
  // Copia: the Crathis south and the Sybaris north, the sea east, mountains north-west, and nothing high near the town.
  const copia = w('copia-193'), cf = forumOf(copia);
  assert.ok(waterToward(copia, 0, 1, 24) && waterToward(copia, 0, -1, 28) && waterToward(copia, 1, 0, 30) && !waterToward(copia, -1, 0, 46) && hillToward(copia, -1, -1, 30, 60));
  assert.ok(!copia.map.tiles.some(t => t.terrain === 'hill' && Math.hypot(t.x - cf.x, t.y - cf.y) < 30), 'the plain of the Crathis is flat');
  // Turris: the gulf north, the river west, the lagoon behind the beach to the east, the tableland south-east, the island of Hercules north-west.
  const turris = w('turris-41');
  assert.ok(waterToward(turris, 0, -1, 14) && waterToward(turris, -1, 0, 16) && !waterToward(turris, 0, 1, 46) && hillToward(turris, 1, 1, 30, 50)); assert.equal(at(turris, 77, 24).terrain, 'water'); assert.equal(at(turris, 5, 4).terrain, 'hill');
  // Buthrotum: the lake north-east, the channel south, the plain beyond it, the strait and Corcyra west, mountains east.
  const buth = w('buthrotum-43');
  assert.ok(waterToward(buth, 0, 1, 10) && waterToward(buth, 1, -1, 24) && waterToward(buth, -1, 0, 30) && hillToward(buth, 1, 0, 40, 58)); assert.equal(at(buth, 1, 20).terrain, 'hill', 'Corcyra');
  assert.ok(buth.map.tiles.some(t => t.building?.type === 'theatre'), 'a theatre');
  // The long bridge: the fields beyond the channel are joined to the town by road.
  const joined = new Set([forumOf(buth).id]), next = [forumOf(buth)];
  for (const { x, y } of next) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const t = at(buth, x + dx, y + dy); if (t?.road && !joined.has(t.id)) { joined.add(t.id); next.push(t); } }
  assert.ok(next.some(t => t.terrain === 'water') && buth.map.tiles.every(t => !t.road || joined.has(t.id)), 'every road of Buthrotum leads to its forum');
  // Aleria: the river north and east of its plateau with the landing in the bend, the harbour of Diana north-east, the sea beyond, a second river south, the mountains west.
  const aleria = w('aleria-81'), af = forumOf(aleria);
  assert.ok(waterToward(aleria, 0, -1, 18) && waterToward(aleria, 1, 0, 26) && waterToward(aleria, 0, 1, 46) && !waterToward(aleria, -1, 0, 46) && hillToward(aleria, -1, 0, 36, 48) && hillToward(aleria, 0, 1, 8, 20));
  assert.equal(at(aleria, 77, 17).terrain, 'water', 'the harbour of Diana'); assert.equal(at(aleria, 94, 60).ground, 'sea'); assert.ok(quay(aleria).x > af.x + 15 && Math.abs(quay(aleria).y - af.y) < 6);
  assert.ok(!aleria.map.tiles.some(t => t.building?.type === 'bridge'), 'nobody knows how the road crossed the river');
  // Equestris: the lake along the whole south-east with the landing under the town, a stream on either side of the hill, the foot of the Jura north-west, the far shore in the corner, and no wall.
  const riders = w('equestris-45'), ef = forumOf(riders);
  assert.ok(waterToward(riders, 1, 1, 9) && waterToward(riders, 1, 0, 14) && waterToward(riders, 0, 1, 22) && waterToward(riders, 0, -1, 11) && waterToward(riders, -1, 0, 30) && hillToward(riders, -1, -1, 30, 46));
  assert.ok(at(riders, 80, 60).terrain === 'water' && at(riders, 94, 94).terrain !== 'water', 'the country of the Allobroges'); assert.ok(quay(riders).x > ef.x + 5 && quay(riders).y > ef.y + 3);
  assert.deepEqual(townWalls(riders.map, 'equestris'), [], 'no wall of the colony is known');
  // Muranum: the young Sybaris round the north and east of the rock, the mountains west and south-west, the great road from the top of the sheet to its eastern edge, no water to land at and no wall.
  const pass = w('muranum-132'), mf = forumOf(pass);
  assert.ok(waterToward(pass, 0, -1, 26) && waterToward(pass, 1, 0, 18) && !waterToward(pass, -1, 0, 40) && hillToward(pass, -1, 0, 16, 42) && hillToward(pass, -1, 1, 14, 40));
  assert.ok(at(pass, 30, 0).road && at(pass, 95, 66).road && Math.hypot(65 - mf.x, 38 - mf.y) > 18 && at(pass, 65, 38).road, 'the road goes by below the village'); assert.equal(quay(pass), undefined);
  assert.deepEqual(townWalls(pass.map, 'muranum'), [], 'a village has no wall');
});
test('the Greek temples keep their columns on the new sheets', () => {
  const paestum = greekTemples(town('paestum-273').after), corinth = greekTemples(town('corinth-44').after);
  assert.equal(paestum.size, 3); assert.equal(corinth.size, 1);
  const xs = new Set([...paestum].map(id => id % 96)); assert.equal(xs.size, 1, 'Athena and the two temples of Hera stand in one line north to south');
  assert.equal(SURVEYED_GREEK_TEMPLES['paestum-273'].length, 3);
  assert.equal(greekTemples(town('cosa-218').after).size, 0);
});
test('a plan may place the estates, and a bad plan is refused', () => {
  const { content, options } = town('colony'), parcels = content.scenarios.colony.initial.parcels;
  assert.equal(parcels.filter(p => Object.hasOwn(p, 'estate')).length, 20);
  const broken = edit => { const c = structuredClone(content); delete c.hash; edit(c.scenarios.colony.initial.parcels); return () => createWorld(240, { ...options, content: c }); };
  assert.throws(broken(p => { delete p.find(x => x.estate === 3).estate; }), /initial parcel estates/);
  assert.throws(broken(p => { p.find(x => x.estate === 3).estate = 4; }), /initial parcel estate/);
  assert.throws(broken(p => { p.find(x => x.estate === 3).terrain = 'grass'; }), /initial parcel estate/);
  assert.throws(broken(p => { p.find(x => x.estate === 3).estate = 20; }), /initial parcel estate/);
  // Content without estates in its parcels leaves the generator's estates where they are.
  const { before } = town('colony'); assert.equal(before.map.tiles.filter(t => t.estateId !== undefined).length, 20);
  validateContent(town('colony').after.content);
});
test('the drawing tools: noise is stable, a river is as wide as asked, a town has its streets and forum', () => {
  assert.equal(noise(3.5, 7.25, 9, 2), noise(3.5, 7.25, 9, 2)); assert.ok(noise(3.5, 7.25, 9, 2) >= 0 && noise(3.5, 7.25, 9, 2) < 1);
  assert.equal(distance(5, 5, [[0, 0], [10, 0]]), 5);
  const s = sheet(1); s.river([[0, 20], [95, 20]], 3, 0);
  let wide = 0; for (let y = 0; y < SIZE; y++) if (s.is(40, y, 'water')) wide++;
  assert.equal(wide, 3);
  const t = s.town({ x: 40, y: 40, cols: 3, rows: 2 });
  assert.equal(t.lots.length + 9, 3 * 2 * 9); assert.equal(t.fronts.length, 5 * 8, 'eight street fronts a block, less the forum block');
  assert.deepEqual(t.gate('n'), [48, 40]); assert.deepEqual(t.gate('e'), [52, 44]); assert.deepEqual(t.forum, [46, 46]);
  s.road(t.gate('s'), [46, 70]).fields(() => true, { pitch: 7 }).woods(() => true, .2).blob('hill', 80, 80, 6, 6).allot().settle({ forum: 1, temple: 1, housing: 12, farm: 4, well: 1, landing: 1, compitum: 1 }, { landing: [[40, 23]] });
  const p = s.parcels(), n = type => p.filter(x => x.building === type).length;
  assert.equal(s.warnings.length, 0, s.warnings.join('; '));
  assert.deepEqual([n('forum'), n('temple'), n('housing'), n('farm'), n('well'), n('landing'), n('compitum')], [1, 1, 12, 4, 1, 1, 1]);
  assert.equal(p.filter(x => x.estate !== undefined).length, 20);
  assert.equal(p[46 * SIZE + 46].building, 'forum'); assert.equal(p[43 * SIZE + 46].building, 'temple', 'the temple stands at the head of the forum');
  assert.ok(p.every(x => x.terrain !== 'water' || (!x.road && !x.building)));
  assert.ok(p.filter(x => x.building === 'farm').every(x => x.terrain === 'field' && x.owner === 'private'));
});

test('in every surveyed town a street touches the forum, so its works can be joined to the town', async () => {
  const {connectedRoads, hasRoadAccess} = await import('../src/transport-graph.js');
  const cut = [];
  for (const scenario of SURVEYED) {
    const w = town(scenario).after, reached = connectedRoads(w.map), f = forumOf(w);
    if (!f) continue;
    // Before 1.77 the forum of a three-lot block stood a lot back from every street and nothing in town was reached.
    if (!reached.size || !hasRoadAccess(w.map, f.id, reached)) cut.push(scenario);
  }
  assert.deepEqual(cut, []);
});
