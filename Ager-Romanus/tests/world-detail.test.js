import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { furnishYard } from '../src/city-art.js';
import { marketWare, vessel } from '../src/market-ware.js';
import { mannersOf, JARS } from '../src/local-life.js';
import { bakeStaticBatches, buildLandscape } from '../src/scene-architecture.js';
import { Batches, createGeometries } from '../src/scene-materials.js';
import { raiseCounter, stockExchange, STALL_FLOOR } from '../src/scene-exchange.js';
import { pavedStreets, placementHint, terrainHeights } from '../src/scene-model.js';
import { waterTraffic } from '../src/town-journeys.js';
import { forumApron } from '../src/town-fabric.js';
import { startCampaign } from '../src/new-campaign.js';

test('handled amphorae, cover tiles and samples have finite indexed geometry at both budgets', () => {
  for (const fine of [false, true]) {
    const kit = marketWare(fine);
    kit.water = vessel('water', fine);
    kit.storage = vessel('storage', fine);
    for (const [key, g] of Object.entries(kit)) {
      for (const a of Object.values(g.attributes)) {
        assert.ok(a.array.every(Number.isFinite), key);
        assert.equal(a.count, g.attributes.position.count, key);
      }
      assert.ok(g.index.array.every(i => i < g.attributes.position.count), key);
      g.computeBoundingBox();
      const {min, max} = g.boundingBox;
      if (key.startsWith('trade-') || key === 'water') {
        const profile = JARS[key.replace('trade-', '')];
        const bodyPoints = (profile.length + 3) * (fine ? 29 : 13);
        assert.ok(g.attributes.position.count > bodyPoints, 'handles are part of the instance');
        assert.equal(min.y, 0);
        assert.equal(max.y, 1);
      }
      if (key === 'imbrex') assert.ok(min.y > -1e-5 && max.y > .98, 'the arch faces upward');
      g.dispose();
    }
  }
});

test('later Corinth has imported wares, with separate domestic and cargo forms', () => {
  const jars = startYearBCE => mannersOf({geography: {placeId: 'corinth'}, startYearBCE}).jars;
  assert.ok(jars(240).includes('corinthian'));
  assert.deepEqual(jars(44), ['dressel', 'rhodian', 'storage', 'water']);
});

test('yard vessels rest on masonry reaching below the ground, including Corinth parcel 4175', () => {
  for (const detailed of [false, true]) for (const role of ['housing', 'workshop']) {
    const entries = [];
    furnishYard((shape, material, x, y, z, width, height) => {
      entries.push({shape, material, x, y, z, width, height});
    }, {id: 4175}, role, 47.5, 0, 43.5, true, detailed);
    const jars = entries.filter(e => ['jar', 'fieldJar', 'pot'].includes(e.shape));
    assert.equal(jars.length, detailed ? (role === 'housing' ? 3 : 5) : 1);
    for (const pot of jars) {
      if (role === 'housing') {
        const reach = Math.abs(pot.z - 43.5), radius = .09 * pot.width;
        assert.ok(reach - radius > .365 && reach + radius <= .5, 'clear of both the house and the next parcel');
      }
      assert.ok(entries.some(s => s.material === 'stone' && s.x === pot.x && s.z === pot.z &&
        s.y - s.height / 2 < 0 && Math.abs(s.y + s.height / 2 - pot.y) < 1e-6));
    }
  }
});

test('a market board supports the rotating stock and retains stripe tints after software baking', () => {
  const site = {x: 0, z: 0, turn: 0, slot: 0, culture: 'hellenic', cargo: ['dressel', 'rhodian'], cloth: ['#ffffff', '#6188ad']};
  const things = [], w = startCampaign('corinth-44');
  stockExchange(new Map([[1, site]]), w, () => ({}), () => {}, (_, shape, m, x, y, z) => {
    const p = {shape, y}; things.push(p); return p;
  });
  const geo = createGeometries('economy'), mat = new THREE.ShaderMaterial({uniforms: {effect: {value: 0}}});
  const batches = new Batches(geo, new Proxy({}, {get: () => mat}));
  raiseCounter(batches, site, STALL_FLOOR, true);
  const plank = batches.entries.get('box/wood').find(o => Math.abs(o.matrix.elements[0] - .584) < 1e-6);
  const surface = plank.matrix.elements[13] + plank.matrix.elements[5] / 2;
  for (const [shape, count] of Object.entries({'trade-dressel': 3, 'trade-rhodian': 2, tegula: 6, sack: 5})) {
    const samples = things.filter(p => p.shape === shape);
    assert.equal(samples.length, count);
    assert.ok(samples.every(p => Math.abs(p.y - surface) < 1e-6));
  }
  assert.equal(things.filter(p => p.shape === 'catch').length, 10);
  const group = new THREE.Group();
  batches.build(group);
  const owned = bakeStaticBatches(group), cloth = group.children.find(m => m.name === 'stallCloth/linen');
  const tint = cloth.geometry.attributes.color;
  assert.ok(cloth.material.vertexColors);
  assert.equal(tint.getX(0), 1);
  assert.ok(tint.getX(geo.stallCloth.attributes.position.count) < .3);
  for (const m of owned) m.dispose();
  for (const mesh of group.children) mesh.geometry.dispose();
  mat.dispose();
  for (const g of Object.values(geo)) g.dispose();
});

function waterfront() {
  const width = 8, height = 3, works = ['landing', 'harbor', 'fishery', 'shipyard'];
  const tiles = Array.from({length: width * height}, (_, id) => {
    const x = id % width, y = Math.floor(id / width), type = y === 1 && x % 2 ? works[(x - 1) / 2] : null;
    return {id, x, y, owner: 'public', terrain: y === 2 ? 'water' : 'grass', building: type && {type, condition: 100, progress: 100}};
  });
  return {day: 0, map: {width, height, tiles}};
}

test('all four waterfront models have complete geometries, and a placement hint cannot wrap a row', () => {
  const world = waterfront(), {map} = world;
  const geo = createGeometries('economy'), mat = new THREE.MeshBasicMaterial();
  const landscape = buildLandscape(world, null, terrainHeights(map), geo, new Proxy({}, {get: () => mat}), 'economy');
  const made = landscape.group.children;
  assert.ok(made.some(m => m.name === 'catch/iron' && m.count === 7));
  assert.ok(made.some(m => m.name.startsWith('trade-')));
  for (const m of made) if (m.isInstancedMesh) assert.ok(m.instanceMatrix.array.every(Number.isFinite), m.name);
  landscape.dispose(); mat.dispose();
  for (const g of Object.values(geo)) g.dispose();
  assert.equal(placementHint(map.tiles[8], 'harbor', map), 'eligible');
  map.tiles[16].terrain = 'grass'; map.tiles[7].terrain = 'water';
  for (const type of ['fishery', 'shipyard', 'landing', 'harbor'])
    assert.equal(placementHint(map.tiles[8], type, map), 'blocked');
});

test('a working quay gets a parallel berth, respecting actor limits and shared water', () => {
  const w = startCampaign('corinth-44'), base = waterfront();
  // Confine the water to the interior so this fixture has no cargo leg.
  for (const t of base.map.tiles) if (t.x === 0 || t.x === 7) t.terrain = 'grass';
  base.map.height++;
  base.map.tiles.push(...Array.from({length: 8}, (_, x) => ({id: x+24, x, y: 3, terrain: 'grass'})));
  w.map = base.map;
  const boats = waterTraffic(w);
  assert.equal(boats.length, 3);
  assert.equal(waterTraffic(w, null, 1).length, 1);
  for (const b of boats.filter(b => b.kind === 'moored')) {
    const q = w.map.tiles[b.facts.tile];
    assert.ok(Math.abs((b.x-q.x-.5)*Math.sin(b.heading) + (b.z-q.y-.5)*Math.cos(b.heading)) < 1e-7);
  }
  w.map.tiles[25].building = {type:'landing', progress:100, condition:100};
  assert.equal(waterTraffic(w).length, 3);
});

test('new streets begin in gravel, and the assembly has a three by two court', () => {
  assert.equal(pavedStreets({startYearBCE: 194, day: 0}), false);
  assert.equal(pavedStreets({startYearBCE: 44, geography: {placeId:'carthage'}, day: 0}), false);
  assert.equal(pavedStreets({startYearBCE: 44, geography: {placeId:'carthage'}, day: 3600}), true);
  assert.equal(pavedStreets({startYearBCE: 45, geography: {placeId:'sinope'}}), true);
  const {map} = startCampaign('corinth-44'), f = map.tiles.find(t => t.building?.type === 'forum');
  const front = map.tiles.filter(forumApron(map, f));
  assert.equal(front.length, 6);
  assert.ok(!front.includes(f));
});
