import test from 'node:test';
import assert from 'node:assert/strict';
import { Object3D, Vector3 } from 'three';
import { tappedMove } from '../src/board-ui.js';
import * as points from '../src/boards/scripta.js';
import { sizeStageBuffer } from '../src/stage/set.js';
import { seeded, tableMotion } from '../src/stage/table.js';
import { fly, tumble } from '../src/stage/dice.js';

test('a second tap on the reserve can enter a stone without releasing an imaginary cell', () => {
  const s = points.cast(points.begin({ stones: 5 }), 4, 4);
  const from = new Map([[-1, points.moves(s).map(m => [m[2] - 1, m])]]);
  assert.equal(tappedMove(from, null, -1), null);
  const action = tappedMove(from, -1, -1);
  assert.deepEqual(action, { move: [0, 4, 4], held: null });
  assert.deepEqual(tappedMove(from, null, 3), action);
  const { state } = points.play(s, action.move);
  assert.equal(state.at[4], 1);
  assert.equal(state.dice.length, 3);
});

test('only an unambiguous second tap moves a stone, including on the first cell', () => {
  const moves = [[2, [1, 2, 3]], [3, [1, 3, 4]]], from = new Map([[0, moves], [-1, [[1, [0, 2, 2]], [2, [0, 3, 3]]]]]);
  assert.equal(tappedMove(from, -1, -1), null);
  assert.equal(tappedMove(from, 0, 0), null);
  const move = { move: [1, 2, 3], held: 0 };
  assert.deepEqual(tappedMove(from, 0, 2), move);
  from.set(0, moves.slice(0, 1));
  assert.deepEqual(tappedMove(from, 0, 0), move);
});

test('table tweens count long visible frames from their own start and exclude hidden time', async () => {
  let now = 0;
  const page = new EventTarget(), clock = tableMotion(false, page, () => now), a = [], b = [];
  const first = clock.animate(1, t => a.push(t));
  now = 300;
  const second = clock.animate(.4, t => b.push(t));
  now = 500;
  assert.deepEqual(clock.advance(), { moved: true, elapsed: .5 });
  assert.deepEqual(a, [.5]);
  assert.deepEqual(b, [.5]);
  now = 600; page.hidden = true; page.dispatchEvent(new Event('visibilitychange'));
  now = 50600; page.hidden = false; page.dispatchEvent(new Event('visibilitychange'));
  now = 50700;
  assert.deepEqual(clock.advance(), { moved: true, elapsed: .2 });
  await second;
  assert.deepEqual(a, [.5, .7]);
  assert.deepEqual(b, [.5, 1]);
  now = 51500;
  clock.advance();
  await first;
  assert.equal(clock.advance().moved, false);
  assert.deepEqual(a, [.5, .7, 1]);
  assert.deepEqual(b, [.5, 1]);
  clock.close();
});

test('a slow frame still lands both dice on the chosen faces and delivers each impact once', async () => {
  let now = 0;
  const clock = tableMotion(true, new EventTarget(), () => now), bodies = [new Object3D(), new Object3D()], hits = [];
  const flight = tumble({ from: new Vector3(.07, .1, .39), to: new Vector3(0, 0, .33),
    reach: [.09, .028], size: .0155, shown: [2, 6], random: seeded(140) });
  const done = fly(flight, bodies, new Vector3(), clock.animate, type => hits.push(type));
  now = 60; clock.advance();
  now = 120; clock.advance();
  assert.equal(clock.advance().moved, false, 'reduced motion still takes at most 120 ms');
  await done;
  for (const [i, body] of bodies.entries()) {
    assert.ok(body.position.equals(flight[i].places.at(-1)));
    assert.ok(body.quaternion.equals(flight[i].turns.at(-1)));
  }
  assert.ok(hits.length > 0);
  assert.equal(hits.length, flight[0].strikes.length + flight[1].strikes.length);
  clock.close();
});

test('a fit at the same stage size leaves the drawing buffer intact', () => {
  let width = 390, height = 844, ratio = 1;
  const writes = [], renderer = {
    getSize: v => v.set(width, height), getPixelRatio: () => ratio,
    setDrawingBufferSize(w, h, r) { writes.push([w, h, r]); width = w; height = h; ratio = r; }
  };
  sizeStageBuffer(renderer, 390, 844, 1);
  sizeStageBuffer(renderer, 390, 844, .8);
  sizeStageBuffer(renderer, 390, 844, .8);
  sizeStageBuffer(renderer, 844, 390, 1.25);
  sizeStageBuffer(renderer, 844, 390, 1.25);
  assert.deepEqual(writes, [[390, 844, .8], [844, 390, 1.25]]);
});
