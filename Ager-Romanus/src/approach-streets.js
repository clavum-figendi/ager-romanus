// New campaigns only. Store the resulting plan as ordinary initial parcels so neither
// an old replay nor a server loading a save needs to run the planner.
import {connectedRoads} from './transport-graph.js';
import {canonicalHash} from './kernel.js';
import {validateContent,deepFreeze} from './content.js';
const dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
export function approachContent(base,w){
 const id=w.options.scenario,initial=base.scenarios[id].initial;
 if(!initial.atlasId||initial.mapSize!==w.map.width)return base;
 const {tiles,width}=w.map,forum=tiles.find(t=>t.building?.type==='forum');
 const homes=tiles.filter(t=>t.building?.type==='housing'&&!t.road),roads=connectedRoads(w.map);
 if(!forum||homes.length<6)return base;
 const fixed=new Set((initial.parcels??[]).map(p=>p.tile)),changes=new Map();
 const adj=t=>[t.id-1,t.id+1,t.id-width,t.id+width].map(i=>tiles[i]).filter(n=>n&&dist(n,t)===1);
 const free=t=>t&&!fixed.has(t.id)&&!changes.has(t.id)&&!t.road&&!t.building&&t.estateId===undefined&&t.terrain==='grass'&&t.owner==='public'&&!['marsh','shore'].includes(t.ground);
 const radius=homes.map(t=>dist(t,forum)).sort((a,b)=>a-b)[Math.floor(homes.length*.75)];
 const sites=tiles.filter(t=>['farm','quarry','landing','harbor','mine','forester'].includes(t.building?.type)||t.estateId!==undefined||t.terrain==='hill'&&dist(t,forum)<14);
 const pull=t=>sites.reduce((best,n)=>Math.min(best,dist(t,n)),24);
 const score=t=>Math.abs(dist(t,forum)-radius)*2+pull(t)+Math.abs(t.elevation-forum.elevation)*2;
 const starts=[...roads].map(i=>tiles[i]).filter(t=>dist(t,forum)<=radius+2&&adj(t).some(free)&&homes.some(h=>dist(h,t)<=3));
 starts.sort((a,b)=>score(a)-score(b)||a.id-b.id);
 const parcels=(t,building,road=false)=>changes.set(t.id,{tile:t.id,owner:building?'private':'public',terrain:'grass',road,building});
 const donors=homes.filter(t=>!fixed.has(t.id)&&dist(t,forum)>2).sort((a,b)=>dist(b,forum)-dist(a,forum));
 const take=Math.min(donors.length,Math.ceil(homes.length*.28));
 let moved=0;const roots=[];
 for(const root of starts){
  if(moved>=take||roots.length>=3)break;
  if(roots.some(r=>dist(r,root)<5))continue;
  let at=root;
  for(let step=0;step<5&&moved<take;step++){
   const options=adj(at).filter(free).sort((a,b)=>pull(a)-pull(b)||dist(b,forum)-dist(a,forum)||a.id-b.id);
   const next=options.find(t=>dist(t,forum)>=dist(at,forum)&&adj(t).filter(free).length>=2);
   const front=options.filter(t=>t!==next).slice(0,2);
   if(!front.length)break;
   if(step===0)roots.push(root);
   for(const to of front){
    if(moved>=take)break;
    const index=donors.findIndex(h=>dist(h,root)>2);if(index<0)break;
    const [from]=donors.splice(index,1);parcels(from,null);parcels(to,'housing');moved++;
   }
   if(!next||moved>=take||step===4)break;
   parcels(next,null,true);at=next;
  }
 }
 if(!moved)return base;
 const db=structuredClone(base);db.scenarios[id].initial.parcels=[...(initial.parcels??[]),...changes.values()];
 delete db.hash;db.hash=canonicalHash(db);validateContent(db);return deepFreeze(db);
}
