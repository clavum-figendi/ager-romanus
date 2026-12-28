import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { streetVisibility } from '../src/street-visibility.js';
import { shapeQueue } from '../src/stage/shape-queue.js';
import { streetShape } from '../src/stage/street-shapes.js';
import { createTurf } from '../src/turf.js';
import { createGeometries } from '../src/scene-materials.js';
import { backgroundScript } from '../tools/lean-media.mjs';
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';

const front = new THREE.PerspectiveCamera(60, 1, .01, 50);
const back = new THREE.OrthographicCamera(-1, 1, 1, -1, .01, 50);
back.rotation.y = Math.PI;
back.updateMatrixWorld();

test('the camera and the sun compact different instances and restore placement and colour on exit', () => {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 6);
  for (let i=0; i<6; i++) {
    mesh.setMatrixAt(i, new THREE.Matrix4().makeTranslation(0,0,i%2 ? -4 : 4));
    mesh.setColorAt(i, new THREE.Color(i,0,0));
  }
  const group = new THREE.Group(), filter = streetVisibility();
  group.add(mesh);
  const old = [mesh.instanceMatrix, mesh.instanceColor].map(a=>a.array.slice());
  function check(eye, first) {
    assert.throws(()=>filter.draw(eye, [group], () => {
      assert.equal(mesh.count, 3);
      for (let i=0; i<3; i++){
        assert.equal(mesh.instanceColor.getX(i), 2*i+first);
        assert.equal(mesh.instanceMatrix.array[i*16+14], first ? -4 : 4);
      }
      throw new Error('test interruption');
    }), /test interruption/);
    assert.equal(mesh.count, 6);
    assert.deepEqual(mesh.instanceMatrix.updateRanges, []);
    assert.deepEqual(mesh.instanceColor.updateRanges, []);
    assert.deepEqual(mesh.instanceMatrix.array, old[0]);
    assert.deepEqual(mesh.instanceColor.array, old[1]);
  }
  check(front,1);
  check(back,0);
  mesh.visible = false;
  filter.draw(front,[group],()=>assert.equal(mesh.count,6));
  assert.equal(mesh.visible,false);
});

test('indexed batches restore map picking order, draw ranges and terrain depth ordering', () => {
  const geometry = new THREE.BufferGeometry(), positions=[], indices=[];
  for (let i=0; i<300; i++) {
    const z=i<128 ? 4 : -4;
    positions.push(0,0,z, .1,0,z, 0,.1,z);
    indices.push(i*3,i*3+1,i*3+2);
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);
  geometry.setDrawRange(0, 891);
  const group=new THREE.Group(), mesh=new THREE.Mesh(geometry), filter=streetVisibility();
  mesh.name='terrain/grass';
  group.add(mesh);
  filter.draw(front,[group],()=>{
    assert.equal(geometry.index.getX(0),384);
    assert.equal(geometry.drawRange.count,891-384);
    assert.equal(mesh.renderOrder,1);
  });
  assert.equal(mesh.renderOrder,0);
  assert.deepEqual([...geometry.index.array],indices);
  assert.equal(geometry.drawRange.count,891);
  filter.draw(back,[group],()=>assert.equal(geometry.drawRange.count,384));
  geometry.translate(0,0,20);
  filter.draw(front,[group],()=>assert.equal(mesh.visible,false));
  assert.ok(mesh.visible);
  assert.deepEqual([...geometry.index.array],indices);
});

test('a grassless yard emits no detail, the camera trims corn and the map sees it again', () => {
  function lawn(terrain) {
    const map={width:6,height:6,tiles:Array.from({length:36},()=>({terrain}))};
    return createTurf(map,new Float32Array(49).fill(.1),{},{time:{value:0}});
  }
  const water=lawn('water');
  water.follow(3,3,front);
  assert.equal(water.mesh.visible,false);
  water.dispose();
  const field=lawn('field'), g=field.mesh.geometry;
  field.follow(3,3);
  const all=g.instanceCount;
  assert.ok(all>10000);
  const eye=front.clone();
  eye.position.set(3,.2,3);
  eye.updateMatrixWorld();
  field.follow(3,3,eye);
  assert.ok(g.instanceCount>100 && g.instanceCount<all*.6);
  field.follow(3,3);
  assert.equal(g.instanceCount,all);
  field.follow(null,0);
  assert.equal(field.mesh.visible,false);
  field.dispose();
});

test('rock corners share the same vertex calculation without losing faces or seams', () => {
  const { boulder }=createGeometries('high');
  for(const [shape, count] of [[boulder,1620],[boulder.userData.plain,80]]) {
    assert.equal(shape.index.count,count*3);
    const {position,normal,uv}=shape.attributes;
    assert.ok(position.count < count);
    assert.equal(position.count,normal.count);
    assert.equal(position.count,uv.count);
    assert.ok(Math.max(...shape.index.array)<position.count);
  }
});

test('the packaged worker prepares the nearest neighbour first and produces the synchronous mesh', async () => {
  const script=await backgroundScript(fileURLToPath(new URL('../',import.meta.url)),'stage/shape-worker');
  const sent=[], pools={};
  let stopped=false;
  const worker={postMessage:job=>sent.push(job),terminate(){stopped=true;}};
  const self={postMessage:data=>worker.onmessage({data:structuredClone(data)})};
  runInNewContext(script.toString(),{self,console,atob});
  const queue=shapeQueue(false,pools,()=>worker);
  queue.begin();
  queue.offer('whole crop',4);
  queue.offer('tunica+',2);
  queue.finish();
  assert.deepEqual(sent,[{key:'tunica+',fine:false}]);
  self.onmessage({data:sent[0]});
  assert.equal(sent[1].key,'whole crop');
  const shape=queue.take('tunica+'), normal=streetShape('tunica+',false);
  assert.equal(queue.hits,1);
  for(const [key,a] of Object.entries(normal.attributes))assert.deepEqual(shape.attributes[key].array,a.array);
  assert.deepEqual(shape.index.array,normal.index.array);
  pools['whole crop']={};
  self.onmessage({data:sent[1]});
  assert.equal(queue.take('whole crop'),undefined);
  queue.stop();
  assert.ok(stopped);
});
