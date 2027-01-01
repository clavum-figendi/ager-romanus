import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../src/new-campaign.js';
import { EMPORIA, marketOf, passage } from '../src/realm.js';
import { setRealmPlan, realmPlanCommand, realmPanel } from '../src/realm-ui.js';
import { placesToGo, journeyTo } from '../src/visit.js';
import { routes } from '../src/polity/ventures.js';
import { cityPlan } from '../src/cities.js';
import { validateCommand } from '../src/sim.js';

const port = name => 4 + EMPORIA.findIndex(e => e.name === name);
const western = ['Massalia', 'Carthage', 'Syracuse', 'Tarentum'];

test('the cargo planner, private shipowners and travellers agree on the early routes', () => {
  for (const scenario of ['tarracina-329', 'fregellae-328']) {
    const w = startCampaign(scenario), available = scenario === 'tarracina-329' ? western : [];
    assert.deepEqual(placesToGo(w).filter(p => p.kind === 'port').map(p => p.name), available);
    assert.deepEqual(routes(w, 'ship').map(r => r.name).sort(), available.slice().sort());
    // A selection carried over from a later campaign cannot reopen the port.
    setRealmPlan({ market: port('Delos') });
    assert.equal(realmPlanCommand(w).market, 0);
    const html = realmPanel(w);
    for (const e of EMPORIA) {
      const m = port(e.name), open = available.includes(e.name);
      assert.equal(html.includes(`data-market="${m}"`), open, e.name);
      assert.equal(journeyTo(w, m) !== null, open, e.name);
      assert.equal(passage(w, m, 'sea') !== null, open, e.name);
      assert.doesNotMatch(marketOf(w, m).note, /Ptolemies|Hiero|Hannibal|Caesar|Mithridates/);
    }
  }
  setRealmPlan({ market: 0 });
  const w = startCampaign('tarracina-329', { constitution: false });
  const cargo = { type: 'realm.voyage', mode: 'sea', hired: true, good: '', quantity: 0, back: 'cloth', backQuantity: 10 };
  assert.equal(validateCommand(w, { ...cargo, market: 'place:alexandria' }).code, 'ROUTE');
  assert.ok(validateCommand(w, { ...cargo, market: 'place:syracuse' }).ok);
});

test('wider routes emerge in sequence and wartime closures still apply', () => {
  const w = startCampaign('tarracina-329');
  const open = (name, year) => passage({ ...w, day: (329 - year) * 360 }, port(name), 'sea') !== null;
  for (const [name, year] of [['Alexandria', 273], ['Gades', 240], ['Delos', 166]]) {
    assert.ok(!open(name, year + 1) && open(name, year), name);
  }
  assert.equal(open('Tarentum', 282), false);
  assert.equal(open('Carthage', 264), false);
  assert.ok(passage(startCampaign('colony'), port('Delos'), 'sea'));
});

test('an early visit omits the paired Punic harbours and later monuments and officials', () => {
  for (const name of western) {
    const { pieces, sights } = cityPlan(name, 'port', 329);
    assert.ok(pieces.every(p => !['cothon', 'chains', 'longaltar', 'palace', 'giant'].includes(p.kind)));
    assert.ok(sights.some(s => [s.id].flat().includes('quay')));
    assert.doesNotMatch(JSON.stringify(sights), /Hiero|Fabius|Rhodian|Roman garrison|round dockyard/);
  }
  assert.ok(cityPlan('Carthage', 'port', 160).pieces.some(p => p.kind === 'cothon'));
});
