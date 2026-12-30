// The parts of a town that are not decrees: contracts, fields, cargoes, quarters, anger, an audience, streets.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../tools/start-campaign.mjs';
import { advance, command, exportReplay, loadWorld, playReplay, saveWorld, stateHash, validateCommand } from '../src/sim.js';
import { townSupply } from '../src/town-supply.js';
import { touchBuilt } from '../src/built.js';
import { holdersOf, you } from '../src/polity/state.js';
import { award, contractsDay, tender } from '../src/polity/contracts.js';
import { openCases } from '../src/polity/desk.js';
import { PLANS, bearing, harvestDay } from '../src/polity/fields.js';
import { answers, seedUnrest, unrestMonth } from '../src/polity/unrest.js';
import { askIssue, plead } from '../src/polity/audience.js';
import { billetsDay } from '../src/polity/billets.js';
import { atSea, consignments, merchantsDay } from '../src/polity/merchants.js';
import { annals, feasts, posts } from '../src/polity/registers.js';
import { polityPanel } from '../src/polity-ui.js';
import { realmPanel, setRealmTab } from '../src/realm-ui.js';

const quiet = (more = {}) => ({ report() {}, refresh() {}, open: () => true, pay() {}, purse: w => w.society.groups[0], ...more });
const cosa = more => startCampaign('cosa-218', { era: 1, ...more });

// ── Contracts ──
function called(flaw) {
  const w = cosa(), site = w.map.tiles.find(t => t.owner === 'public' && !t.building && !t.road && t.terrain === 'grass'), man = w.people.find(p => p.interest === 'traders').id;
  const d = { id: 900, caseId: null, affair: 'works', proposer: you(w), decidedBy: [], terms: { purpose: 'water', place: null, limit: 0, used: 0 }, budget: 300, spent: 0, until: 400, closed: false, fund: 'public', rebate: 1 }; w.constitution.decrees.push(d);
  const act = (x, who, c) => { x.treasury -= 77; d.spent += 77; x.map.tiles[c.tile].building = { type: c.building, progress: 0, level: 1, condition: 100, work: 0, required: 30, started: x.day, private: false }; touchBuilt(x); return { ok: true }; };
  const ctx = quiet({ act }), x = w.constitution.contracts[tender(w, holdersOf(w, 'praetor')[0]?.holder ?? man, { type: 'build', tile: site.id, building: 'well' }, d, ctx) && w.constitution.contracts.length - 1];
  x.state = 'bidding'; x.bids = [{ person: man, price: 101, days: 30, surety: null, flaw }]; return { w, d, x, ctx, site };
}
test('half the price is paid in advance and half when the work is approved, and the decree is charged with the agreed price', () => {
  const { w, d, x, ctx, site } = called(false), chest = w.treasury; award(w, x, 0, ctx);
  assert.equal(x.state, 'running'); assert.equal(chest - w.treasury, 51); assert.equal(d.spent, 101);
  w.map.tiles[site.id].building.progress = 100; w.map.tiles[site.id].building.work = 30; w.day++; contractsDay(w, ctx); assert.equal(x.state, 'shown');
  contractsDay(w, ctx); assert.equal(x.state, 'done'); assert.equal(chest - w.treasury, 101); assert.equal(x.cracks, null);
});
test('bad mortar approved comes back as a crack, and a work sent back is mended', () => {
  const { w, x, ctx, site } = called(true); award(w, x, 0, ctx); const b = w.map.tiles[site.id].building; b.progress = 100; b.work = 30; contractsDay(w, ctx); contractsDay(w, ctx);
  assert.ok(x.cracks > w.day); w.day = x.cracks; contractsDay(w, ctx); assert.ok(b.condition <= 40);
});
test('a public work is let: nobody builds it on the day it is ordered, and rival magistrates do the same', () => {
  const w = startCampaign('puteoli-194', { seed: 99 }); advance(w, 500); const done = w.constitution.contracts.filter(x => x.state === 'done');
  assert.ok(done.length >= 2); assert.ok(done.every(x => x.bids.length >= 2 && x.paid > 0 && x.man)); assert.ok(w.constitution.contracts.every(x => x.paid <= x.price)); saveWorld(w);
});

// ── Fields ──
test('a field explains its crop: wet years drown the low end, dry ones burn the slope', () => {
  const w = cosa(), [low, , steep] = w.country[0].fields;
  assert.ok(bearing(w, low, { wet: 30 }).yield < bearing(w, low, { wet: 0 }).yield); assert.match(bearing(w, { ...low, drain: 20 }, { wet: 35 }).why, /under water/);
  assert.ok(bearing(w, steep, { wet: -30 }).yield < bearing(w, steep, { wet: 0 }).yield); assert.ok(bearing(w, low, { wet: 0, hands: 40 }).yield < bearing(w, low, { wet: 0 }).yield);
});
test('written instructions show next year whether they were followed, and only on your own land', () => {
  const w = cosa(), mine = w.country[0].fields.findIndex(f => f.tenure === 'yours'), other = w.country[0].fields.findIndex(f => f.tenure !== 'yours');
  assert.equal(validateCommand(w, { type: 'polity.field', district: 0, field: other, plan: 'rest' }).ok, false);
  assert.ok(command(w, { type: 'polity.field', district: 0, field: mine, plan: 'rest' }).ok); const soil = w.country[0].fields[mine].soil;
  advance(w, 360 + harvestDay(w) + 1); const f = w.country[0].fields[mine]; assert.equal(f.last.plan, 'rest'); assert.equal(typeof f.last.kept, 'boolean');
  assert.equal(f.soil > soil, w.country[0].fields[mine].kept); assert.match(polityPanel(w, 'country'), f.last.kept ? /were followed/ : /were not followed/);
  assert.equal(stateHash(playReplay(exportReplay(w))), stateHash(w));
});
test('the mountains, the Po plain and Africa do not reap on one day', () => {
  const day = s => harvestDay(startCampaign(s)); const alba = day('alba-fucens-303'), po = day('placentia-218'), africa = day('carthage-122');
  assert.ok(africa < po && po < alba); assert.ok(Object.values(PLANS).every(p => p.name && p.text));
});

// ── Cargoes ──
test('money lent on a voyage comes back with the ship and is gone with it', () => {
  const run = lost => {
    const w = cosa(), m = w.constitution.merchants.find(x => x.ship), paid = [], pay = (_, n) => paid.push(-n);
    assert.ok(command(w, { type: 'polity.stake', merchant: m.person, coins: 40 }).ok); const s = w.constitution.stakes[0]; s.cargo = 7; m.capital = 500;
    w.constitution.cargoes.push({ id: 7, owner: m.person, good: 'cloth', quantity: 40, coins: 200, from: 'Massalia', port: 0, left: 0, due: 0, risk: 9, state: 'under way', note: lost ? '' : 'Seen off Elba' });
    if (lost) { let id = 7; while (true) { w.seed = id; const c = w.constitution.cargoes.at(-1); Object.assign(c, { state: 'under way', due: 0, note: '' }); w.constitution.stakes = [{ ...s }]; merchantsDay(w, quiet({ pay })); if (c.state === 'lost') break; paid.length = 0; if (id++ > 4000) throw new Error('no storm'); } } else merchantsDay(w, quiet({ pay }));
    return paid.reduce((a, b) => a + b, 0);
  };
  assert.equal(run(false), 52); assert.equal(run(true), 0);
});
test('everything on its way is in one list, whoever owns it', () => {
  const w = cosa(); advance(w, 200); const list = consignments(w); assert.ok(list.length); for (const x of list) assert.ok(x.id && x.owner && x.what && x.from && Number.isInteger(x.due), JSON.stringify(x));
  assert.equal(list.filter(x => x.id.startsWith('cargo-')).length, w.constitution.merchants.filter(m => atSea(w, m.person)).length);
});

// ── Quarters, anger, the senate ──
test('an army in every house costs the poor more than a camp outside, and leaves receipts either way', () => {
  const run = where => { const w = cosa(), told = [], ctx = quiet({ report: (...a) => told.push(a[1]) }); w.settlement.realm.quartered = 100; const poor = w.cohorts[0].wealth; for (w.day = 1; w.day <= 100; w.day++) { billetsDay(w, ctx); if (w.constitution.billet) w.constitution.billet.where = where; } assert.ok(told.includes('What the army left')); assert.equal(w.constitution.billet, null); assert.ok(w.constitution.receipts.at(-1).coins > 0); return poor - w.cohorts[0].wealth; };
  assert.ok(run('houses') > run('camp'));
});
test('anger climbs a step at a time, and an answer brings it down; a broken promise costs two steps', () => {
  const w = cosa(), stages = [], ctx = quiet({ open() {} }); w.constitution.unrest = seedUnrest(w); for (const g of w.society.groups) if (g.cohort < 2) { g.food = 20; g.debt = g.count * 30; } w.factions[0].support = 10;
  for (let i = 0; i < 4; i++) { w.day += 30; unrestMonth(w, ctx); stages.push(w.constitution.unrest.stage); } assert.deepEqual(stages, [1, 2, 3, 4]);
  answers.promise(w); assert.equal(w.constitution.unrest.stage, 3); w.day += 30; unrestMonth(w, ctx); assert.equal(w.constitution.unrest.stage, 3, 'a promise buys time'); w.day += 120; unrestMonth(w, ctx); assert.equal(w.constitution.unrest.stage, 5);
  answers.grant(w); assert.equal(w.constitution.unrest.stage, 2); assert.equal(w.fate.town, null);
});
test('a rising needs three to end a town, each after a warning', () => {
  const w = cosa(), ctx = quiet(); for (const g of w.society.groups) if (g.cohort < 2) { g.food = 5; g.debt = g.count * 40; } w.factions[0].support = 0; w.constitution.unrest = { ...seedUnrest(w), stage: 5 }; let risings = 0;
  while (!w.fate.town && w.day < 3000) { w.day += 30; unrestMonth(w, ctx); if (w.constitution.unrest.risings > risings) { risings++; if (risings < 3) assert.equal(w.fate.town, null); } } assert.equal(w.fate.town?.kind, 'rising'); assert.ok(w.fate.town.causes.length >= 3);
});
test('the senate hears nobody without letters and a friend, and may send him on or say nothing', () => {
  const w = cosa(); assert.match(askIssue(w), /letters/); w.constitution.decrees.push({ id: 901, affair: 'spend', terms: { purpose: 'embassy' }, until: 90 }); for (const f of w.settlement.realm.rome.friends) f.favour = 10; assert.match(askIssue(w), /friend/);
  w.settlement.realm.rome.friends[0].favour = 60; assert.equal(askIssue(w), ''); const seen = new Set();
  for (let i = 0; i < 80; i++) { w.day = i; w.settlement.realm.rome.influence = 30; w.constitution.audience = { asked: 0, sponsor: 'A friend', meets: 0, state: 'called', want: null }; plead(w, 'honour', 0, quiet()); seen.add(w.constitution.audience.state); } assert.deepEqual([...seen].sort(), ['granted', 'referred', 'unanswered']);
});
test('an embassy to Rome waits for its day and is heard there', () => {
  const w = cosa({ seed: 5 }); w.constitution.decrees.push({ id: 901, caseId: null, affair: 'spend', proposer: you(w), decidedBy: [], terms: { purpose: 'embassy', place: null, limit: 0, used: 0 }, budget: 90, spent: 0, until: 90, closed: true, fund: 'public', rebate: 0 }); w.settlement.realm.rome.friends[0].favour = 60;
  assert.ok(command(w, { type: 'visit.go', to: 'place:roma' }).ok); advance(w, w.peers.visit.arrive - w.day); assert.ok(command(w, { type: 'visit.act', act: 'senate' }).ok);
  for (let i = 0; i < 45 && !openCases(w).some(c => c.kind === 'hearing'); i++) advance(w, 1); const c = openCases(w).find(x => x.kind === 'hearing'); assert.ok(c, 'the day came'); assert.equal(w.peers.visit.home, null);
  assert.ok(command(w, { type: 'polity.case', case: c.id, way: 'decide', option: 'honour', person: '' }).ok); assert.ok(['granted', 'referred', 'unanswered'].includes(w.constitution.audience.state)); loadWorld(saveWorld(w));
});

// ── Streets ──
test('bread is reached by the streets: cut them, and houses that lie near go without', () => {
  const w = startCampaign('fregellae-209'), before = townSupply(w); assert.ok(before.worst.bread); assert.ok(before.served > 0);
  for (const t of w.map.tiles) if (t.road) { t.road = false; } w.day++; const after = townSupply(w); assert.ok(after.served < before.served, 'open ground costs three times as much'); assert.match(polityPanel(cosa(), 'books'), /Merchants/);
});

// ── Registers ──
test('one roster, one calendar of feasts and one book of annals', () => {
  const w = cosa(); advance(w, 260); const r = posts(w); assert.ok(r.total > 0 && r.night.some(p => p.id === 'gates')); assert.equal(r.total, r.wall.reduce((n, p) => n + p.men, 0));
  const f = feasts(w); assert.ok(f.ahead.length >= 10); assert.deepEqual(f.ahead.map(x => x.day), f.ahead.map(x => x.day).sort((a, b) => a - b)); assert.equal(feasts(startCampaign('sicily-agyrium')).ahead.length, 0, 'a Greek city keeps its own');
  const { person } = f.office; assert.ok(person); w.people = w.people.filter(p => p.id !== person); assert.equal(feasts(w).office.person, null, 'the dead see to no rites'); assert.ok(feasts(w).ahead.every(x => x.president !== person)); setRealmTab('gods'); assert.doesNotMatch(realmPanel(w), /no longer here/);
  const a = annals(w); assert.ok(a.length && a.every((x, i) => !i || a[i - 1].day >= x.day)); assert.ok(polityPanel(w, 'annals').length > 200);
  for (const [tab, words] of [['arms', /By night/], ['gods', /The festal year/]]) { setRealmTab(tab); assert.match(realmPanel(w), words); }
});
