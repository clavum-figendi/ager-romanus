import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,mkdtempSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {VECTORS,runVector,writeConformance} from '../tools/conformance.mjs';
import {loadRustCore,rustAdvance,rustCommand,rustHash} from '../src/wasm-core.js';
import * as sim from '../src/sim.js';
const pinned=JSON.parse(readFileSync(new URL('./fixtures/conformance-v1.json',import.meta.url)));
const core=await loadRustCore(readFileSync(new URL('../src/wasm/ager_core.wasm',import.meta.url)));
const wasm={createWorld:(s,o)=>core.createWorld(s,o),command:(w,c)=>w.command(c),advance:(w,d)=>w.advance(d),stateHash:w=>w.stateHash(),validateWorld:w=>w.validate(),view:w=>w.state()};

// The checked-in module may predate a rule the Rust source already has. Surveyed plans (1.64) place the estates through
// an `estate` field on initial parcels: a module built before that refuses such content, and its vectors are skipped
// with the reason until `npm run build:rust` has been run. The native build is checked by `npm run conformance:rust`.
const surveyedVector=VECTORS.find(v=>v.surveyed);
let stale=false;
if(surveyedVector)try{runVector({...surveyedVector,months:0,tour:false},{core:wasm,months:0});}catch(e){stale=/fields|estate/.test(String(e?.message??e));if(!stale)throw e;}
for(const v of VECTORS)test(`WebAssembly core reproduces conformance vector ${v.id}, including every attempted command`,{skip:v.surveyed&&stale?'src/wasm/ager_core.wasm predates the estate parcel rule: rebuild it with npm run build:rust':false},()=>{
 const js=runVector(v),rs=runVector(v,{core:wasm});
 assert.deepEqual(rs.checkpoints,pinned[v.id]);assert.deepEqual(rs.attempts,js.attempts);
 assert.equal(rs.world.saveWorld(),sim.saveWorld(js.world));assert.equal(rs.world.exportReplay(),sim.exportReplay(js.world));
});

test('authority bridge keeps a live sim.js world exact while the Rust core mutates it',()=>{
 const w=sim.createWorld(77),j=sim.createWorld(77);
 for(let m=0;m<6;m++){
  for(let d=0;d<30;d++){rustAdvance(core,w,1);sim.advance(j,1);}
  const c={type:'tax',rate:m+3};assert.deepEqual(rustCommand(core,w,c),sim.command(j,c));
  assert.equal(rustHash(w),sim.stateHash(j));assert.equal(sim.saveWorld(w),sim.saveWorld(j));
 }
 w.treasury+=1;assert.equal(rustHash(w),null,'an outside mutation unbinds the twin');
 rustAdvance(core,w,30);j.treasury+=1;sim.advance(j,30);assert.equal(sim.saveWorld(w),sim.saveWorld(j));
});

test('WebAssembly core reports errors without trapping and keeps working',()=>{
 assert.throws(()=>core.loadWorld('{"format":"nope"}'),/Invalid save|format/);
 assert.throws(()=>core.createWorld(-1,{}),/seed|Invalid/);
 const w=core.createWorld(5);assert.equal(w.command({type:'tax',rate:99}).ok,false);w.advance(10);assert.equal(w.validate(),true);
});

const cli=new URL('../rust/target/release/ager',import.meta.url);
test('native ager CLI passes every conformance vector',{skip:!existsSync(cli)&&'run npm run build:rust first'},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ager-conformance-'));await writeConformance(dir);
 for(const v of VECTORS){
  const exported=JSON.parse(readFileSync(join(dir,v.id+'.json'),'utf8'));
  assert.deepEqual(exported.checkpoints,pinned[v.id],v.id+' native checkpoints differ from the pinned JS and WebAssembly run');
 }
 const out=execFileSync(cli.pathname,['conformance',dir],{encoding:'utf8'});
 assert.equal((out.match(/^✓/gm)||[]).length,VECTORS.length,out);
});
