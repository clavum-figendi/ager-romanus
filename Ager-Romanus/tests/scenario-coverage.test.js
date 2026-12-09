import test from 'node:test';
import assert from 'node:assert/strict';
import {canonicalHash} from '../src/kernel.js';
import {DEFAULT_CONTENT,validateContent,resolveContent} from '../src/content.js';
import {provincialContent,SICILY_ID,SICILY_PACK,provincialDuty} from '../src/provincial-scenario.js';
import {scenarioCoverage,validateRequiredMarkets} from '../src/scenario-contracts.js';
import {logisticsGraph} from '../src/logistics.js';
import {HISTORICAL_TIMELINE} from '../src/chronology.js';
import {CHRONICLE} from '../src/living.js';
import {provincialBriefing} from '../src/provincial-ui.js';
import {immersiveContent} from '../src/immersive-campaign.js';
import {createWorld,command,advance,saveWorld,loadWorld,stateHash,validateWorld,exportReplay,playReplay} from '../src/sim.js';
const revised=()=>provincialContent(DEFAULT_CONTENT,{revision:'coverage-v1'});
const options=content=>({content,scenario:SICILY_ID,rules:'living',contractRevision:'contracts-v1'});
function change(mutator){const db=structuredClone(revised());mutator(db,db.scenarioContracts[SICILY_ID]);delete db.hash;db.hash=canonicalHash(db);return db;}

test('coverage is opt-in hash-bound declarative data, not a rewritten historical pack',()=>{
 const old=provincialContent(),db=revised();
 assert.equal(DEFAULT_CONTENT.hash,'98de2016a7f99e90');assert.equal(old.hash,'c8dfd4a4cd0afa42');
 assert.notEqual(db.hash,old.hash);assert.equal(old.scenarioContracts,undefined);
 assert.deepEqual(db.packs,old.packs);assert.deepEqual(db.scenarios,old.scenarios);assert.deepEqual(db.history,old.history);
 assert.equal(db.packs.find(p=>p.id==='sicily-community').contentHash,canonicalHash(SICILY_PACK.content));
 assert.equal(validateContent(db),true);assert.ok(Object.isFrozen(db.scenarioContracts[SICILY_ID].relations));
 assert.equal(provincialContent(db,{revision:'coverage-v1'}),db);
 assert.throws(()=>provincialContent(undefined,{revision:'future'}),/Unknown scenario coverage revision/);
});

test('implemented target inventory links real visible history, discloses gaps and empty relevant chronology',()=>{
 const w=createWorld(73,options(revised())),audit=scenarioCoverage(w,[HISTORICAL_TIMELINE,CHRONICLE]);
 assert.deepEqual(audit.chronology.relevantEvents,[]);assert.deepEqual(audit.chronology.eventIds,[]);
 assert.match(audit.chronology.absence,/follow no dated fiscal record/);
 assert.equal(audit.origin.id,'sicily-community');assert.equal(audit.missing.length,audit.coverage.length);
 for(const table of ['buildings','crops'])for(const id of Object.keys(w.content[table]))assert.ok(audit.coverage.some(r=>r.targets.some(t=>t.table===table&&t.id===id)),table+'.'+id);
 const html=provincialBriefing(w);assert.match(html,/What these rules rest on/);
 assert.match(html,/partisan prosecution/);assert.match(html,/Missing evidence:/);assert.match(html,/sicily-tithe/);
 const old=createWorld(73,{content:provincialContent(),scenario:SICILY_ID});assert.match(provincialBriefing(old),/no register of what each rule rests on/);
});

for(const [name,mutate,diagnostic] of [
 ['unknown target',(db,c)=>c.coverage[0].targets[0].id='imaginary',/unknown implemented target buildings.imaginary/],
 ['omitted target',(db,c)=>c.coverage[0].targets=c.coverage[0].targets.filter(t=>t.id!=='barley'),/missing implemented target crops.barley/],
 ['unknown visible history',(db,c)=>c.coverage[0].history=['not-a-claim'],/unknown visible history not-a-claim/],
 ['false attestation',(db,c)=>c.coverage[0].classification='attested',/attested coverage needs/],
 ['unknown class',(db,c)=>c.coverage[0].classification='certain',/unknown evidence class/],
 ['missing abstraction',(db,c)=>c.coverage[0].abstraction='',/abstraction: nonempty text/],
 ['missing bias',(db,c)=>c.coverage[0].bias='',/bias: nonempty text/],
 ['missing link and gap',(db,c)=>{c.coverage[0].history=[];c.coverage[0].gap='';},/uncovered mechanics/],
 ['wrong geography',(db,c)=>c.geography='Latium',/must match scenario geography/],
 ['wrong chronology',(db,c)=>c.chronology.startYearBCE=218,/scenario period mismatch/],
 ['borrowed Hannibal event',(db,c)=>c.chronology.eventIds=['world.hannibal-italy'],/no period-specific chronology/],
 ['missing absence',(db,c)=>c.chronology.absence='',/absence: nonempty text/],
 ['wrong origin hash',(db,c)=>c.origin.contentHash='0000000000000000',/pack identity\/hash mismatch/],
 ['wrong origin version',(db,c)=>c.origin.version='9.0.0',/pack identity\/hash mismatch/],
 ['wrong definition origin',(db,c)=>c.coverage[0].targets[0].origin='sicily-community',/definition origin mismatch buildings.farm/],
 ['unknown neighbour',(db,c)=>c.relations[0].neighbor=4,/unknown\/duplicate neighbor/],
 ['invalid relationship',(db,c)=>c.relations[0].trust=101,/integer 0..100/],
 ['unknown market',(db,c)=>c.requiredMarkets[0].to='n9',/unknown market node/],
 ['missing mandate route',(db,c)=>c.requiredMarkets.shift(),/mandate destination\/capacity/],
 ['executable payload',(db,c)=>c.policy.run='forbidden-executable-payload',/unknown\/missing fields/],
])test('coverage rejects '+name,()=>assert.throws(()=>validateContent(change(mutate)),diagnostic));

test('initial requirements use the real graph, directed cargo size, and precise cut diagnostics',()=>{
 const db=revised(),w=createWorld(73,options(db));assert.equal(validateRequiredMarkets(w,logisticsGraph(w)),true);
 const contract=db.scenarioContracts[SICILY_ID];assert.equal(contract.requiredMarkets.length,5);
 for(const id of [3,7]){
  const other=id===3?7:3;
  // Either parallel road alone really suffices; reject only when both are shut.
  const one=change(db=>db.scenarios[SICILY_ID].initial.routes.find(r=>r.id===id).closedUntil=90);
  assert.doesNotThrow(()=>createWorld(73,options(one)));
  const closed=change(db=>{for(const r of db.scenarios[SICILY_ID].initial.routes)if([id,other].includes(r.id))r.closedUntil=90;});
  assert.equal(validateContent(closed),true);
  assert.throws(()=>createWorld(73,options(closed)),/sicily-agyrium.requiredMarkets: unreachable city -> n3; quantity=200; day=0; reached=\[.*blocked=\[.*closed.*Annual grain mandate/);
 }
 const small=change(db=>{for(const r of db.scenarios[SICILY_ID].initial.routes)if(r.id===3||r.id===7)r.capacity=199;});
 assert.throws(()=>createWorld(73,options(small)),/capacity 199<200/);
 const water=change(db=>{for(const r of db.scenarios[SICILY_ID].initial.routes)if(r.id===3||r.id===7)r.type='river';});
 assert.throws(()=>createWorld(73,options(water)),/unreachable city -> n3.*closed/);
});

test('declarative relations actually initialize authoritative trust, not just display names',()=>{
 const db=change((db,c)=>{c.relations[0].trust=37;c.relations[0].name='Herbita (test relation)';});validateContent(db);
 const w=createWorld(73,options(db));assert.equal(w.neighbors[0].trust,37);assert.equal(w.neighbors[0].name,'Herbita (test relation)');
 const before=w.neighbors[0].trust;assert.equal(command(w,{type:'diplomacy',neighbor:0,action:'gift'}).ok,true);assert.ok(w.neighbors[0].trust>before);
 assert.equal(stateHash(loadWorld(saveWorld(w))),stateHash(w));assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
});

test('real revised create → command → transit → persist → arrival → replay retains content and all stocks',()=>{
 const w=createWorld(73,options(revised())),start=w.grain,coins=w.treasury;
 assert.equal(provincialDuty(w).required,200);assert.equal(command(w,{type:'logistics.remit',quantity:200}).ok,true);
 assert.equal(w.grain,start-200);assert.ok(w.treasury<coins);assert.equal(provincialDuty(w).delivered,0);
 advance(w,2);const resumed=loadWorld(saveWorld(w));assert.equal(stateHash(resumed),stateHash(w));
 advance(w,38);advance(resumed,38);assert.equal(provincialDuty(w).delivered,200);assert.equal(w.logistics.shipments[0].status,'arrived');
 assert.equal(stateHash(resumed),stateHash(w));assert.equal(validateWorld(w),true);
 assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
 assert.deepEqual(resumed.content.scenarioContracts,w.content.scenarioContracts);
 // Requirements are STARTING conditions, not a perpetual ban on later closures.
 w.routes[3].closedUntil=w.day+90;w.routes[7].closedUntil=w.day+90;
 assert.equal(validateWorld(loadWorld(saveWorld(w))),true);
});

test('incomplete coverage fails for newly added implemented content instead of silently claiming full coverage',()=>{
 const pack={manifest:{id:'extra-crop',version:'1.0.0',dependencies:{}},content:{crops:{millet:{name:'Millet',commodity:'grain',harvestDay:220,yield:80}}}};
 assert.throws(()=>provincialContent(resolveContent([pack]),{revision:'coverage-v1'}),/missing implemented target crops.millet/);
});

test('coverage composes after the actual immersive catalogue and remains a restored identity',()=>{
 const content=provincialContent(immersiveContent(),{revision:'coverage-v1'});
 const w=createWorld(73,{...options(content),evidenceProfile:'mediterranean-v1'});
 assert.equal(command(w,{type:'logistics.remit',quantity:200}).ok,true);advance(w,40);
 assert.equal(provincialDuty(w).delivered,200);assert.equal(validateWorld(w),true);
 assert.equal(stateHash(loadWorld(saveWorld(w))),stateHash(w));
 assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
});
