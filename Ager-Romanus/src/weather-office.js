import art from './sky-art.js';
import {estimate,tendJobs,practices,term,wetColor,wetColors} from './furrows.js';
import {profile,localDay,windNames} from './local-weather.js';
import {hinterlandModel} from './hinterland-model.js';
import {ruralCulture} from './hinterland-detail.js';
import {paintSurvey,pointEstate} from './field-map.js';
import {dayLength} from './roman-day.js';
import {latitudeOf} from './scene-scale.js';
import {dayLabel,escapeHTML as e} from './view.js';
import {ico} from './icons.js';

export const skyName=d=>d.snow?'Snow':d.frost?'Frost':({fair:'Fair',dry:'Dry',rain:'Rain',storm:'Storm'})[d.sky];
const wind=d=>['Light','Steady','Brisk','Strong'][d.breeze]+' '+windNames[d.wind];
function chart(q){
 const points=[q.water,...q.days.map(d=>d.water)].map((v,i)=>[i*36,68-v*.63]);
 return `<svg viewBox="0 0 288 74" role="img" aria-label="Wetness over eight days, from ${q.water} to ${q.days.at(-1).water}">
 <rect y="5" width="288" height="26" fill="#4898bb29"/><rect y="40" width="288" height="28" fill="#d7873829"/>
 <path d="M0 31H288M0 40H288" stroke="#67472d70" stroke-dasharray="3,4"/>
 <polygon points="0,68 ${points.join(' ')} 288,68" fill="#3c85884d"/>
 <polyline points="${points.join(' ')}" fill="none" stroke="#195866" stroke-width="2.6"/>
 ${points.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3" stroke="#fff9db" fill="#154955"/>`).join('')}</svg>`;
}

// The Romans cut every day into twelve hours, so an hour grew and shrank with the season.
const hourLength=minutes=>{const share=Math.round(minutes/60*100-100);return Math.abs(share)<3?'the twelve hours of the day are of equal length with the night’s':`each of the twelve hours of daylight is ${Math.abs(share)}% ${share>0?'longer':'shorter'} than at the equinox`;};
export function openWeather(body,w,state,issue,town){
 const top=body.scrollTop,m=hinterlandModel(w),region=profile(w),today=localDay(w);
 const jobs=tendJobs(w),delay=state.delay??0,at=w.day+delay+1;
 const beds=w.estates.map(f=>estimate(w,f.id,'mulch',delay));
 const drains=w.estates.map(f=>estimate(w,f.id,'ditch',delay));
 const best=beds.filter(q=>!q.issue).sort((a,b)=>Math.max(b.benefit,drains[b.id].benefit)-Math.max(a.benefit,drains[a.id].benefit)||w.estates[a.id].soil-w.estates[b.id].soil)[0];
 const q=beds[state.id]??best??beds[0],farm=w.estates[q.id];
 const weather=Array.from({length:7},(_,i)=>localDay(w,w.day+1+i));
 const daylight=dayLength(latitudeOf(w),w.day);
 const end=at+term-1,when=d=>e(dayLabel(w,d));
 body.innerHTML=`<section class="fo wf">
 <header style="background-image:linear-gradient(90deg,#152532e8,transparent 71%),url(${art})">
 <small>${e(town)} · ${region.region}</small>
 <b>${skyName(today)} today</b>
 <span>${wind(today)} wind · ${hourLength(daylight.hourMinutes)}</span>
 </header>
 <div class="wf-days" aria-label="Select first working day">${weather.map((d,i)=>`<button data-delay="${i}" aria-pressed="${i===delay}" title="${wind(d)} wind · Begin work ${when(w.day+i+1)}">
 ${ico(d.sky==='dry'?'drought':d.sky,29)}<span>${when(w.day+1+i)}<small>${skyName(d)} · ${windNames[d.wind]}</small></span></button>`).join('')}</div>
 <div class="fo-layout">
 <div class="fo-desk">
 <div class="wf-sheet">
 <canvas aria-label="Select an estate to inspect soil wetness"></canvas>
 <div class="wf-front" aria-hidden="true"></div>
 <div class="wf-sky"></div>
 </div>
 <div class="wf-time"><button data-play aria-label="Play forecast">▶</button><input type="range" min="0" max="8" value="0" aria-label="Forecast day"/><output></output></div>
 <div class="fo-key">${wetColors.map((c,i)=>`<span><i style="background:${c}"></i>${['Parched','Dry','Balanced','Damp','Saturated'][i]}</span>`).join('')}</div>
 <p class="wf-note">${region.land}</p></div>
 <div class="fo-desk">
 <div class="fo-pick"><select aria-label="Choose holding">${w.estates.map(f=>`<option value="${f.id}" ${q.id===f.id?'selected':''}>${f.id+1} · ${e(f.name)}</option>`).join('')}</select><button data-best>Best site</button></div>
 <div class="fo-detail"><small>Choose a start date above · ${jobs.length} of 2 crews booked</small>
 <h3>${when(at)} – ${when(end)}</h3>
 <div class="fo-facts"><span>Soil <b>${farm.soil}/100</b></span><span>Wetness <b>${q.water} → ${q.days.at(-1).water}</b></span></div>
 ${chart(q)}
 <small>Estimated soil gain · ${q.days.filter(d=>d.rain).length} wet days</small>
 ${[q,drains[q.id]].map(a=>`<button class="fo-job" data-do="${a.task}" ${a.issue||!a.benefit?'disabled':''}><b>${practices[a.task]} · +${a.benefit}</b><strong>${a.fee} coins</strong><small>${a.issue||(!a.benefit?'No gain forecast':a.task==='mulch'?'Cover dry ground to slow evaporation':'Carry excess water off the fields')}</small></button>`).join('')}
 ${jobs.map(j=>`<p class="fo-active">${j.data.estate+1} · ${practices[j.data.task]} · ${term-j.data.elapsed} days left · ${j.data.score} points</p>`).join('')}
 <div class="fo-orders"><button data-overlay="wetness">Town wetness</button><button data-action="survey-fields" data-estate="${q.id}">Field survey</button></div>
 <details><summary>Reading the weather</summary><p>Wetness is an index. The map estimates ten days of moisture on each holding’s terrain band. Low ground dries slowly. This projection holds the annual outlook steady. A new farming year can change it.</p><p>Booked crews follow actual weather for eight days. Straw earns two points below 45 wetness, ditch work two above 58. Otherwise moderate ground from 35 to 65 earns one. Frost halts work. Each three points add one soil strength, up to 100. Stronger soil improves future yields.</p><p>Seasonal weights and winds are illustrative. The terrain survey uses modern relief and reconstructed coastlines. Estate boundaries are schematic.</p></details>
 </div></div></div></section>`;
 const root=body.querySelector('.wf'),canvas=root.querySelector('canvas');
 const slider=root.querySelector('input'),play=root.querySelector('[data-play]'),front=root.querySelector('.wf-front');
 const marked=new Map(jobs.map(j=>[j.data.estate,j]));
 let timer;
 function show(step){
  const day=at+step-1,d=step?q.days[step-1]:localDay(w,day);
  const values=beds.map(a=>step?a.days[step-1].water:a.water);
  paintSurvey(canvas,m,ruralCulture(w),'moisture',q.id,values.map(wetColor),marked);
  front.dataset.sky=d.snow?'snow':d.sky;
  front.style.setProperty('--drift',(-Math.sin(d.wind*Math.PI/4)*34)+'px');
  root.querySelector('.wf-sky').textContent=when(day)+' · '+skyName(d)+' · '+wind(d);
  slider.value=step;
  root.querySelector('output').textContent='Wetness '+values[q.id];
 }
 function stop(){
  clearInterval(timer);timer=null;play.textContent='▶';play.setAttribute('aria-label','Play forecast');
 }
 play.onclick=()=>{
  if(timer){stop();return;}
  if(Number(slider.value)===term)show(0);
  play.textContent='Ⅱ';play.setAttribute('aria-label','Pause forecast');
  timer=setInterval(()=>{
   if(!root.isConnected){stop();return;}
   show(Number(slider.value)+1);
   if(Number(slider.value)===term)stop();
  },850);
 };
 slider.oninput=()=>{stop();show(Number(slider.value));};
 show(0);
 const refresh=id=>{state.id=id;openWeather(body,w,state,issue,town);};
 canvas.onclick=ev=>{const f=pointEstate(canvas,m,ev);if(f)refresh(f.id);};
 root.querySelector('select').onchange=ev=>refresh(Number(ev.target.value));
 root.querySelector('[data-best]').onclick=()=>refresh();
 for(const b of root.querySelectorAll('[data-delay]'))b.onclick=()=>{state.delay=Number(b.dataset.delay);refresh(q.id);};
 for(const b of root.querySelectorAll('[data-do]'))b.onclick=()=>{state.id=q.id;issue({type:'furrow',estate:q.id,task:b.dataset.do,delay});};
 body.scrollTop=top;
}
