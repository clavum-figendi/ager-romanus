import test from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../src/sim.js';
import { expandedContent } from '../src/expansion.js';
import { frontierContent } from '../src/frontier-cities.js';
import { bundledContent } from '../src/bundled-content.js';
import { enlargedContent } from '../src/enlarged-content.js';
import { militaryPicture } from '../src/military-picture.js';

const content = enlargedContent(expandedContent(frontierContent(bundledContent())));
const RULES = { rules: 'living', contractRevision: 'contracts-v1', chronicleRevision: 'local-v1', populationRevision: 'legal-populations-v1', governanceRevision: 'republican-governance-v1', settlementRevision: 'settlement-v6' };
const town = scenario => sim.createWorld(11, { scenario, content, ...RULES });
const picture = (w, last) => militaryPicture(w, w.content.buildings, last);
const threat = (w, kind, from, left, prepared = 'none') => { w.settlement.world.threats = [{ id: 0, kind, from, strength: 40, arrives: w.day + left, prepared, target: kind === 'pirates' ? 'coast' : 'town', site: 0, sally: 0 }]; };
const inside = (w, p) => p.x >= 0 && p.z >= 0 && p.x <= w.map.width && p.z <= w.map.height;

test('a quiet town shows only the sentries its posts and garrison call for', () => {
  const w = town('alba-fucens-303'), quiet = picture(w);
  assert.equal(quiet.band, null); assert.equal(quiet.aftermath, null); assert.equal(quiet.drill, null); assert.equal(quiet.column, false);
  w.settlement.realm.garrison = 64;
  const armed = picture(w);
  assert.ok(armed.guards.length >= 4 && armed.guards.length <= 16);
  assert.notEqual(armed.key, quiet.key);
  w.settlement.realm.tumultusUntil = w.day + 30;
  assert.ok(picture(w).drill);
});

test('a war band camps at the edge, marches on the town and is met outside it', () => {
  const w = town('alba-fucens-303'); w.settlement.realm.garrison = 40;
  threat(w, 'raiders', 0, 40); const camp = picture(w);
  assert.equal(camp.band.phase, 'camp'); assert.equal(camp.band.progress, 0); assert.equal(camp.band.defenders, 0);
  assert.ok(inside(w, camp.band.from) && inside(w, camp.band.to) && inside(w, camp.band.meet));
  assert.ok(Math.min(camp.band.from.x, camp.band.from.z, w.map.width - camp.band.from.x, w.map.height - camp.band.from.z) < 2, 'the camp lies on the map edge');
  threat(w, 'raiders', 0, 12); const march = picture(w);
  assert.equal(march.band.phase, 'march'); assert.ok(march.band.progress > 0 && march.band.progress < 1);
  assert.equal(march.key, picture(w).key, 'the picture is a pure function of the record');
  threat(w, 'raiders', 0, 2); const fight = picture(w);
  assert.equal(fight.band.phase, 'fight'); assert.ok(fight.band.defenders >= 4 && fight.band.count >= 8);
  assert.notEqual(fight.key, march.key);
  threat(w, 'raiders', 0, 2, 'tribute');
  assert.equal(picture(w).band.phase, 'parley');
});

test('pirates come by water and the outcome stays on the ground for some days', () => {
  const w = town('puteoli-194'); threat(w, 'pirates', 'sea', 2);
  const before = picture(w);
  assert.equal(before.band.sea, true);
  assert.equal(w.map.tiles[Math.floor(before.band.from.z) * w.map.width + Math.floor(before.band.from.x)].terrain, 'water');
  const a = town('alba-fucens-303'); threat(a, 'raiders', 0, 1); const met = picture(a);
  a.settlement.world.threats = []; a.events.unshift({ id: a.nextEvent++, day: a.day, category: 'region', severity: 'urgent', title: 'War bands burn the farms', text: '' });
  const after = picture(a, met);
  assert.equal(after.aftermath.outcome, 'plundered'); assert.deepEqual(after.aftermath.to, met.band.to);
  assert.ok(after.aftermath.burning.length > 0 && after.aftermath.burning.every(id => ['farm', 'pasture'].includes(a.content.buildings[a.map.tiles[id].building.type].visual ?? a.map.tiles[id].building.type)));
  a.events[0].title = 'Raiders driven off';
  assert.equal(picture(a, met).aftermath.outcome, 'repelled'); assert.deepEqual(picture(a, met).aftermath.burning, []);
  a.day += 6;
  assert.equal(picture(a, met).aftermath, null);
});
