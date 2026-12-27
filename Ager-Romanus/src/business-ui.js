// Your business: what your house does for money, apart from its land. Works and supplies that it has contracted for, and
// those it might still have. The town’s own trade stands under Neighbours, and what you may decide about the harbour or the
// market stands under Your position: mixing the three is what an accuser looks for.
import { escapeHTML as e, number as n, whereabouts } from './view.js';
import { date, inDays, none, order, person, section, why } from './polity-ui-kit.js';
import { getBuildings } from './content.js';
import { nameOf, personOf, you } from './polity/state.js';
import { contractOf, room, thing } from './polity/contracts.js';
import { estimate, fronts, mayBid, sureties } from './polity/jobs.js';
import { supplier } from './polity/supplies.js';
import { feeling, tie } from './polity/people.js';
import { KINDS, canKeep, crew, mixing, mostOf, routes, skippers } from './polity/ventures.js';
import { atSea, word } from './polity/merchants.js';
import { purse } from './polity/index.js';

const STONES = Object.freeze({ good: 'stone and lime as the contract says', near: 'what lay near', poor: 'rubble behind a good face' }), GANGS = Object.freeze({ own: 'your own people', hired: 'a hired gang', double: 'two gangs' });
const SENT = Object.freeze({ sound: 'on the new ship', old: 'on the old ship', convoy: 'with the fleet' });
const where = (w, x) => whereabouts(w.map, w.map.tiles[x.tile]);
/** A form for one bid. The figures it opens with are those of somebody who builds as it is written and wants to live. */
function bidForm(w, x) {
  const k = estimate(w, x), most = room(w, x), ask = Math.min(most, k.worth), men = fronts(w), friends = sureties(w).slice(0, 6);
  return `<form class="pl-form stacked" data-order-form="polity.bid" data-contract="${x.id}"><p>Done as it is written, with hired men, it would cost you about ${n(k.well)} coins. The decree has ${n(most)}.</p><label>Your price <input name="price" type="number" inputmode="numeric" min="1" max="${most}" value="${ask}"></label><label>Ready in <input name="days" type="number" inputmode="numeric" min="5" max="720" value="${k.days}"> days</label>
    <label>In the name of <select name="person">${men.map(p => `<option value="${e(p.id)}">${p.id === you(w) ? 'yourself' : `${e(p.name)}${p.condition === 'freed' ? ', your freedman' : ''}`}</option>`).join('')}</select></label><label>Surety <select name="surety"><option value="">your own land</option>${friends.map(p => `<option value="${e(p.id)}">${e(p.name)}, ${feeling(tie(p, 'house:you'))}</option>`).join('')}</select></label>
    <button class="cta plain">Hand in the bid</button><small>One part of the day. ${friends.length ? 'Whoever stands surety has a good turn to ask of you.' : 'Nobody in the town thinks well enough of you to stand surety.'}</small></form>`;
}
function called(w, x) {
  const no = mayBid(w, x), d = getBuildings(w)[x.building];
  return `<article class="pl-card"><header><h4>${e(d.name)} · ${where(w, x)} ${why('thing:contract', 'a contract')}</h4><p>Bids are opened about ${date(w, x.called + 7)}</p></header>${x.offer ? `<p>Your bid: <strong>${n(x.offer.price)} coins</strong>, ${n(x.offer.days)} days, in the name of ${x.offer.person === you(w) ? 'your house' : e(nameOf(w, x.offer.person))}.</p>` : no ? `<p>${e(no)}</p>` : `<details><summary>Make a bid</summary>${bidForm(w, x)}</details>`}</article>`;
}
function running(w, x) {
  const b = w.map.tiles[x.tile].building, j = x.job, state = x.state === 'shown' ? 'It is being looked at.' : x.state === 'mending' ? `It is being put right, until ${date(w, x.due)}.` : j.gang ? `${n(b?.progress ?? 0)} in the hundred is done.` : 'The men have not begun.';
  return `<article class="pl-card"><header><h4>${e(getBuildings(w)[x.building].name)} · ${where(w, x)}</h4><p>${x.late ? '<b>Late.</b> It was due' : 'Due'} ${date(w, x.due)}</p></header><p>${state} ${[j.stone && `With ${STONES[j.stone]}`, j.gang && `by ${GANGS[j.gang]}`].filter(Boolean).join(', ')}${j.stone || j.gang ? '.' : ''}</p>
    <p>${n(x.price)} coins agreed · ${n(x.paid)} received · ${n(j.spent)} spent. ${j.surety && personOf(w, j.surety) ? `${person(w, j.surety)} stands surety.` : 'Your own land is the surety.'}</p></article>`;
}
function supply(w) {
  const s = w.constitution.supply; if (!s) return supplier(w) ? none('Nobody has asked for supplies lately. While there is a war, somebody will.') : '';
  return `<article class="pl-card"><header><h4>${s.good === 'grain' ? 'Wheat' : 'Cloaks'} for the army in Spain</h4><p>Due ${date(w, s.due)}</p></header><p>${s.state === 'sent' ? `They are at sea ${SENT[s.ship]}. A receipt could be here ${inDays(w, s.sails)}.` : 'Nothing has been sent yet. The matter lies on your desk.'}</p><p>${s.part < 3 ? 'A third of it is yours. ' : ''}${n(s.paid)} coins received · ${n(s.spent)} spent.</p></article>`;
}
/** Your ship or your mules: where they are, or where they could go. */
function carrier(w) {
  const x = w.constitution.carrier, buy = kind => order(w, { type: 'polity.carrier', act: 'buy', what: kind, coins: 0 }, `Buy ${KINDS[kind].name}`, { hint: `${KINDS[kind].price} coins. One part of the day` });
  if (!x) return `<p>One of your people can run it in your name.${skippers(w).length ? '' : ' You have nobody for it just now.'}</p><div class="pl-choices">${Object.keys(KINDS).filter(k => canKeep(w, k)).map(buy).join('')}</div>`;
  const v = x.voyage, k = KINDS[x.kind], state = x.hull >= 80 ? 'sound' : x.hull >= 55 ? 'worn' : x.hull >= 40 ? 'patched in many places' : 'not fit to go';
  const tools = ['mend', 'sell'].map(act => order(w, { type: 'polity.carrier', act, what: '', coins: 0 }, act === 'mend' ? 'Have it put in order' : 'Sell it')).join(''), others = skippers(w).filter(p => p.id !== x.agent).slice(0, 3).map(p => order(w, { type: 'polity.carrier', act: 'agent', what: p.id, coins: 0 }, `Let ${e(p.name)} run it`)).join('');
  const go = v ? '' : routes(w).slice(0, 6), money = Math.min(k.hold, Math.max(20, purse(w).wealth >> 2));
  return `<article class="pl-card"><header><h4>${e(k.name[0].toUpperCase() + k.name.slice(1))} ${why('thing:trade', 'your own trade')}</h4><p>${person(w, x.agent)} runs it · ${state}</p></header>${v ? `<p>On the way to ${e(v.name)} with ${e(v.out)} for ${n(v.coins)} coins. It could be back ${inDays(w, v.due)}, with ${e(v.good)}.</p>` : go.length ? `<ul class="pl-list">${go.map(r => `<li><strong>${e(r.name)}</strong>: ${n(r.days)} days out, for ${e(r.good)}. ${r.risk > 12 ? 'Nobody goes there gladly now.' : r.risk > 5 ? 'It is not without danger.' : 'A quiet road.'} <span class="pl-row">${[...new Set([Math.ceil(money / 2), money])].filter(c => c >= 20).map(coins => order(w, { type: 'polity.carrier', act: 'send', what: r.to, coins }, `Load for ${coins}`, { hint: `and ${crew(x.kind, r)} for the men` })).join('')}</span></li>`).join('')}</ul>` : none('Nobody goes anywhere in this season.')}
    <details><summary>Look after it</summary><div class="pl-choices">${tools}${others}</div></details>${x.book.length ? `<details><summary>What it has brought</summary><ul class="pl-list">${x.book.toReversed().map(b => `<li>${e(b.text)}: ${b.coins >= 0 ? '+' : '−'}${n(Math.abs(b.coins))}</li>`).join('')}</ul></details>` : ''}</article>`;
}
/** Merchants whom you know, with a share for sale or your money at sea. */
function shares(w) {
  const g = w.constitution; return `<ul class="pl-people">${g.merchants.map(m => { const p = personOf(w, m.person); if (!p) return ''; const at = atSea(w, p.id), mine = g.stakes.find(s => s.merchant === p.id), most = mostOf(m);
    return `<li>${person(w, p.id)}<small>${m.ship ? 'has a ship' : 'has mules'} · ${word(m)}${at ? ` · away, back ${inDays(w, at.due)}` : ''}${mine ? ` · ${n(mine.coins)} coins of yours ${mine.share ? 'in the cargo' : 'on loan'}` : ''}</small>${mine || at ? '' : `<span class="pl-row">${[...new Set([Math.floor(most / 2), most])].filter(c => c >= 20).map(coins => order(w, { type: 'polity.share', merchant: p.id, coins }, `Go in with ${coins}`)).join('')}${order(w, { type: 'polity.stake', merchant: p.id, coins: 40 }, 'Lend 40', { hint: 'Three tenths more if he comes home, and nothing if he does not' })}</span>`}</li>`; }).join('')}</ul>`;
}
export function businessPanel(w) {
  const all = w.constitution.contracts, open = all.filter(x => x.state === 'called'), mine = all.filter(x => x.job && ['running', 'shown', 'mending'].includes(x.state)), past = all.filter(x => x.job && x.state === 'done').slice(-4).reverse(), sup = supply(w);
  return `<div class="pl">${section('In your hands', [...mine.map(x => running(w, x)), sup].join('') || none('Your house has no contract. Your land and your friends keep it.'))}
    ${mixing(w) && (w.constitution.carrier || w.constitution.stakes.length) ? `<p class="pl-soon"><b>Office and trade.</b> You hold an office that has a say over the market and the landing. What your own goods pay there, and who waits behind them, is what an accuser would look at first.</p>` : ''}${section('Your ship, or your mules', carrier(w))}${section('A share in somebody’s cargo', shares(w), 'You put in up to a third. Profit, loss, delay and quarrel are shared. A loan brings three tenths if the ship comes home, whatever the cargo fetched.')}
    ${section('Work to be had', open.map(x => called(w, x)).join('') || none('Nothing is being let just now. When public works are decreed, the crier reads the terms in the forum, and it stands here.'), 'Half is paid in advance and half when the work is approved. Whoever lets it, approves it or pays for it cannot bid.')}
    ${past.length ? section('Closed', `<ul class="pl-list">${past.map(x => `<li>${e(thing(w, contractOf(w, x.id)))}: ${n(x.paid)} coins in, ${n(x.job.spent)} out</li>`).join('')}</ul>`) : ''}</div>`;
}
