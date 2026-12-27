// Compare the per-frame road projection stage in isolation. Excludes the
// identical building occlusion and Canvas paint operations in both versions.
import {countryScene,roadFrame} from '../src/landscape-engine.js';
import {startCampaign} from '../src/new-campaign.js';
import assert from 'node:assert/strict';

function noise(a,b){
 let n=Math.imul(a*491+113,374761393)^Math.imul(b*719+53,668265263);
 n=Math.imul(n^(n>>>13),1274126177);
 return ((n^(n>>>16))>>>0)/4294967296;
}

for(const [town,era] of [['cosa-218',1],['tarraco-218',0],['fregellae-209',0]]){
 const w=startCampaign(town,{seed:240,era}),{tiles,width}=w.map;
 const {roads,walkers}=countryScene(w.map,w.content.buildings);
 function original(t){
  let sum=0;
  for(let i=0;i<Math.min(90,Math.floor(roads.length*.5));i++){
   const tile=roads[Math.floor(noise(i,4)*roads.length)];
   const neighbors=[[1,0],[0,1],[-1,0],[0,-1]].map(([dx,dy])=>tiles[(tile.y+dy)*width+tile.x+dx])
    .filter(n=>n&&Math.abs(n.x-tile.x)+Math.abs(n.y-tile.y)===1&&(n.road||n.building?.type==='road'));
   if(!neighbors.length)continue;
   const next=neighbors[i%neighbors.length],phase=(t*(.045+noise(i,7)*.025)+noise(i,17))%2,f=phase<=1?phase:2-phase;
   const x=tile.x+.5+(next.x-tile.x)*f,y=tile.y+.5+(next.y-tile.y)*f;
   sum+=i+Math.floor(x)+Math.floor(y)+(x-y)*36+(x+y)*18;
  }
  return sum;
 }
 function current(t){
  const p=roadFrame(walkers,t);
  let sum=0;
  for(let k=0;k<p.length;k+=7)sum+=p[k]+p[k+1]+p[k+2]+p[k+3]+p[k+4];
  return sum;
 }
 const times=[[],[]],frames=5000;
 for(let r=0;r<8;r++){
  let previous;
  for(const i of [r%2,1-r%2]){
   const run=[original,current][i],at=process.threadCpuUsage();
   let total=0;
   for(let f=0;f<frames;f++)total+=run(f/60);
   const elapsed=process.threadCpuUsage(at);
   previous??=total;
   assert.equal(total,previous);
   if(r)times[i].push((elapsed.user+elapsed.system)/frames);
  }
 }
 console.log(town,walkers.length/7,'actors, median CPU us/frame, previous and current',...times.map(a=>a.sort((x,y)=>x-y)[3]));
}
