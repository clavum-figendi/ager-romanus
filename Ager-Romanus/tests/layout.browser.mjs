import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true});
const out='artifacts/layout';await mkdir(out,{recursive:true});
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[],measurements=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>localStorage.setItem('ager-romanus.settings.v1',JSON.stringify({graphicsQuality:'canvas',audio:false,guide:false})));
 await page.goto('http://127.0.0.1:4173');await page.locator('[data-action="new"]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();
 for(const viewport of [{width:1280,height:720},{width:390,height:844}]){
  await page.setViewportSize(viewport);
  const controls=await page.locator('.rail button').evaluateAll(buttons=>buttons.map(b=>{const r=b.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {panel:b.dataset.panel,x:r.x,y:r.y,width:r.width,height:r.height,clear:hit===b||b.contains(hit)};}));
  measurements.push({viewport,controls});
  await writeFile(out+'/layout.json',JSON.stringify({measurements,errors},null,2));
  for(const c of controls){assert.ok(c.width>=44&&c.height>=44,`${viewport.width} ${c.panel} target >=44px`);assert.ok(c.x>=0&&c.x+c.width<=viewport.width&&c.y>=0&&c.y+c.height<=viewport.height,`${viewport.width} ${c.panel} inside viewport`);assert.ok(c.clear,`${viewport.width} ${c.panel} unobstructed`);}
  await page.locator('.rail [data-panel="settings"]').click();
  await page.waitForTimeout(300);
  const modal=await page.locator('#modal').boundingBox();
  measurements.at(-1).modal=modal;
  assert.ok(modal.x>=0&&modal.x+modal.width<=viewport.width,'both modal edges fit');
  await page.screenshot({path:out+`/layout-settings-${viewport.width}.png`});
  await page.keyboard.press('Escape');
 }
 assert.deepEqual(errors,[]);
 await writeFile(out+'/layout.json',JSON.stringify({measurements,errors},null,2));
 console.log('Layout PASS: 1280x720 and 390x844 rail targets >=44px, viewport-contained, unobstructed; real Settings click and both modal edges fit.');
}finally{await browser.close();}
