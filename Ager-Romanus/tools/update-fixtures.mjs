// node tools/update-fixtures.mjs — after a deliberate change to the simulation, rewrites the state hashes the
// tests pin in tests/fixtures: the conformance checkpoints both cores must reach, and the calendar baseline.
import {readFileSync,writeFileSync} from 'node:fs';
import {VECTORS,runVector} from './conformance.mjs';
import {createWorld,stateHash,advance} from '../src/sim.js';
import {immersiveContent} from '../src/immersive-campaign.js';
const fixture=name=>new URL('../tests/fixtures/'+name,import.meta.url);
writeFileSync(fixture('conformance-v1.json'),JSON.stringify(Object.fromEntries(VECTORS.map(v=>[v.id,runVector(v).checkpoints])))+'\n');
const calendar=JSON.parse(readFileSync(fixture('calendar-legacy-v1.json'),'utf8'));
for(const row of calendar.rows){
 const w=createWorld(77,{historyMode:'chronology',...(row.label==='classic'?{}:{rules:'living'}),...(row.label==='living-immersive'?{content:immersiveContent()}:{})});
 row.initial=stateHash(w);advance(w,360);row.day360=stateHash(w);
}
writeFileSync(fixture('calendar-legacy-v1.json'),JSON.stringify(calendar,null,2)+'\n');
console.log(`Rewrote ${VECTORS.length} conformance vectors and ${calendar.rows.length} calendar rows.`);
