import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {CampaignServer} from '../src/network.js';
import {createCampaignHttpServer} from '../src/server.js';
import {readContentPack} from '../src/packs.js';
import {resolveContent} from '../src/content.js';
import {browserCampaignContent} from './browser-multiplayer-fixture.mjs';
const content=browserCampaignContent(resolveContent([readContentPack(new Uint8Array(await readFile(new URL('../content/examples/clayworks.rmod',import.meta.url))))]));
const campaign=new CampaignServer({options:{content,scenario:'clay-colony'}});
const server=createCampaignHttpServer({campaign,allowedOrigins:['http://127.0.0.1:4173']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch();
try{
 const contexts=await Promise.all([browser.newContext(),browser.newContext(),browser.newContext()]);const pages=await Promise.all(contexts.map(c=>c.newPage()));
 const url=`http://127.0.0.1:${server.address().port}`;
 for(const page of pages)await page.goto('http://127.0.0.1:4173');
 const wrong=await pages[2].evaluate(async url=>{const {RemoteSession}=await import('/src/network-client.js');try{await new RemoteSession().join(url,'Wrong');return false;}catch(e){return /different/.test(e.message);}},url);assert.equal(wrong,true);
 async function prepare(page){await page.evaluate(async()=>{
  const [{RemoteSession},{createWorld},{resolveContent},{readContentPack},{immersiveContent},{provincialContent},{frontierContent},{expandedContent}]=await Promise.all([import('/src/network-client.js'),import('/src/sim.js'),import('/src/content.js'),import('/src/packs.js'),import('/src/immersive-campaign.js'),import('/src/provincial-scenario.js'),import('/src/frontier-cities.js'),import('/src/expansion.js')]);
  const bytes=new Uint8Array(await(await fetch('/content/examples/clayworks.rmod')).arrayBuffer());const content=expandedContent(frontierContent(provincialContent(immersiveContent(resolveContent([readContentPack(bytes)])))));window.regionalRemote=new RemoteSession();window.regionalRemote.setCompatibilityFromWorld(createWorld(240,{scenario:'clay-colony',content}));
 });}
 for(const page of pages.slice(0,2))await prepare(page);
 for(const [i,page]of pages.slice(0,2).entries())await page.evaluate(async({url,i})=>{await regionalRemote.join(url,'Mod administrator '+i);},{url,i});
 const offer=await pages[0].evaluate(async()=>regionalRemote.propose({buyer:1,commodity:'clay',quantity:3,unitPrice:100,transitDays:6,route:0,window:12,transport:'seller'}));assert.equal(offer.ok,true);
 await pages[1].evaluate(async id=>regionalRemote.accept(id),offer.contract.id);await pages[0].evaluate(async()=>regionalRemote.request('/advance',{days:6}));
 const views=await Promise.all(pages.slice(0,2).map(p=>p.evaluate(async()=>{const v=await regionalRemote.refresh();return {clay:v.own.city.inventory.clay,day:v.region.day,status:v.region.contracts[0].status,hash:v.contentHash};})));
 assert.deepEqual(views.map(v=>v.clay),[5,11]);assert.ok(views.every(v=>v.day===6&&v.status==='delivered'&&v.hash===content.hash));
 await pages[1].evaluate(async()=>regionalRemote.disconnect());await pages[0].evaluate(async()=>regionalRemote.refresh());await pages[1].reload();await prepare(pages[1]);
 const reconnected=await pages[1].evaluate(async()=>{const v=await regionalRemote.reconnect();return {slot:v.own.slot,clay:v.own.city.inventory.clay};});assert.deepEqual(reconnected,{slot:1,clay:11});assert.equal(campaign.audit().balanced,true);
 console.log('Mod multiplayer browser PASS: local ZIP content identity, mismatched default refusal, actual custom commodity escrow/freight/delivery, disconnect/reload/reconnect.');
}finally{await browser.close();await new Promise(r=>server.close(r));}
