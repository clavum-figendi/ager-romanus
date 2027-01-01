import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CREDITS,RELEASE,creditsHTML,creditsMarkdown} from '../src/credits.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('CREDITS.md and the release number are the ones the game shows',()=>{
 assert.equal(read('CREDITS.md'),creditsMarkdown(),'run node tools/build-credits.mjs');
 assert.equal(JSON.parse(read('package.json')).version,RELEASE);
 assert.match(read('README.md').split('\n')[0],new RegExp(RELEASE.replaceAll('.','\\.')));
 assert.match(read('CHANGELOG.md'),new RegExp('^## '+RELEASE.replaceAll('.','\\.'),'m'));
});
test('every separately licensed asset in the manifest is credited to its author under its licence',()=>{
 const html=creditsHTML(),assets=JSON.parse(read('ASSET-MANIFEST.json')).assets;
 for(const [id,name,licence] of [['art.0ad-shells','Wildfire Games','creativecommons.org/licenses/by-sa/3.0/'],['audio.0ad-recordings','Wildfire Games','creativecommons.org/licenses/by-sa/3.0/'],['audio.seikilos-sung','Marcus Harvey','creativecommons.org/licenses/by-sa/2.5/'],['audio.seikilos-midi','Chinasaur','commons.wikimedia.org/wiki/File:Seikilos.mid'],['audio.delphic-hymn','Rnabet','commons.wikimedia.org/wiki/File:1st_delphic_hymn.mid'],['audio.carnyx','Kabuto 7','commons.wikimedia.org/wiki/File:Carnyx.ogg'],['data.itiner-e','Itiner-e','creativecommons.org/licenses/by/4.0/'],['data.geonames-heights','GeoNames','creativecommons.org/licenses/by/4.0/'],['data.regional-relief','Copernicus','land.copernicus.eu/en/data-policy'],['data.historical-atlas','Pleiades','creativecommons.org/licenses/by/3.0/'],['data.historical-atlas','OpenStreetMap contributors','opendatacommons.org/licenses/odbl/1-0/'],['font.eb-garamond','EB Garamond','openfontlicense.org'],['font.cabin','Cabin','openfontlicense.org'],['text.ancient-passages','W. R. Paton','']]){
  assert.ok(assets.some(a=>a.id===id),id);assert.ok(html.includes(name),name);assert.ok(html.includes(licence),licence);
 }
 const separate=assets.filter(a=>!['MIT','CC0-1.0'].includes(a.license)).map(a=>a.id).sort();
 assert.deepEqual(separate,['art.0ad-shells','audio.0ad-recordings','audio.alarm-recorded','audio.alba-longa','audio.assembly-recorded','audio.carnyx','audio.delphic-hymn','audio.mountain-idyll','audio.rain-recorded','audio.seikilos-midi','audio.seikilos-sung','data.geonames-heights','data.historical-atlas','data.itiner-e','data.regional-relief','data.world-ground','data.world-heights','font.cabin','font.eb-garamond','text.ancient-passages']);
 for(const a of assets)assert.equal(a.redistributionPermission,true,a.id);
 for(const [,items] of CREDITS)for(const c of items)assert.ok(c.what&&c.who&&c.licence[0],JSON.stringify(c));
});
test('generated work is credited to the project as AI generated or AI-assisted',()=>{
 const html=creditsHTML(),assets=JSON.parse(read('ASSET-MANIFEST.json')).assets;
 for(const id of ['art.feasts','art.republic-scenes','art.fourth-century-colonies','audio.lyre-and-colonnade']){
  const own=assets.find(a=>a.id===id);
  assert.equal(own.license,'MIT');
  assert.match(own.generator,/^OpenAI/);
 }
 assert.match(html,/The pictures of the feasts/);
 assert.match(html,/Lyre at Dusk/);
 assert.match(html,/AI generated for this game/);assert.match(html,/Written with AI assistance/);
 for(const a of assets.filter(a=>/AI/.test(a.author)))assert.match(a.author,/^Ager Romanus contributors(, AI-assisted|; AI generated)$/,a.id);
});
test('every field recording has an author and a public source in the in-game credits',()=>{
 const plan=JSON.parse(read('assets/field-sounds/intake.json'));
 assert.equal(Object.keys(plan.sources).length,9);
 assert.equal(Object.keys(plan.clips).length,36);
 for(const source of Object.values(plan.sources)){
  const item=CREDITS.flatMap(([,items])=>items).find(i=>i.url===source.page);
  assert.ok(item?.who.includes(source.author),source.author);
  assert.equal(item.licence[1],plan.licenseUrl);
 }
 assert.ok(JSON.parse(read('ASSET-MANIFEST.json')).assets.some(a=>a.id==='audio.field-recordings'&&a.license===plan.license));
});
test('the field bank has a separate credit section and archived effects are not described as being played',()=>{
 const entries=CREDITS.find(([name])=>name==='Field recordings and Foley')[1];
 assert.equal(entries.length,9);assert.ok(entries.every(i=>i.licence[0]==='CC0'));
 const {assets}=JSON.parse(read('ASSET-MANIFEST.json'));
 for(const id of ['audio.city-foley','audio.latin-census-herald','audio.feast-drum']){
  assert.match(assets.find(a=>a.id===id).modifications,/source archive only/i);
 }
});
