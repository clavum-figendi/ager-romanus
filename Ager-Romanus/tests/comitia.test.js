import test from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../src/sim.js';
import { expandedContent } from '../src/expansion.js';
import { frontierContent } from '../src/frontier-cities.js';
import { bundledContent } from '../src/bundled-content.js';
import { CENSUS_CLASSES, censusClass, censusRating } from '../src/census.js';
import { comitiaCalendar, comitiaLabor, romeTravelDays, COMITIA_COST, COMITIA_FAVOUR } from '../src/republican-governance.js';
import { FEVER_COUNTRY } from '../src/settlement-geography.js';
import { governancePanel } from '../src/republican-governance-ui.js';

const content = expandedContent(frontierContent(bundledContent()));
const CIVIC = { rules: 'living', contractRevision: 'contracts-v1', evidenceProfile: 'mediterranean-v1', populationRevision: 'legal-populations-v1', governanceRevision: 'republican-governance-v1' };
const town = (scenario = 'colony', extra = {}) => sim.createWorld(5, { scenario, content, ...CIVIC, ...extra });
const untilDay = (w, d) => sim.advance(w, d - w.day);

test('census classes follow Livy\'s property ladder; equites must be freeborn', () => {
  assert.deepEqual(CENSUS_CLASSES.map(c => c.min), [1000, 400, 300, 200, 100, 44, 0]);
  assert.equal(CENSUS_CLASSES.reduce((n, c) => n + c.centuries, 0), 189, 'classes and equites: 189 of the 193 centuries (the rest are craftsmen and musicians)');
  const w = town(), g = id => w.society.groups.find(x => x.id === id);
  assert.equal(censusClass(w, g('g3')).id, 'prima', 'landed families start in the first class');
  assert.equal(censusClass(w, g('g0')).id, 'proletarii');
  assert.equal(censusClass(w, g('g1')), null, 'Latin tenants are not enrolled');
  assert.equal(censusClass(w, g('g6')), null, 'the enslaved are not enrolled');
  const freed = g('g8'); freed.wealth = 5000 * freed.count;
  assert.equal(censusClass(w, freed).id, 'prima', 'wealthy freedmen are never equites');
  const land = w.society.tenures.filter(t => t.owner === 'g3').reduce((n, t) => { const e = w.estates.find(x => x.id === t.estate); return n + e.area * e.soil; }, 0);
  assert.equal(censusRating(w, g('g3')), Math.floor((g('g3').wealth + Math.floor(land * 30 / 100)) / g('g3').count), 'land is assessed');
});

test('Roman citizens walk to Rome for the consular comitia, patrons with their clients', () => {
  const w = town();
  assert.equal(romeTravelDays(w), 1, 'Ostia is a day from Rome');
  const cal = comitiaCalendar(w, 0);
  assert.deepEqual(cal, { year: 239, notice: 338, depart: 358, election: 361, returns: 363 });
  untilDay(w, cal.notice);
  assert.equal(w.governance.comitia.status, 'announced');
  const labor = () => { sim.validateWorld(w); return w.labor; };
  untilDay(w, cal.depart - 1); const before = labor();
  untilDay(w, cal.depart);
  const c = w.governance.comitia;
  assert.equal(c.status, 'away');
  assert.ok(c.count > 0 && c.clients > 0 && c.clients <= c.count);
  assert.equal(comitiaLabor(w), c.count);
  assert.ok(labor() <= before - Math.min(before, c.count) + 12, 'their labour leaves with them');
  for (const m of c.members) assert.equal(w.society.groups.find(g => g.id === m.group).citizenship, 'roman');
  assert.ok(!c.members.some(m => m.group === 'g1'), 'Latin tenants stay home');
  untilDay(w, cal.election);
  assert.equal(w.governance.rome.at(-1).influence, c.influence);
  untilDay(w, cal.returns);
  assert.equal(w.governance.comitia.status, 'returned');
  assert.equal(comitiaLabor(w), 0);
  assert.equal(sim.validateWorld(w), true);
});

test('paying poorer voters\' journeys sends more and can win the consuls\' notice', () => {
  const plain = town(), paid = town(), cal = comitiaCalendar(plain, 0);
  for (const w of [plain, paid]) { w.authority.spend = true; untilDay(w, cal.notice); }
  assert.equal(sim.command(plain, { type: 'governance.comitia' }).ok, true);
  assert.equal(sim.command(plain, { type: 'governance.comitia' }).code, 'COMITIA', 'only once');
  const coins = paid.treasury; paid.treasury = COMITIA_COST - 1;
  assert.equal(sim.command(paid, { type: 'governance.comitia' }).code, 'RESOURCES'); paid.treasury = coins;
  untilDay(plain, cal.election); untilDay(paid, cal.election);
  assert.ok(plain.governance.comitia.count > paid.governance.comitia.count, 'funded journeys bring more voters');
  const r = plain.governance.rome.at(-1);
  assert.equal(r.demandBp, (r.names[0].endsWith('B') ? 12000 : 10000) - (r.influence >= COMITIA_FAVOUR ? 1000 : 0));
  assert.equal(sim.command(plain, { type: 'governance.comitia' }).code, 'COMITIA', 'not between assemblies');
});

test('Latin colonists and allies have no vote at Rome', () => {
  for (const [scenario, extra] of [['cosa-218', {}], ['generated-colony', { settlementRevision: 'settlement-v4', founding: { charter: 'latin', rite: 'terrain', auspices: 'proceed' } }]]) {
    const w = town(scenario, extra);
    assert.equal(w.governance.institution, 'latin-colony');
    assert.ok(w.society.groups.every(g => g.citizenship !== 'roman'));
    untilDay(w, 400);
    assert.equal(w.governance.comitia, null);
    assert.match(governancePanel(w), /No household here holds Roman citizenship/);
  }
  const citizens = town('generated-colony', { settlementRevision: 'settlement-v4', founding: { charter: 'citizen', rite: 'terrain', auspices: 'proceed' } });
  assert.equal(romeTravelDays(citizens), 3);
  assert.ok(citizens.society.groups.some(g => g.citizenship === 'roman'));
});

test('the panel shows the census and the comitia', () => {
  const w = town();
  untilDay(w, 340);
  const html = governancePanel(w);
  assert.match(html, /Comitia at Rome/);
  assert.match(html, /First class/);
  assert.match(html, /data-society-command="comitia"/);
});

test('malaria peaks in late summer and haunts the fever country of Ostia', () => {
  assert.deepEqual(FEVER_COUNTRY, { ostia: 2, cosa: 1, paestum: 1, placentia: 1, aquileia: 2, narbo: 1, carthage: 1, palma: 1, luna: 1, copia: 1, turris: 2, buthrotum: 1, aleria: 2, tarracina: 2, fregellae: 1 });
  const w = town('colony', { settlementRevision: 'settlement-v4' }), fevers = [];
  for (let d = 0; d < 360; d += 30) { sim.advance(w, 30); fevers.push(...w.events.filter(r => r.title === 'Late-summer fever' && r.day > w.day - 30)); }
  assert.equal(fevers.length, 1, 'the fever is reported once, in Sextilis');
  assert.equal((fevers[0].day - 1) % 360 + 1, 180, 'the last of August, counted from 1 March');
  assert.match(fevers[0].text, /low-lying quarters/);
  assert.equal(sim.validateWorld(w), true);
});
