import {beat,protectedSites,postIssue,watchDays} from './quarter.js';
import {serviceSites} from './settlement.js';
import {fireRisk,guardSites} from './fire.js';
import {feverReview,floodSite,floodChance} from './settlement-geography.js';
import {getBuildings} from './content.js';

// A briefing can change the view, never the rolls. The same reach, flood,
// fever and fire functions are used in the simulation and on the watch board.
export function watchModel(w,duty){
 const tiles=w.map.tiles,defs=getBuildings(w),role=k=>defs[k]?.role??k;
 const active=protectedSites(w,duty),sites=guardSites(w,role);
 const unguarded={...sites,patrol:new Set()};
 const homes=serviceSites(w).houses,next=(Math.floor(w.day/30)+1)*30;
 const dates=[next,next+30];
 const fires=new Map((w.fires??[]).map(f=>[f.tile,f]));
 const exposed=new Set(duty==='fever'?feverReview(w,homes,next).exposed.map(t=>t.id):[]);
 const risk=new Map(),posts=[];
 for(const t of tiles){
  if(t.terrain!=='water'&&t.ground!=='marsh'&&(t.building||t.road))posts.push(t);
  if(!t.building)continue;
  const n=duty==='fire'?fireRisk(w,t,role,sites):duty==='flood'?Number(floodSite(w.map,t)):Number(exposed.has(t.id));
  if(n||duty==='fire'&&(fires.has(t.id)||active.has(t.id)&&fireRisk(w,t,role,unguarded)))risk.set(t.id,n);
 }
 function score(reach){
  let count=0,value=0;
  for(const id of reach.keys()){
   if(!risk.has(id)||active.has(id))continue;
   count++;
   value+=duty==='fire'?(fires.has(id)?1000:0)+risk.get(id):duty==='flood'&&role(tiles[id].building.type)==='granary'?4:1;
  }
  return {count,value};
 }
 let best=null,high=0;
 // Consider only stations close enough to reach an exposed parcel.
 const candidates=new Set();
 for(const id of risk.keys()){
  if(active.has(id))continue;
  const t=tiles[id];
  for(let dy=-8;dy<=8;dy++)for(let dx=Math.abs(dy)-8;dx<=8-Math.abs(dy);dx++)
   candidates.add((t.y+dy)*w.map.width+t.x+dx);
 }
 for(const t of posts)if(candidates.has(t.id)){
  const {value}=score(beat(w.map,t.id));
  if(value>high){best=t.id;high=value;}
 }
 const hot=[...risk.keys()].sort((a,b)=>(fires.get(b)?.intensity??0)-(fires.get(a)?.intensity??0)||risk.get(b)-risk.get(a)||a-b);
 function preview(id){
  const reach=beat(w.map,id),{count}=score(reach);
  const issue=postIssue(w,id,duty)||(!count?'No additional exposed buildings in reach.':'');
  let detail;
  if(duty==='fire'){
   const scores=[...reach.keys()].filter(k=>risk.has(k)&&!active.has(k)).map(k=>risk.get(k));
   const worst=Math.max(0,...scores);
   detail=`Highest fire risk score among newly covered buildings · ${worst} → ${Math.max(0,worst-10)}. Patrols halve daily building damage and lower flame intensity by one each night.`;
  }else if(duty==='flood'){
   detail=`At today’s weather the monthly risk is ${floodChance(w.weather,false)}%. Monthly chance of local bank damage drops from 40% to ${floodChance('storm',true)}% in storms and 15% to ${floodChance('rain',true)}% in rain. Town-wide losses and river closures can still occur.`;
  }else{
   const loss=extra=>dates.reduce((sum,d)=>{
    // Existing care can lapse before the next monthly assessment.
    const future=protectedSites({...w,day:d},duty);
    if(extra)for(const k of reach.keys())future.add(k);
    return sum+feverReview(w,homes,d,future).loss;
   },0);
   const before=loss(false),after=loss(true);
   detail=`Seasonal health loss at the next two reviews · ${before} → ${after} at current occupancy. ${before===after?'No projected benefit this term. Save the fee for the fever season.':'Care limits illness in exposed homes. The marsh remains.'}`;
  }
  return {reach,count,detail,issue};
 }
 return {risk,active,best,hot,posts,preview,fires,defs,dates,term:watchDays};
}
