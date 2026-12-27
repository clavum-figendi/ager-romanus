// node tools/compare-bargains.mjs [seed]
// Hold civic choices constant. At each new market a household decides using only
// the findings it has bought. The balance is optional and omitted in every run.
import assert from 'node:assert/strict';
import { startCampaign } from './start-campaign.mjs';
import { advance, command, validateWorld, stateHash, loadWorld, saveWorld } from '../src/sim.js';
import { YEAR } from '../src/polity/state.js';
import { freeParts } from '../src/polity/desk.js';
import { NUNDINAE } from '../src/civil-calendar.js';
import { sealView } from '../src/polity/seal.js';
import { CLAIMS, GOODS } from '../src/polity/seal-lots.js';

const seed = Number(process.argv[2] ?? 240);
const starts = [
  ['alba-fucens-303', {}],
  ['fregellae-209', { era: 1 }],
  ['sicily-agyrium', {}],
  ['corinth-44', {}],
  ['generated-colony', { charter: 'post', year: 180 }]
];
const policies = ['Trust', 'One inquiry', 'Both inquiries', 'Buy support'];

function season(scenario, options, policy) {
  const w = startCampaign(scenario, { ...options, seed });
  const result = { opening: w.constitution.id, year: w.startYearBCE, policy, parts: 0,
    sales: 0, losses: 0, gifts: 0, passed: 0, missed: 0, net: 0 };
  function choose(action) {
    const v = sealView(w);
    const item = [...v.clues, ...v.choices].find(c => c.order.act === action);
    if (!item || item.issue) return false;
    const before = freeParts(w), done = command(w, item.order);
    assert.ok(done.ok, done.message);
    result.parts += before - freeParts(w);
    return true;
  }
  function decide(v) {
    if (policy === 'Trust') return 'trust';
    if (!choose('inspect')) return 'pass';
    const flawed = sealView(w).clues[0].text === GOODS[v.good].bad;
    if (policy === 'Buy support' && flawed) return 'help';
    if (policy !== 'Both inquiries' || !choose('ask')) return flawed ? 'pass' : 'clear';
    const claim = sealView(w).clues[1].text;
    const pledged = CLAIMS.some(([, unpaid]) => claim === unpaid);
    assert.ok(pledged || CLAIMS.some(([paid]) => claim === paid), 'Unrecognised finding');
    if (flawed) return pledged ? 'pass' : 'test';
    return pledged ? 'clear' : 'trust';
  }

  for (let day = 0; day < YEAR; day += NUNDINAE) {
    assert.equal(w.day, day);
    const v = sealView(w);
    let act;
    if (v) {
      act = decide(v);
      if (!choose(act)) act = choose('pass') ? 'pass' : null;
    }
    advance(w);
    if (!act) result.missed++;
    else {
      const row = sealView(w)?.record[0];
      assert.equal(row?.id, v.id, 'Missing settlement for ' + result.opening + ' on day ' + day);
      if (act === 'pass') result.passed++;
      else if (act === 'help') result.gifts++;
      else {
        result.sales++;
        if (row.net < 0) result.losses++;
      }
      result.net += row.net;
    }
    advance(w, NUNDINAE - 1);
    validateWorld(w);
  }
  assert.equal(stateHash(loadWorld(saveWorld(w))), stateHash(w), result.opening);
  assert.equal(result.sales + result.gifts + result.passed + result.missed, YEAR / NUNDINAE);
  return result;
}

console.log('Seed', seed, '· net counts signed sales and gifts only · parts are quarters of a day');
for (const [scenario, options] of starts) console.table(policies.map(p => season(scenario, options, p)));
