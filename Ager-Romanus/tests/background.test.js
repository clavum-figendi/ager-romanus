import test from 'node:test';
import assert from 'node:assert/strict';

/** The page's side of the background script beside a worker that does as `Made` does; a copy of the module of its own for each test. */
async function beside(t, Made) {
  t.mock.timers.enable({ apis: ['setTimeout'] }); const before = { document: globalThis.document, Worker: globalThis.Worker };
  globalThis.document = { documentElement: { dataset: { background: 'play/background.js' } }, baseURI: 'https://town.example/' }; globalThis.Worker = Made; t.after(() => Object.assign(globalThis, before));
  return import(`../src/background-client.js?${t.name}`);
}

test('work in the background is answered, however long it takes once the script is there', async t => {
  let made; const { inBackground, backgroundReady } = await beside(t, class { constructor(at) { this.at = at; made = this; } postMessage(job) { this.job = job; } terminate() { assert.fail('a script that is there is left alone'); } });
  assert.ok(backgroundReady()); assert.equal(made.at, 'https://town.example/play/background.js'); const answer = inBackground('opening', { seed: 1 });
  made.onmessage({ data: {} }); t.mock.timers.tick(60000); made.onmessage({ data: { id: made.job.id, result: 'a town' } }); assert.equal(await answer, 'a town'); assert.ok(backgroundReady());
});

test('a script that never says that it is there is given up, and the page does the work', async t => {
  let ended = 0; const { inBackground, backgroundReady } = await beside(t, class { postMessage() {} terminate() { ended++; } }), answer = inBackground('opening', {});
  t.mock.timers.tick(11000); assert.equal(ended, 0); t.mock.timers.tick(2000); await assert.rejects(answer, /does not answer/); assert.equal(ended, 1); assert.equal(backgroundReady(), false); await assert.rejects(inBackground('save', {}), /No background script/);
});

test('a script that cannot be had is given up at once', async t => {
  let made; const { inBackground, backgroundReady } = await beside(t, class { constructor() { made = this; } postMessage() {} terminate() {} }), answer = inBackground('save', {});
  made.onerror({ message: 'blocked', preventDefault() {} }); await assert.rejects(answer, /failed: blocked/); assert.equal(backgroundReady(), false);
});
