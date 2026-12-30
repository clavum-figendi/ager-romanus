// What is put on for a feast: a wreath, ivy, the felt cap of the Saturnalia, a piper's mask; and on the beasts a collar of flowers, with loaves
// on the asses of the mills. Each is tied to the bone of the head or the neck, and drawn with the body's own pose.
import * as THREE from 'three';
import { part, placed, weld } from './sculpt.js';

const HEAD = 2, NECK = 1, LEAF = ['#4f6e34', '#64843f', '#7f9a55'], FLOWER = ['#b9485a', '#efe6cf', '#7c5296', '#d39a35'];
/** `n` leaves round an oval of rx by rz about a point, leaning outwards; every third with a flower or a berry between. */
const ring = (n, [cx, cy, cz], rx, rz, tilt, leaf, bone, hues, petal) => Array.from({ length: n }, (_, i) => {
  const a = i / n * Math.PI * 2, x = Math.sin(a) * rx, z = Math.cos(a) * rz, y = Math.sin(tilt) * z, at = placed(cx + x, cy + y + (i % 2) * leaf * .35, cz + z * Math.cos(tilt), .35, a, i % 2 ? .9 : -.9, 1, 1, .45);
  const green = part(new THREE.ConeGeometry(leaf * .42, leaf * 1.9, 4), bone, [hues[i % hues.length]], at); if (i % 3) return green;
  return weld(green, part(new THREE.IcosahedronGeometry(leaf * .36, 0), bone, [petal[Math.floor(i / 3) % petal.length]], placed(cx + x * 1.06, cy + y, cz + z * 1.06 * Math.cos(tilt))));
});
const FESTIVE = {
  wreath: () => weld(...ring(20, [0, 1.732, -.012], .094, .108, -.12, .034, HEAD, LEAF, FLOWER)),
  ivy: () => weld(...ring(22, [0, 1.735, -.012], .096, .11, -.12, .036, HEAD, ['#3f5c30', '#4c6c38'], ['#2c2438'])),
  // The cap of the freed: undyed felt, higher than wide.
  cap: () => part(new THREE.LatheGeometry([[.103, 0], [.107, .012], [.1, .05], [.078, .105], [.045, .145], [.014, .165], [0, .167]].map(p => new THREE.Vector2(...p)), 18), HEAD, ['#b99a72'], placed(0, 1.705, -.012, -.1, 0, 0, 1, 1, 1.1)),
  mask: () => weld(part(new THREE.SphereGeometry(.1, 14, 10, 0, Math.PI * 2, 0, Math.PI * .5), HEAD, ['#e6d6b8'], placed(0, 1.655, .045, Math.PI / 2, 0, 0, .95, .75, 1.22)), part(new THREE.SphereGeometry(.03, 8, 6), HEAD, ['#2a1410'], placed(0, 1.603, .115, 0, 0, 0, 1, .8, .4)), ...[1, -1].map(s => part(new THREE.SphereGeometry(.014, 6, 5), HEAD, ['#2a1410'], placed(s * .034, 1.676, .117, 0, 0, 0, 1, 1, .4)))),
  garland: () => weld(...ring(24, [0, 1.17, .66], .3, .3, 1.05, .085, NECK, LEAF, FLOWER)),
  loaves: () => weld(...ring(20, [0, 1.17, .66], .29, .29, 1.05, .08, NECK, LEAF, ['#6b4a90']), ...[-.2, -.07, .07, .2].map((x, i) => part(new THREE.SphereGeometry(.075, 9, 6), NECK, [i % 2 ? '#c08a45' : '#d29d55'], placed(x, 1 - Math.abs(x) * -.5, .92 - Math.abs(x) * .5, 0, 0, 0, 1, .72, .7))))
};
export const FESTIVE_KINDS = Object.freeze(Object.keys(FESTIVE));
export const festive = kind => FESTIVE[kind]();
/** Tunic and mantle in the colour of a day: white for Ceres, gay for Flora and the pipers, dark for the dead. */
const COLOURS = { white: [['#efe9db', '#e8e0ce', '#f3eee3'], ['#f1ecdf', '#e6decb']], gay: [['#b8452f', '#d2a02f', '#6f8f4a', '#7a4d86', '#3f7f92'], ['#d8b348', '#a8433a', '#4f8a6a', '#8a5a9a']], dark: [['#4d463d', '#3d3a38', '#5a5046'], ['#2f2b28', '#3a332d']] };
export const dyed = (wear, colour, seed) => { const c = COLOURS[colour]; return c ? [c[0][seed % c[0].length], c[1][(seed >> 2) % c[1].length], ...wear.slice(2)] : wear; };
