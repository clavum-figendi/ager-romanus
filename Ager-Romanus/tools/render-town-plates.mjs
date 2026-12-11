// Captures each town as the game builds it, for tools/paint-town-plates.py to paint its plate from.
// The town is grown eight idle years in the simulation, shown in the built game's 3D view at its lowest tilt, and
// photographed without the interface. Needs the built game (node tools/build.mjs), Playwright and a browser:
//   node --import ./tools/playwright-system-chrome.mjs tools/render-town-plates.mjs <output dir> [scenario ...]
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright';
import * as sim from '../src/sim.js';
import {bundledContent} from '../src/bundled-content.js';
import {expandedContent} from '../src/expansion.js';
import {frontierContent} from '../src/frontier-cities.js';
import {enlargedContent} from '../src/enlarged-content.js';
import {pickCampaign} from '../tests/helpers/welcome.mjs';

const RULES={rules:'living',contractRevision:'contracts-v1',chronicleRevision:'local-v1',populationRevision:'legal-populations-v1',governanceRevision:'republican-governance-v1',settlementRevision:'settlement-v6'};
const TOWNS=['carthage-122','carteia-171','narbo-118','corinth-44','palma-123','sinope-45','lugdunum-43'],YEARS=8,SEED=3,TILT=.43,SPAN=74;
const [out='town-captures',...asked]=process.argv.slice(2),root=resolve(import.meta.dirname,'..'),game=pathToFileURL(resolve(root,'dist/Ager Romanus.html')).href;
await mkdir(out,{recursive:true});
const browser=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const id of asked.length?asked:TOWNS){
 const world=sim.createWorld(SEED,{scenario:id,content:enlargedContent(expandedContent(frontierContent(bundledContent()))),...RULES});
 sim.advance(world,YEARS*360+150);
 const context=await browser.newContext({viewport:{width:1400,height:1000}});
 await context.addInitScript(()=>localStorage.setItem('ager-romanus.settings.v1',JSON.stringify({audio:false,guide:false,graphicsQuality:'ultra'})));
 const page=await context.newPage();
 await page.goto(game);await pickCampaign(page,id);await page.locator('[data-action="new"]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();await page.locator('#welcome').waitFor({state:'hidden'});
 await page.waitForFunction(()=>window.__AGER__?.graphics()?.ready!==false,null,{timeout:120000});
 await page.evaluate(([w,tilt,span])=>{__AGER__.show(w);const forum=w.map.tiles.find(t=>t.building?.type==='forum')??w.map.tiles.find(t=>t.building);__AGER__.focus(forum.x,forum.y,span);__AGER__.orbit(Math.PI/4,tilt);},[JSON.parse(JSON.stringify(world)),TILT,SPAN]);
 await page.addStyleTag({content:'#app>*:not(#world),#toasts,#modal-backdrop,[data-ui]{display:none!important}'});
 await page.waitForTimeout(20000);
 await page.screenshot({path:resolve(out,`${id}.png`)});
 await context.close();console.log('captured',id);
}
await browser.close();
