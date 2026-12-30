// What people said, as a card: a face, a name, a sentence or two, who else has heard, and the price in small print. It
// lies over whatever page or street one is in, so that an answer is met where the question was.
import { ico } from './icons.js';
import { escapeHTML as e } from './view.js';
import { faceHTML } from './face-picture.js';
import { INTERESTS } from './polity/people.js';
import { HOUSE, inCouncil, officesOf, personOf, titleIn } from './polity/state.js';
import { jobOf } from './polity/familia.js';

/** Who somebody is, in three words under his name. */
export function standing(w, id) {
  const p = personOf(w, id); if (!p) return ''; const office = officesOf(w, id)[0];
  return office ? titleIn(w, office).replace(/^(the|an?) /, '') : p.household === HOUSE ? p.roles.includes('household') ? jobOf(p) || 'of your household' : 'of your family' : p.roles.includes('council') ? inCouncil(w) ? 'in the council' : 'one of the leading men' : `of ${INTERESTS[p.interest]}`;
}
const speech = (w, id, name, text, note = '', mark = '') => `<div class="said ${mark}">${faceHTML(id, name)}<div><b>${personOf(w, id) ? `<button type="button" class="pl-name" data-face="${e(id)}">${e(name)}</button>` : e(name)}</b><small>${e([standing(w, id), note].filter(Boolean).join(', '))}</small><p>${e(text)}</p></div></div>`;
/** One answer. A vote gives the count and a voice from each side. */
export function answerHTML(w, a, heading = 'h4') {
  const v = a.vote, counted = v && v.for + v.against > 0;
  return `<${heading} class="said-title">${e(a.title)}</${heading}>${a.did || counted ? `<p class="said-did">${e(a.did)}${!a.did || /[.?!”]$/.test(a.did) ? '' : '.'}${counted ? ` <b>${v.for} for, ${v.against} against.</b>` : ''}</p>` : ''}
    ${a.said ? a.name ? speech(w, a.who, a.name, a.said, a.teller ? 'who was there' : '') : `<p>${e(a.said)}</p>` : ''}${v ? v.voices.map(x => speech(w, x.person, x.name, x.said, counted ? `spoke ${x.side > 0 ? 'for' : 'against'} it` : x.side > 0 ? 'is glad of it' : 'is not', x.side > 0 ? 'pro' : 'con')).join('') : ''}
    ${a.heard ? `<p class="said-heard">${e(a.heard)}</p>` : ''}${a.price ? `<p class="said-price">${e(a.price)}</p>` : ''}`;
}
/** Several answers on one card, the first on top. `changed`: the words that open what the order has moved; `trace`: what it has left on the map. */
export const answersHTML = (w, list, changed = '', trace = null) => `${list.map(a => `<article>${answerHTML(w, a)}</article>`).join('')}<div class="answer-ways">${changed}${trace ? `<button type="button" class="secondary" data-trace="${e(trace)}">${ico('region', 18)}Show on the map</button>` : ''}<button type="button" class="cta" data-action="answer-close">Go on</button></div>`;
/** The other way round: what others settled while you looked elsewhere. */
export const settledByOthers = (w, most = 5) => w.constitution.answers.filter(a => !a.mine).slice(-most).reverse();
