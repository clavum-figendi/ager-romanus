import test from 'node:test';
import assert from 'node:assert/strict';
import {facing,EYE,VANTAGE} from '../src/scene-walk.js';
import {skyColours} from '../src/scene-air.js';
import {skyAt,DAY_SHARE} from '../src/roman-day.js';
import {ADULT_HEIGHT} from '../src/scene-scale.js';

const ROME = 41.9, luminance = c => .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
test('the walker sees from a person’s eyes and can climb no higher than a tower', () => {
  assert.ok(EYE < ADULT_HEIGHT && EYE > ADULT_HEIGHT * .85);
  assert.ok(VANTAGE > 2 && VANTAGE < 5);
});
test('headings name the eight winds, with south ahead at zero', () => {
  assert.equal(facing(0), 'south'); assert.equal(facing(Math.PI), 'north'); assert.equal(facing(Math.PI / 2), 'east'); assert.equal(facing(-Math.PI / 2), 'west');
  assert.equal(facing(Math.PI / 4), 'south-east'); assert.equal(facing(2 * Math.PI), 'south'); assert.equal(facing(-3 * Math.PI / 4), 'north-west');
});
test('the sky is blue at noon, fired at sunset, dark at night and grey under rain', () => {
  const noon = skyColours(skyAt(ROME, 110, DAY_SHARE / 2)), dusk = skyColours(skyAt(ROME, 110, DAY_SHARE - .015)), night = skyColours(skyAt(ROME, 110, .9));
  assert.ok(noon.zenith[2] > noon.zenith[0] * 3, 'a deep blue overhead');
  assert.ok(luminance(noon.horizon) > luminance(noon.zenith), 'paler towards the horizon');
  assert.ok(dusk.horizon[0] > dusk.horizon[2], 'a warm horizon at sunset');
  assert.ok(dusk.glow[0] > dusk.glow[2] * 3);
  assert.ok(luminance(night.zenith) < .03 && luminance(night.zenith) > 0, 'dark, not black');
  assert.ok(night.haze > noon.haze);
  const rain = skyColours(skyAt(ROME, 110, DAY_SHARE / 2), 'rain'), storm = skyColours(skyAt(ROME, 110, DAY_SHARE / 2), 'storm');
  assert.ok(rain.zenith[2] - rain.zenith[0] < (noon.zenith[2] - noon.zenith[0]) * .3, 'overcast is grey');
  assert.ok(rain.cover > noon.cover && storm.cover >= rain.cover && rain.haze > noon.haze * 2 && rain.sunlight < .5);
  assert.deepEqual(skyColours(skyAt(ROME, 110, .3), 'no such weather'), skyColours(skyAt(ROME, 110, .3), 'fair'));
});
test('a moonless night is darker than a moonlit one', () => {
  const full = skyColours(skyAt(ROME, 20, .9, { elongation: 180, illumination: 1, latitude: 0 })), dark = skyColours(skyAt(ROME, 20, .9, { elongation: 0, illumination: 0, latitude: 0 }));
  assert.ok(luminance(dark.zenith) < luminance(full.zenith));
  assert.ok(luminance(dark.cloudLit) < luminance(full.cloudLit));
  for (const c of [full, dark]) for (const name of ['zenith', 'horizon', 'glow', 'cloudLit', 'cloudShade', 'discColor']) assert.ok(c[name].length === 3 && c[name].every(v => Number.isFinite(v) && v >= 0), name);
});
