import { farmPlan } from './helpers/free-page.mjs';
import {setToggle} from './browser-fixture-navigation.mjs';
import {selectOverlay} from './browser-fixture-navigation.mjs';
// Canvas fallback lifecycle regression. Production module bytes are unmodified;
// a test-only draw observer calls through to the original real Canvas2D draw.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
const url=process.env.GAME_URL||'http://127.0.0.1:4173';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const sourceHash=hash(await readFile(new URL('../src/scene-renderer.js',import.meta.url)));
assert.equal(hash(Buffer.from(await (await fetch(url+'/src/scene-renderer.js')).arrayBuffer())),sourceHash,'Live server must serve the tested source');
const browser=await chromium.launch({headless:true}),results=[];
try{
 for(const initialPreference of [false,true]){
  const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(45000);
  await page.addInitScript(preference=>localStorage.setItem('ager-romanus.settings.v1',JSON.stringify({graphicsQuality:'canvas',audio:false,reducedMotion:preference,guide:false})),initialPreference);
  await page.goto(url);await page.locator('[data-action="new"]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();
  assert.equal(await page.evaluate(()=>__AGER__.graphics().mode),'canvas');
  await page.evaluate(async()=>{
   const {Renderer}=await import('/src/renderer.js'),draw=Renderer.prototype.draw;
   window.__canvasMotion={renderer:null,samples:[]};
   Renderer.prototype.draw=function(time){
    if(this.canvas.id==='world'){window.__canvasMotion.renderer=this;window.__canvasMotion.samples.push({time,reduced:this.reducedMotion});}
    return draw.call(this,time);
   };
  });
  await selectOverlay(page,'ownership');
  await page.waitForFunction(()=>window.__canvasMotion.renderer!==null);
  assert.equal(await page.evaluate(()=>__canvasMotion.renderer.ctx===document.querySelector('#world').getContext('2d')),true);
  let checks=0,cycles=0;
  async function expectMotion(reduced,label){
   assert.equal(await page.evaluate(()=>__canvasMotion.renderer.reducedMotion),reduced,label);
   await page.evaluate(()=>{__canvasMotion.samples=[];});
   if(reduced){
    await page.waitForTimeout(130);
    const samples=await page.evaluate(()=>__canvasMotion.samples);
    assert.ok(samples.every(s=>s.reduced&&s.time===0),label+': no animated Canvas draw while reduced/hidden/paused');
   }else{
    await page.waitForFunction(()=>__canvasMotion.samples.some(s=>!s.reduced&&s.time>0));
   }
   checks++;
  }
  async function setPaused(paused){
   const current=(await page.locator('#pause').getAttribute('aria-label'))==='Resume';
   if(current!==paused)await page.locator('#pause').click();
   assert.equal(await page.locator('#pause').getAttribute('aria-label'),paused?'Resume':'Pause');
  }
  async function setPreference(preference){
   await page.locator('[data-panel="settings"]').first().click();await setToggle(page,'#motion-setting',preference);await page.keyboard.press('Escape');
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('ager-romanus.settings.v1')).reducedMotion),preference);
  }
  for(const paused of [true,false]){
   await setPaused(paused);await expectMotion(initialPreference||paused,'City initial');
   const before=paused?await page.evaluate(()=>__AGER__.hash()):null;
   for(let cycle=0;cycle<3;cycle++){
    for(const level of ['hinterland','world']){
     if(level==='hinterland')await farmPlan(page);else await page.locator(`[data-view-level="${level}"]`).click();assert.equal(await page.locator('#world').isVisible(),false);assert.equal(await page.locator(level==='hinterland'?'#hinterland':'#atlas').isVisible(),true);
     assert.equal(await page.evaluate(()=>__canvasMotion.renderer.visible),false);await expectMotion(true,level);
    }
    await page.locator('[data-view-level="city"]').click();assert.equal(await page.locator('#world').isVisible(),true);
    assert.equal(await page.evaluate(()=>__canvasMotion.renderer.visible),true);await expectMotion(initialPreference||paused,'Return to City');cycles++;
   }
   if(paused)assert.equal(await page.evaluate(()=>__AGER__.hash()),before,'Paused navigation preserves authority');
   await farmPlan(page);
   await setPreference(!initialPreference);await expectMotion(true,'Hidden changed preference');
   await page.locator('[data-view-level="city"]').click();await expectMotion(!initialPreference||paused,'Return with latest preference');
   await page.locator('[data-view-level="world"]').click();
   await setPreference(initialPreference);await expectMotion(true,'Hidden restored preference');
   await page.locator('[data-view-level="city"]').click();await expectMotion(initialPreference||paused,'Return with restored preference');
  }
  assert.deepEqual(errors,[]);results.push({initialPreference,cycles,checks,pageErrors:errors.length,realCanvas2D:true});await page.close();
 }
 assert.equal(hash(Buffer.from(await (await fetch(url+'/src/scene-renderer.js')).arrayBuffer())),sourceHash);
 console.log(JSON.stringify({status:'PASS',sourceHash,results}));
}finally{await browser.close();}
