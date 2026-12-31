import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,advance,validateWorld,stateHash,saveWorld,loadWorld,exportReplay,playReplay} from '../src/sim.js';
import {surveyedContent,SURVEYED} from '../src/surveyed-towns.js';
import {bundledContent} from '../src/bundled-content.js';
import {frontierContent} from '../src/frontier-cities.js';
import {expandedContent} from '../src/expansion.js';
import {enlargedContent} from '../src/enlarged-content.js';

const catalog = enlargedContent(expandedContent(frontierContent(bundledContent())));
const RULES = { rules: 'living', chronicleRevision: 'local-v1', hazardRevision: 'spatial-v1', contractRevision: 'contracts-v1', populationRevision: 'legal-populations-v1', governanceRevision: 'republican-governance-v1', settlementRevision: 'settlement-v6' };
import {command} from '../src/sim.js';
const make=scenario=>createWorld(240,{...RULES,scenario,content:surveyedContent(catalog,createWorld(240,{...RULES,scenario,content:catalog}))});
import {climates,localDay} from '../src/local-weather.js';
import {estimate,tendJobs,dayWork} from '../src/furrows.js';
import {skyOf} from '../src/scene-model.js';
import {campaignNames,startCampaign} from '../src/new-campaign.js';
import {TOWNS} from '../src/towns.js';
const order=(estate,task='mulch',delay=0)=>({type:'furrow',estate,task,delay});
test('all surveyed starts share their local sky with fieldwork',()=>{
 const seen=new Set(),skies=new Set();
 for(const scenario of SURVEYED){
  const w=make(scenario),id=w.geography.placeId,hash=stateHash(w);
  assert.ok(climates[id],id);seen.add(id);
  assert.equal(skyOf(w),localDay(w).sky);
  skies.add(Array.from({length:360},(_,i)=>localDay(w,i).sky).join(''));
  const e=w.estates.find(e=>e.soil<100),q=estimate(w,e.id,'mulch');
  assert.equal(stateHash(w),hash);assert.ok(q.tile!==undefined);
  assert.ok(command(w,order(e.id)).ok);
  advance(w,8);assert.equal(tendJobs(w).length,0);validateWorld(w);
 }
 assert.equal(seen.size,25);assert.equal(skies.size,25);
});
test('delayed works pay once, match their projection away from year boundaries and replay',()=>{
 const w=make('colony');advance(w,22);
 const [a,b,c]=w.estates.filter(e=>e.soil<94),before=a.soil,cash=w.treasury;
 const q=estimate(w,a.id,'mulch',5);
 for(const cmd of [order(-1),order(0,'foo'),order(0,'mulch',7),{...order(1),score:20}])assert.equal(command(w,cmd).ok,false);
 assert.ok(command(w,order(a.id,'mulch',5)).ok);assert.equal(cash-w.treasury,q.fee);
 assert.ok(!command(w,order(a.id)).ok);assert.ok(command(w,order(b.id,'ditch')).ok);assert.ok(!command(w,order(c.id)).ok);
 const bad=structuredClone(w);tendJobs(bad)[0].data.score=12;assert.throws(()=>validateWorld(bad));
 advance(w,4);const copy=loadWorld(saveWorld(w));
 for(const game of [w,copy]){
  advance(game,8);assert.equal(tendJobs(game).length,1);assert.equal(game.estates[a.id].soil,before);
  advance(game,1);assert.equal(game.estates[a.id].soil,before+q.benefit);validateWorld(game);
 }
 assert.equal(stateHash(w),stateHash(copy));assert.equal(stateHash(w),stateHash(playReplay(exportReplay(w))));
});
test('exposure changes local drying, wet fields reward drainage, frost halts work',()=>{
 const dry={water:35,score:0,elapsed:0,task:'mulch'},rain={rain:26,loss:2},wet={...dry,water:85,task:'ditch'};
 assert.ok(dayWork(dry,8,rain).water<dayWork(dry,0,rain).water);
 assert.equal(dayWork(wet,0,rain).score,2);
 assert.equal(dayWork({...wet,task:'mulch'},0,rain).score,0);
 assert.equal(dayWork(wet,0,{...rain,frost:true}).score,0);
});
test('no campaign opens in the rain, and every later day has the weather it had',()=>{
 let wet=0;
 for(const id of campaignNames())for(let era=0;era<=(TOWNS[id]?.eras?.length??0);era++){
  const w=startCampaign(id,{seed:240,era});
  for(let seed=1;seed<60;seed++){
   const v={...w,seed},first=localDay(v),raw=n=>localDay({...v,options:{...v.options,opens:-1}},v.day+n);
   assert.ok(first.rain===0&&!first.snow&&['fair','dry'].includes(first.sky),`${id} ${era} ${seed}`);assert.equal(skyOf(v),first.sky);
   if(raw(0).rain)wet++;else assert.deepEqual(first,raw(0));
   for(let n=1;n<8;n++)assert.deepEqual(localDay(v,v.day+n),raw(n));
  }
 }
 assert.ok(wet>100,`${wet} of them would have been wet`);
 for(let seed=0;seed<200;seed++)assert.equal(skyOf({seed,day:0,weather:'storm',options:{}}),'fair');
});
