import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, advance, command, validateCommand, validateWorld } from '../src/sim.js';
import { expandedContent } from '../src/expansion.js';
import { frontierContent } from '../src/frontier-cities.js';
import { bundledContent } from '../src/bundled-content.js';
import { enlargedContent } from '../src/enlarged-content.js';

const content = enlargedContent(expandedContent(frontierContent(bundledContent())));
const RULES = { rules: 'living', contractRevision: 'contracts-v1', chronicleRevision: 'local-v1', populationRevision: 'legal-populations-v1', governanceRevision: 'republican-governance-v1', settlementRevision: 'settlement-v6' };

test('the home pasture the sheep leave in summer keeps the herd’s pasture figure in step', () => {
  const w = createWorld(4, { scenario: 'alba-fucens-303', content, ...RULES });
  assert.ok(command(w, { type: 'settlement.transhumance', enabled: true }).ok);
  for (let d = 0; d < 330; d++) { advance(w, 1); assert.equal(w.herds[1].pasture, w.logistics.grazing[1].grass, `day ${w.day}`); }
  assert.equal(validateWorld(w), true);
});

test('two groups with a dispute on record between them cannot merge', () => {
  const w = createWorld(9, { scenario: 'cosa-218', content, ...RULES }); advance(w, 5);
  const [a, b] = w.society.groups.filter((g, i, all) => all.some(o => o !== g && o.cohort === g.cohort && o.tenure === g.tenure && o.legalStatus === g.legalStatus && o.legalCondition === g.legalCondition && o.citizenship === g.citizenship && o.controller === g.controller && o.patron === g.patron && o.networks.join('|') === g.networks.join('|') && !w.society.loans.some(l => [l.borrower, l.lender].includes(g.id)))).slice(0, 2);
  assert.ok(a && b, 'two compatible groups');
  assert.equal(validateCommand(w, { type: 'society.merge', from: a.id, into: b.id }).ok, true);
  w.society.disputes.push({ id: 'dispute-x', kind: 'rent', estate: 0, claimant: b.id, respondent: a.id, amount: 10, status: 'settled', day: w.day });
  const r = validateCommand(w, { type: 'society.merge', from: a.id, into: b.id });
  assert.equal(r.ok, false); assert.match(r.message, /dispute/);
});
