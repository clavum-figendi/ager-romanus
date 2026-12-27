// What an earlier version could do, a governed town can still do, or the page says who does it: the registers, the vote
// at Rome, decrees of your own, disputes of the street, the count of a vote. And every day of a campaign can be saved.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../tools/start-campaign.mjs';
import { advance, command, loadWorld, saveWorld, stateHash, validateCommand, validateWorld } from '../src/sim.js';
import { affairs, holdersOf, personOf, you, HOUSE } from '../src/polity/state.js';
import { nextPoll, poll, waitsForYou } from '../src/polity/government.js';
import { PURPOSES } from '../src/polity/purposes.js';
import { view } from '../src/polity/desk.js';
import { pollPanel, pollSteps, polityPanel } from '../src/polity-ui.js';
import { commandFromFields, societyPanel } from '../src/society-ui.js';
import { comitiaFavour, halveService } from '../src/republican-governance.js';
import { panelContent } from '../src/panels.js';
import { familyOf } from '../src/view.js';

const mine = w => w.society.actors.find(a => a.id === w.society.player).group;
/** A decree on your own motion, already voted, as at Cosa where you are quaestor. */
const decreed = (w, purpose) => { const q = PURPOSES[purpose], d = { id: 900, caseId: null, affair: q.affair, proposer: you(w), decidedBy: [], terms: { purpose, place: null, limit: q.grain, used: 0 }, budget: q.budget, spent: 0, until: w.day + 300, closed: false, fund: 'public', rebate: 0 }; w.constitution.decrees.push(d); w.treasury = 5000; w.grain = 5000; return d; };

test('the Civic registers of a governed town hold every ledger but the older office', () => {
  const w = startCampaign('colony'), html = societyPanel(w), ledgers = [...html.matchAll(/data-ledger="(\w+)"/g)].map(m => m[1]);
  assert.deepEqual(ledgers, ['service', 'households', 'land', 'rites', 'letters']); assert.match(html, /Comitia at Rome/); assert.match(html, /Dilectus/); assert.match(html, /Consular elections/);
  for (const type of ['readiness', 'charity', 'landSale', 'lease', 'credit', 'ritual', 'calendar', 'enquire', 'negotiate']) assert.match(html, new RegExp(`data-society-command="${type}"`), type);
  assert.match(html, /Enrol resident foreigners/); assert.match(html, /Nobody here does this; the Roman senate decides/, 'no button that would be refused'); assert.doesNotMatch(html, /undefined|NaN|at ostia/); assert.deepEqual(commandFromFields('comitia', { fund: 'family' }), { type: 'governance.comitia', fund: 'family' });
  assert.match(societyPanel(startCampaign('narbo-118')), /across the sea, and nobody goes/); assert.match(html, /Ostia owes no men/);
});
test('a house may pay the journey to the vote at Rome, and then the town is noticed', () => {
  const run = pay => { const w = startCampaign('colony', { seed: 11 }); while (w.governance.comitia?.status !== 'announced') advance(w, 1); const purse = familyOf(w).wealth, chest = w.treasury; if (pay) { assert.equal(command(w, { type: 'governance.comitia', fund: 'family' }).ok, true); assert.equal(familyOf(w).wealth, purse - 60); assert.equal(w.treasury, chest); assert.match(polityPanel(w, 'day', {}), /journey of the poorer ones is paid/); } while (w.governance.comitia.status !== 'away') advance(w, 1); assert.ok(w.governance.comitia.members.some(m => m.group === 'country')); validateWorld(w); return w; };
  const paid = run(true), plain = run(false); assert.ok(paid.governance.comitia.influence >= comitiaFavour(paid)); assert.ok(plain.governance.comitia.influence < comitiaFavour(plain)); assert.equal(stateHash(loadWorld(saveWorld(paid))), stateHash(paid));
  assert.equal(validateCommand(startCampaign('colony', { constitution: false }), { type: 'governance.comitia', fund: 'family' }).code, 'MALFORMED');
});
test('what you brought and must carry out waits for you, says so, and is done when you see to it', () => {
  for (const purpose of ['store', 'relief', 'seed', 'purchase', 'embassy', 'levy']) {
    const w = startCampaign('cosa-218'), d = decreed(w, purpose); if (purpose === 'relief') w.cohorts[0].debt = 400; assert.ok(waitsForYou(w, d), purpose); assert.match(polityPanel(w, 'desk', {}), /yours to carry out/);
    const r = command(w, { type: 'polity.carry', decree: d.id, quantity: purpose === 'store' ? 100 : 0 }); assert.equal(r.ok, true, `${purpose}: ${r.message}`); assert.ok(d.closed || d.spent > 0 || d.terms.used > 0, purpose); if (purpose === 'store') assert.equal(d.terms.used, 100);
  }
  const w = startCampaign('cosa-218'), d = decreed(w, 'store'); assert.equal(validateCommand(w, { type: 'polity.carry', decree: d.id, quantity: 4000 }).code, 'OVER_BUDGET');
});
test('the contingent goes when Rome calls, and half of it may be sent home', () => {
  const w = startCampaign('fregellae-209', { seed: 3 }); while (!w.activeLevy && w.day < 900) advance(w, 1); assert.ok(w.activeLevy > 1); const men = w.activeLevy;
  halveService(w); assert.ok(w.activeLevy < men && w.activeLevy >= Math.floor(men / 2)); advance(w, 1); validateWorld(w); advance(w, 200); validateWorld(w);
});
test('a dispute of the street has an owner, comes back after twelve days, and is remembered', () => {
  const w = startCampaign('sicily-agyrium', { seed: 11 }); advance(w, 130); const c = w.desk.cases.find(x => x.kind === 'street'); assert.ok(c); assert.ok(c.owner); assert.equal(view(w, c).options.length, 2);
  while (c.state === 'open') advance(w, 1); advance(w, 12); const back = w.desk.cases.find(x => x.kind === 'street' && x.data.stage === 2); assert.equal(back.data.site, c.data.site); assert.match(view(w, back).title, /they are back/); assert.ok(w.civic.roll.pleas.some(p => p.title === view(w, c).title));
});
test('a town deals with its neighbours itself, except over boundaries', () => {
  const w = startCampaign('cosa-218'), ask = policy => validateCommand(w, { type: 'society.negotiate', neighbor: 0, policy, amount: 50 }); assert.match(ask('boundary').message, /senate/); assert.doesNotMatch(ask('commerce').message ?? '', /senate decides/);
  const own = { type: 'society.ritual', network: 'domestic', source: 'owned' }, r = validateCommand(w, own); assert.notEqual(r.code, 'NO_OFFICE'); assert.equal(validateCommand(w, { type: 'society.charity', source: 'public', group: 'g0', quantity: 20 }).ok, false, 'public grain needs a decree');
  assert.equal(validateCommand(w, { type: 'society.credit', lender: 'g3', borrower: 'g0', estate: 0, amount: 10, interest: 1 }).code, 'NOT_ASKED'); assert.notEqual(validateCommand(w, { type: 'society.credit', lender: mine(w), borrower: 'g0', estate: 0, amount: 10, interest: 1 }).code, 'NOT_ASKED');
});
test('the count of a vote can be read out, group by group', () => {
  const w = startCampaign('cosa-218'), office = nextPoll(w).office; poll(w, office, { report() {}, refresh() {}, syncHouse() {} }); const r = w.constitution.polls.at(-1), got = {}; for (const [, ...ids] of r.read) for (const id of ids) got[id] = (got[id] ?? 0) + 1;
  for (const o of r.order) assert.equal(got[o.person] ?? 0, o.units, o.name); assert.equal(pollSteps(w), r.groups + 1); for (let i = 0; i <= pollSteps(w); i++) assert.doesNotMatch(pollPanel(w, i), /undefined|NaN/); assert.match(pollPanel(w, pollSteps(w)), /declared/);
});
test('settled petitions are told in words, and the books show the price and the accounts', () => {
  const w = startCampaign('fregellae-209', { seed: 11 }); advance(w, 400); for (const k of ['desk', 'books', 'annals']) assert.doesNotMatch(polityPanel(w, k, {}), /=&gt;|=>|undefined/, k); assert.match(polityPanel(w, 'books', {}), /What grain has cost/); assert.match(panelContent(w, 'land', {}), /Vacant public land/);
});
test('every day of a campaign can be saved', () => {
  for (const [scenario, seed, days] of [['sicily-agyrium', 11, 400], ['colony', 5, 860]]) { const w = startCampaign(scenario, { seed }); for (let i = 0; i < days; i++) { advance(w, 1); validateWorld(w); } assert.equal(stateHash(loadWorld(saveWorld(w))), stateHash(w)); }
});
