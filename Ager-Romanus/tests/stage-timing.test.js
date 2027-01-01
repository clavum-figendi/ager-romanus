import test from 'node:test';
import assert from 'node:assert/strict';
import { createRace, step } from '../src/race-model.js';
import { raceClock } from '../src/race-clock.js';
import { stageFrames } from '../src/stage/frames.js';

test('race timing agrees with fixed-step replay on both slow and fast displays', () => {
  const reference = createRace({ seed: 71 });
  for (let i = 0; i < 240; i++) step(reference, { auto: true });
  for (const hz of [2, 8, 30, 60, 144]) {
    const race = createRace({ seed: 71 }), clock = raceClock(race, new Set(), false, 0);
    for (let i = 1; i <= 4 * hz; i++) clock.advance(i * 1000 / hz);
    assert.equal(race.time, reference.time);
    assert.deepEqual(race.cars, reference.cars);
    assert.deepEqual(race.events, reference.events);
  }
});

test('a short press between frames drives only its own steps and a pause drives none', () => {
  const race = createRace({ seed: 2 }), held = new Set(), clock = raceClock(race, held, true, 0);
  for (let ms = 500; ms <= 3500; ms += 500) clock.advance(ms);
  clock.advance(3600); held.add('up'); held.add('right');
  clock.advance(3700); held.clear();
  assert.equal(race.cars[0].urge, 1);
  clock.resume(63700);
  clock.advance(3720); // an old input timestamp cannot rewind the clock
  clock.advance(63800);
  const ref = createRace({ seed: 2 });
  for (let i = 0; i < 228; i++) step(ref, i >= 216 && i < 222 ? { urge: true, steer: 1 } : {});
  assert.deepEqual(race.cars, ref.cars);
  clock.advance(180000); // bounded recovery from a long stall
  for (let i = 0; i < 30; i++) step(ref);
  assert.deepEqual(race.cars, ref.cars);
});

test('a busy GPU gets the latest view once, including a still requested during a pause', () => {
  const canvas = new EventTarget(), drawn = [];
  let state = 0, busy = false, lost = false, freed = 0;
  canvas.getContext = () => ({
    isContextLost: () => lost, TIMEOUT_EXPIRED: 1,
    clientWaitSync(sync, flags, timeout) { assert.equal(timeout, 0); return busy ? 1 : 0; },
    fenceSync() { busy = true; return {}; }, flush() {}, deleteSync() { freed++; }
  });
  const frames = stageFrames(canvas, () => drawn.push(state));
  frames.paint(true);
  for (state = 1; state <= 6; state++) frames.paint(true);
  state = 6; busy = false;
  for (let i = 0; i < 20; i++) frames.paint(false);
  assert.deepEqual(drawn, [0, 6]);
  state = 7; frames.redraw(); frames.paint(false);
  busy = false; frames.paint(false);
  assert.deepEqual(drawn, [0, 6, 7]);
  assert.equal(freed, 2);
  lost = true; frames.paint(true);
  lost = false; canvas.dispatchEvent(new Event('webglcontextrestored'));
  frames.paint(false);
  assert.deepEqual(drawn, [0, 6, 7, 7]);
  frames.close();
  assert.equal(freed, 3);
});
