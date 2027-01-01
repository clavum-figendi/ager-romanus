import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../src/new-campaign.js';
import { command, advance, getBuildings } from '../src/sim.js';
import { ROME, arrived, journeyTo } from '../src/visit.js';
import { destinationWorld, playableAt, visitDestination } from '../src/visit-destination.js';
import { visitRoad } from '../src/visit-road.js';
import { buildingAge, townYears } from '../src/scene-model.js';
import { squareOf } from '../src/civic-place.js';
import { exchangePlan } from '../src/scene-exchange.js';
import { fencesOf, gardensOf } from '../src/town-fabric.js';
import { walkGround } from '../src/walk-path.js';

test('a dated survey never anticipates a foundation, reinforcement or refoundation', () => {
  assert.equal(playableAt('Copia', 194), null);
  assert.equal(playableAt('Copia', 132).opening, 193);
  assert.equal(playableAt('Copia', 72).era, 1);
  assert.equal(playableAt('Tarraco', 218, 209), null);
  assert.equal(playableAt('Tarraco', 218, 210).era, 0);
  assert.equal(playableAt('Tarraco', 123).era, 1);
  assert.equal(playableAt('Alba Fucens', 91).era, 3);
  assert.equal(playableAt('Agyrium', 73).scenario, 'sicily-agyrium');
  assert.equal(playableAt('Ostia', 240).scenario, 'colony');
  assert.equal(playableAt('Ostia', 218).scenario, 'wartime-218');
  for (const name of ['Rome', 'Roma', 'Portus Cosanus', 'Head of the Adriatic']) assert.equal(playableAt(name, 70), null);
  assert.equal(playableAt('Fregellae', 125), null);
  assert.equal(playableAt('Cosa', 69), null);
  assert.equal(playableAt('Carthage', 200), null);
  assert.equal(playableAt('Carthage', 122).era, 0);
  assert.equal(playableAt('Carthage', 121), null);
  assert.equal(playableAt('Carthage', 45), null);
  assert.equal(playableAt('Carthago', 44).era, 1);
  assert.equal(playableAt('Carthage', 20), null);
});

// Check every stride against real gates, quay buildings, traders and fences.
function approach(world, target, inbound) {
  const { map } = world, definitions = getBuildings(world);
  const forum = map.tiles.find(t => t.building?.type === 'forum');
  const fences = [...fencesOf(gardensOf(world, definitions)), ...exchangePlan(world, forum).values()];
  const ground = walkGround(map, definitions, { world, fences });
  const route = visitRoad(world, target, { ground, definitions, inbound });
  assert.ok(route, world.options.scenario);
  assert.ok(Number.isFinite(route.spawn.heading));
  assert.deepEqual(route.points[0], [route.spawn.x, route.spawn.z]);
  assert.deepEqual(route.points.at(-1), [route.end.x, route.end.z]);
  let x = route.spawn.x, z = route.spawn.z;
  for (const [u, v] of route.points) {
    assert.ok(!ground.blocked(u, v));
    const n = Math.ceil(Math.hypot(u - x, v - z) / .15), dx = (u - x) / n, dz = (v - z) / n;
    for (let i = 0; i < n; i++) [x, z] = ground.step(x, z, dx, dz);
    assert.ok(Math.hypot(u - x, v - z) < 1e-6, 'walker reached ' + [u, v]);
  }
  const outside = inbound ? route.spawn : route.end, inside = inbound ? route.end : route.spawn;
  const near = (p, t) => Math.hypot(p.x - t.x - .5, p.z - t.y - .5) < 1.6;
  assert.ok(near(inside, forum));
  if (target.mode === 'sea') assert.ok(map.tiles.some(t => t.building?.type === 'landing' && near(outside, t)));
  return outside;
}

test('Muranum to Copia follows the eastward valley and joins the western approach to the square', () => {
  const w = startCampaign('muranum-132');
  assert.equal(visitDestination(w), null);
  assert.equal(visitDestination(w, ROME), null);
  assert.equal(visitDestination(w, 0), null);
  const days = journeyTo(w, 1).days;
  assert.ok(command(w, { type: 'visit.go', to: 'place:copia' }).ok);
  const leaving = visitDestination(w);
  assert.equal(leaving.mode, 'road');
  assert.equal(leaving.origin.name, 'Muranum');
  assert.ok(approach(w, leaving, false).x > w.map.width - 1);
  advance(w, days);
  assert.equal(arrived(w).to, 1);
  const held = JSON.stringify(w), target = visitDestination(w), view = destinationWorld(w);
  assert.equal(view.options.scenario, 'copia-193');
  assert.equal(view.day, 61 * 360 + w.day);
  assert.equal(view.constitution.phase, 'settled');
  assert.equal(squareOf(view), 'shops');
  assert.ok(approach(view, target, true).x < 1);
  assert.notEqual(w.map, view.map);
  assert.equal(JSON.stringify(w), held);
  for (const r of w.routes) if (r.from === 1) r.open = false;
  assert.equal(visitDestination(w).name, 'Copia', 'later closure cannot cancel the arrival');
  w.peers.visit = null;
  assert.equal(visitDestination(w, 1), null);
});

test('Palma and Tarraco are neighbors by ship, and both paths end at their own landing', () => {
  const w = startCampaign('palma-123'), target = visitDestination(w, 2);
  assert.equal(target.mode, 'sea');
  assert.equal(target.opening, 197);
  const view = destinationWorld(w, target);
  assert.equal(view.constitution.phase, 'province');
  assert.equal(view.day % 360, w.day % 360);
  assert.equal(squareOf(view), 'landing');
  approach(w, target, false);
  approach(view, target, true);
});

test('the Carthage port has its own new foundation in 44 and cannot be its own host', () => {
  const w = startCampaign('corinth-44'), target = visitDestination(w, 5);
  assert.equal(target.name, 'Carthage');
  assert.equal(target.mode, 'sea');
  const view = destinationWorld(w, target);
  assert.equal(view.startYearBCE, 44);
  assert.equal(townYears(view), 0);
  assert.equal(buildingAge(view, view.map.tiles.find(t => t.building?.type === 'forum')), 0);
  assert.equal(visitDestination(view, 5), null);
  approach(w, target, false);
  approach(view, target, true);
});
