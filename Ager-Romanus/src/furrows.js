import {newContracts} from './contracts.js';
import {localDay} from './local-weather.js';

export const canTend=w=>!!w?.logistics&&newContracts(w)&&w.options.settlementRevision==='settlement-v6';
export const tendJobs=w=>w.queue.filter(e=>e.type==='furrow');
export const practices={mulch:'Spread straw',ditch:'Clear ditches'};
export const term=8;
const clamp=n=>Math.min(100,Math.max(0,n));
export function plot(w,id){
 const t=w.map.tiles.find(t=>t.estateId===id);
 return {band:t?.elevation??4,tile:t?.id};
}
// An index of wetness, not millimetres. Free-draining slopes shed more
// of each shower. Estimate the starting bed, then track actual days on site.
export function balance(value,band,day){
 return clamp(value+Math.floor(day.rain*(14-band)/12)-Math.max(0,day.loss+(band>=6?2:band<=2?-1:0)));
}
export function moisture(w,band){
 let value=62-3*band+({rain:16,storm:20,dry:-17}[w.weather]??0);
 for(let d=Math.max(0,w.day-9);d<=w.day;d++)value=balance(value,band,localDay(w,d));
 return value;
}
export function dayWork(data,band,day){
 const water=balance(data.water,band,day);
 if(data.elapsed<0)return {...data,water,elapsed:data.elapsed+1};
 const useful=data.task==='mulch'?water<45:water>58;
 const points=day.frost?0:useful?2:water>=35&&water<=65?1:0;
 return {...data,water,score:data.score+points,elapsed:data.elapsed+1};
}
export function estimate(w,id,task,delay=0){
 const {band,tile}=plot(w,id),farm=w.estates[id];
 let water=moisture(w,band);
 for(let i=1;i<=delay;i++)water=balance(water,band,localDay(w,w.day+i));
 let data={estate:id,task,water,elapsed:0,score:0};
 const days=[];
 for(let i=1;i<=term;i++){
  const day=localDay(w,w.day+delay+i);
  data=dayWork(data,band,day);days.push({...day,water:data.water});
 }
 const fee=12+farm.area*2,benefit=Math.min(100-farm.soil,Math.floor(data.score/3));
 const jobs=tendJobs(w);
 const issue=!w.authority.spend?'Public spending requires office.':jobs.some(e=>e.data.estate===id)?'Crew already assigned.':
  jobs.length>=2?'Both crews are in the fields.':w.treasury<fee?'Insufficient public coin.':farm.soil>=100?'Soil already at full strength.':'';
 return {id,task,water,days,band,tile,fee,benefit,issue};
}
export function workTick(w,data,schedule,report){
 const next=dayWork(data,plot(w,data.estate).band,localDay(w));
 if(next.elapsed<term){schedule(w,w.day+1,2,'furrow',next);return;}
 const farm=w.estates[next.estate],gain=Math.min(100-farm.soil,Math.floor(next.score/3));
 farm.soil+=gain;
 report(w,'agriculture',practices[next.task]+' · work complete',farm.name+' · soil strength +'+gain+' after eight days.','significant');
}

export const wetColors=['#be673a','#d6ae53','#82984f','#3d9b91','#4176ab'];
export const wetColor=n=>wetColors[n<20?0:n<40?1:n<60?2:n<80?3:4];
export function wetCells(w){
 const colors=Array.from({length:10},(_,i)=>wetColor(moisture(w,i)));
 return w.map.tiles.filter(t=>t.terrain!=='water'&&!t.building&&!t.road)
  .map(t=>({id:t.id,color:t.ground==='marsh'?wetColors[4]:colors[t.elevation??4]}));
}
