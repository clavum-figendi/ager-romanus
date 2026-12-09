import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {CampaignServer} from '../src/network.js';
import {createCampaignHttpServer} from '../src/server.js';
import {immersiveContent} from '../src/immersive-campaign.js';
import {browserCampaignContent} from './browser-multiplayer-fixture.mjs';
import {classicRules,advancedControl} from './browser-fixture-navigation.mjs';
const base='http://127.0.0.1:4173';
const browser=await chromium.launch();
try {
 for(const [label,content,connected] of [['old',immersiveContent(),false],['equivalent',browserCampaignContent(),true]]) {
  const campaign=new CampaignServer({options:{content}}),server=createCampaignHttpServer({campaign,allowedOrigins:[base]});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const context=await browser.newContext(),page=await context.newPage(),requests=[];
  try {
   await page.addInitScript(()=>localStorage.setItem('ager-romanus.settings.v1',JSON.stringify({graphicsQuality:'canvas',audio:false})));
   await page.goto(base);await classicRules(page);await page.locator('[data-action=new]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();
   const clientHash=await page.evaluate(()=>__AGER__.snapshot().contentHash);
   await page.locator('[data-panel=settings]').first().click();await(await advancedControl(page,'[data-action=network-panel]')).click();
   const origin='http://127.0.0.1:'+server.address().port;
   page.on('request',r=>{if(r.url().startsWith(origin))requests.push(new URL(r.url()).pathname);});
   await page.locator('#network-url').fill(origin);await page.locator('[data-action=network-connect]').click();
   await page.waitForFunction(()=>/Connected|different/.test(document.querySelector('#modal')?.textContent),null,{timeout:10000});
   const status=await page.locator('#modal').textContent();
   assert.equal(requests.includes('/join'),connected);assert.equal(content.hash===clientHash,connected);
   console.log(JSON.stringify({label,fixtureHash:content.hash,clientHash,requests,status}));
  } finally {await context.close();await new Promise(r=>server.close(r));}
 }
} finally {await browser.close();}
