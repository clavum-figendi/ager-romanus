import {grain,season} from './labor-engine.js';
// contracts-v1 only. Numerical work/seed coefficients are balancing assumptions.
import {newContracts} from './contracts.js';
import {constructionAllocation} from './construction-labor.js';
import {cropCalendarOf} from './crop-calendars.js';
import {harvestDayOf} from './living.js';
export function createStapleWork(w,a,after=w.day){
 const h=harvestDayOf(w,w.content.crops[a.crop],a.crop);
 return season(after,h,cropCalendarOf(w,a.crop)?.sowing[0][1]??-1);
}
/**
 * The work on each farm's corn as a campaign opens. A town founded in summer takes over a standing crop, as Virgil's veterans did
 * (Eclogue 1.70-71): whoever had the land before has sown it with his own seed, and hoed it until that morning.
 */
export function initializeStapleWork(w,crops){
 if(!newContracts(w))return;
 for(const a of crops){
  const r=a.work=a.crop==='grain'?createStapleWork(w,a):null;if(!r||w.day<r.sowStart)continue;
  const {labor,seed}=w.estates[a.estate],done=(from,to)=>Math.max(0,Math.min(w.day,to)-from+1)*labor*100;
  r.sow=done(r.sowStart,r.sowEnd);r.tend=done(r.sowEnd+1,r.harvestDay-15);r.harvest=done(r.harvestDay-14,r.harvestDay);
  r.seedSpent=Math.ceil(seed*(Math.min(w.day,r.sowEnd)-r.sowStart+1)/(r.sowEnd-r.sowStart+1));
 }
}
export function advanceAgriculturalWork(w,remaining){
 if(!newContracts(w))return;
 const ratio=fieldLabor(w,remaining);
 const hired=w.queue.filter(e=>e.type==='field'&&e.data.task==='hands');
 for(const a of w.logistics.crops){
  if(a.crop!=='grain')continue;
  if(w.day>a.work.harvestDay)a.work=createStapleWork(w,a,w.day-1);
  const r=a.work,e=w.estates[a.estate];if(r.lastWorkDay>=w.day)continue;r.lastWorkDay=w.day;
  const before=e.grain;
  grain(e,r,w.day,w.day,ratio,hired.some(j=>j.data.estate===e.id)?w.day:-1,true);
  w.stats.consumed+=before-e.grain;
 }
}
export function fieldLabor(w,available=constructionAllocation(w).remaining){
 return Math.min(100,Math.floor(available*100/Math.max(1,w.baseLabor,w.estates.reduce((n,e)=>n+e.labor,0))));
}
export function workOutlook(w,a,ratio,until=0){
 if(!a?.work)return null;
 return Math.round(grain(w.estates[a.estate],a.work,w.day+1,a.work.harvestDay,ratio,until)/100);
}
export function stapleYieldFactor(w,a){
 return grain(w.estates[a.estate],a.work,1,0,0,0);
}
export function validateStapleWork(w,a){
 const r=a.work;
 if(a.crop!=='grain'){if(r!==null)throw new Error('Invalid non-staple work');return;}
 const keys='harvestDay sowStart sowEnd sow tend harvest seedSpent lastWorkDay'.split(' ');
 if(!r||Object.keys(r).sort().join(' ')!==keys.sort().join(' ')||keys.some(k=>!Number.isSafeInteger(r[k])||r[k]<0))throw new Error('Invalid agricultural work');
 const e=w.estates[a.estate],expected=createStapleWork(w,a,r.harvestDay-1);
 const unit=e.labor*100,elapsed=(start,end)=>Math.max(0,Math.min(w.day,end)-start+1);
 const sowRequired=(r.sowEnd-r.sowStart+1)*unit;
 if(r.lastWorkDay!==w.day||r.sow>elapsed(r.sowStart,r.sowEnd)*unit||r.tend>elapsed(r.sowEnd+1,r.harvestDay-15)*unit||r.harvest>elapsed(r.harvestDay-14,r.harvestDay)*unit||(e.seed&&r.sow>Math.floor(r.seedSpent*sowRequired/e.seed)))throw new Error('Invalid agricultural elapsed work or seed backing');
 if(r.harvestDay!==expected.harvestDay||r.sowStart!==expected.sowStart||r.sowEnd!==expected.sowEnd||r.lastWorkDay>w.day||r.harvestDay<w.day||r.harvestDay>w.day+360||r.seedSpent>e.seed||r.sow>(r.sowEnd-r.sowStart+1)*e.labor*100||r.tend>Math.max(1,r.harvestDay-15-r.sowEnd)*e.labor*100||r.harvest>15*e.labor*100)throw new Error('Invalid agricultural work bounds');
}

// Grain has the complete lifecycle. Other crops keep released output mechanics,
// but cannot be reassigned outside a bounded establishment window.
function cropSwitchWindow(w,crop){
 const calendar=cropCalendarOf(w,crop),day=(w.day-1+360)%360+1;
 if(calendar?.sowing.length)return calendar.sowing.some(([start,end])=>day>=start&&day<=end);
 const h=harvestDayOf(w,w.content.crops[crop],crop),until=(h-day+360)%360;
 return until>=121&&until<=180;
}
export function canSwitchCrop(w,a,crop){
 return cropSwitchWindow(w,crop)&&!(a.crop==='grain'&&a.work.seedSpent>0&&w.day>a.work.sowStart&&w.day<=a.work.harvestDay);
}
