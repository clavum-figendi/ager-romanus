// node tools/season-audit.mjs [idle|active] [normal|hard|easy] [seed] [scenario]
// An intentionally simple player, using only public orders. Watch the worst
// month as well as the final ledger. Record growth as a milestone, as Goals does.
import {scenarios, startCampaign} from './start-campaign.mjs';
import {advance, command} from '../src/sim.js';
import {campaignGoals} from '../src/lessons.js';
import {foodSummary} from '../src/food-summary.js';
import {electionForecast} from '../src/society.js';

function play(scenario, seed, difficulty, active) {
  const w = startCampaign(scenario, {seed, difficulty}), goals = campaignGoals(w);
  const growth = goals?.goals.find(g => g.id === 'residents');
  const result = {
    scenario, seed, difficulty, active,
    homes: w.map.tiles.filter(t => t.building?.type === 'housing').length,
    room: w.housing, minFed: 100, peak: w.population, answered: 0,
  };
  if (active) {
    command(w, {type:'ration', enabled:true});
    if (w.authority.tax) command(w, {type:'tax', rate:6});
  }
  for (let i = 1; i <= (goals?.years ?? 4) * 12; i++) {
    advance(w, 30);
    result.minFed = Math.min(result.minFed, foodSummary(w));
    result.peak = Math.max(result.peak, w.population);
    if (growth?.done(w)) result.reached ??= w.day;
    if (i === 11) result.margin = electionForecast(w)?.margin;
    const poll = w.society.elections.find(e => e.office === w.society.primaryOffice);
    if (poll && result.seat === undefined) {
      result.seat = poll.ballots.slice(0, 2).some(b => b.actor === w.society.player);
      result.voteDay = poll.day;
    }
    if (active) {
      if (w.grain < w.population * 2 && w.treasury > 850)
        w.neighbors.some(n => command(w, {type:'import', neighbor:n.id, quantity:400}).ok);
      for (const d of [...w.decisions]) {
        if (d.choices.some(c => command(w, {type:'decide', id:d.id, choice:c.id}).ok)) result.answered++;
      }
    }
  }
  return {...result, pop:w.population, goal:growth?.text, met:growth?.done(w),
    fed:foodSummary(w), treasury:w.treasury, grain:w.grain};
}

const [mode='idle', difficulty='normal', seed='240', town] = process.argv.slice(2);
if (!['idle','active'].includes(mode) || !['normal','hard','easy'].includes(difficulty) || (town && !scenarios.includes(town)))
  throw Error('Expected idle or active, difficulty, seed and optional campaign id');
for (const scenario of town ? [town] : scenarios)
  console.log(JSON.stringify(play(scenario, Number(seed), difficulty, mode === 'active')));
