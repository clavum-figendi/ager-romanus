// With npm start serving the source tree, run node tools/bench-street.mjs [auto|ultra|low] [cosa-218].
// Measure actual renderer submissions, including the GPU fence and browser refresh cadence. No readPixels in the frame loop.
import {chromium} from 'playwright';
import {backgroundScript} from './lean-media.mjs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const quality=process.argv[2]??'auto', town=process.argv[3]??'cosa-218';
const animate=process.env.ANIMATE==='1', requireGPU=process.env.REQUIRE_GPU==='1';
const target=Number(process.env.MIN_FPS||0), maxP95=Number(process.env.MAX_P95_MS||Infinity);
const samples=Number(process.env.SAMPLES||120);
const viewport={width:Number(process.env.WIDTH||960),height:Number(process.env.HEIGHT||540)};
assert.ok(Number.isInteger(samples)&&samples>0);
assert.ok(Number.isFinite(target)&&target>=0&&maxP95>0);
const origin='http://127.0.0.1:'+(process.env.PORT||4173);
const browser=await chromium.launch({headless:process.env.HEADED!=='1',executablePath:process.env.CHROME_PATH||undefined,
  args:process.env.SOFTWARE==='1'?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--enable-gpu']});
try {
  const page=await browser.newPage({viewport}), errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.route('**/favicon.ico',r=>r.fulfill({status:204}));
  const worker=await backgroundScript(fileURLToPath(new URL('../',import.meta.url)),'stage/shape-worker');
  await page.route('**/bench-worker.js',r=>r.fulfill({contentType:'text/javascript',body:worker}));
  await page.route('**/street-benchmark',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><html data-sculpt="/bench-worker.js">
    <script type="importmap">{"imports":{"fflate":"/vendor/fflate.js","three":"/vendor/three.module.js"}}</script>
    <body style="margin:0"><canvas style="display:block;width:100vw;height:100vh"></canvas></body>`}));
  await page.goto(origin+'/street-benchmark');
  const stats=await page.evaluate(async({quality,town,animate,requireGPU,samples})=>{
    const {Renderer}=await import('/src/scene-renderer.js');
    const {getBuildings}=await import('/src/sim.js');
    const {startCampaign}=await import('/src/new-campaign.js');
    const world=startCampaign(town,{seed:240});
    const r=new Renderer(document.querySelector('canvas'),{quality});
    if(r.mode!=='webgl')throw Error('This benchmark requires WebGL 2');
    if(requireGPU&&(r.software||!r.gpu||/swiftshader|llvmpipe|software|basic render|lavapipe/i.test(r.gpu)))throw Error('Hardware GPU required, found '+r.gpu);
    await r.prepare();
    r.setDefinitions(getBuildings(world));
    r.setWorld(world);
    r.setReducedMotion(true);
    await r.artReady;
    if(!r.enterWalk())throw Error('No walkable town');
    const next=()=>new Promise(requestAnimationFrame);
    const settle=async()=>{
      const limit=performance.now()+90000;
      while(!r.gpuReady()||r.dirty||r.streetBusy){
        if(performance.now()>limit)throw Error('Street renderer did not settle');
        await next();
      }
    };
    await settle();
    const start=r.diagnostics(), initial=r.walkInfo(), intervals=[];
    let frames=r.frames,last,buffer;
    if(animate)r.setReducedMotion(false);
    // Keep the eye moving even if a wall intervenes. Include the first encounter with each actor.
    r.walkKey('forward',true);
    r.walkKey('turn-right',true);
    const limit=performance.now()+45000;
    while(intervals.length<samples&&performance.now()<limit){
      await next();
      if(r.frames===frames)continue;
      frames=r.frames;
      const t=performance.now();
      if(last!==undefined)intervals.push(t-last);
      last=t;
      buffer=[r.canvas.width,r.canvas.height];
    }
    if(animate)r.setReducedMotion(true);
    r.walkKey('turn-right',false);
    r.walkKey('forward',false);
    await settle();
    const end=r.diagnostics(), moved=initial.heading!==r.walkInfo().heading;
    const prepared=r.company?.prepared;
    r.leaveWalk();
    if(r.scene.getObjectByName('Street goods and verges'))throw Error('Detail remained on the map');
    r.destroy();
    if(!moved||!intervals.length)throw Error('No measurable movement');
    intervals.sort((a,b)=>a-b);
    const ms=q=>Math.round(intervals[Math.ceil(q*intervals.length)-1]*10)/10;
    const fps=1000*intervals.length/intervals.reduce((sum,t)=>sum+t,0);
    return {town,quality,animate,prepared,levels:[start.level,end.level],fps,
      cpuMedianMs:end.cpuFrameMedianMs,cpuP95Ms:end.cpuFrameP95Ms,gpu:start.gpu,budget:start.budget,initialTriangles:start.triangles,
      initialDraws:start.drawCalls,still:[start.bufferWidth,start.bufferHeight],moving:buffer,
      restored:[end.bufferWidth,end.bufferHeight],samples:intervals.length,medianMs:ms(.5),p95Ms:ms(.95)};
  },{quality,town,animate,requireGPU,samples});
  console.log(stats);
  if(stats.levels[0]===stats.levels[1])assert.deepEqual(stats.restored,stats.still);
  assert.ok(stats.fps>=target,`Measured ${stats.fps} fps, expected at least ${target}`);
  assert.ok(stats.p95Ms<=maxP95,`Measured p95 ${stats.p95Ms} ms, expected at most ${maxP95}`);
  assert.deepEqual(errors,[]);
} finally {await browser.close();}
