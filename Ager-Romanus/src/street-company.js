// The people, soldiers and beasts one meets. Far off the town's actors are figures made to be seen from a rooftop; near the
// walker, and under the eye when the map is close, the same actors, at the same places and about the same business, are
// shown as sculpted bodies (stage/creatures.js). Presentation only.
import * as THREE from 'three';
import { Poses, bodyMaterial, troop, part, sculpt, placed, weld } from './stage/sculpt.js';
import { HEADS, PAINTED_HAIR, streetHair, wholeHead } from './stage/heads.js';
import { bodyRig, person, horseRig, horseShape, oxShape, sheepShape, goatShape, dogShape, choreography, amble } from './stage/creatures.js';
import { headGeometry, faceMap } from './portrait-mesh.js';
import { STREET_MEDIA } from './street-media.js';
import { ADULT_HEIGHT } from './scene-scale.js';
import { mannersOf, mannersFrom, bodyFor, burdenFor, dressFor, greyOf, headFor, vehicleFor, beastFor } from './local-life.js';
import { life } from './building-ways.js';

/** Parcels within which a walker sees bodies, and within which they have a portrait's face. */
export const COMPANY_REACH = 9;
const CLOSE = 2.6;
const DOING = { seller: 'sermo', customer: 'listen', candidate: 'contentio', petitioner: 'listen', worker: 'clap', shopper: 'listen', fieldhand: 'hoe', reveller: 'acclaim', bucket: 'haul' };
/** How each load is carried, and how much slower. */
const GAIT = { baiulus: ['bear', .85], saccarius: ['stoop', .72], aquaria: ['balance', .8], corbularia: ['basket', .95], senex: ['lean', .62] };
const GRACES = 'stand walk listen sermo contentio clap acclaim haul hoe ride guard march strike bear stoop balance basket lean'.split(' ');
const PEOPLE = ['tunica', 'toga', 'palla', 'miles', 'bellator', 'legionary', 'rusticus', 'paenula', 'himation', 'chiton', 'punicus', 'bracatus', 'sagatus', 'hastatus', 'veles', 'italicus', 'iberus', 'libycus', 'pirata', 'baiulus', 'saccarius', 'aquaria', 'corbularia', 'senex'], ARMED = new Set(['miles', 'legionary', 'hastatus', 'veles', 'bellator', 'italicus', 'iberus', 'libycus', 'pirata']);
/** Hats and veils carry their own sculpted silhouette. Keep separate locks clear of them. */
const COVERED = new Set(['rusticus', 'paenula', 'punicus', 'veles', 'palla', 'corbularia', 'bracatus', 'miles', 'legionary', 'hastatus', 'bellator', 'italicus', 'iberus', 'libycus']);
/** Shape, height at the withers in metres as it is modelled and as it stands. */
const BEASTS = { mule: [horseShape, 1.42, 1.33], ass: [horseShape, 1.42, 1.06], ox: [oxShape, 1.42, 1.36], cattle: [oxShape, 1.42, 1.3], sheep: [sheepShape, 1.32, .68], goat: [goatShape, 1.4, .72], dog: [dogShape, 1.3, .58], wolf: [dogShape, 1.3, .78] };

const NEIGHBOURS = {fringe:0, curls:1, boy:2, kerchief:3, plait:4, girl:5};
function neighbourMap(redraw) {
  if (typeof Image === 'undefined') return new THREE.Texture();
  const map = new THREE.TextureLoader().load(STREET_MEDIA.portraits, redraw);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// Weld the fittings onto their bones once. No extra draws per sandal or pin.
function dressedBody(kind, cell) {
  const body = person(kind, cell, true), fittings = [];
  if (['palla','toga','himation','corbularia'].includes(kind)) {
    fittings.push(part(new THREE.TorusGeometry(.023,.005,5,14),1,['#cd994a'],placed(.129,1.421,.096)),
      part(new THREE.SphereGeometry(1,10,6),1,['#805032'],placed(.129,1.421,.096,0,0,0,.018,.018,.011)));
  }
  if (['tunica','toga','himation','senex','baiulus','saccarius','aquaria'].includes(kind)) {
    for (const sign of [-1,1]) {
      const bone = sign>0 ? 8 : 10, x = sign*.1;
      fittings.push(part(new THREE.SphereGeometry(1,10,6),bone,['#482b1b'],placed(x,.014,.047,0,0,0,.049,.015,.12)));
      for (const tilt of [-.3,.3]) fittings.push(part(new THREE.TorusGeometry(.04,.005,4,10),bone,['#865637'],
        placed(x,.104,-.01,Math.PI/2,tilt,0,1.02,1.12,1)));
      fittings.push(part(new THREE.TorusGeometry(.038,.007,4,10,Math.PI),bone,['#8b5a35'],placed(x,.028,.08,0,0,0,1.1,1.1,1.4)));
    }
  }
  return fittings.length ? weld(body.clone(), ...fittings) : body;
}

/**
 * `fine` asks for the smoother bodies; `crowd` is how many people may be shown at once; `world` gives the place its people and
 * `art` (scene-art.js) the timber and cloth of their boats and carts.
 */
export function createCompany(scene, fine, crowd = 120, { world = null, art = null, redraw } = {}) {
  const manners = mannersOf(world), fleet = new Map(), known = new WeakMap();
  const moves = choreography(GRACES), poses = new Poses(bodyRig(), moves.rows); moves.fill(poses);
  const cloth = bodyMaterial(poses, { street: true }), face = bodyMaterial(poses, { map: faceMap(false, redraw), roughness: .72, cloth: false }), localFace = bodyMaterial(poses, { map: neighbourMap(redraw), roughness: .72, cloth: false }),
    group = new THREE.Group(), pools = {}, HERD = 48;
  const gait = new Poses(horseRig(), HERD), hide = bodyMaterial(gait, { roughness: .78, cloth: false });
  // The street's own pass draws the shadows from depth alone: the bodies keep their poses in it.
  for (const skin of [cloth, face, localFace, hide]) skin.material.allowOverride = false;
  // A body is sculpted the first time somebody needs it.
  const makers = { ...Object.fromEntries(PEOPLE.flatMap(kind => [[kind, () => [person(kind, fine ? .05 : .075, !COVERED.has(kind)), cloth, crowd]], [`${kind}+`, () => [dressedBody(kind, fine ? .028 : .038), cloth, 14]]])), ...Object.fromEntries(Object.entries(BEASTS).map(([kind, [shape]]) => [kind, () => [shape(fine ? .042 : .06), hide, HERD]])) };
  // Each head three ways: whole, for those a few steps off; the painted face; and what stands out from the face.
  for (const [name, { look, build, size = 1 }] of Object.entries(HEADS)) {
    makers[`whole ${name}`] = () => [sculpt(wholeHead(name), fine ? .017 : .026), cloth, crowd];
    const index = NEIGHBOURS[name], street = index !== undefined;
    makers[`face ${name}`] = () => { const g = headGeometry(index ?? look, fine, {...build, street}), { uv } = g.attributes, head = part(g, 2, ['#ffffff', 4], new THREE.Matrix4().makeTranslation(0, 1.53 + .023 * size, .005).scale(new THREE.Vector3(size, size, size))); head.setAttribute('uv', uv); return [head, street ? localFace : face, 16]; };
    makers[`hair ${name}`] = () => [streetHair(name, fine ? .009 : .013), cloth, 16];
  }
  const pool = key => { if (!pools[key]) { const [shape, skin, count] = makers[key](), mesh = pools[key] = troop(shape, skin, count); mesh.count = 0; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(mesh); shape.dispose(); } return pools[key]; };
  scene.add(group);
  const local = new THREE.Matrix4(), at = new THREE.Matrix4(), size = new THREE.Vector3(), spot = new THREE.Vector3(), turn = new THREE.Quaternion(), upright = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), counts = {}, adult = ADULT_HEIGHT / 1.78;
  const put = (key, row, dress) => {
    const mesh = pool(key), i = counts[key] ??= 0;
    if (i >= mesh.instanceMatrix.count) return false;
    counts[key]++; mesh.setMatrixAt(i, at); mesh.userData.rows.setX(i, row); mesh.userData.dress(i, ...dress);
    return true;
  };
  /** What an actor is and wears is settled once: the same man keeps his hat. */
  const settled = a => {
    let it = known.get(a), sign = `${a.traffic ?? ''}/${a.loaded ?? ''}`; if (it?.sign === sign) return it;
    const stock = a.stock && art?.house ? vehicleFor(manners, a) : null, ways = a.speech ? mannersFrom(manners, a.speech) : manners, people = (a.bodies ?? []).map((b, k) => { const free = a.moving !== false && a.kind !== 'seller' && !DOING[a.kind] && !a.clip && !a.stock && !a.beasts?.length && !a.military && !a.speech && !(b.y > .05), kind = free && burdenFor(b.v, a.seed * 5 + k) || bodyFor(ways, b.v, a.seed * 5 + k, a.culture); return { kind, wear: dressFor(ways, kind, a.seed * 5 + k, k), head: headFor(ways, kind, b.v, a.seed * 5 + k, greyOf(kind, a.seed * 5 + k, k)) }; });
    for (const p of people) {
      p.faceTone = p.wear[3];
      if (p.head === 'curls') p.wear[3] = p.faceTone.map((n,i)=>n*[.55,.47,.42][i]);
    }
    const team = (a.beasts ?? []).map((b, k) => beastFor(manners, b.kind, a.seed * 3 + k)); it = { sign, stock, people, team }; known.set(a, it); return it;
  };
  const vehicle = (a, { name, size: k, style }) => {
    const key = `${name}:${JSON.stringify(style)}`; if (!fleet.has(key)) { const mesh = new THREE.InstancedMesh(art.work({ key, name, style }), art.materials.edifice, 12); mesh.setColorAt(0, life(0, 1)); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.count = 0; group.add(mesh); fleet.set(key, mesh); }
    const mesh = fleet.get(key); if (mesh.count >= 12) return; mesh.setColorAt(mesh.count, life(a.seed + 7, 1 + a.seed % 3, 100, .4)); mesh.setMatrixAt(mesh.count++, at.compose(spot, turn, size.setScalar(adult * 10 * k)));
  };
  let strides = 0;
  /** `actors` are the town's (scene-activity.js); those with `near` set are drawn here. Nobody has a face from `eye` further off than CLOSE. */
  const frustum = new THREE.Frustum(), bounds = new THREE.Sphere();
  function update(actors, eye, time, camera) {
    if (camera) frustum.setFromProjectionMatrix(local.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const key of Object.keys(counts)) counts[key] = 0;
    strides = 0; for (const mesh of fleet.values()) mesh.count = 0;
    for (const a of actors) {
      if (!a.near) continue;
      a.matrix.decompose(spot, turn, size);
      if (camera) {
        bounds.center.copy(spot);
        bounds.radius = a.stock || a.military || a.beasts ? 1.6 : .57;
        if (!frustum.intersectsSphere(bounds)) continue;
      }
      const scale = size.x, s = a.seed, { stock, people, team } = settled(a), walking = a.moving !== false && a.kind !== 'seller' && !DOING[a.kind] && !a.clip, far = Math.hypot(spot.x - eye.x, spot.z - eye.z, spot.y - eye.y), big = a.military && !a.stock ? 1.12 : 1;
      // A man stooping to the row bends his back; the figure he replaces was tipped as a whole.
      const stance = a.kind === 'fieldhand' ? upright.setFromAxisAngle(up, a.facing) : turn, place = (x, y, z, k, girth = 1) => at.compose(spot, stance, size.setScalar(scale)).multiply(local.makeTranslation(x, y, z)).scale(size.set(k * girth / scale, k / scale, k * girth / scale));
      if (stock) vehicle(a, stock);
      const crew = stock?.crew; for (const [k, b] of (crew ?? a.bodies ?? []).entries()) {
        const { kind, wear, head, faceTone } = people[Math.min(k, people.length - 1)] ?? { kind: 'tunica', wear: dressFor(manners, 'tunica', s, k), head: 'crop' }, arms = ARMED.has(kind), seated = !crew && b.y > .05;
        const clip = crew ? b[3] : seated ? 'ride' : arms ? a.tilt ? 'stand' : a.kind === 'fighter' && !a.cheer ? 'strike' : walking ? 'march' : 'guard' : walking ? GAIT[kind]?.[0] ?? 'walk' : a.clip ?? DOING[a.kind] ?? 'stand';
        const own = n => ((s * 7 + k * 13) * n % 17) / 17, pace = (clip === 'walk' || clip === 'march' ? 1.05 : GAIT[kind] && walking ? 1.05 * GAIT[kind][1] : clip === 'strike' ? .62 : clip === 'hoe' ? .5 : .34) * (.9 + .2 * own(3)), row = moves.row(clip, time * pace + s * .37 + k * .21), tall = adult * big * (b.v === 'child' ? .56 + .2 * own(5) : b.v === 'woman' ? .89 + .09 * own(5) : .94 + .13 * own(5)), girth = .92 + .22 * own(11);
        if (crew) place(b[0] * adult * stock.size, b[1] * adult * stock.size, b[2] * adult * stock.size, tall, girth); else place(b.x, seated ? b.y - .02 : b.y, b.z, tall, girth);
        if (far < CLOSE && (counts[`face ${head}`]??0)<16 && put(`${kind}+`, row, wear)) {
          put(`face ${head}`, row, ['#ffffff', '#ffffff', '#ffffff', faceTone ?? wear[3]]);
          if (!COVERED.has(kind)) put(`hair ${head}`, row, [wear[0], wear[1], PAINTED_HAIR[HEADS[head].look], wear[3]]);
        } else if (put(kind, row, wear) && !COVERED.has(kind)) put(`whole ${head}`, row, wear);
      }
      const draught = stock?.team ? stock.team.map(([kind, x]) => ({ kind, x: x * adult / scale, z: 3.75 * adult / scale })) : a.beasts ?? [];
      for (const [k, b] of draught.entries()) {
        if (strides >= HERD) break;
        const { kind, dress, size: own } = stock?.team ? beastFor(manners, b.kind, s * 3 + k) : team[k], [, modelled, stands] = BEASTS[kind], i = strides, graze = kind === 'sheep' || kind === 'cattle' || kind === 'goat';
        place(b.x, 0, b.z, stands / modelled * adult * own);
        if (put(kind, i, dress)) { strides++; gait.set(i, graze ? { ...amble(time * .3 + s, .35), 1: [.62 + .4 * Math.sin(time * .21 + s * 1.7), .14 * Math.sin(time * .5 + s), 0], 2: [.25, 0, 0] } : amble(time * 1.05 + s + k * .4, walking ? 1 : 0)); }
      }
      // A dog goes with the flock.
      if (a.kind === 'sheep' && s % 7 === 2 && strides < HERD) { const i = strides, dog = beastFor(manners, 'ass', s); place(.32, 0, .1, .58 / 1.3 * adult * (.85 + .3 * (s % 5) / 5)); if (put('dog', i, [dog.dress[0], dog.dress[2]])) { strides++; gait.set(i, amble(time * .9 + s, .5)); } }
    }
    for (const mesh of fleet.values()) { mesh.visible = mesh.count > 0; if (mesh.visible) { mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; } }
    for (const [key, mesh] of Object.entries(pools)) {
      mesh.count = counts[key] ?? 0; mesh.visible = mesh.count > 0;
      if (mesh.visible) { mesh.instanceMatrix.needsUpdate = mesh.userData.rows.needsUpdate = true; for (const n of ['wearA', 'wearB', 'wearC', 'wearD']) mesh.geometry.attributes[n].needsUpdate = true; }
    }
  }
  return {
    group, update, key: manners.key, get counts() { return { ...counts }; },
    dispose() { scene.remove(group); for (const mesh of fleet.values()) mesh.dispose(); for (const mesh of Object.values(pools)) { mesh.geometry.dispose(); mesh.dispose(); } for (const { material, depth } of [cloth, face, localFace, hide]) { material.map?.dispose(); material.dispose(); depth.dispose(); } poses.texture.dispose(); gait.texture.dispose(); }
  };
}
