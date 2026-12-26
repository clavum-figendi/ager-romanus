// A town pays one carrier to keep carts or a vessel ready at origin.
import { notYours } from './polity/state.js';
// The queue is the contract register. Entered legs keep their booked due date.
export const term=30;
export const retained=w=>w.queue?.find(e=>e.type==='retainer'&&e.day>w.day);
export function retainerTerms(r){
 const rebate=r.type==='road'?4:2;
 const advance=rebate*(5+Math.ceil(r.travelDays/3));
 const saved=r.travelDays>=4?1:0;
 return {rebate,advance,saved};
}
export function retainerIssue(w,id){
 if(!w.authority.spend||!w.authority.trade)return notYours(w,'market')??'You lack authority to contract for the town.';
 if(retained(w))return 'One carrier is already retained.';
 const r=w.routes[id];
 if(!r.open||r.closedUntil>w.day||r.condition<20)return 'The route is closed.';
 if(w.treasury<retainerTerms(r).advance)return 'The treasury cannot cover the advance.';
 return '';
}
export function hireCarrier(w,id,schedule,report){
 const r=w.routes[id],{advance}=retainerTerms(r);
 w.treasury-=advance;
 schedule(w,w.day+term,1,'retainer',{route:id});
 report(w,'region','Carrier retained',w.neighbors[r.from].name+' · '+advance+' coins paid for '+term+' days of preferential freight.');
}
