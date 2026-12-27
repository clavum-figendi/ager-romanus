// Exercise every catalogue entry, including non-default years for imagined towns.
// Run separately from the short command tests, e.g. node tools/check-hearings.mjs 240
import assert from 'node:assert/strict';
import { scenarios, startCampaign } from './start-campaign.mjs';
import { openingsFor } from '../src/campaign-years.js';
import { advance, command, validateWorld } from '../src/sim.js';
import { hearingView, hearingDue, settledHearings, HEARING_INTERVAL } from '../src/polity/hearing.js';
import { HEARINGS } from '../src/polity/hearing-stories.js';
import { freeParts } from '../src/polity/desk.js';

const seed = Number(process.argv[2] ?? 240);
const starts = openingsFor(scenarios);
const found = new Set();
const total = Object.keys(HEARINGS).length;
let settlements = 0;
for (const start of starts) {
  const { id, scenario, year, charter, era } = start;
  const w = startCampaign(scenario, { seed, era, ...(charter ? {charter, year} : {}) });
  const label = id + ' ' + year;
  const choose = act => {
    const option = hearingView(w).choices.find(a => a.id === act);
    assert.ok(option, label + ' missing ' + act);
    const result = command(w, option.command);
    assert.equal(result.ok, true, label + ' ' + act + ' ' + result.message);
  };
  const seen = new Set();
  for (let i = 0; i < total; i++) {
    const page = hearingView(w);
    assert.equal(page?.stage, 'witness', label);
    assert.ok(page.source && page.context && !seen.has(page.kind), label);
    seen.add(page.kind);
    const publicMoney = w.treasury;
    choose(freeParts(w) >= 2 ? i % 2 ? 'second' : 'first' : 'brief');
    // Match the visible observation against the two authored clues, never read
    // the hidden roll. An independent witness should lead to the same finding.
    const method = i % 2 || !freeParts(w) ? 'hire' : 'inspect';
    choose(method);
    const clues = HEARINGS[page.kind][method === 'hire' ? 'report' : 'evidence'];
    const side = clues.indexOf(hearingView(w).clues.at(-1).text);
    assert.ok(side === 0 || side === 1, label);
    choose(side === 0 ? 'left' : 'right');
    assert.equal(w.treasury, publicMoney, label);
    assert.equal(hearingDue(w), w.day + 8, label);
    advance(w, 8);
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
console.log('PASS', settlements, 'settlements across', starts.length, 'starts and', found.size, 'government records at seed', seed);
