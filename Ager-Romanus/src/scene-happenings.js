// The scenes of happenings.js as they stand on the ground: what is put up for them and who comes. One table of things, drawn in
// metres with the builder's tools, and one of scenes, which place them and their people about a spot whose -z looks at the house
// the matter concerns. The same people are shown as figures from above and as bodies to a walker (scene-activity.js, street-company.js).
import * as THREE from 'three';
import { noise } from './scene-model.js';
import { madeOf } from './domus.js';
import { finishGLSL } from './architectural-finish.js';
import { workShape, spar } from './works.js';
import { waysideDraw } from './wayside.js';
import { altar, awning, benches, booth, counter, front, meta, platform } from './stage/furnishings.js';
import { life } from './building-ways.js';
import { audience, bench, bowl, heap, queue, ring, table } from './scene-kit.js';
import { FEAST_SCENES, FEAST_THINGS } from './scene-feasts.js';

const lie = { grain: 1 }, P = (x, y, z) => new THREE.Vector3(x, y, z);
const SACKING = ['cream', 'pale', 'mud'];
const board = (b, x, y, z, w, d, turn, lift = 0) => b.within(x, y, z, turn, v => v.quad([-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, lift, -d / 2], [-w / 2, lift, -d / 2], 'wood', 'oak', lie));

/** Things put up for a day or a season. */
const THINGS = {
  ...FEAST_THINGS,
  altar, meta, counter, awning(b, s) { const { w = 5, d = 3.4 } = s; awning(w, d, 2.7, s.hues, .3)(b); for (const x of [-1, 1]) for (const z of [-1, 1]) b.post(x * w / 2, 0, z * d / 2, .055, 2.75); }, stage: (b, s) => { platform(1.1, false)(b); front(1.1, s.hues)(b); }, booth: (b, s) => booth(s.hues, Math.floor(s.r(1) * 3))(b),
  stand: (b, s) => benches(10, 5, s.hues)(b),
  sacks(b, s) { for (let i = 0; i < 14; i++) { const low = i < 10; b.sack(-1.2 + (low ? i % 5 : i - 9.5) * .58 + s.r(i) * .06, low ? 0 : .42, low ? Math.floor(i / 5) * .56 : .28, SACKING[i % 3]); } },
  measure(b) { table(b, 0, 0, 1.7); b.turned(-.45, .78, 0, [[.17, 0], [.19, .02], [.19, .27], [.16, .27], [.15, .05]], 'wood', 'pale', 12); b.post(.45, .78, 0, .03, .75, 'marble', 'bronze'); spar(b, [.05, 1.5, 0], [.85, 1.5, 0], .018, 'bronze'); for (const x of [.08, .82]) { spar(b, [x, 1.5, 0], [x, 1.18, 0], .008, 'bronze'); bowl(b, x, 1.1, 0, 'bronze', .13); } b.sack(-1.25, 0, .3); b.sack(-1.3, 0, -.35, 'pale'); heap(b, 1.35, .1, .4, .36, 'gravel', 'straw'); },
  // The census and the tax were taken at a table, by a scribe with tablets, and the coin dropped in a chest.
  table(b, s) { table(b, 0, 0, 2.6, .85, s.cloth ?? 'red'); for (let i = 0; i < 5; i++) b.within(-1 + i * .42, .78, (s.r(i) - .5) * .3, s.r(i + 9), w => w.box(0, 0, 0, .28, .035, .2, 'wood', i % 2 ? 'deep' : 'oak')); for (let i = 0; i < 3; i++) b.turned(.95, .78 + i * .025, -.1 + i * .13, [[.05, 0], [.05, .02 + i * .02], [0, .03 + i * .02]], 'marble', 'bronze', 8); b.box(1.9, 0, -.3, .8, .5, .5, 'wood', 'oak', lie); for (const x of [-.3, 0, .3]) b.box(1.9 + x, 0, -.04, .06, .52, .03, 'marble', 'bronze'); bench(b, -.2, -.85, 1.6); },
  seats(b) { for (let j = 0; j < 3; j++) bench(b, 0, j * 1.1, 3); },
  chair(b) { b.box(0, .44, 0, .55, .06, .5, 'wood', 'oak'); for (const x of [-.23, .23]) for (const z of [-.2, .2]) b.box(x, 0, z, .05, .44, .05, 'wood', 'deep'); b.within(0, .5, -.22, 0, w => w.box(0, 0, 0, .55, .62, .05, 'wood', 'oak')); },
  feast(b, s) { for (const z of [-1.1, 1.1]) { table(b, 0, z, 5.4, .8, z > 0 ? 'cream' : null); bench(b, 0, z - .75, 5); bench(b, 0, z + .75, 5); for (let i = 0; i < 9; i++) { const x = -2.4 + i * .6; if (i % 3 === 2) b.turned(x, .78, z, [[.13, 0], [.17, .05], [.13, .11], [0, .13]], 'thatch', 'straw', 9); else bowl(b, x, .78, z + (s.r(i) - .5) * .4, i % 2 ? 'clay' : 'soot'); } } for (const x of [-3.4, 3.4]) b.jar(x, 0, 0, 1.05); for (const x of [-3, 3]) for (const z of [-2.3, 2.3]) { b.post(x, 0, z, .05, 2.5); b.shrub(x, 2.4, z, .22, 'green'); } },
  bier(b) { for (const e of [-1, 1]) { spar(b, [e * .32, .62, -1.35], [e * .32, .62, 1.35], .035); for (const z of [-.8, .8]) b.box(e * .32, 0, z, .06, .62, .06, 'wood', 'deep'); } b.box(0, .6, 0, .62, .05, 1.9, 'wood', 'pale', { under: true }); b.box(0, .65, 0, .54, .12, 1.8, 'linen', 'cream'); b.turned(0, .77, .1, [[.2, 0], [.17, .1], [0, .16]], 'linen', 'white', 9); b.box(0, .77, -.45, .4, .1, .7, 'linen', 'white'); for (const z of [-.5, 0, .5]) b.shrub(.2, .74, z, .1, 'leaf'); },
  // A bough of cypress at the door of a house in mourning (Servius on Aeneid 3.64; Pliny 16.139).
  cypress(b) { for (const e of [-1, 1]) { b.turned(e * .75, 0, 0, [[.2, 0], [.24, .3], [.18, .34], [.15, .1]], 'clay', 'clay', 10); b.turned(e * .75, .3, 0, [[.16, 0], [.24, .5], [.16, 1.2], [0, 1.9]], 'grass', 'green', b.fine ? 11 : 6); } b.box(0, 2.35, 0, 1.6, .1, .06, 'wood', 'oak'); for (let i = 0; i < 5; i++) b.shrub(-.6 + i * .3, 2.12 - (i % 2) * .1, .04, .14, 'green'); },
  pyre(b) { for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) if (j % 2) spar(b, [-1.2, .12 + j * .22, -.55 + i * .37], [1.2, .12 + j * .22, -.55 + i * .37], .1, 'oak'); else spar(b, [-.8 + i * .53, .12 + j * .22, -.85], [-.8 + i * .53, .12 + j * .22, .85], .1, 'deep'); heap(b, 2.1, .6, .5, .3, 'earth', 'soot'); },
  // Broken stalks lie flat and pale, with the ice melting between them.
  hail(b, s) { for (let i = 0; i < (b.fine ? 110 : 24); i++) { const x = (s.r(i) - .5) * 9.4, z = (s.r(i + 160) - .5) * 9.4; b.within(x, .05, z, .5 + s.r(i + 320) * .9, w => w.quad([-.6, 0, .16], [.6, 0, .16], [.6, .1, -.16], [-.6, .1, -.16], 'grass', ['#fff0a8', '#e8d48a', '#ffe9b4'][i % 3], lie)); } for (let i = 0; i < (b.fine ? 26 : 6); i++) heap(b, (s.r(i + 500) - .5) * 9, (s.r(i + 530) - .5) * 9, .12 + s.r(i + 560) * .22, .08, 'marble', 'white'); },
  stubble(b, s) { for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) if (s.r(i + j * 5) < .75) b.within(-3.7 + i * 1.85, 0, -3.8 + j * 1.5, s.r(i + j * 9) * 3, w => { w.turned(0, 0, 0, [[.17, 0], [.1, .42], [.24, .95], [.12, 1.05], [0, 1.02]], 'thatch', i % 2 ? 'straw' : 'pale', b.fine ? 9 : 5); }); },
  // Clods, reeds and rags smouldering to drive the swarm on.
  smudge(b, s) { heap(b, 0, 0, .6, .4, 'thatch', 'thatched'); for (let i = 0; i < 6; i++) spar(b, [Math.sin(i) * .55, .05, Math.cos(i) * .55], [Math.sin(i + 3) * .2, .5, Math.cos(i + 3) * .2], .03, 'soot'); },
  wreck(b, s) {
    const ribs = b.fine ? 11 : 6, at = i => -4.6 + i * 9.2 / (ribs - 1), beam = x => 1.75 * Math.sqrt(Math.max(.06, 1 - (x / 5.4) ** 2));
    b.within(0, .1, 0, .5, w => { spar(w, [-5.2, .12, 0], [4.6, .2, 0], .16, 'deep'); for (let i = 0; i < ribs; i++) for (const e of [-1, 1]) { if (e > 0 && i > ribs * .55 && s.r(i) < .6) continue; const x = at(i), r = beam(x), h = e < 0 ? 1.9 : .7 + s.r(i + 9) * .9; spar(w, [x, .15, 0], [x, h * .45, e * r * .8], .07, 'oak'); spar(w, [x, h * .45, e * r * .8], [x, h, e * r], .06, 'pale'); }
      for (let j = 0; j < 5; j++) for (let i = 0; i < ribs - 1; i++) if (s.r(i * 5 + j) < .82) { const a = at(i), c = at(i + 1), y = .25 + j * .33, k = .45 + j * .13; const q = [P(a, y, -beam(a) * k), P(c, y, -beam(c) * k), P(c, y + .3, -beam(c) * (k + .13)), P(a, y + .3, -beam(a) * (k + .13))]; w.face(q, 'wood', j % 2 ? 'oak' : 'deep', lie); w.face([...q].reverse(), 'wood', 'oak', lie); }
      spar(w, [-.6, .3, .3], [3.4, .5, 5.6], .11, 'pale'); w.within(2.2, .1, 3.2, .4, v => v.quad([-1.6, 0, .8], [1.6, 0, .9], [1.4, .25, -.9], [-1.5, .12, -.8], 'linen', 'cream')); });
    for (let i = 0; i < 9; i++) board(b, (s.r(i + 20) - .5) * 9.5, .05, 2.4 + s.r(i + 30) * 2.4, .28, 1.3 + s.r(i + 40), s.r(i + 50) * 3, .06);
  },
  jetsam(b, s) { for (let i = 0; i < 11; i++) b.within((s.r(i) - .5) * 4.4, .16, (s.r(i + 20) - .5) * 2.6, s.r(i + 40) * 6, w => { if (i % 3) w.turned(0, 0, 0, [[.05, 0], [.17, .04], [.19, .2], [.13, .3], [0, .32]].map(([r, h]) => [r, h - .14]), 'clay', 'clay', 9); else w.sack(0, -.12, 0, SACKING[i % 9 / 3]); }); for (let i = 0; i < 4; i++) b.jar(-2 + i * .42, 0, 1.7, 1); },
  // The players' trestles, before their cart: Horace remembers Thespis hauling his on waggons (Ars Poetica 275).
  trestle(b, s) { for (let i = 0; i < 9; i++) b.box(-1.9 + i * .475, .95, 0, .46, .06, 2.6, 'wood', i % 2 ? 'pale' : 'oak'); for (const x of [-1.8, 0, 1.8]) for (const z of [-1.1, 1.1]) { spar(b, [x - .25, 0, z], [x + .1, .95, z], .045); spar(b, [x + .25, 0, z], [x - .1, .95, z], .045); } for (const x of [-2, 2]) b.post(x, 0, -1.25, .06, 3.4); b.box(0, 3.3, -1.25, 4.2, .08, .08, 'wood', 'oak', lie); const n = 8; for (let i = 0; i < n; i++) b.quad([-2 + i * .5, 1, -1.2 + (i % 2) * .08], [-1.5 + i * .5, 1, -1.2 + ((i + 1) % 2) * .08], [-1.5 + i * .5, 3.3, -1.22], [-2 + i * .5, 3.3, -1.22], 'linen', s.hues[i % s.hues.length]); for (let i = 0; i < 4; i++) b.box(2.5, i * .24, .5, .5, .24, .35, 'wood', 'oak'); },
  rubble(b, s) { for (let i = 0; i < 26; i++) { const a = s.r(i) * 6.3, r = 2.6 * Math.sqrt(s.r(i + 30)); b.within(Math.sin(a) * r, Math.max(0, .5 - r * .2) * s.r(i + 60), Math.cos(a) * r, s.r(i + 90) * 6, w => w.box(0, 0, 0, .3 + s.r(i + 120) * .55, .16 + s.r(i + 150) * .3, .25 + s.r(i + 180) * .35, i % 4 ? 'rubble' : 'plaster', i % 4 ? 'tufa' : 'white')); } heap(b, 0, 0, 1.9, .7, 'gravel', 'tufa'); for (let i = 0; i < 5; i++) spar(b, [(s.r(i + 200) - .5) * 4, .1, (s.r(i + 210) - .5) * 3], [(s.r(i + 220) - .5) * 4, .5 + s.r(i + 230) * 1.1, (s.r(i + 240) - .5) * 3], .08, 'oak'); for (let i = 0; i < 9; i++) board(b, (s.r(i + 250) - .5) * 5, .06, (s.r(i + 260) - .5) * 4, .35, .5, s.r(i + 270) * 4, .14); },
  shores(b) { for (const x of [-2.6, 0, 2.6]) { spar(b, [x, 0, 1.9], [x, 3.3, -.1], .11, 'pale'); b.box(x, 0, 2, .5, .14, .5, 'wood', 'deep'); } b.box(0, 3.1, -.05, 6.2, .16, .1, 'wood', 'oak', lie); },
  groma(b) { b.post(0, 0, 0, .04, 2, 'marble', 'bronze'); for (const a of [0, 1]) b.within(0, 2, 0, a * Math.PI / 2, w => { w.box(0, 0, 0, 1.5, .05, .05, 'wood', 'oak', { grain: 1, under: true }); for (const e of [-1, 1]) { spar(w, [e * .72, 2 - 2, 0], [e * .72, -.95, 0], .006, 'cream'); w.turned(e * .72, -1.05, 0, [[0, 0], [.04, .06], [0, .12]], 'marble', 'bronze', 6); } }); },
  stakes(b) { for (let i = 0; i < 6; i++) { const x = -4 + i * 1.6; b.box(x, 0, 0, .09, 1.1, .09, 'wood', 'pale'); b.box(x, .85, 0, .11, .18, .11, 'plaster', 'red'); if (i) spar(b, [x - 1.6, .75, 0], [x, .75, 0], .008, 'cream'); } b.box(4.3, 0, .6, .4, .75, .4, 'hewn', 'tufa'); },
  // A small shrine with its roof off: rafters bare, a ladder, new tiles in stacks.
  shrine(b) { b.box(0, 0, 0, 4.6, .4, 5.2, 'hewn', 'tufa'); b.block(0, .4, -.6, 3.4, 3.2, 2.8, { front: { gaps: [[1.1, .02, 1.2, 2.1, 'door']] } }, { dado: null }); for (const x of [-1.5, 1.5]) b.column(x, .4, 2, .19, 2.8); for (let i = 0; i < 6; i++) for (const e of [-1, 1]) spar(b, [e * 2, 3.25, -2 + i * .82], [0, 4.35, -2 + i * .82], .06, 'pale'); spar(b, [0, 4.35, -2.3], [0, 4.35, 2.4], .08); b.within(2.6, 0, .6, 0, w => { for (const z of [-.25, .25]) spar(w, [.7, 0, z], [-.6, 3.5, z], .045); for (let i = 1; i < 9; i++) spar(w, [.7 - i * .145, i * .39, -.25], [.7 - i * .145, i * .39, .25], .028); }); for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) b.box(-3.2 + j * .6, i * .07, 1.4, .46, .06, .55, 'clay', i % 2 ? 'clay' : 'rose'); for (let i = 0; i < 5; i++) spar(b, [-3.6, .1 + (i > 2 ? .18 : 0), -1.6 + i % 3 * .22], [-3.2, .1 + (i > 2 ? .18 : 0), .8 + i % 3 * .22], .08, 'pale'); },
  // Cloth drying on lines and the treading tubs of the fullers.
  cloths(b, s) { for (const z of [-1.4, .4]) { for (const x of [-3, 0, 3]) b.post(x, 0, z, .05, 2.2); spar(b, [-3, 2.15, z], [3, 2.15, z], .015, 'cream'); for (let i = 0; i < 5; i++) { const x = -2.55 + i * 1.22, hue = ['white', 'cream', 'red', 'ochre', 'pale', 'blue'][Math.floor(s.r(i + z * 7 + 20) * 6)]; for (const f of [1, -1]) b.quad([x - .5 * f, .55, z + .03 * f], [x + .5 * f, .55, z + .03 * f], [x + .5 * f, 2.14, z], [x - .5 * f, 2.14, z], 'linen', hue); } } for (let i = 0; i < 3; i++) { b.turned(-1.7 + i * 1.7, 0, 2.4, [[.6, 0], [.68, .5], [.6, .5], [.52, .12]], 'clay', 'clay', b.fine ? 16 : 7); b.turned(-1.7 + i * 1.7, .34, 2.4, [[.55, 0], [0, .001]], 'plaster', 'cream', b.fine ? 16 : 7); } },
  // Ropes on posts, and a gangway to the basket for the tablets, as on the coin of Nerva (Crawford 292/1).
  // The baskets for written ballots, from 139 BCE at Rome (Cicero, On the Laws 3.35).
  baskets(b) { for (const x of [-2, 0, 2]) b.turned(x, .58, -4.6, [[.16, 0], [.22, .5], [.25, .52], [.2, .5], [.13, .05]], 'thatch', 'straw', 12); },
  ropes(b) { for (const x of [-3, -1, 1, 3]) for (let i = 0; i < 5; i++) { b.post(x, 0, -3 + i * 1.6, .045, 1.05); if (i) spar(b, [x, .95, -4.6 + i * 1.6], [x, .95, -3 + i * 1.6], .018, 'straw'); } b.box(0, .5, -4.6, 7.4, .08, .9, 'wood', 'pale', { grain: 1, under: true }); for (let i = 0; i < 5; i++) b.box(-3.4 + i * 1.7, 0, -4.6, .12, .5, .8, 'wood', 'oak'); },
  block(b) { b.box(0, 0, 0, 2.6, .55, 1.6, 'wood', 'oak', lie); b.box(0, .55, 0, 2.7, .06, 1.7, 'wood', 'pale', lie); b.box(1.6, 0, .2, .5, .28, .8, 'wood', 'deep'); b.post(-1.2, .6, -.6, .05, 2.1); },
  packs(b, s) { for (let i = 0; i < 6; i++) b.within((s.r(i) - .5) * 3.6, 0, (s.r(i + 9) - .5) * 1.8, s.r(i + 18) * 3, w => { w.box(0, 0, 0, .75, .4, .5, 'linen', ['ochre', 'mud', 'rose', 'pale'][i % 4]); for (const x of [-.2, .2]) w.box(x, 0, 0, .05, .42, .53, 'wood', 'deep'); }); b.jar(2.1, 0, .3, .95); b.jar(2.4, 0, -.2, .85, 'rose'); },
  wares(b, s) { b.quad([-2, .02, 1.1], [2, .02, 1.1], [2, .03, -1.1], [-2, .03, -1.1], 'linen', s.hues[0]); for (let i = 0; i < 16; i++) { const x = -1.6 + (i % 6) * .62, z = -.7 + Math.floor(i / 6) * .65; if (i % 4 === 0) b.box(x, .03, z, .4, .16, .3, 'linen', ['red', 'blue', 'ochre', 'green'][i / 4]); else if (i % 4 === 1) b.turned(x, .03, z, [[.06, 0], [.13, .12], [.07, .24], [.09, .3]], 'marble', 'bronze', 9); else bowl(b, x, .03, z, i % 2 ? 'soot' : 'clay', .16); } },
  rampart(b, s) { b.box(0, 0, 0, 10, .75, 1.7, 'earth', 'pale'); for (let i = 0; i < (b.fine ? 22 : 10); i++) b.turned(-4.8 + i * (b.fine ? .457 : 1.06), .6, 0, [[.08, 0], [.07, 1 + s.r(i) * .15], [0, 1.3]], 'bark', 'white', b.fine ? 6 : 4); b.box(0, -.12, 1.7, 10, .14, 1.2, 'earth', 'dark'); },
  standard(b) { b.post(0, 0, 0, .045, 3.4); b.box(0, 2.8, .02, .75, .05, .05, 'wood', 'deep'); b.box(0, 2.1, .03, .65, .7, .02, 'linen', 'red'); b.turned(0, 3.4, 0, [[.03, 0], [.11, .1], [.05, .26], [0, .3]], 'marble', 'bronze', 9); },
  arms(b) { for (let i = 0; i < 5; i++) spar(b, [Math.sin(i * 1.26) * .5, 0, Math.cos(i * 1.26) * .5], [Math.sin(i * 1.26) * -.08, 2.2, Math.cos(i * 1.26) * -.08], .022, 'pale'); for (let i = 0; i < 3; i++) b.within(0, .05, 0, i * 2.1, w => w.box(0, 0, .62, .62, 1.1, .06, 'wood', ['red', 'ochre', 'oxblood'][i])); },
  // Sand carted in for the horses, one bed of it to each five metres of the course.
  // Brown water standing where the river has come over.
  pool(b, s) { const n = b.fine ? 26 : 12, rim = i => { const a = (i % n) / n * Math.PI * 2, k = .86 + .14 * Math.sin(a * 3 + s.r(1) * 6) * Math.cos(a * 2 + s.r(2) * 6); return P(Math.sin(a) * k, 0, Math.cos(a) * k); }; for (let i = 0; i < n; i++) b.face([P(0, .05, 0), rim(i), rim(i + 1)], 'marble', '#8f8163'); },
  sand(b, s) { b.turned(0, -.04, 0, [[5.4 + s.r(1), 0], [4.6, .08], [0, .1]], 'gravel', 'straw', b.fine ? 20 : 9); },
  bank(b) { b.box(0, 0, 0, 5.2, .8, 1.5, 'earth', 'pale', { slope: .1 }); b.box(0, .8, 0, 5.2, .1, 1.2, 'grass', 'green'); },
  timber(b) { for (let i = 0; i < 9; i++) spar(b, [-2.3, .14 + (i > 4 ? .24 : 0), -.6 + (i % 5) * .28 + (i > 4 ? .14 : 0)], [2.3, .14 + (i > 4 ? .24 : 0), -.6 + (i % 5) * .28 + (i > 4 ? .14 : 0)], .13, i % 2 ? 'pale' : 'oak'); for (let i = 0; i < 6; i++) b.box(-1.8 + i * .7, 0, 1.4, .6, .4, .45, 'hewn', 'tufa'); }
};
const WORKS = new Set(['tent', 'cart', 'wagon', 'coaster', 'smack', 'stack']);
/** For machines without forged surfaces: the builder's own colours, which are stored as their square roots. */
export function plainWork(finish = null) {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  // Movable furnishings share this material without the baked mapping.
  material.defaultAttributeValues = { workUV: [0, 0, 0] };
  material.onBeforeCompile = s => {
    let colour = 'diffuseColor.rgb*=vColor.rgb*vColor.rgb*.62;';
    if (finish) {
      Object.assign(s.uniforms, finish);
      s.vertexShader = 'attribute vec3 workUV; varying vec3 vWork;\n' +
        s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWork=vec3(workUV.xy/16384.,workUV.z);');
      s.fragmentShader = 'varying vec3 vWork;\n' + finishGLSL + s.fragmentShader;
      colour += 'diffuseColor.rgb*=finishColour(vWork.xy,int(vWork.z+.5)-1,.85);';
    }
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', colour);
  };
  material.customProgramCacheKey = () => finish ? 'happenings/finished' : 'happenings/plain';
  return material;
}
/** The shape of a thing by name, with its plain twin for machines that need it. */
export const thingShape = (name, style, seed) => WORKS.has(name) ? workShape(name, style) : madeOf(THINGS[name] ?? waysideDraw(name), style, seed);
export const THING_NAMES = Object.freeze(Object.keys(THINGS));


const WARES = { wine: 'packs', oil: 'packs', salt: 'sacks', cloth: 'wares', finecloth: 'wares', dye: 'wares', tin: 'wares', copper: 'wares', amber: 'wares', wool: 'sacks', timber: 'timber' }, SAILCLOTH = { greek: ['#ffffff', '#6f93ad'], punic: ['#8c3f4a', '#d9a86a'], venetic: ['#c9b48e', '#a8906a'], italic: ['#ffffff', '#b4543c'] };
/** Each scene in metres about its spot. `k` puts things and people there; `h` is the happening. */
/** Where the ground before a house begins, counted from the middle of it. */
const BEFORE_A_DOOR = 6.9;
export const SCENES = {
  ...FEAST_SCENES,
  // Dealers from other towns sit behind what they have brought, each with his beast and a customer or two.
  pedlars(k, h) {
    h.who.forEach(({ speech, good }, i) => {
      const x = (i - (h.who.length - 1) / 2) * 6.4; k.put('awning', x, -1.5, 0, { w: 4.2, d: 3 }); k.put(WARES[good] ?? 'wares', x, -.9); k.man(x - .5, -2.1, 0, { clip: 'sermo', speech, of: 'dealer', caller: h.callers[i] });
      k.man(x + .7, -2.3, .3, { clip: 'haul', speech }); k.beast('mule', x + 1.9, -3.6, 1.6, true); k.man(x - .9, .9, Math.PI, { as: 'woman', clip: 'listen' }); k.man(x + .4, 1, Math.PI, { clip: 'clap' }); if (i % 2) k.man(x + 1.3, 1.2, Math.PI, { as: 'child' });
    });
  },
  // A people from across the border: their loads set down on the bare ground, what they drove before them, their mules, and the town come to look.
  hillfolk(k, h) {
    h.folk.forEach(({ speech, goods }, i) => {
      const x = (i - (h.folk.length - 1) / 2) * 9;
      goods.forEach((good, j) => { const u = x - 1.8 + j * 3.6; if (good === 'meat') k.flock(speech === 'gallic' ? 'pig' : 'sheep', 6, u, -.4, 1.1); else k.put(WARES[good] ?? 'packs', u, -.6, 0, {}, i * 2 + j); });
      k.man(x - .6, -2, 0, { clip: 'sermo', speech }); k.man(x + .5, -2.3, .2, { clip: 'listen', speech }); k.man(x + 2.1, -2.5, -.3, { as: 'woman', clip: 'listen', speech }); k.man(x - 2.4, -2.4, .4, { clip: 'haul', speech });
      for (const s of [-1, 1]) k.beast('mule', x + s * 1.7, -4.1, 1.6, true); k.man(x - .7, 1.4, Math.PI, { as: 'citizen', clip: 'listen' }); k.man(x + .6, 1.6, Math.PI, { as: 'woman', clip: 'sermo' }); k.walk(x + 1.8, 3.4, x + 1.4, .9, { holds: 'pot' });
    });
  },
  // A foreign master ashore: his awning, samples of the cargo, the crew carrying up from the ship.
  captain(k, h) {
    h.who.forEach(({ speech, good, sells }, i) => {
      const x = (i - (h.who.length - 1) / 2) * 7; k.put('awning', x, -.4, 0, { w: 4.6, d: 3.2, hues: SAILCLOTH[speech] }); k.put(sells ? WARES[good] ?? 'packs' : 'measure', x, .5); k.man(x - .5, -.9, 0, { as: speech === 'greek' ? 'citizen' : 'man', clip: 'sermo', speech, of: 'dealer', caller: h.callers[i] });
      k.man(x + .8, -1, -.2, { clip: 'listen', speech }); k.man(x - .2, 1.9, Math.PI, { as: 'citizen', clip: 'listen' }); for (let j = 0; j < 3; j++) k.walk(x - 1.8 + j * .8, 2.4, x - 2 + j * 1.2, -4.6, { holds: sells ? 'pot' : 'sack', speech });
    });
    let n = 0; for (const [x, z] of [[0, -12], [9, -13], [-10, -13], [-2, -20], [12, 12], [-12, 12], [0, 14]]) if (n < h.who.length && k.afloat(x, z)) { k.ship(x, z, 1.35 + k.r(n) * .4); n++; }
  },
  // Men from a hungry town with empty carts.
  drover(k, h) {
    k.put('cart', -1.8, 0, .2); k.beast('ox', -2.3, 4, .2); k.beast('ox', -1.3, 4, .2); k.put('cart', 2.4, -.6, -.1); k.beast('mule', 2.4, 3.2, -.1); k.man(.2, -1.6, 0, { clip: 'sermo', of: 'dealer', caller: h.callers[0] }); k.man(-.7, -2.7, .5, { as: 'citizen', clip: 'listen' }); k.man(1, -2.2, -.4, { clip: 'listen' }); k.man(.9, 1.2, 2.8, { as: 'woman' });
  },
  // Families under what they could bring: tents of blankets, carts, cooking fires, and children everywhere.
  refuge(k, h) {
    const n = Math.round(4 + 3 * h.size); for (let i = 0; i < n; i++) { const a = i * 2.4, d = 3.4 + Math.sqrt(i) * 3.6, x = Math.sin(a) * d * 1.3, z = Math.cos(a) * d; if (i % 3 === 2) k.put('cart', x, z, a, { load: i % 2 ? 'sacks' : 'hides' }); else k.put('awning', x, z, a, { w: 2.8, d: 2.2, hues: ['#b8a888', '#8f8066'] }); if (i % 3 === 0) { k.put('smudge', x * .6, z * .6, a); k.smoke(x * .6, z * .6, .35, 4); } if (i % 4 === 2) k.beast('ox', x + 2, z + 1.2, a); }
    for (let i = 0; i < 14 + 10 * h.size; i++) { const a = k.r(i + 60) * 6.3, d = 2 + k.r(i + 90) * (5 + 2.4 * h.size); k.man(Math.sin(a) * d * 1.3, Math.cos(a) * d, k.r(i + 120) * 6, { as: ['woman', 'child', 'man', 'woman', 'child'][i % 5], clip: i % 4 ? 'listen' : 'sermo', wakes: i % 5 === 0 }); }
    k.walk(-6, 8, -1, -9, { as: 'woman', holds: 'pot' }); k.walk(5, 8, 1, -9, { as: 'woman', holds: 'pot' }); k.walk(-3, 3, 7, -3, { as: 'child' });
  },
  // Two maniples in column of route, five abreast, their mules and waggon behind them, passing the town and gone.
  column(k, h) {
    const half = (h.wide ?? 12) * 5 + 4, long = half * 2, pace = 1.25 / long, men = k.most(80); k.march(0, 0, pace, long, half, 'standard');
    for (let i = 0; i < men; i++) k.march(3 + Math.floor(i / 4) * 1.7, (i % 4 - 1.5) * 1.05, pace, long, half, i % 40 === 0 ? 'citizen' : 'soldier');
    for (let i = 0; i < 5; i++) { const back = 6 + Math.ceil(men / 4) * 1.7 + i * 3.6; k.march(back, i % 2 ? .9 : -.9, pace, long, half, 'mule'); k.march(back - .3, i % 2 ? 2 : -2, pace, long, half, 'man'); }
    for (let i = 0; i < 6; i++) k.man(-4 + i * 1.6, -3.6 - (i % 2) * .5, 0, { as: ['child', 'man', 'woman'][i % 3], clip: i % 2 ? 'clap' : 'listen' });
  },
  // Two of them have ridden up to look; nobody goes near.
  watchers(k) { for (const [x, z, t] of [[-1.6, 0, 0], [1.2, .7, .3]]) { k.beast('mule', x, z, t); k.man(x + .8, z + .2, t, { as: 'hunter' }); } k.man(-3.4, 1.4, .2, { as: 'hunter', clip: 'listen' }); k.put('smudge', 3.6, 2.2); k.smoke(3.6, 2.2, .3, 3); },
  horizon(k, h) { for (const way of h.ways) k.edge(way, () => { for (const [x, s] of [[0, 1], [24, .7], [-31, .55]]) k.plume(x, s); }); },
  crier(k) { k.put('chair', -1.8, -2.6); k.man(0, -2.4, 0, { clip: 'contentio', as: 'citizen', of: 'crier' }); audience(k, 9, 0, -2.4, 3, i => i % 4 ? 'listen' : 'sermo'); },
  queue(k, h) { k.put('measure', 0, -3.2); k.put('sacks', -3.4, -3.6); k.man(0, -4.1, 0, { clip: 'sermo' }); k.man(-1.5, -3.4, .6, { as: 'soldier' }); queue(k, Math.round(8 + 8 * h.size), 0, -2.1); },
  stores(k) { k.put('sacks', -2, -2.6); k.put('sacks', 2.4, -1.4, .7); k.put('timber', 1.6, 2.8); k.walk(-2.6, -4, -2.4, 1.6, { holds: 'sack' }); k.walk(2.9, .4, 2.6, -4, { holds: 'sack' }); k.man(.2, -1, 2.4, { clip: 'haul' }); k.man(-.8, .4, -.8, { clip: 'sermo', as: 'citizen' }); },
  flight(k) { k.put('cart', -1.6, 0, .3, { load: 'hides' }); k.beast('ox', -2.1, 4, .3); k.beast('ox', -1.1, 4, .3); k.put('packs', 2.4, -2.4); for (let i = 0; i < 9; i++) k.walk(1 + (i % 3) * 1.1, 4.6 - Math.floor(i / 3) * 1.4, .4 + (i % 3) * 1, -4.4 - Math.floor(i / 3), { as: ['man', 'woman', 'child'][i % 3], holds: i % 2 ? 'sack' : null }); k.flock('sheep', 5, 3, 2, 2); k.man(-3.6, -3.6, .9, { as: 'soldier' }); k.man(3.9, -3.9, -.9, { as: 'soldier' }); },
  feast(k) { k.put('feast', 0, .2); k.put('altar', 0, -4.1); k.smoke(0, -4.1, 1.5); k.man(1.3, -3.9, -1.4, { clip: 'sermo', as: 'citizen' }); for (const z of [-1.95, -.25, .35, 2.1]) for (let i = 0; i < 4; i++) k.man(-2.1 + i * 1.4 + k.r(i + z * 9) * .3, z, z === -1.95 || z === .35 ? 0 : Math.PI, { clip: i % 3 ? 'sermo' : 'clap', as: i % 3 === 1 ? 'woman' : 'man' }); k.man(-4, 2.6, 2, { clip: 'acclaim' }); k.man(4, 2.9, -2.2, { clip: 'cheer' }); },
  shrine(k) { k.put('shrine', 0, -.6); k.man(3.6, .4, -1.6, { clip: 'haul' }); k.man(-2.5, 2.8, 2.6, { clip: 'hoe' }); k.walk(-3.4, 3.6, 2.6, 2.7, { holds: 'pot' }); k.man(1.2, 3.8, Math.PI, { clip: 'sermo', as: 'citizen' }); },
  hail(k) { for (const [x, z] of [[0, 0], [10, 0], [0, 10], [-10, 0]]) if (k.on(x, z, 'field')) k.put('hail', x, z, 0, {}, Math.abs(x + z) + 1); k.man(-1, .6, .4, { clip: 'listen' }); k.man(.7, 1.3, 2.4, { clip: 'fist' }); k.man(1.5, .2, -1.2, { as: 'woman' }); k.man(-4, -2, 1, { clip: 'hoe' }); },
  locusts(k) { k.swarm(0, 0, 16); for (const [x, z] of [[-4, -3], [4, 2], [8, -5]]) { k.put('smudge', x, z); k.smoke(x, z, .4); } for (let i = 0; i < 8; i++) k.walk(-6 + i * 1.7, 4 - (i % 3) * 3, -5 + i * 1.7, -3 + (i % 2) * 4, { as: i % 3 === 2 ? 'woman' : 'man' }); k.man(2, -2, 1, { clip: 'clap' }); k.man(-2, 1, 4, { clip: 'cheer' }); },
  wolves(k) { for (let i = 0; i < 4; i++) k.beast('wolf', 9 + i * 1.8, -8 + (i % 2) * 2.2, 3.8 + k.r(i) * .5); k.flock('sheep', 7, -3, 3, 3); for (let i = 0; i < 4; i++) k.man(2 + i * 1.3, -1.5 - i * .5, 2.5, { as: i % 2 ? 'hunter' : 'man', clip: i % 2 ? null : 'fist' }); },
  wreck(k) { k.put('wreck', 0, -5.4); k.put('jetsam', -1.6, 1.6); k.put('smudge', 3, 2.2); k.smoke(3, 2.2, .3); k.walk(-1, -3, -1.6, 1.4, { holds: 'pot' }); k.walk(1.6, -3.4, 1.2, 3, { holds: 'sack' }); for (let i = 0; i < 3; i++) k.man(2.2 + i * .8, 3.3, Math.PI, { clip: 'listen' }); k.man(-3.6, 2.6, 1.4, { as: 'soldier' }); k.man(-.4, 3.4, Math.PI, { clip: 'sermo', as: 'citizen' }); },
  ships(k) { let n = 0; for (const [x, z] of [[-6, -13], [5, -15], [14, -12], [-15, -15], [-3, -24], [10, -25]]) if (n < 4 && k.afloat(x, z)) { k.ship(x, z, .3 * (k.r(n) - .5)); n++; } for (let i = 0; i < 5; i++) k.man(-2 + i * .9, -3.4 + (i % 2), i % 2 ? Math.PI : 0, { clip: i % 2 ? 'listen' : 'sermo' }); k.put('packs', 2.6, -2.8); k.walk(-3.5, -3.6, -3, 3, { holds: 'sack' }); },
  players(k) { k.put('cart', -5.6, -2, 1.2, { load: 'hides' }); k.beast('mule', -6, 2.4, .3); k.put('trestle', 0, -3); k.man(-.8, -3, .3, { clip: 'contentio', lift: 1.02, of: 'player' }); k.man(1, -3.2, -.4, { clip: 'fist', lift: 1.02, of: 'player' }); k.man(2.9, -1.6, -.3, { clip: 'sermo', of: 'player' }); audience(k, 24, 0, -3, 3.6, i => i % 5 ? 'listen' : 'clap'); },
  play(k) { k.put('stage', 0, -2.4); k.man(-1.4, -4, .3, { clip: 'contentio', lift: 1.12, of: 'player' }); k.man(1.2, -4.3, -.5, { clip: 'sermo', lift: 1.12, of: 'player' }); k.man(2.8, -4, -.7, { lift: 1.12, as: 'woman', of: 'player' }); for (const x of [-3, 3]) k.put('seats', x, 3.4); audience(k, 48, 0, -2.6, 5, i => i % 4 ? 'listen' : 'clap', 5); },
  circus(k, h) {
    // A course with its long sides along the ground it was given: beds of sand, a bank down the middle, posts, benches and the crowd.
    const L = (h.wide ?? 12) * 5 - 7, W = Math.min(18, (h.deep ?? 5) * 5 - 12), lane = (t, r = W) => { const side = 2 * (L - W), bend = Math.PI * r, all = side * 2 + bend * 2, s = ((t % 1) + 1) % 1 * all, m = L - W; if (s < side) return [-m + s, r, Math.PI / 2]; if (s < side + bend) { const a = (s - side) / r; return [m + Math.sin(a) * r, Math.cos(a) * r, Math.PI / 2 + a]; } if (s < side * 2 + bend) return [m - (s - side - bend), -r, -Math.PI / 2]; const a = (s - side * 2 - bend) / r; return [-m - Math.sin(a) * r, -Math.cos(a) * r, -Math.PI / 2 + a]; };
    const around = 4 * (L - W) + 2 * Math.PI * W, beds = Math.ceil(around / 6); for (let i = 0; i < beds; i++) { const [x, z] = lane(i / beds, W * .72); k.put('sand', x, z, i, {}, i % 3); }
    for (let x = -(L - W) + 4; x <= L - W - 4; x += 5.2) k.put('bank', x, 0); for (const e of [-1, 1]) k.put('meta', e * (L - W), 0, e > 0 ? 0 : Math.PI); k.put('counter', 0, 1.6); k.put('altar', -6, 1.7);
    const crowd = []; for (const e of [-1, 1]) for (let x = -L + 11; x <= L - 11; x += 10.6) { k.put('stand', x, e * (W + 5.4), e > 0 ? Math.PI : 0); for (let i = 0; i < 7; i++) crowd.push([x - 4.2 + i * 1.4, e * (W + 5.5 + (i % 3) * .82), e > 0 ? Math.PI : 0, .8 + (i % 3) * .48]); }
    const step = Math.max(1, crowd.length / k.most(90)); for (let i = 0; i < crowd.length; i += step) { const [x, z, turn, lift] = crowd[Math.floor(i)]; k.man(x + k.r(i) * .5, z, turn, { clip: ['listen', 'cheer', 'clap', 'acclaim', 'sermo'][Math.floor(k.r(i + 9) * 5)], lift }); }
    k.put('booth', -L + 3, W + 8); k.put('booth', L - 3, W + 8); if (k.day < h.from + 3) for (let i = 0; i < 4; i++) k.team(i, t => lane(t, W * (.58 + i * .1)), around);
  },
  assembly(k) { k.put('chair', 1.2, -5.4); k.man(0, -5.2, 0, { clip: 'stand', as: 'citizen' }); audience(k, 60, 0, -6, 4, i => ['sermo', 'listen', 'clap', 'stand', 'contentio'][i % 5], 6); },
  poll(k, h) { k.put('ropes', 0, -1); if (!h.spoken) k.put('baskets', 0, -1); for (const x of [-2, 0, 2]) { queue(k, 8, x, -4); k.man(x + .5, -5.9, -.4, { as: 'citizen', clip: 'listen', lift: .55 }); } audience(k, 15, 0, -2, 7, 'sermo', 1); },
  camp(k, h) {
    // Tents in rows inside a bank and stakes, a street down the middle and the standards at its head (Polybius 6.27–32).
    const X = (h.wide ?? 3) * 5 - 1.6, Z = (h.deep ?? 2) * 5 - 1.6; for (let x = -X + 3; x <= X - 2; x += 5.4) for (let z = -Z + 3; z <= Z - 2; z += 4.6) if (Math.abs(x) > 2.2) k.put('tent', x, z, x > 0 ? -Math.PI / 2 : Math.PI / 2);
    for (let x = -X + 5; x <= X - 4; x += 10) for (const e of [-1, 1]) if (e < 0 || Math.abs(x) > 4) k.put('rampart', x, e * Z, e > 0 ? 0 : Math.PI); for (let z = -Z + 5; z <= Z - 4; z += 10) for (const e of [-1, 1]) k.put('rampart', e * X, z, e * Math.PI / 2);
    k.put('standard', -.9, -Z + 3); k.put('standard', .9, -Z + 3); k.put('arms', -1.6, 1); k.put('arms', 1.6, 3); k.put('smudge', 0, 0); k.smoke(0, 0, .3); for (let i = 0; i < 14; i++) k.man(-X + 3 + k.r(i) * (2 * X - 6), -Z + 3 + k.r(i + 20) * (2 * Z - 6), k.r(i + 40) * 6, { as: i % 4 ? 'soldier' : 'man', clip: i % 4 ? null : 'sermo', wakes: i % 3 === 0 }); k.walk(-X, Z + 2, X, Z + 2, { as: 'soldier', wakes: true });
  },
  billet(k) { k.put('standard', 0, -3.4); k.put('arms', -2.2, -2); k.put('packs', 2.4, -2.6); for (let i = 0; i < 12; i++) k.man(-2.7 + (i % 4) * 1.5, 1 + Math.floor(i / 4) * 1.1, Math.PI, { as: 'soldier' }); k.man(-.7, -1.4, .7, { as: 'citizen', clip: 'listen' }); k.man(.7, -1.6, -.8, { as: 'soldier' }); },
  quake(k) { k.put('rubble', 0, 6.6); k.put('shores', 0, 4.6); k.walk(-2.8, 7, -5.4, 6.2, { holds: 'pot' }); k.man(1.8, 8.2, Math.PI, { clip: 'hoe' }); k.man(-1.6, 8.6, Math.PI, { clip: 'haul' }); k.man(3.2, 7.4, -1.2, { as: 'woman', clip: 'listen' }); k.man(3.7, 7.9, -1.6, { as: 'child', clip: 'listen' }); },
  flood(k) { for (let x = -30; x <= 30; x += 5) for (let z = -15; z <= 15; z += 5) if (k.low(x, z) && k.r(x * 7 + z + 900) < .85) k.pool(x, z, 3.2 + k.r(x + z * 3 + 950) * 1.2); for (let i = 0; i < 3; i++) k.put('sacks', -4 + i * 3.4, 3, 0, {}, i); k.walk(-4, 5, 3, 3.6, { holds: 'sack' }); k.walk(4, 6, -2, 3.8, { holds: 'sack' }); k.man(1, 5.4, Math.PI, { clip: 'sermo', as: 'citizen' }); },
  sick(k, h) { for (const t of k.houses(Math.round(3 * h.size + 2))) k.at(t, () => k.put('cypress', 0, 5)); k.put('bier', 1.6, 6.8, .4); k.man(1.2, 8.4, Math.PI, { as: 'woman', clip: 'scorn' }); k.man(2.3, 8.2, Math.PI, { clip: 'listen' }); k.man(.2, 7.6, 2, { as: 'woman', clip: 'listen' }); if (h.size > 2) k.away(() => { k.put('pyre', 0, 0); k.smoke(0, 0, 1, 7); k.put('bier', -2.8, 1.4, .3); for (let i = 0; i < 4; i++) k.man(-2 + i * 1.3, 3.4, Math.PI, { clip: 'listen', as: i % 2 ? 'woman' : 'man' }); }); },
  table(k) { k.put('table', 0, -3); k.man(-.6, -3.9, 0, { clip: 'listen', as: 'citizen' }); k.man(.5, -3.9, 0, { clip: 'sermo' }); k.man(2.4, -3.3, -.4, { as: 'soldier' }); queue(k, 10, 0, -1.9); },
  muster(k) { k.put('standard', -2.8, -3.6); k.put('packs', 2.8, -3.2); for (let i = 0; i < 15; i++) k.man(-2.4 + (i % 5) * 1.05, -1 + Math.floor(i / 5) * 1.1, 0, { as: i % 5 === 4 ? 'man' : 'soldier' }); k.man(0, 3.6, Math.PI, { clip: 'contentio', as: 'soldier' }); for (let i = 0; i < 5; i++) k.man(4.1, -2 + i * 1.2, -Math.PI / 2, { as: i % 2 ? 'woman' : 'child', clip: i % 2 ? 'acclaim' : 'cheer' }); },
  porters(k) { k.put('sacks', -2, 1.6); k.put('packs', 2.4, 1.8); for (let i = 0; i < 4; i++) k.walk(-2.6 + i * 1.5, 1, -2 + i * 1.3, -4.4, { holds: i % 3 ? 'sack' : 'pot' }); k.man(.3, 2.8, Math.PI, { clip: 'sermo', as: 'citizen' }); },
  settlers(k) { k.put('wagon', -4.4, -1.6, .2); k.beast('ox', -4.6, 3, .2); k.beast('ox', -3.6, 3, .2); k.put('tent', 3.4, -4.4, 0); k.put('tent', 3.4, 1.6, 0); k.put('smudge', 0, 1); k.smoke(0, 1, .3); k.put('packs', -.2, -4); ring(k, 9, 0, 1, 1.9, 0, 5.8, (x, z, turn, i) => k.man(x, z, turn, { clip: i % 3 ? 'listen' : 'sermo', as: ['man', 'woman', 'child'][i % 3] })); k.walk(-1, -3, 4, 5, { holds: 'pot', as: 'woman' }); k.flock('sheep', 3, -1, 6, 1.6); },
  leaving(k) { k.put('cart', 0, 1, Math.PI, { load: 'sacks' }); k.beast('mule', 0, -3, Math.PI); for (let i = 0; i < 6; i++) k.walk(-1.8 + (i % 3) * 1.8, -4 - i * .3, -1.2 + (i % 3) * 1.2, 4.5, { as: ['man', 'woman', 'child'][i % 3], holds: i % 2 ? 'sack' : null }); },
  caravan(k) { for (let i = 0; i < 4; i++) k.beast('mule', -6 + i * 1.5, -2 + (i % 2) * .6, 1.4, true); k.put('packs', -4.6, 1.8); k.put('wares', 1, -.4); k.put('wares', 5.6, -.2); k.put('awning', 1, -.6); k.man(1, -2, 0, { clip: 'contentio', of: 'trader' }); k.man(5.4, -2, 0, { clip: 'sermo', of: 'trader' }); audience(k, 12, 2.6, -1.6, 3.2, i => i % 3 ? 'listen' : 'sermo', 2); },
  school(k) { k.put('awning', 0, -1.4, 0, { w: 4.6, d: 4 }); k.put('chair', 0, -3); k.man(0, -2.5, 0, { clip: 'sermo', of: 'master' }); k.put('seats', 0, -.6); for (let i = 0; i < 9; i++) k.man(-1 + (i % 3) * 1, -.3 + Math.floor(i / 3) * 1.1, Math.PI, { as: 'child', clip: i % 4 ? 'listen' : 'clap' }); k.man(2.6, 1.4, -2.2, { clip: 'listen' }); },
  survey(k) { k.put('groma', 0, 0); k.put('stakes', 0, -3.4); k.put('stakes', 4.6, 1, Math.PI / 2); k.man(.2, .8, Math.PI, { clip: 'listen', as: 'citizen' }); k.man(-3.4, -2.8, .6, { clip: 'haul' }); k.man(2.2, 2, -2.4, { clip: 'fist' }); k.man(3, 1.4, -1.2, { clip: 'scorn' }); k.walk(-4, -2.6, 4, -2.6, { holds: 'pole' }); },
  // Whoever you have come to see: they stand in a half circle and look at you. In a matter of the chest there is a table.
  meeting(k, h) {
    const out = h.where === 'home' ? BEFORE_A_DOOR : 0;
    if (h.prop && !out) k.put(h.prop, h.prop === 'groma' ? -1.32 : 0, .62);
    h.people.forEach((as, i, all) => { const a = (i - (all.length - 1) / 2) * .62; k.man(a, out - .35 + Math.abs(a) * .28, -a * .35, { of: 'guest', guest: h.guests?.[i], as, wakes: true, clip: i === 0 ? 'sermo' : 'listen' }); });
  },
  envoys(k) { for (let i = 0; i < 3; i++) k.beast('mule', 3.4 + i * 1.1, 2, 3.4, true); for (const x of [-1, 0, 1]) k.man(x, -.6, Math.PI, { of: 'envoy', clip: x ? 'listen' : 'sermo' }); for (const x of [-.8, .8]) k.man(x, -3.2, 0, { as: 'citizen', clip: x < 0 ? 'listen' : 'stand' }); k.put('packs', -3, .4); k.man(3, .4, 2.8, { of: 'envoy' }); audience(k, 6, 0, -2, 4.2, 'listen', 1); },
  lenders(k) { k.put('table', 0, -3, 0, { cloth: 'green' }); k.man(-.4, -3.9, 0, { as: 'citizen', clip: 'scorn' }); k.man(.7, -3.9, 0, { clip: 'listen' }); for (let i = 0; i < 7; i++) k.man(-2.1 + i * .7, -1.7 + (i % 2) * .8, Math.PI, { clip: ['fist', 'listen', 'sermo'][i % 3], as: i % 4 === 2 ? 'woman' : 'man' }); },
  protest(k, h) { audience(k, Math.round(12 + 9 * h.size), 0, -5, 3.4, i => ['fist', 'scorn', 'contentio', 'fist', 'stand'][i % 5], 4); k.man(0, -2, Math.PI, { clip: 'fist' }); },
  fullers(k) { k.put('cloths', 0, -1.4); for (let i = 0; i < 3; i++) k.man(-1.7 + i * 1.7, 1, Math.PI, { clip: 'clap', lift: .12 }); k.walk(-3.8, 2.6, 3.6, 2.8, { holds: 'sack' }); },
  captives(k) { k.put('block', 0, -3.2); k.man(-.4, -3.2, 0, { lift: .6, clip: 'listen', of: 'captive' }); k.man(1.2, -3, -.3, { lift: .6, clip: 'contentio', of: 'trader' }); for (let i = 0; i < 4; i++) k.man(-2.6 - i * .75, -3 + i * .2, .5, { clip: 'listen', of: 'captive', as: i % 3 === 1 ? 'woman' : 'man' }); k.man(-6, -2, .9, { as: 'soldier' }); audience(k, 10, 0, -3, 3.4, i => i % 3 ? 'listen' : 'scorn', 2); },
  sacrifice(k) { k.put('altar', 0, -2.4); k.smoke(0, -2.4, 1.5); k.man(0, -3.6, 0, { as: 'citizen', clip: 'acclaim' }); k.man(1.2, -3, -.8, { clip: 'listen' }); k.beast('ox', -2.2, -1.6, 1.2); k.man(-3.2, -1.4, 1.2, { clip: 'haul' }); for (let i = 0; i < 12; i++) k.man(-3 + (i % 6) * 1.2, .8 + Math.floor(i / 6) * 1.2, Math.PI, { as: i % 2 ? 'woman' : 'man', clip: i % 3 ? 'listen' : 'acclaim' }); },
  harvest(k) { k.put('stubble', 0, 0); if (k.on(10, 0, 'field')) k.put('stubble', 10, 0, 0, {}, 1); k.put('cart', 4.4, 3.4, 1.7, { load: 'hay' }); k.beast('ox', 8.4, 2.5, 1.7); k.beast('ox', 8.5, 3.5, 1.7); for (let i = 0; i < 5; i++) k.man(-3 + i * 1.6, -2 + (i % 2) * 2.4, k.r(i) * 6, { clip: i % 2 ? 'hoe' : 'haul', as: i % 3 === 2 ? 'woman' : 'man' }); k.walk(-3, 1, 3.4, 2.6, { holds: 'sheaf' }); },
  burial(k) { k.put('pyre', 0, -1.4); k.smoke(0, -1.4, 1.1, 6); k.put('bier', -2.8, .4, .2); for (let i = 0; i < 9; i++) k.man(-3 + (i % 5) * 1.4, 2 + Math.floor(i / 5), Math.PI, { as: i % 2 ? 'woman' : 'man', clip: i % 3 ? 'listen' : 'scorn' }); },
  roadworks(k) { k.put('timber', -1.6, -2); k.put('rubble', 2.4, 1.4, 0, {}, 3); for (let i = 0; i < 4; i++) k.man(.8 + (i % 2) * 2.6, .2 + Math.floor(i / 2) * 2.4, k.r(i) * 6, { clip: i % 2 ? 'hoe' : 'haul' }); k.walk(-3, -1, 2, 2.8, { holds: 'pot' }); k.man(-3.2, 2, 1.4, { clip: 'sermo', as: 'citizen' }); },
  family(k) { k.man(-.5, 6.1, 0, { as: 'citizen', clip: 'sermo' }); k.man(.4, 6.1, 0, { as: 'woman' }); for (let i = 0; i < 6; i++) k.man(-1.8 + i * .72, 7.9 + (i % 2) * .6, Math.PI, { clip: i % 2 ? 'clap' : 'acclaim', as: i % 3 === 1 ? 'woman' : 'man' }); }
};

/** How far the boards of a landing and the top of a mole lie over the ground, in metres: they are walked on, not under. */
const DECK = { landing: 1.2, harbor: 1.25 };
/** The kit a scene is built with, for `h` in the town of a `town` of tools lent by scene-activity.js. */
export function stageHappening(h, town) {
  const { actor, person, beast, part, ground, tile, economy, hues, homes, away } = town, M = .1, share = economy ? .28 : 1;
  let x0 = h.x, z0 = h.z, turn0 = h.turn;
  const r = n => noise(h.seed + 17, Math.round(n * 10)), at = (x, z) => { const c = Math.cos(turn0), s = Math.sin(turn0); return [x0 + (x * c + z * s) * M, z0 + (-x * s + z * c) * M]; };
  const stood = (x, z) => { const [u, v] = at(x, z), t = tile(u, v); return t && t.terrain !== 'water' && !(t.building && !['forum', 'market', 'pasture', 'necropolis'].includes(t.building.type) && t.id !== h.tile) ? [u, v] : null; };
  const deck = (u, v) => { const t = tile(u, v); return t && Math.max(Math.abs(u - t.x - .5), Math.abs(v - t.y - .5)) < .45 ? DECK[t.building?.type] ?? 0 : 0; };
  const about = { happening: h }; let folk = 0;
  const load = (a, holds) => { if (a.small) return; if (holds === 'pot') part(a, 'pot', 'pot', .072, .16, .02, .2, .2, .2).body = true; else if (holds === 'sack') part(a, 'sphere', 'crop', .03, .285, -.05, .04, .05, .034); else if (holds === 'sheaf') part(a, 'cone', 'crop', 0, .33, -.03, .06, .2, .05, 1.3); else if (holds === 'pole') part(a, 'cylinder', 'timber', .06, .22, 0, .006, .5, .006); else if (holds === 'pipes') for (const s of [-1, 1]) part(a, 'cylinder', 'timber', s * .012, .27, .07, .003, .09, .003, 1.1, 0, s * .16); };
  const DRESS = ['linen', 'ochre', 'wool', 'red', 'sage', 'tunicBlue'], stand = (kind, u, v, { as = 'man', of = null, holds = null, ...more }) => {
    if (r(folk++ + 300) > share && of === null && as !== 'citizen') return null;
    const a = actor(kind, u, v, { ...about, moving: false, human: true, ...more }), seed = Math.floor(r(folk + 100) * 997); a.seed = seed; if (as === 'hunter') a.culture = 'brigand'; const hue = { white: 'linen', dark: 'wool', gay: ['red', 'ochre', 'sage', 'tunicBlue'][seed % 4] }[a.dress];
    // The close figure supplies a jar tied to its own skeleton.
    a.carriesJar = holds === 'pot' && as !== 'child';
    a.small = as === 'child'; person(a, hue ?? (of === 'envoy' ? 'sage' : of === 'player' ? 'red' : of === 'captive' ? 'wool' : DRESS[seed % 6]), as === 'hunter' ? 'warrior' : as); load(a, holds); return a;
  };
  const k = {
    r, day: town.day, most: n => Math.max(6, Math.round(n * share)),
    put(name, x, z, turn = 0, style = {}, seed = 0) { const [u, v] = at(x, z), t = tile(u, v); if (t) town.put(name, { hues, ...style }, 1 + (h.seed + seed) % 3, u, ground(u, v) + deck(u, v) * M, v, turn0 + turn, life(h.seed + folk++, 2, 100, .5)); },
    man(x, z, turn, how = {}) { const p = stood(x, z); return p && stand('bystander', p[0], p[1], { face: turn0 + turn, clip: how.clip ?? 'stand', ...how, lift: (how.lift ?? 0) + deck(...p) }); },
    walk(x, z, u, v, how = {}) { const a = stood(x, z), b = stood(u, v); return a && b && stand('porter', a[0], a[1], { ax: b[0], az: b[1], lift: Math.min(deck(...a), deck(...b)), ...how, leaps: how.leaps?.map(over => (over - x) / (u - x)) }); },
    beast(kind, x, z, turn, pack = false) { const p = stood(x, z); if (!p) return; const a = actor('bystander', p[0], p[1], { ...about, face: turn0 + turn, moving: false, scale: town.figure }); beast(a, kind); if (typeof pack === 'string') { a.decked = pack; part(a, 'foliage', 'leaf', 0, .24, .1, .075, .05, .075).body = true; } else if (pack) for (const s of [-1, 1]) part(a, 'box', 'linen', s * .09, .27, 0, .05, .07, .18); },
    flock(kind, n, x, z, spread) { for (let i = 0; i < Math.ceil(n * share); i++) { const p = stood(x + (r(i + 400) - .5) * 2 * spread, z + (r(i + 420) - .5) * 2 * spread); if (p) beast(actor(kind, p[0], p[1], about), kind); } },
    smoke(x, z, y, puffs = 4) { const [u, v] = at(x, z), a = actor('smoke', u, v, { base: y * M }); for (let i = 0; i < puffs; i++) part(a, 'sphere', 'smoke', 0, i * .13, 0, .05, .045, .05); },
    /** A fire on the ground: `y` where its flames begin, `heat` how high they go. */
    fire(x, z, y = .2, heat = 1) { const [u, v] = at(x, z); for (let i = 0; i < 3 + heat; i++) { const a = actor('flame', u + (r(i + 640) - .5) * .06, v + (r(i + 660) - .5) * .06, { base: y * M, heat, scale: .3 }); part(a, 'cone', 'flame', 0, .2, 0, .11, .42, .11); part(a, 'cone', 'ember', 0, .12, 0, .06, .22, .06); } },
    swarm(x, z, n) { const [u, v] = at(x, z); for (let f = 0; f < n; f++) { const a = actor('bird', u, v, { cx: u + r(f + 500) * .8 - .4, cz: v + r(f + 520) * .8 - .4, r: .3 + r(f + 540) * .9, h: .12 + r(f + 560) * .45, speed: (.5 + r(f + 580) * .6) * (f % 2 ? 1 : -1) }); for (let i = 0; i < 14; i++) part(a, 'foliage', i % 3 ? 'leather' : 'crop', r(f * 14 + i + 600) - .5, (r(f * 14 + i + 730) - .5) * .45, r(f * 14 + i + 860) - .5, .02, .009, .028); } },
    pool(x, z, wide) { const [u, v] = at(x, z), t = tile(u, v); if (t) town.put('pool', {}, 1 + Math.floor(r(x + z) * 3), u, ground(u, v) + .012, v, r(x) * 6, life(1, 1), wide); },
    afloat(x, z) { const [u, v] = at(x, z); return [[0, 0], [.5, 0], [-.5, 0], [0, .5], [0, -.5]].every(([a, b]) => tile(u + a, v + b)?.terrain === 'water'); },
    ship(x, z, turn) { const [u, v] = at(x, z); town.put('coaster', { furled: true, load: 'jars', sheet: 'cream', band: 'red' }, 1, u, -.01, v, turn0 + turn, life(h.seed + folk++, 2, 100, .5)); },
    team(i, lane, around) { const a = actor('racer', x0, z0, { ...about, lane: t => at(...lane(t)), pace: 9 / around * (1 + (r(i + 40) - .5) * .07), start: i * .012, bend: t => lane(t)[2] + turn0 }); for (const s of [-1, 1]) beast(a, 'mule', s * .1, .3); const from = a.parts.length; person(a, ['red', 'linen', 'sage', 'tunicBlue'][i], 'man'); for (const p of a.parts.slice(from)) { p.y += .07; p.z -= .06; } part(a, 'box', 'wood', 0, .09, -.06, .16, .02, .13); part(a, 'box', ['red', 'linen', 'sage', 'tunicBlue'][i], 0, .16, .02, .17, .12, .02); for (const s of [-1, 1]) part(a, 'cylinder', 'door', s * .1, .07, -.07, .07, .014, .07, 0, 0, Math.PI / 2); },
    // One of a column that passes along x and comes round again: `back` metres behind its head, `side` off its middle.
    march(back, side, pace, long, half, as) {
      const place = t => ((t % 1) + 1) % 1 * long - half, a = actor('racer', x0, z0, { ...about, human: as !== 'mule', pace, start: 1 - back / long, lane: t => at(place(t), side), bend: () => turn0 + Math.PI / 2 }); a.seed = Math.floor(r(folk++ + 100) * 997);
      if (as === 'mule') { beast(a, 'mule'); for (const s of [-1, 1]) part(a, 'box', 'linen', s * .09, .27, 0, .05, .07, .18); return; }
      person(a, 'red', as === 'standard' ? 'soldier' : as); if (as === 'standard') { part(a, 'cylinder', 'timber', .06, .3, 0, .007, .6, .007); part(a, 'box', 'red', .06, .52, 0, .1, .1, .008); }
    },
    /** Smoke of something burning miles off, `s` the measure of it. */
    plume(x, s) { const [u, v] = at(x, 0), a = actor('smoke', u, v, { base: .1, plume: s }); for (let i = 0; i < 18; i++) part(a, 'sphere', 'plume', (r(i + 40) - .5) * .5 * s, i / 18, (r(i + 60) - .5) * .5 * s, (.42 + r(i + 80) * .3) * s, (.36 + r(i) * .24) * s, .5 * s); },
    /** Draws at the edge of the map in the direction `way`. */
    edge([dx, dz], draw) { const { width: W, height: H } = town.map, reach = (a, b) => Math.min(W / 2 / Math.max(1e-6, Math.abs(a)), H / 2 / Math.max(1e-6, Math.abs(b))) - 1.5, keep = [x0, z0, turn0]; x0 = W / 2 + dx * reach(dx, dz); z0 = H / 2 + dz * reach(dx, dz); turn0 = Math.atan2(-dx, -dz); draw(); [x0, z0, turn0] = keep; },
    on: (x, z, terrain) => { const t = tile(...at(x, z)); return !!t && t.terrain === terrain && !t.building && !t.road; },
    low: (x, z) => { const t = tile(...at(x, z)); return !!t && t.terrain !== 'water' && !t.building && (t.elevation ?? 0) <= 1; },
    houses: n => homes(n, h.seed),
    /** Draws at the door of another house, or on open ground beyond the gate, and comes back. */
    at(t, draw) { const keep = [x0, z0, turn0]; ({ x: x0, z: z0, turn: turn0 } = town.door(t)); draw(); [x0, z0, turn0] = keep; },
    away(draw) { const t = away(); if (t) k.at(t, draw); }
  };
  SCENES[h.scene](k, h);
}
