// Same-context visual equivalence: authored art + foliage, no model substitution.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const out='artifacts/scene-performance';await mkdir(out,{recursive:true});
const files=['src/scene-architecture.js','src/scene-renderer.js','src/scene-art.js','src/scene-materials.js','src/scene-activity.js','src/town-journeys.js','assets/0ad/converted/pack.js','tests/scene-static-batches.browser.mjs'];
const hashes=Object.fromEntries(await Promise.all(files.map(async f=>[f,createHash('sha256').update(await readFile(f)).digest('hex')])));
const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const errors=[];
try{
 const page=await browser.newPage({viewport:{width:1100,height:850}});page.setDefaultTimeout(60000);
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'||/GL_INVALID_|Shader Error/.test(m.text()))errors.push(m.text());});
 await page.route('**/batch-equivalence',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><script type="importmap">{"imports":{"fflate":"/vendor/fflate.js","three":"/vendor/three.module.js"}}</script><canvas style="width:1080px;height:820px"></canvas>'}));
 await page.goto('http://127.0.0.1:4173/batch-equivalence');
 const setup=await page.evaluate(async()=>{
  const {Renderer}=await import('/src/scene-renderer.js'),{buildLandscape}=await import('/src/scene-architecture.js'),{noise}=await import('/src/scene-model.js');
  const r=window.renderer=new Renderer(document.querySelector('canvas'));r.setReducedMotion(true);
  const width=28,world={seed:240,day:1,weather:'clear',herds:[],cohorts:[],map:{width,height:width,tiles:Array.from({length:width*width},(_,id)=>({id,x:id%width,y:Math.floor(id/width),terrain:id%width<12?'forest':id%width>16?'field':'grass',owner:'public',building:null}))}};
  const roles=['housing','housing','housing','housing','farm','workshop','granary'];
  for(let i=0;i<roles.length;i++){// One house of each design: the parcels between the wood and the field whose draw gives it.
   const id=i<4?world.map.tiles.find(t=>t.x>11&&t.x<17&&t.y>9&&t.y<14&&!t.building&&Math.floor(noise(t.id,29)*4096)%4===i).id:14*width+12+i%4;world.map.tiles[id].building={type:roles[i],progress:100};}
  const before=JSON.stringify(world);r.setWorld(world);await r.artReady;while(!r.gpuReady())await new Promise(requestAnimationFrame);
  r.target.set(14,.1,13.5);r.span=8;r.updateCamera();
  // Compare the same foliage and mesh LOD. Only transform baking may differ.
  if(!r.software)throw Error('Expected a software renderer for the baking comparison');
  const reference=buildLandscape(world,null,r.heights,r.geometries,r.materials,r.quality,r.art,{softwareBatching:true,bake:false}),production=r.landscape;
  if(!reference.instances.length||production.instances.length)throw Error('Expected an instanced reference and baked production geometry');
  window.batchCheck={r,reference,production,world,before};
  window.batchDraw=async(which,time)=>{while(!r.gpuReady())await new Promise(requestAnimationFrame);r.scene.remove(reference.group,production.group);r.scene.add(which==='reference'?reference.group:production.group);r.materialSet.time.value=time;r.drawPicture();const gl=r.webgl.getContext(),pixels=new Uint8Array(r.canvas.width*r.canvas.height*4);gl.readPixels(0,0,r.canvas.width,r.canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL error');return pixels;};
  return {models:production.artCounts,stats:r.diagnostics()};
 });
 // The granary is built in code: a storehouse on stone piers.
 assert.deepEqual(Object.keys(setup.models).sort(),['rome_fc','rome_workshop','roman_house_a','roman_house_b','roman_house_c','roman_house_d'].sort());
 const results=[];
 for(const time of [0,1.7]){
  const diff=await page.evaluate(async time=>{const expected=await batchDraw('reference',time),actual=await batchDraw('production',time);let total=0,changed=0,max=0;for(let p=0;p<actual.length;p+=4){let any=false;for(let c=0;c<3;c++){const d=Math.abs(expected[p+c]-actual[p+c]);total+=d;max=Math.max(max,d);if(d>3)any=true;}if(any)changed++;}return {time,meanAbsoluteRGB:total/(actual.length/4*3),changedPixelsAbove3:changed,fractionAbove3:changed/(actual.length/4),max};},time);
  results.push(diff);assert.ok(diff.meanAbsoluteRGB<.5,'static baking must preserve textured appearance');assert.ok(diff.fractionAbove3<.01,'less than 1% of pixels may differ beyond rounding');
 }
 await page.evaluate(()=>batchDraw('reference',0));await page.screenshot({path:out+'/models-before.png'});
 await page.evaluate(()=>batchDraw('production',0));await page.screenshot({path:out+'/models-after.png'});
 const lifecycle=await page.evaluate(async()=>{const {r,reference,world,before}=batchCheck;const unchanged=JSON.stringify(world)===before;reference.dispose();r.destroy();const frames=r.frames;await new Promise(resolve=>setTimeout(resolve,100));return{unchanged,destroyed:r.destroyed,art:r.art.diagnostics(),listeners:r.listeners.length,raf:r.raf,noLateFrames:r.frames===frames};});
 assert.equal(lifecycle.unchanged,true);assert.equal(lifecycle.destroyed,true);assert.equal(lifecycle.art.disposed,true);assert.equal(lifecycle.noLateFrames,true);assert.equal(lifecycle.listeners,0);assert.equal(lifecycle.raf,null);assert.deepEqual(errors,[]);
 for(const f of files)assert.equal(createHash('sha256').update(await readFile(f)).digest('hex'),hashes[f],`source changed during visual verification: ${f}`);
 const report={setup,results,lifecycle,errors,hashes};await writeFile(out+'/static-batches-browser.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{await browser.close();}
