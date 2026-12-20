import test from 'node:test';
import assert from 'node:assert/strict';
import {stickDirections} from '../src/walk-stick.js';

test('movement stick has a centre dead zone, strafing and diagonals', () => {
  assert.deepEqual([...stickDirections(4,-4)],[]);
  assert.deepEqual([...stickDirections(-32,2)],['left']);
  assert.deepEqual([...stickDirections(20,-20)],['right','forward']);
  assert.deepEqual([...stickDirections(-2,33)],['back']);
});
