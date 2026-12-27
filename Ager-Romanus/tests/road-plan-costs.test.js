import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,getBuildings,stateHash,command,advance} from '../src/sim.js';
import {DEFAULT_CONTENT,resolveContent} from '../src/content.js';
import {planRoad,commissionRoad} from '../src/construction-planner.js';
import {panelContent} from '../src/panels.js';

test('dragging a road reuses the start hash but checks fresh plots and rejects stale orders',()=>{
 const w=createWorld(240),first=planRoad(w,0,0,'road');
 const next=planRoad(w,0,2,'road',first.hash);
 assert.deepEqual(next,planRoad(w,0,2,'road'));
 w.treasury++;
 const stale=planRoad(w,0,2,'road',first.hash);
 assert.ok(stale.ok);
 assert.equal(commissionRoad(w,stale,{}).ok,false);
 w.map.tiles[1].owner='sacred';
 const moved=planRoad(w,0,2,'road',first.hash);
 assert.equal(moved.ok,false);
 assert.equal(moved.cells[1].valid,false);
});

test('every underfunded road cell uses cumulative candidate eligibility',()=>{
 const w=createWorld(240);w.treasury=getBuildings(w).road.cost;const before=stateHash(w),plan=planRoad(w,0,2,'road');
 assert.equal(plan.cost.coins,54);assert.deepEqual(plan.cells.map(c=>c.valid),[true,false,false]);assert.equal(plan.ok,false);
 assert.equal(commissionRoad(w,plan,{campaign:1,revision:0}).ok,false);assert.equal(stateHash(w),before);
});
test('ownership blockers do not skip later budget checks; existing streets are free',()=>{
 const w=createWorld(240);w.map.tiles[1].owner='sacred';w.treasury=getBuildings(w).road.cost;const before=stateHash(w),plan=planRoad(w,0,2,'road');
 assert.deepEqual(plan.cells.map(c=>c.valid),[true,false,false]);assert.equal(plan.cost.coins,54);assert.equal(stateHash(w),before);
 const connected=createWorld(240);assert.equal(command(connected,{type:'build',building:'road',tile:1}).ok,true);advance(connected,8);assert.equal(connected.map.tiles[1].road,true);connected.treasury=18;
 const bridge=planRoad(connected,0,2,'road');assert.deepEqual(bridge.ids,[0,2]);assert.equal(bridge.cost.coins,36);assert.deepEqual(bridge.cells.map(c=>c.valid),[true,true,false]);
});
test('cumulative custom material costs remain full and do not mutate public stores',()=>{
 const content=resolveContent([{manifest:{id:'test.repair-materials',version:'1.0.0',dependencies:{}},content:{commodities:{clay:{name:'Clay',unit:'basket',initial:2}},buildings:{claylane:{...DEFAULT_CONTENT.buildings.road,materials:{clay:2}}}}}]);
 const w=createWorld(240,{content}),before=stateHash(w),plan=planRoad(w,0,2,'claylane');assert.equal(plan.cost.clay,6);assert.deepEqual(plan.cells.map(c=>c.valid),[true,false,false]);assert.equal(plan.ok,false);assert.equal(stateHash(w),before);
});
test('credits link original-author attribution and name only the composer the upstream soundtrack page names',()=>{
 const html=panelContent(createWorld(240),'credits',{});assert.match(html,/play0ad\.com\/media\/music/);assert.match(html,/https:\/\/www\.wildfiregames\.com\//);assert.match(html,/main composer is Omri Lahav/);assert.match(html,/Wildfire Games/);assert.match(html,/https:\/\/creativecommons\.org\/licenses\/by-sa\/3\.0\//);
});
