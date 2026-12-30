import { tally } from './number-words.js';
import scene from './signal-art.js';
import {askInstead,paidFrom,refusal} from './ask-instead.js';
import {sight,signalIssue,network,rankedSites,signals,warned} from './signals.js';
import {drawSignalMap} from './signal-map.js';
import {loadCanvasArt} from './city-sprites.js';
import {escapeHTML as e,number as num,whereabouts} from './view.js';
import {targetOf} from './settlement-world.js';
import {disc} from './surety.js';

export function openSignals(body,w,state,issue,town){
 const top=body.scrollTop,net=network(w),m=w.map,full=net.posts.length>=3,rank=full?[]:rankedSites(w,net);
 const focus=net.fields.find(f=>f.estateId===state.focus);
 const seesFocus=r=>sight(m,m.tiles[r.tile],focus,18,(focus.elevation??0)+1);
 if(focus&&!net.estates.has(focus.estateId)){
  const priority=new Set(rank.filter(seesFocus));
  const dist=r=>{const t=m.tiles[r.tile];return (t.x-focus.x)**2+(t.y-focus.y)**2;};
  rank.sort((a,b)=>Number(priority.has(b))-Number(priority.has(a))||(!priority.size?dist(a)-dist(b):0));
 }
 const site=m.tiles[state.tile??rank[0]?.tile],post=site&&{type:'signal',tile:site.id},shut=signalIssue(w,site,net)||(post?refusal(w,post):'');
 const allowed=site&&!net.posts.includes(site)&&rank.some(r=>r.tile===site.id);
 const preview=allowed?network(w,site):net;
 const extra=preview.fields.filter(f=>preview.estates.has(f.estateId)&&!net.estates.has(f.estateId));
 const threat=w.settlement.world.threats[0],grain=extra.reduce((n,f)=>n+w.estates[f.estateId].grain,0);
 body.innerHTML=`<section class="fo sf">
 <header style="background-image:linear-gradient(90deg,#081d31f7,transparent 71%),url(${scene})">
 <small>${e(town)} · ${net.live.length} of 3 linked</small>
 <b>${threat?e(targetOf(w,threat)):'The signal chain'}</b>
 <span>${threat?e(threat.kind)+' · '+(threat.arrives-w.day)+' days · '+(warned(net,threat)?'warning in place':warned(preview,threat)?'proposed warning':'outside coverage'):'Choose high ground with a clear view of the forum.'}</span></header>
 <div class="fo-layout">
 <div class="fo-desk">
 <div class="fo-layers"><button data-wide aria-pressed="${!!state.wide}">Whole territory</button><button data-closeview aria-pressed="${!state.wide}">Local relief</button><button data-overlay="signals">Town overlay</button></div>
 <canvas width="1120" height="680" aria-label="Select a site to test sightlines. F marks the forum."></canvas>
 <div class="fo-key"><span><i></i>Linked</span><span><i></i>Proposed</span><span><i></i>Exposed estate</span><span>F · Forum</span></div>
 </div>
 <div class="fo-detail">
 <small>${site?'Post '+whereabouts(m,site)+' · height '+site.elevation:'Signal watch'} · ${net.posts.length}/3 posts</small>
 <h3>${net.estates.size} → ${tally(preview.estates.size, 'estates')}</h3>
 <label class="sf-choice">Priority<select data-focus><option value="">All estates</option>${net.fields.map(f=>`<option value="${f.estateId}" ${focus===f?'selected':''}>${e(w.estates[f.estateId].name)} · ${net.estates.has(f.estateId)?'linked':'exposed'}</option>`).join('')}</select></label>
 ${focus?`<small>${preview.estates.has(focus.estateId)?'In sight of the network.':'Beyond this view. Try a relay closer to the estate.'}</small>`:''}
 <div class="fo-facts"><span>Town · <b>${preview.town?'warned':'exposed'}</b></span>${net.ports.length?'<span>Landing · <b>'+(preview.coast?'warned':'exposed')+'</b></span>':''}</div>
 ${!full?`<p>${w.options.information==='strict'?'Newly covered · '+extra.length+' estates':'Newly covered stores · <b>'+num(grain)+' grain</b>'}</p>
 <div class="fo-orders"><button data-cycle="-1" aria-label="Previous post">‹</button><button data-best>Best site</button><button data-cycle="1" aria-label="Next post">›</button>${site?'<button data-tile="'+site.id+'">Show on the map</button>':''}</div>
 <button class="fo-job" data-light ${shut?'disabled':''}><b>Post lookouts</b><strong>180 days</strong><small>${e(shut||['72 coins · 6 timber',paidFrom(w,post)].filter(Boolean).join(' · '))}</small></button>${post?askInstead(w,post):''}`:''}
 ${signals(w).map(p=>{const t=m.tiles[p.data.tile];return `<div class="fo-orders"><button data-tile="${t.id}">Post ${whereabouts(m,t)}</button> ${net.live.includes(t)?'Linked':'Cut off'} · ${tally(p.day-w.day, 'days')} left</div>`;}).join('')}
 <p>A warning adds <b>12 strength</b> to a responding force before morale and formation. If an estate falls, workers hide half the exposed grain.</p>
 <details><summary>How to read the hills ${disc('partly', '<p>Polybius describes fire signals in <i>Histories</i> 10.43–47. Ranges, posts and effects are invented.</p>')}</summary><p>Post on vacant public land or a tower within 30 parcels of the forum or a linked fire. Ridges, trees and buildings can block the signal. Towers see higher. A broken relay cuts off stations beyond it.</p><p>Watch estates and landings within 18 parcels in sight. A linked fire at least six parcels from the forum warns the town. Off-map villages are beyond reach.</p></details>
 </div></div></section>`;
 const root=body.querySelector('.sf'),canvas=root.querySelector('canvas');
 const refresh=tile=>{state.tile=tile;openSignals(body,w,state,issue,town);};
 loadCanvasArt(()=>{
  if(!canvas.isConnected)return;
  const at=drawSignalMap(canvas,w,net,preview,site,state.wide,focus);
  canvas.onclick=ev=>{
   const t=at(ev.offsetX*canvas.width/canvas.clientWidth,ev.offsetY*canvas.height/canvas.clientHeight);
   if(Number.isInteger(t?.estateId)){state.focus=t.estateId;refresh();}
   else if(t&&!full)refresh(t.id);
  };
 });
 root.querySelector('[data-focus]').onchange=ev=>{state.focus=ev.target.value===''?null:Number(ev.target.value);refresh();};
 root.querySelector('[data-wide]').onclick=()=>{state.wide=true;refresh(site?.id);};
 root.querySelector('[data-closeview]').onclick=()=>{state.wide=false;refresh(site?.id);};
 if(!full){
  root.querySelector('[data-best]').onclick=()=>refresh();
  for(const b of root.querySelectorAll('[data-cycle]'))b.onclick=()=>{
   const i=rank.findIndex(a=>a.tile===site?.id);
   refresh(rank[(i+rank.length+Number(b.dataset.cycle))%rank.length]?.tile);
  };
  root.querySelector('[data-light]').onclick=()=>{state.tile=undefined;issue({type:'signal',tile:site.id});};
 }
 body.scrollTop=top;
}
