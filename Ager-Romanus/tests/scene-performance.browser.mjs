// GPU-synchronised diagnostic: isolate 64² geometry, shading and RAF pressure.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {writeFile,readFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const out='artifacts/scene-performance';await mkdir(out,{recursive:true});
const boundFiles=['assets/0ad/converted/pack.js','src/chronology.js','src/content.js','src/kernel.js','src/logistics.js','src/renderer.js','src/scene-activity.js','src/scene-architecture.js','src/scene-art.js','src/scene-materials.js','src/scene-model.js','src/scene-renderer.js','src/society-credit.js','src/society-information.js','src/society-religion.js','src/society-validation.js','src/society.js','src/town-journeys.js','src/transport-graph.js','vendor/three.core.js','vendor/three.module.js','tests/scene-performance.browser.mjs'];
const sourceHashes=Object.fromEntries(await Promise.all(boundFiles.map(async f=>[f,createHash('sha256').update(await readFile(f)).digest('hex')])));
const mode=process.env.SCENE_PROBE||'baseline';
const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const errors=[];
 const page=await browser.newPage({viewport:{width:1440,height:1000}});page.setDefaultTimeout(60000);
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'||/GL_INVALID_|Shader Error/.test(m.text()))errors.push(m.text());});
 await page.route('**/scene-perf-harness',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>GPU probe</title>'}));
 await page.goto('http://127.0.0.1:4173/scene-perf-harness');
 await page.setContent('<script type="importmap">{"imports":{"fflate":"/vendor/fflate.js","three":"/vendor/three.module.js"}}</script><canvas style="width:1376px;height:952px"></canvas>');
 const stats=await page.evaluate(async mode=>{
  const {Renderer}=await import('/src/scene-renderer.js');
  const w=64,h=64,world={seed:240,day:50,weather:'rain',herds:[{species:'sheep',count:60},{species:'cattle',count:24}],cohorts:[{count:480,food:86}]};world.map={width:w,height:h,tiles:Array.from({length:w*h},(_,id)=>{const x=id%w,y=Math.floor(id/w);return{id,x,y,terrain:x>46&&x<51?'water':x<7?'forest':y>44&&x<44?'field':x<18&&y<14?'hill':'grass',owner:'public',road:x===30||y===30,building:null};})};
  for(let y=21;y<40;y+=2)for(let x=23;x<42;x+=2)world.map.tiles[y*w+x].building={type:['housing','temple','market','granary','well'][(x+y)%5],progress:100};
  const loadAt=performance.now();
  const r=window.renderer=new Renderer(document.querySelector('canvas'),{quality:mode==='low'?'low':mode==='high'?'high':'auto'});r.setReducedMotion(true);r.setWorld(world);
  const worldBefore=JSON.stringify(world);
  if(mode==='no-shadows')r.webgl.shadowMap.enabled=false;
  if(mode==='no-bump')for(const m of Object.values(r.materials)){m.bumpMap=null;m.needsUpdate=true;}
  if(mode==='no-nature')r.landscape.group.children.filter(o=>/leaf|crop|reed|trunk|cypress/.test(o.name)).forEach(o=>o.visible=false);
  if(mode==='baked'){const THREE=await import('three');for(const mesh of [...r.landscape.group.children].filter(o=>o.isInstancedMesh)){const positions=[],normals=[],uvs=[],matrix=new THREE.Matrix4();for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,matrix);const g=(mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone()).applyMatrix4(matrix);positions.push(...g.attributes.position.array);normals.push(...g.attributes.normal.array);uvs.push(...g.attributes.uv.array);g.dispose();}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));const replacement=new THREE.Mesh(g,mesh.material);replacement.name=mesh.name;r.landscape.group.remove(mesh);r.landscape.group.add(replacement);mesh.dispose();}}
  const batches=r.landscape.group.children.filter(o=>o.isMesh).map(o=>({name:o.name,count:o.isInstancedMesh?o.count:1,triangles:(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)}));
  // A decoded image replaces immutable placeholder storage asynchronously.
  // A zero-delay task is NOT asset readiness. Bound this phase separately and
  // upload every art map before the cold frame, even maps absent in this view.
  const ready=await Promise.race([r.artReady,new Promise((_,reject)=>setTimeout(()=>reject(Error('art readiness exceeded 30s')),30000))]);
  const loadMs=performance.now()-loadAt;if(!ready)throw Error('art texture load failed');
  const uploadAt=performance.now();for(const texture of Object.values(r.art.maps))r.webgl.initTexture(texture);const uploadSubmissionMs=performance.now()-uploadAt;
  const versions=()=>Object.fromEntries(Object.entries(r.art.maps).map(([k,t])=>[k,t.version]));const textureVersions=versions();
  const syncDraw=async()=>{while(!r.gpuReady())await new Promise(requestAnimationFrame);const before=r.frames,t=performance.now();r.draw();const gl=r.webgl.getContext(),pixel=new Uint8Array(4);gl.readPixels(600,400,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);if(r.frames!==before+1)throw Error('GPU probe did not submit a fresh frame');const ms=performance.now()-t,error=gl.getError();if(error!==gl.NO_ERROR)throw Error(`WebGL error ${error}`);return ms;};
  const firstMs=await syncDraw();await new Promise(resolve=>setTimeout(resolve,0));
  // Exactly one fixed upload/pipeline settling frame; never warm until fast or
  // discard slow cached samples. All three subsequent readbacks are gated.
  const settleMs=await syncDraw();const cachedMs=[];for(let i=0;i<3;i++)cachedMs.push(await syncDraw());
  return{mode,loadMs,uploadSubmissionMs,coldUploadAndFrameMs:uploadSubmissionMs+firstMs,firstMs,settleMs,secondMs:cachedMs[0],cachedMs,batches,textureVersions,versionsAfter:versions(),worldUnchanged:JSON.stringify(world)===worldBefore,stats:r.diagnostics()};
 },mode);
 console.log(JSON.stringify(stats,null,2));
 // Cold Vulkan pipeline JIT is recorded separately, not mistaken for steady
 // frame latency. The reproducible regression gates are readback + screenshot.
 await writeFile(`${out}/scene-performance-${mode}.json`,JSON.stringify({...stats,sourceHashes,errors},null,2));
 assert.equal(stats.stats.artReady,true);assert.equal(stats.stats.art.loaded,19);assert.equal(stats.stats.art.pending,0);assert.equal(stats.worldUnchanged,true);assert.deepEqual(stats.textureVersions,stats.versionsAfter);
 assert.ok(stats.loadMs<30000,'art loading must settle within 30s');
 assert.ok(stats.stats.drawCalls<160);
 // The country to the horizon is some 45,000 of them, the goods and plants in the streets some 10,000.
 assert.ok(stats.stats.triangles<215000);
 assert.ok(stats.secondMs<1000,'cached 64² GPU frame must complete within 1s');
 assert.ok(Math.max(...stats.cachedMs)<1000,'every cached 64² GPU frame must complete within 1s');
 await page.waitForFunction(()=>renderer.gpuReady()&&!renderer.dirty);
 const start=Date.now();await page.screenshot({path:`${out}/scene-performance-${mode}.png`,timeout:20000});const screenshotMs=Date.now()-start;console.log({screenshotMs});
 assert.ok(screenshotMs<10000,'64² screenshot must complete within 10s');
 const disposal=await page.evaluate(()=>{renderer.destroy();const first=renderer.diagnostics();renderer.destroy();return{first,after:renderer.diagnostics(),listeners:renderer.listeners.length,raf:renderer.raf};});
 assert.equal(disposal.after.destroyed,true);assert.equal(disposal.after.art.disposed,true);assert.equal(disposal.listeners,0);assert.equal(disposal.raf,null);assert.deepEqual(errors,[]);
 for(const f of boundFiles)assert.equal(createHash('sha256').update(await readFile(f)).digest('hex'),sourceHashes[f],`source changed during GPU measurement: ${f}`);
 await writeFile(`${out}/scene-performance-${mode}.json`,JSON.stringify({...stats,screenshotMs,sourceHashes,errors,disposal},null,2));
}finally{await browser.close();}
