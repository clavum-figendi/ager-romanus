// A campaign exactly as the title screen starts it when nothing is changed there: the default founding ceremony, the
// built-in catalogues and the surveyed plan. The lessons are made with it, and so are the audits and the tests.
import {LAND_REVISION,yearsOf} from './founding.js';
import {suggestedLandscape} from './survey.js';
import {surveyContent} from './survey-content.js';
import {createWorld} from './sim.js';
import {bundledContent} from './bundled-content.js';
import {frontierContent} from './frontier-cities.js';
import {expandedContent} from './expansion.js';
import {enlargedContent} from './enlarged-content.js';
import {openingContent} from './opening-content.js';
import {magistrates} from './mandates.js';
import {fregellaeContent,SETTLEMENT_REVISION} from './settlement.js';
import {newCampaignRuleOptions} from './contracts.js';
import {SICILY_ID,provincialContent} from './provincial-scenario.js';
import {POPULATION_REVISION} from './legal-population.js';
import {GOVERNANCE_REVISION} from './republican-governance.js';
import {ECONOMY_REVISION} from './frontier-economy.js';
import {CHRONICLE_REVISION} from './living.js';
import {HAZARD_REVISION} from './fire.js';
import {openingTerms} from './towns.js';
import {CIVIC_REVISION} from './civic-year.js';
import {CONSTITUTION_REVISION} from './polity/index.js';
import {FISCAL_REVISION} from './civic-costs.js';

let catalogue = null;
const base = () => catalogue ??= frontierContent(bundledContent());
/** The campaigns the title screen offers, in alphabetical order. */
export const campaignNames = () => [...Object.keys(expandedContent(base()).scenarios),'generated-colony'].sort();
/** `constitution: false` leaves out the government of the town: the older modules can then be tested by themselves, with every power in one hand. No player ever gets such a campaign. */
export function startCampaign(scenario,{difficulty = 'normal',seed = 240,era = 0,fiscalRevision = FISCAL_REVISION,constitution = true,charter = 'citizen',year = yearsOf(charter)[0]} = {}) {
  let content = enlargedContent(expandedContent(scenario === SICILY_ID ? provincialContent(base(),{revision:'coverage-v1'}) : base()));
  if (scenario === 'fregellae-209') content = fregellaeContent(content);
  const options = {scenario,content,...(era ? {era} : {}),...newCampaignRuleOptions(),historyMode:'grounded',
    populationRevision:POPULATION_REVISION,governanceRevision:GOVERNANCE_REVISION,
    economyRevision:ECONOMY_REVISION,chronicleRevision:CHRONICLE_REVISION,
    hazardRevision:HAZARD_REVISION,settlementRevision:SETTLEMENT_REVISION};
  if (fiscalRevision) options.fiscalRevision = fiscalRevision;
  if (scenario === 'generated-colony') {
    options.founding = {charter,rite:'terrain',auspices:'proceed',year};
    content = options.content = surveyContent(content,suggestedLandscape(seed));
  }
  if (difficulty !== 'normal') options.difficulty = difficulty;
  if (magistrates(scenario,content)) options.civicRevision = CIVIC_REVISION;
  if (constitution && options.civicRevision) Object.assign(options,{constitutionRevision:CONSTITUTION_REVISION},openingTerms(scenario,era));
  if (options.founding && options.constitutionRevision) options.founding.local = LAND_REVISION;
  return createWorld(seed,{...options,content:openingContent(content,createWorld(seed,options))});
}
