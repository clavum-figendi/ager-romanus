import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../src/new-campaign.js';
import { getBuildings } from '../src/sim.js';
import { defencesOf, bankAt, GATE_HALF } from '../src/fortifications.js';
import { gateAssignments, wallPieces, withinWalls } from '../src/town-circuit.js';
import { walkGround } from '../src/walk-path.js';
import { createGeometries, Batches } from '../src/scene-materials.js';
import { wallSurface } from '../src/scene-masonry.js';
import { fortifications } from '../src/scene-fortifications.js';
import { workShape } from '../src/works.js';

const phase = (placeId, startYearBCE) => defencesOf({ geography:{placeId}, startYearBCE });
const near = (a,b) => Math.abs(a-b)<1e-5;

test('surveyed defences distinguish existing walls from banks, camps and open settlements', () => {
  for (const id of ['carthage','turris','muranum','equestris']) {
    assert.equal(phase(id,44).visible,false);
    assert.equal(phase(id,44).towers,false);
  }
  for (const id of ['corinth','lugdunum']) {
    assert.equal(phase(id,44).style.bank,true);
    assert.equal(phase(id,44).towers,false);
  }
  const south=phase('aleria',81).style;
  assert.equal(bankAt(south,-Math.PI/2),false);
  assert.equal(bankAt(south,Math.PI/2),true);
  for (const [id, early, late] of [['placentia',218,190],['aquileia',181,169],['tarraco',218,197]]) {
    assert.equal(phase(id,early).style.timber,true);
    assert.equal(phase(id,late).style.timber,false);
  }
  assert.equal(phase('ostia',240).towers,false);
  assert.equal(phase('ostia',44).towers,true);
});

test('longer country roads leave Cosa with its three open gates in both periods', () => {
  let first;
  for (const era of [0,1]) {
    const world=startCampaign('cosa-218',{era}), defence=defencesOf(world);
    const pieces=wallPieces(world.map,defence), gates=pieces.filter(p=>p.kind==='gate');
    const ends=pieces.filter(p=>p.kind==='wall').flatMap(p=>[p.a,p.b]);
    const ground=walkGround(world.map,getBuildings(world),{world});
    assert.equal(gates.length,3);
    if (first) assert.deepEqual(gates,first);
    first=gates;
    for (const {x,y,turn} of gates) {
      const n=Math.sin(turn),c=Math.cos(turn);
      for (const side of [-1,1]) {
        const tip = [x+side*n*GATE_HALF,y+side*c*GATE_HALF];
        assert.ok(ends.some(([u,v])=>near(u,tip[0])&&near(v,tip[1])),'fitted curtain ends at the pier');
        assert.ok(ground.blocked(x+side*n*.364,y+side*c*.364),'solid jamb');
      }
      for (let i=-5;i<=5;i++) assert.equal(ground.blocked(x+c*.05*i,y-n*.05*i),false,'open throat');
    }
  }
});

test('the circuit encloses Colle S. Pietro and four independent roads enter Alba', () => {
  for (const era of [0,1,2,3]) {
    const world=startCampaign('alba-fucens-303',{era}), {map}=world;
    const policy=defencesOf(world), gates=gateAssignments(map,policy);
    const held=withinWalls(map,policy.place);
    assert.ok(held[53*map.width+37] && held[54*map.width+37], 'the spur and its approach');
    assert.equal(gates.size,4);
    const ids=[...gates.values()].flat();
    assert.equal(new Set(ids).size,4);
    assert.equal(ids.length,4);
    const walk=()=>walkGround(map,getBuildings(world),{world}), ground=walk();
    for (const {x,y,turn} of gates.keys()) for (let k=-10;k<=10;k++) {
      assert.equal(ground.blocked(x+.1*k*Math.cos(turn),y-.1*k*Math.sin(turn)),false);
    }
    world.settlement.world.threats=[{arrives:world.day+2,prepared:'none'}];
    const shut=walk();
    for (const {x,y} of gates.keys()) assert.ok(shut.blocked(x,y));
    world.battles.gates.push({gate:3});
    const breach=walk();
    assert.equal([...gates.keys()].filter(p=>!breach.blocked(p.x,p.y)).length,1);
  }
});

test('a barred gate also stops a walker until the attack ends or the door breaks', () => {
  const world=startCampaign('cosa-218',{era:1});
  const gates=gateAssignments(world.map,defencesOf(world));
  const [gate,ids]=gates.entries().next().value;
  const blocked=()=>walkGround(world.map,getBuildings(world),{world}).blocked(gate.x,gate.y);
  const raw=wallPieces(world.map,{place:'cosa'}).filter(p=>p.kind==='gate');
  const matched=new Set([...gates.values()].flat());
  assert.equal(matched.size,raw.length,'all original gate numbers remain represented');
  world.settlement.world.threats=[{arrives:world.day+2,prepared:'none'}];
  assert.equal(blocked(),true);
  world.battles.gates.push({gate:ids[0]});
  assert.equal(blocked(),false);
  world.battles.gates.pop();
  world.settlement.world.threats[0].prepared='tribute';
  assert.equal(blocked(),false);
});

test('software economy retains polygonal courses and stays within 14k triangles for each hill circuit', () => {
  const shapes=createGeometries('economy'), materials={polygonal:wallSurface(true),ashlar:wallSurface(false)};
  try {
    for (const id of ['cosa-218','alba-fucens-303']) {
      const w=startCampaign(id), b=new Batches(shapes,materials);
      const forts=fortifications(w,{b,put:(...args)=>b.add(...args),ground:()=>0,cityArt:true,look:{tints:{stone:[1,1,1]}},economy:true,marks:{}});
      Array.from(forts.circuit());
      const walls=wallPieces(w.map,defencesOf(w)).filter(p=>p.kind==='wall');
      assert.ok(b.entries.get('box/polygonal').length>=2*walls.length,'footings and wall face');
      assert.ok(!b.entries.has('box/ashlar'));
      let count=0;
      for (const [name,parts] of b.entries) {
        const g=shapes[name.split('/')[0]];
        count+=parts.length*(g.index?.count??g.attributes.position.count)/3;
        assert.ok(parts.every(p=>p.matrix.elements.every(Number.isFinite)));
      }
      assert.ok(count<14000,id+' submits '+count+' triangles');
    }
  } finally {
    for (const g of [...Object.values(shapes),...Object.values(materials)])g.dispose();
  }
});

test('the country and stage meshes have complete gate openings and distinct masonry phases at Tarraco', () => {
  const early=phase('tarraco',197).style;
  assert.equal(early.stuff,'polygon');
  assert.equal(phase('tarraco',125).style.stuff,'stone');
  for (const style of [early,phase('tarraco',218).style,phase('aleria',81).style,
    phase('corinth',44).style,phase('alba-fucens',303).style,{...phase('paestum',216).style,round:true}]) {
    for (const name of ['gatehouse','curtain','bastion']) {
      if (name==='bastion'&&(style.bank||style.timber))continue;
      const full=workShape(name,style);
      for (const g of [full,full.userData.plain]) {
        assert.ok(g.attributes.position.array.every(Number.isFinite));
        g.computeBoundingBox();
        if (name==='gatehouse') {
          assert.ok(near(g.boundingBox.max.z,GATE_HALF));
          assert.ok(near(g.boundingBox.min.z,-GATE_HALF));
        }
        if (style===early && name==='curtain') {
          assert.ok(near(g.boundingBox.max.y,.6),'first wall with parapet');
          assert.ok(near(g.boundingBox.max.x,.237),'4.5 m curtain with projecting toe');
        }
        g.dispose();
      }
    }
  }
});
