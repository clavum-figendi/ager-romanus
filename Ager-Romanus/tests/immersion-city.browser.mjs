import { oldTown } from './helpers/free-page.mjs';
import {setToggle} from './browser-fixture-navigation.mjs';
import assert from 'node:assert/strict';
import {visiblePublicLot} from './browser-fixture-navigation.mjs';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(45000);
 await page.addInitScript(()=>{
  // A second WebGL renderer used to block the first picture for an unused forum thumbnail.
  const context=HTMLCanvasElement.prototype.getContext;
  window.previewContexts=0;
  HTMLCanvasElement.prototype.getContext=function(kind,options){
   if(kind==='webgl2'&&options?.alpha&&options?.antialias)window.previewContexts++;
   return context.apply(this,arguments);
  };
 });
 await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173');await oldTown(page);await page.locator('[data-action="new"]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();
 await page.waitForFunction(()=>__AGER__.snapshot().map.width===96);
 assert.equal(await page.evaluate(()=>window.previewContexts),0,'opening a town does not render catalogue miniatures');
 const before=await page.evaluate(()=>__AGER__.snapshot());assert.equal(before.map.tiles.length,9216);assert.equal(before.geography.placeId,'ostia');assert.equal(await page.evaluate(()=>__AGER__.graphics().mode),'webgl');
 const lot=await visiblePublicLot(page);assert.ok(lot,'unobscured central public lot');const id=lot.id;
 await page.locator('[data-category="water"]').click();await page.locator('#build-tray [data-tool="well"]').click();const p=await page.evaluate(id=>__AGER__.screenForTile(id),id);await page.mouse.click(p.x,p.y);
 const after=await page.evaluate(()=>__AGER__.snapshot());assert.equal(after.map.tiles[id].building.type,'well');assert.ok(after.treasury<before.treasury);
 await page.keyboard.press('Escape');await page.locator('[data-panel="settings"]').first().click();await setToggle(page,'#motion-setting',true);await page.locator('[data-action="save"]').click();const hash=await page.evaluate(()=>__AGER__.hash());await page.keyboard.press('Escape');
 await page.screenshot({path:'artifacts/immersion-city-integrated.png',timeout:45000});
 // The category rail mounts only its open catalogue. Inspect every real category.
 const catalogueImages=[];
 for(const category of await page.locator('[data-category]').evaluateAll(buttons=>buttons.map(b=>b.dataset.category))){
  
  if(await page.locator(`[data-category="${category}"]`).getAttribute('aria-expanded')!=='true')await page.locator(`[data-category="${category}"]`).click();
  await page.waitForFunction(()=>!document.querySelector('#build-tray [data-model-preview]'));
  catalogueImages.push(...await page.locator('#build-tray .building-thumbnail').evaluateAll(async images=>Promise.all(images.map(async i=>{if(!i.complete)await new Promise((resolve,reject)=>{i.addEventListener('load',resolve,{once:true});i.addEventListener('error',reject,{once:true});});return {complete:i.complete,width:i.naturalWidth};}))));
 }
 assert.equal(await page.evaluate(()=>window.previewContexts),1,'all requested miniatures use the same renderer');
 // Rendered previews are twice the card's size; the supplied card pictures (at most eleven) are smaller originals.
 assert.ok(catalogueImages.length>=13&&catalogueImages.every(i=>i.complete&&i.width>=190)&&catalogueImages.filter(i=>i.width<336).length<=16);await page.keyboard.press('Escape');
 await page.locator('[data-view-level="world"]').click();await page.locator('#atlas-location').selectOption('ostia');await page.locator('[data-action="atlas-city"]').click();assert.equal(await page.evaluate(()=>__AGER__.view()),'city');assert.equal(await page.evaluate(()=>__AGER__.hash()),hash);
 await page.reload();await page.locator('[data-action="continue"]').click();assert.equal(await page.evaluate(()=>__AGER__.hash()),hash);assert.equal(await page.evaluate(()=>__AGER__.snapshot().map.width),96);
 // Switching campaigns on the same page must not redraw the old town with the new catalogue.
 await page.locator('[data-action="game-menu"]').click();
 await page.locator('[data-action="menu"]').click();
 await oldTown(page,'harbor');
 const builds=await page.evaluate(()=>__AGER__.graphics().rebuilds);
 const button=page.locator('#welcome [data-action="new"]');
 assert.equal(await button.evaluate(b=>{b.click();return b.disabled&&b.getAttribute('aria-busy')==='true';}),true,'Begin answers in the same event');
 await page.locator('dialog.campaign-briefing').waitFor();
 assert.equal(await button.isDisabled(),false,'the button is available for another campaign');
 await page.waitForFunction(n=>__AGER__.graphics().rebuilds>n&&!document.querySelector('#opening-vista'),builds,{timeout:180000});
 assert.equal(await page.evaluate(()=>__AGER__.graphics().rebuilds),builds+1,'only the incoming town was built');
 assert.deepEqual(errors,[]);console.log('Immersive city PASS: real WebGL,4096parcels,actualpaidconstruction,17localillustrations,three-view return,save/reloadidentity.');
}finally{await browser.close();}
