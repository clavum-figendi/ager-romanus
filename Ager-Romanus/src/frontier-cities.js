import {deepFreeze,validateContent} from './content.js';
import {canonicalHash} from './kernel.js';

import {TOWNS,townOf} from './towns.js';
export const FRONTIER_CITIES=TOWNS;
export const frontierCity=townOf;
const cache=new WeakMap();
function parcels(coastal){
 const list=new Map();
 const p=(x,y,terrain,owner='public',road=false,building=null)=>list.set(y*28+x,{tile:y*28+x,terrain,owner,road,building});
 if(coastal){
  for(let x=22;x<28;x++)for(let y=16;y<28;y++)if(y>=25||x>=25||x+y>=47)p(x,y,'water');
  // A natural rise for the arx rather than a checkerboard of hill parcels.
  for(let y=5;y<=13;y++)for(let x=18;x<=25;x++)if(Math.hypot(x-21.5,y-9)+.8*Math.sin(x*1.7+y*2.3)<3.3)p(x,y,'hill');
  p(24,22,'grass','public',true,'landing');
  for(const [x,y] of [[20,17],[21,17],[21,18],[21,19],[21,20],[21,21],[21,22],[22,22],[23,22]])p(x,y,'grass','public',true);
  // Cosa had no river: above the shore the generic stream is dry land; below, it
  // becomes the channel cut to the lagoon and sea (the "Tagliata").
  for(let y=0;y<16;y++){const rx=22+Math.floor((y%14)/5);for(const x of [rx,rx+1])if(!list.has(y*28+x))p(x,y,y<3?'forest':'grass');}
  // The Capitolium on the arx, reached by a lane climbing from the decumanus.
  for(const [x,y] of [[21,12],[21,11],[21,10]])p(x,y,list.get(y*28+x)?.terrain==='hill'?'hill':'grass','public',true);
  p(20,21,'grass','public',false,'granary');p(21,9,'hill','sacred',false,'temple');
 }else{
  for(let y=2;y<=10;y++)for(let x=2;x<=10;x++)if(!(x>=9&&y>=9)&&Math.hypot(x-6,y-6)+.8*Math.sin(x*1.9+y*1.3)<3.6)p(x,y,'hill');
  for(let x=15;x<=26;x++)for(let y=24;y<=27;y++)if(y===25||y===26)p(x,y,'water');
  for(const [x,y] of [[20,13],[21,13],[22,13],[23,13],[24,13],[25,13],[25,14],[25,15]])p(x,y,'grass','public',true);
  p(25,12,'grass','public',false,'granary');p(20,12,'grass','sacred',false,'temple');
 }
 return [...list.values()].sort((a,b)=>a.tile-b.tile);
}
/** Adds registry towns passing `test` to a catalogue (in place): office, scenario, initial stores and routes.
 *  The first three towns keep their 28-parcel layout, which the expansion layer replaces; towns with a site
 *  spec start on their 64-parcel map and join the catalogue with the expansion works their maps use. */
export function addTowns(db,test){
 for(const [id,c] of Object.entries(TOWNS)){
  if(!test(c)||Object.hasOwn(db.scenarios,id))continue;
  if(c.officeName&&!Object.hasOwn(db.offices,c.office))db.offices[c.office]={name:c.officeName,capabilities:['construct','spend','tax','trade','ritual','levy'],termDays:360};
  const site=c.map?{mapSize:64,atlasId:c.atlas}:{parcels:parcels(c.coastal)};
  db.scenarios[id]={id,name:c.name,geography:c.geography,office:c.office,startYearBCE:c.start,history:[],climate:c.climate,initial:{...c.initial,...site,routes:c.routes.map(([type,capacity,travelDays],i)=>({id:i+4,type,capacity,travelDays,closedUntil:0}))}};
 }
}
export function frontierContent(base){
 if(cache.has(base))return cache.get(base);
 const db=structuredClone(base);
 addTowns(db,c=>!c.map);
 delete db.hash;db.hash=canonicalHash(db);validateContent(db);const result=deepFreeze(db);cache.set(base,result);cache.set(result,result);return result;
}
export function nameFrontierNeighbors(w){const c=frontierCity(w.options.scenario);if(c&&w.content.scenarios[w.options.scenario].office===c.office)w.neighbors.forEach((n,i)=>n.name=c.neighbors[i]);}
