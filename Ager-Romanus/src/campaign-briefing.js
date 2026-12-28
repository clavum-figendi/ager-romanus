import {hearingLink} from './hearing-ui.js';
import {planNote} from './period-notes.js';
import {campaignGoals} from './lessons.js';
import {invitation} from './seal-ui.js';
import {yearLabel} from './civil-calendar.js';
import {roleOf} from './polity-ui.js';
import {district} from './market-day.js';
import {localDay} from './local-weather.js';
import {districtNote} from './district.js';
import {getContent} from './sim.js';
import {frontierLandscape,frontierPanorama,sicilyPanorama,FRONTIER_ART_LICENSE} from './frontier-art.js';
import {installBriefingStyles} from './campaign-briefing-styles.js';
import {ico} from './icons.js';
import {charterOf,imagined} from './founding.js';
import {deedsFor} from './living.js';
import {TOWNS,eraOf,townOf} from './towns.js';
import {campaignPainting,settingPicture} from './campaign-art.js';
import {escapeHTML as e} from './view.js';
const art=`<svg viewBox="0 0 960 260" role="img" aria-label="The Tiber, fields and a Roman town"><defs><linearGradient id="dawn" x2="0" y2="1"><stop stop-color="#263f53"/><stop offset="1" stop-color="#e4bc7a"/></linearGradient></defs><path fill="url(#dawn)" d="M0 0h960v260H0z"/><circle cx="750" cy="62" r="34" fill="#efc66a"/><path fill="#77846a" d="M0 160Q180 15 350 150T670 125T960 110V260H0"/><path fill="#b5a167" d="M0 205Q260 95 510 192T960 164V260H0"/><path fill="#657b67" d="M0 240l370-83 50 22-320 81zm190 20l300-66 50 20-200 46"/><path fill="#597f89" d="M580 260q-110-65 60-102-84 56 96 102"/><g fill="#e7d3a6" stroke="#8c6650" stroke-width="3"><path d="M125 147h130v63H125zM300 162h72v49h-72zM710 139h110v71H710z"/><path fill="#a75e40" d="M112 147l78-34 78 34zm176 15l47-27 47 27zm410-23l66-35 68 35z"/><path d="M148 174h18v36h-18zm38 0h18v36h-18zm38 0h18v36h-18z"/></g><g stroke="#384d42" stroke-width="8" stroke-linecap="round"><path d="M70 184v-35m795 45v-36m34 25v-35"/></g><g fill="#3f5f48"><ellipse cx="70" cy="143" rx="23" ry="17"/><ellipse cx="868" cy="154" rx="22" ry="18"/><ellipse cx="900" cy="144" rx="18" ry="17"/></g></svg>`;
// Three goals per campaign: an icon, a two-word headline and one plain sentence.
const GOALS={
 cosa:[['shield','Hold the hill','Hold Cosa, a walled Latin colony above the sea in coastal Etruria.'],['fish','Work the sea','Fish, salt and ship goods along the coast when weather and freight allow.'],['grain','Feed the town','Keep households fed through good harvests and timely public works.']],
 fregellae:[['road','Hold the crossing','Keep the colony on its plateau where the Liris and Sacco meet.'],['military','Answer the dilectus','Send Rome its contingents without stripping the harvest of hands.'],['granary','Store the harvest','Link farms by road and fill the stores before the lean months.']],
 ...Object.fromEntries(Object.values(TOWNS).filter(t=>t.briefing).map(t=>[t.place,t.briefing])),
 'sicily-agyrium':[['council','Serve the town','Govern a Sicilian grain town under Roman rule, with limited powers.'],['landing','Pay the tithe','Send the lawful grain remittance to Syracuse: it needs reserves, freight and an open route.'],['grain','Protect the farmers','Shield farmers and landholders from hunger and from greedy officials.']],
 harbor:[['landing','Keep the port open','Keep Ostia’s landings working between inland estates and sea merchants.'],['water','Read the river','River levels and closures can turn a cheap journey into a costly detour.'],['granary','Fill the stores','Balance public reserves against private trade.']],
 'wartime-218':[['military','War with Carthage','Carthage is at war with Rome; the routes that feed Ostia are under strain.'],['granary','Stock up','Build reserves before demands arrive: levies take workers at harvest time.'],['council','Govern within the law','Spend, negotiate and adapt within the powers of your office.']],
};
const goalsFor=(w,key,s)=>{if(w.constitution)return campaignGoals(w).goals.map(g=>({icon:{bread:'bread',name:'laurel',friends:'people',chosen:'sella',service:'military',settlers:'estate',homes:'estate',charter:'council',walls:'shield',store:'granary',tithe:'grain',trade:'amphora'}[g.id]??'target',title:{bread:'Bread',name:'A good name',friends:'Friends',chosen:'Office',service:'Trust',settlers:'Land for the new families',homes:'Land for the settlers',charter:'A charter',walls:'Walls',store:'The store',tithe:'The tithe',trade:'Trade'}[g.id],text:g.text+'.'}));const deeds=deedsFor(w);return deeds.length?deeds.map(d=>({icon:d.icon,title:d.title,text:d.text,points:d.points})):(GOALS[key]||[['forum','Your office',`${s?.geography||'Latium'}. You control public works; households and farms decide for themselves.`],['grain','Feed the town','Watch grain, households and the harvest calendar.'],['road','Lay streets','Carts, carriers and watchmen follow the streets that lead to your forum.']]).map(([icon,title,text])=>({icon,title,text}));};
/** A later opening of a town has a name of its own: in 197 Tarraco is no longer the base of the Scipios. */
const nameIn=(era,town,s)=>era?.name?`${town.town} · ${era.name}`:s?.name;
export function campaignBriefing(w){
 const db=getContent(w),s=db.scenarios[w.options.scenario],sicily=w.options.scenario==='sicily-agyrium',landscape=frontierLandscape(w.options.scenario);
 const town=townOf(w.options.scenario),era=eraOf(w.options),plate=charterOf(w.options)?.picture?settingPicture(w):campaignPainting(w.options.scenario,w.geography?.placeId??landscape?.id??town?.place??(sicily?'agyrium':null),era?.start);
 if(landscape){const goals=goalsFor(w,landscape.id,s);return {title:nameIn(era,town,s)||landscape.name,town:town.town,office:db.offices[s?.office]?.name||'Latin colonial magistracy',illustration:frontierPanorama(w.options.scenario),plate,landscape:landscape.landform,caption:landscape.caption,source:landscape.source,provenance:FRONTIER_ART_LICENSE,goals,cards:goals.map(g=>g.text)};}
 const goals=goalsFor(w,w.options.scenario,s);
 const own=imagined(w.options);return {title:own?`${own.title}, ${w.startYearBCE} BCE`:nameIn(era,town,s)||'Your administration begins',town:own?own.place:sicily?'Agyrium':s?.name?.split(' · ')[0]||'the town',office:(db.offices[s?.office]?.name||'Local administration').replace(/\s*\([^)]*\)/,''),illustration:sicily?sicilyPanorama():art,plate,goals,cards:goals.map(g=>g.text)};
}
/** The page before the first day. With `onGuide` the guided year is the main way in and plain entry the second. */
export function showCampaignBriefing(w,{stakes=[],onEnter,onGuide,story,onStory,onTour,onHearing,onOffer,onRounds}={}){
 installBriefingStyles();const brief=campaignBriefing(w),dialog=document.createElement('dialog');dialog.className='campaign-briefing arrival';dialog.setAttribute('aria-labelledby','campaign-briefing-title');
 const heading=document.createElement('h1');heading.id='campaign-briefing-title';heading.textContent=brief.title.replace(/,? *\d+ BCE$/, '');
 // SVG comes only from project-authored geometry, never content-pack HTML.
 const figure=document.createElement('div');figure.className='briefing-art'+(!brief.plate&&w.geography?.placeId==='ostia'?' harbour':'');if(brief.plate){const img=document.createElement('img');img.src=brief.plate;img.alt='';figure.append(img);}else figure.innerHTML=brief.illustration;
 const office=document.createElement('p');office.className='briefing-office';office.textContent=w.constitution?roleOf(w):brief.office;
 const cards=document.createElement('div');cards.className='briefing-cards';for(const g of brief.goals){const card=document.createElement('div');card.className='briefing-goal';const icon=document.createElement('span');icon.innerHTML=ico(g.icon,30);const t=document.createElement('strong');t.textContent=g.title;const p=document.createElement('p');p.textContent=g.text;if(g.points){const b=document.createElement('b');b.className='briefing-points';b.textContent='●'.repeat(g.points)+' dignitas';card.append(icon,t,p,b);}else card.append(icon,t,p);cards.append(card);}
 const button=document.createElement('button');button.innerHTML=ico('laurel',24);button.append(`Enter ${brief.town}`);button.className=onGuide?'cta plain':'cta';// Leaving the briefing hands focus straight to the map so shortcuts work at once.
 const leave=()=>{if(dialog.open)dialog.close();if(dialog.isConnected){dialog.remove();document.querySelector('#world')?.focus({preventScroll:true});}};
 button.addEventListener('click',()=>{leave();onEnter?.();});
 const guide=onGuide&&document.createElement('button');
 if(guide){guide.className='cta';guide.innerHTML=ico('laurel',24);guide.append('Begin your guided first year');guide.addEventListener('click',()=>{leave();onGuide();});}
 const risk=document.createElement('div');risk.className='briefing-stakes';for(const line of [...stakes,w.constitution?'':districtNote(w)].filter(Boolean)){const p=document.createElement('p');p.textContent=line;risk.append(p);}
 // Cycle only at the visible endpoints; closed source disclosures stay out of the tab order.
 dialog.addEventListener('keydown',event=>{
  if(event.key!=='Tab')return;
  const controls=[...dialog.querySelectorAll('button:not(:disabled), summary, a[href]')]
   .filter(el=>el.getClientRects().length&&(!el.closest('details:not([open])')||el.matches('summary')));
  const at=controls.indexOf(document.activeElement);
  if(at<0||event.shiftKey&&at===0||!event.shiftKey&&at===controls.length-1){
   event.preventDefault();(event.shiftKey?controls.at(-1):controls[0])?.focus();
  }
 });
 if(onTour){
  const tour=document.createElement('button');
  tour.className='brief-tour';
  tour.innerHTML=ico('forum',20);
  tour.append('Tour the town');
  tour.onclick=()=>{leave();onTour();};
  figure.append(tour);
 }
 const title=document.createElement('div');title.className='arrival-title';
 const year=document.createElement('span');year.textContent=yearLabel(w.startYearBCE);
 title.append(year,heading,office);figure.append(title);
 if(w.constitution){
  const sky=localDay(w),[good,,trade]=district(w);
  const icon=sky.snow||sky.frost?'winter':sky.sky==='dry'?'drought':sky.sky;
  const weather=sky.snow?'Snow':sky.frost?'Frost':{fair:'Fair',dry:'Dry',rain:'Rain',storm:'Storm'}[sky.sky];
  year.insertAdjacentHTML('beforeend',`<i>${ico(icon,20)}${weather}</i>`);
  title.insertAdjacentHTML('beforeend',`<p class="arrival-trade">${ico(good,30)}<span>${e(trade)}</span></p>`);
 }
 const entry=document.createElement('div');entry.className='arrival-entry';
 dialog.append(figure,entry);
 // Leave the page before the document's delegated action opens the scene.
 const call=(html,selector,run)=>{
  entry.insertAdjacentHTML('beforeend',html);
  const link=entry.querySelector(selector);
  if(link)link.onclick=event=>{event.stopPropagation();leave();run();};
 };
 if(onHearing)call(hearingLink(w),'.hearing-link',onHearing);
 if(onOffer)call(invitation(w,true),'[data-invite]',onOffer);
 if(onRounds)call(`<button type="button" class="arrival-rounds">${ico('walk',24)}Make the rounds${ico('forward',18)}</button>`,'.arrival-rounds',onRounds);
 const report=document.createElement('div');report.className='arrival-report';report.append(risk);
 const goals=document.createElement('details');goals.className='arrival-goals';
 goals.open=matchMedia('(min-width:761px) and (min-height:820px)').matches;
 const summary=document.createElement('summary');summary.textContent='Campaign goals';goals.append(summary,cards);
 report.append(goals);dialog.append(report);
 if(brief.source){
  const caption=document.createElement('p');caption.className='briefing-caption';caption.textContent=brief.caption;
  const details=document.createElement('details');details.className='briefing-provenance';
  const summary=document.createElement('summary');summary.textContent=brief.plate?'Landscape evidence':'Landscape evidence & original art';
  const note=document.createElement('p');note.textContent=brief.plate?'The painting is an illustration of the setting. The source below describes the ancient landscape.':`${brief.provenance.license} · ${brief.provenance.creator}. ${brief.provenance.provenance} Source links are optional reading; all artwork works offline.`;
  const link=document.createElement('a');link.href=brief.source.url;link.textContent=brief.source.title;link.target='_blank';link.rel='noopener noreferrer';details.append(summary,note,link);details.append(caption);report.append(details);
 }
 const reconstruction=planNote(w);
 if(reconstruction){
  let details=dialog.querySelector('.briefing-provenance');
  if(!details){
   details=document.createElement('details');details.className='briefing-provenance';
   const summary=document.createElement('summary');summary.textContent='About this reconstruction';
   details.append(summary);report.append(details);
  }
  const text=document.createElement('p');text.textContent=reconstruction;
  details.querySelector('summary').after(text);
 }
 const tale=story&&onStory&&document.createElement('button');
 if(tale){
  tale.className='cta tale';
  tale.innerHTML=ico('petition',24);
  tale.append('Play story · '+story);
  tale.onclick=()=>{leave();onStory();};
 }
 const ways=document.createElement('div');ways.className='briefing-ways';ways.append(...[guide,tale,button].filter(Boolean));entry.append(ways);dialog.addEventListener('close',leave,{once:true});document.body.append(dialog);dialog.showModal();entry.querySelector('button').focus({preventScroll:true});dialog.scrollTop=0;
}
