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
