// Compare the full two-seat regional clock and public client views.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {CampaignServer} from '../src/network.js';
import {stateHash} from '../src/sim.js';
const previous=await import(pathToFileURL(resolve(process.argv[2],'src/network.js')));
const engines=[previous.CampaignServer,CampaignServer];
const cpu=()=>{const {user,system}=process.threadCpuUsage();return (user+system)/1000;};
const samples=[[],[]];
for(let round=0;round<=5;round++){
 let expected;
 for(const i of round%2?[1,0]:[0,1]){
  const server=new engines[i]({seed:240+round});
  const join=name=>server.join({...server.compatibility(),name}).token;
  const host=join('Host'),guest=join('Guest');
  for(let j=0;j<4;j++){
   const offer=server.propose(host,{buyer:1,quantity:20,unitPrice:120,transitDays:12,route:0,commodity:'grain',window:30,transport:'buyer'});
   assert.ok(offer.ok);
   if(j%2===0)assert.ok(server.accept(guest,{id:offer.contract.id}).ok);
  }
  const begin=cpu();
  for(const days of [1,5,6,18,30,30])assert.ok(server.advance(host,{days}).ok);
  if(round)samples[i].push(cpu()-begin);
  const view=server.view(host);
  assert.deepEqual(view.region.contracts.map(c=>c.status),['delivered','expired','delivered','expired']);
  const result=stateHash([view.region,view.own.city,server.view(guest).own.city,server.audit()]);
  expected??=result;
  assert.equal(result,expected);
 }
}
console.log('90 days, 2 administrations, median CPU ms previous/current',...samples.map(a=>a.sort((x,y)=>x-y)[2]));
