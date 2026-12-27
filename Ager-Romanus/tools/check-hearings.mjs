// Exercise every catalogue entry, including non-default years for imagined towns.
// Run separately from the short command tests, e.g. node tools/check-hearings.mjs 240
import assert from 'node:assert/strict';
import { scenarios, startCampaign } from './start-campaign.mjs';
import { openingsFor } from '../src/campaign-years.js';
import { advance, command, validateWorld } from '../src/sim.js';
import { hearingView, hearingDue, hearingVenue, hearingParts, settledHearings, HEARING_INTERVAL } from '../src/polity/hearing.js';
import { HEARINGS } from '../src/polity/hearing-stories.js';
import { freeParts } from '../src/polity/desk.js';

const seed = Number(process.argv[2] ?? 240);
const starts = openingsFor(scenarios);
const found = new Set();
const covered = new Set(), agreements = new Set();
let settlements = 0;
for (const start of starts) {
  const { id, scenario, year, charter, era } = start;
  const w = startCampaign(scenario, { seed, era, ...(charter ? {charter, year} : {}) });
  const label = id + ' ' + year;
  const choose = act => {
    if (!freeParts(w) && act !== 'brief' && act !== 'enough') advance(w, 1);
    const before = freeParts(w);
    const option = hearingView(w).choices.find(a => a.id === act);
    assert.ok(option, label + ' missing ' + act);
    assert.equal(hearingParts(w, option.command), option.parts, label);
    const result = command(w, option.command);
    assert.equal(before - freeParts(w), option.parts, label + ' ' + act + ' time');
    assert.equal(result.ok, true, label + ' ' + act + ' ' + result.message);
  };
  const seen = new Set(), total = hearingView(w).total;
  assert.ok(total >= 8, label);
  for (let i = 0; i < total; i++) {
    const page = hearingView(w);
    assert.equal(page?.stage, 'witness', label);
    assert.ok(page.source && page.context && !seen.has(page.kind), label);
    seen.add(page.kind);
    covered.add(page.kind);
    assert.equal(page.venue, hearingVenue(w));
    assert.ok(page.venueLabel && page.parties.length === 2, label);
    for (let d = 0; freeParts(w) < 3 && d < 7; d++) advance(w, 1);
    assert.ok(freeParts(w) >= 3, label + ' needs enough time for three choices');
    const publicMoney = w.treasury;
    choose(i % 2 ? 'second' : 'first');
    // Match the visible observation against the two authored clues, never read
    // the hidden roll. An independent witness should lead to the same finding.
    const accord = HEARINGS[page.kind].accord;
    const method = accord?.[0] ?? (i % 2 ? 'hire' : 'inspect');
    choose(method);
    const clues = HEARINGS[page.kind][method === 'hire' ? 'report' : 'evidence'];
    const side = clues.indexOf(hearingView(w).clues.at(-1).text);
    assert.ok(side === 0 || side === 1, label);
    if (accord && !agreements.has(page.kind)) {
      const probe = structuredClone(w);
      const option = hearingView(probe).choices.find(a => a.id === 'accord');
      assert.ok(option && command(probe, option.command).ok, label);
      advance(probe, page.delay);
      const reply = hearingView(probe).choices.find(a => a.id === 'release');
      assert.ok(command(probe, reply.command).ok, label);
      assert.equal(settledHearings(probe).at(-1).finding, 'Agreement');
      assert.ok(validateWorld(probe));
      agreements.add(page.kind);
    }
    choose(side === 0 ? 'left' : 'right');
    assert.equal(w.treasury, publicMoney, label);
    assert.equal(hearingDue(w), w.day + page.delay, label);
    advance(w, page.delay);
    assert.equal(hearingView(w).stage, 'return', label);
    choose('release');
    const result = settledHearings(w).at(-1);
    assert.equal(result.finding, 'Upheld', label);
    assert.equal(result.coins, method === 'hire' ? 12 : 0, label);
    settlements++;
    if (i + 1 < total) advance(w, HEARING_INTERVAL);
  }
  assert.ok(validateWorld(w), label);
  found.add(id);
  console.log('ok', label, [...seen].join(' → '));
}
assert.deepEqual(covered, new Set(Object.keys(HEARINGS)));
assert.deepEqual(agreements, new Set(Object.keys(HEARINGS).filter(k => HEARINGS[k].accord)));
console.log('PASS', agreements.size, 'agreements and', settlements, 'settlements across', starts.length, 'starts and', found.size, 'government records at seed', seed);
