import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,advance,command,validateWorld,stateHash,saveWorld,loadWorld,exportReplay,playReplay} from '../src/sim.js';
import {resolveContent,DEFAULT_CONTENT,CONTENT_HASH} from '../src/content.js';
import {readContentPack,writeContentPack} from '../src/packs.js';
import {exportWorld,loadWorldPackage} from '../src/portable.js';
import {CampaignServer} from '../src/network.js';
import {createCampaignHttpServer} from '../src/server.js';
import {validateClientView} from '../src/network-client.js';
const lease={type:'society.lease',estate:3,tenant:'g1',rent:12,days:360};
const purchase={type:'society.landSale',estate:3,buyer:'g1',offer:200};
function persistent(w){assert.equal(validateWorld(w),true);assert.equal(stateHash(loadWorld(saveWorld(w))),stateHash(w));assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));}
function producer(days,placeable=false){return {name:'Duration boundary',description:'Validated fixture',history:'Gameplay abstraction',cost:1,timber:0,stone:0,days,placeable,role:'producer',visual:'smithy',production:{inputs:{timber:1},outputs:{tools:1},labor:1}};}
function pack(days,placeable=false){const parcels=createWorld().map.tiles.filter(t=>t.owner==='private'&&t.terrain==='grass'&&!t.building&&!t.road).slice(0,4).map(t=>({tile:t.id,terrain:'grass',owner:'private',road:false,building:'housing'}));return {manifest:{id:'test.quality-duration',version:'1.0.0',dependencies:{}},content:{buildings:{boundary:producer(days,placeable)},patches:[{table:'scenarios',id:'colony',field:'initial',expect:{},value:{parcels}}]}};}
function content(days,placeable=false){return resolveContent([readContentPack(writeContentPack(pack(days,placeable)))]);}

test('tenant purchase is rejected atomically and the lease, claims and persistence survive',()=>{
 const w=createWorld();assert.ok(command(w,lease).ok);persistent(w);
 const h=stateHash(w),r=command(w,purchase);assert.equal(r.ok,false);assert.equal(r.code,'TENURE');assert.match(r.message,/tenant|lease/i);assert.equal(stateHash(w),h);persistent(w);
 advance(w,30);persistent(w);const t=w.society.tenures.find(t=>t.estate===3);assert.equal(t.owner,'g3');assert.equal(t.tenant,'g1');
});
test('unrelated purchaser preserves the third-party lease and arrears',()=>{
 const w=createWorld();assert.ok(command(w,lease).ok);
 assert.ok(command(w,{type:'society.landSale',estate:3,buyer:'g2',offer:200}).ok);const t=w.society.tenures.find(t=>t.estate===3);assert.equal(t.owner,'g2');assert.equal(t.tenant,'g1');assert.equal(t.rent,12);persistent(w);advance(w,30);persistent(w);
});
test('sibling credit/lease and merge paths cannot produce a self-lease',()=>{
 const w=createWorld();assert.ok(command(w,{type:'society.split',group:'g1',count:50,name:'Separate tenants'}).ok);
 assert.ok(command(w,{type:'society.lease',estate:1,tenant:'g4',rent:12,days:360}).ok);const h=stateHash(w);
 assert.equal(command(w,{type:'society.merge',from:'g4',into:'g1'}).ok,false);assert.equal(stateHash(w),h);persistent(w);
 assert.equal(command(w,{type:'society.credit',lender:'g4',borrower:'g1',amount:100,interest:1,estate:1}).ok,false);persistent(w);
 const b=createWorld();assert.ok(command(b,{type:'society.credit',lender:'g1',borrower:'g3',amount:300,interest:1,estate:3}).ok);
 assert.equal(command(b,lease).ok,false);persistent(b);
});
test('foreclosure rejects a creditor-tenant collision in an otherwise valid authored title state',()=>{
 let w=createWorld();assert.ok(command(w,{type:'society.credit',lender:'g1',borrower:'g3',amount:300,interest:1,estate:3}).ok);
 const t=w.society.tenures.find(t=>t.estate===3);Object.assign(t,{tenant:'g1',rent:12,arrears:24,expires:360,nextRent:30});
 w.society.disputes.push({id:'dispute-0',kind:'debt',loan:'loan-0',estate:3,claimant:'g1',respondent:'g3',amount:300,status:'open',day:0});w.society.nextDispute=1;
 w=loadWorldPackage(exportWorld(w,'Validated preexisting creditor tenancy'));persistent(w);const h=stateHash(w);
 const r=command(w,{type:'society.resolveDispute',dispute:'dispute-0',choice:'foreclose'});assert.equal(r.ok,false);assert.equal(r.code,'TENURE');assert.equal(stateHash(w),h);persistent(w);
});
test('foreclosure preserves an unrelated tenant and its existing arrears',()=>{
 let w=createWorld();assert.ok(command(w,{type:'society.credit',lender:'g1',borrower:'g3',amount:300,interest:1,estate:3}).ok);
 Object.assign(w.society.tenures.find(t=>t.estate===3),{tenant:'g0',rent:12,arrears:24,expires:360,nextRent:30});
 w.society.disputes.push({id:'dispute-0',kind:'debt',loan:'loan-0',estate:3,claimant:'g1',respondent:'g3',amount:300,status:'open',day:0});w.society.nextDispute=1;
 w=loadWorldPackage(exportWorld(w,'Validated third-party tenancy'));assert.ok(command(w,{type:'society.resolveDispute',dispute:'dispute-0',choice:'foreclose'}).ok);
 const title=w.society.tenures.find(t=>t.estate===3);assert.equal(title.owner,'g1');assert.equal(title.tenant,'g0');assert.equal(title.arrears,24);assert.equal(title.rent,12);persistent(w);
});
test('real HTTP guest rejection keeps client view and host regional save/replay usable',async t=>{
 const c=new CampaignServer(),h=c.join({...c.compatibility(),name:'Host'}),g=c.join({...c.compatibility(),name:'Guest'}),server=createCampaignHttpServer({campaign:c});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));const base=`http://127.0.0.1:${server.address().port}`;
 async function api(path,token,body){const r=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{Authorization:`Bearer ${token}`,...(body===undefined?{}:{'Content-Type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)})});return {status:r.status,data:await r.json()};}
 assert.equal((await api('/command',g.token,lease)).data.ok,true);const before=c.hash(),r=await api('/command',g.token,purchase);assert.equal(r.data.ok,false);assert.equal(r.data.code,'TENURE');assert.equal(c.hash(),before);
 const view=await api('/state',g.token);assert.equal(view.status,200);assert.doesNotThrow(()=>validateClientView(view.data,c.compatibility()));
 const saved=await api('/save',h.token);assert.equal(saved.status,200);assert.equal(saved.data.ok,true);assert.equal(CampaignServer.fromSave(saved.data.save).hash(),c.hash());assert.equal(CampaignServer.playReplay(c.exportReplay(h.token).replay).hash(),c.hash());
});
test('zero-day producer and housing aliases are rejected at content acceptance, including real ZIP mods',()=>{
 for(const placeable of [false,true])assert.throws(()=>content(0,placeable),/building time/);
 const alias={...DEFAULT_CONTENT.buildings.housing,days:0};
 assert.throws(()=>resolveContent([{manifest:{id:'test.zero-housing',version:'1.0.0',dependencies:{}},content:{buildings:{courtyard:alias}}}]),/building time/);
 assert.equal(DEFAULT_CONTENT.buildings.farm.days,0);assert.equal(DEFAULT_CONTENT.buildings.forum.days,0);assert.equal(CONTENT_HASH,'98de2016a7f99e90');persistent(createWorld());
});
test('minimum-duration real ZIP producer retains valid city and regional lifecycle after commissioning/completion',()=>{
 const db=content(1),w=createWorld(240,{content:db});persistent(w);advance(w,30);const b=w.map.tiles.find(t=>t.building?.type==='boundary')?.building;assert.ok(b);assert.equal(b.required,6);persistent(w);advance(w,1);assert.equal(b.progress,100);persistent(w);
 const c=new CampaignServer({options:{content:db}}),h=c.join({...c.compatibility(),name:'Host'});c.join({...c.compatibility(),name:'Guest'});
 for(const days of [30,1]){assert.ok(c.advance(h.token,{days}).ok);assert.doesNotThrow(()=>validateClientView(c.view(h.token),c.compatibility()));assert.equal(CampaignServer.fromSave(c.save(h.token).save).hash(),c.hash());}
 assert.equal(CampaignServer.playReplay(c.exportReplay(h.token).replay).hash(),c.hash());
});
test('autonomous constructors fail closed before spending if content validation is bypassed',()=>{
 const w=createWorld(240,{content:content(1)});w.content=structuredClone(w.content);w.content.buildings.boundary.days=0;w.content.buildings.housing.days=0;
 const timber=w.timber,stone=w.stone;advance(w,30);assert.ok(!w.map.tiles.some(t=>t.building?.private));assert.equal(w.stats.privateMaterialSales,0);assert.equal(w.timber,timber);assert.equal(w.stone,stone);
 const p=createWorld();p.content=structuredClone(p.content);p.content.buildings.well.days=0;const h=stateHash(p);assert.equal(command(p,{type:'build',building:'well',tile:319}).ok,false);assert.equal(stateHash(p),h);
});
