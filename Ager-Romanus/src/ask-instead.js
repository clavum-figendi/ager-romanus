// The older pages of the town ask the government before they draw a button. Where it would refuse, the button is shut and
// says why; and where the town could be brought to it, the man to ask, or the proposal to make, stands beside it.
import { lower } from './kernel.js';
import { tally } from './number-words.js';
import { validateCommand } from './sim.js';
import { escapeHTML as e } from './view.js';
import { affairOf, decreeFor, left, wayToPut } from './polity/decrees.js';
import { PURPOSES } from './polity/purposes.js';

/** What to propose so that such an order may be given. */
const OPENS = Object.freeze({ alarm: 'watch', market: 'running', spend: 'running', works: 'yards', rites: 'feast', lease: 'plots', foreign: 'treaty', levy: 'contingent' });
/** Orders for which the first decree of their affair would be an odd thing to ask. */
const SPECIAL = Object.freeze({ 'realm.rome': 'embassy', 'realm.dedicate': 'vow', 'realm.vow': 'vow', 'realm.vessel': 'trade' });
/** What one would propose so that this order may be given. */
export const purposeFor = (w, command) => SPECIAL[command.type] ?? OPENS[affairOf(w, command)];
const BY_OFFICE = new Set(['NO_OFFICE', 'NO_DECREE', 'OVER_BUDGET', 'ENVOYS']);
/** Why the town would refuse an order today, or nothing. */
export const refusal = (w, command) => { const r = validateCommand(w, command); return r.ok ? '' : r.message ?? r.code; };
/** The attributes of a button that gives this order: none when the town would take it, else shut, with the reason for whoever presses it. */
export const shut = (w, command, sooner = '') => { const why = sooner || refusal(w, command); return why ? `disabled title="${e(why)}"` : ''; };
/** The way there is when the office is what is lacking: a button to ask somebody, or to bring it yourself. */
export function askInstead(w, command) {
  if (!w.constitution) return ''; const r = validateCommand(w, command); if (r.ok || !BY_OFFICE.has(r.code)) return '';
  const purpose = purposeFor(w, command), p = PURPOSES[purpose]; if (!p) return '';
  const terms = { purpose, budget: p.budget, limit: p.grain, fund: 'public' }, way = wayToPut(w, { ...terms, days: p.days }); if (!way.self && !way.through) return '';
  const order = way.self ? { type: 'polity.propose', ...terms } : { type: 'polity.ask', ...terms, person: way.through.id }; if (!validateCommand(w, order).ok) return '';
  return `<button type="button" class="secondary ask-instead" data-order="${e(JSON.stringify(order))}">${way.self ? 'Bring it yourself' : `Ask ${e(way.through.name)}`}: ${e(lower(p.name))}</button>`;
}
/** Which decree pays for an order that the town would accept, and what is left in it: "From running costs, 98 left". */
export function paidFrom(w, command) {
  if (!w.constitution || !validateCommand(w, command).ok) return ''; const affair = affairOf(w, command), d = affair && decreeFor(w, command, affair); if (!d || d.fund === 'family') return '';
  return d.budget ? `From ${lower(PURPOSES[d.terms.purpose].name)}, ${tally(left(d).coins, 'coins')} left` : '';
}
