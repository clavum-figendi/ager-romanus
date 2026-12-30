// The screens of a governed town: they show no office that is not there, no bad number, and only orders the rules know.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../tools/start-campaign.mjs';
import { advance, command, stateHash, validateCommand } from '../src/sim.js';
import { POLITY_PANELS, firstLines, leavingPanel, counsel, phasePanel, polityPanel } from '../src/polity-ui.js';
import { phaseOf, recordOf, titleOf } from '../src/polity/state.js';
import { change } from '../src/polity/government.js';
import { placesToGo } from '../src/visit.js';
import { goalsPanel } from '../src/lessons-ui.js';
import { chargeCard } from '../src/charges-ui.js';
import { agents, openCases, sentence } from '../src/polity/desk.js';
import { partsOf } from '../src/about-words.js';

const TOWNS = [['cosa-218', 1], ['tarraco-218', 0], ['colony', 0], ['sicily-agyrium', 0], ['palma-123', 0], ['wartime-218', 0]];
const decode = s => s.replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
for (const [scenario, era] of TOWNS) test(`${scenario}: every screen reads the campaign and changes nothing`, () => {
  const w = startCampaign(scenario, { era }); advance(w, 215); const hash = stateHash(w), absent = Object.keys(recordOf(w).offices).filter(o => !phaseOf(w).offices.includes(o)).map(o => titleOf(w, o));
  const pages = [...POLITY_PANELS.map(k => [k, polityPanel(w, k, {})]), ['journeys', leavingPanel(w, placesToGo(w))]];
  for (const [name, html] of pages) {
    assert.doesNotMatch(html, /undefined|NaN|\[object/, name);
    for (const [, json] of html.matchAll(/data-order="([^"]*)"/g)) { const c = JSON.parse(decode(json)), r = validateCommand(w, c); assert.notEqual(r.code, 'MALFORMED', `${name}: ${json}`); if (!r.ok) assert.ok(r.message, `${name}: a refusal says why`); }
  }
  const offices = /<ul class="pl-offices">(.*?)<\/ul><\/(?:section|details|div)>/s.exec(pages.find(([k]) => k === 'government')[1])[1]; for (const title of absent) assert.equal(offices.includes(`<strong>${title}</strong>`), false, `${title} is not there in this phase`);
  assert.ok(counsel(w)[0].length > 10); assert.equal(firstLines(w).length, 3); assert.equal(stateHash(w), hash);
});
test('no screen of a governed town offers a tax rate or a standing ration', () => { const w = startCampaign('cosa-218', { era: 1 }); for (const k of POLITY_PANELS) assert.doesNotMatch(polityPanel(w, k, {}), /"type":"(tax|ration)"|Tax rate/); assert.doesNotMatch(goalsPanel(w, { seen: new Set() }, { campaigns: {}, lessons: {} }), /care house|Election every year/); });
test('a change of government gets one page that says what ended and what began', () => {
  const w = startCampaign('cosa-218', { era: 1 }), t = recordOf(w).transitions[0]; change(w, t, { report() {}, refresh() {}, syncHouse() {} }); const html = phasePanel(w);
  assert.match(html, /is over/); assert.doesNotMatch(html, /undefined/); assert.match(html, /ahead of the record/);
});
test('a button for a farm visit is the order it says it is', () => { const w = startCampaign('cosa-218', { era: 1 }), html = polityPanel(w, 'country', {}), c = JSON.parse(decode(/data-order="([^"]*)"/.exec(html)[1])); assert.equal(c.type, 'polity.inspect'); assert.ok(command(w, c).ok); });
test('a charge that is held says on what terms and what was settled lately, and takes new terms for the same person', () => {
  const w = startCampaign('cosa-218', { era: 1, seed: 5 }), who = agents(w).find(p => p.condition !== 'enslaved').id, order = terms => ({ type: 'polity.mandate', to: who, scope: 'house', ceiling: 300, reserve: 0, report: 'after', ...terms }); assert.ok(command(w, order({})).ok);
  while (!w.desk.mandates[0].log.length && w.day < 720) advance(w, 5); const [old] = w.desk.mandates; assert.ok(old.log.length, 'something was settled'); const html = decode(chargeCard(w, 'house'));
  assert.ok(html.includes(sentence(w, old))); assert.match(html, /<summary>Lately<\/summary><ul class="pl-list"><li>/); assert.match(html, new RegExp(`name="to" value="${who}" checked`)); assert.match(html, /name="ceiling"[^>]*value="300"/); assert.match(html, /value="after" selected/);
  assert.ok(command(w, order({ ceiling: 50, report: 'ask' })).ok); const [now] = w.desk.mandates; assert.equal(w.desk.mandates.length, 1); assert.deepEqual([now.ceiling, now.report, now.review, now.log], [50, 'ask', old.review, old.log], 'he goes on');
});
test('whoever has left the town is never shown by his number', () => {
  const w = startCampaign('cosa-218', { era: 1, seed: 5 }); while (!openCases(w).some(c => c.owner.startsWith('p')) && w.day < 720) advance(w, 5);
  const c = openCases(w).find(c => c.owner.startsWith('p')); assert.ok(c, 'somebody else has a matter to decide'); w.people = w.people.filter(p => p.id !== c.owner);
  for (const k of POLITY_PANELS) assert.doesNotMatch(polityPanel(w, k, {}).replace(/<[^>]*>/g, ' '), /\bp\d+\b/, k); assert.match(polityPanel(w, 'desk', {}), /Whoever was to decide it has gone/);
});
test('a name in a text opens the card of whoever bears it, and of nobody where two may be meant', () => {
  const w = startCampaign('cosa-218', { era: 1 }), linked = text => partsOf(w, text).filter(Array.isArray).map(([name]) => name), [mine] = w.people.filter(p => p.id.startsWith('h') && p.sex === 'f');
  assert.deepEqual(linked(`${mine.name} is at home.`), [mine.name]); w.society.groups.push({ ...w.society.groups.at(-1), id: 'told', name: `${mine.name}’s family` }); w.people = [...w.people];
  assert.deepEqual(linked(`${mine.name} is at home.`), []);
});
