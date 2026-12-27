import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createWorld} from '../src/sim.js';
import {panelContent} from '../src/panels.js';
import {civilopediaPanel} from '../src/civilopedia-ui.js';
import {historyFor} from '../src/history.js';
test('imported art remains separately licensed in application metadata and offline notices',async()=>{
 const m=JSON.parse(await readFile(new URL('../ASSET-MANIFEST.json',import.meta.url),'utf8')),a=m.assets.find(a=>a.id==='art.0ad-shells');assert.ok(a);assert.equal(a.license,'CC-BY-SA-3.0');assert.match(a.author,/Wildfire Games/);assert.equal(a.manifest,'assets/0ad/source-manifest.json');
 const build=await readFile(new URL('../tools/build.mjs',import.meta.url),'utf8');assert.ok(build.includes('docs/licenses/0ad-art.txt'));assert.ok(build.includes('docs/licenses/0ad-audio.txt'));
});
test('operator distribution preserves original editable assets and source/license manifests',()=>{
 const names=JSON.parse(execFileSync('python3',['-c','import json; from tools.package import operator_sources,ROOT; print(json.dumps(list(operator_sources(ROOT/"dist/Ager Romanus.html",ROOT/"dist/Ager Romanus sounds.js",ROOT/"dist/Ager-Romanus-server.mjs"))))'],{encoding:'utf8'}));
 for(const path of ['0ad-art-LICENSE.txt','0ad-audio-LICENSE.txt','assets/0ad/source-manifest.json','assets/0ad/conversion.json','assets/0ad/originals/binaries/data/mods/public/art/meshes/structural/roman_house_a.dae','assets/audio-0ad/music/The_Governor.ogg'])assert.ok(names.includes(path),path);
 assert.ok(names.every(n=>!n.includes('research/')&&!n.endsWith('.rsave')&&!n.includes('node_modules')));
});
test('in-game credits cover adapted art and re-encoded recordings with discoverable provenance',()=>{
 const html=panelContent(createWorld(240),'credits',{});
 for(const path of ['docs/licenses','ASSET-MANIFEST.json'])assert.ok(html.includes(path),path);
 assert.match(html,/Wildfire Games/);assert.match(html,/CC BY-SA 3\.0/);assert.match(html,/Adapted: models converted/);assert.match(html,/Re-encoded at a lower bitrate/);
});
test('Civilopedia and retained art commentary no longer misattribute imported assets as original',()=>{
 const html=civilopediaPanel('art'),topic=historyFor('art');
 assert.match(html,/Wildfire Games/);assert.match(html,/creativecommons.org\/licenses\/by-sa\/3.0/);
 assert.match(topic.text,/CC BY-SA 3.0/);assert.doesNotMatch(topic.text,/Every building|no.*copyrighted music/i);
});
