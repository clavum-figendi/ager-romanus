import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createWorld,advance,command,validateWorld,stateHash,saveWorld,loadWorld,exportReplay,playReplay} from '../src/sim.js';
import {resolveContent} from '../src/content.js';
import {exportWorld,loadWorldPackage} from '../src/portable.js';
import {createDraft,updateDraft} from '../src/world-editor.js';
import {CampaignServer} from '../src/network.js';
import {RemoteSession,validateClientView} from '../src/network-client.js';
import {createCampaignHttpServer,parseServerArgs,loadServerCampaign} from '../src/server.js';
const options={rules:'living',evidenceProfile:'mediterranean-v1',historyMode:'chronology',scenario:'wartime-218'};
const same=w=>{const loaded=loadWorld(saveWorld(w)),replayed=playReplay(exportReplay(w));assert.equal(stateHash(loaded),stateHash(w));assert.equal(stateHash(replayed),stateHash(w));advance(loaded,7);advance(replayed,7);assert.equal(stateHash(loaded),stateHash(replayed));};

test('public campaign construction validates optional identity without promoting old worlds',()=>{
 for(const evidenceProfile of [null,'future-v1'])assert.throws(()=>createWorld(77,{rules:'living',evidenceProfile}),/evidence profile/i);
 assert.throws(()=>createWorld(77,{evidenceProfile:'mediterranean-v1'}),/requires living/);
 for(const rules of [undefined,'living']){const w=createWorld(77,{...(rules?{rules}:{}),evidenceProfile:'legacy-v1'});same(w);assert.equal(w.options.evidenceProfile,'legacy-v1');}
 const old=createWorld(77);assert.equal(Object.hasOwn(loadWorld(saveWorld(old)).options,'evidenceProfile'),false);
});

test('real campaign crop commands pulse barley before aggregate harvest and grapes after it',()=>{
 const content=resolveContent([{manifest:{id:'test.evidence-crops',version:'1.0.0',dependencies:{}},content:{commodities:{wine:{name:'Wine',unit:'unit',initial:0}},crops:{grapes:{name:'Grapes',commodity:'wine',yield:40,harvestDay:300}}}}]);
 const w=createWorld(77,{...options,content});
 assert.equal(command(w,{type:'logistics.crop',estate:3,crop:'barley'}).ok,true);
 assert.equal(command(w,{type:'logistics.crop',estate:7,crop:'grapes'}).ok,true);
 validateWorld(w);same(w);advance(w,99);assert.equal(w.logistics.crops[3].lastHarvest,0);
 advance(w,1);assert.equal(w.logistics.crops[3].lastHarvest,100);assert.equal(w.logistics.crops[7].lastHarvest,0);same(w);
 advance(w,20);assert.ok(w.stats.lastHarvest>0);assert.equal(w.queue.find(e=>e.type==='harvest').day,480);assert.equal(w.logistics.crops[7].lastHarvest,0);
 advance(w,94);assert.equal(w.stats.commodityProduced.wine??0,0);
 advance(w,1);assert.equal(w.logistics.crops[7].lastHarvest,215);assert.ok(w.stats.commodityProduced.wine>0);same(w);
 const portable=loadWorldPackage(exportWorld(w));assert.equal(portable.options.evidenceProfile,options.evidenceProfile);same(portable);
});

test('chronicle provenance persists and stripped or forged rehashed reports are rejected',()=>{
 for(const historyMode of ['chronology','grounded','counterfactual']){
  const w=createWorld(77,{...options,historyMode});advance(w,120);same(w);
  const event=w.events.find(e=>e.provenance?.eventId==='punic-war');
  if(historyMode==='counterfactual'){assert.equal(event,undefined);continue;}
  assert.equal(event.provenance.reportedDay,event.day);assert.equal(w.living.war,'Second Punic War');
  for(const mutate of [e=>delete e.provenance,e=>e.provenance.claimId='forged',e=>e.provenance.extra=true,e=>e.day++,e=>e.provenance=null]){
   const bad=structuredClone(w);mutate(bad.events.find(e=>e.id===event.id));assert.throws(()=>validateWorld(bad));
   assert.throws(()=>loadWorld(JSON.stringify({format:'ager-romanus-save',version:w.version,checksum:stateHash(bad),state:bad})));
  }
 }
});

test('editor and authored origin retain evidence identity through edits, saves and replay',()=>{
 const w=createWorld(77,options),draft=createDraft(w),edited=updateDraft(draft,{settings:{treasury:4000}});
 assert.equal(edited.preview.options.evidenceProfile,options.evidenceProfile);assert.equal(edited.preview.options.rules,'living');
 const authored=loadWorldPackage(exportWorld(edited.preview));advance(authored,120);same(authored);
});

test('network rejects explicit evidence identities at operator, client, replay and cold-save boundaries',async()=>{
 for(const evidenceProfile of ['legacy-v1','mediterranean-v1']){
  assert.throws(()=>new CampaignServer({options:{rules:'living',evidenceProfile}}),/unsupported/i);
  assert.throws(()=>new RemoteSession(createWorld(77,{rules:'living',evidenceProfile})),/unsupported/i);
 }
 assert.throws(()=>parseServerArgs(['--evidence-profile','mediterranean-v1']),/unsupported/i);
 const dir=await mkdtemp(join(process.env.TMPDIR??tmpdir(),'evidence-core-'));
 try{
  const profile=join(dir,'profile.json');await writeFile(profile,JSON.stringify({mods:[],options}));
  await assert.rejects(loadServerCampaign({...parseServerArgs([]),profile}),/unsupported/i);
  const c=new CampaignServer({options:{rules:'living'}}),h=c.join({...c.compatibility(),name:'Host'});c.join({...c.compatibility(),name:'Guest'});
  const save=c.save(h.token).save,file=join(dir,'region.json');await writeFile(file,save);
  const cold=spawnSync(process.execPath,['--input-type=module','-e',"import {loadServerCampaign,parseServerArgs} from './src/server.js';const c=await loadServerCampaign(parseServerArgs(['--load',process.argv[1]]));console.log(c.hash());",file],{encoding:'utf8'});
  assert.equal(cold.status,0,cold.stderr);assert.equal(cold.stdout.trim(),c.hash());
  const bad=JSON.parse(save);bad.state.origin.options.evidenceProfile='mediterranean-v1';for(const a of bad.state.administrations)a.city.options.evidenceProfile='mediterranean-v1';
  bad.checksum=createHash('sha256').update(JSON.stringify(bad.state)).digest('hex');await writeFile(file,JSON.stringify(bad));
  await assert.rejects(loadServerCampaign({...parseServerArgs([]),load:file}),/unsupported/i);
  const replay=JSON.parse(c.exportReplay(h.token).replay);replay.origin.options.evidenceProfile='mediterranean-v1';assert.throws(()=>CampaignServer.playReplay(JSON.stringify(replay)),/unsupported/i);
  const view=c.view(h.token);view.own.city.options.evidenceProfile='legacy-v1';assert.throws(()=>validateClientView(view));
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('remote reconnect refuses saved unsupported identities and advertised profiles',async()=>{
 const remote=new RemoteSession();remote.saved=()=>({url:'http://127.0.0.1:4174',token:'a'.repeat(64),compatibility:{evidenceProfile:'mediterranean-v1'}});
 await assert.rejects(remote.reconnect(),/unsupported/i);
 remote.request=async()=>({ok:true,...remote.compatibility,evidenceProfile:'mediterranean-v1'});
 await assert.rejects(remote.handshake(),/unsupported/i);
});

test('actual HTTP join and reconnect reject evidence profile fields without allocating slots',async()=>{
 const campaign=new CampaignServer({options:{rules:'living'}}),server=createCampaignHttpServer({campaign});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url=`http://127.0.0.1:${server.address().port}`;
 const post=async(path,body,token)=>{const response=await fetch(url+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},body:JSON.stringify(body)});return response.json();};
 try{
  const bad=await post('/join',{...campaign.compatibility(),name:'Rejected',evidenceProfile:'mediterranean-v1'});assert.equal(bad.ok,false);
  const host=await post('/join',{...campaign.compatibility(),name:'Host'});assert.equal(host.slot,0);
  const reconnect=await post('/reconnect',{...campaign.compatibility(),evidenceProfile:'mediterranean-v1'},host.token);assert.equal(reconnect.ok,false);
  const good=await post('/reconnect',campaign.compatibility(),host.token);assert.equal(good.ok,true);validateClientView(good);
 }finally{await new Promise(resolve=>server.close(resolve));}
});
