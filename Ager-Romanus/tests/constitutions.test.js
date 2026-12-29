// The town constitutions: every opening has one, every record passes, and the checker catches each kind of mistake.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RECORDS, faultsOf } from '../tools/check-constitutions.mjs';
import { AFFAIRS, affairsIn, evidence, reachable } from '../src/polity/check.js';
import { recordFor } from '../src/polity/state.js';
import { TOWNS } from '../src/towns.js';
import { scenarios } from '../tools/start-campaign.mjs';

const data = JSON.parse(readFileSync(RECORDS, 'utf8')), START = { colony: 240, harbor: 240, 'wartime-218': 218, 'sicily-agyrium': 73, 'generated-colony': 194 };

test('all 41 openings have a constitution of their own', () => {
  const openings = scenarios.flatMap(s => [START[s] ?? TOWNS[s].start, ...(TOWNS[s]?.eras ?? []).map(e => e.start)].map(year => [s, year]));
  assert.equal(openings.length, 41);
  const ids = openings.map(([scenario, year]) => { const r = recordFor({ scenario }, year); assert.ok(r, `${scenario} in ${year}`); return r.id; });
  assert.equal(new Set(ids).size, 41);
  assert.equal(recordFor({ scenario: 'generated-colony', founding: { charter: 'latin' } }, 194).status, 'latin-colony', 'an imagined colony keeps the charter it was founded under');
  assert.equal(recordFor({ scenario: 'generated-colony', founding: { charter: 'citizen' } }, 194).status, 'roman-colony');
});
test('the records are sound, every phase can be reached, and every rule in play carries its evidence', () => {
  assert.deepEqual(faultsOf(data), []);
  for (const c of data.constitutions) {
    assert.equal(reachable(c).size, Object.keys(c.phases).length, c.id);
    for (const phase of Object.keys(c.phases)) for (const a of AFFAIRS) assert.ok(['attested', 'inferred', 'invented'].includes(affairsIn(c, phase)[a].evidence.label), `${c.id}/${phase}/${a}`);
    assert.ok([...evidence(c)].every(([, e]) => e.label !== 'attested' || e.sources?.length), `${c.id}: what is called attested names its source`);
  }
});
/** One deliberate mistake each, and the rule that has to catch it. */
const MISTAKES = {
  'schema:': c => { c.offices.quaestor.seats = 'two'; },
  'unique-id': (c, d) => { d.constitutions.push(structuredClone(c)); },
  'source-exists': c => { c.offices.quaestor.evidence.sources = ['nobody']; },
  'sister-status': c => { c.offices.quaestor.evidence.from.status = 'roman-colony'; },
  'sister-date': c => { c.offices.quaestor.evidence.from.yearBCE = 300; },
  'guess-attested': (c, d) => { delete d.constitutions.find(x => x.id === 'alba-303').people[1].evidence.attests; },
  reference: c => { c.offices.quaestor.requires = ['dictator']; },
  player: c => { c.player.office = 'commissioners'; },
  'absent-holder': c => { c.phases.settled.offices = c.phases.settled.offices.filter(o => o !== 'quaestor'); },
  unreachable: c => { c.transitions = c.transitions.filter(t => t.to !== 'settled'); },
  grant: c => { c.transitions[0].when = [{ kind: 'grant', from: 'nobody' }]; },
  date: c => { c.transitions[0].when = [{ kind: 'year', yearBCE: 300 }]; },
  'attendant-decides': c => { c.affairs.spend.decide = ['clerk']; },
  'no-decider': c => { c.affairs.spend.decide = []; },
};
for (const [rule, spoil] of Object.entries(MISTAKES)) test(`the checker catches a broken record: ${rule}`, () => {
  const d = structuredClone(data), c = d.constitutions.find(x => x.id === 'cosa-197'); spoil(c, d);
  const faults = faultsOf(d); assert.ok(faults.some(f => f.includes(rule)), `${rule} not among: ${faults.slice(0, 4).join(' | ')}`);
});
