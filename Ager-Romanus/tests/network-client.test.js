import test from 'node:test';import assert from 'node:assert/strict';import{createWorld}from'../src/sim.js';import * as m from '../src/network-client.js';
import {resolveContent} from '../src/content.js';
import {CampaignServer} from '../src/network.js';
test('own standing routine is validated, private, detached from views, and restored on reconnect',()=>{
 const c=new CampaignServer(),h=c.join({...c.compatibility(),name:'Host'}),g=c.join({...c.compatibility(),name:'Guest'});assert.equal(c.routine(g.token,{ration:true,conserve:true}).ok,true);
 let view=c.view(g.token);assert.deepEqual(view.own.routine,{ration:true,conserve:true});assert.deepEqual(c.view(h.token).own.routine,{ration:false,conserve:false});assert.ok(view.region.administrations.every(a=>!Object.hasOwn(a,'routine')));assert.equal(m.validateClientView(view),view);
 const panel=m.networkPanel({view});assert.match(panel,/id="routine-ration"/);assert.match(panel,/value="true" selected>Open ration/);assert.match(panel,/data-action="network-routine"/);assert.doesNotMatch(panel,/data-action="network-route-policy"/);assert.match(m.networkPanel({view:c.view(h.token)}),/data-action="network-route-policy"/);assert.match(m.networkPanel({view:c.view(h.token)}),/data-action="network-replay"/);
 view.own.routine.ration=false;assert.equal(c.view(g.token).own.routine.ration,true);const restored=CampaignServer.fromSave(c.save(h.token).save);view=restored.reconnect(g.token,c.compatibility());assert.deepEqual(view.own.routine,{ration:true,conserve:true});
 for(const routine of [undefined,null,[],{ration:true},{ration:'true',conserve:false},{ration:true,conserve:false,foreign:true},JSON.parse('{"ration":true,"conserve":false,"__proto__":{}}')])assert.throws(()=>m.validateClientView({...view,own:{...view.own,routine}}),/Invalid server view/);
});
test('remote session uses the selected world database rather than echoing the remote hello',async()=>{
 const db=resolveContent([{manifest:{id:'test.network',version:'1.0.0',dependencies:{}},content:{commodities:{clay:{name:'Clay',unit:'basket',initial:7}}}}]);
 const w=createWorld(240,{content:db}),r=new m.RemoteSession();r.setCompatibilityFromWorld(w);let sent;
 r.request=async(path,body)=>{sent=body;return {ok:true,protocol:1,version:w.version,contentHash:db.hash};};await r.handshake();assert.equal(r.compatibility.contentHash,db.hash);
 r.request=async()=>({ok:true,protocol:1,version:w.version,contentHash:'wrong'});await assert.rejects(r.handshake(),/different/);
});

test('remote client validates all rendered numeric region fields before accepting a view',()=>{
 assert.equal(typeof m.validateClientView,'function');
 const view={own:{slot:0,host:true,city:createWorld(),routine:{ration:false,conserve:false}},region:{day:0,paused:true,speed:1,host:0,administrations:[{id:0,name:'A',occupied:true},{id:1,name:'B',occupied:true}],routes:[{id:0,endpoints:[0,1]}],contracts:[]}};
 assert.equal(m.validateClientView(view),view);
 view.region.administrations[0].id='\"><img src=x onerror=alert(1)>';
 assert.throws(()=>m.validateClientView(view),/Invalid/);
});

test('wire numbers are checked before narrowing and optional fields reject null',()=>{
 const region={day:0,paused:true,speed:1,host:0,administrations:[{id:0,name:'A',occupied:true},{id:1,name:'B',occupied:true}],routes:[{id:0,endpoints:[0,1]}],contracts:[{id:'contract-1',status:'proposed',seller:0,buyer:1,quantity:10,cost:1,transitDays:1,arrival:null}]};
 const view={own:{slot:0,host:true,city:createWorld(),routine:{ration:false,conserve:false}},region};
 assert.equal(m.validateClientView(view),view);
 for(const n of [null,false,'1',NaN,Infinity,-1,0.5,2**32]){
   for(const [record,key] of [[region.routes[0],'travelDays'],[region.contracts[0],'coinEscrow']]){
     record[key]=n;
     assert.throws(()=>m.validateClientView(view),/Invalid/);
     delete record[key];
   }
 }
});
