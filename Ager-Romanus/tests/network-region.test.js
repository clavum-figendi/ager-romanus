import test from 'node:test';
import assert from 'node:assert/strict';
import {CampaignServer,NETWORK_COMPATIBILITY} from '../src/network.js';
import {resolveContent} from '../src/content.js';
import {inflateRawSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
const pair=(config={})=>{const c=new CampaignServer(config),h=c.join({...c.compatibility(),name:'Host'}),g=c.join({...c.compatibility(),name:'Guest'});return {c,h,g};};
const state=(c,h)=>JSON.parse(c.save(h.token).save).state;
test('all administrations purchase from one finite physical neighbour pool, with one production cycle',()=>{
 const {c,h,g}=pair();const initial=state(c,h);assert.deepEqual(initial.administrations[0].city.neighbors,initial.administrations[1].city.neighbors);
 assert.equal(c.command(h.token,{type:'import',neighbor:0,quantity:100}).ok,true);
 const s=state(c,h);assert.equal(s.administrations[1].city.neighbors[0].grain,initial.sharedNeighbors[0].grain-100);
 c.advance(h.token,{days:360});assert.equal(c.audit().balanced,true);
 const end=state(c,h);assert.equal(end.administrations[1].city.stats.regionalProduced,0);assert.deepEqual(end.sharedNeighbors,end.administrations[1].city.neighbors);
});
test('active content handshake and generic commodity escrow survive regional replay and restore',async()=>{
 const pack=JSON.parse(await readFile(new URL('../content/examples/clayworks.json',import.meta.url),'utf8'));const db=resolveContent([pack]);
 const {c,h,g}=pair({options:{content:db,scenario:'clay-colony'}});assert.notEqual(c.compatibility().contentHash,NETWORK_COMPATIBILITY.contentHash);
 assert.equal(new CampaignServer({options:{content:db}}).join({...NETWORK_COMPATIBILITY,name:'Wrong'}).code,'INCOMPATIBLE');
 const before=c.view(h.token).own.city.inventory.clay;
 const p=c.propose(h.token,{buyer:1,commodity:'clay',quantity:3,unitPrice:100,transitDays:6,route:0,window:12,transport:'seller'});assert.equal(p.ok,true);assert.equal(c.view(h.token).own.city.inventory.clay,before-3);
 assert.equal(c.accept(g.token,{id:p.contract.id}).ok,true);assert.equal(c.view(h.token).own.city.treasury,3599,'seller pays the explicit freight quote');c.advance(h.token,{days:6});assert.equal(c.view(g.token).own.city.inventory.clay,before+3);
 const restored=CampaignServer.fromSave(c.save(h.token).save);assert.equal(restored.hash(),c.hash());
 const replay=c.exportReplay(h.token);assert.equal(replay.ok,true);assert.equal(replay.replay.includes(h.token),false);assert.equal(replay.replay.includes('tokenHash'),false);
 assert.equal(CampaignServer.playReplay(replay.replay).hash(),c.hash());
});
test('disconnected validated standing policies run once and reconnect never duplicates actions',()=>{
 const {c,h,g}=pair({slots:3});const third=c.join({...c.compatibility(),name:'Third'});
 assert.equal(c.routine(g.token,{ration:true,conserve:true}).ok,true);assert.equal(c.disconnect(g.token,{}).ok,true);assert.equal(c.disconnect(third.token,{}).ok,true);
 c.advance(h.token,{days:1});const w=c.view(g.token).own.city;assert.equal(w.ration,true);assert.equal(w.conserve,true);assert.equal(w.journal.length,2);assert.equal(c.view(h.token).own.city.journal.length,0);
 const hash=c.hash();assert.equal(c.reconnect(g.token,c.compatibility()).ok,true);assert.equal(c.view(g.token).own.city.journal.length,2);c.advance(h.token,{days:1});assert.equal(c.view(g.token).own.city.journal.length,2);assert.notEqual(c.hash(),hash);
 assert.equal(CampaignServer.playReplay(c.exportReplay(h.token).replay).hash(),c.hash());
});
test('seasonal road closure reroutes shipments across the common graph without duplication',()=>{
 const {c,h,g}=pair({slots:3});c.join({...c.compatibility(),name:'Third'});
 const offer=c.propose(h.token,{buyer:g.slot,quantity:50,unitPrice:100,transitDays:12,route:0});assert.equal(offer.ok,true);
 assert.equal(c.routePolicy(h.token,{route:0,closedUntil:20,seasonStart:0,seasonEnd:359}).ok,true);
 assert.equal(c.accept(g.token,{id:offer.contract.id}).ok,true);assert.deepEqual(c.view(h.token).region.contracts[0].path,[1,2]);
 c.advance(h.token,{days:12});assert.equal(c.view(h.token).region.contracts[0].status,'delivered');assert.equal(c.audit().balanced,true);
});
test('cargo waits at a closed intermediate junction and resumes after restoring a held snapshot',()=>{
 const {c,h,g}=pair({slots:3});c.join({...c.compatibility(),name:'Third'});c.routePolicy(h.token,{route:0,closedUntil:20,seasonStart:0,seasonEnd:359});
 const p=c.propose(h.token,{buyer:1,quantity:50,unitPrice:100,transitDays:12,route:0});c.accept(g.token,{id:p.contract.id});c.advance(h.token,{days:3});
 c.routePolicy(h.token,{route:2,closedUntil:20,seasonStart:0,seasonEnd:359});c.advance(h.token,{days:10});
 const held=c.view(g.token).region.contracts[0];assert.equal(held.node,2);assert.equal(held.legArrival,null);assert.equal(held.status,'transit');assert.equal(c.view(g.token).own.city.grain,4800);
 const restored=CampaignServer.fromSave(c.save(h.token).save);for(const server of [c,restored])server.advance(h.token,{days:13});assert.equal(restored.hash(),c.hash());assert.equal(c.view(g.token).region.contracts[0].status,'delivered');assert.equal(c.view(g.token).own.city.grain,4850);assert.equal(c.audit().balanced,true);
});
test('observed neighbour views hide true NPC finances and checkpoint replay exports contain no credentials',()=>{
 const {c,h,g}=pair();const raw=state(c,h),view=c.view(g.token);assert.notEqual(view.own.city.neighbors[0].grain,raw.sharedNeighbors[0].grain);assert.equal(view.own.city.neighbors[0].wealth,0);assert.ok(view.region.administrations.every(a=>!('city'in a)&&!('tokenHash'in a)));
 c.advance(h.token,{days:60});const e=JSON.parse(c.exportReplay(h.token).replay);assert.equal(e.checkpoints.length,2);
 for(const p of e.checkpoints){const text=inflateRawSync(Buffer.from(p.snapshot,'base64')).toString('utf8');assert.equal(text.includes('tokenHash'),false);assert.equal(text.includes(h.token),false);assert.equal(JSON.parse(text).day,p.day);}
 assert.equal(CampaignServer.playReplay(JSON.stringify(e)).hash(),c.hash());e.journal[2].data.days=2;assert.throws(()=>CampaignServer.playReplay(JSON.stringify(e)),/replay/);
 const envelope=JSON.parse(c.save(h.token).save);envelope.state.administrations[1].city.neighbors[0].grain++;envelope.checksum=createHash('sha256').update(JSON.stringify(envelope.state)).digest('hex');assert.throws(()=>CampaignServer.fromSave(JSON.stringify(envelope)),/aliases/);
});
test('seasonality fails acceptance atomically and explicit buyer freight consumes only buyer funds',()=>{
 const {c,h,g}=pair();c.routePolicy(h.token,{route:0,closedUntil:0,seasonStart:30,seasonEnd:330});
 const p=c.propose(h.token,{buyer:1,commodity:'timber',quantity:10,unitPrice:100,transitDays:6,route:0,window:90,transport:'buyer'});const before=c.hash();assert.equal(c.accept(g.token,{id:p.contract.id}).code,'ROUTE');assert.equal(c.hash(),before);
 c.advance(h.token,{days:30});const seller=c.view(h.token).own.city.treasury,buyer=c.view(g.token).own.city.treasury;assert.equal(c.accept(g.token,{id:p.contract.id}).ok,true);assert.equal(c.view(h.token).own.city.treasury,seller);assert.equal(c.view(g.token).own.city.treasury,buyer-11);assert.equal(c.audit().balanced,true);
});
test('large valid content is serialized once across eight administration slots',()=>{
 const assets=Object.fromEntries(Array.from({length:6},(_,i)=>['asset-'+i,{name:'Declarative fixture '+i,mediaType:'audio/wav',data:'AAAA'.repeat(100000),license:'CC0 test fixture'}]));
 const content=resolveContent([{manifest:{id:'test.large-network',version:'1.0.0',dependencies:{}},content:{assets}}]);const {c,h}=pair({slots:8,options:{content}});const save=c.save(h.token).save,e=JSON.parse(save);
 assert.ok(Buffer.byteLength(JSON.stringify(content))*8>16000000);assert.ok(Buffer.byteLength(save)<8000000);assert.equal(Object.keys(e.state.origin.content.assets).length,6);assert.ok(e.state.administrations.every(a=>!Object.hasOwn(a.city,'content')));assert.equal(CampaignServer.fromSave(save).hash(),c.hash());
});
test('exact snapshot memoization never trusts rehashed history and cold loads verify full replay',()=>{
 const {c,h}=pair();c.advance(h.token,{days:31});const save=c.save(h.token).save,e=JSON.parse(save);assert.equal(CampaignServer.fromSave(save).hash(),c.hash());
 e.state.journal[0].hash='0'.repeat(16);e.checksum=createHash('sha256').update(JSON.stringify(e.state)).digest('hex');const forged=JSON.stringify(e);assert.throws(()=>CampaignServer.fromSave(forged),/replay/);
 const script=`import {CampaignServer} from './src/network.js';let text='';for await(const chunk of process.stdin)text+=chunk;const {save,forged}=JSON.parse(text),c=CampaignServer.fromSave(save);let rejected=false;try{CampaignServer.fromSave(forged);}catch(e){rejected=/replay/.test(e.message);}console.log(JSON.stringify({hash:c.hash(),rejected}));`;
 const child=spawnSync(process.execPath,['--input-type=module','-e',script],{cwd:new URL('../',import.meta.url),input:JSON.stringify({save,forged}),encoding:'utf8',timeout:30000});assert.equal(child.status,0,child.stderr);assert.deepEqual(JSON.parse(child.stdout),{hash:c.hash(),rejected:true});
});
test('heartbeat expiry records detached presence once, while a live peer keeps its own control',t=>{
 let now=1000;t.mock.method(Date,'now',()=>now);const {c,h,g}=pair();now+=20000;assert.equal(c.heartbeat(h.token,{}).ok,true);now+=15000;c.tick();assert.equal(c.view(h.token).region.administrations[1].connected,false);assert.equal(c.view(h.token).region.administrations[0].connected,true);const count=JSON.parse(c.exportReplay(h.token).replay).journal.length;c.tick();assert.equal(JSON.parse(c.exportReplay(h.token).replay).journal.length,count);assert.equal(c.reconnect(g.token,c.compatibility()).ok,true);
});
