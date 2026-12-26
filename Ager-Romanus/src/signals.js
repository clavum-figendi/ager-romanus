import {functioning} from './built.js';
import {newContracts} from './contracts.js';
import { notYours } from './polity/state.js';

export const signalTerm=180,signalFee=72,signalFuel=6;
export const canSignal=w=>!!w?.settlement?.world&&newContracts(w)&&w.options.settlementRevision==='settlement-v6';
export const signals=w=>(w?.queue??[]).filter(e=>e.type==='signal'&&e.day>w.day).sort((a,b)=>a.seq-b.seq);
const sq=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
const height=t=>t.elevation??0;
const mast=t=>height(t)+(t.building?.type==='tower'?5:3);
const obstacle=t=>height(t)+(t.terrain==='forest'||t.building?.type==='wall'?2:t.building?1:0);

// Sample the centre line at the dominant axis, comparing heights as
// integers. A ridge grazing the ray counts as a blocked view.
export function sight(map,a,b,range,eye=mast(b)){
 if(sq(a,b)>range*range)return false;
 const n=Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y)),top=mast(a);
 for(let i=1;i<n;i++){
  const x=Math.round((a.x*(n-i)+b.x*i)/n),y=Math.round((a.y*(n-i)+b.y*i)/n);
  if(obstacle(map.tiles[y*map.width+x])*n>=top*(n-i)+eye*i)return false;
 }
 return true;
}
const open=t=>t&&t.terrain!=='water'&&t.ground!=='marsh'&&t.owner==='public'&&
 (!t.building||t.building.type==='tower'&&functioning(t));
export function network(w,extra){
 const map=w.map,posts=signals(w).map(e=>map.tiles[e.data.tile]);
 if(extra)posts.push(extra);
 const forum=map.tiles.find(t=>t.building?.type==='forum'&&functioning(t));
 const linked=forum?[forum]:[],edges=[];
 for(let i=0;i<linked.length;i++)for(const p of posts){
  if(!open(p)||linked.includes(p)||!sight(map,linked[i],p,30))continue;
  linked.push(p);edges.push([linked[i],p]);
 }
 const live=linked.slice(1);
 const fields=map.tiles.filter(t=>Number.isInteger(t.estateId));
 const ports=map.tiles.filter(t=>['harbor','landing','shipyard'].includes(t.building?.type)&&functioning(t));
 const seen=t=>live.some(p=>sight(map,p,t,18,height(t)+1));
 const estates=new Set(fields.filter(seen).map(t=>t.estateId));
 return {forum,posts,edges,live,fields,ports,estates,seen,coast:ports.some(seen),town:live.some(t=>sq(forum,t)>=36)};
}
export const warned=(net,t)=>t?.target==='estate'?net.estates.has(t.site):t?.target==='coast'?net.coast:t?.target==='town'?net.town:false;
export function alarm(w,t){
 return !!t&&signals(w).length>0&&warned(network(w),t);
}
export function signalIssue(w,t,net=network(w)){
 if(!w.authority.spend)return notYours(w,'alarm')??'Only a magistrate can station lookouts.';
 if(net.posts.length>=3)return 'All three stations are staffed.';
 if(!open(t)||net.posts.includes(t))return 'Choose vacant public land or a working public tower.';
 if(!net.forum)return 'Restore the forum to receive signals.';
 if(![net.forum,...net.live].some(a=>sight(w.map,a,t,30)))return 'No clear signal to the forum or a linked station within 30 parcels.';
 if(w.treasury<signalFee||w.timber<signalFuel)return 'The town needs 72 coins and 6 timber.';
 return '';
}
export function rankedSites(w,net){
 const threat=w.settlement.world.threats[0],items=[],targets=net.fields.filter(t=>!net.estates.has(t.estateId));
 if(!net.forum)return items;
 for(const t of w.map.tiles){
  if(!open(t)||net.posts.includes(t)||![net.forum,...net.live].some(a=>sight(w.map,a,t,30)))continue;
  let grain=0,count=0,urgent=false;
  for(const f of targets)if(sight(w.map,t,f,18,height(f)+1)){
   count++;if(w.options.information!=='strict')grain+=w.estates[f.estateId]?.grain??0;
   if(threat?.target==='estate'&&threat.site===f.estateId)urgent=true;
  }
  const sea=!net.coast&&net.ports.some(p=>sight(w.map,t,p,18,height(p)+1)),town=!net.town&&sq(t,net.forum)>=36;
  if(sea&&threat?.target==='coast'||town&&threat?.target==='town')urgent=true;
  items.push({tile:t.id,score:(urgent?1e8:0)+count*10000+(sea?5000:0)+(town?6000:0)+Math.min(grain,4000)+height(t)});
 }
 return items.sort((a,b)=>b.score-a.score||a.tile-b.tile);
}
export function signalCells(w){
 if(!canSignal(w))return [];
 const net=network(w),sites=new Set(net.posts.length>=3?[]:rankedSites(w,net).map(q=>q.tile));
 const cells=[];
 for(const t of w.map.tiles){
  const color=net.posts.includes(t)||net.forum===t?'#ff8b21':net.seen(t)?'#27bfa7':Number.isInteger(t.estateId)?'#df4c34':sites.has(t.id)?'#dabe6e':null;
  if(color)cells.push({id:t.id,color});
 }
 return cells;
}
