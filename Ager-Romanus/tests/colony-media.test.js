import test from 'node:test';
import assert from 'node:assert/strict';
import { TOWNS } from '../src/towns.js';
import { campaignPainting } from '../src/campaign-art.js';
import { CITY_MEDIA } from '../src/city-media.js';
import { PLATES } from '../src/plates.js';
import { townKey } from '../src/sound-routing.js';

test('the seven latest places have a picture of their own for each of their eight openings, and five of them a plate', () => {
  const seen = new Set();
  // Nobody has painted these two yet: each opens with one of the painted scenes of the road, which no other opening shows.
  for (const [id, scene] of [['equestris-45', 'embassy-ford'], ['muranum-132', 'embassy-baggage']]) {
    const { place } = TOWNS[id], picture = campaignPainting(id, place); assert.equal(picture, CITY_MEDIA['scene-' + scene]); assert.equal(PLATES[place], undefined); assert.equal(townKey(place), 'ar-town-' + place); seen.add(picture);
  }
  for (const id of ['luna-177', 'copia-193', 'turris-41', 'aleria-81', 'buthrotum-43']) {
    const { place, start, eras = [] } = TOWNS[id];
    assert.ok(PLATES[place]?.startsWith('data:image/webp;base64,'), place);
    seen.add(PLATES[place]);
    assert.equal(townKey(place), 'ar-town-' + place);
    for (const year of [start, ...eras.map(e => e.start)]) {
      const scene = CITY_MEDIA['scene-' + place + '-' + year];
      assert.ok(scene?.startsWith('data:image/webp;base64,'), id);
      assert.ok(campaignPainting(id, place, year === start ? undefined : year) === scene, id);
      seen.add(scene);
    }
  }
  assert.equal(seen.size, 13);
});
