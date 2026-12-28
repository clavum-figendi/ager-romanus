// Meeting the wider world: striking a bargain with a dealer, receiving envoys, and the register of neighbours and journeys.
import { tally } from './number-words.js';
import { callers, answerTo, limitOf, DEAL_ORDER, AUDIENCE_ORDER, MANNERS, TRIES, envoyOf, received } from './callers.js';
import { MOODS, breadOf, stateOf, armiesNear } from './peers.js';
import { PEOPLE } from './cities.js';
import { atTheWall } from './battle.js';
import { arrived, away, homeOf, placesToGo, go, LINGER } from './visit.js';
import { standIn } from './polity/voice.js';
import { PLATES } from './plates.js';
import { ico } from './icons.js';
import { tuckPassages } from './surety.js';
import { leadersBlock } from './estate-ui.js';
import { escapeHTML as e, number as n } from './view.js';

const nameOfGood = (w, good) => (w.content.commodities?.[good]?.name ?? good).toLowerCase();
const HAIL = { italic: 'Salve, magister.', greek: 'Chaire, archon.', punic: 'Avo, donni!', venetic: 'He touches his cap and says something in Venetic.' };
const TEMPER = { patient: 'He has all day.', quick: 'He is already looking past you at the next man.', merry: 'He laughs before you have said anything.', 'close-fisted': 'He keeps one hand on the sack.' };
function dialog(name) { const d = document.createElement('dialog'); d.className = 'stage-plan ' + name; document.body.append(d); d.addEventListener('close', () => d.remove()); return d; }
const head = (kicker, title) => `<header><div><p class="stage-kicker">${e(kicker)}</p><h2>${e(title)}</h2></div><button class="stage-close" data-x aria-label="Close">${ico('close', 24)}</button></header><div data-business-clock></div>`;

/** Three offers, a face to read, and a hand to strike. */
export function bargain(w, k, { issue, sound, onDone, clock }) {
  const d = dialog('bargain'), first = callers(w).find(c => c.k === k); if (!first) { d.remove(); return; }
  const buys = first.sells, good = buys ? nameOfGood(w, first.good) : 'grain', said = [], music = sound?.enterScene?.('haggle'); let offer = buys ? 80 : 118, over = null;
  const price = p => Math.ceil(first.ask * p / 100);
  const paint = () => {
    const c = callers(w).find(c => c.k === k) ?? { ...first, done: true }, left = TRIES - c.tries, close = over ? 0 : Math.abs(limitOf(w, c) - offer);
    d.innerHTML = head(`${first.home} · ${first.place === 'quay' ? 'at the quay' : first.place === 'gate' ? 'before the gate' : 'in the market'}`, first.name) + `
     <p class="lead"><i>${HAIL[first.speech]}</i> ${TEMPER[first.temper]} ${buys ? `He has ${first.quantity} ${e(good)} and asks <b>${first.ask}</b> coins for the lot.` : `He wants ${first.quantity} grain and offers <b>${first.ask}</b> coins.`}</p>
     <ol class="haggle">${said.map(([p, answer, cls]) => `<li class="${cls}"><b>${tally(price(p), 'coins')}</b><span>${e(answer)}</span></li>`).join('')}</ol>
     ${over ? `<div class="stage-choices"><button class="cta" data-x>${ico(over === 'deal' ? 'coin' : 'close', 22)} ${over === 'deal' ? 'Strike hands' : 'Let him go'}</button></div>` : `
     <label class="offer">Your ${buys ? 'offer' : 'price'} <output>${tally(price(offer), 'coins')}</output><input type="range" min="${buys ? 50 : 100}" max="${buys ? 110 : 150}" value="${offer}" aria-label="Your ${buys ? 'offer' : 'price'}"></label>
     <p class="fine">${left === TRIES ? 'He will hear three offers. Too low a first one, and he may walk off.' : left === 1 ? 'He has one hand on his bundle. This is the last.' : close < 8 ? 'He looks at the goods, not at you. You are near it.' : 'He shakes his head, but he has not moved.'}</p>
     <div class="stage-choices"><button class="cta" data-offer>${ico('coin', 22)} Offer it</button><button data-x>Not today</button></div><p class="refusal" role="alert"></p>`}`;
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

/** Envoys met before their business is answered: how they are received colours everything after. */
export function receive(w, id, { issue, onDone, council, clock }) {
  const p = w.decisions.find(x => x.id === id), from = p ? envoyOf(w, p) : null; if (from === null) return council?.();
  const d = dialog('audience-plan'), town = w.neighbors[from];
  const paint = () => {
    const seen = received(w, p);
    d.innerHTML = head(`Envoys of ${town.name}`, p.title) + `<img class="played-art" src="${PLATES.forum}" alt=""><p class="lead">${e(p.text)}</p><p class="fine">Their town trusts yours ${town.trust} in a hundred.${w.peers ? ` It is ${MOODS[w.peers.towns[from].mood]}, with bread for ${tally(breadOf(town), 'months')}.` : ''}</p>
     ${seen ? '<p class="fine">You have received them. They are waiting for the council’s answer.</p>' : `<fieldset><legend>How will you receive them?</legend><div class="manners">${MANNERS.map((m, i) => `<button data-manner="${i}"><b>${e(m.name)}</b><span>${e(m.text)}</span></button>`).join('')}</div></fieldset><p class="refusal" role="alert"></p>`}
     <div class="stage-choices"><button class="cta" data-council>${ico('council', 22)} Give the council’s answer</button><button data-x>Later</button></div>`;
    tuckPassages(d); clock?.();
  };
  d.addEventListener('civic-time', () => {
    if (!w.decisions.some(x => x.id === id)) d.close();
    else paint();
  });
  d.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return; if ('x' in b.dataset) return d.close(); if ('council' in b.dataset) { d.close(); return council?.(); }
    if (b.dataset.manner === undefined) return; const r = issue({ type: AUDIENCE_ORDER, id, manner: +b.dataset.manner }); if (r.ok) paint(); else d.querySelector('.refusal').textContent = r.message ?? '';
  });
  d.addEventListener('close', () => onDone?.()); paint(); d.showModal();
}

/** What can be done from the street where one stands: buttons for the strip of the street view. */
export function gateButtons(w, by) {
  if (!w.peers || away(w)) return '';
  const t = atTheWall(w); if (t) return `<button data-action="battle">${t.strength} ${t.kind} in sight: take command</button>`;
  if (!by) return '';
  if (by.callers) return callers(w).filter(c => by.callers.includes(c.k) && !c.done).map(c => `<button data-caller="${c.k}">Bargain with ${e(c.name)}</button>`).join(' ');
  const d = by.petition && w.decisions.find(d => d.id === by.petition);
  return d && envoyOf(w, d) !== null && !received(w, d) ? `<button data-envoy="${d.id}">Receive the envoys</button>` : '';
}
const WORD = { siege: 'Under siege', taken: 'In enemy hands', hungry: 'Hungry', thriving: 'Building', well: 'At peace' };
/** The register at the head of the Region page. */
export function neighboursPanel(w) {
  if (!w.peers) return '';
  const here = callers(w).filter(c => !c.done), v = w.peers.visit, there = arrived(w), t = atTheWall(w), roads = placesToGo(w), open = roads.filter(r => r.way), closed = roads.filter(r => !r.way).map(r => r.name);
  const journey = there ? `<p>You are at <b>${e(homeOf(w, v.to))}</b>, and may stay ${Math.max(0, v.arrive + LINGER - w.day)} more days.</p><div class="acts"><button class="act primary" data-action="abroad">${ico('walk', 22)}<span>Walk there</span></button><button class="act" data-action="turn-home">Turn for home</button></div>`
    : v ? `<p>${v.home === null ? `On the way to <b>${e(homeOf(w, v.to))}</b>: ${tally(v.arrive - w.day, 'days')}.` : `On the way home from <b>${e(homeOf(w, v.to))}</b>: ${tally(v.home - w.day, 'days')}.`} ${w.constitution ? standIn(w) : 'Your colleague has the keys. Nobody can speak, bargain or command for you.'}</p>${v.home === null ? '<div class="acts"><button class="act" data-action="turn-home">Turn back</button></div>' : ''}`
      : `<p>Go in person, by road or ship, and do on the spot what letters cannot.</p><div class="go-list">${open.map(r => [r, go.issue(w, { to: r.to })]).map(([r, why]) => `<button data-go="${r.to}" ${why ? `disabled title="${e(why)}"` : ''}><b>${e(r.name)}</b><small>${r.way.days} day${r.way.days === 1 ? '' : 's'} · ${tally(r.way.coins, 'coins')}</small></button>`).join('')}</div>${closed.length ? `<p class="fine">No way there now: ${e(closed.join(', '))}.${closed.length > 4 ? ' Ports overseas need an open sea route from your own harbour.' : ''}</p>` : ''}`;
  return `<section class="peers"><h3>${ico('peoples', 24)}The towns round about</h3>
   ${t ? `<button class="act primary" data-action="battle">${ico('military', 22)}<span>${t.strength} ${t.kind} are in sight. Take command</span></button>` : ''}
   <div class="peer-list">${w.neighbors.map((x, i) => { if (x.name === 'Roma') return ''; const s = stateOf(w, i), p = w.peers.towns[i], near = s === 'well' || s === 'thriving' ? armiesNear(w, i)[0] : null; return `<article class="${s}"><header><b>${e(x.name)}</b><span>${WORD[s]}</span></header><p>${PEOPLE[x.name] ? `A city of about ${n(PEOPLE[x.name][0])} (${e(PEOPLE[x.name][1])}); ${n(x.population)} of them deal with you` : `${tally(n(x.population), 'people')}`} · bread for ${tally(breadOf(x), 'months')} · ${tally(p.men, 'men')}${p.pact > w.day ? ' · sworn to help you' : ''}</p>${p.foe ? `<p>${s === 'siege' ? 'Before its walls' : 'Held by'}: ${e(p.foe)}.</p>` : near ? `<p>An enemy is ${near.miles} miles from it: ${e(near.label)}.</p>` : ''}${s === 'siege' || s === 'taken' ? '' : leadersBlock(w, i)}</article>`; }).join('')}</div>
   ${w.peers.quarrel ? `<p>${e(w.neighbors[w.peers.quarrel.a].name)} and ${e(w.neighbors[w.peers.quarrel.b].name)} are at odds.</p>` : ''}${w.peers.refugees ? `<p>${tally(w.peers.refugees.heads, 'people')} from ${e(w.neighbors[w.peers.refugees.from].name)} are camped at the gate.</p>` : ''}
   <h4>In town today</h4>${here.length && !v ? `<div class="go-list">${here.map(c => `<button data-caller="${c.k}"><b>${e(c.name)} of ${e(c.home)}</b><small>${c.sells ? `Sells ${c.quantity} ${e(nameOfGood(w, c.good))}` : `Wants ${c.quantity} grain`} · ${tally(c.ask, 'coins')}</small></button>`).join('')}</div>` : `<p>${v ? 'You are not there to meet them.' : 'No dealers from outside. They come round every eight days.'}</p>`}
   <h4>Go there yourself</h4>${journey}</section>`;
}
/** The line on the goals card for a man abroad. */
export const abroadLink = w => arrived(w) ? `<button class="story-link" data-action="abroad">${ico('walk', 20)}You are at ${e(homeOf(w, w.peers.visit.to))} <b>Walk there</b></button>` : '';
