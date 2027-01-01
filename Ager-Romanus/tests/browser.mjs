import { oldTown } from './helpers/free-page.mjs';
import assert from 'node:assert/strict';
import {visiblePublicLot} from './browser-fixture-navigation.mjs';
import { chromium } from 'playwright';
const browser=await chromium.launch({headless:true});
try {
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173');
 await oldTown(page);await page.locator('[data-action="new"]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();
 await page.waitForFunction(()=>window.__AGER__?.clock().day===0);
 assert.equal(await page.locator('#welcome').isVisible(),false);
 assert.equal(await page.locator('#time-status').textContent(),'Paused');
 const first=await page.evaluate(()=>__AGER__.snapshot());
 const tile=await visiblePublicLot(page);assert.ok(tile,'New campaign must retain central public construction land');
 await page.locator('[data-category="water"]').click();
 await page.locator('#build-tray [data-tool="well"]').click();
 const point=await page.evaluate(id=>__AGER__.screenForTile(id),tile.id);
 await page.mouse.click(point.x,point.y);
 let after=await page.evaluate(()=>__AGER__.snapshot());
 assert.equal(after.map.tiles[tile.id].building.type,'well');assert.ok(after.treasury<first.treasury);
 await page.keyboard.press('Escape');
 await page.locator('[data-speed="5"]').click();
 // Each frame advances at most two days at ×5. Poll the clock without copying the whole world.
 await page.waitForFunction(()=>__AGER__.clock().day>=18,null,{polling:200,timeout:120000});
 await page.locator('#pause').click();
 after=await page.evaluate(()=>__AGER__.snapshot());assert.equal(after.map.tiles[tile.id].building.progress,100);
 await page.locator('.rail [data-hub="trade"]').click();if(await page.locator('#hub-tabs [data-panel="region"]').count())await page.locator('#hub-tabs [data-panel="region"]').click();
 await page.locator('.itinerary [data-fill="rate"]').click();await page.locator('.itinerary [data-hire]').click();
 assert.ok((await page.evaluate(()=>__AGER__.snapshot())).shipments.some(s=>s.status==='transit'));
 await page.locator('[data-action="close"]').click();
 for(const name of ['people','council','chronicle','history','settings']){
  await page.evaluate(p=>__AGER__.open(p),name);
  assert.ok(await page.locator('#modal-title').textContent());
  await page.keyboard.press('Escape');
 }
 await page.locator('[data-panel="settings"]').first().click();
 await page.locator('[data-action="save"]').click();
 const hash=await page.evaluate(()=>__AGER__.hash());
 await page.reload();await page.locator('[data-action="continue"]').click();
 assert.equal(await page.evaluate(()=>__AGER__.hash()),hash);
 await page.screenshot({path:'artifacts/game-desktop.png'});
 await page.setViewportSize({width:1280,height:720});
 await page.screenshot({path:'artifacts/game-720p.png'});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await page.setViewportSize({width:390,height:844});
 await page.locator('[data-panel="settings"]').first().click();
 assert.equal(await page.locator('#toasts .toast').filter({visible:true}).count(),0,'Map toast must not obscure modal controls');
 assert.equal(await page.evaluate(()=>document.querySelector('#modal').getBoundingClientRect().right>innerWidth),false);
 await page.screenshot({path:'artifacts/game-mobile.png'});
 assert.deepEqual(errors,[]);
 console.log('Browser gameplay PASS: new campaign, actual map construction, time/completion, grain import, all panels, save/reload identity, 1280×720 and mobile fit, no uncaught JS errors.');
}finally{await browser.close();}
