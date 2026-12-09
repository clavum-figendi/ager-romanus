import assert from 'node:assert/strict';import{chromium}from'playwright';
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(45000);
 await page.addInitScript(()=>{if(!localStorage.getItem('ager-romanus.settings.v1'))localStorage.setItem('ager-romanus.settings.v1',JSON.stringify({graphicsQuality:'low',audio:false,reducedMotion:true,guide:false}));});
 await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173');await page.locator('[data-action="new"]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();
 assert.equal(await page.evaluate(()=>__AGER__.graphics().budget),'economy');assert.equal(await page.evaluate(()=>__AGER__.snapshot().map.width),96);
 await page.waitForFunction(()=>__AGER__.graphics().frames>0);await page.locator('[data-panel="settings"]').first().click();assert.equal(await page.locator('#graphics-setting').inputValue(),'low');
 await page.locator('#graphics-setting').selectOption('canvas');await page.reload();await page.locator('[data-action="new"]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();assert.equal(await page.evaluate(()=>__AGER__.graphics().mode),'canvas');
 await page.locator('[data-panel="settings"]').first().click();await page.locator('#graphics-setting').selectOption('auto');await page.reload();await page.locator('[data-action="new"]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();assert.equal(await page.evaluate(()=>__AGER__.graphics().mode),'webgl');
 assert.deepEqual(errors,[]);console.log('Graphics settings PASS: bounded lightweight3D, persistent2Dfallback and restored adaptive3D.');
}finally{await browser.close();}
