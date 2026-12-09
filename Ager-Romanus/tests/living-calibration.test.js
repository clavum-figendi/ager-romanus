import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, writeFileSync, appendFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createWorld,advance,command,validateWorld,saveWorld,loadWorld,stateHash,exportReplay,playReplay} from '../src/sim.js';
import {logisticsGraph,commodityBalance,regionalPlan} from '../src/logistics.js';
import {immersiveContent} from '../src/immersive-campaign.js';
import {provincialContent} from '../src/provincial-scenario.js';
import {runCampaign as classicCampaign} from '../tools/headless.mjs';
import {campaignOptions, runCampaign, grainAudit, parseArgs, calibrate} from '../tools/living-calibration.mjs';

test('UI preset includes immersive content, Living, Mediterranean evidence, grounded history; legacy omits opt-ins',()=>{
 const ui=createWorld(240,campaignOptions({profile:'living-ui'}));
 assert.equal(ui.contentHash,provincialContent(immersiveContent()).hash);assert.ok(ui.content.scenarios['sicily-agyrium']);
 assert.equal(ui.options.rules,'living');assert.equal(ui.options.evidenceProfile,'mediterranean-v1');assert.equal(ui.historyMode,'grounded');assert.equal(ui.map.width,64);
 assert.equal(Object.hasOwn(createWorld(240,campaignOptions({profile:'classic'})).options,'rules'),false);
 assert.equal(Object.hasOwn(createWorld(240,campaignOptions({profile:'living-legacy'})).options,'evidenceProfile'),false);
 assert.throws(()=>campaignOptions({profile:'classic',evidenceProfile:'mediterranean-v1'}),/requires Living/);
});

test('strict CLI rejects ignored or malformed selection and resource flags',()=>{
 assert.equal(parseArgs([]).profile,'living-ui');
 for(const args of [['--rules','living'],['--count','0'],['--profile','unknown'],['--years','1.5'],['--out'],['--pause-ms','-1'],['--repeat-every','-1'],['--seed-start','4294967295','--count','2']])assert.throws(()=>parseArgs(args));
 assert.equal(parseArgs(['--profile','living-legacy','--evidence-profile','mediterranean-v1']).evidenceProfile,'mediterranean-v1');
});

test('grain auditor detects physical and public ledger tampering independently',()=>{
 const w=createWorld(240,campaignOptions({profile:'living-ui'})),initial=grainAudit(w).actual;
 assert.equal(grainAudit(w,initial).error,0);w.estates[0].grain++;
 assert.equal(grainAudit(w,initial).error,1);w.grain++;
 assert.equal(grainAudit(w,initial).publicError,1);
});

for(const profile of ['classic','living-legacy','living-ui'])test(`${profile}: real one-year campaigns conserve monthly and reproduce full outcomes/save/replay`,()=>{
 const config={profile,seed:24,years:1,verify:true};
 const a=runCampaign(config),b=runCampaign(config);
 assert.deepEqual(a,b);assert.equal(a.days,360);assert.equal(a.audit.months,12);assert.equal(a.audit.maxGrainError,0);assert.equal(a.audit.maxPublicError,0);assert.equal(a.audit.maxCommodityError,0);
 assert.deepEqual(a.verification,{saveLoad:true,replay:true,continuation:true});assert.equal(a.acceptedCommands,0);
});

for(const scenario of ['harbor','wartime-218','sicily-agyrium'])test(`UI ${scenario}: real campaign preserves selected origin and conservation`,()=>{
 const a=runCampaign({profile:'living-ui',scenario,seed:24,years:1,verify:true});
 assert.equal(a.options.scenario,scenario);assert.equal(a.options.evidenceProfile,'mediterranean-v1');assert.equal(a.audit.maxGrainError,0);assert.equal(a.audit.months,12);
});

test('Classic baseline-v1 preserves every historical campaign metric and final hash',()=>{
 const expected=classicCampaign(240,1),actual=runCampaign({profile:'classic',policy:'baseline-v1',seed:240,years:1});
 for(const [key,value] of Object.entries(expected))assert.deepEqual(actual[key],value,key);
});

test('Classic baseline-v1 retains historical seed-240 ten-year fixture without overwriting it',()=>{
 const fixture=JSON.parse(readFileSync(new URL('./fixtures/calibration-v3.json',import.meta.url)));
 const expected=fixture.campaigns.find(c=>c.seed===240),actual=runCampaign({profile:'classic',policy:'baseline-v1',seed:240,years:10});
 for(const [key,value] of Object.entries(expected))assert.deepEqual(actual[key],value,key);
});

test('seed 24 import follows actual directed cargo leg and immediately saves, reloads and replays',()=>{
 const w=createWorld(24,campaignOptions({profile:'living-ui'})),initial=grainAudit(w).actual;advance(w,210);
 const plan=regionalPlan(w,3,350),stock=w.neighbors[3].grain,grain=w.grain,imports=w.stats.imported;
 assert.deepEqual(plan.edges,['r4:b']);assert.equal(plan.days,3);
 assert.equal(command(w,{type:'import',neighbor:3,quantity:350}).ok,true);
 const shipment=w.shipments.at(-1),cargo=w.logistics.legacy[String(shipment.id)];
 assert.equal(shipment.from,3);assert.equal(shipment.route,4);assert.equal(w.routes[shipment.route].from,0);
 assert.equal(cargo.node,'n3');assert.equal(cargo.edge,'r4:b');assert.deepEqual(cargo.path,plan.edges);
 const edge=logisticsGraph(w).edges.find(e=>e.id===cargo.edge);assert.equal(edge.from,'n3');assert.equal(edge.to,'city');
 assert.equal(w.neighbors[3].grain,stock-350);assert.equal(w.grain,grain);assert.equal(w.stats.imported,imports);
 const check=world=>{assert.equal(validateWorld(world),true);assert.equal(grainAudit(world,initial).error,0);assert.equal(grainAudit(world,initial).publicError,0);assert.ok(Object.values(commodityBalance(world)).every(b=>b.error===0));};
 check(w);
 const loaded=loadWorld(saveWorld(w)),replayed=playReplay(exportReplay(w));
 for(const world of [loaded,replayed])assert.equal(stateHash(world),stateHash(w));
 for(const world of [w,loaded,replayed]){
  advance(world,2);check(world);assert.equal(world.shipments[shipment.id].status,'transit');assert.equal(world.grain,grain);
  advance(world,1);check(world);assert.equal(world.shipments[shipment.id].status,'arrived');assert.equal(world.grain,grain+350);assert.equal(world.stats.imported,imports+350);
  assert.equal(world.logistics.legacy[String(shipment.id)].node,'city');
  advance(world,1);check(world);assert.equal(world.grain,grain+350);assert.equal(world.stats.imported,imports+350);
 }
 for(const world of [loaded,replayed])assert.equal(stateHash(world),stateHash(w));
 assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
});

test('import validator rejects unrelated origin/route, disconnected cargo and missing native metadata',()=>{
 const w=createWorld(24,campaignOptions({profile:'living-ui'}));advance(w,210);assert.equal(command(w,{type:'import',neighbor:3,quantity:350}).ok,true);
 for(const from of [0,2]){const wrongOrigin=structuredClone(w);wrongOrigin.shipments[0].from=from;assert.throws(()=>validateWorld(wrongOrigin),/shipment/);}
 const wrongRoute=structuredClone(w);wrongRoute.shipments[0].route=1;assert.throws(()=>validateWorld(wrongRoute),/shipment/);
 const disconnected=structuredClone(w);disconnected.logistics.legacy['0'].node='n2';assert.throws(()=>validateWorld(disconnected),/cargo/);
 const missing=structuredClone(w);delete missing.logistics.legacy['0'];assert.throws(()=>validateWorld(missing),/Missing native grain route/);
});

test('UI caretaker seed 24 completes with validated imports and receipt persistence',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'living-repaired-'));
 try{
  const config=parseArgs(['--seed-start','24','--policy','caretaker-v1','--years','1','--repeat-every','1','--out',join(dir,'repaired.json')]);
  const receipt=await calibrate(config),result=receipt.campaigns[0];
  assert.equal(receipt.complete,true);assert.equal(receipt.sourceUnchanged,true);assert.equal(result.seed,24);assert.ok(result.grainImported>=350);
  assert.deepEqual(result.verification,{saveLoad:true,replay:true,continuation:true});assert.equal(result.audit.maxGrainError,0);assert.equal(result.audit.maxPublicError,0);assert.equal(result.audit.maxCommodityError,0);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

for(const profile of ['classic','living-legacy'])test(`${profile}: active caretaker policy validates accepted commands`,()=>{
 const a=runCampaign({profile,policy:'caretaker-v1',seed:24,years:1,verify:true});assert.ok(a.acceptedCommands>0);assert.equal(a.audit.months,12);
});

test('receipt records actual unique campaigns, source binding, samples and resumable no-op',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'living-calibration-'));
 try{
  const config=parseArgs(['--profile','living-ui','--count','2','--years','1','--repeat-every','1','--pause-ms','0','--out',join(dir,'receipt.json')]);
  const receipt=await calibrate(config);
  assert.equal(receipt.complete,true);assert.equal(receipt.count,2);assert.equal(receipt.uniqueSeeds,2);assert.equal(receipt.deterministicChecks,2);assert.equal(receipt.sourceUnchanged,true);assert.equal(receipt.campaigns.length,2);
  assert.equal(receipt.selection.evidenceProfile,'mediterranean-v1');assert.equal(receipt.selection.mapWidth,64);
  assert.deepEqual(JSON.parse(readFileSync(config.out)),receipt);
  const resumed=await calibrate({...config,resume:true});assert.deepEqual(resumed.campaigns,receipt.campaigns);
  const completedJournal=readFileSync(config.out+'.jsonl','utf8');
  writeFileSync(config.out+'.jsonl',completedJournal.split('\n')[0]+'\n');
  const partialResume=await calibrate({...config,resume:true});
  assert.deepEqual(partialResume.campaigns,receipt.campaigns);assert.equal(partialResume.uniqueSeeds,2);
  await assert.rejects(calibrate({...config,resume:true,profile:'classic'}),/checkpoint/);
  const checkpointPath=config.out+'.checkpoint.json',checkpoint=JSON.parse(readFileSync(checkpointPath));
  checkpoint.sources['src/sim.js']='changed-source';writeFileSync(checkpointPath,JSON.stringify(checkpoint));
  await assert.rejects(calibrate({...config,resume:true}),/checkpoint configuration\/source/);
  checkpoint.sources=receipt.sourceHashes;writeFileSync(checkpointPath,JSON.stringify(checkpoint));
  const journalPath=config.out+'.jsonl',journal=readFileSync(journalPath,'utf8');
  appendFileSync(journalPath,'{"result":');
  await assert.rejects(calibrate({...config,resume:true}),/Incomplete checkpoint tail/);
  writeFileSync(journalPath,journal);
  const rows=journal.trimEnd().split('\n'),row=JSON.parse(rows[0]);row.result.grain++;rows[0]=JSON.stringify(row);writeFileSync(journalPath,rows.join('\n')+'\n');
  await assert.rejects(calibrate({...config,resume:true}),/Invalid checkpoint campaign/);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
