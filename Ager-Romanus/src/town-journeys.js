// Observational street journeys. Never consume the simulation RNG or change stores/services.
import {streetPlan} from './town-streets.js';
import {noise,neighbors,visualFor} from './scene-model.js';
import {logisticsGraph} from './logistics.js';
import {nearTown,placeName,gateDays,atGate} from './travellers.js';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const ready=t=>t.building?.progress===100&&(t.building.condition??100)>=25;
function streetGraph(map,definitions){
 const roads=new Set(map.tiles.filter(t=>t.road||(ready(t)&&visualFor(t.building.type,definitions)==='road')).map(t=>t.id));
 const links=new Map([...roads].map(id=>[id,neighbors(map.tiles[id],map).filter(t=>roads.has(t.id)).map(t=>t.id).sort((a,b)=>a-b)]));
 return {roads,links};
}
function pathsFrom(links,start){
 const previous=new Map([[start,null]]),queue=[start];
 for(let i=0;i<queue.length;i++)for(const id of links.get(queue[i])??[])if(!previous.has(id)){previous.set(id,queue[i]);queue.push(id);}
 return previous;
}
function pathTo(previous,end){
 if(!previous.has(end))return [];
 const path=[];for(let id=end;id!==null;id=previous.get(id))path.push(id);return path.reverse();
}
function entry(t,map,roads){return [t,...neighbors(t,map)].filter(n=>roads.has(n.id)).sort((a,b)=>a.id-b.id)[0]?.id;}
// People and carts keep to the straightened line of the street, not to the centres of its parcels.
function points(map,path){const plan=streetPlan(map);return path.map(id=>{const [x,z]=plan.point(id);return {x,z};});}
// One teaching journey. Anchor both legs on the same connected component.
export function breadJourney(world,definitions){
 const {map}=world,{roads,links}=streetGraph(map,definitions);
 const anchors=map.tiles.filter(ready).map(t=>({id:t.id,role:t.building.type,street:entry(t,map,roads)})).filter(a=>a.street!==undefined);
 for(const store of anchors.filter(a=>a.role==='granary')){
  const tree=pathsFrom(links,store.street),near=anchors.filter(a=>tree.has(a.street)&&a.street!==store.street);
  const oven=near.find(a=>a.role==='bakery')??near.find(a=>a.role==='housing');
  if(!oven)continue;
  const farm=near.find(a=>a.role==='farm'),start=farm?.street??[...tree.keys()].at(-1);
  const incoming=pathTo(tree,start).reverse(),path=incoming.concat(pathTo(tree,oven.street).slice(1));
  return {path,points:points(map,path),kind:'cart',speed:.85,dwell:3,phase:0,grain:true,
    store:store.id,via:incoming.length-1,origin:farm?.id,destination:oven.id,
    source:farm?'Farm':'Farm road',oven:oven.role==='bakery'?'Bakery':'Household oven'};
 }
 return null;
}
export function watchJourney(map,path){
 return {path,points:points(map,path),kind:'patrol',speed:.48,dwell:2,phase:0};
}
export function townJourneys(world,definitions=null,limit=48){
 const map=world?.map;if(!map?.tiles?.length)return [];
 limit=Number.isFinite(limit)?clamp(Math.floor(limit),0,150):48;
 const {roads,links}=streetGraph(map,definitions),anchors=map.tiles.filter(ready).map(t=>({tile:t.id,entry:entry(t,map,roads),role:visualFor(t.building.type,definitions)})).filter(a=>a.entry!==undefined&&a.role!=='road');
 const candidates=[],seen=new Set(),trees=new Map();
 const add=(from,to,origin,destination,role)=>{const key=[from,to].sort((a,b)=>a-b).join(':');if(seen.has(key))return;seen.add(key);if(!trees.has(from))trees.set(from,pathsFrom(links,from));const path=pathTo(trees.get(from),to);if(path.length>=3)candidates.push({path,origin,destination,role});};
 for(const a of anchors.slice(0,64))for(const b of anchors.slice(0,64))if(a.tile<b.tile)add(a.entry,b.entry,a.tile,b.tile,b.role);
 // Sparse/custom scenes still get coherent street-length journeys, never fabricated service claims.
 if(!candidates.length){const ends=[...roads].filter(id=>(links.get(id)?.length??0)!==2).slice(0,24);if(ends.length<2)ends.push(...[...roads].filter(id=>!ends.includes(id)).slice(0,12));for(let i=0;i<ends.length;i++)for(let j=i+1;j<ends.length;j++)add(ends[i],ends[j],null,null,'street');}
 const count=Math.min(limit,Math.floor(roads.size*.65),candidates.length*3),out=[];
 for(let i=0;i<count;i++){const route=candidates[Math.floor(noise(i,42)*candidates.length)],kind=i%11===0?'cart':'citizen',speed=kind==='cart'?.24:.29+noise(i,43)*.1,dwell=2+noise(i,44)*3,cycle=2*(route.path.length-1)/speed+2*dwell;out.push({...route,path:[...route.path],points:points(map,route.path),kind,speed,dwell,phase:noise(i,45)*cycle});}
 return out;
}
/** The road out of town: from the first civic building's street to the farthest street reaching the
 * map edge, or to the farthest street of all where none does. */
export function roadOut(world,definitions=null){
 const map=world?.map;if(!map?.tiles?.length)return [];
 const {roads,links}=streetGraph(map,definitions),civic=map.tiles.find(t=>ready(t)&&['forum','basilica','temple','market'].includes(visualFor(t.building.type,definitions))),start=civic&&entry(civic,map,roads);
 if(start===undefined)return [];
 const tree=pathsFrom(links,start),reached=[...tree.keys()],edge=reached.filter(id=>{const t=map.tiles[id];return t.x===0||t.y===0||t.x===map.width-1||t.y===map.height-1;});
 // Breadth-first order: the last street reached is the farthest.
 const best=pathTo(tree,(edge.length?edge:reached).at(-1));
 return best.length>=3?points(map,best):[];
}
export function waterJourneys(world,limit=2){
 const map=world?.map;if(!map?.tiles?.length)return [];
 const water=map.tiles.filter(t=>t.terrain==='water');if(water.length<4)return [];
 const ids=new Set(water.map(t=>t.id)),links=new Map(water.map(t=>[t.id,neighbors(t,map).filter(n=>ids.has(n.id)).map(n=>n.id)])),unvisited=new Set(ids),out=[];let largest=[];
 while(unvisited.size){const component=[...pathsFrom(links,unvisited.values().next().value).keys()];for(const id of component)unvisited.delete(id);if(component.length>largest.length)largest=component;}
 limit=Number.isFinite(limit)?clamp(Math.floor(limit),0,6):2;
 for(let i=0;i<limit;i++){const from=[...pathsFrom(links,largest[i%largest.length]).keys()].at(-1),tree=pathsFrom(links,from),to=[...tree.keys()].at(-1),path=pathTo(tree,to);if(path.length<4)continue;const speed=.12,dwell=4,cycle=2*(path.length-1)/speed+2*dwell;out.push({kind:'boat',path,points:points(map,path),speed,dwell,phase:noise(i,99)*cycle});}
 return out;
}
export function pathPosition(points,progress){
 if(!points?.length)return {x:0,z:0,heading:0};
 if(points.length===1)return {...points[0],heading:0};
 const distance=clamp(Number.isFinite(progress)?progress:0,0,1)*(points.length-1),index=Math.min(points.length-2,Math.floor(distance)),a=points[index],b=points[index+1],f=distance-index;
 return {x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,heading:Math.atan2(b.x-a.x,b.z-a.z)};
}
export function sampleJourney(j,time){
 const travel=Math.max(1,j.points.length-1)/j.speed,stop=j.grain?4:0,cycle=2*travel+2*j.dwell+stop;
 let t=(((Number.isFinite(time)?time:0)+j.phase)%cycle+cycle)%cycle;
 if(stop&&t>=j.dwell+j.via/j.speed){
  if(t<j.dwell+j.via/j.speed+stop){
   const progress=j.via/(j.points.length-1);
   return {...pathPosition(j.points,progress),state:'weighing',progress,moving:false,loaded:true};
  }
  t-=stop;
 }
 let state,progress,moving=false,loaded=false;
 if(t<j.dwell){state='loading';progress=0;}
 else if(t<j.dwell+travel){state='travel';progress=(t-j.dwell)/travel;moving=true;loaded=true;}
 else if(t<2*j.dwell+travel){state='working';progress=1;}
 else{state='return';progress=1-(t-2*j.dwell-travel)/travel;moving=true;}
 const p=pathPosition(j.points,progress);if(state==='return'||state==='working')p.heading+=Math.PI;
 return {...p,state,progress,moving,loaded:j.kind==='cart'&&loaded};
}
export function localCargo(world,definitions=null,limit=8){
 const active=world?.logistics?.shipments?.filter(s=>s.status==='transit'&&s.edge?.endsWith(':haul'))??[];
 if(!active.length)return [];
 const map=world.map,forum=map.tiles.find(t=>ready(t)&&visualFor(t.building.type,definitions)==='forum');if(!forum)return [];
 const {roads,links}=streetGraph(map,definitions),destination=entry(forum,map,roads);if(destination===undefined)return [];
 const tree=pathsFrom(links,destination),edges=new Map(logisticsGraph(world).edges.map(e=>[e.id,e])),out=[];
 for(const s of active.slice(0,Math.min(16,Math.max(0,limit)))){
  const edge=edges.get(s.edge);if(!edge||edge.to!=='city'||edge.type!=='road')continue;
  const tileMatch=/^tile(\d+)$/.exec(edge.from),estateMatch=/^estate(\d+)$/.exec(edge.from),source=tileMatch?map.tiles[Number(tileMatch[1])]:estateMatch?map.tiles.find(t=>t.estateId===Number(estateMatch[1])):null;if(!source)continue;
  if(estateMatch&&(edge.days<=1||s.due-world.day>1))continue;
  const origin=entry(source,map,roads);if(origin===undefined)continue;const path=pathTo(tree,origin).reverse();if(!path.length)continue;
  const progress=clamp(1-(s.due-world.day)/edge.days,0,1);out.push({id:s.id,commodity:s.commodity,quantity:s.quantity,path,points:points(map,path),progress,...pathPosition(points(map,path),progress)});
 }
 return out;
}

// ── Water traffic ───────────────────────────────────────────────────────────
// Boats are drawn only for things that exist: cargo on a river or sea leg into or out of
// town, a boat moored at each working landing, harbour or shipyard, and the fishing boat of
// each working fishery. Positions are observational (progress along the leg), never authority.
const QUAYS=['landing','harbor','shipyard'];
function quayWater(map,definitions,water){
 const quay=map.tiles.filter(t=>ready(t)&&QUAYS.includes(visualFor(t.building.type,definitions)));
 for(const q of quay){const w=neighbors(q,map).find(n=>water.has(n.id));if(w)return {tile:w.id,quay:q};}
 const forum=map.tiles.find(t=>ready(t)&&visualFor(t.building.type,definitions)==='forum');if(!forum)return null;
 let best=null,gap=Infinity;for(const id of water){const t=map.tiles[id],d=Math.abs(t.x-forum.x)+Math.abs(t.y-forum.y);if(d<gap){gap=d;best=id;}}
 return best===null?null:{tile:best,quay:null};
}
/** Real boats for the town scene: moving cargo, moored boats and fishing boats, with their facts. */
export function waterTraffic(world,definitions=null,limit=8){
 const map=world?.map;if(!map?.tiles?.length||!world.logistics)return [];
 const water=new Set(map.tiles.filter(t=>t.terrain==='water').map(t=>t.id));if(water.size<2)return [];
 const links=new Map([...water].map(id=>[id,neighbors(map.tiles[id],map).filter(n=>water.has(n.id)).map(n=>n.id)])),out=[],day=world.day??0;
 const dock=quayWater(map,definitions,water);
 if(dock){
  const tree=pathsFrom(links,dock.tile),edgeIds=[...tree.keys()].filter(id=>{const t=map.tiles[id];return t.x===0||t.y===0||t.x===map.width-1||t.y===map.height-1;});
  const mouth=edgeIds.reduce((best,id)=>best===null||pathTo(tree,id).length>pathTo(tree,best).length?id:best,null);
  if(mouth!==null){
   const inbound=pathTo(tree,mouth).reverse(),edges=new Map(logisticsGraph(world).edges.map(e=>[e.id,e])),names=id=>/^n(\d+)$/.test(id)?world.neighbors[Number(id.slice(1))]?.name??id:id==='city'?'town':id==='external'?'distant markets':/^port/.test(id)?'the river port':id;
   // Material cargo carries its own leg; contracted grain keeps its leg in the routing register.
   const legs=[...world.logistics.shipments.filter(s=>s.status==='transit'&&s.edge).map(s=>({leg:s,id:s.id,quantity:s.quantity,commodity:s.commodity,owner:s.owner})),
    ...(world.shipments||[]).filter(s=>s.status==='transit').map(s=>({leg:world.logistics.legacy?.[String(s.id)],id:`grain-${s.id}`,quantity:s.quantity,commodity:'grain',owner:s.to==='market'?'private':'public'})).filter(l=>l.leg?.edge)];
   for(const l of legs){
    const e=edges.get(l.leg.edge);if(!e||!['river','sea'].includes(e.type)||(e.to!=='city'&&e.from!=='city'))continue;
    const progress=clamp(1-(l.leg.due-day)/Math.max(1,e.days),0,1),incoming=e.to==='city',path=incoming?inbound:[...inbound].reverse(),pts=points(map,path);
    if(typeof l.id==='string'&&l.id.startsWith('grain-')){
     const shipment=world.shipments.find(s=>`grain-${s.id}`===l.id),span=Math.max(1,shipment.arrival-shipment.depart);
     if(!atGate({to:{},span,out:false,k:(shipment.arrival-day)/span}))continue;
    }else if(e.days>2&&(incoming?l.leg.due-day>2:l.leg.due-day<=e.days-2))continue;
    out.push({kind:'cargo',id:`ship-${l.id}`,points:pts,progress,...pathPosition(pts,progress),facts:{vessel:e.type==='sea'?'Coasting ship':'River barge',commodity:l.commodity,quantity:l.quantity,owner:l.owner,incoming,from:incoming?names(e.from):'town',to:incoming?'town':names(e.to),days:Math.max(0,l.leg.due-day),progress}});
    if(out.length>=limit)break;
   }
   // The town's own ventures by water, seen on the last stretch out of port or the first stretch home.
   for(const t of nearTown(world).filter(t=>t.kind==='ship'&&t.id.startsWith('voyage'))){
    if(out.length>=limit)break;
    const incoming=!t.out,path=incoming?inbound:[...inbound].reverse(),pts=points(map,path),progress=clamp(incoming?1-t.k*t.span/gateDays(t):t.k*t.span/gateDays(t),0,1);
    out.push({kind:'cargo',id:t.id,points:pts,progress,...pathPosition(pts,progress),facts:{vessel:t.mode==='sea'?'Coasting ship':'River barge',commodity:incoming&&t.back?t.back:t.good||t.back,quantity:incoming&&t.back?t.backQuantity:t.quantity||t.backQuantity,owner:'public',incoming,from:incoming?placeName(world,t.to):'town',to:incoming?'town':placeName(world,t.to),days:Math.max(0,t.left)}});
   }
  }
  if(dock.quay){const t=map.tiles[dock.tile];out.push({kind:'moored',id:`moored-${dock.quay.id}`,x:t.x+.5,z:t.y+.5,heading:0,facts:{vessel:'Moored boat',building:dock.quay.building.type,tile:dock.quay.id}});}
 }
 for(const f of map.tiles.filter(t=>ready(t)&&visualFor(t.building.type,definitions)==='fishery').slice(0,4)){const w=neighbors(f,map).find(n=>water.has(n.id));if(w)out.push({kind:'fishing',id:`fishing-${f.id}`,x:w.x+.5,z:w.y+.5,heading:0,facts:{vessel:'Fishing boat',tile:f.id}});}
 return out;
}

/** A public distribution is booked immediately. Show the order on a connected
 * street as a short illustration, never as a second shipment or a delayed credit. */
export function distributionRoute(w, defs) {
 const map=w.map, role=t=>defs[t.building?.type]?.role;
 const {roads,links}=streetGraph(map,defs);
 const source=kind=>map.tiles.find(t=>ready(t)&&role(t)===kind&&entry(t,map,roads)!==undefined);
 const depot=source('forum')??source('granary');
 if(!depot)return null;
 const start=entry(depot,map,roads),tree=pathsFrom(links,start);
 let dest, end, best=Infinity;
 for(const t of map.tiles){
  if(!ready(t)||role(t)!=='housing')continue;
  const street=entry(t,map,roads);
  if(street===start||!tree.has(street))continue;
  const distance=Math.abs(t.x-depot.x)+Math.abs(t.y-depot.y);
  if(distance>=3&&distance<best){dest=t;end=street;best=distance;}
  else if(!dest){dest=t;end=street;}
 }
 if(!dest)return null;
 return {source:depot.id,destination:dest.id,points:points(map,pathTo(tree,end))};
}