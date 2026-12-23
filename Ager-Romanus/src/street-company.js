// The people one meets on foot. The map's figures are made to be seen from a rooftop; within a few paces of the walker the same
// actors, at the same places and about the same business, are shown as sculpted bodies (stage/creatures.js). Presentation only.
import * as THREE from 'three';
import { Poses, bodyMaterial, troop, part } from './stage/sculpt.js';
import { bodyRig, person, horseRig, horseShape, choreography, amble, HAIR_COLOURS, TUNIC_COLOURS, CLOAK_COLOURS, TOGA_COLOURS } from './stage/creatures.js';
import { headGeometry, faceMap } from './portrait-mesh.js';
import { ADULT_HEIGHT } from './scene-scale.js';

/** Parcels within which bodies are shown, and within which they have a portrait's face. */
export const COMPANY_REACH = 9;
const CLOSE = 2.6, POOL = 40, NEAR_POOL = 14, MULES = 6;
const KIND = { man: 'tunica', woman: 'palla', citizen: 'toga' };
const DOING = { seller: 'sermo', customer: 'listen', candidate: 'contentio', petitioner: 'listen', worker: 'clap', shopper: 'listen', builder: 'walk' };

export function createCompany(scene, fine) {
  const moves = choreography(['stand', 'walk', 'listen', 'sermo', 'contentio', 'clap']), poses = new Poses(bodyRig(), moves.rows); moves.fill(poses);
  const cloth = bodyMaterial(poses), face = bodyMaterial(poses, { map: faceMap(), roughness: .72, cloth: false }), group = new THREE.Group(), pools = {};
  // The street's own pass draws the shadows from depth alone: the bodies keep their poses in it.
  cloth.material.allowOverride = face.material.allowOverride = false;
  const pool = (key, shape, skin, count) => { const mesh = troop(shape, skin, count); mesh.count = 0; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(mesh); shape.dispose(); pools[key] = mesh; };
  for (const kind of Object.values(KIND)) { pool(kind, person(kind, fine ? .05 : .075), cloth, POOL); pool(kind + '+', person(kind, fine ? .028 : .038, true), cloth, NEAR_POOL); }
  for (let i = 0; i < 6; i++) { const g = headGeometry(i, fine), uv = g.attributes.uv, head = part(g, 2, ['#ffffff'], new THREE.Matrix4().makeTranslation(0, 1.553, .005)); head.setAttribute('uv', uv); pool('head' + i, head, face, NEAR_POOL); }
  const gait = new Poses(horseRig(), MULES), hide = bodyMaterial(gait, { roughness: .75, cloth: false }); hide.material.allowOverride = false;
  pool('mule', horseShape(fine ? .042 : .06), hide, MULES);
  scene.add(group);
  const local = new THREE.Matrix4(), at = new THREE.Matrix4(), size = new THREE.Vector3(), spot = new THREE.Vector3(), turn = new THREE.Quaternion(), counts = {};
  /** `actors` are the town's (scene-activity.js); those with `near` set are drawn here. */
  function update(actors, eye, time) {
    for (const key of Object.keys(pools)) counts[key] = 0;
    const put = (key, matrix, row, ...dress) => {
      const mesh = pools[key], i = counts[key];
      if (i >= mesh.instanceMatrix.count) return false;
      counts[key]++; mesh.setMatrixAt(i, matrix); mesh.userData.rows.setX(i, row);
      if (dress.length) mesh.userData.dress(i, ...dress);
      return true;
    };
    for (const a of actors) {
      if (!a.near) continue;
      a.matrix.decompose(spot, turn, size);
      const scale = size.x, s = a.seed, walking = a.moving !== false && a.kind !== 'seller', far = Math.hypot(spot.x - eye.x, spot.z - eye.z);
      for (const [k, b] of a.bodies.entries()) {
        const kind = KIND[b.v], tall = ADULT_HEIGHT / 1.78 * (.95 + (s * 7 % 10) * .008), pick = list => list[(s * 13 + k * 5) % list.length];
        at.compose(spot, turn, size.setScalar(scale)).multiply(local.makeTranslation(b.x, 0, b.z)).scale(size.setScalar(tall / scale));
        const clip = walking ? 'walk' : DOING[a.kind] ?? 'stand', row = moves.row(clip, time * (clip === 'walk' ? 1.05 : .34) + s * .37), grey = s % 5 === 3;
        const wear = [pick(TUNIC_COLOURS), kind === 'toga' ? pick(TOGA_COLOURS) : pick(CLOAK_COLOURS), grey ? '#8d8378' : pick(HAIR_COLOURS)];
        if (far < CLOSE && put(kind + '+', at, row, ...wear)) put('head' + ((b.v === 'woman' ? 3 : 0) + (grey ? 2 : s % 2)), at, row);
        else put(kind, at, row, ...wear);
      }
      if (a.kind === 'cart') {
        const i = counts.mule, step = 1.33 / 1.42 * ADULT_HEIGHT / 1.78;
        at.compose(spot, turn, size.setScalar(scale)).multiply(local.makeTranslation(0, 0, .42)).scale(size.setScalar(step / scale));
        if (put('mule', at, i, ...[['#6b5140', '#2a201a', '#3a2c24'], ['#54443a', '#1e1714', '#2a211c'], ['#8a7a68', '#4a4038', '#5a4e44']][s % 3])) gait.set(i, amble(time * 1.05 + s, walking ? 1 : 0));
      }
    }
    for (const [key, mesh] of Object.entries(pools)) {
      mesh.count = counts[key]; mesh.visible = mesh.count > 0;
      if (mesh.visible) { mesh.instanceMatrix.needsUpdate = mesh.userData.rows.needsUpdate = true; for (const n of ['wearA', 'wearB', 'wearC']) mesh.geometry.attributes[n].needsUpdate = true; }
    }
  }
  return {
    group, update, get counts() { return { ...counts }; },
    dispose() { scene.remove(group); for (const mesh of Object.values(pools)) { mesh.geometry.dispose(); mesh.dispose(); } for (const { material, depth } of [cloth, face, hide]) { material.map?.dispose(); material.dispose(); depth.dispose(); } poses.texture.dispose(); gait.texture.dispose(); }
  };
}
