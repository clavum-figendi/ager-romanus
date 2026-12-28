// Focused real-browser art integration; no production authority shortcuts.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
const out=process.env.REFERENCE_ART_OUT||'artifacts/imported-art';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[],external=[],results={};
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}});page.setDefaultTimeout(60000);page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'||/GL_INVALID_(VALUE|OPERATION)|Shader Error/.test(m.text()))errors.push(m.text());});
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(['http:','https:'].includes(u.protocol)&&u.hostname!=='127.0.0.1'){external.push(u.href);return r.abort();}return r.continue();});
 await page.addInitScript(()=>localStorage.setItem('ager-romanus.settings.v1',JSON.stringify({graphicsQuality:'auto',audio:false,reducedMotion:true,guide:false})));
 await page.goto('http://127.0.0.1:4173');await page.locator('[data-action="new"]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();await page.waitForFunction(()=>__AGER__.graphics().artReady&&__AGER__.graphics().frames>=1);
 results.game=await page.evaluate(()=>({graphics:__AGER__.graphics(),map:__AGER__.snapshot().map.width,hash:__AGER__.hash()}));assert.equal(results.game.map,96);assert.equal(results.game.graphics.budget,'economy');assert.ok(Object.keys(results.game.graphics.artCounts).length>0);
 const playableWorld=await page.evaluate(()=>__AGER__.snapshot());
 await page.screenshot({path:out+'/desktop-64-play.png',timeout:60000});
 // A separate isolated renderer exercises true 28/custom compatibility and close
 // geometry framing, without modifying the live application or simulation.
 await page.route('**/reference-art-harness',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><script type="importmap">{"imports":{"fflate":"/vendor/fflate.js","three":"/vendor/three.module.js"}}</script><canvas style="width:1400px;height:950px"></canvas>'}));await page.goto('http://127.0.0.1:4173/reference-art-harness');
 results.close=await page.evaluate(async()=>{
  const {Renderer}=await import('/src/scene-renderer.js'),{createWorld}=await import('/src/sim.js');
  const r=window.artRenderer=new Renderer(document.querySelector('canvas'));r.setReducedMotion(true);r.setActivity({paused:true});const world=createWorld(240);r.setWorld(world);await r.artReady;
  const tile=world.map.tiles.find(t=>t.building?.type==='housing');r.focusTile(tile.id);r.span=4;r.updateCamera();while(!r.gpuReady())await new Promise(requestAnimationFrame);r.draw();r.webgl.getContext().finish();return {tile:tile.id,stats:r.diagnostics()};
 });await page.waitForFunction(()=>artRenderer.frames>0&&artRenderer.gpuReady());await page.screenshot({path:out+'/close-domestic.png',timeout:60000});
 results.lifecycle=await page.evaluate(async()=>{
  const r=artRenderer,{createWorld}=await import('/src/sim.js');const initial=r.rebuilds;const w=createWorld(240);r.setWorld(w);const same=r.rebuilds===initial;const context=r.getViewContext();context.center.x=999;const detached=r.getViewContext().center.x!==999;
  r.setCustomOverlay([{id:1,color:'#ffffff'}]);r.setPlanPreview([{id:2,valid:false},{id:3,valid:true}]);const independent=r.customOverlay[0].id===1&&r.planMesh.count===2;r.setPlanPreview(null);const cleared=!r.planMesh;
  const legacy={seed:1,day:0,map:{width:28,height:28,tiles:Array.from({length:784},(_,id)=>({id,x:id%28,y:Math.floor(id/28),terrain:'grass',owner:'public',building:id===406?{type:'mod-lathe',progress:100}:null}))},cohorts:[],herds:[]};r.setDefinitions({'mod-lathe':{visual:'workshop'}});r.setWorld(legacy);const customCount=r.diagnostics().artCounts.rome_workshop;r.span=5;r.target.set(14.5,0,14.5);r.updateCamera();window.legacyFixture=legacy;
  return {sameSignatureNoRebuild:same,detached,independent,cleared,legacy28:r.getViewContext().mapWidth,customCount};
 });for(const k of ['sameSignatureNoRebuild','detached','independent','cleared'])assert.equal(results.lifecycle[k],true,k);assert.equal(results.lifecycle.customCount,1);assert.equal(results.lifecycle.legacy28,28);
 await page.waitForFunction(()=>artRenderer.gpuReady());await page.screenshot({path:out+'/custom-workshop-28.png',timeout:60000});
 results.texturePixels=await page.evaluate(async()=>{const r=artRenderer,gl=r.webgl.getContext(),pixels=new Uint8Array(r.canvas.width*r.canvas.height*4);while(!r.gpuReady())await new Promise(requestAnimationFrame);r.draw();gl.readPixels(0,0,r.canvas.width,r.canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);let terracotta=0;for(let i=0;i<pixels.length;i+=4)if(pixels[i]>pixels[i+1]*1.3&&pixels[i]>pixels[i+2]*1.3&&pixels[i]>80)terracotta++;return {terracotta,atlasSize:[r.art.maps.atlas.image.width,r.art.maps.atlas.image.height]};});assert.ok(results.texturePixels.terracotta>20,'real imported workshop roofs must be textured, not warm fallback placeholders');
 results.performance=await page.evaluate(async world=>{const r=artRenderer;r.setDefinitions(null);r.setWorld(world);r.resetCamera();const samples=[];for(let i=0;i<5;i++){while(!r.gpuReady())await new Promise(requestAnimationFrame);const at=performance.now();r.draw();const gl=r.webgl.getContext();gl.readPixels(1,1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));samples.push(performance.now()-at);await new Promise(requestAnimationFrame);}return {synchronizedFrameMs:samples,stats:r.diagnostics()};},playableWorld);console.log('GPU sync samples',JSON.stringify(results.performance));await writeFile(out+'/performance-last.json',JSON.stringify(results.performance,null,2));// All four house designs stand in the town, each with its own calls.
// The first two pictures draw everything; after that only what moves is drawn anew.
assert.ok(results.performance.stats.drawCalls<200);assert.ok(results.performance.stats.triangles<260000);assert.ok(Math.max(...results.performance.synchronizedFrameMs.slice(2))<1000);
 results.disposal=await page.evaluate(()=>{const r=artRenderer;r.destroy({loseContext:true});return r.art.diagnostics();});assert.equal(results.disposal.disposed,true);
 results.canvas=await page.evaluate(async()=>{const {Renderer}=await import('/src/scene-renderer.js');const old=document.querySelector('canvas'),c=old.cloneNode(false);old.replaceWith(c);const r=new Renderer(c,{graphics:'canvas'});r.setReducedMotion(true);r.setDefinitions({'mod-lathe':{visual:'workshop'}});r.setWorld(legacyFixture);r.setPlanPreview([{id:406,valid:true}]);window.canvasArtFallback=r;return {mode:r.mode,context:r.getViewContext(),cells:r.planPreview.length};});assert.equal(results.canvas.mode,'canvas');assert.equal(results.canvas.cells,1);await page.screenshot({path:out+'/canvas-custom-28.png'});await page.evaluate(()=>canvasArtFallback.destroy());
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);results.errors=errors;results.external=external;
 await writeFile(out+'/browser.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results,null,2));
}finally{await browser.close();}
