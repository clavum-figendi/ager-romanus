import { oldTown } from './helpers/free-page.mjs';
import {advancedControl, visiblePublicLot} from './browser-fixture-navigation.mjs';
// Single-player UI smoke test: node tests/ui-smoke.browser.mjs
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
await mkdir('artifacts/ui-smoke',{recursive:true});
const browser=await chromium.launch();
try {
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173');
 await page.screenshot({path:'artifacts/ui-smoke/title.png'});
 await page.locator('[data-panel=howto]').click();
 assert.doesNotMatch(await page.locator('#modal-body').textContent(),/first harvest comes in/,'the title screen has no town whose harvest could be dated');
 await page.keyboard.press('Escape');
 await oldTown(page);await page.locator('[data-action="new"]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();
 await page.screenshot({path:'artifacts/ui-smoke/settlement.png'});
 for(const name of ['people','council','chronicle','history','resources','economy','settings']) {
  if(name==='resources'){await page.locator('.stat[data-flow=timber]').click();await page.locator('#flow-pop [data-panel=resources]').click();}
  // The date chip opens Weather & soil since 1.76; the accounts are reached from the treasury.
  else if(name==='economy'){await page.locator('.stat[data-flow=treasury]').click();await page.locator('#flow-pop [data-panel=economy]').click();}
  else await page.evaluate(name=>document.querySelector(`[data-panel="${name}"]`).click(),name);
  assert.equal(await page.locator('#modal').isVisible(),true);
  assert.equal(await page.locator('#time-status').textContent(),'Paused');
  await page.keyboard.press('Shift+Tab');
  assert.equal(await page.evaluate(()=>document.querySelector('#modal').contains(document.activeElement)),true);
  await page.keyboard.press('Escape');
 }
 await page.locator('[data-panel=people]').first().click();
 await page.locator('#modal [data-overlay=ownership]').click();
 assert.equal(await page.locator('#overlay').inputValue(),'ownership');
 await page.locator('[data-panel=people]').first().click();
 await (await advancedControl(page,'[data-panel=land]')).click();
 await page.locator('#modal [data-view="built"]').click();
 const selection=await page.locator('#modal [data-tile]').first().getAttribute('data-tile');
 await page.locator(`#modal [data-tile="${selection}"]`).click();
 assert.equal(await page.locator('#inspector').isVisible(),true);
 assert.equal(await page.locator('#modal').isVisible(),false);
 await page.keyboard.press('Escape');
 await page.locator('.stat[data-flow=timber]').click();await page.locator('#flow-pop [data-panel=resources]').click();
 await page.getByText('Worksites, stores, crops & trade',{exact:true}).click();
 await page.locator('#modal [data-tool=forester]').click();
 assert.equal(await page.locator('#modal').isVisible(),false);
 assert.match(await page.locator('#placement').textContent(),/timber|Wood|wood/);
 await page.locator('[data-action=cancel-tool]').click();
 assert.equal(await page.locator('#placement').isVisible(),false);
 await page.locator('[data-category="water"]').click();
 await page.locator('#build-tray [data-tool=well]').click();
 await page.locator('#world').click({position:{x:5,y:300},trial:true}).catch(()=>{});await page.keyboard.press('Home');await page.waitForTimeout(500);const tile=await visiblePublicLot(page);assert.ok(tile);
 const point=await page.evaluate(id=>__AGER__.screenForTile(id),tile.id);
 await page.mouse.click(point.x,point.y);
 await page.keyboard.press('Escape');
 await page.locator('#inspector .more > summary',{hasText:'Details'}).click();
 const downloadEvent=page.waitForEvent('download');
 await page.locator('[data-action=export-object]').click();
 const download=await downloadEvent;
 await download.saveAs('artifacts/ui-smoke/well.robject');
 const object=await readFile('artifacts/ui-smoke/well.robject');
 await page.locator('[data-panel=settings]').first().click();
 await page.locator('#import-file').setInputFiles({name:'well.robject',mimeType:'application/json',buffer:object});
 await page.locator('#modal-backdrop').waitFor({state:'hidden'});
 assert.equal(await page.locator('#modal').isVisible(),false);
 assert.equal(await page.locator('#placement').isVisible(),true);
 const target=await visiblePublicLot(page);assert.ok(target);assert.notEqual(target.id,tile.id);
 const before=await page.evaluate(()=>__AGER__.snapshot());
 const targetPoint=await page.evaluate(id=>__AGER__.screenForTile(id),target.id);
 await page.mouse.click(targetPoint.x,targetPoint.y);
 const after=await page.evaluate(()=>__AGER__.snapshot());
 assert.equal(after.map.tiles[target.id].building?.type,'well');
 assert.ok(after.treasury<before.treasury);
 assert.equal(await page.locator('#placement').isVisible(),false);
 await page.locator('[data-panel=settings]').first().click();
 await page.locator('[data-action=save]').click();
 const hash=await page.evaluate(()=>__AGER__.hash());
 await page.keyboard.press('Escape');
 await (await advancedControl(page,'[data-action=menu]')).click();
 assert.equal(await page.locator('#welcome').isVisible(),true);
 await page.locator('[data-action=continue]').click();
 assert.equal(await page.evaluate(()=>__AGER__.hash()),hash);
 await page.setViewportSize({width:1280,height:720});
 await page.screenshot({path:'artifacts/ui-smoke/settlement-720p.png'});
 await page.setViewportSize({width:390,height:844});
 await page.locator('[data-panel=people]').first().click();
 await page.screenshot({path:'artifacts/ui-smoke/people-mobile.png'});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 assert.deepEqual(errors,[]);
 console.log('UI review PASS: title help, 7 panels, modal focus, ownership overlay, keyboard land selection, panel tool/cancel, actual map construction, blueprint download/import/paid placement, save/title/continue identity, desktop/mobile screenshots; no uncaught errors.');
} finally {await browser.close();}
