import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'..'),out=path.join(root,'artifacts/hinterland');await mkdir(out,{recursive:true});
const html=`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Isolated hinterland module proof — not main integration</title><script type="importmap">{"imports":{"fflate":"/vendor/fflate.js","three":"/vendor/three.module.js"}}</script><style>body{margin:0;background:#eee2bd;color:#293a2c;font:16px Georgia}main{display:grid;grid-template-columns:minmax(0,1fr) 340px;height:100vh}canvas{width:100%;height:100%;display:block}aside{padding:16px;overflow:auto;box-shadow:0 0 30px #263c3144}button{background:#f6eccf;border:1px solid #8b855e;border-radius:10px;color:inherit;cursor:pointer;padding:8px}button:disabled{opacity:.55;cursor:default}small{font:12px sans-serif}h3{margin:6px 0 14px}summary{padding:16px;cursor:pointer}@media(max-width:600px){main{display:block;height:auto}canvas{height:65vh}aside{min-height:35vh}aside>section>div{gap:8px}}</style><main><canvas aria-label="Local countryside"></canvas><aside></aside></main><script type="module">
import {createWorld,command,stateHash,saveWorld,loadWorld,exportReplay,playReplay} from '/src/sim.js';
import {immersiveContent} from '/src/immersive-campaign.js';
import {HinterlandView} from '/src/hinterland-view.js';
import {inspectorHTML,bindHinterlandInspector,hinterlandActions} from '/src/hinterland-ui.js';
const w=createWorld(240,{content:immersiveContent()}),dock=document.querySelector('aside');let selection={kind:'hamlet',id:'rural-0'},results=[];
// inspectorHTML escapes every world-authored label before HTML interpolation.
function render(){dock.innerHTML=inspectorHTML(w,selection);v.setWorld(w)}
function select(s){selection=s;render()}
const v=new HinterlandView(document.querySelector('canvas'),{onSelect:select,onCommand:c=>{results.push(command(w,c));render()}});
bindHinterlandInspector(dock,{getWorld:()=>w,getSelection:()=>selection,onSelect:select,onCommand:c=>{results.push(command(w,c));render()}});
window.addEventListener('resize',()=>v.resize());v.setWorld(w);v.resetCamera();render();
window.proof={w,v,select,results,actions:()=>hinterlandActions(w,selection),snapshot:()=>({hash:stateHash(w),grain:w.estates[3].grain,money:w.society.groups.find(g=>g.id==='g3').wealth,crop:w.logistics.crops[3].crop}),roundtrip:()=>stateHash(loadWorld(saveWorld(w)))===stateHash(w)&&stateHash(playReplay(exportReplay(w)))===stateHash(w)};
</script>`;
const server=createServer(async(req,res)=>{try{const url=new URL(req.url,'http://localhost');if(url.pathname==='/'){res.setHeader('content-type','text/html');res.end(html);return;}const target=path.resolve(root,'.'+url.pathname);if(!target.startsWith(root+path.sep))throw Error('scope');res.setHeader('content-type',target.endsWith('.js')?'text/javascript':target.endsWith('.json')?'application/json':'application/octet-stream');res.end(await readFile(target));}catch{res.writeHead(404).end();}});await new Promise(resolve=>server.listen(4186,'127.0.0.1',resolve));
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--disable-gpu','--disable-dev-shm-usage']});const page=await browser.newPage({viewport:{width:1440,height:980}});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:4186');await page.waitForFunction(()=>window.proof);
 await page.screenshot({path:path.join(out,'desktop-overview.png')});
 const p=await page.evaluate(()=>{proof.v.focusEntity({kind:'estate',id:3});return proof.v.screenForEntity({kind:'estate',id:3});});await page.mouse.click(p.x,p.y);
 const before=await page.evaluate(()=>proof.snapshot());const action=await page.evaluate(()=>proof.actions().find(a=>a.enabled&&a.command.type==='logistics.crop'));
 assert.ok(action);await page.locator(`[data-rural-action="${action.id}"]`).click();const after=await page.evaluate(()=>proof.snapshot());assert.equal(after.grain,before.grain-20);assert.equal(after.money,before.money-5);assert.equal(after.crop,action.command.crop);
 const lease=await page.evaluate(()=>proof.actions().find(a=>a.enabled&&a.command.type==='society.lease'));assert.ok(lease);await page.locator('aside details > summary').click();await page.locator(`[data-rural-action="${lease.id}"]`).click();assert.equal(await page.evaluate(()=>proof.w.society.tenures[3].tenant),lease.command.tenant);
 assert.equal(await page.evaluate(()=>proof.roundtrip()),true);await page.screenshot({path:path.join(out,'desktop-real-crop-and-lease.png')});
 const hamletPoint=await page.evaluate(()=>proof.v.screenForEntity({kind:'hamlet',id:'rural-0'}));await page.mouse.click(hamletPoint.x,hamletPoint.y);assert.ok(await page.locator('.rural-members [data-rural-estate]').count()===5);
 await page.locator('.rural-members [data-rural-estate="0"]').click();const purchase=await page.evaluate(()=>proof.actions().find(a=>a.enabled&&a.command.type==='society.landSale'));assert.ok(purchase);await page.locator(`[data-rural-action="${purchase.id}"]`).click();assert.equal(await page.evaluate(()=>proof.w.society.tenures[0].owner),'g3');assert.equal(await page.evaluate(()=>proof.roundtrip()),true);
 await page.setViewportSize({width:390,height:844});await page.evaluate(()=>{proof.v.resize();proof.v.resetCamera();proof.select({kind:'hamlet',id:'rural-0'})});await page.screenshot({path:path.join(out,'mobile-hamlet.png'),fullPage:true});
 const target=await page.evaluate(()=>{proof.v.focusEntity({kind:'estate',id:3});return proof.v.screenForEntity({kind:'estate',id:3});});await page.mouse.click(target.x,target.y);const mobileCrop=await page.evaluate(()=>proof.actions().find(a=>a.enabled&&a.command.type==='logistics.crop'));assert.ok(mobileCrop);await page.locator(`[data-rural-action="${mobileCrop.id}"]`).click();assert.equal(await page.evaluate(()=>proof.w.logistics.crops[3].crop),mobileCrop.command.crop);
 await page.locator('aside details > summary').click();
 const boxes=await page.locator('[data-rural-action]').evaluateAll(nodes=>nodes.map(n=>({width:n.getBoundingClientRect().width,height:n.getBoundingClientRect().height})));assert.ok(boxes.every(b=>b.width>=44&&b.height>=44));assert.equal(await page.evaluate(()=>proof.roundtrip()),true);assert.deepEqual(errors,[]);
 await page.screenshot({path:path.join(out,'mobile-real-action.png'),fullPage:true});
 const result={scope:'Isolated Canvas2D hinterland module, NOT integrated main',gpu:'--disable-gpu; no WebGL context',desktop:[1440,980],mobile:[390,844],commands:await page.evaluate(()=>proof.results),crop:{before,after},persistenceReplay:true,errors,actionTargetSizes:boxes};await writeFile(path.join(out,'browser-result.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
