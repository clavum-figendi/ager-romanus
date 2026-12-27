// Compare full HTML, including host-only actions, escaped names and freight.
import {networkPanel} from '../src/network-client.js';
import {CampaignServer} from '../src/network.js';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const prior=await import(pathToFileURL(resolve(process.argv[2],'src/network-client.js')));
let count=0;
function compare(...args){
 const a=prior.networkPanel(...args),b=networkPanel(...args);
 if(a!==b){
  let i=0;while(a[i]===b[i])i++;
  assert.equal(b.slice(i-10,i+80),a.slice(i-10,i+80));
 }
 count++;
}
const server=new CampaignServer(),join=name=>server.join({...server.compatibility(),name});
const host=join('Cosa');
const world=server.view(host.token).own.city;
for(const protocol of ['http:','file:'])for(const saved of [false,true]){
 globalThis.location={protocol};
 for(const options of [{},{evidenceProfile:'legacy-v1'},{contractRevision:'contracts-v1'}]){
  compare({saved:()=>saved},undefined,{world:{...world,options}});
 }
 compare({saved:()=>saved},undefined,{});
}
compare({view:server.view(host.token)});
const guest=join('Tarraco');
const check=()=>{
 for(const {token} of [host,guest]){
  const view=server.view(token);
  view.region.administrations[1].name='A & B <test>';
  compare({view});
 }
};
check();
const offer=server.propose(host.token,{buyer:guest.slot,quantity:100,unitPrice:100,transitDays:20,route:0,commodity:'grain',window:30,transport:'buyer'});
assert.ok(offer.ok);check();
assert.ok(server.accept(guest.token,{id:offer.contract.id}).ok);check();
assert.ok(server.advance(host.token,{days:30}).ok);check();
console.log(count,'network panel variants matched');
