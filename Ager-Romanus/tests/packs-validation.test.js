import test from 'node:test';import assert from 'node:assert/strict';
import {resolveContent,validateContent,DEFAULT_CONTENT} from '../src/content.js';
import {canonicalHash} from '../src/kernel.js';
const mk=(id,content={},dependencies={},version='1.0.0')=>({manifest:{id,version,dependencies},content});
const patch=(id,expect,value)=>({table:'buildings',id:'well',field:'cost',expect,value});
test('dependency ordering, caret versions, guarded field patches and canonical hash are deterministic',()=>{
 const a=mk('example.a',{patches:[patch('well',90,80)]},{},'1.2.3'),b=mk('example.b',{patches:[patch('well',80,65)]},{'example.a':'^1.1.0'});
 const x=resolveContent([b,a]),y=resolveContent([a,b]);assert.equal(x.hash,y.hash);assert.equal(x.buildings.well.cost,65);assert.deepEqual(x.packs.map(m=>m.id),['example.a','example.b']);assert.equal(DEFAULT_CONTENT.buildings.well.cost,90);
 assert.throws(()=>resolveContent([b]),/missing dependency/);assert.throws(()=>resolveContent([a,{...b,manifest:{...b.manifest,dependencies:{'example.a':'1.2.0'}}}]),/version/);
 assert.throws(()=>resolveContent([a,mk('example.c',{patches:[patch('well',80,20)]})]),/conflict/);
 assert.throws(()=>resolveContent([a,mk('example.c',{patches:[patch('well',90,20)]},{'example.a':'^1.0.0'})]),/expectation/);
 assert.throws(()=>resolveContent([mk('a',{}, {b:'1.0.0'}),mk('b',{}, {a:'1.0.0'})]),/cycle/);
 for(const [version,range,ok] of [['0.2.3','^0.2.0',true],['0.3.0','^0.2.0',false],['0.0.3','^0.0.3',true],['0.0.4','^0.0.3',false],['2.0.0','^1.0.0',false]]){
  const f=()=>resolveContent([mk('a',{}, {},version),mk('b',{}, {a:range})]);if(ok)assert.doesNotThrow(f);else assert.throws(f,/version/);
 }
});
test('resolved hash tampering, dangling references, role scripts and undeclared capabilities are rejected',()=>{
 const hash=structuredClone(DEFAULT_CONTENT);hash.buildings.well.cost=0;assert.throws(()=>validateContent(hash),/hash/);
 const modifications=[d=>d.buildings.well.materials=null,d=>d.buildings.well.terrain=false,d=>d.buildings.well.production=false,d=>d.buildings.well.asset='',d=>d.buildings.well.role='eval',d=>d.buildings.well.script='steal()',d=>d.buildings.well.visual='arbitrary.svg',d=>d.buildings.well.asset='missing',d=>d.offices.duumvir.capabilities.push('mint'),d=>d.scenarios.colony.history.push('missing'),d=>d.crops.grain.commodity='missing'];
 for(const change of modifications){const d=structuredClone(DEFAULT_CONTENT);change(d);delete d.hash;d.hash=canonicalHash(d);assert.throws(()=>validateContent(d),/Invalid content/);}
 const forged=structuredClone(DEFAULT_CONTENT);forged.packs=[{id:'x',version:'1.0.0',dependencies:{missing:'1.0.0'},contentHash:'0000000000000000'}];delete forged.hash;forged.hash=canonicalHash(forged);assert.throws(()=>validateContent(forged),/dependency/);
});
