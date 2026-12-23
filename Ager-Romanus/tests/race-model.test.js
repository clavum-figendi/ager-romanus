// The race: the course is a closed circuit, the same seed gives the same race, hired drivers finish, and skill beats the whip.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRace, step, project, onCourse, result, LAP, TRACK, TEAMS } from '../src/race-model.js';

const run = (options, hands = () => ({})) => { const r = createRace(options); while (!r.over) step(r, hands(r, r.cars[r.player])); return r; };
const toBend = c => c.s < TRACK.half ? TRACK.half - c.s : c.s > LAP - TRACK.half ? LAP - c.s + TRACK.half : (() => { const far = (LAP - 4 * TRACK.half) / 2 + 3 * TRACK.half - c.s; return far > 0 && far < 2 * TRACK.half ? far : -1; })();
const skilled = (r, c) => { const near = toBend(c); return { rein: near < 16 && c.v > 9.3, urge: near > 30 && c.wind > .1, steer: near < 0 ? (c.d > 3.2 ? -.5 : 0) : near < 24 && c.d < 6 ? .4 : 0 }; };

test('the course closes on itself', () => {
  for (let s = 0; s < LAP; s += 5.3) for (const d of [1, 7, 16]) {
    const p = onCourse(s, d), q = project(p.x, p.z);
    assert.ok(Math.abs(q.s - s) < 1e-6 && Math.abs(q.d - d) < 1e-6);
  }
});
test('one seed, one race', () => {
  const a = run({ seed: 7, laps: 3 }, skilled), b = run({ seed: 7, laps: 3 }, skilled);
  assert.deepEqual(a.order, b.order); assert.equal(a.time, b.time);
});
test('hired drivers run three circuits and seven, and most of them come home', () => {
  for (const laps of [3, 7]) {
    let wrecks = 0;
    for (let seed = 0; seed < 12; seed++) {
      const r = run({ seed, laps, player: -1 });
      wrecks += r.cars.filter(c => c.wreck).length;
      assert.ok(r.cars.some(c => c.finish), 'someone wins');
      assert.ok(r.cars.every(c => c.v < 18), 'no horse runs away');
    }
    assert.ok(wrecks < 14, laps + ' laps: ' + wrecks);
  }
});
test('reining in at the posts beats whipping all the way', () => {
  const place = hands => { let n = 0; for (const team of Object.keys(TEAMS)) for (let seed = 0; seed < 10; seed++) n += result(run({ seed, laps: 3, team }, hands)) || 5; return n / 30; };
  const careful = place(skilled), reckless = place(() => ({ urge: 1 }));
  assert.ok(careful < reckless - .4, `${careful} against ${reckless}`);
});
