import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {accelerateTerrain} from '../src/terrain-picking.js';

for (const indexed of [true, false]) test('terrain picking matches Three across rows, seams and misses, indexed='+indexed, () => {
  const grid = new THREE.PlaneGeometry(26, 19, 26, 19);
  const g = indexed ? grid : grid.toNonIndexed();
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
  mesh.position.set(1, 2, 0);
  mesh.updateMatrixWorld();
  const caster = new THREE.Raycaster(), hits = fn => {
    const out = [];
    fn.call(mesh, caster, out);
    return out.map(h => [h.faceIndex, h.distance, h.uv]);
  };
  accelerateTerrain(mesh);
  for (const [start, count] of [[0, Infinity], [15, 777]]) {
    g.setDrawRange(start, count);
    for (let i = -16; i <= 16; i++) for (const slope of [0, .35]) {
      caster.set(new THREE.Vector3(i, i * .5, 6), new THREE.Vector3(slope, 0, -1).normalize());
      assert.deepEqual(hits(mesh.raycast), hits(THREE.Mesh.prototype.raycast));
      assert.deepEqual(g.drawRange, {start, count});
    }
  }
});
