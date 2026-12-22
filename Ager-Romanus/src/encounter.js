// The last eight days belong to the city; raids on rural targets never cross its gate.
import {streetOrder} from './street-business.js';
export const cityEncounter=(t,day)=>!!t && !['estate','village'].includes(t.target) && t.arrives-day<=8;
export function contactStep(t,day,n){
 if(!t)return n;
 const left=t.arrives-day;
 return Math.min(n,left>8?left-8:left>4?left-4:1);
}
// Strength is not head count. Distribute it exactly over a bounded number of figures.
// A matched pair spends one point each. Reconstruct from the clock rather than accumulating
// render deltas: a save, a skipped frame and a headless server all reach the same result.
export function encounterFrame(attack,defence,progress){
 const group=(side,total)=>{
  const n=Math.min(16,Math.ceil(total/4));
  return Array.from({length:n},(_,i)=>({side,i,power:Math.floor(total/n)+(i<total%n?1:0),press:0,recoil:0}));
 };
 const a=group('foe',attack),b=group('town',defence),capacity=Math.min(attack,defence);
 const clock=Math.max(0,Math.min(1,progress))*capacity,done=Math.floor(clock);
 // Each pass pairs the next available actors. Offset adjacent files in time.
 for(let k=0;k<done;k++){a[k%a.length].power--;b[k%b.length].power--;}
 for(const row of [a,b])for(const u of row){
  const cycle=(clock+row.length-u.i)%row.length/row.length;
  const wave=Math.sin(cycle*Math.PI*2)*(u.side==='foe'?1:-1);
  u.press=Math.max(0,wave);u.recoil=Math.max(0,-wave);
  const lane=u.i%6-2.5,depth=Math.floor(u.i/6);
  u.across=lane*.38+.04*Math.sin(cycle*6.28);
  u.back=u.power===0?.85+depth*.36+cycle*.24:.23+depth*.36-u.press*.14+u.recoil*.09;
 }
 return {foe:attack-done,town:defence-done,units:[...a,...b]};
}
export function battleScene(b,fraction=0){
 if(b?.phase!=='fight'||!b.defenders)return null;
 const progress=Math.min(1,(4-b.days+fraction)/4),d=b.dir;
 const frame=encounterFrame(b.strength,b.withdrawing??b.defence,b.withdrawing?0:progress);
 const x=b.sea?b.meet.x:(b.meet.x+b.to.x)/2,z=b.sea?b.meet.z:(b.meet.z+b.to.z)/2;
 for(const u of frame.units){const s=u.side==='town'?-1:1;
  if(b.formation){
   if(b.formation==='reserve'&&u.side==='town'){
    u.across=(u.i%4-1.5)*.4;u.back+=Math.floor(u.i/4)*.26;
   }
   const losing=u.side==='town'?b.defence<b.strength:b.defence>=b.strength;
   const fall=b.formation==='withdraw'&&u.side==='town'?progress:losing?Math.max(0,(progress-.7)/.3):0;
   u.retreat=fall>0;if(u.retreat){u.press=0;u.back+=fall*1.6;}
  }
  u.x=x+d.x*s*u.back-d.z*u.across;u.z=z+d.z*s*u.back+d.x*u.across;
 }
 return frame;
}
// Abstract civic watch. Strength is a rating, not a population or casualty ledger.
export const formations=Object.freeze({line:'Line',reserve:'Reserve',withdraw:'Withdraw'});
export function watchIssue(w,formation){
 if(!w.civic||!w.authority.levy)return 'Only the current office can direct the watch.';
 if(w.civic.watch.formation===formation)return 'Standing order already in effect.';
 if(w.settlement.world.threats.some(t=>t.arrives-w.day<=4))return 'The watch is already in contact.';
 return null;
}
export function watchStrength(w,base){
 const watch=w.civic?.watch;if(!watch)return base;
 if(watch.formation==='withdraw')return 0;
 if(streetOrder(w,'civic.gates')?.command.barred)base+=10;
 return Math.max(0,Math.floor(base*((watch.formation==='reserve'?90:100)+Math.trunc((watch.morale-60)/2))/100));
}
export function watchResult(w,won){
 const g=w.civic.watch,keep=g.formation==='reserve';
 g.last=g.formation==='withdraw'?'withdraw':won?'held':'retreat';
 g.day=w.day;g.morale=Math.max(0,Math.min(100,g.morale+(g.last==='withdraw'?-4:won?8:keep?-8:-18)));
}
