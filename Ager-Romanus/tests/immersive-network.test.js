import test from 'node:test';
import assert from 'node:assert/strict';
import {CampaignServer,NETWORK_COMPATIBILITY} from '../src/network.js';
import {validateClientView} from '../src/network-client.js';
import {immersiveContent} from '../src/immersive-campaign.js';
import {DEFAULT_CONTENT} from '../src/content.js';
import {spawnSync} from 'node:child_process';

test('expanded eight-city network stays within existing budgets and persists outer construction',()=>{
 const content=immersiveContent(DEFAULT_CONTENT),c=new CampaignServer({slots:8,options:{content,scenario:'harbor'}}),compat=c.compatibility();assert.notEqual(compat.contentHash,NETWORK_COMPATIBILITY.contentHash);
 assert.equal(c.join({...NETWORK_COMPATIBILITY,name:'Legacy'}).code,'INCOMPATIBLE');
 const h=c.join({...compat,name:'Host'}),g=c.join({...compat,name:'Guest'});assert.equal(h.ok,true);assert.equal(g.ok,true);
 assert.equal(c.command(h.token,{type:'build',building:'well',tile:4095}).ok,true);assert.equal(c.advance(h.token,{days:30}).ok,true);
 const view=c.view(h.token);assert.equal(validateClientView(view,compat),view);assert.equal(view.own.city.map.tiles[4095].building.progress,100);assert.equal(view.own.city.map.width,64);assert.equal(c.audit().balanced,true);
 const save=c.save(h.token).save;assert.ok(Buffer.byteLength(save)<8000000);const restored=CampaignServer.fromSave(save);assert.equal(restored.hash(),c.hash());assert.equal(restored.view(h.token).own.city.map.tiles[4095].building.progress,100);
 const replay=c.exportReplay(h.token).replay;assert.equal(CampaignServer.playReplay(replay).hash(),c.hash());
 const child=spawnSync(process.execPath,['--input-type=module','-e',`import {CampaignServer} from './src/network.js';let s='';for await(const b of process.stdin)s+=b;console.log(CampaignServer.fromSave(s).hash());`],{cwd:new URL('../',import.meta.url),input:save,encoding:'utf8',timeout:120000});assert.equal(child.status,0,child.stderr);assert.equal(child.stdout.trim(),c.hash());
 console.log('expanded network save bytes:',Buffer.byteLength(save));
});
