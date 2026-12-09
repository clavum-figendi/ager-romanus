import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {CampaignServer,NETWORK_COMPATIBILITY} from '../src/network.js';
const rehash=e=>{e.checksum=createHash('sha256').update(JSON.stringify(e.state)).digest('hex');return JSON.stringify(e);};
for(const status of ['transit','delivered'])test(`${status} dispatch must precede expiry; rejected live loads are atomic`,()=>{
 const c=new CampaignServer(),h=c.join({...NETWORK_COMPATIBILITY,name:'Host'}),g=c.join({...NETWORK_COMPATIBILITY,name:'Guest'});
 const offer=c.propose(h.token,{buyer:g.slot,quantity:100,unitPrice:100,transitDays:status==='transit'?360:6,route:0});
 // Build the last-eligible-day dispatch through real authority operations so
 // day records, checkpoint bytes and replay hashes agree with the snapshot.
 assert.equal(c.advance(h.token,{days:29}).ok,true);
 assert.equal(c.accept(g.token,{id:offer.contract.id}).ok,true);
 assert.equal(c.advance(h.token,{days:status==='transit'?2:11}).ok,true);
 const save=c.save(h.token).save,before=c.hash();assert.equal(JSON.parse(save).state.contracts[0].status,status);
 assert.equal(CampaignServer.fromSave(save).hash(),before);
 // A dispatch on the last eligible day remains valid.
 const valid=JSON.parse(save),v=valid.state.contracts[0];assert.equal(v.depart,v.expires-1);
 assert.doesNotThrow(()=>CampaignServer.fromSave(rehash(valid)));
 // Valid chronology alone cannot authorize rewriting a recorded dispatch.
 const unjournaled=JSON.parse(save);unjournaled.state.contracts[0].depart--;unjournaled.state.contracts[0].arrival--;
 assert.throws(()=>CampaignServer.fromSave(rehash(unjournaled)),/journal|replay/);
 for(const offset of [0,1]){
  const e=JSON.parse(save),contract=e.state.contracts[0];contract.depart=contract.expires+offset;contract.arrival=contract.depart+contract.transitDays;
  const text=rehash(e);assert.throws(()=>CampaignServer.fromSave(text),/shipment (clock|timing)/);
  assert.equal(c.load(h.token,{save:text}).ok,false);assert.equal(c.hash(),before);
 }
});
