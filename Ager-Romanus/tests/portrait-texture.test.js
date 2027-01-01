import test from 'node:test';
import assert from 'node:assert/strict';
import { faceMap, portraitSheetsReady } from '../src/portrait-mesh.js';
import { portraitKey } from '../src/face-picture.js';
import { guise } from '../src/guise.js';

test('a portrait changes on coming of age, taking office, going grey or changing towns', () => {
  const key = (age, high = false, placeId = 'cosa') => portraitKey(240, { geography: { placeId } },
    guise({ id: 'a', sex: 'm', age, high }));
  assert.notEqual(key(13), key(14));
  assert.notEqual(key(51), key(52));
  assert.notEqual(key(35), key(35, true));
  assert.notEqual(key(35), key(35, false, 'corinth'));
  assert.equal(key(35), key(36));
});

test('a cached portrait is ready in the same turn as a new face or shield', async () => {
  const Image = globalThis.Image;
  try {
    globalThis.Image = class { width = 1536; };
    let first;
    await new Promise(ready => { first = faceMap(ready); if (first.image) ready(); });
    const second = faceMap();
    assert.ok(second.image);
    assert.ok(second.version > 0);
    assert.equal(first.source,second.source);
    assert.notEqual(first,second);
    first.dispose();
    assert.ok(second.image);
    second.dispose();
  } finally {
    if (Image) globalThis.Image = Image;
    else delete globalThis.Image;
  }
});

test('an unavailable sheet releases the queue and can be fetched again', async () => {
  const original = globalThis.Image;
  try {
    globalThis.Image = class { async decode() { throw new Error('offline'); } };
    assert.equal(await portraitSheetsReady('data:,unavailable'), false);
    globalThis.Image = class {};
    assert.equal(await portraitSheetsReady('data:,unavailable'), true);
  } finally {
    if (original) globalThis.Image = original;
    else delete globalThis.Image;
  }
});
