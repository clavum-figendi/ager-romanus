// contracts-v1 only. Numerical work/seed coefficients are balancing assumptions.
import {newContracts} from './contracts.js';
import {constructionAllocation} from './construction-labor.js';
import {cropCalendarOf} from './crop-calendars.js';
import {harvestDayOf} from './living.js';
export function createStapleWork(w,a,after=w.day){
 const h=harvestDayOf(w,w.content.crops[a.crop],a.crop);
 const harvestDay=Math.floor(after/360)*360+h+(after%360>=h?360:0);
 const calendar=cropCalendarOf(w,a.crop);
 let sowEnd=calendar?harvestDay-((h-calendar.sowing[0][1]+360)%360):harvestDay-121;
 let sowStart=sowEnd-59;
 // A new campaign starts in March without a fictitious previous-year stock debit.
 // If prior sowing predates the campaign, use a 30-day establishment window.
 if(sowStart<1){sowStart=1;sowEnd=Math.min(30,harvestDay-16);}
 return {harvestDay,sowStart,sowEnd,sow:0,tend:0,harvest:0,seedSpent:0,lastWorkDay:after};
}
export function initializeStapleWork(w,crops){
 if(newContracts(w))for(const a of crops)a.work=a.crop==='grain'?createStapleWork(w,a):null;
}
export function advanceAgriculturalWork(w){
 if(!newContracts(w))return;
 const available=constructionAllocation(w).remaining;
 // Each estate receives its own crew's share, not the entire town labor pool.
 const ratio=Math.min(100,Math.floor(available*100/Math.max(1,w.baseLabor,w.estates.reduce((n,e)=>n+e.labor,0))));
 for(const a of w.logistics.crops){
  if(a.crop!=='grain')continue;
  if(w.day>a.work.harvestDay)a.work=createStapleWork(w,a,w.day-1);
  const r=a.work,e=w.estates[a.estate];if(r.lastWorkDay>=w.day)continue;r.lastWorkDay=w.day;
  const work=e.labor*ratio;
  if(w.day>=r.sowStart&&w.day<=r.sowEnd){
   const required=(r.sowEnd-r.sowStart+1)*e.labor*100;
   const next=Math.min(required,r.sow+work),needed=Math.ceil(e.seed*next/required)-r.seedSpent;
   const seed=Math.min(e.grain,needed);e.grain-=seed;w.stats.consumed+=seed;r.seedSpent+=seed;
   r.sow=e.seed?Math.min(next,Math.floor(r.seedSpent*required/e.seed)):next;
  }else if(w.day>r.sowEnd&&w.day<r.harvestDay-14)r.tend+=work;
  else if(w.day>=r.harvestDay-14&&w.day<=r.harvestDay)r.harvest+=work;
 }
}
export function stapleYieldFactor(w,a){
 const r=a.work,e=w.estates[a.estate],unit=e.labor*100;
 const sow=Math.min(10000,Math.floor(r.sow*10000/((r.sowEnd-r.sowStart+1)*unit)));
 const tend=Math.min(10000,Math.floor(r.tend*10000/(Math.max(1,r.harvestDay-15-r.sowEnd)*unit)));
 const harvest=Math.min(10000,Math.floor(r.harvest*10000/(15*unit)));
 return Math.floor(sow*(5000+Math.floor(tend/2))/10000*harvest/10000);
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
