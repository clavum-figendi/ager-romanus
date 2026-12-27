import {neighbours} from './quarter.js';
import {newContracts} from './contracts.js';
import {getBuildings} from './content.js';
import {RADIUS} from './settlement-catalog.js';
import { notYours } from './polity/state.js';
import {WATER_EFFORT,service} from './streets.js';

export const waterAvailable=w=>!!w?.settlement&&newContracts(w)&&w.options.settlementRevision==='settlement-v6';
export const rounds=w=>(w.queue??[]).filter(e=>e.type==='water'&&e.day>=w.day).sort((a,b)=>a.seq-b.seq);
export const waterTerm=90;
export const nearWater=(t,sources,defs)=>sources.some(o=>Math.max(Math.abs(o.x-t.x),Math.abs(o.y-t.y))<=(defs[o.building.type].reach??RADIUS.water));

/** Which parcels are streets, as one number: enough to know that the ways have changed. */
export const roadsMark=w=>w.map.tiles.reduce((n,t)=>t.road?n+t.id+1:n,0);
/** The homes that a public source serves: in a governed town by the way there really is, elsewhere by distance on the map. */
export function reachedBy(w,houses,water){
 const defs=getBuildings(w);if(!w.constitution)return houses.filter(h=>nearWater(h,water,defs));
 const {far}=service(w,`water/${roadsMark(w)}/${water.map(t=>t.id)}`,houses,water,WATER_EFFORT),piped=water.filter(t=>defs[t.building.type].reach>RADIUS.water);
 return houses.filter(h=>far.get(h.id)<=WATER_EFFORT||nearWater(h,piped,defs));
}
// Multi-source, bounded shortest paths. Uphill costs more with full jars.
// Sources and the four compass directions break equal-cost ties stably.
export function paths(map,sources,budget){
 const buckets=Array.from({length:budget+1},()=>[]),cost=new Map(),prev=new Map();
 for(const t of sources){cost.set(t.id,0);buckets[0].push(t);}
 for(let i=0;i<=budget;i++)for(const t of buckets[i]){
  if(cost.get(t.id)!==i)continue;
  for(const n of neighbours(map,t)){
   if(!n.road&&(n.terrain==='water'||n.ground==='marsh'||(n.building&&n.building.type!=='housing')))continue;
   if(n.building?.type==='wall')continue;
   const d=i+(n.road?1:3)+2*Math.max(0,n.elevation-t.elevation);
   if(d>budget||d>=(cost.get(n.id)??Infinity))continue;
   cost.set(n.id,d);prev.set(n.id,t);buckets[d].push(n);
  }
 }
 return {cost,prev};
}

function doorstep(w,plan,t){
 const path=[];
 for(let p=t;p;p=plan.prev.get(p.id))path.push(p);
 path.reverse();
 const source=path[0],distance=plan.cost.get(t.id);
 const limit=w.weather==='dry'&&source.building?.type==='cistern'?6:12;
 const lane=paths(w.map,[t],5).cost,addresses=[];
 for(const h of plan.sites.houses){
  if(plan.served.has(h.id))continue;
  const steps=Math.min(...neighbours(w.map,h).map(n=>lane.get(n.id)??Infinity));
  if(steps<=5)addresses.push({id:h.id,steps});
 }
 addresses.sort((a,b)=>a.steps-b.steps||a.id-b.id);
 const homes=addresses.slice(0,limit).map(a=>a.id);
 return {tile:t.id,path,homes,limit,distance,fee:36+2*distance};
}
export function supplyPlan(w,sites){
 const {cost,prev}=paths(w.map,sites.water,24);
 const served=new Set(reachedBy(w,sites.houses,sites.water).map(t=>t.id));
 const plan={sites,served,cost,prev,active:[],carried:new Set()};
 for(const e of rounds(w)){
  const t=w.map.tiles[e.data.tile];
  const run=cost.has(t.id)&&t.road?doorstep(w,plan,t):{tile:t.id,homes:[],path:[]};
  for(const id of run.homes){served.add(id);plan.carried.add(id);}
  plan.active.push({...run,day:e.day});
 }
 return plan;
}
export function delivery(w,plan,t){
 if(!t?.road||t.terrain==='water'||t.ground==='marsh'||!plan.cost.has(t.id)||plan.active.some(a=>a.tile===t.id))return null;
 return doorstep(w,plan,t);
}
export function waterIssue(w,plan,q){
 if(!w.authority.spend)return notYours(w,'works')??'Only a magistrate can hire carriers.';
 if(plan.active.length>=2)return 'Both teams are working.';
 if(!q)return 'Select a dry street within 24 effort of a working source.';
 if(!q.homes.length)return 'No additional homes within reach.';
 if(w.treasury<q.fee)return 'Insufficient public coin.';
 return '';
}
