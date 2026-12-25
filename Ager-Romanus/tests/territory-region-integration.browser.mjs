import { oldTown } from './helpers/free-page.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const out=new URL('../artifacts/territory-region-integration/',import.meta.url);await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--disable-dev-shm-usage']});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4173');await page.waitForFunction(()=>window.__AGER__);await oldTown(page);await page.click('[data-action="new"]');await page.getByRole('button',{name:/^Enter /,exact:true}).click();await page.locator('#welcome').waitFor({state:'hidden'});
 const hash=await page.evaluate(()=>__AGER__.hash());
 await page.click('[data-view-level="world"]');
 assert.equal(await page.evaluate(()=>__AGER__.regional?.().level), 'region','Region must use the new measured-terrain renderer');
 assert.ok(await page.evaluate(()=>__AGER__.regional().provenance.roads.length)>4);
 await page.locator('#atlas-location').selectOption('roma');assert.match(await page.locator('#atlas-inspector').textContent(),/Roma/);await page.click('[data-action="close-atlas-place"]');
 await page.click('[data-action="home"]');
 await page.screenshot({path:new URL('desktop-region.png',out).pathname});
 const regionCamera=await page.evaluate(()=>__AGER__.regional().camera);
 await page.click('.scales [data-action="scale-world"]');assert.equal(await page.evaluate(()=>__AGER__.regional().level),'world');
 assert.ok(await page.locator('#atlas-location option').count()>20,'finder must refresh for Mediterranean places');
 await page.click('.scales [data-view-level="world"]');assert.deepEqual(await page.evaluate(()=>__AGER__.regional().camera),regionCamera);
 await page.click('[data-view-level="hinterland"]');assert.ok(await page.locator('#hinterland').isVisible());await page.click('[data-view-level="city"]');assert.ok(await page.locator('#world').isVisible());await page.click('[data-view-level="world"]');assert.equal(await page.evaluate(()=>__AGER__.hash()),hash);
 await page.setViewportSize({width:390,height:844});await page.locator('#atlas-location').selectOption('ostia');await page.click('[data-action="close-atlas-place"]');await page.screenshot({path:new URL('mobile-region.png',out).pathname});
 await page.locator('#atlas-location').selectOption('ostia');await page.click('[data-action="atlas-city"]');assert.equal(await page.evaluate(()=>__AGER__.view()),'city');
 assert.deepEqual(errors,[]);await writeFile(new URL('result.json',out),JSON.stringify({passed:true,hash,errors,regionCamera},null,2));console.log('Integrated regional navigation, selection, outward finder and purity passed.');
}finally{await browser.close();}
