import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,advance,stateHash,command,validateWorld,saveWorld,loadWorld,exportReplay,playReplay} from '../src/sim.js';
import {loadServerCampaign} from '../src/server.js';
import {CampaignServer} from '../src/network.js';
import {RemoteSession,validateClientView,networkPanel} from '../src/network-client.js';
import {exportWorld,loadWorldPackage} from '../src/portable.js';
import {createDraft,updateDraft} from '../src/world-editor.js';
import {newCampaignRuleOptions} from '../src/contracts.js';
import {provincialContent} from '../src/provincial-scenario.js';
const revision='contracts-v1';
const sicily=()=>({content:provincialContent(),scenario:'sicily-agyrium',rules:'living'});

test('browser new-campaign options default to the revision but preserve explicit released and Classic choices',()=>{
 const options=newCampaignRuleOptions();assert.equal(createWorld(73,options).options.contractRevision,revision);
 assert.deepEqual(newCampaignRuleOptions('classic'),{});
 assert.deepEqual(newCampaignRuleOptions('living','legacy-v1','legacy'),{rules:'living'});
 assert.deepEqual(newCampaignRuleOptions('living','mediterranean-v1',revision),{rules:'living',evidenceProfile:'mediterranean-v1',contractRevision:revision});
 assert.throws(()=>newCampaignRuleOptions('living','legacy-v1','contracts-v2'),/contract revision/i);
});

test('revision is opt-in, persisted and rejects unknown versions',()=>{
 const w=createWorld(73,{contractRevision:revision});
 assert.equal(w.options.contractRevision,revision);
 assert.equal(stateHash(loadWorld(saveWorld(w))),stateHash(w));
 assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
 for(const contractRevision of ['legacy','contracts-v2',null,0])assert.throws(()=>createWorld(73,{contractRevision}),/contract revision/i);
 const forged=createWorld(73);forged.options.contractRevision='contracts-v2';
 assert.throws(()=>validateWorld(forged),/contract revision/i);
});

test('new Sicily retains transport pressure without colonial petitions or expiry charges',()=>{
 const w=createWorld(73,{...sicily(),contractRevision:revision});
 advance(w,539);const before=loadWorld(saveWorld(w));
 advance(w,1);advance(before,1);
 assert.equal(stateHash(w),stateHash(before));
 assert.equal(w.decisions.some(d=>d.kind==='levy'),false);
 assert.equal(w.levyDue,0);assert.equal(w.authority.levy,false);
 assert.ok(w.routes.some(r=>r.closedUntil===630));
 assert.ok(w.events.some(e=>e.title==='Regional transport disruption'));
 const hash=stateHash(w);assert.equal(command(w,{type:'levy',accept:true}).ok,false);assert.equal(stateHash(w),hash);
 const saved=loadWorld(saveWorld(w));advance(w,45);advance(saved,45);
 assert.equal(w.day,585);assert.equal(stateHash(saved),stateHash(w));
 assert.equal(w.events.some(e=>e.title==='A costly exemption'),false);
 assert.equal(w.stats.levied,0);assert.equal(validateWorld(w),true);
 advance(w,1515);
 assert.equal(w.decisions.some(d=>d.kind==='levy'),false);assert.equal(w.levyDue,0);
 assert.equal(w.stats.levied,0);assert.equal(w.events.some(e=>e.title==='A costly exemption'),false);
 assert.equal(validateWorld(w),true);assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
});

test('new colony still answers recruitment, supplies finite grain and returns workers',()=>{
 const w=createWorld(73,{contractRevision:revision});advance(w,540);
 const d=w.decisions.find(d=>d.kind==='levy');assert.ok(d);
 const grain=w.grain;assert.equal(command(w,{type:'decide',id:d.id,choice:'accept'}).ok,true);
 assert.equal(w.grain,grain-200);assert.ok(w.activeLevy>0);
 const saved=loadWorld(saveWorld(w));advance(w,180);advance(saved,180);
 assert.equal(w.activeLevy,0);assert.equal(stateHash(w),stateHash(saved));
 assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
 const unattended=createWorld(73,{contractRevision:revision});advance(unattended,584);
 const resumed=loadWorld(saveWorld(unattended));advance(unattended,1);advance(resumed,1);
 assert.ok(unattended.events.some(e=>e.title==='A costly exemption'));
 assert.equal(stateHash(unattended),stateHash(resumed));
});

test('network explicitly refuses nonlegacy contracts without downgrading',async()=>{
 assert.throws(()=>new CampaignServer({options:{contractRevision:revision}}),/unsupported/i);
 await assert.rejects(()=>loadServerCampaign({seed:73,slots:2,contractRevision:revision}),/unsupported/i);
 const c=new CampaignServer(),compat=c.compatibility();
 assert.equal(Object.hasOwn(compat,'contractRevision'),false);
 assert.equal(c.join({...compat,contractRevision:revision,name:'Wrong'}).code,'INCOMPATIBLE');
 const h=c.join({...compat,name:'Host'});assert.equal(h.ok,true);
 assert.equal(c.reconnect(h.token,{...compat,contractRevision:revision}).code,'INCOMPATIBLE');
 const view=c.view(h.token);view.contractRevision=revision;
 assert.throws(()=>validateClientView(view,compat),/Invalid server view/);
 assert.throws(()=>new RemoteSession(createWorld(73,{contractRevision:revision})),/unsupported/i);
 const remote=new RemoteSession();remote.request=async()=>({ok:true,...compat,contractRevision:revision});
 await assert.rejects(()=>remote.handshake(),/unsupported|different/i);
});

test('network panel makes solo-only revision visible and prevents join',()=>{
 const previous=globalThis.location;globalThis.location={protocol:'http:'};
 try{
  const html=networkPanel({view:null,saved:()=>null},null,{world:createWorld(73,{contractRevision:revision})});
  assert.match(html,/cannot be shared/);assert.ok(html.includes(revision));
  assert.match(html,/data-action="network-connect" disabled/);
  assert.match(html,/Released contracts/);
 }finally{if(previous===undefined)delete globalThis.location;else globalThis.location=previous;}
});

test('portable authored worlds retain revision and restricted-office pressure policy',()=>{
 const w=createWorld(73,{...sicily(),contractRevision:revision});
 const restored=loadWorldPackage(exportWorld(w));assert.equal(restored.options.contractRevision,revision);
 advance(restored,585);assert.equal(stateHash(playReplay(exportReplay(restored))),stateHash(restored));
 const draft=updateDraft(createDraft(w),{settings:{name:'Sicilian delegate test'}});
 assert.equal(draft.preview.options.contractRevision,revision);
 advance(draft.preview,540);assert.equal(draft.preview.decisions.some(d=>d.kind==='levy'),false);
});

test('released absent-revision trajectories stay frozen',()=>{
 const cases=[ [{},['a7687d27d9afa6d7','ac990553e75c9699','c6e345051798d11b']], [{rules:'living'},['09f991a567f3de21','3e9ef836e4bfc098','117860d60652b616']], [sicily(),['6c8d800388c68fe7','481eb62ae90b272e','02ec2e64d475eaea']] ];
 for(const [options,hashes] of cases){const w=createWorld(73,options);assert.equal(Object.hasOwn(w.options,'contractRevision'),false);assert.equal(stateHash(w),hashes[0]);advance(w,540);assert.equal(stateHash(w),hashes[1]);advance(w,45);assert.equal(stateHash(w),hashes[2]);assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));}
});
