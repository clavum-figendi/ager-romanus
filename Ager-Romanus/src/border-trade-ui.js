// What the pages tell of the border peoples' trade (border-trade.js): on their own card, among those who are in town today, and
// on the page of the market.
import { atMarket, marketWord, onTerms, visitLine, visitsOf, waresOf } from './border-trade.js';
import { peopleDef, peoplesHere } from './realm.js';
import { upper } from './kernel.js';
import { ico } from './icons.js';
import { disc } from './surety.js';
import { dayLabel, escapeHTML as e } from './view.js';

const listed = (goods, word) => `${goods.slice(0, -1).join(', ')} ${word} ${goods.at(-1)}`;
/** What a people looks for and brings, and why it comes or stays away; nothing for an army. */
function words(w, p, ware) {
  const last = visitsOf(w, p.id);
  return `They look for ${listed(ware.wants, 'or')}, and bring ${listed(ware.brings, 'and')}. ${marketWord(w, p)}${last ? ` Last there on ${e(dayLabel(w, last.day))}: ${visitLine(last)}.` : ''}`;
}
/** The line on a people's card, with what the ancient writers say of its goods. */
export function dealings(w, p) {
  const ware = waresOf(peopleDef(w, p.id)); if (!ware) return '';
  return `<p class="rl-meta">${ico('market', 14)}${words(w, p, ware)} ${disc('partly', `<p>${e(ware.source)}</p><p>How much they bring, how often and at what rate are game values.</p>`)}</p>`;
}
/** Those who are in the town today, one line each. */
export const guestsToday = w => atMarket(w).map(g => `<p class="rl-note">${ico('peoples', 16)}The ${e(g.def.name)} brought ${visitLine(g)}.</p>`).join('');
/** Everybody across the border who may come to the market, in a fold of its own; nothing where there is nobody on such terms. */
export function comers(w) {
  const list = (w.settlement?.realm ? peoplesHere(w) : []).filter(p => onTerms(w, p) && waresOf(peopleDef(w, p.id)));
  return list.length ? `<details class="more"><summary>${ico('peoples', 18)}From across the border</summary><ul class="fo-comers">${list.map(p => { const def = peopleDef(w, p.id); return `<li><b>${e(upper(def.name))}</b> <span>${words(w, p, waresOf(def))}</span></li>`; }).join('')}</ul></details>` : '';
}
