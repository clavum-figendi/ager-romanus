// Hosted 4.8.1 trade strip, with desktop scrollbars enabled.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch();
try{
 const page=await browser.newPage({viewport:{width:1024,height:768}});
 page.setDefaultTimeout(120000);
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>localStorage.setItem('ager-romanus.settings.v1',JSON.stringify({guide:false,graphicsQuality:'canvas'})));
 await page.goto('http://127.0.0.1:4173');
 await page.locator('[data-action="new"]').click();
 await page.locator('dialog.campaign-briefing .cta').click();
 await page.evaluate(()=>{
  const b=document.createElement('button');
  b.dataset.panel='region';document.body.append(b);b.click();b.remove();
 });
 const tabs=page.locator('#hub-tabs');
 await tabs.locator('button').first().waitFor();
 const widths=await tabs.evaluate(el=>[el.scrollWidth,el.clientWidth,el.children.length]);
 console.log('Trade tab strip at 1024px',widths);
 assert.ok(widths[2]>1&&widths[1]>0&&widths[0]<=widths[1]+1);
 // Narrow the same strip to exercise wheel navigation without triggering
 // the mobile menu that replaces the tabs at small viewport sizes.
 const wheel=await tabs.evaluate(el=>{
  el.style.setProperty('max-width','260px','important');
  el.scrollLeft=0;
  const dispatch=opts=>el.dispatchEvent(new WheelEvent('wheel',{cancelable:true,deltaY:4,deltaMode:1,...opts}));
  const shift=dispatch({shiftKey:true}),horizontal=dispatch({deltaX:5});
  const vertical=dispatch({});
  return {shift,horizontal,vertical,scroll:el.scrollLeft};
 });
 assert.deepEqual(wheel,{shift:true,horizontal:true,vertical:false,scroll:64});
 // A figure half typed while another part of the plan is chosen: the page is drawn anew around it, once and whole.
 await page.evaluate(()=>{const b=document.createElement('button');b.dataset.panel='realm:markets';document.body.append(b);b.click();b.remove();});
 const markets=page.locator('[data-action="realm-market"]'),field=page.locator('#realm-plan input[type="number"]:not([disabled])').first();
 search:for(let i=0;i<await markets.count();i++){
  await markets.nth(i).evaluate(b=>b.click());
  for(const name of await page.locator('#realm-plan select').evaluateAll(all=>all.map(s=>s.name)))for(let o=0;o<9;o++){
   if(await field.count())break search;
   await page.evaluate(([name,o])=>{const s=document.querySelector(`#realm-plan select[name="${name}"]`);if(s?.options[o]&&!s.options[o].disabled){s.selectedIndex=o;s.dispatchEvent(new Event('change',{bubbles:true}));}},[name,o]);
  }
 }
 await field.click();await page.keyboard.type('5');
 await page.evaluate(()=>document.querySelector('#realm-plan select').dispatchEvent(new Event('change',{bubbles:true})));
 assert.equal(await page.locator('#fault-note').count(),0,'the page could be drawn');assert.equal(await page.locator('#realm-plan').count(),1);
 assert.deepEqual(errors,[]);
 console.log('Trade tabs and wheel PASS');
}finally{await browser.close();}
