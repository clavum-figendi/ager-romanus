// Pass paths to extracted old Ager-Romanus trees (git archive <revision> src content package.json).
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import * as now from '../src/sim.js';
for(const root of process.argv.slice(2)){
 const load=name=>import(resolve(root,'src',name+'.js'));
 const [sim,{expandedContent},{frontierContent},{bundledContent},{enlargedContent}]=await Promise.all(['sim','expansion','frontier-cities','bundled-content','enlarged-content'].map(load));
 const content = enlargedContent(expandedContent(frontierContent(bundledContent())));
const RULES = { rules: 'living', contractRevision: 'contracts-v1', chronicleRevision: 'local-v1', populationRevision: 'legal-populations-v1', governanceRevision: 'republican-governance-v1', settlementRevision: 'settlement-v6' };
const town = scenario => sim.createWorld(11, { scenario, content, ...RULES });

 for(const name of ['colony','cosa-218','tarraco-218']){
 const w=town(name);sim.advance(w,32);const saved=sim.saveWorld(w),restored=now.loadWorld(saved),replayed=now.playReplay(sim.exportReplay(w));
 assert.equal(now.stateHash(restored),now.stateHash(replayed));
 sim.advance(w,45);now.advance(restored,45);
 const migrated=now.loadWorld(sim.saveWorld(w));assert.equal(now.stateHash(restored),now.stateHash(migrated));
 console.log('PASS',root,name,'save, replay, continuation',now.stateHash(restored));
 }
}
