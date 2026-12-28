// Dice thrown from a cup: two cubes with mass, turning as they fall, that strike the table and one another and come to rest. What they
// show has been decided before; the marks are laid on the cube so that the right face ends on top.
import * as THREE from 'three';

const STEP = 1 / 240, LONGEST = 720, G = 9.81, DRAG = .997, half = .5;
const CORNERS = Array.from({ length: 8 }, (_, i) => new THREE.Vector3(i & 1 ? half : -half, i & 2 ? half : -half, i & 4 ? half : -half));
/** The way each number faces on the cube; opposite faces add up to seven. */
const FACING = [null, [1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0], [-1, 0, 0]].map(v => v && new THREE.Vector3(...v));
/** The order in which three.js lays out the faces of a box, as the numbers on them. */
export const FACES = Object.freeze([1, 6, 2, 5, 3, 4]);
const { max, min, abs, hypot } = Math, UP = new THREE.Vector3(0, 1, 0);

/**
 * The flight of two dice of edge `size` from `from` towards `to` (points on the table, y above it), kept within `reach` = [x, z] of
 * `to`. Returns for every die its places and turns, one in each 240th of a second, ending flat with `shown[i]` on top.
 */
export function tumble({ from, to, reach, size, shown, random }) {
  const dice = shown.map((_, i) => {
    const way = new THREE.Vector3(to.x - from.x + (i - .5) * .05, 0, to.z - from.z + (random() - .5) * .05), axis = new THREE.Vector3(way.z, (random() - .5) * .1, -way.x).normalize();
    return { p: from.clone().add(new THREE.Vector3((i - .5) * size * 1.5, i * size * .6, 0)), v: way.multiplyScalar(2.1 + random() * .5).setY(.25 + random() * .25), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(random() * 6, random() * 6, random() * 6)), w: axis.multiplyScalar(14 + random() * 12), places: [], turns: [], strikes: [] };
  });
  const arm = new THREE.Vector3(), at = new THREE.Vector3(), push = new THREE.Vector3(), spin = new THREE.Quaternion(), gyr = size * size / 6;
  /** An impulse of a unit mass at the end of an arm. */
  const kick = d => { d.v.add(push); d.w.add(at.crossVectors(arm, push).divideScalar(gyr)); };
  for (let n = 0, calm = 0; n < LONGEST && calm < 24; n++) {
    let still = true;
    for (const d of dice) {
      d.v.y -= G * STEP; d.v.multiplyScalar(DRAG); d.w.multiplyScalar(DRAG); d.p.addScaledVector(d.v, STEP);
      spin.set(d.w.x * STEP / 2, d.w.y * STEP / 2, d.w.z * STEP / 2, 1).normalize(); d.q.premultiply(spin).normalize();
      let deep = 0, hit = 0, feet = 0;
      for (const c of CORNERS) {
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
    const [a, b] = dice, gap = push.subVectors(b.p, a.p).length();
    if (gap < size * 1.25) { push.divideScalar(gap || 1); const close = push.dot(at.subVectors(b.v, a.v)); a.p.addScaledVector(push, (gap - size * 1.25) / 2); b.p.addScaledVector(push, (size * 1.25 - gap) / 2); if (close < 0) { a.v.addScaledVector(push, close * .7); b.v.addScaledVector(push, -close * .7); } }
    calm = still ? calm + 1 : 0; for (const d of dice) { d.places.push(d.p.clone()); d.turns.push(d.q.clone()); }
  }
  return dice.map((d, i) => {
    // Whatever tilt is left is taken out over the last frames, and the numbers are put where they belong.
    const face = FACING.slice(1).map(f => ({ f, y: f.clone().applyQuaternion(d.q).y })).sort((a, b) => b.y - a.y)[0].f, flat = new THREE.Quaternion().setFromUnitVectors(face.clone().applyQuaternion(d.q), UP).multiply(d.q), marks = new THREE.Quaternion().setFromUnitVectors(FACING[shown[i]], face), n = d.turns.length, last = min(30, n), rest = size / 2;
    for (let k = 0; k < last; k++) { const t = (k + 1) / last, j = n - last + k; d.turns[j].slerp(flat, t * t); d.places[j].y += (rest - d.places[j].y) * t * t; }
    for (const q of d.turns) q.multiply(marks); return { places: d.places, turns: d.turns, strikes: d.strikes };
  });
}
/** The turn of a die lying with `n` on top, `a` round the upright. */
export const lying = (n, a = 0) => new THREE.Quaternion().setFromAxisAngle(UP, a).multiply(new THREE.Quaternion().setFromUnitVectors(FACING[n], UP));
export const STEPS = 1 / STEP;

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
