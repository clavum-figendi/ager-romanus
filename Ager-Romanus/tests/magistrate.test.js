import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, command, validateCommand, stateHash, loadWorld, saveWorld } from '../src/sim.js';
import { expandedContent } from '../src/expansion.js';
import { frontierContent } from '../src/frontier-cities.js';
import { bundledContent } from '../src/bundled-content.js';
import { mandates } from '../src/mandates.js';

const content = expandedContent(frontierContent(bundledContent()));
const town = (scenario, db = content) => createWorld(5, { scenario, content:db, rules:'living',
  contractRevision:'contracts-v1', evidenceProfile:'mediterranean-v1', populationRevision:'legal-populations-v1',
  governanceRevision:'republican-governance-v1', settlementRevision:'settlement-v6' });

import {electionForecast} from '../src/society.js';
test('current canvass shows both seats without rolling election day',()=>{
 const w=town('colony'), before=stateHash(w),poll=electionForecast(w);
 assert.ok(poll.ballots.length>=3);
 assert.equal(stateHash(w),before);
 assert.equal(electionForecast({...w,options:{...w.options,information:'strict'}}),null);
});
import {societyPanel} from '../src/society-ui.js';
test('office register shows a live range and hides the canvass in strict play',()=>{
 const w=town('colony');
 assert.ok(societyPanel(w).includes('Current canvass'));
 w.options.information='strict';
 assert.ok(!societyPanel(w).includes('Current canvass'));
});import * as term from '../src/lessons-ui.js';
test('an early surplus can lapse, while milestones survive and closing accounts stay fixed',()=>{
 const w=town('colony'), record={residents:300,coin:320,pledge:1}, progress={campaigns:{[term.campaignKey(w)]:record}};
 const read=()=>term.goalsFor(w,{},progress).goals.find(g=>g.id==='coin').state;
 w.day=800;w.treasury=0;
 assert.equal(read(),'open');
 w.treasury=6000;assert.equal(read(),'holding');
 w.day=1800; w.treasury=0;
 assert.ok(term.closeTerm(w,record));
 assert.equal(read(),'missed');
 w.day++; w.treasury=6000;
 assert.equal(term.closeTerm(w,record),false);
 assert.equal(read(),'missed');
 assert.equal(term.goalsFor(w,{},progress).goals.find(g=>g.id==='residents').state,'done');
 assert.match(term.goalsPanel(w,{},progress),/Empty coffers/);
});import * as pledges from '../src/mandates.js';
test('Ostia pledges back opposing platforms and their real electoral effects survive reload',()=>{
 for(const choice of [1,2]){
  const w=town('colony'), player=()=>w.society.actors.find(a=>a.id===w.society.player);
  const start=player().appeal.people, order=pledges.pledgeOrder?.(w,choice);
  assert.equal(order?.policy,choice===1?'owners':'tenants');
  assert.ok(command(w,order).ok);
  assert.equal(Math.sign(player().appeal.people-start),choice===1?-1:1);
  assert.equal(pledges.pledgeOrder(w,choice),null);
  assert.equal(stateHash(loadWorld(saveWorld(w))),stateHash(w));
 }
 for(const scenario of Object.keys(mandates)){
  const w=town(scenario);
  for(const choice of [1,2]){
   const order=pledges.pledgeOrder(w,choice);
   assert.ok(order && validateCommand(w,order).ok,scenario);
  }
 }
});import {sceneSignature} from '../src/scene-model.js';
test('scaffolds repaint at structural stages rather than every labour day',()=>{
 const w=town('colony'), b=w.map.tiles.find(t=>t.building?.type==='housing').building;
 const signature=p=>{b.progress=p;return sceneSignature(w,w.content.buildings);};
 assert.equal(signature(8),signature(16));
 assert.notEqual(signature(65),signature(66));
 assert.notEqual(signature(99),signature(100));
});