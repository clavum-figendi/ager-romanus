import { tally } from './number-words.js';
import { lower, upper } from './kernel.js';
import {alarm} from './signals.js';
// The realm panel (settlement-v6): harbour and roads, arms, peoples, gods and Rome, one tab at a time.
// Pure markup from the world; every button carries the exact command it issues and is disabled with
// the simulation's own reason when that command would be refused.
import { CITY_MEDIA } from './city-media.js';
import { personPortrait } from './city-sprites.js';
import { cultureOf } from './place-look.js';
import { ico, explainer } from './icons.js';
import { disc } from './surety.js';
import { houseOfActor, housesOf, followed, followerVotes, LAND_LOT, LAND_PRICE, TIE_YEARS, TIE_PRICE } from './town-houses.js';
import { FASTI } from './fasti.js';
import { validateCommand, getBuildings, ERRANDS } from './sim.js';
import { menAgainst } from './battle.js';
import { FROM, SACRED, feasts, posts } from './polity/registers.js';
import { defenceOf, targetOf, sallyCap, visibleDefence } from './settlement-world.js';
import { errandDays, SETTLE_COST, SETTLERS, HOSPITIUM, VESSELS, vesselOf, CARRIERS, CARAVAN_HOLD, HIRED_HOLD, CARGO, godOf, GOD_IDS, REQUESTS, PEOPLE_ACTS, MAX_GARRISON, MAX_VOYAGES, defenceParts, peopleDef, treatyAuthority, cargoValue, importCost, carrierFee, marketOf, marketCount, passage, idle, muleBusy, HAMLET_ACTS, DUES, yearOf } from './realm.js';
import { COMMODITIES, REALM_COMMODITIES } from './settlement-catalog.js';
import { publicStock } from './logistics.js';

import { escapeHTML as esc, personHTML, dayLabel, familyOf, number as n, whereabouts } from './view.js';
import { greekCity, sitsIn, houseRunner, mayStand, standing, ageOf, incolae, enrolLeave, ENROL_FEE, civicStatus, feriaeAhead, termStart, SACRA, SACRA_COST, SACRA_DAYS, FERIAE, MAJORITY, OFFICE_AGE, SERVICE_YEARS, SERVICE_COST, DOWRY, BRIDE_AGE, ADOPTION, ALLIANCE_YEARS, PER_MAGISTRATUM, successorOrder, SERVED_AGE } from './house.js';
import { appointed } from './civic-year.js';
import { HOUSE, nameOf, officeDef, personOf, phaseOf, recordOf, settles, titleIn, titleOf } from './polity/state.js';
import { askInstead, beside, purposeFor } from './ask-instead.js';
import { eligible, nextPoll, yourCandidate } from './polity/government.js';
import { entry } from './polity/entries.js';
import { person, vowOwed } from './polity-ui-kit.js';
import { faceHTML } from './face-picture.js';
import { feeling, standingWord, tie } from './polity/people.js';
import { institutionalProfile } from './republican-governance.js';
import { populationRights } from './legal-population.js';
import { fromFarms } from './polity/muster.js';
import { ahead as soon, civil, civilYear, yearLabel as eraYear } from './civil-calendar.js';
const bar = (v, max, cls = '') => `<span class="rl-bar ${cls}"><i style="width:${Math.max(0, Math.min(100, Math.round(v * 100 / Math.max(1, max))))}%"></i></span>`;
/** The pages of the realm, each a tab of its own under an office (TOWN_HUBS and CIVIC_HUBS in pages.js). */
export const REALM_TABS = Object.freeze(['trade', 'arms', 'peoples', 'gods', 'rome', 'house']);
const STANCE = { hostile: 'At war', truce: 'Truce', friendly: 'Friendly', tributary: 'Pays tribute', ally: 'Allied' };
// What each approach to a people does, as the realm rules carry it out (realm.js executePeople).
const ACT_HELP = { gifts: 'Gifts and hostages buy two years of peace, at 100 coins and 3 more for each point of their strength.', parley: 'Envoys ask for a year’s truce. They accept if the town’s defence matches their strength; if not, they grow bolder.',
  raid: 'Half the garrison burns their villages. A win brings plunder and weakens them; a failure costs men and emboldens them.', demand: 'They become tributary and pay 60 coins a year, and 3 more for each point of strength.',
  trade: 'Their hides and wool come to market: 8 leather and 6 coins of dues a month.', enlist: '150 coins hires thirty of their warriors for half a year: defence +30.', alliance: 'They fight beside the town (defence +10) and stop raiding it.',
  war: 'Open war: no trade, and their raids come every season.', peace: 'A treaty ends the war; they become friendly.', 'dues-light': 'The grain they owe each month for the ager publicus they farm. Light dues raise their temper.',
  'dues-custom': 'Customary dues: the usual share of their grain, and their temper holds.', 'dues-heavy': 'More grain each month, but their temper falls by 3 a month.', hear: 'Sit in judgment among them for two days: temper +10, and the commons approve.',
  works: 'Call out their labour: 30 timber and 20 stone, and their temper falls by 8.', settle: `${tally(SETTLE_COST, 'coins')} moves ${tally(SETTLERS, 'households')} into town as resident foreigners.`, hospitium: `${tally(HOSPITIUM, 'coins')} from your house: they bring a gift each year and their temper stays above 30.` };
/** The same dealings with a people whose country it is: a post lives on what it has agreed with them and commands nobody. */
const HOSTS = { 'dues-light': 'Ask for little', 'dues-custom': 'What was agreed', 'dues-heavy': 'Ask for more', hear: 'Hear a complaint against your men', works: 'Ask for hands and timber' };
const HOSTS_HELP = { 'dues-light': 'Half of the grain that was agreed. They think better of you.', 'dues-custom': 'The grain that was agreed, and no more.', 'dues-heavy': 'Twice as much. The commander’s name is used, and they do not forget it.', hear: 'Two days on a stool among them, listening to what your soldiers have done: temper +10.', works: '30 timber and 20 stone from their hills, and their temper falls by 8.' };
const ACT = { 'dues-light': ['grain', 'Light dues'], 'dues-custom': ['grain', 'Customary dues'], 'dues-heavy': ['grain', 'Heavy dues'], hear: ['council', 'Sit in judgment'], works: ['timber', 'Call out their labour'], settle: ['city', 'Settle 10 households in town'], hospitium: ['domus', 'Guest-friendship · 150'],
  gifts: ['coin', 'Buy a truce'], parley: ['council', 'Parley'], raid: ['fire', 'Punitive raid'], demand: ['treasury', 'Demand tribute'], trade: ['amphora', 'Open trade'], enlist: ['military', 'Enlist warriors'], alliance: ['laurel', 'Alliance'], war: ['warning', 'Declare war'], peace: ['check', 'Make peace'] };
const PART = { garrison: 'Garrison', auxilia: 'Auxiliaries', arms: 'Arms in store', wall: 'Walls', relief: 'Roman cohort', tumultus: 'Tumultus', warship: 'Triremes', allies: 'Allies', army: 'Army in quarters', enrolled: 'New colonists on the roll', villages: 'Loyal villages', base: 'Towers, barracks, militia', sally: 'Men sent out', muster: 'Militia', friends: 'Neighbours’ men', alarm: 'Signal fires' };
const SWATCH = ['#8f8369', '#4f8a6f', '#a3362a', '#6c7774', '#c99a45', '#2f6aa8', '#d0644a', '#6e2219', '#9cb763', '#1f3f66', '#d9a441'];
let tab = 'trade';
let plan = { market: 0, mode: '', carrier: 'hired', good: '', quantity: 40, back: '', backQuantity: 0 };
export const realmTab = () => tab;
/** Updates the cargo planner from its form (strings) and keeps what the form did not send. */
export function setRealmPlan(f) { plan = { ...plan, ...f, market: Number(f.market ?? plan.market), quantity: Number(f.quantity ?? plan.quantity), backQuantity: Number(f.backQuantity ?? plan.backQuantity) }; }

/** Switches the visible tab; the caller re-renders. */
export const setRealmTab = t => { if (REALM_TABS.includes(t)) tab = t; };

/**
 * A button that issues one command. Refused, it is shut and says why beside it. In a governed town an order that belongs to
 * somebody else is not drawn at all: the page says once whose it is, and how he is asked (`OTHERS`, see realmPanel and census).
 */
function button(w, cmd, attributes, inner, cls, v = validateCommand(w, cmd)) {
  if (!v.ok && w.constitution && ['NO_OFFICE', 'NO_DECREE', 'ENVOYS'].includes(v.code)) { if (!OTHERS.has(v.message)) OTHERS.set(v.message, { names: new Set(), ways: new Map() }); const { names, ways } = OTHERS.get(v.message), purpose = purposeFor(w, cmd); names.add(entry(w, `order:${cmd.type}`).title); if (!ways.has(purpose)) ways.set(purpose, cmd); return ''; }
  return `<button class="${cls} with-ico" ${attributes} ${v.ok ? '' : `disabled title="${esc(v.message ?? v.code)}" data-tip="${esc(v.message ?? v.code)}"`}>${inner}</button>${v.ok || !w.constitution ? '' : `<small class="pl-why">${esc(v.message ?? v.code)}</small>`}`;
}
/** For each reason why something is not yours: what it is, and one order for each decree that would open it. */
let OTHERS = new Map();
const othersBusiness = w => [...OTHERS].map(([why, { names, ways }]) => { const way = [...ways.values()].map(cmd => askInstead(w, cmd)).join(''); return `<div class="pl-others"><p>${ico('council', 20)} <span><b>${[...names].map(esc).join('</b> · <b>')}.</b> ${esc(beside(way, why))}</span></p>${way}</div>`; }).join('');
/** Draws a form. What in it is somebody else's to order, the form says itself, where its buttons would stand. */
function apart(w, draw) { const page = OTHERS; OTHERS = new Map(); const drawn = draw() + othersBusiness(w); OTHERS = page; return drawn; }
function act(w, cmd, icon, label, cls = 'secondary') {
  // Business carried by an envoy shows the days the road takes, there and back.
  const v = validateCommand(w, cmd), days = ERRANDS.includes(cmd.type) ? errandDays(w, cmd) : 0;
  return button(w, cmd, `data-action="realm" data-cmd="${esc(JSON.stringify(cmd))}"${v.ok && days ? ` title="An envoy carries this: done in ${tally(days, 'days')}."` : ''}`, `${ico(icon, 18)}${esc(label)}${days ? `<small class="rl-days">${ico('clepsydra', 14)}${days} d</small>` : ''}`, cls, v);
}
const goodName = g => (REALM_COMMODITIES[g] ?? COMMODITIES[g])?.[0] ?? g[0].toUpperCase() + g.slice(1);
const MODE_ICON = { road: 'caravan', river: 'barge', sea: 'ship' };

export function realmPanel(w) {
  const r = w.settlement?.realm; if (!r) return '';
  OTHERS = new Map(); const page = { trade, arms, peoples, gods, rome, house }[tab](w, r, w.settlement.world?.threats[0]);
  return `<section class="realm">${othersBusiness(w)}${page}</section>`;
}

// ── Markets & carriers ────────────────────────────────────────────────────
/** The planner's choices made valid for this world: a reachable mode, a carrier that exists, goods in stock or on offer. */
function resolvedPlan(w) {
  const market = Math.min(plan.market, marketCount(w) - 1), m = marketOf(w, market), modes = Object.keys(CARRIERS).filter(k => passage(w, market, k) !== null);
  const mode = modes.includes(plan.mode) ? plan.mode : modes[0] ?? 'sea', goods = CARGO.filter(g => publicStock(w, g) >= 10);
  const good = goods.includes(plan.good) ? plan.good : '', back = m.offers.includes(plan.back) ? plan.back : good ? '' : m.offers[0], hired = plan.carrier !== 'own';
  const hold = hired ? HIRED_HOLD[mode] : mode === 'road' ? CARAVAN_HOLD : VESSELS[CARRIERS[mode]].hold, fit = q => Math.max(10, Math.min(hold, Math.round(q / 10) * 10));
  return { market, m, modes, mode, goods, good, back, hired, hold, quantity: good ? Math.min(fit(plan.quantity), Math.floor(publicStock(w, good) / 10) * 10) : 0, backQuantity: back ? fit(plan.backQuantity || 20) : 0 };
}
/** The command the planner would issue. */
export function realmPlanCommand(w) { const p = resolvedPlan(w); return { type: 'realm.voyage', mode: p.mode, market: p.market, hired: p.hired, good: p.good, quantity: p.quantity, back: p.back, backQuantity: p.backQuantity }; }

function trade(w, r) {
  const p = resolvedPlan(w), cmd = realmPlanCommand(w), check = validateCommand(w, cmd), days = passage(w, p.market, p.mode);
  const proceeds = p.quantity ? cargoValue(w, p.market, p.good, p.quantity) : 0, cost = p.back ? importCost(w, p.back, p.backQuantity) : 0, fee = p.hired ? carrierFee(w, p.market, p.quantity + p.backQuantity) : 0;
  const worth = p.back ? p.backQuantity * w.logistics.market.prices[p.back] : 0;
  const yearNow = w.startYearBCE - Math.floor(w.day / 360);
  const markets = Object.groupBy(Array.from({ length: marketCount(w) }, (_, i) => {
    const m = marketOf(w, i), ways = Object.keys(CARRIERS).filter(k => passage(w, i, k) !== null), rel = w.settlement.world?.relations[i], open = r.routes.includes(i);
    const card = `<button type="button" data-action="realm-market" data-market="${i}" class="rl-market${i === p.market ? ' on' : ''}${ways.length ? '' : ' shut'}" aria-pressed="${i === p.market}">
      <strong>${esc(m.name)}</strong><span class="rl-modes">${ways.map(k => ico(MODE_ICON[k], 18)).join('') || ico('warning', 16)}</span>
      <small>${m.distant ? (m.closed.some(([from, to]) => yearNow <= from && yearNow >= to) ? 'Closed to Romans this year' : `${tally((m.days[w.options.scenario] ?? m.days.default), 'days')} by sea${ways.length ? '' : ' · needs a quay and an open sea lane'}`) : open ? 'Trade route open' : rel ? `Trust ${rel.trust}${ways.length ? '' : ' · no way there now'}` : 'Neighbour'}${r.glut[i] ? ` · glut −${r.glut[i]}%` : ''}</small>
      <span class="rl-offers">${m.offers.map(g => `<i title="Sells ${esc(goodName(g))}">${ico(g, 18)}<span>${esc(goodName(g))}</span></i>`).join('')}</span></button>`;
    return { card, at: !m.distant ? 'near' : ways.length || i === p.market ? 'ports' : 'shut' };
  }), m => m.at), cards = at => (markets[at] ?? []).map(m => m.card).join('');
  const opt = (v, label, cur) => `<option value="${v}"${v === cur ? ' selected' : ''}>${esc(label)}</option>`;
  const ownName = p.mode === 'road' ? `Town caravan (${tally(((w.settlement.world?.mules ?? 0) - muleBusy(w)), 'mules')} free)` : `Town ${VESSELS[CARRIERS[p.mode]].name.toLowerCase()} (${idle(w, CARRIERS[p.mode])} in port)`;
  const orders = () => (days === null ? '' : button(w, cmd, 'data-action="realm-voyage"', `${ico(MODE_ICON[p.mode], 20)}${p.mode === 'road' ? 'Send the caravan' : 'Send the cargo'}`, 'cta', check))
    + (p.market < w.neighbors.length && !r.routes.includes(p.market) ? act(w, { type: 'realm.route', neighbor: p.market }, 'route', 'Open a standing trade route · 150') : '');
  const planner = `<div class="rl-plan">
      <header><strong>${esc(p.m.name)}</strong><small>${esc(p.m.note ?? (r.routes.includes(p.market) ? 'A trade route is open: merchants come and go each month.' : 'A neighbouring town.'))}</small>
        ${p.m.seeks.length ? `<small>Pays more for ${p.m.seeks.map(goodName).join(', ').toLowerCase()}.</small>` : ''}</header>
      ${days === null ? `<p class="rl-note">${ico('warning', 16)}${esc(check.message ?? 'No carrier can reach this market now.')}</p>` : `
      <label>Carrier<span class="rl-pair"><select name="mode">${p.modes.map(k => opt(k, { road: 'By road', river: 'By river', sea: 'By sea' }[k], p.mode)).join('')}</select>
        <select name="carrier">${opt('hired', `Hired ${p.mode === 'road' ? 'muleteer' : 'shipmaster'} (fee)`, p.hired ? 'hired' : 'own')}${opt('own', ownName, p.hired ? 'hired' : 'own')}</select></span></label>
      <label>Send out<span class="rl-pair"><select name="good">${opt('', 'Nothing (go in ballast)', p.good)}${p.goods.map(g => opt(g, `${goodName(g)} · ${publicStock(w, g)} in store`, p.good)).join('')}</select>
        <input name="quantity" type="number" min="10" max="${p.hold}" step="10" value="${p.quantity || 40}" ${p.good ? '' : 'disabled'} aria-label="Units to send"></span></label>
      <label>Bring home<span class="rl-pair"><select name="back">${opt('', 'Nothing', p.back)}${p.m.offers.map(g => opt(g, `${goodName(g)} · ${Math.floor(w.logistics.market.prices[g] * 7 / 10)} a unit there`, p.back)).join('')}</select>
        <input name="backQuantity" type="number" min="10" max="${p.hold}" step="10" value="${p.backQuantity || 20}" ${p.back ? '' : 'disabled'} aria-label="Units to bring home"></span></label>
      <dl class="rl-quote"><div><dt>Sale</dt><dd class="plus">+${proceeds}</dd></div><div><dt>Purchase</dt><dd>−${cost}</dd></div><div><dt>Carrier</dt><dd>−${fee}</dd></div>
        <div><dt>Home in</dt><dd>${tally(2 * days + 2, 'days')}</dd></div><div class="net"><dt>${p.back ? `Coin, plus ${p.backQuantity} ${goodName(p.back).toLowerCase()} worth ${worth}` : 'Net coin'}</dt><dd>${proceeds - cost - fee >= 0 ? '+' : '−'}${Math.abs(proceeds - cost - fee)}</dd></div></dl>
      ${check.ok || w.constitution ? '' : `<p class="rl-note">${ico('info', 16)}${esc(check.message ?? '')}</p>`}`}
      ${apart(w, orders)}
    </div>`;
  const voyages = r.voyages.map(v => {
    const total = 2 * (passage(w, v.market, v.mode) ?? 10) + 2, left = Math.max(0, v.returns - w.day);
    return `<li>${ico(MODE_ICON[v.mode], 26)}<span><b>${esc(marketOf(w, v.market).name)}</b>${v.carrier === 'hired' ? ' · hired' : ''}<small>${v.quantity ? `${v.quantity} ${goodName(v.good).toLowerCase()} out for ${v.value}` : 'in ballast'}${v.back ? ` · ${v.backQuantity} ${goodName(v.back).toLowerCase()} home` : ''} · ${tally(left, 'days')}</small></span>${bar(total - left, total, 'gold')}</li>`;
  }).join('');
  const water = { fishing: true, barge: w.routes.some(x => x.type === 'river'), merchant: w.routes.some(x => x.type === 'sea'), warship: w.routes.some(x => x.type === 'sea') };
  const boats = Object.keys(VESSELS).filter(k => water[k]).map(k => {
    const v = vesselOf(w, k), building = r.yard.filter(y => y.kind === k), out = r.fleet[k] - idle(w, k);
    return `<div class="rl-boat"><span class="rl-boat-ico">${ico(k === 'fishing' ? 'fish' : k === 'warship' ? 'trireme' : k === 'barge' ? 'barge' : 'ship', 34)}</span>
      <div><strong>${esc(v.name)}</strong><span class="rl-pips">${Array.from({ length: v.cap }, (_, i) => `<i class="${i < r.fleet[k] - out ? 'on' : i < r.fleet[k] ? 'away' : i < r.fleet[k] + building.length ? 'yard' : ''}"></i>`).join('')}</span>
      <small>${building.length ? `on the slipway, ready in ${Math.max(0, Math.min(...building.map(y => y.ready)) - w.day)} days` : v.hold ? `holds ${v.hold}, no carrier’s fee` : k === 'fishing' ? 'fish for the town' : w.constitution ? 'watches the coast; it cannot fight a fleet' : 'guards cargoes at sea'}</small></div>
      ${act(w, { type: 'realm.vessel', kind: k }, 'plus', `${v.coins} · ${v.timber} timber`)}</div>`;
  }).join('');
  const fish = publicStock(w, 'fish');
  return `<form id="realm-plan" class="rl-trade" onsubmit="return false"><div><h4>Neighbours</h4><div class="rl-markets">${cards('near')}</div>
    ${markets.ports ? `<h4>Ports</h4><div class="rl-markets">${cards('ports')}</div>` : ''}
    ${markets.shut ? `<details><summary>Unreachable ports (${markets.shut.length})</summary><div class="rl-markets">${cards('shut')}</div></details>` : ''}
    </div>${planner}</form>
    ${voyages ? `<h4>Under way · ${r.voyages.length} of ${MAX_VOYAGES}</h4><ul class="rl-voyages">${voyages}</ul>` : ''}
    <h3>${ico('ship', 22)}The town’s own carriers</h3><div class="rl-boats">${boats}</div>
    <div class="rl-row rl-catch">${ico('fish', 22)}<small>Fish in the stalls</small>${bar(fish, 150, 'blue')}<small>${fish} now · ${r.tally.catch.toLocaleString('en')} landed so far · ${tally(r.tally.dues.toLocaleString('en'), 'coins')} in route dues</small></div>`;
}

// ── Arms ──────────────────────────────────────────────────────────────────
function arms(w, r, t) {
  const hostile = r.peoples.filter(p => p.stance === 'hostile').length;
  const field = t && (t.target === 'estate' || t.target === 'village'), world = w.settlement.world;
  // At the town every part of the defence stands; in the fields only the men sent out, a muster and allies.
  const met = w.peers && menAgainst(w, t).map(([k, v]) => [k, v]), parts = met || (t && field ? [['sally', t.sally], ['muster', t.prepared === 'muster' ? 25 : 0], ['friends', t.prepared === 'allies' ? 20 : 0]].filter(([, v]) => v > 0)
    : [['base', defenceOf(w, t) - defenceParts(w, t).reduce((n, [, v]) => n + v, 0)], ...defenceParts(w, t), ['sally', t?.sally ?? 0]].filter(([, v]) => v > 0));
  if(!met&&t&&parts.length&&alarm(w,t))parts.push(['alarm',12]);
  const total = parts.reduce((n, [, v]) => n + v, 0), scale = Math.max(total, t?.strength ?? 0, 60), W = 560, name = k => (met ? FROM : PART)[k];
  let x = 0;
  const segs = parts.map(([k, v], i) => { const wd = v * W / scale, s = `<rect x="${x}" y="8" width="${wd}" height="22" fill="${SWATCH[i % SWATCH.length]}"><title>${name(k)}: ${v}</title></rect>`; x += wd; return s; }).join('');
  const marker = t ? `<line x1="${t.strength * W / scale}" x2="${t.strength * W / scale}" y1="2" y2="36" stroke="#2b1d14" stroke-width="2.5" stroke-dasharray="4 3"/><text x="${Math.min(W - 4, t.strength * W / scale + 4)}" y="48" font-size="12" fill="#2b1d14">${esc(t.kind.replace(/^[a-z]/, c => c.toUpperCase()))} · ${t.strength}</text>` : '';
  const legend = parts.map(([k, v], i) => `<span><i style="background:${SWATCH[i % SWATCH.length]}"></i>${name(k)} ${v}</span>`).join('');
  const on = (until, label) => until > w.day ? `<b class="rl-badge">${label}: ${tally(until - w.day, 'days')}</b>` : '';
  const repute = world.repute, seen = visibleDefence(w), cap = sallyCap(w);
  // A slider without its button would ask for something and do nothing.
  const send = t && button(w, { type: 'settlement.sally', men: 0 }, 'data-action="realm-sally"', `${ico('military', 18)}${t.sally ? 'Change the men sent out' : 'Send them out'}`, 'cta');
  const band = t ? `<article class="rl-band">
     <div class="rl-band-head">${ico(t.from === 'sea' ? 'trireme' : 'military', 34)}<div><strong>${esc(t.kind.replace(/^[a-z]/, c => c.toUpperCase()))}, ${t.strength} strong, making for ${esc(targetOf(w, t))}</strong>
      <small>${tally(t.arrives - w.day, 'days')} away. ${field ? 'Out in the territory your towers and walls do not reach them: only men you send out, or a mustered militia, can stand in their way.' : t.target === 'coast' ? 'They will come in from the sea. Warships, a garrison and men on the shore can meet them.' : 'They mean to strike the town itself. Everything in the bar stands against them.'}</small></div></div>
     ${t.prepared === 'tribute' ? '<p class="rl-note">They have been paid to stay away.</p>' : `${send && `<label class="rl-slider">Send men to meet them <input id="realm-sally" type="range" min="0" max="${cap}" step="5" value="${t.sally}" oninput="this.nextElementSibling.textContent=this.value"><output>${t.sally}</output></label>`}
     <small>Up to ${cap}: the garrison and a quarter of the working hands. They leave their work until the band is met. ${met ? 'Of those struck down in the fight one in three is killed.' : 'If they win, a man falls for every twelve of the enemy; if they lose, a third of them.'}</small>
     ${send}`}
    </article>` : '';
  return `<h3>${ico('defence', 22)}${met ? `${tally(total, 'men')}` : `Defence ${total}`}${t ? ` against ${t.strength}` : ''}${t ? ` at ${esc(targetOf(w, t))}` : ''}</h3>
    <svg class="rl-defence" viewBox="0 0 ${W} ${t ? 52 : 34}" role="img" aria-label="Defence ${total}${t ? `, threat ${t.strength}` : ''}"><rect x="0" y="8" width="${W}" height="22" fill="#e2d6b9" rx="4"/>${segs}${marker}</svg>
    <div class="rl-legend">${legend}</div>
    ${t ? w.constitution ? `<p class="rl-note">${ico('warning', 16)}<button type="button" class="pl-link" data-panel="raid">The alarm: who decides, and what you can do</button></p>` : `<p class="rl-note">${ico('warning', 16)}The scouts’ report waits in the council: muster the militia, bring the country inside, ask a neighbour for men or buy them off.</p>` : ''}
    ${band}
    <div class="rl-cards">
     <article class="rl-card">${ico('military', 30)}<strong>Garrison</strong><small>${r.garrison ? `${tally(r.garrison, 'men')} under arms eat ${Math.ceil(r.garrison / 2)} grain a month and are missed in the fields. Each counts half at the town.` : 'None posted. Each man counts half at the town, eats half a measure of grain a month and leaves the fields.'}</small>
      ${(set => set && `<label class="rl-slider"><input id="realm-garrison" type="range" min="0" max="${MAX_GARRISON}" step="10" value="${r.garrison}" aria-label="Men under arms" oninput="this.nextElementSibling.textContent=this.value"><output>${r.garrison}</output></label>${set}`)(w.constitution ? button(w, { type: 'realm.garrison', size: Math.max(0, r.garrison - 10) || 10 }, 'data-action="realm-garrison"', `${ico('check', 18)}Set garrison`, 'secondary') : `<button class="secondary with-ico" data-action="realm-garrison" ${w.authority.levy ? '' : 'disabled title="Your office cannot raise a garrison."'}>${ico('check', 18)}Set garrison</button>`)}</article>
     <article class="rl-card">${ico('tumultus', 30)}<strong>Tumultus</strong><small>An emergency dilectus without exemptions: defence +60 at the town for 30 days, half the labour idle. Once a year at most.</small>
      ${on(r.tumultusUntil, 'Called out')}${act(w, { type: 'realm.tumultus' }, 'tumultus', 'Declare a tumultus', 'cta')}</article>
     <article class="rl-card">${ico('arms', 30)}<strong>Arms &amp; walls</strong><small>${publicStock(w, 'arms')} arms in store (every 10 add 1, up to 20); armouries make them from iron, timber and leather. Each wall section adds 8.</small>
      ${on(r.reliefUntil, 'Roman cohort')}${on(r.auxiliaUntil, 'Auxiliaries')}${on(r.quartered, 'Army in quarters')}</article>
    </div>
    ${w.constitution ? night(w) : ''}
    <div class="rl-repute"><div><strong>${ico('eye', 18)}How the bands see the town: ${repute}/100</strong><small>${Math.floor(repute * 3 / 5)} bands in a hundred look elsewhere.</small><details><summary>What moves it</summary><small>It rises by 8 for every band driven off (10 in the field) and falls by 8 for every raid that succeeds and by 12 for every tribute paid. Between fights it drifts a step a month towards what the hills can see: ${seen}, from towers, barracks, walls and the garrison.</small></details></div>
     <span class="rl-bar ${repute >= 60 ? 'good' : repute >= 30 ? 'gold' : 'poor'}" role="img" aria-label="${repute} of 100"><i style="width:${repute}%"></i></span></div>
    <details class="rl-threats"><summary>Who may come</summary><div>
     <article>${ico('caravan', 26)}<div><strong>Brigands and pirates</strong><small>Always somewhere on the roads and the sea, 20 to 60 strong, more often when a neighbour resents you. They strike an outlying estate more often than the town, sometimes the villages of your subject people; pirates strike the coast.</small></div></article>
     <article>${ico('peoples', 26)}<div><strong>Peoples on your borders</strong><small>${r.peoples.length ? `${hostile} of ${r.peoples.length} ${hostile === 1 ? 'is' : 'are'} hostile now. Each has a strength and a stance you can change in Border peoples.` : 'None border this town.'}</small></div></article>
     <article>${ico('military', 26)}<div><strong>Armies of Rome’s wars</strong><small>${w.living?.war ? 'Rome is at war: foragers and requisitions follow the armies.' : 'Rome is at peace in this country for now.'} You can ask Rome for a cohort; an army that passes or winters must be lodged and fed.</small></div></article>
    </div></details>`;
}
/** Who is awake while the town sleeps, and until when; and who of those that would stand at the wall is away with the army. */
const night = w => `<h3>${ico('firewatch', 22)}By night</h3><ul class="pl-list">${posts(w).night.map(p => `<li><strong>${esc(p.name)}</strong>: ${tally(p.men, 'men')}${p.until ? `, until ${dayLabel(w, p.until)}` : ''}</li>`).join('')}</ul>${w.activeLevy ? `<p class="rl-note">${tally(n(w.activeLevy), 'men')} who would stand at the wall are with the army, ${n(fromFarms(w))} of them from the farms.</p>` : ''}`;

// ── Peoples ───────────────────────────────────────────────────────────────
function peoples(w, r) {
  if (!r.peoples.length) return `<p class="rl-empty">${ico('peoples', 40)}No independent peoples border this town: its neighbours are Roman or allied communities. Threats come from brigands, pirates and war.</p>`;
  const law = treatyAuthority(w), shown = new Set();
  const hosts = !!w.constitution && recordOf(w).status === 'command-post';
  const cards = r.peoples.map((p, i) => {
    const d = peopleDef(w, i), from = d.from === 'sea' ? 'across the sea' : `beyond ${esc(w.neighbors[d.from].name)}`;
    const acts = PEOPLE_ACTS.map(a => { const c = { type: 'realm.people', people: i, act: a }; return { a, c, v: validateCommand(w, c) }; }).filter(({ a, v }) => !['STANCE', 'SUBJECT', 'SET'].includes(v.code) && (!HAMLET_ACTS.includes(a) || p.stance !== 'hostile') && !(d.subject && ['war', 'alliance', 'demand'].includes(a)));
    for (const { a } of acts) shown.add(a);
    const { open = [], shut = [] } = Object.groupBy(acts, x => x.v.ok ? 'open' : 'shut');
    const named = a => hosts && HOSTS[a] || ACT[a][1], village = d.subject && p.stance !== 'hostile', due = Math.floor(p.strength * DUES[p.dues].grain / 10);
    return `<article class="rl-people ${p.stance}${d.subject ? ' subject' : ''}"><header><span class="rl-shield">${personPortrait('envoy-' + cultureOf(d.name)) || personPortrait('envoy') || ico(d.subject ? 'city' : 'shield', 34)}</span><div><strong>${esc(d.name)}</strong><small>${d.subject ? `${hosts ? 'whose country this is' : 'villages within your territory'}, ${d.from === 'sea' ? 'along the shore' : `on the road to ${esc(w.neighbors[d.from].name)}`}` : from}</small></div><b class="rl-stance">${village ? hosts ? 'Your hosts' : 'Your villages' : STANCE[p.stance]}</b></header>
      <div class="rl-row"><small>${d.subject ? 'Numbers' : 'Strength'}</small>${bar(p.strength, 90, d.subject ? '' : p.strength >= 50 ? 'poor' : p.strength >= 25 ? 'fair' : 'good')}<small>${p.strength}</small></div>
      ${village ? `<div class="rl-row"><small>Temper</small>${bar(p.temper, 100, p.temper >= 60 ? 'good' : p.temper >= 30 ? 'fair' : 'poor')}<small>${p.temper}</small></div>
      <small class="rl-meta">${ico('grain', 14)}${hosts ? `Supplies for the post: ${due} grain a month, by agreement` : `${['Light', 'Customary', 'Heavy'][p.dues]} dues: ${due} grain a month for the ager publicus they hold`}${p.dues === 2 ? '; their temper falls 3 a month' : p.dues === 0 ? '; their temper rises 2 a month' : ''}.${p.temper >= 70 ? ' They send slingers when the town is threatened: defence +5.' : p.temper < 30 ? ' Below 20 they will take to the hills.' : ''}</small>
      ${p.client ? `<small class="rl-meta">${ico('domus', 14)}Guest-friends of your house: a gift of ${tally(p.strength, 'coins')} a year, and their temper will not fall below 30.</small>` : ''}` : ''}
      ${p.stance === 'truce' ? `<small class="rl-meta">Truce for ${Math.max(0, p.truceUntil - w.day)} more days</small>` : ''}${p.trade ? `<small class="rl-meta">${ico('leather', 14)}Trading hides and wool</small>` : ''}
      ${d.note ? `<p class="rl-meta">${esc(d.note)}</p>` : ''}
      <div class="rl-acts">${open.map(({ a, c }) => act(w, c, ACT[a][0], named(a), a === 'war' || a === 'raid' ? 'danger-soft' : 'secondary')).join('')}</div>${shut.length ? `<details class="rl-shut"><summary>Not open to you now (${shut.length})</summary><ul>${[...Map.groupBy(shut, x => x.v.message ?? x.v.code)].map(([why, list]) => `<li><strong>${list.map(x => named(x.a)).join(', ')}</strong>: ${esc(why)}</li>`).join('')}</ul></details>` : ''}</article>`;
  }).join('');
  const villages = r.peoples.some((p, i) => peopleDef(w, i).subject) ? hosts ? `<p class="rl-note">${ico('info', 16)}You hold a post in somebody else’s country. Its people keep their own leaders. They have agreed to feed the camp, and they can change their minds.</p>` : `<p class="rl-note">${ico('info', 16)}Villages inside the territory belong to it. They hold ager publicus and owe the town dues in kind for it, a few days’ labour a year, and obedience to its magistrate’s judgment; their men may be settled in the town as resident foreigners one household at a time. They do not vote.</p>` : '';
  const help = explainer(PEOPLE_ACTS.filter(a => shown.has(a)).map(a => [ACT[a][0], hosts && HOSTS[a] || ACT[a][1], hosts && HOSTS_HELP[a] || ACT_HELP[a]]), 'What each approach does');
  return `${villages}<p class="rl-note">${law ? 'You may make war, peace and alliances.' : `${ico('info', 16)}${w.constitution ? `On war, peace and what another people owes ${esc(settles(w, 'foreign'))}.` : 'War, peace, alliances and tribute belong to the senate. Ask a friend at Rome for its sanction, or answer raids within the year.'}`}</p><div class="rl-peoples">${cards}</div>${help}`;
}

// ── Gods ──────────────────────────────────────────────────────────────────
function gods(w, r) {
  const defs = getBuildings(w), temples = w.map.tiles.filter(t => defs[t.building?.type]?.role === 'temple' && t.building.progress === 100 && !r.dedications.some(d => d.tile === t.id));
  const pick = temples.length ? `<label class="rl-pick">${ico('temple', 20)}Temple to dedicate <select id="realm-temple">${temples.map(t => `<option value="${t.id}">${esc(defs[t.building.type].name)}, ${whereabouts(w.map, t)}</option>`).join('')}</select></label>` : `<p class="rl-note">${ico('info', 16)}Build a temple to dedicate it to a god.</p>`;
  const tiles = GOD_IDS.map(g => {
    const d = r.dedications.find(x => x.god === g), def = godOf(w, g), cmd = { type: 'realm.dedicate', tile: temples[0]?.id ?? 0, god: g }, v = validateCommand(w, cmd);
    return `<article class="rl-god${d ? ' lit' : ''}">${ico(g, 40)}<strong>${esc(def.name)}</strong><small>${esc(def.gift)}</small>
      ${d ? `<b class="rl-badge">Its temple stands ${whereabouts(w.map, w.map.tiles[d.tile])}</b>` : w.constitution && !temples.length ? '' : button(w, cmd, `data-action="realm-dedicate" data-god="${g}"`, 'Dedicate', 'secondary', temples.length && v.code === 'TEMPLE' ? { ok: true } : v)}</article>`;
  }).join('');
  const select = temples.length && !tiles.includes('data-action="realm-dedicate"') ? '' : pick;
  const vow = r.vow ? act(w, { type: 'realm.vow', act: 'fulfil' }, 'vow', `Pay the vow · 300 (due ${soon(r.vow.due - w.day)})`, 'cta') : act(w, { type: 'realm.vow', act: 'make' }, 'vow', 'Vow games for the town’s safety');
  return `${w.constitution ? rites(w) : ''}${greekCity(w) ? `<article class="rl-card rl-wide rl-sacra">${ico('auspices', 30)}<strong>The city’s feasts</strong><small>The city keeps its own gods’ days, and the Roman feasts are none of its business. Each year it sacrifices and holds games for Heracles and for Iolaus (Diodorus 4.24); with all Sicily it keeps the festivals of Demeter and Kore, when the grain ripens and at the sowing (Diodorus 5.4).${w.constitution ? '' : ' The council calls the gathering for the two goddesses from the Petitions tab.'}</small>${feastsAhead(w)}</article>` : sacra(w, r)}<p class="rl-note">${ico('info', 16)}A cult is known by what its people do. Whether the gods are pleased, nobody can tell you.</p>${select}<div class="rl-gods">${tiles}</div>
    <article class="rl-card rl-wide">${ico('vow', 30)}<strong>A public vow</strong><small>${vowOwed(w) || 'In danger the magistrate may vow games and a gift to the gods before the people. The town takes heart; an unpaid vow turns the priests against you after a year.'}</small>${vow}</article>`;
}

// ── Rome ──────────────────────────────────────────────────────────────────
/** Rome as a governed town has it: no stock of influence to spend, but a name, a few friends, and envoys whom the town has to send. */
function romeOfTown(w, r) {
  const ro = r.rome, known = ro.influence >= 60 ? 'Your town is listened to.' : ro.influence >= 35 ? 'They know where your town is.' : 'Hardly anybody has heard of your town.';
  const friends = ro.friends.map((f, i) => `<article class="rl-friend">${faceHTML(`rome-${i}`, f.name)}<div><strong>${personHTML(f.name)}</strong><small>${i ? 'A friend of the house' : 'Your patron'}. ${f.favour >= 60 ? 'He opens your letters first.' : f.favour >= 30 ? 'He would bring you before the senate.' : 'He answers when he remembers.'} ${i ? disc('invented') : ''}</small></div>${act(w, { type: 'realm.rome', act: 'gift', friend: i }, 'coin', 'A gift · 100 from the family')}</article>`).join('');
  const sent = apart(w, () => act(w, { type: 'realm.rome', act: 'envoy', friend: 0 }, 'route', 'Send the envoys to greet the senate'));
  return `<div class="rl-rome"><div><h3>What Rome thinks of the town</h3><p>${known}</p><p class="rl-note">Men and money sent in time, and envoys who are heard, make a town known. Whoever has a friend there is brought in sooner.</p></div></div>
    <h3 class="vnotes-title">Friends at Rome</h3><div class="rl-friends">${friends}</div>
    <h3 class="vnotes-title">Asking the senate</h3><p><span>Settlers, fewer men, grain, money for public works or soldiers: all of it is asked for in the senate, by envoys who carry the town’s letters.</span> <span>Then somebody goes, waits for his day, and is heard, or not.</span></p>
    ${sent}${/ask-instead|data-action/.test(sent) ? '' : '<p class="pl-row"><button type="button" class="secondary" data-panel="government">Who decides</button></p>'}`;
}
function rome(w, r) {
  if (w.constitution) return romeOfTown(w, r);
  const ro = r.rome, best = ro.friends.reduce((b, f, i) => f.favour > ro.friends[b].favour ? i : b, 0), C = 2 * Math.PI * 42;
  const ring = `<svg class="rl-ring" viewBox="0 0 100 100" role="img" aria-label="Influence ${ro.influence}"><circle cx="50" cy="50" r="42" fill="none" stroke="#e2d6b9" stroke-width="10"/><circle cx="50" cy="50" r="42" fill="none" stroke="#c99a45" stroke-width="10" stroke-dasharray="${C * ro.influence / 100} ${C}" transform="rotate(-90 50 50)" stroke-linecap="round"/><text x="50" y="56" text-anchor="middle" font-size="22" font-weight="700" fill="#2b2118">${ro.influence}</text></svg>`;
  const friends = ro.friends.map((f, i) => `<article class="rl-friend">${ico('council', 28)}<div><strong>${personHTML(f.name)}</strong><div class="rl-row">${bar(f.favour, 100, f.favour >= 50 ? 'good' : f.favour >= 30 ? 'fair' : 'poor')}<small>${f.favour}</small></div></div>${act(w, { type: 'realm.rome', act: 'gift', friend: i }, 'coin', 'Gift · 100')}</article>`).join('');
  const provincial = institutionalProfile(w) === 'provincial-city';
  const asks = Object.entries(REQUESTS).filter(([k]) => k !== 'sanction' || (r.peoples.length && !treatyAuthority(w) || r.sanctionUntil > w.day)).map(([k, q]) => `<article class="rl-ask"><strong>${esc(k === 'colonists' && provincial ? 'Invite settlers' : q.label)}</strong><small>${esc(q.text)}</small>${act(w, { type: 'realm.rome', act: k, friend: best }, 'rome', `${q.cost} influence`)}</article>`).join('');
  return `<div class="rl-rome">${ring}<div><h3>Influence at Rome</h3><p class="rl-note">Friends with favour 50 or more, a curia and a temple of Jupiter raise it each month. Requests go through ${esc(ro.friends[best].name)}, your best-placed friend.</p>
    ${act(w, { type: 'realm.rome', act: 'envoy', friend: 0 }, 'route', 'Send envoys to the senate · 60')}</div></div>
    <div class="rl-friends">${friends}</div><h3 class="vnotes-title">Requests</h3><div class="rl-asks">${asks}</div>`;
}

// ── The festal year ───────────────────────────────────────────────────────
/** What is done on each feast of the town's calendar, from the writers who describe it. */
export const FERIA_RITES = Object.freeze({
  'the Kalends of March': 'The old new year. Fresh laurel is hung at the priests’ doors and the council house, Vesta’s fire is lit anew, and the matrons bring gifts to Juno (Ovid, Fasti 3.135–150, 229–258).',
  'the Liberalia': 'Old women crowned with ivy sit through the town with honey cakes and a little hearth, offering for each buyer; boys of age put on the plain toga of a man (Varro, On the Latin Language 6.14; Ovid, Fasti 3.761–788).',
  'the Cerialia': 'The town wears white for Ceres, who gave the grain, and offers her spelt, salt and incense (Ovid, Fasti 4.393–416, 619–620).',
  'the Parilia': 'Shepherds sweep the folds, purify the flocks with sulphur smoke and leap three times through burning straw (Ovid, Fasti 4.721–806).',
  'the Robigalia': 'A procession in white goes out to the grove of Robigus to pray that the rust spare the standing wheat (Ovid, Fasti 4.905–942).',
  'the Vestalia': 'Matrons walk barefoot to Vesta. The mills stand idle, and the asses that turn them are hung with garlands and loaves (Ovid, Fasti 6.311–318, 395–398).',
  'the Vinalia': 'A feast for the ripening vintage. Jupiter’s priest opens the grape harvest with the sacrifice of a lamb, and at Tusculum no new wine may be carried into town before the Vinalia are proclaimed; the market-gardeners keep holiday (Varro, On the Latin Language 6.16, 6.20).',
  'the Consualia': 'The feast of Consus, when the harvest is in. Horses, mules and asses rest from work and are crowned with flowers (Plutarch, Roman Questions 48).',
  'the Meditrinalia': 'The new wine is tasted with the old, as a medicine: “New wine, old wine I drink; of new sickness, old sickness I am cured” (Varro, On the Latin Language 6.21).',
  'the Saturnalia': 'After the sacrifice a public banquet, and the shout of “Io Saturnalia” day and night; slaves dine with their masters (Livy 22.1.19–20; Seneca, Letters 47.14).',
  'the Compitalia': 'Each neighbourhood feasts at its crossroads shrine, slaves with the rest; a woollen doll is hung there for every free person of the house and a ball for every slave (Dionysius of Halicarnassus 4.14; Festus, on pilae).',
  'the Terminalia': 'Neighbours meet at the boundary stone, garland it from either side, and share the sacrifice and the meal (Ovid, Fasti 2.639–684).',
});
/** Who sees to the rites, and when the town last gave games. */
function rites(w) {
  const { office, last } = feasts(w);
  return `<p class="rl-note">${office.person ? `${person(w, office.person)}, ${esc(lower(office.office))}, sees to the rites.` : 'Nobody has charge of the rites.'}${last ? ` ${esc(last.name)} were last given on ${dayLabel(w, last.day)}.` : ''} <button type="button" class="pl-link" data-panel="stage">Forum &amp; games</button></p>`;
}
/** The feasts to come, in order: whether each is kept at public cost, and who pays and presides where it is not the sacred budget and the priest. */
function feastsAhead(w, level = 0) {
  const list = w.constitution ? feasts(w).ahead.map(x => ({ ...x, kept: !!x.payer })) : feriaeAhead(w).map(([day, name, lv]) => ({ day, name: name.replace(/^the /, 'The '), kept: lv <= level }));
  return list.length ? `<ol class="rl-feasts">${list.map(x => `<li class="${x.kept ? 'kept' : w.constitution ? 'home' : 'lapsed'}" data-tip="${esc(FERIA_RITES[x.name.replace(/^The /, 'the ')] ?? '')}"><time>${esc(dayLabel(w, x.day))}</time><span>${esc(x.name)}${x.payer && x.payer !== SACRED ? `<small>${esc(x.scale)}. Paid by ${esc(x.payer.replace(/^The /, 'the '))}${x.president ? `. ${esc(nameOf(w, x.president))} presides` : ''}.</small>` : ''}</span><small>${!x.kept ? w.constitution ? 'at home' : 'not kept' : x.day === w.day ? 'today' : `in ${tally(x.day - w.day, 'days')}`}</small></li>`).join('')}</ol>` : '';
}
function sacra(w, r) {
  const level = SACRA.indexOf(r.sacra), open = SACRA_DAYS - (w.day - termStart(w)), c = civil(w.day, w.startYearBCE);
  const plans = SACRA.map((p, i) => `<article class="rl-level${i === level ? ' lit' : ''}"><strong>${p[0].toUpperCase() + p.slice(1)}</strong><small>${FERIAE.filter(f => f[3] <= i).length} feast days · ${tally(SACRA_COST[i], 'coins')} each${i === 2 ? ' · banquets: people and priests warm to you' : i === 0 ? ' · the priests resent each customary rite let lapse' : ''}</small>${i === level ? '<b class="rl-badge">This year</b>' : act(w, { type: 'realm.sacra', plan: p }, 'temple', 'Lay before the council')}</article>`).join('');
  const drift = c.julian ? 'The calendar is Caesar’s and keeps step with the sun.' : c.ahead > 20 ? `The pontifices at Rome have let the calendar run ${tally(c.ahead, 'days')} ahead of the sun: feasts of the sowing and the harvest fall out of their seasons, and nobody in the colony can mend it.` : c.ahead < -6 ? `The calendar runs ${tally(-c.ahead, 'days')} behind the sun.` : 'The calendar keeps close to the sun this year.';
  return `<article class="rl-card rl-wide rl-sacra">${ico('auspices', 30)}<strong>The festal year</strong>
    <small>Within ${tally(SACRA_DAYS, 'days')} of taking office the magistrates lay before the council which days shall be feasts and which sacrifices the town pays for (lex Ursonensis 64). The comitia never meet on a feast; a rite kept within the last 90 days makes the augurs easier at the vote. ${open >= 0 && w.authority.ritual ? `<b>You have ${open} more days to settle this year’s.</b>` : 'This year’s are settled.'}</small>
    <div class="rl-levels">${plans}</div>${feastsAhead(w, level)}
    <small>${ico('clepsydra', 14)}${drift}${c.added && !c.julian ? ` This year has an intercalary month: ${tally(c.days, 'days')}.` : ''}</small></article>`;
}

// ── The house ─────────────────────────────────────────────────────────────
const TIE = { head: 'Head of the house', wife: 'Wife', widow: 'Widow of the last head', brother: 'Brother', son: 'Son', daughter: 'Daughter' };
/** The family name of a house's head: the second name of a Roman, the only name of a Greek. */
/** What a member of the family is like, and what he or she is best at. */
const KNOWS = Object.freeze({ farming: 'farming', law: 'the law', war: 'soldiering', trade: 'trade', building: 'building', rites: 'the rites', speech: 'speaking' });
const gift = p => { const [skill, value] = Object.entries(p.skills).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]; return `${p.traits.length ? `Said to be ${esc(p.traits.join(' and '))}. ` : ''}${value >= 45 ? `Best at ${KNOWS[skill]}.` : 'Still to find out what he or she is good at.'.replace('he or she', p.sex === 'f' ? 'she' : 'he')}`; };
const gens = name => { const parts = name.replace(/ \([^)]*\)$/, '').split(' '); return parts[1] ?? parts[0]; };
function house(w, r) {
  const h = r.house, byAppointment = appointed(w), next = w.constitution && nextPoll(w), voted = w.constitution ? phaseOf(w).offices.filter(id => ['election', 'meeting'].includes(officeDef(w, id).filledBy)) : [], face = m => w.constitution ? personOf(w, `h${m.id}`) : null, stands = m => face(m) && voted.filter(id => eligible(w, face(m), id)), runner = byAppointment ? null : w.constitution ? next && h.members.find(m => `h${m.id}` === yourCandidate(w, next.office)?.id) : houseRunner(w), purse = familyOf(w), actorName = id => w.society.actors.find(a => a.id === id)?.name ?? id;
  const rivals = w.society.actors.filter(a => a.id !== w.society.player && ['candidate', 'elite'].includes(a.kind) && (!w.constitution || houseOfActor(w, a.id)));
  const latin = civicStatus(w) === 'latin', inOffice = sitsIn(w, w.society.offices.find(o => o.id === w.society.primaryOffice), w.society.player);
  const [head, ...line] = successorOrder(w), heir = line[0];
  const relation = m => m.id === h.head ? 'Head of the house' : TIE[m.tie];
  // In a governed town each of them is somebody whom one also meets, with the same face.
  const portrait = m => w.constitution ? faceHTML(`h${m.id}`, m.name) : personPortrait('kin-' + (ageOf(w,m) < 13 ? 'child' : m.tie)) || ico(m.sex === 'm' ? 'council' : 'people', 36);
  const status = m => {
    if (m.service) return ' · Away on service';
    if (w.constitution) return face(m) && stands(m).length ? m.id === runner?.id ? ` · Stands for ${titleIn(w, next.office)}` : ' · May stand' : '';
    if (byAppointment || m.sex !== 'm' || ageOf(w,m) < MAJORITY) return '';
    if (mayStand(w,m)) return m.id === runner?.id ? ' · Candidate' : ' · May stand';
    return ` · May stand at ${m.served ? SERVED_AGE : OFFICE_AGE}`;
  };
  // The stored ties describe membership, not parent IDs. Show priority for a
  // vacancy now; never draw a parent/child edge inferred from name or age.
  const link = (m,role,title) => `<button class="kin-link ${role}" data-kin="${m.id}">${portrait(m)}<span><small>${title}</small><strong>${esc(m.name)}</strong><span>${m.id===h.head?'':relation(m)+' · '}${tally(ageOf(w,m), 'years')}${status(m)}</span></span></button>`;
  const kin = `<nav class="family-branches" aria-label="Household succession">
    <div class="rl-succession">${link(head,'rl-head','Head of the house')}<span class="kin-arrow" aria-hidden="true"></span>${heir?link(heir,'rl-heir','Next in line'):'<span class="kin-empty">No living heir. If the line ends, a cousin takes the name.</span>'}</div>
    ${line.length?`<div class="rl-succession-order"><strong>Succession today</strong><small>Choose a name to see their duties and family ties.</small>
      <ol>${line.map((m,i)=>`<li><button data-kin="${m.id}"><b>${i+1}</b><span>${esc(m.name)}<small>${relation(m)} · ${ageOf(w,m)}${m.service?' · Away':''}</small></span></button></li>`).join('')}</ol></div>`:''}
  </nav>`;
  const cards = h.members.map(m => {
    const age = ageOf(w, m), cmd = (act, house = '') => ({ type: 'realm.house', act, member: m.id, house });
    const badges = [...(w.constitution ? Object.entries(w.constitution.offices).filter(([, list]) => list.some(x => x.holder === `h${m.id}`)).map(([id]) => titleOf(w, id)) : [!byAppointment && m.id === h.last && inOffice ? 'Holds the magistracy' : '', !byAppointment && mayStand(w,m) ? `Name worth ${tally(standing(h,m), 'votes')}` : '']), m.terms ? m.terms === 1 ? '1 term or honour' : `${m.terms} terms or honours` : '', m.served ? 'Served his campaigns' : '', m.service ? `With the army ${m.service - w.day} more days` : '', m.wed ? `Married into the house of ${esc(actorName(m.wed))}` : ''].filter(Boolean);
    const buttons = [
      ...(w.constitution ? stands(m).filter(id => w.constitution.standing[id] !== `h${m.id}` && !(id === next?.office && m.id === runner?.id)).slice(0, 3).map(id => act(w, { type: 'polity.stand', office: id, person: `h${m.id}` }, 'laurel', `Put forward for ${titleIn(w, id)}`)) : [!byAppointment && mayStand(w,m) ? (h.candidate === m.id ? '<b class="rl-badge">Named to stand</b>' : act(w, cmd('stand'), 'laurel', 'Name him to stand')) : '']),
      m.sex === 'm' && age >= MAJORITY && age < OFFICE_AGE && !m.served && !m.service ? act(w, cmd('serve'), 'military', `Send to the army · ${SERVICE_COST}`) : '',
      ...(!m.wed && ['son', 'daughter', 'brother'].includes(m.tie) && age >= (m.sex === 'f' ? BRIDE_AGE : MAJORITY) ? [`<details class="rl-wed"><summary class="secondary">${ico('vow', 16)}Arrange a marriage${m.sex === 'f' ? ` · dowry ${DOWRY}` : ''}</summary>${rivals.map(a => act(w, cmd('wed', a.id), 'vow', `House of ${gens(a.name)}`)).join('') || '<p class="pl-why">The other leading houses of this town are not on record.</p>'}</details>`] : [])].filter(Boolean);
    const isHead = m.id === h.head;
    const isHeir = heir && heir.id === m.id;
    return `<article id="kin-${m.id}" tabindex="-1" class="rl-kin${isHead ? ' head' : ''}${isHeir && !isHead ? ' heir' : ''}${m.id === runner?.id ? ' lit' : ''}"><header>${portrait(m)}<div><strong>${esc(m.name)}</strong><small>${relation(m)} · ${age < 1 ? 'an infant' : `${tally(age, 'years')}`}${status(m)}</small></div>${isHead || isHeir ? `<span class="rl-head-mark">${isHead?'Head':'Heir'}</span>` : ''}</header>
      ${badges.length ? `<p class="rl-meta">${badges.join(' · ')}</p>` : ''}${face(m) && age >= 13 ? `<p class="rl-meta">${gift(face(m))}</p>` : ''}<div class="rl-acts">${buttons.join('')}</div></article>`;
  }).join('');
  const g = w.constitution, bonds = g ? [g.guardian && personOf(w, g.guardian) ? `${esc(personOf(w, g.guardian).name)} is guardian to the house.` : '', ...g.tokens.map(t => `Guest-friends at ${esc(t.town)}, since ${dayLabel(w, t.since)}.`), ...w.people.filter(p => p.roles.includes('married')).map(p => `${esc(p.name)} is married into the house of ${gens(w.people.find(x => x.household === p.household && x !== p)?.name ?? '')}, and speaks for you there.`)].filter(Boolean) : [];
  const allies = h.alliances.map(x => `<b class="rl-badge">${ico('vow', 14)}House of ${esc(actorName(x.actor))}: ${Math.ceil((x.until - w.day) / 360)} more years</b>`).join('');
  const again = runner && runner.id === h.last && inOffice;
  return `${kin}<div class="rl-house-head">
    <article class="rl-card">${ico('domus', 30)}<strong>The house</strong><small>${greekCity(w) ? 'Citizens of their own city, which keeps its laws and council under Rome’s governor and pays him a tenth of its harvest.' : h.citizenship === 'roman' ? (latin ? 'Roman citizens among Latins: your house has held the magistracy, and with it won the citizenship of Rome.' : 'Roman citizens.') : `Latins, like the colony.${yearOf(w) <= PER_MAGISTRATUM ? ' A term of office completed makes the house Roman citizens.' : ` Rome does not yet give its citizenship for a magistracy held here (it will from about ${PER_MAGISTRATUM} BCE).`}`}</small><b class="rl-badge">${ico('domus', 14)}Your purse ${n(purse?.wealth ?? 0)}</b></article>
    ${w.constitution ? next ? `<article class="rl-card">${ico('laurel', 30)}<strong>${runner ? `${esc(runner.name)} will stand` : 'Nobody of the house stands'}</strong><small>The next vote is for ${esc(titleIn(w, next.office))}, on ${dayLabel(w, next.day)}. ${runner ? `He is ${standingWord(face(runner).standing)} in the town.` : 'Put a man forward below, if one may stand.'}</small><button class="secondary" data-panel="government">Who decides</button></article>` : `<article class="rl-card">${ico('laurel', 30)}<strong>No vote is due</strong><small>Offices here are filled by appointment.</small><button class="secondary" data-panel="government">Who decides</button></article>` : byAppointment ? `<article class="rl-card">${ico('laurel',30)}<strong>Appointment at Tarraco</strong><small>The commander reviews the prefect each year. Succession passes the household to its heir, not the prefecture.</small></article>` : `<article class="rl-card">${ico('laurel', 30)}<strong>${runner ? `${esc(runner.name)} will stand` : 'No man of the house can stand'}</strong><small>${runner ? `${again ? 'He seeks to follow himself: the voters give him none of the margin a sitting house enjoys (25 votes). Put forward a kinsman and the house keeps it. ' : inOffice ? 'A kinsman of the sitting magistrate: the house keeps its margin of 25 votes. ' : ''}While any man of your house holds the magistracy, you direct the town.` : `A man stands at ${OFFICE_AGE}, or from 20 once he has served ${SERVICE_YEARS} campaigns (Tabula Heracleensis 89–94). Until one can, another house will hold the office; you keep your land, your clients and your purse.`}</small>
      ${h.candidate === -1 ? '<b class="rl-badge">The house chooses its best man</b>' : act(w, { type: 'realm.house', act: 'stand', member: -1, house: '' }, 'laurel', 'Let the house choose')}</article>`}
    <article class="rl-card">${ico('vow', 30)}<strong>Marriages and heirs</strong><small>A daughter given with a dowry of ${DOWRY}, or a bride brought home with ${DOWRY / 2}, allies you to another leading house: the alliance lasts ${tally(ALLIANCE_YEARS, 'years')}${w.constitution ? ', its head speaks for your man, and it puts nobody up against him' : ''}. A house with fewer than two grown men may adopt one.</small>${allies}${act(w, { type: 'realm.house', act: 'adopt', member: -1, house: '' }, 'people', `Adopt a grown kinsman · ${ADOPTION}`)}</article>
    ${bonds.length ? `<article class="rl-card">${ico('domus', 30)}<strong>Ties of the house</strong>${bonds.map(x => `<small>${x}</small>`).join('')}</article>` : ''}
    </div><div class="rl-kindred">${cards}</div>
    ${councilHouses(w, disc('partly', `<p>${greekCity(w) ? 'Apollodorus Pyragrus is the leading man of Agyrium whom Cicero names (Verrines 2.3.67–74). His family is invented, with names the Verrines give to other Sicilians; succession and marriage follow the game’s Roman rules.</p><p>' : ''}The family is fictional. In this game the eldest grown son has priority, then other grown sons, grown brothers, the surviving wife and finally the eldest remaining relative. This is a household rule, not a reconstruction of Roman inheritance law. The town’s leading families are attested where the sources name them: the Sestii at Cosa (amphora stamps), Marcus Sextilius at Fregellae (Livy 27.10.3), the Granii and Vestorius at Puteoli (Plutarch, <i>Sulla</i> 37; Cicero, <i>Att.</i> 4.6), Marcus Cluvius there too (Cicero, <i>Fam.</i> 13.56), the Barbii and Caesernii at Aquileia, the Laenii at Brundisium (Cicero, <i>Pro Plancio</i> 97), the Babbii at Corinth. At Ostia the Lucilii and Cartilii are known from the first century BCE (CIL XIV 375), and their names are lent to the early colony. The rest are invented with names of their region. Priesthoods filled for life and by co-optation follow the charter of Urso (chapters 66–68); how often houses died out, K. Hopkins, <i>Death and Renewal</i> (1983).</p>`))}`;
}

// The council's leading houses: land, clients, priesthood, patron at Rome, trade; who stands and who waits.
// Each house seals with a signet device: its trade's where one fits, otherwise one of its own.
const SEAL = { grain: 'wheat', amphorae: 'amphorae', fish: 'dolphin', oil: 'wreath' }, SEALS = ['bull', 'eagle', 'horse', 'bee', 'star'];
const SEAT = { colonist: 'colonists', native: 'of the old people', freedman: 'freedmen' };
// Why a house follows the one it does, in a word or two.
const nearTo = (h, c) => [h.patron === c.patron && `both clients of the ${h.patron.replace(/us$/, 'i')}`, h.trade === c.trade && 'the same trade', h.origin === c.origin && 'the same stock'].filter(Boolean).slice(0, 2).join(', ') || 'the stronger house';
/** Under a constitution: what the head of a house feels for yours, what binds him, and the loan that would. */
function towards(w, h) {
  if (h.actor === w.society.player) return '—';
  const p = personOf(w, `r${h.id}`), mine = housesOf(w).find(x => x.actor === w.society.player), bound = h.backs === mine.id && w.day < h.bound, wed = w.settlement.realm.house.alliances.find(x => x.actor === h.actor && x.until > w.day);
  return `${upper(feeling(tie(p, HOUSE)))}<small>${wed ? `joined by marriage until ${yearLabel(w, wed.until)}` : bound ? `bound until ${yearLabel(w, h.bound)}` : ''}</small>${h.actor || bound ? '' : act(w, { type: 'realm.house', act: 'bind', member: -1, house: String(h.id) }, 'coin', `Lend ${TIE_PRICE}`)}`;
}
function councilHouses(w, basis) {
  const byAppointment = appointed(w);
  const list = housesOf(w), me = w.society.player, purse = familyOf(w), consuls = w.historyMode !== 'counterfactual' ? FASTI[w.startYearBCE - Math.floor(w.day / 360)] ?? [] : [];
  // The player's house is listed under its living head, as the page above names him, not under the man who founded it.
  const own = w.settlement?.realm?.house, ownHead = own?.members?.find(m => m.id === own.head)?.name;
  const rows = [...list].sort((a, b) => (b.actor === me) - (a.actor === me) || !!b.actor - !!a.actor || b.land - a.land || a.id - b.id).map(h => {
    const age = h.actor === me ? '' : `${tally(Math.floor((w.day - h.born) / 360), 'years')}${h.heir >= 0 ? ', an heir' : ', no heir'}`;
    const consul = consuls.some(c => c.split(' ').includes(h.patron));
    const patron = followed(w, h), name = h.actor === me && ownHead ? ownHead : h.name;
    return `<tr class="${h.actor === me ? 'mine' : ''}"><td><div class="rl-house-cell">${w.constitution ? faceHTML(h.actor === me ? `h${own.head}` : `r${h.id}`, name, 'small') : personPortrait('house-' + (h.id % 6))}<img class="rl-seal" src="${CITY_MEDIA['seal-' + (SEAL[h.trade] ?? SEALS[h.id % SEALS.length])]}" alt="" width="34" height="34"><span class="rl-house-name">${esc(name)}<small>${h.actor === me ? 'Your house' : h.actor && !byAppointment && !w.constitution ? 'Stands for office' : 'In the council'}${age ? ` · ${age}` : ''}</small></span></div></td><td class="num">${n(h.land)}</td><td class="num">${n(h.clients)}</td><td>${h.priest ? (h.priest === 'augur' ? 'Augur' : 'Pontifex') : '—'}</td><td>${w.constitution && h.actor === me ? esc(w.settlement.realm.rome.friends[0].name) : `The ${esc(h.patron.replace(/us$/, 'i'))}`}${consul ? '<small>consul this year</small>' : ''}</td><td>${esc(TRADE_NAMES[h.trade])}<small>${greekCity(w) ? 'citizens' : SEAT[h.origin]}${h.risen ? `, risen ${yearLabel(w, h.risen)}` : ''}</small></td><td>${w.constitution ? towards(w, h) : h.actor ? byAppointment ? '—' : `<b>${followerVotes(w, h)}</b><small>votes from its followers</small>` : `${patron.actor === me ? 'Your house' : esc(patron.name)}<small>${w.day < h.bound ? `bound until ${yearLabel(w, h.bound)}` : nearTo(h, patron)}</small>${patron.actor === me && w.day < h.bound ? '' : act(w, { type: 'realm.house', act: 'bind', member: -1, house: String(h.id) }, 'coin', `Lend ${TIE_PRICE}`)}`}</td></tr>`;
  }).join('');
  return `<h3 class="vnotes-title">The leading houses ${basis}</h3><div class="table-scroll"><table class="rl-houses"><thead><tr><th>House</th><th class="num">Iugera</th><th class="num">Clients</th><th>Priesthood</th><th>Patron at Rome</th><th>Lives by</th><th>${w.constitution ? 'Towards your house' : 'Follows'}</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="small">${w.constitution ? 'The head of each house sits in the council and talks to his friends before a vote. A house joined to yours by marriage puts nobody up against your man.' : byAppointment ? 'The commander appoints the prefect. The other households retain their private ties.' : `Land and clients bring votes at the poll, a priesthood more, a patron who is consul this year more still. A house that does not stand brings its clients to the poll for the house it follows: the one nearest it by patron, trade and stock, and among those the stronger.`} A loan of ${tally(TIE_PRICE, 'coins')} from your purse binds it to yours for ${tally(TIE_YEARS, 'years')}${w.constitution ? ': its head speaks for your man' : ''}.</p>
    <div class="rl-acts">${act(w, { type: 'realm.house', act: 'buy', member: -1, house: '' }, 'estate', `Buy ${LAND_LOT} iugera · ${LAND_PRICE}`)}<span class="small">Your purse: ${n(purse?.wealth ?? 0)}</span></div>`;
}
const TRADE_NAMES = { grain: 'Grain', wine: 'Wine', oil: 'Oil', wool: 'Wool and flocks', cloth: 'Cloth', amphorae: 'Amphorae and pottery', fish: 'Fishing', salt: 'Salt pans', iron: 'Iron' };
const yearLabel = (w, day) => eraYear(civilYear(civil(day, w.startYearBCE)));

// ── The register ──────────────────────────────────────────────────────────
export const STATUS = { roman: 'Roman citizens', latin: 'Latin right', local: 'Citizens of the town', peregrine: 'Resident foreigners (incolae)', none: 'Enslaved' };
/** The register of statuses, shown in the Civic registers (People). */
/** The territory's subject villages, as extra rows of the household register. */
export const subjectVillages = (w, r) => r.peoples.map((p, i) => ({ p, d: peopleDef(w, i) })).filter(x => x.d.subject).map(x => `<tr class="outside"><td>${esc(x.d.name)}</td><td colspan="5">Villagers of the territory · strength ${x.p.strength}</td></tr>`).join('');
export function census(w, r) {
  const latin = civicStatus(w) === 'latin', groups = w.society.groups.filter(g => g.count > 0), total = groups.reduce((k, g) => k + g.count, 0), g = incolae(w), leave = enrolLeave(w);
  const voters = groups.filter(x => populationRights(w, x)?.ballot).reduce((k, x) => k + x.count, 0);
  OTHERS = new Map(); const enrol = [10, 20, 40].map(count => act(w, { type: 'realm.enrol', count }, 'people', `Enrol ${tally(count, 'households')} · ${tally(count * ENROL_FEE, 'coins')}`)).join('');
  // A Sicilian city is no colony: its people are citizens of their own town and foreigners at Rome, and Rome's senate enrols nobody there.
  if (institutionalProfile(w) === 'provincial-city') return `<article class="rl-card rl-wide">${ico('rome', 30)}<strong>A tithe-paying city of Sicily</strong>
     <small>Its people are citizens of their own city, under their own laws, council and courts; at Rome they are foreigners. The city owes a tenth of its grain each year under the law of Hiero, which Rome kept when it took the island (Cicero, Against Verres 2.3.12–15).</small>
     <b class="rl-badge">${n(voters)} of ${tally(n(total), 'households')} vote</b></article>`;
  return `<article class="rl-card rl-wide">${ico('rome', 30)}<strong>${r.municipium ? 'A municipium of Roman citizens' : latin ? 'A colony of Latin right' : 'A colony of Roman citizens'}</strong>
     <small>${r.municipium ? 'By the Julian law every Latin of the town is a Roman citizen.' : latin ? 'Its colonists gave up the Roman citizenship for land and Latin right: they may marry and trade with Romans, and they vote in the town’s own comitia. Those who hold its magistracy become Roman citizens once Rome allows it.' : 'Its colonists are citizens of Rome, enrolled in a Roman tribe. No town can make a Roman: the Latins who gave in their names for Puteoli, Salernum and Buxentum were told by the senate in 195 that they were not citizens (Livy 34.42).'}</small>
     <b class="rl-badge">${n(voters)} of ${tally(n(total), 'households')} vote</b></article>
    ${g ? `<article class="rl-card rl-wide">${ico('people', 30)}<strong>Enrol resident foreigners</strong>
     <small>${g.count === 1 ? 'The members of one free household live' : `${n(g.count)} free households live`} in the town without its citizenship: they pay, they labour on its works, and they do not vote. Written into the register they become ${latin ? 'colonists of Latin right' : 'Roman citizens of the colony'}: the vote of the people weighs more, the dilectus gains men (defence +1 for every 20, to 10), and the old colonists resent sharing. Only the senate can allow it: ${leave} influence each time. Cosa had to ask in 197 before it could enrol a thousand (Livy 33.24).</small>
     ${othersBusiness(w)}<div class="rl-acts">${enrol}</div>${r.enrolled ? `<b class="rl-badge">${n(r.enrolled)} enrolled so far</b>` : ''}</article>` : ''}`;
}
