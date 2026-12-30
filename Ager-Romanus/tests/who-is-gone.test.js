// Whoever dies, goes home or runs away leaves a name, promises, debts and a shop behind him; and how a decision and its reasons are told.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../tools/start-campaign.mjs';
import { answerOf } from '../src/happenings.js';
import { quoted, settledAs } from '../src/kernel.js';
import { agree } from '../src/number-words.js';
import { shopsOf } from '../src/polity/shops.js';
import { ESTATE_ORDER, estateDay } from '../src/polity/estate.js';
import { depart, makePerson, owe, partOf } from '../src/polity/people.js';
import { completePolity } from '../src/polity/index.js';
import { clause } from '../src/polity/reasons.js';
import { HOUSE, nameOf, personOf, you } from '../src/polity/state.js';
import { loadWorld, saveWorld, validateWorld } from '../src/sim.js';

const somebody = w => w.people.find(p => p.household !== HOUSE && !/^[hr]/.test(p.id) && p.roles.includes('council'));
const no = (code, text) => ({ code, text });
/** What the rules are given to work with: here it only writes down what it is told. */
const ledger = () => { const said = [], paid = []; return { said, paid, report: (kind, title, text) => said.push({ kind, title, text }), pay: (_, coins) => paid.push(coins), open() {} }; };

test('who is gone keeps his name; his goods and debts pass to his heir, and his word ends with him', () => {
  let w = startCampaign('cosa-218', { seed: 1 }); const p = somebody(w), me = you(w), loan = owe(w, me, p.id, 'loan'), word = owe(w, p.id, me, 'support', { open: true }), heir = makePerson(w, { roles: p.roles, interest: p.interest });
  w.constitution.estate.loans.push({ person: p.id, coins: 150, from: w.day, due: w.day + 720, district: 0, field: 0 }); depart(w, p, heir);
  assert.equal(personOf(w, p.id) ?? null, null); assert.equal(nameOf(w, p.id), p.name); assert.notEqual(heir.name, p.name);
  assert.equal(loan.creditor, heir.id); assert.equal(loan.settled, null); assert.equal(w.constitution.estate.loans[0].person, heir.id);
  assert.equal(word.debtor, p.id); assert.equal(word.settled, w.day);
  w.constitution.estate.loans = []; w = loadWorld(saveWorld(w)); assert.equal(validateWorld(w), true); assert.equal(nameOf(w, p.id), p.name);
  assert.equal(nameOf(w, 'p999'), 'somebody who is no longer here');
});
test('whoever follows at the head of your house takes over its whole word', () => {
  const w = startCampaign('cosa-218', { seed: 1 }), p = somebody(w), old = personOf(w, you(w)), next = makePerson(w, { roles: ['household'], household: HOUSE }), word = owe(w, old.id, p.id, 'support', { open: true }), due = owe(w, p.id, old.id, 'vote');
  depart(w, old, next); assert.deepEqual([word.debtor, word.settled, due.creditor, due.settled], [next.id, null, next.id, null]);
});
test('a save from before the names were kept ends the promises of those who are gone', () => {
  const w = startCampaign('cosa-218', { seed: 1 }), p = somebody(w), word = owe(w, p.id, you(w), 'support', { open: true });
  w.people = w.people.filter(x => x !== p); delete w.constitution.gone; completePolity(w);
  assert.deepEqual(w.constitution.gone, {}); assert.equal(word.settled, w.day); assert.equal(validateWorld(loadWorld(saveWorld(w))), true);
});
test('a shop whose keeper left nobody is wound up, and nothing can be fetched from it before', () => {
  const w = startCampaign('cosa-218', { seed: 1 }), p = somebody(w), ctx = ledger(), e = w.constitution.estate; e.shops.push({ person: p.id, trade: 'cloth', since: w.day, worth: 100, due: 7, tile: null });
  assert.equal(ESTATE_ORDER.issue(w, { act: 'collect', what: '', person: p.id }, no, { wealth: 100 }), null); depart(w, p);
  assert.equal(ESTATE_ORDER.issue(w, { act: 'collect', what: '', person: p.id }, no, { wealth: 100 }).code, 'BLOCKED');
  w.day += 30 - w.day % 30; estateDay(w, ctx); const told = ctx.said.find(r => r.title === 'A shop of yours is given up');
  assert.deepEqual(e.shops, []); assert.ok(ctx.paid.includes(-57), String(ctx.paid)); assert.ok(told.text.startsWith(`${p.name} is gone, and nobody carries it on.`)); assert.match(told.text, /57 coins come back to you\.$/);
});
test('a shop of yours that has burned down brings nothing, and stops nothing', () => {
  const w = startCampaign('cosa-218', { seed: 1 }), p = somebody(w), tile = w.map.tiles.find(t => !t.building).id, s = { person: p.id, trade: 'bakery', since: w.day, worth: 100, due: 0, tile };
  shopsOf(w).push({ tile, type: 'bakery', stands: 'freed', person: p.id, name: p.name, net: 12 }); w.constitution.estate.shops.push(s); w.day += 30 - w.day % 30; estateDay(w, ledger());
  assert.deepEqual([s.worth, s.due], [100, 0]);
});
test('a part in the town is said in words, and a number with its noun', () => {
  assert.equal(partOf({ roles: ['roman'] }), 'sent from Rome'); assert.equal(partOf({ roles: ['broker', 'struck'] }), 'no longer in the council'); assert.equal(partOf({ roles: ['freed'] }), 'known in the town');
  assert.equal(agree('1 family have come in with what they could carry.'), '1 family has come in with what they could carry.'); assert.equal(agree('There are 1 day left.'), 'There is 1 day left.'); assert.equal(agree('There are 11 days left.'), 'There are 11 days left.');
});
test('a decision names the matter, and a matter that is a question keeps its mark', () => {
  assert.equal(settledAs('The boundary', 'Let them dig'), 'The boundary: Let them dig'); assert.equal(settledAs('Who builds the wall?', 'Marcus Critonius'), 'Who builds the wall? Marcus Critonius');
  for (const title of ['The boundary', 'Who builds the wall?']) assert.deepEqual(answerOf({ title: 'Gaius Vettius has decided', text: `${settledAs(title, 'Marcus Critonius')}.` }), { title, by: 'Gaius Vettius has decided', choice: 'Marcus Critonius.' });
  assert.equal(quoted('A cart'), '“A cart”'); assert.equal(quoted('“The wet one”'), '“The wet one”');
  assert.equal(clause('you did not come'), 'you did not come'); assert.equal(clause('“Half a roof”'), 'people spoke of “Half a roof”');
});
