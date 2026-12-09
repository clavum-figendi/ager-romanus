// Opt-in provincial content. Existing embedded saves never pass through here.
import {DEFAULT_CONTENT,validateContent,deepFreeze} from './content.js';
import {canonicalHash} from './kernel.js';
import coverageData from '../content/sicily-coverage-v1.json' with {type:'json'};
export const SICILY_ID='sicily-agyrium';
const sources=['Cicero, In Verrem II.3.67–74: https://www.attalus.org/cicero/verres23_2.html','Cicero, In Verrem II.3.12–15: https://www.attalus.org/cicero/verres23.html','Cicero, In Verrem II.4.106–115 (Ceres at Henna): https://www.attalus.org/cicero/verres24_3.html'];
export const SICILY_PACK=deepFreeze({manifest:{id:'sicily-community',version:'1.0.0',dependencies:{}},content:{
 offices:{'sicilian-delegate':{name:'Agyrium civic grain delegate (gameplay office)',capabilities:['construct','spend','trade','ritual'],termDays:360}},
 scenarios:{[SICILY_ID]:{id:SICILY_ID,name:'Agyrium · Sicily, 73 BCE',startYearBCE:73,geography:'Inland Sicily; schematic Agyrium district, NOT surveyed ancient parcels',office:'sicilian-delegate',history:['sicily-tithe','sicily-rights','sicily-cult'],climate:'normal',initial:{treasury:3800,grain:6400,timber:240,stone:220,taxRate:10,routes:Array.from({length:8},(_,id)=>({id,type:'road',capacity:700+(id%4)*150,travelDays:5+(id%4)*3,closedUntil:0}))}}},
 history:{
 'sicily-tithe':{title:'Agyrium and the tithe collector',classification:'disputed',yearBCE:73,geography:'Agyrium, Sicily',text:'Cicero alleges that Apronius and Verres coerced Agyrium into collective collection and a huge supplementary grain payment (II.3.67–74). He names Apollodorus Pyragrus as a leading witness. This is prosecution rhetoric; the second-action speeches were published without being delivered. The game starts in 73 BCE as a composite of the governorship. Ten percent is a simplified lawful baseline, NOT the alleged bonus. Grain units, prices, mandates and freight are authored gameplay values.',sources},
 'sicily-rights':{title:'Local rights under provincial power',classification:'abstraction',text:'Sicilian communities had differing treaty, exemption and tithe statuses (II.3.12–15); Sicilian towns paid on different terms. Agyrium is a tithe-paying case. You manage civic grain and works, with less power than a Roman colonial duumvirate: no dilectus, no power to rewrite the tithe, and no general power to adjudicate private tenure; consensual lease registration remains available through works and trade powers. Private land cannot simply become public; consensual acquisition remains available. Leases, actors other than Apollodorus and household groups are composites. Roman class labels and names are replaced, but underlying social categories and annual elections remain engine abstractions.',sources},
 'sicily-cult':{title:'Cult, food and work',classification:'inferred',text:'Cicero II.4.106–115 describes the importance of Ceres at Henna. A Demeter/Kore gathering in this district is a regional inference. Ritual commands consume actual food, pay services and interrupt work. Local cult officials are invented composites. Map geometry and route lengths are schematic; Herbita, Henna, Catina and Syracuse are named contacts on a schematic network.',sources}
 }
}});
export function provincialDuty(w){
 const year=Math.floor(w.day/360),shipments=(w.logistics?.shipments??[]).filter(s=>s.purpose!=='aid'&&s.commodity==='grain'&&s.to==='n3'&&Math.floor(s.depart/360)===year);
 const dispatched=shipments.reduce((n,s)=>n+s.quantity,0),delivered=shipments.filter(s=>s.status==='arrived').reduce((n,s)=>n+s.quantity,0);
 const required=w.content.scenarioContracts?.[SICILY_ID]?.policy.annualGrain??200;
 return {year,required,dispatched,delivered,remaining:Math.max(0,required-dispatched)};
}
const cache=new WeakMap();
export function provincialContent(base=DEFAULT_CONTENT,{revision}={}){
 if(revision!==undefined){
  if(revision!=='coverage-v1')throw new Error('Unknown scenario coverage revision');
  const released=provincialContent(base);
  if(released.scenarioContracts?.[SICILY_ID]?.revision===revision)return released;
  const db=structuredClone(released),origin=db.packs.find(m=>m.id===SICILY_PACK.manifest.id);
  db.scenarioContracts={...db.scenarioContracts,[SICILY_ID]:{...structuredClone(coverageData),origin:{kind:'pack',id:origin?.id,version:origin?.version,contentHash:origin?.contentHash}}};
  delete db.hash;db.hash=canonicalHash(db);validateContent(db);return deepFreeze(db);
 }
 if(cache.has(base))return cache.get(base);
 validateContent(base);
 if(base.scenarios[SICILY_ID])return base;
 const db=structuredClone(base);
 for(const table of ['offices','scenarios','history'])Object.assign(db[table],structuredClone(SICILY_PACK.content[table]));
 db.packs.push({...SICILY_PACK.manifest,contentHash:canonicalHash(SICILY_PACK.content)});
 delete db.hash;db.hash=canonicalHash(db);validateContent(db);deepFreeze(db);cache.set(base,db);cache.set(db,db);return db;
}
// Only called for a newly constructed world, before logistics/living detail.
export function initializeProvince(w){
 if(w.options.scenario!==SICILY_ID)return;
 const contract=w.content.scenarioContracts?.[SICILY_ID];
 if(contract)for(const r of contract.relations)Object.assign(w.neighbors[r.neighbor],{name:r.name,trust:r.trust});
 else ['Herbita','Henna','Catina','Syracuse'].forEach((name,i)=>w.neighbors[i].name=name);
 const groups=[['Rural laboring households','Sicilian laboring families'],['Tenant cultivators','Sicilian leaseholders'],['Craft and carrying households','Artisans and freed persons (composite)'],['Landed civic families','Sicilian landholders']];
 w.cohorts.forEach((c,i)=>{[c.name,c.status]=groups[i];w.society.groups[i].name=c.name;});
 const names=['Apollodorus Pyragrus','Damon (composite)','Sosistratos (composite)','Philistos (composite)','Damatra (composite)','Kallias (composite)'];
 w.society.actors.forEach((a,i)=>a.name=names[i]);
 w.estates.forEach((e,i)=>e.name='Agyrium holding '+(i+1)+' (schematic)');
 const cult=['Household offerings (composite)','Civic Demeter/Kore gathering (inferred)','District sanctuary gathering (inferred)','Carriers dining association (composite)'];
 w.society.religion.networks.forEach((n,i)=>n.name=cult[i]);
 w.factions.forEach((f,i)=>f.name=['Cultivator households','Civic landholders','Local cult attendants'][i]);
}
