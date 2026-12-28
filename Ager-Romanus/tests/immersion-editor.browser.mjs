// Isolated SVG authoring check: no main controller, Three.js or GPU scene.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const harness=`<!doctype html><html><head><style>body{margin:16px}#world-editor-map{display:block;width:640px;height:640px}</style><script type="importmap">{"imports":{"fflate":"/vendor/fflate.js","three":"/vendor/three.module.js"}}</script></head><body><main id="editor"></main><script type="module">
import {EditorController} from '/src/world-editor-ui.js';
import {createWorld,stateHash,validateWorld} from '/src/sim.js';
import {immersiveContent} from '/src/immersive-campaign.js';
import {loadWorldPackage} from '/src/portable.js';
const size=Number(new URL(location.href).searchParams.get('size')),world=createWorld(240,size===64?{content:immersiveContent()}:{}),original=stateHash(world),errors=[],exports=[],starts=[],root=document.querySelector('#editor');
// html() escapes authored labels; this fixture renders only its own controller output.
let ui;const render=()=>{root.innerHTML=ui.html();};
ui=new EditorController({getWorld:()=>world,refresh:render,notify:(...args)=>errors.push(args),download:(text,name)=>exports.push({text,name}),start:w=>starts.push(w)});render();
window.probe={ui,world,original,errors,exports,starts,render,stateHash,validateWorld,loadWorldPackage};
</script></body></html>`;
const server=createServer(async(req,res)=>{try{const path=new URL(req.url,'http://localhost').pathname;if(path==='/'){res.setHeader('content-type','text/html');res.end(harness);return;}const file=resolve(root,'.'+decodeURIComponent(path));if(!['/src/','/content/','/vendor/'].some(d=>file.startsWith(root+d))){res.writeHead(404).end();return;}res.setHeader('content-type',extname(file)==='.js'?'text/javascript':extname(file)==='.json'?'application/json':'text/plain');res.end(await readFile(file));}catch{res.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--disable-gpu']});
 const page=await browser.newPage({viewport:{width:1100,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const size of [64,28]){
  await page.goto(`http://127.0.0.1:${server.address().port}/?size=${size}`);await page.waitForFunction(()=>window.probe);
  const last=size*size-1,map=page.locator('#world-editor-map');assert.equal(await map.getAttribute('viewBox'),`0 0 ${size*20} ${size*20}`);assert.equal(await page.locator('[data-editor-tile]').count(),size*size);
  await page.locator('[data-editor-brush="terrain"]').selectOption('forest');await page.locator(`[data-editor-tile="${last}"]`).click();
  assert.equal(await page.evaluate(last=>probe.ui.draft.preview.map.tiles[last].terrain,last),'forest');
  await map.focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowDown');assert.equal(await page.evaluate(()=>probe.ui.selected),last);
  await page.keyboard.press('ArrowLeft');assert.equal(await page.evaluate(()=>probe.ui.selected),last-1);await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter');
  await page.locator('[data-editor-action="export"]').click();await page.locator('[data-editor-action="play"]').click();
  const result=await page.evaluate(last=>{const p=probe,restored=p.loadWorldPackage(p.exports[0].text);return {originalUnchanged:p.stateHash(p.world)===p.original,exportName:p.exports[0].name,exportTerrain:restored.map.tiles[last].terrain,playTerrain:p.starts[0].map.tiles[last].terrain,size:p.starts[0].map.width,valid:p.validateWorld(restored),errors:p.errors};},last);
  assert.deepEqual(result,{originalUnchanged:true,exportName:'Authored-world.rworld',exportTerrain:'forest',playTerrain:'forest',size,valid:true,errors:[]});
  console.log(`PASS ${size}×${size}: pointer paints parcel ${last}; keyboard respects outer bounds; export/play validate; running world unchanged.`);
 }
 assert.deepEqual(errors,[]);console.log('PASS no page errors; isolated editor only, no main controller or GPU renderer.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
