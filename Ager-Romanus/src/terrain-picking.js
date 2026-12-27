import {Box3, Matrix4, Mesh, Ray, Vector3} from 'three';

// Terrain triangles are emitted in survey order. A short run usually spans only
// a few rows. Test its bounds before asking Three to intersect individual faces.
// Build lazily so unvisited landscapes and previews never pay for the index.
const RUN = 128 * 3;
export function accelerateTerrain(mesh) {
  const g = mesh.geometry, position = g.attributes.position, index = g.index;
  const count = index?.count ?? position.count;
  if (count <= RUN) return;
  const bounds = [], ray = new Ray(), inverse = new Matrix4();
  mesh.raycast = function (caster, hits) {
    if (!bounds.length) {
      const point = new Vector3();
      for (let first = 0; first < count; first += RUN) {
        const box = new Box3(), end = Math.min(count, first + RUN);
        for (let i = first; i < end; i++)
          box.expandByPoint(point.fromBufferAttribute(position, index ? index.getX(i) : i));
        bounds.push(box);
      }
    }
    ray.copy(caster.ray).applyMatrix4(inverse.copy(this.matrixWorld).invert());
    const {start, count: length} = g.drawRange;
    try {
      for (let i = 0; i < bounds.length; i++) {
        if (!ray.intersectsBox(bounds[i])) continue;
        const first = Math.max(start, i * RUN), end = Math.min(start + length, (i + 1) * RUN, count);
        if (end <= first) continue;
        g.setDrawRange(first, end - first);
        Mesh.prototype.raycast.call(this, caster, hits);
      }
    } finally {
      g.setDrawRange(start, length);
    }
  };
}
