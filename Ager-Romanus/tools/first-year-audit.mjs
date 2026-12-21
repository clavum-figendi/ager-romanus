// Default: no orders, seed 240, each shipped scenario plus a generated town.
// --term runs five years. --legacy omits fiscal rules. --upkeep-v1 selects
// the first revision, before targeted rations. --answers reviews
// petitions monthly. --manage also tries a six percent tax. --seed=N sets the seed.
// Reproduce the default founding ceremony and built-in catalogues in main.js.
import {suggestedLandscape} from '../src/survey.js';
import {surveyContent} from '../src/survey-content.js';
import {createWorld,advance,command,validateWorld,stateHash,saveWorld,loadWorld} from '../src/sim.js';
import {foodSummary} from '../src/food-summary.js';
import {bundledContent} from '../src/bundled-content.js';
import {frontierContent} from '../src/frontier-cities.js';
import {expandedContent} from '../src/expansion.js';
import {enlargedContent} from '../src/enlarged-content.js';
import {surveyedContent} from '../src/surveyed-towns.js';
import {approachContent} from '../src/approach-streets.js';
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

import {FISCAL_REVISION} from '../src/civic-costs.js';
const base = frontierContent(bundledContent());
function start(scenario,difficulty) {
  let content = enlargedContent(expandedContent(scenario === SICILY_ID ? provincialContent(base,{revision:'coverage-v1'}) : base));
  if (scenario === 'fregellae-209') content = fregellaeContent(content);
  const options = {scenario,content,...newCampaignRuleOptions(),historyMode:'grounded',
    populationRevision:POPULATION_REVISION,governanceRevision:GOVERNANCE_REVISION,
    economyRevision:ECONOMY_REVISION,chronicleRevision:CHRONICLE_REVISION,
    hazardRevision:HAZARD_REVISION,settlementRevision:SETTLEMENT_REVISION};
  if (!legacy) options.fiscalRevision=prior?'upkeep-v1':FISCAL_REVISION;
  if (scenario === 'generated-colony') {
    options.founding = {charter:'citizen',rite:'terrain',auspices:'proceed'};
    content = options.content = surveyContent(content,suggestedLandscape(seed));
  }
  if (difficulty !== 'normal') options.difficulty = difficulty;
  if (scenario === 'generated-colony' || Object.hasOwn(mandates,scenario)) options.civicRevision = 'civic-v1';
  const town = createWorld(seed,options);
  let plan = surveyedContent(content,town);
  if (plan === content && campaignGoals(town)) plan = approachContent(content,town);
  return plan === content ? town : createWorld(seed,{...options,content:plan});
}

const scenarios = [...Object.keys(expandedContent(base).scenarios),'generated-colony'].sort();
// A reproducible comparison, not an optimal policy. At monthly intervals
// choose a legal answer with the smallest immediate demand on public coin.
const prior = process.argv.includes('--upkeep-v1');
const legacy = process.argv.includes('--legacy');
const managed = process.argv.includes('--manage');
const answersOnly = process.argv.includes('--answers');
if (prior && legacy) throw Error('Choose a single fiscal revision');
if (managed && answersOnly) throw Error('Choose either --manage or --answers');
const seed = Number(process.argv.find(arg=>arg.startsWith('--seed='))?.slice(7) ?? 240);
if (!Number.isSafeInteger(seed) || seed<1) throw Error('Expected a positive integer seed');
const levels = process.argv.slice(2).filter(x=>x!=='--upkeep-v1'&&x!=='--legacy'&&x!=='--manage'&&x!=='--answers'&&!x.startsWith('--seed='));
function review(w) {
  if(managed && w.taxRate < 6 && w.authority.tax) command(w,{type:'tax',rate:6});
  for(const d of [...w.decisions]) {
    const choices = d.choices.map(c=>({type:'decide',id:d.id,choice:c.id}));
    let best, balance = -1;
    for(const cmd of choices) {
      const trial = structuredClone(w);
      if(command(trial,cmd).ok && trial.treasury > balance){
        best = cmd;
        balance = trial.treasury;
      }
    }
    if(best && !command(w,best).ok) throw Error('Answer differed from preview');
  }
}
const years = levels[0] === '--term' ? 5 : 1;
if (years === 5) levels.shift();
for (const difficulty of levels.length ? levels : ['easy','normal','hard']) {
  if (!['easy','normal','hard'].includes(difficulty)) throw Error('Expected easy, normal or hard');
  for (const scenario of scenarios) {
    try {
      const w = start(scenario,difficulty);
      const opening = {population:w.population,capacity:w.housing,treasury:w.treasury};
      let leastFed = foodSummary(w), lowCash = w.treasury;
      const annual = [];
      for (let month=0;month<12*years;month++) {
        if(managed || answersOnly) review(w);
        advance(w,30);
        leastFed = Math.min(leastFed,foodSummary(w));
        lowCash = Math.min(lowCash,w.treasury);
        if (w.day%360 === 0) annual.push({emergency:w.stats.emergencyPaid,upkeep:w.stats.maintenancePaid,day:w.day,population:w.population,food:foodSummary(w),
          treasury:w.treasury,timber:w.timber,office:w.authority.spend});
      }
      validateWorld(w);
      if (stateHash(loadWorld(saveWorld(w))) !== stateHash(w)) throw Error('Save round trip changed the state');
      console.log(JSON.stringify({seed,legacy,revision:w.options.fiscalRevision,managed,answersOnly,scenario,difficulty,year:w.startYearBCE,opening,leastFed,lowCash,annual,
        population:w.population,treasury:w.treasury,timber:w.timber,office:w.authority.spend}));
    } catch (error) {
      console.error(scenario,difficulty,error.message);
      process.exitCode = 1;
    }
  }
}
