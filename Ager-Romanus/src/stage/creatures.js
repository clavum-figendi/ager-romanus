// The people and horses of the two great scenes. Lengths in metres, y up, facing +z. Horses stand about 1.42 m at the withers,
// as the bones of Republican Italy have them; race teams carry a yoke on the middle pair and traces on the outer two.
import * as THREE from 'three';
import { freightJar, marketBasket, waterJar } from './wares.js';
import { cutaway, folds, limb, mass, part, placed, ripple, Rig, sculpt, weld } from './sculpt.js';

const TAU = Math.PI * 2, wave = (p, at = 0) => Math.sin((p + at) * TAU);
const LEATHER = '#5a3420', IRON = '#6b6a66', BRONZE = '#a07f4c', CREST = '#58223e';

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
  const coat = ['#ffffff', 1], hair = ['#ffffff', 2], hoof = ['#3a3029', 0], sock = ['#ffffff', 3], muzzle = ['#8a7a72', 1];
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
  const crest = ripple(.012, [[0, 70]]);
  return weld(sculpt([
    mass([0, 1.09, .1], [.25, .285, .5], 0, coat, { k: .1 }), mass([0, 1.15, -.26], [.225, .225, .34], 0, coat, { k: .1 }), mass([0, 1.12, .4], [.235, .3, .28], 0, coat, { k: .12 }), mass([0, 1.02, .56], [.17, .19, .16], 0, coat, { k: .12 }),
    mass([0, 1.16, -.48], [.255, .275, .32], 0, coat, { k: .12 }), limb([0, 1.38, .36], [0, 1.26, -.04], .06, .1, 0, coat, { k: .1 }), limb([0, 1.26, -.04], [0, 1.3, -.46], .1, .12, 0, coat, { k: .1 }),
    limb([0, 1.16, .56], [0, 1.62, .9], .2, .105, 1, coat, { k: .14, flat: .72 }), limb([0, 1.34, .5], [0, 1.7, .88], .11, .06, 1, coat, { k: .1, flat: .7 }),
    limb([0, 1.44, .5], [0, 1.8, .92], .055, .045, 1, hair, { k: .03, flat: .5, fold: crest }), limb([0, 1.8, .95], [0, 1.76, 1.05], .035, .02, 2, hair, { k: .025 }),
    mass([0, 1.66, 1.0], [.092, .125, .13], 2, coat, { k: .08 }), limb([0, 1.64, 1.03], [0, 1.41, 1.27], .088, .054, 2, coat, { k: .06, flat: .82 }), mass([0, 1.39, 1.29], [.05, .055, .058], 2, muzzle, { k: .04 }),
    ...[1, -1].flatMap(s => [limb([s * .055, 1.76, .95], [s * .068, 1.86, .965], .03, .008, 2, coat, { k: .02 }), mass([s * .075, 1.65, 1.065], [.014, .017, .02], 2, ['#120c08', 0], { k: .008 }), mass([s * .03, 1.4, 1.33], [.012, .014, .01], 2, ['#2a1d18', 0], { k: .01 })]),
    // Race horses' tails were tied up, so that they should not catch in the reins (Hippiatrica; circus reliefs).
    limb([0, 1.26, -.76], [0, 1.1, -.93], .055, .06, 15, hair, { k: .04 }), limb([0, 1.1, -.93], [0, .78, -.94], .062, .018, 15, hair, { k: .04, fold: ripple(.008, [[90, 30]]) }),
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
  const wool = ['#ffffff', 1], face = ['#ffffff', 2], hoof = ['#2e2620', 0], curl = ripple(.022, [[34, 11], [0, 31, 9], [7, 0, 33]]);
  return sculpt([
    mass([0, 1.02, .02], [.36, .36, .62], 0, wool, { k: .1, fold: curl }), mass([0, 1.06, .46], [.31, .33, .28], 0, wool, { k: .12, fold: curl }), mass([0, 1.04, -.5], [.33, .33, .28], 0, wool, { k: .12, fold: curl }),
    limb([0, 1.16, .62], [0, 1.44, .9], .24, .16, 1, wool, { k: .12, fold: curl }), mass([0, 1.52, 1.0], [.115, .13, .15], 2, face, { k: .06 }), limb([0, 1.5, 1.04], [0, 1.3, 1.3], .1, .062, 2, face, { k: .05 }), mass([0, 1.66, .94], [.12, .07, .12], 2, wool, { k: .05, fold: curl }),
    ...[1, -1].flatMap(s => { const f = s > 0 ? 3 : 6, h = s > 0 ? 9 : 12, x = s * .17; return [limb([s * .1, 1.55, .98], [s * .29, 1.46, .95], .045, .02, 2, face, { k: .03 }), mass([s * .085, 1.52, 1.12], [.02, .022, .022], 2, ['#0e0a08', 0], { k: .008 }), limb([x, .8, .46], [x, .52, .5], .09, .055, f, face, { k: .06 }), limb([x, .52, .5], [x, .12, .51], .05, .045, f + 1, face), limb([x, .12, .51], [x, .03, .54], .05, .06, f + 2, hoof, { k: .02, hem: .005 }), limb([x, .82, -.52], [x, .52, -.6], .11, .058, h, face, { k: .06 }), limb([x, .52, -.6], [x, .12, -.59], .05, .045, h + 1, face), limb([x, .12, -.59], [x, .03, -.56], .05, .06, h + 2, hoof, { k: .02, hem: .005 })]; }),
    limb([0, 1.14, -.76], [0, .62, -.88], .09, .05, 15, wool, { k: .06, fold: curl })
  ], cell);
}
/** A goat, modelled like the sheep at a horse's size: lean, bearded, with swept horns and a short tail held up. */
export function goatShape(cell = .06) {
  const coat = ['#ffffff', 1], dark = ['#ffffff', 2], horn = ['#6a5c4a', 0], hoof = ['#2e2620', 0], shag = ripple(.012, [[9, 46], [0, 0, 38]]);
  return sculpt([
    mass([0, 1.06, .02], [.27, .32, .56], 0, coat, { k: .1, fold: shag }), mass([0, 1.1, .42], [.24, .3, .26], 0, coat, { k: .12, fold: shag }), mass([0, 1.1, -.46], [.25, .28, .26], 0, coat, { k: .12, fold: shag }), limb([0, 1.38, .3], [0, 1.36, -.5], .05, .05, 0, dark, { k: .06 }),
    limb([0, 1.22, .6], [0, 1.68, .88], .16, .1, 1, coat, { k: .12, flat: .75 }), mass([0, 1.76, .96], [.095, .115, .14], 2, coat, { k: .06 }), limb([0, 1.74, 1.0], [0, 1.52, 1.28], .085, .05, 2, dark, { k: .05 }), limb([0, 1.5, 1.18], [0, 1.26, 1.16], .035, .012, 2, dark, { k: .03 }),
    ...[1, -1].flatMap(s => { const f = s > 0 ? 3 : 6, h = s > 0 ? 9 : 12, x = s * .14; return [limb([s * .05, 1.86, .92], [s * .1, 2.12, .72], .036, .026, 2, horn, { k: .015 }), limb([s * .1, 2.12, .72], [s * .16, 2.08, .46], .026, .008, 2, horn, { k: .01 }), limb([s * .09, 1.76, .92], [s * .28, 1.7, .9], .034, .014, 2, coat, { k: .02 }), mass([s * .075, 1.74, 1.08], [.018, .02, .02], 2, ['#0e0a08', 0], { k: .008 }), limb([x, .86, .44], [x, .54, .5], .085, .046, f, coat, { k: .06 }), limb([x, .54, .5], [x, .1, .52], .036, .03, f + 1, dark), limb([x, .1, .52], [x, .03, .54], .038, .042, f + 2, hoof, { k: .01, hem: .005 }), limb([x, .9, -.5], [x, .56, -.6], .1, .05, h, coat, { k: .06 }), limb([x, .56, -.6], [x, .1, -.56], .038, .032, h + 1, dark), limb([x, .1, -.555], [x, .03, -.54], .038, .042, h + 2, hoof, { k: .01, hem: .005 })]; }),
    limb([0, 1.28, -.7], [0, 1.5, -.82], .05, .025, 15, dark, { k: .04 })
  ], cell);
}
/** A herdsman's dog, drawn at two fifths of its modelled size. */
export function dogShape(cell = .055) {
  const coat = ['#ffffff', 1], pale = ['#ffffff', 2];
  return sculpt([
    mass([0, 1.02, .3], [.25, .32, .36], 0, coat, { k: .12 }), mass([0, 1.08, -.3], [.19, .23, .42], 0, coat, { k: .14 }), limb([0, 1.18, .54], [0, 1.52, .84], .19, .14, 1, coat, { k: .12 }), mass([0, 1.58, .96], [.135, .13, .17], 2, coat, { k: .07 }), limb([0, 1.53, 1.05], [0, 1.45, 1.36], .085, .055, 2, pale, { k: .05 }), mass([0, 1.48, 1.41], [.032, .028, .024], 2, ['#120c08', 0], { k: .01 }),
    ...[1, -1].flatMap(s => { const f = s > 0 ? 3 : 6, h = s > 0 ? 9 : 12, x = s * .13; return [limb([s * .09, 1.67, .9], [s * .17, 1.78, .84], .045, .015, 2, coat, { k: .02 }), mass([s * .06, 1.6, 1.1], [.018, .02, .018], 2, ['#0e0a08', 0], { k: .008 }), limb([x, .84, .42], [x, .5, .48], .085, .052, f, coat, { k: .06 }), limb([x, .5, .48], [x, .1, .5], .045, .036, f + 1, pale), limb([x, .06, .5], [x, .04, .58], .045, .04, f + 2, pale, { k: .02 }), limb([x, .92, -.52], [x, .54, -.58], .11, .055, h, coat, { k: .07 }), limb([x, .54, -.58], [x, .1, -.6], .042, .036, h + 1, pale), limb([x, .06, -.59], [x, .04, -.51], .045, .04, h + 2, pale, { k: .02 })]; }),
    limb([0, 1.18, -.7], [0, 1.24, -1.14], .055, .025, 15, coat, { k: .04 })
  ], cell);
}
/** A pig of the old kind, long in the snout and bristled along the back, on the horse's bones like the others. */
export function pigShape(cell = .055) {
  const hide = ['#ffffff', 1], bristle = ['#ffffff', 2], hoof = ['#2e2620', 0], snout = ['#b98a78', 0], coarse = ripple(.01, [[0, 7, 52], [31, 0, 9]]);
  return sculpt([
    mass([0, .92, .02], [.34, .37, .66], 0, hide, { k: .1, fold: coarse }), mass([0, .95, .46], [.31, .35, .3], 0, hide, { k: .12, fold: coarse }), mass([0, .94, -.48], [.33, .35, .3], 0, hide, { k: .12, fold: coarse }), limb([0, 1.26, .5], [0, 1.24, -.5], .06, .05, 0, bristle, { k: .05 }),
    limb([0, 1.0, .6], [0, 1.08, .9], .29, .22, 1, hide, { k: .12, fold: coarse }), mass([0, 1.1, 1.02], [.2, .21, .22], 2, hide, { k: .08 }), limb([0, 1.05, 1.14], [0, .92, 1.48], .13, .085, 2, hide, { k: .06 }), limb([0, .915, 1.48], [0, .905, 1.53], .09, .092, 2, snout, { k: .02 }),
    ...[1, -1].flatMap(s => { const f = s > 0 ? 3 : 6, h = s > 0 ? 9 : 12, x = s * .18; return [limb([s * .13, 1.25, .98], [s * .24, 1.12, 1.18], .07, .03, 2, hide, { k: .03, flat: .45 }), mass([s * .11, 1.13, 1.2], [.018, .02, .02], 2, ['#0e0a08', 0], { k: .008 }), limb([x, .72, .44], [x, .42, .48], .11, .07, f, hide, { k: .07 }), limb([x, .42, .48], [x, .1, .5], .058, .048, f + 1, hide), limb([x, .1, .5], [x, .03, .53], .05, .055, f + 2, hoof, { k: .015, hem: .005 }), limb([x, .74, -.5], [x, .42, -.57], .14, .075, h, hide, { k: .07 }), limb([x, .42, -.57], [x, .1, -.57], .058, .048, h + 1, hide), limb([x, .1, -.57], [x, .03, -.54], .05, .055, h + 2, hoof, { k: .015, hem: .005 })]; }),
    limb([0, 1.08, -.76], [.05, .98, -.86], .026, .02, 15, hide, { k: .03 }), limb([.05, .98, -.86], [-.03, .92, -.9], .02, .014, 15, hide, { k: .02 })
  ], cell);
}
/** A hen or a goose, standing on the fore legs of the same bones: `neck` is how long it is, and the colours of bill and feet go with it. */
const fowl = (cell, { neck, bill, foot, comb }) => {
  const down = ['#ffffff', 1], wing = ['#ffffff', 2], throat = ['#ffffff', 3], horn = [bill, 0], shank = [foot, 0], barbs = ripple(.012, [[0, 12, 44], [38, 0, 8]]), top = 1.2 + neck, face = .97;
  return sculpt([
    mass([0, 1.06, .34], [.29, .3, .46], 0, down, { k: .1, fold: barbs }), mass([0, 1.02, .62], [.23, .26, .22], 0, down, { k: .1, fold: barbs }), limb([0, 1.16, .0], [0, comb ? 1.52 : 1.2, comb ? -.32 : -.36], .15, .07, 15, wing, { k: .1, flat: .55, fold: barbs }),
    limb([0, 1.18, .66], [0, top, face - .04], comb ? .17 : .13, .085, 1, throat, { k: .1, fold: barbs }), mass([0, top + .05, face], [.09, .1, .12], 2, throat, { k: .04 }), limb([0, top + .03, face + .08], [0, top - .01, face + (comb ? .22 : .28)], .04, comb ? .012 : .03, 2, horn, { k: .015, flat: comb ? 1 : 1.6 }),
    ...(comb ? [limb([0, top + .15, face - .05], [0, top + .13, face + .1], .035, .024, 2, ['#b3261f', 0], { k: .02, flat: .5 }), mass([0, top - .06, face + .1], [.02, .045, .03], 2, ['#b3261f', 0], { k: .015 })] : []),
    ...[1, -1].flatMap(s => { const f = s > 0 ? 3 : 6, x = s * .13; return [mass([s * .24, 1.08, .26], [.075, .21, .36], 0, wing, { k: .04, fold: barbs }), mass([s * .07, top + .07, face + .05], [.014, .016, .016], 2, ['#0e0a08', 0], { k: .006 }), limb([x, .86, .42], [x, .56, .44], .1, .045, f, down, { k: .06 }), limb([x, .56, .44], [x, .1, .47], .03, .026, f + 1, shank), ...[-.09, 0, .09].map(t => limb([x, .05, .47], [x + t, .03, .63 - Math.abs(t) * .4], .026, .016, f + 2, shank, { k: .012 })), limb([x, .05, .47], [x, .03, .36], .022, .014, f + 2, shank, { k: .012 })]; })
  ], cell);
};
export const henShape = (cell = .04) => fowl(cell, { neck: .44, bill: '#c9963c', foot: '#c79a45', comb: true });
export const gooseShape = (cell = .04) => fowl(cell, { neck: .86, bill: '#d9853a', foot: '#cf7a33', comb: false });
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
export const BODY = [
  [0, [0, .95, 0]], [0, [0, 1.08, 0]], [1, [0, 1.5, 0]],
  [1, [.19, 1.43, 0], .62], [3, [.352, 1.227, 0], .62], [1, [-.19, 1.43, 0], -.62], [5, [-.352, 1.227, 0], -.62],
  [0, [.095, .92, 0]], [7, [.1, .5, .01]], [0, [-.095, .92, 0]], [9, [-.1, .5, .01]]
];
export const bodyRig = () => new Rig(BODY);
const SKIN = ['#c58f68', 4], TUNIC = ['#ffffff', 1], CLOAK = ['#ffffff', 2], HAIR = ['#ffffff', 3];
export const pleat = (n, depth, from) => ripple(depth, [[0, 2.2, 0, n]], from);

const head = hooded => [
  mass([0, 1.655, .012], [.077, .108, .095], 2, SKIN, { k: .04 }), limb([0, 1.585, .035], [0, 1.565, .066], .046, .03, 2, SKIN, { k: .04 }), limb([0, 1.67, .1], [0, 1.632, .114], .01, .016, 2, SKIN, { k: .03 }),
  ...[1, -1].flatMap(s => [mass([s * .033, 1.668, .09], [.015, .01, .012], 2, ['#5b3a28', 0], { k: .01 }), mass([s * .079, 1.645, .005], [.012, .028, .018], 2, SKIN, { k: .015 })]),
  ...(hooded ? [] : [mass([0, 1.694, -.018], [.087, .09, .102], 2, HAIR, { k: .012, fold: ripple(.005, [[95], [0, 80, 90]]) }), mass([0, 1.625, -.055], [.072, .07, .055], 2, HAIR, { k: .02 })])
];
const neck = [limb([0, 1.42, -.012], [0, 1.57, .012], .066, .056, 1, SKIN, { k: .04 })];
/** Along the arm as it is modelled, t metres from the shoulder, held away from the ribs. */
export const onArm = (s, t, z = 0) => [s * (.19 + Math.sin(.67) * t), 1.43 - Math.cos(.67) * t, z];
/** Near the eye a hand has fingers: four a little bent, and a thumb on the side of the body. Modelled on a finer grid than the rest and welded to it. */
const FINGERED = .031; let fingered = false;
const hands = cell => sculpt([1, -1].flatMap(s => {
  const bone = s > 0 ? 4 : 6, c = Math.cos(.67), n = Math.sin(.67), on = (along, across, z = 0) => { const [x, y] = onArm(s, along); return [x - s * c * across, y - n * across, z + .012]; }, dye = SKIN;
  return [limb(on(.47, 0), on(.525, 0), .029, .027, bone, dye, { k: .02 }), mass(on(.555, 0), [.034, .034, .0165], bone, dye, { k: .022 }), mass(on(.535, .012, -.008), [.022, .026, .014], bone, dye, { k: .02 }),
    ...[[-.026, .062, .0083], [-.009, .074, .0092], [.009, .078, .0095], [.026, .07, .0092]].flatMap(([across, long, r]) => { const knuckle = on(.578, across, .002), mid = on(.578 + long * .52, across * 1.08, -.004), tip = on(.578 + long * .97, across * 1.05, -.02); return [limb(knuckle, mid, r * 1.06, r, bone, dye, { k: .006 }), limb(mid, tip, r, r * .82, bone, dye, { k: .006 })]; }),
    limb(on(.525, .026, -.004), on(.562, .05, -.01), .0125, .011, bone, dye, { k: .012 }), limb(on(.562, .05, -.01), on(.598, .056, -.014), .0108, .0088, bone, dye, { k: .006 })];
}), cell);
const arms = (sleeve = TUNIC, long = .3, shoulder = TUNIC) => [1, -1].flatMap(s => {
  const a = s > 0 ? 3 : 5;
  return [mass([s * .172, 1.42, 0], [.075, .055, .068], a, shoulder, { k: .07 }), limb(onArm(s, .02), onArm(s, .27), .055, .043, a, SKIN, { k: .03 }), ...(sleeve ? [limb(onArm(s, 0), onArm(s, long * .72), .06, .064, a, sleeve, { k: .03 })] : []),
    limb(onArm(s, .27), onArm(s, .5, .012), .043, .029, a + 1, SKIN, { k: .03 }), ...(fingered ? [] : [mass(onArm(s, .575, .015), [.036, .05, .024], a + 1, SKIN, { k: .03 }), limb(onArm(s, .53, .035), onArm(s, .59, .055), .013, .01, a + 1, SKIN, { k: .015 })])];
});
const legs = [1, -1].flatMap(s => {
  const l = s > 0 ? 7 : 9;
  return [limb([s * .095, .9, 0], [s * .1, .52, .012], .085, .056, l, SKIN), mass([s * .1, .5, .016], [.05, .058, .054], l + 1, SKIN), limb([s * .1, .48, 0], [s * .1, .1, -.012], .05, .032, l + 1, SKIN), mass([s * .1, .37, -.024], [.045, .1, .045], l + 1, SKIN),
    limb([s * .1, .05, -.03], [s * .108, .035, .13], .036, .03, l + 1, [LEATHER], { k: .025 })];
});
const trunk = dye => [mass([0, 1.29, -.004], [.178, .215, .116], 1, dye, { k: .06 }), mass([0, 1.06, 0], [.156, .17, .112], 0, dye, { k: .08 })];
const portrait = (bare, hooded) => bare ? neck : [...neck, ...head(hooded)];

/** Bodies already sculpted, by dress and fineness. Whoever draws one takes a copy (`troop`, `cast`), so one of each serves every street, room and portrait. */
const BODIES = new Map();
export function person(kind, cell, bare = false) {
  const key = `${kind}/${cell}/${bare}`; if (!BODIES.has(key)) { fingered = bare && cell < FINGERED; const body = sculpted(kind, cell, bare); BODIES.set(key, fingered ? weld(body, hands(Math.max(.0062, cell * .3))) : body); fingered = false; } return BODIES.get(key);
}
/** Shapes of dress: a belted tunic, the narrow Republican toga over it, a woman's long dress and mantle, the driver's laced body. */
function sculpted(kind, cell, bare) {
  if (kind === 'tunica') return weld(sculpt([...portrait(bare), ...trunk(TUNIC), limb([0, 1.04, 0], [0, .42, .005], .146, .235, 0, TUNIC, { k: .05, flat: 1.1, hem: .52, fold: pleat(13, .012, 1) }), ...arms(), ...legs], cell),
    part(new THREE.TorusGeometry(.152, .011, 6, 26), 0, [LEATHER], placed(0, 1.05, 0, Math.PI / 2, 0, 0, 1.1, .985, 1.7)));
  if (kind === 'toga') return sculpt([...portrait(bare), ...trunk(TUNIC), ...arms(), ...legs,
    limb([0, 1.12, 0], [0, .1, .01], .16, .26, 0, CLOAK, { k: .05, flat: 1.08, hem: .24, fold: pleat(9, .014, 1.2) }),
    // The roll of cloth from under the right arm over the left shoulder, and the end thrown behind.
    limb([-.14, 1.08, .05], [.14, 1.44, .035], .078, .062, 1, CLOAK, { k: .05, fold: ripple(.007, [[95, -95]]) }), limb([-.15, 1.04, .02], [.1, .92, .11], .07, .08, 0, CLOAK, { k: .06, fold: ripple(.006, [[90, 90]]) }),
    limb([.14, 1.45, .02], [.05, 1.0, -.12], .068, .075, 1, CLOAK, { k: .06 }), limb(onArm(1, -.03), onArm(1, .28), .072, .082, 3, CLOAK, { k: .04 }), limb(onArm(1, .28), onArm(1, .46, .01), .08, .07, 4, CLOAK, { k: .04, fold: ripple(.008, [[60, 0, 110]]) })], cell);
  if (kind === 'palla') return sculpt([...portrait(bare, true), ...trunk(TUNIC), ...arms(CLOAK, .42),
    limb([0, 1.1, 0], [0, -.05, .01], .15, .27, 0, TUNIC, { k: .05, flat: 1.06, hem: .04, fold: pleat(15, .013, 1.05) }),
    limb([0, 1.4, -.03], [0, .5, -.03], .165, .245, 1, CLOAK, { k: .04, flat: 1.12, hem: .62, fold: folds(pleat(8, .012, 1.4), cutaway(.05, .9)) }),
    mass([0, 1.68, -.03], [.1, .118, .112], 2, CLOAK, { k: .02, fold: cutaway(.02, 1.1) }), limb([0, 1.6, -.06], [0, 1.42, -.05], .098, .13, 1, CLOAK, { k: .05, fold: cutaway(.01, .9) }), mass([0, 1.7, .02], [.083, .078, .084], 2, HAIR, { k: .012 })], cell);
  if (Object.hasOwn(FOLK, kind)) return FOLK[kind](cell, bare);
  if (kind === 'miles' || kind === 'legionary' || kind === 'bellator') return armed(kind, cell, bare);
  // The driver: thongs wound round the ribs, a leather cap, the reins tied about his waist and a curved knife to cut them.
  return weld(sculpt([...neck, ...head(true), mass([0, 1.695, -.012], [.09, .092, .108], 2, [LEATHER], { k: .008 }), ...trunk(TUNIC), limb([0, 1.02, 0], [0, .5, .005], .148, .235, 0, TUNIC, { k: .06, flat: 1.1, hem: .62, fold: pleat(12, .012, 1) }), ...arms(null), ...legs], cell),
    ...[1.02, 1.07, 1.12, 1.17, 1.22, 1.27, 1.32].map((y, i) => part(new THREE.TorusGeometry(.17 - Math.abs(i - 5) * .004, .013, 5, 20), i < 2 ? 0 : 1, [LEATHER], placed(0, y, 0, Math.PI / 2, 0, 0, 1.06, .72, 1))),
    part(new THREE.TorusGeometry(.05, .008, 4, 10, 2.2), 0, [IRON], placed(-.17, .98, .08, 0, 1.2, 0)));
}
/** A bent shield, modelled facing +z. Polybius 6.23 specifies the two
 * iron-bound ends and the boss, not an all-round gold border. */
function shield(tall, wide, bend, bone, at) {
  const roman = bend>.1, pieces = [], n = bone === 4 ? 40 : 24;
  const add = (g, hue, m = new THREE.Matrix4()) => pieces.push(part(g,bone,hue,at.clone().multiply(m)));
  const face = new THREE.SphereGeometry(1,n,16), p = face.attributes.position;
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i);
    p.setXYZ(i,x*wide,p.getY(i)*tall,p.getZ(i)*.022-x*x*bend);
  }
  face.computeVertexNormals();
  add(face,['#ffffff',2.48]);
  const band = (radius,thick,hue,offset=0,arc=Math.PI*2) => {
    const strip = new THREE.TorusGeometry(radius,thick,5,Math.ceil(n*arc/(Math.PI*2)),arc).rotateZ(offset);
    const v=strip.attributes.position;
    for(let i=0;i<v.count;i++) {
      const x=v.getX(i), y=v.getY(i);
      const z=.022*Math.sqrt(Math.max(0,1-radius*radius)) - x*x*bend;
      v.setXYZ(i,x*wide, y*tall, z+v.getZ(i)*wide);
    }
    strip.computeVertexNormals();add(strip,hue);
  };
  band(1,.022,['#72432a']);
  if(roman) for(const a of [.22,1.22]) band(1,.029,[IRON,-2],a*Math.PI,.56*Math.PI);
  // Two thin lines of paint follow the curved hide rather than hovering
  // in the plane of the grip. Their design and the chosen colours are conjectural.
  band(.895,.013,['#c79c5e']);
  if(bone===4) band(.855,.007,['#673424']);
  for(const s of [-1,1]) add(new THREE.CylinderGeometry(.01,.03,.77*tall,8),['#764626'],placed(0,s*.42*tall,.022,0,0,s<0?Math.PI:0));
  add(new THREE.BoxGeometry(.29,.093,.016),[IRON,-2],placed(0,0,.023));
  add(new THREE.SphereGeometry(.086,16,9),['#827c6e',-2],placed(0,0,.018,0,0,0,1,1.21,.78));
  if(bone===4) {
    add(new THREE.TorusGeometry(.086,.006,5,24),['#4f4d47',-2],placed(0,0,.031,0,0,0,1,1.21,1));
    for(const s of [-1,1]) for(const t of [-1,1]) add(new THREE.SphereGeometry(.0075,7,5),['#d3c5a0',-2],placed(s*.124,t*.026,.031));
  }
  return pieces;
}

/** The blade and sheath share the same axis and suspension point. */
function blade(tilt = 0, length = .52) {
  const at = placed(-.183,1.04,-.055,-.22,0,-tilt*.45);
  const add = (g, hue, y) => part(g,0,hue,at.clone().multiply(placed(0,y,0)));
  return [
    add(new THREE.BoxGeometry(.049,length,.022),[LEATHER],-length/2),
    add(new THREE.CylinderGeometry(.015,.016,.123,8),['#d6c6a2'],.061),
    add(new THREE.SphereGeometry(.024,8,6),['#916438'],.132),
    add(new THREE.BoxGeometry(.073,.024,.033),['#88562f'],0),
    ...[-length+.009,-.055].map(y=>add(new THREE.BoxGeometry(.054,.017,.025),[BRONZE,-2],y))
  ];
}

/** Sword in the same palm as a spear. The old world-space box followed
 * the forearm a second time and hung in the air beside the pirate. */
function drawnSword(bone, at) {
  const add = (g,hue,y) => part(g,bone,hue,at.clone().multiply(placed(0,y,0)));
  const edge = new THREE.CylinderGeometry(.024,.024,.45,4).scale(1,1,.32);
  const point = new THREE.ConeGeometry(.024,.09,4).scale(1,1,.32);
  return [
    add(new THREE.CylinderGeometry(.014,.014,.14,8),[LEATHER],0),
    add(new THREE.SphereGeometry(.023,8,6),['#b07f4f'],-.076),
    add(new THREE.BoxGeometry(.076,.025,.035),['#875e35'],.074),
    add(edge,['#c2bfb1',-2],.308), add(point,['#c2bfb1',-2],.578)
  ];
}

const pole = (bone, x, z, long, head) => [part(new THREE.CylinderGeometry(.013, .015, long, 6), bone, ['#8a6a44'], placed(x, long / 2 + .02, z)), part(new THREE.CylinderGeometry(.006, .008, head, 5), bone, [IRON], placed(x, long + head / 2, z)), part(new THREE.ConeGeometry(.02, .1, 6), bone, [IRON], placed(x, long + head + .04, z, 0, 0, 0, 1, 1, .45))];
/** Polybius 6.23: the hastatus with mail or breastplate, oval scutum, javelin and Spanish sword; and the men he met. */
function armed(kind, cell, bare) {
  const roman = kind !== 'bellator', trouser = ['#ffffff', 1], shirt = roman ? ['#6f7074', 0] : SKIN, at = placed(.17, roman ? .98 : 1.0, .36, 0, .5, 0);
  const links = ripple(.0035, [[0, 260], [0, 0, 0, 40]]);
  const body = roman
    ? [...trunk(TUNIC), limb([0, 1.04, 0], [0, .5, .005], .146, .225, 0, TUNIC, { k: .05, flat: 1.1, hem: .56, fold: pleat(13, .012, 1) }), mass([0, 1.29, -.002], [.187, .222, .127], 1, shirt, { k: .05, fold: links }), limb([0, 1.1, 0], [0, .74, .003], .158, .19, 0, shirt, { k: .05, flat: 1.12, hem: .77, fold: links }), ...arms(), ...legs]
    : [...trunk(SKIN), mass([0, .96, 0], [.16, .13, .118], 0, trouser, { k: .05 }), ...arms(null, 0, SKIN), ...[1, -1].flatMap(s => { const l = s > 0 ? 7 : 9; return [limb([s * .095, .9, 0], [s * .1, .52, .012], .1, .076, l, trouser, { fold: pleat(9, .006, 2) }), limb([s * .1, .5, 0], [s * .1, .1, -.012], .072, .05, l + 1, trouser, { fold: ripple(.006, [[0, 60]]) }), limb([s * .1, .05, -.03], [s * .108, .035, .13], .036, .03, l + 1, [LEATHER], { k: .025 })]; })];
  return weld(sculpt([...portrait(bare, false), ...body], cell), ...equipment(kind, at));
}
function equipment(kind, at, kit = distantKit) {
  const roman = kind !== 'bellator';
  const extra = [part(new THREE.TorusGeometry(.156, .014, 5, 22), 0, [LEATHER], placed(0, 1.04, 0, Math.PI / 2, 0, 0, 1.24, 1.06, 1.6)), ...kit.shield(roman ? .58 : .62, roman ? .36 : .3, roman ? .13 : .03, 1, at), ...kit.pole(1, -.34, .3, roman ? 1.42 : 1.95, roman ? .5 : .12),
    ...blade(0,.62)];
  if (roman) {
    extra.push(...helm(kind === 'miles'), part(new THREE.CylinderGeometry(.047, .038, .34, 10, 1, true, -1.8, 3.6), 8, [BRONZE], placed(.1, .31, .008)));
  } else extra.push(part(new THREE.TorusGeometry(.073, .012, 6, 16, 5.4), 1, ['#d8a93f'], placed(0, 1.485, .012, Math.PI / 2 - .3, 0, -1.2, 1, 1.05, 1)));
  return extra;
}
const skirt = (from, to, r0, r1, dye, n = 13, hem = to + .08) => limb([0, from, 0], [0, to, .005], r0, r1, 0, dye, { k: .05, flat: 1.1, hem, fold: pleat(n, .012, 1) });
const belt = (dye = [LEATHER]) => part(new THREE.TorusGeometry(.152, .011, 6, 26), 0, dye, placed(0, 1.05, 0, Math.PI / 2, 0, 0, 1.1, .985, 1.7));
const brim = (y, wide, high, dye) => part(new THREE.LatheGeometry([[wide, -.02], [wide * .98, -.012], [.112, .01], [.105, .05], [.085, high], [.04, high + .02], [0, high + .025]].map(p => new THREE.Vector2(...p)), 22), 2, dye, placed(0, y, -.008, -.06));
const disc = (r, bend, bone, at, dye = ['#ffffff', 2.48]) => [part(new THREE.SphereGeometry(1, 22, 12), bone, dye, at.clone().multiply(placed(0, 0, 0, 0, 0, 0, r, r, bend))), part(new THREE.TorusGeometry(r, .012, 5, 36), bone, [BRONZE,-2], at), part(new THREE.SphereGeometry(.055, 12, 8), bone, [IRON,-2], at.clone().multiply(placed(0, 0, bend * .8)))];
const pileus = (y, tall, dye) => part(new THREE.LatheGeometry([[.108, 0], [.106, .03], [.085, tall * .55], [.04, tall * .92], [0, tall]].map(p => new THREE.Vector2(...p)), 16), 2, dye, placed(0, y, -.01, -.08));
const mantle = (low, wide) => limb([0, 1.42, -.035], [0, low, -.04], .16, wide, 1, CLOAK, { k: .04, flat: 1.14, hem: low + .1, fold: folds(pleat(9, .012, 1.4), cutaway(.03, .9)) });
/** Breeches bound at the ankle under a long-sleeved coat. */
const breeches = dye => [1, -1].flatMap(s => { const l = s > 0 ? 7 : 9; return [limb([s * .095, .9, 0], [s * .1, .52, .012], .098, .074, l, dye, { fold: pleat(9, .006, 2) }), limb([s * .1, .5, 0], [s * .1, .12, -.012], .07, .048, l + 1, dye, { fold: pleat(9, .005, 2) }), limb([s * .1, .05, -.03], [s * .108, .035, .13], .038, .032, l + 1, [LEATHER], { k: .025 })]; });
/**
 * The other peoples and callings. The colours of an instance are, in order: its tunic, its cloak or shield, its hair, its skin.
 * What each stands on is set out in PERIOD-AUDIT.md.
 */
const FOLK = {
  // A countryman in a straw hat, his tunic hitched up for work; a man of the road in a hooded cloak.
  rusticus: (cell, bare) => weld(sculpt([...portrait(bare, true), ...trunk(TUNIC), skirt(1.04, .56, .148, .215, TUNIC, 11), ...arms(null), ...legs], cell), belt(['#8a7450']), ...fittings.rusticus()),
  paenula: (cell, bare) => sculpt([...portrait(bare, true), ...trunk(TUNIC), ...arms(CLOAK, .4), ...legs, skirt(1.04, .5, .146, .22, TUNIC), limb([0, 1.42, 0], [0, .62, 0], .2, .3, 1, CLOAK, { k: .05, flat: 1.12, hem: .72, fold: pleat(11, .012, 1.5) }), mass([0, 1.69, -.03], [.103, .125, .118], 2, CLOAK, { k: .02, fold: cutaway(.03, 1.1) }), limb([0, 1.6, -.05], [0, 1.43, -.03], .1, .15, 1, CLOAK, { k: .06 })], cell),
  // The Greek mantle, over one shoulder and close about the body; a woman's girt dress with the hair bound up.
  himation: (cell, bare) => sculpt([...portrait(bare), ...trunk(TUNIC), ...arms(), ...legs, limb([0, 1.16, 0], [0, .16, .01], .165, .215, 0, CLOAK, { k: .05, flat: 1.08, hem: .28, fold: folds(ripple(.006, [[23.8, 34]]), pleat(9, .008, 1.2)) }), limb([-.15, 1.02, .05], [.15, 1.45, .03], .09, .07, 1, CLOAK, { k: .06, fold: ripple(.008, [[88, -88]]) }), limb([.15, 1.46, .01], [.13, .78, -.1], .07, .1, 1, CLOAK, { k: .05, hem: .8 }), limb(onArm(1, 0), onArm(1, .32), .068, .078, 3, CLOAK, { k: .04 })], cell),
  chiton: (cell, bare) => weld(sculpt([...portrait(bare), ...trunk(TUNIC), ...arms(TUNIC, .2), limb([0, 1.1, 0], [0, -.05, .01], .148, .235, 0, TUNIC, { k: .05, flat: 1.06, hem: .04, fold: pleat(19, .014, 1.1) }), limb([0, 1.24, 0], [0, 1.02, .005], .178, .19, 0, TUNIC, { k: .04, flat: 1.06, hem: 1.04, fold: pleat(17, .01, 1.4) }), mass([0, 1.7, -.115], [.05, .05, .05], 2, HAIR, { k: .03 })], cell), ...(bare ? [] : [part(new THREE.TorusGeometry(.105, .008, 5, 20), 2, ['#a33d2a'], placed(0, 1.72, -.02, Math.PI / 2 - .35, 0, 0, .98, 1.12, 1))])),
  // Carthage and her daughters: a long ungirt tunic with sleeves, a close cap, a short beard.
  punicus: (cell, bare) => weld(sculpt([...portrait(bare, true), ...trunk(TUNIC), ...arms(TUNIC, .58), ...legs, limb([0, 1.2, 0], [0, .1, .005], .172, .225, 0, TUNIC, { k: .06, flat: 1.08, hem: .2, fold: pleat(10, .009, 1.1) }), mass([0, 1.585, .055], [.055, .05, .05], 2, HAIR, { k: .02 })], cell), ...fittings.punicus()),
  // Gaul: coat, breeches, a checked cloak pinned at the shoulder, moustache and long hair.
  bracatus: (cell, bare) => weld(sculpt([...portrait(bare), ...trunk(TUNIC), ...arms(TUNIC, .62), skirt(1.04, .64, .15, .205, TUNIC, 9), ...breeches(['#8a7350', 0]), mantle(.62, .23), limb([.12, 1.45, .05], [-.1, 1.36, .1], .06, .07, 1, CLOAK, { k: .04 }), mass([0, 1.62, -.07], [.08, .1, .05], 2, HAIR, { k: .03 }), mass([0, 1.603, .098], [.03, .008, .012], 2, HAIR, { k: .006 })], cell), belt(), part(new THREE.SphereGeometry(.022, 8, 6), 1, [BRONZE], placed(.1, 1.44, .1))),
  // Spain: a short white tunic with a coloured hem, a black cloak.
  sagatus: (cell, bare) => weld(sculpt([...portrait(bare), ...trunk(TUNIC), skirt(1.04, .54, .146, .215, TUNIC), ...arms(), ...legs, mantle(.78, .2)], cell), belt(['#7a2a20']), part(new THREE.TorusGeometry(.193, .011, 5, 26), 0, ['#8e2f24'], placed(0, .64, .003, Math.PI / 2, 0, 0, 1.1, 1, 1.6))),
  // Polybius 6.22-23. The skin is an optional covering for the light infantryman's cap.
  hastatus(cell, bare) { return weld(sculpt([...portrait(bare, false), ...trunk(TUNIC), skirt(1.04, .5, .146, .225, TUNIC), ...arms(), ...legs], cell), belt(), ...fittings.hastatus()); },
  velesCap(cell, bare) {
    return weld(sculpt([...portrait(bare, true), ...trunk(TUNIC), skirt(1.04, .58, .146, .21, TUNIC, 11), ...arms(null), ...legs], cell), belt(), ...fittings.velesCap());
  },
  veles(cell, bare) { return weld(sculpt([...portrait(bare, true), ...trunk(TUNIC), skirt(1.04, .58, .146, .21, TUNIC, 11), ...arms(null), ...legs, mass([0, 1.72, -.01], [.098, .075, .12], 2, ['#6e6252', 0], { k: .02, fold: ripple(.006, [[90], [0, 0, 80]]) }), mass([0, 1.69, .11], [.045, .035, .05], 2, ['#6e6252', 0], { k: .03 }), limb([0, 1.62, -.09], [0, 1.2, -.13], .09, .1, 1, ['#6e6252', 0], { k: .05, flat: .6 }), ...[1, -1].map(s => mass([s * .06, 1.79, -.02], [.018, .035, .014], 2, ['#5a4f42', 0], { k: .01 }))], cell), belt(), ...fittings.veles()); },
  // Those who carry the town on their backs: a jar on the shoulder, a sack across the back, water on the head, a basket on the arm;
  // and an old man with a stick. None of them is marked as free or enslaved: their dress did not tell.
  baiulus: (cell, bare) => weld(sculpt([...portrait(bare), ...trunk(TUNIC), skirt(1.04, .58, .146, .215, TUNIC, 11), ...arms(null), ...legs], cell), belt(['#8a7450']), ...fittings.baiulus()),
  saccarius: (cell, bare) => weld(sculpt([...portrait(bare), ...trunk(TUNIC), skirt(1.04, .6, .146, .21, TUNIC, 11), ...arms(null), ...legs, mass([0, 1.5, -.2], [.3, .17, .17], 1, ['#b9a67e', 0], { k: .02, fold: ripple(.008, [[40, 13]]) })], cell), belt(['#8a7450'])),
  aquaria: (cell, bare) => weld(sculpt([...portrait(bare), ...trunk(TUNIC), ...arms(TUNIC, .2), skirt(1.1, .02, .15, .24, TUNIC, 15, .1)], cell), belt(['#8a7450']), ...fittings.aquaria()),
  corbularia: (cell, bare) => weld(sculpt([...portrait(bare, true), ...trunk(TUNIC), ...arms(TUNIC, .3), skirt(1.1, .02, .15, .24, TUNIC, 15, .1), limb([0, 1.42, -.03], [0, .82, -.03], .165, .215, 1, CLOAK, { k: .04, flat: 1.12, hem: .9, fold: pleat(8, .012, 1.4) }), mass([0, 1.67, -.03], [.098, .112, .11], 2, CLOAK, { k: .02 })], cell), ...fittings.corbularia()),
  senex: (cell, bare) => weld(sculpt([...portrait(bare), ...trunk(TUNIC), ...arms(TUNIC, .3), ...legs, skirt(1.04, .3, .15, .225, TUNIC, 12), mantle(.5, .24)], cell), ...fittings.senex()),
  // Those he met: the Italian allies and enemies in their triple discs, the Iberian with buckler and bent sword, the Libyan spearman, the sea robber.
  italicus(cell, bare) { return weld(sculpt([...portrait(bare, false), ...trunk(TUNIC), skirt(1.04, .66, .148, .2, TUNIC, 10), ...arms(null), ...legs], cell), ...fittings.italicus()); },
  iberus(cell, bare) { return weld(sculpt([...portrait(bare, false), ...trunk(TUNIC), skirt(1.04, .6, .146, .21, TUNIC, 12), ...arms(), ...legs], cell), belt([BRONZE]), ...fittings.iberus()); },
  libycus(cell, bare) { return weld(sculpt([...portrait(bare, false), ...trunk(['#d9cfb6', 0]), skirt(1.04, .6, .15, .21, TUNIC, 10), skirt(1.05, .8, .165, .19, ['#d9cfb6', 0], 15), ...arms(null), ...legs, mass([0, 1.585, .055], [.055, .05, .05], 2, HAIR, { k: .02 })], cell), ...fittings.libycus()); },
  pirata(cell, bare) { return weld(sculpt([...portrait(bare), ...trunk(TUNIC), skirt(1.04, .62, .15, .215, TUNIC, 9), ...arms(null), ...legs, limb([-.13, 1.42, .06], [.12, 1.08, .1], .045, .05, 1, CLOAK, { k: .03 })], cell), ...fittings.pirata()); }
};
// Shared fittings use the same bones, including the loads carried on the head.
const fittings = {
  rusticus: () => [brim(1.735, .235, .1, ['#c9ab68'])],
  punicus: () => [pileus(1.7, .13, ['#ffffff', 2])],
  hastatus: (kit = distantKit) => [...kit.shield(.58, .36, .13, 1, placed(.17, .98, .36, 0, .5, 0)), ...kit.pole(1, -.34, .3, 1.42, .5), ...blade(), part(new THREE.BoxGeometry(.2, .2, .018), 1, [BRONZE,-2], placed(0, 1.32, .125, -.06)), ...[1, -1].map(s => part(new THREE.BoxGeometry(.018, .3, .012), 1, [LEATHER], placed(s * .1, 1.33, .1, -.1, 0, s * .35))), ...helm(true), part(new THREE.CylinderGeometry(.047, .038, .34, 10, 1, true, -1.8, 3.6), 8, [BRONZE], placed(.1, .31, .008))],
  veles: (kit = distantKit) => [...kit.disc(.445, .07, 1, placed(.2, 1.0, .3, 0, .5, 0)), ...blade(), ...kit.pole(1, -.34, .28, 1.02, .19), ...kit.pole(1, -.31, .33, .98, .19)],
  velesCap: (kit = distantKit) => [...fittings.veles(kit), pileus(1.694,.107,['#6a4931'])],
  baiulus: (_, fine) => freightJar(fine),
  aquaria: (_, fine) => waterJar(fine),
  corbularia: (_, fine) => marketBasket(fine),
  senex: () => [part(new THREE.CylinderGeometry(.013,.017,1.04,8),0,['#7a5c3a'],placed(-.261,.56,.349,.088)),
    part(new THREE.SphereGeometry(.021,8,5),0,['#805a34'],placed(-.261,1.073,.394))],
  italicus: (kit = distantKit) => [part(new THREE.TorusGeometry(.158, .03, 5, 22), 0, [BRONZE], placed(0, 1.05, 0, Math.PI / 2, 0, 0, 1.2, 1.03, 1.9)), ...[[-.055, 1.37], [.055, 1.37], [0, 1.27]].map(([x, y]) => part(new THREE.SphereGeometry(.06, 12, 8), 1, [BRONZE], placed(x, y, .115, 0, 0, 0, 1, 1, .35))), ...kit.shield(.62, .33, .07, 1, placed(.17, 1, .36, 0, .5, 0)), ...kit.pole(1, -.34, .3, 1.95, .12), ...helm(true), ...[1, -1].map(s => part(new THREE.CylinderGeometry(.047, .038, .34, 10, 1, true, -1.8, 3.6), s > 0 ? 8 : 10, [BRONZE], placed(s * .1, .31, .008)))],
  iberus: (kit = distantKit) => [...kit.disc(.3, .09, 1, placed(.24, 1.05, .32, 0, .5, 0)), ...blade(.28), ...kit.pole(1, -.34, .3, 1.5, .4), pileus(1.69, .12, ['#6a5238']), part(new THREE.TorusGeometry(.16, .009, 5, 18, 3.1), 2, ['#3a2a1c'], placed(0, 1.7, -.02, 0, Math.PI / 2, 0, .9, .85, 1))],
  libycus: (kit = distantKit) => [part(new THREE.TorusGeometry(.158, .014, 5, 22), 0, ['#8e2f24'], placed(0, 1.08, 0, Math.PI / 2, 0, 0, 1.24, 1.08, 1.8)), ...kit.disc(.46, .1, 1, placed(.18, 1.02, .34, 0, .5, 0)), ...kit.pole(1, -.34, .3, 2.1, .16), ...blade(), pileus(1.68, .21, [BRONZE])],
  pirata: (kit = distantKit) => [part(new THREE.TorusGeometry(.105, .02, 6, 20), 2, ['#ffffff', 2], placed(0, 1.72, -.015, Math.PI / 2 - .12, 0, 0, .95, 1.1, 1.2)), part(new THREE.TorusGeometry(.158, .026, 5, 22), 0, ['#ffffff', 2], placed(0, 1.06, 0, Math.PI / 2, 0, 0, 1.2, 1.03, 1.6)), ...kit.disc(.27, .05, 1, placed(.24, 1.05, .32, 0, .5, 0), ['#7a5a3a']), ...kit.sword()],
};
const swordAt = () => placed(-.159,1.143,.39,.35,0,.37);
const distantKit = {shield, disc, pole, sword: () => drawnSword(1,swordAt())};
// Make grips in the guard pose, then take them back to rest space on
// the forearms. They stay in the hands through marching and striking.
function heldKit() {
  const rig=bodyRig();
  rig.write(ARMED,new Float32Array(11*12),0);
  const left=rig.at[4].clone().invert(), right=rig.at[6].clone().invert();
  const grip=depth=>left.clone().multiply(placed(.187,1.04,.388+depth,0,.24));
  function handle(depth){
    return part(new THREE.BoxGeometry(.028,.11,depth+.022),4,[LEATHER],
      left.clone().multiply(placed(.187,1.04,.388+depth/2)));
  }
  return {
    shield(tall,wide,bend){
      return [...shield(tall,wide,bend,4,grip(.072)),handle(.072)];
    },
    disc(r,bend,bone,at,dye){
      return [...disc(r,bend,4,grip(bend+.046),dye),handle(bend+.046)];
    },
    sword(){ return drawnSword(6,right.clone().multiply(swordAt())); },
    pole(bone,x,z,long,head){
      const offset=x>-.32?.021:0;
      // The short throwing spears have to be held by the wood too.
      const at = long<1.2 ? right.clone().multiply(placed(0,.44+3*offset,0)) : right;
      return pole(6,-.161+offset,.39+offset,long,head).map(g=>g.applyMatrix4(at));
    }
  };
}
let held;
export function streetFittings(kind, fine) {
  held??=heldKit();
  if (['miles','legionary','bellator'].includes(kind))return equipment(kind,null,held);
  return fittings[kind]?.(held, fine) ?? [];
}
/** A bronze helmet of Montefortino shape with a rear flange. The three
 * dark feathers of Polybius 6.23 have slightly different lengths, each
 * with a curved rachis and tapering vanes. Leave the later knob bare. */
function helm(feathers) {
  const bowl = new THREE.LatheGeometry([[.128,0],[.13,.008],[.112,.014],[.108,.05],[.096,.10],[.068,.142],[.03,.165],[.022,.185],[.012,.20],[0,.202]].map(p=>new THREE.Vector2(...p)),24);
  const b=bowl.attributes.position;
  for(let i=0;i<b.count;i++) if(b.getY(i)<.012 && b.getZ(i)<-.04) b.setXYZ(i,b.getX(i)*1.05,b.getY(i)-.02,b.getZ(i)*1.35);
  bowl.computeVertexNormals();
  const bronze=[BRONZE,-2], edge=['#c8994f',-2];
  const parts=[part(bowl,2,bronze,placed(0,1.688,-.002))];
  for(const y of [1.711,1.719]) parts.push(part(new THREE.TorusGeometry(.11,.0028,5,24),2,edge,placed(0,y,-.002,Math.PI/2)));
  for(const s of [-1,1]) {
    parts.push(part(new THREE.SphereGeometry(1,10,7),2,bronze,placed(s*.083,1.622,.037,0,0,s*.1,.012,.074,.038)),
      part(new THREE.CylinderGeometry(.007,.007,.054,7),2,edge,placed(s*.094,1.686,.036,Math.PI/2)),
      part(new THREE.SphereGeometry(.007,7,5),2,edge,placed(s*.092,1.608,.056)));
  }
  if(feathers) for(const s of [-1,0,1]) {
    const at=placed(s*.009,1.875,-.002,-.15,s*.46,-s*.19), long=s?.39:.42;
    const vane=new THREE.SphereGeometry(1,8,18), p=vane.attributes.position;
    for(let i=0;i<p.count;i++) {
      const t=(p.getY(i)+1)*.5, serration=i%27<9 ? .84 : 1;
      p.setXYZ(i,p.getX(i)*(.009+.022*t)*serration,t*long+.007*Math.abs(p.getX(i)),p.getZ(i)*.006-.028*t*t);
    }
    vane.computeVertexNormals();
    parts.push(part(vane,2,[s?CREST:'#272222'],at),
      part(new THREE.CylinderGeometry(.001,.003,long,5),2,[s?'#9c6876':'#645543'],at.clone().multiply(placed(0,long/2,-.006,-.07))));
  }
  return parts;
}
export const HAIR_COLOURS = ['#2a1c14', '#1c1512', '#3d281a', '#5a3c24', '#8d8378', '#4a3020'];

const still = (p, k = 1) => ({ move: [.012 * wave(p) * k, .004 * wave(p, .2) * k, 0], 0: [0, .05 * wave(p) * k, 0], 1: [.02 * wave(p, .3) * k, .04 * wave(p, .1) * k, 0], 2: [0, .16 * wave(p, .35) * k, 0], 3: [-.12, 0, .06], 4: [-.32, 0, 0], 5: [-.05, 0, -.06], 6: [-.22, 0, 0] });
const ARMED = { 3: [-.42, 0, -.02], 4: [-.6, .1, 0], 5: [-.28, 0, .1], 6: [-1.12, -.1, 0] };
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
  // Under a load the step is short and the back gives: a jar held on the shoulder, a sack held at the neck, water balanced, a stick.
  bear: p => ({ ...CLIPS.walk(p), 0: [0, 0, .05], 1: [.08, .03 * wave(p), .07], 2: [0, .1, -.08], 5: [-2.35, 0, -.32], 6: [-1.15, 0, 0] }),
  stoop: p => ({ ...CLIPS.walk(p), move: [0, -.05 + .02 * Math.abs(wave(p)), 0], 1: [.42, .03 * wave(p), 0], 2: [-.3, 0, 0], 3: [-2.05, 0, .55], 4: [-2.35, 0, 0], 5: [-2.05, 0, -.55], 6: [-2.35, 0, 0] }),
  balance: p => ({ ...CLIPS.walk(p), 1: [-.02, .02 * wave(p), 0], 2: [0, 0, 0], 3: [.18 * wave(p), 0, .1], 4: [-.3, 0, 0], 5: [-.18 * wave(p), 0, -.1], 6: [-.3, 0, 0] }),
  basket: p => ({ ...CLIPS.walk(p), 3: [-.02, 0, .16], 4: [-1.35, 0, 0] }),
  lean: p => ({ ...CLIPS.walk(p), move: [0, -.04, 0], 1: [.26, 0, 0], 2: [-.12, 0, 0], 5: [-.42, 0, -.12], 6: [-.85, 0, 0], 7: [-.26 * wave(p), 0, 0], 8: [.3 * Math.max(0, wave(p, .22)) + .12, 0, 0], 9: [.26 * wave(p), 0, 0], 10: [.3 * Math.max(0, wave(p, .72)) + .12, 0, 0] }),
  drive: p => ({ move: [0, -.13 + .025 * wave(p), .02], 0: [.12, 0, 0], 1: [.34 + .04 * wave(p, .2), 0, 0], 2: [-.38, 0, 0], 3: [-1.05 + .06 * wave(p), .1, 0], 4: [-.55, 0, 0], 5: [-1.1 + .06 * wave(p, .3), -.1, 0], 6: [-.5, 0, 0], 7: [-.75, 0, .1], 8: [.85, 0, 0], 9: [-.35, 0, -.12], 10: [.85, 0, 0] }),
  whip: p => ({ ...CLIPS.drive(p), 5: [-2.5 + 1.1 * wave(p), -.1, -.2], 6: [-.9 + .7 * wave(p, .15), 0, 0] }),
  // Shield before the body, spear upright: standing, on the march and at the lunge.
  guard: p => ({ ...still(p, .7), ...ARMED }),
  march: p => ({ ...CLIPS.walk(p), ...ARMED }),
  strike: p => { const k = Math.max(0, wave(p)); return { move: [0, -.05 * k, .16 * k], 0: [.05, .25 - .5 * k, 0], 1: [.12 + .28 * k, .3 - .55 * k, 0], 2: [-.1 - .2 * k, 0, 0], ...ARMED, 7: [-.55 * k - .12, 0, .06], 8: [.6 * k + .1, 0, 0], 9: [.35 * k + .1, 0, -.06], 10: [.12, 0, 0] }; },
  // At a run, at the throw, on a ladder, and struck down on the ground.
  run: p => ({ move: [0, .05 * Math.abs(wave(p)), .04], 1: [.24, .12 * wave(p), 0], 2: [-.12, 0, 0], 3: [.6 * wave(p) - .3, 0, .06], 4: [-1.2, 0, 0], 5: [-.6 * wave(p) - .3, 0, -.06], 6: [-1.2, 0, 0], 7: [-.95 * wave(p) - .1, 0, 0], 8: [1.15 * Math.max(0, wave(p, .22)) + .15, 0, 0], 9: [.95 * wave(p) - .1, 0, 0], 10: [1.15 * Math.max(0, wave(p, .72)) + .15, 0, 0] }),
  hurl: p => { const k = Math.sin(Math.min(1, p * 1.5) * Math.PI * .5), back = 1 - k; return { move: [0, -.03, -.1 * back + .14 * k], 0: [0, -.6 * back + .35 * k, 0], 1: [-.18 * back + .28 * k, -.3 * back + .2 * k, 0], 2: [0, .5 * back, 0], 3: [-1.1, 0, -.1], 4: [-.5, 0, 0], 5: [-2.7 * back - 1.0 * k, 0, -.25 * back], 6: [-1.35 * back - .1 * k, 0, 0], 7: [-.5 * k, 0, .06], 8: [.3 * k, 0, 0], 9: [.4 * k, 0, -.06], 10: [.15, 0, 0] }; },
  climb: p => ({ move: [0, .04 * Math.abs(wave(p)), 0], 1: [.12, 0, 0], 2: [-.45, 0, 0], 3: [-2.2 + .5 * wave(p), 0, .1], 4: [-.9, 0, 0], 5: [-2.2 - .5 * wave(p), 0, -.1], 6: [-.9, 0, 0], 7: [-.8 - .55 * wave(p), 0, .06], 8: [1.1 + .4 * wave(p), 0, 0], 9: [-.8 + .55 * wave(p), 0, -.06], 10: [1.1 - .4 * wave(p), 0, 0] }),
  fallen: p => ({ 0: [0, .2, .1], 1: [.12, .25, 0], 2: [.3, .6, 0], 3: [.1, 0, .95], 4: [-.35, 0, 0], 5: [.05, 0, -.7], 6: [-.6, 0, 0], 7: [-.5, 0, .2], 8: [.9, 0, 0], 9: [.1, 0, -.25], 10: [.3, 0, 0] }),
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
