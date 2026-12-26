import {readFile} from 'node:fs/promises';import {pathToFileURL} from 'node:url';import {resolve} from 'node:path';
import {BUILDINGS,createWorld,validateWorld} from '../src/sim.js';import {HISTORY,historyFor} from '../src/history.js';
import {validateKnowledge} from '../src/knowledge.js';
import {checkPositions} from './check-position.mjs';
import {RECORDS,faultsOf} from './check-constitutions.mjs';
import {compile} from './build-schema.mjs';
export function validateAssets(manifest){
 if(!manifest||!Array.isArray(manifest.assets)||!manifest.assets.length)throw new Error('Asset metadata is missing');
 const ids=new Set();for(const a of manifest.assets){
  for(const key of ['id','source','author','license','acquisitionDate','originalLocation','modifications'])if(typeof a[key]!=='string'||!a[key])throw new Error('Missing asset license/provenance metadata: '+key);
  if(a.redistributionPermission!==true)throw new Error('Redistribution permission missing for '+a.id);
  if(typeof a.attributionRequired!=='boolean')throw new Error('Attribution metadata missing');
  if(ids.has(a.id))throw new Error('Duplicate asset '+a.id);ids.add(a.id);
 }
 return ids.size;
}
export async function validateContent(){
 validateKnowledge();
 const manifest=JSON.parse(await readFile(new URL('../ASSET-MANIFEST.json',import.meta.url),'utf8'));const assets=validateAssets(manifest),ids=new Set();
 for(const h of HISTORY){if(ids.has(h.id)||!h.text||!h.evidence||!h.mechanic||!h.part)throw new Error('Invalid historical entry');ids.add(h.id);if(h.source&&!h.source.url.startsWith('https://'))throw new Error('Invalid source URL');}
 for(const [id,b]of Object.entries(BUILDINGS)){if(!b.name||!b.description||!b.history||!historyFor(id))throw new Error('Unexplained building '+id);for(const k of ['cost','timber','stone','days'])if(!Number.isSafeInteger(b[k])||b[k]<0)throw new Error('Invalid building value');}
 const records=JSON.parse(await readFile(RECORDS,'utf8')),faults=faultsOf(records);if(faults.length)throw new Error('Constitutions: '+faults[0]);
 if(await readFile(new URL('../src/polity/schema.js',import.meta.url),'utf8')!==await compile())throw new Error('src/polity/schema.js is older than constitutions.schema.json: run node tools/build-schema.mjs');
 const lost=checkPositions();if(lost.length)throw new Error('Unexplained on a page: '+lost[0]);
 validateWorld(createWorld());return {assets,constitutions:records.constitutions.length,history:HISTORY.length,buildings:Object.keys(BUILDINGS).length};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)console.log('Content validated:',await validateContent());
