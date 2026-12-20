import {openOffline,fixtureNavigation} from './helpers/offline.mjs';
import {build} from 'esbuild';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
const root=path.resolve(import.meta.dirname,'..'),out=path.join(root,'artifacts/hinterland-rich');await mkdir(out,{recursive:true});
// Isolated offline bundle: no main.js, shared dist, server, music or WebGL.
const entry=`
import {createWorld,command,advance,stateHash,saveWorld,loadWorld,exportReplay,playReplay} from './src/sim.js';
import {provincialContent} from './src/provincial-scenario.js';
import {immersiveContent} from './src/immersive-campaign.js';
import {HinterlandView} from './src/hinterland-view.js';
import {hinterlandModel} from './src/hinterland-model.js';
import {inspectorHTML,bindHinterlandInspector,hinterlandActions} from './src/hinterland-ui.js';
let w,selection,v,results=[];const dock=document.querySelector('aside');
function render(){/* inspectorHTML escapes all world-authored text. */ dock.innerHTML=inspectorHTML(w,selection);v.selection=selection;v.setWorld(w)}
function select(s){selection=s;render()}
function dispatch(c){const before=stateHash(w),result=command(w,c);results.push({command:c,result,before,after:stateHash(w),day:w.day});render();return result}
v=new HinterlandView(document.querySelector('canvas'),{onSelect:select,onCommand:dispatch});
bindHinterlandInspector(dock,{getWorld:()=>w,getSelection:()=>selection,onSelect:select,onCommand:dispatch});
function start(scenario){w=createWorld(240,{scenario,rules:'living',evidenceProfile:'mediterranean-v1',contractRevision:'contracts-v1',content:immersiveContent(provincialContent())});results=[];selection={kind:'hamlet',id:'rural-0'};render();v.resize();v.resetCamera()}
window.addEventListener('resize',()=>v.resize());
window.proof={start,select,dispatch,step:n=>{advance(w,n);render()},get w(){return w},v,get results(){return results},actions:()=>hinterlandActions(w,selection),model:()=>hinterlandModel(w),roundtrip:()=>stateHash(loadWorld(saveWorld(w)))===stateHash(w)&&stateHash(playReplay(exportReplay(w)))===stateHash(w)};start('colony');`;
const bundle=await build({stdin:{contents:entry,resolveDir:root,sourcefile:'hinterland-isolated-entry.js'},bundle:true,format:'iife',target:'es2022',write:false,legalComments:'inline'});
const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Rural lives — isolated offline proof</title><script type="importmap">{"imports":{"fflate":"/vendor/fflate.js"}}</script><style>html,body{margin:0;background:#1b302b}main{display:grid;grid-template-columns:minmax(0,1fr) 370px;height:100vh}canvas{display:block;width:100%;height:100%}aside{overflow:auto;padding:12px;background:#1b302b}header{position:absolute;left:24px;top:20px;font:14px Georgia;color:#f5e6bd;background:#263d33df;padding:14px 18px;border-radius:12px;pointer-events:none}header b{display:block;font-size:23px;margin-bottom:4px}@media(max-width:600px){main{display:block;height:auto}canvas{height:60vh}aside{padding:8px}header{left:12px;top:12px;font-size:11px;padding:10px}header b{font-size:20px}}</style><header><b>Rural lives</b>Authored countryside · private reserves, real civic freight<br>Drag to explore · wheel to zoom · select a holding</header><main><canvas aria-label="Playable countryside"></canvas><aside></aside></main><script>${bundle.outputFiles[0].text.replaceAll('</script','<\\/script')}</script></html>`;
const dest=path.join(out,'isolated-offline.html');await writeFile(dest,html);
const browser=await chromium.launch({headless:true,args:['--disable-gpu','--disable-dev-shm-usage']});const receipts=[];
try{
 for(const scenario of ['colony','sicily-agyrium']){
  const context=await browser.newContext({viewport:{width:1440,height:980},offline:true}),page=await context.newPage(),errors=[],network=[];
  page.on('pageerror',e=>errors.push(e.message));const fixtureURL=pathToFileURL(dest).href;
  page.on('request',r=>{if(/^https?:/.test(r.url()) && !fixtureNavigation(r,fixtureURL))network.push(r.url())});
  await openOffline(page,fixtureURL);await page.waitForFunction(()=>window.proof);await page.evaluate(s=>proof.start(s),scenario);const initiallyBlocked=await page.evaluate(()=>proof.actions().filter(a=>a.picture==='crop').every(a=>!a.enabled));assert.equal(initiallyBlocked,true);await page.evaluate(()=>proof.step(211));await page.waitForFunction(()=>Object.values(proof.v.images).every(i=>i.complete&&i.naturalWidth));
  await page.screenshot({path:path.join(out,scenario+'-desktop-overview.png')});
  // Real canvas hit testing followed by UI controls; no renderer state writes.
  const point=await page.evaluate(()=>{proof.v.focusEntity({kind:'estate',id:3});return proof.v.screenForEntity({kind:'estate',id:3});});await page.mouse.click(point.x,point.y);
  const before=await page.evaluate(()=>({grain:proof.w.estates[3].grain,cash:proof.w.society.groups[3].wealth}));
  const crop=await page.evaluate(()=>proof.actions().find(a=>a.enabled&&a.command.type==='logistics.crop'));assert.ok(crop);
  if(!await page.locator(`[data-rural-action="${crop.id}"]`).isVisible())await page.locator('summary').click();
  await page.locator(`[data-rural-action="${crop.id}"]`).click();
  const after=await page.evaluate(()=>({grain:proof.w.estates[3].grain,cash:proof.w.society.groups[3].wealth,crop:proof.w.logistics.crops[3].crop}));
  assert.equal(after.grain,before.grain-20);assert.equal(after.cash,before.cash-5);assert.equal(after.crop,crop.command.crop);
  const lease=await page.evaluate(()=>proof.actions().find(a=>a.enabled&&a.command.type==='society.lease'));assert.ok(lease);await page.locator(`[data-rural-action="${lease.id}"]`).click();assert.equal(await page.evaluate(()=>proof.w.society.tenures[3].tenant),lease.command.tenant);
  await page.evaluate(()=>proof.step(30));assert.ok(await page.evaluate(()=>proof.w.society.ledger.rent)>0);
  await page.screenshot({path:path.join(out,scenario+'-estate-management.png')});
  await page.evaluate(()=>proof.select({kind:'estate',id:0}));const sale=await page.evaluate(()=>proof.actions().find(a=>a.enabled&&a.command.type==='society.landSale'));assert.ok(sale);await page.locator(`[data-rural-action="${sale.id}"]`).click();assert.equal(await page.evaluate(()=>proof.w.society.tenures[0].owner),'g3');
  // Real public extraction -> stock removal -> paid haul -> delivered goods.
  const setup=await page.evaluate(()=>{
   const w=proof.w,width=w.map.width,forum=w.map.tiles.find(t=>t.building?.type==='forum'),forester=w.map.tiles.filter(t=>t.owner==='public'&&t.terrain==='forest'&&!t.building&&w.map.tiles.some(n=>n.owner==='public'&&!n.building&&Math.abs(n.x-t.x)+Math.abs(n.y-t.y)===1&&n.terrain!=='water')).sort((a,b)=>(Math.abs(a.x-forum.x)+Math.abs(a.y-forum.y))-(Math.abs(b.x-forum.x)+Math.abs(b.y-forum.y)))[0];
   const result=proof.dispatch({type:'build',tile:forester.id,building:'forester'});return {tile:forester.id,result};
  });assert.equal(setup.result.ok,true);await page.evaluate(()=>proof.step(35));
  // Connect deposit to the forum with legal road construction on public land.
  const freight=await page.evaluate(()=>{
   const w=proof.w,stores=w.logistics.stores.filter(s=>s.goods.timber>0),store=stores[0];if(!store)return {error:'No extraction stock'};
   const target=w.map.tiles[store.tile],forum=w.map.tiles.find(t=>t.building?.type==='forum');
   // BFS public traversable parcels to any already connected forum road.
   const queue=[forum.id],prev=new Map([[forum.id,null]]);let end;
   for(let i=0;i<queue.length;i++){const t=w.map.tiles[queue[i]];if(Math.abs(t.x-target.x)+Math.abs(t.y-target.y)<=1){end=t.id;break}for(const n of w.map.tiles.filter(n=>Math.abs(n.x-t.x)+Math.abs(n.y-t.y)===1&&n.owner==='public'&&n.terrain!=='water'&&(!n.building||n.road||n.id===forum.id))){if(!prev.has(n.id)){prev.set(n.id,t.id);queue.push(n.id)}}}
   if(end===undefined)return {error:'No public road path'};let tile=end;while(tile!==null){const t=w.map.tiles[tile];if(!t.road&&!t.building){const r=proof.dispatch({type:'build',building:'road',tile});if(!r.ok)return {error:r.message}}tile=prev.get(tile)}
   proof.step(4);for(const h of proof.model().hamlets){proof.select({kind:'hamlet',id:h.id});const action=proof.actions().find(a=>a.enabled&&a.command.type==='logistics.haul'&&a.command.tile===store.tile);if(action)return {action,stock:store.goods.timber,cash:w.treasury,public:w.timber};}return {error:'No lawful haul'};
  });assert.ok(!freight.error,freight.error);const haul=freight.action;if(!await page.locator(`[data-rural-action="${haul.id}"]`).isVisible())await page.locator('summary').click();await page.locator(`[data-rural-action="${haul.id}"]`).click();
  const departed=await page.evaluate(tile=>({stock:proof.w.logistics.stores.find(s=>s.tile===tile).goods.timber,cash:proof.w.treasury,shipment:proof.w.logistics.shipments.at(-1)}),haul.command.tile);assert.equal(departed.stock,freight.stock-haul.command.quantity);assert.ok(departed.cash<freight.cash);assert.equal(departed.shipment.commodity,'timber');await page.evaluate(()=>proof.step(10));assert.equal(await page.evaluate(id=>proof.w.logistics.shipments.find(s=>s.id===id).status,departed.shipment.id),'arrived');
  assert.equal(await page.evaluate(()=>proof.roundtrip()),true);
  await page.setViewportSize({width:390,height:844});await page.evaluate(()=>{proof.v.resize();proof.v.resetCamera();proof.select({kind:'hamlet',id:'rural-0'})});await page.screenshot({path:path.join(out,scenario+'-mobile-comparison.png'),fullPage:true});
  await page.locator('[data-rural-estate="3"]').first().click();await page.evaluate(()=>proof.v.focusEntity({kind:'estate',id:3}));await page.locator('summary').click();await page.screenshot({path:path.join(out,scenario+'-mobile-zoomed.png'),fullPage:true});
  const boxes=await page.locator('[data-rural-action]:visible').evaluateAll(ns=>ns.map(n=>({width:n.getBoundingClientRect().width,height:n.getBoundingClientRect().height})));assert.ok(boxes.length>0);assert.ok(boxes.every(b=>b.width>=44&&b.height>=44));await page.evaluate(()=>proof.select({kind:'hamlet',id:'rural-0'}));await page.locator('[data-rural-estate="1"]').first().click();const mobileSale=await page.evaluate(()=>proof.actions().find(a=>a.enabled&&a.command.type==='society.landSale'));assert.ok(mobileSale);await page.locator(`[data-rural-action="${mobileSale.id}"]`).click();assert.equal(await page.evaluate(()=>proof.w.society.tenures[1].owner),'g3');assert.equal(await page.evaluate(()=>proof.roundtrip()),true);
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);receipts.push({scenario,scope:'Isolated offline bundled hinterland, not integrated main',offline:true,contractRevision:'contracts-v1',evidenceProfile:'mediterranean-v1',initiallyBlocked,mobileSale:mobileSale.command,network,errors,crop:{before,after},lease:lease.command,title:sale.command,extraction:setup,haul:{before:freight,departed,delivered:true},saveReplay:true,mobileTargets:boxes,commands:await page.evaluate(()=>proof.results)});await context.close();
 }
 await writeFile(path.join(out,'browser-result.json'),JSON.stringify(receipts,null,2));console.log(JSON.stringify(receipts.map(({commands,...r})=>({...r,commands:commands.length})),null,2));
}finally{await browser.close()}
