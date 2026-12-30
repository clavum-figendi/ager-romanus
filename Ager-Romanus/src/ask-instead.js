// The older pages of the town ask the government before they draw a button. Where it would refuse, the button is shut and
// says why; and where the town could be brought to it, the man to ask, or the proposal to make, stands beside it.
import { lower } from './kernel.js';
import { tally } from './number-words.js';
import { paidBy, validateCommand } from './sim.js';
import { escapeHTML as e } from './view.js';
import { affairOf, alreadyPut, left, wayToPut } from './polity/decrees.js';
import { PURPOSES } from './polity/purposes.js';

/** What to propose so that such an order may be given: the usual thing first, then what else would do while that is in force. */
const OPENS = Object.freeze({ alarm: ['watch'], market: ['running', 'purchase'], spend: ['running'], works: ['yards'], rites: ['feast'], lease: ['plots'], foreign: ['treaty'], levy: ['contingent'] });
/** Orders for which the first decree of their affair would be an odd thing to ask. */
const GRAIN = ['purchase'], SPECIAL = Object.freeze({ import: GRAIN, convoy: GRAIN, 'civic.contract': GRAIN, 'civic.bid': GRAIN, 'realm.rome': ['embassy'], 'realm.dedicate': ['vow'], 'realm.vow': ['vow'], 'realm.vessel': ['trade'], 'diplomacy.road': ['streets'] });
/** What one would propose so that this order may be given. Where the office is another’s, only the usual thing: money would not give it to you. */
export function purposeFor(w, command) {
  const all = SPECIAL[command.type] ?? SPECIAL[`${command.type}.${command.action}`] ?? OPENS[affairOf(w, command)];
  return (validateCommand(w, command).code !== 'NO_OFFICE' && all?.find(p => !alreadyPut(w, p))) || all?.[0];
}
const BY_OFFICE = new Set(['NO_OFFICE', 'NO_DECREE', 'OVER_BUDGET', 'ENVOYS']);
/** Whether an order is somebody else's to give: a page says once whose, and leaves out the buttons. */
export const othersToGive = (w, command) => !!w.constitution && BY_OFFICE.has(validateCommand(w, command).code);
/** Why the town would refuse an order today, or nothing. */
export const refusal = (w, command) => { const r = validateCommand(w, command); return r.ok ? '' : r.message ?? r.code; };
/** The attributes of a button that gives this order: none when the town would take it, else shut, with the reason for whoever presses it. */
export const shut = (w, command, sooner = '') => { const why = sooner || refusal(w, command); return why ? `disabled title="${e(why)}"` : ''; };
/** The way there is when the office is what is lacking: a button to ask somebody, or to bring it yourself. */
export function askInstead(w, command) {
  if (!othersToGive(w, command)) return '';
  const purpose = purposeFor(w, command), p = PURPOSES[purpose]; if (!p) return '';
  const terms = { purpose, budget: p.budget, limit: p.grain, fund: 'public' }, way = wayToPut(w, { ...terms, days: p.days }); if (!way.self && !way.through) return '';
  const order = way.self ? { type: 'polity.propose', ...terms } : { type: 'polity.ask', ...terms, person: way.through.id }; if (!validateCommand(w, order).ok) return '';
  return `<button type="button" class="secondary ask-instead" data-order="${e(JSON.stringify(order))}">${way.self ? 'Bring it yourself' : `Ask ${e(way.through.name)}`}: ${e(lower(p.name))}</button>`;
}
/** A reason as it stands beside such a button: whom to ask, the button says itself. */
export const beside = (way, why) => way ? why.replace(/ Ask [^.]+ to bring it\.$/, '') : why;
/** Who pays for an order that the town would accept: a decree, and what is left in it (“From running costs, 98 left”), or your own house. */
export function paidFrom(w, command) {
  if (!w.constitution || !validateCommand(w, command).ok) return ''; const affair = affairOf(w, command); if (affair === null) return 'Your family pays';
  const d = paidBy(w, command); if (!d || d.fund === 'family') return '';
  return d.budget ? `From ${lower(PURPOSES[d.terms.purpose].name)}, ${tally(left(d).coins, 'coins')} left` : '';
}
/**
 * The ways to do a job, each a button: the attributes it `does` its work by, its `name`, `price` and `terms`, and `why` it is of no
 * use today. What shuts them all is said once above them, and below stands the way to whoever may give the order.
 */
export function ways(w, offers) {
  const why = offers.map(o => refusal(w, o.command) || o.why || ''), all = why.every(x => x === why[0]) ? why[0] : '', way = askInstead(w, offers[0].command);
  return (all ? `<p class="pl-why">${e(beside(way, all))}</p>` : '') + offers.map((o, i) => `<button class="fo-job" ${o.does} ${why[i] ? 'disabled' : ''}><b>${o.name}</b><strong>${o.price}</strong><small>${e(!all && why[i] || [o.terms, paidFrom(w, o.command)].filter(Boolean).join(' · '))}</small></button>`).join('') + way;
}
