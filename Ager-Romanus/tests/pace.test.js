import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, Pace, chipName, firstLevel } from '../src/pace.js';
import { pixelDensity } from '../src/scene-scale.js';

const INTEL = 'Intel(R) HD Graphics, or similar';
const feed = (pace, ms, n = 12) => { for (let i = 0; i < n; i++) pace.done(ms); };
/** `n` whole towns of `ms`, drawn in as many slices as the pace asks for. */
const towns = (pace, ms, n) => { for (let i = 0; i < n; i++) for (let k = 1, all = pace.slices; k <= all; k++) pace.sliced(ms / all, k === all, { alone: true }); };

test('each level asks for no more than the one before it', () => {
  for (const key of ['samples', 'afoot', 'sun', 'glide', 'sight', 'bodies', 'figures', 'shapes', 'street', 'mirror']) for (let i = 1; i < LEVELS.length; i++) assert.ok(LEVELS[i][key] <= LEVELS[i - 1][key], `${key} ${i}`);
  for (const key of ['density', 'road']) for (let i = 1; i < LEVELS.length; i++) for (const [w, h] of [[1920, 1000], [1366, 680], [390, 844]]) assert.ok(pixelDensity(w, h, 1, LEVELS[i][key]) <= pixelDensity(w, h, 1, LEVELS[i - 1][key]), `${key} ${i} ${w}`);
  for (let i = 1; i < LEVELS.length; i++) assert.ok(LEVELS[i].frame >= LEVELS[i - 1].frame, `frame ${i}`);
  assert.deepEqual(LEVELS.map(l => l.kept), [false, true, true, true, true]);
});

test('a chip built into a processor begins with a kept town, a card of its own with everything', () => {
  for (const gpu of [INTEL, 'Mesa Intel(R) UHD Graphics (JSL)', 'Adreno (TM) 640', 'Mali-G78', '']) assert.equal(firstLevel(gpu, 'auto', false), 2, gpu);
  for (const gpu of ['NVIDIA GeForce GTX 980, or similar', 'ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)', 'Radeon RX 7600']) assert.equal(firstLevel(gpu, 'auto', false), 0, gpu);
  assert.equal(new Pace({ gpu: INTEL, quality: 'ultra' }).level, 0); assert.equal(new Pace({ gpu: 'GeForce', quality: 'low' }).level, 3); assert.equal(new Pace({ gpu: INTEL, level: 4 }).level, 4);
});

test('Brave makes up a name for every visit: those chips share what was learnt', () => {
  assert.equal(chipName('kHLlyZs'), chipName('UBgYM9e')); assert.equal(chipName(INTEL), INTEL); assert.notEqual(chipName('Adreno (TM) 640'), chipName('Mali-G78'));
});

test('a slow chip is asked for less until it keeps up, and never again for what it failed at', () => {
  const heard = [], pace = new Pace({ gpu: INTEL, onChange: at => heard.push(at) });
  feed(pace, 60, 8); assert.equal(pace.level, 2, 'eight late pictures are not yet the rule'); feed(pace, 60, 1); assert.equal(pace.level, 3); feed(pace, 20); assert.equal(pace.level, 3);
  towns(pace, 5, 40); assert.equal(pace.level, 3, 'does not climb back to a level that was too much'); assert.deepEqual(heard, [3]);
  towns(pace, 2000, 30); assert.equal(pace.level, 4, 'and stops at the last');
});

test('four pictures in a row that are far too late are proof enough, and cost two levels at once', () => {
  const pace = new Pace({ gpu: INTEL }); feed(pace, 300, 3); assert.equal(pace.level, 2); feed(pace, 300, 1); assert.equal(pace.level, 4);
  const jolt = new Pace({ gpu: INTEL }); for (let i = 0; i < 30; i++) jolt.done(i % 4 ? 20 : 900); assert.equal(jolt.level, 2, 'a stall now and then is none');
});

test('a quick chip climbs, and one slow picture among quick ones changes nothing', () => {
  const pace = new Pace({ gpu: INTEL }); feed(pace, 16, 8); pace.done(400); assert.equal(pace.level, 2);
  towns(pace, 6, 4); assert.equal(pace.level, 1); towns(pace, 6, 4); assert.equal(pace.level, 0);
  feed(pace, 60, 9); assert.equal(pace.level, 1, 'the finest level draws the whole town every time and is judged by that'); towns(pace, 6, 20); assert.equal(pace.level, 1);
});

test('the first town of a level is not held against the chip: its shaders were being made', () => {
  const pace = new Pace({ gpu: INTEL }); towns(pace, 9000, 1); assert.equal(pace.town, 0); towns(pace, 200, 5); assert.equal(pace.level, 2); assert.equal(Math.round(pace.town), 200);
});

test('the town is cut into as many slices as keep each short', () => {
  const slow = new Pace({ gpu: INTEL, level: 4 }), first = slow.slices; towns(slow, 1000, 8); assert.ok(slow.slices > first && slow.slices <= 32, String(slow.slices));
  const quick = new Pace({ gpu: INTEL }); quick.finest = 2; towns(quick, 16, 8); assert.ok(quick.slices < first && quick.slices >= 1, String(quick.slices));
});

test('the asked-for quality is kept to, and the chip is left time for the page', () => {
  const full = new Pace({ gpu: INTEL, quality: 'ultra' }); feed(full, 500, 50); assert.equal(full.level, 0);
  const pace = new Pace({ gpu: INTEL }); assert.equal(pace.rest(true), LEVELS[2].frame); assert.equal(pace.rest(false), 15); feed(pace, 40, 5); assert.equal(pace.rest(true), 50);
  assert.equal(pace.rest(true, true), 15, 'a hand on the map waits for nothing else'); const late = new Pace({ gpu: INTEL, level: 4 }); feed(late, 5000, 5); assert.equal(late.rest(true), 160);
  assert.equal(pace.lag, 2500); towns(pace, 200, 4); assert.equal(Math.round(pace.lag), 6000); const slowest = new Pace({ gpu: INTEL, level: 4 }); towns(slowest, 9000, 4); assert.equal(slowest.lag, 30000);
});

test('a moving street can use the next refresh after the fence clears', () => {
  const pace = new Pace();
  pace.done(29, true);
  assert.equal(pace.rest(true, true), 0);
  assert.equal(pace.rest(true), 29 * 1.25);
  assert.equal(pace.rest(false), 29 * 1.25);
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
