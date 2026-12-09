import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld} from '../src/sim.js';
import {expandedContent} from '../src/expansion.js';
import {frontierContent} from '../src/frontier-cities.js';
import {bundledContent} from '../src/bundled-content.js';
import {enlargedContent} from '../src/enlarged-content.js';
import {PLATES,plateFor} from '../src/plates.js';
import {CITY_MEDIA} from '../src/city-media.js';
import {cardArtURL} from '../src/city-sprites.js';
import {TOWNS} from '../src/towns.js';

test('every work has a painted plate, and the supplied card pictures, seals and stone are packed', () => {
  const {buildings} = createWorld(3, {scenario: 'cosa-218', content: enlargedContent(expandedContent(frontierContent(bundledContent()))), rules: 'living', contractRevision: 'contracts-v1', settlementRevision: 'settlement-v6'}).content;
  for (const [type, def] of Object.entries(buildings)) assert.ok(plateFor(type, def), `plate for ${type}`);
  for (const key of ['amphitheatre', 'fountain', 'arch', 'ludus', 'stabulum', 'bridge', 'aqueduct', 'porticus', 'foundry', 'dyeworks', 'capitolium']) assert.match(PLATES[key], /^data:image\/webp/);
  for (const type of ['saltworks', 'pottery', 'winepress', 'oilpress', 'tavern', 'stabulum', 'macellum', 'arch', 'capitolium', 'baths', 'porticus']) { assert.ok(buildings[type], type); assert.ok(cardArtURL(type), type); }
  assert.equal(cardArtURL('forum'), null);
  for (const seal of ['wheat', 'amphorae', 'dolphin', 'wreath', 'bull', 'eagle', 'horse', 'bee', 'star']) assert.ok(CITY_MEDIA['seal-' + seal], seal);
  assert.ok(CITY_MEDIA['inscription-stone']);
  for (const scene of ['office', 'oilpress', 'winepress', 'pottery', 'saltworks', 'dyeworks', 'foundry', 'weaver', 'festival-procession', 'aqueduct', 'bridge', 'ludus', 'fountain']) assert.ok(CITY_MEDIA['scene-' + scene], scene);
  assert.ok(Object.values(TOWNS).every(t => t.houses.every(h => typeof h[1] === 'string')));
});
