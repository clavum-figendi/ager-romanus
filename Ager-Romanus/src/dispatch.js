import {retained,retainerTerms,term} from './retainer.js';
import {newContracts} from './contracts.js';
import {placeForWorld} from './atlas-data.js';
import {PLACE_COORDINATES} from './settlement-catalog.js';
import {sightline,panorama} from './lookout.js';
import wayfarers from './wayfarers.js';
import artwork from './itinerary-art.js';
import {carrierList,charterPlan,grainJourney,graphPass,regionalPlan} from './logistics.js';
import {readSociety} from './society.js';
import {escapeHTML as e,number as n,dayLabel,reportLine} from './view.js';
import {ico} from './icons.js';
import {validateCommand} from './sim.js';
import {askInstead,beside,othersToGive,refusal} from './ask-instead.js';
import { disc } from './surety.js';

const quarters=['north','north-east','east','south-east','south','south-west','west','north-west'];
const mode={road:'Road',river:'River',sea:'Sea'};
// A way is named by its kind, and numbered only where a town has two of the kind: route ids mean nothing on screen.
const wayName=(w,r)=>{const same=w.routes.filter(x=>x.from===r.from&&x.type===r.type);return same.length>1?`${mode[r.type]} ${['I','II','III','IV'][same.indexOf(same.find(x=>x.id===r.id))]??same.length}`:mode[r.type];};
const emblem=t=>t==='road'?'road':'ship';
// The painting has a town in each corner. Each neighbour takes the corner nearest its true direction from the town.
const corners=[[15,24,315],[85,24,45],[15,80,225],[85,80,135]];
const orders=corners.flatMap((_,a)=>corners.flatMap((_,b)=>corners.flatMap((_,c)=>a===b||b===c||a===c?[]:[[a,b,c,6-a-b-c]])));
const placed=new Map();
function townsOf(w){
 const home=placeForWorld(w),name=w.options.scenario+'|'+w.neighbors.map(n=>n.name);
 if(!placed.has(name)){
  const known=home&&w.options.scenario!=='generated-colony'&&w.neighbors.every(n=>Object.hasOwn(PLACE_COORDINATES,n.name));
  const bearings=known?w.neighbors.map(n=>sightline(home,PLACE_COORDINATES[n.name]).bearing):null;
  const turn=(a,b)=>{const d=Math.abs(a-b)%360;return Math.min(d,360-d);},off=o=>bearings.reduce((sum,b,i)=>sum+turn(b,corners[o[i]][2])**2,0);
  placed.set(name,(known?orders.reduce((best,o)=>off(o)<off(best)?o:best):orders[0]).map(i=>corners[i]));
 }
 return placed.get(name);
}
const empty=w=>Object.fromEntries(w.routes.map(r=>['r'+r.id,0]));
const key=r=>'r'+r.id;

// The one-click control uses the usual cheapest available path. Leave
// invalid requests to the original validator for its specific explanation.
export function quickPurchase(w,neighbor,quantity){
 const fallback={type:'import',neighbor,quantity};
 if(!Number.isInteger(quantity)||quantity<1||quantity>10000||!w.logistics)return fallback;
 const path=regionalPlan(w,neighbor,quantity);
 if(!path)return fallback;
 return {type:'convoy',limit:0,...empty(w),[path.edges[0].split(':')[0]]:quantity};
}

// A proposed distribution, never a reservation. Rank by the tariff for
// a common lot so a small wagon does not appear cheaper than a full barge.
export function distribute(w,carriers,target,fast){
 return graphPass(w,()=>{
  const result=empty(w);
  const choices=carriers.flatMap(r=>{
   const q=Math.min(100,r.capacity), p=q>0?charterPlan(w,r.id,q):null;
   return p?[{r,days:p.days,rate:p.cost/q}]:[];
  });
  choices.sort((a,b)=>(fast?a.days-b.days||a.rate-b.rate:a.rate-b.rate||a.days-b.days)||a.r.id-b.r.id);
  for(const {r} of choices){
   const q=Math.min(target,r.capacity);
   result[key(r)]=q;
   target-=q;
  }
  return result;
 });
}

function trail(r,towns){
 const [x,y]=towns[r.from],endX=x<50?39:61,endY=y<50?43:58;
 const mid=(y+endY)/2+(r.id<4?9:-9);
 return {d:`M${x} ${y} Q${(x+endX)/2} ${mid} ${endX} ${endY}`,
  point:t=>[x+(endX-x)*t,(1-t)**2*y+2*t*(1-t)*mid+t*t*endY]};
}

function illustration(w,rows,active,cargo){
 const towns=townsOf(w);
 return `<div class="it-chart" style="background-image:url(${artwork});--wayfarers:url(${wayfarers})">
 <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${rows.map(r=>{
  const d=trail(r,towns).d;
  return `<path class="it-shadow" d="${d}"/><path d="${d}" data-way="${r.id}" class="${!r.capacity?'it-shut':r.type==='road'?'it-dust':'it-wake'} ${active===r.from?'it-lit':''}" />`;
 }).join('')}</svg>
 ${w.neighbors.map(({id,name})=>{
  const [x,y]=towns[id];
  return `<button data-stop="${id}" aria-pressed="${active===id}" style="--x:${x}%;top:${y<50?10:89}%">${e(name)}<small></small></button>`;
 }).join('')}
 <strong>${ico('grain',17)} ${cargo.length?n(cargo.reduce((a,s)=>a+s.quantity,0))+' inbound':'Your town'}</strong>
 ${rows.map(r=>{
  const [x,y]=trail(r,towns).point(.47);
  return `<span hidden class="it-tag" data-tag="${r.id}" style="left:${x}%;top:${y}%"></span>`;
 }).join('')}
 ${cargo.map(s=>{
  const r=rows.find(r=>r.id===s.route),j=grainJourney(w,s);
  const [x,y]=trail(r,towns).point(.24+.68*j.progress);
  const offset=r.id<4?3:-3;
  return `<span class="it-token ${towns[r.from][0]>50?"reverse":""} ${j.held?'waiting':''}" style="left:${x}%;top:${y+offset}%" title="${e(w.neighbors[s.from].name)} · ${s.quantity} grain">${j.held?ico('warning',18):`<i aria-hidden="true" style="left:${r.type==='road'?0:-100}%"></i>`}</span>`;
 }).join('')}</div>`;
}

function receipts(w,cargo){
 const stops=cargo.map(s=>({s,...grainJourney(w,s)})).sort((a,b)=>(a.eta??Infinity)-(b.eta??Infinity));
 let total=0;
 return !stops.length?'':`<section class="it-receipts"><b>Due at the public granary</b><div>${stops.map(({s,held,eta,progress})=>{
  if(!held)total+=s.quantity;
  return `<article><strong>${held?'Held · retry tomorrow':e(dayLabel(w,eta))}</strong> · ${e(w.neighbors[s.from].name)} +${n(s.quantity)}
  <progress max="1" value="${progress}"></progress><small>${held?'Waiting for passage or coin':n(total)+' cumulative · '+(eta-w.day)+' days left'}</small>
  <button class="secondary" data-trip="grain-${s.id}">Follow cargo</button></article>`;
 }).join('')}</div></section>`;
}

function offer(w,local){
 if(!newContracts(w))return '';
 const hired=retained(w);
 if(hired){
  const r=w.routes[hired.data.route];
  return `<div class="it-pact"><b>${e(w.neighbors[r.from].name)} · ${wayName(w,r)}</b><br>Retained until ${e(dayLabel(w,hired.day))} · rates applied</div>`;
 }
 const retain=r=>({type:'retainer',route:r.id});
 if(!local.length||othersToGive(w,retain(local[0])))return '';
 return `<details class="it-pact"><summary>Retain a carrier · ${term} days</summary>
 <small>Choose one for the town. New inbound first legs only. Closures still apply. Sign before filling the manifest.</small>
 ${local.map(r=>{
  const {advance,rebate,saved}=retainerTerms(w.routes[r.id]),reason=refusal(w,retain(r))||r.reason;
  return `<button class="secondary" data-retain="${r.id}" ${reason?`disabled title="${e(reason)}"`:''}>Reserve ${wayName(w,r)} · ${advance} coins</button>
  <small>${e(reason||`Save ${rebate} per 100 grain${saved?' and one day':''}.`)}</small>`;
 }).join('')}</details>`;
}

export function mountDispatch(root,w,issue,initial=0){
 const rows=carrierList(w), cargo=w.shipments.filter(s=>s.to==='city'&&s.status==='transit');
 const reports=readSociety(w,{strict:true}).observations;
 const home=placeForWorld(w),canLook=home&&w.options.scenario!=='generated-colony'&&w.neighbors.every(n=>Object.hasOwn(PLACE_COORDINATES,n.name));
 let view=false;
 let active=initial, loads=empty(w),target=200,limit='';
 const order=(load=loads)=>({type:'convoy',limit:Number(limit),...load});
 // One measure by the first open way tells whether you may hire anybody at all.
 const way=rows.find(r=>r.capacity),probe=way&&order({...loads,[key(way)]:1}),gate=probe&&validateCommand(w,probe),barred=gate&&(gate.code==='AUTHORITY'||othersToGive(w,probe))?gate.message:'',ask=barred&&askInstead(w,probe);
 const observed=(id,subject)=>reports.findLast(o=>o.neighbor===id&&o.subject===subject);
 const find=selector=>root.querySelector(selector);
 function refresh(){
  graphPass(w,()=>{
   let qty=0,freight=0,grain=0,unknown=false,invalid=false;
   for(const r of rows){
    const q=loads[key(r)],info=find('[data-bill="'+r.id+'"]');
    const valid=Number.isInteger(q)&&q>=0&&q<=r.capacity;
    const plan=valid&&q?charterPlan(w,r.id,q):null;
    invalid||=!valid;
    const tag=find('[data-tag="'+r.id+'"]');
    tag.hidden=!plan;
    tag.textContent=q;
    find('[data-way="'+r.id+'"]').classList.toggle('booked',!!plan);
    if(info)info.textContent=!valid?'Choose 0–'+r.capacity:plan?
      plan.cost+' freight · due '+dayLabel(w,w.day+plan.days):'';
    if(plan){
     qty+=q;freight+=plan.cost;
     const o=observed(r.from,'price');
     if(o)grain+=Math.ceil(o.estimate*q/100);else unknown=true;
    }
   }
   for(const b of root.querySelectorAll('[data-stop]')){
    const sum=rows.filter(r=>r.from===+b.dataset.stop).reduce((a,r)=>a+loads[key(r)],0);
    b.querySelector('small').textContent=sum>0?' +'+n(sum):'';
   }
   find('output').textContent=invalid?'Check the loads in red':!qty?'Choose a town and enter a load':n(qty)+' grain · '+n(freight)+' freight'+
     (unknown?' + unquoted grain':' · ≈ '+n(grain+freight)+' coins total');
   for(const btn of root.querySelectorAll('[data-retain]')){
    const r=rows[+btn.dataset.retain];
    const shut=refusal(w,{type:'retainer',route:r.id})||(!r.capacity?r.reason||'No room left.':qty>0||invalid?'Clear the manifest first: a carrier is retained before anything is loaded.':'');
    btn.disabled=!!shut;btn.title=shut;
   }
   const hire=find('[data-hire]'),shut=invalid||!qty?find('output').textContent:refusal(w,order());
   hire.disabled=!!shut;hire.title=shut;
  });
 }
 function draw(){
  const local=rows.filter(r=>r.from===active);
  const price=observed(active,'price'),stock=observed(active,'grain');
  const sight=canLook&&sightline(home,PLACE_COORDINATES[w.neighbors[active].name]);
  const facing=canLook?`Toward ${e(w.neighbors[active].name)} · ${quarters[Math.round(sight.bearing/45)%8]} · ${Math.round(sight.km/1.48)} Roman miles in a straight line`:'';
  root.innerHTML=`<div class="it-title"><b>${ico('caravan',22)} Grain convoys</b><span>${e(dayLabel(w,w.day))} · ${e(w.weather)} · ${rows.filter(r=>r.capacity).length} ways open</span></div>
  <div class="it-desk"><div class="it-side">
   ${canLook?`<div class="it-switch"><button class="secondary" data-look aria-pressed="${view}">${view?'Show the roads':'View from the town'}</button><span>${facing}</span></div>`:''}
   ${view?`<div class="it-horizon"><canvas width="1000" height="500" aria-label="${facing}"></canvas>
   <div>${w.neighbors.map(n=>`<button data-face="${n.id}" aria-pressed="${active===n.id}">${e(n.name)}</button>`).join('')}</div></div>
   <small>Elevated view from ${e(home.name)} ${disc('inferred', '<p>Modern relief. The water is reconstructed, the buildings are illustrations.</p>')}</small>`:''}
   <div ${view?'hidden':''}>${illustration(w,rows,active,cargo)}
   <div class="it-key"><span>━━ Road</span><span>━━ Water</span><span>┄ Closed or full</span> <span>Itinerary · by quarter of the sky, not to scale</span></div></div>
  </div><section class="it-tablet"><b>${e(w.neighbors[active].name)}</b>
  <div class="it-letter">${[price,stock].filter(Boolean).map(o=>e(reportLine(o))).join('<br>')||'No report yet. Send a letter for news of stores.'}</div>
  ${local.map(r=>{
   const p=r.capacity&&charterPlan(w,r.id,Math.min(100,r.capacity));
   return `<label>${ico(emblem(r.type),23)}<span><b>${wayName(w,r)}</b>
   <small>${p?p.days+' days · '+n(r.capacity)+' free':r.reason}</small></span>
   ${p?`<input type="number" aria-label="${wayName(w,r)} grain" data-load="${r.id}" min="0" max="${r.capacity}" value="${loads[key(r)]}"><small data-bill="${r.id}"></small>`:''}</label>`;
  }).join('')}
  <small>Only the first leg is booked. Onward freight and arrival may change at transfer.</small>${offer(w,local)}</section></div>
  <div class="it-tools"><label>Plan across towns <input type="number" min="1" max="80000" value="${target||''}" aria-label="Total grain requested" data-target required></label>
  <button class="secondary" data-fill="rate">Low freight</button><button class="secondary" data-fill="days">Earliest arrivals</button>
  <label>Coin limit <input type="number" placeholder="None" min="1" max="1000000000" value="${limit}" data-limit></label>
  <button class="secondary" data-clear>Clear</button></div>
  <div class="it-order"><output aria-live="polite"></output><button class="primary" data-hire>Hire carriers</button></div>
  ${barred?`<p class="pl-why">${e(beside(ask,barred))}</p>${ask}`:''}
  ${receipts(w,cargo)}
  <details><summary>How the carriers travel ${disc('partly', `<p>Heavy loads often went by water when a navigable river or harbour was close. Unloading, finding carts and changing carriers could erase the saving. Cato, <i>On Agriculture</i> 1.3, values access to a good road, navigable river or sea. In 135 he includes cartage in buying an olive mill. The painted towns, freight rates and transit times are invented.</p>`)}</summary><p>Suggestions replace the manifest and fill up to the available space. Estimates use letters. The limit covers today’s purchase and freight. Later diversions may cost extra. The order succeeds or fails as a whole.</p></details>
  `;
  if(view)panorama(find('canvas'),w,active);
  refresh();
 }
 root.oninput=ev=>{
  if(ev.target.hasAttribute('data-limit'))limit=ev.target.value;
  if(ev.target.hasAttribute('data-target'))target=ev.target.valueAsNumber;
  if(ev.target.hasAttribute('data-load')){
   loads['r'+ev.target.dataset.load]=ev.target.value===''?0:ev.target.valueAsNumber;
   refresh();
  }
 };
 root.onclick=ev=>{
  const b=ev.target.closest('button');
  if(!b||b.dataset.trip)return;
  ev.stopPropagation();
  if(b.hasAttribute('data-retain'))return issue({type:'retainer',route:+b.dataset.retain},active);
  if(b.hasAttribute('data-look'))view=!view;
  if(b.hasAttribute('data-face'))active=+b.dataset.face;
  if(b.hasAttribute('data-hire')){if(find('[data-limit]').reportValidity())issue(order(),active);return;}
  if(b.hasAttribute('data-stop'))active=Number(b.dataset.stop);
  if(b.hasAttribute('data-clear')){loads=empty(w);limit='';}
  if(b.dataset.fill){
   if(!find('[data-target]').reportValidity()||!target)return;
   loads=distribute(w,rows,target,b.dataset.fill==='days');
   active=rows.find(r=>loads[key(r)])?.from??active;
  }
  draw();
  if(b.hasAttribute('data-look'))find('[data-look]').focus({preventScroll:true});
  if(b.hasAttribute('data-face'))find('[data-face="'+active+'"]').focus({preventScroll:true});
  if(b.hasAttribute('data-stop'))find('[data-stop="'+active+'"]').focus({preventScroll:true});
 };
 draw();
}
