import test from 'node:test';
import assert from 'node:assert/strict';
import {CampaignServer} from '../src/network.js';

test('private views detach every mutable layer and reset neighbour estimates across seats',()=>{
 const s=new CampaignServer();
 const join=name=>s.join({...s.compatibility(),name}).token;
 const host=join('Host'),other=join('Guest');
 for(const days of [0,30,60]){
  if(days)assert.ok(s.advance(host,{days}).ok);
  const a=s.view(host),b=s.view(other);
  const before=JSON.parse(JSON.stringify(a));
  assert.deepEqual(a,before);
  const city=a.own.city;
  for(const n of city.neighbors){
   assert.equal(n.wealth,0);
   assert.deepEqual(n.memories,[]);
   for(const subject of ['grain','price','population']){
    const reports=city.society.observations.filter(o=>o.neighbor===n.id&&o.subject===subject)
     .sort((a,b)=>b.receivedDay-a.receivedDay||b.id-a.id);
    const v=reports[0]?.estimate;
    assert.equal(n[subject],subject==='price'?Math.max(1,v??100):v??0);
   }
  }
  city.map.tiles[0].road=!city.map.tiles[0].road;
  city.neighbors.length=0;
  a.region.routes[0].capacity=0;
  a.region.administrations[1].name='Changed';
  assert.deepEqual(s.view(host),before);
  assert.deepEqual(s.view(other),b);
 }
});
