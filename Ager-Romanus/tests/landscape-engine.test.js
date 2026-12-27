import test from 'node:test';
import assert from 'node:assert/strict';
import {layerClasses,traceCourse} from '../src/landscape-engine.js';

test('road overlays match Manhattan distance on rectangular maps, including disconnected roads',()=>{
 for(const [width,height] of [[1,9],[13,1],[9,12],[128,96]]){
  const tiles=Array.from({length:width*height},(_,id)=>({id,x:id%width,y:Math.floor(id/width),
   road:id%167===13,building:id%263===5?{type:'road'}:null}));
  const roads=tiles.filter(t=>t.road||t.building);
  const classes=layerClasses({tiles,width,height},'access',false);
  for(const t of tiles){
   let d=30;
   for(const r of roads)d=Math.min(d,Math.abs(t.x-r.x)+Math.abs(t.y-r.y));
   assert.equal(classes[t.id],d<=1?0:d<=3?1:2);
  }
 }
});
test('map overlays respect renderer-specific mine and housing styles',()=>{
 const map={width:3,height:1,tiles:[{terrain:'hill',building:{type:'mine'}},{terrain:'field',building:{type:'mine'}},{terrain:'water'}]};
 assert.deepEqual([...layerClasses(map,'resources',true)],[2,3,0]);
 assert.deepEqual([...layerClasses(map,'resources',false)],[2,4,5]);
 map.tiles[1].building={type:'annex'};
 assert.deepEqual([...layerClasses(map,'density',false,{annex:{visual:'housing'}})],[1,2,0]);
});
test('regional routes obey barriers and prefer a gentler pass',()=>{
 const at=i=>[i%5,Math.floor(i/5)];
 const course=(ok,h)=>traceCourse(ok,5,new Set([9]),[5],at,at(5),1,1,1,h);
 const ok=new Uint8Array(15).fill(1),z=new Float32Array(15);
 assert.ok(course(ok,z).some(([x,y])=>x===2&&y===1));
 z[7]=2000;
 assert.ok(!course(ok,z).some(([x,y])=>x===2&&y===1));
 ok[2]=ok[7]=ok[12]=0;
 assert.equal(course(ok,z),null);
});
