// Pass an earlier Ager-Romanus directory with dependencies installed.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {startCampaign} from '../src/new-campaign.js';
import {planOf} from '../src/battle.js';
import * as wasm from '../src/combat.js';
const js=await import(pathToFileURL(resolve(process.argv[2],'src/combat.js')));
const orders=[[4,'militia','charge'],[30,'garrison','stand',3600,2600],[85,'sally','forum']];
const bench=process.argv.includes('--bench');
const now=()=>{const {user,system}=process.threadCpuUsage();return (user+system)/1000};
for(const [id,kind,mode] of [
 ['cosa-218','foragers','wall'], ['tarraco-218','pirates','sea'],
 ['fregellae-209','brigands','camp'], ['generated-colony','raiders','field'],
 ['cosa-218','raiders','ladders'],['cosa-218','brigands','open']
]){
 const w=startCampaign(id,{seed:240});
 w.settlement.realm.garrison=20;
 const t={id:1,kind,from:mode==='sea'?'sea':0,strength:60,arrives:1,prepared:'muster',target:'town',site:0,sally:5};
 const p=planOf(w,t);
 p.foe.ladders=mode==='ladders';
 p.foe.field=mode==='field';
 p.camp=mode==='camp';
 if(mode==='open') p.ground.gates.forEach(g=>g.open=true);
 const timeline=mode==='ladders'?[]:orders;
 const run=engine=>engine.resolve(engine.createFight(p),timeline);
 const expected=run(js);
 assert.deepEqual(run(wasm),expected);
 if(bench){
  const a=[],b=[];
  for(let k=0;k<9;k++){
   for(const e of k%2?[wasm,js]:[js,wasm]){
    const start=now(),result=run(e),ms=now()-start;
    assert.deepEqual(result,expected);
    (e===js?a:b).push(ms);
   }
  }
  const median=v=>v.sort((x,y)=>x-y)[4].toFixed(2);
  console.log(id,mode,median(a),median(b));continue;
 }
 const a=js.createFight(p),b=wasm.createFight(p);
 let i=0;
 for(;;){
   for(const k of ['tick','seed','over','men','rout','loot','breaches','ladders','orders','events','within','points'])
     assert.deepEqual(b[k],a[k],id+' '+mode+' '+a.tick+' '+k);
   assert.deepEqual(b.ground.gates,a.ground.gates);
   assert.deepEqual(wasm.outcome(b),js.outcome(a));
   if(a.over)break;
   while(i<timeline.length&&timeline[i][0]<=a.tick){
     js.command(a,...timeline[i].slice(1)); wasm.command(b,...timeline[i++].slice(1));
   }
   js.step(a);wasm.step(b);a.events.splice(0,a.events.length-10);b.events.splice(0,b.events.length-10);
 }
 console.log(id,mode,a.tick,'ticks OK');
}
