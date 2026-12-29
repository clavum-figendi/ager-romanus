import test from 'node:test';
import assert from 'node:assert/strict';
import {bundledContent} from '../src/bundled-content.js';
import {frontierContent} from '../src/frontier-cities.js';
import {TOWNS} from '../src/towns.js';
import {expandedContent} from '../src/expansion.js';
import {createWorld,saveWorld,loadWorld,stateHash,advance,exportReplay,playReplay} from '../src/sim.js';
import {civilopediaPanel} from '../src/civilopedia-ui.js';
test('new towns have distinct parcels and trade geography while leaving released catalogue intact',()=>{
 const old=bundledContent(),db=frontierContent(old);assert.notEqual(db.hash,old.hash);
 assert.ok(Object.keys(TOWNS).every(k=>!old.scenarios[k]));
 const w=['cosa-218','fregellae-209'].map(scenario=>createWorld(240,{scenario,content:db,rules:'living',contractRevision:'contracts-v1'}));
 assert.notDeepEqual(w[0].map.tiles.map(t=>t.terrain),w[1].map.tiles.map(t=>t.terrain));
 assert.ok(w[0].map.tiles.some(t=>t.building?.type==='landing'));assert.ok(w[0].routes.some(r=>r.type==='sea'));assert.ok(w[1].routes.every(r=>r.type==='road'));
 for(const town of w){for(let i=0;i<60;i++)advance(town,1);assert.equal(stateHash(loadWorld(saveWorld(town))),stateHash(town));assert.equal(stateHash(playReplay(exportReplay(town))),stateHash(town));}
});
test('visible ancient passage presents exact quotation, author, period and direct link',()=>{
 const html=civilopediaPanel('agriculture'),first=html.match(/<article class="ancient-passage">(.*?)<\/article>/s)[1];
 assert.match(first,/good climate/);assert.match(first,/Marcus Porcius Cato · Second century BCE/);assert.match(first,/href="https:\/\/penelope/);assert.doesNotMatch(first,/translat|<details/i);
});

test('registry towns join the expanded catalogue on their own sites and round-trip through save and replay',()=>{
 const db=expandedContent(frontierContent(bundledContent())),sites=Object.entries(TOWNS).filter(([,t])=>t.map);
 assert.equal(sites.length,20);assert.ok(sites.every(([id])=>!frontierContent(bundledContent()).scenarios[id]&&db.scenarios[id]));
 for(const [scenario,t] of sites){
  const w=createWorld(t.start,{scenario,content:db,rules:'living',contractRevision:'contracts-v1'});
  assert.deepEqual(w.geography,{atlasId:t.atlas,placeId:t.place});assert.equal(w.map.width,64);assert.deepEqual(w.neighbors.map(n=>n.name),t.neighbors);
  assert.equal(w.map.tiles.filter(x=>x.estateId!==undefined).length,20);assert.ok(w.map.tiles.some(x=>x.building?.type==='forum'));
  for(const l of w.map.tiles.filter(x=>x.building?.type==='landing')){const n=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>w.map.tiles[(l.y+dy)*64+l.x+dx]);assert.ok(n.some(x=>x?.terrain==='water')&&n.some(x=>x?.road),scenario+' landing on water and street');}
  advance(w,60);assert.equal(stateHash(loadWorld(saveWorld(w))),stateHash(w));assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
 }
});
