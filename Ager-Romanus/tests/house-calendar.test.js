// The town counts by the Roman civil calendar, office belongs to a house, armies must be lodged,
// residents can be enrolled, and the villages of the territory are dealt with as villages.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../src/sim.js';
import { expandedContent } from '../src/expansion.js';
import { frontierContent } from '../src/frontier-cities.js';
import { bundledContent } from '../src/bundled-content.js';
import { TOWNS } from '../src/towns.js';
import { civil, civilYearDays, intercalationDay, aheadTarget, CIVIL_MONTHS, INTERCALARIS } from '../src/civil-calendar.js';
import { almanacDate } from '../src/almanac.js';
import { REALM_PETITIONS, DUES, HAMLET_ACTS, defenceParts, QUARTERED_DEFENCE, peopleDef } from '../src/realm.js';
import { houseRunner, mayStand, ageOf, standing, feriaOn, feriaeAhead, FERIAE, SACRA, SACRA_COST, SACRA_DAYS, incolae, enrolLeave, ENROL_FEE, civicStatus, DOWRY, ADOPTION, SERVICE_COST, SERVICE_YEARS, purse } from '../src/house.js';
import { populationRights } from '../src/legal-population.js';

const content = expandedContent(frontierContent(bundledContent()));
const RULES = { rules: 'living', contractRevision: 'contracts-v1', chronicleRevision: 'local-v1', populationRevision: 'legal-populations-v1', governanceRevision: 'republican-governance-v1', settlementRevision: 'settlement-v6' };
const town = (scenario = 'cosa-218', seed = 3, extra = {}) => sim.createWorld(seed, { scenario, content, ...RULES, ...extra });
const ok = (w, c) => { const r = sim.command(w, c); assert.equal(r.ok, true, `${c.type} ${c.act ?? ''}: ${r.message}`); return r; };
const refused = (w, c, code) => { const r = sim.command(w, c); assert.equal(r.ok, false, `${c.type} ${c.act ?? ''} should be refused`); assert.equal(r.code, code, r.message); };
const errand = command => ({ type: 'errand', command });
const part = (w, k) => defenceParts(w).find(([name]) => name === k)[1];
const office = w => w.society.offices.find(o => o.id === w.society.primaryOffice);

test('the civil year has 355 days, and a month of 27 is put in after the Terminalia when the pontiffs choose', () => {
  const common = civil(0, 218), long = civil(710, 218);
  assert.deepEqual([common.days, common.added, common.month, common.day, common.length], [355, 0, 0, 1, 31]);
  assert.deepEqual([long.days, long.added], [377, 22], '216 is the first year of that count with a month put in');
  assert.equal(intercalationDay(710, 218), 710 + 377 - 27); assert.equal(intercalationDay(0, 218), -1);
  const feb = civil(710 + 349, 218), ic = civil(710 + 350, 218), last = civil(710 + 376, 218);
  assert.deepEqual([feb.month, feb.day, feb.length], [11, 23, 23], 'February stops at the Terminalia');
  assert.deepEqual([CIVIL_MONTHS[ic.month], ic.day, ic.length], ['Intercalaris', 1, 27]); assert.deepEqual([last.month, last.day], [INTERCALARIS, 27]);
  // Every day of forty years is a real date, and months only ever end on their last day. Caesar’s year passes over five dates, never two running.
  for (const start of [303, 218, 190, 118, 60]) {
    let prev = civil(0, start);
    for (let day = 1; day < 360 * 40; day++) { const c = civil(day, start); const next = c.month === prev.month ? c.day - prev.day : c.day + prev.length - prev.day; assert.ok(next === 1 || c.julian && next === 2, `day ${day} from ${start}`); prev = c; }
  }
  assert.equal(civilYearDays(0, 218), 355); assert.equal(civilYearDays(710, 218), 377);
});

test('the calendar drifts as the sources date it: four months ahead in 190, two and a half in 168, mended by Caesar', () => {
  assert.equal(aheadTarget(218), 0); assert.equal(aheadTarget(190), 119); assert.equal(aheadTarget(168), 74); assert.equal(aheadTarget(100), 0); assert.equal(aheadTarget(45), 0);
  // A campaign that opens in 218 and is played to 190 sees no intercalation while the war lasts, and arrives where Livy's eclipse puts the calendar.
  const at190 = civil(360 * 28, 218); assert.ok(Math.abs(at190.ahead - 119) <= 6, `ahead ${at190.ahead} in ${at190.yearBCE}`);
  const at168 = civil(360 * 22, 190); assert.ok(Math.abs(at168.ahead - 74) <= 12, `ahead ${at168.ahead} in ${at168.yearBCE}`);
  // The solar eclipse of 14 March 190 fell on 11 Quinctilis (Livy 37.4): a fortnight after a spring opening the calendar reads mid Quinctilis.
  const eclipse = civil(13, 190); assert.equal(CIVIL_MONTHS[eclipse.month], 'Quinctilis'); assert.ok(Math.abs(eclipse.day - 11) <= 3);
  assert.match(almanacDate(0, 190).roman, /Kal\. Quinct\./);
  // Caesar's long year: the intercalation of February 46, then sixty-seven days between November and December, and two more because his January and December are longer.
  const years = []; let day = 0;
  while (years.length < 6) { const c = civil(day, 48); years.push([c.yearBCE, c.days]); day = c.kalends + c.days; }
  assert.deepEqual(years.slice(1, 4), [[47, 378], [46, 424], [45, 360]]);
  const order = []; for (let d = 0; d < 1400; d++) { const c = civil(d, 48); if (c.yearBCE === 46 && order.at(-1) !== c.month) order.push(c.month); }
  assert.deepEqual(order.slice(7, 12).map(m => CIVIL_MONTHS[m]), ['October', 'November', 'Intercalaris prior', 'Intercalaris posterior', 'December']);
  assert.equal(civil(0, 45).julian, true); assert.equal(civil(0, 45).ahead, 0);
});

test('a year of office runs to the same civil date, and is longer in a year with a month put in', () => {
  const w = town('cosa-218', 3); assert.equal(office(w).nextElection, 355);
  sim.advance(w, 1100); assert.equal(sim.validateWorld(w), true);
  assert.deepEqual(w.society.elections.filter(e => e.office === w.society.primaryOffice).map(e => e.day), [355, 710, 1087]);
  assert.ok(w.events.some(e => e.title === 'The pontifices put in a month'));
  // A classic campaign without the realm keeps its even year.
  const classic = sim.createWorld(3, { scenario: 'colony' }); assert.equal(classic.society.offices[0].nextElection, 360);
});

test('a save made while the augurs or a feast hold up the vote is a valid save', () => {
  for (const seed of [1, 2, 5]) {
    const w = town('cosa-218', seed); sim.advance(w, 350);
    for (let d = 0; d < 12; d++) { sim.advance(w, 1); assert.equal(sim.validateWorld(w), true, `seed ${seed} day ${w.day}`); }
  }
});

test('the house opens with a head, a brother who has served and children; the man it puts forward changes each year', () => {
  const w = town('cosa-218', 3), h = w.settlement.realm.house, [head, wife, brother, son, daughter, boy] = h.members;
  assert.deepEqual(h.members.map(m => [m.tie, m.sex, ageOf(w, m)]), [['head', 'm', 40], ['wife', 'f', 33], ['brother', 'm', 34], ['son', 'm', 16], ['daughter', 'f', 13], ['son', 'm', 6]]);
  assert.equal(head.name, w.society.actors.find(a => a.id === w.society.player).name);
  assert.equal(new Set(h.members.filter(m => m.sex === 'm').map(m => m.name)).size, 4, 'no two men share a praenomen');
  assert.ok(mayStand(w, head) && mayStand(w, brother) && !mayStand(w, son) && !mayStand(w, wife) && !mayStand(w, boy));
  assert.equal(h.citizenship, 'latin'); assert.equal(civicStatus(w), 'latin'); assert.equal(civicStatus(town('puteoli-194')), 'roman');
  // The head holds the office as the campaign opens, so left to itself the house puts forward his brother.
  assert.equal(h.last, head.id); assert.equal(houseRunner(w).id, brother.id); assert.ok(standing(h, head) > standing(h, brother));
  refused(w, { type: 'realm.house', act: 'stand', member: son.id, house: '' }, 'ELIGIBILITY');
  refused(w, { type: 'realm.house', act: 'stand', member: daughter.id, house: '' }, 'ELIGIBILITY');
  ok(w, { type: 'realm.house', act: 'stand', member: head.id, house: '' }); assert.equal(houseRunner(w).id, head.id);
  ok(w, { type: 'realm.house', act: 'stand', member: -1, house: '' }); assert.equal(houseRunner(w).id, brother.id);
  // The vote falls on the first comitial day once the term is out.
  sim.advance(w, 356);
  for (let i = 0; i < 20 && !w.society.elections.length; i++) sim.advance(w, 1);
  const first = w.society.elections.at(-1), live = w.settlement.realm.house;
  assert.equal(first.winner, w.society.player, 'a kinsman of the sitting magistrate keeps the house’s margin');
  assert.equal(live.last, brother.id); assert.equal(live.members.find(m => m.id === brother.id).terms, 1);
  assert.equal(w.society.actors.find(a => a.id === w.society.player).name, brother.name, 'the magistrate is named for the man who holds the office');
  assert.ok(w.authority.construct && w.authority.spend, 'the player directs the town while any man of the house holds office');
  assert.equal(houseRunner(w).id, head.id, 'next year it is the head’s turn again');
});

test('sons serve to stand young, marriages bind a rival house, and a house short of men adopts', () => {
  const w = town('cosa-218', 3), h = () => w.settlement.realm.house, coins = () => purse(w).wealth;
  refused(w, { type: 'realm.house', act: 'serve', member: 3, house: '' }, 'ELIGIBILITY');
  refused(w, { type: 'realm.house', act: 'wed', member: 4, house: 'fabia' }, 'ELIGIBILITY');
  refused(w, { type: 'realm.house', act: 'adopt', member: -1, house: '' }, 'HEIRS');
  sim.advance(w, 400);
  const son = h().members.find(m => m.id === 3), daughter = h().members.find(m => m.id === 4);
  if (son && daughter) {
    let before = coins();
    ok(w, { type: 'realm.house', act: 'serve', member: 3, house: '' });
    assert.equal(coins(), before - SERVICE_COST); assert.equal(h().members.find(m => m.id === 3).service, w.day + SERVICE_YEARS * 360);
    refused(w, { type: 'realm.house', act: 'serve', member: 3, house: '' }, 'ELIGIBILITY');
    refused(w, { type: 'realm.house', act: 'wed', member: 4, house: w.society.player }, 'HOUSE');
    before = coins();
    ok(w, { type: 'realm.house', act: 'wed', member: 4, house: 'fabia' });
    assert.equal(coins(), before - DOWRY); assert.ok(!h().members.some(m => m.id === 4), 'a daughter passes to her husband’s house');
    assert.deepEqual(h().alliances.map(x => x.actor), ['fabia']);
    refused(w, { type: 'realm.house', act: 'wed', member: 2, house: 'fabia' }, 'ALLIED');
    sim.advance(w, 360);
    const vote = w.society.elections.filter(e => e.office === w.society.primaryOffice).at(-1);
    assert.ok(!vote.ballots.some(b => b.actor === 'fabia'), 'the allied house stands aside');
    assert.ok(vote.ballots.some(b => b.actor === 'terentia'));
    sim.advance(w, SERVICE_YEARS * 360);
    const home = h().members.find(m => m.id === 3);
    if (home) { assert.equal(home.service, 0); assert.equal(home.served, true); assert.ok(mayStand(w, home), 'a man who has served may stand before thirty'); }
  }
  assert.equal(sim.validateWorld(w), true);
});

test('the house outlives its head: over forty years it never lacks a head, and the world stays valid', () => {
  for (const seed of [1, 4, 9]) {
    const w = town('paestum-273', seed); let heads = new Set();
    for (let y = 0; y < 40; y++) { sim.advance(w, 360); const h = w.settlement.realm.house; assert.ok(h.members.some(m => m.id === h.head)); heads.add(h.head); }
    assert.equal(sim.validateWorld(w), true);
    assert.ok(w.events.length > 0); assert.ok(heads.size >= 1);
  }
});

test('the festal year is laid before the council within ten days of taking office, and feasts are paid for on their civil dates', () => {
  const w = town('cosa-218', 3), r = () => w.settlement.realm;
  assert.equal(r().sacra, 'customary'); assert.deepEqual(SACRA, ['lean', 'customary', 'lavish']);
  assert.equal(FERIAE.filter(f => f[3] <= 1).length, 8); assert.equal(feriaeAhead(w).length, FERIAE.length);
  assert.ok(feriaOn(w, 0), 'the Kalends of March'); assert.ok(feriaOn(w, 31 + 20), 'the Parilia, 21 April'); assert.equal(feriaOn(w, 31 + 24), null, 'the Robigalia is not kept on a customary plan');
  ok(w, { type: 'realm.sacra', plan: 'lavish' }); assert.ok(feriaOn(w, 31 + 24));
  sim.advance(w, 16); const before = w.treasury;
  refused(w, { type: 'realm.sacra', plan: 'lean' }, 'CALENDAR');
  // 17 March: the Liberalia, kept on a lavish plan.
  assert.ok(w.treasury <= before); assert.equal(w.day, 16);
  sim.advance(w, 1); assert.equal(w.society.religion.lastRitual, 16, 'the rite of the Liberalia is on the record');
  assert.ok(SACRA_DAYS === 10 && SACRA_COST[2] > SACRA_COST[1]);
  // Where the calendar runs ahead, the same feasts fall earlier in the season.
  const late = town('placentia-218', 3, { era: 1 }), first = feriaeAhead(late)[0];
  assert.ok(civil(0, 190).ahead > 100); assert.notEqual(first[1], 'the Kalends of March');
});

test('resident foreigners are enrolled with the senate’s leave, and then they vote', () => {
  const w = town('cosa-218', 3), r = () => w.settlement.realm, g = () => incolae(w), citizens = () => w.society.groups.find(x => x.id === 'g0');
  const before = { peregrine: g().count, citizens: citizens().count, influence: r().rome.influence, coins: w.treasury };
  assert.equal(populationRights(w, g()).ballot, false); assert.equal(enrolLeave(w), 4); assert.equal(enrolLeave(town('puteoli-194')), 8);
  refused(w, { type: 'realm.enrol', count: 7 }, 'MALFORMED');
  refused(w, { type: 'realm.enrol', count: 200 }, 'REGISTER');
  ok(w, { type: 'realm.enrol', count: 10 });
  assert.deepEqual([g().count, citizens().count, r().rome.influence, w.treasury, r().enrolled], [before.peregrine - 10, before.citizens + 10, before.influence - 4, before.coins - 10 * ENROL_FEE, 10]);
  ok(w, { type: 'realm.enrol', count: 10 }); assert.equal(part(w, 'enrolled'), 1);
  assert.equal(sim.validateWorld(w), true);
  sim.advance(w, 760);
  if (!w.authority.tax) refused(w, { type: 'realm.enrol', count: 5 }, 'AUTHORITY');
});

test('villages of the territory owe dues, labour and obedience; pressed too hard they rise', () => {
  const w = town('cosa-218', 3), i = TOWNS['cosa-218'].peoples.findIndex(p => p.subject), p = () => w.settlement.realm.peoples[i], act = a => ({ type: 'realm.people', people: i, act: a });
  assert.ok(i >= 0 && peopleDef(w, i).subject); assert.equal(HAMLET_ACTS.length, 7);
  const foreign = TOWNS['cosa-218'].peoples.findIndex(x => !x.subject);
  refused(w, { type: 'realm.people', people: foreign, act: 'hear' }, 'SUBJECT');
  refused(w, act('dues-custom'), 'SET');
  // A month of customary dues.
  let grain = w.grain; sim.advance(w, 0);
  for (const a of ['hear', 'works', 'hospitium', 'settle']) ok(w, errand(act(a)));
  const timber = w.timber, coins = purse(w).wealth, residents = incolae(w).count;
  sim.advance(w, 12); assert.equal(sim.validateWorld(w), true);
  assert.equal(w.timber >= timber, true); assert.equal(p().client, true); assert.equal(purse(w).wealth <= coins - 150 + 1000, true);
  assert.equal(incolae(w).count >= residents + 10 - 3, true, 'ten households entered as resident foreigners');
  assert.ok(p().temper >= 50 + 10 - 8 + 15 + 5 - 1, `temper ${p().temper}`);
  refused(w, act('works'), 'RECENT'); refused(w, act('hear'), 'RECENT'); refused(w, act('hospitium'), 'CLIENT');
  // Heavy dues on a village without a patron: more grain, a falling temper, and in the end a rising.
  const v = town('cosa-218', 5), q = () => v.settlement.realm.peoples[i];
  ok(v, errand({ type: 'realm.people', people: i, act: 'dues-heavy' }));
  sim.advance(v, 40); assert.equal(q().dues, 2); assert.ok(DUES[2].grain > DUES[1].grain && DUES[2].temper < 0);
  const t0 = q().temper; sim.advance(v, 90); assert.ok(q().temper < t0);
  sim.advance(v, 360); assert.equal(q().stance, 'hostile', 'they take to the hills');
  assert.ok(v.events.some(e => / rise$/.test(e.title))); assert.equal(sim.validateWorld(v), true);
  refused(v, { type: 'realm.people', people: i, act: 'hear' }, 'STANCE');
  // A loyal village sends men.
  assert.equal(part(w, 'villages'), p().temper >= 70 ? 5 : 0); grain = w.grain; assert.ok(grain >= 0);
});

test('an army that winters must be lodged: on the householders or in a camp at the granary’s cost', () => {
  for (const kind of ['army-winter', 'placentia-218', 'tarraco-218', 'brundisium-200', 'aquileia-178']) {
    const p = REALM_PETITIONS[kind], houses = p.choices.find(c => c.id === 'houses'), camp = p.choices.find(c => c.id === 'camp');
    assert.ok(houses.quarter > 0 && camp.quarter === houses.quarter && camp.grain > 0 && camp.coins < 0 && !houses.grain && !houses.coins, kind);
    assert.equal(p.unanswered, 'houses');
  }
  const w = town('placentia-218', 2);
  let d; for (let m = 0; m < 14 && !d; m++) { sim.advance(w, 30); d = w.decisions.find(x => x.kind === 'placentia-218'); }
  assert.ok(d, 'the army falls back on Placentia in the winter of 218'); assert.ok(w.day >= 300 && w.day < 420);
  const grain = w.grain, coins = w.treasury;
  ok(w, { type: 'decide', id: d.id, choice: 'camp' });
  assert.equal(w.settlement.realm.quartered, w.day + 90); assert.equal(part(w, 'army'), QUARTERED_DEFENCE);
  assert.equal(w.grain, grain - 400); assert.equal(w.treasury, coins + 150);
  sim.advance(w, 95); assert.equal(w.settlement.realm.quartered, 0); assert.equal(part(w, 'army'), 0);
  assert.ok(w.events.some(e => e.title === 'The army marches')); assert.equal(sim.validateWorld(w), true);
});

test('the Julian law makes a Latin colony a municipium of Roman citizens, and its magistrates still its own', () => {
  assert.equal(TOWNS['alba-fucens-303'].eras[2].start, 91);
  const w = town('alba-fucens-303', 3, { era: 3 }); assert.equal(w.startYearBCE, 91);
  const marsi = w.settlement.realm.peoples.find((p, i) => TOWNS['alba-fucens-303'].peoples[i].name === 'Marsi'); assert.equal(marsi.stance, 'friendly', 'the allies take up arms in the autumn');
  let d; for (let m = 0; m < 30 && !d; m++) { sim.advance(w, 30); d = w.decisions.find(x => x.kind === 'citizenship-90'); }
  assert.ok(d, 'the law reaches the colony in 90'); assert.notEqual(marsi.stance, 'friendly'); ok(w, { type: 'decide', id: d.id, choice: 'accept' });
  assert.equal(w.settlement.realm.municipium, true); assert.equal(w.settlement.realm.house.citizenship, 'roman'); assert.equal(civicStatus(w), 'roman');
  assert.ok(w.society.groups.every(g => g.citizenship !== 'latin'));
  assert.ok(w.society.groups.filter(g => g.citizenship === 'roman' && g.legalCondition === 'freeborn').every(g => populationRights(w, g).ballot && populationRights(w, g).office));
  sim.advance(w, 500); assert.equal(sim.validateWorld(w), true);
  assert.ok(w.society.elections.at(-1).ballots.length > 0, 'votes are still held and men still stand');
});
