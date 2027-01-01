import test from 'node:test';
import assert from 'node:assert/strict';
import {streetPlan,frontage,STREET_TOLERANCE} from '../src/town-streets.js';
import {stances,townWalls,wallPieces,townMask,enceinte,withinWalls} from '../src/town-circuit.js';
import {defencesOf} from '../src/fortifications.js';
import {roadSegments} from '../src/scene-model.js';
import {hourly} from '../src/audio.js';
import {dedication} from '../src/town-fates.js';
import {createWorld,stateHash} from '../src/sim.js';
import {startCampaign} from '../src/new-campaign.js';
import {bundledContent} from '../src/bundled-content.js';
import {frontierContent} from '../src/frontier-cities.js';
import {expandedContent} from '../src/expansion.js';
const content = expandedContent(frontierContent(bundledContent()));

function grid(W, H, roads, extra = () => ({})) {
  const set = new Set(roads.map(([x, y]) => y * W + x)), tiles = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const id = y * W + x; tiles.push({ id, x, y, terrain: 'grass', owner: 'public', road: set.has(id), building: null, ...extra(x, y) }); }
  return { width: W, height: H, tiles };
}
// A street stored as a staircase: two parcels east, one south, repeated.
const stairs = n => { const out = [[1, 1]]; let x = 1, y = 1; for (let i = 0; i < n; i++) { out.push([++x, y], [++x, y], [x, ++y]); } return out; };

test('a street that follows the grid is left exactly where it is', () => {
  const map = grid(12, 8, Array.from({ length: 10 }, (_, i) => [i + 1, 3])), plan = streetPlan(map);
  assert.equal(plan.lines.length, 1);
  assert.deepEqual(plan.lines[0].map(p => p.map(v => +v.toFixed(6))), [[1.5, 3.5], [10.5, 3.5]]);
  for (const t of map.tiles) assert.deepEqual(plan.point(t.id).map(v => +v.toFixed(6)), [t.x + .5, t.y + .5]);
  assert.deepEqual(frontage(map, map.tiles[2 * 12 + 4], plan), { turn: 0, shift: [0, 0] }, 'a house on a straight street stays square to the grid');
  assert.equal(plan.heading(0), null); assert.equal(plan.isStreet(3 * 12 + 4), true);
});
test('a staircase of parcels becomes one straight street, and no parcel is left behind', () => {
  const road = stairs(6), map = grid(16, 10, road), plan = streetPlan(map);
  assert.equal(plan.lines.length, 1); assert.equal(plan.lines[0].length, 2, 'one straight stretch');
  const [a, b] = plan.lines[0], slope = (b[1] - a[1]) / (b[0] - a[0]);
  assert.ok(Math.abs(slope - .5) < .06, `the line runs at the slope of the stairs (${slope.toFixed(3)})`);
  let last = -Infinity;
  for (const [x, y] of road) {
    const [px, py] = plan.point(y * 16 + x), away = Math.hypot(px - x - .5, py - y - .5), t = (px - a[0]) * (b[0] - a[0]) + (py - a[1]) * (b[1] - a[1]);
    assert.ok(away <= STREET_TOLERANCE + .06, `parcel ${x},${y} is ${away.toFixed(2)} from its street`);
    assert.ok(Math.abs((px - a[0]) * (b[1] - a[1]) - (py - a[1]) * (b[0] - a[0])) < 1e-4, 'its traffic is on the line');
    assert.ok(t >= last - 1e-6, 'traffic moves one way along the line'); last = t;
    const h = plan.heading(y * 16 + x); assert.ok(Math.abs(Math.hypot(...h) - 1) < 1e-6);
  }
  assert.equal(streetPlan(map), plan, 'the plan is cached while the streets stand');
  map.tiles[5 * 16 + 14].road = true; assert.notEqual(streetPlan(map), plan, 'and redrawn when a street is added');
});
test('a true corner survives, and streets that cross stay joined', () => {
  const ell = [...Array.from({ length: 8 }, (_, i) => [i + 1, 2]), ...Array.from({ length: 6 }, (_, i) => [8, i + 3])], plan = streetPlan(grid(12, 10, ell));
  assert.equal(plan.lines.length, 1); assert.equal(plan.lines[0].length, 3, 'two stretches meeting at the corner');
  const corner = plan.lines[0][1]; assert.ok(Math.hypot(corner[0] - 8.5, corner[1] - 2.5) < .3);
  // A cross: the two through streets are two lines sharing the crossing parcel.
  const cross = [...Array.from({ length: 9 }, (_, i) => [i + 1, 4]), ...Array.from({ length: 7 }, (_, i) => [5, i + 1]).filter(([, y]) => y !== 4)], cp = streetPlan(grid(11, 9, cross));
  assert.equal(cp.lines.length, 2);
  assert.deepEqual(cp.point(4 * 11 + 5).map(v => +v.toFixed(4)), [5.5, 4.5]);
  for (const line of cp.lines) assert.equal(line.length, 2);
});
test('segments for drawing follow the plan and join end to end', () => {
  const map = grid(16, 10, stairs(6)), plan = streetPlan(map), segs = roadSegments(map);
  assert.ok(segs.length >= 2 * (stairs(6).length - 1));
  for (const s of segs) { const [x, z] = plan.point(s.tile.id); assert.equal(s.x, x); assert.equal(s.z, z); assert.ok(Math.hypot(s.dx, s.dz) < .8); }
  const lone = roadSegments(grid(5, 5, [[2, 2]])); assert.equal(lone.length, 1); assert.equal(lone[0].dx, .35);
});
test('a house beside an oblique street turns to face it and keeps off its line', () => {
  const road = stairs(6), map = grid(16, 10, road), plan = streetPlan(map), [a, b] = plan.lines[0], angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
  let turned = 0;
  for (const t of map.tiles) {
    if (t.road) continue;
    const f = frontage(map, t, plan); if (!f.turn) continue; turned++;
    assert.ok(Math.abs(f.turn + angle) < 1e-6, 'turned by the bearing of the street');
    assert.ok(Math.hypot(...f.shift) <= .32 + 1e-9, 'moved by less than a third of a parcel');
    const c = [t.x + .5 + f.shift[0], t.y + .5 + f.shift[1]], d = Math.abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1]);
    const before = Math.abs((t.x + .5 - a[0]) * (b[1] - a[1]) - (t.y + .5 - a[1]) * (b[0] - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1]);
    assert.ok(d >= before - 1e-9, 'never moved towards the street');
  }
  assert.ok(turned > 10);
  assert.equal(frontage(map, map.tiles[9 * 16 + 0], plan).turn, 0, 'a house away from any street keeps the grid');
});
test('every campaign town: streets stay on their parcels, walls run in long straight faces, the world is untouched', () => {
  for (const scenario of ['colony', 'cosa-218', 'paestum-273', 'alba-fucens-303', 'tarraco-218', 'lugdunum-43']) {
    const w = createWorld(240, { content, scenario }), hash = stateHash(w), map = w.map, plan = streetPlan(map);
    for (const t of map.tiles) if (plan.isStreet(t.id)) { const [x, y] = plan.point(t.id); assert.ok(Math.hypot(x - t.x - .5, y - t.y - .5) <= STREET_TOLERANCE + .06, `${scenario} ${t.id}`); }
    const runs = townWalls(map), pieces = wallPieces(map), mask = townMask(map);
    for (const run of runs) for (const [x, y] of run.points) assert.ok(Number.isFinite(x) && Number.isFinite(y) && x > -4 && y > -4 && x < map.width + 4 && y < map.height + 4, `${scenario} wall point`);
    if (mask.some(Boolean) && scenario !== 'sicily-agyrium') {
      const points = runs.reduce((n, r) => n + r.points.length, 0), walls = pieces.filter(p => p.kind === 'wall'), towers = pieces.filter(p => p.kind === 'tower');
      const length = walls.reduce((n, p) => n + Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]), 0);
      assert.ok(length > 12, `${scenario} has a circuit`);
      assert.ok(length / points > 3.5, `${scenario}: faces average ${(length / points).toFixed(1)} parcels`);
      assert.ok(towers.length <= length / 5, `${scenario}: ${towers.length} towers on ${length.toFixed(0)} parcels of wall`);
      for (const p of pieces) assert.ok(Number.isFinite(p.turn) && Number.isFinite(p.x) && Number.isFinite(p.y));
      for (const g of pieces.filter(p => p.kind === 'gate')) assert.ok(!walls.some(x => Math.hypot(x.x - g.x, x.y - g.y) < .3), 'no wall stands in a gateway');
      assert.equal(wallPieces(map, { towers: false }).filter(p => p.kind === 'tower').length, 0);
      // Nothing the walls are meant to hold is left outside them: every parcel of the enceinte lies inside a closed run.
      // (A suburb joined to the town from outside its ring street is not of the enceinte, and stays outside.)
      const held = enceinte(map);
      const closed = runs.filter(r => r.closed);
      const inside = (x, y, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
      if (closed.length === 1 && runs.length === 1) {
        for (const t of map.tiles) if (held[t.id]) assert.ok(inside(t.x + .5, t.y + .5, closed[0].points), `${scenario}: parcel ${t.x},${t.y} is within the walls`);
        // And what must stand outside, graves above all, stands outside the line of the walls themselves.
        const within = withinWalls(map), at = (p, d) => within[Math.floor(p.y - Math.sin(p.turn) * d) * map.width + Math.floor(p.x + Math.cos(p.turn) * d)];
        for (const g of pieces.filter(p => p.kind === 'gate')) assert.deepEqual([at(g, 1), at(g, -1)], [0, 1], `${scenario}: the gate at ${g.x.toFixed(1)},${g.y.toFixed(1)}`);
      }
    }
    assert.equal(stateHash(w), hash, `${scenario}: drawing reads the map and changes nothing`);
  }
});
test('the ear follows the hour', () => {
  const district = [{ clip: 'market', pan: .2, near: .9 }, { clip: 'river', pan: -.3, near: .5 }, { clip: 'forge', pan: 0, near: .7 }];
  assert.equal(hourly(district, null), district, 'the fixed afternoon is heard as before');
  const night = hourly(district, { night: 1, dawn: false, warm: true }).map(d => d.clip);
  assert.deepEqual(night, ['river', 'summer-insects'], 'at night the market and the forge are silent');
  assert.deepEqual(hourly(district, { night: 1, dawn: false, warm: false }).map(d => d.clip), ['river', 'leaves']);
  const dawn = hourly(district, { night: 0, dawn: true, warm: true });
  assert.equal(dawn.at(-1).clip, 'songbirds'); assert.ok(dawn[0].near < .9 && dawn[1].near === .5, 'people are quieter at first light, water is not');
  assert.equal(hourly(district, { night: 0, dawn: false, warm: true }), district);
  assert.equal(hourly(district, { night: 1 }, 'world'), district);
});
test('a finished work carries the names of the magistrates in office', () => {
  const w = { day: 40, settlement: { realm: { inscriptions: [{ day: 10, type: 'well', tile: 3, names: ['Lucius Naevius'] }, { day: 39, type: 'temple', tile: 5, names: ['Marcus Aelius Secundus', 'Publius Lucilius'] }] } } };
  assert.equal(dedication(w, 'well'), null, 'an old stone is not a new dedication');
  assert.equal(dedication(w, 'granary'), null);
  assert.deepEqual(dedication(w, 'temple').latin, ['M · AELIVS · SECVNDVS · P · LVCILIVS', 'IIVIRI · D · S · S · AEDEM', 'FAC · COER · EIDEMQ · PROB']);
  w.day = 11; assert.deepEqual(dedication(w, 'well').latin.slice(1), ['IIVIR · D · S · S · PVTEVM', 'FAC · COER · IDEMQ · PROB']);
  assert.equal(dedication({ day: 1 }, 'well'), null);
});
test('works beside the town wall stand clear of it, and neighbours of one another', () => {
  const w = startCampaign('puteoli-194', { seed: 240, era: 1 }), { map } = w, stand = stances(map, w.geography?.placeId), at = (x, y) => map.tiles[y * map.width + x];
  // The Puteoli survey now places a farm along the west face.
  const wall = wallPieces(map, defencesOf(w)).find(p => p.kind === 'wall' && Math.floor(p.x) === 41 && Math.floor(p.y) === 57);
  const farm = at(41, 57); assert.equal(farm.building.type, 'farm'); assert.ok(Math.abs(41.5 - wall.x) < .47, 'the wall runs through the parcel');
  const { turn, shift } = stand(farm, 'farm'); assert.equal(turn, 0); assert.ok(wall.x - (41.5 + shift[0]) >= .47 + .15 && shift[0] > -.5);
  assert.deepEqual(stand(at(44, 63), 'housing').shift, [0, 0], 'away from the wall nothing moves');
  assert.deepEqual(stand(farm, 'landing').shift, [0, 0], 'a quay stays by its water');
  at(40, 57).building = { type: 'housing', progress: 100, condition: 100 };
  assert.ok(Math.abs(stances(map, w.geography?.placeId)(farm, 'farm').shift[0] + .12) < 1e-6, 'with a house behind it there is little room to give');
});
