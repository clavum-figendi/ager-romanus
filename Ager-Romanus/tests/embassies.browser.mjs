import { ungoverned } from './helpers/free-page.mjs';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { openOffline } from './helpers/offline.mjs';

const browser=await chromium.launch();
try {
  const page=await browser.newPage({viewport:{width:1280,height:800},offline:true});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.addInitScript(()=>localStorage.setItem('ager-romanus.settings.v1',
    JSON.stringify({guide:true,audio:false,reducedMotion:true,graphicsQuality:'canvas'})));
  await openOffline(page,pathToFileURL('dist/Ager Romanus.html').href);
  const click=selector=>page.locator(selector).click();
  const hash=()=>page.evaluate(()=>__AGER__.hash());
  const day=()=>page.evaluate(()=>__AGER__.snapshot().day);
  await page.locator('#towns button').first().waitFor();
  assert.equal(await page.locator('#towns button').count(),18);
  await click('[data-turn="1"]');
  await click('[data-town="fregellae"]');
  assert.equal(await page.locator('#scenario').inputValue(),'fregellae-209');
  await click('#show-map');
  await page.locator('#place-select').selectOption('ostia');
  assert.equal(await page.locator('#scenario').inputValue(),'colony');
  await ungoverned(page);await click('#welcome [data-action=new]');
  await click('.briefing-ways .tale');
  const initial=await hash();
  await click('[data-sign="1"]');
  const sealed=await hash();
  assert.notEqual(initial,sealed);
  await click('.story-visit');
  assert.match(await page.locator('#town-tour h2').innerText(),/^House /);
  await click('#town-tour [data-next]');
  await click('#town-tour [data-prev]');
  await click('#town-tour [data-leave]');
  assert.equal(await hash(),sealed);
  for (const chapter of [1,2,3]) {
    if (chapter===2) await page.setViewportSize({width:360,height:720});
    await click('[data-resume]');
    await page.locator('[data-sign="1"]').waitFor();
    assert.equal(await day(),8*chapter);
    assert.ok(await page.locator('.civic-story').evaluate(d=>d.scrollWidth<=d.clientWidth+1));
    await click(chapter===3?'[data-sign="2"]':'[data-sign="1"]');
  }
  await click('.story-page .cta');
  assert.equal(await day(),24);
  assert.equal(await page.evaluate(()=>__AGER__.snapshot().stats.grainLedger.imports),720);
  assert.deepEqual(errors,[]);
  console.log('PASS town gallery, household tour, automatic pauses, mobile decisions and cargo');
} finally { await browser.close(); }
