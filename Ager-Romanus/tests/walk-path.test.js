import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,stateHash,getBuildings} from '../src/sim.js';
import {surveyedContent} from '../src/surveyed-towns.js';
import {bundledContent} from '../src/bundled-content.js';
import {frontierContent} from '../src/frontier-cities.js';
import {expandedContent} from '../src/expansion.js';
import {enlargedContent} from '../src/enlarged-content.js';
import {wallPieces,withinWalls} from '../src/town-circuit.js';
import {walkGround,obstacles,arrival,standingAt,workBefore,BODY} from '../src/walk-path.js';
import {dedicationAt} from '../src/town-fates.js';

const catalog = enlargedContent(expandedContent(frontierContent(bundledContent())));
const RULES = { rules: 'living', chronicleRevision: 'local-v1', hazardRevision: 'spatial-v1', contractRevision: 'contracts-v1', populationRevision: 'legal-populations-v1', governanceRevision: 'republican-governance-v1', settlementRevision: 'settlement-v6' };
function town(scenario, seed = 240) {
  const options = { ...RULES, scenario, content: catalog }, before = createWorld(seed, options), content = surveyedContent(catalog, before), world = createWorld(seed, { ...options, content });
  return { world, definitions: getBuildings(world) };
}
const tiny = (rows, building = {}) => {
  const height = rows.length, width = rows[0].length, tiles = [];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) { const c = rows[y][x], id = y * width + x; tiles.push({ id, x, y, terrain: c === '~' ? 'water' : 'grass', owner: 'public', road: c === '=' || c === 'b', building: building[c] ? { type: building[c], progress: 100 } : c === '=' ? { type: 'road', progress: 100 } : null }); }
  return { width, height, tiles };
};

test('houses, water and the edge of the map stop a walker; streets, bridges and the forum do not', () => {
  const map = tiny(['.......', '.H=F...', '..=....', '~~b~~~~', '..=....', '.......'], { H: 'housing', F: 'forum' }), g = walkGround(map);
  assert.ok(g.blocked(1.5, 1.5), 'inside a house');
  assert.ok(!g.blocked(2.5, 1.5) && !g.blocked(3.1, 1.1) && g.blocked(3.5, 1.5), 'the street and the forum square are open; the hall at its middle is walked round');
  assert.ok(g.blocked(.5, 3.5) && !g.blocked(2.5, 3.5), 'water is crossed only by the bridge');
  assert.ok(g.blocked(-1, 2) && g.blocked(3, 99) && g.blocked(NaN, 1));
  assert.ok(!g.blocked(.5, .5));
});
test('a stride slides along a wall and never ends inside one', () => {
  const map = tiny(['......', '..H...', '..H...', '..H...', '......'], { H: 'housing' }), g = walkGround(map);
  // Walking east and a little south into the row of houses: the walker is held at the wall and slides south.
  let p = [1.5, 2.2];
  for (let i = 0; i < 80; i++) { p = g.step(p[0], p[1], .05, .02); assert.ok(!g.blocked(p[0], p[1])); }
  assert.ok(p[0] < 2.03 - BODY + 1e-6, 'held outside the houses until their end');
  for (let i = 0; i < 80; i++) p = g.step(p[0], p[1], .05, .02);
  assert.ok(p[0] > 3 && p[1] > 4, 'then past them');
  // A long stride does not tunnel through.
  const jump = g.step(1.5, 2.5, 3, 0); assert.ok(jump[0] < 2.03);
});
test('a route goes round the block and is pulled straight where the way is clear', () => {
  const map = tiny(['........', '..HHH...', '..HHH...', '........', '........'], { H: 'housing' }), g = walkGround(map);
  const direct = g.route([.5, 3.5], [7.5, 3.5]); assert.equal(direct.length, 2);
  const round = g.route([3.5, .5], [3.5, 3.5]);
  assert.ok(round.length >= 3, 'not through the houses');
  for (let i = 1; i < round.length; i++) assert.ok(g.clear(round[i - 1], round[i], BODY));
  assert.deepEqual(round[0], [3.5, .5]); assert.deepEqual(round.at(-1), [3.5, 3.5]);
  // A goal inside a house is answered with the nearest place to stand.
  const door = g.route([.5, .5], [3.5, 1.5]); assert.ok(door && !g.blocked(...door.at(-1)));
  // An island cannot be reached.
  const sea = tiny(['....', '~~~~', '....'], {}), island = walkGround(sea);
  assert.equal(island.route([1.5, .5], [1.5, 2.5]), null);
});
test('in a real town the walls are passed only at the gates', () => {
  const { world, definitions } = town('cosa-218'), before = stateHash(world), g = walkGround(world.map, definitions), pieces = wallPieces(world.map);
  const walls = pieces.filter(p => p.kind === 'wall'), gates = pieces.filter(p => p.kind === 'gate');
  assert.ok(walls.length > 20 && gates.length >= 1);
  for (const p of walls) assert.ok(g.blocked(p.x, p.y), 'a wall face is solid');
  for (const p of gates) assert.ok(!g.blocked(p.x, p.y), 'a gateway is open');
  const start = arrival(world.map, definitions, g);
  assert.ok(start && !g.blocked(start.x, start.z) && Number.isFinite(start.heading));
  // From the forum a way leads out through a gate to the open country beyond.
  const gate = gates[0], out = g.nearest(gate.x + Math.cos(gate.turn) * 2.5, gate.y - Math.sin(gate.turn) * 2.5), way = g.route([start.x, start.z], out);
  assert.ok(way && way.length >= 2, 'the forum and the country are joined');
  assert.equal(stateHash(world), before, 'walking reads the town and changes nothing');
  assert.ok(obstacles(world.map, definitions).length > walls.length);
});
test('a line says where one stands', () => {
  const { world, definitions } = town('colony'), g = walkGround(world.map, definitions), start = arrival(world.map, definitions, g);
  assert.match(standingAt(world, definitions, start.x, start.z), /forum|street|houses/i);
  assert.match(standingAt(world, definitions, .6, .6), /outside the town|fields|wood|hillside|open ground|road/i);
  // Whatever the walls enclose is the town, also the street along their foot.
  const { width } = world.map; withinWalls(world.map, world.geography?.placeId).forEach((within, i) => { if (within) assert.doesNotMatch(standingAt(world, definitions, i % width + .5, Math.floor(i / width) + .5), /outside the town/); });
  assert.equal(standingAt(world, definitions, -5, 2), '');
  assert.equal(standingAt(null, definitions, 1, 1), '');
});
test('the work one stands before, and the inscription cut on it', () => {
  const map = tiny(['......', '.H=W..', '..=...', '..=.T.'], { H: 'housing', W: 'well', T: 'temple' }), world = { map, day: 400, settlement: { realm: { inscriptions: [{ day: 120, type: 'well', tile: 9, names: ['Marcus Aelius Secundus', 'Lucius Naevius'] }, { day: 300, type: 'granary', tile: 22, names: ['Lucius Naevius'] }] } } };
  assert.equal(workBefore(world, null, 2.5, 1.5), 9, 'the well beside the street');
  assert.equal(workBefore(world, null, 1.2, .5), null, 'a house is not a public work');
  assert.equal(workBefore(world, null, 4.2, 2.9), 22, 'the nearer of two works');
  assert.equal(workBefore(world, null, 4.2, 2.9, 1.6, id => id === 9), 9, 'the nearest of those that qualify');
  assert.equal(workBefore(world, null, -1, 2), null); assert.equal(workBefore(null, null, 1, 1), null);
  const cut = dedicationAt(world, 9);
  assert.equal(cut.latin.length, 3); assert.match(cut.latin[1], /^IIVIRI · D · S · S/); assert.match(cut.latin[2], /EIDEMQ · PROB$/); assert.equal(cut.day, 120);
  assert.match(cut.meaning, /Marcus Aelius Secundus and Lucius Naevius, the two magistrates/);
  assert.equal(dedicationAt(world, 22), null, 'the granary recorded there is gone: a temple stands on the parcel');
  assert.equal(dedicationAt(world, 7), null); assert.equal(dedicationAt({ map }, 9), null);
  map.tiles[9].building.progress = 60; assert.equal(dedicationAt(world, 9), null, 'no stone on an unfinished work');
});
