import { tally } from './number-words.js';
import lamps from './lamps.js';
import {ways} from './ask-instead.js';
import {watchModel} from './watch-model.js';
import {paintWatch} from './watch-map.js';
import {canPost,crews,duties} from './quarter.js';
import {fightIssue,BUCKET_CHAIN} from './fire.js';
import {canvasArtReady,loadCanvasArt} from './city-sprites.js';
import {dayLabel,escapeHTML as e,whereabouts,forumOf} from './view.js';
import {disc} from './surety.js';

export const localBrief=Object.freeze({
 ostia:'The fort stood south of the lower Tiber. Salt workings and shallow lagoons lay behind a shoreline much closer to the town than today.',
 agyrium:'The summit of Agyrium commands the Chrysas valley in the Sicilian interior. The river lies far below the houses.',
 cosa:'The walls follow a limestone headland above the lagoon and Portus Cosanus. The port and the high town occupy very different ground.',
 tarracina:'Watch the reed beds west of the height. Boats draw up on open sand and the track east climbs the ridge.',
 'fregellae-328':'Below the colony the Liris runs south to meet the Trerus. A watch on the high bank can see who comes up from the crossing.',
 fregellae:'A plateau stands in the angle where the Trerus comes into the Liris. The Via Latina crosses the Liris just above it.',
 'alba-fucens':'Alba stands high above the Fucine basin. Before modern drainage the lake filled much of the plain below.',
 paestum:'Poseidonia sits on a travertine shelf between the sea and the mountains. Strabo describes the marshes formed by a nearby stream.',
 placentia:'The plain south of the Padus is low and nearly level. The Trebia approaches the river from the Apennines to the west.',
 brundisium:'Two long harbour arms shelter the approaches to the town on the Adriatic. A narrow neck separates the inner waters from the outer harbour.',
 aquileia:'The Natiso linked low-lying Aquileia with the head of the Adriatic. Marshes surrounded the settlement long before the modern lagoon took shape.',
 tarraco:'The stronghold crowns the coastal hill. The lower town descends toward the harbour and the mouth of the Tulcis.',
 puteoli:'The settlement overlooks a sheltered volcanic bay. The Lucrine and Avernian lakes lie west of the port.',
 carteia:'The town occupied a rise beside the Guadarranque estuary at the head of the bay, facing the Strait of Gibraltar.',
 narbo:'The Atax connected Narbo to a broad lagoon. Its former course and the ancient shoreline differ from the modern river and coast.',
 corinth:'The terrace beneath Acrocorinth stands inland. Lechaeum on the Corinthian Gulf and Cenchreae on the Saronic Gulf served different seas.',
 carthage:'Byrsa rises between the coastal plain and the harbour district. The lake of Tunis shelters the southern approach.',
 palma:'The settlement faces the great bay on the south-west of the island. Water descends from the high ground through seasonal channels.',
 sinope:'The town occupies the neck of a Black Sea peninsula. Ships could shelter on opposite sides in different winds.',
 lugdunum:'The early colony occupied the heights above the Arar. The low confluence with the Rhodanus lay below the plateau.',
 luna:'The town stands on low ground between the Macra and the sea, with a harbour basin below its wall. The shore ran much closer than today.',
 copia:'The plain between the Crathis and the Sybaris is nearly flat, and both rivers flood it. The older cities lie deep under their mud.',
 turris:'The settlement faces north over the gulf, east of the river mouth. A shallow lagoon lies behind the beach towards the east.',
 buthrotum:'The town fills a low hill with water on three sides. The channel below it joins Lake Pelodes to the strait of Corcyra.',
 aleria:'The town holds the north end of a low plateau. The Rhotanus bends round its foot on two sides, and a salt lagoon lies behind the beach to the north-east.',
 equestris:'The town stands on a flat-topped hill above the lake, with a stream in a ravine on either side. The Jura shuts the whole north-west.',
 muranum:'One cone of rock stands in the basin, with mountains on three sides. The road comes down from the pass, goes by below the village and leaves under the ridge to the east.'
});
const labels={fire:'Fire',flood:'High water',fever:'Fever'};
export const watchAvailable=w=>Object.keys(duties).some(k=>canPost(w,k));

export function openWatch(body,w,state,issue,name){
 const available=Object.keys(duties).filter(k=>canPost(w,k));
 if(!available.length){body.textContent='No crew can be posted: this campaign was begun without spreading fires, floods or fever.';return;}
 if(!available.includes(state.duty))state.duty=available[0];
 const jobs=crews(w),map=w.map,forum=forumOf(map);
 const brief=localBrief[w.options.scenario]??localBrief[w.geography?.placeId]??'This settlement follows the ground laid out at its foundation.';
 body.innerHTML=`<section class="fo nw">
 <header style="background-image:linear-gradient(90deg,#0b1826ef,transparent 58%),url(${lamps})">
 <small>${e(dayLabel(w,w.day))} · ${e(w.weather)}</small><b>${e(name)}</b>
 <span>${jobs.length} of 2 crews posted · ${w.fires?.length??0} fires</span></header>
 <div class="fo-orders">${jobs.map(({data,day})=>`<button data-post="${data.tile}" data-work="${data.duty}">✓ ${duties[data.duty].name} · ${tally(day-w.day-1, 'days')} left</button>`).join('')}</div>
 <div class="fo-layout"><div>
 <div class="fo-layers">${available.map(k=>`<button data-duty="${k}">${labels[k]}</button>`).join('')}<button data-wide></button><button data-zoom aria-label="Toggle street detail"></button></div>
 <canvas width="1150" height="820" aria-label="Town watch map. Pick a street or a building."></canvas>
 <div class="fo-key"></div>
 <p class="fo-note">${e(brief)}</p></div>
 <div class="fo-desk"><div class="fo-pick"><button data-next="-1" aria-label="Previous exposed building">‹</button><select aria-label="Watch station"></select><button data-next="1" aria-label="Next exposed building">›</button></div>
 <div class="fo-detail" aria-live="polite"></div></div></div>
 <details><summary>How the watch works ${disc('partly', '<p>Vitruvius, <i>On Architecture</i> 1.4, discusses siting towns near marshes. Livy 39.14 describes fire precautions in Rome in 186 BCE. The paid neighbourhood crews, care benefits and terms are invented. The plan follows your campaign parcels at a compressed scale.</p>')}</summary>
 <p>Click a street or building. Use ＋ to inspect the street and Whole town to see outlying roads. Named waters appear on matching surveyed plans. The outline shows eight steps of travel. A street costs one step, other ground two, and climbing costs one extra. The crew avoids marsh and crosses water only on a road. Reach changes with the streets. Two crews doing the same work never double the effect.</p>
 <p>Fire scores measure susceptibility to neighbouring flames. The chance of spread also depends on the blaze’s intensity. Bank work protects low buildings next to water. Fever affects low houses in marsh country or within three parcels of marsh during the late part of the growing season.</p></details></section>`;
 const root=body.querySelector('.nw'),find=s=>root.querySelector(s),canvas=find('canvas'),select=find('select');
 let model,hit;
 // The list names what is in danger; every other building and street is picked on the plan, and joins the list while it is chosen.
 const option=id=>{
  const t=map.tiles[id];
  return `<option value="${id}">${model.risk.has(id)?'◆ ':''}${e(t.building?model.defs[t.building.type]?.name??t.building.type:'Street')} · ${whereabouts(map,t,forum)}</option>`;
 };
 function change(){
  model=watchModel(w,state.duty);
  const ids=new Set([...model.hot,...model.posts.map(t=>t.id)]);
  if(!ids.has(state.id))state.id=(state.duty==='fire'?model.fires.keys().next().value:null)??model.best??model.hot[0]??model.posts[0]?.id;
  if(!map.tiles[state.id]){root.textContent='No watch stations remain.';return;}
  select.innerHTML=model.hot.map(option).join('');
  state.focus=state.id;
  redraw();
 }
 function redraw(){
  const {id,duty}=state,t=map.tiles[id],task=duties[duty],q=model.preview(id);
  if(!select.querySelector(`[value="${id}"]`))select.insertAdjacentHTML('afterbegin',option(id));
  select.value=String(id);
  for(const b of root.querySelectorAll('[data-duty]'))b.setAttribute('aria-pressed',String(b.dataset.duty===duty));
  for(const b of root.querySelectorAll('[data-next]'))b.disabled=!model.hot.length;
  find('[data-wide]').textContent=state.wide?'Close view':'Whole town';
  find('[data-zoom]').textContent=state.zoom&&!state.wide?'Zoom out':'Zoom in';
  hit=paintWatch(canvas,w,model,state,q.reach);
  find('.fo-key').innerHTML=`<span><i style="background:${task.ink}"></i>${model.hot.length} exposed</span><span><i style="background:#74efc1"></i>Covered</span><span>○ Station · outline shows reach</span>`;
  const f=model.fires.get(id),fight=f&&fightIssue(w,{tile:id});
  const risk=!t.building?'Crew station':model.risk.has(id)?duty==='fire'?'Fire score '+model.risk.get(id)+'/40':'Exposed':'Outside current exposure';
  const blazing=[...model.fires.keys()];
  find('.fo-detail').innerHTML=`
   ${blazing.length?`<button class="secondary" data-blaze>Find fire · ${blazing.length} burning</button>`:''}
   ${f?`<p class="fo-active">Flames · ${f.intensity}/5</p><button class="fo-job" data-fight ${fight?'disabled':''}>Send a bucket chain<small>${e(fight||BUCKET_CHAIN.coins+' coins · needs '+BUCKET_CHAIN.labor+' hands')}</small></button>`:''}
   <small>${t.building?'Condition '+t.building.condition+'%':'Street'} · ${whereabouts(map,t,forum)} · ${risk}</small>
   <div class="fo-facts"><b>${task.name}</b><span>${tally(model.term, 'days')}</span></div>
   <b class="fo-count">${q.count}</b> newly covered ${q.count===1?'building':'buildings'}
   <p>${q.detail}</p>
   ${duty!=='fire'?`<small>Reviews · ${model.dates.map(d=>e(dayLabel(w,d))).join(' and ')}</small>`:''}
   ${ways(w,[{command:{type:'quarter',duty,tile:id},does:'data-hire-watch',name:'Post crew',price:tally(task.fee,'coins'),terms:'Through '+dayLabel(w,w.day+model.term),why:q.idle}])}
   ${duty==='fire'&&t.road&&w.civic?`<button class="secondary" data-action="patrol-start" data-station="${id}">Walk from here to another street</button>`:''}
   <button class="secondary" data-best ${model.best===null||model.best===id?`disabled title="${model.best===null?'Nothing is exposed now.':'This is the place that covers most.'}"`:''}>Find strongest coverage</button>
   <button class="secondary" data-tile="${id}">Show on the map</button>
   <p class="fine-print">Use the arrows to cycle through exposed buildings. A new assignment lasts two monthly reviews.</p>`;
 }
 function focus(id){state.focus=state.id=id;state.wide=false;redraw();}
 select.onchange=()=>focus(+select.value);
 canvas.onclick=ev=>{
  const t=hit?.(ev);if(!t)return;
  if(model.posts.some(p=>p.id===t.id)){state.id=t.id;if(state.wide)focus(t.id);else redraw();}
  else if(state.wide||state.zoom){
   const nearest=model.posts.reduce((a,b)=>Math.hypot(a.x-t.x,a.y-t.y)<=Math.hypot(b.x-t.x,b.y-t.y)?a:b);
   focus(nearest.id);
  }
 };
 root.onclick=ev=>{
  const b=ev.target.closest('button');
  if(!b||b.dataset.tile!==undefined||b.dataset.action)return;
  ev.stopPropagation();
  const d=b.dataset;
  if(d.duty||d.work){state.duty=d.duty||d.work;state.id=d.work?+d.post:undefined;state.wide=false;change();return;}
  if('zoom' in d){state.zoom=state.wide||!state.zoom;state.wide=false;state.focus=state.id;redraw();return;}
  if('wide' in d){state.wide=!state.wide;state.focus=state.id;redraw();return;}
  if('best' in d)return focus(model.best);
  if('hireWatch' in d)return issue({type:'quarter',duty:state.duty,tile:state.id});
  if('fight' in d)return issue({type:'fire.fight',tile:state.id});
  if('blaze' in d){const ids=[...model.fires.keys()];state.id=ids[(ids.indexOf(state.id)+1)%ids.length];state.duty='fire';state.wide=false;change();return;}
  if(d.next){const list=model.hot,i=list.indexOf(state.id);focus(list[(i<0?(+d.next<0?list.length-1:0):i+Number(d.next)+list.length)%list.length]);}
 };
 change();
 if(!canvasArtReady())loadCanvasArt(()=>{if(canvas.isConnected)redraw();});
}
