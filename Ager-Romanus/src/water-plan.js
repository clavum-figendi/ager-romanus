import {serviceSites} from './settlement.js';
import {supplyPlan,delivery,waterIssue} from './water-service.js';
import {getBuildings} from './content.js';
import {benefaction,benefactionCost,validateCommand} from './sim.js';
import {RADIUS} from './settlement-catalog.js';

export function waterPlan(w,mode='round'){
 const sites=serviceSites(w),plan=supplyPlan(w,sites),lots=new Map(),m=w.map;
 const dry=sites.houses.filter(h=>!plan.served.has(h.id));
 if(mode==='round'){
  for(const id of plan.cost.keys()){
   const q=delivery(w,plan,m.tiles[id]);
   if(q)lots.set(id,{...q,issue:waterIssue(w,plan,q),cmd:{type:'water',tile:id}});
  }
 }else{
  const d=getBuildings(w)[mode],r=d.reach??RADIUS.water;
  const fee=benefaction(w)?benefactionCost(d):d.cost;
  for(const h of dry)for(let y=Math.max(0,h.y-r);y<=Math.min(m.height-1,h.y+r);y++){
   for(let x=Math.max(0,h.x-r);x<=Math.min(m.width-1,h.x+r);x++){
    const t=m.tiles[y*m.width+x];
    if(t.owner!=='public'||t.building||t.terrain==='water'||t.ground==='marsh')continue;
    if(!lots.has(t.id)){
     const cmd={type:'build',building:mode,tile:t.id};
     const result=validateCommand(w,cmd);
     lots.set(t.id,{tile:t.id,homes:[],fee,cmd,issue:result.ok?'':result.message});
    }
    lots.get(t.id).homes.push(h.id);
   }
  }
 }
 const ranked=[...lots.values()].filter(q=>q.homes.length).sort((a,b)=>
  Number(!!a.issue)-Number(!!b.issue)||b.homes.length-a.homes.length||a.fee-b.fee||a.tile-b.tile);
 return {...plan,lots,ranked,dry};
}
