import { oldTown } from './helpers/free-page.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const out=new URL('../artifacts/territory-targets/',import.meta.url);await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--disable-gpu']});
try{
 const page=await browser.newPage(),failures=[],measurements=[];
 await page.goto('http://127.0.0.1:4173');await page.waitForFunction(()=>window.__AGER__);await oldTown(page);await page.click('[data-action="new"]');await page.getByRole('button',{name:/^Enter /,exact:true}).click();await page.locator('#welcome').waitFor({state:'hidden'});
 for(const width of [1440,390]){
  await page.setViewportSize({width,height:width===390?844:900});
  for(const level of ['city','world']){
   await page.click(`[data-view-level="${level}"]`);
   const selectors=level==='city'?['#lens-toggle',...['zoom-in','zoom-out','civic','home'].map(action=>`.chart-tools [data-action="${action}"]`)]:['#atlas-location','.scales [data-action="scale-world"]','.chart-tools [data-action="zoom-in"]','.chart-tools [data-action="zoom-out"]'];
   for(const selector of selectors){
    const result=await page.locator(selector).evaluate(el=>{const r=el.getBoundingClientRect();return {width:r.width,height:r.height,hits:[.15,.5,.85].flatMap(fy=>[.15,.5,.85].map(fx=>{const hit=document.elementFromPoint(r.x+r.width*fx,r.y+r.height*fy);return hit===el||el.contains(hit);} ))};});
    measurements.push({viewport:width,level,selector,...result});if(result.width<44||result.height<44||result.hits.some(v=>!v))failures.push({viewport:width,level,selector,...result});
   }
   if(level==='world'&&width===390){
    const before=await page.evaluate(()=>__AGER__.regional().camera.zoom);
    const box=await page.locator('.chart-tools [data-action="zoom-in"]').boundingBox();await page.mouse.click(box.x+box.width/2,box.y+box.height*.85);
    if(await page.evaluate(()=>__AGER__.regional().camera.zoom)<=before)failures.push({reason:'lower-half zoom-in click intercepted'});
   }
   if(level==='world'){
    await page.locator('#atlas-location').selectOption('roma');
    for(const selector of ['#atlas-location','.scales [data-action="scale-world"]']){
     const clear=await page.locator(selector).evaluate(el=>{const r=el.getBoundingClientRect();return [.15,.5,.85].every(y=>[.15,.5,.85].every(x=>{const hit=document.elementFromPoint(r.x+r.width*x,r.y+r.height*y);return hit===el||el.contains(hit);}));});
     if(!clear)failures.push({viewport:width,selector,reason:'selected place inspector obscures control'});
    }
    const outward=await page.locator('.scales [data-action="scale-world"]').boundingBox();await page.mouse.click(outward.x+outward.width/2,outward.y+outward.height/2);
    if(await page.evaluate(()=>__AGER__.regional().level)!=='world')failures.push({viewport:width,reason:'selected-state World click intercepted'});
    else await page.click('.scales [data-view-level="world"]');
   }
   await page.screenshot({path:new URL(`${width}-${level}.png`,out).pathname});
  }
 }
 await writeFile(new URL('result.json',out),JSON.stringify({measurements,failures},null,2));assert.deepEqual(failures,[]);console.log('Persistent controls have44px targets with unobstructed sampled hit areas.');
}finally{await browser.close();}
