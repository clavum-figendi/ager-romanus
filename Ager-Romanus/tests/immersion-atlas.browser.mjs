import { oldTown, farmPlan } from './helpers/free-page.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173');await oldTown(page);await page.locator('[data-action="new"]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();
 const hash=await page.evaluate(()=>__AGER__.hash());
 for(const level of ['hinterland','world']){
  if(level==='hinterland')await farmPlan(page);else await page.locator(`[data-view-level="${level}"]`).click();
  assert.equal(await page.locator(level==='hinterland'?'#hinterland':'#atlas').isVisible(),true);
  assert.equal(await page.locator('#world').isVisible(),false);
  assert.equal(await page.locator(`[data-view-level="${level}"]`).getAttribute('aria-pressed'),'true');
  if(level==='hinterland'){await page.locator('#rural-location').selectOption('estate:3');assert.ok(await page.locator('#rural-inspector').isVisible());}
  else{await page.locator('#atlas-location').selectOption('roma');assert.ok((await page.locator('#atlas-inspector').textContent()).includes('Roma'));}
  await page.screenshot({path:`artifacts/immersion-${level}.png`});
 }
 await page.locator('[data-view-level="city"]').click();assert.equal(await page.locator('#world').isVisible(),true);assert.equal(await page.evaluate(()=>__AGER__.hash()),hash);
 await page.locator('.rail [data-hub="records"]').click();if(await page.locator('#hub-tabs [data-panel="history"]').count())await page.locator('#hub-tabs [data-panel="history"]').click();await page.locator('[data-history="agriculture"]').click();assert.ok((await page.locator('#modal-body blockquote').first().textContent()).includes('It should have a good climate'));assert.equal(await page.locator('.ancient-passage details').count(),0);assert.match(await page.locator('.ancient-passage cite').first().innerText(),/Marcus Porcius Cato · Second century BCE/);assert.equal(await page.locator('.ancient-passage cite a').first().isVisible(),true);await page.screenshot({path:'artifacts/immersion-civilopedia.png'});await page.keyboard.press('Escape');
 const id=await page.evaluate(()=>__AGER__.snapshot().map.tiles.find(t=>t.building?.type==='well').id),point=await page.evaluate(id=>__AGER__.screenForTile(id),id);await page.mouse.click(point.x,point.y);const inspector=await page.locator('#inspector').textContent();assert.ok(!/attested|Cato says|not a reconstruction/i.test(inspector));
 await page.locator('#inspector .more > summary').click();
 const quote=page.locator('#inspector [data-quote]');await quote.focus();await page.waitForSelector('#ancient-quote-tooltip:not([hidden])');assert.ok((await page.locator('#ancient-quote-tooltip').textContent()).length>40);
 await page.keyboard.press('Escape');await page.setViewportSize({width:390,height:844});await page.locator('[data-view-level="world"]').click();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await page.screenshot({path:'artifacts/immersion-world-mobile.png'});
 assert.deepEqual(errors,[]);console.log('Atlas/Civilopedia UI PASS: three scales, real named places, unchanged authority, quotations on demand, clean inspector and narrow layout.');
}finally{await browser.close();}
