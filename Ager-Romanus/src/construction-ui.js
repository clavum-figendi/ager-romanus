import { tally } from './number-words.js';
import {escapeHTML as e,whereabouts} from './view.js';
import {getBuildings} from './content.js';
import {newContracts} from './contracts.js';
import {constructionAllocation,validateCommand} from './sim.js';

// Markup uses escaped content names and validated numeric simulation fields;
// command feedback is assigned with textContent rather than interpreted as HTML.
function project(w,t,allocations){
 const b=t.building,order={type:'construction.set',tile:t.id,priority:b.priority??0,crew:b.crew??6},verdict=w.constitution?validateCommand(w,order):null,allowed=verdict?verdict.ok:w.authority.construct&&w.authority.spend,disabled=allowed?'':'disabled';
 return `<section class="petition"><h4>${e(getBuildings(w)[b.type].name)} · ${whereabouts(w.map,t)}</h4>
 <p>${b.progress}% complete · ${b.required-b.work} worker-days left. Workers on site: <strong>${allocations[t.id]??0}</strong>.</p>
 <p class="small">Municipal funding and materials paid at commissioning. No extra charge or refund when changing crews.</p>
 <form class="governance-form" data-construction-project="${t.id}">
 <label>Priority (10 is highest)<input name="priority" type="number" min="0" max="10" step="1" required value="${b.priority??0}" ${disabled}></label>
 <label>Maximum workers (0 to pause)<input name="crew" type="number" min="0" max="24" step="1" required value="${b.crew??6}" ${disabled}></label>
 <button class="secondary" type="submit" data-construction-apply="${t.id}" ${disabled&&`disabled title="${e(verdict?.message??'Your office may not order public works.')}"`}>Apply project allocation</button></form>
 ${allowed?'':`<p class="danger">${verdict?e(verdict.message):'Your current office cannot direct public works. Previously funded commissions may continue.'}</p>`}
 <button class="text-button" data-tile="${t.id}">Inspect parcel</button></section>`;
}
export function publicProjectsPanel(w){
 if(!newContracts(w))return '';
 const {allocations,remaining}=constructionAllocation(w),projects=w.map.tiles.filter(t=>t.owner==='public'&&t.building&&!t.building.private&&t.building.progress<100).sort((a,b)=>(b.building.priority??0)-(a.building.priority??0)||a.id-b.id);
 return `<section id="public-projects"><h3>Public works in progress</h3><p>Builders come from the same hands as the fields, the trades and the dilectus. Raise a project's priority to staff it first; a crew size caps how many it takes, it does not add workers. ${tally(remaining, 'hands')} remain for other work.</p><p class="fine-print">Priority 0–10, crew up to 24. Festivals halt building. Crews are assigned each morning, so freed or returning workers join the next day.</p><p id="public-project-status" data-construction-status role="status" aria-live="polite"></p>${projects.map(t=>project(w,t,allocations)).join('')||'<p>No unfinished municipal works. Commission a building on public land from the construction catalogue.</p>'}</section>`;
}
export function publicProjectInspector(w,tile){
 const t=w.map.tiles[tile];
 if(!newContracts(w)||!t?.building||t.owner!=='public'||t.building.private||t.building.progress===100)return '';
 return `<div data-construction-inspector><p data-construction-status role="status" aria-live="polite"></p>${project(w,t,constructionAllocation(w).allocations)}</div>`;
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
  if(status)status.textContent=result?.ok?'Project allocation updated.':result?.message??'Project instruction was not accepted.';
 });
}
