// The page “Your position”, and the small “?” that explains one thing where it stands. Both only read: what may be done is
// asked of the same checks that would refuse it.
import { lower } from './kernel.js';
import { tally } from './number-words.js';
import { escapeHTML as e, number as n } from './view.js';
import { date, fold, inDays, mark, none, order, line, person, section, why } from './polity-ui-kit.js';
import { nameOf, officeDef, personOf, theTitle, titleOf, you } from './polity/state.js';
import { among, changed, dangers, falling, mandate, own, paths, standing, steps, town, who } from './polity/position.js';
import { entry, index } from './polity/entries.js';
import { ico } from './icons.js';
import { faceHTML } from './face-picture.js';
import { personTag } from './about.js';
import { traces } from './traces.js';
import { tracesHTML } from './traces-ui.js';
import { PURPOSE_SIGNS } from './signs.js';

const link = (panel, label) => `<button type="button" class="secondary" data-panel="${panel}">${e(label)}</button>`;
/** An act on the page: an order, a page to open or a person to see. */
const act = (w, a) => a.command ? order(w, a.command, e(a.label), { hint: a.hint ?? '' }) : a.face ? `<span class="pl-do"><button type="button" class="secondary" data-face="${e(a.face)}">${e(a.label ?? nameOf(w, a.face))}</button></span>` : a.panel ? `<span class="pl-do">${link(a.panel, a.label)}</span>` : '';
const acts = (w, list) => list.length ? `<div class="pl-choices">${list.map(a => act(w, a)).join('')}</div>` : '';

function whoYouAre(w) {
  const x = who(w);
  return `<p>${e(SENTENCE[x.kind])}</p>${x.offices.map(o => `<p>${line(`office:${o.id}`, `<strong>${e(o.title)}</strong>`)}, since ${date(w, o.since)}. ${e(o.how)} ${e(o.remover)}${o.fellows.length ? ` Beside you: ${o.fellows.map(id => person(w, id)).join(', ')}.` : ''}</p>`).join('')}
    ${x.body ? `<p>${line(`body:${x.body}`, `${x.council ? 'You sit' : 'You have no seat'} ${e(among(w, x.body))}.`)}</p>` : ''}${x.past.length ? `<p>You have been: ${e(x.past.map(id => lower(titleOf(w, id))).join(', '))}.</p>` : ''}`;
}
const SENTENCE = Object.freeze({
  magistrate: 'People come to you because you hold it. Much of what you want still needs somebody else’s yes.', servant: 'It gives you a place, and no say about money.', officer: 'You hold it from one man, and as long as he likes. Within the walls you decide a good deal alone.',
  recalled: 'The post was taken from you. Your house, your land and your friends were not.', beaten: 'You lost the last vote. What you had before you asked for it is still yours.', notable: 'You are one of those whom people ask what they think. You decide nothing for the town, and can move a good deal.',
  subject: 'Here the men from Rome decide. You are the one who stays when they go, and they know it.',
});
const cause = (w, r) => `<li><b class="${r.n > 0 ? 'up' : 'down'}">${r.n > 0 ? '▲' : '▼'}</b> since ${e(r.why)} <small>${date(w, r.day)}</small></li>`;
/** Each thing by which people and Rome measure you, on a plate: its sign, how it stands, and the faces in it. */
const PLATE = Object.freeze({ name: 'ring', known: 'laurel', friends: 'people', enemies: 'antiquo', debts: 'clasp', service: 'military', rome: 'rome', patron: 'chronicle', purse: 'domus' });
const plates = w => `<ul class="plates">${standing(w).map(x => `<li><button type="button" class="plate" data-about="${e(x.id === 'purse' ? 'res:purse' : x.ref)}">${ico(PLATE[x.id], 30)}<span><b>${e(x.name)}</b>${x.value === null ? '' : `<meter min="0" max="100" low="40" high="60" optimum="100" value="${x.value}" aria-label="${e(x.name)}: ${x.value} of 100"></meter>`}<small>${e(x.word)}</small></span></button>${x.people?.length ? `<div class="tags">${x.people.map(p => personTag(w, p.id)).join('')}</div>` : ''}</li>`).join('')}</ul>`;
const stand = (w, x) => `<li><div class="pl-stand-row">${line(x.ref, `<strong>${e(x.name)}</strong>`)}${x.value === null ? '' : `<meter min="0" max="100" low="40" high="60" optimum="100" value="${x.value}" aria-label="${e(x.name)}: ${x.value} of 100"></meter>`}</div><p>${e(x.word)}. <small>${e(x.good)}</small></p>
  ${x.people?.length ? `<p class="pl-row">${x.people.map(p => `<span>${person(w, p.id)} <small>${e(p.word)}${p.why[0] ? `, since ${e(p.why[0].why)}` : ''}</small></span>`).join('')}</p>` : ''}${x.why.length ? `<ul class="pl-causes">${x.why.map(r => cause(w, r)).join('')}</ul>` : ''}</li>`;

const affairLine = (w, m, open) => `<details ${open ? 'open' : ''}><summary>${e(m.name)}${m.decides.length && m.way === 'yes' ? ` <small>with the yes of ${e(m.decides.map(id => theTitle(w, id)).join(' and '))}</small>` : ''}</summary>
  ${m.items.length ? `<div class="pl-choices">${m.items.map(i => `${order(w, i.command, i.person ? `Ask ${e(nameOf(w, i.person))}: ${e(lower(i.name))}` : `${m.way === 'alone' ? 'Do it' : 'Propose it'}: ${e(lower(i.name))}`)}`).join('')}</div>` : ''}
  ${m.routes.length ? `<ul class="pl-list">${m.routes.map(r => `<li>${e(r.text)} ${r.command ? act(w, r) : r.face ? act(w, { ...r, label: nameOf(w, r.face) }) : `<a class="pl-link" href="#path-${r.path}">How</a>`}</li>`).join('')}</ul>` : ''}<p>${line(`affair:${m.affair}`, 'Who settles it')}</p></details>`;
/** Who does a thing that is not yours, and whose yes it needs. */
const settledBy = (w, { does, decides }) => { const said = (ids, or) => ids.map(id => theTitle(w, id)).join(` ${or} `); return !does.length ? `Nobody here has it in hand. It would need the yes of ${said(decides, 'and')}.` : does.join() === decides.join() ? `It is settled by ${said(decides, 'and')}.` : `It is done by ${said(does, 'or')}, with the yes of ${said(decides, 'and')}.`; };
function whatYouCan(w) {
  const all = mandate(w), by = way => all.filter(m => m.way === way), rest = by('none').filter(m => !m.idle), part = (title, list, note, empty = '') => list.length || empty ? `<h4>${title}</h4>${note ? `<p class="fine-print">${note}</p>` : ''}${list.length ? list.map((m, i) => affairLine(w, m, i === 0 && title !== 'You must ask')).join('') : none(empty)}` : '';
  return [folded('What you can do', `<h4>Nobody need be asked</h4><ul class="pl-list pl-own">${own(w).map(x => `<li>${line(x.ref, e(x.text))} ${x.choices ? `<span class="pl-row">${x.choices.map(c => act(w, c)).join('')}</span>` : act(w, x)}</li>`).join('')}</ul>${part('You decide', by('alone'), 'For the town, by your office alone.')}${part('You bring it, others agree', by('yes'), 'A vote is taken, or a letter goes.')}${part('You must ask', by('ask'), 'These people have the right, and are in town.')}`),
    rest.length ? folded('What you cannot do', `<ul class="pl-list">${rest.map(m => `<li><strong>${e(m.name)}.</strong> ${e(settledBy(w, m))}${affairLine(w, m, false).replace(/<summary>.*?<\/summary>/s, '<summary>Ways round it</summary>')}</li>`).join('')}</ul>`) : ''].join('');
}
const SIGN = new Map([[true, ['✓', 'met']], [false, ['✗', 'missing']], [null, ['·', '']]]);
const path = (w, p) => `<details class="pl-path" id="path-${p.id}"><summary>${e(p.title)}</summary><ul class="pl-list">${p.lines.filter(l => l.text).map(l => { const [sign, word] = SIGN.get(l.ok); return `<li class="${word}"><span aria-hidden="true">${sign}</span>${word ? `<span class="sr-only">${word}: </span>` : ''} ${e(l.text)}</li>`; }).join('')}</ul>${acts(w, [...p.acts, ...(p.face ? [{ face: p.face }] : []), ...(p.panel ? [{ panel: p.panel, label: 'Go there' }] : [])])}<p>${line(p.ref, 'How it works')}</p></details>`;
const nextSteps = w => section('Your next three steps', `<ol class="pl-steps">${steps(w).map(s => `<li>${ico(s.icon ?? PURPOSE_SIGNS[s.command?.purpose]?.[0] ?? 'laurel', 36)}<p>${e(s.text)}</p>${act(w, s)}</li>`).join('')}</ol>`), folded = (title, body, note = '') => fold(title, body, note);
/** Who you are, in two lines. */
const lead = w => { const x = who(w); return `<div class="pl-me">${faceHTML(you(w), x.name, 'large')}<p class="pl-lead"><strong translate="no">${e(x.name)}</strong><br>${x.offices.length ? x.offices.map(o => `You are ${e(lower(o.title))}${o.until ? ` until ${date(w, o.until)}` : ''}. ${why(`office:${o.id}`, o.title)}`).join(' ') : `You hold no office. ${why('badge:office', 'What an office is')}`}</p></div>`; };

/** The government of the town in one picture: who chooses whom, from the top down. */
function picture(w) {
  const t = town(w), box = (id, sub) => `<li>${line(`${officeDef(w, id) ? 'office' : 'body'}:${id}`, `<strong>${e(titleOf(w, id))}</strong>`)}${sub ? `<small>${sub}</small>` : ''}</li>`, by = Map.groupBy(t.offices, o => o.by.join());
  return `<p>${e(t.summary)}</p><p><strong>${e(t.phase)}</strong> ${why(`status:${t.status}`, 'What kind of town this is')}</p><div class="pl-tree">${[...by].map(([k, list]) => `<div><ul>${k ? k.split(',').map(id => box(id)).join('') : '<li><strong>Themselves</strong></li>'}</ul><span aria-hidden="true">↓</span><span class="sr-only">choose</span><ul>${list.map(o => box(o.id, o.holders.length ? o.holders.map(id => personOf(w, id) ? e(nameOf(w, id)) : '').filter(Boolean).join(', ') : 'empty')).join('')}</ul></div>`).join('')}</div>
    <p>${t.offices.concat(t.bodies).map(x => `<span class="pl-ev">${e(titleOf(w, x.id))} ${mark(x.evidence, w)}</span>`).join(' ')}</p>
    ${t.ahead.length ? `<h4>What would change it</h4><ul class="pl-list">${t.ahead.map(a => `<li><strong>${e(a.to)}</strong> ${e(a.when.join(', and '))}.${a.day ? ` That is ${inDays(w, a.day)}.` : ''} ${mark(a.evidence, w)}</li>`).join('')}</ul>` : none('Nobody here expects it to change.')}`;
}
/** What the last change gave and took, and what to do first. */
export function changedBlock(w, alone = true, put = section) {
  const c = changed(w); if (!c) return ''; const words = [c.gained.length && `You are now ${c.gained.map(lower).join(' and ')}.`, c.lost.length && `You are no longer ${c.lost.map(lower).join(' or ')}.`, c.phase && `The town is governed otherwise: ${c.phase.replace(/^The /, 'the ')}.`, c.head && 'You are the new head of the house.'].filter(Boolean).join(' '), rows = (title, xs) => xs.length ? `<div><h4>${title}</h4><ul class="pl-list">${xs.map(x => `<li>${line(`affair:${x.affair}`, e(x.text))}</li>`).join('')}</ul></div>` : '';
  return put(`What changed on ${date(w, c.day)}`, `<p>${e(words)}</p><div class="pl-two">${rows('You can now', c.can)}${rows('You can no longer', c.cannot)}</div>${alone && c.first ? `<h4>First of all</h4><p>${e(c.first.text)}</p>${act(w, c.first)}` : ''}`);
}
const everything = w => `<details class="pl-index"><summary>Everything explained</summary>${index(w).map(([title, refs]) => `<h4>${title}</h4><ul class="pl-words">${refs.map(ref => `<li><button type="button" class="pl-link" data-why="${e(ref)}" aria-expanded="false">${e(entry(w, ref)?.title ?? ref)}</button></li>`).join('')}</ul>`).join('')}</details>`;
export function positionPanel(w) {
  const cost = dangers(w);
  const soon = cost.filter(x => x.day !== null && x.day - w.day <= 30)[0], first = changed(w) && w.day - changed(w).day < 30;
  return `<div class="pl pl-position">${lead(w)}${soon ? `<p class="pl-soon"><b>Soon.</b> ${e(soon.text)} <small>${inDays(w, soon.day)}</small>${soon.panel ? ` ${link(soon.panel, 'See to it')}` : ''}</p>` : ''}${first ? changedBlock(w, false) : ''}${nextSteps(w)}
    ${section('How you stand', plates(w))}${traces(w).length ? section('What you have left behind', `${tracesHTML(w)}<div class="pl-row"><button type="button" class="secondary" data-overlay="traces">${ico('laurel', 20)}See it on the map</button></div>`) : ''}${folded('What moved it', `<ul class="pl-list pl-standing">${standing(w).filter(x => x.why.length || x.people?.length).map(x => stand(w, x)).join('')}</ul>`)}${whatYouCan(w)}
    ${folded('Ways to more', paths(w).map(p => path(w, p)).join(''), 'Only those that exist in this town. ✓ is met, ✗ is missing.')}
    ${folded(`What can cost you: ${cost.length}`, cost.length ? `<ul class="pl-list">${cost.map(x => `<li>${line(x.ref, e(x.text))}${x.day !== null ? ` <small>${date(w, x.day)}, ${inDays(w, x.day)}</small>` : ''}${x.panel ? ` ${link(x.panel, 'See to it')}` : ''}</li>`).join('')}</ul>` : none('Nothing that you know of.'))}
    ${first ? '' : changedBlock(w, false, folded)}${folded('Your offices', whoYouAre(w))}${folded('If you fall', falling(w).map(t => `<p>${e(t)}</p>`).join(''))}${folded('How this town is governed', picture(w))}${everything(w)}</div>`;
}
