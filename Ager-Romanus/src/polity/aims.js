// What a career in a governed town could aim at. Never a building to tick off: a name, friends, full bowls, and the one
// question that is this town's own.
import { daysPlayed } from '../towns.js';
import { HOUSE, holdersOf, officesOf, phaseOf, recordOf, personOf, officeDef, you } from './state.js';
import { debtsOf, tie } from './people.js';
import { FACTS } from './government.js';
import { holdsAgainst } from './fates.js';
import { poorFood, standing } from './purposes.js';

// What is judged only `from` a certain day of the campaign on says nothing before it; how it stands meanwhile is `today`.
const aim = (id, text, today, goal, from = 0) => { const now = w => daysPlayed(w) >= from ? today(w) : null; return { id, text, today, now, done: w => (now(w) ?? 0) >= goal, goal, from }; };
const homes = w => FACTS['settler-households'](w);
/** Everyone's: bread, a name, people. */
const COMMON = [
  aim('bread', 'After the first year, see that the poorest eat at least four fifths of what they need', w => poorFood(w), 80, 360),
  aim('name', 'Be respected: a standing of 55', w => personOf(w, you(w))?.standing ?? 0, 55),
  aim('friends', 'Have five friends, or people who owe you something', w => w.people.filter(p => p.household !== HOUSE && (tie(p, HOUSE) >= 25 || debtsOf(w, p.id).some(o => o.creditor === you(w)))).length, 5),
];
const CHOSEN = aim('chosen', 'See a man of your house chosen by the voters', w => w.constitution.polls.filter(p => p.order.slice(0, p.seats).some(o => personOf(w, o.person)?.household === HOUSE)).length, 1);
const SERVICE = aim('service', 'Keep the trust of the man who gave you the post', w => w.constitution.service, 60, 360);
/** The question that no other town asks. */
const OWN = Object.freeze({
  'tarracina-329': CHOSEN,
  'fregellae-328': aim('walls', 'Keep watch over the Liris crossing (60 against an army)', w => holdsAgainst(w, standing), 60),
  'cosa-197': aim('settlers', 'Give 400 new families land they can live on', w => w.country.reduce((n, d) => n + d.households.settlers, 0), 400),
  'cosa-218': aim('store', 'Keep 2,500 measures in the store through two war years', w => w.grain, 2500, 720),
  'placentia-218': aim('walls', 'Make the town fit to be held (70 against an army)', w => holdsAgainst(w, standing), 70),
  'palma-123': aim('charter', 'Keep 90 families here, so that Rome has somebody to give a charter to', homes, 90),
  'narbo-118': aim('homes', 'Settle 250 families on their land', homes, 250), 'aquileia-181': aim('homes', 'Settle 250 families on their land', homes, 250),
  'agyrium-73': aim('tithe', 'Bring the farms through the tithe: bread for nine months in the country', w => Math.floor(w.country.reduce((n, d) => n + d.grain, 0) / Math.max(1, w.country.reduce((n, d) => n + Object.values(d.households).reduce((a, b) => a + b, 0), 0) * 3)), 9, 300),
  'puteoli-105': aim('trade', 'See 1,500 measures landed by dealers and contractors', w => w.stats.imported, 1500),
});
const SENT = new Set(['command-post']);
export const YEARS = 4;
export function aimsFor(w) {
  const rec = recordOf(w), votes = phaseOf(w).offices.some(o => ['election', 'meeting'].includes(officeDef(w, o).filledBy));
  return { years: YEARS, goals: [...COMMON, OWN[rec.id] ?? (SENT.has(rec.status) ? SERVICE : votes ? CHOSEN : aim('store', 'Leave 2,000 measures in the store', w2 => w2.grain, 2000, 360)), ...(OWN[rec.id] && votes ? [CHOSEN] : [])] };
}
export { holdersOf, officesOf };
