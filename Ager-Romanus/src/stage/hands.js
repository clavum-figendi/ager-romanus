// A right hand with its forearm, jointed as a hand is, for the game in which fingers are all there is to see. Metres; the wrist is the origin,
// the fingers point along +z with the palm down, and the elbow lies at −z.
import { limb, mass, sculpt, carve, weld, Rig } from './sculpt.js';

const SKIN = ['#c58f68', 4], NAIL = ['#dcae94', 4], { sin } = Math;
/** For every finger from the first to the little one: where its knuckle sits, how long its three joints are, how thick it is, and how far it leans outward. */
const FINGERS = [[[.0305, .0, .092], [.045, .027, .021], .0106, .1], [[.0105, .0025, .097], [.05, .03, .0225], .0109, .02], [[-.0105, .0015, .0915], [.046, .028, .022], .0103, -.06], [[-.0295, -.0025, .081], [.036, .021, .019], .0089, -.16]];
const THUMB = { at: [.026, -.008, .024], way: [.62, -.18, .76], long: [.043, .034, .027], thick: .0126 }, ELBOW = .255;
const joints = [];
// 0 the forearm and the back of the hand; then three bones for each finger, and three for the thumb.
const BONES = [[0, [0, 0, 0]]];
FINGERS.forEach(([[x, y, z], long], f) => { let at = z; long.forEach((l, k) => { BONES.push([k ? BONES.length - 1 : 0, [x, y, at]]); at += l; }); joints.push(1 + f * 3); });
{ const n = Math.hypot(...THUMB.way), way = THUMB.way.map(v => v / n); let at = THUMB.at; THUMB.long.forEach((l, k) => { BONES.push([k ? BONES.length - 1 : 0, at]); at = at.map((v, i) => v + way[i] * l); }); THUMB.unit = way; }
export const handRig = () => new Rig(BONES);
/** Skin, knuckles, nails, and the cords on the back of the hand. */
export function handShape(cell = .0036) {
  const palm = [
    // The forearm, broad below the elbow and flat at the wrist, with the bone of the little finger's side showing.
    limb([0, 0, .016], [0, 0, -ELBOW], .0202, .0355, 0, SKIN, { k: .01, flat: 1.38 }), mass([-.0245, .0115, -.014], [.0065, .0075, .009], 0, SKIN, { k: .012 }), mass([.014, .008, -.185], [.026, .025, .055], 0, SKIN, { k: .02 }), mass([-.013, -.005, -.18], [.026, .025, .055], 0, SKIN, { k: .02 }),
    // The palm: a wide flat mass, the ball of the thumb, and the heel on the other side.
    mass([.0, .0, .048], [.0425, .0155, .056], 0, SKIN, { k: .018 }), mass([.0015, .0005, .077], [.0425, .0145, .03], 0, SKIN, { k: .012 }), limb([.02, -.01, .012], [.031, -.011, .05], .0155, .0125, 0, SKIN, { k: .016 }), mass([-.024, -.009, .036], [.0155, .0125, .036], 0, SKIN, { k: .014 }), limb([0, 0, .0], [0, 0, .035], .0205, .022, 0, SKIN, { k: .014, flat: 1.5 }),
    ...FINGERS.map(([[x, , z]]) => limb([x * .35, .0125, .012], [x * .95, .0122, z - .012], .0022, .0028, 0, SKIN, { k: .009 })), ...FINGERS.map(([[x, y, z], , r]) => mass([x, y + .0035, z - .002], [r * 1.02, r * .95, r * 1.1], 0, SKIN, { k: .009 }))
  ];
  // Each finger has a skin of its own, or neighbours would grow together.
  const fingers = FINGERS.map(([[x, y, z], long, r], f) => {
    const list = [], creases = []; let at = z; long.forEach((l, k) => { const a = r * [1.06, .95, .88][k], b = r * [.95, .88, .74][k], bone = 1 + f * 3 + k; list.push(limb([x, y, at - (k ? 0 : .012)], [x, y, at + l - (k > 1 ? b * .7 : 0)], a, b, bone, SKIN, { k: .004 }), mass([x, y + r * .14, at], [a * .97, a * .95, a * 1.05], bone, SKIN, { k: .003 })); creases.push(at + l * .03); at += l; });
    list.push(mass([x, y + r * .56, at - r * .98], [r * .6, r * .24, r * .86], 3 + f * 3, NAIL, { k: .0006 })); return carve(sculpt(list, cell * .8, .02), (x, y, z) => creases.reduce((d, at) => d + .0005 * Math.exp(-((z - at) ** 2) / .000003), 0));
  });
  const { at, unit, long, thick } = THUMB; let p = at; long.forEach((l, k) => { const q = p.map((v, i) => v + unit[i] * l), a = thick * [1.12, .98, .9][k], b = thick * [.98, .9, .72][k]; palm.push(limb(p, k > 1 ? p.map((v, i) => v + unit[i] * (l - b * .7)) : q, a, b, 13 + k, SKIN, { k: k ? .004 : .016 })); if (k > 1) palm.push(mass([q[0] - unit[0] * .011 + .004, q[1] + thick * .52, q[2] - unit[2] * .011 - .001], [thick * .58, thick * .28, thick * .74], 15, NAIL, { k: .0008 })); p = q; });
  return weld(sculpt(palm, cell * 1.15, .025), ...fingers);
}
/** How far each finger is stretched, 0 for a fist and 1 for flat: the first finger first, the thumb last. Numbers are shown from the first finger on; the thumb makes five. */
export const showing = n => [1, 2, 3, 4, 5].map(i => +(i <= n));
const between = (a, b, t) => a + (b - a) * t;
/** The pose of a hand with its fingers so far stretched. `life` moves them a little; `tight` closes the fist harder. */
export function handPose(open, life = 0, tight = 1) {
  const pose = {};
  open.slice(0, 4).forEach((t, f) => { const [, , , lean] = FINGERS[f], j = joints[f], sway = .03 * sin(life * 1.7 + f * 1.3); pose[j] = [between(1.5 * tight, .02 + sway, t), between(-lean * .25, lean, t), 0]; pose[j + 1] = [between(1.86 * tight, .06 - sway * .5, t), 0, 0]; pose[j + 2] = [between(1.12 * tight, .05, t), 0, 0]; });
  // The thumb lies across the closed fingers, or stands away from the hand.
  const t = open[4]; pose[13] = [between(.62, -.08, t), between(-.62, .16, t), between(-.5, .1, t)]; pose[14] = [between(.3, .02, t), between(-.72, .02, t), 0]; pose[15] = [between(.12, 0, t), between(-.62, -.04, t), 0]; return pose;
}
/** The length from the elbow to the wrist. */
export const FOREARM = ELBOW;
