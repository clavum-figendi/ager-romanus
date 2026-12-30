// What a player reads and presses on every page of a governed town: numbers agree with their nouns, no open button is
// refused, a shut one says why, nothing is without a name, and the farming year stands under the months of the calendar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../tools/start-campaign.mjs';
import { POLICIES } from '../tools/compare-policies.mjs';
import { advance, command, validateCommand } from '../src/sim.js';
import { agree, tally } from '../src/number-words.js';
import { civilMonths, civilShort, prose } from '../src/view.js';
import { gateIssue } from '../src/street-business.js';
import { refusal } from '../src/ask-instead.js';
import { watchPanel } from '../src/civic-ui.js';
import { personOf, you } from '../src/polity/state.js';
import { housesOf } from '../src/town-houses.js';
import { openCases } from '../src/polity/desk.js';
import { raidStage } from '../src/polity/raids.js';
import { pages, words } from './helpers/pages.mjs';

const plain = s => s.replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
// Words in -s that are no plural.
const SINGLE = /^(is|was|has|as|its|this|us|grass|less|across|class|goes|makes|gives|brings|his|always|perhaps)$/;

test('a number and its noun agree, however the noun is qualified', () => {
  assert.deepEqual(['coins', 'families without a plot', 'men', 'iugera', 'citizen farms', 'loads of grain'].map(x => tally(1, x)), ['1 coin', '1 family without a plot', '1 man', '1 iugerum', '1 citizen farm', '1 load of grain']);
  assert.equal(tally(2, 'men'), '2 men'); assert.equal(agree('1 coins and 21 coins, 1 families are here'), '1 coin and 21 coins, 1 family is here');
});

test('a report puts its sums in thousands, and leaves years and the numbers of inscriptions as they are', () => {
  assert.equal(prose('the chest pays 1200 coins, and 15000 people hear of it.'), 'The chest pays 1,200 coins, and 15,000 people hear of it.');
  for (const text of ['A colony among the Raurici (CIL X 6087; Pliny, Natural History 4.106).', 'A stone (CIL I² 1529).', 'A. Mastino and C. Vismara (1994).', 'In 1204 BCE.']) assert.equal(prose(text), text);
});

test('every page of five towns for a year: no singular with a plural, nobody named by a number, no open button that is refused, no shut one without a reason', () => {
  const faults = new Set();
  for (const [id, era] of [['cosa-218', 1], ['tarraco-218', 0], ['colony', 0], ['corinth-44', 0], ['sicily-agyrium', 0]]) {
    const w = startCampaign(id, { seed: 240, era });
    for (let month = 0; month < 12; month++) {
      for (const [name, html] of pages(w)) {
        for (const m of words(html).matchAll(/(?<![\d.,–-])1(?: |\u0001)+([a-z]+s)\b/g)) if (!SINGLE.test(m[1])) faults.add(`${name}: 1 ${m[1]}`);
        for (const m of words(html).matchAll(/(?<![\w-])[hpr]\d+\b/g)) faults.add(`${name}: ${m[0]} for a name`);
        for (const [tag] of html.matchAll(/<button[^>]*>/g)) {
          const order = tag.match(/data-(?:cmd|order)="([^"]+)"/); if (!order || /\sdisabled|aria-disabled/.test(tag)) continue;
          const r = validateCommand(w, JSON.parse(plain(order[1]))); if (!r.ok) faults.add(`${name}: ${order[1].slice(0, 60)} is refused: ${r.message}`);
        }
      }
      for (let d = 0; d < 30; d += 10) { POLICIES['active building'](w); advance(w, 10); }
    }
  }
  assert.deepEqual([...faults], []);
});

test('the watch says who walks, and a watch that cannot be doubled says why', () => {
  const w = startCampaign('cosa-218', { seed: 240, era: 1 }), gate = { type: 'civic.gates', barred: true }, why = gateIssue(w, gate) || refusal(w, gate);
  assert.ok(why); assert.ok(plain(watchPanel(w)).includes(why));
  w.constitution.offices['chief-magistrate'][0].holder = you(w);
  w.constitution.decrees.push({ ...w.constitution.decrees[0], id: 900, affair: 'alarm', terms: { purpose: 'watch', place: null, limit: 0, used: 0 }, budget: 120, spent: 0, until: 90 });
  assert.ok(command(w, { type: 'quarter', duty: 'fire', tile: w.map.tiles.find(t => t.road).id }).ok);
  assert.equal(w.events[0].title, 'The lamps go round'); assert.match(w.events[0].text, /^\S.* walk tonight, with a lamp/);
});

test('the months over the crops are those of the calendar, which in 197 ran a season ahead', () => {
  const w = startCampaign('cosa-218', { seed: 240, era: 1 }), months = civilMonths(w);
  assert.equal(months[0][0], 0); assert.ok(months.length >= 12); assert.ok(months.every(([at], i) => !i || at > months[i - 1][0]));
  // The corn is cut about the hundred-and-tenth day, in the sun's June: the calendar of 197 calls it September.
  assert.equal(civilShort(months.findLast(([at]) => at <= 110)[1]), 'Sep');
});

test('whoever stands at the wall has a name, and a petition withdrawn during the day leaves every page standing', () => {
  const w = startCampaign('cosa-218', { seed: 240, era: 1 }); while (!raidStage(w)) advance(w, 1);
  w.constitution.raid.men = 8; const c = openCases(w)[0]; w.desk.cases.push({ ...structuredClone(c), id: 'case-withdrawn', kind: 'petition', affair: 'bread', owner: 'nobody', data: { kind: 'poor', decision: 'withdrawn' } });
  for (const [name, html] of pages(w)) assert.doesNotMatch(words(html), /\bundefined\b|\bNaN\b|\[object /, name);
  assert.ok(pages(w).some(([, html]) => html.includes('Those you brought'))); assert.ok(!openCases(w).some(x => x.id === 'case-withdrawn'));
});

test('on New Year’s day the head of every house is a person already, whoever has died and whoever has risen', () => {
  const w = startCampaign('palma-123', { seed: 240, era: 0 });
  for (let year = 1; year <= 6; year++) { advance(w, 360 - w.day % 360); for (const h of housesOf(w)) if (h.actor !== w.society.player) assert.equal(personOf(w, `r${h.id}`)?.name, h.name); }
});
