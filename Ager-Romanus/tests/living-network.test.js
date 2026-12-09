import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {CampaignServer} from '../src/network.js';
import {RemoteSession,validateClientView,networkPanel} from '../src/network-client.js';
import {createWorld} from '../src/sim.js';
import {parseServerArgs,loadServerCampaign,createCampaignHttpServer} from '../src/server.js';

test('operator selects Living explicitly, supports profiles and preserves classic defaults',async t=>{
 const c=await loadServerCampaign(parseServerArgs(['--rules','living']));
 assert.equal(c.compatibility().rules,'living');
 assert.deepEqual(new RemoteSession(createWorld(240,{rules:'living'})).compatibility,c.compatibility());
 const classic=await loadServerCampaign(parseServerArgs(['--rules','classic']));
 assert.equal(Object.hasOwn(classic.compatibility(),'rules'),false);
 assert.deepEqual(classic.compatibility(),(await loadServerCampaign(parseServerArgs([]))).compatibility());
 assert.throws(()=>parseServerArgs(['--rules','mixed']),/rules/);
 const dir=await mkdtemp(join(process.env.TMPDIR??tmpdir(),'ager-living-'));t.after(()=>rm(dir,{recursive:true,force:true}));
 const profile=join(dir,'profile.json');await writeFile(profile,JSON.stringify({mods:[],options:{rules:'living'}}));
 assert.equal((await loadServerCampaign(parseServerArgs(['--profile',profile]))).compatibility().rules,'living');
 assert.deepEqual((await loadServerCampaign(parseServerArgs(['--profile',profile,'--rules','classic']))).compatibility(),classic.compatibility());
 await assert.rejects(loadServerCampaign(parseServerArgs(['--load','unused','--rules','living'])),/embedded definitions/);
});

test('Living HTTP release gate: two administrators, escrow delivery, shared clock, cold save and reconnect/replay',async t=>{
 const campaign=new CampaignServer({options:{rules:'living'}}),classic=new CampaignServer();
 const server=createCampaignHttpServer({campaign});await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));
 const base=`http://127.0.0.1:${server.address().port}`;
 async function api(path,body,token){const response=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{'Content-Type':'application/json'}),...(token?{Authorization:`Bearer ${token}`}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});const data=await response.json();return {status:response.status,...data};}
 const hello=await api('/hello'),compat=campaign.compatibility();assert.equal(hello.rules,'living');
 const livingClient=new RemoteSession(createWorld(240,{rules:'living'}));livingClient.setURL(base);await livingClient.handshake();
 const classicClient=new RemoteSession(createWorld(240));classicClient.setURL(base);await assert.rejects(classicClient.handshake(),/different/);
 assert.equal((await api('/join',{...classic.compatibility(),name:'Wrong rules'})).code,'INCOMPATIBLE');
 assert.equal(classic.join({...compat,name:'Wrong rules'}).code,'INCOMPATIBLE');
 const host=await api('/join',{...compat,name:'Seller'}),guest=await api('/join',{...compat,name:'Buyer'});assert.equal(host.ok,true);assert.equal(guest.ok,true);
 const beforeH=await api('/state',undefined,host.token),beforeG=await api('/state',undefined,guest.token);
 assert.equal((await api('/clock',{paused:false,speed:4},guest.token)).status,403);
 assert.equal((await api('/advance',{days:1},guest.token)).status,403);
 const proposal=await api('/trade/propose',{buyer:guest.slot,commodity:'grain',quantity:100,unitPrice:100,transitDays:6,route:0,window:30,transport:'seller'},host.token);assert.equal(proposal.ok,true);
 assert.equal((await api('/state',undefined,host.token)).own.city.grain,beforeH.own.city.grain-100);
 assert.equal((await api('/trade/accept',{id:proposal.contract.id},guest.token)).ok,true);
 const transitSave=await api('/save',undefined,host.token);assert.equal(transitSave.ok,true);
 const transitRestored=CampaignServer.fromSave(transitSave.save);assert.equal(transitRestored.advance(host.token,{days:6}).ok,true);assert.equal(transitRestored.view(guest.token).region.contracts[0].status,'delivered');
 assert.equal((await api('/state',undefined,guest.token)).own.city.treasury,beforeG.own.city.treasury-100);
 assert.equal((await api('/clock',{paused:false,speed:4},host.token)).ok,true);
 assert.equal((await api('/clock',{paused:true,speed:4},host.token)).ok,true);
 assert.equal((await api('/advance',{days:6},host.token)).day,6);
 const delivered=await api('/state',undefined,guest.token);validateClientView(delivered,compat);
 assert.equal(delivered.region.contracts[0].status,'delivered');assert.equal(delivered.region.contracts[0].goodsEscrow,0);assert.equal(delivered.region.contracts[0].coinEscrow,0);
 assert.equal(delivered.own.city.grain,beforeG.own.city.grain+100);
 assert.equal((await api('/state',undefined,host.token)).own.city.treasury,beforeH.own.city.treasury+90);
 assert.equal((await api('/routine',{ration:true,conserve:true},guest.token)).ok,true);
 assert.equal((await api('/disconnect',{},guest.token)).ok,true);
 assert.equal((await api('/advance',{days:114},host.token)).day,120);
 const saved=await api('/save',undefined,host.token);assert.equal(saved.ok,true);
 const cold=spawnSync(process.execPath,['--input-type=module','-e',`import {CampaignServer} from './src/network.js';let s='';for await(const b of process.stdin)s+=b;const c=CampaignServer.fromSave(s);console.log(JSON.stringify({hash:c.hash(),compat:c.compatibility(),balanced:c.audit().balanced}));`],{cwd:new URL('../',import.meta.url),input:saved.save,encoding:'utf8',timeout:120000});assert.equal(cold.status,0,cold.stderr);assert.deepEqual(JSON.parse(cold.stdout),{hash:campaign.hash(),compat,balanced:true});
 assert.equal((await api('/advance',{days:1},host.token)).day,121);
 assert.equal((await api('/load',{save:saved.save},host.token)).day,120);
 assert.equal((await api('/reconnect',classic.compatibility(),guest.token)).code,'INCOMPATIBLE');
 const reconnected=await api('/reconnect',compat,guest.token);assert.equal(reconnected.ok,true);assert.equal(reconnected.own.city.options.rules,'living');assert.equal(reconnected.own.city.stats.harvestHistory[0].day,120);assert.equal(reconnected.own.city.conserve,true);
 const hostView=await api('/state',undefined,host.token);assert.equal(hostView.region.day,reconnected.region.day);assert.deepEqual(hostView.region.conditions,reconnected.region.conditions);assert.equal(hostView.region.paused,true);assert.equal(hostView.region.speed,4);
 const replay=await api('/replay',undefined,host.token);assert.equal(CampaignServer.playReplay(replay.replay).hash(),campaign.hash());assert.equal(campaign.audit().balanced,true);
});

test('Living server views cannot masquerade as classic and operator instructions select the active rules',()=>{
 const c=new CampaignServer({options:{rules:'living'}}),h=c.join({...c.compatibility(),name:'Host'}),view=c.view(h.token);
 assert.throws(()=>validateClientView(view,new CampaignServer().compatibility()),/Invalid server view/);
 const forged=structuredClone(view);delete forged.rules;
 assert.throws(()=>validateClientView(forged,new CampaignServer().compatibility()),/Invalid server view/);
 const previous=globalThis.location;globalThis.location={protocol:'http:'};
 try{const panel=networkPanel({view:null,saved:()=>null},null,{world:createWorld(240,{rules:'living'})});assert.match(panel,/--rules living/);}finally{if(previous===undefined)delete globalThis.location;else globalThis.location=previous;}
});
