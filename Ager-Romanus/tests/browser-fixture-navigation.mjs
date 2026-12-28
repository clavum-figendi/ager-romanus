import assert from 'node:assert/strict';
import {openCompat} from './helpers/welcome.mjs';

// Presentation-aware fixture lot selection. Keep real pointer input and prices;
// reject lots obscured by the close civic camera's fixed control chrome.
// Navigate the settings hierarchy with real clicks; never force hidden controls.
export async function advancedControl(page, selector) {
 let control = page.locator(selector).last();
 if (await control.isVisible()) return control;
 if (!await page.locator('[data-panel="advanced"]').isVisible()) {
  if (await page.locator('#modal').isVisible()) await page.keyboard.press('Escape');
  await page.locator((await page.locator('#welcome').isVisible()?'#welcome':'.rail')+' [data-panel="settings"]').click();
  control = page.locator(selector).last();
  if (await control.isVisible()) return control;
 }
 if (await page.locator('[data-panel="advanced"]').isVisible()) {
  await page.locator('[data-panel="advanced"]').click();
 }
 control = page.locator(selector).last();
 if (!await control.isVisible() && await page.locator('details.legacy > summary').isVisible()) {
  await page.locator('details.legacy > summary').click();
 }
 return control;
}

export async function setToggle(page, selector, checked) {
 const input = page.locator(selector);
 if (await input.isChecked() !== checked) await input.locator('..').click();
 assert.equal(await input.isChecked(), checked, `${selector} native label toggles its checkbox`);
}

export async function classicRules(page) {
 await openCompat(page);
 await page.locator('#rules-mode').selectOption('living');
 await (await openCompat(page)).locator('#contract-revision').selectOption('legacy');
 assert.equal(await (await openCompat(page)).locator('#contract-revision').inputValue(),'legacy','old-host fixtures explicitly retain released contracts');
 await page.locator('#rules-mode').selectOption('classic');
}

export async function selectOverlay(page, overlay) {
 if (!await page.locator('#lens-list').isVisible()) await page.locator('#lens-toggle').click();
 await page.locator(`[data-overlay="${overlay}"]`).click();
}

/** Until the first picture of the town, a plan of its lots lies over the map. */
export const townDrawn = page => page.waitForFunction(() => !document.querySelector('#opening-vista'), null, { timeout: 180000 });
export async function visiblePublicLot(page){
 await townDrawn(page);
 return page.evaluate(()=>{
  // Surveyed towns do not sit at the middle of their sheet: look round the forum, nearest lot first, and bring one
  // into view if the opening camera shows none.
  const w=__AGER__.snapshot(),forum=w.map.tiles.find(t=>t.building?.type==='forum'),cx=forum?forum.x:w.map.width/2,cy=forum?forum.y:w.map.height/2;
  const lots=w.map.tiles.filter(t=>t.owner==='public'&&t.terrain==='grass'&&!t.building&&!t.road&&Math.abs(t.x-cx)<9&&Math.abs(t.y-cy)<9).sort((a,b)=>Math.hypot(a.x-cx,a.y-cy)-Math.hypot(b.x-cx,b.y-cy));
  const seen=t=>{
   const p=__AGER__.screenForTile(t.id);
   // Some race fixtures choose a lot before dismissing their connection modal;
   // ignore only that modal, never map controls or the inspectors beneath it.
   const hit=p&&document.elementsFromPoint(p.x,p.y).find(el=>!el.closest('#modal-backdrop'));
   return p&&p.x>80&&p.x<innerWidth-80&&p.y>240&&p.y<innerHeight-140&&hit?.id==='world';
  };
  let lot=lots.find(seen);
  if(!lot&&lots[0]){__AGER__.focus(lots[0].x+.5,lots[0].y+.5);lot=lots.find(seen);}
  return lot;
 });
}
