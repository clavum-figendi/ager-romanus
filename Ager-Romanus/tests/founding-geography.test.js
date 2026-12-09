import test from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../src/sim.js';
import { CHARTERS, auspicesFavourable } from '../src/founding.js';
import { ruralGeography, METRES_PER_PX } from '../src/hinterland-geo.js';
import { ancientWater, marshAt, ANCIENT_SEA } from '../src/ancient-coast.js';
import { hinterlandModel, localFreight } from '../src/hinterland-model.js';
import { expandedContent } from '../src/expansion.js';
import { frontierContent } from '../src/frontier-cities.js';
import { bundledContent } from '../src/bundled-content.js';

const catalogue = expandedContent(frontierContent(bundledContent()));
const towns = { rules: 'living', contractRevision: 'contracts-v1', settlementRevision: 'settlement-v4', content: catalogue };
const found = (seed, founding) => sim.createWorld(seed, { ...towns, scenario: 'generated-colony', founding });

test('the founding charter, survey and auspices shape the new colony and survive save and replay', () => {
  const citizen = found(251, { charter: 'citizen', rite: 'terrain', auspices: 'proceed' }), latin = found(251, { charter: 'latin', rite: 'cardinal', auspices: 'wait' }), plain = sim.createWorld(251, { ...towns, scenario: 'generated-colony' });
  assert.deepEqual(citizen.cohorts.map(c => c.count), CHARTERS.citizen.counts);
  assert.deepEqual(latin.cohorts.map(c => c.count), CHARTERS.latin.counts);
  assert.equal(citizen.population, 480);
  assert.ok(citizen.estates.every(e => e.area <= CHARTERS.citizen.largeLot) && latin.estates.some(e => e.area === 20));
  assert.ok(latin.estates.filter(e => e.owner === 3).length > citizen.estates.filter(e => e.owner === 3).length, 'Latin colonies have more richer colonists');
  const support = (w, id) => w.factions.find(f => f.id === id).support;
  assert.ok(support(citizen, 'people') > support(plain, 'people') && support(latin, 'landowners') > support(plain, 'landowners'));
  assert.equal(latin.grain, plain.grain - 300, 'waiting for the auspices eats into the stores');
  assert.equal(support(citizen, 'priests') - support(plain, 'priests'), auspicesFavourable(citizen) ? 2 : -8);
  assert.ok(citizen.estates.every((e, i) => e.soil === Math.min(100, plain.estates[i].soil + 4)), 'a grid that follows the land drains better');
  assert.deepEqual(citizen.options.founding, { charter: 'citizen', rite: 'terrain', auspices: 'proceed' });
  for (const w of [citizen, latin]) { sim.advance(w, 120); assert.equal(sim.stateHash(sim.loadWorld(sim.saveWorld(w))), sim.stateHash(w)); assert.equal(sim.stateHash(sim.playReplay(sim.exportReplay(w))), sim.stateHash(w)); }
  for (const bad of [{ charter: 'greek', rite: 'terrain', auspices: 'proceed' }, { charter: 'latin', rite: 'terrain' }, 'latin']) assert.throws(() => found(5, bad), /Unknown founding/);
  assert.throws(() => sim.createWorld(5, { ...towns, scenario: 'cosa-218', founding: { charter: 'latin', rite: 'terrain', auspices: 'proceed' } }), /Only a new foundation/);
});

test('the countryside is georeferenced: allotments on dry land, Ostia by the ancient shore, Agyrium irregular', () => {
  assert.ok(ancientWater(12.25, 41.77), 'Portus lay in the sea c. 200 BCE');
  assert.ok(!ancientWater(12.30, 41.75), 'Ostia itself stood on land');
  assert.equal(marshAt(13.05, 41.40)?.name, 'Paludes Pomptinae');
  assert.ok(ANCIENT_SEA[0].shore.every(([lon], i, a) => !i || lon >= a[i - 1][0]), 'the reconstructed shore runs north-west to south-east');
  for (const scenario of ['colony', 'cosa-218', 'fregellae-209', 'sicily-agyrium']) {
    const w = sim.createWorld(5, { ...towns, scenario }), geo = ruralGeography(w), model = hinterlandModel(w);
    assert.equal(geo.cells.length, w.estates.length, scenario);
    for (const e of model.estates) { const [lon, lat] = geo.unproject(e.x, e.y); assert.ok(geo.onLand(lon, lat) && !marshAt(lon, lat), `${scenario} estate ${e.id} on dry land`); }
    assert.ok(model.estates.every(e => Math.hypot(e.x - geo.town.x, e.y - geo.town.y) > geo.cell), 'the town keeps its own ground');
    assert.ok(Math.abs((geo.bounds[3] - geo.bounds[1]) * 111320 / 1360 - METRES_PER_PX) < .01);
    for (const h of model.hamlets) { const members = model.estates.filter(e => e.hamlet === h.id); assert.ok(members.every(e => Math.hypot(e.x - h.x, e.y - h.y) < geo.cell * 4), `${scenario} hamlet ${h.name} lies among its fields`); }
    assert.ok(localFreight(model, w.day).every(c => Number.isFinite(c.x)));
  }
  assert.equal(ruralGeography(found(5, { charter: 'latin', rite: 'terrain', auspices: 'proceed' })), null, 'the fictional foundation keeps the authored countryside');
});
