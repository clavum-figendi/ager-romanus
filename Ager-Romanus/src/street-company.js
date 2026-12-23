// The people, soldiers and beasts one meets. Far off the town's actors are figures made to be seen from a rooftop; near the
// walker, and under the eye when the map is close, the same actors, at the same places and about the same business, are
// shown as sculpted bodies (stage/creatures.js). Presentation only.
import * as THREE from 'three';
import { Poses, bodyMaterial, troop, part } from './stage/sculpt.js';
import { bodyRig, person, horseRig, horseShape, oxShape, sheepShape, choreography, amble, HAIR_COLOURS, TUNIC_COLOURS, CLOAK_COLOURS, TOGA_COLOURS } from './stage/creatures.js';
import { headGeometry, faceMap } from './portrait-mesh.js';
import { ADULT_HEIGHT } from './scene-scale.js';

/** Parcels within which a walker sees bodies, and within which they have a portrait's face. */
export const COMPANY_REACH = 9;
const CLOSE = 2.6, KIND = { man: 'tunica', child: 'tunica', woman: 'palla', citizen: 'toga', soldier: 'miles', warrior: 'bellator' };
const DOING = { seller: 'sermo', customer: 'listen', candidate: 'contentio', petitioner: 'listen', worker: 'clap', shopper: 'listen', fieldhand: 'hoe', reveller: 'acclaim', bucket: 'haul' };
const GRACES = 'stand walk listen sermo contentio clap acclaim haul hoe ride guard march strike'.split(' ');
const SHIELDS = ['#8e2f24', '#b58a3a', '#8a4a2c', '#3f5a4a', '#a33d2a', '#c9b98e'];
const TROUSERS = ['#7a5a3c', '#5d6a4c', '#8a7a55', '#6a4236', '#8b8470'], WARS = ['#5c6f58', '#9c6b34', '#7a2f28', '#40566a', '#a3884e'];
const COATS = { mule: [['#6b5140', '#2a201a', '#3a2c24'], ['#54443a', '#1e1714', '#2a211c'], ['#8a7a68', '#4a4038', '#5a4e44']], ox: [['#b8aa94', '#8f826e'], ['#cfc4ae', '#a89a84'], ['#9c8468', '#6f5a45']], cattle: [['#8a5f3f', '#6b4630'], ['#b39372', '#8b6d50'], ['#c9bca6', '#9c8d76'], ['#5f4433', '#42301f']], sheep: [['#ddd2b8', '#4a3d33'], ['#cfc2a2', '#8a7a66'], ['#a8967a', '#3f342b']] };
/** Shape, height at the withers in metres as it is modelled and as it stands. */
const BEASTS = { mule: [horseShape, 1.42, 1.33], ox: [oxShape, 1.42, 1.36], cattle: [oxShape, 1.42, 1.24], sheep: [sheepShape, 1.32, .68] };

/** `fine` asks for the smoother bodies; `crowd` is how many people may be shown at once. */
export function createCompany(scene, fine, crowd = 120) {
  const moves = choreography(GRACES), poses = new Poses(bodyRig(), moves.rows); moves.fill(poses);
  const cloth = bodyMaterial(poses), face = bodyMaterial(poses, { map: faceMap(), roughness: .72, cloth: false }), group = new THREE.Group(), pools = {}, HERD = 48;
  const gait = new Poses(horseRig(), HERD), hide = bodyMaterial(gait, { roughness: .78, cloth: false });
  // The street's own pass draws the shadows from depth alone: the bodies keep their poses in it.
  for (const skin of [cloth, face, hide]) skin.material.allowOverride = false;
  // A body is sculpted the first time somebody needs it.
  const makers = { ...Object.fromEntries([...new Set(Object.values(KIND))].flatMap(kind => [[kind, () => [person(kind, fine ? .05 : .075), cloth, crowd]], [`${kind}+`, () => [person(kind, fine ? .026 : .038, true), cloth, 14]]])), ...Object.fromEntries(Object.entries(BEASTS).map(([kind, [shape]]) => [kind, () => [shape(fine ? .042 : .06), hide, HERD]])) };
  for (let i = 0; i < 6; i++) makers[`head${i}`] = () => { const g = headGeometry(i, fine), { uv } = g.attributes, head = part(g, 2, ['#ffffff'], new THREE.Matrix4().makeTranslation(0, 1.553, .005)); head.setAttribute('uv', uv); return [head, face, 28]; };
  const pool = key => { if (!pools[key]) { const [shape, skin, count] = makers[key](), mesh = pools[key] = troop(shape, skin, count); mesh.count = 0; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(mesh); shape.dispose(); } return pools[key]; };
  scene.add(group);
  const local = new THREE.Matrix4(), at = new THREE.Matrix4(), size = new THREE.Vector3(), spot = new THREE.Vector3(), turn = new THREE.Quaternion(), upright = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), counts = {}, adult = ADULT_HEIGHT / 1.78;
  const put = (key, row, dress) => {
    const mesh = pool(key), i = counts[key] ??= 0;
    if (i >= mesh.instanceMatrix.count) return false;
    counts[key]++; mesh.setMatrixAt(i, at); mesh.userData.rows.setX(i, row); mesh.userData.dress(i, ...dress);
    return true;
  };
  let strides = 0;
  /** `actors` are the town's (scene-activity.js); those with `near` set are drawn here. Nobody has a face from `eye` further off than CLOSE. */
  function update(actors, eye, time) {
    for (const key of Object.keys(counts)) counts[key] = 0;
    strides = 0;
    for (const a of actors) {
      if (!a.near) continue;
      a.matrix.decompose(spot, turn, size);
      const scale = size.x, s = a.seed, walking = a.moving !== false && a.kind !== 'seller' && !DOING[a.kind], far = Math.hypot(spot.x - eye.x, spot.z - eye.z, spot.y - eye.y), big = a.military ? 1.12 : 1;
      // A man stooping to the row bends his back; the figure he replaces was tipped as a whole.
      const stance = a.kind === 'fieldhand' ? upright.setFromAxisAngle(up, a.facing) : turn, place = (x, y, z, k) => at.compose(spot, stance, size.setScalar(scale)).multiply(local.makeTranslation(x, y, z)).scale(size.setScalar(k / scale));
      for (const [k, b] of (a.bodies ?? []).entries()) {
        const kind = KIND[b.v] ?? 'tunica', arms = kind === 'miles' || kind === 'bellator', pick = list => list[(s * 13 + k * 5) % list.length], grey = s % 5 === 3, seated = b.y > .05;
        const clip = seated ? 'ride' : arms ? a.tilt ? 'stand' : a.kind === 'fighter' && !a.cheer ? 'strike' : walking ? 'march' : 'guard' : walking ? 'walk' : DOING[a.kind] ?? 'stand';
        const pace = clip === 'walk' || clip === 'march' ? 1.05 : clip === 'strike' ? .62 : clip === 'hoe' ? .5 : .34, row = moves.row(clip, time * pace + s * .37);
        const wear = arms ? [kind === 'miles' ? '#8f3a2c' : pick(TROUSERS), kind === 'miles' ? SHIELDS[(s >> 3) % 3] : pick(WARS), pick(HAIR_COLOURS)] : [pick(TUNIC_COLOURS), kind === 'toga' ? pick(TOGA_COLOURS) : pick(CLOAK_COLOURS), grey ? '#8d8378' : pick(HAIR_COLOURS)];
        place(b.x, seated ? b.y - .02 : b.y, b.z, adult * big * (b.v === 'child' ? .68 : .95 + (s * 7 % 10) * .008));
        if (far < CLOSE && put(`${kind}+`, row, wear)) put(`head${(b.v === 'woman' ? 3 : 0) + (grey ? 2 : s % 2)}`, row, []);
        else put(kind, row, wear);
      }
      for (const b of a.beasts ?? []) {
        if (strides >= HERD) break;
        const [, modelled, stands] = BEASTS[b.kind], i = strides, dress = COATS[b.kind];
        place(b.x, 0, b.z, stands / modelled * adult * (b.kind === 'sheep' || b.kind === 'cattle' ? .94 + (s * 11 % 9) * .015 : 1));
        if (put(b.kind, i, dress[s % dress.length])) { strides++; gait.set(i, b.kind === 'sheep' || b.kind === 'cattle' ? { ...amble(time * .3 + s, .35), 1: [.62 + .4 * Math.sin(time * .21 + s * 1.7), .14 * Math.sin(time * .5 + s), 0], 2: [.25, 0, 0] } : amble(time * 1.05 + s, walking ? 1 : 0)); }
      }
    }
    for (const [key, mesh] of Object.entries(pools)) {
      mesh.count = counts[key] ?? 0; mesh.visible = mesh.count > 0;
      if (mesh.visible) { mesh.instanceMatrix.needsUpdate = mesh.userData.rows.needsUpdate = true; for (const n of ['wearA', 'wearB', 'wearC']) mesh.geometry.attributes[n].needsUpdate = true; }
    }
  }
  return {
    group, update, get counts() { return { ...counts }; },
    dispose() { scene.remove(group); for (const mesh of Object.values(pools)) { mesh.geometry.dispose(); mesh.dispose(); } for (const { material, depth } of [cloth, face, hide]) { material.map?.dispose(); material.dispose(); depth.dispose(); } poses.texture.dispose(); gait.texture.dispose(); }
  };
}
