import test from 'node:test';
import assert from 'node:assert/strict';
import {civicFrame} from '../src/city-framing.js';
test('close civic frame preserves the full map and centres on the actual forum',()=>{
 const map={width:64,height:64,tiles:[{x:29,y:31,building:{type:'forum'}},{x:1,y:1,building:{type:'housing'}}]};
 const before=JSON.stringify(map),f=civicFrame(map,1440,900);
 assert.deepEqual(f.center,{x:29.5,z:31.5});assert.equal(f.span,12);assert.equal(JSON.stringify(map),before);
 assert.equal(civicFrame(map,390,844).span,16);
});
test('custom maps use their actual civic role or occupied centre, never fictional Ostia',()=>{
 assert.deepEqual(civicFrame({width:12,height:16,tiles:[{x:3,y:5,building:{type:'mod'}}]},1000,700,{mod:{role:'forum'}}).center,{x:3.5,z:5.5});
 assert.deepEqual(civicFrame({width:12,height:16,tiles:[]},1000,700).center,{x:6,z:8});
});
