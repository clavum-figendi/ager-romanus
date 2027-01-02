import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { BEASTS, streetShape } from '../src/stage/street-shapes.js';
import { cuts } from '../src/stage/tailor.js';
import { HEADS } from '../src/stage/heads.js';
import { blink, expression, headGeometry } from '../src/stage/face-mesh.js';
import { createCompany } from '../src/street-company.js';
import { bodyRig, CLIPS } from '../src/stage/creatures.js';

test('all cuts unpack safely and retain their own vertices when Wasm storage is reused', () => {
  const count=bodyRig().bones.length;
  for(const fine of [true,false]){
    const first=streetShape('tunica+',fine);
    const original=first.attributes.position.array.slice(), indices=first.index.array.slice();
    for(const kind of Object.keys(cuts)){
      const g=streetShape(kind+'+',fine), {position,tie,dye,normal}=g.attributes;
      assert.ok(position.count<16000,kind);
      for(const a of [position,tie,dye,normal]){
        assert.equal(a.count,position.count,kind);
        assert.ok(a.array.every(Number.isFinite),kind);
      }
      assert.equal(g.index.count%3,0);
      assert.ok(g.index.array.every(i=>i<position.count),kind);
      assert.ok(tie.array.every((n,i)=>i%3===2 ? n>=0&&n<=1 : n>=0&&n<count&&Number.isInteger(n)),kind);
      g.dispose();
    }
    assert.deepEqual(first.attributes.position.array,original);
    assert.deepEqual(first.index.array,indices);
    first.dispose();
  }
});

test('both portrait sheets keep their UVs in the selected tile and shade the ears outwards', () => {
  for(const [name,{look,build}] of Object.entries(HEADS))for(const fine of [false,true]){
    const g=headGeometry(look,fine,{...build,street:true,walker:true});
    const {position,normal,uv}=g.attributes, {skin}=g.userData;
    assert.equal(skin.length,position.count);
    assert.ok(skin.every(n=>n>=0&&n<=1),name);
    assert.ok(uv.array.every((n,i)=>i%2 ? Math.floor(2*(1-n))===Math.floor(look/3) : Math.floor(3*n)===look%3),name);
    const step=fine?18:10;
    for(const side of [-1,1]){
      const ear=position.count-(side<0 ? 16 : 8)*step;
      assert.equal(skin[ear],1);
      assert.ok(side*normal.getX(ear+step)>.5,name);
    }
    g.dispose();
  }
});

test('marching and striking keep the spear in the palm and the shield on the other arm',()=>{
  const rig=bodyRig(), g=streetShape('miles+',true);
  const {tie,position}=g.attributes;
  const point=new THREE.Vector3(), right=new THREE.Vector3(-.532, .961,.015);
  for(const clip of ['guard','march','strike']){
    rig.write(CLIPS[clip](.25),new Float32Array(11*12),0);
    const local=rig.at[1].clone().invert().multiply(rig.at[6]);
    const palm=right.clone().applyMatrix4(local);
    const left=rig.at[1].clone().invert().multiply(rig.at[4]);
    let shaftBase=false, shaftTop=false, shield=false;
    for(let i=0;i<position.count;i++){
      const bone=tie.getX(i);
      if(bone!==6&&bone!==4)continue;
      point.fromBufferAttribute(position,i).applyMatrix4(bone===6?local:left);
      if(bone===4)shield ||= point.y<.6 && point.z>.36;
      else if(Math.hypot(point.x-palm.x,point.z-palm.z)<.04){
        shaftBase ||= point.y<.1;
        shaftTop ||= point.y>1.8;
      }
    }
    assert.ok(shaftBase&&shaftTop&&shield,clip);
  }
  g.dispose();
});

// The same five people on b735c20 took 13 colour draws and 111252 / 36540 triangles.
test('a dressed crowd fits the previous draw and triangle budgets and uploads only live rows',()=>{
  const actors=[[162,'man'],[24,'citizen'],[65,'woman'],[10,'man'],[13,'woman']].map(([seed,v])=>({
    seed,kind:'person',moving:false,near:true,matrix:new THREE.Matrix4(),bodies:[{x:0,y:0,z:0,v}]
  }));
  const eye=new THREE.Vector3(0,.15,.3);
  for(const fine of [true,false]){
    const scene=new THREE.Group(), company=createCompany(scene,fine);
    company.update(actors,eye,1.2);
    const bodies=company.group.children;
    for(const kind of ['tunica','toga','chiton','rusticus','palla'])assert.equal(company.counts[kind+'+'],1);
    // Thirteen draws of bodies, heads and hair, and one for the shade at all feet.
    assert.equal(bodies.length,14);
    const triangles=bodies.reduce((sum,m)=>sum+m.geometry.index.count*m.count/3,0);
    assert.ok(triangles<=(fine?111252:36540),String(triangles));
    const geometries=bodies.map(m=>m.geometry);
    company.update(actors,eye,2.4);
    for(const [i,m] of bodies.entries()){
      assert.equal(m.geometry,geometries[i]);
      // The shade has no pose and no dress of its own.
      if(m.userData.rows)for(const a of [m.instanceMatrix,m.userData.rows,...m.userData.wardrobe])
        assert.deepEqual(a.updateRanges,[{start:0,count:a.itemSize*m.count}]);
    }
    company.dispose();
    assert.equal(scene.children.length,0);
  }
});

test('a drawn sword follows the fist from guard to a strike and the grip remains behind the boss',()=>{
  const rig=bodyRig(), g=streetShape('pirata+',true), {tie,position,dye}=g.attributes;
  // The palm and the two ends of the grip must move as one, including
  // when the whole body is turned. The previous blade missed it by 20 cm.
  for(const clip of ['guard','march','strike']){
    rig.write(CLIPS[clip](.25),new Float32Array(11*12),0);
    const palm=new THREE.Vector3(-.532,.961,.015).applyMatrix4(rig.at[6]);
    const wrist=new THREE.Vector3(.532,.961,.015).applyMatrix4(rig.at[4]);
    let near=Infinity, far=0, handle=Infinity;
    const point=new THREE.Vector3();
    for(let i=0;i<position.count;i++){
      const bone=tie.getX(i);
      if(bone===6 && dye.getW(i)===-2){
        const d=point.fromBufferAttribute(position,i).applyMatrix4(rig.at[6]).distanceTo(palm);
        near=Math.min(near,d); far=Math.max(far,d);
      }
      if(bone===4 && dye.getW(i)===0){
        const d=point.fromBufferAttribute(position,i).applyMatrix4(rig.at[4]).distanceTo(wrist);
        handle=Math.min(handle,d);
      }
    }
    assert.ok(near<.10 && far>.60 && far<.64,clip);
    assert.ok(handle<.065,clip);
  }
  g.dispose();
});

test('the smaller and larger cuts separate hide, metal, checked wool and a plain toga',()=>{
  for(const fine of [false,true]){
    const has=(kind,slot)=>{
      const g=streetShape(kind+'+',fine);
      const found=g.attributes.dye.array.some((v,i)=>i%4===3&&Math.abs(v-slot)<.0001);
      g.dispose();return found;
    };
    assert.ok(has('hastatus',-2) && has('hastatus',2.48));
    assert.ok(has('bracatus',2.4));
    assert.ok(!has('toga',2.32) && has('himation',2.32));
  }
});

test('a cap or helmet conceals the scalp without shaving the wearer',async()=>{
  const { hairKey }=await import('../src/stage/street-shapes.js');
  assert.equal(hairKey('rusticus','crop'),null);
  for(const name of ['beard','greybeard']){
    const bare=streetShape(hairKey('tunica',name),true);
    const capped=streetShape(hairKey('velesCap',name),true);
    bare.computeBoundingBox();capped.computeBoundingBox();
    assert.ok(bare.boundingBox.max.y>1.7 && capped.boundingBox.max.y<1.66);
    assert.ok(capped.boundingBox.min.y<1.55);
  }
});

test('the light infantry can have either head covering',async()=>{
  const {bodyFor,mannersOf}=await import('../src/local-life.js');
  const m=mannersOf({startYearBCE:168});
  const army=new Set(Array.from({length:500},(_,s)=>bodyFor(m,'soldier',s)));
  assert.ok(army.has('velesCap') && army.has('veles'));
});

test('the foot of the water jar sits over the ring and its two lifting handles clear the vessel',()=>{
  for(const fine of [false,true]){
    const g=streetShape('aquaria+',fine), {position,tie}=g.attributes;
    let base=0, left=0, right=0;
    for(let i=0;i<position.count;i++){
      if(tie.getX(i)!==2)continue;
      const y=position.getY(i), x=position.getX(i);
      if(Math.abs(y-1.805)<.0001 && Math.abs(x)>.045)base++;
      if(y>2 && x<-.14)left++;
      if(y>2 && x>.14)right++;
    }
    assert.ok(base && left && right);
    g.dispose();
  }
});

test('a porter retires the map jar and carries the close one on the shoulder',async()=>{
  const {stageHappening}=await import('../src/scene-happenings.js');
  const actors=[];
  stageHappening({scene:'porters',x:4,z:5,turn:0,seed:2},{
    actor(kind,x,z,extra){
      const a={kind,x,z,...extra,parts:[],near:true,matrix:new THREE.Matrix4()};
      actors.push(a);return a;
    },
    person(a,color,v){a.bodies=[{v,color,x:0,y:0,z:0}];},
    part(a,shape){const part={shape};a.parts.push(part);return part;},
    tile:()=>({terrain:'grass'}), ground:()=>0, put(){}
  });
  const carrying=actors.filter(a=>a.carriesJar);
  assert.equal(carrying.length,2);
  for(const a of carrying){
    assert.deepEqual(a.parts,[{shape:'pot',body:true}]);
    a.moving=true;
  }
  const company=createCompany(new THREE.Group(),false);
  company.update(carrying,new THREE.Vector3(0,.15,.23),1);
  assert.equal(company.counts['baiulus+'],2);
  company.dispose();
});

test('speech, expression and blinking restore the exact resting portrait',()=>{
  const g=streetShape('face crop',true), {position,uv}=g.attributes;
  const resting=position.array.slice(), open=uv.array.slice();
  expression(g,1,.9); blink(g,1);
  assert.notDeepEqual(position.array,resting);
  assert.notDeepEqual(uv.array,open);
  expression(g,0,0); blink(g,0);
  assert.deepEqual(position.array,resting);
  assert.deepEqual(uv.array,open);
  const version=position.version;
  expression(g,0,0);
  assert.equal(position.version,version);
  g.dispose();
});

test('paint spans the curved shield and the light infantry disc at both resolutions',()=>{
  for(const fine of [false,true])for(const kind of ['miles','hastatus','veles']){
    const g=streetShape(kind+'+',fine), {dye,uv,tie}=g.attributes;
    const bounds=new THREE.Box2(), point=new THREE.Vector2();
    for(let i=0;i<dye.count;i++) if(Math.abs(dye.getW(i)-2.48)<.0001){
      assert.equal(tie.getX(i),4,kind);
      bounds.expandByPoint(point.fromBufferAttribute(uv,i));
    }
    assert.ok(bounds.min.x<-.95 && bounds.min.y<-.95 && bounds.max.x>.95 && bounds.max.y>.95,kind);
    g.dispose();
  }
});

test('each animal has eyes on both sides of its moving head even at coarse resolution',()=>{
  for(const fine of [false,true])for(const kind of Object.keys(BEASTS)){
    const g=streetShape(kind,fine), {position,dye,tie,normal}=g.attributes;
    for(const attr of [position,dye,tie,normal]){
      assert.equal(attr.count,position.count,kind);
      assert.ok(attr.array.every(Number.isFinite),kind);
    }
    let left=false, right=false;
    for(let i=0;i<dye.count;i++)if(dye.getW(i)===-3){
      assert.equal(tie.getX(i),2,kind);
      left ||= position.getX(i)<-.06;
      right ||= position.getX(i)>.06;
    }
    assert.ok(left && right,kind);
    g.dispose();
  }
});
