// Drive the live game. Both on-site transactions must belong to Muranum's
// one replay. The second renderer has no say in the home calendar.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const out=process.env.FRONTIER_PICTURES;
if(out)await mkdir(out,{recursive:true});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
  const page=await browser.newPage({viewport:{width:980,height:650}}), faults=[];
  page.setDefaultTimeout(150000);
  page.on('pageerror',e=>faults.push(e.message));
  page.on('console',m=>{if(/Shader Error|GL_INVALID|Street visit failed|Visit unavailable/.test(m.text()))faults.push(m.text().slice(0,300));});
  const stop=id=>page.locator('[data-stop="'+id+'"]');
  const capture=async name=>{
    if(out)await page.screenshot({path:out+'/'+name+'.png'});
    console.log(name,await page.evaluate(()=>{
      const {software,frames,cpuFrameMedianMs,drawCalls,triangles,bufferWidth,bufferHeight}=__RENDERER__.diagnostics();
      return {software,frames,cpuFrameMedianMs,drawCalls,triangles,bufferWidth,bufferHeight};
    }));
  };
  const walkReady=()=>page.waitForFunction(()=>__RENDERER__.walk && !__RENDERER__.dirty && __RENDERER__.gpuReady());
  await page.addInitScript(()=>localStorage.setItem('ager-romanus.settings.v1',JSON.stringify({
    guide:false,audio:false,coram:false,reducedMotion:true,graphicsQuality:'low'
  })));
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173/');
  await page.waitForFunction(()=>window.__PLAY__);
  await page.evaluate(async()=>{
    const {startCampaign}=await import('/src/new-campaign.js');
    __PLAY__.start(startCampaign('muranum-132',{seed:240}));
  });
  await page.waitForFunction(()=>!document.querySelector('#opening-vista') && window.__RENDERER__?.villages?.seats?.length);
  await page.evaluate(()=>__AGER__.open('realm:peoples'));
  await page.locator('[data-action=walk-village][data-people="1"]').click();
  await stop('talk').waitFor();await walkReady();
  const pose=await page.evaluate(()=>__RENDERER__.walkInfo());
  assert.equal(pose.place,'Lucanians');assert.ok(pose.z<0);
  await capture('lucanians');
  await stop('tour').click();
  await page.locator('.way-message').waitFor();
  await walkReady();
  await capture('craft');
  await stop('entry').click();
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(angle=>Math.abs(__RENDERER__.walkInfo().heading-angle)>.05,pose.heading);
  await page.keyboard.up('ArrowRight');
  await stop('entry').click();
  await stop('talk').click();await stop('order-trade').click();
  assert.ok(await page.evaluate(()=>__PLAY__.world.settlement.realm.peoples[1].trade && !__PLAY__.world.queue.some(q=>q.type==='errand')));
  await capture('agreement');await stop('leave').click();
  await page.waitForFunction(()=>!__RENDERER__.walk);
  await page.evaluate(()=>__AGER__.open('journeys'));
  const trip=page.locator('#modal details.pl-other').filter({hasText:'Leave for Copia'}).first();
  await trip.locator('summary').click();
  await trip.getByRole('button',{name:/Leave for Copia/}).first().click();
  await stop('guide').waitFor();await walkReady();
  await capture('outbound');
  await stop('guide').click();
  await page.waitForFunction(()=>__RENDERER__.walk.guided);
  await stop('arrive').click();
  assert.equal(await page.evaluate(()=>__RENDERER__.walk.guided),false);
  await stop('leave').click();
  await page.evaluate(async()=>{
    const w=__PLAY__.world, {advance}=await import('/src/sim.js');
    advance(w,w.peers.visit.arrive-w.day);__AGER__.open('journeys');
  });
  await page.locator('#modal [data-action=abroad]').click();
  await stop('talk').waitFor();
  assert.match(await page.locator('.way-title').innerText(),/Copia/);
  assert.equal(await page.evaluate(()=>__RENDERER__.visible),false);
  await capture('copia-entrance');
  await stop('arrive').click();
  await page.setViewportSize({width:390,height:844});
  await capture('copia-square');
  await stop('talk').click();
  if(await stop('skip-stores').count())await stop('skip-stores').click();
  await stop('order-stores').click();
  await capture('stores-phone');
  await stop('hide').click();await stop('home').click();
  await page.waitForFunction(()=>!document.body.classList.contains('staged') && __RENDERER__.visible);
  const state=await page.evaluate(async()=>{
    const w=__PLAY__.world,{stateHash,exportReplay,playReplay}=await import('/src/sim.js');
    return [w.options.scenario,w.peers.visit.done,w.peers.visit.home,w.day,stateHash(w)===stateHash(playReplay(exportReplay(w)))];
  });
  assert.deepEqual(state,['muranum-132',['stores'],4,2,true]);
  assert.deepEqual(faults,[]);
  console.log('Village, journey, arrival, mobile transaction, return and replay passed.');
} finally { await browser.close(); }
