import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../tools/start-campaign.mjs';
import { POLICIES } from '../tools/compare-policies.mjs';
import { advance, validateWorld, validateCommand, stateHash, saveWorld, loadWorld } from '../src/sim.js';
import { watchProvision, steps } from '../src/polity/position.js';
import { PURPOSES } from '../src/polity/purposes.js';

test('a thin public reserve on the Liris calls for a vote only in war and at a low price', () => {
  for (const id of ['fregellae-328', 'fregellae-209', 'tarracina-329']) {
    const w = startCampaign(id, { seed: 240 });
    const need = () => PURPOSES.stock.need(w);
    w.price = 85;
    w.grain = 4 * w.population - 1;
    w.living.war = null;
    assert.equal(need(), 0);
    w.living.war = 'Second Samnite War';
    if (id === 'fregellae-328') assert.ok(need() >= 20, 'any officer may take up the shortage');
    else assert.equal(need(), 0);
    w.price = 160;
    assert.equal(need(), 0);
    w.price = 159;
    w.grain++;
    assert.equal(need(), 0);
    w.constitution.gap = { day: w.day, press: 22 };
    assert.equal(need(), 18, 'ordinary bread reckoning still applies');
  }
});

test('the steward warns a player with cheap grain nearby, without ordering or drawing from the chest', () => {
  const w = startCampaign('fregellae-328', { seed: 329 });
  Object.assign(w, { grain: w.population, price: 85, treasury: 450 });
  for (const group of w.society.groups) group.food = 100;
  assert.equal(watchProvision(w), null);
  w.living.war = 'Second Samnite War';
  const before = stateHash(w);
  const offer = watchProvision(w);
  assert.ok(offer.command);
  assert.equal(offer.command.purpose, 'stock');
  assert.equal(offer.command.budget, 150);
  assert.equal(validateCommand(w, offer.command).ok, true);
  assert.deepEqual(steps(w).find(s => s.id === 'stores').command, offer.command);
  assert.equal(stateHash(w), before);
  w.treasury = 100;
  assert.equal(watchProvision(w).panel, 'books');
  w.constitution.gap = { day: w.day + 1, press: 20 };
  assert.equal(watchProvision(w), null);
});

test('the watch at Fregellae can eat from a paid stock decree even when households have enough', () => {
  const w = startCampaign('fregellae-328', { seed: 240 });
  let bought = false, lowest = Infinity;
  // With no demand for a public reserve the last ration ran out in 322 BCE.
  for (let year = 328; year >= 321; year--) {
    for (let month = 0; month < 12; month++) {
      for (let step = 0; step < 6; step++) {
        POLICIES['follows the steward'](w);
        advance(w, 5);
        lowest = Math.min(lowest, w.grain);
      }
      bought ||= w.constitution.decrees.some(d => d.terms.purpose === 'stock' && d.spent > 0);
      const g = w.stats.grainLedger;
      assert.equal(w.grain, g.initial + g.harvest + g.imports - g.releases - g.rations - g.festivals - g.aid - g.losses);
    }
    assert.equal(validateWorld(w), true);
  }
  assert.ok(bought);
  assert.ok(lowest > 0);
  assert.ok(w.settlement.realm.garrison > 0);
  assert.equal(stateHash(loadWorld(saveWorld(w))), stateHash(w));
});
