import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {writeFile,mkdir} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage();await page.route('**/scene-previews',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>Local building models</title>'}));await page.goto('http://127.0.0.1:4173/scene-previews');
 await page.setContent('<script type="importmap">{"imports":{"fflate":"/vendor/fflate.js","three":"/vendor/three.module.js"}}</script>');
 const result=await page.evaluate(async()=>{const module=await import('/src/scene-renderer.js');if(typeof module.createBuildingPreview!=='function')return{available:false};await module.createBuildingPreviewAsync('well');
  const types=['housing','temple','market','granary','well','clinic','firewatch','smithy','quarry','mine','landing','pasture','forester','workshop','forum','farm','road'];const start=performance.now(),timings=[];const urls=types.map(t=>{const a=performance.now(),url=module.createBuildingPreview(t);timings.push({type:t,ms:performance.now()-a});return url;});const elapsed=performance.now()-start;
  const cached=urls[4]===module.createBuildingPreview('well'),alias=urls[4]===module.createBuildingPreview('custom',144,{custom:{visual:'well'}});
  const duplicatePairs=[];for(let a=0;a<urls.length;a++)for(let b=a+1;b<urls.length;b++)if(urls[a]===urls[b])duplicatePairs.push([types[a],types[b]]);
  const images=await Promise.all(urls.map(src=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>{const c=document.createElement('canvas');c.width=image.naturalWidth;c.height=image.naturalHeight;const ctx=c.getContext('2d');ctx.drawImage(image,0,0);const pixels=ctx.getImageData(0,0,c.width,c.height).data;resolve({width:c.width,height:c.height,nonempty:pixels.some((v,i)=>i%4===3&&v>0)});};image.onerror=()=>reject(new Error('Preview image failed to decode'));image.src=src;})));
  module.disposeBuildingPreviews();return{available:true,types,urls,elapsed,timings,cached,alias,duplicatePairs,images};});
 assert.equal(result.available,true,'local building illustration API is exported');assert.equal(result.cached,true);assert.equal(result.alias,true);
 // The imported workshop and smithy intentionally share rome_workshop (scene-art.js).
 assert.deepEqual(result.duplicatePairs,[['smithy','workshop']]);assert.equal(new Set(result.urls).size,result.types.length-1);assert.ok(result.urls.every(s=>s.startsWith('data:image/png;base64,')));assert.ok(result.images.every(i=>i.width===144&&i.height===144&&i.nonempty));
 await mkdir('artifacts/scene-buildings',{recursive:true});for(let i=0;i<result.types.length;i++)await writeFile(`artifacts/scene-buildings/${result.types[i]}.png`,Buffer.from(result.urls[i].split(',')[1],'base64'));await writeFile('artifacts/scene-previews-receipt.json',JSON.stringify(result,null,2));console.log({count:result.urls.length,elapsedMs:result.elapsed,cached:result.cached,alias:result.alias});
}finally{await browser.close();}
