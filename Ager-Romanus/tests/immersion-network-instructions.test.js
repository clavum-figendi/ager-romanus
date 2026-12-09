import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld} from '../src/sim.js';
import {networkPanel} from '../src/network-client.js';
import {bundledContent as immersiveContent} from '../src/bundled-content.js';
import {resolveContent} from '../src/content.js';
import {parseServerArgs,loadServerCampaign} from '../src/server.js';
const remote={view:null,saved:()=>null};
globalThis.location={protocol:'http:'};
const render=world=>networkPanel(remote,undefined,{world,immersive:world.contentHash===immersiveContent().hash});
const command=html=>html.match(/<code[^>]*>(node server\.mjs[^<]*)<\/code>/)?.[1];
test('immersive lobby command selects the actual campaign content on a real host',async()=>{
 const w=createWorld(240,{content:immersiveContent(),scenario:'harbor'}),html=render(w),cmd=command(html);assert.ok(cmd.includes('--immersive'));assert.ok(cmd.includes('--scenario harbor'));assert.doesNotMatch(html,/value="Valle del Sole"/);assert.match(html,/value="Ostia"/);assert.match(html,/<details><summary>Connection &amp; security details<\/summary>/);
 const c=await loadServerCampaign(parseServerArgs(cmd.split(/\s+/).slice(2)));assert.equal(c.compatibility().contentHash,w.contentHash);const joined=c.join({...c.compatibility(),name:'Ostia'});assert.equal(joined.ok,true);assert.equal(c.view(joined.token).own.city.map.width,64);
});
test('explicit evidence profiles offer honest guidance and disable join and reconnect without changing the campaign',()=>{
 for(const evidenceProfile of ['mediterranean-v1','legacy-v1']){
  const w=createWorld(240,{content:immersiveContent(),rules:'living',evidenceProfile}),before=structuredClone(w);
  const html=networkPanel({...remote,saved:()=>({})},undefined,{world:w,immersive:true});
  assert.equal(command(html),undefined);assert.match(html,/Network evidence profiles are unsupported/);assert.ok(html.includes(evidenceProfile));
  assert.match(html,/Released calendar/);assert.match(html,/new campaign/);assert.match(html,/not.*convert/i);
  assert.match(html,/data-action="network-connect" disabled/);assert.match(html,/data-action="network-reconnect" disabled/);assert.deepEqual(w,before);
 }
});
test('legacy imported content gets the original host setup rather than an immersive host',async()=>{
 const w=createWorld(240,{scenario:'wartime-218'}),html=render(w),cmd=command(html);assert.ok(cmd);assert.ok(!cmd.includes('--immersive'));assert.ok(cmd.includes('--scenario wartime-218'));const c=await loadServerCampaign(parseServerArgs(cmd.split(/\s+/).slice(2)));assert.equal(c.compatibility().contentHash,w.contentHash);assert.equal(c.view(c.join({...c.compatibility(),name:'Legacy'}).token).own.city.map.width,28);
});
test('custom packs require matching operator content and explain snapshot versus city saves',()=>{
 const content=resolveContent([{manifest:{id:'test.instructions',version:'1.0.0',dependencies:{}},content:{commodities:{clay:{name:'Clay',unit:'basket',initial:7}}}}]),w=createWorld(240,{content}),html=render(w);assert.equal(command(html),undefined,'Do not offer an incompatible ready-to-run builtin host');for(const value of ['--profile','--mod','--scenario','--load','city-only',w.contentHash])assert.ok(html.includes(value),value);assert.match(html,/same.*packs/i);assert.match(html,/--expanded for packs/i);
});
test('security and file protocol guidance remain available, without displaying session tokens',()=>{
 location.protocol='file:';try{const html=render(createWorld(240,{content:immersiveContent()}));for(const value of ['Do not expose','session storage','Tokens are never displayed or put in URLs','no account recovery','npm start','HTTP-served client'])assert.ok(html.includes(value),value);assert.match(html,/data-action="network-connect" disabled/);}finally{location.protocol='http:';}
});
