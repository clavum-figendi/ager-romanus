import test from 'node:test';
import assert from 'node:assert/strict';
const api=()=>import('../src/sim.js');

test('starting colony is spatial, integer and populated; public works consume materials and labour over time',async()=>{
 const {createWorld,command,advance,BUILDINGS}=await api(); const w=createWorld(240);
 assert.equal(w.map.tiles.length,784); assert.equal(w.estates.length,20); assert.equal(w.neighbors.length,4);
 assert.ok(w.map.tiles.filter(t=>t.building).length>=25); assert.ok(w.map.tiles.filter(t=>t.owner==='public'&&!t.building&&t.terrain==='grass').length>60);
 assert.ok(w.map.tiles.some(t=>t.terrain==='water'&&t.y===0)); assert.ok(w.map.tiles.some(t=>t.terrain==='water'&&t.y===27));
 const tile=w.map.tiles[11+11*28]; assert.equal(tile.owner,'public'); assert.equal(tile.building,null);
 const initial={coin:w.treasury,stone:w.stone,timber:w.timber};
 assert.deepEqual(command(w,{type:'build',building:'well',tile:tile.id}),{ok:true});
 assert.equal(w.treasury,initial.coin-BUILDINGS.well.cost); assert.equal(w.stone,initial.stone-BUILDINGS.well.stone);
 assert.equal(tile.building.progress,0); assert.ok(w.labor<w.baseLabor);
 advance(w,BUILDINGS.well.days+2); assert.equal(tile.building.progress,100); assert.equal(w.stats.publicBuildings,1);
});

test('invalid and unauthorized commands reject without any state mutation',async()=>{
 const {createWorld,command,stateHash}=await api(); const w=createWorld();
 const privateTile=w.map.tiles.find(t=>t.owner==='private'&&!t.building&&t.terrain!=='water');
 const sacred=w.map.tiles.find(t=>t.owner==='sacred');
 for(const cmd of [null,{}, {type:'explode'}, {type:'tax',rate:21},{type:'tax',rate:3.5},{type:'ration',enabled:'yes'},
 {type:'build',building:'housing',tile:319},{type:'build',building:'well',tile:-1},{type:'build',building:'well',tile:privateTile.id},
 {type:'purchase',tile:sacred.id},{type:'import',neighbor:0,quantity:-1},{type:'release',quantity:999999999},{type:'festival',extra:true}]) {
  const before=stateHash(w),r=command(w,cmd); assert.equal(r.ok,false,JSON.stringify(cmd)); assert.ok(r.message); assert.equal(stateHash(w),before);
 }
 const t=w.map.tiles.find(t=>t.owner==='public'&&!t.building&&t.terrain==='grass'&&!t.road);
 w.authority.construct=false; const h=stateHash(w); assert.equal(command(w,{type:'build',building:'well',tile:t.id}).ok,false); assert.equal(stateHash(w),h);
});
