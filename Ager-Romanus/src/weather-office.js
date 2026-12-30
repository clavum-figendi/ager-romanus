import {renderWater} from './panel-engine.js';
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
import {tally} from './number-words.js';
import {refusal,ways} from './ask-instead.js';
import {dayCard} from './panel-visuals.js';
import {disc} from './surety.js';

export const skyName=d=>d.snow?'Snow':d.frost?'Frost':({fair:'Fair',dry:'Dry',rain:'Rain',storm:'Storm'})[d.sky];
const wind=d=>['Light','Steady','Brisk','Strong'][d.breeze]+' '+windNames[d.wind];
function chart(q){
 return renderWater([q.water,...q.days.map(d=>d.water)]);
}

// The Romans cut every day into twelve hours, so an hour grew and shrank with the season.
const hourLength=minutes=>{const share=Math.round(minutes/60*100-100);return Math.abs(share)<3?'the twelve hours of the day are of equal length with the night’s':`each of the twelve hours of daylight is ${Math.abs(share)}% ${share>0?'longer':'shorter'} than at the equinox`;};
/** A day on a narrow tile: the Roman date may be broken before the day it is counted from, and the date of our calendar has a line of its own. */
const tile=(w,day)=>{const [roman,ours]=dayLabel(w,day).split(' (');return `${e(roman.replace(/\u00a0(?=Kal|Non|Id)/,' '))}<small>${e(ours.slice(0,-1))}</small>`;};
export function openWeather(body,w,state,issue,town){
 const top=body.scrollTop,m=hinterlandModel(w),region=profile(w),today=localDay(w);
 const jobs=tendJobs(w),delay=state.delay??0,at=w.day+delay+1;
 const beds=w.estates.map(f=>estimate(w,f.id,'mulch',delay));
 const drains=w.estates.map(f=>estimate(w,f.id,'ditch',delay));
 const best=beds.filter(q=>!refusal(w,{type:'furrow',estate:q.id,task:'mulch',delay})).sort((a,b)=>Math.max(b.benefit,drains[b.id].benefit)-Math.max(a.benefit,drains[a.id].benefit)||w.estates[a.id].soil-w.estates[b.id].soil)[0];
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
 ${dayCard(w,'clepsydra',true)}
 <div class="wf-days" aria-label="Select first working day">${weather.map((d,i)=>`<button data-delay="${i}" aria-pressed="${i===delay}" title="${wind(d)} wind · Begin work ${when(w.day+i+1)}">
 ${ico(d.sky==='dry'?'drought':d.sky,29)}<span>${tile(w,w.day+1+i)}<small>${skyName(d)} · ${windNames[d.wind]}</small></span></button>`).join('')}</div>
 <div class="fo-layout">
 <div class="fo-desk">
 <div class="wf-sheet">
 <canvas aria-label="Select an estate to inspect soil wetness"></canvas>
 <div class="wf-front" aria-hidden="true"></div>
 <div class="wf-sky"></div>
 </div>
 <div class="wf-time"><button data-play aria-label="Play forecast">${ico('play',20)}</button><input type="range" min="0" max="8" value="0" aria-label="Forecast day"/><output></output></div>
 <div class="fo-key">${wetColors.map((c,i)=>`<span><i style="background:${c}"></i>${['Parched','Dry','Balanced','Damp','Saturated'][i]}</span>`).join('')}</div>
 <p class="fo-note">${region.land}</p></div>
 <div class="fo-desk">
 <div class="fo-pick"><select aria-label="Choose holding">${w.estates.map(f=>`<option value="${f.id}" ${q.id===f.id?'selected':''}>${f.id+1} · ${e(f.name)}</option>`).join('')}</select><button data-best>Best site</button></div>
 <div class="fo-detail"><small>Choose a start date above · ${jobs.length} of 2 crews booked</small>
 <h3>${when(at)} – ${when(end)}</h3>
 <div class="fo-facts"><span>Soil <b>${farm.soil}/100</b></span><span>Wetness <b>${q.water} → ${q.days.at(-1).water}</b></span></div>
 ${chart(q)}
 <small>Estimated soil gain · ${q.days.filter(d=>d.rain).length} wet days</small>
 ${ways(w,[q,drains[q.id]].map(a=>({command:{type:'furrow',estate:q.id,task:a.task,delay},does:`data-do="${a.task}"`,name:`${practices[a.task]} · +${a.benefit}`,price:tally(a.fee,'coins'),why:a.benefit?'':'No gain forecast',terms:a.task==='mulch'?'Cover dry ground to slow evaporation':'Carry excess water off the fields'})))}
 ${jobs.map(j=>`<p class="fo-active">${j.data.estate+1} · ${practices[j.data.task]} · ${term-j.data.elapsed} days left · ${j.data.score} points</p>`).join('')}
 <div class="fo-orders"><button data-overlay="wetness">Town wetness</button><button data-action="survey-fields" data-estate="${q.id}">Field survey</button></div>
 <details><summary>Reading the weather ${disc('inferred', '<p>The survey uses modern relief and reconstructed coastlines. Seasonal weights and winds are illustrative, the boundaries of the estates schematic.</p>')}</summary><p>Wetness is an index. The map estimates ten days of moisture on each holding’s terrain band. Low ground dries slowly. This projection holds the annual outlook steady. A new farming year can change it.</p><p>Booked crews follow actual weather for eight days. Straw earns two points below 45 wetness, ditch work two above 58. Otherwise moderate ground from 35 to 65 earns one. Frost halts work. Each three points add one soil strength, up to 100. Stronger soil improves future yields.</p></details>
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
  clearInterval(timer);timer=null;play.innerHTML=ico('play',20);play.setAttribute('aria-label','Play forecast');
 }
 play.onclick=()=>{
  if(timer){stop();return;}
  if(Number(slider.value)===term)show(0);
  play.innerHTML=ico('pause',20);play.setAttribute('aria-label','Pause forecast');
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
