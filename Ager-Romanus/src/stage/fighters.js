// The armed men of a show: bare to the waist, with a loincloth and a broad belt, and what each kind carries (PERIOD-AUDIT.md says after what).
// They are moved like puppets: a pose says where hands, feet, blade and shield should be, and the joints between are worked out.
// Metres; a man stands at the origin and faces +z, so that his left, the side of the shield, is +x.
import * as THREE from 'three';
import { limb, mass, sculpt, part, weld, placed, Rig, Poses, bodyMaterial, troop } from './sculpt.js';
import { BODY, onArm, pleat } from './creatures.js';
import { headGeometry, faceMap } from '../portrait-mesh.js';
import { HEADS, PAINTED_HAIR, tress } from './heads.js';

const { min, max, sin, cos, abs, acos, sqrt, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => max(a, min(b, v));
// Besides the bones of any body: 11 the sword, 12 the shield, 13 and 14 the feet, 15 the outer half of the blade, 16 the forefinger of the left hand.
const GRIP = onArm(-1, .575, .015), FIST = onArm(1, .575, .015), ANKLE = [[.1, .085, -.018], [-.1, .085, -.018]], HALF = .42;
const BONES = [...BODY, [6, GRIP], [4, FIST], [8, ANKLE[0]], [10, ANKLE[1]], [11, [GRIP[0], GRIP[1], GRIP[2] + HALF]], [4, FIST, .62]];
export const fighterRig = () => new Rig(BONES);

const SKIN = ['#c58f68', 4], CLOTH = ['#ffffff', 1], LEATHER = ['#5a3420', 0], BRONZE = ['#c08a45', 5], IRON = ['#a9adb2', 5], DARK = ['#6d5a3a', 5], WOOD = ['#8a6238', 0], BONE = ['#ded0ac', 0], both = f => [f(1), f(-1)], flat = f => both(f).flat();
/** A man who has been fed on barley and beans and trained with a sword heavier than his own. */
function athlete(cell, { sleeve, wraps }) {
  const pad = (x, y) => .0035 * sin(y * 150 + x * 40);
  return sculpt([
    limb([0, 1.42, -.012], [0, 1.57, .012], .067, .057, 1, SKIN, { k: .04 }), ...both(s => limb([s * .03, 1.51, -.03], [s * .15, 1.44, -.02], .04, .042, 1, SKIN, { k: .05 })),
    // Chest and back, the breast in two plates, ribs, and the belly in rows.
    mass([0, 1.31, -.012], [.168, .19, .108], 1, SKIN, { k: .05 }), ...both(s => mass([s * .078, 1.362, .07], [.082, .062, .042], 1, SKIN, { k: .022 })), ...both(s => mass([s * .125, 1.27, -.035], [.062, .13, .075], 1, SKIN, { k: .04 })), ...both(s => mass([s * .07, 1.35, -.085], [.07, .085, .04], 1, SKIN, { k: .03 })),
    mass([0, 1.1, 0], [.142, .15, .103], 0, SKIN, { k: .07 }), ...[1.24, 1.185, 1.13].flatMap((y, i) => both(s => mass([s * .034, y, .094 - i * .004], [.034, .026, .02], i ? 0 : 1, SKIN, { k: .012 }))), ...both(s => mass([s * .112, 1.13, .03], [.045, .07, .06], 0, SKIN, { k: .03 })),
    // Hips under the loincloth, its end hanging before.
    mass([0, .96, 0], [.158, .1, .118], 0, CLOTH, { k: .03, fold: (x, y) => max(0, y - 1.03) * 9 }), limb([0, 1.02, 0], [0, .74, .012], .157, .205, 0, CLOTH, { k: .02, flat: 1.12, hem: .8, fold: (x, y, z) => pleat(12, .009, 1.05)(x, y, z) + max(0, y - 1.03) * 9 }), mass([0, .84, .15], [.066, .15, .022], 0, CLOTH, { k: .02, fold: x => .004 * sin(x * 130) }),
    ...flat(s => {
      const a = s > 0 ? 3 : 5, dressed = s < 0 && sleeve, upper = dressed ? ['#d8c8a2', 0] : SKIN; return [
        mass([s * .185, 1.425, -.002], [.072, .066, .068], a, upper, { k: .04, fold: dressed ? pad : undefined }), limb(onArm(s, .02), onArm(s, .27), .056, .045, a, upper, { k: .025, fold: dressed ? pad : undefined }), mass(onArm(s, .15, .024), [.042, .062, .036], a, upper, { k: .025 }), mass(onArm(s, .14, -.028), [.04, .07, .032], a, upper, { k: .025 }),
        limb(onArm(s, .27), onArm(s, .5, .012), .047, .031, a + 1, upper, { k: .02, fold: dressed ? pad : undefined }), mass(onArm(s, .34, .004), [.05, .068, .046], a + 1, upper, { k: .025 }), mass(onArm(s, .575, .015), [.041, .047, .037], a + 1, SKIN, { k: .02 }), limb(onArm(s, .545, .04), onArm(s, .6, .045), .015, .013, a + 1, SKIN, { k: .012 })];
    }),
    ...flat(s => {
      const l = s > 0 ? 7 : 9; return [
        limb([s * .092, .93, -.004], [s * .1, .53, .01], .086, .058, l, SKIN, { k: .03 }), mass([s * .1, .74, .042], [.062, .14, .046], l, SKIN, { k: .03 }), mass([s * .1, .76, -.045], [.06, .13, .045], l, SKIN, { k: .03 }), mass([s * .1, .505, .02], [.05, .055, .052], l + 1, SKIN, { k: .025 }),
        limb([s * .1, .49, 0], [s * .1, .1, -.016], .05, .034, l + 1, wraps ? ['#cdbd98', 0] : SKIN, { k: .02, fold: wraps ? (x, y) => .003 * sin(y * 170 + x * 60) : undefined }), mass([s * .1, .36, -.036], [.05, .1, .046], l + 1, wraps ? ['#cdbd98', 0] : SKIN, { k: .03 })];
    })
  ], cell);
}
/** A bare foot with its sandal, on a bone of its own so that it can stay flat on the sand. */
const foot = (s, cell) => { const b = s > 0 ? 13 : 14, x = s * .1; return sculpt([mass([x, .07, -.022], [.036, .042, .046], b, SKIN, { k: .02 }), limb([x, .05, .0], [x + s * .008, .032, .1], .036, .034, b, SKIN, { k: .02, flat: 1.12, hem: .012 }), mass([x + s * .008, .026, .135], [.044, .02, .042], b, SKIN, { k: .015, hem: .012 }), mass([x + s * .004, .009, .045], [.047, .011, .135], b, LEATHER, { k: .004 }), ...[.03, .075, .11].map(z => limb([x - .042, .03, z], [x + .046, .03, z], .006, .006, b, LEATHER, { k: .004 }))].concat([limb([x - .036, .055, z0], [x + .036, .055, z0], .007, .007, b, LEATHER, { k: .004 })]), cell); };
const z0 = -.03;
/** Any surface given by a function of two shares from 0 to 1, tied to one bone, each point dyed as it likes. */
function sheet(across, along, bone, at, dye, back = false) {
  const pos = [], tone = [], tie = [], index = [], c = new THREE.Color(), g = new THREE.BufferGeometry(); for (let j = 0; j <= along; j++) for (let i = 0; i <= across; i++) { const u = i / across, v = j / along, [hue, slot] = dye(u, v); pos.push(...at(u, v)); c.set(hue); tone.push(c.r, c.g, c.b, slot); tie.push(bone, bone, 0); if (i && j) { const k = j * (across + 1) + i, a = [k - across - 2, k - across - 1, k, k - across - 2, k, k - 1]; index.push(...back ? a.reverse() : a); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals(); g.setAttribute('dye', new THREE.Float32BufferAttribute(tone, 4)); g.setAttribute('tie', new THREE.Float32BufferAttribute(tie, 3)); return g;
}
/**
 * A shield before the left hand, facing +z: `half(y)` is half its breadth at the height y, `bend` how far its sides curve back; `paint(x, y)`, in shares of its
 * breadth and height, is the colour there. A rim of bronze, a rib down the middle where there is one, and a boss over the hand.
 */
function shield({ high, half, bend, dome = 0, rib = true, boss = .07 }, paint, fine) {
  const [hx, hy, hz] = FIST, n = fine ? 72 : 30, m = fine ? 110 : 44, soft = new THREE.Color(), dab = new THREE.Color(), blur = (u, v) => { soft.setRGB(0, 0, 0); for (let i = 0; i < 9; i++) soft.add(dab.set(paint((u + (i % 3 - 1) / n / 2.4) * 2 - 1, (v + (Math.floor(i / 3) - 1) / m / 2.4) * 2 - 1))); return [soft.multiplyScalar(1 / 9), 0]; }, curve = (x, y, w) => -bend * (x / w) ** 2 * w * w - dome * ((x / w) ** 2 + (y / high) ** 2), at = lift => (u, v) => { const y = (v * 2 - 1) * high, w = half(y / high), x = (u * 2 - 1) * w; return [hx + x, hy + y, hz + .055 + curve(x, y, max(.05, w)) + lift]; };
  const edge = Array.from({ length: 73 }, (_, i) => { const a = i / 72 * 2 * PI, y = sin(a) * high, w = half(sin(a)), x = cos(a) * w / max(.001, abs(cos(a))) * min(1, abs(cos(a)) * 6); return V(hx + x, hy + y, hz + .055 + curve(x, y, max(.05, w))); });
  const pieces = [sheet(n, m, 12, at(.008), blur), sheet(20, 24, 12, at(-.006), () => WOOD, true), part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge, true, 'centripetal'), fine ? 110 : 50, .0095, 6, true), 12, BRONZE)];
  if (rib) pieces.push(part(new THREE.CapsuleGeometry(.0165, high * 1.62, 4, 9), 12, WOOD, placed(hx, hy, hz + .068, 0, 0, 0, 1, 1, .8)));
  pieces.push(part(new THREE.SphereGeometry(boss, 18, 12), 12, BRONZE, placed(hx, hy, hz + .06, 0, 0, 0, 1, rib ? 1.5 : 1, .62)), part(new THREE.CylinderGeometry(.012, .012, .13, 8), 12, WOOD, placed(hx, hy, hz, 0, 0, PI / 2))); return pieces;
}
/** A blade along +z from the right hand: `long` metres of it, `wide(t)` half its breadth and `bow(t)` how far it leaves the straight, both along its length. */
function sword({ long, wide, bow = () => 0, hilt = BONE, thick = .0065 }) {
  const [hx, hy, hz] = GRIP, start = .07, n = 26, bone = z => z > HALF ? 15 : 11, pos = [], index = [], tone = [], tie = [], c = new THREE.Color(IRON[0]), g = new THREE.BufferGeometry();
  // Four faces to a blade, meeting in a ridge.
  for (let i = 0; i <= n; i++) { const t = i / n, z = start + t * long, w = wide(t), y = bow(t), k = thick * (1 - .5 * t) * min(1, w / .01); for (const [a, b] of [[0, w], [k, 0], [0, -w], [-k, 0]]) { pos.push(hx + a, hy + y + b, hz + z); tone.push(c.r, c.g, c.b, 5); tie.push(bone(z), bone(z), 0); } if (i) for (let j = 0; j < 4; j++) { const p = (i - 1) * 4 + j, q = (i - 1) * 4 + (j + 1) % 4; index.push(p, q, q + 4, p, q + 4, p + 4); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); const sharp = g.toNonIndexed(); g.dispose(); sharp.computeVertexNormals(); sharp.setAttribute('dye', new THREE.Float32BufferAttribute(index.flatMap(i => tone.slice(i * 4, i * 4 + 4)), 4)); sharp.setAttribute('tie', new THREE.Float32BufferAttribute(index.flatMap(i => tie.slice(i * 3, i * 3 + 3)), 3)); sharp.setIndex(index.map((_, i) => i));
  return [sharp, part(new THREE.CapsuleGeometry(.0135, .085, 4, 9).rotateX(PI / 2), 11, hilt, placed(hx, hy, hz + .005)), part(new THREE.SphereGeometry(.0225, 12, 9), 11, hilt, placed(hx, hy, hz - .062)), part(new THREE.CapsuleGeometry(.0115, .055, 4, 9), 11, hilt, placed(hx, hy, hz + .06))];
}
const greave = (leg, tall = .36) => { const s = leg > 0 ? 1 : -1, b = s > 0 ? 8 : 10, x = s * .1; return [sheet(18, 14, b, (u, v) => { const a = (u - .5) * 4.1, y = .1 + v * tall, r = .043 + .02 * sin(min(1, v * 1.25) * PI * .8) + (v > .86 ? .008 : 0); return [x + sin(a) * r * 1.04, y, -.006 + cos(a) * r * 1.12 + .004 * max(0, cos(a * 1.0)) ** 8]; }, () => BRONZE), ...[.17, .3].map(y => part(new THREE.TorusGeometry(.049, .005, 5, 18), b, LEATHER, placed(x, y + .02, -.012, PI / 2)))]; };
const lathe = (profile, n, bone, dye, m) => part(new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), n), bone, dye, m);
const cheeks = dye => both(s => part(new THREE.SphereGeometry(1, 12, 9), 2, dye, placed(s * .08, 1.61, .048, 0, s * -.12, s * .1, .011, .066, .038)));
/** A feather standing in its socket: broad above the quill, bowed back a little, dark at the tip. */
const plume = (x, y, z, back, out, tall, fine) => { const m = placed(x, y, z, back, 0, out), p = V(), side = flip => sheet(6, fine ? 16 : 8, 2, (u, v) => { const w = .0035 + .021 * sin(min(1, max(0, v - .12) * 1.14) ** .8 * PI); p.set((u - .5) * .004 + (flip ? -.0012 : .0012), v * tall, (u - .5) * 2 * w - .05 * v * v).applyMatrix4(m); return [p.x, p.y, p.z]; }, (u, v) => [v > .8 ? '#4a3b30' : '#efe6d2', 0], flip); return weld(side(false), side(true)); };
const HATS = {
  // A Samnite's: a crest of horsehair along the crown, and a tall feather at each side (Livy 9.40; painted tombs at Paestum).
  samnis: fine => [lathe([[.136, -.006], [.138, .004], [.12, .012], [.115, .05], [.1, .1], [.068, .14], [.03, .158], [0, .162]], fine ? 32 : 16, 2, BRONZE, placed(0, 1.7, -.004)), ...cheeks(BRONZE), part(new THREE.TorusGeometry(.155, .008, 5, 22, 2.5), 2, BRONZE, placed(0, 1.72, -.012, 0, PI / 2, 0).multiply(placed(0, 0, 0, 0, 0, .35))), ...Array.from({ length: fine ? 26 : 13 }, (_, i, n = fine ? 25 : 12) => { const a = .32 + i / n * 2.45; return part(new THREE.CapsuleGeometry(.0125, .07, 2, 5), 2, ['#8a1f16', 0], placed(0, 1.72 + sin(a) * .2, -.012 + cos(a) * .2, PI / 2 - a, 0, 0, 1, 1, 1.25)); }), ...both(s => plume(s * .118, 1.76, -.02, -.1, -s * .14, .36, fine))],
  // The Celtic cap with its knob and neck-guard.
  gallus: fine => [lathe([[.128, -.004], [.13, .006], [.116, .012], [.112, .05], [.1, .1], [.07, .145], [.034, .172], [.02, .19], [.024, .205], [.012, .222], [0, .224]], fine ? 32 : 16, 2, DARK, placed(0, 1.695, -.004)), part(new THREE.SphereGeometry(1, 16, 8, 0, 2 * PI, 0, PI / 2), 2, DARK, placed(0, 1.69, -.1, .25, 0, 0, .1, .012, .07)), ...cheeks(DARK), part(new THREE.TorusGeometry(.121, .0055, 5, 26), 2, BRONZE, placed(0, 1.712, -.004, PI / 2))],
  // A Thracian's: brimmed, with a peak that nods forward, and one feather.
  thraex: fine => [lathe([[.165, -.004], [.166, .004], [.128, .012], [.116, .02], [.112, .06], [.098, .11], [.074, .15]], fine ? 32 : 16, 2, BRONZE, placed(0, 1.695, .004, -.05)), sheet(12, 12, 2, (u, v) => { const a = u * 2 * PI, r = .076 * (1 - v) ** .6 + .012 * (1 - v), y = 1.84 + .1 * sin(v * 1.9), z = .002 + .085 * v * v; return [sin(a) * r, y + cos(a) * r * v * .7, z + cos(a) * r]; }, () => BRONZE), ...cheeks(BRONZE), plume(-.112, 1.77, -.035, -.22, .2, .3, fine)]
};
// What is painted on the shields: a thunderbolt, a whirl of three arms, a star; `base` is the colour of the bearer.
const PAINT = {
  samnis: base => (x, y) => { const bolt = abs(x - .17 * Math.sign(y) * (abs(y * 6 % 2 - 1) - .5)) < .12 * (1 - abs(y) * .9) && abs(y) < .8, wing = abs(abs(x) - .5) < .32 && abs(y - .1 * abs(x)) < .09 * (1 - abs(abs(x) - .5) * 2.4); return abs(x) > .9 || abs(y) > .94 ? '#d6a349' : bolt || wing ? '#ecd79a' : base; },
  gallus: base => (x, y) => { const r = Math.hypot(x, y * 1.7), a = Math.atan2(y * 1.7, x), arm = sin(a * 3 - r * 7.5); return r < 1.02 && r > .28 && arm > .35 || r > 1.04 && r < 1.13 ? '#ece2c8' : base; },
  thraex: base => (x, y) => { const r = Math.hypot(x, y), a = Math.atan2(y, x), ray = r < .42 + .36 * abs(((a / PI * 4) % 1 + 1) % 1 - .5) * 2; return max(abs(x), abs(y)) > .87 ? '#e0b45c' : ray ? '#f0dfb2' : base; }
};
const round = (y, p) => max(.0, 1 - abs(y) ** p) ** (1 / p);
/** What each kind carries, in the terms of the makers above. */
const KIT = {
  samnis: { sleeve: true, wraps: false, greaves: [1], shield: { high: .56, half: y => (.335 - .085 * (1 - y) / 2) * round(y, y > 0 ? 9 : 5), bend: 1.15 }, sword: { long: .5, wide: t => .023 * (1 - .22 * sin(t * PI)) * (t > .8 ? (1 - t) / .2 * .96 + .04 : 1) } },
  gallus: { sleeve: false, wraps: true, greaves: [], shield: { high: .6, half: y => .3 * round(y, 2.3), bend: .3 }, sword: { long: .8, wide: t => .0245 * (t > .95 ? sqrt(max(0, 1 - ((t - .95) / .05) ** 2)) * .8 + .2 : 1), hilt: ['#4a2f1c', 0], thick: .0055 } },
  thraex: { sleeve: true, wraps: false, greaves: [1, -1], shield: { high: .3, half: y => .29 * round(y, 9), bend: 1.9, dome: .02, rib: false, boss: .055 }, sword: { long: .44, wide: t => .021 * (t > .7 ? (1 - t) / .3 : 1), bow: t => .15 * max(0, t - .32) ** 1.25 * 1.9 } }
};
const SHAPES = new Map();
function shapeOf(kind, cell) {
  const key = `${kind}/${cell}`; if (SHAPES.has(key)) return SHAPES.get(key); const kit = KIT[kind], fine = cell < .024, belt = new THREE.CylinderGeometry(1, 1, .105, fine ? 40 : 20, 1, true);
  const made = weld(athlete(cell, kit), foot(1, cell * .62), foot(-1, cell * .62), part(belt, 0, BRONZE, placed(0, 1.055, 0, 0, 0, 0, .163, 1, .121)), ...[1.105, 1.005].map(y => part(new THREE.TorusGeometry(1, .035, 5, fine ? 40 : 20), 0, BRONZE, placed(0, y, 0, PI / 2, 0, 0, .164, .122, .16))),
    ...kit.greaves.flatMap(s => greave(s, kind === 'thraex' ? .43 : .37)), ...sword(kit.sword), ...HATS[kind](fine), sculpt([limb(onArm(1, .6, .02), onArm(1, .68, .012), .0115, .0095, 16, SKIN, { k: .01 })], cell * .5));
  SHAPES.set(key, made); return made;
}

// ── The puppet ──
const Q = () => new THREE.Quaternion(), UP = V(0, 1, 0), basis = new THREE.Matrix4(), bx = V(), by = V(), bz = V();
/** The turn that brings a bone lying along `rest`, its hinge along x, to lie along `way` with its hinge along `hinge`. */
function laid(rest, way, hinge) { const frame = (d, h) => { by.copy(d).negate().normalize(); bx.copy(h).addScaledVector(by, -h.dot(by)).normalize(); bz.crossVectors(bx, by); return Q().setFromRotationMatrix(basis.makeBasis(bx, by, bz)); }; const a = frame(rest, V(1, 0, 0)), b = frame(way, hinge); return b.multiply(a.invert()); }
/** Two bones of length `a` and `b` from `s` towards `t`, the joint between them leaning towards `pole`: the ways of both, and the hinge. */
function bent(s, t, a, b, pole) {
  const way = t.clone().sub(s), d = clamp(way.length(), abs(a - b) + .01, a + b - .004); way.normalize(); const along = (a * a - b * b + d * d) / (2 * d), out = sqrt(max(0, a * a - along * along)), side = pole.clone().addScaledVector(way, -pole.dot(way)).normalize(), joint = s.clone().addScaledVector(way, along).addScaledVector(side, out), hinge = way.clone().cross(side);
  return { upper: joint.clone().sub(s), lower: s.clone().addScaledVector(way, d).sub(joint), hinge };
}
const unspread = (from, to, s) => V(to[0] - from[0], to[1] - from[1], to[2] - from[2]).applyAxisAngle(V(0, 0, 1), -s);
const ARMS_ = [[3, 4, 12, .19, .62, FIST], [5, 6, 11, -.19, -.62, GRIP]].map(([up, low, end, x, s, hand]) => { const elbow = BODY[low][1], shoulder = [x, 1.43, 0], a = unspread(shoulder, elbow, s), b = unspread(elbow, hand, s); return { up, low, end, shoulder: V(...shoulder), a, b, la: a.length(), lb: b.length() }; });
const LEGS_ = [[7, 8, 13, 1], [9, 10, 14, -1]].map(([up, low, end, s], i) => { const hip = V(s * .095, .92, 0), knee = V(s * .1, .5, .01), a = knee.clone().sub(hip), b = V(...ANKLE[i]).sub(knee); return { up, low, end, hip, a, b, la: a.length(), lb: b.length() }; });
/** How a blade or a shield is held: its face or edge along `way`, its height along `up`. */
const held = (way, up) => { bz.copy(way).normalize(); bx.crossVectors(up, bz).normalize(); by.crossVectors(bz, bx); return Q().setFromRotationMatrix(basis.makeBasis(bx, by, bz)); };
/**
 * Joints for a goal: `hip` [x, y, z] of the middle of the body off its place, `pelvis`, `chest` and `head` as turns [x, y, z] each on the one before (the head's is in the
 * world of the man), `sword` { at, way, up }, `shield` { at, way, up }, `feet` two of { at, turn, pitch }; all seen from where the man stands.
 */
export function solve(goal) {
  const e = new THREE.Euler(), turn = a => Q().setFromEuler(e.set(...a)), q0 = turn(goal.pelvis), q1 = turn(goal.chest), qc = q0.clone().multiply(q1), pose = { move: goal.hip, 0: q0, 1: q1, 2: qc.clone().invert().multiply(turn(goal.head)) };
  // Where the shoulders and hips have come to.
  const waist = V(...BODY[0][1]).add(V(...goal.hip)), low = v => v.clone().sub(V(...BODY[0][1])).applyQuaternion(q0).add(waist), heart = low(V(...BODY[1][1])), high = v => v.clone().sub(V(...BODY[1][1])).applyQuaternion(qc).add(heart);
  ARMS_.forEach((arm, i) => {
    const { at, way, up } = i ? goal.sword : goal.shield, s = high(arm.shoulder), { upper, lower, hinge } = bent(s, at, arm.la, arm.lb, i ? goal.elbow ?? V(-.5, -.5, -.7) : V(.55, -.75, -.35)), qu = laid(arm.a, upper, hinge), ql = laid(arm.b, lower, hinge);
    pose[arm.up] = qc.clone().invert().multiply(qu); pose[arm.low] = qu.clone().invert().multiply(ql); pose[arm.end] = ql.clone().invert().multiply(held(way, up));
  });
  LEGS_.forEach((leg, i) => {
    const { at, turn: yaw, pitch = 0 } = goal.feet[i], s = low(leg.hip), { upper, lower, hinge } = bent(s, at, leg.la, leg.lb, V(sin(yaw * .6), 0, cos(yaw * .6))); hinge.negate(); const qu = laid(leg.a, upper, hinge), ql = laid(leg.b, lower, hinge);
    pose[leg.up] = q0.clone().invert().multiply(qu); pose[leg.low] = qu.clone().invert().multiply(ql); pose[leg.end] = ql.clone().invert().multiply(turn([pitch, yaw, 0]).normalize());
  });
  pose[15] = [goal.bend ?? 0, 0, 0]; pose[16] = [goal.finger ? 0 : 1.7, 0, 0]; if (goal.fixed) pose.fixed = goal.fixed; return pose;
}

/** Two bodies that share their sheet of poses. `fine` is how closely they are looked at, 0 to 2. */
export function createFighters(scene, fine) {
  const poses = new Poses(fighterRig(), 2), skin = bodyMaterial(poses, { armour: true, roughness: .84 }), face = bodyMaterial(poses, { map: faceMap(), roughness: .62, cloth: false }), own = [poses.texture, skin.material, skin.depth, face.material.map, face.material, face.depth], cell = [.031, .0215, .0165][fine]; face.material.color.setScalar(1.35); let shown = [];
  const drop = () => { for (const { root, made } of shown) { scene.remove(root); for (const g of made) g.dispose(); } shown = []; };
  return {
    poses,
    /** Brings on two men: { arms, cloth, shield, skin, head } each. */
    bring(men) {
      drop(); shown = men.map((m, row) => {
        const root = new THREE.Group(), body = troop(shapeOf(m.arms, cell), skin, 1), board = weld(...shield(KIT[m.arms].shield, PAINT[m.arms](m.shield), fine > 0)), guard = troop(board, skin, 1), { look, build, size = 1, stands } = HEADS[m.head], g = headGeometry(look, fine > 0, build), worn = part(g, 2, ['#ffffff', 4], new THREE.Matrix4().makeTranslation(0, 1.553, .005).scale(V(size, size, size))); worn.setAttribute('uv', g.attributes.uv); g.dispose(); const head = troop(worn, face, 1), hair = stands.length ? troop(tress(m.head, fine ? .009 : .015), skin, 1) : null, parts = [body, guard, head, ...hair ? [hair] : []];
        for (const o of parts) { o.setMatrixAt(0, new THREE.Matrix4()); o.userData.rows.setX(0, row); root.add(o); } for (const o of [body, guard]) o.userData.dress(0, m.cloth, '#ffffff', PAINTED_HAIR[look], m.skin); head.userData.dress(0, '#ffffff', '#ffffff', '#ffffff', m.skin); hair?.userData.dress(0, m.cloth, '#ffffff', PAINTED_HAIR[look], m.skin); scene.add(root); return { root, made: [...parts.map(o => o.geometry), worn, board] };
      }); return shown.map(s => s.root);
    },
    pose(row, goal) { poses.set(row, solve(goal)); },
    /** Where a point of the blade is now, `t` along it, as the man sees it. */
    blade(row, t, long) { const e = poses.data, o = row * poses.width * 4, b = (t * long + .07 > HALF ? 15 : 11) * 12, p = [GRIP[0], GRIP[1], GRIP[2] + .07 + t * long]; return V(...[0, 1, 2].map(r => e[o + b + r * 4] * p[0] + e[o + b + r * 4 + 1] * p[1] + e[o + b + r * 4 + 2] * p[2] + e[o + b + r * 4 + 3])); },
    close() { drop(); for (const x of own) x.dispose(); }
  };
}
export const BLADES = Object.freeze(Object.fromEntries(Object.entries(KIT).map(([k, v]) => [k, v.sword.long])));
