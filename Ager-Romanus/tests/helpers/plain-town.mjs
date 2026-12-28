// A town on its surveyed sheet without a government: the money, the bread and the works by themselves.
import { bundledContent } from '../../src/bundled-content.js';
import { frontierContent } from '../../src/frontier-cities.js';
import { expandedContent } from '../../src/expansion.js';
import { enlargedContent } from '../../src/enlarged-content.js';
import { surveyedContent } from '../../src/surveyed-towns.js';
import { command, createWorld } from '../../src/sim.js';

const RULES = { rules: 'living', chronicleRevision: 'local-v1', hazardRevision: 'spatial-v1', contractRevision: 'contracts-v1', populationRevision: 'legal-populations-v1', governanceRevision: 'republican-governance-v1', settlementRevision: 'settlement-v6' };
export function plainTown(scenario, fiscalRevision, { ration = false } = {}) {
  const options = { ...RULES, scenario, fiscalRevision }, content = enlargedContent(expandedContent(frontierContent(bundledContent())));
  const w = createWorld(240, { ...options, content: surveyedContent(content, createWorld(240, { ...options, content })) });
  if (ration && !command(w, { type: 'ration', enabled: true }).ok) throw Error('Could not open the standing ration');
  return w;
}
