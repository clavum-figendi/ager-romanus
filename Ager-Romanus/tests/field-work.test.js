import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,advance,command,validateCommand,validateWorld,saveWorld,loadWorld,playReplay,exportReplay,stateHash} from '../src/sim.js';
import {startCampaign} from '../src/new-campaign.js';
import {fieldLabor,workOutlook,advanceAgriculturalWork} from '../src/agriculture-work.js';
import {fieldQuote,fieldJobs} from '../src/field-work.js';
import {immersiveContent} from '../src/immersive-campaign.js';
import {hinterlandModel} from '../src/hinterland-model.js';
import {inRing} from '../src/ancient-coast.js';

const rules={rules:'living',contractRevision:'contracts-v1'};
const order=(estate,task='manure')=>({type:'field',estate,task});

test('manuring costs money, finishes once and replays across a mid-job save',()=>{
 const w=createWorld(240,rules),farm=w.estates[0],start=farm.soil,cash=w.treasury;
 const q=fieldQuote(w,0,'manure');
 assert.ok(command(w,order(0)).ok);assert.equal(w.treasury,cash-q.coins);
 assert.equal(fieldJobs(w).length,1);
 advance(w,q.days-1);
 assert.equal(farm.soil,start);
 const other=loadWorld(saveWorld(w));
 advance(w,2);advance(other,2);
 assert.equal(farm.soil,start+6);assert.equal(fieldJobs(w).length,0);
 assert.equal(stateHash(w),stateHash(other));
 assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
 const baseline=createWorld(240,rules);advance(baseline,120);advance(w,120-w.day);
 assert.ok(w.stats.lastHarvest>baseline.stats.lastHarvest);
});
test('in a governed town a family works its own fields out of its own purse, and nobody else’s',()=>{
 const w=startCampaign('cosa-218',{seed:240}),house=w.society.groups.find(g=>g.id===w.society.actors.find(a=>a.id===w.society.player).group);
 const mine=w.society.tenures.find(t=>t.owner===house.id).estate,other=w.society.tenures.find(t=>t.owner!==house.id).estate,purse=house.wealth,chest=w.treasury;
 for(const c of [order(other),{type:'furrow',estate:other,task:'mulch',delay:0}])assert.equal(validateCommand(w,c).code,'NOT_ASKED');
 assert.equal(validateCommand(w,order(mine,'seed')).code,'NO_DECREE');
 assert.ok(command(w,order(mine)).ok);assert.equal(fieldJobs(w).length,1);
 assert.equal(w.treasury,chest);assert.ok(house.wealth<purse);
});
test('contract limit, spending power, schema, old rules and corrupt queues',()=>{
 const w=createWorld(240,rules);
 assert.equal(command(createWorld(),order(0)).ok,false);
 for(let i=0;i<3;i++)assert.ok(command(w,order(i,'hands')).ok);
 const hash=stateHash(w);
 for(const c of [order(0),order(3),order(-1),order(20),order(4,'bad'),{...order(4),coins:1}])
  assert.equal(command(w,c).ok,false);
 assert.equal(stateHash(w),hash);
 const bad=structuredClone(w);fieldJobs(bad)[0].data.estate=fieldJobs(bad)[1].data.estate;
 assert.throws(()=>validateWorld(bad));
 advance(w,15);assert.equal(fieldJobs(w).length,0);
 w.authority.spend=false;assert.equal(command(w,order(0)).ok,false);
});
test('a crew works the last paid day, catches up arrears, spends seed and cannot exceed elapsed work',()=>{
 const w=createWorld(240,rules),e=w.estates[0],a=w.logistics.crops[0];
 w.activeLevy=100;
 const ratio=fieldLabor(w),hash=stateHash(w);
 assert.ok(workOutlook(w,a,ratio,15)>workOutlook(w,a,ratio));
 assert.equal(stateHash(w),hash);
 assert.ok(command(w,order(0,'hands')).ok);
 advance(w,15);
 assert.equal(a.work.sow,15*e.labor*100);
 assert.ok(a.work.seedSpent>0);
 assert.equal(fieldJobs(w).length,0);
 advance(w,1);assert.ok(a.work.sow<16*e.labor*100);
});
test('seed aid is a physical transfer and cannot be claimed twice',()=>{
 const w=createWorld(240,rules),e=w.estates[0];
 w.estates[1].grain+=e.grain;e.grain=0;
 const before=w.grain;
 assert.ok(command(w,order(0,'seed')).ok);
 assert.equal(e.grain,e.seed);assert.equal(w.grain,before-e.seed);
 assert.equal(command(w,order(0,'seed')).ok,false);
 assert.equal(validateWorld(w),true);
 w.day++;advanceAgriculturalWork(w);assert.ok(e.grain<e.seed);
});
test('Ostia uses one delta channel and allotments never straddle it',()=>{
 const w=createWorld(240,{...rules,scenario:'harbor',content:immersiveContent()});
 const {geo,estates}=hinterlandModel(w);
 assert.equal(geo.rivers.length,1);
 for(const e of estates)assert.ok(geo.rivers[0].every(([x,y])=>!inRing(x,y,e.polygon)),e.name);
});
