import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,command,advance,stateHash} from '../src/sim.js';
import {immersiveContent} from '../src/immersive-campaign.js';

test('regional cargo shows actual river shipments and explicitly identifies unmapped road legs',()=>{
 const world=createWorld(240,{content:immersiveContent(),scenario:'harbor'});world.routes.find(r=>r.id===7).travelDays=2;
 assert.ok(command(world,{type:'import',neighbor:0,quantity:50}).ok);
 let seenShip=false,seenUnmapped=false;
 for(let day=0;day<25;day++){
  const before=stateHash(world),observation=regionalCargoObservation(world);
  assert.equal(stateHash(world),before);
  seenShip ||= observation.ships.length>0;seenUnmapped ||= observation.unmapped.length>0;
  for(const m of observation.ships){assert.equal(m.mode,'ship');assert.ok(world.shipments.some(s=>s.id===m.id&&s.status==='transit'&&s.quantity===m.quantity));}
  advance(world,1);
 }
 assert.ok(seenShip);assert.ok(seenUnmapped);assert.deepEqual(regionalCargoObservation(createWorld(240)),{ships:[],unmapped:[]});
});

test('measured slope affects illumination without turning relief into invented water',()=>{
 const light=terrainColor(500,-.5,-.4,12.5,42),dark=terrainColor(500,.5,.4,12.5,42);
 assert.ok(light[0]>dark[0]);
 const highElevation=terrainColor(1900,0,0,12.5,42);assert.ok(highElevation[0]>highElevation[2]);
 for(const h of [-1800,0,500,1900])for(const v of terrainColor(h,0,0,12.5,42))assert.ok(Number.isFinite(v)&&v>=0&&v<=255);
});
test('Roma is a major pictorial city, Ostia a small fortified settlement, layouts deterministic',()=>{
 assert.ok(settlementLayout('roma').length>settlementLayout('ostia').length*2);
 assert.deepEqual(settlementLayout('tibur'),settlementLayout('tibur'));
 assert.ok(settlementLayout('ostia').every(b=>Math.abs(b.x)<=38&&Math.abs(b.y)<=25));
});
import {refineCoastRing,regionalCargoObservation,terrainColor,settlementLayout,regionalProject} from '../src/regional-rendering.js';

test('coast detail inserts sourced vertices without closing a rectangular terrain island',()=>{
 const ring=[[0,0],[2,2],[5,0],[0,0]],detail=[[0,0],[1,1.2],[2,2],[3,1],[5,0],[0,0]],before=JSON.stringify(ring);
 assert.deepEqual(refineCoastRing(ring,detail),detail);
 assert.equal(JSON.stringify(ring),before);
});

test('regional projection preserves local geographic aspect and camera translation',()=>{
 const b=[11.6,41.2,13.3,42.45],p=regionalProject(12.4,41.9,b,1000,700),x=regionalProject(12.5,41.9,b,1000,700),y=regionalProject(12.4,42,b,1000,700);
 assert.ok(Math.abs((x.x-p.x)/(p.y-y.y)-Math.cos(41.825*Math.PI/180))<1e-10);
 const moved=regionalProject(12.4,41.9,b,1000,700,{zoom:2,x:30,y:-20});
 assert.ok(Math.abs(moved.x-(500+(p.x-500)*2+30))<1e-8);
});
