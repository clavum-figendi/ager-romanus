// The table of the brief on stakes: `node tools/measure-stakes.mjs [seeds] [days] [town@year]`. How often somebody who does
// nothing, somebody who takes the first answer, and somebody who follows his steward and goes round the forum is chosen
// chief magistrate the first time that his house stands for it, and in how many months of a hundred the poorer half had
// bread. All three give ordinary orders through the ordinary door. Standard difficulty; seeds 1 to n.
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { availableParallelism } from 'node:os';
import { startCampaign } from './start-campaign.mjs';
import { attempt, opening, POLICIES, SOUND } from './compare-policies.mjs';
import { advance } from '../src/sim.js';
import { HOUSE, officeDef, personOf, phaseOf, you } from '../src/polity/state.js';
import { isYours, openCases, view } from '../src/polity/desk.js';
import { eligible, nextPoll, yourCandidate } from '../src/polity/government.js';
import { poorFood } from '../src/polity/purposes.js';
import { tie } from '../src/polity/people.js';

const TOP = 'chief-magistrate', SEASON = 120, WORDS = 2;
/** The answer that stands on top, as somebody takes it who only wants to get on. */
const first = w => { for (const c of openCases(w).filter(c => isYours(w, c))) for (const o of view(w, c).options) if (attempt(w, { type: 'polity.case', case: c.id, way: 'decide', option: o.id, person: '' })) break; };
/** A round among those who sway votes, a word or two a day in the months before a poll in which your house stands. */
const round = w => {
  const poll = nextPoll(w), office = poll && Object.keys(w.constitution.offices).find(o => o === TOP && yourCandidate(w, o)) || poll?.office; if (!poll || poll.day - w.day > SEASON || !yourCandidate(w, office)) return; let n = 0;
  for (const p of w.people.filter(p => p.where === 'town' && p.household !== HOUSE && (p.roles.includes('broker') || p.roles.includes('council')) && !w.constitution.agreements[p.id]).sort((a, b) => (b.roles.includes('broker') - a.roles.includes('broker')) || tie(b, HOUSE) - tie(a, HOUSE) || a.id.localeCompare(b.id))) {
    if (n >= WORDS) return; for (const how of tie(p, HOUSE) >= 10 ? ['favour', 'promise'] : ['greet']) if (attempt(w, { type: 'polity.canvass', person: p.id, office, how })) { n++; break; }
  }
};
const PLAYERS = Object.freeze({ 'does nothing': () => {}, 'takes the first answer': first, 'follows the steward and canvasses': w => { POLICIES['follows the steward'](w); round(w); } });
function run(town, seed, player, days) {
  const { scenario, era } = opening(town), w = startCampaign(scenario, { seed, era }), act = PLAYERS[player], poor = []; let vote = null, polls = 0, others = null;
  for (let d = 0; d < days && !w.fate.town && !w.fate.house; d++) {
    act(w); advance(w, 1); if (w.day % 30 === 0) poor.push(poorFood(w));
    for (const p of w.constitution.polls.filter(p => p.day === w.day)) { polls++; const ours = p.order.findIndex(o => personOf(w, o.person)?.household === HOUSE); if (p.office === TOP && vote === null && ours >= 0) { vote = { day: p.day, place: ours, won: ours < p.seats }; others = p.order.length; } }
  }
  return { town, seed, player, vote, others, polls, fed: Math.floor(poor.filter(x => x >= SOUND).length * 100 / poor.length), name: personOf(w, you(w))?.standing ?? 0, able: phaseOf(w).offices.includes(TOP) && eligible(w, personOf(w, you(w)), TOP), seats: officeDef(w, TOP)?.seats ?? 0 };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , n = '24', days = '2520', town = 'cosa-218@197', part] = process.argv, jobs = Array.from({ length: +n }, (_, i) => i + 1).flatMap(s => Object.keys(PLAYERS).map(p => [town, s, p])), workers = Math.min(availableParallelism(), jobs.length);
  if (part !== undefined) for (let i = +part; i < jobs.length; i += workers) process.send(run(...jobs[i], +days));
  else {
    const rows = []; await Promise.all(Array.from({ length: workers }, (_, i) => new Promise((done, fail) => { const child = fork(fileURLToPath(import.meta.url), [n, days, town, String(i)]); child.on('message', r => rows.push(r)); child.on('exit', code => code ? fail(new Error(`worker ${i} failed`)) : done()); })));
    console.log(`${town}, seeds 1 to ${n}, ${days} days\n\n| | Chief magistrate at the first vote | Stood | Months with bread for the poorer half, of 100 | Worst run | Name |\n| --- | --- | --- | --- | --- | --- |`); const mean = (l, f) => Math.round(l.reduce((t, r) => t + f(r), 0) / l.length);
    for (const p of Object.keys(PLAYERS)) { const l = rows.filter(r => r.player === p); console.log(`| ${p} | ${l.filter(r => r.vote?.won).length} of ${l.length} | ${l.filter(r => r.vote).length} | ${mean(l, r => r.fed)} | ${Math.min(...l.map(r => r.fed))} | ${mean(l, r => r.name)} |`); }
  }
}
