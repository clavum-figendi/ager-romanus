import { oldTown } from './helpers/free-page.mjs';
import {classicRules, advancedControl} from './browser-fixture-navigation.mjs';
import assert from 'node:assert/strict';import {chromium} from 'playwright';
const {createCampaignHttpServer,loadServerCampaign}=await import(process.env.AGER_PACKAGED_SERVER==='1'?'../../Ager-Romanus-server/server.mjs':'../src/server.js');

const server=createCampaignHttpServer({campaign:await loadServerCampaign({slots:2,seed:240,expanded:true}),allowedOrigins:['http://127.0.0.1:4173']});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch();try{
 const contexts=await Promise.all([browser.newContext({viewport:{width:1440,height:1000}}),browser.newContext({viewport:{width:1440,height:1000}})]);const pages=await Promise.all(contexts.map(c=>c.newPage()));
 for(const page of pages){
  page.setDefaultTimeout(90000);
  if(process.env.AGER_CANVAS==='1')await page.addInitScript(()=>localStorage.setItem('ager-romanus.settings.v1',JSON.stringify({guide:false,graphicsQuality:'canvas'})));
 }
 for(let i=0;i<2;i++){
  const p=pages[i];await p.goto('http://127.0.0.1:4173');await classicRules(p);await oldTown(p);await p.locator('[data-action=new]').click();await p.locator('dialog.campaign-briefing .cta').click();await p.locator('[data-panel=settings]').first().click();
  await (await advancedControl(p,'[data-action=network-panel]')).click({timeout:3000,noWaitAfter:true});await p.locator('#network-url').fill('http://127.0.0.1:'+server.address().port);await p.locator('#network-name').fill('Administrator '+i);await p.locator('[data-action=network-connect]').click();
  await p.waitForFunction(()=>document.querySelector('#network-status')?.textContent.includes('Connected'));
 }
 await pages[0].locator('#trade-buyer').selectOption('1');await pages[0].locator('#trade-quantity').fill('100');await pages[0].locator('[data-action=network-propose]').click();
 await pages[1].waitForSelector('[data-network-accept="contract-0"]');await pages[1].locator('[data-network-accept="contract-0"]').click();
 await pages[0].waitForFunction(()=>document.querySelector('#modal-body').textContent.includes('transit'));
 await pages[0].locator('[data-action=network-advance]').click();
 await pages[1].waitForFunction(()=>__AGER__.snapshot().day===6);
 assert.equal(await pages[1].evaluate(()=>__AGER__.snapshot().grain),4900);
 assert.equal(await pages[0].evaluate(()=>__AGER__.snapshot().grain),4700);
 await pages[1].reload();await classicRules(pages[1]);await oldTown(pages[1]);await pages[1].locator('[data-action=new]').click();await pages[1].locator('dialog.campaign-briefing .cta').click();await pages[1].locator('.rail [data-panel=settings]').click();await (await advancedControl(pages[1],'[data-action=network-panel]')).click();await pages[1].locator('[data-action=network-reconnect]').click();
 await pages[1].waitForFunction(()=>__AGER__.snapshot().day===6);
 assert.equal(await pages[1].evaluate(()=>__AGER__.snapshot().grain),4900);
 console.log('Multiplayer browser PASS: independent slots, join, real finite grain offer/accept/travel, shared clock, reload/reconnect.');
}finally{await browser.close();await new Promise(r=>server.close(r));}
