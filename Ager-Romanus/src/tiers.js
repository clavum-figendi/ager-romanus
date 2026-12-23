// Two shapes for one thing: the finished work near the eye, its plain twin beyond. Each instance is drawn by one of them.
import * as THREE from 'three';

const matrix = new THREE.Matrix4(), look = new THREE.Vector3();
/** Pairs an instanced mesh with one of the plain shape; both draw the same places until `sort` divides them. */
export class Tiers {
  constructor() { this.pairs = []; this.last = null; }
  add(fine, plain) {
    const count = fine.count, far = new THREE.InstancedMesh(plain, fine.material, count);
    far.name = `${fine.name}/plain`; far.castShadow = fine.castShadow; far.receiveShadow = fine.receiveShadow; far.boundingSphere = fine.boundingSphere;
    this.pairs.push({ fine, far, places: fine.instanceMatrix.array.slice(), tones: fine.instanceColor?.array.slice() ?? null, count }); fine.count = 0; far.instanceMatrix.array.set(fine.instanceMatrix.array);
    if (fine.instanceColor) far.instanceColor = fine.instanceColor.clone();
    return far;
  }
  /** Within `reach` parcels of (x, z) the finished shape is shown. */
  sort(x, z, reach) {
    const l = this.last; if (l && Math.abs(l.reach - reach) < reach * .1 + .01 && Math.hypot(l.x - x, l.z - z) < Math.max(.8, reach * .08)) return;
    this.last = { x, z, reach };
    for (const { fine, far, places, tones, count } of this.pairs) {
      let near = 0, rest = 0;
      for (let i = 0; i < count; i++) {
        matrix.fromArray(places, i * 16); const e = matrix.elements;
        const [mesh, at] = Math.hypot(e[12] - x, e[14] - z) < reach ? [fine, near++] : [far, rest++]; mesh.setMatrixAt(at, matrix); if (tones) mesh.instanceColor.set(tones.subarray(i * 3, i * 3 + 3), at * 3);
      }
      fine.count = near; far.count = rest; fine.visible = near > 0; far.visible = rest > 0; fine.instanceMatrix.needsUpdate = far.instanceMatrix.needsUpdate = true; if (tones) fine.instanceColor.needsUpdate = far.instanceColor.needsUpdate = true;
    }
  }
  /** Follows the map's camera, or the walker's place. The whole town at once is drawn plain. */
  view(camera, walker = null) {
    if (!this.pairs.length) return;
    if (walker) { this.sort(walker.x, walker.z, 11); return; }
    camera.getWorldDirection(look); const t = -camera.position.y / look.y;
    this.sort(camera.position.x + look.x * t, camera.position.z + look.z * t, camera.top < 11 ? Math.hypot(camera.right, camera.top / Math.max(.3, -look.y)) + 1.5 : 0);
  }
}
