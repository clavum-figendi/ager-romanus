import test from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../src/sim.js';
import { expandedContent } from '../src/expansion.js';
import { frontierContent } from '../src/frontier-cities.js';
import { bundledContent } from '../src/bundled-content.js';
import { settlementContent } from '../src/settlement.js';
import { STORY_PETITIONS, nameOf, goalProgress, careerScore, RANKS } from '../src/settlement-story.js';
import { storyPanel } from '../src/settlement-story-ui.js';

const content = expandedContent(frontierContent(bundledContent()));
const RULES = { rules: 'living', contractRevision: 'contracts-v1', evidenceProfile: 'mediterranean-v1', chronicleRevision: 'local-v1' };
const town = (scenario = 'cosa-218', seed = 5, revision = 'settlement-v3') => sim.createWorld(seed, { scenario, content, ...RULES, settlementRevision: revision });
const until = (w, kind, days = 720) => { for (let d = 0; d < days && !w.decisions.some(x => x.kind === kind); d += 30) sim.advance(w, 30); return w.decisions.find(x => x.kind === kind); };
const answer = (w, kind, choice) => sim.command(w, { type: 'decide', id: w.decisions.find(d => d.kind === kind).id, choice });

test('v3 adds people, goals, a career and arcs; v2 campaigns carry none', () => {
  const w = town('sicily-agyrium');
  const st = w.settlement.story;
  assert.deepEqual(st.people.map(p => p.role), ['patron', 'rival', 'priest', 'trader']);
  assert.equal(nameOf(w, 'patron'), 'Claudius Marcellus');
  assert.equal(nameOf(w, 'rival'), w.society.actors.find(a => a.id === 'fabia').name, 'the rival is the town’s own candidate');
  assert.deepEqual(st.arcs.map(a => a.id), ['verres', 'henna']);
  assert.equal(st.goals.length, 3); assert.ok(st.goals.every(g => goalProgress(w, g) < 100));
  assert.deepEqual(st.career, { rank: 0, points: 0 });
  assert.equal(sim.validateWorld(w), true);
  assert.equal(settlementContent(content, 3), settlementContent(content, 2), 'no new catalogue entries');
  const v2 = town('sicily-agyrium', 5, 'settlement-v2');
  assert.equal(Object.hasOwn(v2.settlement, 'story'), false);
  sim.advance(v2, 400);
  assert.ok(!v2.decisions.some(d => Object.hasOwn(STORY_PETITIONS, d.kind)));
  assert.equal(sim.validateWorld(v2), true);
  // Arcs dated before a campaign begins are left out.
  assert.deepEqual(town('colony').settlement.story.arcs.map(a => a.id), ['ostia']);
  assert.deepEqual(town('fregellae-209').settlement.story.arcs.map(a => a.id), ['liris', 'fregellae-125']);
});

test('the Liris bridge: a cut road until the council rebuilds it, journaled and replayable', () => {
  const w = town('fregellae-209', 3), base = town('fregellae-209', 3, 'settlement-v2');
  const i = w.neighbors.findIndex(n => n.name === 'Frusino');
  assert.ok(i >= 0);
  assert.equal(w.routes[i].capacity, Math.floor(base.routes[i].capacity / 2));
  assert.equal(w.routes[i].travelDays, base.routes[i].travelDays + 2);
  const d = until(w, 'liris-bridge');
  assert.ok(d, 'the petition arrives early in 209 BCE');
  assert.match(d.text, /Livy 26\.9/);
  w.authority.spend = true; w.stone = 10;
  assert.equal(sim.validateCommand(w, { type: 'decide', id: d.id, choice: 'rebuild' }).code, 'RESOURCES');
  w.stone = 200; w.timber = Math.max(w.timber, 50); w.treasury = Math.max(w.treasury, 1000);
  const cap = w.routes[i].capacity, days = w.routes[i].travelDays, patron = w.settlement.story.people[0].favour;
  assert.ok(answer(w, 'liris-bridge', 'rebuild').ok);
  assert.equal(w.routes[i].capacity, cap * 2 + 100);
  assert.equal(w.routes[i].travelDays, Math.max(2, days - 2));
  assert.equal(w.settlement.story.people[0].favour, patron + 10);
  assert.deepEqual(w.settlement.story.arcs[0], { id: 'liris', stage: 1, pending: false, picks: ['rebuild'] });
  assert.equal(w.settlement.story.career.points, 2);
  sim.advance(w, 60);
  assert.equal(sim.stateHash(sim.playReplay(sim.exportReplay(w))), sim.stateHash(w));
});

test('Verres: choices carry forward to the verdict; an unanswered petition counts as the second answer', () => {
  const w = town('sicily-agyrium', 11);
  until(w, 'verres-silver'); assert.ok(answer(w, 'verres-silver', 'refuse').ok);
  // Leave the tithe collector unanswered: resisting is the default, and the roads are harassed.
  const d = until(w, 'apronius', 900); assert.ok(d);
  sim.advance(w, 90);
  const arc = w.settlement.story.arcs.find(a => a.id === 'verres');
  assert.deepEqual(arc.picks, ['refuse', 'resist']);
  until(w, 'cicero', 1200); w.treasury = Math.max(w.treasury, 1000); w.authority.spend = true;
  assert.ok(answer(w, 'cicero', 'testify').ok);
  const before = w.treasury;
  sim.advance(w, 150);
  assert.equal(arc.stage, 4, 'the verdict has been given');
  assert.ok(w.events.some(e => e.title === 'Verres condemned'));
  assert.ok(w.treasury >= before + 500 - 2000, 'restitution was paid in');
  assert.equal(sim.validateWorld(w), true);
});

test('people want things: met wishes raise favour, neglect lowers it, memories fade toward indifference', () => {
  const w = town('cosa-218', 2);
  const priest = w.settlement.story.people[2];
  Object.assign(priest, { agenda: 'temple', since: 0, mark: 0, favour: 50 });
  const temple = w.map.tiles.some(t => t.building?.type === 'temple' && t.building.progress === 100);
  sim.advance(w, 30);
  if (temple) { assert.ok(priest.favour >= 59); assert.notEqual(priest.agenda, 'temple'); }
  const rival = w.settlement.story.people[1];
  Object.assign(rival, { agenda: 'lowtax', since: w.day, favour: 40 });
  assert.ok(sim.command(w, { type: 'tax', rate: 3 }).ok);
  sim.advance(w, 30);
  assert.ok(rival.favour >= 49, 'lower taxes win the rival over a little');
  const patron = w.settlement.story.people[0];
  Object.assign(patron, { agenda: 'revenue', since: w.day, favour: 80 });
  w.treasury = 0;
  sim.advance(w, 360);
  assert.ok(patron.favour < 80, 'a year of neglect and fading memory cost favour');
  assert.equal(sim.validateWorld(w), true);
});

test('everyday troubles arrive as petitions, the merchant’s cargo comes by road, and goals feed the career', () => {
  const w = town('generated-colony', 8);
  const seen = new Set();
  for (let d = 0; d < 360 * 4; d += 30) {
    for (const x of [...w.decisions]) {
      if (Object.hasOwn(STORY_PETITIONS, x.kind)) seen.add(x.kind);
      const pick = x.choices.find(c => sim.validateCommand(w, { type: 'decide', id: x.id, choice: c.id }).ok);
      if (pick) assert.ok(sim.command(w, { type: 'decide', id: x.id, choice: pick.id }).ok);
    }
    sim.advance(w, 30);
  }
  assert.ok(seen.has('survey'));
  assert.ok(seen.size >= 4, `several kinds of trouble: ${[...seen]}`);
  assert.ok(w.events.some(e => e.title === 'The year in review'));
  assert.ok(careerScore(w) >= w.settlement.story.career.points);
  assert.equal(w.settlement.story.career.rank, RANKS.reduce((r, [min], i) => careerScore(w) >= min ? i : r, 0));
  assert.equal(sim.validateWorld(w), true);
  assert.equal(sim.stateHash(sim.loadWorld(sim.saveWorld(w))), sim.stateHash(w));
  assert.match(storyPanel(w), /This year’s goals/);
});

test('a merchant offer is bought by road with conserved goods', () => {
  let w, d;
  for (let seed = 1; seed < 20 && !d; seed++) { w = town('colony', seed); w.settlement.story.people[3].favour = 80; d = until(w, 'merchant-offer', 900); }
  assert.ok(d, 'a merchant makes an offer');
  const offer = { ...w.settlement.story.offer };
  assert.ok(d.text.startsWith(`${offer.quantity} ${offer.good} at ${offer.price} coins`));
  w.treasury = Math.max(w.treasury, offer.price + 2000); w.authority.spend = true;
  const coins = w.treasury, inflow = w.logistics.ledger[offer.good].boundaryIn;
  assert.ok(answer(w, 'merchant-offer', 'buy').ok);
  assert.equal(w.settlement.story.offer, null);
  assert.equal(w.logistics.ledger[offer.good].boundaryIn, inflow + offer.quantity);
  assert.ok(w.treasury < coins - offer.price + 1, 'price and freight are paid');
  assert.ok(w.logistics.shipments.some(p => p.owner === 'trade' && p.commodity === offer.good && p.quantity === offer.quantity));
  sim.advance(w, 30);
  assert.equal(sim.validateWorld(w), true);
});

const full = (id, seed = 5) => sim.createWorld(seed, { scenario: id, content, ...RULES, populationRevision: 'legal-populations-v1', governanceRevision: 'republican-governance-v1', settlementRevision: 'settlement-v6' });
test('a patron dies and his house keeps the town: the heir is named, known heirs where history records them', async () => {
  const { PATRON_LINES, patronIndex, nameOf } = await import('../src/settlement-story.js');
  for (const [id, line] of Object.entries(PATRON_LINES)) {
    assert.ok(line.length >= 1 && line.every(([, name]) => typeof name === 'string' && name.length > 3), id);
    for (let i = 1; i < line.length; i++) { assert.ok(line[i][0] < line[i - 1][0], `${id}: years descend`); assert.notEqual(line[i][1], line[i - 1][1], id); assert.ok(line[i][2].length > 20, id); }
  }
  const at = (id, year) => { const line = PATRON_LINES[id]; return line[patronIndex({ options: { scenario: id }, startYearBCE: year, day: 0 })][1]; };
  assert.equal(at('tarraco-218', 218), 'Gnaeus Cornelius Scipio'); assert.equal(at('tarraco-218', 211), 'Gnaeus Cornelius Scipio'); assert.equal(at('tarraco-218', 210), 'Publius Cornelius Scipio'); assert.notEqual(at('tarraco-218', 182), 'Publius Cornelius Scipio');
  assert.equal(at('corinth-44', 44), 'Gaius Julius Caesar'); assert.equal(at('corinth-44', 43), 'Gaius Julius Caesar Octavianus'); assert.equal(at('corinth-44', 20), 'Imperator Caesar Augustus'); assert.equal(PATRON_LINES['corinth-44'].length, 3);
  assert.equal(at('carthage-122', 122), 'Gaius Rubrius'); assert.equal(at('carthage-122', 44), 'Gaius Julius Caesar');
  assert.equal(at('narbo-118', 45), 'Tiberius Claudius Nero'); assert.equal(at('puteoli-194', 187).split(' ').slice(1).join(' '), 'Minucius Thermus');
  assert.notEqual(at('cosa-218', 218), 'Gaius Claudius Canina', 'the consul of 273 is not alive in 218'); assert.match(at('cosa-218', 218), / Claudius Canina$/);
  assert.equal(PATRON_LINES['sicily-agyrium'].length, 1, 'a house without a praenomen does not die');
  // In play: the heir is announced once, takes the old man's place among the town's friends at Rome, and starts cooler.
  const w = full('tarraco-218'), story = w.settlement.story, patron = story.people.find(p => p.role === 'patron');
  assert.equal(nameOf(w, 'patron'), 'Gnaeus Cornelius Scipio'); assert.equal(w.settlement.realm.rome.friends[0].name, 'Gnaeus Cornelius Scipio');
  patron.favour = 90; sim.advance(w, 360 * 8 + 31);
  assert.equal(nameOf(w, 'patron'), 'Publius Cornelius Scipio'); assert.ok(patron.favour < 90);
  assert.equal(w.settlement.realm.rome.friends.some(f => f.name === 'Gnaeus Cornelius Scipio'), false); assert.equal(w.settlement.realm.rome.friends.filter(f => f.name === 'Publius Cornelius Scipio').length, 1);
  assert.equal(w.events.filter(e => e.title === 'Publius Cornelius Scipio is the town’s patron').length, 1);
  assert.equal(w.events.some(e => e.day > 360 * 8 + 30 && /^Gnaeus Cornelius Scipio (grows impatient|is cold|is pleased)/.test(e.title)), false);
  assert.equal(sim.validateWorld(w), true);
});
test('a drought is a bad year for the country, not its climate: dry lands have more of them, never one every year', () => {
  const tally = id => { const w = full(id, 11), seen = {}; for (let y = 0; y < 60; y++) { sim.advance(w, 360); seen[w.weather] = (seen[w.weather] ?? 0) + 1; assert.ok(w.weather !== 'dry' || w.harvestForecast <= 100 - 10 - 12 + ({ dry: -38, wet: 12 }[w.options.climate] ?? 0) + 4, id); } return seen; };
  const dry = tally('carthage-122'), wet = tally('placentia-218');
  assert.ok((dry.dry ?? 0) >= 2 && dry.dry <= 24, JSON.stringify(dry)); assert.ok(dry.fair >= 24, JSON.stringify(dry));
  assert.ok((wet.dry ?? 0) <= (dry.dry ?? 0), JSON.stringify(wet)); assert.ok((wet.rain ?? 0) >= (dry.rain ?? 0), JSON.stringify(wet));
});
