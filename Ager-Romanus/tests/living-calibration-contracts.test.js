import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,command,advance,validateWorld} from '../src/sim.js';
import {campaignOptions,parseArgs,measurementSnapshot,runCausalContracts} from '../tools/living-calibration.mjs';
test('actual new UI selection: colony contracts and Sicily coverage; legacy explicit',()=>{
 const colony=createWorld(24,campaignOptions());
 assert.equal(colony.options.contractRevision,'contracts-v1');
 const sicily=createWorld(24,campaignOptions({scenario:'sicily-agyrium'}));
 assert.equal(sicily.content.scenarioContracts['sicily-agyrium'].revision,'coverage-v1');
 assert.equal(campaignOptions({contractRevision:'legacy'}).contractRevision,undefined);
 assert.equal(campaignOptions({profile:'classic'}).contractRevision,undefined);
 assert.equal(parseArgs(['--contract-revision','legacy','--coverage-revision','legacy']).contractRevision,'legacy');
 assert.equal(parseArgs(['--mode','contracts-v1']).years,8);
 assert.throws(()=>parseArgs(['--mode','contracts-v1','--years','10']));
 assert.throws(()=>parseArgs(['--mode','contracts-v1','--count','2']));
 assert.throws(()=>parseArgs(['--mode','contracts-v1','--history','chronology']));
 assert.throws(()=>parseArgs(['--mode','contracts-v1','--policy','caretaker-v1']));
 assert.throws(()=>parseArgs(['--mode','contracts-v1','--evidence-profile','legacy-v1']));
 assert.throws(()=>parseArgs(['--profile','classic','--contract-revision','contracts-v1']));
 assert.throws(()=>parseArgs(['--scenario','colony','--coverage-revision','coverage-v1']));
});
test('measurements are physical quantities, not money or overlapping transit',()=>{
 const w=createWorld(24,campaignOptions()),m=measurementSnapshot(w);
 assert.ok(m.landConcentration.privateParcels>0);
 assert.equal(m.tradeVolume.importGrainDelivered,0);
 assert.equal(m.tradeVolume.nativeDeliveredUnits,0);
 assert.ok(m.resourceDepletion.stone.remaining>0);
 assert.equal(m.resourceDepletion.stone.depleted,0);
 assert.equal(command(w,{type:'import',neighbor:0,quantity:350}).ok,true);validateWorld(w);
 assert.equal(measurementSnapshot(w).tradeVolume.importGrainDelivered,0);
 assert.equal(measurementSnapshot(w).tradeVolume.importGrainTransit,350);
 advance(w,6);validateWorld(w);
 const delivered=measurementSnapshot(w).tradeVolume;
 assert.equal(delivered.importGrainDelivered,350);
 assert.equal(delivered.publicImportGrainDelivered,350);
 assert.equal(delivered.nativeDeliveredUnits,0);
});
test('causal eight-year paired contracts have direct road, levy and import evidence',()=>{
 const story=runCausalContracts({seed:24});
 assert.equal(story.years,8);assert.equal(story.complete,true);
 assert.deepEqual(Object.keys(story.pairs),['road','levy','import']);
 for(const pair of Object.values(story.pairs))for(const branch of Object.values(pair.branches)){
  assert.equal(branch.days,2880);assert.equal(branch.audit.maxGrainError,0);
  assert.equal(branch.verification.replay,true);
 }
});
