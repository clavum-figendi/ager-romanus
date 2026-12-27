import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../tools/start-campaign.mjs';
import { advance, saveWorld, loadWorld, stateHash } from '../src/sim.js';
import { LocalRecovery } from '../src/local-recovery.js';
import { parcel, shelf } from '../src/save-shelf.js';
import { pack } from '../src/pack-text.js';

/** Web Storage, as far as the shelf uses it. */
function webStorage() {
  const own = Object.create({ getItem(k) { return Object.hasOwn(this, k) ? this[k] : null; }, setItem(k, v) { this[k] = String(v); }, removeItem(k) { delete this[k]; } });
  return own;
}
const KEY = 'save.v1', contents = s => Object.keys(s).filter(k => k.includes('.content.'));
const prepare = async w => { const copy = structuredClone(w), text = saveWorld(copy); return { text, base: stateHash(loadWorld(text)), stored: parcel(text, copy) }; };

test('three snapshots keep the content once, and each opens again as it was', () => {
  const s = webStorage(), r = new LocalRecovery(shelf(s, KEY), KEY), w = startCampaign('cosa-218', { seed: 240, era: 1 });
  r.checkpoint(w); r.execute(w, { kind: 'advance', days: 2 }); r.checkpoint(w);
  assert.equal(contents(s).length, 1); assert.ok(s[KEY].length < pack(saveWorld(w).replace(/[^\x00-\xff]/g, '?')).length * .9, 'the snapshot is lighter');
  const found = new LocalRecovery(shelf(s, KEY), KEY).recover(); assert.equal(found.errors.length, 0); assert.equal(stateHash(found.world), stateHash(w)); assert.deepEqual(found.world.content, w.content);
});
test('the content of a campaign that no snapshot names any more is let go', () => {
  const s = webStorage(), r = new LocalRecovery(shelf(s, KEY), KEY);
  for (const [town, count] of [['cosa-218', 1], ['tarraco-218', 2], ['tarraco-218', 1]]) { const w = startCampaign(town, { seed: 3 }); r.checkpoint(w); assert.equal(contents(s).length, count); }
});
test('a snapshot of 4.4, packed whole, still opens', () => {
  const s = webStorage(), w = startCampaign('cosa-218', { seed: 7 }), text = saveWorld(w).replace(/[^\x00-\xff]/g, c => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
  s.setItem(KEY, pack(text)); const r = new LocalRecovery(shelf(s, KEY), KEY), found = r.recover(); assert.equal(stateHash(found.world), stateHash(w));
  r.checkpoint(found.world); assert.equal(stateHash(loadWorld(shelf(s, KEY).getItem(KEY + '.backup'))), stateHash(w));
});
test('play goes on while a snapshot is made elsewhere, and what is done meanwhile stands in its journal', async () => {
  const s = webStorage(), r = new LocalRecovery(shelf(s, KEY), KEY), w = startCampaign('cosa-218', { seed: 240, era: 1 }); r.execute(w, { kind: 'advance', days: 3 });
  const saved = r.checkpointAway(w, prepare); r.execute(w, { kind: 'advance', days: 1 }); r.execute(w, { kind: 'advance', days: 1 });
  assert.equal(await r.checkpointAway(w, prepare), false, 'one at a time'); assert.equal(await saved, true);
  assert.deepEqual([r.active.baseDay, r.active.entries.map(x => [x.seq, x.op.days])], [3, [[0, 2]]]);
  r.execute(w, { kind: 'advance', days: 1 }); const found = new LocalRecovery(shelf(s, KEY), KEY).recover(); assert.equal(found.errors.length, 0); assert.equal(stateHash(found.world), stateHash(w));
});
test('a snapshot made elsewhere is dropped when another campaign has begun meanwhile', async () => {
  const s = webStorage(), r = new LocalRecovery(shelf(s, KEY), KEY), first = startCampaign('cosa-218', { seed: 1 }), second = startCampaign('cosa-218', { seed: 2 }); r.checkpoint(first);
  const late = r.checkpointAway(first, prepare); r.checkpoint(second); assert.equal(await late, false); assert.equal(stateHash(new LocalRecovery(shelf(s, KEY), KEY).recover().world), stateHash(second));
});
test('storage that is full, at any of its writes, leaves a campaign that opens', async () => {
  for (const part of ['.pending', '.backup', '', '.journal', '.content.']) {
    const s = webStorage(), full = { armed: false }, store = new Proxy(s, { get: (o, k) => k === 'setItem' ? (key, v) => { if (full.armed && (part === '.content.' ? key.includes(part) : key === KEY + part)) throw Object.assign(new Error('full'), { name: 'QuotaExceededError' }); o.setItem(key, v); } : typeof o[k] === 'function' ? o[k].bind(o) : o[k] });
    const r = new LocalRecovery(shelf(store, KEY), KEY), w = startCampaign('cosa-218', { seed: 5 }); r.checkpoint(w); const before = stateHash(w); advance(w, 1);
    const next = part === '.content.' ? startCampaign('tarraco-218', { seed: 5 }) : w; full.armed = true; assert.throws(() => r.checkpoint(next), /full/); full.armed = false;
    assert.equal(stateHash(new LocalRecovery(shelf(store, KEY), KEY).recover().world), ['.pending', '.content.'].includes(part) ? before : stateHash(w), part || 'current');
  }
});
