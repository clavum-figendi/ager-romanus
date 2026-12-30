import test from 'node:test';
import assert from 'node:assert/strict';
import { findings, grainCase, rulings, speaks, verdictPoints, stations } from '../src/grain-case.js';

test('a short issue balances in sextarii for each explanation', () => {
  for (let size = 2; size <= 9; size++) {
    for (let i = 0; i < 4; i++) {
      const file = grainCase(i, size);
      assert.equal(file.clues.length, stations.length);
      assert.equal(file.sound * 16, file.full * 14);
      const gap = (file.full - file.sound) * 16;
      assert.equal(verdictPoints(file, i, gap, 2), 3);
      assert.equal(verdictPoints(file, i, gap, 3), 2);
      assert.equal(verdictPoints(file, i, gap - 1, 4), 1);
      assert.equal(verdictPoints(file, (i+1)%4, gap, 1), 0);
    }
  }
});

test('the evidence speaks for what happened, and rules every other finding out', () => {
  assert.equal(findings.length, 4); assert.equal(rulings.length, 4);
  for (let cause = 0; cause < 4; cause++) { const file = grainCase(cause, 4), said = j => stations.map((_, i) => speaks(file, i, j)); for (let j = 0; j < 4; j++) { assert.equal(said(j).includes(1), j === cause, `${cause} / ${j}`); assert.equal(said(j).includes(-1), j !== cause, `${cause} / ${j}`); } }
});
