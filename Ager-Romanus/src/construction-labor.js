// Contracts-v1: every consumer uses the same finite construction reservation.
// Keep this dependency-free so daily agriculture and the core cannot diverge.
import {civicDutyLabor,comitiaLabor} from './republican-governance.js';
import {realmLabor} from './realm.js';
import {builtTiles} from './built.js';
export function constructionAllocation(w) {
 let left=Math.max(0,w.baseLabor-w.activeLevy-civicDutyLabor(w)-comitiaLabor(w)-realmLabor(w)-(w.festivalUntil>w.day?12:0)+(w.society?.dailyLaborDelta??0));
 const allocations={};
 const projects=builtTiles(w).filter(t=>t.building.progress<100);
 projects.sort((a,b)=>(b.building.priority??0)-(a.building.priority??0)||a.id-b.id);
 for(const t of projects){const b=t.building,q=w.festivalUntil>w.day?0:Math.min(left,b.crew??6,Math.max(0,b.required-b.work));allocations[t.id]=q;left-=q;}
 return {allocations,remaining:left};
}
