import {openOffline} from './helpers/offline.mjs';
// The packaged game with the Rust/WebAssembly core as local authority: the clock runs in wasm, and
// the resulting world must replay to the same hash under the JavaScript rules.
import assert from 'node:assert/strict';
import {openCompat} from './helpers/welcome.mjs';
import {setToggle} from './browser-fixture-navigation.mjs';
import {chromium} from 'playwright';import {pathToFileURL} from 'node:url';import {resolve} from 'node:path';
import {exportReplay,playReplay,stateHash,validateWorld} from '../src/sim.js';
const browser=await chromium.launch();let page;
const openTabularium=async()=>{await page.locator('[data-panel="settings"]').first().click();await page.locator('#modal-body [data-panel="advanced"]').click();};
try{
 page=await browser.newPage({viewport:{width:1440,height:900}});const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{if(!sessionStorage.getItem('rust-seeded')){sessionStorage.setItem('rust-seeded','1');localStorage.setItem('ager-romanus.settings.v1',JSON.stringify({rustCore:true,guide:false,graphicsQuality:"canvas"}));}});
 await openOffline(page,pathToFileURL(resolve('dist/Ager Romanus.html')).href);
 // Use a supported v6 campaign. The governed-town test covers the small civic module.
 await openCompat(page);
 await page.locator('#civic-year').setChecked(false);
 await page.locator('[data-action="new"]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();
 await page.waitForFunction(()=>window.__AGER__?.snapshot().day===0,null,{timeout:10000});
 await openTabularium();
 await page.waitForFunction(()=>document.querySelector('#modal-body')?.textContent.includes('Rust runs this town'),null,{timeout:20000});
 assert.equal(await page.locator('#rust-core-setting').isChecked(),true);
 await page.keyboard.press('Escape');
 await page.locator('[data-speed="5"]').click();
 await page.waitForFunction(()=>__AGER__.snapshot().day>=45,null,{timeout:120000});
 await page.locator('#pause').click();
 const world=await page.evaluate(()=>__AGER__.snapshot()),hash=await page.evaluate(()=>__AGER__.hash());
 assert.equal(world.options.settlementRevision,'settlement-v6');assert.equal(world.options.fiscalRevision,'upkeep-v2');assert.equal(stateHash(world),hash);assert.equal(validateWorld(world),true);
 assert.equal(stateHash(playReplay(exportReplay(world))),hash,'Rust-run world must replay identically under sim.js');
 await openTabularium();
 await setToggle(page,'#rust-core-setting',false);
 await page.waitForFunction(()=>!document.querySelector('#modal-body')?.textContent.includes('Rust runs this town'));
 assert.deepEqual(errors,[]);
 console.log(`Rust core browser PASS: wasm authority ran ${world.day} days; hash ${hash} replays under JavaScript.`);
}finally{await browser.close();}
