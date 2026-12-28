import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { streetShape } from '../src/stage/street-shapes.js';
import { cuts } from '../src/stage/tailor.js';
import { HEADS } from '../src/stage/heads.js';
import { headGeometry } from '../src/stage/face-mesh.js';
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
