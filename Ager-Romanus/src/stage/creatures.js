// The people and horses of the two great scenes. Lengths in metres, y up, facing +z. Horses stand about 1.42 m at the withers,
// as the bones of Republican Italy have them; race teams carry a yoke on the middle pair and traces on the outer two.
import * as THREE from 'three';
import { limb, mass, sculpt, part, weld, placed, Rig } from './sculpt.js';

const TAU = Math.PI * 2, wave = (p, at = 0) => Math.sin((p + at) * TAU);
const LEATHER = '#5a3420', IRON = '#6b6a66', BRONZE = '#a07f4c', CREST = '#6d1f18';

// ── The horse ──────────────────────────────────────────────────────────────
const HORSE = [
  [0, [0, 1.12, 0]], [0, [0, 1.2, .52]], [1, [0, 1.66, .98]],
  [0, [.13, .92, .5]], [3, [.13, .56, .5]], [4, [.13, .2, .5]],
  [0, [-.13, .92, .5]], [6, [-.13, .56, .5]], [7, [-.13, .2, .5]],
  [0, [.14, 1, -.52]], [9, [.14, .56, -.6]], [10, [.14, .2, -.6]],
  [0, [-.14, 1, -.52]], [12, [-.14, .56, -.6]], [13, [-.14, .2, -.6]],
  [0, [0, 1.24, -.74]]
];
export const horseRig = () => new Rig(HORSE);
export function horseShape(cell = .036) {
  const coat = ['#ffffff', 1], hair = ['#ffffff', 2], dark = ['#7d7067', 1], hoof = ['#3a3029', 0], sock = ['#ffffff', 3], muzzle = ['#8a7a72', 1];
  const legs = [1, -1].flatMap(s => {
    const f = s > 0 ? 3 : 6, h = s > 0 ? 9 : 12, x = s * .13;
    return [
      limb([x * .95, 1.12, .44], [x * 1.05, .84, .5], .15, .1, f, coat, { k: .1 }), limb([x, .84, .5], [x, .57, .505], .085, .056, f, coat),
      mass([x, .56, .51], [.052, .062, .056], f + 1, coat), limb([x, .54, .505], [x, .25, .5], .038, .034, f + 1, coat), mass([x, .22, .5], [.043, .048, .047], f + 1, sock),
      limb([x, .2, .505], [x, .1, .55], .034, .04, f + 2, sock, { k: .03 }), limb([x, .085, .555], [x, .03, .575], .042, .056, f + 2, hoof, { k: .012, hem: .005 }),
      mass([x * .95, 1.08, -.5], [.15, .26, .24], h, coat, { k: .12 }), limb([x * 1.08, .92, -.47], [x * 1.08, .6, -.61], .13, .06, h, coat, { k: .08 }),
      mass([x * 1.08, .57, -.63], [.045, .06, .062], h + 1, coat), limb([x * 1.08, .54, -.62], [x * 1.08, .25, -.6], .042, .036, h + 1, coat), mass([x * 1.08, .22, -.6], [.044, .048, .048], h + 1, sock),
      limb([x * 1.08, .2, -.595], [x * 1.08, .1, -.55], .035, .04, h + 2, sock, { k: .03 }), limb([x * 1.08, .085, -.545], [x * 1.08, .03, -.525], .042, .055, h + 2, hoof, { k: .012, hem: .005 })
    ];
  });
  const crest = y => .012 * Math.sin(y * 70);
  return weld(sculpt([
    mass([0, 1.09, .1], [.25, .285, .5], 0, coat, { k: .1 }), mass([0, 1.15, -.26], [.225, .225, .34], 0, coat, { k: .1 }), mass([0, 1.12, .4], [.235, .3, .28], 0, coat, { k: .12 }), mass([0, 1.02, .56], [.17, .19, .16], 0, coat, { k: .12 }),
    mass([0, 1.16, -.48], [.255, .275, .32], 0, coat, { k: .12 }), limb([0, 1.38, .36], [0, 1.26, -.04], .06, .1, 0, coat, { k: .1 }), limb([0, 1.26, -.04], [0, 1.3, -.46], .1, .12, 0, coat, { k: .1 }),
    limb([0, 1.16, .56], [0, 1.62, .9], .2, .105, 1, coat, { k: .14, flat: .72 }), limb([0, 1.34, .5], [0, 1.7, .88], .11, .06, 1, coat, { k: .1, flat: .7 }),
    limb([0, 1.44, .5], [0, 1.8, .92], .055, .045, 1, hair, { k: .03, flat: .5, fold: (x, y) => crest(y) }), limb([0, 1.8, .95], [0, 1.76, 1.05], .035, .02, 2, hair, { k: .025 }),
    mass([0, 1.66, 1.0], [.092, .125, .13], 2, coat, { k: .08 }), limb([0, 1.64, 1.03], [0, 1.41, 1.27], .088, .054, 2, coat, { k: .06, flat: .82 }), mass([0, 1.39, 1.29], [.05, .055, .058], 2, muzzle, { k: .04 }),
    ...[1, -1].flatMap(s => [limb([s * .055, 1.76, .95], [s * .068, 1.86, .965], .03, .008, 2, coat, { k: .02 }), mass([s * .075, 1.65, 1.065], [.014, .017, .02], 2, ['#120c08', 0], { k: .008 }), mass([s * .03, 1.4, 1.33], [.012, .014, .01], 2, ['#2a1d18', 0], { k: .01 })]),
    // Race horses' tails were tied up, so that they should not catch in the reins (Hippiatrica; circus reliefs).
    limb([0, 1.26, -.76], [0, 1.1, -.93], .055, .06, 15, hair, { k: .04 }), limb([0, 1.1, -.93], [0, .78, -.94], .062, .018, 15, hair, { k: .04, fold: (x, y, z) => .008 * Math.sin(x * 90 + y * 30) }),
    ...legs
  ], cell),
  // Collar, girth, headstall and bit.
  part(new THREE.TorusGeometry(.2, .018, 5, 22), 0, [LEATHER], placed(0, 1.17, .52, .62, 0, 0, 1.12, 1.5, 1.4)), part(new THREE.TorusGeometry(.278, .014, 5, 26), 0, [LEATHER], placed(0, 1.1, .24, 0, 0, 0, 1.0, 1.1, 1.6)),
  part(new THREE.TorusGeometry(.082, .009, 4, 14), 2, [LEATHER], placed(0, 1.545, 1.13, -.78, 0, 0, .95, 1.08, 1)), part(new THREE.TorusGeometry(.104, .009, 4, 14), 2, [LEATHER], placed(0, 1.69, 1.0, -.45, 0, 0, .92, 1.22, 1)),
  part(new THREE.SphereGeometry(.026, 8, 6), 0, [BRONZE], placed(0, 1.02, .73, 0, 0, 0, 1, 1, .5)));
}
/** Draught oxen and cows of the old grey-dun breeds, modelled on the horse's bones so that they walk by the same poses. */
export function oxShape(cell = .045) {
  const coat = ['#ffffff', 1], dark = ['#ffffff', 2], horn = ['#e8dcc0', 0], hoof = ['#2e2620', 0], muzzle = ['#5b4a40', 0];
  return sculpt([
    mass([0, 1.02, .06], [.31, .33, .56], 0, coat, { k: .12 }), mass([0, 1.08, -.34], [.28, .29, .4], 0, coat, { k: .12 }), mass([0, 1.1, .44], [.27, .32, .3], 0, dark, { k: .14 }), mass([0, 1.36, .36], [.13, .12, .26], 0, dark, { k: .14 }), mass([0, .82, -.02], [.27, .2, .46], 0, coat, { k: .1 }),
    limb([0, 1.18, .6], [0, 1.34, .96], .2, .13, 1, dark, { k: .14, flat: .75 }), limb([0, .98, .66], [0, 1.14, .96], .07, .05, 1, dark, { k: .1, flat: .4 }),
    mass([0, 1.4, 1.02], [.125, .13, .15], 2, dark, { k: .07 }), limb([0, 1.37, 1.06], [0, 1.16, 1.32], .11, .075, 2, coat, { k: .06 }), mass([0, 1.13, 1.35], [.082, .066, .06], 2, muzzle, { k: .03 }),
    ...[1, -1].flatMap(s => { const f = s > 0 ? 3 : 6, h = s > 0 ? 9 : 12, x = s * .16; return [
      limb([s * .09, 1.5, 1.0], [s * .27, 1.58, 1.04], .034, .026, 2, horn, { k: .02 }), limb([s * .27, 1.58, 1.04], [s * .35, 1.78, 1.12], .026, .008, 2, horn, { k: .015 }), limb([s * .12, 1.42, .98], [s * .26, 1.38, .94], .038, .018, 2, coat, { k: .03, flat: 1.6 }), mass([s * .09, 1.37, 1.15], [.017, .02, .022], 2, ['#120c08', 0], { k: .008 }), mass([s * .038, 1.14, 1.4], [.016, .012, .01], 2, ['#1c1512', 0], { k: .008 }),
      limb([x * .9, 1.0, .46], [x, .58, .5], .15, .07, f, dark, { k: .1 }), mass([x, .55, .51], [.062, .07, .064], f + 1, coat), limb([x, .52, .505], [x, .2, .5], .046, .04, f + 1, coat), limb([x, .2, .5], [x, .1, .53], .045, .048, f + 2, coat, { k: .03 }), limb([x, .08, .535], [x, .03, .55], .052, .064, f + 2, hoof, { k: .012, hem: .005 }),
      mass([x * .9, 1.0, -.56], [.15, .28, .23], h, coat, { k: .12 }), limb([x, .82, -.52], [x, .56, -.62], .13, .066, h, coat, { k: .08 }), mass([x, .54, -.63], [.052, .07, .066], h + 1, coat), limb([x, .5, -.62], [x, .2, -.6], .046, .04, h + 1, coat), limb([x, .2, -.595], [x, .1, -.565], .044, .048, h + 2, coat, { k: .03 }), limb([x, .08, -.56], [x, .03, -.545], .05, .062, h + 2, hoof, { k: .012, hem: .005 })]; }),
    limb([0, 1.3, -.74], [0, .7, -.84], .035, .018, 15, coat, { k: .03 }), mass([0, .6, -.85], [.04, .11, .04], 15, ['#2a211c', 0], { k: .03 })
  ], cell);
}
/** A long-tailed sheep, modelled at a horse's size and drawn at half of it. */
export function sheepShape(cell = .06) {
  const wool = ['#ffffff', 1], face = ['#ffffff', 2], hoof = ['#2e2620', 0], curl = (x, y, z) => .022 * Math.sin(x * 34 + y * 11) * Math.sin(y * 31 + z * 9) * Math.sin(z * 33 + x * 7);
  return sculpt([
    mass([0, 1.02, .02], [.36, .36, .62], 0, wool, { k: .1, fold: curl }), mass([0, 1.06, .46], [.31, .33, .28], 0, wool, { k: .12, fold: curl }), mass([0, 1.04, -.5], [.33, .33, .28], 0, wool, { k: .12, fold: curl }),
    limb([0, 1.16, .62], [0, 1.44, .9], .24, .16, 1, wool, { k: .12, fold: curl }), mass([0, 1.52, 1.0], [.115, .13, .15], 2, face, { k: .06 }), limb([0, 1.5, 1.04], [0, 1.3, 1.3], .1, .062, 2, face, { k: .05 }), mass([0, 1.66, .94], [.12, .07, .12], 2, wool, { k: .05, fold: curl }),
    ...[1, -1].flatMap(s => { const f = s > 0 ? 3 : 6, h = s > 0 ? 9 : 12, x = s * .17; return [limb([s * .1, 1.55, .98], [s * .29, 1.46, .95], .045, .02, 2, face, { k: .03 }), mass([s * .085, 1.52, 1.12], [.02, .022, .022], 2, ['#0e0a08', 0], { k: .008 }), limb([x, .8, .46], [x, .52, .5], .09, .055, f, face, { k: .06 }), limb([x, .52, .5], [x, .12, .51], .05, .045, f + 1, face), limb([x, .12, .51], [x, .03, .54], .05, .06, f + 2, hoof, { k: .02, hem: .005 }), limb([x, .82, -.52], [x, .52, -.6], .11, .058, h, face, { k: .06 }), limb([x, .52, -.6], [x, .12, -.59], .05, .045, h + 1, face), limb([x, .12, -.59], [x, .03, -.56], .05, .06, h + 2, hoof, { k: .02, hem: .005 })]; }),
    limb([0, 1.14, -.76], [0, .62, -.88], .09, .05, 15, wool, { k: .06, fold: curl })
  ], cell);
}
/** A stride of the gallop: hind, hind, fore, fore, and all four off the ground. `reach` grows with the pace; at 0 the horse stands. */
export function gallop(p, reach, lean = 0, shy = 0) {
  const hind = [0, .13], fore = [.42, .56], pose = { move: [0, .055 * reach * wave(p, .3), 0] };
  pose[0] = [.07 * reach * wave(p, .1), 0, lean];
  pose[1] = [.22 * reach + .13 * reach * wave(p, .62), shy, 0]; pose[2] = [-.14 * reach + .06 * reach * wave(p, .85), 0, 0];
  const legs = (root, at, upper, bend, back) => {
    const swing = wave(p, at), lift = Math.max(0, wave(p, at + .25));
    pose[root] = [-(swing * upper + back) * reach, 0, 0]; pose[root + 1] = [lift * bend * reach, 0, 0]; pose[root + 2] = [(lift * .9 - Math.max(0, -swing) * .35) * reach, 0, 0];
  };
  legs(9, hind[0], .72, -.3, .02); legs(12, hind[1], .72, -.3, .02); legs(3, fore[0], .8, 1.75, .08); legs(6, fore[1], .8, 1.75, .08);
  // Hind legs fold the other way: hock back, fetlock under.
  for (const h of [9, 12]) { const lift = Math.max(0, wave(p, hind[h === 9 ? 0 : 1] + .25)); pose[h][0] -= lift * .5 * reach; pose[h + 1] = [lift * 1.25 * reach, 0, 0]; pose[h + 2] = [lift * .6 * reach, 0, 0]; }
  pose[15] = [.5 * reach + .1 * wave(p, .4) * reach, .1 * wave(p) * reach, 0];
  return pose;
}

/** A walk under load: each foot in its turn, hind before fore, the head nodding to it. */
export function amble(p, going = 1) {
  const pose = { move: [0, .012 * going * wave(p * 2), 0], 1: [.12 + .05 * going * wave(p * 2, .1), 0, 0], 2: [-.05, 0, 0], 15: [0, .15 * wave(p * .5), 0] };
  for (const [root, at, hind] of [[9, 0, true], [3, .25], [12, .5, true], [6, .75]]) {
    const lift = Math.max(0, wave(p, at + .25)) * going;
    pose[root] = [-.34 * wave(p, at) * going, 0, 0]; pose[root + 1] = [(hind ? .45 : .7) * lift, 0, 0]; pose[root + 2] = [.4 * lift, 0, 0];
  }
  return pose;
}

// ── People ─────────────────────────────────────────────────────────────────
// 0 hips, 1 chest, 2 head, 3-4 left arm, 5-6 right arm, 7-8 left leg, 9-10 right leg.
const BODY = [
  [0, [0, .95, 0]], [0, [0, 1.08, 0]], [1, [0, 1.5, 0]],
  [1, [.19, 1.43, 0], .62], [3, [.352, 1.227, 0], .62], [1, [-.19, 1.43, 0], -.62], [5, [-.352, 1.227, 0], -.62],
  [0, [.095, .92, 0]], [7, [.1, .5, .01]], [0, [-.095, .92, 0]], [9, [-.1, .5, .01]]
];
export const bodyRig = () => new Rig(BODY);
const SKIN = ['#c58f68', 0], TUNIC = ['#ffffff', 1], CLOAK = ['#ffffff', 2], HAIR = ['#ffffff', 3];
const pleat = (n, depth, from) => (x, y, z) => depth * Math.min(1, Math.max(0, (from - y) * 3)) * Math.sin(Math.atan2(x, z) * n + y * 2.2);

const head = hooded => [
  mass([0, 1.655, .012], [.077, .108, .095], 2, SKIN, { k: .04 }), limb([0, 1.585, .035], [0, 1.565, .066], .046, .03, 2, SKIN, { k: .04 }), limb([0, 1.67, .1], [0, 1.632, .114], .01, .016, 2, SKIN, { k: .03 }),
  ...[1, -1].flatMap(s => [mass([s * .033, 1.668, .09], [.015, .01, .012], 2, ['#5b3a28', 0], { k: .01 }), mass([s * .079, 1.645, .005], [.012, .028, .018], 2, SKIN, { k: .015 })]),
  ...(hooded ? [] : [mass([0, 1.694, -.018], [.087, .09, .102], 2, HAIR, { k: .012, fold: (x, y, z) => .005 * Math.sin(x * 95) * Math.sin(y * 80 + z * 90) }), mass([0, 1.625, -.055], [.072, .07, .055], 2, HAIR, { k: .02 })])
];
const neck = [limb([0, 1.42, -.012], [0, 1.57, .012], .066, .056, 1, SKIN, { k: .04 })];
/** Along the arm as it is modelled, t metres from the shoulder, held away from the ribs. */
const onArm = (s, t, z = 0) => [s * (.19 + Math.sin(.67) * t), 1.43 - Math.cos(.67) * t, z];
const arms = (sleeve = TUNIC, long = .3, shoulder = TUNIC) => [1, -1].flatMap(s => {
  const a = s > 0 ? 3 : 5;
  return [mass([s * .172, 1.42, 0], [.075, .055, .068], a, shoulder, { k: .07 }), limb(onArm(s, .02), onArm(s, .27), .055, .043, a, SKIN, { k: .03 }), ...(sleeve ? [limb(onArm(s, 0), onArm(s, long * .72), .06, .064, a, sleeve, { k: .03 })] : []),
    limb(onArm(s, .27), onArm(s, .5, .012), .043, .029, a + 1, SKIN, { k: .03 }), mass(onArm(s, .575, .015), [.036, .05, .024], a + 1, SKIN, { k: .03 }), limb(onArm(s, .53, .035), onArm(s, .59, .055), .013, .01, a + 1, SKIN, { k: .015 })];
});
const legs = [1, -1].flatMap(s => {
  const l = s > 0 ? 7 : 9;
  return [limb([s * .095, .9, 0], [s * .1, .52, .012], .085, .056, l, SKIN), mass([s * .1, .5, .016], [.05, .058, .054], l + 1, SKIN), limb([s * .1, .48, 0], [s * .1, .1, -.012], .05, .032, l + 1, SKIN), mass([s * .1, .37, -.024], [.045, .1, .045], l + 1, SKIN),
    limb([s * .1, .05, -.03], [s * .108, .035, .13], .036, .03, l + 1, [LEATHER], { k: .025 })];
});
const trunk = dye => [mass([0, 1.29, -.004], [.178, .215, .116], 1, dye, { k: .06 }), mass([0, 1.06, 0], [.156, .17, .112], 0, dye, { k: .08 })];
const portrait = (bare, hooded) => bare ? neck : [...neck, ...head(hooded)];

/** Shapes of dress: a belted tunic, the narrow Republican toga over it, a woman's long dress and mantle, the driver's laced body. */
export function person(kind, cell, bare = false) {
  if (kind === 'tunica') return weld(sculpt([...portrait(bare), ...trunk(TUNIC), limb([0, 1.04, 0], [0, .42, .005], .146, .235, 0, TUNIC, { k: .05, flat: 1.1, hem: .52, fold: pleat(13, .012, 1) }), ...arms(), ...legs], cell),
    part(new THREE.TorusGeometry(.152, .012, 5, 22), 0, [LEATHER], placed(0, 1.05, 0, Math.PI / 2, 0, 0, 1.2, 1.03, 1.5)));
  if (kind === 'toga') return sculpt([...portrait(bare), ...trunk(TUNIC), ...arms(), ...legs,
    limb([0, 1.12, 0], [0, .1, .01], .16, .26, 0, CLOAK, { k: .05, flat: 1.08, hem: .24, fold: pleat(9, .014, 1.2) }),
    // The roll of cloth from under the right arm over the left shoulder, and the end thrown behind.
    limb([-.14, 1.08, .05], [.14, 1.44, .035], .078, .062, 1, CLOAK, { k: .05, fold: (x, y) => .007 * Math.sin((x - y) * 95) }), limb([-.15, 1.04, .02], [.1, .92, .11], .07, .08, 0, CLOAK, { k: .06, fold: (x, y) => .006 * Math.sin((x + y) * 90) }),
    limb([.14, 1.45, .02], [.05, 1.0, -.12], .068, .075, 1, CLOAK, { k: .06 }), limb(onArm(1, -.03), onArm(1, .28), .072, .082, 3, CLOAK, { k: .04 }), limb(onArm(1, .28), onArm(1, .46, .01), .08, .07, 4, CLOAK, { k: .04, fold: (x, y, z) => .008 * Math.sin(z * 110 + x * 60) })], cell);
  if (kind === 'palla') return sculpt([...portrait(bare, true), ...trunk(TUNIC), ...arms(CLOAK, .42),
    limb([0, 1.1, 0], [0, -.05, .01], .15, .27, 0, TUNIC, { k: .05, flat: 1.06, hem: .04, fold: pleat(15, .013, 1.05) }),
    limb([0, 1.4, -.03], [0, .5, -.03], .165, .245, 1, CLOAK, { k: .04, flat: 1.12, hem: .62, fold: (x, y, z) => pleat(8, .012, 1.4)(x, y, z) + Math.max(0, z - .05) * .9 }),
    mass([0, 1.68, -.03], [.1, .118, .112], 2, CLOAK, { k: .02, fold: (x, y, z) => Math.max(0, z - .02) * 1.1 }), limb([0, 1.6, -.06], [0, 1.42, -.05], .098, .13, 1, CLOAK, { k: .05, fold: (x, y, z) => Math.max(0, z - .01) * .9 }), mass([0, 1.7, .02], [.083, .078, .084], 2, HAIR, { k: .012 })], cell);
  if (kind === 'miles' || kind === 'bellator') return armed(kind, cell, bare);
  // The driver: thongs wound round the ribs, a leather cap, the reins tied about his waist and a curved knife to cut them.
  return weld(sculpt([...neck, ...head(true), mass([0, 1.695, -.012], [.09, .092, .108], 2, [LEATHER], { k: .008 }), ...trunk(TUNIC), limb([0, 1.02, 0], [0, .5, .005], .148, .235, 0, TUNIC, { k: .06, flat: 1.1, hem: .62, fold: pleat(12, .012, 1) }), ...arms(null), ...legs], cell),
    ...[1.02, 1.07, 1.12, 1.17, 1.22, 1.27, 1.32].map((y, i) => part(new THREE.TorusGeometry(.17 - Math.abs(i - 5) * .004, .013, 5, 20), i < 2 ? 0 : 1, [LEATHER], placed(0, y, 0, Math.PI / 2, 0, 0, 1.06, .72, 1))),
    part(new THREE.TorusGeometry(.05, .008, 4, 10, 2.2), 0, [IRON], placed(-.17, .98, .08, 0, 1.2, 0)));
}
/** A long shield curved round its bearer: face, rim, spine and boss, facing +z. `round` is its breadth to its height. */
function shield(tall, wide, bend, bone, at) {
  const face = new THREE.SphereGeometry(1, 22, 14), v = face.attributes.position;
  for (let i = 0; i < v.count; i++) { const x = v.getX(i), y = v.getY(i), z = v.getZ(i); v.setXYZ(i, x * wide, y * tall, z * .022 - x * x * bend); }
  face.computeVertexNormals();
  const rim = new THREE.TorusGeometry(1, .02, 5, 34), r = rim.attributes.position;
  for (let i = 0; i < r.count; i++) { const x = r.getX(i), y = r.getY(i), z = r.getZ(i); r.setXYZ(i, x * wide, y * tall, z * .9 - Math.min(1, x * x) * bend); }
  rim.computeVertexNormals();
  return [part(face, bone, ['#ffffff', 2], at), part(rim, bone, [BRONZE], at), part(new THREE.CapsuleGeometry(.017, tall * 1.5, 3, 7), bone, ['#c9a66a'], at.clone().multiply(placed(0, 0, .024))), part(new THREE.SphereGeometry(.075, 12, 8), bone, [IRON], at.clone().multiply(placed(0, 0, .02, 0, 0, 0, 1, 1.35, .62))),
    part(new THREE.TorusGeometry(.55, .028, 4, 26), bone, ['#c9a66a'], at.clone().multiply(placed(0, 0, .014 - bend * .28, 0, 0, 0, wide, tall, .3)))];
}
const pole = (bone, x, z, long, head) => [part(new THREE.CylinderGeometry(.013, .015, long, 6), bone, ['#8a6a44'], placed(x, long / 2 + .02, z)), part(new THREE.CylinderGeometry(.006, .008, head, 5), bone, [IRON], placed(x, long + head / 2, z)), part(new THREE.ConeGeometry(.02, .1, 6), bone, [IRON], placed(x, long + head + .04, z, 0, 0, 0, 1, 1, .45))];
/** Polybius 6.23: the hastatus with mail or breastplate, oval scutum, javelin and Spanish sword; and the men he met. */
function armed(kind, cell, bare) {
  const roman = kind === 'miles', trouser = ['#ffffff', 1], shirt = roman ? ['#6f7074', 0] : SKIN, at = placed(.17, roman ? .98 : 1.0, .36, 0, .5, 0);
  const links = (x, y, z) => .0035 * Math.sin(y * 260) * Math.sin(Math.atan2(x, z) * 40);
  const body = roman
    ? [...trunk(TUNIC), limb([0, 1.04, 0], [0, .5, .005], .146, .225, 0, TUNIC, { k: .05, flat: 1.1, hem: .56, fold: pleat(13, .012, 1) }), mass([0, 1.29, -.002], [.187, .222, .127], 1, shirt, { k: .05, fold: links }), limb([0, 1.1, 0], [0, .74, .003], .158, .19, 0, shirt, { k: .05, flat: 1.12, hem: .77, fold: links }), ...arms(), ...legs]
    : [...trunk(SKIN), mass([0, .96, 0], [.16, .13, .118], 0, trouser, { k: .05 }), ...arms(null, 0, SKIN), ...[1, -1].flatMap(s => { const l = s > 0 ? 7 : 9; return [limb([s * .095, .9, 0], [s * .1, .52, .012], .1, .076, l, trouser, { fold: pleat(9, .006, 2) }), limb([s * .1, .5, 0], [s * .1, .1, -.012], .072, .05, l + 1, trouser, { fold: (x, y) => .006 * Math.sin(y * 60) }), limb([s * .1, .05, -.03], [s * .108, .035, .13], .036, .03, l + 1, [LEATHER], { k: .025 })]; })];
  const extra = [part(new THREE.TorusGeometry(.156, .014, 5, 22), 0, [LEATHER], placed(0, 1.04, 0, Math.PI / 2, 0, 0, 1.24, 1.06, 1.6)), ...shield(roman ? .58 : .62, roman ? .36 : .3, roman ? .13 : .03, 1, at), ...pole(1, -.34, .3, roman ? 1.42 : 1.95, roman ? .5 : .12),
    // The sword hangs on the right, clear of the shield.
    part(new THREE.BoxGeometry(.05, .62, .02), 0, [LEATHER], placed(-.2, .74, .0, .22, 0, 0)), part(new THREE.CylinderGeometry(.014, .014, .13, 6), 0, ['#d6c6a2'], placed(-.2, 1.1, -.08, .22, 0, 0)), part(new THREE.SphereGeometry(.026, 8, 6), 0, ['#b98c4a'], placed(-.2, 1.17, -.095))];
  if (roman) {
    const bowl = new THREE.LatheGeometry([[.128, 0], [.13, .008], [.112, .014], [.108, .05], [.096, .1], [.068, .142], [.03, .165], [.022, .185], [.012, .2], [0, .202]].map(p => new THREE.Vector2(...p)), 20), b = bowl.attributes.position;
    // A neck guard behind, and the brim cut up over the brow.
    for (let i = 0; i < b.count; i++) if (b.getY(i) < .012 && b.getZ(i) < -.04) b.setXYZ(i, b.getX(i) * 1.05, b.getY(i) - .02, b.getZ(i) * 1.35);
    bowl.computeVertexNormals(); extra.push(part(bowl, 2, [BRONZE], placed(0, 1.688, -.002)));
    for (const s of [1, -1]) extra.push(part(new THREE.SphereGeometry(1, 8, 6), 2, [BRONZE], placed(s * .078, 1.62, .04, 0, 0, s * .1, .012, .062, .036)), part(new THREE.CapsuleGeometry(.007, .24, 2, 5), 2, [CREST], placed(s * .03, 2.0, -.01, 0, 0, -s * .16)));
    extra.push(part(new THREE.CapsuleGeometry(.008, .28, 2, 5), 2, [CREST], placed(0, 2.02, -.01)), part(new THREE.CylinderGeometry(.047, .038, .34, 10, 1, true, -1.8, 3.6), 8, [BRONZE], placed(.1, .31, .008)));
  } else extra.push(part(new THREE.TorusGeometry(.073, .012, 6, 16, 5.4), 1, ['#d8a93f'], placed(0, 1.485, .012, Math.PI / 2 - .3, 0, -1.2, 1, 1.05, 1)));
  return weld(sculpt([...portrait(bare, false), ...body], cell), ...extra);
}
export const HAIR_COLOURS = ['#2a1c14', '#1c1512', '#3d281a', '#5a3c24', '#8d8378', '#4a3020'];
export const TUNIC_COLOURS = ['#cfc2a4', '#bfae8c', '#a58662', '#8f5b43', '#7f654a', '#ad945c', '#cbc3b2', '#74675a', '#86493a', '#6f7760'];
export const CLOAK_COLOURS = ['#6f5642', '#8c463a', '#586671', '#7d714f', '#aa956a', '#655868', '#50645a', '#c4b899'];
export const TOGA_COLOURS = ['#cbbfa6', '#c2b495', '#d2c7b0', '#b9a987'];

const still = (p, k = 1) => ({ move: [.012 * wave(p) * k, .004 * wave(p, .2) * k, 0], 0: [0, .05 * wave(p) * k, 0], 1: [.02 * wave(p, .3) * k, .04 * wave(p, .1) * k, 0], 2: [0, .16 * wave(p, .35) * k, 0], 3: [-.12, 0, .06], 4: [-.32, 0, 0], 5: [-.05, 0, -.06], 6: [-.22, 0, 0] });
const ARMED = { 3: [-.42, 0, -.02], 4: [-1.08, .1, 0], 5: [-.28, 0, .1], 6: [-1.12, -.1, 0] };
/** What people do, as poses over a turn 0..1. Raising an arm forward is a negative turn about x. */
export const CLIPS = Object.freeze({
  stand: p => still(p),
  listen: p => ({ ...still(p, .6), 1: [.06, .03 * wave(p), 0], 2: [-.05 + .05 * wave(p * 2), .07 * wave(p), 0], 3: [-.5, 0, -.12], 4: [-1.5, .5, 0] }),
  sit: p => ({ ...still(p, .7), move: [0, -.44, 0], 3: [-.55, 0, 0], 4: [-.6, 0, 0], 5: [-.55, 0, 0], 6: [-.65, 0, 0], 7: [-1.5, 0, .05], 8: [1.45, 0, 0], 9: [-1.5, 0, -.05], 10: [1.45, 0, 0] }),
  cheer: p => { const j = Math.abs(wave(p)); return { move: [0, .1 * j, 0], 0: [0, 0, 0], 1: [-.1, .12 * wave(p), 0], 2: [-.2, 0, 0], 3: [-2.7 - .25 * wave(p, .1), 0, .3], 4: [-.35 * j, 0, 0], 5: [-2.75 + .25 * wave(p, .3), 0, -.3], 6: [-.4 * j, 0, 0], 7: [-.2 * j, 0, 0], 8: [.4 * j, 0, 0], 9: [-.1 * j, 0, 0], 10: [.25 * j, 0, 0] }; },
  acclaim: p => ({ ...CLIPS.cheer(p), move: [0, .04 * Math.abs(wave(p)), 0], 3: [-.45, 0, 0], 4: [-1.3, .3, 0] }),
  clap: p => { const c = .5 + .5 * wave(p * 2); return { ...still(p, .5), 3: [-1.25, 0, 0], 4: [-.75, -.15 - .5 * c, 0], 5: [-1.25, 0, 0], 6: [-.75, .15 + .5 * c, 0], 2: [-.05, 0, 0] }; },
  fist: p => ({ ...still(p, .5), 1: [.08, -.18, 0], 2: [.05, .1 * wave(p), 0], 5: [-2.35 + .35 * wave(p * 2), 0, -.25], 6: [-.9 + .5 * wave(p * 2, .1), 0, 0], 3: [-.2, 0, .1], 4: [-.9, 0, 0] }),
  scorn: p => ({ ...still(p, .5), 0: [0, .35, 0], 2: [.08, .38 * wave(p * 2), 0], 5: [-1.3, -.3, -.3], 6: [-.3 + .25 * wave(p * 2), 0, 0] }),
  walk: p => ({ move: [0, .02 * Math.abs(wave(p)), 0], 1: [.03, .08 * wave(p), 0], 3: [.45 * wave(p), 0, .05], 4: [-.35, 0, 0], 5: [-.45 * wave(p), 0, -.05], 6: [-.35, 0, 0], 7: [-.5 * wave(p), 0, 0], 8: [.55 * Math.max(0, wave(p, .22)), 0, 0], 9: [.5 * wave(p), 0, 0], 10: [.55 * Math.max(0, wave(p, .72)), 0, 0] }),
  drive: p => ({ move: [0, -.13 + .025 * wave(p), .02], 0: [.12, 0, 0], 1: [.34 + .04 * wave(p, .2), 0, 0], 2: [-.38, 0, 0], 3: [-1.05 + .06 * wave(p), .1, 0], 4: [-.55, 0, 0], 5: [-1.1 + .06 * wave(p, .3), -.1, 0], 6: [-.5, 0, 0], 7: [-.75, 0, .1], 8: [.85, 0, 0], 9: [-.35, 0, -.12], 10: [.85, 0, 0] }),
  whip: p => ({ ...CLIPS.drive(p), 5: [-2.5 + 1.1 * wave(p), -.1, -.2], 6: [-.9 + .7 * wave(p, .15), 0, 0] }),
  // Shield before the body, spear upright: standing, on the march and at the lunge.
  guard: p => ({ ...still(p, .7), ...ARMED }),
  march: p => ({ ...CLIPS.walk(p), ...ARMED }),
  strike: p => { const k = Math.max(0, wave(p)); return { move: [0, -.05 * k, .16 * k], 0: [.05, .25 - .5 * k, 0], 1: [.12 + .28 * k, .3 - .55 * k, 0], 2: [-.1 - .2 * k, 0, 0], ...ARMED, 7: [-.55 * k - .12, 0, .06], 8: [.6 * k + .1, 0, 0], 9: [.35 * k + .1, 0, -.06], 10: [.12, 0, 0] }; },
  // Work bent over the soil, and a rider's seat.
  hoe: p => { const k = .5 + .5 * wave(p); return { move: [0, -.04, 0], 0: [.2, 0, 0], 1: [.62 + .14 * k, 0, 0], 2: [-.25, 0, 0], 3: [-1.15 - .35 * k, 0, -.14], 4: [-.35, 0, 0], 5: [-1.0 - .4 * k, 0, .1], 6: [-.45, 0, 0], 7: [-.32, 0, .06], 8: [.42, 0, 0], 9: [.02, 0, -.06], 10: [.14, 0, 0] }; },
  ride: p => ({ ...still(p, .5), move: [0, .02 * Math.abs(wave(p * 2)), 0], 3: [-.6, 0, 0], 4: [-.75, 0, 0], 5: [-.6, 0, 0], 6: [-.75, 0, 0], 7: [-.95, 0, .46], 8: [.95, 0, 0], 9: [-.95, 0, -.46], 10: [.95, 0, 0] }),
  haul: p => ({ move: [0, -.05, -.14], 0: [-.16, 0, 0], 1: [-.16, 0, 0], 2: [.1, 0, 0], 3: [-1.0, 0, 0], 4: [-.95 - .08 * wave(p), 0, 0], 5: [-1.0, 0, 0], 6: [-.95 + .08 * wave(p), 0, 0], 7: [-.5, 0, .1], 8: [.35, 0, 0], 9: [-.15, 0, -.1], 10: [.4, 0, 0] }),
  // The speaker's hands (Ad Herennium 3.26-27).
  sermo: p => ({ ...still(p, .8), 1: [.05, .06 * wave(p), 0], 3: [-.55, 0, -.1], 4: [-1.35, .4, 0], 5: [-.62 - .1 * wave(p), 0, -.12], 6: [-1.05 + .22 * wave(p * 2), .1, 0] }),
  contentio: p => ({ ...still(p, .8), 0: [0, -.12, 0], 1: [.12, .16 * wave(p), 0], 3: [-.5, 0, -.1], 4: [-1.4, .4, 0], 5: [-1.42 + .16 * wave(p * 2), .15, -.25], 6: [-.2 + .2 * wave(p * 2, .2), 0, 0], 7: [-.22, 0, 0], 8: [.18, 0, 0] }),
  amplificatio: p => ({ ...still(p), 1: [-.1 + .1 * wave(p), .2 * wave(p), 0], 2: [-.18, .1 * wave(p), 0], 3: [-1.9 - .3 * wave(p), 0, .45], 4: [-.45, 0, 0], 5: [-2.1 + .35 * wave(p, .2), 0, -.45], 6: [-.5, 0, 0], 7: [-.3, 0, 0], 8: [.25, 0, 0] })
});
/** Rows of a pose sheet for a list of clips: each clip has `frames` poses and its first again at the end. */
export function choreography(names, frames = 14) {
  const rows = names.length * (frames + 1), at = Object.fromEntries(names.map((n, i) => [n, i * (frames + 1)]));
  return { rows, frames, at, fill: poses => names.forEach(n => { for (let f = 0; f <= frames; f++) poses.set(at[n] + f, CLIPS[n](f / frames)); }), row: (name, p) => at[name] + (p - Math.floor(p)) * frames };
}
