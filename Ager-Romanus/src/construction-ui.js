import { tally } from './number-words.js';
import {escapeHTML as e,whereabouts} from './view.js';
import {getBuildings} from './content.js';
import {newContracts} from './contracts.js';
import {ico} from './icons.js';
import {constructionAllocation,validateCommand} from './sim.js';

// Markup uses escaped content names and validated numeric simulation fields;
// command feedback is assigned with textContent rather than interpreted as HTML.
const left=(t,allocations)=>`<p>${t.building.progress}% complete · ${t.building.required-t.building.work} worker-days left. Workers on site: <strong>${allocations[t.id]??0}</strong>.</p>`;
/** Why you may not direct this work, or an empty string. */
function shut(w,t){
 const b=t.building;
 if(!w.constitution)return w.authority.construct&&w.authority.spend?'':'Your office may not order public works.';
 const verdict=validateCommand(w,{type:'construction.set',tile:t.id,priority:b.priority??0,crew:b.crew??6});
 return verdict.ok?'':verdict.message;
}
function allocation(t,why){
 const b=t.building,disabled=why?`disabled title="${e(why)}"`:'';
 return `<form class="governance-form" data-construction-project="${t.id}">
 <label>Priority (10 is highest)<input name="priority" type="number" min="0" max="10" step="1" required value="${b.priority??0}" ${disabled}></label>
 <label>Maximum workers (0 to pause)<input name="crew" type="number" min="0" max="24" step="1" required value="${b.crew??6}" ${disabled}></label>
 <button class="secondary" type="submit" data-construction-apply="${t.id}" ${disabled}>Assign</button></form>`;
}
function project(w,t,allocations){
 const why=shut(w,t);
 return `<section class="petition"><h4>${e(getBuildings(w)[t.building.type].name)} · ${whereabouts(w.map,t)}</h4>${left(t,allocations)}${allocation(t,why)}
 ${why?`<p class="pl-why">${e(why)}</p>`:''}<button class="text-button" data-tile="${t.id}">Show on the map</button></section>`;
}
export function publicProjectsPanel(w){
 if(!newContracts(w))return '';
 const {allocations,remaining}=constructionAllocation(w),projects=w.map.tiles.filter(t=>t.owner==='public'&&t.building&&!t.building.private&&t.building.progress<100).sort((a,b)=>(b.building.priority??0)-(a.building.priority??0)||a.id-b.id);
 return `<section id="public-projects"><h3 class="with-ico">${ico('tools',22)}Public works in progress</h3>${projects.length?`<p>Builders come from the same hands as the fields, the trades and the dilectus. The work with the highest priority is manned first. ${tally(remaining, 'hands')} remain for other work.</p><p class="fine-print">Funds and materials are paid when a work is ordered: changing its crew costs nothing. Festivals halt building. Crews are assigned each morning, so freed or returning workers join the next day.</p>`:''}<p id="public-project-status" data-construction-status role="status" aria-live="polite"></p>${projects.map(t=>project(w,t,allocations)).join('')||'<p>No unfinished municipal works. Commission a building on public land from the construction catalogue.</p>'}</section>`;
}
/** On the card of a public work that is being built, for whoever may direct it. */
export function publicProjectInspector(w,tile){
 const t=w.map.tiles[tile];
 if(!newContracts(w)||!t?.building||t.owner!=='public'||t.building.private||t.building.progress===100||shut(w,t))return '';
 return `<details class="more"><summary>${ico('tools',18)}Hands and priority</summary><div class="more-body">${left(t,constructionAllocation(w).allocations)}${allocation(t,'')}<p data-construction-status role="status" aria-live="polite"></p></div></details>`;
}
export function bindConstructionForms(issue,root=document){
 root.addEventListener('submit',event=>{
  const form=event.target.closest('form[data-construction-project]');if(!form)return;
  event.preventDefault();if(!form.reportValidity())return;
  const container=form.closest('#modal-body')??form.closest('#inspector'),tile=Number(form.dataset.constructionProject);
  const cmd={type:'construction.set',tile,priority:Number(form.elements.priority.value),crew:Number(form.elements.crew.value)};
  const result=issue(cmd);
  const replacement=container?.querySelector(`form[data-construction-project="${tile}"]`);
  replacement?.querySelector('button[type="submit"]')?.focus({preventScroll:true});
  const status=container?.querySelector('[data-construction-status]');
  if(status)status.textContent=result?.ok?'':result?.message??'Project instruction was not accepted.';
 });
}
