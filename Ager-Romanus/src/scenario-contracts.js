// Optional, hash-bound contracts live outside released pack manifests.
import {edgeAvailable,planRoute} from './transport-graph.js';
import {WORKS_ROLES} from './maritime.js';
import {CROPS as SETTLEMENT_CROPS,BUILDINGS,BUILDINGS_V2,BUILDINGS_V5,BUILDINGS_V6} from './settlement-catalog.js';
const SETTLEMENT_DEFINITIONS={buildings:{...BUILDINGS,...BUILDINGS_V2,...BUILDINGS_V5,...BUILDINGS_V6},crops:SETTLEMENT_CROPS};
import {HISTORY} from './history.js';
const classes=['attested','inferred','disputed','abstraction','fictional'];
const fail=(path,message)=>{throw new Error(`Invalid scenario contract ${path}: ${message}`);};
const requireAt=(ok,path,message)=>{if(!ok)fail(path,message);};
const text=(v,p)=>requireAt(typeof v==='string'&&v.trim().length>0&&v.length<=4000,p,'nonempty text required');
function record(v,keys,p){requireAt(v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k)),p,'unknown/missing fields');}
const unique=(a,p)=>requireAt(Array.isArray(a)&&a.length<=128&&new Set(a).size===a.length,p,'unique bounded list required');
export function validateScenarioContracts(db,base){
 if(!Object.hasOwn(db,'scenarioContracts'))return true;
 const contracts=db.scenarioContracts;
 requireAt(contracts&&typeof contracts==='object'&&!Array.isArray(contracts)&&Object.keys(contracts).length<=128,'root','scenario dictionary required');
 for(const [id,c] of Object.entries(contracts)){
  const p=id,s=db.scenarios[id];requireAt(!!s,p,'unknown scenario');
  record(c,['revision','origin','geography','chronology','relations','policy','requiredMarkets','coverage'],p);
  requireAt(c.revision==='coverage-v1',p+'.revision','unsupported revision');
  text(c.geography,p+'.geography');requireAt(c.geography===s.geography,p+'.geography','must match scenario geography');
  record(c.origin,['kind','id','version','contentHash'],p+'.origin');
  const origin=db.packs.find(m=>m.id===c.origin.id);
  requireAt(c.origin.kind==='pack'&&origin&&origin.version===c.origin.version&&origin.contentHash===c.origin.contentHash,p+'.origin','pack identity/hash mismatch');
  record(c.chronology,['startYearBCE','endYearBCE','eventIds','absence'],p+'.chronology');
  requireAt(c.chronology.startYearBCE===s.startYearBCE&&Number.isSafeInteger(c.chronology.endYearBCE)&&c.chronology.endYearBCE<=s.startYearBCE&&c.chronology.endYearBCE>=-500,p+'.chronology','scenario period mismatch');
  unique(c.chronology.eventIds,p+'.chronology.eventIds');
  // v1 deliberately declares no new period-specific schedule. External tables
  // are audited by scenarioCoverage(), not mistaken for provincial events.
  requireAt(c.chronology.eventIds.length===0,p+'.chronology.eventIds','coverage-v1 has no period-specific chronology');text(c.chronology.absence,p+'.chronology.absence');
  requireAt(Array.isArray(c.relations)&&c.relations.length===4,p+'.relations','four initial regional relationships required');
  const seen=new Set();for(const [i,r] of c.relations.entries()){
   const q=p+'.relations['+i+']';record(r,['neighbor','name','trust','history'],q);
   requireAt(Number.isSafeInteger(r.neighbor)&&r.neighbor>=0&&r.neighbor<=3&&!seen.has(r.neighbor),q+'.neighbor','unknown/duplicate neighbor');seen.add(r.neighbor);
   text(r.name,q+'.name');requireAt(Number.isSafeInteger(r.trust)&&r.trust>=0&&r.trust<=100,q+'.trust','integer 0..100 required');
   requireAt(s.history.includes(r.history),q+'.history','scenario history reference required');
  }
  record(c.policy,['annualGrain','destination','history'],p+'.policy');
  requireAt(id==='sicily-agyrium'&&c.policy.annualGrain===200&&c.policy.destination==='n3',p+'.policy','coverage-v1 supports the existing 200-unit Syracuse mandate only');
  requireAt(s.history.includes(c.policy.history),p+'.policy.history','scenario history reference required');
  requireAt(Array.isArray(c.requiredMarkets)&&c.requiredMarkets.length>0&&c.requiredMarkets.length<=16,p+'.requiredMarkets','nonempty bounded requirements required');
  const requirements=new Set();for(const [i,r] of c.requiredMarkets.entries()){
   const q=p+'.requiredMarkets['+i+']';record(r,['from','to','quantity','reason'],q);
   for(const endpoint of ['from','to'])requireAt(/^(city|n[0-3]|external)$/.test(r[endpoint]),q+'.'+endpoint,'unknown market node');
   requireAt(r.from!==r.to&&Number.isSafeInteger(r.quantity)&&r.quantity>=1&&r.quantity<=1000000,q,'distinct endpoints and positive bounded cargo required');
   const key=r.from+'>'+r.to;requireAt(!requirements.has(key),q,'duplicate directed requirement');requirements.add(key);text(r.reason,q+'.reason');
  }
  requireAt(c.requiredMarkets.some(r=>r.from==='city'&&r.to===c.policy.destination&&r.quantity>=c.policy.annualGrain),p+'.policy','mandate destination/capacity must be a required starting market');
  requireAt(Array.isArray(c.coverage)&&c.coverage.length>0&&c.coverage.length<=128,p+'.coverage','mechanic inventory required');
  const mechanics=new Set();for(const [i,r] of c.coverage.entries()){
   const q=p+'.coverage['+i+']';record(r,['id','targets','history','classification','bias','abstraction','gap'],q);text(r.id,q+'.id');requireAt(!mechanics.has(r.id),q+'.id','duplicate mechanic');mechanics.add(r.id);
   requireAt(Array.isArray(r.targets)&&r.targets.length>0&&r.targets.length<=64,q+'.targets','implemented targets required');
   for(const t of r.targets){
    record(t,['table','id','origin'],q+'.targets');requireAt(['buildings','crops','offices','scenarios'].includes(t.table)&&Object.hasOwn(db[t.table],t.id),q+'.targets',`unknown implemented target ${t.table}.${t.id}`);
    const isBase=Object.hasOwn(base?.[t.table]??{},t.id);
    requireAt(t.origin==='base'?isBase:t.origin==='expansion'?!isBase&&t.table==='buildings'&&WORKS_ROLES.includes(t.id):t.origin==='settlement'?!isBase&&Object.hasOwn(SETTLEMENT_DEFINITIONS[t.table]??{},t.id):!isBase&&t.origin===c.origin.id&&((t.table==='offices'&&t.id===s.office)||(t.table==='scenarios'&&t.id===id)),q+'.targets',`definition origin mismatch ${t.table}.${t.id}`);
   }
   unique(r.history,q+'.history');for(const h of r.history)requireAt(s.history.includes(h)||HISTORY.some(v=>v.id===h),q+'.history','unknown visible history '+h);
   requireAt(classes.includes(r.classification),q+'.classification','unknown evidence class');
   text(r.bias,q+'.bias');text(r.abstraction,q+'.abstraction');
   requireAt(typeof r.gap==='string'&&r.gap.length<=4000,q+'.gap','gap text required');
   requireAt(r.history.length>0||r.gap.trim().length>0,q+'.gap','uncovered mechanics need an explicit absence');
   if(r.classification==='attested')requireAt(r.history.some(h=>db.history[h]?.classification==='attested'&&db.history[h].sources.length),q+'.classification','attested coverage needs an attested sourced scenario claim');
  }
  // This is an inventory of implemented definitions, not aspirational features.
  for(const [table,ids] of [['buildings',Object.keys(db.buildings)],['crops',Object.keys(db.crops)],['offices',[s.office]],['scenarios',[id]]])for(const target of ids)
   requireAt(c.coverage.some(r=>r.targets.some(t=>t.table===table&&t.id===target)),p+'.coverage',`missing implemented target ${table}.${target}`);
 }
 return true;
}
export function validateRequiredMarkets(w,graph){
 const c=w.content.scenarioContracts?.[w.options.scenario];if(!c)return true;
 const options={day:w.day,waterLevel:w.weather==='dry'?45:w.weather==='storm'?140:100};
 for(const r of c.requiredMarkets){
  if(planRoute(graph,r.from,r.to,{...options,quantity:r.quantity}))continue;
  const reached=new Set([r.from]);let changed=true;
  while(changed){changed=false;for(const e of graph.edges)if(reached.has(e.from)&&!reached.has(e.to)&&edgeAvailable(e,{...options,quantity:r.quantity})){reached.add(e.to);changed=true;}}
  const blocked=graph.edges.filter(e=>reached.has(e.from)&&!reached.has(e.to)).map(e=>`${e.id}(${!e.open?'closed':e.capacity<r.quantity?`capacity ${e.capacity}<${r.quantity}`:'season/water window'})`).sort();
  fail(w.options.scenario+'.requiredMarkets',`unreachable ${r.from} -> ${r.to}; quantity=${r.quantity}; day=${w.day}; reached=[${[...reached].sort()}]; blocked=[${blocked}]; reason=${r.reason}`);
 }
 return true;
}
export function scenarioCoverage(w,timelines=[]){
 const scenario=w.content.scenarios[w.options.scenario],c=w.content.scenarioContracts?.[scenario.id];
 const period=c?.chronology??{startYearBCE:scenario.startYearBCE,endYearBCE:scenario.startYearBCE-10};
 return {revision:c?.revision??'released',origin:c?.origin??null,geography:scenario.geography,
  chronology:{...period,relevantEvents:timelines.flat().filter(e=>e.yearBCE<=period.startYearBCE&&e.yearBCE>=period.endYearBCE).map(e=>e.id),absence:c?.chronology.absence??'No period-specific chronology is declared for this scenario.'},
  coverage:c?.coverage??[],missing:c?.coverage.filter(r=>r.gap).map(r=>({id:r.id,gap:r.gap}))??[{id:'inventory',gap:'Released scenario has no validated mechanic coverage inventory.'}]};
}
