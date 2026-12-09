import {createWorld,advance,command,stateHash,validateWorld} from '../src/sim.js';
import {VERSION,CONTENT_HASH} from '../src/content.js';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {writeFile} from 'node:fs/promises';
export function runCampaign(seed=240,years=10,policy='baseline'){
 if(!Number.isSafeInteger(years)||years<1||years>100)throw new Error('Years must be 1–100');
 const w=createWorld(seed);let stressMonths=0;
 if(policy==='baseline'){
  command(w,{type:'build',building:'well',tile:11+11*28});
  command(w,{type:'build',building:'road',tile:12+12*28});
  command(w,{type:'ration',enabled:true});
 }
 for(let month=0;month<years*12;month++){
  if(policy==='baseline'){
   if(w.grain<800&&w.treasury>700)command(w,{type:'import',neighbor:month%4,quantity:350});
   for(const d of [...w.decisions]){for(const choice of d.choices){if(command(w,{type:'decide',id:d.id,choice:choice.id}).ok)break;}}
  }
  advance(w,30);
  if(w.cohorts.some(c=>c.food<65))stressMonths++;
 }
 validateWorld(w);
 return {seed,years,policy,days:w.day,population:w.population,treasury:w.treasury,grain:w.grain,price:w.price,poorestFood:w.cohorts[0].food,debt:w.cohorts.reduce((a,c)=>a+c.debt,0),privateBuildings:w.stats.privateBuildings,grainImported:w.stats.imported,harvest:w.stats.lastHarvest,stressMonths,commands:w.journal.length,hash:stateHash(w)};
}
function quantiles(values){values.sort((a,b)=>a-b);return {min:values[0],p10:values[Math.floor((values.length-1)*.1)],median:values[Math.floor((values.length-1)*.5)],p90:values[Math.floor((values.length-1)*.9)],max:values.at(-1)};}
export function calibrate(count=1000,years=10){
 const start=performance.now(),campaigns=[];for(let i=0;i<count;i++)campaigns.push(runCampaign(i,years));
 return {count,years,simulationVersion:VERSION,contentHash:CONTENT_HASH,elapsedMs:Math.round(performance.now()-start),distributions:Object.fromEntries(['population','treasury','grain','price','poorestFood','debt','privateBuildings','stressMonths'].map(key=>[key,quantiles(campaigns.map(c=>c[key]))])),campaigns};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const args=process.argv.slice(2),get=(key,fallback)=>args.includes(key)?args[args.indexOf(key)+1]:fallback;
 if(args.includes('--calibrate')){
  const count=Number(get('--count',1000)),years=Number(get('--years',10));if(!Number.isInteger(count)||count<1||count>10000)throw new Error('Count must be 1–10000');
  const report=calibrate(count,years),out=get('--out','artifacts/calibration.json');await writeFile(out,JSON.stringify(report,null,2));console.log(JSON.stringify({...report,campaigns:undefined,output:out},null,2));
 }else console.log(JSON.stringify(runCampaign(Number(get('--seed',240)),Number(get('--years',10)),get('--policy','baseline')),null,2));
}
