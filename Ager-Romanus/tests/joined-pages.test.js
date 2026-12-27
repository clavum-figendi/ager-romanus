// The older screens inside a governed town: kin, promises, advice and the guide speak of offices and votes, and what they
// offer moves the vote.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../tools/start-campaign.mjs';
import { advance, command, loadWorld, saveWorld, stateHash, validateCommand } from '../src/sim.js';
import { HOUSE, personOf, you } from '../src/polity/state.js';
import { candidates, nextPoll, poll } from '../src/polity/government.js';
import { joined, tie } from '../src/polity/people.js';
import { wordKept } from '../src/polity/index.js';
import { familyOf } from '../src/view.js';
import { housesOf } from '../src/town-houses.js';
import { realmPanel, setRealmTab } from '../src/realm-ui.js';
import { panelContent } from '../src/panels.js';
import { polityPanel } from '../src/polity-ui.js';
import { advisorNotes } from '../src/advisor-notes.js';
import { needsNow, timelineHTML, verdict } from '../src/town-glance.js';
import { pledgePanel } from '../src/mandates.js';

const cosa = (days = 0) => { const w = startCampaign('cosa-218', { era: 1 }); if (days) advance(w, days); familyOf(w).wealth = 5000; return w; };
const quiet = { report() {}, refresh() {}, syncHouse() {} };

test('a marriage joins a house: its head warms to yours and it puts nobody up against your man', () => {
  const w = cosa(), rival = housesOf(w).find(h => h.actor && h.actor !== w.society.player), id = `r${rival.id}`, girl = w.settlement.realm.house.members.find(m => m.tie === 'daughter'); girl.born = w.day - 16 * 360;
  const before = tie(personOf(w, id), HOUSE), r = command(w, { type: 'realm.house', act: 'wed', member: girl.id, house: rival.actor }); assert.equal(r.ok, true, r.message);
  assert.equal(tie(personOf(w, id), HOUSE), before + 35); assert.ok(joined(w).kin.has(id));
  const office = nextPoll(w).office; if (candidates(w, office).some(p => p.id === you(w))) assert.equal(candidates(w, office).some(p => p.id === id), false);
  w.settlement.realm.house.alliances[0].until = w.day; assert.equal(joined(w).kin.size, 0, 'the tie lapses');
});
test('a loan binds a house whose head then speaks for your man', () => {
  const lent = cosa(), plain = cosa(), free = housesOf(lent).filter(h => !h.actor); assert.ok(free.length);
  for (const h of free) { const r = command(lent, { type: 'realm.house', act: 'bind', member: -1, house: String(h.id) }); assert.equal(r.ok, true, r.message); }
  assert.deepEqual([...joined(lent).bound].sort(), free.map(h => `r${h.id}`).sort());
  const office = nextPoll(lent).office, share = w => { w.constitution.standing[office] = you(w); poll(w, office, quiet); return w.constitution.polls.at(-1).order.find(o => o.person === you(w))?.units ?? 0; };
  assert.ok(share(lent) >= share(plain)); assert.equal(stateHash(loadWorld(saveWorld(lent))), stateHash(lent));
});
test('men are put forward office by office, not through the older candidate', () => {
  const w = cosa(), r = validateCommand(w, { type: 'realm.house', act: 'stand', member: -1, house: '' }); assert.equal(r.ok, false); assert.match(r.message, /Who decides/);
  setRealmTab('house'); const html = realmPanel(w); assert.match(html, /polity\.stand/); assert.match(html, /Towards your house/); assert.doesNotMatch(html, /25 votes|Name worth|you direct the town|undefined/);
});
test('a public promise moves your name and those who sway votes', () => {
  const w = cosa(), me = personOf(w, you(w)), broker = w.people.find(p => p.roles.includes('broker')), name = me.standing, friend = tie(broker, HOUSE);
  assert.match(wordKept(w, true), /^your name \+8$/); assert.equal(tie(broker, HOUSE), friend + 8); wordKept(w, false); assert.equal(me.standing, name - 4);
  const html = pledgePanel(w, 1440); assert.match(html, /You need not choose/); assert.doesNotMatch(html, /platform|constituency/i);
});
test('the guide and the notes speak of decrees, not of orders a magistrate cannot give', () => {
  const w = cosa(40), guide = panelContent(w, 'howto', { started: true }); assert.match(guide, /decree/); assert.doesNotMatch(guide, /Council, (Accounts|Defence)|buy 200 grain/);
  for (const n of advisorNotes(w)) { assert.doesNotMatch(n.text, /tax|open rations/i); assert.ok(!n.action.panel || !['economy', 'council', 'society'].includes(n.action.panel)); }
  w.day = nextPoll(w).day - 20; assert.ok(needsNow(w).some(x => x[1] === 'The town votes' && x[3].includes('government')));
});
test('the timeline names who held the first office, and dates carry the civil year', () => {
  const w = cosa(700), html = timelineHTML(w); assert.match(html, /class="ours"|<small class="">/); assert.doesNotMatch(html, /undefined/); assert.equal(verdict(cosa(10)).house.grade, 'too early to tell');
  assert.doesNotMatch(polityPanel(w, 'desk', {}), /\?:|bid-\d|: bid \d/); assert.ok(w.events.every(e => !/\b(until|by|on) day \d/.test(e.text ?? '')));
});
