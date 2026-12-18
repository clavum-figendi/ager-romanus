import test from 'node:test';
import assert from 'node:assert/strict';
import {lampSites,createLamps} from '../src/scene-lamps.js';
import {terrainHeights} from '../src/scene-model.js';
import {createWorld} from '../src/sim.js';

test('lamps stand at houses and sanctuaries, never in the street or the fields', () => {
  const w = createWorld(240), heights = terrainHeights(w.map), defs = w.content.buildings, sites = lampSites(w, defs, heights);
  const houses = w.map.tiles.filter(t => t.building?.type === 'housing').length;
  assert.ok(sites.length > houses * .4 && sites.length < houses * 3, `${sites.length} lamps for ${houses} houses`);
  for (const s of sites) {
    const t = w.map.tiles[Math.floor(s.z) * w.map.width + Math.floor(s.x)];
    assert.ok(t.building && t.building.type !== 'road' && t.building.progress === 100, 'a lamp belongs to a finished building');
    assert.ok(s.reach > .3 && s.reach < 1.4 && s.phase >= 0 && s.phase < 1 && s.color.length === 3);
  }
  assert.deepEqual(lampSites(w, defs, heights), sites, 'the same town lights the same lamps');
  assert.deepEqual(lampSites(null, defs, heights), []);
  // An unfinished house is dark.
  const site = w.map.tiles.find(t => t.building?.type === 'housing'); site.building.progress = 40;
  assert.ok(lampSites(w, defs, heights).length <= sites.length);
});
test('the lamp pass builds three quads a lamp and starts dark', () => {
  const lamps = createLamps([{ x: 1, y: 0, z: 1, color: [1, .6, .3], reach: .7, phase: .2 }, { x: 4, y: 0, z: 2, color: [1, .4, .1], reach: .9, phase: .7 }]);
  const g = lamps.scene.children[0].geometry;
  assert.equal(lamps.count, 2); assert.equal(g.index.count, 2 * 3 * 6); assert.equal(g.attributes.center.count, 2 * 3 * 4);
  assert.equal(lamps.uniforms.strength.value, 0);
  assert.equal(createLamps([]).count, 0);
  lamps.dispose();
});
