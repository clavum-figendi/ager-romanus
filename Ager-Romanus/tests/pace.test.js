import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, Pace, firstLevel } from '../src/pace.js';
import { pixelDensity } from '../src/scene-scale.js';

const INTEL = 'Intel(R) HD Graphics, or similar';
const feed = (pace, ms, town = false, n = 12) => { for (let i = 0; i < n; i++) pace.done(ms, town); };

test('each level asks for no more than the one before it', () => {
  for (const key of ['samples', 'afoot', 'sun', 'glide', 'sight', 'bodies', 'figures', 'shapes', 'street', 'mirror']) for (let i = 1; i < LEVELS.length; i++) assert.ok(LEVELS[i][key] <= LEVELS[i - 1][key], `${key} ${i}`);
  for (const key of ['density', 'road']) for (let i = 1; i < LEVELS.length; i++) for (const [w, h] of [[1920, 1000], [1366, 680], [390, 844]]) assert.ok(pixelDensity(w, h, 1, LEVELS[i][key]) <= pixelDensity(w, h, 1, LEVELS[i - 1][key]), `${key} ${i} ${w}`);
  assert.deepEqual(LEVELS.map(l => l.kept), [false, true, true, true, true]);
});

test('a chip built into a processor begins with a kept town, a card of its own with everything', () => {
  for (const gpu of [INTEL, 'Mesa Intel(R) UHD Graphics (JSL)', 'Adreno (TM) 640', 'Mali-G78', '']) assert.equal(firstLevel(gpu, 'auto', false), 2, gpu);
  for (const gpu of ['NVIDIA GeForce GTX 980, or similar', 'ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)', 'Radeon RX 7600']) assert.equal(firstLevel(gpu, 'auto', false), 0, gpu);
  assert.equal(new Pace({ gpu: INTEL, quality: 'ultra' }).level, 0); assert.equal(new Pace({ gpu: 'GeForce', quality: 'low' }).level, 3); assert.equal(new Pace({ gpu: INTEL, level: 4 }).level, 4);
});

test('a slow chip is asked for less until it keeps up, and never again for what it failed at', () => {
  const heard = [], pace = new Pace({ gpu: INTEL, onChange: at => heard.push(at) });
  feed(pace, 90, false, 9); assert.equal(pace.level, 3); feed(pace, 20); assert.equal(pace.level, 3);
  feed(pace, 5, true, 40); assert.equal(pace.level, 3, 'does not climb back to a level that was too much'); assert.deepEqual(heard, [3]);
  feed(pace, 900, true, 60); assert.equal(pace.level, 4, 'and stops at the last');
});

test('a quick chip climbs, and one slow picture among quick ones changes nothing', () => {
  const pace = new Pace({ gpu: INTEL }); feed(pace, 16, false, 8); pace.done(400); assert.equal(pace.level, 2);
  feed(pace, 6, true, 5); assert.equal(pace.level, 1); feed(pace, 6, true, 5); assert.equal(pace.level, 0);
  feed(pace, 60, true, 9); assert.equal(pace.level, 1, 'the finest level draws the whole town every time and is judged by that'); feed(pace, 6, true, 20); assert.equal(pace.level, 1);
});

test('the asked-for quality is kept to, and the chip is left time for the page', () => {
  const full = new Pace({ gpu: INTEL, quality: 'ultra' }); feed(full, 500, true, 50); assert.equal(full.level, 0);
  const pace = new Pace({ gpu: INTEL }); assert.equal(pace.rest(true), 31); assert.equal(pace.rest(false), 15); feed(pace, 40, false, 5); assert.equal(pace.rest(true), 50);
  assert.equal(pace.lag, 2500); feed(pace, 200, true, 3); assert.equal(pace.lag, 6000); feed(pace, 2000, true, 2); feed(pace, 2000, true, 1); assert.ok(pace.lag <= 20000);
});

test('software rasterisers start lean and can still recover on a fast device', () => {
  const pace = new Pace({software: true});
  assert.equal(pace.level, 3);
  assert.equal(pace.at.kept, true);
  for (let i = 0; i < 10; i++) pace.done(5, true);
  assert.equal(pace.level, 1);
  assert.equal(new Pace({software: true, quality: 'ultra'}).level, 0);
});

test('a cold shader compile cannot stall the next mouse or keyboard input', () => {
  const pace = new Pace({software: true});
  pace.done(9000, true);
  assert.equal(pace.towns[0], 9000);
  assert.ok(pace.rest(false) <= 120 && pace.rest(true) <= 120);
});
