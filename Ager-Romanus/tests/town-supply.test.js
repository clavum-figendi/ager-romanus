import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { advance, command, createWorld, removableWork, stateHash } from '../src/sim.js';
import { canonicalHash } from '../src/kernel.js';
import { docketCase, DOCKET_SITES } from '../src/docket.js';
import { streetCase } from '../src/street-business.js';
import { cityDiagnostics } from '../src/city-ui.js';
import { foodSummary } from '../src/food-summary.js';
import { townSupply, supplyFault } from '../src/town-supply.js';
import { removalWarning, supplyPanel } from '../src/town-supply-ui.js';
import { loadRustCore } from '../src/wasm-core.js';
import { scenarios, startCampaign } from '../tools/start-campaign.mjs';

const raze = (w, wanted, order = c => command(w, c)) => { for (const t of w.map.tiles) for (let i = 0; i < 2; i++) { const kind = removableWork(w, t); if (kind && wanted(kind)) order({ type: 'demolish', tile: t.id }); } return w; };
const worst = (w, months) => { let least = 100; for (let m = 0; m < months; m++) { advance(w, 30); least = Math.min(least, foodSummary(w)); } return least; };

test('every town opens fully supplied, and starves when its streets and works go', () => {
  for (const scenario of scenarios) {
    const w = startCampaign(scenario), s = townSupply(w);
    assert.deepEqual([s.share, s.water], [100, 100], scenario);
    assert.ok(w.grain <= s.room, `${scenario}: the reserve is under cover`);
    raze(w, () => true);
    assert.equal(townSupply(w).share, 45, scenario);
    assert.ok(worst(w, 4) < 60, `${scenario}: hunger within four months`);
    assert.ok(w.events.some(e => e.title === 'Bread is not reaching the table'), scenario);
  }
});

test('the market alone is enough to break supply, and the player is told before and after', () => {
  const w = startCampaign('cosa-218'), market = w.map.tiles.find(t => t.building?.type === 'market').id, inland = raze(startCampaign('fregellae-209'), kind => kind === 'cistern');
  assert.match(removalWarning(w, market), /Bread falls to 72%/);
  assert.match(removalWarning(inland, inland.map.tiles.find(t => t.building?.type === 'well').id), /health/);
  assert.equal(removalWarning(w, w.map.tiles.find(t => removableWork(w, t) === 'road' && removalWarning(w, t.id) === '').id), '');
  raze(w, kind => kind === 'market');
  assert.match(supplyFault(townSupply(w)), /only the stalls in the forum sell bread/);
  assert.match(supplyPanel(w), /72% of the usual bread/);
  assert.ok(cityDiagnostics(w).some(d => d.key === 'no-market' && d.tiles.length > 20));
});

test('grain beyond the granaries spoils', () => {
  const keep = startCampaign('colony'), open = raze(startCampaign('colony'), kind => kind === 'granary');
  for (const w of [keep, open]) advance(w, 30);
  assert.ok(keep.stats.grainLedger.losses < 10 && open.stats.grainLedger.losses > 380);
});

test('towns differ in their first shortage, and content without the rule keeps the earlier one', () => {
  const first = scenarios.map(s => { const w = startCampaign(s); advance(w, 90); return w.civic.roll.market.reduce((n, m) => n + m.need - m.fed, 0); });
  assert.ok(new Set(first).size >= 10, first.join());
  const w = startCampaign('cosa-218'), { hash: _hash, ...content } = structuredClone(w.content), initial = content.scenarios['cosa-218'].initial;
  delete initial.townSupply; delete initial.purses; content.hash = canonicalHash(content);
  const before = createWorld(w.seed, { ...w.options, content });
  assert.equal(townSupply(before), null); assert.equal(supplyPanel(before), ''); assert.equal(removalWarning(before, 0), '');
  assert.ok(worst(raze(before, () => true), 12) > 90);
});

test('wet ground gathers in hollows, away from rock', () => {
  for (const scenario of ['cosa-218', 'colony', 'aquileia-181']) {
    const { tiles, width } = startCampaign(scenario).map, marsh = tiles.filter(t => t.ground === 'marsh');
    const lone = marsh.filter(t => ![-1, 1, -width, width].some(d => tiles[t.id + d]?.ground === 'marsh')).length;
    assert.ok(marsh.length > 60 && lone * 5 < marsh.length, `${scenario}: ${lone} of ${marsh.length} alone`);
    assert.ok(marsh.every(t => ![-1, 1, -width, width].some(d => tiles[t.id + d]?.terrain === 'hill')), scenario);
  }
});

test('the council hears a new dispute every four months for the whole term', () => {
  const w = startCampaign('brundisium-244'), sites = new Set();
  let last = 0;
  for (let day = 10; day <= 1440; day += 10) {
    advance(w, 10);
    // He owes the town its games, and answers for lost raids: this one is kept in favour, or he would soon be out of office and hear no disputes.
    for (const f of w.factions) f.support = Math.max(f.support, 60);
    if (day % 360 === 200) ['comedy', 'circus'].some(show => command(w, { type: 'games.open', show, purse: 0, grant: false, bread: false }).ok);
    const h = streetCase(w);
    if (h) { last = w.day; sites.add(h.site); }
    if (h && !h.wait) [1, 2].some(choice => command(w, { type: 'civic.case', site: h.site, stage: h.stage, choice }).ok);
  }
  assert.ok(last > 1300 && sites.size >= 10, `${sites.size} disputes, the last on day ${last}`);
  const homes = w.civic.roll.pleas.filter(p => p.kind.startsWith('household-')).map(p => p.home);
  assert.ok(homes.length >= 9 && new Set(homes).size <= 6, `the same households return: ${homes.length} times, ${new Set(homes).size} homes`);
  assert.equal(docketCase({ ...w, day: 60 }, []), null);
  assert.equal(new Set(DOCKET_SITES).size, DOCKET_SITES.length);
});

test('both engines agree on a town cut off from its fields', async () => {
  const core = await loadRustCore(readFileSync(new URL('../src/wasm/ager_core.wasm', import.meta.url)));
  for (const scenario of ['colony', 'cosa-218', 'sicily-agyrium']) {
    const { civicRevision: _civic, ...options } = startCampaign(scenario).options, content = startCampaign(scenario).content;
    const js = createWorld(240, { ...options, content }), rust = core.createWorld(240, { ...options, content });
    assert.equal(rust.stateHash(), stateHash(js), `${scenario}: opening`);
    for (const kinds of [['market'], ['granary', 'road'], ['well']]) {
      raze(js, k => kinds.includes(k), c => { if (command(js, c).ok) assert.ok(rust.command(c).ok); });
      for (let m = 0; m < 5; m++) { advance(js, 30); rust.advance(30); }
      assert.equal(rust.stateHash(), stateHash(js), `${scenario}: without ${kinds}`);
    }
  }
});

test('the quarterly disputes are painted, announced on the goals card and answered for by grown men', async () => {
  const { goalsCard } = await import('../src/lessons-ui.js'), { docketPanel } = await import('../src/civic-ui.js'), { spokesman } = await import('../src/residents.js');
  const w = startCampaign('colony');
  assert.equal(w.options.civicRevision, 'civic-v6');
  let sittings = 0;
  for (; w.day < 1300; advance(w, 5)) {
    w.treasury = 3000;
    for (const f of w.factions) f.support = 80;
    const dispute = streetCase(w);
    if (!dispute || dispute.wait || !DOCKET_SITES.includes(dispute.site)) continue;
    sittings++;
    assert.match(docketPanel(w), /<img src="data:image/);
    assert.ok(goalsCard(w, {}, { campaigns: {} }).includes(dispute.title));
    assert.equal(Number(spokesman(w, { kind: dispute.kind }).name.match(/\d+$/)[0]) % 2, 1);
    assert.ok(command(w, { type: 'civic.case', site: dispute.site, stage: dispute.stage, choice: 2 }).ok);
  }
  assert.ok(sittings >= 16, `${sittings} sittings`);
  w.authority.spend = false;
  assert.doesNotMatch(goalsCard(w, {}, { campaigns: {} }), /story-link/);
});
