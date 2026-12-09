import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveContent} from '../src/content.js';
import {createWorld,command,advance,stateHash,saveWorld,loadWorld,exportReplay,playReplay,validateWorld} from '../src/sim.js';
const opts={contractRevision:'contracts-v1'};
const set=(w,tile,priority,crew=6)=>command(w,{type:'construction.set',tile,priority,crew});
function pair(){const w=createWorld(73,opts);for(const tile of [319,320])assert.equal(command(w,{type:'build',building:'well',tile}).ok,true);return w;}

test('priority swaps completion order while finite crews conserve all work and materials',()=>{
 const runs=[];
 for(const preferred of [319,320]){
  const w=pair(),materials=[w.timber,w.stone,w.treasury];
  assert.equal(set(w,preferred,10).ok,true);
  // Six available workers shared by both projects, not six per project.
  w.activeLevy=w.baseLabor-6;advance(w,0);
  let first=null;for(let i=0;i<24;i++){
   const before=w.stats.constructionLabor;advance(w,1);
   assert.ok(w.stats.constructionLabor-before<=6,'no double-used workers');
   assert.ok(w.labor>=0&&w.labor<=6);
   if(!first)first=[319,320].find(id=>w.map.tiles[id].building.progress===100);
  }
  assert.equal(first,preferred);assert.equal(w.map.tiles[319].building.work,72);assert.equal(w.map.tiles[320].building.work,72);
  assert.equal(w.stats.constructionLabor,144);runs.push(materials);
 }
 assert.deepEqual(runs[0],runs[1]);
});

test('bounded crew controls persist incomplete work and replay daily versus accelerated',()=>{
 const w=pair();assert.equal(set(w,319,8,24).ok,true);assert.equal(set(w,320,1,0).ok,true);
 advance(w,2);assert.equal(w.map.tiles[319].building.work,48);assert.equal(w.map.tiles[320].building.work,0);
 const restored=loadWorld(saveWorld(w));assert.equal(stateHash(restored),stateHash(w));
 assert.equal(validateWorld(restored),true);
 assert.equal(set(w,320,10,12).ok,true);assert.equal(set(restored,320,10,12).ok,true);
 advance(w,20);for(let i=0;i<20;i++)advance(restored,1);
 assert.equal(stateHash(w),stateHash(restored));assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
});

test('controls reject malformed, foreign and unauthorized projects atomically',()=>{
 const w=pair();const good={type:'construction.set',tile:319,priority:5,crew:12};
 for(const patch of [{crew:-1},{crew:25},{crew:1.5},{priority:11},{priority:-1},{priority:'2'},{tile:99999},{funding:'private'}]){
  const before=stateHash(w);assert.equal(command(w,{...good,...patch}).ok,false);assert.equal(stateHash(w),before);
 }
 for(const tile of [0,9*28+9,13*28+12])assert.equal(command(w,{...good,tile}).ok,false);
 for(const capability of ['construct','spend']){w.authority[capability]=false;const h=stateHash(w);assert.equal(command(w,good).code,'AUTHORITY');assert.equal(stateHash(w),h);w.authority[capability]=true;}
 const old=createWorld(73);assert.equal(command(old,good).ok,false);
});

test('municipal commissioning needs real prepaid money/materials; changes never charge or refund',()=>{
 const w=pair(),before=[w.treasury,w.timber,w.stone];
 assert.deepEqual(before,[3200-180,240-16,200-36]);assert.equal(w.map.tiles[319].building.funding,'municipal');
 for(const crew of [0,24,1])assert.equal(set(w,319,10,crew).ok,true);
 assert.deepEqual([w.treasury,w.timber,w.stone],before);
 for(const resource of ['treasury','timber','stone']){const s=createWorld(73,opts);s[resource]=0;const h=stateHash(s);assert.equal(command(s,{type:'build',building:'well',tile:319}).code,'RESOURCES');assert.equal(stateHash(s),h);}
});

test('zero available labour means zero work, and incomplete construction validates',()=>{
 const w=pair();w.activeLevy=w.baseLabor;w.queue.push({day:180,phase:0,priority:0,seq:w.nextSeq++,type:'returnLevy',data:{}});advance(w,1);assert.equal(w.stats.constructionLabor,0);
 assert.equal(w.map.tiles[319].building.work,0);assert.equal(validateWorld(w),true);
});

test('forged controls and legacy control fields are rejected by save validation',()=>{
 const w=pair();for(const [key,value] of [['crew',25],['priority',11],['funding','private']]){
  const f=structuredClone(w);f.map.tiles[319].building[key]=value;assert.throws(()=>validateWorld(f),/project|record/);
 }
 const legacy=createWorld(73);command(legacy,{type:'build',building:'well',tile:319});legacy.map.tiles[319].building.crew=6;
 assert.throws(()=>validateWorld(legacy),/project|record/);
});

test('a completing crew cannot also extract materials on the same monthly work day',()=>{
 const w=createWorld(73,opts);advance(w,18);
 assert.equal(command(w,{type:'build',building:'well',tile:319}).ok,true);
 // A functioning quarry competes for the same last six workers on day 30.
 const deposit=w.logistics.deposits.find(d=>d.commodity==='stone');
 w.map.tiles[deposit.tile].owner='public';w.map.tiles[deposit.tile].building={type:'quarry',progress:100,level:1,condition:100};
 w.activeLevy=w.baseLabor-6;advance(w,0);
 const before=w.stats.resourceProduced.stone;advance(w,12);
 assert.equal(w.map.tiles[319].building.progress,100);assert.equal(w.stats.constructionLabor,72);
 assert.equal(w.stats.resourceProduced.stone,before,'completing crew is not reused by extraction');
});

test('scenario-defined finite workforce swaps order and replays during constrained work',()=>{
 const content=resolveContent([{manifest:{id:'crew-fixture',version:'1.0.0',dependencies:{}},content:{scenarios:{'crew-pressure':{id:'crew-pressure',name:'Finite crew acceptance fixture',startYearBCE:240,geography:'Fictional test fixture',office:'duumvir',history:[],climate:'normal',initial:{levy:{workers:246,days:180}}}}}}]);
 const records=[];
 for(const preferred of [319,320]){
  const w=createWorld(73,{...opts,content,scenario:'crew-pressure'});
  for(const tile of [319,320])assert.equal(command(w,{type:'build',building:'well',tile}).ok,true);
  const materials=[w.timber,w.stone,w.treasury];
  assert.equal(set(w,319,preferred===319?10:0,24).ok,true);assert.equal(set(w,320,preferred===320?10:0,24).ok,true);
  advance(w,2);assert.equal(w.map.tiles[preferred].building.work,36);assert.equal(w.labor,0);
  const resumed=loadWorld(saveWorld(w));assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
  advance(w,2);advance(resumed,2);assert.equal(w.map.tiles[preferred].building.progress,100);
  const other=preferred===319?320:319;assert.equal(w.map.tiles[other].building.work,0);
  advance(w,4);for(let i=0;i<4;i++)advance(resumed,1);
  assert.equal(w.stats.constructionLabor,144);assert.equal(w.map.tiles[other].building.progress,100);
  assert.equal(stateHash(w),stateHash(resumed));assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
  assert.deepEqual([w.timber,w.stone,w.treasury],materials);
  records.push({preferred,completedFirst:4,completedSecond:8,workerDays:w.stats.constructionLabor,materials,spent:{timber:240-w.timber,stone:200-w.stone,coins:3200-w.treasury}});
 }
 assert.deepEqual(records[0].materials,records[1].materials);console.log('M5 pressure proof',JSON.stringify(records));
});

test('actual election loss revokes control and survives save',()=>{
 const w=createWorld(73,opts);
 const rival=w.society.actors.find(a=>a.id==='fabia');rival.legitimacy=100;rival.patronage={people:100,landowners:100,priests:100};
 w.society.actors.find(a=>a.id===w.society.player).legitimacy=0;for(const f of w.factions)f.support=0;
 // A validated authored origin preserves the deliberately adverse election
 // setup; commands, election, office loss and subsequent work all replay.
 w.origin={state:structuredClone(w)};
 for(const tile of [319,320]){assert.equal(command(w,{type:'build',building:'well',tile}).ok,true);set(w,tile,0,0);}
 advance(w,350);assert.equal(set(w,320,0,1).ok,true);advance(w,10);
 assert.equal(w.authority.construct,false);assert.equal(w.authority.spend,false);
 const h=stateHash(w);assert.equal(set(w,319,10,24).code,'AUTHORITY');assert.equal(stateHash(w),h);
 const restored=loadWorld(saveWorld(w));assert.equal(set(restored,320,10,24).code,'AUTHORITY');assert.equal(stateHash(restored),h);
 assert.equal(stateHash(playReplay(exportReplay(w))),h);
 assert.equal(restored.map.tiles[319].building.work,0);
 const committed=restored.map.tiles[320].building.work;assert.ok(committed>0&&committed<72);
 advance(restored,1);assert.equal(restored.map.tiles[320].building.work,committed+1,'prepaid commission continues after office loss');
 assert.equal(stateHash(playReplay(exportReplay(restored))),stateHash(restored));
});
