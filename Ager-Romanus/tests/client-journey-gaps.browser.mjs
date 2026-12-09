// Deliberately strict acceptance checks.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {writeFile} from 'node:fs/promises';
const out='artifacts/client-journey',results=[];
const browser=await chromium.launch({headless:true});
const check=async(name,fn)=>{try{const data=await fn();results.push({name,status:'PASS',data});console.log('PASS',name,JSON.stringify(data));}catch(e){results.push({name,status:'FAIL',error:e.message});console.log('FAIL',name,e.message);}};
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(45000);
 await page.addInitScript(()=>localStorage.setItem('ager-romanus.settings.v1',JSON.stringify({graphicsQuality:'low',audio:false,reducedMotion:true,guide:false})));
 await page.goto('http://127.0.0.1:4173');await page.locator('[data-action="new"]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();await page.waitForFunction(()=>__AGER__.graphics().frames>0);
 const hash=await page.evaluate(()=>__AGER__.hash());
 await check('atlas keyboard zoom must not change retained city camera',async()=>{
  const well=await page.evaluate(()=>__AGER__.snapshot().map.tiles.find(t=>t.building?.type==='well').id),a=await page.evaluate(id=>__AGER__.screenForTile(id),well);
  await page.locator('[data-view-level="world"]').click();await page.locator('#atlas').focus();await page.keyboard.press('+');await page.locator('[data-view-level="city"]').click();const b=await page.evaluate(id=>__AGER__.screenForTile(id),well);
  results.push({evidence:'camera',before:a,after:b});assert.deepEqual(b,a,'City camera changed while zooming the focused WORLD atlas');return {a,b};
 });
 await check('normal trade panel must not force reconstruction disclaimers',async()=>{
  await page.locator('.rail [data-hub="trade"]').click();if(await page.locator('#hub-tabs [data-panel="region"]').count())await page.locator('#hub-tabs [data-panel="region"]').click();const text=await page.locator('#modal-body').innerText();await page.screenshot({path:out+'/finding-region-disclaimer.png'});await page.keyboard.press('Escape');results.push({evidence:'region',text});assert.ok(!text.includes('Geography and numerical parameters are gameplay abstractions.'),'Region panel forces geography/numerical disclaimer instead of optional provenance');return {text};
 });
 await check('retained detailed historical claims must be reachable within Civilopedia',async()=>{
  await page.locator('.rail [data-hub="records"]').click();if(await page.locator('#hub-tabs [data-panel="history"]').count())await page.locator('#hub-tabs [data-panel="history"]').click();const ids=await page.locator('#modal-body [data-history]').evaluateAll(es=>es.map(e=>e.dataset.history));const topics=[];
  for(const id of ids){await page.locator(`#modal-body [data-history="${id}"]`).click();topics.push({id,text:await page.locator('#modal-body').innerText(),claims:await page.locator('#modal-body [data-claim-id]').count()});if(id==='agriculture')await page.screenshot({path:out+'/finding-civilopedia-sources.png'});await page.locator('[data-action="all-history"]').click();}
  await page.keyboard.press('Escape');results.push({evidence:'all-civilopedia-topics',topics});assert.ok(topics.some(t=>t.claims>0||/Claim register|source bias|evidence classifications/i.test(t.text)),'No topic offers the retained 1.1 claim register, evidence classification or source-bias records');return {topics:topics.map(t=>t.id)};
 });
 assert.equal(await page.evaluate(()=>__AGER__.hash()),hash);
}finally{await browser.close();await writeFile(out+'/gap-results.json',JSON.stringify(results,null,2));}
if(results.some(r=>r.status==='FAIL'))process.exitCode=1;
