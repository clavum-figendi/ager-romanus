// What is thrown on a table: dice and knucklebones, bodies with mass that turn as they fall, strike the table and one another, and come to
// rest. What they show has been decided before; each is turned about itself in the air so that the right face ends on top.
import * as THREE from 'three';
import { sculpt, mass, limb } from './sculpt.js';

const STEP = 1 / 240, LONGEST = 720, G = 9.81, DRAG = .997, half = .5, { max, min, abs, hypot, exp } = Math, UP = new THREE.Vector3(0, 1, 0), V = (...v) => new THREE.Vector3(...v);
const corners = (x, end) => [...Array.from({ length: 8 }, (_, i) => V(i & 1 ? x : -x, i & 2 ? half : -half, i & 4 ? half : -half)), ...end ? [V(end, 0, 0), V(-end, 0, 0)] : []];
/** A die: the way each number faces on the cube; opposite faces add up to seven. `rest` is the height of its middle when a number is on top. */
export const DIE = Object.freeze({ hull: corners(half), facing: { 1: V(1, 0, 0), 2: V(0, 1, 0), 3: V(0, 0, 1), 4: V(0, 0, -1), 5: V(0, -1, 0), 6: V(-1, 0, 0) }, rest: () => half });
/** A knucklebone, measured by its thickness: it lies on one of four sides, never on its rounded ends. Broad faces are three and four, narrow ones one and six. */
export const BONE = Object.freeze({ hull: corners(.72, 1), facing: { 1: V(0, 0, 1), 3: V(0, 1, 0), 4: V(0, -1, 0), 6: V(0, 0, -1) }, rest: n => n === 3 || n === 4 ? .44 : .56 });
/** The order in which three.js lays out the faces of a box, as the numbers on them. */
export const FACES = Object.freeze([1, 6, 2, 5, 3, 4]);

/**
 * The flight of several `kind`, as thick as `size`, from `from` towards `to` (points on the table, y above it), kept within `reach` = [x, z] of
 * `to`. Returns for every one its places and turns, one in each 240th of a second, ending flat with `shown[i]` on top.
 */
export function tumble({ kind = DIE, from, to, reach, size, shown, random }) {
  const mid = (shown.length - 1) / 2, wide = kind.hull[1].x * 2 * size, things = shown.map((_, i) => {
    const way = V(to.x - from.x + (i - mid) * .05, 0, to.z - from.z + (random() - .5) * .05), axis = V(way.z, (random() - .5) * .1, -way.x).normalize();
    return { p: from.clone().add(V((i - mid) * wide * 1.5, i * size * .6, 0)), v: way.multiplyScalar(2.1 + random() * .5).setY(.25 + random() * .25), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(random() * 6, random() * 6, random() * 6)), w: axis.multiplyScalar(14 + random() * 12), places: [], turns: [], strikes: [] };
  });
  const arm = V(), at = V(), push = V(), spin = new THREE.Quaternion(), gyr = (size * size + wide * wide) / 12, apart = (size + wide) / 2 * 1.25;
  /** An impulse of a unit mass at the end of an arm. */
  const kick = d => { d.v.add(push); d.w.add(at.crossVectors(arm, push).divideScalar(gyr)); };
  for (let n = 0, calm = 0; n < LONGEST && calm < 24; n++) {
    let still = true;
    for (const d of things) {
      d.v.y -= G * STEP; d.v.multiplyScalar(DRAG); d.w.multiplyScalar(DRAG); d.p.addScaledVector(d.v, STEP);
      spin.set(d.w.x * STEP / 2, d.w.y * STEP / 2, d.w.z * STEP / 2, 1).normalize(); d.q.premultiply(spin).normalize();
      let deep = 0, hit = 0, feet = 0;
      for (const c of kind.hull) {
        arm.copy(c).multiplyScalar(size).applyQuaternion(d.q); const low = d.p.y + arm.y; if (low >= 0) continue; deep = min(deep, low); feet++;
        const v = at.crossVectors(d.w, arm).add(d.v), vx = v.x, vy = v.y, vz = v.z; if (vy >= 0) continue;
        const along = hypot(vx, vz), jn = -(1 + (vy < -.35 ? .46 : 0)) * vy / (1 + (arm.x * arm.x + arm.z * arm.z) / gyr), jt = min(.42 * jn, along / (1 + arm.lengthSq() / gyr));
        push.set(along ? -vx / along * jt : 0, jn, along ? -vz / along * jt : 0); kick(d); hit = max(hit, -vy);
      }
      d.p.y -= deep; if (hit > .3) d.strikes.push([n * STEP, hit]);
      // On the table a die loses its way quickly, and flat on a face at once.
      if (feet) { d.w.multiplyScalar(feet > 2 ? .92 : .99); d.v.multiplyScalar(feet > 2 ? .95 : .995); }
      // The rim of the board and a hand held out keep them on the table.
      for (const [k, i] of [['x', 0], ['z', 1]]) { const off = d.p[k] - to[k]; if (abs(off) > reach[i]) { if (off * d.v[k] > 0) d.v[k] *= -.4; if (d.p.y < size) d.p[k] = to[k] + Math.sign(off) * reach[i]; } }
      if (feet < 2 || abs(d.p.y - size / 2) > size * .05 || d.v.lengthSq() > .003 || d.w.lengthSq() > 40) still = false;
    }
    for (let i = 1; i < things.length; i++) for (let j = 0; j < i; j++) {
      const a = things[j], b = things[i], gap = push.subVectors(b.p, a.p).length(); if (gap >= apart) continue;
      push.divideScalar(gap || 1); const close = push.dot(at.subVectors(b.v, a.v)); a.p.addScaledVector(push, (gap - apart) / 2); b.p.addScaledVector(push, (apart - gap) / 2); if (close < 0) { a.v.addScaledVector(push, close * .7); b.v.addScaledVector(push, -close * .7); }
    }
    calm = still ? calm + 1 : 0; for (const d of things) { d.places.push(d.p.clone()); d.turns.push(d.q.clone()); }
  }
  const sides = Object.values(kind.facing);
  return things.map((d, i) => {
    // Whatever tilt is left is taken out over the last frames, and the numbers are put where they belong.
    const face = sides.map(f => ({ f, y: f.clone().applyQuaternion(d.q).y })).sort((a, b) => b.y - a.y)[0].f, flat = new THREE.Quaternion().setFromUnitVectors(face.clone().applyQuaternion(d.q), UP).multiply(d.q), marks = new THREE.Quaternion().setFromUnitVectors(kind.facing[shown[i]], face), n = d.turns.length, last = min(30, n), rest = size * kind.rest(shown[i]);
    for (let k = 0; k < last; k++) { const t = (k + 1) / last, j = n - last + k; d.turns[j].slerp(flat, t * t); d.places[j].y += (rest - d.places[j].y) * t * t; }
    for (const q of d.turns) q.multiply(marks); return { places: d.places, turns: d.turns, strikes: d.strikes };
  });
}
/** Runs a flight on its bodies, `base` being the table; `animate` is the table's, `struck` hears what falls, `also` is told how far it has come. */
export async function fly(flight, bodies, base, animate, struck, also = () => {}) {
  const n = max(...flight.map(f => f.places.length)), heard = flight.map(() => 0), put = (f, i, j) => { bodies[i].position.copy(f.places[j]).add(base); bodies[i].quaternion.copy(f.turns[j]); }; for (const b of bodies) b.visible = true;
  await animate(n / STEPS / .8, t => { const at_ = t * n; also(t); flight.forEach((f, i) => { put(f, i, min(f.places.length - 1, Math.floor(at_))); while (heard[i] < f.strikes.length && f.strikes[heard[i]][0] * STEPS <= at_) struck('die', min(1, f.strikes[heard[i]++][1])); }); });
  flight.forEach((f, i) => put(f, i, f.places.length - 1));
}
/** The turn of a die, or another `kind`, lying with `n` on top, `a` round the upright. */
export const lying = (n, a = 0, kind = DIE) => new THREE.Quaternion().setFromAxisAngle(UP, a).multiply(new THREE.Quaternion().setFromUnitVectors(kind.facing[n], UP));
const STEPS = 1 / STEP;

/** A cube of edge 1 with worn edges, its faces laid side by side in one picture. */
export function dieShape(round = .13, cuts = 7) {
  const g = new THREE.BoxGeometry(1, 1, 1, cuts, cuts, cuts), { position: p, normal: n, uv } = g.attributes, v = new THREE.Vector3(), core = new THREE.Vector3(), per = p.count / 6, k = half - round;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); core.set(min(k, max(-k, v.x)), min(k, max(-k, v.y)), min(k, max(-k, v.z))); v.sub(core).normalize(); n.setXYZ(i, v.x, v.y, v.z); v.multiplyScalar(round).add(core); p.setXYZ(i, v.x, v.y, v.z); uv.setX(i, (Math.floor(i / per) + uv.getX(i)) / 6); }
  return g;
}
/** Bone, with the ring-and-dot marks that Roman dice have, cut by hand and rubbed with black. */
export function dieSkin(random) {
  const S = 128, c = document.createElement('canvas'); c.width = S * 6; c.height = S; const g = c.getContext('2d'); g.fillStyle = '#e6d8b8'; g.fillRect(0, 0, c.width, S);
  for (let i = 0; i < 900; i++) { g.fillStyle = random() < .5 ? 'rgba(120,88,48,.10)' : 'rgba(255,248,226,.16)'; g.fillRect(random() * c.width, random() * S, 1 + random() * 26, 1); }
  const AT = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  FACES.forEach((n, f) => { for (const [x, y] of AT[n]) { const cx = S * (f + .5 + x * .235) + (random() - .5) * 4, cy = S * (.5 + y * .235) + (random() - .5) * 4; g.strokeStyle = '#2a1a10'; g.lineWidth = 4.2; g.beginPath(); g.arc(cx, cy, 11, 0, 7); g.stroke(); g.fillStyle = '#2a1a10'; g.beginPath(); g.arc(cx, cy, 4.4, 0, 7); g.fill(); } });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/**
 * The ankle bone of a sheep, one thick, 1.24 wide and 2 long. The pulley on which the leg turned is at +x, the two knuckles of the foot at −x. The
 * broad sides are hollow (three) and rounded (four); of the narrow ones the plain one is the dog, and the one shaped like an ear the six.
 */
export function boneShape(cell = .042) {
  const hue = ['#ffffff', 0], both = f => [f(1), f(-1)], bump = (v, wide) => exp(-v * v / wide);
  // What is hollowed out of the block: the grooves between the ridges at both ends, the dish of the three, the ear of the six, a dent in the dog.
  const cut = (x, y, z) => .30 * bump(z, .022) * max(0, x - .34) + .2 * bump(z - .03, .03) * max(0, -x - .42) + .25 * bump(x + .05, .11) * bump(z - .02, .055) * max(0, y - .02) * .5 + .36 * bump(x - .08 - .5 * y, .035) * bump(y - .02, .06) * max(0, -z - .12) + .16 * bump(x + .1, .10) * bump(y + .05, .03) * max(0, z - .15);
  const g = sculpt([
    ...[-1, 1].flatMap(u => both(s => limb([-.6, u * .13, s * .27], [.52, u * .13 + .02, s * .3], .24, .27, 0, hue, { k: .16, fold: cut }))), mass([0, 0, 0], [.74, .395, .53], 0, hue, { k: .2, fold: cut }),
    // The pulley: two ridges, the outer one taller; and the knuckles of the foot.
    ...both(s => mass([.56, .03 * s, s * .33], [.42, .43 + .03 * s, .17], 0, hue, { k: .1, fold: cut })), ...both(s => mass([-.66, .02, s * .28], [.31, .37, .22], 0, hue, { k: .12, fold: cut })),
    limb([.36, .3, -.36], [-.08, .27, -.43], .12, .08, 0, hue, { k: .1, fold: cut }), limb([-.22, -.2, -.42], [-.62, .2, -.42], .1, .12, 0, hue, { k: .1, fold: cut }), limb([-.3, .24, .4], [.2, .3, .43], .09, .1, 0, hue, { k: .12, fold: cut })
  ], cell);
  g.computeBoundingBox(); const { min: a, max: b } = g.boundingBox; g.translate(-(a.x + b.x) / 2, -(a.y + b.y) / 2, -(a.z + b.z) / 2).scale(2 / (b.x - a.x), .88 / (b.y - a.y), 1.12 / (b.z - a.z)); g.computeVertexNormals();
  // The pits that the modelling has darkened keep the dirt of many hands.
  const { dye } = g.attributes, hues = new Float32Array(dye.count * 3), pale = new THREE.Color('#e3cda0'), dark = new THREE.Color('#5c3719'), c = new THREE.Color(); for (let i = 0; i < dye.count; i++) { c.lerpColors(dark, pale, min(1, max(0, (dye.getX(i) - .5) * 2.1))); c.toArray(hues, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(hues, 3)); g.deleteAttribute('dye'); g.deleteAttribute('tie'); return g;
}
