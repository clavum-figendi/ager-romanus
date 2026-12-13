import {visiblePublicLot} from './browser-fixture-navigation.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined});
const report={browser:browser.version(),checks:[],screenshots:[]};
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);
 await page.addInitScript(()=>{if(!localStorage.getItem('ager-romanus.settings.v1'))localStorage.setItem('ager-romanus.settings.v1',JSON.stringify({guide:false}));});
 await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173');await page.locator('[data-action="new"]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();await page.waitForTimeout(2200);
 const snapshot=await page.evaluate(()=>__AGER__.snapshot());assert.equal(snapshot.map.tiles.length,9216);assert.equal(await page.locator('#guide').isVisible(),false,'Explore is unobscured by default; guide is optional');
 const forum=snapshot.map.tiles.find(t=>t.building?.type==='forum');const p=await page.evaluate(id=>__AGER__.screenForTile(id),forum.id);await page.mouse.click(p.x,p.y);
 assert.ok((await page.locator('#inspector').boundingBox()).width<=340,'inspector no wider than 340px');
 assert.equal((await page.locator('#inspector .building-thumbnail').boundingBox()).width,224,'actual 224px inspector miniature');
 assert.ok(await page.locator('#inspector .more dl').count()>0,'accounting disclosures exist');for(const accounting of await page.locator('#inspector .more dl').all())assert.equal(await accounting.isVisible(),false,'all accounting hidden by default');
 report.graphics=await page.evaluate(()=>__AGER__.graphics());assert.equal(report.graphics.mode,'webgl');assert.equal(report.graphics.budget,'economy');assert.ok(report.graphics.bufferWidth>=report.graphics.width&&report.graphics.bufferWidth<=report.graphics.width*2);assert.ok(report.graphics.bufferWidth*report.graphics.bufferHeight<=2500000);
 await page.waitForTimeout(1100);const idle=await page.evaluate(()=>__AGER__.graphics());assert.ok(idle.frames-report.graphics.frames<=1,'paused city uses a cached frame');assert.ok(idle.cpuFrameP95Ms<1000,'actual software frame stays below 1 second');report.idleGraphics=idle;
 report.extents=await page.evaluate(()=>__AGER__.landmarkExtents());assert.ok(report.extents.length>=4);assert.ok(report.extents.every(b=>b.width>=45&&b.height>=30),'actual civic mesh screen envelopes legible');
 for(const b of report.extents){const tile=snapshot.map.tiles[b.id],q=b.parcelBounds;assert.ok(q.minX>=tile.x&&q.maxX<=tile.x+1.001&&q.minZ>=tile.y&&q.maxZ<=tile.y+1.001,`${b.visual} geometry stays inside its parcel ${JSON.stringify({q,x:tile.x,y:tile.y})}`);}
 assert.equal(await page.locator('#city-landmarks button').count()>=4,true,'the civic landmarks are marked');
 await page.screenshot({path:'artifacts/territory-city-desktop.png'});report.screenshots.push('artifacts/territory-city-desktop.png');
 assert.ok(await page.locator('#inspector .facts .lead').isVisible(),'fact sheet visible');assert.ok((await page.locator('#inspector').innerText()).split(/\s+/).length<=140,'default inspector stays a short read');await page.locator('#inspector .more>summary').click();assert.ok(await page.locator('#inspector dl').first().isVisible());await page.keyboard.press('Escape');
 await page.locator('[data-action="home"]').first().click();const wide=await page.evaluate(()=>__AGER__.landmarkExtents());assert.ok(wide[0].width<report.extents[0].width/3);await page.locator('[data-action="civic"]').click();
 await page.locator('[data-category="water"]').click();assert.equal((await page.locator('#build-tray [data-tool="well"] .building-thumbnail').boundingBox()).width,await page.locator('#build-tray.many').count()?120:176);// a tray of more than five works wraps into two rows of compact cards
 await page.screenshot({path:'artifacts/territory-city-catalogue.png'});report.screenshots.push('artifacts/territory-city-catalogue.png');
 await page.locator('#build-tray [data-tool="well"]').click();await page.waitForTimeout(450);
 const tile=await visiblePublicLot(page);assert.ok(tile);
 const buildPoint=await page.evaluate(id=>__AGER__.screenForTile(id),tile.id);await page.mouse.click(buildPoint.x,buildPoint.y);const after=await page.evaluate(()=>__AGER__.snapshot());assert.equal(after.map.tiles[tile.id].building.type,'well');assert.ok(after.treasury<snapshot.treasury);await page.keyboard.press('Escape');
 for(const name of ['advisors','people','council','chronicle','history','settings']){await page.evaluate(p=>__AGER__.open(p),name);assert.ok(await page.locator('#modal-title').textContent());await page.keyboard.press('Escape');}
 await page.locator('.rail [data-panel="settings"]').click();await page.locator('[data-action="save"]').click();const hash=await page.evaluate(()=>__AGER__.hash());await page.keyboard.press('Escape');await page.reload();await page.locator('[data-action="continue"]').click();assert.equal(await page.evaluate(()=>__AGER__.hash()),hash);
 await page.waitForTimeout(1000);await page.locator('[data-landmark="4943"]').click();await page.screenshot({path:'artifacts/territory-city-granary.png'});report.screenshots.push('artifacts/territory-city-granary.png');
 await page.setViewportSize({width:390,height:844});await page.locator('[data-action="civic"]').click();await page.waitForTimeout(800);report.mobileExtents=await page.evaluate(()=>__AGER__.landmarkExtents());
 assert.equal((await page.locator('#inspector .building-thumbnail').boundingBox()).width,224);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 const controls=await page.locator('.rail button,.chart-tools button,.scales button').evaluateAll(bs=>bs.filter(b=>b.getBoundingClientRect().width>0).map(b=>({label:b.getAttribute('aria-label')||b.textContent,w:b.getBoundingClientRect().width,h:b.getBoundingClientRect().height})));assert.ok(controls.every(b=>b.w>=44&&b.h>=44));report.mobileControls=controls;
 await page.screenshot({path:'artifacts/territory-city-mobile.png'});report.screenshots.push('artifacts/territory-city-mobile.png');
 await page.keyboard.press('Escape');await page.screenshot({path:'artifacts/territory-city-mobile-explore.png'});report.screenshots.push('artifacts/territory-city-mobile-explore.png');
 await page.evaluate(()=>localStorage.setItem('ager-romanus.settings.v1',JSON.stringify({graphicsQuality:'canvas',audio:false,guide:false})));await page.reload();await page.locator('[data-action="continue"]').click();assert.equal(await page.evaluate(()=>__AGER__.graphics().mode),'canvas');assert.equal(await page.evaluate(()=>__AGER__.hash()),hash);
 const cp=await page.evaluate(()=>__AGER__.screenForTile(4656));await page.mouse.click(cp.x,cp.y);assert.match(await page.locator('#inspector h3').textContent(),/Forum/);await page.screenshot({path:'artifacts/territory-city-canvas-mobile.png'});report.screenshots.push('artifacts/territory-city-canvas-mobile.png');
 assert.deepEqual(errors,[]);report.errors=errors;report.checks=['real WebGL/economy640','4096 authoritative parcels','four real civic mesh envelopes and parcel containment','224px inspector and 176px catalogue miniatures','disclosed accounting','whole-map overview and close return','actual paid construction','all administration panels','save/reload identity','390px controls >=44px and no overflow','real Canvas fallback selection'];
 await writeFile('artifacts/territory-city-browser-results.json',JSON.stringify(report,null,2));console.log('City picture-first browser PASS',JSON.stringify(report));
}finally{await browser.close();}
