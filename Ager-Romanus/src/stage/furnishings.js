// What stands on the two great stages, drawn with the builder's tools: the turning posts and benches of a circus in a field, the
// colonnades, platform and painted front of a forum. Metres, facing +z. The things themselves are reconstructions; what
// is known of them is said where they are drawn.
import { spar } from '../works.js';

/** Cloth hung in a bay between two posts, sewn of strips. */
const hanging = (b, x, y, z, w, h, hues) => { const n = b.fine ? 8 : 2; for (let i = 0; i < n; i++) { const sag = k => .06 * Math.sin(k / n * Math.PI * 3); b.quad([x + i * w / n, y - h + .05 * Math.sin(i * 1.7), z + sag(i)], [x + (i + 1) * w / n, y - h + .05 * Math.sin((i + 1) * 1.7), z + sag(i + 1)], [x + (i + 1) * w / n, y, z], [x + i * w / n, y, z], 'linen', hues[Math.floor(i / 2) % hues.length]); } };
/** Leaves on a cord between two points, with a ribbon at each end. */
const garland = (b, a, c, sag = .28) => { const n = b.fine ? 9 : 3; for (let i = 0; i <= n; i++) { const t = i / n, y = a[1] + (c[1] - a[1]) * t - sag * Math.sin(Math.PI * t); b.shrub(a[0] + (c[0] - a[0]) * t, y - .1, a[2] + (c[2] - a[2]) * t, .1, 'green'); } };
/** The cloths of the place as an awning: two slopes or a sail between posts, its edge cut in scallops. */
export const awning = (w, d, high, hues, sag = .4) => b => {
  const n = b.fine ? 24 : 8, m = b.fine ? 7 : 2, p = (u, v) => [(u - .5) * w, high - sag * Math.sin(Math.PI * u) * Math.sin(Math.PI * v) - .04 * Math.sin(u * 34), (v - .5) * d];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) b.quad(p(i / n, (j + 1) / m), p((i + 1) / n, (j + 1) / m), p((i + 1) / n, j / m), p(i / n, j / m), 'linen', hues[Math.floor(i / n * 8) % hues.length]);
  for (let i = 0; i < n; i++) for (const v of [0, 1]) { const [x, y, z] = p(i / n, v), [u, t] = p((i + 1) / n, v); b.quad([x, y - .26, z], [(x + u) / 2, y - .36, z], [u, t, z], [x, y, z], 'linen', hues[(Math.floor(i / n * 8) + 1) % hues.length]); }
};

/** The turning post: three cones of wood on a half-round base, as every relief of a circus has them. */
export function meta(b) {
  b.turned(0, 0, 0, [[2.75, 0], [2.75, .18], [2.6, .26], [2.55, 1.26], [2.72, 1.36], [2.72, 1.5], [0, 1.5]], 'hewn', 'tufa', b.fine ? 40 : 14);
  for (const [x, z] of [[1.15, 0], [-.35, 1.2], [-.35, -1.2]]) { b.turned(x, 1.5, z, [[.62, 0], [.6, .25], [.54, .3], [.5, 1.4], [.4, 2.8], [.26, 4.1], [.13, 4.7]], 'wood', '#c79a5e', b.fine ? 20 : 9); for (const [y, r] of [[.3, .57], [1.4, .515], [2.8, .415], [4.1, .275]]) b.turned(x, 1.5 + y, z, [[r, 0], [r + .05, .05], [r + .05, .16], [r - .01, .2]], 'marble', 'bronze', b.fine ? 20 : 9); b.turned(x, 6.18, z, [[.12, 0], [.21, .16], [.22, .3], [.13, .52], [0, .62]], 'marble', 'bronze', b.fine ? 14 : 7); }
}
/** Two posts and a beam on which the count of the circuits hangs. */
export function counter(b) {
  for (const e of [-1, 1]) { b.box(e * 2.1, 0, 0, .7, .5, .7, 'hewn', 'tufa'); b.box(e * 2.1, .5, 0, .24, 4.1, .24, 'wood', 'oak'); spar(b, [e * 2.1, 3.7, 0], [e * 1.4, 4.6, 0], .06); b.turned(e * 2.1, 4.9, 0, [[.05, 0], [.12, .1], [.09, .22], [0, .3]], 'marble', 'bronze', 9); }
  b.box(0, 4.6, 0, 5.2, .16, .5, 'wood', 'oak', { grain: 1, under: true }); b.box(0, 4.76, .2, 5.2, .1, .06, 'wood', 'red', { grain: 1 }); if (b.fine) for (const e of [-1, 1]) garland(b, [e * 2.1, 3.5, .15], [0, 4.55, .15], .35);
}
/** An altar with its hearth, dressed for a feast. */
export function altar(b) {
  b.box(0, 0, 0, 1.9, .24, 1.5, 'hewn', 'tufa'); b.box(0, .24, 0, 1.45, .9, 1.05, 'marble', 'white'); b.box(0, 1.14, 0, 1.8, .16, 1.4, 'hewn', 'white'); for (const e of [-1, 1]) b.turned(e * .72, 1.3, 0, [[.09, 0], [.12, .08], [.1, .18], [0, .2]], 'marble', 'white', 10);
  b.turned(0, 1.3, 0, [[.42, 0], [.36, .08], [0, .13]], 'earth', 'soot', 12); for (let i = 0; i < 5; i++) spar(b, [Math.cos(i * 1.3) * .3, 1.34, Math.sin(i * 1.3) * .3], [Math.cos(i * 1.3 + 2.6) * .3, 1.48, Math.sin(i * 1.3 + 2.6) * .3], .035, 'soot'); for (const z of [-.56, .56]) garland(b, [-.66, 1.1, z], [.66, 1.1, z]);
}
/** A column that carries a figure. */
export const pillar = h => b => { b.box(0, 0, 0, 1.3, .3, 1.3, 'hewn', 'tufa'); b.box(0, .3, 0, 1, .26, 1, 'hewn', 'white'); b.turned(0, .56, 0, [[.4, 0], [.4, .1], [.32, .18], [.3, h * .4], [.25, h - .4], [.34, h - .24], [.36, h - .16]], 'marble', 'white', b.fine ? 20 : 8); b.box(0, h + .4, 0, .82, .14, .82, 'hewn', 'white'); };
/** The post of a figure in a public place, with its inscription. */
export function pedestal(b) { b.box(0, 0, 0, 1.3, .2, 1.3, 'hewn', 'tufa'); b.box(0, .2, 0, .95, 1.2, .95, 'marble', 'white'); b.box(0, 1.4, 0, 1.18, .15, 1.18, 'hewn', 'white'); if (b.fine) for (let i = 0; i < 4; i++) b.box(0, .62 + i * .16, .478, [.5, .66, .58, .3][i], .05, .012, 'hewn', 'soot'); }

/**
 * Benches of planks on a scaffold of poles, put up for the day as they were in forums and fields before there were stone
 * ones (Livy 1.35; Vitruvius 5.1.1–2). The seats rise towards -z; `tiers` of them, `hues` for the cloths hung in front.
 */
export const benches = (length, tiers, hues) => b => {
  const bays = Math.round(length / 3.3), step = length / bays, tones = ['pale', 'oak', '#e2cda8', '#cdb48c', 'pale', '#bfa27a'];
  for (let t = 0; t < tiers; t++) {
    const y = .75 + t * .48, z = -t * .82, boards = b.fine ? 2 : 1;
    for (let k = 0; k < boards; k++) for (let i = 0, x = -length / 2; x < length / 2 - .01; i++) { const w = Math.min(length / 2 - x, 3.3 + ((i * 7 + t * 5 + k * 3) % 4) * .5); b.box(x + w / 2, y - .035, z + (boards > 1 ? (k - .5) * .27 : 0), w - .02, .06, boards > 1 ? .25 : .52, 'wood', tones[(i * 3 + t * 2 + k) % 6], { grain: 1, under: true }); x += w; }
    b.box(0, y - .33, z + .42, length, .05, .3, 'wood', 'deep', { grain: 1, under: true });
    for (let i = 0; i <= bays; i++) b.post(-length / 2 + i * step, 0, z - .16, .055, y - .04, 'wood', i % 3 ? 'pale' : 'oak');
  }
  const top = .75 + (tiers - 1) * .48, back = -(tiers - 1) * .82 - .4;
  for (let i = 0; i <= bays; i++) { const x = -length / 2 + i * step; spar(b, [x, .2, .3], [x, top - .1, back + .2], .06, 'oak'); b.post(x, 0, back, .06, top + 1.05); if (b.fine && i < bays) { spar(b, [x, .15, back], [x + step, top, back], .04, 'pale'); if (i % 2) spar(b, [x + step, .2, .28], [x, .66, .28], .035, 'pale'); } }
  for (const y of [top + .5, top + .95]) b.box(0, y, back, length + .2, .07, .06, 'wood', 'oak', { grain: 1, under: true });
  b.box(0, .02, .75, length, .5, .05, 'wood', 'pale', { grain: 1 }); b.box(0, .52, .75, length, .45, .05, 'wood', 'oak', { grain: 1 }); b.box(0, .97, .75, length + .1, .06, .1, 'wood', 'deep', { grain: 1 });
  for (let i = 0; i < bays; i++) if (i % 3 !== 1) hanging(b, -length / 2 + i * step + .2, .93, .8, step - .4, .7, [hues[i % hues.length], hues[(i + 1) % hues.length]]);
};
/** The magistrates' platform by the course: a boarded floor, steps behind, posts for the awning, their folding chairs and the prizes on a table. */
export const tribunal = hues => b => {
  b.box(0, 0, 0, 13, 1.68, 6, 'wood', 'oak', { grain: 1 }); for (let i = 0; i < (b.fine ? 20 : 1); i++) b.box(0, 1.68, b.fine ? -2.85 + i * .3 : 0, 13.3, .13, b.fine ? .285 : 6.1, 'wood', ['pale', 'oak', '#dcc49c'][i % 3], { grain: 1 });
  for (let i = 0; i < 6; i++) b.box(4.6, 0, -3.2 - i * .3, 1.8, 1.7 - i * .28, .3, 'wood', 'pale', { grain: 1 }); for (const x of [-6.2, 0, 6.2]) for (const z of [-2.8, 2.8]) if (x || z < 0) { b.box(x, 1.8, z, .16, 3.4, .16, 'wood', 'oak'); b.turned(x, 5.2, z, [[.05, 0], [.13, .12], [.05, .3], [0, .42]], 'marble', 'bronze', 9); }
  for (const x of [-4.1, 0, 4.1]) hanging(b, x - 1.9, 1.7, 3.06, 3.8, 1.25, hues); b.box(0, 2.6, 2.95, 13, .08, .1, 'wood', 'oak', { grain: 1, under: true }); for (let i = 0; i <= 13; i++) b.post(-6.5 + i, 1.8, 2.95, .035, .8); for (const x of [-6.2, -2.1, 2.1]) garland(b, [x, 2.62, 3.05], [x + 4.1, 2.62, 3.05], .34);
  for (const x of [-2, 0, 2.1]) { for (const e of [-1, 1]) for (const z of [-.18, .18]) { spar(b, [x + e * .26, 1.81, -.2 + z], [x - e * .26, 2.28, -.2 + z], .025, 'bronze'); } b.box(x, 2.27, -.2, .6, .06, .46, 'linen', 'red'); }
  b.box(-4.6, 1.81, 1.6, 1.4, .8, .7, 'wood', 'oak', { grain: 1 }); hanging(b, -5.35, 2.64, 1.97, 1.5, .5, ['red', 'cream']); b.turned(-4.9, 2.61, 1.6, [[.1, 0], [.04, .06], [.05, .2], [.17, .3], [.19, .42], [.16, .4]], 'marble', 'bronze', 12); for (const x of [-4.5, -4.2]) b.turned(x, 2.61, 1.6, [[.12, 0], [.15, .03], [.15, .07], [.1, .06]], 'grass', 'leaf', 10); for (let i = 0; i < 4; i++) spar(b, [-4.4, 2.62, 1.45 + i * .06], [-3.7, 2.75 + i * .05, 1.4 + i * .1], .018, 'green');
};
/** A pedlar's stand under a scrap of cloth: melons, cups, loaves, garlands. */
export const booth = (hues, trade = 0) => b => {
  for (const x of [-1.2, 1.2]) for (const z of [-.7, .7]) b.post(x, 0, z, .04, z > 0 ? 2 : 2.35); const n = 6; for (let i = 0; i < n; i++) b.quad([-1.4 + i * 2.8 / n, 1.95, .95], [-1.4 + (i + 1) * 2.8 / n, 1.95, .95], [-1.4 + (i + 1) * 2.8 / n, 2.4, -.8], [-1.4 + i * 2.8 / n, 2.4, -.8], 'linen', hues[i % hues.length]);
  b.box(0, .74, .35, 2.3, .06, .8, 'wood', 'pale', { grain: 1, under: true }); for (const x of [-1, 1]) for (const z of [.05, .65]) b.box(x, 0, z, .07, .74, .07, 'wood', 'oak');
  for (let i = 0; i < (b.fine ? 14 : 5); i++) { const x = -1 + (i % 7) * .33, z = .16 + Math.floor(i / 7) * .34; if (trade === 0) b.turned(x, .8, z, [[.03, 0], [.12, .08], [.13, .14], [.07, .22], [0, .23]], 'clay', i % 3 ? 'green' : 'ochre', 9); else if (trade === 1) b.turned(x, .8, z, [[.05, 0], [.08, .05], [.1, .11], [.08, .1]], 'clay', i % 2 ? 'clay' : 'soot', 9); else b.turned(x, .8, z, [[.12, 0], [.14, .04], [.09, .08], [0, .09]], 'clay', 'ochre', 9); }
  b.jar(-1.5, 0, .2, .95); b.jar(1.55, 0, -.1, .85, 'rose'); b.turned(1.5, 0, .6, [[.24, 0], [.32, .3], [.28, .33], [.2, .1]], 'thatch', 'straw', 10);
};

/** Shafts by the manner of the place; each stands `h` high on (x, z). */
const SHAFTS = {
  tuscan: (b, x, y, z, h) => b.column(x, y, z, .24, h),
  doric: (b, x, y, z, h) => { const n = b.fine ? 18 : 7, R = .27; b.turned(x, y, z, [[R, 0], [R * .97, h * .35], [R * .8, h - .42], [R * .86, h - .38], [R * 1.4, h - .2], [R * 1.4, h - .16]], 'plaster', 'white', n); b.box(x, y + h - .16, z, R * 2.9, .16, R * 2.9, 'hewn', 'white'); },
  pier: (b, x, y, z, h) => { b.box(x, y, z, .5, h - .3, .5, 'plaster', 'white', { role: 1 }); for (let i = 0; i < 2; i++) b.box(x, y + h - .3 + i * .15, z, .56 + i * .1, .15, .56 + i * .1, 'hewn', 'white'); },
  post: (b, x, y, z, h) => { b.box(x, y, z, .4, .16, .4, 'hewn', 'tufa'); b.box(x, y + .16, z, .2, h - .34, .2, 'wood', 'oak'); b.box(x, y + h - .18, z, .7, .18, .24, 'wood', 'deep', { grain: 1 }); for (const e of [-1, 1]) spar(b, [x, y + h - .75, z], [x + e * .55, y + h, z], .05); }
};
/**
 * A side of the square: a covered walk behind columns, shops with rooms over them, and the roof behind. The line of the
 * columns is z = 0; the walk is 3.4 m deep. Which columns, and whether the roof is flat, is the custom of the place.
 */
export function portico(b, { length = 37, shafts = 'tuscan', flat = false, storeys = 2, dado = 'red', seed = 0 } = {}) {
  const y = .24, h = 3.2, wall = storeys > 1 ? 7.1 : 5.3, n = Math.round(length / 3.05), step = length / n, deep = 5.6;
  b.box(0, 0, -1.55, length + .9, .13, 4.4, 'hewn', 'tufa'); b.box(0, .13, -1.65, length + .5, .11, 4, 'hewn', 'white'); for (let i = 0; i <= n; i++) SHAFTS[shafts](b, -length / 2 + i * step, y, 0, h);
  b.box(0, y + h, 0, length + .5, .3, .38, shafts === 'doric' || shafts === 'pier' ? 'hewn' : 'wood', shafts === 'doric' || shafts === 'pier' ? 'white' : 'oak', { grain: 1, under: true });
  if (shafts === 'doric' && b.fine) for (let i = 0; i <= n * 2; i++) for (const u of [-.13, 0, .13]) b.box(-length / 2 + i * step / 2 + u, y + h + .32, .16, .09, .34, .08, 'plaster', 'blue');
  for (let i = 0; i <= n; i++) b.box(-length / 2 + i * step, y + h + .3, -1.7, .16, .2, 3.6, 'wood', 'oak', { under: true });
  const bays = Math.round(length / 4.1), wide = length / bays, gaps = [];
  for (let i = 0; i < bays; i++) { const x = i * wide, k = (i * 5 + seed) % 7; gaps.push(k === 3 ? [x + wide / 2 - .6, y, 1.2, 2.3, 'door'] : k === 5 ? [x + wide / 2 - .55, y, 1.1, 2.1, 'plank'] : [x + wide / 2 - 1.15, y, 2.3, 2.45, 'shop']); if (storeys > 1) for (const u of [.24, .68]) if ((i * 3 + u * 10 + seed) % 5 > .9) gaps.push([x + wide * u, 5.55, .62, .85, (i + seed) % 3 ? 'shutters' : 'window']); }
  b.within(-length / 2, 0, -3.4, 0, w => w.wall(length, wall, { dado, gaps })); b.within(length / 2, 0, -3.4 - deep, Math.PI, w => w.wall(length, wall, { dado: null, gaps: Array.from({ length: bays }, (_, i) => [i * wide + 1.4, wall - 1.5, .5, .55, 'window']) }));
  const rise = 1.35; for (const e of [-1, 1]) b.within(e * length / 2, 0, -3.4 - (e > 0 ? 0 : deep), e * Math.PI / 2, w => w.wall(deep, wall, { dado, gable: flat ? 0 : rise, gaps: [[deep / 2 - .3, wall - 1.7, .6, .8, 'shutters']] }));
  if (flat) { b.box(0, y + h + .5, -1.65, length + .5, .16, 3.8, 'daub', 'white', { under: true }); b.box(0, y + h + .66, .15, length + .5, .3, .22, 'plaster', 'white', { role: 1 }); b.deck(0, wall, -3.4 - deep / 2, length, deep); }
  else { b.lean(0, y + h + .52, -1.6, length, 3.6, 1.05, .5, .3); b.gabled(0, wall + .06, -3.4 - deep / 2, length, deep, rise); }
}
/** The council's house: a tall plain hall with steps, doors that shut and windows high up (Vitruvius 5.2). */
export function curia(b, { flat = false } = {}) {
  const W = 11, D = 9, h = 7.2; b.box(0, 0, 0, W + .9, .5, D + .9, 'hewn', 'tufa'); for (let i = 0; i < 3; i++) b.box(0, 0, D / 2 + .6 + i * .34, 4, .5 - i * .16, .36, 'hewn', 'white');
  b.block(0, .5, 0, W, D, h, { front: { gaps: [[W / 2 - 1.1, .02, 2.2, 3.7, 'door'], ...[.14, .43, .76].map(u => [W * u, 5.1, 1.05, 1.25, 'window'])] }, left: { gaps: [.2, .62].map(u => [D * u, 5, .9, 1.1, 'window']) }, right: { gaps: [.2, .62].map(u => [D * u, 5, .9, 1.1, 'window']) } }, { dado: 'red', foot: 1.4 });
  b.box(0, h + .32, 0, W + .3, .2, D + .3, 'hewn', 'white'); for (const e of [-1, 1]) b.turned(e * 1.9, .5, D / 2 + .35, [[.2, 0], [.2, .1], [.07, .2], [.06, 1.1], [.2, 1.25], [.22, 1.35], [.1, 1.34]], 'marble', 'bronze', 12);
  if (flat) { b.deck(0, h + .5, 0, W, D, 'white', .6); return; }
  b.within(0, 0, 0, Math.PI / 2, w => { for (const e of [-1, 1]) w.face([[e * D / 2, h + .5, e * W / 2], [e * D / 2, h + .5, -e * W / 2], [e * D / 2, h + 2.6, 0]].map(([x, y, z]) => w.v.clone().set(x, y, z)), 'plaster', 'white', { role: 1 }); w.gabled(0, h + .55, 0, D, W, 2.1, .7); });
}
/** The platform from which the people were addressed, `up` metres high: dressed stone with a moulding, five steps and, for a speech, a rail. */
export const platform = (up, speech) => b => {
  b.box(0, 0, -2.6, 8.5, .22, 4.7, 'hewn', 'tufa'); b.box(0, .22, -2.6, 8, up - .6, 4.2, 'stone', 'tufa'); b.box(0, up - .38, -2.6, 8.25, .12, 4.45, 'hewn', 'white'); b.box(0, up - .26, -2.6, 8.5, .24, 4.7, 'hewn', 'tufa'); for (let i = 0; i < (b.fine ? 14 : 1); i++) b.box(b.fine ? -3.9 + i * .6 : 0, up - .03, -2.6, b.fine ? .58 : 8.3, .035, 4.4, 'wood', ['pale', 'oak', '#dcc49c'][i % 3]);
  for (let i = 0; i < 5; i++) b.box(-4.95, 0, -4 + i * .34, 1.5, up - i * .29, .34, 'hewn', 'white');
  if (speech) { for (let i = -3; i <= 3; i++) if (Math.abs(i) > 1) { b.box(i * 1.24, up, -.62, .1, .85, .1, 'wood', 'oak'); b.turned(i * 1.24, up + .85, -.62, [[.04, 0], [.08, .07], [0, .16]], 'marble', 'bronze', 8); } for (const e of [1, -1]) for (const y of [.42, .8]) b.box(e * 3.1, up + y, -.62, 1.4, .07, .07, 'wood', 'oak', { grain: 1, under: true }); for (const e of [-1, 1]) garland(b, [e * 3.72, up + .78, -.56], [e * 2.48, up + .78, -.56], .2); }
  for (const x of [-5.6, -7.3]) b.box(x, 0, .4, .12, 2.35, .12, 'wood', 'oak'); b.box(-6.45, 2.3, .4, 2.1, .1, .3, 'wood', 'deep', { grain: 1, under: true });
  b.box(2.9, up + .72, -2.6, .95, .05, .58, 'wood', 'oak', { grain: 1, under: true }); for (const x of [2.55, 3.25]) for (const z of [-2.78, -2.42]) b.box(x, up, z, .06, .72, .06, 'wood', 'deep');
};
/** A mouth in the pavement with a round kerb, under which something is kept that lightning struck. */
export const puteal = b => { b.turned(0, 0, 0, [[.72, 0], [.72, .1], [.62, .16], [.6, .72], [.7, .8], [.7, .9], [.5, .9], [.5, .3]], 'marble', 'white', b.fine ? 24 : 9); if (b.fine) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; b.shrub(Math.sin(a) * .64, .42 - (i % 2) * .08, Math.cos(a) * .64, .07, 'green'); } };
/** Whitened boards on which the names of the candidates and the day's notices were painted. */
export const album = b => { for (const x of [-1.1, 1.1]) b.box(x, 0, 0, .1, 2.2, .1, 'wood', 'oak'); b.box(0, .8, .02, 2.2, 1.2, .06, 'plaster', 'white'); b.box(0, 2.05, 0, 2.6, .08, .4, 'wood', 'deep', { grain: 1, under: true }); if (b.fine) for (let i = 0; i < 7; i++) for (let k = 0; k < 3; k++) b.box(-.7 + k * .68, 1.86 - i * .14, .056, .3 + ((i * 5 + k * 3) % 5) * .055, .045, .01, 'hewn', k ? 'soot' : 'red'); };
/**
 * The front of a stage that was put up for the days of a play and taken down again: painted boards, three doors, thin
 * columns; an altar before the middle door (Plautus, Curculio 71; the wall paintings of such fronts are a little later).
 */
/** What the mimes played before: no painted house, only a curtain on two posts and a rope (Festus 458 L; Cicero, On the Consular Provinces 14). */
export const siparium = (up, hues) => b => {
  const z = -4.1, tall = 3.1, wide = 7.2;
  for (const e of [-1, 0, 1]) { b.box(e * wide / 2, up, z, .13, tall + .25, .13, 'wood', 'oak'); b.box(e * wide / 2, up, z, .5, .1, .5, 'wood', 'deep'); }
  b.box(0, up + tall, z, wide + .5, .1, .1, 'wood', 'deep', { grain: 1, under: true }); for (const e of [-1, 1]) hanging(b, e < 0 ? -wide / 2 + .1 : .12, up + tall - .02, z + .1, wide / 2 - .22, tall - .12, hues);
};
export const front = (up, hues) => b => {
  const z = -4.35, q = { grain: 1 }; b.within(-4.3, up, z + .05, 0, w => w.wall(8.6, 3.7, { paint: 'ochre', dado: 'red', foot: .75, gaps: [[1, .02, 1.05, 2.3, 'plank'], [3.65, .02, 1.3, 2.65, 'door'], [6.55, .02, 1.05, 2.3, 'plank']] })); b.box(0, 0, z - .15, 8.6, up + 3.7, .12, 'wood', 'oak');
  for (const [x, w] of [[-2.05, .8], [2.05, .8]]) { b.box(x, up + .85, z + .07, w, 2.1, .03, 'plaster', 'oxblood'); b.box(x, up + .95, z + .09, w - .2, 1.9, .02, 'plaster', 'blue'); b.turned(x, up + 1, z + .12, [[.05, 0], [.1, .08], [.05, .2], [.16, .5], [.14, .75], [.08, .8]], 'clay', 'ochre', 9); }
  for (const x of [-4.2, -3.1, -1.05, 1.05, 3.1, 4.2]) { b.turned(x, up, z + .5, [[.15, 0], [.15, .1], [.1, .18], [.085, 2.95], [.15, 3.08], [.16, 3.2]], 'wood', x % 2 > 1 ? 'cream' : '#ead9b4', b.fine ? 12 : 6); b.box(x, up + 3.2, z + .5, .34, .1, .34, 'wood', 'cream'); }
  b.box(0, up + 3.3, z + .5, 9, .32, .3, 'wood', 'red', q); for (let i = 0; i < (b.fine ? 22 : 5); i++) b.box(-4.3 + i * 8.6 / (b.fine ? 21 : 4), up + 3.64, z + .58, .2, .14, .2, 'wood', 'cream'); b.lean(0, up + 3.86, z + .1, 8.8, 1.1, .55, .3, .2);
  for (const x of [-1.05, 1.05]) b.face([[x - .9, up + 3.62, z + .7], [x + .9, up + 3.62, z + .7], [x, up + 4.2, z + .7]].map(p => b.v.clone().set(...p)), 'plaster', 'oxblood'); b.box(0, up, -3.1, .62, .72, .5, 'marble', 'white'); b.box(0, up + .72, -3.1, .74, .1, .62, 'hewn', 'white'); garland(b, [-.3, up + .68, -2.82], [.3, up + .68, -2.82], .14);
  for (const e of [-1, 1]) hanging(b, e * 4.55 - .5, up + 3.3, z + .55, 1, 2.9, hues);
};
