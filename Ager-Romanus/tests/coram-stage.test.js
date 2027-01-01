import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene, PerspectiveCamera } from 'three';
import { directCoram } from '../src/stage/coram-scene.js';

// Use the actual figures and camera. The stage records pictures in place of a GPU.
const cast = id => ({ you: { id: 'you' }, speaker: { id }, others: [], bench: [] });
function hearing(t, reduced) {
  const frames = [], ticks = [], canvas = new EventTarget();
  const stage = {
    renderer: { domElement: canvas, info: { render: {} } },
    scene: new Scene(), camera: new PerspectiveCamera(50, 1.5),
    draw(time) { frames.push(time); }, size() {}, lift() {}, follow() {}, close() {},
    ease() { assert.ok(!reduced, 'idle frames should not lower picture quality'); }
  };
  const scene = directCoram(stage, { set: 'atrium', cast: cast('first'), seed: 240, quality: 0, reduced, tick: time => ticks.push(time) });
  t.after(() => scene.close());
  const advance = (n = 1) => { for (let i = 0; i < n; i++) { scene.update(.04); scene.draw(); } };
  return { scene, canvas, frames, ticks, advance };
}

test('still hearings repaint on new cues and late portraits while the clock continues', async t => {
  // Exercise the image fallback without fetching any assets or launching a browser.
  const decoders = [], oldImage = globalThis.Image;
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('offline'); });
  globalThis.Image = class { decode() { return new Promise(resolve => decoders.push(resolve)); } };
  t.after(() => { if (oldImage) globalThis.Image = oldImage; else delete globalThis.Image; });
  const { scene, canvas, frames, ticks, advance } = hearing(t, true);
  advance(80);
  assert.deepEqual(frames, [0]);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(decoders.length, 2);
  for (const decode of decoders) { decode(); await new Promise(resolve => setImmediate(resolve)); advance(5); }
  assert.equal(frames.length, 3);
  scene.act('speak'); scene.shoot('speaker'); advance(20);
  assert.equal(frames.length, 4);
  assert.equal(scene.root.children.find(c => c.userData.person.id === 'you').visible, false);
  scene.mood('glad'); advance(20);
  assert.equal(frames.length, 5);
  scene.size(); scene.lift(.23); scene.ease(); advance(10);
  canvas.dispatchEvent(new Event('webglcontextrestored')); advance(10);
  assert.equal(frames.length, 7);

  let arrived = 0;
  scene.next(cast('second'), () => arrived++); scene.act('press'); scene.shoot('close'); advance(10);
  assert.equal(arrived, 1);
  assert.equal(scene.stats().people, 2);
  assert.equal(scene.root.children.find(c => c.userData.person.id === 'second').userData.person.act, 'press');
  assert.ok(Math.abs(scene.camera.position.z - 1.22) < 1e-9);
  assert.equal(frames.length, 8);
  assert.deepEqual(ticks, frames);
});

test('animated hearings continue rendering and keep the change of speaker on its cue', t => {
  const { scene, frames, ticks, advance } = hearing(t, false);
  let arrived = 0;
  advance(2); scene.next(cast('second'), () => arrived++); advance(40);
  assert.equal(arrived, 0);
  advance(5);
  assert.equal(arrived, 1);
  assert.equal(frames.length, 47);
  assert.ok(frames[46] > frames[45]);
  assert.deepEqual(ticks, frames);
});
