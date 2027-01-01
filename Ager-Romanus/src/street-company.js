// The people, soldiers and beasts one meets. Far off the town's actors are figures made to be seen from a rooftop; near the
// walker, and under the eye when the map is close, the same actors, at the same places and about the same business, are
// shown as sculpted bodies (stage/creatures.js). Presentation only.
import * as THREE from 'three';
import { Poses, bodyMaterial, troop } from './stage/sculpt.js';
import { complexion, faceDyes, hairDyes, onStreetSheet } from './stage/heads.js';
import { bodyRig, horseRig, choreography, amble } from './stage/creatures.js';
import { streetShape, hairKey, COVERED, BEASTS } from './stage/street-shapes.js';
import { shapeQueue } from './stage/shape-queue.js';
import { faceMap, sheetMap } from './portrait-mesh.js';
import { STREET_MEDIA } from './street-media.js';
import { ADULT_HEIGHT } from './scene-scale.js';
import { mannersOf, mannersFrom, bodyFor, burdenFor, weathered, dressFor, greyOf, headFor, vehicleFor, beastFor } from './local-life.js';
import { life } from './building-ways.js';
import { FESTIVE_KINDS, dyed, festive } from './stage/festive.js';
import { noise } from './scene-model.js';

/** Parcels within which a walker sees bodies, and within which they have a portrait's face. */
export const COMPANY_REACH = 9;
const CLOSE = 2.6;
const DOING = { seller: 'sermo', customer: 'listen', candidate: 'contentio', petitioner: 'listen', worker: 'clap', shopper: 'listen', fieldhand: 'hoe', reveller: 'acclaim', bucket: 'haul' };
/** How each load is carried, and how much slower. */
const GAIT = { baiulus: ['bear', .85], saccarius: ['stoop', .72], aquaria: ['balance', .8], corbularia: ['basket', .95], senex: ['lean', .62] };
const GRACES = 'stand walk listen sermo contentio clap acclaim cheer fist scorn haul hoe ride guard march strike bear stoop balance basket lean run sit fallen'.split(' '), FESTIVE = new Set(FESTIVE_KINDS);
const GRAZING = new Set(['sheep', 'cattle', 'goat', 'pig']);
const ARMED = new Set(['miles', 'legionary', 'hastatus', 'veles', 'velesCap', 'bellator', 'italicus', 'iberus', 'libycus', 'pirata']);
/**
 * `fine` asks for the smoother bodies; `crowd` is how many people may be shown at once; `world` gives the place its people and
 * `art` (scene-art.js) the timber and cloth of their boats and carts.
 */
export function createCompany(scene, fine, crowd = 120, { world = null, art = null, redraw } = {}) {
  const manners = mannersOf(world), fleet = new Map(), known = new WeakMap();
  const moves = choreography(GRACES), poses = new Poses(bodyRig(), moves.rows); moves.fill(poses);
  const cloth = bodyMaterial(poses, { street: true }), face = bodyMaterial(poses, { map: faceMap(redraw), roughness: .71, cloth: false, street: true }), localFace = bodyMaterial(poses, { map: sheetMap(STREET_MEDIA.portraits, redraw), roughness: .71, cloth: false, street: true }),
    group = new THREE.Group(), pools = {}, HERD = 48;
  const gait = new Poses(horseRig(), HERD), hide = bodyMaterial(gait, { roughness: .78, cloth: false });
  // The street's own pass draws the shadows from depth alone: the bodies keep their poses in it.
  for (const skin of [cloth, face, localFace, hide]) skin.material.allowOverride = false;
  const pending = shapeQueue(fine, pools);
  function make(key) {
    if (FESTIVE.has(key)) return [festive(key), key === 'garland' || key === 'loaves' ? hide : cloth, key === 'garland' || key === 'loaves' ? HERD : crowd];
    const shape = pending.take(key) ?? streetShape(key, fine);
    if (BEASTS[key]) return [shape, hide, HERD];
    if (key.startsWith('face ')) return [shape, onStreetSheet(key.slice(5)) ? localFace : face, 16];
    return [shape, cloth, key.endsWith('+') ? 14 : key.startsWith('hair ') ? 16 : crowd];
  }
  const pool = key => { if (!pools[key]) { const [shape, skin, count] = make(key), mesh = pools[key] = troop(shape, skin, count); mesh.count = 0; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(mesh); shape.dispose(); } return pools[key]; };
  // The sky is occluded at people's feet even under cloud or an awning.
  // One translucent batch for all nearby feet. Keep it out of the depth map.
  const patch = new THREE.CircleGeometry(.65, 12).rotateX(-Math.PI / 2);
  const shade = new THREE.BufferAttribute(new Float32Array(patch.attributes.position.count * 4), 4);
  shade.setXYZW(0, 0, 0, 0, .48);
  patch.setAttribute('color', shade);
  const contact = new THREE.InstancedMesh(patch, new THREE.MeshBasicMaterial({
    vertexColors:true, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1,
  }), crowd);
  contact.count = 0; contact.frustumCulled = false; contact.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(contact);
  const floor = new THREE.Matrix4().makeScale(1, 1, .77).setPosition(0, .025, 0), footprint = new THREE.Matrix4();
  scene.add(group);
  const local = new THREE.Matrix4(), at = new THREE.Matrix4(), size = new THREE.Vector3(), spot = new THREE.Vector3(), turn = new THREE.Quaternion(), upright = new THREE.Quaternion(), laid = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2), up = new THREE.Vector3(0, 1, 0), counts = {}, adult = ADULT_HEIGHT / 1.78;
  const put = (key, row, dress) => {
    const mesh = pool(key), i = counts[key] ??= 0;
    if (i >= mesh.instanceMatrix.count) return false;
    counts[key]++; mesh.setMatrixAt(i, at); mesh.userData.rows.setX(i, row); mesh.userData.dress(i, ...dress);
    return true;
  };
  /** What an actor is and wears is settled once: the same man keeps his hat. */
  const settled = a => {
    let it = known.get(a), sign = `${a.traffic ?? ''}/${a.loaded ?? ''}/${day?.name ?? ''}/${sky ?? ''}`; if (it?.sign === sign) return it;
    const stock = a.stock && art?.house ? vehicleFor(manners, a) : null, ways = a.speech ? mannersFrom(manners, a.speech) : manners, people = (a.bodies ?? []).map((b, k) => { const free = a.moving !== false && a.kind !== 'seller' && !DOING[a.kind] && !a.clip && !a.stock && !a.beasts?.length && !a.military && !a.speech && !(b.y > .05), body = a.carriesJar ? (b.v === 'woman' ? 'aquaria' : 'baiulus') : free && burdenFor(b.v, a.seed * 5 + k) || bodyFor(ways, b.v, a.seed * 5 + k, a.culture), kind = day && sky !== 'rain' ? body : weathered(ways, body, b.v, a.seed * 5 + k, sky); return { kind, wear: dressFor(ways, kind, a.seed * 5 + k, k), head: headFor(ways, kind, b.v, a.seed * 5 + k, greyOf(kind, a.seed * 5 + k, k)) }; });
    // What the day asks for: a colour for so many in a hundred, and something on the head for so many of those who bear no arms.
    people.forEach((p, k) => {
      const chance = n => noise(a.seed * 5 + k, n) * 100, common = !a.speech && !ARMED.has(p.kind), hue = a.dress ?? (common && day ? ['white', 'gay', 'dark'].find(c => chance(881) < (day.wear[c] ?? 0)) : null); if (hue) p.wear = dyed(p.wear, hue, a.seed + k);
      p.worn = a.worn ?? (common && day ? ['cap', 'ivy', 'wreath'].find(c => chance(883) < (day.wear[c] ?? 0) && (c !== 'cap' || a.bodies[k].v !== 'woman') && (c !== 'ivy' || a.bodies[k].v === 'woman')) : null); if (COVERED.has(p.kind) && p.worn && p.worn !== 'mask') p.worn = p.kind === 'palla' ? p.worn : null;
      Object.assign(p, complexion(p.head, p.wear));
    });
    const team = (a.beasts ?? []).map((b, k) => beastFor(manners, b.kind, a.seed * 3 + k)); it = { sign, stock, people, team }; known.set(a, it); return it;
  };
  const vehicle = (a, { name, size: k, style }) => {
    const key = `${name}:${JSON.stringify(style)}`; if (!fleet.has(key)) { const mesh = new THREE.InstancedMesh(art.work({ key, name, style }), art.materials.edifice, 12); mesh.setColorAt(0, life(0, 1)); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.count = 0; group.add(mesh); fleet.set(key, mesh); }
    const mesh = fleet.get(key); if (mesh.count >= 12) return; mesh.setColorAt(mesh.count, life(a.seed + 7, 1 + a.seed % 3, 100, .4)); mesh.setMatrixAt(mesh.count++, at.compose(spot, turn, size.setScalar(adult * 10 * k)));
  };
  let strides = 0;
  /** `actors` are the town's (scene-activity.js); those with `near` set are drawn here. Nobody has a face from `eye` further off than CLOSE. */
  const frustum = new THREE.Frustum(), bounds = new THREE.Sphere();
  let day = null, sky = null;
  /** `feast` is what the town is keeping (feasts.js), or null; `weather` what people have to dress for (local-weather.js), or null. */
  function update(actors, eye, time, camera, feast = null, weather = null) {
    day = feast; sky = weather;
    if (camera) frustum.setFromProjectionMatrix(local.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const key of Object.keys(counts)) counts[key] = 0;
    contact.count = 0; strides = 0; for (const mesh of fleet.values()) mesh.count = 0;
    pending.begin();
    for (const a of actors) {
      if (camera && (a.bodies || a.beasts) && !a.asleep && a.visible !== false && a.matrix) {
        const distance = spot.setFromMatrixPosition(a.matrix).distanceTo(eye);
        if (distance < COMPANY_REACH + 2) {
          const { people, team } = settled(a);
          for (const { kind, head } of people) {
            pending.offer(kind, distance);
            if (!COVERED.has(kind)) pending.offer(`whole ${head}`, distance);
            if (distance < CLOSE + 2) {
              pending.offer(`${kind}+`, distance);
              pending.offer(`face ${head}`, distance);
              const locks = hairKey(kind,head); if (locks) pending.offer(locks, distance);
            }
          }
          for (const { kind } of team) pending.offer(kind, distance);
        }
      }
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
        const { kind, wear, head, faceTone, worn } = a.guest ?? people[Math.min(k, people.length - 1)] ?? { kind: 'tunica', wear: dressFor(manners, 'tunica', s, k), head: 'crop' }, arms = ARMED.has(kind), seated = !crew && b.y > .05;
        const clip = crew ? b[3] : a.clip === 'fallen' ? 'fallen' : seated ? 'ride' : arms ? a.tilt ? 'stand' : a.kind === 'fighter' && !a.cheer ? 'strike' : walking ? 'march' : 'guard' : walking ? GAIT[kind]?.[0] ?? 'walk' : a.clip ?? DOING[a.kind] ?? 'stand';
        const own = n => ((s * 7 + k * 13) * n % 17) / 17, pace = (clip === 'walk' || clip === 'march' ? 1.05 : GAIT[kind] && walking ? 1.05 * GAIT[kind][1] : clip === 'strike' ? .62 : clip === 'hoe' ? .5 : .34) * (.9 + .2 * own(3)), row = moves.row(clip, time * pace + s * .37 + k * .21), tall = adult * big * (b.v === 'child' ? .56 + .2 * own(5) : b.v === 'woman' ? .89 + .09 * own(5) : .94 + .13 * own(5)), girth = .92 + .22 * own(11);
        if (crew) place(b[0] * adult * stock.size, b[1] * adult * stock.size, b[2] * adult * stock.size, tall, girth);
        else if (a.guest) place(b.x, b.y, b.z, adult * a.guest.height);
        else place(b.x, seated ? b.y - .02 : b.y, b.z, tall, girth);
        if (clip === 'fallen') at.multiply(local.makeRotationFromQuaternion(laid));
        if (worn && !crew) put(worn, row, wear);
        if (!crew && !seated && far < CLOSE && contact.count < crowd) {
          contact.setMatrixAt(contact.count++, footprint.multiplyMatrices(at, floor));
        }
        if (far < CLOSE && (counts[`face ${head}`] ?? 0) < 16 && put(`${kind}+`, row, wear)) {
          put(`face ${head}`, row, faceDyes(head, wear, faceTone ?? wear[3]));
          const locks = hairKey(kind,head); if (locks) put(locks, row, hairDyes(head, wear));
        } else if (put(kind, row, wear) && !COVERED.has(kind)) put(`whole ${head}`, row, wear);
      }
      const draught = stock?.team ? stock.team.map(([kind, x]) => ({ kind, x: x * adult / scale, z: 3.75 * adult / scale })) : a.beasts ?? [];
      for (const [k, b] of draught.entries()) {
        if (strides >= HERD) break;
        const { kind, dress, size: own } = stock?.team ? beastFor(manners, b.kind, s * 3 + k) : team[k], [, modelled, stands] = BEASTS[kind], i = strides, graze = GRAZING.has(kind), pecks = kind === 'hen' || kind === 'goose';
        place(b.x, 0, b.z, stands / modelled * adult * own);
        if (put(kind, i, dress)) { if (a.decked) put(a.decked, i, dress); strides++; gait.set(i, pecks ? { ...amble(time * 1.3 + s, .4), 1: [.95 * Math.max(0, Math.sin(time * (kind === 'hen' ? 1.9 : .9) + s * 1.3)) - .06, .22 * Math.sin(time * .7 + s), 0], 2: [.3 * Math.max(0, Math.sin(time * 1.9 + s * 1.3)), .3 * Math.sin(time * 2.6 + s), 0], 15: [.05 * Math.sin(time * 3 + s), 0, 0] } : graze ? { ...amble(time * .3 + s, .35), 1: [.62 + .4 * Math.sin(time * .21 + s * 1.7), .14 * Math.sin(time * .5 + s), 0], 2: [.25, 0, 0] } : amble(time * 1.05 + s + k * .4, walking ? 1 : 0)); }
      }
      // A dog goes with the flock.
      if (a.kind === 'sheep' && s % 7 === 2 && strides < HERD) { const i = strides, dog = beastFor(manners, 'ass', s); place(.32, 0, .1, .58 / 1.3 * adult * (.85 + .3 * (s % 5) / 5)); if (put('dog', i, [dog.dress[0], dog.dress[2]])) { strides++; gait.set(i, amble(time * .9 + s, .5)); } }
    }
    pending.finish();
    contact.visible = contact.count > 0;
    if (contact.visible) contact.instanceMatrix.needsUpdate = true;
    for (const mesh of fleet.values()) { mesh.visible = mesh.count > 0; if (mesh.visible) { mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; } }
    for (const [key, mesh] of Object.entries(pools)) {
      mesh.count = counts[key] ?? 0; mesh.visible = mesh.count > 0;
      if (mesh.visible) { for(const a of [mesh.instanceMatrix,mesh.userData.rows,...mesh.userData.wardrobe]) {
        a.clearUpdateRanges();a.addUpdateRange(0,mesh.count*a.itemSize);a.needsUpdate=true;
      } }
    }
  }
  return {
    group, update, key: manners.key, get counts() { return { ...counts }; },
    get prepared() { return pending.hits; },
    dispose() { pending.stop(); scene.remove(group); contact.dispose(); patch.dispose(); contact.material.dispose(); for (const mesh of fleet.values()) mesh.dispose(); for (const mesh of Object.values(pools)) { mesh.geometry.dispose(); mesh.dispose(); } for (const { material, depth } of [cloth, face, localFace, hide]) { material.map?.dispose(); material.dispose(); depth.dispose(); } poses.texture.dispose(); gait.texture.dispose(); }
  };
}
