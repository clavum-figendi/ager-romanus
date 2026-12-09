import test from 'node:test';import assert from 'node:assert/strict';
const m=await import('../src/transport-graph.js').catch(()=>({}));
const graph={nodes:[{id:'city'},{id:'landing'},{id:'market'}],edges:[{id:'road',from:'city',to:'market',type:'road',days:12,cost:8,capacity:200,open:true,security:9500},{id:'river-down',from:'city',to:'landing',type:'river',days:2,cost:1,capacity:1000,open:true,security:9700,waterMin:40},{id:'sea',from:'landing',to:'market',type:'sea',days:4,cost:2,capacity:1000,open:true,security:9000},{id:'river-up',from:'landing',to:'city',type:'river',days:7,cost:4,capacity:500,open:true,security:9700,waterMin:40}]};
test('route choice uses actual multi-leg capacity and directional cost, rerouting when water falls',()=>{
 assert.equal(typeof m.planRoute,'function');
 const a=m.planRoute(graph,'city','market',{quantity:100,day:0,waterLevel:100});assert.deepEqual(a.edges,['river-down','sea']);assert.equal(a.days,6);
 const low=m.planRoute(graph,'city','market',{quantity:100,day:0,waterLevel:10});assert.deepEqual(low.edges,['road']);
 assert.equal(m.planRoute(graph,'city','market',{quantity:300,day:0,waterLevel:10}),null);
 const up=m.planRoute(graph,'landing','city',{quantity:100,day:0,waterLevel:100});assert.equal(up.days,7);assert.ok(up.cost>a.cost);
});
test('urban access requires a connected route to the civic centre, not an isolated road tile',()=>{
 assert.equal(typeof m.connectedRoads,'function');
 const map={width:5,height:5,tiles:Array.from({length:25},(_,id)=>({id,x:id%5,y:Math.floor(id/5),road:[6,7,8,18].includes(id),building:id===6?{type:'forum'}:null}))};
 const reached=m.connectedRoads(map);assert.deepEqual([...reached].sort((a,b)=>a-b),[6,7,8]);assert.equal(m.hasRoadAccess(map,23,reached),false);assert.equal(m.hasRoadAccess(map,13,reached),true);
 map.tiles[13].road=true;assert.equal(m.connectedRoads(map).has(18),true);
});
test('routing respects seasonal windows and reserved capacity with stable tie breaking',()=>{
 const g=structuredClone(graph);g.edges.find(e=>e.id==='sea').seasonStart=60;g.edges.find(e=>e.id==='sea').seasonEnd=270;
 assert.deepEqual(m.planRoute(g,'city','market',{quantity:100,day:0}).edges,['road']);
 assert.deepEqual(m.planRoute(g,'city','market',{quantity:100,day:90},{sea:950}).edges,['road']);
 assert.deepEqual(m.planRoute(g,'city','market',{quantity:100,day:90}).edges,['river-down','sea']);
 assert.throws(()=>m.planRoute(g,'city','market',{quantity:-1,day:0}),/Invalid/);
});
