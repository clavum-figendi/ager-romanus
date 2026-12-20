// Standalone renderer contract/art smoke test: node tests/renderer.browser.mjs
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
// Resolve the same Three.js, geography and JSON imports as the offline game.
const bundle=await build({entryPoints:[fileURLToPath(new URL('../src/renderer.js',import.meta.url))],bundle:true,format:'esm',write:false});
const server=createServer((req,res)=>{
  if(req.url==='/renderer.js'){res.setHeader('Content-Type','text/javascript');res.end(bundle.outputFiles[0].contents);}
  else {res.setHeader('Content-Type','text/html');res.end('<!doctype html>');}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await chromium.launch({headless:true});
try {
  const page=await browser.newPage({viewport:{width:1280,height:900},deviceScaleFactor:2});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}`);
  await page.setContent('<html><body style="margin:0;background:#e9e2cc"><canvas style="display:block;width:1280px;height:900px"></canvas></body></html>');
  const result=await page.evaluate(async url=>{
    const {Renderer}=await import(url);
    const types=['forum','housing','housing','temple','market','granary','well','clinic','firewatch','smithy','quarry','mine','landing','pasture','forester','workshop','farm'];
    const tiles=Array.from({length:784},(_,id)=>{
      const x=id%28,y=Math.floor(id/28), river=22+Math.sin(y*.27)*1.8;
      return {id,x,y,terrain:Math.abs(x-river)<1.6?'water':x<6&&y<15?'forest':y>19&&x<20?'field':x<6&&y>18?'hill':'grass',owner:id%4===0?'private':'public',road:(x===13||y===12)&&x<21,building:null,fertility:55+id%45};
    });
    types.forEach((type,i)=>{const x=9+i%5*2,y=8+Math.floor(i/5)*3;tiles[y*28+x].building={type,progress:100,level:1};});
    tiles[16*28+16].building={type:'granary',progress:47,level:1};
    const world={seed:240,day:44,map:{width:28,height:28,tiles},weather:'fair',herds:[]};
    const before=JSON.stringify(world);
    let selected=null,hovered=null;
    const renderer=new Renderer(document.querySelector('canvas'),{onSelect:id=>selected=id,onHover:id=>hovered=id});
    window.renderer=renderer;window.world=world;
    renderer.setWorld(world);renderer.setReducedMotion(true);
    for(const overlay of ['none','ownership','food','access','resources','density'])renderer.setOverlay(overlay);
    renderer.setOverlay('none');renderer.setTool('well');renderer.setTool(null);renderer.setSelected(null);
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    return {unchanged:before===JSON.stringify(world),point:renderer.screenForTile(12*28+13),width:renderer.canvas.width,height:renderer.canvas.height};
  },`http://127.0.0.1:${server.address().port}/renderer.js`);
  assert.equal(result.unchanged,true);
  assert.equal(result.width,2560);assert.equal(result.height,1800);
  await page.mouse.click(result.point.x,result.point.y);
  await mkdir('artifacts',{recursive:true});
  await page.screenshot({path:'artifacts/renderer.png'});
  await page.evaluate(()=>{renderer.zoomBy(1.3);renderer.setOverlay('food');renderer.setReducedMotion(false);});
  await page.waitForTimeout(120);
  await page.evaluate(()=>renderer.destroy());
  assert.deepEqual(errors,[]);
  console.log('Renderer browser smoke passed; DPR 2, all structures/overlays, immutable world, lifecycle. Screenshot: artifacts/renderer.png');
} finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
