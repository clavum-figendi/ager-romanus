// The larger and smaller things that stand in a landscape besides houses: temples, halls, circuits, wagons, ships and tents,
// made with the same tools as the houses (domus.js). Metres, facing +z; ships lie along z with their bows to +z.
import * as THREE from 'three';
import { Builder } from './domus.js';

const UP = new THREE.Vector3(0, 1, 0);
function temple(b, { columns = 4, wall = 'cream', roof = 'tile' } = {}) {
  const W = 7.4, D = 8.8, deck = 1.5, h = 5; for (let i = 0; i < 3; i++) b.box(0, i * .5, -.1 - i * .02, W + .5 - i * .14, .5, D + .4 - i * .14, 'stone', 'tufa');
  for (let i = 0; i < 6; i++) b.box(0, 0, D / 2 + 1.5 - i * .26, 3.6, .25 * (i + 1), .28, 'hewn', 'tufa');
  b.block(0, deck, -1.7, 5.6, 5.2, h, { front: { gaps: [[2, .02, 1.6, 3.5, 'door']] } }, { paint: wall, dado: 'red', foot: 1.1 });
  const step = (W - 1.1) / (columns - 1); for (let i = 0; i < columns; i++) for (const z of [D / 2 - .5, D / 2 - 2.5]) if (z > D / 2 - 1 || i === 0 || i === columns - 1) b.column(-(W - 1.1) / 2 + i * step, deck, z, .32, h);
  b.box(0, deck + h, -.1, W + .1, .34, D, 'wood', 'oak'); b.box(0, deck + h + .34, -.1, W + .2, .42, D + .1, 'plaster', 'red'); if (b.fine) for (let i = 0; i < 15; i++) b.turned(-W / 2 + .3 + i * .49, deck + h + .42, D / 2 - .04, [[.0, 0], [.17, .08], [.2, .2], [.06, .3]], 'plaster', 'ochre', 8);
  const e = deck + h + .8, rise = 1.75, f = D / 2; for (const z of [f - .15, -f - .02]) b.face([[-W / 2, e, z], [W / 2, e, z], [0, e + rise, z]].map(p => new THREE.Vector3(...p))[z > 0 ? 'slice' : 'reverse'](), 'plaster', 'red');
  b.within(0, e, -.1, Math.PI / 2, w => { const l = -D / 2 - .55, r = D / 2 + .55, k = rise / (W / 2), out = .75, y = -k * out; w.tiles([l, y, W / 2 + out], [r, y, W / 2 + out], [r, rise, 0], [l, rise, 0], roof); w.tiles([r, y, -W / 2 - out], [l, y, -W / 2 - out], [l, rise, 0], [r, rise, 0], roof); w.ridge([l, rise + .03, 0], [r, rise + .03, 0]); });
  for (const [x, y] of [[0, e + rise + .1], [-W / 2 - .5, e - .2], [W / 2 + .5, e - .2]]) b.turned(x, y, f + .35, [[.16, 0], [.2, .15], [.1, .35], [.14, .55], [0, .8]], 'clay', 'clay', 8);
  b.box(2.9, 0, f + 1.7, 1, 1.1, .8, 'hewn', 'tufa'); b.box(2.9, 1.1, f + 1.7, 1.15, .1, .95, 'marble', 'white');
}
/** A basilica or a market: a long roofed hall behind a colonnade. */
function hall(b, { paint = 'white' } = {}) {
  const W = 9, D = 5; b.box(0, 0, 0, W + .6, .4, 8.4, 'stone', 'tufa'); b.block(0, .4, -1.2, W, D, 4.6, { front: { gaps: [[1, .02, 1.5, 2.6, 'door'], [3.75, .02, 1.5, 2.6, 'door'], [6.5, .02, 1.5, 2.6, 'door']] }, back: { gaps: [1.4, 4.2, 7].map(x => [x, 2.6, .6, .8, 'window']) } }, { paint, dado: 'red' });
  for (let i = 0; i < 7; i++) b.column(-W / 2 + .3 + i * (W - .6) / 6, .4, 3.6, .2, 3.3); b.box(0, 3.7, 3.6, W + .1, .26, .36, 'wood', 'oak', { grain: 1, under: true }); b.within(0, 4.05, 2.4, 0, w => w.lean(0, 0, 0, W, 2.2, .7, .35, .15));
  for (const x of [-W / 2, W / 2]) b.within(x, 5, -1.2 + (x > 0 ? D / 2 : -D / 2), x > 0 ? Math.PI / 2 : -Math.PI / 2, w => w.wall(D, .01, { paint, dado: null, gable: 1.1 })); b.gabled(0, 5.05, -1.2, W, D, 1.1);
}
/** Ten metres of curtain with its walk and merlons; +x is the outside. */
function curtain(b, { timber = false } = {}) {
  if (timber) { b.box(0, 0, 0, 3, 1.8, 10, 'earth', 'pale'); for (let i = 0; i < 26; i++) b.turned(.9, 1.6, -4.8 + i * .385, [[.19, 0], [.18, 1.9 + (i * 7 % 5) * .06], [0, 2.4]], 'bark', 'white', b.fine ? 7 : 4); return; }
  b.box(0, 0, 0, 2.1, 5.6, 10, 'stone', 'tufa'); b.box(.1, 5.6, 0, 2.5, .22, 10, 'hewn', 'tufa'); b.box(.95, 5.8, 0, .55, .7, 10, 'stone', 'tufa'); for (let i = 0; i < 6; i++) b.box(.95, 6.5, -4.2 + i * 1.68, .55, .75, .95, 'stone', 'tufa');
}
function bastion(b) {
  b.box(0, 0, 0, 5, 8.2, 5, 'stone', 'tufa'); b.box(0, 8.2, 0, 5.5, .3, 5.5, 'hewn', 'tufa'); for (const a of [0, 1, 2, 3]) b.within(0, 8.5, 0, a * Math.PI / 2, w => { w.box(0, 0, 2.45, 5.4, .5, .5, 'stone', 'tufa'); for (let i = 0; i < 4; i++) w.box(-2.2 + i * 1.47, .5, 2.45, .8, .75, .5, 'stone', 'tufa'); w.box(0, -3, 2.52, .35, 1.1, .1, 'plaster', 'dark'); });
}
/** A street gate: two towers and the arch between; the road runs along x. */
function gatehouse(b) {
  for (const s of [-1, 1]) b.within(0, 0, s * 4.4, 0, w => { w.box(0, 0, 0, 4.6, 8.4, 3.6, 'stone', 'tufa'); w.box(0, 8.4, 0, 5, .3, 4, 'hewn', 'tufa'); for (const x of [-2.1, -.7, .7, 2.1]) for (const z of [-1.7, 1.7]) w.box(x, 8.7, z, .8, 1, .5, 'stone', 'tufa'); });
  b.box(0, 4.4, 0, 3, 2.6, 5.4, 'stone', 'tufa', { under: true }); for (let i = 0; i < 3; i++) b.box(1.1, 7, -1.8 + i * 1.8, .5, .9, 1, 'stone', 'tufa'); for (const s of [-1, 1]) b.within(-.4, 0, s * 2.1, s * .9, w => w.box(-1.1, 0, 0, 2.2, 4.2, .16, 'wood', 'oak'));
}
const stack = b => b.turned(0, 0, 0, [[1.3, 0], [1.6, .8], [1.45, 2], [.7, 3.2], [0, 3.8]], 'thatch', 'straw', b.fine ? 14 : 7);
const well = b => { b.turned(0, 0, 0, [[.95, 0], [.95, .85], [.7, .85], [.7, .3]], 'rubble', 'tufa'); for (const x of [-1, 1]) b.box(x, 0, 0, .16, 2.4, .16, 'wood', 'oak'); b.box(0, 2.3, 0, 2.5, .15, .15, 'wood', 'oak', { grain: 1 }); };
const drystone = b => { b.box(0, 0, 0, .9, 1.1, 10, 'rubble', 'tufa'); };
const tent = b => { const q = (...p) => b.quad(...p, 'linen', 'cream'); q([-1.7, 0, -1.8], [-1.7, 0, 1.8], [0, 1.9, 1.8], [0, 1.9, -1.8]); q([1.7, 0, 1.8], [1.7, 0, -1.8], [0, 1.9, -1.8], [0, 1.9, 1.8]); b.face([[-1.7, 0, 1.8], [1.7, 0, 1.8], [0, 1.9, 1.8]].map(p => new THREE.Vector3(...p)), 'linen', 'tufa'); b.box(0, 0, 1.84, .5, 1.2, .04, 'linen', 'soot'); b.post(0, 0, 1.86, .05, 2.1); };
/** An arched bridge carrying a road along x over a stream along z. */
function bridge(b) {
  const n = b.fine ? 12 : 6; for (const s of [-1, 1]) { const z = s * 1.9; for (let i = 0; i < n; i++) { const a = Math.PI * i / n, c = Math.PI * (i + 1) / n, p = t => [-Math.cos(t) * 3, Math.sin(t) * 2.6]; const [x0, y0] = p(a), [x1, y1] = p(c), pts = [[x0, y0, z], [x1, y1, z], [x1, 3.4, z], [x0, 3.4, z]]; b.quad(...(s > 0 ? pts : pts.reverse()), 'stone', 'tufa'); } for (const e of [-1, 1]) { const pts = [[e * 3, 0, z], [e * 8, 0, z], [e * 8, 2.2, z], [e * 3, 3.4, z]]; b.quad(...(s * e > 0 ? pts : pts.reverse()), 'stone', 'tufa'); } }
  b.quad([-8, 2.2, 1.9], [-3, 3.4, 1.9], [-3, 3.4, -1.9], [-8, 2.2, -1.9], 'basalt', 'pale'); b.quad([-3, 3.4, 1.9], [3, 3.4, 1.9], [3, 3.4, -1.9], [-3, 3.4, -1.9], 'basalt', 'pale'); b.quad([3, 3.4, 1.9], [8, 2.2, 1.9], [8, 2.2, -1.9], [3, 3.4, -1.9], 'basalt', 'pale'); for (const s of [-1, 1]) b.box(0, 3.4, s * 1.75, 6, .6, .3, 'hewn', 'tufa');
}

/** Planks laid from keel to rail through a run of frames: [z, half beam at the rail, rail height, keel height, fullness]. */
function hull(b, frames, stuff, bands) {
  const strakes = b.fine ? 9 : 4, at = ([z, beam, rail, keel, full], t, s) => { const a = t * Math.PI / 2; return new THREE.Vector3(s * beam * Math.pow(Math.sin(a), full), keel + (rail - keel) * (1 - Math.cos(a)) * .55 + (rail - keel) * .45 * t, z); };
  for (let i = 0; i < frames.length - 1; i++) for (let j = 0; j < strakes; j++) for (const s of [-1, 1]) {
    const pts = [at(frames[i], j / strakes, s), at(frames[i + 1], j / strakes, s), at(frames[i + 1], (j + 1) / strakes, s), at(frames[i], (j + 1) / strakes, s)];
    b.face(s < 0 ? pts : pts.reverse(), 'wood', bands((j + .5) / strakes), { grain: 1 });
  }
}
const spar = (b, a, c, r, paint = 'oak') => { const from = new THREE.Vector3(...a), way = new THREE.Vector3(...c).sub(from), q = new THREE.Quaternion().setFromUnitVectors(UP, way.clone().normalize()), side = b.fine ? 7 : 4, ring = k => Array.from({ length: side }, (_, i) => { const t = i / side * Math.PI * 2; return new THREE.Vector3(Math.cos(t) * r, k * way.length(), Math.sin(t) * r).applyQuaternion(q).add(from); }), lo = ring(0), hi = ring(1); for (let i = 0; i < side; i++) { const j = (i + 1) % side; b.face([lo[j], lo[i], hi[i], hi[j]], 'wood', paint); } };
/** A square sail filled by a wind from astern, sewn of cloths and hung from its yard. */
function sail(b, z, foot, head, wide, belly, paint, stripe) {
  const n = b.fine ? 10 : 4, m = b.fine ? 8 : 3, p = (u, v) => new THREE.Vector3((u - .5) * wide * (1 - .08 * v), foot + (head - foot) * v - .3 * Math.sin(Math.PI * u) * (1 - v), z + belly * Math.sin(Math.PI * Math.min(1, u * 1)) * Math.sin(Math.PI * (.12 + .82 * v)));
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const c = [p(i / n, j / m), p((i + 1) / n, j / m), p((i + 1) / n, (j + 1) / m), p(i / n, (j + 1) / m)], tone = stripe && j === Math.floor(m * .55) ? stripe : paint; b.face(c, 'linen', tone); b.face([...c].reverse(), 'linen', tone); }
}
/** The round merchantman (corbita): deep hull, swan's neck over the stern, square mainsail and a small foresail. */
function merchantman(b, { furled = false } = {}) {
  hull(b, [[-10.5, .5, 5.4, 3.6, 1], [-9, 2.1, 4.4, 1.9, .8], [-6, 3.1, 3.4, .5, .55], [-2, 3.5, 2.9, 0, .45], [2.5, 3.5, 2.9, 0, .45], [6, 2.9, 3.3, .4, .6], [8.6, 1.7, 4, 1.5, .85], [10.2, .25, 5, 3.2, 1]], 'wood', t => t > .88 ? 'red' : t > .78 ? 'cream' : t < .42 ? '#7d6b57' : 'pale');
  b.quad([-3.2, 2.5, 6], [3.2, 2.5, 6], [3.3, 2.5, -6.6], [-3.3, 2.5, -6.6], 'wood', 'pale'); b.box(0, 2.5, -6.4, 4, 1.7, 2.8, 'wood', 'oak'); b.box(0, 4.2, -6.4, 4.5, .16, 3.2, 'wood', 'deep'); for (const s of [-1, 1]) { b.box(s * 3.35, 2.9, .3, .16, .7, 11, 'wood', 'oak', { grain: 1 }); spar(b, [s * 3.6, 4.4, -7.6], [s * 3.9, .2, -8.8], .13); b.box(s * 3.9, -.6, -8.9, .12, 1.8, .7, 'wood', 'deep'); }
  let q = [0, 5.2, -10.5]; for (let i = 1; i <= 7; i++) { const a = i / 7 * 2.6, p = [0, 5.2 + Math.sin(a) * 2.1, -11.1 + Math.cos(a) * -.5 + i * .16]; spar(b, q, p, .2 - i * .018, 'bronze'); q = p; }
  spar(b, [0, 0, 1], [0, 14.6, 1], .24); spar(b, [-6.2, 13, 1.35], [6.2, 13, 1.35], .15); if (furled) for (let i = 0; i < 8; i++) b.turned(-5 + i * 1.45, 12.2, 1.4, [[.2, 0], [.4, .3], [.36, .7]], 'linen', 'cream', 8); else { sail(b, 1.5, 4.4, 12.9, 11.6, 2, 'cream', 'rose'); for (const s of [-1, 1]) { spar(b, [s * 5.4, 4.4, 1.5], [s * 3.1, 3, -5], .035, 'straw'); } }
  for (const s of [-1, 1]) for (const z of [-3, 0, 4]) spar(b, [s * 3.3, 3, z], [0, 14, 1], .035, 'straw'); spar(b, [0, 14.2, 1], [0, 4.9, 9.8], .035, 'straw'); spar(b, [0, 14.2, 1], [0, 5.6, -9.8], .035, 'straw'); spar(b, [0, 3.4, 7.6], [0, 8.2, 11.4], .13); spar(b, [-1.8, 7.7, 11.2], [1.8, 7.7, 11.2], .07); sail(b, 11.3, 5, 7.6, 3.4, .7, 'cream');
  for (let i = 0; i < (b.fine ? 14 : 5); i++) b.jar(-2.2 + (i % 5) * 1.1, 2.5, 2.6 + Math.floor(i / 5) * .9, 1.15); if (b.fine) for (let i = 0; i < 4; i++) b.box(-1.6 + i * 1.1, 2.5, -2.6, .9, .8, .9, 'linen', 'straw');
}
/** A light galley: low, long, with a ram, one bank of oars out and a mast that can be struck. */
function galley(b) {
  hull(b, [[-13, .3, 3.8, 2.6, 1], [-11, 1.2, 2.6, 1, .8], [-6, 1.9, 1.9, .1, .5], [0, 2, 1.8, 0, .45], [6, 1.9, 1.9, 0, .5], [11, 1, 2.3, .2, .8], [13, .22, 3.1, .3, 1]], 'wood', t => t > .8 ? 'red' : t < .4 ? '#7d6b57' : 'pale');
  b.quad([-1.8, 1.4, 9], [1.8, 1.4, 9], [1.8, 1.4, -10], [-1.8, 1.4, -10], 'wood', 'pale'); spar(b, [0, .5, 12.4], [0, .35, 15.2], .28, 'bronze'); for (const s of [-1, 1]) { b.turned(s * .62, 1.7, 11.9, [[0, 0], [.22, .02], [.22, .1], [0, .12]], 'marble', 'white', 8); for (let i = 0; i < 13; i++) { const z = -8 + i * 1.3; spar(b, [s * 1.5, 2, z], [s * 6, -.15, z - .6], .06, 'pale'); if (b.fine) b.turned(s * 1.95, 1.9, z + .5, [[0, 0], [.42, .02], [.36, .1], [0, .16]], 'wood', i % 2 ? 'red' : 'ochre', 9); } }
  spar(b, [0, 0, 1.5], [0, 9.6, 1.5], .16); spar(b, [-4.2, 8.6, 1.7], [4.2, 8.6, 1.7], .1); sail(b, 1.8, 3.2, 8.5, 7.8, 1.3, 'mud', 'soot'); let q = [0, 3.6, -13]; for (let i = 1; i <= 6; i++) { const p = [0, 3.6 + Math.sin(i * .38) * 2.2, -13.3 + i * .3]; spar(b, q, p, .15 - i * .015); q = p; }
}
/** A two-wheeled wagon with its load, its pole reaching to where the oxen stand. */
function wagon(b) {
  b.box(0, .85, 0, 1.5, .1, 2.9, 'wood', 'oak'); for (const s of [-1, 1]) { b.box(s * .76, .95, 0, .07, .55, 2.9, 'wood', 'oak', { grain: 1 }); b.within(s * .98, .72, 0, Math.PI / 2, w => { const n = b.fine ? 18 : 8; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = (i + 1) / n * Math.PI * 2; for (const [r0, r1] of [[.58, .72]]) for (const f of [-1, 1]) { const pts = [[r0, a], [r1, a], [r1, c], [r0, c]].map(([r, t]) => new THREE.Vector3(Math.cos(t) * r, Math.sin(t) * r, f * .07)); w.face(f > 0 ? pts : pts.reverse(), 'wood', 'deep'); } } for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI; spar(w, [Math.cos(a) * .6, Math.sin(a) * .6, 0], [-Math.cos(a) * .6, -Math.sin(a) * .6, 0], .04); } w.turned(0, -.13, 0, [[.0, 0], [.13, 0], [.13, .26], [0, .26]], 'wood', 'deep', 8); }); }
  spar(b, [0, .8, 1.4], [0, 1.15, 4.6], .06); spar(b, [-.95, 1.35, 4.4], [.95, 1.35, 4.4], .06); for (let i = 0; i < 7; i++) b.turned(-.42 + (i % 2) * .84 + (i > 5 ? -.4 : 0), .95 + (i > 5 ? .45 : 0), -1 + Math.floor(i / 2) * .72, [[.24, 0], [.36, .2], [.34, .45], [.12, .62], [.12, .7]], 'linen', i % 3 ? 'cream' : 'straw', b.fine ? 10 : 5);
}
const DESIGNS = { temple, hall, curtain, bastion, gatehouse, stack, well, drystone, tent, bridge, merchantman, galley, wagon };
/** The finished shape of a work, with its plain twin in `userData.plain`. */
export function workShape(name, style = {}) {
  const [fine, plain] = [true, false].map(detail => { const b = new Builder(detail); DESIGNS[name](b, style); return b.geometry(); });
  fine.userData.plain = plain; return fine;
}
