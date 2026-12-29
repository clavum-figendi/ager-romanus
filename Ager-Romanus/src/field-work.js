// Short public contracts. Distances on the illustrated survey never enter
// the core. The estate's real haul edge sets the cost of moving manure.
import {newContracts} from './contracts.js';
import {logisticsGraph} from './logistics.js';
import { notYours } from './polity/state.js';

export const tasks={manure:'Cart manure',hands:'Hire four hands',seed:'Supply seed'};
export const fieldJobs=w=>w.queue.filter(e=>e.type==='field');
export function fieldQuote(w,id,task){
 const estate=w.estates[id],work=w.logistics.crops.find(a=>a.estate===id)?.work;
 const seed=task==='seed'&&work?Math.max(0,estate.seed-work.seedSpent-estate.grain):0;
 const haul=task==='manure'?logisticsGraph(w).edges.find(a=>a.id==='estate'+id+':haul'):null;
 const days=task==='manure'?15+(haul?.open?Math.min(9,haul.days):10):task==='hands'?15:0;
 const coins=task==='manure'?estate.area*3+days:task==='hands'?60:0;
 const jobs=fieldJobs(w);
 let reason='';
 if(!newContracts(w))reason='Requires seasonal field work.';
 else if(!w.authority.spend)reason=notYours(w,'spend')??'Only the sitting magistrate can fund this.';
 else if(task==='manure'&&estate.soil>=100)reason='This soil is as good as it can be.';
 else if(task!=='manure'&&!work)reason='For grain fields only.';
 else if(task==='seed'&&(w.day>=work.sowEnd||!seed))reason='This farm has all the seed it needs.';
 else if(task==='hands'&&(w.day>=work.harvestDay||w.day+days<work.sowStart))reason='There is no work on the grain in the next fifteen days.';
 else if(days&&jobs.some(j=>j.data.estate===id))reason='Men are already at work here.';
 else if(days&&jobs.length>=3)reason='All three contractors are at work.';
 else if(w.treasury<coins||w.grain<seed)reason='There is not enough money or grain for it.';
 return {days,coins,seed,reason,connected:!!haul?.open};
}

export function startFieldWork(w,c,schedule,report){
 const {estate,task}=c,{days,coins,seed}=fieldQuote(w,estate,task),farm=w.estates[estate];
 if(seed){
  w.grain-=seed;w.stats.grainLedger.aid+=seed;farm.grain+=seed;
  report(w,'agriculture','Seed sent',farm.name+' receives '+seed+' grain from the public reserve.');
 }else{
  w.treasury-=coins;
  schedule(w,w.day+days,1,'field',{estate,task});
  report(w,'agriculture',tasks[task],farm.name+' · '+coins+' coins for '+days+' days.');
 }
}
export function finishFieldWork(w,{estate,task},report){
 const farm=w.estates[estate];
 if(task==='manure'){
  const gain=Math.min(6,100-farm.soil);
  farm.soil+=gain;
  report(w,'agriculture','Manure spread',farm.name+' · soil strength +'+gain+'.');
 }else report(w,'agriculture','Hands paid off','The hired hands have finished their term at '+farm.name+'.');
}
