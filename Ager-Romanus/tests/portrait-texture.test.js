import test from 'node:test';
import assert from 'node:assert/strict';
import { faceMap } from '../src/portrait-mesh.js';

test('a cached portrait is ready in the same turn as a new face or shield', async () => {
  const Image = globalThis.Image;
  try {
    globalThis.Image = class { naturalWidth = 1536; };
    const first = faceMap();
    await new Promise(resolve => setImmediate(resolve));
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
