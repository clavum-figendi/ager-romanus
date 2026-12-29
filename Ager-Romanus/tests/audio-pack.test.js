import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {AUDIO_PACK} from '../src/audio-pack-data.js';

test('thirty-four embedded recordings are the bytes of the intake record, with their licences',async()=>{
 const intake=JSON.parse(await readFile(new URL('../assets/audio-0ad/intake.json',import.meta.url),'utf8'));
 assert.equal(Object.keys(AUDIO_PACK).length,34);
 for(const f of intake.files)if(f.path.startsWith('music/')){assert.match(f.original.sha256,/^[0-9a-f]{64}$/);assert.ok(f.bytes<f.original.bytes&&f.encoding&&f.lufs<0,f.path);}
 for(const asset of Object.values(AUDIO_PACK)){const raw=await readFile(new URL('../assets/audio-0ad/'+asset.path,import.meta.url)),embedded=Buffer.from(asset.url.split(',')[1],'base64'),entry=intake.files.find(f=>f.path===asset.path);assert.equal(raw.subarray(0,4).toString(),'OggS');assert.deepEqual(embedded,raw);assert.equal(createHash('sha256').update(raw).digest('hex'),entry.sha256);assert.equal(asset.sha256,entry.sha256);assert.ok(entry.url.includes(intake.commit));}
 const notice=await readFile(new URL('../docs/licenses/0ad-audio.txt',import.meta.url),'utf8');assert.match(notice,/Wildfire Games/);assert.match(notice,/creativecommons.org\/licenses\/by-sa\/3.0/);
});
test('source package closes original audio assets and does not include browser/download caches',()=>{
 const paths=JSON.parse(execFileSync('python3',['-c','import json; from tools.package import source_files,ROOT; print(json.dumps([str(p.relative_to(ROOT)) for p in source_files()]))'],{encoding:'utf8'}));
 for(const a of Object.values(AUDIO_PACK))assert.ok(paths.includes('assets/audio-0ad/'+a.path),a.path);
 for(const file of ['assets/situations/intake.json','assets/situations/town/ostia.ogg','src/situation-recordings.js','tools/build-situation-sounds.mjs','assets/field-sounds/intake.json','src/field-recordings.js','tools/build-field-sounds.py'])assert.ok(paths.includes(file),file);
 const operator=JSON.parse(execFileSync('python3',['-c',"import json;from tools.package import operator_sources,ROOT;print(json.dumps(list(operator_sources(ROOT/'game',ROOT/'sounds',ROOT/'server'))))"],{encoding:'utf8'}));
 assert.ok(operator.includes('assets/field-sounds/intake.json'));
 assert.ok(paths.includes('assets/audio-0ad/LICENSE.txt'));assert.ok(paths.includes('assets/audio-0ad/intake.json'));assert.ok(paths.includes('tools/build-audio-pack.py'));assert.ok(paths.every(p=>!p.includes('node_modules/')&&!p.endsWith('.rsave')&&!p.includes('research/engine-reference-study/')));
});
