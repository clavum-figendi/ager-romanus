// Neighbours, animals and obligations (settlement-v4) for Trade, Neighbours & supply; the news of the roads and the
// town watch's standing orders for Council, Defence.
import { tally } from './number-words.js';
import { shut } from './ask-instead.js';
import { ahead } from './civil-calendar.js';
import {watchPanel} from './civic-ui.js';
import {responseStrength} from './settlement-world.js';
import { menAgainst } from './battle.js';
import { ico } from './icons.js';
import { defenceOf, difficultyOf, strictInformation, LIVESTOCK_CAPS, MULE_PRICE, MAX_MULES, PESTILENCES } from './settlement-world.js';

import { escapeHTML as esc, supplyBar as bar } from './view.js';
import { townOf } from './towns.js';
import { warName } from './polity/voice.js';
import { EMPORIA } from './realm.js';
import { institutionalProfile } from './republican-governance.js';
const KIND = { brigands: 'Brigands', pirates: 'Pirates', foragers: 'Enemy foragers', raiders: 'A war band' };
const word = v => v < 20 ? 'none' : v < 40 ? 'slight' : v < 60 ? 'some' : v < 80 ? 'strong' : 'intense';

/**
 * What travellers and traders are saying today, read from the state of the world: raiders on a road, a neighbour's mood,
 * the peoples beyond, Rome's wars and the ports they have shut. News comes by the roads and the harbour the town keeps open.
 */
function newsOfTheRoads(w){
 const world=w.settlement?.world,realm=w.settlement?.realm;if(!world)return '';
 const year=w.startYearBCE-Math.floor(w.day/360),lines=[],say=(icon,text)=>lines.push(`<li>${ico(icon,18)}<span>${esc(text)}</span></li>`),open=i=>w.routes.some(r=>r.from===i&&r.open&&r.closedUntil<=w.day);
 for(const t of world.threats)say('tower',`${t.from==='sea'?'Fishermen report':`Carters from ${w.neighbors[t.from].name} report`} ${t.kind==='pirates'?'pirate ships':t.kind==='raiders'?'a war band':t.kind==='brigands'?'an armed band':'enemy foragers'}, some ${t.strength} strong, perhaps ${tally(Math.max(0,t.arrives-w.day), 'days')} off.`);
 if(!world.threats.length)say('road','The roads are quiet: no band is reported within a month’s march.');
 for(const r of world.relations){const name=w.neighbors[r.neighbor].name;
  if(!open(r.neighbor))say('road',`No one has come in from ${name} lately; the road there is closed or unsafe.`);
  else if(r.resentment>=50)say('warning',`At ${name} they speak ill of this town. Brigands find shelter where a town is resented.`);
  else if(r.trust>=60)say('council',`${name} counts this town a friend, and would send men if raiders came.`);}
 for(const [i,p] of (realm?.peoples??[]).entries()){const d=townOf(w.options.scenario)?.peoples?.[i];if(d&&p.stance==='hostile')say('peoples',`The ${d.name} are hostile, and traders put their strength at about ${Math.round(p.strength/5)*5}.`);}
 if(w.living?.war)say('military',w.constitution?`Rome is at war: ${warName(w)}. Armies take what they need, and those who live off the land follow them.`:`Rome is at war (${w.living.war}). Armies requisition and their foragers follow.`);
 // A port shut for a war is this year's news; one shut for a generation lies ruined, and its own card says so.
 const shut=EMPORIA.filter(x=>x.closed.some(([from,to])=>year<=from&&year>=to&&from-to<=10)).map(x=>x.name);
 if(realm&&shut.length)say('ship',`Shipmasters say no Roman can put in at ${shut.join(', ')} this year.`);
 return `<section class="road-news"><h3>${ico('route',22)}News of the roads</h3><ul>${lines.join('')}</ul><p class="small">For a neighbour’s grain, prices and numbers, send a merchant or a scout from the civic registers; their reports take days and grow stale.</p></section>`;
}
/** Rounds a figure for strict information; exact otherwise. */
export const shown = (w, v, step) => strictInformation(w) ? `≈${(Math.round(v / step) * step).toLocaleString('en')}` : v.toLocaleString('en');

/** The news of the roads and the town watch's standing orders, for the Defence page. */
export const defenceWatch = w => w.settlement?.world ? `<section class="world defence-watch">${newsOfTheRoads(w)}${watchPanel(w)}</section>` : '';

const menOf = (w, t) => menAgainst(w, t).reduce((n, [, men]) => n + men, 0);
export function worldPanel(w) {
  const s = w.settlement?.world; if (!s) return '';
  const strict = strictInformation(w), t = s.threats[0];
  const level = v => strict ? `<td>${word(v)}</td>` : `<td>${bar(v)}<small>${v}</small></td>`;
  const threat = t ? `<div class="world-threat">${ico('warning', 22)}<div><strong>${KIND[t.kind]} ${t.from === 'sea' ? 'at sea' : `on the road from ${esc(w.neighbors[t.from].name)}`}</strong>
     <small>${strict ? 'Strength unknown' : `About ${t.strength} strong`} · ${w.peers ? `${menOf(w, t)} of ours would meet them` : `our defence ${responseStrength(w,t)}`} · expected ${ahead(t.arrives - w.day)} · ${t.prepared === 'muster' ? 'militia mustered' : t.prepared === 'tribute' ? 'paid off' : t.prepared === 'shelter' ? 'country brought inside' : 'no preparations'}</small></div></div>`
    : `<p>${ico('check', 18)}No raiders reported. Towers and barracks strengthen the town’s defence (now ${w.peers ? `${tally(menOf(w), 'men')}` : defenceOf(w)} before mustering).</p>`;
  // Rome is the mother city, not a rival to fear or resent the colony.
  const rows = s.relations.map(r => w.neighbors[r.neighbor].name === 'Roma' ? `<tr><th>Roma</th><td colspan="3"><small>The mother city: it sets the dilectus and buys the grain, but is no rival.</small></td></tr>` : `<tr><th>${esc(w.neighbors[r.neighbor].name)}</th>${level(r.fear)}${level(r.dependence)}${level(r.resentment)}</tr>`).join('');
  // Where the Council has a Defence page, raiders and the watch are read and ordered there, with the rest of the town's arms.
  const defence = w.settlement.realm ? `${t ? threat : ''}<p><button class="secondary with-ico" data-panel="realm:arms">${ico('shield', 18)}Roads, raiders and the town watch →</button></p>` : newsOfTheRoads(w) + threat + watchPanel(w);
  return `<section class="world"><h3>${ico('region', 22)}Neighbours</h3>
   ${strict || difficultyOf(w).label !== 'Standard' ? `<p class="intro">${esc(difficultyOf(w).label)} difficulty${strict ? ' · strict information: figures are estimates and distant news arrives late' : ''}.</p>` : ''}
   <div class="table-scroll"><table><thead><tr><th>Neighbour</th><th>Fears us</th><th>Depends on us</th><th>Resents us</th></tr></thead><tbody>${rows}</tbody></table></div>
   <p class="fine-print">Aid and joint roads build dependence; gifts soften resentment; slights and refusals feed it. A strong, well-defended town is feared. Every season, grudges and favours fade a little.</p>
   ${defence}
  </section>`;
}

/** Health, and those who work without wages or serve away: for the Households page. */
export function healthPanel(w) {
  const s = w.settlement?.world; if (!s) return '';
  const strict = strictInformation(w), e = s.epidemic, ratio = Math.floor(s.enslaved * 100 / Math.max(1, w.population));
  // The recorded pestilences still ahead of a campaign that opens this late are none: say nothing of them then.
  const plagues = PESTILENCES.map(p => p.yearBCE).filter(y => y <= w.startYearBCE);
  return `<section class="world">
   <h3 class="with-ico">${ico('health', 22)}Health</h3><p>${e ? `${ico('health', 18)}Pestilence: health falls by ${e.severity} a month for another ${tally(Math.max(0, e.until - w.day), 'days')}${e.source ? ` (${esc(e.source)})` : ''}.` : `${ico('check', 18)}No epidemic. Crowding and poor health invite one; baths, cisterns and a healer’s house soften it.${plagues.length ? ` The annals record pestilences in ${plagues.join(', ')} BCE.` : ''}`}</p>
   <h3 class="with-ico">${ico('people', 22)}Labour and obligations</h3>
   <p>Enslaved workers on the estates: <b>${shown(w, s.enslaved, 10)}</b>${strict ? '' : ` (${ratio}% of residents)`}. They enrich their owners; beyond about one in eight they undercut free labourers, and harsh treatment means runaways.</p>
   ${s.arrears ? `<p>${ico('warning', 18)}The colony owes Rome ${s.arrears} year${s.arrears > 1 ? 's' : ''} of its contingent; the next call will be multiplied.</p>` : ''}
   ${institutionalProfile(w) === 'latin-colony' ? '<p class="fine-print">Latin colonies such as Cosa and Fregellae raise, pay and feed their own soldiers each year. When a war ends, veterans come home asking for land.</p>' : ''}
  </section>`;
}
/** Herds, public mules and the summer pastures: for Works & trades. */
export function animalsPanel(w) {
  const s = w.settlement?.world; if (!s) return '';
  return `<section class="world">
   <h3 class="with-ico">${ico('pasture', 22)}Animals</h3>
   <div class="supply">${['pigs', 'goats', 'poultry'].map(k => `<span>${ico(k, 22)}${k[0].toUpperCase() + k.slice(1)} ${bar(Math.floor(s.livestock[k] * 100 / LIVESTOCK_CAPS[k]))}<small>${shown(w, s.livestock[k], 10)}</small></span>`).join('')}</div>
   <p>Private herds earn their owners a little each month. Public mules: <b>${s.mules}</b> of ${MAX_MULES}.</p>
   <div class="button-row"><button class="secondary with-ico" data-action="buy-mules" ${shut(w, { type: 'settlement.mules', count: 5 }, s.mules + 5 > MAX_MULES ? `The town can feed no more than ${MAX_MULES} mules.` : '')}>${ico('cart', 20)}Buy 5 mules · ${tally(5 * MULE_PRICE, 'coins')}</button>
    <button class="secondary with-ico" data-action="transhumance" data-enabled="${!s.transhumance}" aria-pressed="${s.transhumance}" ${shut(w, { type: 'settlement.transhumance', enabled: !s.transhumance })}>${ico(s.transhumance ? 'check' : 'cross', 20)}Summer pastures for the sheep: ${s.transhumance ? 'on' : 'off'}</button></div>
   <p class="fine-print">Without a farm track, mules bring harvests from the estates: 40 units a month, plus 10 for each public mule. With summer pastures on, the sheep go up to the mountains from early summer to autumn along the drove roads: the home pasture rests and the flock grows, but rustlers take some on the way.</p>
  </section>`;
}
