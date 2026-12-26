import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, loadWorld, saveWorld, stateHash, validateWorld } from '../src/sim.js';
import { startCampaign } from '../tools/start-campaign.mjs';

/** A save as 4.0 wrote it: news and war on other days, and an imagined colony still under commissioners in the older record. */
function asSavedBy40(w) {
  const old = JSON.parse(JSON.stringify(w));
  old.constitution.version = 1; old.governance.institution = 'appointed-commission';
  Object.assign(old.logistics.strategic, { applied: [], roadSecurityDelta: 0, seaSecurityDelta: 0, militaryDemandBp: 10000, externalSupplyBp: 10000, until: 0 });
  for (const e of old.events) if (e.provenance) e.provenance.scheduledDay += 9;
  old.living.news = 0;
  return JSON.stringify({ format: 'ager-romanus-save', version: JSON.parse(saveWorld(w)).version, checksum: stateHash(old), state: old });
}
for (const id of ['cosa-218', 'generated-colony']) test(`a 4.0 campaign of ${id} opens under the present calendar and goes on`, () => {
  const w = startCampaign(id, { seed: 3 }); advance(w, 300);
  const opened = loadWorld(asSavedBy40(w));
  assert.equal(opened.constitution.version, 2);
  assert.deepEqual(opened.logistics.strategic, w.logistics.strategic);
  assert.equal(opened.governance.institution, w.governance.institution);
  assert.equal(opened.living.news, w.living.news, 'what is past counts as told');
  assert.ok(opened.events.every(e => !e.provenance), 'no report keeps a day that is no longer true');
  advance(opened, 120); validateWorld(opened);
});
test('a save of the present version is not touched, and a false date in it is refused', () => {
  const w = startCampaign('cosa-218', { seed: 3 }); advance(w, 300);
  const text = saveWorld(w); assert.equal(stateHash(loadWorld(text)), stateHash(w));
  const file = JSON.parse(text); file.state.events.find(e => e.provenance).provenance.scheduledDay += 9; file.checksum = stateHash(file.state);
  assert.throws(() => loadWorld(JSON.stringify(file)), /provenance/);
});
