import test from 'node:test';
import assert from 'node:assert/strict';
import { distances, shapeLand } from '../src/landform.js';
import { namesOf } from '../src/land-names.js';
import { outerRoads } from '../src/country-land.js';
import { snowLine } from '../src/scene-model.js';
import { latitudeOf } from '../src/scene-scale.js';
import { scenarios, startCampaign } from '../tools/start-campaign.mjs';

test('distances are exact and agree with looking at every cell', () => {
  const W = 23, H = 17, is = i => (i * 7919) % 41 === 0, got = distances(W, H, is), seeds = [...Array(W * H).keys()].filter(is);
  for (let i = 0; i < W * H; i++) { const want = Math.min(...seeds.map(s => Math.hypot(s % W - i % W, Math.floor(s / W) - Math.floor(i / W)))); assert.ok(Math.abs(got[i] - want) < 1e-9, `cell ${i}`); }
});

const worlds = scenarios.map(id => startCampaign(id, { seed: 240 }));
test('in every town water lies low, land stands above it, streets can be walked, and the map passes into the country without a step', () => {
  for (const w of worlds) {
    const id = w.options.scenario, before = JSON.stringify(w.map), land = shapeLand(w), { width: W, height: H, tiles } = w.map, w1 = W + 1; assert.equal(land.heights.length, w1 * (H + 1)); assert.ok(land.heights.every(Number.isFinite), id);
    assert.equal(JSON.stringify(w.map), before, 'the land is only looked at');
    for (const t of tiles) { const c = [0, 1, w1, w1 + 1].map(k => land.heights[t.y * w1 + t.x + k]); if (t.terrain === 'water') assert.ok(Math.min(...c) < .05, `${id}: water at ${t.x},${t.y} stands at ${Math.min(...c)}`); if (t.road && t.terrain !== 'water') assert.ok(Math.max(...c) - Math.min(...c) < .66, `${id}: a street as steep as a wall at ${t.x},${t.y}`); }
    // Two points a hair apart on either side of the edge.
    for (let u = 1; u < W; u += 5) for (const [a, b] of [[[u, .001], [u, -.001]], [[u, H - .001], [u, H + .001]], [[.001, u], [-.001, u]], [[W - .001, u], [W + .001, u]]]) assert.ok(Math.abs(land.at(...a) - land.at(...b)) < .4, `${id}: a step at the edge, ${a}`);
    for (let k = 0; k < 400; k++) { const a = k * 2.4, r = 50 + k * 2.6; assert.ok(Number.isFinite(land.at(48 + Math.cos(a) * r, 48 + Math.sin(a) * r)), id); }
  }
});
test('the land does not move when a house is built, and is kept', () => {
  const w = startCampaign('cosa-218', { seed: 240 }), land = shapeLand(w), free = w.map.tiles.find(t => t.terrain === 'grass' && !t.road && !t.building); free.building = { type: 'housing', progress: 100, level: 1, condition: 100 };
  assert.equal(shapeLand(w), land);
});
test('real mountains, seas and neighbours lie where they lie', () => {
  const w = startCampaign('cosa-218', { seed: 240 }), land = shapeLand(w), names = new Map(namesOf(w, land).map(n => [n.name, n])), { x, z } = land.centre;
  const argentario = names.get('Mons Argentarius'), vulci = names.get('Vulci'), rome = names.get('Roma'), sea = names.get('Mare Tyrrhenum');
  assert.ok(argentario.x < x - 60 && Math.abs(argentario.z - z) < 90, 'Monte Argentario stands to the west'); assert.ok(land.at(argentario.x, argentario.z) > 5, 'and is a mountain');
  assert.ok(vulci.x > x + 100, 'Vulci is to the east'); assert.ok(rome.x > x && rome.z > z, 'Rome is to the south-east'); assert.match(rome.note, /^7\d miles to the south-east$/); assert.ok(land.at(sea.x, sea.z) < 0, 'the sea is water');
  const corinth = startCampaign('corinth-44', { seed: 240 }), isthmus = shapeLand(corinth); assert.ok(isthmus.at(isthmus.centre.x - 20, isthmus.centre.z - 95) < 0, 'the gulf lies north of Corinth'); assert.ok(isthmus.at(isthmus.centre.x + 130, isthmus.centre.z + 10) < 0, 'the Saronic gulf to the east');
});
test('roads leave the map by its own streets and keep out of the sea', () => {
  for (const w of worlds.slice(0, 8)) { const land = shapeLand(w); for (const line of outerRoads(w, land)) for (const [x, z] of line.slice(1)) assert.ok(land.at(x, z) >= .03, w.options.scenario); }
});
test('the snow comes down as far as it does in the Alps and the Apennines, and no town opens green in a white country', () => {
  assert.ok(Math.abs(snowLine(46.5, 0) - 793) < 40, 'the middle of the Alpine winters'); assert.ok(snowLine(42, 90) > 2850, 'off the Apennines by June');
  for (let day = 0; day < 360; day++) assert.ok(snowLine(42, day) >= 1150, `day ${day}`);
  for (const w of worlds) {
    const land = shapeLand(w), { x: cx, z: cz } = land.centre, { width: W, height: H } = w.map, beside = [];
    for (let k = 0; k < 600; k++) { const a = k * 2.4, c = Math.cos(a), s = Math.sin(a), r = Math.min(W / 2 / Math.abs(c), H / 2 / Math.abs(s)) + 1 + k % 24, x = W / 2 + c * r, z = H / 2 + s * r, h = land.at(x, z); if (h > .05) beside.push(land.level + h * land.scale / 1.75 * (1 + ((x - cx) ** 2 + (z - cz) ** 2) / 108900)); }
    const middle = beside.sort((a, b) => a - b)[beside.length >> 1], line = snowLine(latitudeOf(w), w.day); assert.ok(middle < line - 150, `${w.options.scenario}: the land beside the map lies at ${Math.round(middle)} m, the snow at ${Math.round(line)} m`);
  }
});
