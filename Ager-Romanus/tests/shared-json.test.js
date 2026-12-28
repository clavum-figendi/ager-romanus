// Repeated parts of the constitutions are written once in a build, and come back exactly as they were.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sharedSource } from '../tools/shared-json.mjs';
import { RECORDS, SOURCES } from '../src/polity/state.js';

const rebuilt = async value => (await import(`data:text/javascript,${encodeURIComponent(sharedSource(value))}`)).default;

test('what a build shares is the same text again, and much shorter', async () => {
  const data = { sources: SOURCES, constitutions: RECORDS }, text = JSON.stringify(data);
  assert.equal(JSON.stringify(await rebuilt(data)), text);
  assert.ok(sharedSource(data).length < text.length / 2);
});
test('plain values, empty ones and lists within lists survive', async () => {
  const row = [1, 'two', null, true, 'a sentence long enough to be worth sharing'];
  for (const value of [7, 'text', null, [], {}, { a: row, b: [row, { c: row }] }]) assert.deepEqual(await rebuilt(value), value);
});
