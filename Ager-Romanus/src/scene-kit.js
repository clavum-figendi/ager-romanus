// Small tools with which the scenes of the town are furnished and peopled: happenings (scene-happenings.js) and feasts (scene-feasts.js).
// Things are drawn in metres with the builder's tools (domus.js); people are placed with the kit `k` of stageHappening.
export const sack = (b, x, y, z, k = 0) => b.turned(x, y, z, [[.24, 0], [.34, .2], [.32, .45], [.12, .6], [.13, .68]], 'linen', ['cream', 'pale', 'mud'][k % 3], b.fine ? 10 : 5);
export const bench = (b, x, z, long, turn = 0) => b.within(x, 0, z, turn, w => { w.box(0, .4, 0, long, .06, .34, 'wood', 'pale', { grain: 1, under: true }); for (const e of [-1, 1]) w.box(e * long * .4, 0, 0, .07, .4, .28, 'wood', 'oak'); });
export const table = (b, x, z, long, wide = .75, cloth = null) => { b.box(x, .72, z, long, .06, wide, 'wood', 'oak', { grain: 1, under: true }); for (const e of [-1, 1]) for (const f of [-1, 1]) b.box(x + e * long * .43, 0, z + f * wide * .36, .07, .72, .07, 'wood', 'deep'); if (cloth) b.box(x, .5, z + wide / 2 + .01, long, .28, .02, 'linen', cloth); };
export const bowl = (b, x, y, z, paint = 'clay', r = .14) => b.turned(x, y, z, [[r * .4, 0], [r, .07], [r * .9, .08], [r * .3, .03]], 'clay', paint, b.fine ? 10 : 5);
export const heap = (b, x, z, r, h, stuff, paint) => b.turned(x, 0, z, [[r, 0], [r * .95, h * .3], [r * .65, h * .72], [r * .2, h * .97], [0, h]], stuff, paint, b.fine ? 13 : 6);

/** `n` places in a ring or half-ring at distance `r` from (x, z), each with the way to its middle. */
export const ring = (k, n, x, z, r, from, to, each) => { for (let i = 0; i < n; i++) { const a = from + (to - from) * (n > 1 ? i / (n - 1) : .5), d = r * (.88 + .24 * k.r(i + 700 + r * 10)); each(x + Math.sin(a) * d, z + Math.cos(a) * d, a + Math.PI, i); } };
/** People standing about a middle, in `rows` half rings opening towards +z. */
export const audience = (k, n, x, z, near, clip, rows = 3) => { const each = Math.ceil(n / rows); for (let j = 0; j < rows; j++) ring(k, each, x, z, near + j * 1.15, -1.05, 1.05, (a, b, turn, i) => k.man(a, b, turn, { clip: typeof clip === 'function' ? clip(i + j * each) : clip })); };
export const queue = (k, n, x, z) => { for (let i = 0; i < n; i++) k.man(x + Math.sin(i * .9) * .3 + (i > 7 ? (i - 7) * .8 : 0), z + Math.min(i, 7) * .92, i > 7 ? -Math.PI / 2 : Math.PI, { clip: i % 4 === 1 ? 'clap' : 'listen', as: i % 3 === 1 ? 'woman' : i % 7 === 5 ? 'child' : 'man', holds: i % 2 ? 'pot' : null }); };
