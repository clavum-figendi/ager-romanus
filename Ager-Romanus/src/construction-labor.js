// Contracts-v1: every consumer uses the same finite construction reservation.
import {allocate} from './labor-engine.js';
import {civicDutyLabor,comitiaLabor} from './republican-governance.js';
import {realmLabor} from './realm.js';
import {builtTiles} from './built.js';
export function constructionAllocation(w) {
 const available=w.baseLabor-w.activeLevy-civicDutyLabor(w)-comitiaLabor(w)-realmLabor(w)+(w.society?.dailyLaborDelta??0);
 return allocate(builtTiles(w).filter(t=>t.building.progress<100),available,w.festivalUntil>w.day);
}
