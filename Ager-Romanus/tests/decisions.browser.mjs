import assert from 'node:assert/strict';import {chromium} from 'playwright';import {createWorld,advance,saveWorld} from '../src/sim.js';
const w=createWorld(240);advance(w,90);const id=w.decisions[0].id;
const browser=await chromium.launch();try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});await page.goto('http://127.0.0.1:4173');
 await page.locator('#import-file').setInputFiles({name:'test.rsave',mimeType:'application/json',buffer:Buffer.from(saveWorld(w))});
 await page.waitForFunction(()=>__AGER__.snapshot().day===90);await page.locator('.rail [data-panel=council]').click();
 await page.locator(`[data-decision="${id}"]`).first().click();
 assert.equal(await page.evaluate(id=>__AGER__.snapshot().decisions.some(d=>d.id===id),id),false,'Petition selection must use the actual string ID');
 console.log('Council choice UI regression passed.');
}finally{await browser.close();}
