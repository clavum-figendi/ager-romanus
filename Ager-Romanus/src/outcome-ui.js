// What an answer asks of you, in the few words that stand under it, and behind them, for whoever points at the answer or
// presses it, everything that comes of it: a sign for each thing that moves, arrows for how far, a face for whoever takes it to
// heart. The figures come from outcome.js, which tries the order; nothing is claimed here that the rules would not do.
import { tally } from './number-words.js';
import { listed, upper } from './kernel.js';
import { escapeHTML as e, number as n } from './view.js';
import { ico } from './icons.js';
import { faceHTML } from './face-picture.js';
import { byGroup, figures, outcome, recall } from './outcome.js';
import { chance, loudest, road } from './prospect.js';
import { groupTag, link, personTag } from './about.js';
import { against } from './polity/bread.js';
import { partsWord } from './polity/desk.js';
import { AIMS, GROUPS, KIND, PURPOSE_SIGNS, SERVES, SIGNS, SKILLS, weight } from './signs.js';
import { HOUSE, isOffice, isPerson, nameOf, personOf, theTitle, you } from './polity/state.js';
import { leaning } from './polity/index.js';
import { INTERESTS, KINDS, feeling, tie } from './polity/people.js';
import { KNOWN } from './polity/renown.js';
import { PURPOSES } from './polity/purposes.js';
import { SHOPS } from './polity/shops.js';
import { peopleDef } from './realm.js';
import { inDays } from './polity-ui-kit.js';

const PEOPLE = 3, SIDE = 2, HEARD = 2, TOLD = 4, SMALL = 3;
/** From here on one says of somebody that he leans to an answer. */
const SETTLED = 60;
/** The sign behind a key of outcome.js, or null where a thing is too small to be told. */
export function signOf(w, key) {
  if (SIGNS[key]) return SIGNS[key]; const [kind, id] = [key[0], key.slice(2)]; if (key[1] !== ':') return null;
  switch (kind) {
    case 'd': return { ...KIND.d, name: w.country.find(d => d.id === +id)?.name ?? KIND.d.name };
    case 'n': return { ...KIND.n, name: w.neighbors[+id]?.name ?? KIND.n.name };
    case 'b': return { ...KIND.b, name: upper(peopleDef(w, +id)?.name ?? KIND.b.name) };
    case 's': return { ...KIND.s, icon: SKILLS[id][0], name: SKILLS[id][1] };
    case 'g': return { icon: AIMS[id].icon, name: AIMS[id].title, ref: `aim:${id}`, good: 1, count: false, steps: [3, 12], aim: true };
    case 'k': return { ...KIND.k, name: upper(KNOWN[id].name) };
    default: return null;
  }
}
const arrows = k => `<i class="arrows ${k > 0 ? 'up' : 'down'}" aria-hidden="true">${(k > 0 ? '▲' : '▼').repeat(Math.abs(k))}</i>`;
const signed = q => `${q < 0 ? '−' : '+'}${n(Math.abs(q))}`;
/** Odds as one says them. */
const odds = p => p >= 95 ? '' : `<em class="odds">${ico('talus', 14)}${p >= 85 ? 'almost sure' : p >= 62 ? 'likely' : p > 38 ? 'even' : p > 14 ? 'perhaps' : 'hardly'}</em>`;
/** What moves, sorted into what a page shows: the price, the people named, the groups, and the figures. */
export function sorted(w, o) {
  const list = new Set(o.moves.map(m => m.key)), price = [], gain = [], figures_ = [], people = [], quiet = [], groups = byGroup(w, o.moves).filter(g => { const list = o.moves.filter(m => m.key.startsWith('p:') && personOf(w, m.key.slice(2))?.interest === g.id); return list.length >= HEARD; }), told = new Map(groups.map(g => [g.id, g.n]));
  for (const m of o.moves) {
    if (m.key.startsWith('p:')) { const p = personOf(w, m.key.slice(2)); if (p && Math.abs(m.n) >= SMALL && Math.abs(m.n - (told.get(p.interest) ?? 0)) >= TOLD) people.push({ ...m, id: p.id }); else quiet.push(m); continue; }
    const s = signOf(w, m.key); if (!s) continue; if (/^[sk]:/.test(m.key) || m.key === 'roof') { quiet.push(m); continue; }
    // An aim that is measured by a figure of its own is marked on that figure.
    if (s.aim && list.has(m.key.slice(2))) continue; if (list.has(`g:${m.key}`)) { figures_.push({ ...m, sign: { ...s, aim: true } }); continue; }
    (s.count ? m.n * s.good < 0 ? price : gain : figures_).push({ ...m, sign: s });
  }
  people.sort((a, b) => Math.abs(b.n) * b.odds - Math.abs(a.n) * a.odds || a.id.localeCompare(b.id)); groups.sort((a, b) => Math.abs(b.sum) - Math.abs(a.sum));
  return { price, gain, figures: figures_, people: people.slice(0, PEOPLE), groups: [...groups.filter(g => g.n > 0).slice(0, SIDE), ...groups.filter(g => g.n < 0).slice(0, SIDE)], quiet };
}
const TURNS = Object.freeze({ owe: 'turn:owe', owed: 'turn:owed', quit: 'turn:owe', spent: 'turn:owed' });
/** Orders that put something before those who decide. */
const PUTS = Object.freeze({ 'polity.propose': () => you, 'polity.ask': c => () => c.person, 'polity.patron': () => you });

// ── Under an answer: what it asks of you ──
/** What can leave your hands or come into them: what it is, whence it comes and where it goes. */
const GOODS = Object.freeze({ chest: ['coins', 'from the chest', 'to the chest'], store: ['grain', 'from the store', 'to the store'], purse: ['coins', 'from your purse', 'to your purse'], timber: ['timber'], stone: ['stone'], labour: ['days of labour'] });
function goods(key, q) { const [what, from = '', to = ''] = GOODS[key], sum = tally(n(Math.abs(q)), what); return q < 0 ? `${sum} ${from}`.trim() : `brings ${sum} ${to}`.trim(); }
/**
 * What an answer says. Its bare price stands beneath it, but only where it is yours to give; what you ask of somebody else takes the price
 * along. What no figure tells, “a favour used up at Rome”, stays in either.
 */
export const saying = (o, mine) => mine ? o.label.replace(/ · (?:brings )?\+?[\d,]+(?: (?:coins|grain|(?:from|to) the family))?(?:, [\d,]+ (?:grain|timber|stone|from the family))*$/, '')
  : [o.label, ...o.label.includes(' · ') ? [] : [['chest', o.coins], ['store', o.grain], ['purse', o.family]].filter(([, q]) => q).map(([k, q]) => goods(k, -q))].join(' · ');
/** What a decree would cost, in words. */
export const costOf = ({ budget = 0, limit = 0, fund = 'public' }) => [budget && goods(fund === 'family' ? 'purse' : 'chest', -budget), limit && goods('store', -limit)].filter(Boolean);
/** Money, goods, the day, what you would owe and, for a proposal, who is against it: the rest is told on the card. */
export function termsOf(w, c, o = outcome(w, c)) {
  if (!o.ok && !o.locked) return []; const s = sorted(w, o), put = PUTS[c.type] && PURPOSES[c.purpose], alone = c.type === 'polity.overstep' && PURPOSES[c.purpose], owe = o.events.find(x => x.turn === 'owe' && x.odds > 50), foes = put && against(w, c.purpose);
  return [...(put ? costOf(c) : alone ? costOf({ budget: alone.budget, limit: alone.grain }) : []), ...[...s.price, ...s.gain].filter(m => GOODS[m.key]).map(m => `${m.odds < 62 ? 'perhaps ' : ''}${goods(m.key, m.n)}`),
    o.parts && partsWord(o.parts), o.day > w.day && `today is full: ${inDays(w, o.day)}`, owe && (owe.what === 'support' ? 'you will owe a good turn' : 'you give your word'), foes && `against it: ${foes}`].filter(Boolean);
}
/** These words, with the way to the card for a hand that cannot point. A sum that the `label` names is not said again: “Lend 40 coins”. */
export const termsHTML = (w, c, label = '') => { const words = termsOf(w, c).filter(t => { const sum = /^[\d,]+/.exec(t); return !sum || !RegExp(`(?<!\\d)${sum[0]}(?!\\d)`).test(label); }).join(' · '); return `${words ? `<span>${e(words)}</span>` : ''}<button type="button" class="pl-tell" data-about="outcome" aria-label="All that comes of it">${ico('info', 16)}</button>`; };

// ── A proposal ──
/** Who would speak well of a purpose, and who would not. */
export function sidesOf(w, id, here = new Set(w.people.map(p => p.interest))) {
  const side = s => Object.entries(PURPOSES[id].wanted).filter(([k, v]) => v * s >= 6 && here.has(k)).sort((a, b) => (b[1] - a[1]) * s).slice(0, 3).map(([k]) => INTERESTS[k]), glad = side(1), cross = side(-1);
  return [glad.length && `${upper(listed(glad))} speak well of it.`, cross.length && `${upper(listed(cross))} do not like it.`].filter(Boolean);
}
/** How it stands with those who decide: the count as a bar and in words, and behind them who speaks loudest. */
export function roadHTML(w, terms, by, put = null) {
  const steps = road(w, terms, by, put), step = steps.find(s => s.kind === 'body') ?? steps.find(s => s.kind === 'one') ?? steps[0]; if (!step) return '';
  if (step.kind === 'own') return `<p class="road">${by === you(w) ? 'You decide it' : 'He decides it himself'}</p>`; if (step.kind === 'far') return `<p class="road">${e(upper(theTitle(w, step.id)))} answers by letter</p>`;
  const voices = side => loudest(step, side).map(v => personTag(w, v.id)).join(''), line = (icon, word, list) => list ? row(ico(icon, 20), `<span>${word}</span> <div class="tags">${list}</div>`) : '';
  return `<p class="road"><i class="road-bar" style="--pro:${Math.round(step.pro * 100 / Math.max(1, step.pro + step.con))}%"></i><button type="button" class="word" data-about="here"><b class="${step.odds >= 60 ? 'good' : step.odds > 40 ? '' : 'bad'}">${chance(step.odds)}</b><template><header><div><strong>${e(upper(theTitle(w, step.id)))}</strong><small>Who speaks loudest</small></div></header><ul class="about-lines">${line('uti', 'For it', voices(1))}${line('antiquo', 'Against it', voices(-1))}</ul></template></button> <span>${step.pro} for, ${step.con} against.</span></p>`;
}
/** What you have, at the head of every page: the chest, the store, your purse and what is left of the day. */
export function stockHTML(w) {
  const mine = w.agenda.filter(a => a.person === you(w) && a.day === w.day), taken = i => mine.some(a => a.part <= i && i < a.part + a.parts), at = figures(w);
  return `${['chest', 'store', 'purse'].map(k => `<button type="button" class="stock" data-about="res:${k}" data-stock="${k}" aria-label="${e(SIGNS[k].name)}: ${n(at.get(k))}">${ico(SIGNS[k].icon, 22)}<b>${n(at.get(k))}</b></button>`).join('')}<button type="button" class="stock" data-about="time:day" aria-label="${tally([0, 1, 2, 3].filter(i => !taken(i)).length, 'parts')} of the day left">${ico('clepsydra', 22)}<span class="stock-day">${[0, 1, 2, 3].map(i => `<i${taken(i) ? ' class="taken"' : ''}></i>`).join('')}</span></button>`;
}
// ── All of it, in words ──
/** A figure as it is and as it will be, or as it was and as it is. */
const before = (now, v, past) => now === undefined ? '' : ` <small>${n(past ? now - v : now)} → ${n(past ? now : now + v)}</small>`;
const row = (picture, html, more = '') => `<li>${picture}<div>${html}</div>${more}</li>`;
/** What a proposal is for, who wants it, and everybody who has to agree. */
function forPurpose(w, c, by) {
  const p = PURPOSES[c.purpose], here = new Set(w.people.map(p => p.interest)), side = s => Object.entries(p.wanted).filter(([k, v]) => v * s >= 4 && here.has(k)).sort((a, b) => (b[1] - a[1]) * s).slice(0, 5).map(([k]) => groupTag(k, s > 0 ? 'up' : 'down')), pro = side(1), con = side(-1), serves = PURPOSE_SIGNS[c.purpose][1];
  return [row(ico(PURPOSE_SIGNS[c.purpose][0], 20), `<span>${e(p.text)}</span>`), serves.length ? row(ico('plus', 20), `<div class="tags">${serves.map(k => link(SERVES[k].ref, `${ico(SERVES[k].icon, 22)}<span>${SERVES[k].name}</span>`, 'up')).join('')}</div>`) : '', pro.length ? row(ico('uti', 20), `<div class="tags">${pro.join('')}</div>`) : '', con.length ? row(ico('antiquo', 20), `<div class="tags">${con.join('')}</div>`) : '',
    ...road(w, c, by).map(x => row(ico(x.kind === 'body' ? 'curia' : x.kind === 'far' ? 'messenger' : 'sella', 20), `${link(`${isOffice(w, x.id) ? 'office' : 'body'}:${x.id}`, `<span>${e(upper(theTitle(w, x.id)))}</span>`, 'bare')} <small>${x.kind === 'own' ? 'decides it, and that is he who brings it' : x.kind === 'far' ? 'answers by letter' : 'must agree'}</small>`, x.odds === null || x.kind === 'own' ? '' : `<em class="odds">${chance(x.odds)}</em>`))].filter(Boolean);
}
const named = (w, id) => link(`person:${id}`, `<span translate="no">${e(nameOf(w, id))}</span>`, 'bare');
/** Everything that moves, one line for each: figures, people, promises, groups. `past`: it has moved already. */
function effects(w, o, past = false) {
  const s = sorted(w, o), at = figures(w), list = [];
  for (const m of [...s.price, ...s.gain]) list.push(row(ico(m.sign.icon, 20), `<span>${m.sign.name}</span> <b class="${m.n * m.sign.good > 0 ? 'up' : 'down'}">${signed(m.n)}</b>${before(at.get(m.key), m.n, past)}`, odds(m.odds)));
  for (const m of s.people) { const t = tie(personOf(w, m.id), HOUSE), felt = x => feeling(Math.max(-100, Math.min(100, x))); list.push(row(faceHTML(m.id, nameOf(w, m.id), 'tiny'), `${named(w, m.id)} ${arrows(weight({ good: 1, steps: [6, 14] }, m.n))} <small>${past ? `${felt(t - m.n)} → ${felt(t)}` : `${felt(t)} → ${felt(t + m.n)}`}</small>`, odds(m.odds))); }
  for (const x of o.events) if (x.turn) list.push(row(ico('clasp', 20), `${named(w, x.who)} ${link(TURNS[x.turn], `<span>${{ owe: x.what === 'support' ? 'will have a good turn from you' : 'has your promise', owed: x.what === 'support' ? 'will owe you a good turn' : 'gives you his promise', quit: 'is owed nothing more', spent: 'owes you nothing more' }[x.turn]}</span>`, 'bare')}${x.what === 'support' ? '' : ` <small>${e(KINDS[x.what] ?? x.what)}</small>`}${x.days ? ` <small>${tally(x.days, 'days')}</small>` : ''}`, odds(x.odds)));
    else if (x.voice) list.push(row(ico(x.voice > 0 ? 'uti' : 'antiquo', 20), x.who === you(w) ? `<span>${x.voice > 0 ? 'You speak for it, and vote for it' : 'You speak against it, and vote against it'}</span>` : `${named(w, x.who)} <span>${x.voice > 0 ? 'speaks for it' : 'speaks against it'}</span>`, odds(x.odds)));
    else if (x.shop) list.push(row(ico('market', 20), `<span>${upper(SHOPS[x.shop].a)} opens</span>`, odds(x.odds)));
    else if (x.matter) list.push(row(ico('warning', 20), `<span>${e(x.title)}</span>`, odds(x.odds))); else if (x.word) list.push(row(ico('uti', 20), `${named(w, x.who)} <span>gives you his word for the vote</span>`, odds(x.odds)));
  for (const g of s.groups) list.push(row(ico(GROUPS[g.id].icon, 20), `${groupTag(g.id, 'bare')} ${arrows(weight({ good: 1, steps: [4, 9] }, g.n))}`));
  for (const m of [...s.figures, ...s.quiet.filter(m => /^[sk]:/.test(m.key))]) { const x = m.sign ?? signOf(w, m.key), about = /^[sk]:/.test(m.key) ? `<span>${KIND[m.key[0]].name}</span>: ` : ''; list.push(row(ico(x.icon, 20), `${about}${link(x.ref, `<span>${e(x.name)}</span>`, 'bare')} ${arrows(weight(x, m.n) * x.good)}${x.count || /^[sk]/.test(m.key) ? '' : before(at.get(m.key), m.n, past)}`, odds(m.odds))); }
  return list;
}
/** Whoever decides something, by name or by what he is. */
const decider = (w, id) => personOf(w, id) ? named(w, id) : isPerson(id) ? `<span>${e(upper(nameOf(w, id)))}</span>` : link(`${isOffice(w, id) ? 'office' : 'body'}:${id}`, `<span>${e(upper(theTitle(w, id)))}</span>`, 'bare');
/** What you ask of somebody else: how likely it is to be done, with your word and without, and what comes of it then. */
function pleaHTML(w, { who, due, why, free, odds: likely, ...then }) {
  const line = (icon, name, q) => row(ico(icon, 20), `<span>${name}</span>`, `<em class="odds">${chance(q)}</em>`), moved = effects(w, then);
  const by = row(ico('sella', 20), `${decider(w, who)} <span>decides it</span> <small>${inDays(w, due)}</small>`); if (why) return linesOf([by, row(ico('cross', 20), `<span>${e(why)}</span>`)]);
  return `${linesOf([by, line('uti', 'With your word', likely), line('antiquo', 'Without it', free)])}<p class="about-then">If it is done as you ask</p>${moved.length ? linesOf(moved) : UNFELT}`;
}
/** How whoever decides a matter leans today, in a sentence. */
export function leansTo(w, c, options) {
  const p = personOf(w, c.owner), [id, q] = [...leaning(w, c.id)].sort((a, b) => b[1] - a[1])[0] ?? [null, 0], who = p ? p.sex === 'f' ? 'She' : 'He' : 'They';
  return q >= SETTLED ? `${who} lean${p ? 's' : ''} towards “${options.find(o => o.id === id).label.split(' · ')[0]}”.` : `${who} ${p ? `has not made up ${p.sex === 'f' ? 'her' : 'his'} mind` : 'have not made up their minds'}.`;
}
const UNFELT = '<p>Nobody thinks the better or the worse of you for it.</p>', linesOf = list => `<ul class="about-lines">${list.join('')}</ul>`, headed = (title, under) => `<header><div><strong>${e(title)}</strong><small>${under}</small></div></header>`;
/** Everything that is known to come of an order, line by line. */
export function outcomeCard(w, c, label = '') {
  const o = outcome(w, c); if (!o.ok && !o.locked) return `<header>${ico('cross', 40)}<div><strong>${e(label)}</strong></div></header><p>${e(o.why)}</p>`;
  const list = [], moved = effects(w, o), felt = !!o.plea || c.type === 'polity.case' && c.way === 'decide', put = PUTS[c.type] && PURPOSES[c.purpose], asked = c.type === 'polity.ask' ? o.events.find(x => x.purpose)?.odds ?? 0 : 100;
  if (o.locked) list.push(row(ico('eye', 20), `<span>${e(o.why)}</span>`));
  if (o.parts) list.push(row(ico('clepsydra', 20), `<span>${upper(partsWord(o.parts))}</span>${o.day > w.day ? ` <small>${inDays(w, o.day)}: today is full</small>` : ''}`));
  if (put) for (const [icon, name, q] of [[c.fund === 'family' ? 'domus' : 'coin', (c.fund === 'family' ? SIGNS.purse : SIGNS.chest).name, c.budget], ['grain', SIGNS.store.name, c.limit]]) if (q) list.push(row(ico(icon, 20), `<span>${name}</span> <b class="down">−${n(q)}</b>`));
  if (asked < 95) list.push(row(ico('petition', 20), `${named(w, c.person)} <span>${asked > 60 ? 'will probably agree to bring it' : asked ? 'may agree to bring it' : 'will hardly agree to bring it'}</span>`));
  list.push(...moved); if (put) list.push(...forPurpose(w, c, PUTS[c.type](c)(w)));
  return `${headed(label, 'What comes of it')}${list.length ? linesOf(list) : felt ? '' : '<p>Nothing that anybody could name today.</p>'}${o.plea ? pleaHTML(w, o.plea) : felt && !moved.length ? UNFELT : ''}`;
}
/** A few words that open what has moved: after an answer, a ruling or a journey. `o` in the shape of `outcome`. */
export function changedHTML(w, o, title = 'What it changed') { const list = effects(w, o, true); return list.length ? `<button type="button" class="pl-link" data-about="here">${title}<template>${headed(title, 'Since you decided')}${linesOf(list)}</template></button>` : ''; }
/** The card of an answer that is no order, a ruling: what would come of it if one were right. */
export const foretold = (w, o, label) => `<template>${headed(label, 'If your finding and your figure are right')}${linesOf([...(o.parts ? [row(ico('clepsydra', 20), `<span>${upper(partsWord(o.parts))}</span>`)] : []), ...effects(w, o)])}</template>`;

// ── Under every answer of a page ──
const EMPTY = '.pl-terms:empty', SPARE = 4, SOON = 140;
const whenIdle = globalThis.requestIdleCallback ? fn => requestIdleCallback(fn, { timeout: SOON }) : fn => setTimeout(() => fn({ timeRemaining: () => 0 }), 16);
let waiting = [], running = false;
/**
 * Writes under the answers beneath `root` what they ask: at once where it is known, the others as soon as there is time for it, in
 * the order of the page. An answer that is folded away waits until it is unfolded. `world` gives the town of the moment; `done` is
 * told of every line that was written.
 */
export function fillTerms(root, world, done) {
  const w = world(); if (!w?.constitution) return; const put = (el, c) => { el.innerHTML = termsHTML(w, c, el.parentElement.firstElementChild.textContent); done(el); };
  waiting = waiting.filter(x => x.el.isConnected && !root.contains(x.el));
  for (const el of root.querySelectorAll(EMPTY)) { const { order, command } = el.parentElement.querySelector('[data-order],[data-command]').dataset, c = JSON.parse(order ?? command); if (recall(w, c)) put(el, c); else if (el.parentElement.checkVisibility?.() ?? true) waiting.push({ el, c, put: () => world() === w && put(el, c) }); }
  if (running || !waiting.length) return; running = true;
  whenIdle(function next(time) {
    do { const x = waiting.shift(); if (x?.el.isConnected && !x.el.firstChild) x.put(); } while (waiting.length && time.timeRemaining() > SPARE);
    if (waiting.length) whenIdle(next); else running = false;
  });
}
