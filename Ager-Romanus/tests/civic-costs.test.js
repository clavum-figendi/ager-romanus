import test from 'node:test';
import assert from 'node:assert/strict';
import {VECTORS,runVector} from '../tools/conformance.mjs';
import {createWorld,command,advance,saveWorld,loadWorld,validateWorld,stateHash,exportReplay,playReplay} from '../src/sim.js';
import {exportWorld,loadWorldPackage} from '../src/portable.js';
import {flowSnapshot,flowReport} from '../src/flows.js';
import {petitionChoices} from '../src/petition-ui.js';
import {panelContent} from '../src/panels.js';
import {residentUpkeep,monthlyUpkeep,expiryTerms} from '../src/civic-costs.js';

const vector=VECTORS.find(v=>v.id==='upkeep-ostia');
function start() { return runVector(vector,{months:0}).world; }

test('released v6 towns retain their ledger, monthly bill and independent replay',()=>{
  const w=start(), options={...w.options,content:w.content};
  delete options.fiscalRevision;
  const old=createWorld(w.seed,options);
  assert.equal(Object.hasOwn(old.stats,'emergencyPaid'),false);
  assert.notEqual(stateHash(w),stateHash(old));
  assert.equal(monthlyUpkeep(w)-monthlyUpkeep(old),30);
  advance(old,150);
  assert.equal(stateHash(playReplay(exportReplay(old))),stateHash(old));
  const resumed=loadWorld(saveWorld(old));
  advance(resumed,30);
  assert.equal(residentUpkeep(resumed),0);
  assert.throws(()=>createWorld(240,{...options,fiscalRevision:'later'}),/fiscal/);
  assert.throws(()=>createWorld(240,{fiscalRevision:'upkeep-v1'}),/fiscal/);
  old.stats.emergencyPaid=1;
  assert.throws(()=>validateWorld(old));
});

test('same-day household wear is difficulty-sensitive and paid once each month',()=>{
  for(const [difficulty,wear] of [['easy',15],[undefined,30],['hard',40]]){
    const base=start(),opts={...base.options,content:base.content};
    if(difficulty)opts.difficulty=difficulty;
    const w=createWorld(base.seed,opts);
    assert.equal(residentUpkeep(w),wear);
    advance(w,29);
    const quote=monthlyUpkeep(w);
    assert.equal(w.stats.maintenancePaid,0);
    advance(w,1);
    assert.equal(w.stats.maintenancePaid,quote);
  }
});

test('repairing before the deadline prevents the emergency debit, including after reload',()=>{
  const w=start();
  advance(w,120);
  const d=w.decisions.find(x=>x.kind==='store-damage'), before=stateHash(w);
  assert.match(petitionChoices(w,d),/100 coins for urgent roof repairs/);
  assert.match(panelContent(w,'economy'),/data-panel="council">Review petitions/);
  assert.equal(stateHash(w),before);
  const ignored=loadWorld(saveWorld(w));
  const snap=flowSnapshot(ignored);
  assert.equal(command(w,{type:'decide',id:d.id,choice:'repair'}).ok,true);
  advance(ignored,30);advance(w,30);
  assert.equal(w.stats.emergencyPaid,0);
  assert.equal(ignored.stats.emergencyPaid,100);
  assert.equal(flowReport(ignored,snap,'treasury').rows.find(([k])=>k.startsWith('Emergency'))[1],-100);
  assert.ok(w.treasury>ignored.treasury);
  advance(ignored,30);
  assert.equal(ignored.stats.emergencyPaid,100);
  assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
  const packaged=loadWorldPackage(exportWorld(ignored));
  assert.equal(packaged.stats.emergencyPaid,100);
  advance(packaged,30);
  assert.equal(stateHash(playReplay(exportReplay(packaged))),stateHash(packaged));
});

test('scoped losses, no double bills for levies and validation of the hashed ledger',()=>{
  assert.equal(expiryTerms('festival')[0],2);
  assert.equal(expiryTerms('wolves')[0],1);
  assert.ok(expiryTerms('wolves')[2]<expiryTerms('threat')[2]);
  for(const kind of ['levy','contingent','locusts'])assert.equal(expiryTerms(kind)[2],0);
  const w=start(), before=stateHash(w);
  w.stats.emergencyPaid++;
  assert.notEqual(stateHash(w),before);
  for(const value of [-1,0.5,undefined]){
    w.stats.emergencyPaid=value;
    assert.throws(()=>validateWorld(w),/Invalid save/);
  }
});

test('the accounts include compulsory levy payments without charging them twice',()=>{
  const w=start();
  advance(w,540);
  const levy=w.decisions.find(d=>d.kind==='levy');
  assert.ok(levy);
  const figure=200+w.decisions.reduce((sum,d)=>sum+expiryTerms(d.kind)[2],0);
  assert.match(panelContent(w,'economy'),new RegExp('up to <strong>'+figure+' coins'));
  const paid=w.stats.emergencyPaid;
  for(const d of [...w.decisions]) {
    if(d===levy)continue;
    for(const c of d.choices)if(command(w,{type:'decide',id:d.id,choice:c.id}).ok)break;
  }
  advance(w,levy.expires-w.day);
  assert.equal(w.levyDue,0);
  assert.equal(w.stats.emergencyPaid,paid);
});
