// Your people and what each of them has in hand. Everything that can be left to somebody is a place with one face in it, or
// none; whoever holds a charge, or was sent out today, has no time for anything else. The same place stands on the page that
// it is about: the land on the page of the estate, the door on the page of the household.
import { escapeHTML as e } from './view.js';
import { ico } from './icons.js';
import { upper } from './kernel.js';
import { faceHTML } from './face-picture.js';
import { AFFAIR_NAMES, personOf, rights, you } from './polity/state.js';
import { DUTY, REPORTS, SCOPES, agents, sentence, taken, view } from './polity/desk.js';
import { SKILL, yieldBy } from './polity/regard.js';
import { obeys } from './polity/fields.js';
import { jobOf } from './polity/familia.js';
import { likelyNext } from './polity/index.js';
import { date, order, person } from './polity-ui-kit.js';
import { SKILLS } from './signs.js';

const SIGN = Object.freeze({ estate: 'plough', house: 'door', spend: 'coin', works: 'tools', lease: 'land', market: 'market', levy: 'military', alarm: 'shield', justice: 'council', rites: 'temple', census: 'petition' });
/** Which skill a charge asks for, and how much comes of it in somebody's hands, in the hundred. */
const NEEDS = Object.freeze({ ...SKILL, estate: 'farming', house: 'speech', levy: 'war', alarm: 'war', rites: 'rites', census: 'law' });
const YIELD = Object.freeze({ estate: ['of your instructions are followed', obeys], ...Object.fromEntries(['lease', 'market', 'justice'].map(k => [k, ['of the usual income', p => yieldBy(p, k)]])) });
export const chargeName = scope => scope === 'estate' ? 'Your land' : scope === 'house' ? 'Callers at your door' : AFFAIR_NAMES[scope];
/** Whatever is yours to leave to somebody. */
export const chargesOf = w => SCOPES.filter(s => ['estate', 'house'].includes(s) || rights(w, you(w), s).carry || rights(w, you(w), s).decides);
const mayTake = (w, p, scope) => ['estate', 'house'].includes(scope) || p.condition !== 'enslaved';
const share = (scope, p, brief = false) => { const x = YIELD[scope]; if (!x) return ''; const n = x[1](p); return `<span class="share ${n >= 85 ? 'good' : n < 60 ? 'bad' : ''}"><b>${n}%</b>${brief ? '' : ` <small>${x[0]}</small>`}</span>`; };
/** How well somebody would do it. */
const worth = (scope, p) => YIELD[scope]?.[1](p) ?? p.skills[NEEDS[scope]];
const able = (scope, p) => { const name = SKILLS[NEEDS[scope]][1]; return `<span class="about-skill" title="How good somebody is at it"><small>${name}</small><meter min="0" max="100" value="${p.skills[NEEDS[scope]]}" aria-label="${name}"></meter></span>`; };

/** What the holder of a charge settled for you: the matter and the answer, in their own words. Of an earlier step only the bare word is left. */
function done(w, l) {
  const c = w.desk.cases.find(x => x.id === l.caseId), v = c && view(w, c);
  return `<li>${v ? `<b>${e(v.title)}</b> ` : ''}<span>${e(v?.options.find(o => o.id === l.option)?.label ?? c?.data.answer ?? l.option.replaceAll('-', ' '))}</span> <small>${date(w, l.day)}</small></li>`;
}
/** One charge: who has it, on what terms and how it goes, or whom you could give it to. */
export function chargeCard(w, scope) {
  const self = personOf(w, you(w)), m = w.desk.mandates.find(x => x.scope.includes(scope)), has = m && personOf(w, m.to), next = m && likelyNext(w, m), can = agents(w).filter(p => mayTake(w, p, scope)).map(p => ({ p, busy: p === has ? null : taken(w, p.id) })).sort((a, b) => (b.p === has) - (a.p === has) || !!a.busy - !!b.busy || worth(scope, b.p) - worth(scope, a.p) || a.p.id.localeCompare(b.p.id)).slice(0, 6), first = can.find(x => !x.busy);
  const nobody = scope === 'estate' ? `<span class="face small empty">${ico('plus', 20)}</span><div><b>Nobody</b> <small>The soil gets a little poorer every quarter.</small></div>` : `${faceHTML(self.id, self.name, 'small')}<div><b>You see to it yourself</b> ${share(scope, self)}</div>`;
  return `<article class="pl-card duty" id="charge-${scope}"><header>${ico(SIGN[scope], 36)}<div><h4>${e(chargeName(scope))}</h4><p>${e(upper(DUTY[scope]))}</p></div></header>
    ${has ? `<div class="charge-holder">${faceHTML(has.id, has.name, 'small')}<div>${person(w, has.id)} ${share(scope, has) || able(scope, has)}<small>since ${date(w, m.review - 90)}</small></div>${order(w, { type: 'polity.revoke', id: m.id }, has.sex === 'f' ? 'Relieve her' : 'Relieve him')}</div>` : can.length ? '' : `<div class="charge-holder">${nobody}</div>`}
    ${has ? `<p class="fine-print">${e(sentence(w, m))}</p>${m.log.length ? `<details class="duty-log"><summary>Lately</summary><ul class="pl-list">${m.log.slice(-3).reverse().map(l => done(w, l)).join('')}</ul></details>` : ''}` : ''}
    ${next ? `<p><small>Next: “${e(next.title)}”. ${next.answer ? `Probably: ${e(next.answer)}.` : `This will come to you, because ${next.why}.`}</small></p>` : ''}
    ${can.length ? `<details class="duty-whom"><summary${has ? '' : ' class="charge-holder"'}>${has ? '' : nobody}<span class="duty-choose">${has ? 'New terms, or somebody else' : 'Choose somebody'}</span></summary><form class="pl-form stacked" data-order-form="polity.mandate"><input type="hidden" name="scope" value="${scope}"><fieldset class="picks whom"><legend class="${YIELD[scope] ? 'fine-print' : 'sr-only'}">${YIELD[scope] ? `% ${YIELD[scope][0]}` : 'Who'}</legend>${can.map(({ p, busy }) => `<label${busy ? ' class="busy"' : ''}><input type="radio" name="to" value="${e(p.id)}"${busy ? ' disabled' : p === first?.p ? ' checked' : ''}><span>${faceHTML(p.id, p.name, 'small')}<b translate="no">${e(p.name)}</b><small>${busy ? busy === 'errand' ? 'sent out today' : `has a charge: ${e(chargeName(busy))}` : `${share(scope, p, true) || able(scope, p)} ${e(jobOf(p) || '')}`}</small></span></label>`).join('')}</fieldset>
      <details class="duty-terms"${has ? ' open' : ''}><summary>Terms</summary><div class="pl-row"><label>Spend at most <input name="ceiling" type="number" inputmode="numeric" min="0" max="10000" value="${m?.ceiling ?? 80}"></label><label>Leave untouched <input name="reserve" type="number" inputmode="numeric" min="0" max="100000" step="100" value="${m?.reserve ?? 800}"></label><label>That person <select name="report">${Object.entries(REPORTS).map(([k, t]) => `<option value="${k}"${k === (m?.report ?? 'above-loss') ? ' selected' : ''}>${e(t)}</option>`).join('')}</select></label></div></details>
      <button class="cta plain"${first ? '' : ' disabled'}>Give the charge</button></form></details>` : has ? '' : '<p class="fine-print">Nobody is free for it.</p>'}</article>`;
}
/** Every charge that is yours to give, those that somebody holds first, and who is free. */
export function chargesPanel(w) {
  const free = agents(w).filter(p => !taken(w, p.id)), out = agents(w).filter(p => taken(w, p.id) === 'errand'), held = s => w.desk.mandates.some(m => m.scope.includes(s));
  return `<div class="pl pl-charges"><p class="pl-lead">What you do not see to yourself goes to a fellow holder, or lapses.</p>${free.length ? '<p>These have time:</p>' : '<p>Everybody has something in hand.</p>'}<div class="charge-people">${[...free, ...out].map(p => `<button type="button" class="charge-face${free.includes(p) ? '' : ' busy'}" data-about="person:${e(p.id)}">${faceHTML(p.id, p.name, 'tiny')}<span><b translate="no">${e(p.name)}</b>${free.includes(p) ? '' : '<small>sent out today</small>'}</span></button>`).join('')}</div>
    <div class="charge-list">${chargesOf(w).sort((a, b) => held(b) - held(a)).map(s => chargeCard(w, s)).join('')}</div><p class="fine-print">Somebody held as a slave can see to your land and your door, but not to the town’s business.</p></div>`;
}
