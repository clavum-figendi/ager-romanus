// The places where somebody stands before you: your atrium at the second hour, the council's hall, the forum, a temple, the
// landing, the gate and the fields. You are at the origin and look along +z; whoever speaks stands two steps and a half away.
// Lengths in metres. The rooms are types after Vitruvius and the houses of Cosa, Fregellae and Pompeii, not surveys of one.
import * as THREE from 'three';
import { openStage, LIGHTS, at, country, noise, paved, soils, townside, vec, plies, lay } from './set.js';
import { altar, album, booth, curia, portico, puteal } from './furnishings.js';
import { createFigures } from '../interior-figures.js';
import { temple, life } from '../building-ways.js';
import { workShape, spar } from '../works.js';
import { CLOTHS } from '../local-life.js';
import { noise as draw } from '../scene-model.js';
import { eraOf } from '../interior-plan.js';
import { WALLS, rng, sheet } from '../painted-walls.js';

const { PI } = Math, HALF = PI / 2;
const lit = (base, more) => Object.freeze({ ...base, ...more });
/** The light of each place. Within doors the sky does little and the sun comes through a hole. */
const LIGHT = Object.freeze({
  atrium: lit(LIGHTS.forum, { sun: [.24, .78, .6], colour: '#ffdcae', power: 9, fill: .2 }),
  curia: lit(LIGHTS.forum, { sun: [.8, .52, .26], colour: '#ffe2b8', power: 9, fill: .24 }),
  forum: lit(LIGHTS.forum, { sun: [.66, .5, -.42], power: 4.9 }),
  temple: lit(LIGHTS.forum, { sun: [-.74, .42, -.36], colour: '#ffcf96', power: 5 }),
  shore: lit(LIGHTS.games, { sun: [-.7, .4, -.3], sky: '#2a6aa8', power: 5 }),
  gate: lit(LIGHTS.games, { sun: [.7, .44, -.4], power: 4.9 }),
  field: lit(LIGHTS.games, { sun: [-.62, .36, -.34], power: 5.2 })
});

// ── Within doors ──
/** The clear height of a passage through a wall. */
const PASSAGE = 2.7;
/** Walls round a floor from (-w, z0) to (w, z1), seen from inside. `left`, `right` and `far` are their holes; the far wall is open between -gap and gap. */
function shell(b, { w, z0, z1, h, left = [], right = [], far = [], gap = 0, over = PASSAGE, paint = 'cream', dado = 'oxblood', foot = 1.25 }) {
  const long = z1 - z0, style = { paint, dado, foot };
  b.within(-w, 0, z1, HALF, x => x.wall(long, h, { ...style, gaps: left })); b.within(w, 0, z0, -HALF, x => x.wall(long, h, { ...style, gaps: right })); b.within(-w, 0, z0, 0, x => x.wall(w * 2, h, style));
  if (!gap) { b.within(w, 0, z1, PI, x => x.wall(w * 2, h, { ...style, gaps: far })); return; }
  b.within(w, 0, z1, PI, x => x.wall(w - gap, h, { ...style, gaps: far })); b.within(-gap, 0, z1, PI, x => x.wall(w - gap, h, { ...style, gaps: far }));
  b.within(gap, over, z1, PI, x => x.wall(gap * 2, h - over, { paint, dado: null })); b.box(0, over - .18, z1 + .04, gap * 2 + .5, .2, .34, 'wood', 'deep', { grain: 1, under: true });
  for (const e of [-1, 1]) b.box(e * (gap + .1), 0, z1 + .02, .2, over, .3, 'hewn', 'tufa');
}
const HOLE = [1.45, 4.5, 7.7], HOUSE_WALL = Object.freeze({ w: 4.5, z0: -2.6, z1: 11, h: 4.3, gap: .85, left: [[1.2, .02, 1.05, 2.25, 'door'], [4.4, .02, 1.05, 2.25, 'plank'], [8, .02, 1.05, 2.25, 'door']], right: [[4.3, .02, 1.05, 2.25, 'door'], [7.7, .02, 1.05, 2.25, 'plank'], [10.9, .02, 1.05, 2.25, 'door']] }), ROOF = 5.35;
/**
 * From about 200 BCE a house of means has painted walls, the First Style and later the Second: a sheet before each wall, cut
 * out round the frames of its doors. They are the sheets of the rooms that you walk through.
 */
function paintedWalls(stage, style, seed) {
  const { w, z0, z1, gap, left, right } = HOUSE_WALL, r = rng(seed * 2654435761 + 97), map = sheet(1024, 1536, (g, W, H) => WALLS[style](g, W, H, r)), stuff = new THREE.MeshStandardMaterial({ map, roughness: .82 }), hung = new THREE.Group(); map.anisotropy = 8;
  /** `along` is where on the wall this piece begins, so that the courses run through; `foot` how high it hangs. */
  const hang = (x, z, turn, long, { doors = [], along = 0, foot = 0 } = {}) => {
    const face = new THREE.Shape([[0, foot], [long, foot], [long, ROOF], [0, ROOF]].map(p => new THREE.Vector2(...p)));
    for (const [dx, , dw, dh] of doors) face.holes.push(new THREE.Path([[dx - .2, .001], [dx - .2, dh + .3], [dx + dw + .2, dh + .3], [dx + dw + .2, .001]].map(p => new THREE.Vector2(...p))));
    const g = new THREE.ShapeGeometry(face), { position: p, uv } = g.attributes; for (let i = 0; i < p.count; i++) uv.setXY(i, (along + p.getX(i)) / 4, p.getY(i) / 6);
    const wall = new THREE.Mesh(g, stuff); wall.position.set(x, 0, z).addScaledVector(new THREE.Vector3(Math.sin(turn), 0, Math.cos(turn)), .016); wall.rotation.y = turn; wall.receiveShadow = true; hung.add(wall);
  };
  const post = gap + .2; hang(-w, z1, HALF, z1 - z0, { doors: left }); hang(w, z0, -HALF, z1 - z0, { doors: right }); hang(-w, z0, 0, w * 2);
  hang(w, z1, PI, w - post); hang(post, z1, PI, post * 2, { along: w - post, foot: PASSAGE + .02 }); hang(-post, z1, PI, w - post, { along: w + post }); stage.scene.add(hung);
}
/** The atrium of a house of means: the roof falls to an opening over the basin, doors on both sides, the passage to the street ahead. */
function atrium(b) {
  const { w, z0, z1, h } = HOUSE_WALL, [x, n, f] = HOLE, open = h - .1, top = ROOF, X = w + .15;
  b.box(0, -.2, (z0 + z1) / 2, w * 2, .2, z1 - z0, 'signinum', '#b4c0ba'); shell(b, { ...HOUSE_WALL, h: ROOF });
  b.tiles([x, open, f], [-x, open, f], [-X, top, z1], [X, top, z1]); b.tiles([-x, open, n], [x, open, n], [X, top, z0], [-X, top, z0]); b.tiles([x, open, n], [x, open, f], [X, top, z1], [X, top, z0]); b.tiles([-x, open, f], [-x, open, n], [-X, top, z0], [-X, top, z1]);
  // Two great beams carry the roof, and two lesser ones between them: no columns (Vitruvius 6.3.1, the Tuscan kind).
  for (const z of [n, f]) b.box(0, h - .42, z, w * 2, .34, .28, 'wood', 'deep', { grain: 1, under: true }); for (const e of [-1, 1]) b.box(e * x, h - .36, (n + f) / 2, .24, .28, f - n, 'wood', 'deep', { under: true });
  for (let i = 0; i < 11; i++) for (const e of [-1, 1]) b.box(e * (w + x) / 2, h - .12 + .3, z0 + .7 + i * 1.22, w - x, .12, .12, 'wood', 'oak', { grain: 1, under: true });
  // The basin with its worn rim, and the marble table behind it where the bronze stands.
  const m = (n + f) / 2, d = f - n; for (const [bx, bz, bw, bd] of [[0, n + .16, x * 2, .32], [0, f - .16, x * 2, .32], [-x + .16, m, .32, d - .64], [x - .16, m, .32, d - .64]]) b.box(bx, 0, bz, bw, .11, bd, 'marble', 'tufa');
  b.quad([-x + .3, .03, f - .3], [x - .3, .03, f - .3], [x - .3, .03, n + .3], [-x + .3, .03, n + .3], 'marble', '#8fa39a');
  for (const e of [-1, 1]) b.turned(e * .52, 0, f + .62, [[.17, 0], [.19, .06], [.11, .16], [.09, .5], [.15, .68], [.17, .72]], 'marble', 'white', 12); b.box(0, .72, f + .62, 1.5, .08, .66, 'marble', 'white'); b.turned(.3, .8, f + .6, [[.08, 0], [.13, .12], [.12, .24], [.05, .34], [.07, .42]], 'marble', 'bronze', 12); b.turned(-.25, .8, f + .6, [[.05, 0], [.17, .05], [.2, .1], [.16, .08]], 'marble', 'bronze', 14);
  // The passage to the street, and the light at the end of it.
  for (const e of [-1, 1]) b.within(e * .85, 0, z1 + (e < 0 ? 3 : 0), e < 0 ? HALF : -HALF, k => k.wall(3, 3, { paint: 'ochre', dado: 'red', foot: 1.2 })); b.box(0, -.2, z1 + 1.5, 1.7, .2, 3, 'signinum', '#b4c0ba'); b.box(0, 2.72, z1 + 1.5, 1.8, .14, 3, 'wood', 'oak', { under: true });
  for (const e of [-1, 1]) for (const z of [z0, z1]) b.box(e * w, 0, z, .16, ROOF, .16, 'plaster', 'cream');
  // The shrine of the household gods, the strongbox bolted to the floor, the cupboards with the faces of the dead.
  b.within(w - .02, 0, 1.55, -HALF, k => { k.box(0, 0, .28, 1.05, .95, .5, 'plaster', 'white', { role: 1 }); k.box(0, .95, .28, 1.2, .08, .6, 'marble', 'white'); for (const e of [-1, 1]) k.column(e * .46, 1.03, .5, .045, 1.05); k.box(0, 2.08, .3, 1.2, .1, .56, 'hewn', 'white'); k.face([[-.62, 2.18, .57], [.62, 2.18, .57], [0, 2.52, .57]].map(p => k.v.clone().set(...p)), 'plaster', 'red'); k.box(0, 1.03, .06, .95, 1.05, .04, 'plaster', 'ochre'); for (const e of [-.22, 0, .22]) k.turned(e, 1.03, .28, [[.05, 0], [.035, .04], [.045, .14], [.035, .22], [.028, .28], [0, .33]], 'marble', 'bronze', 9); });
  b.box(-w + .5, 0, 1.3, .7, .62, 1.15, 'wood', 'deep'); b.box(-w + .5, .62, 1.3, .76, .08, 1.22, 'wood', 'oak'); for (const z of [.85, 1.3, 1.75]) for (const y of [.12, .32, .52]) b.turned(-w + .87, y, z, [[.035, 0], [.02, .025], [0, .03]], 'marble', 'bronze', 7);
  b.within(-w + .02, 0, 3.3, HALF, k => { for (let i = 0; i < 3; i++) { const u = -.62 + i * .62; k.box(u, 1.55, .12, .5, .66, .24, 'wood', 'oak'); k.box(u, 1.61, .25, .4, .54, .03, 'wood', i % 2 ? 'deep' : 'dark'); k.box(u, 1.44, .14, .46, .09, .22, 'marble', 'white'); } });
  b.box(3.4, 0, 9.3, .42, .42, 2.3, 'wood', 'oak'); b.box(-3.4, 0, 9.4, .42, .42, 2, 'wood', 'oak'); for (const [jx, jz, jh] of [[-3.95, 6.1, .95], [-3.7, 6.6, .85], [-4, 7, 1]]) b.jar(jx, 0, jz, jh);
}
/** Your table: tablets, a roll, the abacus, a lamp. It stands to one side, so that nobody has to speak across it. */
function table(b) {
  for (const x of [-.52, .52]) { spar(b, [x, 0, -.24], [x * .9, .7, .2], .03, 'deep'); spar(b, [x, 0, .24], [x * .9, .7, -.2], .03, 'deep'); } b.box(0, .7, 0, 1.35, .06, .68, 'wood', 'oak', { grain: 1, under: true });
  for (let i = 0; i < 4; i++) b.box(-.36 + (i % 2) * .04, .76 + i * .03, -.04, .3, .026, .22, 'wood', i % 2 ? 'dark' : 'oak'); b.box(.1, .76, .1, .36, .02, .26, 'wood', 'dark'); b.box(.1, .782, .1, .3, .006, .2, 'plaster', '#5a4a32');
  for (let i = 0; i < 3; i++) b.within(.42, .8 + (i > 1 ? .07 : 0), -.12 + (i % 2) * .09, 0, k => k.box(0, -.03, 0, .32, .06, .06, 'linen', 'cream', { grain: 1 })); b.turned(-.02, .76, -.2, [[.05, 0], [.06, .02], [.05, .05], [.02, .06]], 'clay', 'clay', 10);
}
/** The folding chair of a magistrate, without a back, or the plain chair of a man without office. */
const seat = office => b => { if (office) { for (const e of [-1, 1]) for (const s of [-1, 1]) { const p = [[-.3, 0], [-.23, .1], [-.02, .2], [.2, .32], [.28, .45]]; for (let i = 0; i < 4; i++) spar(b, [s * p[i][0], p[i][1], e * .19], [s * p[i + 1][0], p[i + 1][1], e * .19], .026, '#efe2c4'); } b.box(0, .44, 0, .62, .05, .46, 'linen', 'red'); b.box(0, .49, 0, .56, .05, .42, 'linen', 'oxblood'); } else { for (const x of [-.22, .22]) for (const z of [-.2, .2]) b.box(x, 0, z, .05, .46, .05, 'wood', 'oak'); b.box(0, .44, 0, .52, .05, .48, 'wood', 'oak', { under: true }); b.box(0, .46, -.23, .52, .5, .04, 'wood', 'oak'); } };
/** A stand of bronze with a lamp on it; the flame is lit apart. */
const lampstand = b => { for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2; spar(b, [0, .12, 0], [Math.sin(a) * .2, 0, Math.cos(a) * .2], .018, 'bronze'); } b.post(0, .1, 0, .016, 1.22, 'marble', 'bronze'); b.turned(0, 1.3, 0, [[.03, 0], [.11, .03], [.12, .05], [.08, .05]], 'marble', 'bronze', 12); b.turned(0, 1.35, 0, [[.05, 0], [.075, .025], [.06, .05], [.02, .06]], 'clay', 'clay', 10); };
/** A pan of coals on three feet. */
const brazier = b => { for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2 + .3; spar(b, [Math.sin(a) * .22, 0, Math.cos(a) * .22], [Math.sin(a) * .2, .5, Math.cos(a) * .2], .02, 'bronze'); } b.turned(0, .46, 0, [[.05, 0], [.24, .04], [.31, .16], [.33, .19], [.28, .17]], 'marble', 'bronze', 18); for (let i = 0; i < 9; i++) b.shrub(Math.sin(i * 2.4) * .15, .58, Math.cos(i * 2.4) * .15, .05, 'soot'); };
const HALL = Object.freeze({ w: 5, z0: -3, z1: 12.5, h: 6.2 });
/** The council's hall: benches along both walls, windows under the roof, the doors open on the square (Vitruvius 5.2). */
function hall(b) {
  const { w, z0, z1 } = HALL, h = HALL.h + .3, long = z1 - z0, high = [2, 5.6, 9.2, 12.6].map(x => [x, 4.1, 1.15, 1.35, 'window']);
  b.box(0, -.2, (z0 + z1) / 2, w * 2, .2, long, 'signinum', '#b8c4be'); for (let i = 0; i < 9; i++) b.box(0, .001, z0 + 1.2 + i * 1.7, w * 1.1, .004, .06, 'marble', 'white');
  // The windows are holes: the walls are built round them, so that the sun comes in.
  for (const e of [-1, 1]) b.within(e * w, 0, e < 0 ? z1 : z0, e < 0 ? HALF : -HALF, k => { const cuts = [0, ...high.flatMap(([x, , o]) => [x, x + o]), long]; k.wall(long, 4.1, { paint: 'cream', dado: 'oxblood', foot: 1.5 }); k.within(0, 5.45, 0, 0, q => q.wall(long, h - 5.45, { paint: 'cream', dado: null })); for (let i = 0; i < cuts.length; i += 2) k.within(cuts[i], 4.1, 0, 0, q => q.wall(cuts[i + 1] - cuts[i], 1.35, { paint: 'cream', dado: null })); for (const [x, y, o, t] of high) { k.box(x + o / 2, y - .1, .02, o + .3, .1, .24, 'hewn', 'white'); for (let j = 1; j < 4; j++) k.box(x + o * j / 4, y, -.08, .04, t, .04, 'wood', 'soot'); k.box(x + o / 2, y + t / 2, -.08, o, .04, .04, 'wood', 'soot', { grain: 1 }); } });
  b.within(-w, 0, z0, 0, k => k.wall(w * 2, h, { paint: 'cream', dado: 'oxblood', foot: 1.5 })); b.within(w, 0, z1, PI, k => k.wall(w - 1.2, h, { paint: 'cream', dado: 'oxblood', foot: 1.5 })); b.within(-1.2, 0, z1, PI, k => k.wall(w - 1.2, h, { paint: 'cream', dado: 'oxblood', foot: 1.5 })); b.within(1.2, 3.7, z1, PI, k => k.wall(2.4, h - 3.7, { paint: 'cream', dado: null }));
  b.box(0, 3.55, z1, 2.9, .25, .4, 'wood', 'deep', { grain: 1, under: true }); for (const e of [-1, 1]) b.within(e * 1.22, 0, z1 - .1, e * 1.9, k => k.box(e * -.6, 0, 0, 1.2, 3.5, .09, 'wood', 'oak'));
  for (const e of [-1, 1]) { for (let i = 0; i < 2; i++) { b.box(e * (3.35 + i * .95), 0, 4.6, .95, .22 + i * .3, 11, 'wood', 'oak'); b.box(e * (3.45 + i * .95), .62 + i * .3, 4.6, .42, .06, 10.6, 'wood', 'pale', { under: true }); for (let j = 0; j < 8; j++) b.box(e * (3.45 + i * .95), .22 + i * .3, -.5 + j * 1.45, .34, .4, .08, 'wood', 'deep'); } }
  for (let i = 0; i < 7; i++) { const z = z0 + 1 + i * 2.2; b.box(0, h - .4, z, w * 2, .34, .26, 'wood', 'deep', { grain: 1, under: true }); } b.box(0, h - .06, (z0 + z1) / 2, w * 2 + .4, .12, long + .4, 'wood', 'oak', { under: true });
  for (const e of [-1, 1]) for (const z of [z0, z1]) b.box(e * w, 0, z, .16, h, .16, 'plaster', 'cream');
  // The shrine of the house and the box for the votes.
  b.within(0, 0, z0 + .35, 0, k => { k.box(2.6, 0, .2, .9, 1.05, .7, 'marble', 'white'); k.box(2.6, 1.05, .2, 1.05, .1, .82, 'hewn', 'white'); }); b.turned(-2.5, 0, .2, [[.2, 0], [.22, .05], [.17, .1], [.2, .5], [.24, .72], [.2, .75], [.08, .74]], 'marble', 'bronze', 16);
}

// ── Out of doors ──
/** Ground without paving: trodden earth where people pass, turf beside it. `across` lays a road from left to right. */
function trodden(stage, radius, across = 0, shade = [.44, .33, .2]) {
  const { soil, turf } = soils(stage.look), m = new THREE.MeshStandardMaterial({ roughness: .95 });
  m.onBeforeCompile = s => { s.uniforms.forge = stage.forge; s.vertexShader = 'varying vec3 g;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ng=position;');
    s.fragmentShader = noise + plies + 'varying vec3 g;\n' + s.fragmentShader.replace('#include <map_fragment>', `Ply trod=${lay('earth', 'g.xz*.9')},sod=${lay('grass', 'g.xz')};float road=${across ? `exp(-pow((g.z-${across.toFixed(1)})/3.4,2.))+exp(-pow(g.x/2.6,2.))*step(g.z,${across.toFixed(1)})` : 'exp(-pow(g.x/2.4,2.))'},bare=smoothstep(.42,.72,fbm(g.xz*.16)+road*.62);
      vec3 earth=mix(vec3(${shade.map(v => (v * .75).toFixed(3)).join(',')}),vec3(${shade.join(',')}),fbm(g.xz*.7))*(.82+.36*vn(g.xz*8.))*${vec(soil)}*trod.tone,green=mix(vec3(.15,.19,.055),vec3(.34,.32,.11),smoothstep(.25,.72,fbm(g.xz*.21)+.2*vn(g.xz*4.)))*${vec(turf)}*sod.tone;diffuseColor.rgb=mix(green,earth,bare);vec2 lie=mix(sod.slope,trod.slope,bare);`)
      .replace('#include <normal_fragment_maps>', 'normal=normalize(normal-(viewMatrix*vec4(lie.x,0.,lie.y,0.)).xyz*.9);'); };
  const ground = new THREE.Mesh(new THREE.CircleGeometry(radius, 72).rotateX(-HALF), m); ground.receiveShadow = true; stage.scene.add(ground); return ground;
}
/** Grass and flowers by the wayside, as crossed blades that take the light from above. */
function tufts(stage, spots, high, hues) {
  const g = new THREE.BufferGeometry(), pos = [], nor = [], idx = []; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .03 + .012 * i, x = Math.cos(a) * r, z = Math.sin(a) * r, l = .7 + .3 * draw(i, 3), bend = .18 * (draw(i, 5) + .3), k = pos.length / 3; pos.push(x - .012, 0, z, x + .012, 0, z, x + Math.cos(a) * bend, l, z + Math.sin(a) * bend); nor.push(0, 1, 0, 0, 1, 0, 0, 1, 0); idx.push(k, k + 1, k + 2); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  const mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 1 }), spots.length), hue = new THREE.Color(); spots.forEach(([x, z], i) => { mesh.setMatrixAt(i, at(x, 0, z, draw(i, 7) * 6, 1.2, high * (.6 + .8 * draw(i, 8)), 1.2)); mesh.setColorAt(i, hue.set(hues[i % hues.length]).multiplyScalar(.75 + .5 * draw(i, 9))); }); mesh.receiveShadow = true; mesh.frustumCulled = false; stage.scene.add(mesh);
}
/** Water with the sun on it. */
function water(stage, x, z, w, d, y = -1.1) {
  const m = new THREE.ShaderMaterial({ fog: false, uniforms: { time: { value: 0 }, sun: { value: stage.toSun }, deep: { value: new THREE.Color('#0f3a4c').multiply(new THREE.Color(...stage.look.sea)) }, sky: { value: new THREE.Color('#9cc3dc') }, glow: { value: new THREE.Color('#ffd9a0') } },
    vertexShader: 'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `${noise}varying vec3 p;uniform float time;uniform vec3 sun,deep,sky,glow;float H(vec2 q){return vn(q*.5+vec2(time*.24,time*.1))*.6+vn(q*1.3-vec2(time*.3,time*.36))*.26+vn(q*3.7+time*.7)*.1;}
     void main(){vec3 v=normalize(cameraPosition-p);float l=length(cameraPosition-p),e=.06+l*.004,h=H(p.xz),k=1./(1.+l*.02);vec3 n=normalize(vec3((h-H(p.xz+vec2(e,0.)))/e*.42*k,1.,(h-H(p.xz+vec2(0.,e)))/e*.42*k));
      float f=pow(1.-max(dot(n,v),0.),4.);vec3 r=reflect(-v,n);vec3 c=mix(deep*(.8+.5*h),sky*mix(.8,1.15,max(r.y,0.)),clamp(f+.08,0.,1.));c+=glow*pow(max(dot(r,sun),0.),220.)*7.;c+=vec3(.8,.9,.9)*smoothstep(.72,.86,h)*.10;gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
     }` });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-HALF), m); sea.position.set(x, y, z); stage.scene.add(sea); return m;
}

/** What each place puts up, and what else it keeps alive while it is seen: `tick(t)`. */
const SETS = {
  atrium(stage, s) {
    stage.make(atrium); if (s.walls !== 'plain') paintedWalls(stage, s.walls, s.seed); stage.make(table, -1.65, 0, .75, .5); stage.make(seat(s.office), 0, 0, -.05); stage.make(lampstand, -2.7, 0, .15); stage.make(lampstand, 3.1, 0, 3.2); stage.make(brazier, 1.95, 0, 1.25);
    stage.houses([[-4, 24, PI, 2], [7, 24.5, PI, 1], [-14, 25, PI, 2]]); const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 32).rotateX(-HALF).translate(0, -.22, 0), new THREE.MeshStandardMaterial({ color: '#8f7a58', roughness: 1 })); ground.receiveShadow = true; stage.scene.add(ground);
    const flames = [[-2.7, 1.44, .15, .5], [3.1, 1.44, 3.2, .5], [1.95, .62, 1.25, 1.5], [4.2, 1.2, 1.55, .4]].map(f => flame(stage, ...f));
    const shaft = beam(stage, { x0: -HOLE[0] + .15, x1: HOLE[0] - .15, z0: HOLE[1] + .15, z1: HOLE[2] - .15, y: HOUSE_WALL.h - .1 });
    // What the lit floor and walls throw back, which no shadow map knows of.
    glow(stage, '#ffc890', 26, [0, 1.2, 5.2], 9); glow(stage, '#ffe9d2', 9, [-.7, 2, 1], 5); glow(stage, '#bcd4ea', 7, [0, 3.6, 6], 11); glow(stage, '#ffe0b4', 22, [0, 1.8, 12.4], 6);
    return t => { flames.forEach(f => f(t)); shaft(t); };
  },
  curia(stage) {
    stage.make(hall); stage.make(table, -1.7, 0, .7, .45); stage.make(seat(true), 0, 0, 0); stage.make(lampstand, 2.2, 0, .1); stage.make(brazier, 2.1, 0, 3.6);
    stage.make(album, 4, 0, 21, PI); stage.houses([[-9, 34, PI, 3], [3, 35, PI, 2], [14, 34, PI, 2]]); const ground = new THREE.Mesh(new THREE.CircleGeometry(80, 32).rotateX(-HALF).translate(0, -.21, 0), paved(stage, 0, 26, 30, 14)); ground.receiveShadow = true; stage.scene.add(ground);
    const flames = [[2.2, 1.44, .1, .5], [2.1, .62, 3.6, 1.5]].map(f => flame(stage, ...f)), shafts = [2, 5.6, 9.2, 12.6].map(x => { const z = HALL.z0 + x; return beam(stage, { x0: HALL.w - .1, x1: HALL.w - .1, z0: z, z1: z + 1.15, y: 5.45, tall: 1.35, k: .75 }); });
    glow(stage, '#ffd9a4', 30, [-1.5, 1.6, 6], 12); glow(stage, '#ffe9d2', 10, [-.7, 2.1, .9], 5); glow(stage, '#c8dcf0', 14, [0, 4.6, 7], 14);
    return t => { flames.forEach(f => f(t)); shafts.forEach(f => f(t)); };
  },
  forum(stage, s) { square(stage, s, 0); },
  temple(stage, s) { square(stage, s, 17); },
  shore(stage, s) {
    const quay = new THREE.Mesh(new THREE.PlaneGeometry(90, 26).rotateX(-HALF).translate(0, 0, -1), paved(stage, 0, 0, 44, 11)); quay.receiveShadow = true; stage.scene.add(quay); const back = trodden(stage, 60); back.position.set(0, -.04, -70);
    stage.raise(workShape('drystone', {}), []); stage.make(b => { for (let i = 0; i < 30; i++) b.box(-43.5 + i * 3, -1.8, 12.1, 2.98, 1.86, .9, 'hewn', i % 3 ? 'tufa' : 'white'); for (let i = 0; i < 7; i++) b.turned(-21 + i * 7, .05, 11.4, [[.24, 0], [.2, .35], [.28, .55], [.24, .66], [0, .7]], 'hewn', 'white', 12); });
    const sea = water(stage, 0, 260, 900, 500), ships = [['coaster', { furled: true, load: 'jars', band: 'red' }, 6.2, 16, HALF + .06, 1], ['coaster', { furled: false, load: 'sacks', band: 'ochre', sheet: 'cream', stripe: 'rose' }, -34, 74, -.7, 1], ['smack', {}, -8, 15, 1.9, 1], ['smack', { sheet: 'cream' }, 21, 38, .5, 1]].map(([name, style, x, z, turn, size], i) => { const mesh = stage.raise(workShape(name, style), [[new THREE.Matrix4()]]); return t => { const m = at(x, -1.25 + .06 * Math.sin(t * .7 + i * 2), z, turn, size).multiply(new THREE.Matrix4().makeRotationZ(.022 * Math.sin(t * .8 + i))); mesh.setMatrixAt(0, m.multiply(TEN)); mesh.instanceMatrix.needsUpdate = true; }; });
    stage.make(goods, 3.4, 0, 6.2, .3); stage.make(goods, -4.6, 0, 7.4, 1.2); stage.make(crane, -9.5, 0, 9.6, .4); stage.houses([[-17, 1, HALF, 2], [17.5, 2, -HALF, 2], [-18, -11, HALF, 1], [18, -10, -HALF, 1]]); headland(stage, s);
    return t => { sea.uniforms.time.value = t; ships.forEach(f => f(t)); };
  },
  gate(stage, s) {
    trodden(stage, 182, 0); townside(stage, 0, 21, PI, 170); country(stage, s.place, LIGHT.gate, stage.fine, 175); stage.raise(workShape('cart', { solid: true, load: 'sacks' }), [[at(5.2, 0, 8.5, 2.5)]]); stage.houses([[-9, 36, 0, 2], [4, 37, 0, 3], [16, 36, 0, 2], [-20, 38, 0, 2]]);
    stage.plant([['cypress', -9, 0, 14, 8], ['cypress', 11, 0, 15.5, 9], ['olive', -13, 0, 8, 5], [null, 16, 0, 6, 7], ['bush', -4.6, 0, 9.4, 1.1], ['bush', 7.8, 0, 12.4, 1.2], ['olive', -19, 0, 3, 5]]); verge(stage, 5);
  },
  field(stage, s) {
    trodden(stage, 182, 9); country(stage, { ...s.place, sea: false }, LIGHT.field, stage.fine, 60); const summer = s.season === 1, autumn = s.season === 2, spots = []; for (let i = 0, n = [900, 2600, 5200][stage.fine]; i < n; i++) { const x = (draw(i, 61) - .5) * 44, z = 12.6 + draw(i, 62) * 30; spots.push([Math.round(x / .42) * .42 + (draw(i, 63) - .5) * .14, z]); }
    if (!autumn) tufts(stage, spots, summer ? 1.05 : .5, summer ? ['#c9a648', '#b8923a', '#d8b85c'] : ['#6f8f38', '#5d7d30', '#83a045']);
    stage.houses([[13, 21, PI - .5, 1], [-24, 34, PI, 2]]); stage.make(b => { for (let i = 0; i < 24; i++) { b.post(-23 + i * 2, 0, 11.6, .045, 1.05 + .1 * draw(i, 64), 'wood', 'oak'); if (i < 23 && i !== 11) for (const y of [.45, .85]) spar(b, [-23 + i * 2, y, 11.6], [-21 + i * 2, y + .05 * (i % 3 - 1), 11.6], .03, 'pale'); } });
    stage.raise(workShape('stack', {}), [[at(7.6, 0, 14.2)]]); stage.plant([['olive', -6.4, 0, 8.2, 5.4], ['olive', -13, 0, 9.5, 5], [null, 9.6, 0, 7.6, 7.5], ['cypress', 15.5, 0, 24, 11], ['cypress', 17.6, 0, 25, 10], [null, -19, 0, 19, 9], ['bush', 4.4, 0, 10.8, 1]]); verge(stage, 9);
  }
};
const TEN = new THREE.Matrix4().makeScale(10, 10, 10);
/** The square of the town, seen towards its temple. `from` is how far up it you stand. */
function square(stage, s, from) {
  const { ways, manner } = stage, { culture } = manner, z0 = 4 - from, flat = culture === 'punic' || ways.cover.flat > 5, shafts = { hellenic: 'doric', punic: 'pier', gallic: 'post' }[culture] ?? (ways.core === 'daub' ? 'post' : 'tuscan'), cloths = CLOTHS[culture], god = temple(ways, culture, s.seed % 97), ground = new THREE.Mesh(new THREE.CircleGeometry(182, 64).rotateX(-HALF), paved(stage, 0, z0 + 9, 21, 19));
  ground.receiveShadow = true; stage.scene.add(ground); country(stage, s.place, from ? LIGHT.temple : LIGHT.forum, stage.fine, 175); stage.raise(workShape(god.name, god.style), [[at(0, 0, z0 + 37, PI, 1.5)]]);
  for (const e of [1, -1]) stage.make(portico, e * 21.5, 0, z0 + 9, -e * HALF, { shafts, flat, storeys: culture === 'gallic' ? 1 : 2, dado: ways.dados.some(Boolean) ? 'red' : null, seed: 5 + e }, { life: life(s.seed % 50 + e, 2, 100, .6) });
  if (!from) stage.make(curia, -10, 0, z0 - 15, 0, { flat }); stage.make(puteal, -7.5, 0, z0 + 9); stage.make(album, 7.2, 0, z0 + 13, -.5); stage.make(altar, 0, 0, z0 + 28.4);
  for (let i = 0; i < 6; i++) { const e = i % 2 ? 1 : -1; stage.make(booth(cloths[i % cloths.length], i % 3), e * 18.6, 0, z0 + 2 + i * 4.6, -e * HALF); } if (from) for (const e of [-1, 1]) stage.make(brazier, e * 2.1, 0, z0 + 28);
  const blocks = []; for (let i = 0; i < 30; i++) blocks.push([(i % 2 ? 1 : -1) * (15 + Math.floor(i % 10 / 2) * 11.5 + draw(i, 71)), z0 + 48 + Math.floor(i / 10) * 11.5, Math.floor(draw(i, 72) * 4) * HALF, 1 + Math.floor(draw(i, 73) * 3)]); for (let i = 0; i < 12; i++) blocks.push([(i % 2 ? 1 : -1) * (39 + (i % 4 > 1 ? 11.5 : 0)), z0 - 14 + Math.floor(i / 4) * 12, Math.floor(draw(i, 74) * 4) * HALF, 1 + Math.floor(draw(i, 75) * 3)]); stage.houses(blocks);
  stage.plant([['cypress', -13, 0, z0 + 34, 10], ['cypress', 13, 0, z0 + 34, 10], ['cypress', -15.5, 0, z0 + 37, 9], ['cypress', 15.5, 0, z0 + 37, 11], [null, 20, 0, z0 + 32, 9], ['bush', -9, 0, z0 + 32, 1.3], ['bush', 9, 0, z0 + 32, 1.3]]);
}
/** Cargo set down on a quay: jars in a rack, sacks, a balance. */
function goods(b) { for (let i = 0; i < 11; i++) b.jar(-1.1 + (i % 4) * .46 + (i > 7 ? .2 : 0), i > 7 ? .5 : 0, Math.floor((i % 8) / 4) * .5, 1, i % 4 ? 'clay' : 'rose'); for (let i = 0; i < 7; i++) b.turned(1.35 + (i % 3) * .62, i > 5 ? .5 : 0, -.2 + Math.floor((i % 6) / 3) * .62, [[.24, 0], [.36, .2], [.34, .45], [.12, .62], [.12, .7]], 'linen', i % 3 ? 'cream' : 'straw', 10); b.box(2, 0, 1.4, 1, .55, .7, 'wood', 'oak'); }
/** The sheer-legs with a windlass that lifted cargo (Vitruvius 10.2). */
function crane(b) { for (const e of [-1, 1]) spar(b, [e * 1.1, 0, 0], [0, 6.2, 2.4], .12, 'oak'); spar(b, [0, 6.2, 2.4], [0, 0, -3.2], .03, 'pale'); spar(b, [-.8, 1.2, .45], [.8, 1.2, .45], .13, 'deep'); spar(b, [0, 6.1, 2.4], [0, 2.2, 2.5], .02, 'pale'); b.box(0, 1.55, 2.5, .7, .62, .7, 'hewn', 'white'); }
/** The other shore: hills across the water. */
function headland(stage, s) {
  const n = 90, pos = [], idx = [], hills = new THREE.MeshStandardMaterial({ color: new THREE.Color(...stage.look.land.map((v, i) => v * [.24, .27, .13][i])), roughness: 1, side: THREE.DoubleSide }); for (let i = 0; i <= n; i++) { const x = -420 + i * 840 / n, h = (12 + 46 * (s.place.relief ?? .4)) * (.35 + .4 * Math.sin(i * .11 + s.seed) ** 2 + .2 * Math.sin(i * .37 + 1) + .07 * Math.sin(i * 1.7)) * Math.min(1, Math.abs(i - n * .42) * .09 + .12); pos.push(x, -2, 330, x, Math.max(-1, h), 380 + 30 * Math.sin(i * .3), x, -2, 480); if (i) { const k = i * 3; idx.push(k - 3, k, k + 1, k - 3, k + 1, k - 2, k - 2, k + 1, k + 2, k - 2, k + 2, k - 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); stage.scene.add(new THREE.Mesh(g, hills));
}
/** What grows along a way: longer grass and a few flowers, thinner where people walk. */
function verge(stage, z) { const spots = []; for (let i = 0, n = [260, 700, 1400][stage.fine]; i < n; i++) { const x = (draw(i, 81) - .5) * 30, d = draw(i, 82) * 22 - 6; if (Math.abs(x) > 1.8 + draw(i, 83) * 1.6 && Math.abs(d - z) > 1.6) spots.push([x, d]); } tufts(stage, spots, .34, ['#7d8f3a', '#93994a', '#a89a52', '#66802f']); tufts(stage, spots.filter((_, i) => i % 17 === 0), .3, ['#c23b28', '#e8d9a0', '#d8b040']); }

// ── Fire, sun and what they light ──
const glow = (stage, colour, power, [x, y, z], reach) => { const l = new THREE.PointLight(colour, power, reach, 2); l.position.set(x, y, z); stage.scene.add(l); return l; };
const FLAME = { vertexShader: 'varying vec2 q;void main(){q=uv;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);c.xy+=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));gl_Position=projectionMatrix*c;}', fragmentShader: `${noise}varying vec2 q;uniform float time;void main(){vec2 p=vec2(q.x*2.-1.,q.y);p.x+=(vn(vec2(p.y*3.-time*3.2,time*.9))-.5)*.75*p.y;float w=.5*(1.-p.y)*smoothstep(0.,.2,p.y+.06),d=1.-smoothstep(w*.25,w+.05,abs(p.x));float core=1.-smoothstep(0.,w*.55+.02,abs(p.x));vec3 c=mix(vec3(1.,.32,.05),vec3(1.,.82,.42),core)*(1.4+core);gl_FragColor=vec4(c*d*(1.-p.y*.55),d*(1.-p.y));}` };
/** A flame that stands and wavers, with the light it gives. */
function flame(stage, x, y, z, size) {
  const m = new THREE.ShaderMaterial({ ...FLAME, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { time: { value: 0 } } }), quad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), m), light = glow(stage, '#ff9a4c', 5 * size, [x, y + .25, z], 5.5); quad.position.set(x, y - .02, z); quad.scale.set(.2 * size, .34 * size, 1); quad.renderOrder = 6; stage.scene.add(quad);
  return t => { m.uniforms.time.value = t + x * 7; light.intensity = 5 * size * (.86 + .16 * Math.sin(t * 9 + x) * Math.sin(t * 5.3 + z) + .08 * Math.sin(t * 23 + x)); };
}
/** The sun let in by a hole, seen by the dust in it: sheets laid along the light, each soft at its edges, and motes that turn over. */
function beam(stage, { x0, x1, z0, z1, y, tall = 0, k = 1 }) {
  const d = stage.toSun, run = y / d.y, flat = x0 === x1, n = 9, pos = [], uv = [], idx = [], foot = (px, py, pz) => { const r = py / d.y; return [px - d.x * r, .01, pz - d.z * r]; };
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, a = flat ? [x0, y - tall * t, z0] : [x0, y, z0 + (z1 - z0) * t], c = flat ? [x0, y - tall * t, z1] : [x1, y, z0 + (z1 - z0) * t], q = pos.length / 3; pos.push(...a, ...c, ...foot(...c), ...foot(...a)); uv.push(0, 0, 1, 0, 1, 1, 0, 1); idx.push(q, q + 1, q + 2, q, q + 2, q + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { time: { value: 0 }, hue: { value: new THREE.Color('#ffdca6') }, k: { value: k * .036 } }, vertexShader: 'varying vec2 q;varying vec3 p;void main(){q=uv;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `${noise}varying vec2 q;varying vec3 p;uniform float time,k;uniform vec3 hue;void main(){float e=smoothstep(0.,.16,q.x)*(1.-smoothstep(.84,1.,q.x)),s=.55+.9*fbm(p.xy*1.1+p.z*.7+vec2(time*.05,-time*.03));gl_FragColor=vec4(hue,k*e*s*(1.-q.y*q.y));}` });
  const sheets = new THREE.Mesh(g, m); sheets.renderOrder = 4; sheets.frustumCulled = false; stage.scene.add(sheets);
  const count = [40, 110, 200][stage.fine], at0 = new Float32Array(count * 3), motes = new THREE.BufferGeometry(); motes.setAttribute('position', new THREE.BufferAttribute(at0, 3)); const dust = new THREE.Points(motes, new THREE.PointsMaterial({ color: '#ffe6bc', size: .014, transparent: true, opacity: .75, depthWrite: false, blending: THREE.AdditiveBlending })); dust.frustumCulled = false; dust.renderOrder = 5; stage.scene.add(dust);
  return t => { m.uniforms.time.value = t; for (let i = 0; i < count; i++) { const fall = (draw(i, 91) + t * (.006 + .008 * draw(i, 92))) % 1, r = run * fall, u = draw(i, 93), v = draw(i, 94); at0[i * 3] = x0 + (x1 - x0) * u - d.x * r + .12 * Math.sin(t * .3 + i); at0[i * 3 + 1] = (flat ? y - tall * draw(i, 95) : y) - d.y * r; at0[i * 3 + 2] = z0 + (z1 - z0) * v - d.z * r + .12 * Math.sin(t * .23 + i * 2); } motes.attributes.position.needsUpdate = true; };
}

// ── The scene ──
/** Where people stand: whoever speaks, those with him, the callers on the bench, and those who happen to be there. */
const SPEAKER = Object.freeze({ x: 0, z: 2.55, turn: PI });
const WITH = [[1.05, 3.35, PI + .32], [-1.15, 3.6, PI - .34]], BENCH = [[3.32, 8.7, -HALF], [3.32, 9.6, -HALF], [-3.32, 9, HALF], [-3.32, 9.9, HALF]];
const ABOUT = Object.freeze({ curia: Array.from({ length: 10 }, (_, i) => [(i % 2 ? 1 : -1) * 3.36, 2.2 + Math.floor(i / 2) * 1.25, (i % 2 ? -1 : 1) * HALF, true]), forum: [[-5.6, 9.6, 1.2], [-4.6, 10.2, -2.2], [5.2, 13, -1.9], [4.3, 12.4, 1], [2.4, 17.5, 2.9], [-9, 15.5, .4], [9.8, 8.6, -1.3]], temple: [[-3.8, 8.6, .3], [4, 9.4, -.4], [-5.2, 6.8, 1.1], [5.8, 7, -1.2], [1.6, 11.5, .1]], shore: [[-3.6, 9.2, 2.4], [4.9, 7.6, -2.1], [-6, 8.6, 1.3], [7.4, 9.7, -.4], [-10.6, 9, .9]], gate: [[-3.4, 12.6, 2.6], [4.2, 9.4, -2.4], [2.6, 15.8, 3], [-1.4, 17.4, .2]], field: [[-3.8, 9.8, 2.2], [3.2, 13.2, -2.8], [-6.6, 13.8, .6]] });
/** Shots as [eye, aim], for one who sits or stands at the origin. Narrow windows step back and look a little lower. */
const SHOTS = Object.freeze({
  room: [[-1.5, 2.35, -2.35], [.45, 1.25, 4.4]], wide: [[1.05, 1.72, -1.5], [-.12, 1.28, 2.8]], speaker: [[-.62, 1.5, .55], [.02, 1.36, 2.55]], close: [[.38, 1.56, 1.22], [.0, 1.5, 2.55]], look: [[-1.05, 1.46, 1.7], [.02, 1.42, 2.55]], you: [[.78, 1.62, 3.15], [-.02, 1.26, .1]], leave: [[-.8, 1.7, .2], [.25, 1.2, 5]]
});
const MOODS = Object.freeze({ moved: 'thank', glad: 'thank', calm: 'fold', sour: 'sour', bitter: 'press' });

/**
 * `cast` is what coram.js makes of a matter: { you, speaker, others, bench, about }. `place` is what `landscapeOf` tells of the
 * town, `season` 0 to 3, `office` whether you sit on the chair of a magistrate.
 */
export function createCoramScene(canvas, { world = null, seed = 240, set = 'atrium', cast, quality = 1, place = {}, season = 0, office = false, reduced = false }) {
  const indoors = set === 'atrium' || set === 'curia', stage = openStage(canvas, LIGHT[set], quality, place); stage.fine = quality;
  if (indoors) { stage.scene.fog.near = 60; stage.sun.shadow.normalBias = .02; stage.cover(16); } else stage.cover(26);
  // What the bright ground throws back on faces that are turned from the sun.
  if (!indoors) glow(stage, '#ffe8cf', 8, [-.7, 1.9, .5], 5);
  const tick = SETS[set](stage, { seed, place, season, office, walls: world ? eraOf(world).walls : 'plain' });
  return directCoram(stage, { set, seed, world, cast, quality, reduced, tick });
}

/** Direct the camera and cast on a furnished stage. With motion off, the clock still runs for cues,
 * but we only need a new picture on a change of shot, gesture, cast, portrait sheet or viewport. */
export function directCoram(stage, { set, seed, world, cast, quality, reduced, tick }) {
  const { scene, camera, renderer: { domElement: canvas } } = stage, seated = set === 'atrium' || set === 'curia';
  let dirty = true;
  const redraw = () => { dirty = true; };
  const figures = createFigures(scene, world?.seed ?? seed, world, quality > 0, reduced ? redraw : undefined);
  const you = { ...cast.you, id: cast.you.id, pose: seated ? 'sit' : 'stand', act: 'idle', x: 0, z: 0, turn: 0, label: '', text: '' }, busy = [];
  let speaker = null, people = [];
  function enter(next) {
    const stands = (p, [x, z, turn, sits = false], act) => ({ ...p, x, z, turn, pose: sits ? 'sit' : 'stand', act, label: '', text: '' }), taken = new Set([you.id]), fresh = p => p && !taken.has(p.id) && taken.add(p.id), out = [];
    if (fresh(next.speaker)) out.push(speaker = { ...next.speaker, x: SPEAKER.x, z: SPEAKER.z, turn: SPEAKER.turn, pose: 'stand', act: 'fold', label: '', text: '' });
    next.others.filter(fresh).slice(0, WITH.length).forEach((p, i) => out.push(stands(p, WITH[i], 'fold'))); if (set === 'atrium') next.bench.filter(fresh).slice(0, BENCH.length).forEach((p, i) => out.push(stands(p, [...BENCH[i], true], 'idle')));
    const spots = ABOUT[set] ?? []; (next.about ?? []).filter(fresh).slice(0, spots.length).forEach((p, i) => out.push(stands(p, spots[i], i % 3 === 1 ? 'speak' : 'idle')));
    people = [you, ...out]; figures.set(people, [[.4, 4.1], [2.2, 5.2], [2.2, 9.4], [0, 10.6], [0, 13.6]]);
  }
  enter(cast);
  const eye = new THREE.Vector3(), aim = new THREE.Vector3(), toEye = new THREE.Vector3(), toAim = new THREE.Vector3(), HEAD = { x: 0, z: .15 };
  let time = 0, shot = 'room', first = true, speed = 2.1;
  function update(dt) {
    time += dt;
    while (busy.length && busy[0].until <= time) busy.shift().then();
    if (reduced && !dirty) return;
    tick?.(reduced ? 0 : time);
    figures.update(reduced ? 0 : time, reduced ? Infinity : dt, HEAD);
    // The nearer the shot, the less of it is swallowed by a narrow window: step back until the shoulders fit.
    const [e, a] = SHOTS[shot], tall = Math.max(0, 1.15 - camera.aspect), sway = reduced ? 0 : 1, back = 1 + tall * (shot === 'room' || shot === 'wide' ? .1 : .16), high = seated && (shot === 'speaker' || shot === 'close') ? -.12 : 0;
    toEye.set(e[0] * (1 - tall * .35) + sway * .05 * Math.sin(time * .21), e[1] + high + sway * .025 * Math.sin(time * .17 + 1), e[2] - (back - 1) * 2.4 + sway * .04 * Math.sin(time * .13)); toAim.set(a[0] + sway * .02 * Math.sin(time * .19 + 2), a[1] - tall * .05, a[2]);
    if (shot === 'speaker' || shot === 'close') toEye.z = Math.min(toEye.z, shot === 'close' ? 1.3 : .75); if (shot === 'you') toEye.z += tall * 1.1;
    const k = first || reduced ? 1 : 1 - Math.exp(-dt * speed); first = false; eye.lerp(toEye, k); aim.lerp(toAim, k); camera.position.copy(eye); camera.lookAt(aim); stage.follow(0, 5);
    hide();
  }
  // From close by, your own shoulder must not stand in the picture.
  const hide = () => { for (const root of figures.marks) if (root.userData.person.id === you.id) root.visible = ['room', 'wide', 'you', 'leave'].includes(shot); };
  const gesture = name => { if (speaker && speaker.act !== name) { speaker.act = name; redraw(); } };
  canvas.addEventListener('webglcontextrestored', redraw);
  stage.size();
  return {
    set, camera, root: scene, update,
    draw() { if (reduced && !dirty) return; dirty = false; stage.draw(reduced ? 0 : time); },
    size() { stage.size(); redraw(); }, lift(share) { stage.lift(share); redraw(); },
    // Idle frames are not a measurement of the cost of rendering an animated scene.
    ease() { if (!reduced) stage.ease(); },
    shoot(name, cut = false) { if (!SHOTS[name] || shot === name) return; shot = name; speed = 2.1; if (cut) first = true; redraw(); },
    /** What the speaker does with his hands; an unknown one leaves him as he is. */
    act: gesture, mood(name) { gesture(MOODS[name] ?? 'fold'); },
    /** The one who has been answered goes, and the next comes forward from the door. */
    next(cast_, then) {
      const arrive = () => { enter(cast_); shot = 'room'; first = true; redraw(); };
      // With motion off the next words and camera cue can arrive in the very same frame.
      if (reduced) arrive();
      else { figures.set(people.filter(p => p.id !== speaker?.id), [[.4, 4.1], [2.2, 5.2], [2.2, 9.4], [0, 10.6], [0, 13.6]]); shot = 'leave'; }
      busy.push({ until: time + (reduced ? .1 : 1.7), then() { if (!reduced) arrive(); then?.(); } });
    },
    stats: () => ({ ...stage.renderer.info.render, people: figures.count }),
    close() { canvas.removeEventListener('webglcontextrestored', redraw); figures.dispose(); stage.close(); }
  };
}
