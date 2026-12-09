import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, advance, command, validateCommand, validateWorld, stateHash, saveWorld, loadWorld, exportReplay, playReplay } from '../src/sim.js';
import { bundledContent } from '../src/bundled-content.js';
import { frontierContent } from '../src/frontier-cities.js';
import { expandedContent, WORKS } from '../src/expansion.js';
import { worksCount, closureDays, levyShareBp, harborCapacityBp, securityBonusBp, monthlyWorks } from '../src/maritime.js';
import { farmTrack, hinterlandModel } from '../src/hinterland-model.js';
import { placeForWorld } from '../src/atlas-data.js';
import { getBuildings } from '../src/content.js';

const content = expandedContent(frontierContent(bundledContent()));
const living = { rules: 'living', contractRevision: 'contracts-v1' };
const make = (scenario, extra = {}) => createWorld(240, { content, scenario, ...extra });
const roleOf = w => k => getBuildings(w)[k]?.role;

test('expanded catalogue: large frontier maps and works, released content untouched', () => {
  for (const id of ['cosa-218', 'fregellae-209', 'sicily-agyrium']) assert.equal(content.scenarios[id].initial.mapSize, 64);
  for (const id of Object.keys(WORKS)) assert.ok(content.buildings[id].placeable);
  assert.equal(bundledContent().buildings.harbor, undefined);
  assert.equal(frontierContent(bundledContent()).scenarios['cosa-218'].initial.mapSize, undefined);
  assert.equal(expandedContent(content), content);
});

test('each authored map has its town, twenty estates and survives save and replay', () => {
  for (const [id, place] of [['cosa-218', 'cosa'], ['fregellae-209', 'fregellae'], ['sicily-agyrium', 'agyrium']]) {
    const w = make(id, living);
    assert.equal(w.map.width, 64); assert.equal(placeForWorld(w).id, place);
    assert.equal(w.map.tiles.filter(t => t.estateId !== undefined).length, 20);
    assert.ok(w.map.tiles.filter(t => t.building?.type === 'housing').length >= 40, 'houses line the street fronts of every block');
    assert.equal(w.map.tiles.filter(t => t.building?.type === 'smithy').length, 1, 'the smiths keep a forge behind the fronts');
    assert.ok(w.map.tiles.some(t => t.building?.type === 'forum'));
    advance(w, 45); validateWorld(w);
    const h = stateHash(w); assert.equal(stateHash(loadWorld(saveWorld(w))), h); assert.equal(stateHash(playReplay(exportReplay(w))), h);
  }
  assert.ok(make('cosa-218').map.tiles.some(t => t.building?.type === 'landing'));
});

test('waterfront works need water; military works stand anywhere public', () => {
  const w = make('cosa-218'), sites = b => w.map.tiles.filter(t => validateCommand(w, { type: 'build', building: b, tile: t.id }).ok);
  for (const b of ['harbor', 'shipyard', 'fishery']) {
    const ok = sites(b); assert.ok(ok.length > 0);
    assert.ok(ok.every(t => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => w.map.tiles[(t.y + dy) * 64 + t.x + dx]?.terrain === 'water')));
  }
  assert.ok(sites('tower').length > sites('harbor').length);
});

test('works effects: quays, shipyards, salting works, towers and drill grounds', () => {
  const n = { harbor: 1, shipyard: 1, fishery: 2, tower: 3, barracks: 1, landing: 0 };
  assert.equal(harborCapacityBp(n), 13000); assert.equal(harborCapacityBp({ ...n, harbor: 5 }), 16000);
  assert.equal(securityBonusBp({ ...n, tower: 9 }), 1800); assert.equal(levyShareBp(n), 8000);
  assert.equal(closureDays(60, { tower: 1 }), 45); assert.equal(closureDays(60, { tower: 4 }), 30);
  const w = make('cosa-218'), water = w.map.tiles.find(t => validateCommand(w, { type: 'build', building: 'shipyard', tile: t.id }).ok);
  water.building = { type: 'shipyard', progress: 100, level: 1, condition: 100 };
  const fish = w.map.tiles.find(t => validateCommand(w, { type: 'build', building: 'fishery', tile: t.id }).ok);
  fish.building = { type: 'fishery', progress: 100, level: 1, condition: 100 };
  assert.deepEqual(worksCount(w, roleOf(w)), { harbor: 0, shipyard: 1, fishery: 1, tower: 0, barracks: 0, landing: 1 });
  for (const r of w.routes) if (r.type !== 'road') r.condition = 50;
  const timber = w.timber, coins = w.treasury, result = monthlyWorks(w, worksCount(w, roleOf(w)));
  assert.equal(w.timber, timber - 6); assert.equal(w.treasury, coins + 24); assert.ok(result.repaired > 0);
  assert.ok(w.routes.filter(r => r.type !== 'road').every(r => r.condition === 60));
});

test('a farm track joins a cut-off estate to the town streets', () => {
  const w = make('cosa-218', living), cut = hinterlandModel(w).estates.find(e => !e.connected && farmTrack(w, e.id));
  assert.ok(cut, 'some estate starts without road access');
  const path = farmTrack(w, cut.id);
  for (const tile of path) { const r = command(w, { type: 'build', building: 'road', tile }); assert.equal(r.ok, true, r.message); }
  advance(w, 30);
  assert.equal(farmTrack(w, cut.id), null);
  assert.ok(hinterlandModel(w).estates.find(e => e.id === cut.id).connected);
});

test('multiplayer can host the expanded catalogue that new campaigns use', async () => {
  const { parseServerArgs, loadServerCampaign } = await import('../src/server.js');
  const { networkPanel } = await import('../src/network-client.js'); globalThis.location ??= { protocol: 'http:' };
  const w = make('cosa-218', { rules: 'living' }), html = networkPanel({ view: null, saved: () => null }, undefined, { world: w, expanded: true });
  assert.match(html, /node server\.mjs --expanded --rules living --scenario cosa-218/);
  const campaign = await loadServerCampaign(parseServerArgs(['--expanded', '--rules', 'living', '--scenario', 'cosa-218', '--slots', '2']));
  assert.equal(campaign.compatibility().contentHash, content.hash);
});
