// The parts that every page of a governed town is written with: a date, a name that opens a face, a button that asks the
// rules whether it may be pressed, a mark of how firmly something is known.
import { tally } from './number-words.js';
import { escapeHTML as e, number as n, dateLabel } from './view.js';
import { validateCommand } from './sim.js';
import { personOf, sourceOf, theTitle, titleOf } from './polity/state.js';
import { faceHTML } from './face-picture.js';

const LABEL = Object.freeze({ attested: ['Attested', 'A source says so for this town and time'], partly: ['Attested in part', 'A source says so for this town and time, but not all of it'], inferred: ['Inferred', 'Worked out from other towns or later sources'], invented: ['Invented', 'Made up for the game'] });
/** The sign itself, a disc as full as the thing is certain. Drawn, because every machine has these characters in another size. */
export const dot = kind => `<i class="pl-dot ${kind}" aria-hidden="true"></i>`;
/** The signs with their names, for the head of a page. */
export const dotKey = Object.keys(LABEL).map(k => `${dot(k)} ${LABEL[k][0].toLowerCase()}`).join(' · ');
/** Where a rule was taken from. A name that ends in its year does not say it twice. */
const origin = ({ town, yearBCE, why }) => ` From ${town}${town.endsWith(` ${yearBCE}`) ? '' : `, ${yearBCE}`} BCE${why ? `: ${why}` : '.'}`;
/** The mark of how firmly something is known, with its source behind it. */
export function mark(ev, w) {
  if (!ev) return ''; const kind = ev.attests ? 'partly' : ev.label, [word, text] = LABEL[kind], from = ev.from ? origin(ev.from) : '';
  const sources = (ev.sources ?? []).map(id => sourceOf(w, id)).filter(Boolean), parts = ev.attests ? `On record: ${ev.attests} Beyond that: ` : '';
  return `<details class="pl-mark ${kind}"><summary aria-label="${word}${ev.disputed ? ', disputed' : ''}: show why">${dot(kind)}${ev.disputed ? '<b title="Disputed">?</b>' : ''}</summary><p><strong>${word}${ev.disputed ? ', and disputed' : ''}.</strong> ${text}.${e(from)} ${e(parts + (ev.note ?? ''))} ${sources.map(s => `<a href="${e(s.url)}" target="_blank" rel="noopener noreferrer">${e(s.cite)}</a>`).join('; ')}</p></details>`;
}
/** Day and month; the year too when the day is most of a year away. Under a heading that names the year, `short` leaves it out. */
export const date = (w, day, short = false) => { const [text, year] = dateLabel(day, w.startYearBCE).split(' · '); return e(short || Math.abs(day - w.day) <= 300 ? text : `${text} ${year}`); };
export const inDays = (w, day) => { const d = day - w.day; return d <= 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${tally(n(d), 'days')}`; };
/** A small mark that opens the entry about one thing where it stands. */
export const why = (ref, name) => `<button type="button" class="why-mark" data-why="${e(ref)}" aria-expanded="false" aria-label="What is this: ${e(name)}">?</button>`;
/** A line that opens the entry about what it says, wherever it is pressed: `html` is what stands in it. */
export const line = (ref, html) => `<button type="button" class="why-line" data-why="${e(ref)}" aria-expanded="false"><span>${html}</span></button>`;
/** A button that gives an order. Refused orders stay visible, grey, with the reason beneath; what is `chosen` already stands there as chosen. */
export function order(w, command, label, { kind = 'secondary', hint = '', chosen = false } = {}) {
  if (chosen) return `<span class="pl-do"><button type="button" class="${kind}" aria-pressed="true" disabled>✓ ${label}</button>${hint ? `<small>${hint}</small>` : ''}</span>`;
  const r = validateCommand(w, command);
  return `<span class="pl-do"><button type="button" class="${kind}" data-order="${e(JSON.stringify(command))}" ${r.ok ? '' : `aria-disabled="true" data-refused="${e(r.message ?? r.code)}"`}>${label}</button>${!r.ok ? `<small class="pl-why">${line(`refusal:${r.code}`, e(r.message ?? r.code))}</small>` : hint ? `<small>${hint}</small>` : ''}</span>`;
}
export const person = (w, id) => { const p = personOf(w, id); return p ? `<button type="button" class="pl-name" data-face="${e(id)}">${e(p.name)}</button>` : e(titleOf(w, id)); };
/** Somebody in a list: the face, the name, which opens the card, and a line `about` him; `more` is what can be done. */
export const personRow = (w, p, about, more = '') => `<li>${faceHTML(p.id, p.name, 'small')}<span>${person(w, p.id)}<small>${about}</small></span>${more}</li>`;
export const owner = (w, id) => personOf(w, id) ? person(w, id) : e(theTitle(w, id));
export const section = (title, body, note = '') => `<section class="pl-block"><h3>${title}</h3>${note ? `<p class="fine-print">${note}</p>` : ''}${body}</section>`;
/** A heading under which the rest of a page is folded away until it is wanted. */
export const fold = (title, body, note = '', open = false) => `<details class="pl-block pl-fold"${open ? ' open' : ''}><summary><h3>${title}</h3></summary>${note ? `<p class="fine-print">${note}</p>` : ''}${body}</details>`;
/** Leaves the first `keep` sections of a page open, which is what needs you today, and folds the others under their headings. */
export function foldRest(html, keep) { let n = 0; return html.replace(/<section class="pl-block"><h3>([\s\S]*?)<\/h3>([\s\S]*?)<\/section>/g, (all, title, body) => ++n <= keep ? all : fold(title, body)); }
/** The vow that the town owes: who spoke it, before whom, and by when it must be paid. */
export function vowOwed(w) { const owed = w.settlement.realm?.vow, by = w.constitution?.vowed; return owed && by ? `<strong>A vow is owed.</strong> ${e(by.name)} spoke the words on ${date(w, by.day)}, before ${e(by.witness)}: games and a gift, by ${date(w, owed.due)}.` : ''; }
export const days = q => q === 1 ? 'one day' : `${tally(n(q), 'days')}`;
export const none = text => `<p class="pl-none">${text}</p>`;
