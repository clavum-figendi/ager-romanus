import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { moduleOf } from '../src/engine.js';
import PLAIN from '../src/wasm/plain.js';

const here = new URL('../', import.meta.url), names = readdirSync(new URL('src/wasm', here)).filter(f => f !== 'plain.js').map(f => f.replace('.js', ''));

test('every engine is there without vectors too, and offers the same', async () => {
  assert.deepEqual(Object.keys(PLAIN).sort(), names.sort());
  for (const name of names) {
    const { default: text } = await import(`../src/wasm/${name}.js`), offers = m => [...WebAssembly.Module.exports(m), ...WebAssembly.Module.imports(m)].map(x => `${x.kind} ${x.module ?? ''} ${x.name}`).sort();
    globalThis.AGER_PLAIN = PLAIN; const plain = moduleOf(text, name); delete globalThis.AGER_PLAIN; assert.deepEqual(offers(plain), offers(moduleOf(text, name)), name);
  }
});

test('a campaign takes the same course on a phone whose WebAssembly has no vectors', () => {
  const play = `for (const id of ['cosa-218', 'equestris-45', 'carthage-122']) { const w = startCampaign(id, { seed: 7 }); advance(w, 100); console.log(id, stateHash(w)); }`, load = `const { startCampaign } = await import('./src/new-campaign.js'), { advance, stateHash } = await import('./src/sim.js'); ${play}`;
  // On these processors the engine of Node can be told to do without: a module with vectors would not even load.
  const run = (code, ...flags) => execFileSync(process.execPath, [...flags, '--input-type=module', '-e', code], { cwd: here, encoding: 'utf8', env: { ...process.env, NODE_OPTIONS: '' } });
  assert.equal(run(`globalThis.AGER_PLAIN = (await import('./src/wasm/plain.js')).default; ${load}`, ...process.arch === 'x64' ? ['--no-enable-sse4-1'] : []), run(load));
});
