// Your own land on one page, in the order in which a farmer thinks of it: what stands in the fields, what is done with it,
// what lies in the cellar, who runs a shop with your money, and what is pledged. And the towns next door: who speaks for
// them, what they want, and what you have promised.
import { tally } from './number-words.js';
import { ahead } from './civil-calendar.js';
import { counted, upper } from './kernel.js';
import { escapeHTML as e, familyOf, number as n } from './view.js';
import { ico } from './icons.js';
import { date, fold, none, order, person, section } from './polity-ui-kit.js';
import { HOUSE, YEAR, nameOf, personOf, recordOf } from './polity/state.js';
import { feeling, tie } from './polity/people.js';
import { PLANS, bearing, fieldName, harvestDay } from './polity/fields.js';
import { BEARS, DATES, EWES, FLOCK, LOANS, PLOT, PRESS, SHOP, TRADES, USES, balance, keepers, lenders, shopName, tradeName } from './polity/estate.js';
import { SHOPS, chances } from './polity/shops.js';
import { NEEDS, costOf, knows } from './polity/neighbours.js';
import { chargeCard } from './charges-ui.js';
import { trouble, whoComes } from './shops-ui.js';

const soilWord = v => v >= 108 ? 'strong soil' : v >= 92 ? 'good soil' : v >= 78 ? 'thin soil' : 'tired soil', wetWord = v => v >= 75 ? 'drains well' : v >= 45 ? 'wet in spring' : 'stands in water', slopeWord = v => v >= 30 ? 'steep ground' : v >= 14 ? 'sloping ground' : 'level ground';
const TENURE = Object.freeze({ yours: 'yours', farms: 'citizen farms', tenants: 'tenants', estate: 'a large owner’s' });
/** One field, in words: its ground, last year, and, if it is yours, what is written for it. */
export function fieldLine(w, d, f, i, { own = f.tenure === 'yours', place = false } = {}) {
  const last = f.last, bears = f.planted !== null && BEARS[f.plan] ? f.planted + BEARS[f.plan] * YEAR : null;
  return `<li><strong>${e(upper(fieldName(f)))}</strong>${place ? ` · <span>${e(d.name)}</span>` : `, ${TENURE[f.tenure]}`}: <span>${soilWord(f.soil)}, ${wetWord(f.drain)}, ${slopeWord(f.slope)}.</span>${bears ? bears > w.day ? ` ${upper(f.plan)}, bearing from ${date(w, bears)}.` : ` ${upper(f.plan)}, bearing.` : ''}${last ? ` <span>Last harvest ${last.yield} in the hundred.</span> ${e(last.why)}${own && last.plan !== 'careful' ? last.kept ? ' Your instructions were followed.' : ' Your instructions were not followed.' : ''}` : place ? ` <span>It would bear about ${bearing(w, f).yield} in the hundred of an ordinary field this year.</span>` : ''}${own ? `<details><summary>Instructions: ${e(PLANS[f.plan].name.toLowerCase())}</summary><div class="pl-choices">${Object.entries(PLANS).filter(([k]) => k !== f.plan).map(([k, p]) => order(w, { type: 'polity.field', district: d.id, field: i, plan: k }, e(p.name), { hint: `${e(p.text)}${p.coins ? ` ${tally(p.coins, 'coins')} from your family.` : ''}` })).join('')}</div></details>` : ''}</li>`;
}
/** The farmer's year for your own land, from today onwards. */
function season(w) {
  const day = w.day % YEAR, est = w.constitution.estate, planted = tree => w.country.some(d => d.fields.some(f => f.tenure === 'yours' && f.planted !== null && f.plan === tree));
  const list = [[harvestDay(w), 'Your corn is reaped', true], [255, 'Sowing. What you have written is done now, or not', true], [DATES.shear, 'Shearing', est.ewes > 0], [DATES.cellar, 'Wine and oil are sold', est.store.wine + est.store.oil > 0], [DATES.pasture, 'The winter pasture is let', est.uses.flock === 'let'], [DATES.vintage, 'The vintage', planted('vines')], [DATES.olives, 'The olives', planted('olives')], [DATES.dear, 'The barn is opened', est.store.grain > 0]];
  return list.filter(([, , on]) => on).map(([at, text]) => [(at - day + YEAR) % YEAR || YEAR, text]).sort((a, b) => a[0] - b[0]);
}
/** The holdings of yours that stand in the land register and on the map of the countryside, with their soil, their barn and whoever works them. */
function farms(w) {
  const mine = familyOf(w).id, list = w.society.tenures.filter(t => t.owner === mine), name = id => w.society.groups.find(g => g.id === id)?.name ?? 'somebody'; if (!list.length) return '';
  return section('Your farms on the map', `<ul class="pl-list">${list.map(t => { const x = w.estates.find(y => y.id === t.estate); return `<li><strong>${e(x.name ?? `Farm ${x.id + 1}`)}</strong>: ${n(x.area)} iugera, soil ${x.soil} of 100, ${n(x.grain)} measures in its barn. ${t.tenant ? `Let to ${e(name(t.tenant))} for ${tally(t.rent, 'coins')} every thirty days${t.arrears ? `; ${n(t.arrears)} owed` : ''}.` : 'Worked by your own people.'}</li>`; }).join('')}</ul><div class="pl-row"><button type="button" class="secondary" data-view-level="hinterland">See them in the countryside</button><button type="button" class="secondary" data-panel="tenants">Land and tenants</button></div>`);
}
const act = (w, what, label, { person: who = '', name = 'use', hint = '', kind } = {}) => order(w, { type: 'polity.estate', act: name, what, person: who }, label, { hint, ...(kind ? { kind } : {}) });
/** What your people keep with your money, and what one of them could begin today: on a plot of its own, where houses go without, or in the front room of a house. */
function family(w, est, can) {
  const mine = est.shops.map(s => { const p = personOf(w, s.person); return p ? `<li>${person(w, p.id)}<small>${shopName(w, s)}, worth ${n(s.worth)} · ${feeling(tie(p, HOUSE))}</small>${s.tile === null ? '' : trouble(w, s.tile)}${act(w, 'rent', `Collect ${tally(n(s.due), 'coins')}`, { name: 'collect', person: p.id })}</li>` : ''; }).join('');
  if (!can.length) return `${mine ? `<ul class="pl-people">${mine}</ul>` : none('None.')}<p class="fine-print">Only freed people who think well of you will do it.</p>`;
  const who = can.slice(0, 3), row = (what, kind) => `<div class="pl-row">${who.map(p => act(w, what, e(p.name), { name: 'shop', person: p.id, kind, hint: e(feeling(tie(p, HOUSE))) })).join('')}</div>`, wanting = est.shops.length > 3 ? [] : chances(w);
  return `${mine ? `<ul class="pl-people">${mine}</ul>` : none('None.')}
    ${wanting.length ? `<details open><summary>What the town goes without</summary>${wanting.map(x => `<p><strong>${upper(SHOPS[x.type].a)}</strong> · ${tally(n(x.coins), 'coins')}. ${whoComes(x)} <button type="button" class="pl-link" data-tile="${x.tile}">See the plot</button></p>${row(PLOT + x.type, 'secondary')}`).join('')}</details>` : ''}
    <details><summary>A front room of a house · ${tally(SHOP, 'coins')}</summary>${Object.keys(TRADES).map(k => `<p><strong>${upper(tradeName(w, k))}</strong></p>${row(k)}`).join('')}</details>`;
}
export function estatePanel(w) {
  const est = w.constitution.estate, b = balance(w, familyOf(w)), fields = w.country.flatMap(d => d.fields.map((f, i) => ({ d, f, i }))).filter(x => x.f.tenure === 'yours'), can = keepers(w), lend = lenders(w), next = season(w), held = w.desk.mandates.find(m => m.scope.includes('estate'));
  const has = { grain: fields.some(x => x.f.planted === null), vines: fields.some(x => x.f.plan === 'vines' && x.f.planted !== null), olives: fields.some(x => x.f.plan === 'olives' && x.f.planted !== null), flock: true };
  return `<div class="pl two"><p class="pl-lead">${recordOf(w).status === 'command-post' ? `${counted(b.fields, 'field is', 'fields are')} worked for you while you hold the post, by leave of the people whose country it is.` : `${tally(b.fields, 'fields')} of your own.`} ${held ? `${e(nameOf(w, held.to))} runs ${b.fields === 1 ? 'it' : 'them'} on your instructions.` : `Nobody has your instructions for ${b.fields === 1 ? 'it' : 'them'}, and a farm without a master’s eye loses a little every year.`}</p>${chargeCard(w, 'estate')}
    ${section('Your fields', fields.length ? `<ul class="pl-list">${fields.map(({ d, f, i }) => fieldLine(w, d, f, i, { place: true })).join('')}</ul>` : none('You have no field left.'), 'Instructions are carried out at the autumn sowing. Walk a field in the countryside to see for yourself.')}
    ${farms(w)}
    ${section('What is done with the crop', Object.entries(USES).filter(([k]) => has[k]).map(([k, u]) => `<div class="pl-use"><strong>${u.name}</strong><div class="pl-choices">${Object.entries(u.list).map(([id, [label, text]]) => act(w, `${k}:${id}`, `${est.uses[k] === id ? '✓ ' : ''}${e(label)}`, { hint: e(text) })).join('')}</div></div>`).join('') + `<div class="pl-row">${est.press ? '' : act(w, 'press', `Buy a press and vats · ${tally(PRESS, 'coins')}`, { name: 'press' })}${est.ewes ? `<p>${est.ewes} ewes.</p>` : act(w, 'ewes', `Buy ${EWES} ewes · ${tally(FLOCK, 'coins')}`, { name: 'ewes' })}</div>`, 'The bargains are those of Cato’s farming manual (144–150).')}
    ${section('In barn and cellar', est.store.grain + est.store.wine + est.store.oil ? `<p>${[est.store.grain && `${n(est.store.grain)} measures of grain`, est.store.wine && `${tally(n(est.store.wine), 'jars')} of wine`, est.store.oil && `${tally(n(est.store.oil), 'jars')} of oil`].filter(Boolean).join(', ')}, worth about ${tally(n(b.stored), 'coins')} today.</p>` : none('Nothing. What you sold is eaten by others.'))}
    ${section('What comes next', `<ul class="pl-list">${next.slice(0, 5).map(([d, t]) => `<li>${e(t)} <small>${d === YEAR ? 'today' : ahead(d)}</small></li>`).join('')}</ul><button type="button" class="secondary" data-panel="almanac">${ico('spring', 18)}The whole farmer’s year</button>`)}
    ${section('The family’s money', `<table class="pl-table"><tbody><tr><th>In the strong-box</th><td>${n(b.cash)}</td></tr>${b.shops ? `<tr><td>Due from the shops</td><td>+${n(b.shops)}</td></tr>` : ''}${b.stored ? `<tr><td>In barn and cellar</td><td>+${n(b.stored)}</td></tr>` : ''}${b.loans ? `<tr><td>Lent to you on ${b.pledged === 1 ? 'a field' : `${b.pledged} fields`}</td><td>−${n(b.loans)}</td></tr>` : ''}${b.debt ? `<tr><td>Owed besides</td><td>−${n(b.debt)}</td></tr>` : ''}${b.sureties ? `<tr><td>You stand surety for others</td><td>${b.sureties}</td></tr>` : ''}</tbody></table>
      ${est.loans.length ? `<ul class="pl-list">${est.loans.map(l => `<li>${tally(n(l.coins), 'coins')} from ${person(w, l.person)}, due ${date(w, l.due)}, on ${e(fieldName(w.country[l.district].fields[l.field]))} in ${e(w.country[l.district].name)}.</li>`).join('')}</ul>` : ''}
      <details><summary>Borrow on a field</summary>${lend.length ? `<div class="pl-row">${lend.slice(0, 3).flatMap(p => LOANS.map(c => act(w, String(c), `${c} from ${e(p.name)}`, { name: 'borrow', person: p.id }))).join('')}</div><p class="fine-print">For two years at twelve in the hundred. If you cannot pay on the day, the field is his.</p>` : none('Nobody will lend to you.')}</details>
      ${est.book.length ? `<details><summary>Lately</summary><ul class="pl-list">${est.book.slice().reverse().map(x => `<li>${e(x.text)}${x.coins ? `: ${x.coins > 0 ? '+' : '−'}${n(Math.abs(x.coins))}` : ''} <small>${date(w, x.day)}</small></li>`).join('')}</ul></details>` : ''}`)}
    ${fold('Shops run by your freed people', family(w, est, can), 'A third of what a shop makes is yours. The rest makes a free person of substance.', can.length > 0)}
    </div>`;
}
/** The towns next door as people: who speaks for each, who would like to, what they want, and what stands between you. */
export function leadersBlock(w, i) {
  const l = w.constitution?.leaders[i]; if (!l) return ''; const town = w.neighbors[i].name, ask = (act_, label, hint = '') => order(w, { type: 'polity.neighbour', neighbor: i, act: act_ }, label, { hint });
  if (!knows(w, i)) return `<div class="pl-leader"><p>You do not know who speaks for them this year.</p>${ask('learn', 'Find out')}</div>`;
  const grip = l.hold >= 65 ? 'firmly in his seat' : l.hold >= 40 ? 'not safe in his seat' : 'about to lose it';
  return `<div class="pl-leader"><p><strong>${e(l.leader)}</strong> speaks for them, said to be ${e(l.nature)} and ${grip}. ${l.friend ? 'He is well disposed to you.' : 'He makes his name by being against you.'} ${e(l.rival)} wants his place.</p><p>They want ${e(NEEDS[l.need].name)}. ${e(NEEDS[l.need].text)}${l.owed ? ` <strong>You have promised it by ${date(w, l.owed.due)}.</strong>` : ''}</p>
    <div class="pl-row">${l.owed ? ask('deliver', `Keep your word · ${tally(n(costOf(w, i)), 'coins')}`) : ask('promise', 'Promise it', `It would cost your family ${tally(n(costOf(w, i)), 'coins')}`)}${ask('back', `Help ${e(l.leader)} · 30 coins`)}${ask('oppose', `Help ${e(l.rival)} · 30 coins`)}</div>${l.kept + l.broken ? `<small>Promises kept at ${e(town)}: ${l.kept}. Broken: ${l.broken}.</small>` : ''}</div>`;
}
