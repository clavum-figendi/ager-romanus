import test from 'node:test';
import assert from 'node:assert/strict';
import { TOWNS, peoplesOf } from '../src/towns.js';
import { villageShape } from '../src/village-art.js';
import { HALF, HOME_COUNT, planVillage, villageTradition } from '../src/village-plan.js';
import { countryVillages } from '../src/country-villages.js';
import { drawnGround, outerRoads } from '../src/country-land.js';
import { shapeLand } from '../src/landform.js';
import { lookFor } from '../src/place-look.js';
import { startCampaign } from '../tools/start-campaign.mjs';

test('each land people has a clear central lane, threshold and gate even at maximum occupation',()=>{
  const kinds=new Set(),plans=new Set();
  for(const [scenario,town] of Object.entries(TOWNS))for(let era=0;era<=(town.eras?.length??0);era++){
    for(const [id,def] of peoplesOf({scenario,era}).entries()) {
      if(def.city||(!def.subject&&def.from==='sea'))continue;
      const s={id,def,x:-9,y:110,count:HOME_COUNT,active:true};
      const home=id*.79+.41;
      planVillage(s,home,(x,z)=>.03*x-.02*z,13);
      plans.add(s.tradition.plan);
      assert.ok(!s.blocked(s.entry.x,s.entry.z,.085),def.name);
      assert.ok(!s.blocked(s.gate.x,s.gate.z,.085),def.name);
      assert.ok(Math.abs(Math.sin(s.entry.heading-home))<.05&&Math.cos(s.entry.heading-home)<0);
      for(let r=-2;r<=4.4;r+=.063) {
        const x=s.x+Math.sin(home)*r, z=s.y+Math.cos(home)*r;
        assert.ok(!s.blocked(x,z,.13),def.name);
      }
      for(const lot of s.lots) {
        kinds.add(lot.kind);
        assert.ok(s.blocked(lot.x,lot.z,.03),lot.kind);
        assert.ok(Math.hypot(lot.x-s.x,lot.z-s.y)<s.radius);
      }
      s.active=false;
      for(const o of s.lots)assert.ok(!s.blocked(o.x,o.z,.03));
    }
  }
  assert.deepEqual([...plans].sort(),['camp','court','street','yards']);
  assert.deepEqual([...kinds].sort(),Object.keys(HALF).sort());
});

test('local forms follow the people on the border, including temporary camps',()=>{
  const homes=(name,look)=>villageTradition({name,look}).homes;
  assert.ok(homes('Gaetuli','libyan').includes('keel'));
  assert.ok(homes('Libyphoenices','libyan').includes('pier'));
  assert.ok(homes('Baliares','iberian').includes('stone'));
  assert.ok(homes('Cessetani','iberian').includes('block'));
  assert.ok(homes('Greeks of Thurii').includes('porch'));
  assert.ok(homes('Allobroges','gaul').includes('hall'));
  assert.ok(homes('Atacini','gaul').includes('block'));
  assert.ok(villageTradition({name:'Cimbri',look:'gaul',party:true}).homes.includes('tent'));
});

test('downhill steps block the projecting threshold, leaving the lane free',()=>{
  const s={id:1,x:0,y:0,def:{name:'Helvetii',look:'gaul'},active:true,count:14};
  planVillage(s,0,(x,z)=>.28*x+.09*z,2);
  const lower=s.lots.filter(o=>o.stair?.end>o.d+.08);
  assert.ok(lower.length>0);
  for(const o of lower) {
    const {x,end}=o.stair, t=end-.01;
    assert.ok(s.blocked(o.x+x*o.c+t*o.s,o.z-x*o.s+t*o.c,0));
  }
  for(let z=-2;z<4.4;z+=.063)assert.ok(!s.blocked(0,z,.13));
});

test('distant and close village shapes have sound triangles and bounded detail',()=>{
  for (const kind of Object.keys(HALF))for(const variant of [0,1,2]) {
    const low=villageShape(kind,variant,false),high=villageShape(kind,variant,true);
    assert.ok(low.attributes.position.count<=high.attributes.position.count,kind);
    assert.ok(low.attributes.position.count/3<=250,kind);
    assert.ok(high.attributes.position.count/3<=4100,kind);
    for (const shape of [low,high]) {
      for (const attr of Object.values(shape.attributes))assert.ok(attr.array.every(Number.isFinite),kind);
      const normal=shape.attributes.normal;
      for(let i=0;i<normal.count;i+=3)assert.ok(Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))>.99,kind);
      shape.dispose();
    }
  }
});

test('the nearest inhabited village alone acquires working households and releases them on departure',()=>{
  const w=startCampaign('narbo-118',{seed:2}),before=JSON.stringify(w),land=shapeLand(w),roads=outerRoads(w,land);
  const villages=countryVillages(w,land,lookFor(w.geography),roads,drawnGround(w.map,land,false));
  const folks=()=>villages.group.children.filter(m=>m.name.startsWith('country/resident/'));
  const [a,b]=villages.seats;
  const camp=villages.seats.find(s=>s.def.name==='Cimbri');
  assert.equal(folks().length,0);
  assert.ok(!villages.update(camp.entry));
  assert.ok(villages.update(a.entry));
  assert.equal(folks().length,a.activity.length);
  assert.ok(a.apron.visible&&!a.earth.visible);
  assert.ok(a.apron.geometry.attributes.position.count>a.earth.geometry.attributes.position.count);
  assert.equal(villages.group.children.filter(m=>m.name==='country/yard').length,1);
  assert.equal(villages.ground(a.entry.x,a.entry.z),a.ground(a.entry.x,a.entry.z));
  const previous=folks()[0];let dropped=0;
  previous.geometry.addEventListener('dispose',()=>dropped++);
  villages.update({position:{x:b.entry.x,z:b.entry.z}},2,true);
  assert.equal(dropped,1);
  assert.ok(!a.apron&&a.earth.visible);
  assert.ok(!folks().includes(previous));
  assert.equal(JSON.stringify(w),before);
  w.settlement.realm.peoples[b.id].strength=0;
  assert.ok(villages.set(w));
  assert.ok(!b.active&&!b.earth.visible);
  assert.equal(folks().length,0);
  w.settlement.realm.peoples[camp.id].strength=60;
  assert.ok(villages.set(w)&&villages.update(camp.entry));
  assert.equal(folks().length,camp.activity.length);
  const {x,z}=land.centre;
  assert.ok(!villages.update({x,z}));
  assert.equal(folks().length,0);
  villages.dispose();
});
