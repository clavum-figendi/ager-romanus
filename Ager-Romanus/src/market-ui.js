import { tally } from './number-words.js';
import scene from './market-art.js';
import {askInstead,paidFrom,refusal} from './ask-instead.js';
import {district,quote,commission,nextFair} from './market-day.js';
import {publicStock} from './logistics.js';
import {marketMap} from './market-map.js';
import {getBuildings} from './content.js';
import {ico} from './icons.js';
import {dayLabel,escapeHTML as e,number as num} from './view.js';
import {loadCanvasArt} from './city-sprites.js';
import {disc} from './surety.js';

export function openFair(body,w,state,issue,town){
 const scroll=body.scrollTop;
 const pending=commission(w),slot=pending?.data.slot??state.slot??0;
 const lots=[0,1,2,3].map(i=>quote(w,i,false)),q=lots[slot],barter=quote(w,slot,true),cash=pending?'':q.issue||refusal(w,{type:'fair',slot,supply:false}),kind=pending?'':barter.issue||refusal(w,{type:'fair',slot,supply:true});
 const [,region,description]=district(w),{from,to,path,local}=q.route;
 const marker=(t,letter)=>t?`<button data-tile="${t.id}">${letter} · ${e(getBuildings(w)[t.building.type].name)}</button>`:'';
 body.innerHTML=`<section class="fo fair">
 <header style="background-image:linear-gradient(90deg,#231507ef,transparent 65%),url(${scene})">
 <small>Nundinae · ${e(town)}</small><b>${region}</b>
 <span>Next market · ${e(dayLabel(w,nextFair(w)))} · ${nextFair(w)-w.day}d</span></header>
 <div class="fo-layers">${lots.map((a,i)=>`<button data-lot="${i}" aria-pressed="${i===slot}" ${pending&&i!==slot?'disabled':''}>${ico(a.good,39)}<span>${a.name}<small>${tally(a.qty, 'units')} · ${tally(a.fee, 'coins')}</small></span></button>`).join('')}</div>
 <div class="fo-layout">
 <div class="fo-desk">
 <canvas width="1120" height="578" aria-label="Haul from A to market B. Select a marked site to visit it."></canvas>
 <div class="fo-orders">${marker(from,'A')}${marker(to,'B')}<button data-extent>${state.wide?'Street detail':'Whole town'}</button></div>
 <p>${description}</p>
 </div>
 <div class="fo-detail">
 <small>${slot===0?'Local speciality':'Visiting traders'} · ${local?'Local workshop rate':'Outside supplier'}</small>
 <h3>${q.name} × ${q.qty}</h3>
 <div class="fo-facts"><span>In store <b>${publicStock(w,q.good)}</b></span><span>Treasury <b>${num(w.treasury)}</b></span></div>
 ${pending?`<p class="fo-active"><b>Order sealed</b> · Paid in full. Your lot goes to public stores on ${e(dayLabel(w,pending.day))}.</p>`:`
 <p>${path.length?'Cart road · '+(path.length-1)+' steps':'No cart road · porters needed'} · ${q.freight} freight included.</p>
 <p>Pay now for one lot at the next market. Three offers change every eight days.</p>
 <button class="fo-job" data-pay="cash" ${cash?'disabled':''}><b>Seal order</b><strong>${tally(q.fee, 'coins')}</strong><small>${e(cash||['Supplier brings all materials',paidFrom(w,{type:'fair',slot,supply:false})].filter(Boolean).join(' · '))}</small></button>
 <button class="fo-job" data-pay="kind" ${kind?'disabled':''}><b>Give ${q.units} ${q.input}</b><strong>${tally(barter.fee, 'coins')}</strong><small>${kind?e(kind):'Save '+q.credit+' coins'} · ${publicStock(w,q.input)} held</small></button>${askInstead(w,{type:'fair',slot,supply:false})}`}
 <p class="fo-basis">Prices reflect today’s market, working premises and cart access. ${disc('inferred', '<p>The market every eighth day belongs to the Roman calendar. The trades and their prices are worked out from it.</p>')}</p>
 </div></div></section>`;
 const root=body.querySelector('.fair'),canvas=root.querySelector('canvas');
 loadCanvasArt(()=>{
  if(!canvas.isConnected)return;
  const markers=marketMap(canvas,w,q.route,state.wide);
  canvas.onclick=ev=>{
   const hit=markers.find(m=>Math.hypot(m.x-ev.offsetX*canvas.width/canvas.clientWidth,m.y-ev.offsetY*canvas.height/canvas.clientHeight)<32);
   if(hit)root.querySelector('[data-tile="'+hit.t.id+'"]').click();
  };
 });
 const refresh=()=>openFair(body,w,state,issue,town);
 root.querySelector('[data-extent]').onclick=()=>{state.wide=!state.wide;refresh();};
 for(const b of root.querySelectorAll('[data-lot]'))b.onclick=()=>{state.slot=Number(b.dataset.lot);refresh();};
 for(const b of root.querySelectorAll('[data-pay]'))b.onclick=()=>issue({type:'fair',slot,supply:b.dataset.pay==='kind'});
 body.scrollTop=scroll;
}
