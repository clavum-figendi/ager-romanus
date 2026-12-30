// The villages and camps of the border peoples in the country round the town: a cluster of houses such as each people built,
// a fence where it had one, and a track down to the nearest road. Those of peoples who have yet to come, or are gone, are
// not seen. Where they lie is said in border-villages.js. Presentation only.
import * as THREE from 'three';
import { VILLAGE, villagesOn } from './border-villages.js';
import { farmShape, inward, painted, trodden } from './country-land.js';
import { cultureOf } from './place-look.js';
import { clamp, noise } from './scene-model.js';

const THATCH = [.5, .4, .23], STRAW = [.58, .47, .28], DAUB = [.64, .55, .41], RUBBLE = [.55, .51, .43], CLAY = [.7, .6, .45], REED = [.55, .46, .28], LINEN = [.72, .66, .52], DARK = [.13, .1, .07], WOOD = [.36, .27, .17], TAU = Math.PI * 2;
const INNER = 5, OUTER = 9, HOUSES = INNER + OUTER, STAKES = 22, FENCE = 4;

/** Walls round a floor of half-width `w` and half-depth `d`, up to `h`, with a dark door towards +z. */
const walls = (face, c, w, d, h) => {
  face(c, [-w, 0, d], [w, 0, d], [w, h, d], [-w, h, d]); face(c, [w, 0, -d], [-w, 0, -d], [-w, h, -d], [w, h, -d]); face(c, [w, 0, d], [w, 0, -d], [w, h, -d], [w, h, d]); face(c, [-w, 0, -d], [-w, 0, d], [-w, h, d], [-w, h, -d]);
  face(DARK, [-.09, 0, d + .006], [.09, 0, d + .006], [.09, h * .86, d + .006], [-.09, h * .86, d + .006]);
};
/** A thing turned about its middle, from the rim [radius, height] of one step to that of the next. */
const turned = (face, c, sides, steps) => { for (let k = 1; k < steps.length; k++) for (let i = 0; i < sides; i++) { const at = ([r, y], j) => [Math.sin(j / sides * TAU) * r, y, Math.cos(j / sides * TAU) * r], [lower, upper] = [steps[k - 1], steps[k]]; if (upper[0]) face(c, at(lower, i), at(lower, i + 1), at(upper, i + 1), at(upper, i)); else face(c, at(lower, i), at(lower, i + 1), [0, upper[1], 0]); } };
const SHAPES = {
  // A long house of posts and daub with its door in the gable, the thatch coming down low at the sides and round the back.
  hall: () => painted(face => {
    walls(face, DAUB, .36, .66, .3); face(DAUB, [-.36, .3, .66], [.36, .3, .66], [0, .74, .66]);
    const courses = [[.5, .18, -.82], [.28, .5, -.64], [0, .82, -.44]], FRONT = .76;
    for (const [i, c] of [THATCH, STRAW].entries()) { const [x, y, z] = courses[i], [u, v, w] = courses[i + 1]; face(c, [x, y, FRONT], [x, y, z], [u, v, w], [u, v, FRONT]); face(c, [-x, y, z], [-x, y, FRONT], [-u, v, FRONT], [-u, v, w]); if (u) face(c, [x, y, z], [-x, y, z], [-u, v, w], [u, v, w]); else face(c, [x, y, z], [-x, y, z], [0, v, w]); }
  }),
  // Dry stone with a cone of branches and straw, as herdsmen of the islands still built them in the last century.
  round: () => painted(face => { turned(face, RUBBLE, 10, [[.42, 0], [.42, .24]]); turned(face, THATCH, 10, [[.52, .2], [.2, .62], [0, .82]]); face(DARK, [-.08, 0, .43], [.08, 0, .43], [.08, .2, .43], [-.08, .2, .43]); }),
  // “Long, with curved sides, like the hulls of ships turned over” (Sallust, Jugurtha 18): the mapalia of the Numidians.
  keel: () => painted(face => { const at = (i, j) => { const u = i / 6 * 2 - 1, v = j / 6 * Math.PI, k = Math.sqrt(1 - u ** 4 * .97); return [u * .78, Math.sin(v) * .46 * k, Math.cos(v) * .38 * k]; }; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) face(i % 2 ? REED : THATCH, at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)); face(DARK, [-.08, 0, .385], [.08, 0, .385], [.08, .2, .37], [-.08, .2, .37]); }),
  // Sun-dried brick under a flat roof with a rim, and a room on top of one end.
  block: () => painted(face => { const top = (c, x, w, d, y) => face(c, [x - w, y, d], [x + w, y, d], [x + w, y, -d], [x - w, y, -d]); walls(face, CLAY, .56, .42, .46); top(STRAW, 0, .56, .42, .42); for (const s of [-1, 1]) { const x = -.34, w = .22, d = .42 * s; face(CLAY, [x - w * s, .4, d], [x + w * s, .4, d], [x + w * s, .72, d], [x - w * s, .72, d]); } face(CLAY, [-.12, .4, .42], [-.12, .4, -.42], [-.12, .72, -.42], [-.12, .72, .42]); face(CLAY, [-.56, .4, -.42], [-.56, .4, .42], [-.56, .72, .42], [-.56, .72, -.42]); top(STRAW, -.34, .22, .42, .7); }),
  tile: () => farmShape(1),
  // Hides or canvas over a ridge pole, the flaps drawn back from the way in.
  tent: () => painted(face => {
    for (const s of [-1, 1]) { face(LINEN, [.34 * s, 0, .46 * s], [.34 * s, 0, -.46 * s], [0, .42, -.4 * s], [0, .42, .4 * s]); face(LINEN.map(c => c * .84), [-.34 * s, 0, .46 * s], [.34 * s, 0, .46 * s], [0, .42, .4 * s]); }
    face(DARK, [-.08, 0, .465], [.08, 0, .465], [0, .31, .422]);
  })
};
/** A length of fence: stakes on end, or a wall of loose stones, `tops` the heights along it. */
const FENCES = { stakes: [WOOD, [.24, .4, .24, .38, .24, .41, .24, .39, .24, .4, .24, .37, .24]], stones: [RUBBLE, [.24, .3, .27, .33, .29, .25, .31]] };
const fenceShape = ([c, tops]) => painted(face => {
  const n = tops.length - 1, at = i => (i / n * 2 - 1) * .62;
  for (let i = 0; i < n; i++) { const tone = c.map(v => v * (.86 + .28 * noise(i, 3))), a = at(i), b = at(i + 1), p = tops[i], q = tops[i + 1]; face(tone, [a, -.25, .06], [b, -.25, .06], [b, q, .06], [a, p, .06]); face(tone, [b, -.25, -.06], [a, -.25, -.06], [a, p, -.06], [b, q, -.06]); face(tone, [a, p, .06], [b, q, .06], [b, q, -.06], [a, p, -.06]); }
});
const BUILT = { gallic: ['hall', 'stakes'], ligurian: ['hall', 'stones'], iberian: ['block', 'stones'], sardinian: ['round', 'stones'], corsican: ['round', 'stones'], punic: ['block', null], hellenic: ['tile', null], italic: ['tile', null], '': ['hall', 'stones'] };
/** What a people builds with, and what it puts round it. */
const manner = def => def.party ? ['tent', 'stakes'] : /^Numid|^Gaetuli/.test(def.name) ? ['keel', null] : BUILT[cultureOf(def)] ?? BUILT.italic;

/** The way of a village to the town: over open ground to the nearest point of a road that can be reached dry-shod, and by that road to the walls (`inner`, the part of each road on the town's own map: a road that ends at a river without a bridge is taken only where there is no other). `track` is the part that needs a path of its own. */
function wayOf(land, { x, y: z }, roads, inner) {
  const dry = (u, v) => land.at(u, v) > .035 && land.riverAt(u, v) > .5;
  for (const { line, n: road, k } of roads.flatMap((line, n) => line.map(([u, v], k) => ({ line, n, k, far: Math.hypot(u - x, v - z) + (inner[n].length > 1 ? 0 : 50) }))).sort((a, b) => a.far - b.far).slice(0, 90)) {
    const [u, v] = line[k], long = Math.hypot(u - x, v - z), n = Math.max(2, Math.ceil(long / 1.3)), bend = (noise(k, 71) - .5) * Math.min(5, long * .16), track = [];
    for (let i = 0; i <= n; i++) { const t = i / n, off = Math.sin(t * Math.PI) * bend; track.push([x + (u - x) * t - (v - z) / long * off, z + (v - z) * t + (u - x) / long * off]); }
    if (track.every(p => dry(...p))) return { track, path: [...track, ...line.slice(0, k).reverse(), ...inner[road].slice(1)] };
  }
  return null;
}
/** The trodden ground of a village and its track, one surface: the ground is a round of earth, the track a narrow road. */
function earth(ground, { x, y: z }, track, material) {
  const position = [], along = [], index = [], RIM = 24, put = (u, v, across, on, lift = 0) => { position.push(u, ground(u, v) + .045 + lift, v); along.push(across, on); return position.length / 3 - 1; };
  for (const [k, r] of [0, .25, .5, .75, 1].entries()) for (let i = 0; i <= RIM; i++) { const a = i / RIM * TAU, at = put(x + Math.cos(a) * r * VILLAGE, z + Math.sin(a) * r * VILLAGE, r, a * 2); if (k && i) index.push(at - RIM - 2, at - RIM - 1, at - 1, at - RIM - 1, at, at - 1); }
  for (let i = 0; i < (track?.length ?? 0); i++) { const [u, v] = track[i], [pu, pv] = track[Math.max(0, i - 1)], [qu, qv] = track[Math.min(track.length - 1, i + 1)], l = Math.hypot(qu - pu, qv - pv) || 1, wide = .2 + .04 * noise(i, 83); for (const s of [-1, 1]) { const at = put(u - (qv - pv) / l * wide * s, v + (qu - pu) / l * wide * s, s, i * 1.3, .004); if (i && s > 0) index.push(at - 3, at - 2, at - 1, at - 2, at, at - 1); } }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); geometry.setAttribute('along', new THREE.Float32BufferAttribute(along, 2)); geometry.setIndex(index); geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material); mesh.name = 'country/roads'; mesh.renderOrder = 1; mesh.receiveShadow = true; return mesh;
}

/**
 * Every village that this opening may ever have, as `{ group, seats, set(world), dispose() }`: `seats` as villagesOn gives them, each with
 * its `track` to the road and the `path` on which its people come to town ([x, z], the village first). `set` shows those who are there now, a larger people with more
 * houses, and answers whether anything has changed.
 */
export function countryVillages(world, land, look, roads, ground = land.at) {
  const group = new THREE.Group(), seats = villagesOn(world, land, roads), { x: cx, z: cz } = land.centre, lots = new Map(), soil = trodden(look.earth), solid = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), tint = new THREE.Color(...(look.tints?.plaster ?? [1, 1, 1])); group.name = 'country/villages';
  const lot = (key, shape, item) => { if (!lots.has(key)) lots.set(key, { shape, items: [] }); lots.get(key).items.push(item); };
  const inner = roads.map(line => inward(world.map, line[0]).reverse());
  for (const [v, seat] of seats.entries()) {
    const { x, y: z, def } = seat, [house, fence] = manner(def), way = wayOf(land, seat, roads, inner), [gx, gz] = way?.track.find(([u, w]) => Math.hypot(u - x, w - z) >= FENCE) ?? [cx, cz], home = Math.atan2(gx - x, gz - z); Object.assign(seat, { track: way?.track ?? [], path: way?.path ?? null, earth: earth(ground, seat, way?.track, soil) }); group.add(seat.earth);
    const stand = (u, w, turn, size, need) => ({ v, need, x: u, z: w, y: Math.min(ground(u, w), ground(u + .5, w), ground(u - .5, w), ground(u, w + .5), ground(u, w - .5)) - .02, turn, size, shade: .88 + .24 * noise(need + v * 31, 5) });
    for (let i = 0; i < HOUSES; i++) {
      // An army pitches its tents in rows.
      if (def.party) { const u = (i % 4 - 1.5) * 1.35, w = (Math.floor(i / 4) - 1.5) * 1.3; lot(house, SHAPES[house], stand(x + Math.cos(home) * u + Math.sin(home) * w, z - Math.sin(home) * u + Math.cos(home) * w, home, 1.25, i)); continue; }
      // Two rings about the open place, the inner first, with a gap towards the gate; every second lot of the outer one comes before the rest.
      const inner = i < INNER, k = inner ? i : (i - INNER) * 2 % OUTER, a = home + (k + .5 + (noise(i, v + 42) - .5) * .3) / (inner ? INNER : OUTER) * TAU, r = (inner ? 1.75 : 3.1) + (noise(i, v + 43) - .5) * .35, u = x + Math.sin(a) * r, w = z + Math.cos(a) * r;
      lot(house, SHAPES[house], stand(u, w, Math.atan2(x - u, z - w) + (noise(i, v + 40) - .5) * .8, (house === 'tile' ? .7 : 1) * (.88 + .22 * noise(i, v + 41)), i));
    }
    // The gate is where the track leaves, or else looks towards the town.
    if (fence) for (let i = 1; i < STAKES; i++) { const a = home + i / STAKES * TAU; lot(fence, () => fenceShape(FENCES[fence]), stand(x + Math.sin(a) * FENCE, z + Math.cos(a) * FENCE, a, 1, 0)); }
  }
  const d = new THREE.Object3D(), meshes = [...lots.values()].map(({ shape, items }) => { const mesh = new THREE.InstancedMesh(shape(), solid, items.length); items.forEach((o, i) => mesh.setColorAt(i, tint.clone().multiplyScalar(o.shade))); mesh.name = 'country/villages'; mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); return { mesh, items }; });
  let shown = null;
  const set = w => {
    const many = seats.map(({ id }) => { const { strength } = w.settlement.realm.peoples[id]; return strength ? clamp(Math.round(4 + strength / 5), 5, HOUSES) : 0; }), key = many.join(); if (key === shown) return false; shown = key;
    seats.forEach((s, v) => { s.earth.visible = many[v] > 0; });
    for (const { mesh, items } of meshes) { items.forEach((o, i) => { d.position.set(o.x, o.y, o.z); d.rotation.set(0, o.turn, 0); d.scale.setScalar(o.need < many[o.v] ? o.size : 0); d.updateMatrix(); mesh.setMatrixAt(i, d.matrix); }); mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); }
    return true;
  };
  set(world);
  return { group, seats, set, dispose() { for (const { mesh } of meshes) { mesh.geometry.dispose(); mesh.dispose(); } for (const s of seats) s.earth.geometry.dispose(); soil.dispose(); solid.dispose(); } };
}
