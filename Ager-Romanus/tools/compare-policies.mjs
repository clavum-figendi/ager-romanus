// Five ways of holding office, on the same seeds: `node tools/compare-policies.mjs [days] [seeds] [scenario,…]`.
// Each policy gives ordinary orders through the ordinary door. Prints a table in Markdown: the end of the run, and the
// worst month of each year, because an average hides it.
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { startCampaign } from './start-campaign.mjs';
import { advance, command, validateCommand } from '../src/sim.js';
import { you, personOf, yourOffices, HOUSE, affairs, holdersOf } from '../src/polity/state.js';
import { agents, isYours, openCases, SCOPES, view } from '../src/polity/desk.js';
import { openDecrees } from '../src/polity/decrees.js';
import { PURPOSES } from '../src/polity/purposes.js';
import { placesToGo } from '../src/visit.js';
import { talk } from '../src/polity/regard.js';

const attempt = (w, c) => validateCommand(w, c).ok && command(w, c).ok;
const decide = (w, best) => { for (const c of openCases(w).filter(c => isYours(w, c))) { const list = view(w, c).options.filter(o => !o.present || c.seen).sort(best(w)); for (const o of list) if (attempt(w, { type: 'polity.case', case: c.id, way: 'decide', option: o.id, person: '' })) break; } };
const fair = () => (a, b) => (b.fair ?? 0) - (a.fair ?? 0) || (a.coins ?? 0) - (b.coins ?? 0) || a.id.localeCompare(b.id);
const propose = (w, purposes) => { for (const purpose of purposes) { const p = PURPOSES[purpose], terms = { purpose, budget: p.budget, limit: p.grain, fund: 'public' }; if (openDecrees(w, p.affair, purpose).length) continue; if (attempt(w, { type: 'polity.propose', ...terms }) || affairs(w)[p.affair].propose.flatMap(o => holdersOf(w, o)).some(h => attempt(w, { type: 'polity.ask', ...terms, person: h.holder }))) return; } };
const steward = w => agents(w).find(p => p.roles.includes('steward'));
/** What somebody who reads the panel would build for each thing that is lacking. */
const WORKS = Object.freeze({ water: ['well', 'cistern'], trade: ['granary', 'market'], walls: ['tower', 'wall'], feast: ['temple'] });
export const POLICIES = Object.freeze({
  'no decisions': () => {},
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
function run(scenario, seed, policy, days) {
  const w = startCampaign(scenario, { seed }), act = POLICIES[policy], start = w.population, years = [];
  for (let d = 0; d < days && !w.fate.town && !w.fate.house; d += 10) { act(w); advance(w, 10); const y = Math.floor((w.day - 1) / 360), m = years[y] ??= { food: 100, coins: Infinity, anger: 0 }; m.food = Math.min(m.food, ...w.cohorts.map(c => c.food)); m.coins = Math.min(m.coins, w.treasury); m.anger = Math.max(m.anger, w.constitution.unrest.stage); }
  const ours = w.constitution.polls.filter(p => p.order.some(o => personOf(w, o.person)?.household === HOUSE)), me = personOf(w, you(w));
  return { scenario, seed, policy, people: Math.round(w.population * 100 / start), coins: w.treasury, purse: w.society.groups.find(g => g.id === w.society.actors.find(a => a.id === w.society.player).group).wealth, name: me?.standing ?? 0, regard: w.constitution.regard.now, office: yourOffices(w).length > 0, stood: ours.length, won: ours.filter(p => p.order.slice(0, p.seats).some(o => personOf(w, o.person)?.household === HOUSE)).length, food: Math.min(...years.map(y => y.food)), low: Math.min(...years.map(y => y.coins)), anger: Math.max(...years.map(y => y.anger)), fate: w.fate.town?.kind ?? w.fate.house?.kind ?? '' };
}
const [, , days = '1080', seeds = '11,240,412', towns = 'cosa-218,fregellae-209,corinth-44,sicily-agyrium,narbo-118,wartime-218', part] = process.argv;
const jobs = towns.split(',').flatMap(t => seeds.split(',').flatMap(s => Object.keys(POLICIES).map(p => [t, +s, p]))), workers = Math.min(availableParallelism(), jobs.length);
if (part !== undefined) { for (let i = +part; i < jobs.length; i += workers) process.send(run(...jobs[i], +days)); }
else {
  const rows = []; await Promise.all(Array.from({ length: workers }, (_, i) => new Promise((done, fail) => { const child = fork(new URL(import.meta.url), [days, seeds, towns, String(i)]); child.on('message', r => rows.push(r)); child.on('exit', code => code ? fail(new Error(`worker ${i} failed`)) : done()); })));
  const mean = (list, f) => Math.round(list.reduce((n, r) => n + f(r), 0) / list.length);
  console.log(`${rows.length} runs of ${days} days: ${towns}; seeds ${seeds}\n\n| Policy | People, % of start | Said of the town | Chest | Purse | Name | Votes won | Worst food | Lowest chest | Worst anger | Ended |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |`);
  for (const p of Object.keys(POLICIES)) { const l = rows.filter(r => r.policy === p); console.log(`| ${p} | ${mean(l, r => r.people)} | ${mean(l, r => r.regard)} | ${mean(l, r => r.coins)} | ${mean(l, r => r.purse)} | ${mean(l, r => r.name)} | ${l.reduce((n, r) => n + r.won, 0)} of ${l.reduce((n, r) => n + r.stood, 0)} | ${Math.min(...l.map(r => r.food))} | ${Math.min(...l.map(r => r.low))} | ${Math.max(...l.map(r => r.anger))} | ${l.filter(r => r.fate).length} |`); }
}
