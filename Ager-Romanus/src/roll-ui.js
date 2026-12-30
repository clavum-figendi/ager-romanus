import { tally } from './number-words.js';
import {advance} from './sim.js';
import {trialWorld} from './trial-world.js';
import {hers} from './onomastics.js';
import {familyIn,givenName,identity,recalls} from './residents.js';
import {escapeHTML as e,dayLabel,dateLabel} from './view.js';
import {ico} from './icons.js';
import {supplyPanel} from './town-supply-ui.js';

const shortage=m=>m.fed<m.need;
function meal(m){
 return m?`${m.fed}/${m.need} grain${m.why?' · '+e(m.why):''}${m.loan?' · '+m.loan+' borrowed':''}`:'Awaiting market';
}
function results(w,rows){
 const gaps=rows.filter(shortage),borrowers=rows.filter(m=>m.loan);
 const alert=rows.filter(m=>shortage(m)||m.loan);
 const total=gaps.reduce((n,m)=>n+m.need-m.fed,0);
 const summary=(total?`${gaps.length} of ${tally(rows.length, 'homes')} short · ${total} grain needed`:'All '+rows.length+' households fed')+' · '+borrowers.length+' borrowing';
 if(!alert.length)return '<p>All '+rows.length+' households fed without borrowing.</p>';
 return `<details><summary>${summary}</summary>${alert.map(m=>`<p><strong>House ${m.id} · ${e(givenName(m.name))}</strong><br>${meal(m)} ${w.civic.roll.homes.some(h=>h.id===m.id)?`<button class="secondary" data-action="open-home" data-home="${m.id}">View record</button>`:''}</p>`).join('')}</details>`;
}
export function projection(w){
 if(!w.civic?.roll||w.options.information==='strict')return [];
 const copy=trialWorld(w),out=[];
 for(let i=0;i<3;i++){
  const before=copy.stats.grainLedger.rations;
  advance(copy,30-copy.day%30);
  out.push({day:copy.day,rows:copy.civic.roll.market,grain:copy.grain,used:copy.stats.grainLedger.rations-before});
 }
 return out;
}
export function forecast(w){
 const months=projection(w);
 if(!months.length)return '';
 return `<p>From today, ${dayLabel(w,w.day)}, with current orders and no further decisions. Includes harvests, losses, deliveries and credit falling due. Rations ${w.ration?'on':'off'}.</p>`+
 months.map(x=>`<strong>${dayLabel(w,x.day)} · ${x.grain} in reserve · ${x.used} rationed</strong>${results(w,x.rows)}`).join('')+
 '<small>For empty stalls import grain and enable rations. When families run out of money, release grain or give relief before market.</small>';
}
const since=(w,day)=>dateLabel(day,w.startYearBCE);
/** The last market as the households met it, with the outlook and the standing ration. */
export function householdPanel(w){
 const r=w.civic?.roll;
 if(!r)return '';
 const accounts=r.notes.filter(n=>n.balance).map(n=>`<p>${e(w.neighbors[n.neighbor].name)} · ${tally(n.balance, 'coins')} ${n.due>w.day?'due on '+dayLabel(w,n.due):'overdue'}</p>`).join('');
 const latest=r.market.length?`<h4>Market of ${dayLabel(w,r.market[0].day)}</h4>${results(w,r.market)}`:`<p>The first market is weighed on ${dayLabel(w,30)}.</p>`;
 return supplyPanel(w)+`<section class="petition grain-roll"><h3>Household grain</h3>${accounts}${latest}
 <div class="button-row">${w.options.information==='strict'?'':`<button class="secondary with-ico" data-action="forecast">${ico('eye',20)} Forecast three markets</button>`}
 ${w.authority.spend&&!w.constitution?`<button class="secondary with-ico" data-action="roll-ration">${ico('bread',20)} ${w.ration?'Suspend':'Open'} public rations</button>`:''}</div>
 ${w.options.information==='strict'?'':'<div class="grain-outlook" aria-live="polite"></div>'}</section>`;
}
/** The residents one by one, their births and deaths, and what petitioners remember. */
export function rollPanel(w){
 const r=w.civic?.roll;
 if(!r)return '';
 const groups=w.society.groups.map(g=>{
  const list=r.homes.filter(h=>h.group===g.id);
  if(!list.length)return '';
  return `<details><summary>${e(g.name)} · ${g.count}</summary>${list.map(h=>{
   const people=h.people.map(p=>identity(w,p)),came=people.find(p=>p.since&&!p.born)?.since,family=familyIn(w,h);
   const link=h.tile!==null&&w.map.tiles[h.tile]?.building?.type==='housing'?`<button class="secondary" data-tile="${h.tile}">Show the house</button>`:'They have no house yet.';
   const later=people.filter(p=>p.since&&p.since!==came).map(p=>`<br><small>${e(givenName(p.name))} ${p.born?'was born':'came'} on ${since(w,p.since)}</small>`).join('');
   return `<p tabindex="-1" data-record="${h.id}"><strong>House ${h.id}</strong>${family?` · gens ${e(hers(family))}`:''} · ${meal(r.market.find(m=>m.id===h.id))}<br>${people.map(p=>e(givenName(p.name))).join(', ')}${came?`<br><small>Here since ${since(w,came)}</small>`:''}${later}<br>${link}</p>`;
  }).join('')}</details>`;
 }).join('');
 const family=r.vital.filter(v=>w.day-v.day<720).reverse().map(v=>`<p>${since(w,v.day)} · House ${v.home} · ${e(givenName(v.name))} ${v.born?'was born':'died'}</p>`).join('');
 const pleas=r.pleas.slice().reverse().map(p=>`<p>${since(w,p.day)} · ${e(givenName(p.name))}, house ${p.home}<br>${e(p.title)} — ${e(p.answer)}<br>${e(w.factions[p.faction].name)} · ${recalls(w,p.kind).map((d,i)=>`${since(w,p.day+d)} (${w.day>=p.day+d?'recalled':i?Math.sign(p.mood):p.mood})`).join(' · ')}</p>`).join('');
 return `<section class="petition grain-roll"><h3 class="with-ico">${ico('people',22)}The resident roll</h3>
 <details><summary>Residents · ${tally(r.homes.length, 'homes')}</summary>${groups}</details>
 ${family?`<details><summary>Births and deaths · two years</summary>${family}</details>`:''}
 ${pleas?`<details><summary>Remembered hearings · ${r.pleas.length}</summary>${pleas}</details>`:''}
 <details><summary>How the rolls are estimated</summary><p><small>Modelled households share each group’s actual purchases and relief in rounds of one unit per person, up to three. The first family rotates each month. Loans are apportioned by size. Names and addresses are illustrative.</small></p></details></section>`;
}
