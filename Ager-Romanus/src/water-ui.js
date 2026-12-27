import { tally } from './number-words.js';
import scene from './water-art.js';
import {waterPlan} from './water-plan.js';
import {askInstead,paidFrom} from './ask-instead.js';
import {waterOf,waterText} from './water-measure.js';
import {waterMap} from './water-map.js';
import {waterNotes} from './water-notes.js';
import {getBuildings} from './content.js';
import {benefaction} from './sim.js';
import {loadCanvasArt} from './city-sprites.js';
import {dayLabel,escapeHTML as e,number as num,whereabouts,forumOf} from './view.js';
import {ico} from './icons.js';

function climb(q){
 const p=q.path;
 const rise=p.reduce((n,t,i)=>n+(i?Math.max(0,t.elevation-p[i-1].elevation):0),0);
 const points=p.map((t,i)=>[i*300/Math.max(1,p.length-1),46-t.elevation*4.4].join(',')).join(' ');
 return `<div class="ws-rise"><svg viewBox="0 0 300 52" aria-label="Ground profile from source to distribution point">
 <path d="M0 13H300M0 30H300" stroke="#99754855" stroke-dasharray="3 4"/>
 <polygon points="0,52 ${points} 300,52" fill="#6ba59c80"/>
 <polyline points="${points}" stroke="#0f5a66" stroke-width="3" fill="none"/></svg>
 <small>${tally(p.length-1, 'steps')} · ${rise ? `climb of ${rise} levels` : 'no climb'} · ${24-q.distance} of 24 effort points left</small></div>`;
}

export function openWater(body,w,state,issue,town){
 const top=body.scrollTop,mode=state.mode??'round',round=mode==='round',defs=getBuildings(w);
 const p=waterPlan(w,mode),q=p.lots.get(state.tile)??p.ranked[0],t=w.map.tiles[q?.tile],d=defs[mode];
 const [region,note]=waterNotes[w.geography?.placeId]??['Local terrain','Follow the contours. A level street keeps a loaded carrier moving farther.'];
 const count=p.sites.houses.length,n=p.served.size,gain=q?.homes.length??0;
 const forum=forumOf(w.map),where=t=>whereabouts(w.map,t,forum);
 const visit=t=>`<button data-tile="${t.id}" title="${e(where(t))}">Show on the map</button>`;
 const action=round?'Hire for 90 days':'Build '+d.name.toLowerCase();
 body.innerHTML=`<section class="fo ws">
 <header style="background-image:linear-gradient(90deg,#08272cea,transparent 65%),url(${scene})">
 <small>${e(town)} · ${e(w.weather)} season</small>
 <b>${region}</b><span>${w.constitution ? e(waterText(waterOf(w))) : `${n} of ${tally(count, 'homes')} supplied · ${p.dry.length} beyond reach`}</span>
 </header>
 <div class="fo-layout">
 <div class="fo-desk">
 <div class="fo-layers">${[['round','Carriers','water'],['well','Well','well'],['cistern','Cistern','cistern']].map(([k,name,icon])=>`<button data-mode="${k}" aria-pressed="${mode===k}">${ico(icon,22)} ${name}</button>`).join('')}<button data-wide>${state.wide?'Streets':'Whole town'}</button></div>
 <canvas width="1120" height="620" aria-label="Select a street or building site. Blue drops mark water sources."></canvas>
 <div class="fo-key"><span><i></i>Supplied</span><span><i></i>Beyond reach</span><span><i></i>New supply</span><span>◆ Selected site</span></div>
 <p class="ws-note">${note}</p></div>
 <div class="fo-detail">
 <small>${round?p.active.length+' / 2 teams on duty':benefaction(w)?'Family project':'Public works'} · ${tally(num(w.treasury), 'coins')} in the treasury</small>
 <h3>+ ${tally(gain, 'homes')}</h3>
 <div class="ws-bar"><i style="width:${100*n/(count||1)}%"></i><b style="width:${100*gain/(count||1)}%"></b></div>
 <p>${round?'Choose a street for water deliveries.':'Choose an open parcel within four of the homes you want to supply.'} ${state.message??''}</p>
 ${q?`<div class="fo-orders"><button data-next="-1" aria-label="Previous site">‹</button><button data-best>Best site</button><button data-next="1" aria-label="Next site">›</button>${visit(t)}</div>
 ${round?`<strong>From the ${e(defs[q.path[0].building.type].name.toLowerCase())} to the street ${where(t)}</strong>${climb(q)}`:`<p>${d.timber} timber · ${d.stone} stone · ${d.days} work days</p>`}
 <button class="fo-job" data-water-order ${q.issue?'disabled':''}><b>${action}</b><b>${tally(q.fee, 'coins')}</b><small>${e(q.issue||[round?'Supply starts today':'Supply starts on completion',paidFrom(w,q.cmd)].filter(Boolean).join(' · '))}</small></button>${q.issue?askInstead(w,q.cmd):''}`:
 `<p class="fo-active">${!p.dry.length?'All working homes have water.':round?'No useful routes. Build a source or extend the streets.':'No nearby vacant public parcel.'}</p>`}
 ${p.active.map(a=>`<div class="fo-orders">${visit(w.map.tiles[a.tile])}<span>${tally(a.homes.length, 'homes')} · until ${e(dayLabel(w,a.day))}</span></div>`).join('')}
 <details><summary>How the rounds work</summary><p>A street costs one step of effort, a lane through open land or housing three. Each uphill band adds two. Carriers start from the nearest working source by effort, then serve up to twelve nearby homes within five more effort of the stop. In dry weather a cistern round serves six.</p><p>Routes adjust when streets or sources change. Water meets the first requirement for better housing at monthly reviews. Other services still matter. The rounds and terrain bands are game estimates.</p></details>
 </div></div></section>`;
 const root=body.querySelector('.ws'),canvas=root.querySelector('canvas');
 const refresh=(tile,message='')=>{state.tile=tile;state.message=message;openWater(body,w,state,issue,town);};
 loadCanvasArt(()=>{
  if(!canvas.isConnected)return;
  const at=waterMap(canvas,w,p,q,state.wide);
  canvas.onclick=ev=>{
   const target=at(ev.offsetX*canvas.width/canvas.clientWidth,ev.offsetY*canvas.height/canvas.clientHeight);
   if(!target)return;
   const near=p.ranked.find(a=>{const b=w.map.tiles[a.tile];return Math.abs(b.x-target.x)+Math.abs(b.y-target.y)<=1;});
   const exact=p.lots.get(target.id);
   if(exact)refresh(target.id);
   else if(near)refresh(near.tile,'Nearest suitable site selected.');
   else refresh(q?.tile,round?'Choose a reachable street.':'Choose a vacant highlighted lot.');
  };
 });
 for(const b of root.querySelectorAll('[data-mode]'))b.onclick=()=>{state.mode=b.dataset.mode;refresh();};
 root.querySelector('[data-wide]').onclick=()=>{state.wide=!state.wide;refresh(q?.tile);};
 if(q){
  root.querySelector('[data-best]').onclick=()=>refresh();
  for(const b of root.querySelectorAll('[data-next]'))b.onclick=()=>{
   const len=p.ranked.length;
   refresh(p.ranked[(p.ranked.indexOf(q)+Number(b.dataset.next)+len)%len]?.tile);
  };
  root.querySelector('[data-water-order]').onclick=()=>{state.tile=undefined;state.message='';issue(q.cmd);};
 }
 body.scrollTop=top;
}
