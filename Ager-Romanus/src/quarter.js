// Temporary neighbourhood crews. The command stores a starting parcel,
// never a client-supplied list of protected buildings.
import {patrol,patrolPath} from './street-business.js';
import {newContracts} from './contracts.js';
import { notYours } from './polity/state.js';

export const duties=Object.freeze({
 fire:{name:'Lamp patrol',fee:48,ink:'#ff9b50'},
 flood:{name:'Bank repair',fee:60,ink:'#57d5f8'},
 fever:{name:'Household care',fee:42,ink:'#eadc72'}
});
export const watchDays=60;
export const crews=w=>(w.queue??[]).filter(e=>e.type==='quarter'&&e.day>w.day);
export const canPost=(w,duty)=>newContracts(w)&&Object.hasOwn(duties,duty)&&
 (duty==='fire'?Array.isArray(w.fires):!!w.settlement&&w.map.tiles[0].elevation!==undefined);

export function neighbours(map,t){
 const out=[];
 for(const d of [-map.width,1,map.width,-1]){
  const n=map.tiles[t.id+d];
  if(n&&Math.abs(t.x-n.x)+Math.abs(t.y-n.y)===1)out.push(n);
 }
 return out;
}

// Dial's shortest-path search. An alley costs twice a street, climbing
// a bank costs one extra step. Only a road span can cross open water.
export function beat(map,id){
 const cost=new Map([[id,0]]),buckets=Array.from({length:9},()=>[]);
 buckets[0].push(id);
 for(let d=0;d<buckets.length;d++)for(const here of buckets[d]){
  if(cost.get(here)!==d)continue;
  const t=map.tiles[here];
  for(const n of neighbours(map,t)){
   if(!n.road&&(n.terrain==='water'||n.ground==='marsh'))continue;
   const step=d+(n.road?1:2)+(n.elevation>t.elevation?1:0);
   if(step>8||step>=(cost.get(n.id)??Infinity))continue;
   cost.set(n.id,step);buckets[step].push(n.id);
  }
 }
 return cost;
}

export function protectedSites(w,duty){
 const sites=new Set();
 if(duty==='fire')for(const id of patrol(w)){
  sites.add(id);
  for(const t of neighbours(w.map,w.map.tiles[id]))sites.add(t.id);
 }
 // A crew that walks a route guards the houses along it; one that stands guards what it can reach in time.
 for(const e of crews(w))if(e.data.duty===duty&&e.data.to===undefined)
  for(const id of beat(w.map,e.data.tile).keys())sites.add(id);
 return sites;
}

export function postIssue(w,tile,duty,to){
 if(!canPost(w,duty))return 'This campaign does not use this hazard.';
 if(!w.authority.spend)return notYours(w,'alarm')??'Only the magistrate can hire crews.';
 if(w.treasury<duties[duty].fee)return 'Insufficient public coin.';
 const t=w.map.tiles[tile];
 if(!t||t.terrain==='water'||t.ground==='marsh'||(!t.road&&!t.building))return 'Choose a building or a dry street.';
 if(to!==undefined&&(!w.constitution||duty!=='fire'||!patrolPath(w.map,tile,to).length))return 'Choose two different points joined by up to 24 street steps.';
 if(to!==undefined&&crews(w).some(e=>e.data.to!==undefined))return 'A crew is walking the streets already.';
 if(crews(w).length>=2)return 'Both crews are on duty.';
 if(crews(w).some(e=>e.data.tile===tile&&e.data.duty===duty))return 'Already stationed here.';
 return '';
}
export function postCrew(w,{tile,duty,to},schedule,report){
 const {name,fee}=duties[duty];
 w.treasury-=fee;
 // Include both month-end checks when hired on the first morning.
 schedule(w,w.day+watchDays+1,0,'quarter',to===undefined?{tile,duty}:{tile,duty,to});
 report(w,'environment',name+' begins',fee+' coins for the next '+watchDays+' days '+(to===undefined?'around parcel '+(tile+1):'along the streets between two posts')+'.');
}
