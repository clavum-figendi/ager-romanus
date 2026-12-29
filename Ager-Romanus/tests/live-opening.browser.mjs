// Keep the GPU busy until a player has done business and taken to the
// streets. No race between this test and a faster or slower graphics card.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { openOffline } from './helpers/offline.mjs';
import { enter } from './helpers/welcome.mjs';
const browser = await chromium.launch({ args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const errors = [];
try {
  const page = await browser.newPage({viewport:{width:1280,height:800}});
  page.setDefaultTimeout(60000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (/GL_INVALID_|Shader Error/.test(m.text())) errors.push(m.text()); });
  await page.addInitScript(() => {
    localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({guide:false,audio:false}));
    const gl = WebGL2RenderingContext.prototype, wait = gl.clientWaitSync;
    gl.clientWaitSync = function(...args) {
      return window.releaseGPU ? wait.apply(this, args) : this.TIMEOUT_EXPIRED;
    };
  });
  if (process.env.GAME_URL) await page.goto(process.env.GAME_URL);
  else await openOffline(page, new URL('../dist/Ager Romanus.html',import.meta.url).href);
  const click = selector => page.locator(selector).first().click();
  await click('[data-town=sinope]');
  await click('#show-years');
  await page.locator('.openings input').fill('Tarraco 197');
  await click('.openings [data-choose]');
  await click('[data-action=new]');
  await enter(page);
  assert.equal(await page.evaluate(()=>__AGER__.snapshot().constitution.id), 'tarraco-197');
  await page.evaluate(()=>__AGER__.open('desk'));
  await click('#modal-body [data-action=inquest]');
  await click('[data-inquest=read-1]');
  assert.equal(await page.evaluate(()=>__AGER__.clock().part), 'Morning');
  await click('[data-inquest=close]');
  await page.waitForSelector('#opening-vista canvas');
  await click('.scales [data-action=walk]');
  await page.waitForFunction(()=>__AGER__.walk() !== null);
  const before = await page.evaluate(()=>__AGER__.walk());
  await page.mouse.move(640,350);
  await page.mouse.down({button:'right'});
  await page.mouse.move(706,350,{steps:5});
  await page.mouse.up({button:'right'});
  const after = await page.evaluate(()=>__AGER__.walk());
  assert.ok(after.heading < before.heading - .1, 'turn through the opening chart');
  assert.equal(await page.evaluate(()=>__AGER__.graphics().frames),0);
  const state = await page.evaluate(()=>{window.releaseGPU = true; return __AGER__.hash();});
  await page.waitForFunction(()=>__AGER__.graphics().frames && __AGER__.graphics().artReady &&
    !document.getElementById('opening-vista') && !document.getElementById('world').hasAttribute('aria-busy'));
  assert.equal(await page.evaluate(()=>__AGER__.hash()),state);
  const at = await page.evaluate(()=>__AGER__.walk());
  assert.deepEqual([at.x,at.z,at.heading],[after.x,after.z,after.heading]);
  assert.deepEqual(errors,[]);
  console.log('PASS Inquest, clock and street controls before the GPU completes, same position in 3D.');
} finally { await browser.close(); }
