// A campaign exactly as the title screen starts it, without a browser: the default founding ceremony, the built-in
// catalogues and the surveyed plan (main.js, action 'new'). Used by the audits and by the first-year tests.
import {suggestedLandscape} from '../src/survey.js';
import {surveyContent} from '../src/survey-content.js';
import {createWorld} from '../src/sim.js';
import {bundledContent} from '../src/bundled-content.js';
import {frontierContent} from '../src/frontier-cities.js';
import {expandedContent} from '../src/expansion.js';
import {enlargedContent} from '../src/enlarged-content.js';
import {openingContent} from '../src/opening-content.js';
import {mandates} from '../src/mandates.js';
import {campaignGoals} from '../src/lessons.js';
import {fregellaeContent,SETTLEMENT_REVISION} from '../src/settlement.js';
import {newCampaignRuleOptions} from '../src/contracts.js';
import {SICILY_ID,provincialContent} from '../src/provincial-scenario.js';
import {POPULATION_REVISION} from '../src/legal-population.js';
import {GOVERNANCE_REVISION} from '../src/republican-governance.js';
import {ECONOMY_REVISION} from '../src/frontier-economy.js';
import {CHRONICLE_REVISION} from '../src/living.js';
import {HAZARD_REVISION} from '../src/fire.js';

import {CIVIC_REVISION} from '../src/civic-year.js';
import {CONSTITUTION_REVISION} from '../src/polity/index.js';
import {FISCAL_REVISION} from '../src/civic-costs.js';

const base = frontierContent(bundledContent());
/** The campaigns the title screen offers, in alphabetical order. */
export const scenarios = [...Object.keys(expandedContent(base).scenarios),'generated-colony'].sort();
/** `constitution: false` leaves out the government of the town: the older modules can then be tested by themselves, with every power in one hand. No player ever gets such a campaign. */
export function startCampaign(scenario,{difficulty = 'normal',seed = 240,era = 0,fiscalRevision = FISCAL_REVISION,constitution = true,charter = 'citizen'} = {}) {
  let content = enlargedContent(expandedContent(scenario === SICILY_ID ? provincialContent(base,{revision:'coverage-v1'}) : base));
  if (scenario === 'fregellae-209') content = fregellaeContent(content);
  const options = {scenario,content,...(era ? {era} : {}),...newCampaignRuleOptions(),historyMode:'grounded',
    populationRevision:POPULATION_REVISION,governanceRevision:GOVERNANCE_REVISION,
    economyRevision:ECONOMY_REVISION,chronicleRevision:CHRONICLE_REVISION,
    hazardRevision:HAZARD_REVISION,settlementRevision:SETTLEMENT_REVISION};
  if (fiscalRevision) options.fiscalRevision = fiscalRevision;
  if (scenario === 'generated-colony') {
    options.founding = {charter,rite:'terrain',auspices:'proceed'};
    content = options.content = surveyContent(content,suggestedLandscape(seed));
  }
  if (difficulty !== 'normal') options.difficulty = difficulty;
  if (scenario === 'generated-colony' || Object.hasOwn(mandates,scenario)) options.civicRevision = CIVIC_REVISION;
  if (constitution && options.civicRevision) options.constitutionRevision = CONSTITUTION_REVISION;
  return createWorld(seed,{...options,content:openingContent(content,createWorld(seed,options))});
}
