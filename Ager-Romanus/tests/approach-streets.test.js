import test from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../src/sim.js';
import { expandedContent } from '../src/expansion.js';
import { frontierContent } from '../src/frontier-cities.js';
import { bundledContent } from '../src/bundled-content.js';
import { enlargedContent } from '../src/enlarged-content.js';
import { militaryPicture } from '../src/military-picture.js';

const content = enlargedContent(expandedContent(frontierContent(bundledContent())));
const RULES = { rules: 'living', contractRevision: 'contracts-v1', chronicleRevision: 'local-v1', populationRevision: 'legal-populations-v1', governanceRevision: 'republican-governance-v1', settlementRevision: 'settlement-v6' };
const town = scenario => sim.createWorld(11, { scenario, content, ...RULES });
import {approachContent} from '../src/approach-streets.js';
import {connectedRoads,hasRoadAccess} from '../src/transport-graph.js';
import {CAMPAIGN_GOALS} from '../src/lessons.js';
test('named towns keep civic sites, productive land, house counts and access in their saved plan',()=>{
 let changed=0;const house=t=>t.building?.type==='housing';
 for(const scenario of Object.keys(CAMPAIGN_GOALS)){
  const w=town(scenario),hash=sim.stateHash(w),db=approachContent(content,w);
  assert.equal(sim.stateHash(w),hash);if(db===content)continue;
  const n=sim.createWorld(11,{scenario,content:db,...RULES}),roads=connectedRoads(n.map),old=connectedRoads(w.map);
  assert.equal(w.map.tiles.filter(house).length,n.map.tiles.filter(house).length);
  assert.ok(n.map.tiles.filter(t=>house(t)&&hasRoadAccess(n.map,t.id,roads)).length>=w.map.tiles.filter(t=>house(t)&&hasRoadAccess(w.map,t.id,old)).length);
  for(const t of w.map.tiles)if(t.estateId!==undefined||t.building&&!house(t)||t.terrain==='water')assert.equal(n.map.tiles[t.id].building?.type,t.building?.type);
  assert.ok(n.map.tiles.some(t=>house(t)&&!house(w.map.tiles[t.id])),scenario);changed++;
  sim.advance(n,2);assert.equal(sim.stateHash(sim.loadWorld(sim.saveWorld(n))),sim.stateHash(n));assert.equal(sim.stateHash(sim.playReplay(sim.exportReplay(n))),sim.stateHash(n));
 }
 assert.ok(changed>=16,`only ${changed} towns changed`);console.log('Adapted',changed);
});
