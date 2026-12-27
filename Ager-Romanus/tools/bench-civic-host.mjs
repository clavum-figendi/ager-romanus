// node tools/bench-civic-host.mjs <previous Ager-Romanus directory>
// Measure just the host loops. For complete years use bench-isolated.mjs.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const engines=[];
for(const dir of [process.argv[2],'.']){
 const load=name=>import(pathToFileURL(resolve(dir,'src',name+'.js')));
 const {publishSociety}=await load('society');
 engines.push({...await load('built'),publishSociety});
}
const roles=new Map([['house','housing']]);
const world={
 options:{},
 map:{tiles:Array.from({length:9216},(_,id)=>({
  id,x:id%96,y:Math.floor(id/96),road:id%12===0,
  building:id%288===0?{type:id%576?'house':'forum',progress:id%864?100:75}:null
 }))},
 cohorts:[0,1,2,3].map(id=>({id})),
 society:{groups:[]}
};
for(let i=0;i<200;i++){
 world.society.groups=Array.from({length:i%129},(_,k)=>({
  cohort:(k+i)%4,count:k%9,wealth:123*k,debt:k,inventory:i,food:k%59,health:i%89
 }));
 const results=engines.map(x=>{
  x.trackBuilt(world,true);
  x.publishSociety(world);
  const r=JSON.stringify([world.population,world.society.aggregate,x.housingSites(world,roles),x.unfinished(world),x.roadStamp(world)]);
  x.trackBuilt(world,false);
  return r;
 });
 assert.equal(results[0],results[1]);
}
function bench(name,n,run){
 const times=[[],[]];
 let expected;
 for(let round=0;round<10;round++)for(const i of [round%2,1-round%2]){
  const engine=engines[i],at=process.threadCpuUsage();
  let total=0;
  for(let j=0;j<n;j++)total+=run(engine);
  const {user,system}=process.threadCpuUsage(at);
  expected??=total;
  assert.equal(total,expected);
  if(round)times[i].push((user+system)/1000);
 }
 console.log(name,n,'iterations, median CPU ms, previous and current',...times.map(v=>v.sort((a,b)=>a-b)[4]));
}
bench('Tick housing',2500,x=>{
 x.trackBuilt(world,true);
 const n=x.housingSites(world,roles).length;
 x.trackBuilt(world,false);
 return n;
});
bench('Cohort publication',5000,x=>{x.publishSociety(world);return world.population;});
