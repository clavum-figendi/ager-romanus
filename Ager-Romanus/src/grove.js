// A close stand of trees. Only one mesh and one depth draw per species, however many trees share a hillside.
import * as THREE from 'three';
import {TREE} from './city-sprites.js';
import {FOLIAGE, leafMaterial, treeShapes} from './greenery.js';

const species = Object.keys(TREE).sort((a,b) => TREE[a]-TREE[b]);
const colours = species.map(kind => FOLIAGE[kind].map(tone => new THREE.Color(tone)));

export function livingGrove(group, trees, ground, art, compact) {
  const {materials, geometries, season, cityArt} = art;
  const {leafTone, clearing} = materials.paintedTrees.uniforms;
  const batches = new Map(), transform = new THREE.Matrix4(), colour = new THREE.Color();
  const counts = new Uint32Array(species.length);
  for (const t of trees) counts[t.species]++;
  function batch(id) {
    if (!materials.canopy) {
      const leaves = materials.canopy = leafMaterial(true, cityArt.time);
      leaves.allowOverride = false;
      materials.canopyDepth = new THREE.MeshDepthMaterial({map:leaves.map, alphaTest:leaves.alphaTest, side:THREE.DoubleSide, colorWrite:false});
      const shapes = treeShapes(compact ? 3 : 8);
      for (const [name, g] of Object.entries(shapes)) {
        if (Object.hasOwn(TREE, name)) geometries['canopy-' + name] = g;
        else g.dispose();
      }
    }
    const mesh = new THREE.InstancedMesh(geometries['canopy-' + species[id]], materials.canopy, counts[id]);
    mesh.name = 'canopy/' + species[id];
    mesh.customDepthMaterial = materials.canopyDepth;
    mesh.castShadow = true;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.count = 0;
    batches.set(id, mesh);
    group.add(mesh);
    return mesh;
  }

  let last = null;
  const update = (walker, close, patches, changed) => {
    // The nearest patches are trees in the round. On foot the painter supplies the skyline beyond them.
    const radius = walker ? compact ? 3.5 : 7 : 0;
    const x = walker?.x ?? 0, z = walker?.z ?? 0, month = season.value;
    if (last && last.month === month && last.radius === radius && close === last.close && !changed &&
        (!radius || (last.x-x)**2 + (last.z-z)**2 < .04)) return;
    last = {x,z,month,radius,close};
    clearing.value.set(x,z,radius);
    for (const mesh of batches.values()) mesh.count = 0;
    if (close || walker) {
      const shade = leafTone.value;
      for (const p of patches) {
        if (walker ? x + radius < p.bounds.min.x || x - radius > p.bounds.max.x ||
          z + radius < p.bounds.min.z || z - radius > p.bounds.max.z : p.mesh === undefined) continue;
        for (const tree of p.trees) {
          const {x:u, z:v, height:h, seed, species:id} = tree;
          if (walker && (x-u)**2 + (z-v)**2 >= radius*radius) continue;
          const mesh = batches.get(id) ?? batch(id), i = mesh.count++;
          const width = (.9+.21*seed)*h;
          transform.makeRotationY(seed*6.2831853);
          transform.scale(scale.set(width,h,2*h-width));
          transform.setPosition(u,ground(u,v)-.005,v);
          mesh.setMatrixAt(i,transform);
          const base = colours[id][month], tint = .83 + .3 * seed;
          mesh.setColorAt(i,colour.setRGB(base.r*shade.x*tint,base.g*shade.y*tint,base.b*shade.z*tint));
        }
      }
    }
    for (const mesh of batches.values()) {
      mesh.visible = mesh.count > 0;
      if (!mesh.visible) continue;
      mesh.boundingSphere = null;
      for (const a of [mesh.instanceMatrix,mesh.instanceColor]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0,mesh.count*a.itemSize);
        a.needsUpdate = true;
      }
    }
  };
  update.overview = on => {
    clearing.value.z = on ? 0 : last?.radius ?? 0;
    for (const mesh of batches.values()) mesh.visible = !on && mesh.count > 0;
  };
  return update;
}

const scale = new THREE.Vector3();
