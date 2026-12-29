// What an answer costs and what comes of it, beside the answer: a sign for each thing that moves, arrows for how far, a
// face for whoever takes it to heart. Every sign opens its card. The figures come from outcome.js, which tries the order;
// nothing is claimed here that the rules would not do.
import { tally } from './number-words.js';
import { upper } from './kernel.js';
import { escapeHTML as e, number as n } from './view.js';
import { ico } from './icons.js';
import { faceHTML } from './face-picture.js';
import { byGroup, figures, outcome, recall } from './outcome.js';
import { chance, loudest, road } from './prospect.js';
import { groupTag, link, personTag } from './about.js';
import { AIMS, GROUPS, KIND, PURPOSE_SIGNS, SERVES, SIGNS, SKILLS, weight } from './signs.js';
import { HOUSE, isOffice, nameOf, personOf, theTitle, you } from './polity/state.js';
import { KINDS, feeling, tie } from './polity/people.js';
import { KNOWN } from './polity/renown.js';
import { PURPOSES } from './polity/purposes.js';
import { inDays } from './polity-ui-kit.js';

const PEOPLE = 3, SIDE = 2, HEARD = 2, TOLD = 4, SMALL = 3;
/** The sign behind a key of outcome.js, or null where a thing is too small to be told. */
export function signOf(w, key) {
  if (SIGNS[key]) return SIGNS[key]; const [kind, id] = [key[0], key.slice(2)]; if (key[1] !== ':') return null;
  switch (kind) {
    case 'd': return { ...KIND.d, name: w.country.find(d => d.id === +id)?.name ?? KIND.d.name };
    case 'n': return { ...KIND.n, name: w.neighbors[+id]?.name ?? KIND.n.name };
    case 'b': return { ...KIND.b, name: w.settlement.realm.peoples[+id]?.name ?? KIND.b.name };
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
const sig = (ref, picture, body, tone, label, move = '') => `<button type="button" class="sig ${tone}" data-about="${e(ref)}"${move ? ` data-move="${e(move)}"` : ''} aria-label="${e(label)}">${picture}${body}</button>`;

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
const time = (w, o) => o.parts ? sig('time:day', ico('clepsydra', 18), `<b>${o.day > w.day ? inDays(w, o.day) : o.parts > 4 ? tally(o.parts / 4, 'days') : o.parts}</b>`, o.day > w.day ? 'cost later' : 'cost', o.parts > 4 ? tally(o.parts / 4, 'days') : `${tally(o.parts, 'parts')} of the day`) : '';
const figure = m => sig(m.sign.ref, `${m.sign.aim ? `<i class="aimed">${ico('milestone', 16)}</i>` : ''}${ico(m.sign.icon, 18)}`, m.sign.count ? `<b>${signed(m.n)}</b>${odds(m.odds)}` : `${arrows(weight(m.sign, m.n) * m.sign.good)}${odds(m.odds)}`, m.n * m.sign.good > 0 ? 'up' : m.sign.count ? 'cost' : 'down', m.sign.name, `${m.key}:${m.n}`);
const face = (w, m) => sig(`person:${m.id}`, faceHTML(m.id, nameOf(w, m.id), 'tiny'), `${arrows(weight({ good: 1, steps: [6, 14] }, m.n))}${odds(m.odds)}`, m.n > 0 ? 'up' : 'down', nameOf(w, m.id), `p:${m.id}:${m.n}`);
const crowd = g => sig(`group:${g.id}`, ico(GROUPS[g.id].icon, 18), `<span>${GROUPS[g.id].short}</span>${arrows(weight({ good: 1, steps: [4, 9] }, g.n))}`, g.n > 0 ? 'up' : 'down', GROUPS[g.id].short);
const TURNS = Object.freeze({ owe: ['turn:owe', 'you owe', 'down'], owed: ['turn:owed', 'owes you', 'up'], quit: ['turn:owe', 'you are quits', 'up'], spent: ['turn:owed', 'he is quits', 'down'] });
function happening(w, x) {
  if (x.turn) { const [ref, label, tone] = TURNS[x.turn]; return sig(ref, `${ico('clasp', 20)}${faceHTML(x.who, nameOf(w, x.who), 'tiny')}`, `<span>${label}</span>${odds(x.odds)}`, tone, `${nameOf(w, x.who)}: ${label}`); }
  if (x.voice) return x.who === you(w) ? sig('order:polity.vote', ico(x.voice > 0 ? 'uti' : 'antiquo', 18), '<b>+1</b>', x.voice > 0 ? 'up' : 'down', x.voice > 0 ? 'for' : 'against') : sig(`person:${x.who}`, `${ico(x.voice > 0 ? 'uti' : 'antiquo', 18)}${faceHTML(x.who, nameOf(w, x.who), 'tiny')}`, `<span>${x.voice > 0 ? 'speaks for it' : 'speaks against it'}</span>${odds(x.odds)}`, x.voice > 0 ? 'up' : 'down', nameOf(w, x.who));
  if (x.word) return sig(`person:${x.who}`, `${ico('uti', 18)}${faceHTML(x.who, nameOf(w, x.who), 'tiny')}`, `<span>gives his word</span>${odds(x.odds)}`, 'up', nameOf(w, x.who));
  if (x.matter) return sig(`matter:${x.matter}`, ico('warning', 18), `<span>${e(x.title)}</span>${odds(x.odds)}`, 'down', x.title);
  return '';
}
/** Orders that put something before those who decide. */
const PUTS = Object.freeze({ 'polity.propose': () => you, 'polity.ask': c => () => c.person, 'polity.patron': () => you });
/** The road of a proposal in one line: for and against, and the odds. */
export function roadHTML(w, terms, by, put = null) {
  const steps = road(w, terms, by, put), step = steps.find(s => s.kind === 'body') ?? steps.find(s => s.kind === 'one') ?? steps[0]; if (!step) return '';
  if (step.kind === 'own') return `<div class="road own">${link(`person:${by}`, `${faceHTML(by, nameOf(w, by), 'tiny')}<span>${by === you(w) ? 'You decide it' : 'He decides it himself'}</span>`)}</div>`;
  if (step.kind === 'far') return `<div class="road far">${ico('messenger', 20)}<span>${e(upper(theTitle(w, step.id)))}</span> <em>answers by letter</em></div>`;
  const all = Math.max(1, step.pro + step.con), voices = side => loudest(step, side).map(v => link(`person:${v.id}`, faceHTML(v.id, nameOf(w, v.id), 'tiny'), 'bare')).join('');
  return `<div class="road" role="img" aria-label="${e(`${step.pro} for, ${step.con} against`)}"><span class="road-side pro">${ico('uti', 18)}<b>${step.pro}</b>${voices(1)}</span><i class="road-bar" style="--pro:${Math.round(step.pro * 100 / all)}%"></i><span class="road-side con">${voices(-1)}<b>${step.con}</b>${ico('antiquo', 18)}</span><em class="${step.odds >= 60 ? 'good' : step.odds > 40 ? '' : 'bad'}">${chance(step.odds)}</em></div>`;
}
/** What a decree would cost, as signs. */
export const costSigns = ({ budget = 0, limit = 0, fund = 'public' }) => `${budget ? sig(fund === 'family' ? 'res:purse' : 'res:chest', ico(fund === 'family' ? 'domus' : 'coin', 18), `<b>−${n(budget)}</b>`, 'cost', fund === 'family' ? 'Your family’s purse' : 'The chest') : ''}${limit ? sig('res:store', ico('grain', 18), `<b>−${n(limit)}</b>`, 'cost', 'The public store') : ''}`;
/** What a decree would do and who minds it, as signs. */
export function purposeSigns(w, id, here = new Set(w.people.map(p => p.interest))) {
  const p = PURPOSES[id], side = s => Object.entries(p.wanted).filter(([k, v]) => v * s >= 6 && here.has(k)).sort((a, b) => (b[1] - a[1]) * s).slice(0, 3).map(([k, v]) => crowd({ id: k, n: v / 2 })).join('');
  return `${(PURPOSE_SIGNS[id]?.[1] ?? []).map(k => sig(SERVES[k].ref, ico(SERVES[k].icon, 18), arrows(1), 'up', SERVES[k].name)).join('')}${side(1)}${side(-1)}`;
}
/** What has moved, as signs: after an order, a day or a journey. */
export function movedHTML(w, o) {
  const s = sorted(w, o), list = [...s.price.map(figure), ...s.gain.map(figure), ...s.people.map(m => face(w, m)), ...o.events.filter(x => !x.purpose).map(x => happening(w, x)), ...s.groups.map(crowd), ...s.figures.map(figure)]; return list.length ? `<span class="sig-row moved">${list.join('')}</span>` : '';
}
/** What you have, at the head of every page: the chest, the store, your purse and what is left of the day. */
export function stockHTML(w) {
  const mine = w.agenda.filter(a => a.person === you(w) && a.day === w.day), taken = i => mine.some(a => a.part <= i && i < a.part + a.parts), at = figures(w);
  return `${['chest', 'store', 'purse'].map(k => `<button type="button" class="stock" data-about="res:${k}" data-stock="${k}" aria-label="${e(SIGNS[k].name)}: ${n(at.get(k))}">${ico(SIGNS[k].icon, 22)}<b>${n(at.get(k))}</b></button>`).join('')}<button type="button" class="stock" data-about="time:day" aria-label="${tally([0, 1, 2, 3].filter(i => !taken(i)).length, 'parts')} of the day left">${ico('clepsydra', 22)}<span class="stock-day">${[0, 1, 2, 3].map(i => `<i${taken(i) ? ' class="taken"' : ''}></i>`).join('')}</span></button>`;
}
/** The signs under a button, in one row: what it takes, whom it moves, what it changes. */
export function signsHTML(w, c, o = outcome(w, c), all = true) {
  if (!o.ok && !o.locked) return ''; const s = sorted(w, o), put = PUTS[c.type] && PURPOSES[c.purpose], alone = c.type === 'polity.overstep' && PURPOSES[c.purpose];
  const row = [time(w, o), ...s.price.map(figure), put ? costSigns(c) : alone ? costSigns({ budget: alone.budget, limit: alone.grain }) : '', ...s.gain.map(figure), ...s.people.map(m => face(w, m)), ...o.events.filter(x => !x.purpose).map(x => happening(w, x)), ...s.groups.map(crowd), ...s.figures.filter(m => m.odds > 20).map(figure), put ? purposeSigns(w, c.purpose) : ''].filter(Boolean);
  const asked = c.type === 'polity.ask' ? o.events.find(x => x.purpose) : null;
  return `<span class="sig-row">${row.join('')}${all ? `<button type="button" class="sig all" data-about="outcome" aria-label="All that comes of it">${ico('info', 16)}</button>` : ''}</span>${put ? roadHTML(w, c, PUTS[c.type](c)(w)) : ''}${c.type === 'polity.ask' && (asked?.odds ?? 0) < 95 ? `<span class="sig-note">${personTag(w, c.person)} <span>${asked ? `${asked.odds > 60 ? 'will probably agree to bring it' : 'may agree to bring it'}` : 'will hardly agree to bring it'}</span></span>` : ''}`;
}

// ── All of it, in words ──
const before = (w, key, v) => { const now = figures(w).get(key); return now === undefined ? '' : ` <small>${n(now)} → ${n(now + v)}</small>`; };
/** One change in words, for the card behind a sign: `key:change`. */
export function moveHTML(w, text) {
  const at = text.lastIndexOf(':'), key = text.slice(0, at), v = +text.slice(at + 1); if (!key || !Number.isFinite(v)) return '';
  if (key.startsWith('p:')) { const p = personOf(w, key.slice(2)); return p ? `<p class="about-move ${v > 0 ? 'up' : 'down'}">${arrows(weight({ good: 1, steps: [6, 14] }, v))}<span>${v > 0 ? 'Thinks better of you' : 'Thinks worse of you'}</span> <small>${feeling(tie(p, HOUSE))} → ${feeling(Math.max(-100, Math.min(100, tie(p, HOUSE) + v)))}</small></p>` : ''; }
  const s = signOf(w, key); return s ? `<p class="about-move ${v * s.good > 0 ? 'up' : 'down'}">${s.count ? `<b>${signed(v)}</b>` : arrows(weight(s, v) * s.good)}${before(w, key, v)}</p>` : '';
}
const row = (picture, html, more = '') => `<li>${picture}<div>${html}</div>${more}</li>`;
/** What a proposal is for, who wants it, and everybody who has to agree. */
function forPurpose(w, c, by) {
  const p = PURPOSES[c.purpose], here = new Set(w.people.map(p => p.interest)), side = s => Object.entries(p.wanted).filter(([k, v]) => v * s >= 4 && here.has(k)).sort((a, b) => (b[1] - a[1]) * s).slice(0, 5).map(([k]) => groupTag(k, s > 0 ? 'up' : 'down')), pro = side(1), con = side(-1), serves = PURPOSE_SIGNS[c.purpose][1];
  return [row(ico(PURPOSE_SIGNS[c.purpose][0], 20), `<span>${e(p.text)}</span>`), serves.length ? row(ico('plus', 20), `<div class="tags">${serves.map(k => link(SERVES[k].ref, `${ico(SERVES[k].icon, 22)}<span>${SERVES[k].name}</span>`, 'up')).join('')}</div>`) : '', pro.length ? row(ico('uti', 20), `<div class="tags">${pro.join('')}</div>`) : '', con.length ? row(ico('antiquo', 20), `<div class="tags">${con.join('')}</div>`) : '',
    ...road(w, c, by).map(x => row(ico(x.kind === 'body' ? 'curia' : x.kind === 'far' ? 'messenger' : 'sella', 20), `${link(`${isOffice(w, x.id) ? 'office' : 'body'}:${x.id}`, `<span>${e(upper(theTitle(w, x.id)))}</span>`, 'bare')} <small>${x.kind === 'own' ? 'decides it, and that is he who brings it' : x.kind === 'far' ? 'answers by letter' : 'must agree'}</small>`, x.odds === null || x.kind === 'own' ? '' : `<em class="odds">${chance(x.odds)}</em>`))].filter(Boolean);
}
/** Everything that is known to come of an order, line by line. */
export function outcomeCard(w, c, label = '') {
  const o = outcome(w, c); if (!o.ok && !o.locked) return `<header>${ico('cross', 40)}<div><strong>${e(label)}</strong></div></header><p>${e(o.why)}</p>`;
  const s = sorted(w, o), list = [], put = PUTS[c.type] && PURPOSES[c.purpose];
  if (o.locked) list.push(row(ico('eye', 20), `<span>${e(o.why)}</span>`));
  if (o.parts) list.push(row(ico('clepsydra', 20), `<span>${o.parts > 4 ? tally(o.parts / 4, 'days') : `${tally(o.parts, 'parts')} of the day`}</span>${o.day > w.day ? ` <small>${inDays(w, o.day)}: today is full</small>` : ''}`));
  if (put && c.budget) list.push(row(ico(c.fund === 'family' ? 'domus' : 'coin', 20), `<span>${c.fund === 'family' ? 'Your family’s purse' : 'The chest'}</span> <b class="down">−${n(c.budget)}</b>`)); if (put && c.limit) list.push(row(ico('grain', 20), `<span>The public store</span> <b class="down">−${n(c.limit)}</b>`));
  for (const m of [...s.price, ...s.gain]) list.push(row(ico(m.sign.icon, 20), `<span>${m.sign.name}</span> <b class="${m.n * m.sign.good > 0 ? 'up' : 'down'}">${signed(m.n)}</b>${before(w, m.key, m.n)}`, odds(m.odds)));
  for (const m of s.people) { const p = personOf(w, m.id), t = tie(p, HOUSE); list.push(row(faceHTML(m.id, p.name, 'tiny'), `${link(`person:${m.id}`, `<span translate="no">${e(p.name)}</span>`, 'bare')} ${arrows(weight({ good: 1, steps: [6, 14] }, m.n))} <small>${feeling(t)} → ${feeling(Math.max(-100, Math.min(100, t + m.n)))}</small>`, odds(m.odds))); }
  for (const x of o.events) if (x.turn) list.push(row(ico('clasp', 20), `${link(`person:${x.who}`, `<span translate="no">${e(nameOf(w, x.who))}</span>`, 'bare')} ${link(TURNS[x.turn][0], `<span>${{ owe: x.what === 'support' ? 'will have a good turn from you' : 'has your promise', owed: x.what === 'support' ? 'will owe you a good turn' : 'gives you his promise', quit: 'is owed nothing more', spent: 'owes you nothing more' }[x.turn]}</span>`, 'bare')}${['support'].includes(x.what) ? '' : ` <small>${e(KINDS[x.what] ?? x.what)}</small>`}${x.days ? ` <small>${tally(x.days, 'days')}</small>` : ''}`, odds(x.odds)));
    else if (x.voice) list.push(row(ico(x.voice > 0 ? 'uti' : 'antiquo', 20), x.who === you(w) ? `<span>${x.voice > 0 ? 'You speak for it, and vote for it' : 'You speak against it, and vote against it'}</span>` : `${link(`person:${x.who}`, `<span translate="no">${e(nameOf(w, x.who))}</span>`, 'bare')} <span>${x.voice > 0 ? 'speaks for it' : 'speaks against it'}</span>`, odds(x.odds)));
    else if (x.matter) list.push(row(ico('warning', 20), `<span>${e(x.title)}</span>`, odds(x.odds))); else if (x.word) list.push(row(ico('uti', 20), `${link(`person:${x.who}`, `<span translate="no">${e(nameOf(w, x.who))}</span>`, 'bare')} <span>gives you his word for the vote</span>`, odds(x.odds)));
  for (const g of s.groups) list.push(row(ico(GROUPS[g.id].icon, 20), `${groupTag(g.id, 'bare')} ${arrows(weight({ good: 1, steps: [4, 9] }, g.n))}`));
  for (const m of [...s.figures, ...s.quiet.filter(m => /^[sk]:/.test(m.key))]) { const x = m.sign ?? signOf(w, m.key); list.push(row(ico(x.icon, 20), `${link(x.ref, `<span>${e(x.name)}</span>`, 'bare')} ${arrows(weight(x, m.n) * x.good)}${x.count || /^[sk]/.test(m.key) ? '' : before(w, m.key, m.n)}`, odds(m.odds))); }
  if (put) list.push(...forPurpose(w, c, PUTS[c.type](c)(w)));
  return `<header><div><strong>${e(label)}</strong><small>What comes of it</small></div></header>${list.length ? `<ul class="about-lines">${list.join('')}</ul>` : '<p>Nothing that anybody could name today.</p>'}`;
}

// ── Beside every answer of a page ──
const EMPTY = '.sigs:empty', SPARE = 4, SOON = 140;
const whenIdle = globalThis.requestIdleCallback ? fn => requestIdleCallback(fn, { timeout: SOON }) : fn => setTimeout(() => fn({ timeRemaining: () => 0 }), 16);
let waiting = [], running = false;
/**
 * Puts the signs beside the answers under `root`: at once where they are known, the others as soon as there is time for it, in
 * the order of the page. An answer that is folded away waits until it is unfolded; its empty place for signs may be hidden by the page. `world` gives the town of the moment.
 */
export function fillSigns(root, world, paint) {
  const w = world(); if (!w?.constitution) return; const put = (el, c) => { el.innerHTML = signsHTML(w, c); el.parentElement.classList.toggle('plain', !el.firstChild); if (!el.firstChild) el.append(document.createComment('')); paint(el); };
  waiting = waiting.filter(x => x.el.isConnected && !root.contains(x.el));
  for (const el of root.querySelectorAll(EMPTY)) { const { order, command } = el.parentElement.querySelector('[data-order],[data-command]').dataset, c = JSON.parse(order ?? command); if (recall(w, c)) put(el, c); else if (el.parentElement.checkVisibility?.() ?? true) waiting.push({ el, c, put: () => world() === w && put(el, c) }); }
  if (running || !waiting.length) return; running = true;
  whenIdle(function next(time) {
    do { const x = waiting.shift(); if (x?.el.isConnected && !x.el.firstChild) x.put(); } while (waiting.length && time.timeRemaining() > SPARE);
    if (waiting.length) whenIdle(next); else running = false;
  });
}
