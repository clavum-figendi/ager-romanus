import test from 'node:test';
import assert from 'node:assert/strict';
import { FARTHEST, NEAREST, Rig, distanceFor, naturalPitch } from '../src/camera-rig.js';

test('zooming keeps the point under the pointer and never leaves its bounds', () => {
  const r = new Rig(); r.set({ x: 40, z: 50, span: 30, yaw: .7, pitch: .5 }); const at = { x: 44, z: 47 }, before = [(r.x - at.x) / r.span, (r.z - at.z) / r.span];
  r.zoom(1.5, at); assert.equal(r.span, 20); assert.ok(Math.abs((r.x - at.x) / r.span - before[0]) < 1e-9 && Math.abs((r.z - at.z) / r.span - before[1]) < 1e-9);
  r.zoom(1e9); assert.equal(r.span, NEAREST); r.zoom(1e-9); assert.equal(r.span, FARTHEST); r.set({ x: -500, z: 900 }); assert.deepEqual([r.x, r.z], [0, 96]);
});
test('coming down to the roofs flattens the view, and the natural tilt has no jumps', () => {
  assert.ok(naturalPitch(3) < naturalPitch(30) && naturalPitch(30) < naturalPitch(120)); for (let s = 1; s < 320; s *= 1.02) assert.ok(Math.abs(naturalPitch(s * 1.02) - naturalPitch(s)) < .02, `at ${s}`); assert.ok(distanceFor(20) > 20);
});
test('a flight arrives exactly, says so once, and gives way to a hand', async () => {
  const r = new Rig(); r.set({ x: 10, z: 10, span: 40, yaw: 3, pitch: .6 }); const there = r.fly({ x: 60, z: 70, span: 8, yaw: -3, sx: .2 }, 1); let n = 0; while (r.update(.05) && n++ < 100); assert.equal(await there, true);
  assert.deepEqual([r.x, r.z, r.sx].map(v => Math.round(v * 1e6) / 1e6), [60, 70, .2]); assert.ok(Math.abs(r.span - 8) < 1e-9); assert.ok(Math.abs(Math.sin(r.yaw) - Math.sin(-3)) < 1e-9, 'by the short way round'); assert.equal(r.update(.05), false, 'and rests');
  const broken = r.fly({ x: 1, z: 1 }, 1); r.update(.1); r.halt(); assert.equal(await broken, false);
});
test('a glide dies away and a thrown map comes to rest', () => {
  const r = new Rig(); r.zoom(2, null, true); let n = 0; while (r.update(1 / 60)) if (n++ > 400) assert.fail('still gliding'); assert.ok(Math.abs(r.span - 11) < .05);
  const x = r.x; r.fling(.8, 0); n = 0; while (r.update(1 / 60)) if (n++ > 400) assert.fail('still moving'); assert.ok(r.x !== x);
});
