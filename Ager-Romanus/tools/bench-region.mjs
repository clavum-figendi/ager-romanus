// Compare the full two-seat regional clock and public client views.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {CampaignServer} from '../src/network.js';
import {stateHash} from '../src/sim.js';
const engines=[];
for(const path of process.argv.slice(2)){
 const prior=await import(pathToFileURL(resolve(path,'src/network.js')));
 engines.push(prior.CampaignServer);
}
engines.push(CampaignServer);
const order=engines.map((_,i)=>i);
const cpu=()=>{const {user,system}=process.threadCpuUsage();return (user+system)/1000;};
const samples=engines.map(()=>[]),views=engines.map(()=>[]);
for(let round=0;round<=5;round++){
 let expected;
 for(const i of order){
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
  const start=cpu();
  // Batch small views to limit error from CPU clock resolution.
  let view,other;
  for(let j=0;j<8;j++){view=server.view(host);other=server.view(guest);}
  if(round)views[i].push((cpu()-start)/16);
  assert.deepEqual(view.region.contracts.map(c=>c.status),['delivered','expired','delivered','expired']);
  const result=stateHash([view.region,view.own.city,other.own.city,server.audit()]);
  expected??=result;
  assert.equal(result,expected);
 }
 order.push(order.shift());
}
console.log('Project order',...process.argv.slice(2),'current');
for(const [label,runs] of [['90 days, 2 administrations',samples],['one private client view',views]])
 console.log(label,'median CPU ms',...runs.map(a=>a.sort((x,y)=>x-y)[2].toFixed(3)));
