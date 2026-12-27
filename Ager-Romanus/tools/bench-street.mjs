// With npm start serving the source tree, run node tools/bench-street.mjs [auto|ultra|low] [cosa-218].
// Measure actual renderer submissions, including its GPU fence and frame cap. No readPixels in the frame loop.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const quality=process.argv[2]??'auto', town=process.argv[3]??'cosa-218';
const origin='http://127.0.0.1:'+(process.env.PORT||4173);
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,
  args:process.env.SOFTWARE==='1'?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:[]});
try {
  const page=await browser.newPage({viewport:{width:960,height:540}}), errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.route('**/favicon.ico',r=>r.fulfill({status:204}));
  await page.route('**/street-benchmark',r=>r.fulfill({contentType:'text/html',body:`<!doctype html>
    <script type="importmap">{"imports":{"fflate":"/vendor/fflate.js","three":"/vendor/three.module.js"}}</script>
    <body style="margin:0"><canvas style="width:960px;height:540px"></canvas></body>`}));
  await page.goto(origin+'/street-benchmark');
  const stats=await page.evaluate(async({quality,town})=>{
    const {Renderer}=await import('/src/scene-renderer.js');
    const {getBuildings}=await import('/src/sim.js');
    const {startCampaign}=await import('/src/new-campaign.js');
    const world=startCampaign(town,{seed:240});
    const r=new Renderer(document.querySelector('canvas'),{quality});
    if(r.mode!=='webgl')throw Error('This benchmark requires WebGL 2');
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
    // Keep the eye moving even if a wall intervenes. Include the first encounter with each actor.
    r.walkKey('forward',true);
    r.walkKey('turn-right',true);
    const limit=performance.now()+45000;
    while(intervals.length<120&&performance.now()<limit){
      await next();
      if(r.frames===frames)continue;
      frames=r.frames;
      const t=performance.now();
      if(last!==undefined)intervals.push(t-last);
      last=t;
      buffer=[r.canvas.width,r.canvas.height];
    }
    r.walkKey('turn-right',false);
    r.walkKey('forward',false);
    await settle();
    const end=r.diagnostics(), moved=initial.heading!==r.walkInfo().heading;
    r.leaveWalk();
    if(r.scene.getObjectByName('Street goods and verges'))throw Error('Detail remained on the map');
    r.destroy();
    if(!moved||!intervals.length)throw Error('No measurable movement');
    intervals.sort((a,b)=>a-b);
    const ms=q=>Math.round(intervals[Math.ceil(q*intervals.length)-1]*10)/10;
    return {town,quality,gpu:start.gpu,budget:start.budget,initialTriangles:start.triangles,
      initialDraws:start.drawCalls,still:[start.bufferWidth,start.bufferHeight],moving:buffer,
      restored:[end.bufferWidth,end.bufferHeight],samples:intervals.length,medianMs:ms(.5),p95Ms:ms(.95)};
  },{quality,town});
  console.log(stats);
  assert.deepEqual(stats.restored,stats.still);
  assert.deepEqual(errors,[]);
} finally {await browser.close();}
