import {advance} from './sim.js';
import {identity} from './residents.js';
import {escapeHTML as e} from './view.js';

const shortage=m=>m.fed<m.need;
function meal(m){
 return m?`${m.fed}/${m.need} grain${m.why?' · '+e(m.why):''}${m.loan?' · '+m.loan+' borrowed':''}`:'Awaiting market';
}
function results(w,rows){
 const gaps=rows.filter(shortage),borrowers=rows.filter(m=>m.loan);
 const alert=rows.filter(m=>shortage(m)||m.loan);
 const total=gaps.reduce((n,m)=>n+m.need-m.fed,0);
 const summary=(total?`${gaps.length} of ${rows.length} homes short · ${total} grain needed`:'All '+rows.length+' households fed')+' · '+borrowers.length+' borrowing';
 if(!alert.length)return '<p>All '+rows.length+' households fed without borrowing.</p>';
 return `<details><summary>${summary}</summary>${alert.map(m=>`<p><strong>House ${m.id} · ${e(m.name)}</strong><br>${meal(m)} ${w.civic.roll.homes.some(h=>h.id===m.id)?`<button class="secondary" data-action="open-home" data-home="${m.id}">View record</button>`:''}</p>`).join('')}</details>`;
}
export function projection(w){
 if(!w.civic?.roll||w.options.information==='strict')return [];
 const copy=structuredClone(w),out=[];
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
 return `<p>From day ${w.day} with current orders and no further decisions. Includes harvests, losses, deliveries and credit falling due. Rations ${w.ration?'on':'off'}.</p>`+
 months.map(x=>`<strong>Day ${x.day} · ${x.grain} in reserve · ${x.used} rationed</strong>${results(w,x.rows)}`).join('')+
 '<small>For empty stalls import grain and enable rations. When families run out of money, release grain or give relief before market.</small>';
}
export function householdPanel(w,full=true){
 const r=w.civic?.roll;
 if(!r)return '';
 const accounts=r.notes.filter(n=>n.balance).map(n=>`<p>${e(w.neighbors[n.neighbor].name)} · ${n.balance} coins ${n.due>w.day?'due on day '+n.due:'overdue'}</p>`).join('');
 const latest=r.market.length?`<h4>At the scales · day ${r.market[0].day}</h4>${results(w,r.market)}`:'<p>First weighing on day 30.</p>';
 const groups=full?w.society.groups.map(g=>{
  const list=r.homes.filter(h=>h.group===g.id);
  if(!list.length)return '';
  return `<details><summary>${e(g.name)} · ${g.count}</summary>${list.map(h=>{
   const people=h.people.map(p=>identity(w,p));
   const link=h.tile!==null&&w.map.tiles[h.tile]?.building?.type==='housing'?`<button class="secondary" data-tile="${h.tile}">Parcel ${h.tile+1}</button>`:'Unhoused';
   return `<p tabindex="-1" data-record="${h.id}"><strong>House ${h.id}</strong> · ${meal(r.market.find(m=>m.id===h.id))}<br>${people.map(p=>e(p.name)+(p.born?' (born on day ':' (here since day ')+p.since+')').join(', ')} ${link}</p>`;
  }).join('')}</details>`;
 }).join(''):'';
 const family=full?r.vital.filter(v=>w.day-v.day<720).reverse().map(v=>`<p>Day ${v.day} · House ${v.home} · ${e(v.name)} ${v.born?'was born':'died'}</p>`).join(''):'';
 const pleas=full?r.pleas.slice().reverse().map(p=>`<p>Day ${p.day} · ${e(p.name)}, house ${p.home}<br>${e(p.title)} — ${e(p.answer)}<br>${e(w.factions[p.faction].name)} · ${[360,720].map((d,i)=>`day ${p.day+d} (${w.day>=p.day+d?'recalled':i?Math.sign(p.mood):p.mood})`).join(' · ')}</p>`).join(''):'';
 return `<section class="petition grain-roll"><h3>Household grain</h3>${accounts}${latest}
 ${w.options.information==='strict'?'':'<button class="secondary" data-action="forecast">Forecast three markets</button><div class="grain-outlook" aria-live="polite"></div>'}
 ${w.authority.spend?`<button class="secondary" data-action="roll-ration">${w.ration?'Suspend':'Open'} public rations</button>`:''}
 <details><summary>How the rolls are estimated</summary><p><small>Modelled households share each group’s actual purchases and relief in rounds of one unit per person, up to three. The first family rotates each month. Loans are apportioned by size. Names and addresses are illustrative.</small></p></details>
 ${full?`<details><summary>Resident roll · ${r.homes.length} homes</summary>${groups}</details>${family?`<details><summary>Births and deaths · two years</summary>${family}</details>`:''}${pleas?`<details><summary>Remembered hearings · ${r.pleas.length}</summary>${pleas}</details>`:''}`:''}</section>`;
}
