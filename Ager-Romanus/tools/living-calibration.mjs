// Additive calibration runner. Released tools/headless.mjs stays untouched.
import {createWorld,advance,command,validateCommand,stateHash,validateWorld,saveWorld,loadWorld,exportReplay,playReplay} from '../src/sim.js';
import {immersiveContent} from '../src/immersive-campaign.js';
import {provincialContent} from '../src/provincial-scenario.js';
import {commodityBalance,regionalPlan} from '../src/logistics.js';
import {newCampaignRuleOptions} from '../src/contracts.js';
import {VERSION} from '../src/content.js';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync,existsSync,mkdirSync,writeFileSync,appendFileSync,renameSync} from 'node:fs';
import {dirname,resolve,relative} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {setTimeout as sleep} from 'node:timers/promises';

const ROOT=fileURLToPath(new URL('../',import.meta.url));
const PROFILES=['classic','living-legacy','living-ui'];
const POLICIES=['caretaker-v1','baseline-v1','unattended'];
const digest=value=>createHash('sha256').update(value).digest('hex');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function integer(value,min,max,name){if(!Number.isSafeInteger(value)||value<min||value>max)throw new Error(`Invalid ${name}: ${min}..${max}`);return value;}

export function campaignOptions({profile='living-ui',historyMode='grounded',scenario='colony',evidenceProfile,contractRevision,coverageRevision}={}){
 if(!PROFILES.includes(profile))throw new Error('Unknown profile');
 if(!['grounded','chronology','counterfactual'].includes(historyMode))throw new Error('Unknown history mode');
 if(evidenceProfile!==undefined&&!['legacy-v1','mediterranean-v1'].includes(evidenceProfile))throw new Error('Unknown evidence profile');
 if(profile==='classic'&&evidenceProfile==='mediterranean-v1')throw new Error('Mediterranean requires Living');
 const revision=contractRevision??(profile==='living-ui'?'contracts-v1':'legacy');
 if(!['legacy','contracts-v1'].includes(revision))throw new Error('Unknown contract revision');
 if(profile==='classic'&&revision!=='legacy')throw new Error('Contracts requires Living');
 const coverage=coverageRevision??(profile==='living-ui'&&scenario==='sicily-agyrium'&&revision==='contracts-v1'?'coverage-v1':'legacy');
 if(!['legacy','coverage-v1'].includes(coverage))throw new Error('Unknown coverage revision');
 if(coverage==='coverage-v1'&&(profile!=='living-ui'||scenario!=='sicily-agyrium'||revision!=='contracts-v1'))throw new Error('Coverage requires UI Sicily contracts-v1');
 const options={historyMode,scenario,...(profile==='classic'?{}:{rules:'living'}),...(profile==='living-ui'?{content:provincialContent(immersiveContent(),coverage==='coverage-v1'?{revision:coverage}:{})}: {})};
 const evidence=evidenceProfile??(profile==='living-ui'?'mediterranean-v1':'legacy-v1');
 // Released-calendar selection omits the option, just as the UI does.
 Object.assign(options,newCampaignRuleOptions(profile==='classic'?'classic':'living',evidence,revision));
 return options;
}

export function grainAudit(w,initial=w.stats.initialGrain){
 const sum=(xs,key)=>xs.reduce((n,x)=>n+x[key],0),l=w.stats.grainLedger,s=w.stats;
 const actual=w.grain+sum(w.estates,'grain')+sum(w.neighbors,'grain')+sum(w.cohorts,'inventory')+sum(w.shipments.filter(x=>x.status==='transit'),'quantity')+sum(w.logistics.shipments.filter(x=>x.status==='transit'&&x.commodity==='grain'),'quantity');
 const expected=initial+s.produced+s.regionalProduced-s.consumed-s.regionalConsumed-s.losses-s.grainExported;
 const publicExpected=l.initial+l.harvest+l.imports-l.releases-l.rations-l.festivals-l.aid-l.losses;
 return {actual,expected,error:actual-expected,publicActual:w.grain,publicExpected,publicError:w.grain-publicExpected};
}

// Metrics v2 is additive: old result keys and the v1 receipt envelope remain.
export const METRIC_DEFINITIONS={
 landConcentration:'Estate area by current society.tenures title-owning group, not tenant or cohort; HHI=sum squared shares (0..1); largestShare 0..1. privateParcels is a separate map count, not area.',
 tradeVolume:'Physical delivered quantities at horizon. Legacy grain shipments include city and private market arrivals, not stats.tradePaid (coins). Native shipments are counted once by commodity, excluding legacy routing metadata; native includes internal haul, external trade, aid and provincial remittance. Dispatched and transit are separate, not added to delivered.',
 resourceDepletion:'Located logistics.deposits summed by commodity: capacity, remaining and depleted=capacity-remaining. Not warehouse stocks, production or ecological habitat quality; net depletion may include regeneration.',
 crisisFrequencies:'Exact report-family occurrences captured by monotone event ID at every monthly boundary and after accepted commands, with explicit overflow failure. Flood/fire/fever, recruitment demand, restricted transport, hunger departures and dear-grain crossings are separate. hungerMonths: any cohort food<65 at boundary; dearMonths: price>180. These are exposure samples, not event counts; rates per simulated 360-day year.',
};
export function measurementSnapshot(w){
 const areas={};for(const estate of w.estates){const owner=w.society.tenures.find(t=>t.estate===estate.id).owner;areas[owner]=(areas[owner]??0)+estate.area;}
 const totalArea=Object.values(areas).reduce((n,q)=>n+q,0),shares=Object.values(areas).map(q=>q/Math.max(1,totalArea));
 const nativeDeliveredByCommodity={},nativeDispatchedByCommodity={},nativeTransitByCommodity={};
 for(const cargo of w.logistics.shipments){
  nativeDispatchedByCommodity[cargo.commodity]=(nativeDispatchedByCommodity[cargo.commodity]??0)+cargo.quantity;
  const bucket=cargo.status==='arrived'?nativeDeliveredByCommodity:cargo.status==='transit'?nativeTransitByCommodity:null;
  if(bucket)bucket[cargo.commodity]=(bucket[cargo.commodity]??0)+cargo.quantity;
 }
 const sum=xs=>xs.reduce((n,x)=>n+x.quantity,0),delivered=w.shipments.filter(x=>x.status==='arrived');
 const resourceDepletion={};for(const d of w.logistics.deposits){const r=resourceDepletion[d.commodity]??={capacity:0,remaining:0,depleted:0};r.capacity+=d.capacity;r.remaining+=d.remaining;r.depleted+=d.capacity-d.remaining;}
 return {
  landConcentration:{totalArea,areaByOwner:areas,owners:shares.length,largestShare:Math.max(0,...shares),hhi:shares.reduce((n,q)=>n+q*q,0),privateParcels:w.map.tiles.filter(t=>t.owner==='private').length},
  tradeVolume:{importGrainDelivered:sum(delivered),publicImportGrainDelivered:sum(delivered.filter(x=>x.to==='city')),privateImportGrainDelivered:sum(delivered.filter(x=>x.to==='market')),importGrainDispatched:sum(w.shipments),importGrainTransit:sum(w.shipments.filter(x=>x.status==='transit')),nativeDeliveredUnits:Object.values(nativeDeliveredByCommodity).reduce((n,q)=>n+q,0),nativeDeliveredByCommodity,nativeDispatchedByCommodity,nativeTransitByCommodity},
  resourceDepletion
 };
}
function crisisTracker(w){
 let cursor=w.nextEvent-1;
 const families={'Flooded stores and swollen water':'flood','Fire in a courtyard':'fire','Fever among households':'fever','A recruitment demand from Rome':'recruitmentDemand','Regional transport disruption':'transportDisruption','Households leave':'hungerDeparture','Grain is becoming dear':'dearGrainCrossing'};
 const counts=Object.fromEntries(Object.values(families).map(k=>[k,0]));
 let hungerMonths=0,dearMonths=0;
 return {capture(){
  const fresh=w.events.filter(e=>e.id>cursor).sort((a,b)=>a.id-b.id);
  if(w.nextEvent-1>cursor&&(!fresh.length||fresh[0].id!==cursor+1||fresh.length!==w.nextEvent-1-cursor))throw new Error('Crisis event capture overflow');
  for(const e of fresh)if(families[e.title])counts[families[e.title]]++;
  cursor=w.nextEvent-1;
 },month(){if(w.cohorts.some(c=>c.food<65))hungerMonths++;if(w.price>180)dearMonths++;},result(){return {counts:{...counts},perYear:Object.fromEntries(Object.entries(counts).map(([k,v])=>[k,v/(w.day/360)])),hungerMonths,dearMonths};}};
}

export function runCampaign(config={}){
 const {seed=240,years=10,policy='unattended',verify=false}=config;
 integer(seed,0,4294967295,'seed');integer(years,1,100,'years');
 if(!POLICIES.includes(policy))throw new Error('Unknown policy');
 const w=createWorld(seed,campaignOptions(config)),initial=grainAudit(w).actual;
 const initialHash=stateHash(w),initialOptions={...w.options},crises=crisisTracker(w),initialMetrics=measurementSnapshot(w),initialPopulation=w.population;
 let stressMonths=0,acceptedCommands=0,rejectedCommands=0;
 const audit={months:0,maxGrainError:0,maxPublicError:0,maxCommodityError:0};
 const check=()=>{try{validateWorld(w);}catch(error){throw new Error(`seed ${seed}, day ${w.day}: ${error.message}`);}};
 const issue=c=>{const result=command(w,c);if(result.ok){acceptedCommands++;check();crises.capture();}else rejectedCommands++;return result;};
 if(policy!=='unattended'){
  for(const [building,legacyTile] of [['well',11+11*28],['road',12+12*28]]){
   const tile=policy==='baseline-v1'?legacyTile:w.map.tiles.find(t=>validateCommand(w,{type:'build',building,tile:t.id}).ok)?.id;
   if(tile!==undefined)issue({type:'build',building,tile});
  }
  issue({type:'ration',enabled:true});
 }
 for(let month=0;month<years*12;month++){
  if(policy!=='unattended'){
   if(w.grain<800&&w.treasury>700)issue({type:'import',neighbor:month%4,quantity:350});
   for(const d of [...w.decisions])for(const choice of d.choices)if(issue({type:'decide',id:d.id,choice:choice.id}).ok)break;
  }
  advance(w,30);check();crises.capture();crises.month();
  const balance=grainAudit(w,initial),commodities=Object.values(commodityBalance(w));
  audit.months++;audit.maxGrainError=Math.max(audit.maxGrainError,Math.abs(balance.error));
  audit.maxPublicError=Math.max(audit.maxPublicError,Math.abs(balance.publicError));
  audit.maxCommodityError=Math.max(audit.maxCommodityError,...commodities.map(b=>Math.abs(b.error)));
  if(audit.maxGrainError||audit.maxPublicError||audit.maxCommodityError)throw new Error(`Conservation failure: seed ${seed}, day ${w.day}: ${JSON.stringify(balance)}`);
  if(w.cohorts.some(c=>c.food<65))stressMonths++;
 }
 const crisisMetrics=crises.result();
 if(crisisMetrics.counts.flood+crisisMetrics.counts.fire+crisisMetrics.counts.fever!==w.stats.hazards)throw new Error('Crisis hazard-family counter mismatch');
 crisisMetrics.hazardCounter=w.stats.hazards;
 const result={seed,years,policy:policy==='baseline-v1'?'baseline':policy,days:w.day,population:w.population,populationChange:w.population-initialPopulation,treasury:w.treasury,grain:w.grain,price:w.price,poorestFood:w.cohorts[0].food,debt:w.cohorts.reduce((a,c)=>a+c.debt,0),privateBuildings:w.stats.privateBuildings,grainImported:w.stats.imported,harvest:w.stats.lastHarvest,stressMonths,commands:w.journal.length,hash:stateHash(w),initialHash,options:initialOptions,contentHash:w.contentHash,mapWidth:w.map.width,acceptedCommands,rejectedCommands,audit,grainBalance:grainAudit(w,initial),metrics:{...measurementSnapshot(w),crisisFrequencies:crisisMetrics},initialMetrics,coverageRevision:w.content.scenarioContracts?.[w.options.scenario]?.revision??'legacy'};
 if(verify){
  const loaded=loadWorld(saveWorld(w)),replayed=playReplay(exportReplay(w));
  if(stateHash(loaded)!==result.hash||stateHash(replayed)!==result.hash)throw new Error(`Persistence mismatch seed ${seed}`);
  for(const world of [w,loaded,replayed]){advance(world,30);validateWorld(world);}
  if(stateHash(loaded)!==stateHash(w)||stateHash(replayed)!==stateHash(w))throw new Error(`Continuation mismatch seed ${seed}`);
  result.verification={saveLoad:true,replay:true,continuation:true};
 }
 return result;
}

// A lawful common-origin story; no stock/map/authority injections or rescue policy.
export function runCausalContracts({seed=24}={}){
 const options=campaignOptions({profile:'living-ui',scenario:'colony',contractRevision:'contracts-v1'}),horizon=8*360,pairs={};
 const demand=(ok,message)=>{if(!ok)throw new Error('Causal contract: '+message);};
 function branch(world){
  const initial=world.stats.initialGrain,initialHash=stateHash(world),audit={months:0,maxGrainError:0,maxPublicError:0,maxCommodityError:0};
  const check=()=>{validateWorld(world);const g=grainAudit(world,initial);audit.maxGrainError=Math.max(audit.maxGrainError,Math.abs(g.error));audit.maxPublicError=Math.max(audit.maxPublicError,Math.abs(g.publicError));audit.maxCommodityError=Math.max(audit.maxCommodityError,...Object.values(commodityBalance(world)).map(b=>Math.abs(b.error)));demand(!audit.maxGrainError&&!audit.maxPublicError&&!audit.maxCommodityError,'conservation at day '+world.day);};
  const persist=()=>{check();for(const other of [loadWorld(saveWorld(world)),playReplay(exportReplay(world))])demand(stateHash(other)===stateHash(world),'immediate save/replay');};
  return {world,initialHash,audit,check,persist,issue(c){const r=command(world,c);demand(r.ok,JSON.stringify(c)+' rejected: '+JSON.stringify(r));persist();},to(day){while(world.day<day){const next=Math.min(day,(Math.floor(world.day/30)+1)*30);advance(world,next-world.day);check();if(world.day%30===0)audit.months++;}},finish(){this.to(horizon);persist();const hash=stateHash(world),result={days:world.day,hash,initialHash,options:{...world.options},contentHash:world.contentHash,audit:{...audit},population:world.population,treasury:world.treasury,grain:world.grain,produced:world.stats.produced,harvestHistory:structuredClone(world.stats.harvestHistory),metrics:measurementSnapshot(world),verification:{saveLoad:true,replay:true,continuation:true}};const loaded=loadWorld(saveWorld(world)),replayed=playReplay(exportReplay(world));for(const x of [world,loaded,replayed]){advance(x,30);validateWorld(x);}demand(stateHash(world)===stateHash(loaded)&&stateHash(world)===stateHash(replayed),'continuation');return result;}};
 }
 function fork(day){const prefix=branch(createWorld(seed,options));prefix.to(day);prefix.persist();const snapshot=saveWorld(prefix.world);return {control:branch(loadWorld(snapshot)),intervention:branch(loadWorld(snapshot)),forkHash:stateHash(prefix.world),prefixAudit:{...prefix.audit}};}
 {
  const f=fork(0),a=f.control,b=f.intervention,before={treasury:b.world.treasury,timber:b.world.timber,stone:b.world.stone,route:structuredClone(b.world.routes[0])};
  b.issue({type:'diplomacy',neighbor:0,action:'road'});
  demand(b.world.treasury===before.treasury-120&&b.world.timber===before.timber-8&&b.world.stone===before.stone-12,'road material-backed debit');
  demand(b.world.routes[0].capacity===before.route.capacity+250&&b.world.routes[0].travelDays===before.route.travelDays-1,'road capacity/time');
  const plans={control:regionalPlan(a.world,0,350),intervention:regionalPlan(b.world,0,350)};
  demand(plans.intervention.days<plans.control.days,'road changes actual cargo journey');
  for(const x of [a,b])x.issue({type:'import',neighbor:0,quantity:350});
  b.to(plans.intervention.days);a.to(plans.intervention.days);
  demand(b.world.shipments[0].status==='arrived'&&a.world.shipments[0].status==='transit','road earlier actual arrival');
  const evidence={before,plans,earlierArrivalDay:b.world.day,treatedStatus:b.world.shipments[0].status,controlStatus:a.world.shipments[0].status};
  pairs.road={forkHash:f.forkHash,prefixAudit:f.prefixAudit,evidence,branches:{control:a.finish(),intervention:b.finish()}};
 }
 {
  const f=fork(540),a=f.control,b=f.intervention,grain=b.world.grain,baseLabor=b.world.baseLabor;
  a.issue({type:'levy',accept:false});b.issue({type:'levy',accept:true});
  const called=b.world.activeLevy;
  demand(called>0&&b.world.grain===grain-200&&b.world.labor<a.world.labor,'levy physical grain and labor');
  const evidence={day:540,baseLabor,called,grainBefore:grain,grainAccepted:b.world.grain,grainExempt:a.world.grain,laborAccepted:b.world.labor,laborExempt:a.world.labor,exemptionCost:200,returnDay:720};
  a.to(720);b.to(720);demand(b.world.activeLevy===0,'levy scheduled return');
  evidence.returnedWorkers=true;evidence.harvestAtReturn={accepted:b.world.stats.lastHarvest,exempt:a.world.stats.lastHarvest};
  a.to(840);b.to(840);evidence.nextHarvest={day:840,accepted:b.world.stats.lastHarvest,exempt:a.world.stats.lastHarvest,cumulativeAccepted:b.world.stats.produced,cumulativeExempt:a.world.stats.produced};
  pairs.levy={forkHash:f.forkHash,prefixAudit:f.prefixAudit,evidence,branches:{control:a.finish(),intervention:b.finish()}};
 }
 {
  const f=fork(210),a=f.control,b=f.intervention,stock=b.world.neighbors[3].grain,grain=b.world.grain,imports=b.world.stats.imported;
  b.issue({type:'import',neighbor:3,quantity:350});const shipment=b.world.shipments.at(-1),arrivalDay=shipment.arrival;
  demand(b.world.neighbors[3].grain===stock-350&&b.world.grain===grain&&b.world.stats.imported===imports,'import departure debit without early credit');
  a.to(arrivalDay-1);b.to(arrivalDay-1);demand(shipment.status==='transit','import stays in transit');
  a.to(arrivalDay);b.to(arrivalDay);
  demand(shipment.status==='arrived'&&b.world.grain===a.world.grain+350&&b.world.stats.imported===imports+350,'import exact arrival credit against paired control');
  const evidence={departureDay:210,arrivalDay,quantity:350,neighborDebit:stock-b.world.neighbors[3].grain,publicGrainAtDeparture:grain,publicGrainAtArrival:{control:a.world.grain,intervention:b.world.grain},route:shipment.route,deliveredOnce:true};
  a.to(arrivalDay+1);b.to(arrivalDay+1);demand(b.world.stats.imported===imports+350,'no duplicate credit');
  pairs.import={forkHash:f.forkHash,prefixAudit:f.prefixAudit,evidence,branches:{control:a.finish(),intervention:b.finish()}};
 }
 return {complete:true,seed,years:8,profile:'living-ui',scenario:'colony',contractRevision:'contracts-v1',contentHash:pairs.road.branches.control.contentHash,pairs};
}

export function parseArgs(args){
 const config={profile:'living-ui',policy:'unattended',historyMode:'grounded',scenario:'colony',count:1,years:10,seedStart:0,pauseMs:100,repeatEvery:100,out:'artifacts/living-calibration.json',resume:false};
 const flags={'--profile':'profile','--policy':'policy','--history':'historyMode','--scenario':'scenario','--evidence-profile':'evidenceProfile','--contract-revision':'contractRevision','--coverage-revision':'coverageRevision','--mode':'mode','--count':'count','--years':'years','--seed-start':'seedStart','--pause-ms':'pauseMs','--repeat-every':'repeatEvery','--out':'out'};
 const numeric=new Set(['count','years','seedStart','pauseMs','repeatEvery']),seen=new Set();
 for(let i=0;i<args.length;i++){
  const flag=args[i];if(seen.has(flag))throw new Error(`Duplicate flag ${flag}`);seen.add(flag);
  if(flag==='--resume'){config.resume=true;continue;}
  const key=flags[flag];if(!key)throw new Error(`Unknown flag ${flag}`);
  const value=args[++i];if(value===undefined||value.startsWith('--')||!value.trim())throw new Error(`Missing value for ${flag}`);
  config[key]=numeric.has(key)?Number(value):value;
 }
 if(config.mode==='contracts-v1'){if(!seen.has('--years'))config.years=8;if(config.years!==8||config.count!==1)throw new Error('Causal contracts require exactly one eight-year story');}
 integer(config.count,1,10000,'count');integer(config.years,1,100,'years');integer(config.seedStart,0,4294967295,'seed-start');
 integer(config.seedStart+config.count-1,0,4294967295,'last seed');integer(config.pauseMs,0,60000,'pause-ms');integer(config.repeatEvery,0,10000,'repeat-every');
 if(!POLICIES.includes(config.policy))throw new Error('Unknown policy');
 if(config.mode!==undefined&&!['cohort','contracts-v1'].includes(config.mode))throw new Error('Unknown mode');
 if(config.mode==='contracts-v1'&&(config.profile!=='living-ui'||config.scenario!=='colony'||config.contractRevision==='legacy'||config.historyMode!=='grounded'||config.evidenceProfile==='legacy-v1'||config.policy!=='unattended'))throw new Error('Causal contracts require living-ui colony contracts-v1 grounded Mediterranean and no cohort policy');
 campaignOptions(config);return config;
}

function sourceManifest(){
 const paths=[];
 function walk(dir){for(const entry of readdirSync(dir,{withFileTypes:true})){const path=resolve(dir,entry.name);if(entry.isDirectory())walk(path);else paths.push(path);}}
 walk(resolve(ROOT,'src'));walk(resolve(ROOT,'content'));
 for(const name of ['index.html','package.json','tools/headless.mjs','tools/living-calibration.mjs'])paths.push(resolve(ROOT,name));
 return Object.fromEntries(paths.sort().map(path=>[relative(ROOT,path),digest(readFileSync(path))]));
}
const atomicJSON=(path,value)=>{writeFileSync(path+'.tmp',JSON.stringify(value,null,2)+'\n');renameSync(path+'.tmp',path);};
function distributions(campaigns){
 return Object.fromEntries(['population','treasury','grain','price','poorestFood','debt','privateBuildings','stressMonths','harvest','grainImported','populationChange'].map(key=>{
  const values=campaigns.map(c=>c[key]).sort((a,b)=>a-b),q=p=>values[Math.floor((values.length-1)*p)];
  return [key,{min:values[0],p10:q(.1),median:q(.5),p90:q(.9),max:values.at(-1)}];
 }));
}

function metricDistributions(campaigns){
 const rows=campaigns.map(c=>{const flat={};function walk(value,path){for(const [key,v] of Object.entries(value)){const name=path?path+'.'+key:key;if(typeof v==='number')flat[name]=v;else if(v&&typeof v==='object')walk(v,name);}}walk(c.metrics,'');return flat;});
 const keys=[...new Set(rows.flatMap(Object.keys))].sort();
 return Object.fromEntries(keys.map(key=>{const a=rows.map(r=>r[key]??0).sort((a,b)=>a-b),q=p=>a[Math.floor((a.length-1)*p)];return [key,{min:a[0],p10:q(.1),median:q(.5),p90:q(.9),max:a.at(-1)}];}));
}

export async function calibrate(input){
 // Reuse strict CLI validation for programmatic callers too.
 const config=parseArgs(Object.entries(input).flatMap(([key,value])=>{
  if(key==='resume')return value?['--resume']:[];
  const flag={profile:'--profile',policy:'--policy',historyMode:'--history',scenario:'--scenario',evidenceProfile:'--evidence-profile',contractRevision:'--contract-revision',coverageRevision:'--coverage-revision',mode:'--mode',count:'--count',years:'--years',seedStart:'--seed-start',pauseMs:'--pause-ms',repeatEvery:'--repeat-every',out:'--out'}[key];
  if(!flag)throw new Error(`Unknown config ${key}`);return [flag,String(value)];
 }));
 const {out,resume,pauseMs,...identity}=config,sources=sourceManifest();
 if(config.mode==='contracts-v1'){
  mkdirSync(dirname(out),{recursive:true});
  if(resume||existsSync(out)||existsSync(out+'.failure.json'))throw new Error('Contracts require a fresh output and do not resume');
  try{const story=runCausalContracts({seed:config.seedStart});
   const repeated=config.repeatEvery>0;if(repeated&&!same(story,runCausalContracts({seed:config.seedStart})))throw new Error('Causal story determinism mismatch');
   if(!same(sources,sourceManifest()))throw new Error('Source changed during causal contracts');
   const receipt={format:'ager-living-contracts-v1',complete:true,config,sourceHashes:sources,sourceUnchanged:true,repeatVerified:repeated,metricDefinitions:METRIC_DEFINITIONS,...story};atomicJSON(out,receipt);return receipt;
  }catch(error){atomicJSON(out+'.failure.json',{format:'ager-living-contracts-v1',complete:false,config,error:error.message,sourceHashes:sources,sourceUnchanged:same(sources,sourceManifest())});throw error;}
 }
 const journal=out+'.jsonl',metadata=out+'.checkpoint.json',campaigns=[];
 mkdirSync(dirname(out),{recursive:true});
 if(resume){
  const previous=JSON.parse(readFileSync(metadata,'utf8'));
  if(!same(previous.identity,identity)||!same(previous.sources,sources))throw new Error('Incompatible checkpoint configuration/source hashes');
  const text=readFileSync(journal,'utf8');
  if(text&&!text.endsWith('\n'))throw new Error('Incomplete checkpoint tail; remove only the interrupted final line before resuming');
  for(const line of text.split('\n').filter(Boolean)){
   const row=JSON.parse(line),index=campaigns.length;
   if(row.checksum!==digest(JSON.stringify(row.result))||row.result.seed!==config.seedStart+index||index>=config.count)throw new Error('Invalid checkpoint campaign');
   const sampled=config.repeatEvery>0&&index%config.repeatEvery===0;
   if(row.repeatVerified!==sampled||Boolean(row.result.verification)!==sampled)throw new Error('Invalid checkpoint verification');
   campaigns.push(row.result);
  }
 }else{
  if([out,journal,metadata].some(existsSync))throw new Error('Output/checkpoint exists; use --resume or a fresh --out');
  atomicJSON(metadata,{identity,sources});writeFileSync(journal,'');
 }
 const started=performance.now();
 for(let i=campaigns.length;i<config.count;i++){
  const sampled=config.repeatEvery>0&&i%config.repeatEvery===0;
  const request={...config,seed:config.seedStart+i,verify:sampled};
  let result;
  try{
   result=runCampaign(request);
   if(sampled&&!same(runCampaign(request),result))throw new Error(`Determinism mismatch seed ${result.seed}`);
  }catch(error){
   atomicJSON(out+'.failure.json',{format:'ager-living-calibration-v1',complete:false,config,failedSeed:request.seed,completedSeeds:campaigns.map(c=>c.seed),error:error.message,sourceHashes:sources,sourceUnchanged:same(sources,sourceManifest())});
   throw error;
  }
  appendFileSync(journal,JSON.stringify({result,repeatVerified:sampled,checksum:digest(JSON.stringify(result))})+'\n');campaigns.push(result);
  if(pauseMs)await sleep(pauseMs);
 }
 if(!same(sources,sourceManifest()))throw new Error('Source changed during calibration; receipt invalid');
 const uniqueSeeds=new Set(campaigns.map(c=>c.seed)).size;
 if(campaigns.length!==config.count||uniqueSeeds!==config.count)throw new Error('Incomplete seed coverage');
 const first=campaigns[0];
 const policyDescription={
  unattended:'No player commands; autonomous simulation only.',
  'baseline-v1':'Released baseline: fixed 28-wide well/road coordinates, ration, monthly threshold import and first accepted decision.',
  'caretaker-v1':'First legal tile by ascending map order for well/road, ration, monthly threshold import and first accepted decision.'
 }[config.policy];
 const acceptanceScope={
  stateValidation:'Every monthly boundary and every accepted policy command',
  conservation:'Monthly public grain, full regional physical grain including transit, and all commodity ledgers',
  determinism:config.repeatEvery?`Every ${config.repeatEvery}th campaign by zero-based index, including index 0; full outcomes repeated`:'Not checked',
  persistence:'Same sampled campaigns: save/load, command replay, and equal-hash 30-day continuation',
  limitations:['No browser, build, artifact or historical-accuracy certification','Unattended results do not certify active caretaker/import policy']
 };
 const receipt={
  format:'ager-living-calibration-v1',complete:true,simulationVersion:VERSION,config,policyDescription,acceptanceScope,
  metricDefinitions:METRIC_DEFINITIONS,metricDistributions:metricDistributions(campaigns),selection:{contractRevision:first.options.contractRevision??'legacy',coverageRevision:first.coverageRevision,options:first.options,evidenceProfile:first.options.evidenceProfile??'legacy-v1',contentHash:first.contentHash,mapWidth:first.mapWidth},
  count:campaigns.length,uniqueSeeds,deterministicChecks:campaigns.filter(c=>c.verification).length,
  sourceUnchanged:true,sourceHashes:sources,elapsedThisInvocationMs:Math.round(performance.now()-started),
  distributions:distributions(campaigns),campaigns
 };
 atomicJSON(out,receipt);return receipt;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const args=process.argv.slice(2);
 if(args.length===1&&args[0]==='--help'){
  console.log('Usage: node tools/living-calibration.mjs [--profile classic|living-legacy|living-ui] [--evidence-profile legacy-v1|mediterranean-v1] [--contract-revision legacy|contracts-v1] [--coverage-revision legacy|coverage-v1] [--mode cohort|contracts-v1] [--history grounded|chronology|counterfactual] [--scenario colony] [--policy unattended|caretaker-v1|baseline-v1] [--count 1..10000] [--seed-start 0] [--years 1..100] [--repeat-every 100] [--pause-ms 100] [--out artifacts/living-calibration.json] [--resume]\\nDefaults: living-ui, contracts-v1, Sicily coverage-v1 when selected, unattended, one ten-year campaign. --mode contracts-v1 runs the paired eight-year road/levy/import story. Serial execution; no browser/build. See docs/CALIBRATION-FOLLOWUP.md for policy limitations and seed-24 import repair verification.');
 }else try{
  const receipt=await calibrate(parseArgs(args));
  console.log(JSON.stringify({...receipt,campaigns:undefined,pairs:undefined,sourceHashes:undefined},null,2));
 }catch(error){console.error(error.message);process.exitCode=1;}
}
