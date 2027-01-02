import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../src/new-campaign.js';
import { advance, command } from '../src/sim.js';
import { contingent, resolveWorldDecision } from '../src/settlement-world.js';
import { seenByYou } from '../src/polity/desk.js';

const levy = w => w.decisions.find(d => d.kind === 'contingent');
const later = /formula|Livy|Polybius|paymaster|209 BCE|204 BCE|Rome feeds|twelve colonies/i;

test('the first Liris calls recount a local scene and charge the treasury alone under government', () => {
  const w = startCampaign('fregellae-328');
  advance(w, 60);
  const first = levy(w);
  const c = w.desk.cases.find(c => c.data.decision === first.id);
  assert.ok(command(w, { type: 'polity.case', case: c.id, way: 'go', option: '', person: '' }).ok);
  assert.match(seenByYou(w, c)[0].claim, /shield/);
  const accounts = new Set();
  for (let i = 0; i < 4; i++) {
    if (i) advance(w, 360);
    const d = levy(w);
    assert.doesNotMatch(JSON.stringify(d), later);
    assert.doesNotMatch(JSON.stringify(d), /grain/);
    assert.ok(d.text.includes(contingent(w).coins + ' coins'));
    accounts.add(d.text.split('.')[0]);
  }
  assert.equal(accounts.size, 4);
  const { treasury, grain } = w, cost = contingent(w);
  let report;
  resolveWorldDecision(w, levy(w), 'supply', { report: (_area, _title, text) => { report = text; } });
  assert.equal(w.treasury, treasury - cost.coins);
  assert.equal(w.grain, grain);
  assert.ok(report.includes(cost.coins + ' coins'));
  assert.doesNotMatch(report, /paymaster|grain/);
});

test('the Liris call without government quotes the full grain and coin cost after deferral', () => {
  const w = startCampaign('fregellae-328', { constitution: false });
  advance(w, 60);
  assert.doesNotMatch(JSON.stringify(levy(w)), later);
  assert.ok(command(w, { type: 'decide', id: levy(w).id, choice: 'defer' }).ok);
  advance(w, 360);
  const { grain, treasury } = w, cost = contingent(w), d = levy(w);
  assert.doesNotMatch(JSON.stringify(d), later);
  assert.ok(d.text.includes(cost.grain + ' measures of grain and ' + cost.coins + ' coins'));
  assert.match(d.text, /twice/);
  assert.equal(cost.grain, Math.ceil(w.living.tally.startPopulation / 4) * 2);
  w.authority.spend = true;
  assert.ok(command(w, { type: 'decide', id: d.id, choice: 'supply' }).ok);
  assert.equal(w.grain, grain - cost.grain);
  assert.equal(w.treasury, treasury - cost.coins);
});
