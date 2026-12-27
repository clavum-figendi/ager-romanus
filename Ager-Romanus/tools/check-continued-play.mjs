// Exercise a release save and command replay across the switch to Rust.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {withOwnedParcels} from '../src/built.js';
import * as merged from '../src/sim.js';
const load=file=>import(pathToFileURL(resolve(process.argv[2],'src',file+'.js')));
const old=await load('sim'),{startCampaign}=await load('new-campaign');
for(const [town,era] of [['cosa-218',1],['tarraco-218',0],['fregellae-209',0]]){
 const w=startCampaign(town,{era,seed:240});
 if(process.argv.includes('--decade')){
  const copy=structuredClone(w),reference=structuredClone(w);
  for(let year=1;year<=10;year++){
   old.advance(reference,360);
   for(let d=0;d<360;d++)withOwnedParcels(copy,()=>merged.advance(copy,1));
   assert.equal(merged.stateHash(copy),old.stateHash(reference),town+' year '+year);
  }
  console.log(town,'ten annual checkpoints matched',merged.stateHash(copy));
 }
 if(era){
  const proposal={type:'polity.propose',purpose:'store',budget:60,limit:400,fund:'public'};
  assert.ok(old.command(w,proposal).ok);
 }
 old.advance(w,180);
 const continued=merged.loadWorld(old.saveWorld(w));
 const replayed=merged.playReplay(old.exportReplay(w));
 for(const other of [continued,replayed])assert.equal(merged.stateHash(other),old.stateHash(w));
 old.advance(w,180);
 merged.advance(continued,180);
 assert.equal(merged.stateHash(continued),old.stateHash(w));
 assert.ok(merged.saveWorld(continued)===old.saveWorld(w),'save bytes changed');
 assert.ok(merged.exportReplay(continued)===old.exportReplay(w),'replay bytes changed');
 console.log(town,'release load, replay and day 360 bytes matched');
}
