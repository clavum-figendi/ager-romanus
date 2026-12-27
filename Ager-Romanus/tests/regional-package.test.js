import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {civilopediaPanel} from '../src/civilopedia-ui.js';

test('regional sources retain licenses and discoverable adaptation credits',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../ASSET-MANIFEST.json',import.meta.url),'utf8'));
 for(const id of ['data.regional-relief','data.itiner-e']){
  const item=manifest.assets.find(a=>a.id===id);assert.ok(item,id);
  assert.ok(item.redistributionPermission&&item.attributionRequired);
  assert.ok(readFileSync(new URL('../'+item.licenseFile,import.meta.url),'utf8').length>100);
 }
 const html=civilopediaPanel('art');
 assert.ok(readFileSync(new URL('../tools/build.mjs',import.meta.url),'utf8').includes('docs/licenses/regional-geography.txt'),'standalone build must embed regional source notices');
 for(const text of ['Itiner-e','Copernicus','USGS','NOAA','resampled'])assert.ok(html.includes(text),text);
});

test('source and operator packages include geography originals and generated datasets',()=>{
 const code="import runpy,json,pathlib;d=runpy.run_path('tools/package.py');r=d['ROOT'];print(json.dumps({'source':[str(p.relative_to(r)) for p in d['source_files']()],'operator':list(d['operator_sources'](pathlib.Path('client.html'),pathlib.Path('sounds.js'),pathlib.Path('server.mjs')))}))";
 const result=spawnSync('python3',['-c',code],{cwd:new URL('..',import.meta.url),encoding:'utf8'});
 assert.equal(result.status,0,result.stderr);const data=JSON.parse(result.stdout);
 for(const name of ['assets/geography/terrain-intake.json','assets/geography/road-source-subset.json']){
  assert.ok(data.source.includes(name),name);assert.ok(data.operator.includes(name),name);
 }
 assert.equal(data.source.filter(p=>p.startsWith('assets/geography/terrain/')&&p.endsWith('.png')).length,9);
 assert.ok(data.source.includes('tests/regional-harness.html'),'isolated browser harness must survive source packaging');
 for(const name of ['data/regional-terrain.js','data/regional-road-candidates.js','regional-geography-LICENSE.txt'])assert.ok(data.operator.includes(name),name);
 assert.ok(!data.source.some(p=>p.endsWith('.gpkg')),'research database is not a runtime asset');
});
