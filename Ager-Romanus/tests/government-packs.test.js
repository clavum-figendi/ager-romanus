// A player may write a town's constitution. It passes the same checks as ours, or it is refused with its first fault.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveContent, DEFAULT_CONTENT } from '../src/content.js';
import { readContentPack, writeContentPack } from '../src/packs.js';
import { advance, command, createWorld, exportReplay, loadWorld, playReplay, saveWorld, stateHash } from '../src/sim.js';
import { startCampaign } from '../tools/start-campaign.mjs';
import { recordOf, titleOf } from '../src/polity/state.js';
import { journeyNumber, placeId } from '../src/places.js';
import { placesToGo } from '../src/visit.js';

const DATA = JSON.parse(readFileSync(new URL('../content/constitutions/constitutions.json', import.meta.url), 'utf8'));
/** A town of one's own: the emergency store of 218 under another name, governed as the record of Ostia has it. */
function pack(change = () => {}) {
  const record = structuredClone(DATA.constitutions.find(c => c.scenario === 'wartime-218')), used = new Set(JSON.stringify(record).match(/"sources":\[[^\]]*\]/g)?.flatMap(x => x.match(/"([^"]+)"/g).slice(1).map(y => y.slice(1, -1))));
  Object.assign(record, { id: 'my-river-town', scenario: 'river-town' });
  const p = { manifest: { id: 'example.river-town', version: '1.0.0', dependencies: {} }, content: { scenarios: { 'river-town': { ...structuredClone(DEFAULT_CONTENT.scenarios['wartime-218']), id: 'river-town', name: 'A river town' } }, government: { format: 'constitutions-v1', sources: Object.fromEntries(Object.entries(DATA.sources).filter(([k]) => used.has(k))), constitutions: [record] } } };
  change(p.content.government, p.content.scenarios['river-town']); return p;
}
const { content: _content, ...rules } = (() => { const w = startCampaign('wartime-218'); return w.options; })();
test('a town from a pack is governed by its own record, saved, loaded and replayed', () => {
  const content = resolveContent([readContentPack(writeContentPack(pack()))]);
  const w = createWorld(3, { ...rules, scenario: 'river-town', content });
  assert.equal(recordOf(w).id, 'my-river-town'); assert.ok(titleOf(w, Object.keys(w.constitution.offices)[0]));
  advance(w, 60); assert.equal(stateHash(loadWorld(saveWorld(w))), stateHash(w)); assert.equal(stateHash(playReplay(exportReplay(w))), stateHash(w));
});
for (const [fault, change] of [
  ['absent-holder', g => { g.constitutions[0].phases[g.constitutions[0].firstPhase].offices = g.constitutions[0].phases[g.constitutions[0].firstPhase].offices.slice(1); }],
  ['no scenario', g => { g.constitutions[0].scenario = 'nowhere'; }], ['begins in', (g, s) => { s.startYearBCE = 217; }],
  ['the game already', g => { g.constitutions[0].scenario = 'wartime-218'; }], ['schema:', g => { delete g.constitutions[0].offices; }],
]) test(`a faulty record is refused: ${fault}`, () => { assert.throws(() => resolveContent([pack(change)]), new RegExp(fault)); });
test('without such a pack the content is what it was', () => { assert.equal(Object.hasOwn(DEFAULT_CONTENT, 'government'), false); });
test('a place has one name, and an order may use it', () => {
  const w = startCampaign('cosa-218'); for (const p of placesToGo(w)) assert.equal(journeyNumber(w, placeId(w, p.to)), p.to, p.name);
  const twin = loadWorld(saveWorld(w)), a = command(w, { type: 'visit.go', to: 90 }), b = command(twin, { type: 'visit.go', to: 'place:roma' }); assert.equal(a.ok, b.ok); assert.equal(twin.peers.visit?.to, 90);
  assert.equal(twin.journal.at(-1).command.to, 'place:roma'); assert.equal(stateHash(playReplay(exportReplay(twin))), stateHash(twin));
  assert.equal(command(twin, { type: 'visit.go', to: 'place:atlantis' }).ok, false);
});
