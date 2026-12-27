// Two shapes for one thing: the finished work near the eye, its plain twin beyond. Each instance is drawn by one of them.
import * as THREE from 'three';

const look = new THREE.Vector3();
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
    // A wide view always shows every plain instance. Panning it changes no buffers.
    if (!reach && !l?.reach) return;
    this.last = { x, z, reach };
    for (const { fine, far, places, tones, count } of this.pairs) {
      let near = 0, rest = 0;
      for (let i = 0; i < count; i++) {
        const offset = i * 16;
        const close = Math.hypot(places[offset+12] - x, places[offset+14] - z) < reach;
        const mesh = close ? fine : far, at = close ? near++ : rest++;
        const target = mesh.instanceMatrix.array;
        for (let j = 0; j < 16; j++) target[at*16+j] = places[offset+j];
        if (tones) mesh.instanceColor.setXYZ(at, tones[i*3], tones[i*3+1], tones[i*3+2]);
      }
      fine.count = near; far.count = rest; fine.visible = near > 0; far.visible = rest > 0; fine.instanceMatrix.needsUpdate = far.instanceMatrix.needsUpdate = true; if (tones) fine.instanceColor.needsUpdate = far.instanceColor.needsUpdate = true;
    }
  }
  /** Follows the map's camera, or the walker's place. The town is drawn plain from a view higher than `shapes`, and on foot beyond `street`. */
  view(camera, walker, { shapes, street }) {
    if (!this.pairs.length) return;
    if (walker) { this.sort(walker.x, walker.z, street); return; }
    camera.getWorldDirection(look); const t = -camera.position.y / look.y;
    this.sort(camera.position.x + look.x * t, camera.position.z + look.z * t, camera.top * 2 < shapes ? Math.hypot(camera.right, camera.top / Math.max(.3, -look.y)) + 1.5 : 0);
  }
}
