import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Tiers} from '../src/tiers.js';

test('wide pans leave buffers untouched and zoom restores each instance with its tint', () => {
  const shape = new THREE.BoxGeometry(), material = new THREE.MeshBasicMaterial();
  const fine = new THREE.InstancedMesh(shape, material, 5), tiers = new Tiers();
  for (let i=0; i<5; i++) {
    fine.setMatrixAt(i, new THREE.Matrix4().makeTranslation(i,0,0));
    fine.setColorAt(i, new THREE.Color(i/4,0,0));
  }
  const far = tiers.add(fine, shape);
  const check = (mesh, ids) => {
    assert.equal(mesh.count, ids.length);
    ids.forEach((id,i) => {
      assert.equal(mesh.instanceMatrix.array[i*16+12], id);
      assert.equal(mesh.instanceColor.getX(i), id/4);
    });
  };
  tiers.sort(2,0,1.5);
  check(fine,[1,2,3]); check(far,[0,4]);
  tiers.sort(2,0,0);
  check(fine,[]); check(far,[0,1,2,3,4]);
  const version = far.instanceMatrix.version;
  tiers.sort(10,12,0);
  assert.equal(far.instanceMatrix.version, version);
  tiers.sort(4,0,1.5);
  check(fine,[3,4]); check(far,[0,1,2]);
});
