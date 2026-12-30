import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';

const folder = new URL('../src/', import.meta.url), number = String.raw`(-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?)`;
const sources = async () => Promise.all((await readdir(folder, { recursive: true })).filter(f => f.endsWith('.js') && !/media|plates|recordings|locales/.test(f)).map(async f => [f, await readFile(new URL(f, folder), 'utf8')]));

test('no shader steps from a higher edge down to a lower one, which GLSL leaves open', async () => {
  const wrong = [];
  for (const [file, text] of await sources()) for (const m of text.matchAll(new RegExp(String.raw`\bsmoothstep\(\s*${number}\s*,\s*${number}\s*,`, 'g'))) if (Number(m[1]) >= Number(m[2])) wrong.push(`${file}: ${m[0]}`);
  assert.deepEqual(wrong, []);
});

test('no texture of whole floats is blended: many a phone reads such a one as nought', async () => {
  for (const [file, text] of await sources()) for (const m of text.matchAll(/new THREE\.DataTexture\([^;]*THREE\.FloatType[^;]*;([^\n]*)/g)) assert.doesNotMatch(m[1], /LinearFilter/, file);
});
