import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {startCampaign} from './helpers/free-town.mjs';
import {command,validateCommand,advance,removableWork,stateHash,playReplay,exportReplay,saveWorld,loadWorld,createWorld,getBuildings} from '../src/sim.js';
import {streetCase,streetMarks,patrol,patrolPath} from '../src/street-business.js';
import {watchStrength} from '../src/encounter.js';
import {protectedSites} from '../src/quarter.js';
import {breadJourney,sampleJourney} from '../src/town-journeys.js';
import {housingLens} from '../src/settlement-ui.js';
import {labelSpot,travelPoint} from '../src/regional-view.js';
import {countrySurface} from '../src/country-relief.js';
import {hinterlandModel} from '../src/hinterland-model.js';
import {townWalls,wallPieces} from '../src/town-circuit.js';

function roundTrip(w){
 assert.equal(stateHash(loadWorld(saveWorld(w))),stateHash(w));
 assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
}
test('public clearance is atomic, and a well can be moved',()=>{
 const w=startCampaign('colony'),options={...w.options,content:w.content};delete options.civicRevision;
 const a=createWorld(240,options);
 const parcel=type=>a.map.tiles.find(t=>removableWork(a,t)===type).id;
 const well=parcel('well'),road=parcel('road'),hash=stateHash(a);
 for(const c of [{type:'relocate',tile:well,to:well},{type:'demolish',tile:a.map.tiles.find(t=>t.building?.type==='housing').id}]){
  assert.equal(command(a,c).ok,false);assert.equal(stateHash(a),hash);
 }
 const move={type:'relocate',tile:well};
 move.to=a.map.tiles.find(k=>validateCommand(a,{...move,to:k.id}).ok).id;
 for(const c of [move,{type:'demolish',tile:road}])assert.ok(command(a,c).ok);
 assert.equal(a.map.tiles[well].building,null);assert.equal(a.map.tiles[road].road,false);
 assert.equal(a.map.tiles[move.to].building.type,'well');
 advance(a,30);roundTrip(a);
});
test('patrol, watch, contract, shortages and return hearing survive replay',()=>{
 const w=startCampaign('colony'),roads=w.map.tiles.filter(t=>t.road);
 const tile=roads[0].id,to=roads.find(t=>patrolPath(w.map,tile,t.id).length>2).id;
 assert.ok(command(w,{type:'civic.gates',barred:true}).ok);
 assert.equal(watchStrength(w,100),110);
 assert.ok(command(w,{type:'civic.patrol',tile,to}).ok);
 assert.ok(patrol(w).length>=3);assert.ok(protectedSites(w,'fire').size);
 const bid={type:'civic.bid',neighbor:0,discount:5};
 assert.ok(command(w,bid).ok);assert.equal(w.shipments.at(-1).quantity,200);assert.ok(!command(w,bid).ok);
 advance(w,60);assert.equal(patrol(w).length,0);assert.equal(streetMarks(w).barred,false);
 advance(w,30);
 const case1={type:'civic.case',site:'granary',stage:1,choice:1},case2={...case1,stage:2};
 assert.equal(streetCase(w).site,'granary');assert.ok(command(w,case1).ok);
 assert.ok(!command(w,case2).ok);assert.ok(streetMarks(w).bins);
 advance(w,12);assert.ok(command(w,case2).ok);assert.ok(!command(w,case2).ok);
 roundTrip(w);
});
test('dated reports open camp and land cases with a return hearing and temporary traces',()=>{
 for(const [site,id] of [['survey','carthage-122'],['camp','placentia-218']]){
  const w=startCampaign(id);advance(w,30);
  assert.equal(streetCase(w).site,site);
  assert.ok(command(w,{type:'civic.case',site,stage:1,choice:1}).ok);
  assert.ok(streetMarks(w)[site]);assert.equal(streetMarks({...w,day:150})[site],false);
  advance(w,12);
  assert.ok(command(w,{type:'civic.case',site,stage:2,choice:2}).ok);
  roundTrip(w);
 }
});
test('hill circuits, continuous grain walks, housing lenses and country relief',()=>{
 for(const id of ['alba-fucens-303','cosa-218','puteoli-194','corinth-44']){
  const w=startCampaign(id),place=w.geography.placeId,model=hinterlandModel(w);
  if(id==='puteoli-194'){
   const surface=countrySurface(model.geo);
   assert.ok(surface.grid.some(h=>h<0));assert.ok(surface.at(model.city.x,model.city.y)>0);
  }
  if(id==='cosa-218'||id==='alba-fucens-303'){
   assert.ok(townWalls(w.map,place)[0].points.length>5);
   // Four separate approach roads at Alba Fucens, three gates at Cosa.
   assert.equal(wallPieces(w.map,{place}).filter(p=>p.kind==='gate').length,id==='alba-fucens-303'?4:3);
  }
  const j=breadJourney(w,getBuildings(w));
  assert.ok(j.via>0&&j.via<j.path.length-1);
  const stop=sampleJourney(j,j.dwell+j.via/j.speed+1);
  assert.equal(stop.state,'weighing');assert.equal(stop.moving,false);
  assert.equal(stop.progress,j.via/(j.path.length-1));
  assert.equal(w.map.tiles[j.store].building.type,'granary');
  for(const [i,n] of j.path.entries()){
   assert.ok(w.map.tiles[n].road);
   if(i)assert.ok([1,w.map.width].includes(Math.abs(n-j.path[i-1])));
  }
  const a=housingLens(w,'thirsty'),b=housingLens(w,'needs');assert.ok(a.length);assert.equal(a.length,b.length);
 }
});
test('crowded names use distinct rectangles and travel follows distance along bends',()=>{
 const taken=[],markers=[220,224,230].map(x=>({x,y:190,hitHeight:24,hitWidth:35}));
 for(const m of markers)assert.ok(labelSpot(m,85,taken,500,400,true));
 for(const [i,a] of taken.entries())for(const b of taken.slice(i+1))assert.ok(a[0]>=b[2]||b[0]>=a[2]||a[1]>=b[3]||b[1]>=a[3]);
 assert.deepEqual(travelPoint([{x:0,y:0},{x:0,y:3},{x:9,y:3}],.5),{x:3,y:3});
});

test('front steps and altars stay inside each shrine plot in both rendering modes',async()=>{
  const {compactWork,workShape,shrineFit}=await import('../src/works.js');
  const {temple}=await import('../src/building-ways.js');
  const seen=new Set();
  for(const culture of ['italic','hellenic','gallic','iberian','punic']){
    for(let id=0;id<100;id++){
      const made=temple({steep:1,arch:false},culture,id);
      if(seen.has(made.key))continue;
      seen.add(made.key);
      for(const mesh of [compactWork(made),workShape(made.name,made.style)]){
        const {scale,offset}=shrineFit(mesh),{min,max}=mesh.boundingBox;
        assert.ok(scale>.65 && scale<=.9,made.key);
        assert.ok(Math.max(-min.x,max.x)*scale<.5,made.key);
        assert.ok(min.z*scale+offset>-.5 && max.z*scale+offset<.5,made.key);
        mesh.dispose();
      }
    }
  }
  assert.equal(seen.size,16);
});
