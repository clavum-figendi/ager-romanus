import wayfarers from './wayfarers.js';
import reapers from './reapers.js';
import {paintSurvey,pointEstate,palette} from './field-map.js';
import {fieldQuote,fieldJobs,tasks} from './field-work.js';
import {fieldLabor,workOutlook} from './agriculture-work.js';
import {cropName} from './crop-calendars.js';
import {hinterlandModel} from './hinterland-model.js';
import {ruralCulture} from './hinterland-detail.js';
import {dayLabel,escapeHTML as esc} from './view.js';
import {newContracts} from './contracts.js';
import {ways} from './ask-instead.js';

const layers={crops:'Crops',soil:'Soil',work:'Labour',access:'Access'};
const legends={
 crops:[['#98ae54','Growing'],['#ebbc46','Ripening'],['#c79960','Stubble'],['#4c8059','Other crops']],
 soil:palette.map((p,i)=>[p,['Below 85','85–89','90–95','96–100'][i]]),
 work:[...palette.map((p,i)=>[p,['Below 70%','70–89%','90–99%','100%'][i]]),['#b8ab93','Other']],
 access:[[palette[0],'No cart road'],[palette[3],'Road to town']]
};
function phases(w,farm,r){
 if(!r)return '';
 return [['Sow','sow',r.sowStart,r.sowEnd],['Tend','tend',r.sowEnd+1,r.harvestDay-15],['Reap','harvest',r.harvestDay-14,r.harvestDay]]
  .map(([label,key,start,end])=>{
   const due=(end-start+1)*farm.labor*100;
   const percent=due?Math.floor(100*r[key]/due):0;
   return `<div class="fo-phase"><span>${label}</span><progress max="100" value="${percent}"></progress><span>${percent}%</span><small>by ${esc(dayLabel(w,end))}</small></div>`;
  }).join('');
}
function location(model,farm){
 if(!model.geo)return 'Illustrative holding';
 const {geo}=model,dx=farm.x-geo.town.x,dy=farm.y-geo.town.y;
 const bearing=['north','north-east','east','south-east','south','south-west','west','north-west'][(Math.round(Math.atan2(dx,-dy)*4/Math.PI)+8)%8];
 const metres=Math.hypot(dx,dy)*5;
 const feet=geo.inDem&&Math.round(geo.elevation(...geo.unproject(farm.x,farm.y))/.296);
 return `${(metres/1480).toFixed(1)} Roman miles ${bearing} of town`+(geo.inDem?` · ${feet<5?'at sea level':`about ${feet} feet above the sea`}`:'');
}
export function openFields(root,w,state,issue,visit){
 const m=hinterlandModel(w),contracts=newContracts(w);
 const jobs=new Map(fieldJobs(w).map(j=>[j.data.estate,j]));
 const ratio=contracts?fieldLabor(w):0;
 const crops=new Map(w.logistics.crops.map(a=>[a.estate,a]));
 const work=m.estates.map(e=>{
  const j=jobs.get(e.id);
  return workOutlook(w,crops.get(e.id),ratio,j?.data.task==='hands'?j.day:0);
 });
 if(!m.estates[state.id])state.id=m.estates.reduce((a,b)=>a.soil<=b.soil?a:b).id;
 root.innerHTML=`<section class="fo">
  <header style="background-image:linear-gradient(90deg,#211609ed,transparent 79%),url(${reapers})">
  <small>${esc(m.region.season)} · ${esc(dayLabel(w,w.day))}</small>
  <b>${esc(m.city.name)}</b><span>${m.estates.length} holdings · ${jobs.size} of 3 contractors busy</span></header>
  <div class="fo-layout"><div><div class="fo-layers">${Object.entries(layers).map(([k,name])=>k==='work'&&!contracts?'':`<button data-layer="${k}">${name}</button>`).join('')}</div>
  <div class="fo-sheet">${m.geo?.place.id==='ostia'?`<i class="fo-ship" style="background-image:url(${wayfarers})" aria-hidden="true"></i>`:''}<canvas aria-label="Estate map. Choose a numbered plot or use the estate list."></canvas></div><div class="fo-key"></div>
  </div><section class="fo-desk"><div class="fo-pick"><button aria-label="Previous holding" data-shift="-1">‹</button><select aria-label="Holding">${m.estates.map(e=>`<option value="${e.id}">${e.id+1} · ${esc(e.name)}${jobs.has(e.id)?' •':''}</option>`).join('')}</select><button aria-label="Next holding" data-shift="1">›</button></div><div class="fo-detail"></div></section></div>
  <div class="fo-orders">${[...jobs].map(([id,j])=>`<button data-job="${id}">${id+1} · ${esc(tasks[j.data.task])} · ${j.day-w.day} days left</button>`).join('')}</div>
  <details><summary>Reading the survey · historical notes</summary>
  <p>${m.geo?'North is up. This window spans 9 × 6.8 km. Distances are straight lines. '+(m.geo.inDem?m.geo.contourStep+' m contours use modern terrain. Ancient watercourses and marsh boundaries are approximate.':'Relief is illustrative.'):'This town uses a schematic district.'} The holdings and access tracks are reconstructed. ${m.geo?.irregular?'Agyrium keeps irregular plots.':m.geo?'The 710 m grid represents a centuria of 20 by 20 actus. A holding symbol does not imply ownership of a whole centuria.':''}</p>
  <p>Cato, <i>On Agriculture</i> 36, describes spreading manure. Varro, <i>On Agriculture</i> 1.17, mentions hired labour at busy times. These texts postdate the earliest campaigns. Public contracts, their duration and soil scores are game rules.</p>
  <p>Three contractors are available. Four hired hands can make up missed work in the current phase. Manure raises soil by up to six points. Road access shortens delivery. Seed aid transfers public grain to the holding.</p>
  <p>Work forecasts use today’s available labour and seed through harvest. They estimate the share of potential grain yield supported by field work alone. Soil, weather, animals and tools still matter. The illustrated tracks are for orientation. Access uses the town’s working road network.</p></details></section>`;
 const find=s=>root.querySelector(s),canvas=find('canvas'),select=find('select');
 function redraw(){
  const farm=m.estates[state.id],a=crops.get(farm.id),r=a?.work,j=jobs.get(farm.id);
  select.value=String(farm.id);
  for(const button of root.querySelectorAll('[data-layer]'))button.setAttribute('aria-pressed',String(button.dataset.layer===state.layer));
  paintSurvey(canvas,m,ruralCulture(w),state.layer,state.id,work,jobs);
  find('.fo-key').innerHTML=legends[state.layer].map(([color,label])=>`<span><i style="background:${color}"></i>${label}</span>`).join('');
  const estimate=r?workOutlook(w,a,ratio,w.day+15):null;
  const offers=Object.entries(tasks).flatMap(([task,name])=>{
   const q=fieldQuote(w,farm.id,task);
   if(task==='seed'&&(!q.seed||w.constitution)||task==='hands'&&!r||j&&task!=='seed')return [];
   const terms=task==='manure'?`+${Math.min(6,100-farm.soil)} soil · ${q.days} days`:task==='hands'?(estimate===work[farm.id]?'15 days · no projected gain at today’s staffing':`15 days · labour forecast ${work[farm.id]}% → ${estimate}%`):'Cover the sowing shortfall';
   return [{command:{type:'field',estate:farm.id,task},does:`data-task="${task}"`,name,price:q.seed?q.seed+' grain':q.coins+' coins',terms}];
  });
  find('.fo-detail').innerHTML=`<small>${location(m,farm)}</small>
   <div class="fo-facts"><span>Soil <b>${farm.soil}/100</b></span><span>${farm.connected?'Road linked':'Cart road needed'}</span></div>
   <b>${esc(w.content.crops[farm.crop]?cropName(w.content.crops[farm.crop]):farm.crop)} · ${esc(farm.production.stage)}</b>
   <p>${esc(farm.ownerName)} · ${farm.labor} hands</p>
   ${phases(w,farm,r)}
   ${r?`<p>Seed sown · ${r.seedSpent} of ${w.estates[farm.id].seed}<br>Labour forecast · <b>${work[farm.id]}% of potential yield</b></p>`:''}
   ${j?`<p class="fo-active">${tasks[j.data.task]} · finishes ${esc(dayLabel(w,j.day))}</p>`:''}
   ${!contracts?'Seasonal contracts require the current living rules.':offers.length?ways(w,offers):''}
   <button class="secondary" data-visit>Visit holding →</button>`;
 }
 canvas.onclick=ev=>{const farm=pointEstate(canvas,m,ev);if(farm){state.id=farm.id;redraw();}};
 select.onchange=()=>{state.id=+select.value;redraw();};
 find('.fo').onclick=ev=>{
  const b=ev.target.closest('button');
  if(!b)return;
  ev.stopPropagation();
  if(b.dataset.task){issue({type:'field',estate:state.id,task:b.dataset.task});return;}
  if(b.hasAttribute('data-visit'))return visit(state.id);
  if(b.dataset.layer)state.layer=b.dataset.layer;
  if(b.dataset.job)state.id=+b.dataset.job;
  if(b.dataset.shift)state.id=(state.id+m.estates.length+Number(b.dataset.shift))%m.estates.length;
  redraw();
 };
 redraw();
}
