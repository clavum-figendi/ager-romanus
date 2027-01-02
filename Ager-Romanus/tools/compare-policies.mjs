// Six ways of holding office, on the same seeds: `node tools/compare-policies.mjs [days] [seeds] [town,…]`. A town is
// written with the year it starts in, `cosa-218@197`; without one its first opening is meant. Cosa in 197, Tarraco in
// 218 and Ostia in 240 are always among them. Each policy gives ordinary orders through the ordinary door. Prints a
// table in Markdown for each town: the end of the run, and its worst months, because an average hides them.
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { availableParallelism } from 'node:os';
import { startCampaign } from './start-campaign.mjs';
import { advance, command, validateCommand } from '../src/sim.js';
import { you, personOf, yourOffices, HOUSE, affairs, holdersOf } from '../src/polity/state.js';
import { agents, isYours, openCases, SCOPES, view } from '../src/polity/desk.js';
import { left, openDecrees } from '../src/polity/decrees.js';
import { waitsForYou } from '../src/polity/government.js';
import { placesToGo } from '../src/visit.js';
import { talk } from '../src/polity/regard.js';
import { watchProvision } from '../src/polity/position.js';
import { breadAnswers } from '../src/polity/bread.js';
import { PURPOSES, poorFood } from '../src/polity/purposes.js';
import { TOWNS } from '../src/towns.js';

export const attempt = (w, c) => validateCommand(w, c).ok && command(w, c).ok;
const decide = (w, best) => { for (const c of openCases(w).filter(c => isYours(w, c))) { const list = view(w, c).options.filter(o => !o.present || c.seen).sort(best(w)); for (const o of list) if (attempt(w, { type: 'polity.case', case: c.id, way: 'decide', option: o.id, person: '' })) break; } };
const fair = () => (a, b) => (b.fair ?? 0) - (a.fair ?? 0) || (a.coins ?? 0) - (b.coins ?? 0) || a.id.localeCompare(b.id);
const propose = (w, purposes) => { for (const purpose of purposes) { const p = PURPOSES[purpose], terms = { purpose, budget: p.budget, limit: p.grain, fund: 'public' }; if (openDecrees(w, p.affair, purpose).length) continue; if (attempt(w, { type: 'polity.propose', ...terms }) || affairs(w)[p.affair].propose.flatMap(o => holdersOf(w, o)).some(h => attempt(w, { type: 'polity.ask', ...terms, person: h.holder }))) return; } };
const steward = w => agents(w).find(p => p.roles.includes('steward'));
/** What somebody who reads the panel would build for each thing that is lacking. */
const WORKS = Object.freeze({ water: ['well', 'cistern'], trade: ['granary', 'market'], walls: ['tower', 'wall'], feast: ['temple'] });
/** Does what the steward names, as far as the town lets him: each remedy once it is open, and the store when the poor are short. */
const heed = w => {
  decide(w, fair); if (w.constitution.gap) for (const a of breadAnswers(w)) if (a.way.self) attempt(w, { type: 'polity.propose', purpose: a.purpose, budget: a.terms.budget, limit: a.terms.limit, fund: 'public' }); else if (a.way.through) attempt(w, { type: 'polity.ask', purpose: a.purpose, budget: a.terms.budget, limit: a.terms.limit, fund: 'public', person: a.way.through.id });
  // Check the watch's ration at the monthly reckoning. Use the same offer and budget as the player.
  if (w.day % 30 === 0) {
    const reserve = watchProvision(w);
    if (reserve?.command) attempt(w, reserve.command);
  }
  if (poorFood(w) < 90) propose(w, ['store', 'purchase']); else if (w.treasury < 400) propose(w, ['levy']);
  for (const d of w.constitution.decrees.filter(d => waitsForYou(w, d))) attempt(w, { type: 'polity.carry', decree: d.id, quantity: d.terms.purpose === 'store' ? Math.min(w.grain, left(d).grain, Math.ceil(d.terms.limit / 3)) : 0 });
};
export const POLICIES = Object.freeze({
  'no decisions': () => {},
  'follows the steward': heed,
  'cautious delegation': w => { const s = steward(w); if (!s) return; for (const scope of SCOPES) if (!w.desk.mandates.some(m => m.scope.includes(scope))) attempt(w, { type: 'polity.mandate', to: s.id, scope, ceiling: 60, reserve: 800, report: 'after' }); },
  'active building': w => {
    for (const c of openCases(w).filter(c => isYours(w, c) && !c.seen)) attempt(w, { type: 'polity.case', case: c.id, way: 'go', option: '', person: '' });
    decide(w, fair); propose(w, [...talk(w).filter(t => t.value < 80 && t.purpose).map(t => t.purpose), 'yards', 'plots']);
    const forum = w.map.tiles.find(t => t.building?.type === 'forum'), bad = new Set(talk(w).filter(t => t.value < 80).map(t => t.purpose)); if (!forum) return;
    const lots = w.map.tiles.filter(t => t.owner === 'public' && !t.building && !t.road && Math.hypot(t.x - forum.x, t.y - forum.y) < 12);
    for (const [purpose, kinds] of Object.entries(WORKS)) if (bad.has(purpose) && !w.map.tiles.some(t => kinds.includes(t.building?.type) && t.building.progress < 100)) for (const building of kinds) for (const t of lots) if (attempt(w, { type: 'build', tile: t.id, building })) return;
  },
  'estate first': w => {
    decide(w, () => (a, b) => (a.family ?? 0) - (b.family ?? 0) || (a.fair ?? 0) - (b.fair ?? 0) || a.id.localeCompare(b.id));
    for (const d of w.country) d.fields.forEach((f, field) => { if (f.tenure === 'yours' && w.day % 360 === 210) attempt(w, { type: 'polity.field', district: d.id, field, plan: f.soil < 90 ? 'rest' : f.drain < 40 ? 'ditch' : 'dung' }); });
    for (const m of w.constitution.merchants) attempt(w, { type: 'polity.stake', merchant: m.person, coins: 80 });
  },
  'constant travel': w => { if (!w.peers.visit) { const list = placesToGo(w).filter(p => p.way); if (list.length) attempt(w, { type: 'visit.go', to: list[Math.floor(w.day / 10) % list.length].to }); } },
});
/** Always measured: what a new player meets first, and the two starts that are most unlike it. */
export const STANDARD_TOWNS = ['cosa-218@197', 'tarraco-218@218', 'colony@240'], SOUND = 60;
/** The opening a name stands for: the scenario, and which of its starts begins in that year. */
export function opening(name) {
  const [scenario, year] = name.split('@'), era = year ? [TOWNS[scenario]?.start ?? +year, ...(TOWNS[scenario]?.eras ?? []).map(e => e.start)].indexOf(+year) : 0;
  if (era < 0) throw new Error(`${scenario} has no opening in ${year}`); return { scenario, era };
}
function run(town, seed, policy, days) {
  const { scenario, era } = opening(town), w = startCampaign(scenario, { seed, era }), act = POLICIES[policy], start = w.population, poor = []; let low = Infinity, anger = 0;
  for (let d = 0; d < days && !w.fate.town && !w.fate.house; d += 10) { act(w); advance(w, 10); if (w.day % 30 === 0) poor.push(poorFood(w)); low = Math.min(low, w.treasury); anger = Math.max(anger, w.constitution.unrest.stage); }
  const ours = w.constitution.polls.filter(p => p.order.some(o => personOf(w, o.person)?.household === HOUSE)), me = personOf(w, you(w));
  return { town, seed, policy, people: Math.round(w.population * 100 / start), coins: w.treasury, purse: w.society.groups.find(g => g.id === w.society.actors.find(a => a.id === w.society.player).group).wealth, name: me?.standing ?? 0, regard: w.constitution.regard.now, stood: ours.length, won: ours.filter(p => p.order.slice(0, p.seats).some(o => personOf(w, o.person)?.household === HOUSE)).length, sound: Math.floor(poor.filter(x => x >= SOUND).length * 100 / poor.length), worst: Math.min(...poor), low, anger, warned: w.desk.cases.filter(c => c.kind === 'bread-ahead').length, fate: w.fate.town?.kind ?? w.fate.house?.kind ?? '' };
}
const main = process.argv[1] === fileURLToPath(import.meta.url);
if (main) {
  const [, , days = '1080', seeds = '11,240,412', extra = 'cosa-218,fregellae-209,corinth-44,sicily-agyrium,narbo-118,wartime-218', part] = process.argv, towns = [...new Set([...STANDARD_TOWNS, ...extra.split(',').filter(Boolean)])];
  const jobs = towns.flatMap(t => seeds.split(',').flatMap(s => Object.keys(POLICIES).map(p => [t, +s, p]))), workers = Math.min(availableParallelism(), jobs.length);
  if (part !== undefined) for (let i = +part; i < jobs.length; i += workers) process.send(run(...jobs[i], +days));
  else {
    towns.forEach(opening);
    const rows = []; await Promise.all(Array.from({ length: workers }, (_, i) => new Promise((done, fail) => { const child = fork(fileURLToPath(import.meta.url), [days, seeds, extra, String(i)]); child.on('message', r => rows.push(r)); child.on('exit', code => code ? fail(new Error(`worker ${i} failed`)) : done()); })));
    const mean = (list, f) => Math.round(list.reduce((n, r) => n + f(r), 0) / list.length);
    console.log(`${rows.length} runs of ${days} days, seeds ${seeds}. “Fed” is the share of months in which the poorer half had at least ${SOUND}% of its bread: the mean of the runs, and the worst run.`);
    for (const town of towns) {
      console.log(`\n### ${town}\n\n| Policy | Fed, mean | Fed, worst run | Hungriest month | People, % of start | Said of the town | Chest | Lowest chest | Purse | Name | Votes won | Worst anger | Ended |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |`);
      for (const p of Object.keys(POLICIES)) { const l = rows.filter(r => r.town === town && r.policy === p); console.log(`| ${p} | ${mean(l, r => r.sound)} | ${Math.min(...l.map(r => r.sound))} | ${Math.min(...l.map(r => r.worst))} | ${mean(l, r => r.people)} | ${mean(l, r => r.regard)} | ${mean(l, r => r.coins)} | ${Math.min(...l.map(r => r.low))} | ${mean(l, r => r.purse)} | ${mean(l, r => r.name)} | ${l.reduce((n, r) => n + r.won, 0)} of ${l.reduce((n, r) => n + r.stood, 0)} | ${Math.max(...l.map(r => r.anger))} | ${l.filter(r => r.fate).length} |`); }
    }
  }
}
