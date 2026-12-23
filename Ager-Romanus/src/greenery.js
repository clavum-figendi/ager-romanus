// Trees for wide views: a trunk and a crown of leaves turned to the light, light enough to stand in thousands. One unit high.
import * as THREE from 'three';
import { noise } from './scene-model.js';

const bark = new THREE.Color('#6b563d');
/** Crowns are masses [x, y, z, rx, ry, rz]; `leaf` is the length of a leaf spray. */
function tree(masses, { stem = .3, thick = .035, leaves = 40, leaf = .13, seed = 1, forks = true }) {
  const position = [], normal = [], color = [], index = [], v = new THREE.Vector3(), out = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(), tone = new THREE.Color();
  const limb = (a, b, ra, rb) => { const base = position.length / 3, n = 5; for (const [p, r, k] of [[a, ra, .62], [b, rb, 1]]) for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; position.push(p[0] + Math.cos(t) * r, p[1], p[2] + Math.sin(t) * r); normal.push(Math.cos(t), .1, Math.sin(t)); color.push(bark.r * k, bark.g * k, bark.b * k, 0); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; index.push(base + i, base + i + n, base + j, base + j, base + i + n, base + j + n); } };
  limb([0, -.03, 0], [.01, stem, 0], thick, thick * .6); if (forks) for (const [x, y, z] of masses.slice(0, 3)) limb([.01, stem * .92, 0], [x * .8, y * .96, z * .8], thick * .5, thick * .22);
  const total = masses.reduce((n, m) => n + m[3] * m[4], 0); let k = seed * 97;
  for (const [cx, cy, cz, rx, ry, rz] of masses) for (let i = 0, n = Math.max(6, Math.round(leaves * rx * ry / total)); i < n; i++, k++) {
    const y = 1 - 2 * (i + .5) / n, a = i * 2.399963 + k * .01, r = Math.sqrt(1 - y * y), deep = .72 + .34 * noise(k, 5); out.set(Math.cos(a) * r, y, Math.sin(a) * r);
    side.set(noise(k, 1) - .5, noise(k, 2) * .6 - .3, noise(k, 3) - .5).cross(out).normalize(); up.crossVectors(out, side).addScaledVector(out, .5).normalize();
    const l = leaf * (.7 + .6 * noise(k, 7)), w = l * (.62 + .3 * noise(k, 8)), base = position.length / 3, shade = .52 + .48 * Math.max(0, (y + 1) / 2) * (.75 + .25 * noise(k, 9)) + .14 * noise(k, 11);
    for (const [u, t] of [[0, -l], [w, 0], [0, l], [-w, 0]]) { v.set(cx + out.x * rx * deep, cy + y * ry * deep, cz + out.z * rz * deep).addScaledVector(side, u).addScaledVector(up, t); position.push(v.x, v.y, v.z); normal.push(out.x, out.y * .8 + .35, out.z); tone.setRGB(shade, shade, shade * (.92 + .1 * noise(k, 4))); color.push(tone.r, tone.g, tone.b, 1); }
    index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const g = new THREE.BufferGeometry(); for (const [name, data, size] of [['position', position, 3], ['normal', normal, 3], ['color', color, 4]]) g.setAttribute(name, new THREE.Float32BufferAttribute(data, size)); g.setIndex(index); return g;
}
/** A clump of reeds: blades bending out from one root. */
function reeds(n) {
  const position = [], normal = [], color = [], index = [];
  for (let i = 0; i < n; i++) { const a = i * 2.4, r = .1 + .3 * noise(i, 61), x = Math.cos(a) * r, z = Math.sin(a) * r, tall = .6 + .5 * noise(i, 62), b = position.length / 3; for (const [u, y, k] of [[-.05, 0, .5], [.05, 0, .5], [0, tall, 1.15]]) { position.push(x * (1 + y) - Math.sin(a) * u, y, z * (1 + y) + Math.cos(a) * u); normal.push(Math.cos(a) * .3, 1, Math.sin(a) * .3); color.push(k, k, k, 1); } index.push(b, b + 1, b + 2); }
  const g = new THREE.BufferGeometry(); for (const [name, data, size] of [['position', position, 3], ['normal', normal, 3], ['color', color, 4]]) g.setAttribute(name, new THREE.Float32BufferAttribute(data, size)); g.setIndex(index); return g;
}
const around = (n, r, y, size, flat = 1, seed = 0) => Array.from({ length: n }, (_, i) => { const a = i * 2.4 + seed; return [Math.cos(a) * r, y + (noise(i, seed + 3) - .5) * .12, Math.sin(a) * r, size * (.85 + .3 * noise(i, seed)), size * flat * (.85 + .3 * noise(i, seed + 1)), size * (.85 + .3 * noise(i, seed + 2))]; });
/** Colours of leaf by season: spring, summer, autumn, winter. Evergreens keep theirs. */
export const FOLIAGE = Object.freeze({ oak: ['#7f9a45', '#6b8038', '#a8793a', '#7d7a55'], beech: ['#93ad52', '#7a9340', '#b9853a', '#8a8060'], pine: ['#57743b', '#536d38', '#516a39', '#4c6439'], cypress: ['#3d5a37', '#3c5636', '#3b5335', '#384e34'], olive: ['#93a077', '#8e9a72', '#8d9670', '#868f6c'], poplar: ['#9ab458', '#839b46', '#c09a44', '#8f8a68'], palm: ['#7f9a48', '#7a9344', '#7a9044', '#748a44'], fir: ['#41603f', '#3e5b3c', '#3c573a', '#3a5239'], vine: ['#9ab54e', '#7f9a3c', '#a8652f', '#8a7550'], reed: ['#9aa35c', '#a39a55', '#b39a5c', '#a8965f'], bush: ['#8a9f55', '#7e8d4b', '#8f8750', '#7d8055'] });
/** `fine` for trees seen from a roof, a plain few leaves for a far view, or a number of times the leaves for those one stands under. */
export function treeShapes(fine = true) {
  const k = typeof fine === 'number' ? fine : fine ? 1.75 : .6;
  return {
    oak: tree([[0, .72, 0, .3, .25, .3], ...around(5, .25, .58, .21, .82)], { leaves: 64 * k, leaf: .125 / Math.sqrt(k), stem: .4 }), beech: tree([[0, .76, 0, .23, .24, .23], ...around(4, .17, .56, .19, 1.1, 2)], { leaves: 56 * k, leaf: .115 / Math.sqrt(k), stem: .42 }),
    pine: tree([[0, .88, 0, .33, .1, .33], ...around(5, .27, .83, .2, .42, 1)], { leaves: 54 * k, leaf: .11 / Math.sqrt(k), stem: .74, thick: .032 }), cypress: tree([[0, .36, 0, .1, .28, .1], [0, .62, 0, .085, .28, .085], [0, .84, 0, .05, .18, .05]], { leaves: 46 * k, leaf: .085 / Math.sqrt(k), stem: .12, forks: false }),
    olive: tree(around(5, .25, .66, .25, .72, 4), { leaves: 50 * k, leaf: .12 / Math.sqrt(k), stem: .36, thick: .07 }), poplar: tree([[0, .4, 0, .11, .24, .11], [0, .66, 0, .12, .25, .12], [0, .86, 0, .07, .14, .07]], { leaves: 46 * k, leaf: .09 / Math.sqrt(k), stem: .2, forks: false }),
    fir: tree([[0, .3, 0, .24, .12, .24], [0, .5, 0, .19, .12, .19], [0, .68, 0, .13, .12, .13], [0, .86, 0, .07, .13, .07]], { leaves: 56 * k, leaf: .1 / Math.sqrt(k), stem: .2, forks: false }), palm: tree(around(7, .2, .9, .16, .3, 5), { leaves: 40 * k, leaf: .15 / Math.sqrt(k), stem: .84, thick: .03, forks: false }),
    reed: reeds(fine ? 9 : 5), bush: tree([[0, .4, 0, .5, .42, .5]], { leaves: 22 * k, leaf: .3 / Math.sqrt(k), stem: .1, thick: .05, forks: false }), vine: tree([[0, .72, 0, .34, .2, .16], [.1, .5, .02, .26, .2, .14]], { leaves: 18 * k, leaf: .2 / Math.sqrt(k), stem: .6, thick: .025, forks: false })
  };
}
/** Leaves take the colour of their instance and are lit by the side of the crown they grow on; bark keeps its own. */
export function leafMaterial() {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <color_vertex>', 'vColor=vec4(color.rgb,1.);\n#ifdef USE_INSTANCING_COLOR\n vColor.rgb*=mix(vec3(1.),instanceColor.rgb,color.a);\n#endif');
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal),nonPerturbedNormal=normal;').replace('#include <color_fragment>', 'diffuseColor.rgb*=vColor.rgb;');
  };
  return material;
}
