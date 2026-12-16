// The last eight days belong to the city; raids on rural targets never cross its gate.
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
 const frame=encounterFrame(b.strength,b.defence,(4-b.days+fraction)/4),d=b.dir;
 const x=b.sea?b.meet.x:(b.meet.x+b.to.x)/2,z=b.sea?b.meet.z:(b.meet.z+b.to.z)/2;
 for(const u of frame.units){const s=u.side==='town'?-1:1;
  u.x=x+d.x*s*u.back-d.z*u.across;u.z=z+d.z*s*u.back+d.x*u.across;
 }
 return frame;
}
