import {travellers,territoryTravellers,gateDays} from './travellers.js';
import {localFreight} from './hinterland-model.js';
const clamp=x=>Math.max(0,Math.min(1,x));
const sampleDay=(day,presentationDay)=>Math.max(day,Math.min(day+.999999,Number.isFinite(presentationDay)?presentationDay:day));

/** Ownership stays on the committed day, shared with the city renderer. */
export function ruralTravellers(w,presentationDay=w.day){
 const sampled=new Map(travellers({...w,day:sampleDay(w.day,presentationDay)}).map(t=>[t.id,t]));
 return territoryTravellers(w).map(t=>{
  const s=sampled.get(t.id)??t,gate=gateDays(t);
  return {...t,k:clamp((s.k*s.span-gate)/Math.max(.5,s.span-gate)),out:s.out};
 });
}

/** Constant-distance sampling with small rounded corners, exact endpoints. */
export function ruralRoutePoint(route,progress){
 if(!route.length)return {x:0,y:0,heading:0};
 const points=[route[0]],mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 for(let i=1;i<route.length-1;i++){
  const a=route[i-1],b=route[i],d=route[i+1],before=Math.hypot(b[0]-a[0],b[1]-a[1]),after=Math.hypot(d[0]-b[0],d[1]-b[1]),r=Math.min(10,before*.15,after*.15),p=mix(b,a,r/Math.max(1,before)),q=mix(b,d,r/Math.max(1,after));
  points.push(p);for(let n=1;n<=6;n++){const t=n/6,u=1-t;points.push([u*u*p[0]+2*u*t*b[0]+t*t*q[0],u*u*p[1]+2*u*t*b[1]+t*t*q[1]]);}
 }
 if(route.length>1)points.push(route.at(-1));
 const lengths=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],p[1]-points[i][1]));let distance=clamp(progress)*lengths.reduce((n,x)=>n+x,0);
 for(let i=0;i<lengths.length;i++){if(distance<=lengths[i]||i===lengths.length-1){const p=mix(points[i],points[i+1],distance/Math.max(.000001,lengths[i]));return {x:p[0],y:p[1],heading:Math.atan2(points[i+1][1]-points[i][1],points[i+1][0]-points[i][0])};}distance-=lengths[i];}
 return {x:points[0][0],y:points[0][1],heading:0};
}

/** Sample the same dry-land bend once for the whole leg, not anew per frame. */
export function ruralRoadRoute(town,reach,side,water=()=>false){
 const route=[];let previous=side;
 for(let n=0;n<=18;n++){
  const k=.06+n*.05,candidates=[0,1,-1,2,-2,3,-3,4,-4,6,-6].map(i=>{const a=side+i*.15;return {a,p:[town.x+Math.cos(a)*reach*k,town.y+Math.sin(a)*reach*k]};}).filter(({p})=>!water(...p));
  candidates.sort((a,b)=>(Math.abs(a.a-previous)+Math.abs(a.a-side)*.25)-(Math.abs(b.a-previous)+Math.abs(b.a-side)*.25));
  const chosen=candidates[0]??{a:previous,p:[town.x+Math.cos(previous)*reach*k,town.y+Math.sin(previous)*reach*k]};previous=chosen.a;route.push(chosen.p);
 }
 return route;
}

/** Never manufactures loads: only freight on an actual, rural-owned haul edge. */
export function ruralFreight(model,day,presentationDay=day){
 const now=sampleDay(day,presentationDay),seen=new Set();
 return localFreight(model,day).filter(c=>{if(c.status!=='transit'||!(c.quantity>0)||seen.has(c.id))return false;seen.add(c.id);return true;}).map(c=>{
  const e=model.estates.find(e=>e.shipments.some(s=>s.id===c.id)&&c.edge===`estate${e.id}:haul`),progress=clamp(1-(c.due-now)/Math.max(1,e?.haul?.days??1));
  return {...c,...ruralRoutePoint(c.route,progress)};
 });
}
