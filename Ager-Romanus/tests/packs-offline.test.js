import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {build} from 'esbuild';import {chromium} from 'playwright';
test('offline browser bundle contains fflate and runs ZIP-mod construction, production and replay without network',async()=>{
 const root=new URL('../',import.meta.url).pathname;
 const bundle=await build({stdin:{contents:"export * from './src/packs.js';export * from './src/sim.js';",resolveDir:root,sourcefile:'offline-pack-kernel.js'},bundle:true,platform:'browser',format:'iife',globalName:'PackKernel',write:false,metafile:true});
 assert.ok(Object.keys(bundle.metafile.inputs).some(s=>s.includes('fflate')));assert.ok(Object.values(bundle.metafile.outputs).every(o=>o.imports.length===0));
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});try{
  const page=await browser.newPage(),requests=[],errors=[];page.on('request',r=>requests.push(r.url()));page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',route=>route.abort());
  await page.setContent('<!doctype html><title>Offline content test</title>');await page.addScriptTag({content:bundle.outputFiles[0].text});
  const files=['clayworks','efficient-clayworks'].map(name=>Array.from(readFileSync(new URL('../content/examples/'+name+'.rmod',import.meta.url))));
  const actual=await page.evaluate(files=>{const api=PackKernel,db=api.resolveContent(files.map(x=>api.readContentPack(new Uint8Array(x)))),w=api.createWorld(240,{scenario:'clay-colony',content:db});const result=api.command(w,{type:'build',building:'claypit',tile:319});api.advance(w,30);const replay=api.playReplay(api.exportReplay(w)),loaded=api.loadWorld(api.saveWorld(w));return {ok:result.ok,clay:w.inventory.clay,complete:w.map.tiles[319].building.progress,replay:api.stateHash(replay)===api.stateHash(w),save:api.stateHash(loaded)===api.stateHash(w)};},files);
  assert.deepEqual(actual,{ok:true,clay:26,complete:100,replay:true,save:true});assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});
