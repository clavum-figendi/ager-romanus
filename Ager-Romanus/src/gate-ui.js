// Meeting the wider world: striking a bargain with a dealer, receiving envoys, and the register of neighbours and journeys.
import { tally } from './number-words.js';
import { callers, whence, answerTo, limitOf, DEAL_ORDER, AUDIENCE_ORDER, MANNERS, TRIES, envoyOf, received } from './callers.js';
import { MOODS, breadOf, stateOf, armiesNear } from './peers.js';
import { difficultyOf, strictInformation } from './settlement-world.js';
import { readSociety } from './society.js';
import { askInstead, beside, othersToGive, refusal, shut } from './ask-instead.js';
import { PEOPLE } from './cities.js';
import { atTheWall } from './battle.js';
import { visitDestination } from './visit-destination.js';
import { arrived, away, homeOf, placesToGo, go, LINGER } from './visit.js';
import { caseOfDecision, petitionsToYou } from './polity/desk.js';
import { nameOf } from './polity/state.js';
import { petitionWay } from './petition-ui.js';
import { plain, standIn } from './polity/voice.js';
import { PLATES } from './plates.js';
import { planHead, stagePlan } from './stage-plan.js';
import { guestsToday } from './border-trade-ui.js';
import { ico } from './icons.js';
import { tuckPassages } from './surety.js';
import { leadersBlock } from './estate-ui.js';
import { escapeHTML as e, number as n, reportLine, supplyBar } from './view.js';

const nameOfGood = (w, good) => (w.content.commodities?.[good]?.name ?? good).toLowerCase();
const HAIL = { italic: 'Salve, magister.', greek: 'Chaire, archon.', punic: 'Avo, donni!', venetic: 'He touches his cap and says something in Venetic.' };
const TEMPER = { patient: 'He has all day.', quick: 'He is already looking past you at the next man.', merry: 'He laughs before you have said anything.', 'close-fisted': 'He keeps one hand on the sack.' };
const head = (icon, kicker, title) => `${planHead(icon, kicker, title)}<div data-business-clock></div>`;

/** Three offers, a face to read, and a hand to strike. */
export function bargain(w, k, { issue, sound, onDone, clock }) {
  const d = stagePlan('bargain'), first = callers(w).find(c => c.k === k); if (!first) { d.remove(); return; }
  const buys = first.sells, good = buys ? nameOfGood(w, first.good) : 'grain', said = [], music = sound?.enterScene?.('haggle'); let offer = buys ? 80 : 118, over = null;
  const price = p => Math.ceil(first.ask * p / 100);
  const paint = () => {
    const c = callers(w).find(c => c.k === k) ?? { ...first, done: true }, left = TRIES - c.tries, close = over ? 0 : Math.abs(limitOf(w, c) - offer);
    d.innerHTML = head(first.place === 'quay' ? 'landing' : 'caravan', `${first.home} · ${first.place === 'quay' ? 'at the quay' : first.place === 'gate' ? 'before the gate' : 'in the market'}`, first.name) + `
     <p class="lead"><i>${HAIL[first.speech]}</i> ${TEMPER[first.temper]} ${buys ? `He has ${first.quantity} ${e(good)} and asks <b>${first.ask}</b> coins for the lot.` : `He wants ${first.quantity} grain and offers <b>${first.ask}</b> coins.`}</p>
     <ol class="haggle">${said.map(([p, answer, cls]) => `<li class="${cls}"><b>${tally(price(p), 'coins')}</b><span>${e(answer)}</span></li>`).join('')}</ol>
     ${over ? `<div class="stage-choices"><button class="cta" data-x>${ico(over === 'deal' ? 'coin' : 'close', 22)} ${over === 'deal' ? 'Strike hands' : 'Let him go'}</button></div>` : `
     <label class="offer">Your ${buys ? 'offer' : 'price'} <output>${tally(price(offer), 'coins')}</output><input type="range" min="${buys ? 50 : 100}" max="${buys ? 110 : 150}" value="${offer}" aria-label="Your ${buys ? 'offer' : 'price'}"></label>
     <p class="fine">${left === TRIES ? 'He will hear three offers. Too low a first one, and he may walk off.' : left === 1 ? 'He has one hand on his bundle. This is the last.' : close < 8 ? 'He looks at the goods, not at you. You are near it.' : 'He shakes his head, but he has not moved.'}</p>
     <div class="stage-choices"><p class="refusal" role="alert"></p><button class="cta" data-offer>${ico('coin', 22)} Offer it</button><button data-x>Not today</button></div>`}`;
    clock?.();
  };
  d.addEventListener('civic-time', () => {
    if (!over && !callers(w).some(c => c.k === k && !c.done)) d.close();
  });
  d.addEventListener('input', ({ target: t }) => { offer = +t.value; d.querySelector('output').textContent = price(offer) + ' coins'; });
  d.addEventListener('click', ev => {
    if (ev.target.closest('[data-x]')) return d.close(); if (!ev.target.closest('[data-offer]')) return;
    const c = callers(w).find(c => c.k === k), answer = c && !c.done ? answerTo(w, c, offer) : 'leaves', r = issue({ type: DEAL_ORDER, caller: k, offer, closes: answer !== 'no' });
    if (!r.ok) { d.querySelector('.refusal').textContent = r.message ?? 'That cannot be done now.'; return; }
    said.push([offer, answer === 'deal' ? 'He spits in his palm and holds it out.' : answer === 'leaves' ? 'He begins to tie up his bundle.' : ['“My children eat too.”', '“At that price I would sooner drink it.”', '“Look at the weight of it.”'][said.length], answer]);
    if (answer !== 'no') { over = answer; music?.(); } if (answer === 'deal') sound?.cue?.('coins'); paint(); d.querySelector('.cta')?.focus();
  });
  d.addEventListener('close', () => { music?.(); onDone?.(); }); paint(); d.showModal();
}

/** What you may do about a petition: answer it, or put in a word with whoever does. */
const sayTo = (w, p) => petitionsToYou(w).includes(p) ? 'Give the council’s answer' : 'Have your say';
/** Envoys met before their business is answered: how they are received colours everything after. */
export function receive(w, id, { issue, onDone, council, clock }) {
  const p = w.decisions.find(x => x.id === id), from = p ? envoyOf(w, p) : null; if (from === null) return council?.();
  const decider = petitionsToYou(w).includes(p) ? '' : nameOf(w, caseOfDecision(w, id)?.owner);
  const d = stagePlan('audience-plan'), town = w.neighbors[from]; let next;
  const paint = () => {
    const seen = received(w, p);
    d.innerHTML = head('letter', `Envoys of ${town.name}`, p.title) + `<img class="played-art" src="${PLATES.forum}" alt=""><p class="lead">${e(p.text)}</p><p class="fine">Their town trusts yours ${town.trust} in a hundred.${w.peers ? ` It is ${MOODS[w.peers.towns[from].mood]}, with bread for ${tally(breadOf(town), 'months')}.` : ''}</p>
     ${decider && `<p class="fine">It is for ${e(decider)}.</p>`}${seen ? '<p class="fine">You have received them. They are waiting for the council’s answer.</p>' : `<fieldset><legend>How will you receive them?</legend><div class="manners">${MANNERS.map((m, i) => `<button data-manner="${i}"><b>${e(m.name)}</b><span>${e(w.constitution ? plain(m.text) : m.text)}</span></button>`).join('')}</div></fieldset><p class="refusal" role="alert"></p>`}
     <div class="stage-choices"><button class="cta" data-council>${ico('council', 22)} ${sayTo(w, p)}</button><button data-x>Later</button></div>`;
    tuckPassages(d); clock?.();
  };
  d.addEventListener('civic-time', () => {
    if (!w.decisions.some(x => x.id === id)) d.close();
    else paint();
  });
  d.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return; if ('x' in b.dataset) return d.close(); if ('council' in b.dataset) { next = council; return d.close(); }
    if (b.dataset.manner === undefined) return; const r = issue({ type: AUDIENCE_ORDER, id, manner: +b.dataset.manner }); if (r.ok) paint(); else d.querySelector('.refusal').textContent = r.message ?? '';
  });
  d.addEventListener('close', () => { onDone?.(); next?.(); }); paint(); d.showModal();
}

/** What can be done from the street where one stands: buttons for the strip of the street view. */
export function gateButtons(w, by) {
  const d = by?.petition && w.decisions.find(d => d.id === by.petition), answer = d ? `<button ${petitionWay(w, d.id)}>${ico('council', 20)}${sayTo(w, d)}</button>` : '';
  if (!w.peers || away(w)) return answer;
  const t = atTheWall(w); if (t) return `<button data-action="battle">${ico('military', 20)}${t.strength} ${t.kind} in sight: take command</button>`;
  if (by?.callers) return callers(w).filter(c => by.callers.includes(c.k) && !c.done).map(c => `<button data-caller="${c.k}">${ico('coin', 20)}Bargain with ${e(c.name)}</button>`).join(' ');
  // Envoys are received first and answered afterwards.
  return d && envoyOf(w, d) !== null && !received(w, d) ? `<button data-envoy="${d.id}">${ico('letter', 20)}Receive the envoys</button>` : answer;
}
const WORD = { siege: 'Under siege', taken: 'In enemy hands', hungry: 'Hungry', thriving: 'Building', well: 'At peace' };
/** What the town may do for a neighbour at public cost. */
const FAVOURS = [['gift', 'coin', 'Gift', '100 coins'], ['road', 'road', 'Joint road', '120 coins'], ['aid', 'grain', 'Grain aid', '200 grain']];
const GAUGES = [['trust', 'Trusts you'], ['fear', 'Fears you'], ['dependence', 'Depends on you'], ['resentment', 'Resents you']];
const inWords = v => v < 20 ? 'none' : v < 40 ? 'slight' : v < 60 ? 'some' : v < 80 ? 'strong' : 'intense';
/** What one town thinks of yours; in words where only estimates are given. Rome is the mother city, not a rival to fear or resent the colony. */
function gauges(w, i) {
  const r = w.settlement?.world?.relations.find(r => r.neighbor === i); if (!r) return '';
  if (w.neighbors[i].name === 'Roma') return '<p>The mother city: it sets the dilectus and buys the grain, but is no rival.</p>';
  return `<dl class="peer-gauges">${GAUGES.map(([k, label]) => { const v = k === 'trust' ? w.neighbors[i].trust : r[k]; return `<div class="${k}"><dt>${label}</dt><dd>${strictInformation(w) ? inWords(v) : `${supplyBar(v)}<small>${v}</small>`}</dd></div>`; }).join('')}</dl>`;
}
/** One town round about: how it fares, what it thinks of you, who speaks for it, what is known of its stores, and what your town may do for it. */
function townCard(w, x, i, reports) {
  const p = w.peers?.towns[i], s = p ? stateOf(w, i) : 'well', near = p && (s === 'well' || s === 'thriving') ? armiesNear(w, i)[0] : null, cut = s === 'siege' || s === 'taken';
  const letters = ['grain', 'price'].map(subject => reports.findLast(o => o.neighbor === x.id && o.subject === subject)).filter(Boolean);
  const acts = FAVOURS.filter(([action]) => !othersToGive(w, { type: 'diplomacy', neighbor: i, action }));
  return `<article class="${s}"><header><b>${e(x.name)}</b><span>${WORD[s]}</span></header>
    <p>${PEOPLE[x.name] ? `A city of about ${n(PEOPLE[x.name][0])} (${e(PEOPLE[x.name][1])}); ${n(x.population)} of them deal with you` : `${tally(n(x.population), 'people')}`}${p ? ` · bread for ${tally(breadOf(x), 'months')} · ${tally(p.men, 'men')}${p.pact > w.day ? ' · sworn to help you' : ''}` : ''}</p>
    ${p?.foe ? `<p>${s === 'siege' ? 'Before its walls' : 'Held by'}: ${e(p.foe)}.</p>` : near ? `<p>An enemy is ${tally(near.miles, 'miles')} from it: ${e(near.label)}.</p>` : ''}
    ${gauges(w, i)}${cut ? '' : leadersBlock(w, i)}
    ${letters.length ? `<p class="peer-reports">${letters.map(o => `${o.subject === 'grain' ? 'Stores' : 'Price'}: ${e(reportLine(o))} (${e(o.source)})`).join('<br>')}</p>` : ''}
    ${acts.length ? `<div class="acts">${acts.map(([action, icon, label, price]) => `<button class="secondary" data-diplomacy="${action}" data-neighbor="${i}" ${shut(w, { type: 'diplomacy', neighbor: i, action })}>${ico(icon, 20)}${label} · ${price}</button>`).join('')}</div>` : ''}</article>`;
}
/** What is somebody else's to give for the town, said once: whose it is, and how he is asked. */
const notYours = w => [...Map.groupBy(FAVOURS.filter(([action]) => w.neighbors.every((_, neighbor) => othersToGive(w, { type: 'diplomacy', neighbor, action }))), ([action]) => refusal(w, { type: 'diplomacy', neighbor: 0, action }))]
  .map(([why, list]) => { const way = askInstead(w, { type: 'diplomacy', neighbor: 0, action: list[0][0] }); return `<div class="pl-others"><p>${ico('council', 20)} <span><b>${list.map(f => f[2]).join(', ')}.</b> ${e(beside(way, why))}</span></p>${way}</div>`; }).join('');
/** Where you are when you are not at home, and the ways out when you are. */
export function journey(w) {
  const v = w.peers.visit, turn = label => `<button class="secondary" data-action="turn-home">${label}</button>`;
  if (arrived(w)) return `<p>You are at <b>${e(homeOf(w, v.to))}</b>, and may stay ${Math.max(0, v.arrive + LINGER - w.day)} more days.</p><div class="acts"><button class="cta" data-action="abroad">${ico('walk', 22)}<span>Walk there</span></button>${turn('Turn for home')}</div>`;
  if (v) return `<p>${v.home === null ? `On the way to <b>${e(homeOf(w, v.to))}</b>: ${tally(v.arrive - w.day, 'days')}.` : `On the way home from <b>${e(homeOf(w, v.to))}</b>: ${tally(v.home - w.day, 'days')}.`} ${w.constitution ? standIn(w) : 'Your colleague has the keys. Nobody can speak, bargain or command for you.'}</p>${v.home === null ? `<div class="acts">${visitDestination(w) ? '<button class="cta" data-action="visit-road">Follow the approach</button>' : ''}${turn('Turn back')}</div>` : ''}`;
  if (w.constitution) return `<div class="acts"><button class="secondary" data-panel="journeys">${ico('route', 20)}Leave town</button></div>`;
  const roads = placesToGo(w), closed = roads.filter(r => !r.way).map(r => r.name);
  return `<p>Go in person, by road or ship, and do on the spot what letters cannot.</p><div class="go-list">${roads.filter(r => r.way).map(r => [r, go.issue(w, { to: r.to })]).map(([r, why]) => `<button data-go="${r.to}" ${why ? `disabled title="${e(why)}"` : ''}><b>${e(r.name)}</b><small>${visitDestination(w,r.to)?'Street view · ':''}${tally(r.way.days, 'days')} · ${tally(r.way.coins, 'coins')}</small></button>`).join('')}</div>${closed.length ? `<p class="fine">No way there now: ${e(closed.join(', '))}.${closed.length > 4 ? ' Ports overseas need an open sea route from your own harbour.' : ''}</p>` : ''}`;
}
/** The towns next door, a card each, and what goes on between them; who has come from outside to deal; and going there oneself. */
export function neighboursPanel(w) {
  const t = w.peers && atTheWall(w), here = w.peers ? callers(w).filter(c => !c.done) : [], v = w.peers?.visit, reports = readSociety(w, { strict: true }).observations, strict = strictInformation(w), level = difficultyOf(w).label;
  return `<section class="peers">${strict || level !== 'Standard' ? `<p class="fine-print">${e(level)} difficulty${strict ? ' · strict information: figures are estimates and distant news arrives late' : ''}.</p>` : ''}
   ${t ? `<p><button class="cta" data-action="battle">${ico('military', 22)}<span>${t.strength} ${t.kind} are in sight. Take command</span></button></p>` : ''}
   <div class="peer-list">${w.neighbors.map((x, i) => townCard(w, x, i, reports)).join('')}</div>${notYours(w)}
   ${w.peers?.quarrel ? `<p>${e(w.neighbors[w.peers.quarrel.a].name)} and ${e(w.neighbors[w.peers.quarrel.b].name)} are at odds.</p>` : ''}${w.peers?.refugees ? `<p>${tally(w.peers.refugees.heads, 'people')} from ${e(w.neighbors[w.peers.refugees.from].name)} are camped at the gate.</p>` : ''}
   ${w.peers ? `<h3>${ico('market', 22)}In town today</h3>${here.length && !v ? `<div class="go-list">${here.map(c => `<button data-caller="${c.k}"><b>${e(c.name)} of ${e(whence(c))}</b><small>${c.sells ? `Sells ${c.quantity} ${e(nameOfGood(w, c.good))}` : `Wants ${c.quantity} grain`} · ${tally(c.ask, 'coins')}</small></button>`).join('')}</div>` : `<p>${v ? 'You are not there to meet them.' : 'No dealers from outside. They come round every eight days.'}</p>`}${guestsToday(w)}
   <h3>${ico('route', 22)}Go there yourself</h3>${journey(w)}` : ''}</section>`;
}
/** The line on the goals card for a man abroad. */
export const abroadLink = w => arrived(w) ? `<button class="story-link" data-action="abroad">${ico('walk', 20)}You are at ${e(homeOf(w, w.peers.visit.to))} <b>Walk there</b></button>` : '';
