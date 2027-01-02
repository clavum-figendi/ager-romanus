// The larger and smaller things that stand in a landscape besides houses: temples, halls, circuits, wagons, ships and tents,
// made with the same tools as the houses (domus.js). Metres, facing +z; ships lie along z with their bows to +z.
import * as THREE from 'three';
import { curtain, bastion, gatehouse } from './fort-models.js';
import { Builder, compactGeometry } from './domus.js';

const UP = new THREE.Vector3(0, 1, 0);
// The arrises of Doric flutes meet. On Ionic shafts a narrow fillet
// separates them. The middle ring gives the shaft a slight entasis.
function shaft(b, x, z, deck, h, r, order, wall) {
  if (order === 'tuscan') return b.column(x, deck, z, r, h, wall);
  const R = r * 1.12, doric = order === 'doric', stone = 'hewn';
  const foot = doric ? 0 : .32, shoulder = h - (doric ? .50 : .42);
  const base = R * (doric ? 1 : .95), neck = R * (doric ? .8 : .78);
  const lathe = profile => b.turned(x, deck, z, profile, stone, 'white', b.fine ? 24 : 8);
  if (!doric) lathe([[R * 1.35, 0], [R * 1.35, .1], [R * 1.1, .16], [R * 1.28, .24], [base, foot]]);
  if (b.fine) {
    const count = doric ? 20 : 24;
    const path = doric ? [[0, 1], [.23, .946], [.5, .926], [.77, .946]] :
      [[0, 1], [.12, 1], [.32, .95], [.56, .936], [.8, .95]];
    const points = [];
    for (let i = 0; i < count; i++) for (const [u, depth] of path) {
      const a = (i + u) * Math.PI * 2 / count;
      const point = (y, radius) => new THREE.Vector3(x + Math.sin(a) * radius * depth, deck + y, z + Math.cos(a) * radius * depth);
      points.push([point(foot, base), point(h * .32, base * .984), point(shoulder, neck)]);
    }
    for (let i = 0; i < points.length; i++) {
      const a = points[i], c = points[(i + 1) % points.length];
      for (let j = 0; j < 2; j++) b.face([a[j], c[j], c[j + 1], a[j + 1]], stone, 'white');
    }
  } else lathe([[base, foot], [neck, shoulder]]);
  const y = deck + h;
  if (doric) {
    lathe([[neck, shoulder], [R * .86, h - .44], [R * 1.35, h - .2], [R * 1.35, h - .18]]);
    b.box(x, y - .18, z, R * 2.9, .18, R * 2.9, stone, 'white', { under: true });
    return;
  }
  lathe([[neck, shoulder], [R * .95, h - .34], [R, h - .25], [R * 1.18, h - .1]]);
  b.box(x, y - .1, z, R * 2.8, .1, R * 2.3, 'marble', 'white', { under: true });
  for (const sign of [-1, 1]) {
    const cx = x + sign * R * 1.11, cy = y - .1 - R * .49, turns = b.fine ? 16 : 7;
    const at = (t, radius, v) => new THREE.Vector3(cx + Math.cos(t) * radius * R, cy + Math.sin(t) * radius * R, z + v * R);
    for (let i = 0; i < turns; i++) {
      const a = i / turns * Math.PI * 2, c = (i + 1) / turns * Math.PI * 2;
      b.face([at(a, .5, 1), at(a, .5, -1), at(c, .5, -1), at(c, .5, 1)], 'marble', 'white');
      b.face([at(a, .5, 1), at(c, .5, 1), at(a, 0, 1)], 'marble', 'cream');
      b.face([at(c, .5, -1), at(a, .5, -1), at(a, 0, -1)], 'marble', 'cream');
    }
    if (!b.fine) continue;
    const curl = (t, rim) => at(Math.PI / 2 + sign * t * 3.6 * Math.PI, .44 - .37 * t + rim, 1.012);
    for (let i = 0; i < 30; i++) {
      const a = i / 30, c = (i + 1) / 30;
      const strip = [curl(a, 0), curl(a, .061), curl(c, .061), curl(c, 0)];
      b.face(sign > 0 ? strip : strip.reverse(), 'plaster', 'oxblood');
    }
  }
}

// The projecting raking cornice, with a coloured lower course cut to the
// same pitch. The central palmette and the half fans are terracotta reliefs.
function pediment(b, w, z, y, rise, greek) {
  const paint = greek ? 'blue' : 'red', lip = greek ? 'marble' : 'clay';
  b.box(0, y - .08, -.1, w + .42, .105, 2 * z + .54, 'hewn', 'cream', {under: true});
  b.box(0, y - .116, z, w + .22, .04, .17, 'plaster', paint);
  for (const side of [-1, 1]) {
    const x = side * (w / 2 + .18), end = y - .18 * rise / (w / 2);
    const band = (offset, thick, depth, color, surface = lip) => {
      const z0 = z + depth;
      const path = [[0, y + rise + offset, z0], [x, end + offset, z0], [x, end + offset + thick, z0], [0, y + rise + offset + thick, z0]];
      b.quad(...(side > 0 ? path : path.reverse()), surface, color);
    };
    if (b.fine) band(-.04, .15, .46, 'cream', 'clay');
    band(-.2, .16, .46, 'cream');
    band(-.245, .05, .45, paint);
  }
  for (let i = -2; i <= 2; i++) {
    const x = i * w * .14, height = rise * (.72 - .272 * Math.abs(i));
    const leaves = b.fine ? 9 : 5, hinge = new THREE.Vector3(x, y + .055, z - .1);
    for (let j = 0; j < leaves; j++) {
      const t = 2 * j / (leaves - 1) - 1, length = height * (1 - t * t * .36);
      const pt = (u, v, depth) => new THREE.Vector3(x + height * .46 * u, y + .055 + length * v, z + depth);
      const mid = pt(.87 * t, .7, .045), top = pt(t, 1, -.06);
      const spread = .88 / leaves;
      const left = pt(.84 * t - spread, .71, -.077), right = pt(.84 * t + spread, .71, -.077);
      b.face([left, hinge, mid, top], 'clay', 'ochre');
      b.face([right, top, mid, hinge], 'clay', 'cream');
    }
  }
}

/**
 * A temple on a high base with a deep porch (Vitruvius 4.7) or, in the Greek manner, on steps. `order` is tuscan, doric or
 * ionic; `antis` puts the two columns between the ends of the walls; `gold` gilds the ornaments of the roof.
 */
function temple(b, { columns = 4, wall = 'cream', roof = 'tile', order = 'tuscan', antis = false, broad = 7.4, deep = 8.8, deck = order === 'tuscan' ? 1.5 : .75, h = order === 'tuscan' ? 5 : 5.4, steep = 1, dado = order === 'tuscan' ? 'red' : null } = {}) {
  const W = broad, D = deep, greek = order !== 'tuscan', back = D / 2, steps = Math.round(deck / .25);
  if (greek) for (let i = 0; i < 3; i++) b.box(0, i * deck / 3, -.1, W + 1 - i * .4, deck / 3, D + 1 - i * .4, 'hewn', 'white');
  else { b.box(0, 0, -.1, W + .5, .26, D + .4, 'hewn', 'tufa'); b.box(0, .26, -.12, W + .1, deck - .5, D, 'stone', 'tufa'); b.box(0, deck - .24, -.12, W + .45, .24, D + .35, 'hewn', 'white'); const broadStep = columns > 4 ? W * .7 : 3.6; for (let i = 0; i < steps; i++) b.box(0, 0, D / 2 + .16 + (steps - i) * .26, broadStep, deck * (i + 1) / steps, .28, 'hewn', 'tufa'); for (const e of [-1, 1]) b.box(e * (broadStep / 2 + .3), 0, D / 2 + .16 + steps * .13, .55, deck, steps * .28 + .3, 'hewn', 'white'); }
  const porch = antis ? 2.4 : D * .4, room = D - porch - .3, zc = -back + room / 2, C = W * (greek ? .74 : .78);
  b.block(0, deck, zc, C, room, h, { front: { gaps: [[C / 2 - .85, .02, 1.7, h * .7, 'door']] } }, { paint: wall, dado, foot: 1.1 }); if (antis) for (const e of [-1, 1]) b.box(e * (C / 2 - .2), deck, zc + room / 2 + porch / 2 - .2, .4, h, porch - .3, 'plaster', wall);
  const pillar = (x, z, r) => shaft(b, x, z, deck, h, r, order, wall);
  if (antis) for (const e of [-1, 1]) pillar(e * C * .19, zc + room / 2 + porch - .55, .3); else { const step = (W - 1.1) / (columns - 1), r = Math.min(.36, step * .17); for (let i = 0; i < columns; i++) for (const z of [back - .5, back - .5 - Math.min(2.2, porch * .55)]) if (z > back - 1 || i === 0 || i === columns - 1) pillar(-(W - 1.1) / 2 + i * step, z, r); }
  const y = deck + h; b.box(0, y, -.1, W + .1, .34, D, greek ? 'hewn' : 'wood', greek ? 'white' : 'oak', { under: true }); b.box(0, y + .34, -.1, W + .2, .42, D + .1, 'plaster', greek ? 'white' : 'red');
  if (b.fine) { if (order === 'doric') for (let i = 0, n = (columns - 1) * 2 + 1; i < n; i++) { const x = -W / 2 + .35 + i * (W - .7) / (n - 1); for (const u of [-.13, 0, .13]) b.box(x + u, y + .36, back - .03, .09, .38, .07, 'plaster', 'blue'); } else if (order === 'tuscan') for (let i = 0, n = Math.round(W / .49); i < n; i++) b.turned(-W / 2 + .3 + i * (W - .6) / (n - 1), y + .42, back - .04, [[.0, 0], [.17, .08], [.2, .2], [.06, .3]], 'plaster', 'ochre', 8); else for (let i = 0, n = Math.round(W / .24); i < n; i++) b.box(-W / 2 + .1 + i * W / n, y + .62, back - .02, .12, .13, .1, 'marble', 'white'); }
  const e = y + .8, rise = W * .236 * steep, f = back, ends = greek ? 'blue' : 'red'; for (const z of [f - .15, -f - .02]) b.face([[-W / 2, e, z], [W / 2, e, z], [0, e + rise, z]].map(p => new THREE.Vector3(...p))[z > 0 ? 'slice' : 'reverse'](), 'plaster', ends);
  pediment(b, W, f, e, rise, greek);
  const out = greek ? .3 : .75; b.within(0, e, -.1, Math.PI / 2, w => { const l = -D / 2 - .55, r = D / 2 + .55, k = rise / (W / 2), q = -k * out; w.tiles([l, q, W / 2 + out], [r, q, W / 2 + out], [r, rise, 0], [l, rise, 0], roof); w.tiles([r, q, -W / 2 - out], [l, q, -W / 2 - out], [l, rise, 0], [r, rise, 0], roof); w.ridge([l, rise + .03, 0], [r, rise + .03, 0]); });
  for (const x of [0, -W / 2 - out + .25, W / 2 + out - .25]) {
    const v = e + rise * (1 - 2 * Math.abs(x) / W);
    b.box(x, v - .096, f + .31, .45, .205, .36, 'hewn', 'cream', { under: true });
    b.turned(x, v + .108, f + .32, [[.16, 0], [.2, .15], [.1, .35], [.14, .55], [0, .8]], greek ? 'marble' : 'clay', greek ? 'white' : 'clay', b.fine ? 12 : 7);
  }
  b.box(W * .4, 0, f + (greek ? 1.1 : 1.7), 1, 1.1, .8, 'hewn', 'tufa'); b.box(W * .4, 1.1, f + (greek ? 1.1 : 1.7), 1.15, .1, .95, 'marble', 'white');
}
/** A Punic sanctuary: a walled court, two pillars that carry nothing, and at the back a chapel under an Egyptian cornice (Kerkouane, Thinissut). */
function chapel(b, { paint = 'white' } = {}) {
  const role = { role: 1 }; b.quad([-4.3, .06, 4.2], [4.3, .06, 4.2], [4.3, .06, -4.2], [-4.3, .06, -4.2], 'signinum', 'white');
  for (const [x, z, w, d] of [[-4.3, 0, .4, 8.8], [4.3, 0, .4, 8.8], [0, -4.3, 8.8, .4], [-2.7, 4.3, 3.6, .4], [2.7, 4.3, 3.6, .4]]) { b.box(x, 0, z, w, 2.7, d, 'plaster', paint, role); b.box(x, 2.7, z, w + .16, .14, d + .16, 'hewn', 'white'); }
  b.box(0, 0, -2.6, 5, .8, 3.2, 'stone', 'tufa'); for (let i = 0; i < 4; i++) b.box(0, 0, -.9 + i * .28, 2.1, .8 - i * .2, .3, 'hewn', 'white'); b.block(0, .8, -2.7, 4.2, 2.7, 3, { front: { gaps: [[1.3, .02, 1.6, 2.2, 'window']] } }, { paint, dado: null });
  // The hollow cornice, spreading as it rises, with its winged disk.
  for (let i = 0; i < 4; i++) b.box(0, 3.8 + i * .16, -2.7, 4.25 + i * i * .07, .17, 2.75 + i * i * .07, 'hewn', 'white'); b.box(0, 3.45, -1.28, 1.7, .14, .1, 'marble', 'ochre'); b.turned(0, 3.42, -1.26, [[0, 0], [.2, .02], [.2, .16], [0, .2]], 'marble', 'bronze', 12);
  for (const e of [-1, 1]) { b.box(e * 1.7, 0, -.1, .8, .3, .8, 'hewn', 'tufa'); b.turned(e * 1.7, .3, -.1, [[.27, 0], [.24, 2.7], [.3, 2.8], [.42, 3.05], [.42, 3.15], [.2, 3.2], [.26, 3.5], [0, 3.75]], 'plaster', 'white', b.fine ? 14 : 6); }
  b.box(0, 0, 1.6, 1.3, .9, .9, 'hewn', 'white'); b.box(0, .9, 1.6, 1.5, .12, 1.1, 'hewn', 'tufa'); for (let i = 0; i < 7; i++) b.box(-3.6 + (i % 2) * .5, .06, -2.8 + i * .85, .3, .55 + (i * 7 % 4) * .14, .2, 'hewn', 'tufa'); b.turned(3, .06, 2, [[.4, 0], [.42, .6], [.32, .62], [.3, .2]], 'hewn', 'white', 12);
}
/** A timber enclosure with a separate roofed cell and an open forecourt.
 * The enclosed sanctuaries of later Iron Age Gaul are a regional parallel.
 * No upper storey or surrounding provincial Roman ambulatory is assumed. */
function precinct(b) {
  b.cover = 'shingle';
  b.box(0, -.16, 0, 8.6, .21, 8.6, 'earth', 'pale');
  for (let side = 0; side < 4; side++) b.within(0, 0, 0, side * Math.PI / 2, w => {
    // The threshold breaks one run. Shared corner posts belong to one side.
    for (let i = 0; i < 8; i++) {
      if (!side && i === 4) continue;
      const x = (i - 4) * 1.03, gate = !side && (i === 3 || i === 5);
      w.box(x, -.13, 4.12, .19, gate ? 2.63 : 1.86, .19, 'wood', 'oak');
      if (!side && i === 3) continue;
      for (const y of [.26, 1.38]) w.box(x + .515, y, 4.06, 1, .15, .1, 'wood', 'deep', { grain: 1 });
      const count = b.fine ? 5 : 2;
      for (let j = 0; j < count; j++) {
        const u = x + .12 + (j + .5) * .79 / count;
        w.box(u, .07, 4.13, .72 / count, 1.45 + .046 * (j % 3), .085, 'wood', j % 2 ? 'oak' : 'pale');
      }
    }
  });
  b.box(0, 2.43, 4.12, 2.78, .24, .25, 'wood', 'deep', {grain: 1, under: true});
  b.box(0, -.12, -1.49, 4.56, .4, 3.85, 'rubble', 'tufa');
  b.block(0, .28, -1.49, 4.3, 3.58, 2.44, {
    front: { gaps: [[1.36, .02, 1.58, 2.09, 'plank']] },
    right: { gable: 1.56 }, left: { gable: 1.56 }
  }, { stuff: 'daub', paint: 'white', dado: null });
  for (const z of [-3.28, .3]) {
    for (const x of [-2.15, -1.26, 1.26, 2.15]) b.box(x, .28, z, .17, 2.4, .18, 'wood', 'oak');
    b.box(0, 2.53, z, 4.52, .19, .25, 'wood', 'deep', { grain: 1 });
  }
  b.gabled(0, 2.73, -1.49, 4.3, 3.58, 1.56, .52);
  b.box(0, 0, .59, 2.11, .17, .48, 'hewn', 'tufa');
  b.box(1.58, .05, 1.86, .91, .64, .76, 'rubble', 'tufa');
  b.box(1.58, .69, 1.86, 1, .12, .86, 'hewn', 'white');
  b.turned(1.58, .81, 1.86, [[.12, 0], [.21, .11], [.18, .11], [.09, .04]], 'clay', 'clay');
}
/** A basilica or a market: a long roofed hall behind a colonnade. */
function hall(b, { paint = 'white' } = {}) {
  const W = 9, D = 5; b.box(0, 0, 0, W + .6, .4, 8.4, 'stone', 'tufa'); b.block(0, .4, -1.2, W, D, 4.6, { front: { gaps: [[1, .02, 1.5, 2.6, 'door'], [3.75, .02, 1.5, 2.6, 'door'], [6.5, .02, 1.5, 2.6, 'door']] }, back: { gaps: [1.4, 4.2, 7].map(x => [x, 2.6, .6, .8, 'window']) } }, { paint, dado: 'red' });
  for (let i = 0; i < 7; i++) b.column(-W / 2 + .3 + i * (W - .6) / 6, .4, 3.6, .2, 3.3); b.box(0, 3.7, 3.6, W + .1, .26, .36, 'wood', 'oak', { grain: 1, under: true }); b.within(0, 4.05, 2.4, 0, w => w.lean(0, 0, 0, W, 2.2, .7, .35, .15));
  for (const x of [-W / 2, W / 2]) b.within(x, 5, -1.2 + (x > 0 ? D / 2 : -D / 2), x > 0 ? Math.PI / 2 : -Math.PI / 2, w => w.wall(D, .01, { paint, dado: null, gable: 1.1 })); b.gabled(0, 5.05, -1.2, W, D, 1.1);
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
/** A round timber between two points. */
export const spar = (b, a, c, r, paint = 'oak') => { const from = new THREE.Vector3(...a), way = new THREE.Vector3(...c).sub(from), q = new THREE.Quaternion().setFromUnitVectors(UP, way.clone().normalize()), side = b.fine ? 7 : 4, ring = k => Array.from({ length: side }, (_, i) => { const t = i / side * Math.PI * 2; return new THREE.Vector3(Math.cos(t) * r, k * way.length(), Math.sin(t) * r).applyQuaternion(q).add(from); }), lo = ring(0), hi = ring(1); for (let i = 0; i < side; i++) { const j = (i + 1) % side; b.face([lo[j], lo[i], hi[i], hi[j]], 'wood', paint); } };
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
  spar(b, [0, .8, 1.4], [0, 1.15, 4.6], .06); spar(b, [-.95, 1.35, 4.4], [.95, 1.35, 4.4], .06); for (let i = 0; i < 7; i++) { const low = i < 6; b.sack(low ? (i % 2 - .5) * .72 : 0, low ? .95 : 1.35, low ? (Math.floor(i / 2) - 1) * .66 : 0, i % 3 ? 'cream' : 'straw'); }
}
/** The coaster that did most of the carrying: ten metres, one mast, a deckhouse aft, whatever would fit in the waist. */
function coaster(b, { furled = false, sheet = 'cream', stripe = null, band = 'red', prow = 'plain', load = 'jars' } = {}) {
  hull(b, [[-5.2, .3, 2.7, 1.9, 1], [-4.4, 1.05, 2.2, .9, .8], [-2.6, 1.6, 1.65, .15, .55], [0, 1.75, 1.45, -.1, .45], [2.4, 1.5, 1.6, .05, .5], [4.1, .85, 2.1, .6, .8], [5, .15, 2.7, 1.7, 1]], 'wood', t => t > .86 ? band : t < .42 ? '#7d6b57' : 'pale');
  b.quad([-1.5, 1.05, 3.4], [1.5, 1.05, 3.4], [1.55, 1.05, -3.6], [-1.55, 1.05, -3.6], 'wood', 'pale'); b.box(0, 1.05, -3.2, 1.7, .95, 1.3, 'wood', 'oak'); b.box(0, 2, -3.2, 2, .1, 1.6, 'thatch', 'thatched'); for (const e of [-1, 1]) spar(b, [e * 1.5, 2.4, -3.9], [e * 1.8, -.2, -4.6], .07);
  if (prow === 'horse') { let q = [0, 2.5, 4.9]; for (const p of [[0, 3.3, 5.25], [0, 3.95, 5.3]]) { spar(b, q, p, .17, band); q = p; } b.within(0, 3.95, 5.5, 0, w => { w.box(0, -.12, .12, .24, .3, .7, 'wood', band); for (const e of [-.08, .08]) w.box(e, .18, -.16, .06, .22, .08, 'wood', band); }); } else { let q = [0, 2.6, -5.2]; for (let i = 1; i <= 5; i++) { const p = [0, 2.6 + Math.sin(i * .5) * 1.1, -5.45 + i * .14]; spar(b, q, p, .11 - i * .014); q = p; } if (prow === 'eyes') for (const e of [-1, 1]) b.turned(e * .5, 1.7, 4.35, [[0, 0], [.16, .02], [.16, .08], [0, .1]], 'marble', 'white', 8); }
  spar(b, [0, 0, .5], [0, 7.6, .5], .12); spar(b, [-3, 6.8, .68], [3, 6.8, .68], .08); if (furled) for (let i = 0; i < 6; i++) b.turned(-2.5 + i, 6.35, .72, [[.1, 0], [.22, .16], [.18, .4]], 'linen', sheet, 7); else sail(b, .75, 2.4, 6.75, 5.6, 1, sheet, stripe); for (const e of [-1, 1]) for (const z of [-1.6, 1.6]) spar(b, [e * 1.6, 1.5, z], [0, 7.2, .5], .022, 'straw'); spar(b, [0, 7.4, .5], [0, 2.7, 4.7], .022, 'straw');
  cargo(b, load, 0, 1.05, 1.9, 2, 2);
}
/** River craft. `towed` is the Tiber's bluff-bowed barge with its towing mast; the other is the flat, square-ended boat of the northern rivers. */
function barge(b, { towed = true, load = 'sacks' } = {}) {
  if (towed) { hull(b, [[-6, .7, 2, 1, 1], [-4.9, 1.7, 1.55, .3, .7], [-2.4, 2.15, 1.25, 0, .4], [1.4, 2.15, 1.2, 0, .4], [4, 1.8, 1.45, .2, .6], [5.6, .75, 2, 1, 1]], 'wood', t => t > .82 ? 'oak' : '#6d6152'); b.quad([-1.9, .75, 4.2], [1.9, .75, 4.2], [1.9, .75, -4.6], [-1.9, .75, -4.6], 'wood', 'pale'); spar(b, [0, .5, 2.6], [0, 4.4, 3], .1); spar(b, [0, 4.2, 3], [0, 1.9, 5.6], .025, 'straw'); }
  else { const n = [[-7, 1.5, 1.1], [-5, .85, .25], [5, .85, .25], [7, 1.5, 1.1]]; for (let i = 0; i < 3; i++) { const [a, t, k] = n[i], [c, u, m] = n[i + 1]; b.quad([-1.6, k, a], [1.6, k, a], [1.6, m, c], [-1.6, m, c], 'wood', 'pale'); b.quad([1.4, k - .25, a], [-1.4, k - .25, a], [-1.4, m - .25, c], [1.4, m - .25, c], 'wood', 'deep'); for (const e of [-1, 1]) { const pts = [[e * 1.6, k - .25, a], [e * 1.75, t, a], [e * 1.75, u, c], [e * 1.6, m - .25, c]]; b.quad(...(e > 0 ? pts : [...pts].reverse()), 'wood', '#6d6152', { grain: 1 }); b.quad(...(e > 0 ? [...pts].reverse() : pts), 'wood', 'oak', { grain: 1 }); } } for (const z of [-3.6, 0, 3.6]) b.box(0, .7, z, 3.4, .1, .2, 'wood', 'oak', { grain: 1, under: true }); }
  spar(b, [0, 1.6, towed ? -5.4 : -6.4], [.5, -.1, towed ? -9.2 : -10], .07); cargo(b, load, 0, towed ? .75 : .3, .2, 2.6, 5);
}
/** An open boat with its oars, its net and its baskets. */
function smack(b, { ashore = false, prow = 'plain', band = 'pale', sheet = null } = {}) {
  hull(b, [[-2.9, .12, 1.25, .7, 1], [-2.2, .6, .95, .2, .7], [-.8, .9, .78, 0, .5], [.8, .88, .78, 0, .5], [2.1, .5, 1, .22, .75], [2.8, .08, 1.35, .7, 1]], 'wood', t => t > .8 ? band : '#7d6b57'); for (const z of [-1.3, 0, 1.2]) b.box(0, .55, z, 1.6, .06, .24, 'wood', 'oak', { under: true });
  for (const e of [-1, 1]) {
    if (ashore) {
      spar(b, [e * .39, .65, -1.68], [e * .39, .65, 1.47], .03, 'pale');
      b.box(e * .39, .62, -1.57, .15, .05, .54, 'wood', 'pale');
    } else spar(b, [e * .5, .75, -.6], [e * 2.7, -.05, -1.2], .03, 'pale');
  }
  pile(b, 0, .5, 1.75, .42, .34, 'linen', 'soot'); b.turned(-.3, .58, .55, [[.18, 0], [.25, .26], [.2, .28]], 'thatch', 'straw', 8); if (prow === 'horse') { spar(b, [0, 1.3, 2.75], [0, 2.05, 2.95], .1, band); b.box(0, 1.9, 3.1, .15, .2, .42, 'wood', band); } if (sheet) { spar(b, [0, .2, .3], [0, 4, .3], .06); sail(b, .4, 1.3, 3.8, 2.6, .5, sheet); }
}
// Tarracina before the port. The working beach is a reconstruction.
// No quays, hoist or factory vats. +z points seaward, as for waterfront().
function beach(b, { type }) {
  const basket = (x, z) => {
    b.turned(x, 0, z, [[.32, 0], [.47, .54], [.48, .59], [.42, .59], [.32, .09], [0, .09]], 'thatch', 'straw', b.fine ? 14 : 7);
    if (b.fine) for (const y of [.17, .32, .5]) {
      const r = .33 + .27 * y;
      b.turned(x, 0, z, [[r, y], [r + .01, y + .035]], 'wood', 'oak', 14);
    }
  };
  if (type === 'landing') {
    // The open fishing boat with its oars shipped. Two logs bear the
    // keel, the next pair are in position for rolling it into the water.
    for (const z of [-.84, .78, 2.37, 3.93]) spar(b, [-3.3, .11, z], [.76, .11, z], .12);
    b.within(-1.3, .23, 0, 0, w => smack(w, { ashore: true, band: 'red' }));
    b.post(1.47, -.2, 2.72, .16, 1, 'bark', 'oak');
    spar(b, [-1.3, 1.47, 2.65], [1.47, .35, 2.72], .027, 'straw');
    for (let i = 0; i < 4; i++) b.jar(2.7 + i % 2 * .63, 0, -1.85 + Math.floor(i / 2) * .7, .9, i === 2 ? 'rose' : 'clay');
    b.sack(2.3, 0, -.48); b.sack(2.8, 0, -.29, 'straw');
    basket(1.43, -2.4);
    return;
  }

  // Drying net with a weighted foot rope. The mesh hangs lower in
  // the middle, and the lower edge bows out towards the water.
  for (const x of [-3.45, 3.45]) b.post(x, -.19, -1.5, .102, 2.66, 'bark');
  const N = b.fine ? 16 : 10, rows = b.fine ? 5 : 3;
  const knot = (i, j) => {
    const u = 2 * i / N - 1, v = j / rows;
    return [3.45 * u, 2.25 - 1.52 * v - .44 * (1 - u * u), -1.5 + .39 * v];
  };
  for (let i = 0; i < N; i++) {
    for (const j of [0, rows]) spar(b, knot(i, j), knot(i + 1, j), .029, 'straw');
    for (let j = 0; j < rows; j++) {
      const d = (i + j) % 2;
      spar(b, knot(i, j + d), knot(i + 1, j + 1 - d), .014, 'pale');
    }
    if (i % 2 === 0) {
      const [x, y, z] = knot(i, rows);
      b.turned(x, y - .13, z, [[.045, 0], [.09, .08], [.045, .17]], 'clay', 'clay', 6);
    }
  }
  // Split poles for air drying the catch, open creels and a mending stool.
  for (const x of [.6, 3.9]) b.post(x, -.17, 1.7, .083, 1.98, 'bark');
  spar(b, [.46, 1.64, 1.7], [4.04, 1.64, 1.7], .061);
  for (let i = 0; i < 7; i++) {
    const x = 1 + i * .42, h = .64 + .08 * (i % 3);
    spar(b, [x, 1.64, 1.7], [x, 1.4, 1.7], .018, 'straw');
    b.turned(x, 1.41 - h, 1.7, [[.02, 0], [.11, .17], [.085, h * .61], [.025, h * .84], [.08, h]], 'linen', i % 2 ? '#9ca7a3' : '#b9b3a5', 6);
  }
  basket(-2.86, 1.5); basket(-1.52, 1.83);
  b.box(-2, .45, -.32, 1.6, .084, .43, 'wood', 'oak', { under: true });
  for (const x of [-2.55, -1.45]) b.box(x, 0, -.32, .15, .45, .4, 'wood', 'deep');
}
const pile = (b, x, y, z, r, h, stuff, paint) => b.turned(x, y, z, [[r, 0], [r * .9, h * .5], [r * .4, h * .95], [0, h]], stuff, paint, b.fine ? 9 : 5);
/** What is carried, over a space `w` by `d`: grain in sacks, wine and oil in jars, timber, stone, hides or hay. */
function cargo(b, load, x, y, z, w, d) {
  const many = b.fine ? 1 : .5; if (load === 'none') return;
  if (load === 'jars') for (let i = 0, n = Math.round(w * d * 2 * many); i < n; i++) b.jar(x - w / 2 + .2 + (i % 4) * (w - .4) / 3, y, z - d / 2 + .25 + Math.floor(i / 4) * .5, .95, i % 5 ? 'clay' : 'rose');
  else if (load === 'timber') for (let i = 0; i < 9; i++) b.box(x - w / 2 + .25 + (i % 5) * w * .19 + (i > 4 ? .15 : 0), y + (i > 4 ? .3 : 0), z, .3, .3, d * 1.15 + (i % 3) * .3, 'bark', 'white', { grain: 1 });
  else if (load === 'stone') for (let i = 0; i < 4; i++) b.box(x - w * .22 + (i % 2) * w * .46, y, z - d * .22 + Math.floor(i / 2) * d * .45, w * .4, .5, d * .36, 'hewn', 'white');
  else if (load === 'hay') { b.turned(x, y, z, [[w * .5, 0], [w * .62, .5], [w * .5, 1.1], [0, 1.5]], 'thatch', 'straw', b.fine ? 14 : 7); }
  else if (load === 'hides') for (let i = 0; i < 6; i++) b.box(x + (i % 2 ? .06 : -.05), y + i * .1, z, w * .85, .1, d * .8, 'linen', ['oak', 'deep', '#9a7a5a'][i % 3]);
  else for (let i = 0, across = Math.floor(w / .6), along = Math.floor(d / .6), n = across * along; i < n; i += 1 / many) b.sack(x + (i % across - (across - 1) / 2) * .6, y, z + (Math.floor(i / across) - (along - 1) / 2) * .6, i % 3 ? 'cream' : 'straw');
}
function wheel(b, x, y, z, r, solid) {
  b.within(x, y, z, Math.PI / 2, w => { const n = b.fine ? 20 : 8, ring = (r0, r1, t, stuff, paint) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = (i + 1) / n * Math.PI * 2, q = (k, u, f) => new THREE.Vector3(Math.cos(u) * k, Math.sin(u) * k, f); for (const f of [-1, 1]) { const pts = [q(r0, a, f * t), q(r1, a, f * t), q(r1, c, f * t), q(r0, c, f * t)]; w.face(f > 0 ? pts : pts.reverse(), stuff, paint); } w.face([q(r1, a, t), q(r1, a, -t), q(r1, c, -t), q(r1, c, t)], stuff, paint); } };
    if (solid) { ring(.001, r, .06, 'wood', 'oak'); for (const u of [-.32, .32]) for (const f of [-1, 1]) w.box(u * r, -r * .78, f * .075, .09, r * 1.56, .03, 'wood', 'deep'); } else { ring(r * .82, r, .05, 'wood', 'oak'); for (let i = 0; i < 4; i++) w.within(0, 0, 0, 0, v => { const a = i * Math.PI / 4; for (const f of [-1, 1]) { const p = [Math.cos(a), Math.sin(a)], o = [-p[1] * .035, p[0] * .035], pts = [[-p[0] * r * .84 - o[0], -p[1] * r * .84 - o[1], f * .03], [p[0] * r * .84 - o[0], p[1] * r * .84 - o[1], f * .03], [p[0] * r * .84 + o[0], p[1] * r * .84 + o[1], f * .03], [-p[0] * r * .84 + o[0], -p[1] * r * .84 + o[1], f * .03]]; v.quad(...(f > 0 ? pts : pts.reverse()), 'wood', 'pale'); } }); }
    ring(.001, .12, .13, 'wood', 'deep'); });
}
/** Carts: `solid` wheels turning with their axle and a pair of oxen, or spokes and a mule; sides of boards, of wicker, or none. */
function cart(b, { solid = true, sides = 'boards', four = false, load = 'sacks', high = .62 } = {}) {
  const r = solid ? .55 : .66, L = four ? 3 : 2.3, W = 1.35, y = r + .16; b.box(0, y - .1, 0, W, .1, L, 'wood', 'oak'); for (const z of four ? [-L * .32, L * .32] : [0]) { b.box(0, r - .06, z, W + .6, .12, .12, 'wood', 'deep', { under: true }); for (const e of [-1, 1]) wheel(b, e * (W / 2 + .2), r, z, r, solid); }
  if (sides === 'boards') for (const e of [-1, 1]) b.box(e * W / 2, y, 0, .06, high, L, 'wood', 'oak', { grain: 1 }); else if (sides === 'wicker') for (const [x, z, w, d] of [[-W / 2, 0, .07, L], [W / 2, 0, .07, L], [0, -L / 2, W, .07], [0, L / 2, W, .07]]) b.box(x, y, z, w, high * 1.35, d, 'thatch', '#a8926a'); else for (const e of [-1, 1]) for (const z of [-L * .42, 0, L * .42]) b.post(e * W * .47, y, z, .035, high * 1.5, 'wood', 'pale');
  if (solid) { spar(b, [0, y - .05, L / 2 - .1], [0, 1.12, 4.5], .055); spar(b, [-.95, 1.32, 4.3], [.95, 1.32, 4.3], .05); } else for (const e of [-1, 1]) spar(b, [e * .5, y - .05, L / 2 - .1], [e * .42, 1.05, 4.1], .04); cargo(b, load, 0, y, 0, W - .1, L - .3);
}
const DESIGNS = { beach, temple, chapel, precinct, hall, curtain, bastion, gatehouse, stack, well, drystone, tent, bridge, merchantman, galley, wagon, coaster, barge, smack, cart };
/** The finished shape of a work, with its plain twin in `userData.plain`. */
export function workShape(name, style = {}) {
  const [fine, plain] = [true, false].map(detail => { const b = new Builder(detail, style); DESIGNS[name](b, style); return b.geometry(); });
  fine.userData.plain = plain; return fine;
}

/** The same civic design in the static software pass. */
export function compactWork({ name, style = {} }) {
  const b = new Builder(false, style);
  b.compact = true;
  DESIGNS[name](b, style);
  return compactGeometry(b.geometry());
}

/** Fit the whole sacred precinct before it turns to face its street. The
 * front stair and freestanding altar extend beyond the roof projection.
 * Apply a single scale so the steps and columns keep their proportions. */
export function shrineFit(geometry) {
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  const scale = Math.min(.9, .98 / (max.z - min.z), .49 / Math.max(-min.x, max.x));
  return { scale, offset: Math.max(-.49 - min.z * scale, Math.min(-.03, .49 - max.z * scale)) };
}
