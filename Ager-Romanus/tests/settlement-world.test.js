import test from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../src/sim.js';
import { expandedContent } from '../src/expansion.js';
import { frontierContent } from '../src/frontier-cities.js';
import { bundledContent } from '../src/bundled-content.js';
import { SETTLEMENT_REVISION } from '../src/settlement.js';
import { WORLD_PETITION_CHOICES, contingent, defenceOf, strategicMarkers, muleLoad, DIFFICULTIES } from '../src/settlement-world.js';
import { worldPanel, healthPanel, animalsPanel } from '../src/settlement-world-ui.js';

const content = expandedContent(frontierContent(bundledContent()));
const RULES = { rules: 'living', contractRevision: 'contracts-v1', evidenceProfile: 'mediterranean-v1', chronicleRevision: 'local-v1' };
const town = (scenario = 'cosa-218', seed = 5, extra = {}) => sim.createWorld(seed, { scenario, content, ...RULES, settlementRevision: 'settlement-v4', ...extra });
const until = (w, test, days = 720) => { for (let d = 0; d < days && !test(w); d += 30) sim.advance(w, 30); return test(w); };
const decision = (w, kind) => w.decisions.find(d => d.kind === kind);
const answer = (w, kind, choice) => sim.command(w, { type: 'decide', id: decision(w, kind).id, choice });

test('v6 is the default; difficulty and information are v4 options; v3 campaigns carry no world state', () => {
  assert.equal(SETTLEMENT_REVISION, 'settlement-v6');
  const w = town();
  assert.deepEqual(Object.keys(w.settlement.world).sort(), ['arrears', 'enslaved', 'epidemic', 'livestock', 'mules', 'murrain', 'nextThreat', 'owed', 'relations', 'repelled', 'repute', 'threats', 'transhumance', 'war']);
  assert.equal(w.settlement.world.relations.length, w.neighbors.length);
  assert.ok(w.settlement.world.enslaved > 0);
  assert.equal(sim.validateWorld(w), true);
  const easy = town('cosa-218', 5, { difficulty: 'easy' }), hard = town('cosa-218', 5, { difficulty: 'hard', information: 'strict' });
  assert.equal(easy.treasury - w.treasury, DIFFICULTIES.easy.treasury);
  assert.equal(hard.treasury, Math.max(0, w.treasury + DIFFICULTIES.hard.treasury));
  assert.throws(() => sim.createWorld(5, { scenario: 'cosa-218', content, ...RULES, settlementRevision: 'settlement-v3', difficulty: 'hard' }), /needs Towns & trades v4/);
  assert.throws(() => town('cosa-218', 5, { difficulty: 'brutal' }), /Unknown difficulty/);
  const v3 = sim.createWorld(5, { scenario: 'cosa-218', content, ...RULES, settlementRevision: 'settlement-v3' });
  assert.equal(Object.hasOwn(v3.settlement, 'world'), false);
  sim.advance(v3, 720);
  assert.ok(!v3.decisions.some(d => Object.hasOwn(WORLD_PETITION_CHOICES, d.kind)));
  assert.equal(sim.validateWorld(v3), true);
  assert.equal(sim.stateHash(sim.playReplay(sim.exportReplay(hard))), sim.stateHash(hard));
});

test('threats: scouts warn, a mustered militia with towers drives raiders off, an unready town is plundered', () => {
  let w;
  for (let seed = 1; seed < 30; seed++) { w = town('cosa-218', seed, { difficulty: 'hard' }); if (until(w, x => decision(x, 'threat'), 1080)) break; }
  const t = w.settlement.world.threats[0];
  assert.ok(t && decision(w, 'threat'));
  assert.match(decision(w, 'threat').text, /strong/);
  w.grain = Math.max(w.grain, 500);
  assert.ok(answer(w, 'threat', 'muster').ok);
  assert.equal(t.prepared, 'muster');
  // A band making for the town itself (field raids are met by the men sent out, tested below).
  if (t.target !== 'coast') Object.assign(t, { target: 'town', site: 0 });
  t.strength = Math.min(t.strength, defenceOf(w, t));
  const repelled = w.settlement.world.repelled;
  sim.advance(w, t.arrives - w.day + 30);
  assert.equal(w.settlement.world.repelled, repelled + 1);
  assert.ok(w.events.some(e => e.title === 'Raiders driven off'));
  assert.equal(sim.validateWorld(w), true);
  // The same seed, left unanswered and overwhelmed, is plundered.
  const v = town('cosa-218', w.seed, { difficulty: 'hard' });
  until(v, x => decision(x, 'threat'), 1080);
  Object.assign(v.settlement.world.threats[0], { strength: 80 }, v.settlement.world.threats[0].target === 'coast' ? {} : { target: 'town', site: 0 });
  sim.advance(v, v.settlement.world.threats[0].arrives - v.day + 30);
  assert.equal(v.settlement.world.threats.length <= 1, true);
  assert.ok(v.events.some(e => /Brigands raid|Pirates strike|Foragers strip/.test(e.title)));
  assert.ok(!v.decisions.some(d => d.kind === 'threat' && !v.settlement.world.threats.length));
  assert.equal(sim.validateWorld(v), true);
});

test('neighbours remember: aid builds dependence, slights become resentment, and both fade', () => {
  const w = town('fregellae-209', 4);
  const r = w.settlement.world.relations[1], n = w.neighbors[1];
  n.memories.push({ day: w.day, action: 'aid' });
  sim.advance(w, 30);
  assert.equal(r.dependence, 30);
  n.trust -= 20;
  sim.advance(w, 30);
  assert.ok(r.resentment >= 25, 'lost trust turns into resentment');
  const peak = r.resentment;
  sim.advance(w, 360);
  assert.ok(r.resentment < peak, 'grudges fade');
  assert.equal(sim.validateWorld(w), true);
});

test('Latin contingents: supplying satisfies Rome, pleading hardship doubles the next call', () => {
  const w = town('cosa-218', 9);
  assert.ok(until(w, x => decision(x, 'contingent'), 800));
  assert.match(decision(w, 'contingent').text, /formula/);
  w.authority.spend = true; w.treasury = Math.max(w.treasury, 3000); w.grain = Math.max(w.grain, 3000);
  assert.ok(answer(w, 'contingent', 'defer').ok);
  assert.equal(w.settlement.world.arrears, 1);
  assert.ok(until(w, x => decision(x, 'contingent'), 400));
  const text = decision(w, 'contingent').text, grain = w.grain, need = contingent(w).grain;
  assert.match(text, /doubled/); assert.equal(need, Math.ceil(w.living.tally.startPopulation / 4) * 2, 'by the lists of the new year, not by who has come since');
  assert.match(text, new RegExp(`Rome asks for ${need} grain`), 'what was asked is what is paid');
  assert.ok(answer(w, 'contingent', 'supply').ok);
  assert.equal(w.grain, grain - need);
  assert.equal(w.settlement.world.arrears, 0);
  assert.equal(sim.validateWorld(w), true);
  // Ostia is a citizen colony with no Latin contingent.
  const o = town('colony', 9); sim.advance(o, 800);
  assert.ok(!o.events.some(e => e.title === 'Rome calls for the colony’s contingent'));
});

test('pestilence, murrain and Etna arrive with petitions; recorded plague years are dated', () => {
  const w = town('fregellae-209', 3);
  sim.advance(w, 360 + 120);
  assert.equal(w.settlement.world.epidemic?.source, 'Livy 27.23', 'the plague of 208 BCE');
  assert.ok(decision(w, 'pestilence'));
  const health = w.health;
  w.authority.spend = true; w.treasury = Math.max(w.treasury, 500);
  assert.ok(answer(w, 'pestilence', 'supplicatio').ok);
  sim.advance(w, 30);
  assert.ok(w.health <= health);
  sim.advance(w, 120);
  assert.equal(w.settlement.world.epidemic, null);
  const s = town('sicily-agyrium', 2);
  sim.advance(s, (73 - 44) * 360 + 60);
  assert.ok(s.events.some(e => e.title === 'Etna erupts'));
  assert.equal(sim.validateWorld(s), true);
});

test('animals, mules and the drove roads; enslaved labour and captives', () => {
  const w = town('fregellae-209', 6);
  const coins = w.treasury;
  assert.ok(coins >= 400 && w.authority.spend);
  assert.equal(muleLoad(w), 40);
  assert.ok(sim.command(w, { type: 'settlement.mules', count: 10 }).ok);
  assert.equal(w.treasury, coins - 400); assert.equal(muleLoad(w), 140);
  assert.equal(sim.command(w, { type: 'settlement.mules', count: 21 }).code, 'MALFORMED');
  assert.ok(sim.command(w, { type: 'settlement.transhumance', enabled: true }).ok);
  const sheep = w.herds[1].count, pigs = w.settlement.world.livestock.pigs;
  sim.advance(w, 300);
  assert.ok(w.settlement.world.livestock.pigs > pigs);
  assert.ok(w.events.some(e => e.title === 'The flocks come home'));
  assert.ok(w.herds[1].count > 0 && sheep > 0);
  // 209 BCE: Tarentum's captives come to market.
  const c = town('fregellae-209', 6);
  assert.ok(until(c, x => decision(x, 'captives'), 200));
  const enslaved = c.settlement.world.enslaved;
  assert.ok(answer(c, 'captives', 'allow').ok);
  assert.ok(c.settlement.world.enslaved > enslaved);
  assert.equal(sim.validateWorld(c), true);
  assert.equal(sim.stateHash(sim.playReplay(sim.exportReplay(w))), sim.stateHash(w));
});

test('the strategic map follows the day, and strict information shows last year’s reports', () => {
  const w = town('fregellae-209', 1), strict = town('fregellae-209', 1, { information: 'strict' });
  assert.deepEqual(strategicMarkers(w).find(m => m.label === 'Hannibal’s army'), { label: 'Hannibal’s army', kind: 'army', lon: 15.8, lat: 40.6 });
  assert.ok(strategicMarkers(strict).some(m => m.label === 'Hannibal’s army (last reported)'));
  const s = town('sicily-agyrium', 1);
  assert.deepEqual(strategicMarkers(s).map(m => m.label).sort(), ['King Mithridates', 'Pirate squadrons']); s.day = 120; // Spartacus broke out in the summer of 73.
  assert.deepEqual(strategicMarkers(s).map(m => m.label).sort(), ['King Mithridates', 'Pirate squadrons', 'Spartacus']);
  for (const panel of [healthPanel, animalsPanel]) { assert.match(panel(strict), /≈/); assert.doesNotMatch(panel(w), /≈/); }
  assert.doesNotMatch(worldPanel(w), /Pigs|Enslaved|epidemic/, 'the neighbours page speaks of neighbours only');
});
