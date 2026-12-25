import {fits} from './polity/schema.js';
import {check as checkConstitutions} from './polity/check.js';
import GOVERNMENTS from '../content/constitutions/constitutions.json' with {type:'json'};
import {canonicalHash} from './kernel.js';
import {ATLAS_IDS} from './frontier-maps.js';
import {WORKS_ROLES} from './maritime.js';
import {validateScenarioContracts} from './scenario-contracts.js';
import {SETTLEMENT_VISUALS,SETTLEMENT_ROLES} from './settlement-catalog.js';
// Costs, time, yields and civic powers are explicitly gameplay abstractions.
const def=(name,cost,timber,stone,days,description,history)=>({name,cost,timber,stone,days,description,history,placeable:true});
const BASE_BUILDINGS={
 road:def('Gravel road',18,0,2,4,'Connect public parcels, ease cart transport and invite private investment.','Roman roads varied from simple tracks to engineered paved routes; these local lanes are an abstraction.'),
 well:def('Public well',90,8,18,12,'Reliable water lowers illness and protects nearby homes from fire.','Wells and springs supplied many communities; aqueducts were not universal.'),
 granary:def('Public granary',180,30,35,24,'Protect reserve grain from spoilage and hold emergency stores.','Public grain provision varied by place and period; municipal control here is simplified.'),
 market:def('Market colonnade',160,20,28,20,'Better market access and wages, especially for poorer households.','Markets connected town and countryside; prices and purchasing power remained unequal.'),
 temple:def('Civic sanctuary',240,24,60,35,'A functioning sanctuary enables civic feasts: shared food, time away from work and stronger regional ties.','Civic religious practice structured work calendars, institutions and public expenditure.'),
 quarry:def('Stone quarry',120,18,10,18,'Work a finite hill deposit, supplying stone each month. Must be on hills.','Stone quarrying required labor, tools and transport; local material shaped architecture.'),
 forester:def('Woodcutters’ lodge',95,12,6,14,'Cut local woodland for timber. Conservation slows cutting and improves regeneration.','Woodland supplied construction, tools and fuel, often under complex access rights.'),
 mine:def('Iron working',190,32,25,28,'Extract finite ore with timber fuel. A smithy makes tools from iron. Must be on hills.','Mining, smelting and smithing are compressed into a small local production chain.'),
 smithy:def('Smith’s workshop',145,25,20,20,'Consumes iron and fuel to make tools, improving harvest and quarry productivity.','Smiths repaired agricultural tools and produced iron goods; fuel was a substantial input.'),
 pasture:def('Managed pasture',70,12,4,10,'Raise carrying capacity for cattle and sheep, improving traction and wool income.','Livestock, grazing rights and crop cultivation shared a finite landscape.'),
 landing:def('River landing',160,35,18,22,'Open higher-capacity river trade. Must stand next to the river.','Seasonal river navigation linked inland settlements to regional markets.'),
 clinic:def('Care house',135,18,20,18,'Water, rest and charitable care reduce the consequences of illness.','A dedicated municipal clinic is a gameplay abstraction for the care that households and healers gave.'),
 firewatch:def('Night watch',105,24,12,16,'Organized watchmen protect homes and grain from fire; consumes upkeep.','Fire response relied on local organization; later imperial services should not be projected unchanged backward.'),
 housing:{name:'Private courtyard house',cost:65,timber:8,stone:6,days:20,placeable:false,description:'Private households invest when road access, capital and crowding justify building.',history:'Private building responds to opportunity rather than direct public placement.'},
 farm:{name:'Farmstead',cost:0,timber:0,stone:0,days:0,placeable:false,description:'An autonomous estate grows grain according to labor, soil, tools and rainfall.',history:'Aggregated estate units are an engineering abstraction of many holdings.'},
 forum:{name:'Forum',cost:0,timber:0,stone:0,days:0,placeable:false,description:'The public heart of civic business and administration.',history:'The scale and form of public spaces varied between communities.'}
};
for(const [key,d] of Object.entries(BASE_BUILDINGS)) Object.assign(d,{role:key,visual:key});
export const BUILDINGS=deepFreeze(BASE_BUILDINGS);
export const VERSION=3;
export const COMMAND_FIELDS={build:['building','tile'],purchase:['tile'],import:['neighbor','quantity'],release:['quantity'],tax:['rate'],ration:['enabled'],festival:[],diplomacy:['neighbor','action'],conserve:['enabled'],levy:['accept'],decide:['id','choice']};
for(const definition of Object.values(BUILDINGS)) Object.freeze(definition);
for(const fields of Object.values(COMMAND_FIELDS)) Object.freeze(fields);
Object.freeze(COMMAND_FIELDS);
// Declarative content is copied and frozen; it never mutates the process defaults.
export function deepFreeze(value){if(value&&typeof value==='object'&&!Object.isFrozen(value)){for(const v of Object.values(value))deepFreeze(v);Object.freeze(value);}return value;}
const BUILT_IN=new Set(GOVERNMENTS.constitutions.map(c=>c.id)),BUILT_IN_STARTS=new Set(GOVERNMENTS.constitutions.map(c=>c.scenario+'/'+c.startBCE));
/** The first thing wrong with the towns a pack governs, in the words of the checker; null when all is well. */
function governmentFault(g,scenarios){
 const shape=fits(g);if(shape.length)return shape[0];const faults=checkConstitutions(g);if(faults.length)return faults[0];
 for(const c of g.constitutions){const s=scenarios[c.scenario];if(BUILT_IN.has(c.id))return c.id+': unique-id: the game has a record of that name';if(!s)return c.id+': reference: no scenario '+c.scenario;if(s.startYearBCE!==c.startBCE)return c.id+': date: '+c.scenario+' begins in '+s.startYearBCE;if(BUILT_IN_STARTS.has(c.scenario+'/'+c.startBCE))return c.id+': unique-start: the game already describes '+c.scenario;}
 return null;
}
const TABLES=['buildings','commodities','crops','offices','scenarios','history','assets'];
export const ROLES=[...Object.keys(BUILDINGS),'producer',...WORKS_ROLES,...SETTLEMENT_ROLES];
export const CAPABILITIES=['construct','spend','tax','trade','ritual','levy'];
const idPattern=/^[a-z][a-z0-9_.-]{0,79}$/;
const integer=(x,min=0,max=1000000000)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
function check(ok,message){if(!ok)throw new Error('Invalid content: '+message);}
function fields(v,required,optional=[]){check(v&&typeof v==='object'&&!Array.isArray(v),'expected record');check(required.every(k=>Object.hasOwn(v,k))&&Object.keys(v).every(k=>[...required,...optional].includes(k)),'unknown/missing fields');}
function text(v,max=4000){check(typeof v==='string'&&v.length>0&&v.length<=max,'text');}
function safeContentTree(v,depth=0,budget={n:150000}){
 check(depth<24&&--budget.n>=0,'complexity limit');
 if(typeof v==='number')check(integer(v,-1000000000000,1000000000000),'safe integer required');
 else if(typeof v==='string')check(v.length<=500000,'string too long');
 else if(Array.isArray(v)){check(v.length<=10000,'collection too long');for(const x of v)safeContentTree(x,depth+1,budget);}
 else if(v&&typeof v==='object'){check(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null,'plain object required');for(const [k,x] of Object.entries(v)){check(!['__proto__','constructor','prototype'].includes(k),'unsafe key');safeContentTree(x,depth+1,budget);}}
 else check(v===null||typeof v==='boolean','JSON values only');
}
const base={schemaVersion:1,buildings:BUILDINGS,
 commodities:Object.fromEntries(['grain','timber','stone','iron','ore','tools','wool','meat'].map(k=>[k,{name:k[0].toUpperCase()+k.slice(1),unit:'unit',initial:0}])),
 crops:{grain:{name:'Grain',commodity:'grain',harvestDay:240,yield:110},barley:{name:'Barley (bulk grain)',commodity:'grain',harvestDay:210,yield:95}},
 offices:{duumvir:{name:'Colonial magistrate',capabilities:CAPABILITIES,termDays:360},'harbor-commissioner':{name:'Harbor works commissioner (gameplay office)',capabilities:['construct','spend','trade','ritual'],termDays:360},'supply-prefect':{name:'Emergency supply commissioner (gameplay office)',capabilities:['construct','spend','trade','levy'],termDays:180}},
 scenarios:{colony:{id:'colony',name:'Valle del Sole',startYearBCE:240,geography:'Central Italy (fictional locality)',office:'duumvir',history:[],initial:{},climate:'normal'},
 harbor:{id:'harbor',name:'A coastal community',startYearBCE:240,geography:'Tyrrhenian coast (fictional map)',office:'harbor-commissioner',history:[],climate:'wet',initial:{treasury:4600,grain:7000,timber:400,stone:260,parcels:[{tile:387,terrain:'grass',owner:'public',road:true,building:'landing'}],routes:[{id:0,type:'sea',capacity:1400,travelDays:8,closedUntil:0},{id:1,type:'sea',capacity:1200,travelDays:10,closedUntil:0}]}},
 'wartime-218':{id:'wartime-218',name:'Emergency supply, 218 BCE',startYearBCE:218,geography:'Central Italy (fictional inland supply community)',office:'supply-prefect',history:[],climate:'dry',initial:{treasury:1800,grain:2400,timber:180,tools:24,levy:{workers:48,days:180},routes:[{id:0,type:'road',capacity:350,travelDays:12,closedUntil:90}]}}},history:{},assets:{},packs:[]};
function dictionary(v){check(v&&typeof v==='object'&&!Array.isArray(v),'table record');check(Object.keys(v).length<=2000,'table size');for(const k of Object.keys(v))check(idPattern.test(k),'identifier');}
function quantities(v,db,{allowGrain=true,positive=false}={}){dictionary(v);for(const [k,q] of Object.entries(v)){check(Object.hasOwn(db.commodities,k),'unknown commodity '+k);check(allowGrain||k!=='grain','grain recipes/costs are reserved for the reconciled food ledger');check(integer(q,positive?1:0,1000000),'commodity quantity');}}
export function validateContent(db){
 safeContentTree(db);fields(db,['schemaVersion',...TABLES,'packs','hash'],['scenarioContracts','government']);check(db.schemaVersion===1,'schema version');
 for(const table of TABLES)dictionary(db[table]);
 for(const k of Object.keys(BUILDINGS))check(Object.hasOwn(db.buildings,k),'missing base building '+k);
 for(const k of Object.keys(base.commodities))check(Object.hasOwn(db.commodities,k),'missing base commodity '+k);
 for(const [k,d] of Object.entries(db.commodities)){fields(d,['name','unit','initial']);text(d.name,100);text(d.unit,80);check(integer(d.initial,0,1000000),'initial stock');if(Object.hasOwn(base.commodities,k))check(d.initial===0,'base stock is scenario controlled');}
 for(const [key,d] of Object.entries(db.buildings)){
  fields(d,['name','cost','timber','stone','days','description','history','placeable','role','visual'],['production','materials','terrain','adjacentTerrain','asset','fromYearBCE','footprint','reach']);
  text(d.name,100);text(d.description);text(d.history);check(ROLES.includes(d.role)&&(Object.hasOwn(BUILDINGS,d.visual)||WORKS_ROLES.includes(d.visual)||SETTLEMENT_VISUALS.includes(d.visual)),'unsupported role/visual');
  if(Object.hasOwn(d,'fromYearBCE'))check(integer(d.fromYearBCE,-500,1000),'building era');
  if(Object.hasOwn(d,'footprint'))check(integer(d.footprint,1,2)&&d.placeable,'building footprint');
  if(Object.hasOwn(d,'reach'))check(integer(d.reach,1,40),'building reach');
  for(const k of ['cost','timber','stone'])check(integer(d[k],0,1000000),'building '+k);
  check(typeof d.placeable==='boolean'&&integer(d.days,d.placeable||['housing','producer'].includes(d.role)?1:0,1000),'building time/placeable');
  if(Object.hasOwn(BUILDINGS,key))check(d.role===key&&d.placeable===BUILDINGS[key].placeable,'base semantic identity');
  if(Object.hasOwn(d,'materials'))quantities(d.materials,db,{allowGrain:false,positive:true});
  for(const k of ['terrain','adjacentTerrain'])if(Object.hasOwn(d,k))check(['grass','forest','hill','field'].concat(k==='adjacentTerrain'?['water']:[]).includes(d[k]),'terrain requirement');
  if(Object.hasOwn(d,'asset'))check(typeof d.asset==='string'&&Object.hasOwn(db.assets,d.asset),'building asset reference');
  if(d.role==='producer')check(!!d.production,'producer needs a recipe');
  if(Object.hasOwn(d,'production')){check(d.role==='producer','only producer role accepts a recipe');fields(d.production,['inputs','outputs','labor']);quantities(d.production.inputs,db,{allowGrain:false,positive:true});quantities(d.production.outputs,db,{allowGrain:false,positive:true});check(Object.keys(d.production.outputs).length>0&&integer(d.production.labor,1,1000),'production labor/output');}
 }
 for(const d of Object.values(db.crops)){fields(d,['name','commodity','harvestDay','yield']);text(d.name,100);check(Object.hasOwn(db.commodities,d.commodity)&&integer(d.harvestDay,1,360)&&integer(d.yield,1,10000),'crop definition');}
 for(const d of Object.values(db.offices)){fields(d,['name','capabilities','termDays']);text(d.name,100);check(Array.isArray(d.capabilities)&&new Set(d.capabilities).size===d.capabilities.length&&d.capabilities.every(c=>CAPABILITIES.includes(c))&&integer(d.termDays,1,3600),'office capabilities/term');}
 for(const [id,d] of Object.entries(db.history)){fields(d,['title','text','classification','sources'],['yearBCE','geography']);text(d.title,200);text(d.text,10000);check(['attested','inferred','disputed','abstraction','fictional'].includes(d.classification),'historical evidence classification');check(Array.isArray(d.sources)&&d.sources.length<=20&&d.sources.every(s=>typeof s==='string'&&s.length>0&&s.length<=2000),'historical sources');if(d.classification==='attested')check(d.sources.length>0,'attested claims need sources');if(d.yearBCE!==undefined)check(integer(d.yearBCE,-500,1000),'history year');if(d.geography)text(d.geography,200);}
 for(const [id,d] of Object.entries(db.scenarios)){
  fields(d,['id','name','startYearBCE','geography','office','history','initial','climate']);check(d.id===id&&integer(d.startYearBCE,-500,1000),'scenario identity/date');text(d.name,100);text(d.geography,200);check(Object.hasOwn(db.offices,d.office)&&['normal','dry','wet'].includes(d.climate),'scenario office/climate');check(Array.isArray(d.history)&&new Set(d.history).size===d.history.length&&d.history.every(k=>Object.hasOwn(db.history,k)),'scenario history');
  fields(d.initial,[],['treasury','grain','timber','stone','iron','ore','tools','taxRate','inventory','parcels','routes','levy','mapSize','atlasId','deposits','settling','districtHouse','townSupply','purses']);
  const mapSize=d.initial.mapSize??28;
  check([28,64,80,96].includes(mapSize),'scenario map size');
  if(Object.hasOwn(d.initial,'atlasId'))check(ATLAS_IDS.includes(d.initial.atlasId)&&mapSize>=64,'scenario atlas/map pairing');
  check(mapSize<64||ATLAS_IDS.includes(d.initial.atlasId),'expanded map requires atlas');
  for(const [k,v] of Object.entries(d.initial)){
   if(k==='mapSize'||k==='atlasId')continue;
   if(k==='inventory'){quantities(v,db);check(Object.keys(v).every(id=>!Object.hasOwn(base.commodities,id)),'base stocks use root fields');}
   else if(k==='parcels'){check(Array.isArray(v)&&v.length<=(mapSize===28?128:mapSize*mapSize),'initial parcels');const ids=new Set(),estates=new Set();for(const p of v){fields(p,['tile','terrain','owner','road','building'],['estate']);check(integer(p.tile,0,mapSize*mapSize-1)&&!ids.has(p.tile),'initial parcel id');ids.add(p.tile);if(Object.hasOwn(p,'estate')){check(integer(p.estate,0,19)&&!estates.has(p.estate)&&p.terrain==='field'&&p.owner==='private'&&p.road===false&&p.building===null,'initial parcel estate');estates.add(p.estate);}check(['grass','forest','hill','field','water'].includes(p.terrain)&&['public','private','sacred'].includes(p.owner)&&typeof p.road==='boolean','initial parcel');check(p.building===null||Object.hasOwn(db.buildings,p.building),'initial building reference');check(p.terrain!=='water'||(!p.road&&p.building===null),'water parcel');if(p.building){const role=db.buildings[p.building].role;check((p.owner!=='private'||['housing','farm'].includes(role))&&(p.owner!=='sacred'||role==='temple')&&role!=='road','initial building ownership');}}check(estates.size===0||estates.size===20,'initial parcel estates');}
   else if(k==='routes'){check(Array.isArray(v)&&v.length<=8,'initial routes');const ids=new Set();for(const r of v){fields(r,['id','type','capacity','travelDays','closedUntil']);check(integer(r.id,0,7)&&!ids.has(r.id),'initial route id');ids.add(r.id);check(['road','river','sea'].includes(r.type)&&integer(r.capacity,1,1000000)&&integer(r.travelDays,1,360)&&integer(r.closedUntil,0,360),'initial route settings');if(d.initial.atlasId==='ostia-castrum')check(r.id%4===3?r.type!=='sea':r.type==='road','atlas inland access');}}
   else if(k==='deposits'){fields(v,['stone','iron','timber']);check(Object.values(v).every(q=>integer(q,0,1000000)),'initial deposits');}
   else if(k==='townSupply')check(v===1,'initial townSupply');
   else if(k==='purses')check(Array.isArray(v)&&v.length===4&&v.every(p=>integer(p,25,300)),'initial purses');
   else if(k==='districtHouse')check(integer(v,1,28),'initial districtHouse');
   else if(k==='settling')check(integer(v,30,360)&&v%30===0,'initial settling');
   else if(k==='levy'){fields(v,['workers','days']);check(integer(v.workers,1,264)&&integer(v.days,1,180),'initial levy');}
   else check(integer(v,0,k==='taxRate'?20:1000000),'initial '+k);
  }
 }
 check(Object.hasOwn(db.scenarios,'colony'),'default scenario');
 if(Object.hasOwn(db,'government')){const fault=governmentFault(db.government,db.scenarios);check(!fault,'constitution '+fault);}
 for(const d of Object.values(db.assets)){fields(d,['name','mediaType','data','license']);text(d.name,100);text(d.license,500);check(['image/png','image/webp','audio/ogg','audio/wav'].includes(d.mediaType),'asset media type');check(typeof d.data==='string'&&d.data.length<=500000&&/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(d.data),'asset base64');}
 check(Array.isArray(db.packs)&&db.packs.length<=64,'pack manifest list');const seen=new Set();for(const m of db.packs){fields(m,['id','version','dependencies','contentHash']);validateManifest({id:m.id,version:m.version,dependencies:m.dependencies});check(!seen.has(m.id)&&typeof m.contentHash==='string'&&/^[0-9a-f]{16}$/.test(m.contentHash),'manifest hash/duplicate');seen.add(m.id);}
 const applied=new Map();for(const m of db.packs){for(const [id,range] of Object.entries(m.dependencies))check(applied.has(id)&&compatible(applied.get(id),range),'resolved dependency order/version '+id);applied.set(m.id,m.version);}
 validateScenarioContracts(db,base);
 const {hash,...payload}=db;check(hash===canonicalHash(payload),'content hash mismatch');return true;
}
function validateManifest(m){fields(m,['id','version','dependencies']);check(idPattern.test(m.id),'pack id');check(typeof m.version==='string'&&/^\d+\.\d+\.\d+$/.test(m.version),'semantic version');dictionary(m.dependencies);for(const [id,range] of Object.entries(m.dependencies))check(id!==m.id&&typeof range==='string'&&/^\^?\d+\.\d+\.\d+$/.test(range),'dependency version');return true;}
export function validatePack(pack){safeContentTree(pack);fields(pack,['manifest','content']);validateManifest(pack.manifest);fields(pack.content,[],[...TABLES,'patches','government']);for(const t of TABLES)if(pack.content[t])dictionary(pack.content[t]);if(pack.content.patches){check(Array.isArray(pack.content.patches)&&pack.content.patches.length<=2000,'patch list');for(const p of pack.content.patches){fields(p,['table','id','field','expect','value']);check(TABLES.includes(p.table)&&idPattern.test(p.id)&&typeof p.field==='string'&&/^[a-zA-Z][a-zA-Z0-9]*$/.test(p.field),'patch path');}}return true;}
function compatible(version,range){const v=version.split('.').map(Number),r=range.replace(/^\^/,'').split('.').map(Number);if(!range.startsWith('^'))return version===range;const cmp=v[0]-r[0]||v[1]-r[1]||v[2]-r[2];return cmp>=0&&(r[0]>0?v[0]===r[0]:r[1]>0?v[0]===0&&v[1]===r[1]:v[0]===0&&v[1]===0&&v[2]===r[2]);}
export function resolveContent(packs=[]){
 check(Array.isArray(packs)&&packs.length<=64,'pack count');const byId=new Map();for(const p of packs){validatePack(p);check(!byId.has(p.manifest.id),'duplicate pack '+p.manifest.id);byId.set(p.manifest.id,structuredClone(p));}
 const ordered=[],visited=new Set(),active=new Set(),ancestors=new Map();
 function visit(id){if(visited.has(id))return;check(!active.has(id),'dependency cycle');active.add(id);const p=byId.get(id),a=new Set();for(const dep of Object.keys(p.manifest.dependencies).sort()){check(byId.has(dep),'missing dependency '+dep);check(compatible(byId.get(dep).manifest.version,p.manifest.dependencies[dep]),'dependency version '+dep);visit(dep);a.add(dep);for(const x of ancestors.get(dep))a.add(x);}active.delete(id);visited.add(id);ancestors.set(id,a);ordered.push(p);}
 for(const id of [...byId.keys()].sort())visit(id);
 const db=structuredClone(base),writers=new Map();
 for(const p of ordered){const id=p.manifest.id;for(const table of TABLES)for(const [key,d] of Object.entries(p.content[table]??{})){check(!Object.hasOwn(db[table],key),'duplicate definition '+table+'.'+key);db[table][key]=d;writers.set(table+'.'+key,id);}
  for(const patch of p.content.patches??[]){const {table,id:key,field,expect,value}=patch,target=db[table][key],path=table+'.'+key+'.'+field;check(target&&Object.hasOwn(target,field),'patch target '+path);const owner=writers.get(path)??writers.get(table+'.'+key);check(!owner||ancestors.get(id).has(owner),'patch conflict '+path+' (declare dependency)');check(canonicalHash(target[field])===canonicalHash(expect),'patch expectation conflict '+path);target[field]=value;writers.set(path,id);}
  if(p.content.government){const g=db.government??={format:'constitutions-v1',sources:{},constitutions:[]};const shape=fits(p.content.government);check(!shape.length,'constitution '+shape[0]);for(const [k,v] of Object.entries(p.content.government.sources)){check(!Object.hasOwn(g.sources,k)||canonicalHash(g.sources[k])===canonicalHash(v),'source declared twice '+k);g.sources[k]=v;}g.constitutions.push(...p.content.government.constitutions);}
  db.packs.push({...p.manifest,contentHash:canonicalHash(p.content)});
 }
 db.hash=canonicalHash(db);validateContent(db);return deepFreeze(db);
}
export const DEFAULT_CONTENT=resolveContent();
export const CONTENT_HASH=DEFAULT_CONTENT.hash;
export function getContent(world){return world?.content??DEFAULT_CONTENT;}
export function getBuildings(world){return getContent(world).buildings;}
// Building type → role, built once per (frozen) building table: the hottest lookup in the core.
const ROLE_TABLES=new WeakMap();
export function roleTable(world){const b=getContent(world).buildings;let m=ROLE_TABLES.get(b);if(!m){m=new Map(Object.entries(b).map(([k,d])=>[k,d.role]));ROLE_TABLES.set(b,m);}return m;}
