// Run source server on :4173, then node tests/scene-renderer.browser.mjs.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[];const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});
const settled=async()=>{try{await page.evaluate(()=>renderer.artReady);await page.waitForFunction(()=>!renderer.dirty&&renderer.gpuReady(),null,{timeout:90000});}catch(error){console.error('Unsettled GPU',await page.evaluate(()=>({dirty:renderer.dirty,raf:renderer.raf,stats:renderer.diagnostics(),fence:renderer.gpuFence?renderer.webgl.getContext().clientWaitSync(renderer.gpuFence,0,0):null})));throw error;}};
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
await mkdir('artifacts',{recursive:true});
try{
 await page.route('**/scene-harness',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>3D renderer harness</title>'}));
 await page.route('**/favicon.ico',route=>route.fulfill({status:204,body:''}));
 await page.goto(new URL('/scene-harness',process.env.GAME_URL || 'http://127.0.0.1:4173').href);
 page.setDefaultTimeout(20000);
 await page.setContent('<html><head><script type="importmap">{"imports":{"fflate":"/vendor/fflate.js","three":"/vendor/three.module.js"}}</script></head><body style="margin:0;background:#b9c8bf"><canvas id="world" tabindex="0" style="position:absolute;left:32px;top:24px;width:1376px;height:952px;display:block"></canvas></body></html>');
 const initial=await page.evaluate(async()=>{
  const {Renderer}=await import('/src/scene-renderer.js');const {createWorld,getBuildings,command}=await import('/src/sim.js');
  const world=createWorld(240);const before=JSON.stringify(world);window.world=world;window.original=before;window.selects=[];
  window.renderer=new Renderer(document.querySelector('canvas'),{onSelect:id=>{selects.push(id);window.lastCommand=command(world,{type:'build',building:'well',tile:id});}});
  const defs=getBuildings(world), pending=renderer.stage(world,defs);
  const deduplicated=pending===renderer.stage(world,defs);
  await pending;
  const town=renderer.staging,detached=!renderer.world&&!renderer.landscape;
  renderer.setDefinitions(defs);renderer.setWorld(world);renderer.setReducedMotion(true);
  const adopted=!renderer.staging&&renderer.landscape===town.landscape&&renderer.activity===town.activity;
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const point=renderer.screenForTile(11*world.map.width+11);
  return {point,mode:renderer.mode,deduplicated,detached,adopted,immutable:before===JSON.stringify(world),stats:renderer.diagnostics()};
 });
 assert.ok(initial.deduplicated&&initial.detached&&initial.adopted,'preparation stays detached until the same town is adopted');
 assert.equal(initial.mode,'webgl');assert.equal(initial.immutable,true);
 await settled();
 initial.stats=await page.evaluate(()=>renderer.diagnostics());
 assert.ok(initial.stats.frames>0 && initial.stats.drawCalls>0 && initial.stats.drawCalls<160);
 await page.screenshot({path:'artifacts/scene-city-overview.png'});
 const cancelled=await page.evaluate(async()=>{
  const {createWorld,getBuildings}=await import('/src/sim.js');
  const active=renderer.landscape,art=renderer.art,next=createWorld(241);
  await renderer.stage(next,getBuildings(next));
  const pending=renderer.staging.art;
  renderer.cancelStage();
  return !renderer.staging&&renderer.world===world&&renderer.landscape===active&&renderer.art===art&&!art.diagnostics().disposed&&pending.diagnostics().disposed;
 });
 assert.ok(cancelled,'discarding a new start leaves the current town and its pictures intact');
 const box=await page.locator('canvas').boundingBox();await page.mouse.click(box.x+initial.point.x,box.y+initial.point.y);
 assert.deepEqual(await page.evaluate(()=>({tile:selects.at(-1),ok:lastCommand.ok})),{tile:11*28+11,ok:true});
 const check=await page.evaluate(async()=>{
  renderer.setWorld(world);const rebuild=renderer.diagnostics().rebuilds;for(let i=0;i<20;i++){world.day++;renderer.setWorld(world);}const cached=renderer.diagnostics().rebuilds===rebuild;
  world.map.tiles[12*world.map.width+12].building={type:'modWell',progress:100,level:1};renderer.setDefinitions({...renderer.definitions,modWell:{visual:'well',role:'well'}});renderer.setWorld(world);
  renderer.setOverlay('access');renderer.setCustomOverlay([{id:12*world.map.width+12,color:'#ffdd33'}]);renderer.setSelected(12*world.map.width+12);renderer.setTool('granary');renderer.feedback({type:'build',tile:12*world.map.width+12,ok:true});
  renderer.zoomBy(2.5);renderer.setReducedMotion(false);renderer.setActivity({paused:false,speed:2});
  await new Promise(r=>setTimeout(r,180));const moving=renderer.diagnostics().animationTime;renderer.setActivity({paused:true,speed:1});await new Promise(r=>setTimeout(r,120));const frozen=renderer.diagnostics().animationTime===moving;
  return {cached,frozen,custom:renderer.diagnostics().visualCounts.well};
 });assert.equal(check.cached,true);assert.equal(check.frozen,true);assert.ok(check.custom>=2);
 await page.evaluate(()=>{renderer.setOverlay('none');renderer.setCustomOverlay(null);renderer.setTool(null);renderer.setSelected(null);});
 await settled();await page.screenshot({path:'artifacts/scene-city-detail.png'});
 const beforeTown=await page.evaluate(async()=>{
  const w=64,h=64;const tiles=Array.from({length:w*h},(_,id)=>{const x=id%w,y=Math.floor(id/w),river=48+Math.sin(y*.15)*3;return {id,x,y,terrain:Math.abs(x-river)<2?'water':x<7?'forest':y>44&&x<44?'field':x<18&&y<14?'hill':'grass',owner:'public',road:(x===30||y===30)&&x<46,building:null};});
  const types=['housing','temple','market','granary','well','clinic','firewatch','smithy','quarry','mine','landing','pasture','forester','workshop','forum'];
  for(let y=21;y<40;y+=2)for(let x=23;x<42;x+=2){const t=tiles[y*w+x];t.building={type:types[(x+y)%types.length],progress:x===25?48:100,level:1};}
  const big={seed:240,day:50,weather:'rain',map:{width:w,height:h,tiles},herds:[{species:'sheep',count:60},{species:'cattle',count:24}],cohorts:[{count:480,food:86}]};
  await renderer.stage(big,renderer.definitions);
  const {landscape:staged,activity:yesterday}=renderer.staging;
  big.day++;
  const before=JSON.stringify(big);
  renderer.setWorld(big);renderer.resetCamera();renderer.setActivity({paused:false,speed:1});renderer.setReducedMotion(false);
  if(renderer.landscape!==staged)throw new Error('Second opening repeated a completed landscape');
  if(renderer.activity===yesterday)throw new Error('Tomorrow kept yesterday’s street activity');
  window.big=big;
  return {before,frames:renderer.frames};
 });
 // The new map is installed before its shaders have finished linking. Reading after a fixed
 // delay can still report the previous town's close-up, or even a blank initial frame.
 await page.waitForFunction(frames=>renderer.frames>frames && renderer.shown===renderer.rebuilds &&
   !renderer.compiling && !renderer.lighting.busy,beforeTown.frames,{timeout:90000});
 const large=await page.evaluate(async({before})=>{
  await new Promise(r=>setTimeout(r,700));const overview=renderer.diagnostics();
  renderer.setReducedMotion(true);const time=renderer.diagnostics().animationTime;await new Promise(r=>setTimeout(r,80));const reduced=renderer.diagnostics().animationTime===time;
  renderer.resetCamera();const middle=renderer.screenForTile(32*big.map.width+32);
  return {overview,immutable:before===JSON.stringify(big),reduced,middle};
 },beforeTown);assert.ok(large.overview.frames>beforeTown.frames && large.overview.drawCalls>0);assert.equal(large.overview.mapWidth,64);assert.equal(large.immutable,true);assert.equal(large.reduced,true);assert.ok(large.overview.drawCalls<160);assert.ok(Math.abs(large.middle.x-688)<140&&Math.abs(large.middle.y-476)<140,'reset puts the middle of the map in the middle of the picture');
 const captureStart=Date.now();await settled();await page.screenshot({path:'artifacts/scene-64-overview.png',timeout:20000});large.screenshotMs=Date.now()-captureStart;assert.ok(large.screenshotMs<10000);
 const previews=await page.evaluate(async()=>{
  const {createBuildingPreview,createBuildingPreviewAsync,disposeBuildingPreviews}=await import('/src/scene-renderer.js');await createBuildingPreviewAsync('well',144);
  const types=['housing','temple','market','granary','well','clinic','firewatch','smithy','quarry','mine','landing','pasture','forester','workshop','forum','farm','road'];
  const urls=types.map(type=>createBuildingPreview(type,144));
  const alias=createBuildingPreview('modWell',144,{modWell:{visual:'well'}});
  const cached=createBuildingPreview('well',144)===urls[4],distinct=new Set(urls).size;
  const images=await Promise.all(urls.map(src=>new Promise((resolve,reject)=>{const image=new Image();image.onerror=()=>reject(new Error('Preview image failed to decode'));image.onload=()=>{const c=document.createElement('canvas');c.width=image.naturalWidth;c.height=image.naturalHeight;const ctx=c.getContext('2d');ctx.drawImage(image,0,0);const pixels=ctx.getImageData(0,0,c.width,c.height).data;resolve({w:c.width,h:c.height,nonempty:pixels.some((v,i)=>i%4===3&&v>0)});};image.src=src;})));
  window.previewURLs=urls;const sheet=document.createElement('section');sheet.id='previews';sheet.style.cssText='display:grid;grid-template-columns:repeat(6,144px);position:absolute;top:0;left:0;background:#eee4cb;z-index:100';
  types.forEach((type,i)=>{const figure=document.createElement('figure');figure.style.cssText='margin:0;text-align:center;font:14px Georgia';const img=new Image();img.src=urls[i];figure.append(img,document.createTextNode(type));sheet.append(figure);});document.body.append(sheet);
  const duplicatePairs=[];for(let a=0;a<urls.length;a++)for(let b=a+1;b<urls.length;b++)if(urls[a]===urls[b])duplicatePairs.push([types[a],types[b]]);
  disposeBuildingPreviews();return {count:urls.length,distinct,cached,alias:alias===urls[4],duplicatePairs,images};
 });
 // The imported workshop and smithy intentionally share rome_workshop (scene-art.js).
 assert.deepEqual(previews.duplicatePairs,[['smithy','workshop']]);assert.equal(previews.distinct,previews.count-1);assert.equal(previews.cached,true);assert.equal(previews.alias,true);assert.ok(previews.images.every(i=>i.w===144&&i.h===144&&i.nonempty));
 await page.screenshot({path:'artifacts/scene-building-illustrations.png'});await page.evaluate(()=>document.querySelector('#previews').remove());
 const lifecycle=await page.evaluate(async()=>{
  renderer.setVisible(false);const frame=renderer.diagnostics().frames;await new Promise(r=>setTimeout(r,100));const hidden=renderer.diagnostics().frames===frame&&renderer.raf===null;
  renderer.setVisible(true);renderer.canvas.style.width='1100px';await new Promise(r=>setTimeout(r,120));const resized=renderer.diagnostics().width===1100;
  const canvas=renderer.canvas;renderer.destroy();renderer.destroy();const destroyed=renderer.diagnostics().destroyed;
  const {Renderer}=await import('/src/scene-renderer.js');window.renderer=new Renderer(canvas,{quality:'low'});renderer.setWorld(big);renderer.setReducedMotion(true);await new Promise(r=>setTimeout(r,120));const low=renderer.diagnostics();renderer.destroy({loseContext:true});
  const fallbackCanvas=document.createElement('canvas');fallbackCanvas.style.cssText='width:900px;height:700px';document.body.append(fallbackCanvas);const fallback=new Renderer(fallbackCanvas,{graphics:'canvas'});fallback.setWorld(world);fallback.setVisible(false);fallback.setActivity({paused:true,speed:1});const fallbackMode=fallback.mode;fallback.destroy();fallbackCanvas.remove();
  return {hidden,resized,destroyed,low,fallbackMode};
 });assert.equal(lifecycle.hidden,true);assert.equal(lifecycle.resized,true);assert.equal(lifecycle.destroyed,true);assert.equal(lifecycle.low.quality,'low');assert.equal(lifecycle.fallbackMode,'canvas');assert.deepEqual(errors,[]);
 const receipt={initial,check,large,previews,lifecycle,errors};await writeFile('artifacts/scene-renderer-receipt.json',JSON.stringify(receipt,null,2));
 console.log(JSON.stringify(receipt,null,2));
}finally{await browser.close();}
