// Houses as they were built: walls with real openings and reveals, tiles laid in courses, shutters, thresholds, courts with
// their basins. Everything is measured in metres on a plot about nine metres square, facing +z, and merged into one shape a
// house, whose vertices say what each face is made of. A plain twin with the same outline serves from far away.
import * as THREE from 'three';
import { SURFACES, edificeSurface } from './forge.js';

const METRE = .1, skin = name => SURFACES[name].layer;
const PAINT = { white: '#fbf6e8', cream: '#f2e3bf', ochre: '#e3b878', rose: '#dcae8f', red: '#a04a39', oxblood: '#743229', dark: '#1f1a14', soot: '#4a4137', oak: '#d8c3a0', pale: '#f3e6cd', green: '#a9cf95', blue: '#6f8fa3', leaf: '#c3dc86', bronze: '#c79a4e', tufa: '#eadcc0', tile: '#ffffff', deep: '#e9d6c8', water: '#5f8f94', straw: '#ffe9b4', thatched: '#a48e62', clay: '#d08a62', mud: '#dcc49a' };

/** Collects faces. Every piece is put through the current frame, so a wing or a wall is described in its own square. */
export class Builder {
  constructor(fine) { this.fine = fine; this.position = []; this.normal = []; this.color = []; this.skin = []; this.frame = new THREE.Matrix4(); this.turn = new THREE.Matrix3(); this.v = new THREE.Vector3(); this.c = new THREE.Color(); }
  within(x, y, z, angle, draw) {
    const outer = this.frame, spin = this.turn;
    this.frame = outer.clone().multiply(new THREE.Matrix4().makeRotationY(angle).setPosition(x, y, z)); this.turn = new THREE.Matrix3().getNormalMatrix(this.frame);
    draw(this); this.frame = outer; this.turn = spin; return this;
  }
  /** A face through its corners, counter-clockwise from outside. `grain` lays the surface across instead of along. */
  face(corners, stuff, paint, { grain = 0, normals = null } = {}) {
    const [a, b, c] = corners, flat = normals ? null : new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize(), layer = skin(stuff);
    this.c.set(PAINT[paint] ?? paint);
    for (let i = 1; i < corners.length - 1; i++) for (const k of [0, i, i + 1]) {
      this.v.copy(corners[k]).applyMatrix4(this.frame); this.position.push(this.v.x * METRE, this.v.y * METRE, this.v.z * METRE);
      this.v.copy(normals ? normals[k] : flat).applyMatrix3(this.turn).normalize(); this.normal.push(this.v.x, this.v.y, this.v.z);
      this.color.push(this.c.r, this.c.g, this.c.b); this.skin.push(layer, grain);
    }
  }
  quad(a, b, c, d, stuff, paint, more) { this.face([a, b, c, d].map(p => p.isVector3 ? p : new THREE.Vector3(...p)), stuff, paint, more); }
  /** A block standing on y, centred on x and z. `open` leaves out faces nobody sees. */
  box(x, y, z, w, h, d, stuff, paint, { grain = 0, under = false, slope = 0 } = {}) {
    const l = x - w / 2, r = x + w / 2, b = z - d / 2, f = z + d / 2, t = y + h, s = slope, q = (...p) => this.quad(...p, stuff, paint, { grain });
    q([l, y, f], [r, y, f], [r, t - s, f], [l, t - s, f]); q([r, y, b], [l, y, b], [l, t, b], [r, t, b]);
    q([r, y, f], [r, y, b], [r, t, b], [r, t - s, f]); q([l, y, b], [l, y, f], [l, t - s, f], [l, t, b]);
    q([l, t - s, f], [r, t - s, f], [r, t, b], [l, t, b]); if (under) q([l, y, b], [r, y, b], [r, y, f], [l, y, f]);
  }
  /** A round piece turned from its profile of [radius, height]. */
  turned(x, y, z, profile, stuff, paint, sides = this.fine ? 14 : 6) {
    for (let k = 0; k < sides; k++) for (let i = 0; i < profile.length - 1; i++) {
      const at = (j, m) => { const a = m / sides * Math.PI * 2, [r, h] = profile[j]; return new THREE.Vector3(x + Math.sin(a) * r, y + h, z + Math.cos(a) * r); };
      const lean = m => { const a = m / sides * Math.PI * 2, [r0, h0] = profile[i], [r1, h1] = profile[i + 1], n = new THREE.Vector3(Math.sin(a) * (h1 - h0), r0 - r1, Math.cos(a) * (h1 - h0)); return n.lengthSq() ? n.normalize() : n.set(0, 1, 0); };
      this.face([at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k)], stuff, paint, { normals: [lean(k), lean(k + 1), lean(k + 1), lean(k)] });
    }
  }
  post(x, y, z, r, h, stuff = 'wood', paint = 'oak') { this.turned(x, y, z, [[r, 0], [r, h]], stuff, paint, this.fine ? 8 : 4); }
  column(x, y, z, r, h, paint = 'white') {
    this.turned(x, y, z, this.fine ? [[r * 1.4, 0], [r * 1.4, .1], [r * 1.2, .16], [r * 1.02, .22], [r, h * .35], [r * .86, h - .26], [r * .98, h - .22], [r * 1.3, h - .12], [r * 1.35, h - .1]] : [[r, 0], [r, h - .1]], 'plaster', paint, this.fine ? 16 : 6);
    this.box(x, y + h - .1, z, r * 2.9, .1, r * 2.9, 'plaster', paint);
    if (this.fine) this.turned(x, y + .16, z, [[r * 1.05, 0], [r * 1.0, h * .34]], 'plaster', 'red', 16);
  }
  /**
   * An outside wall face from (0,0) to (length,height) in the plane z=0 with holes in it: `gaps` are [x, y, wide, tall, kind].
   * Behind each hole is a reveal, then what fills it. The foot of the wall is painted.
   */
  wall(length, height, { stuff = 'plaster', paint = 'white', dado = 'red', foot = 1.05, gaps = [], gable = 0 } = {}) {
    const cuts = [...new Set([0, length, ...gaps.flatMap(([x, , w]) => [x, x + w])])].sort((a, b) => a - b), rows = [...new Set([0, dado ? Math.min(foot, height) : 0, height, ...gaps.flatMap(([, y, , h]) => [y, y + h])])].sort((a, b) => a - b);
    for (let i = 0; i < cuts.length - 1; i++) for (let j = 0; j < rows.length - 1; j++) {
      const [a, b, c, d] = [cuts[i], cuts[i + 1], rows[j], rows[j + 1]], x = (a + b) / 2, y = (c + d) / 2;
      if (gaps.some(([gx, gy, w, h]) => x > gx && x < gx + w && y > gy && y < gy + h)) continue;
      this.quad([a, c, 0], [b, c, 0], [b, d, 0], [a, d, 0], stuff, dado && y < foot ? dado : paint);
    }
    if (gable) this.face([new THREE.Vector3(0, height, 0), new THREE.Vector3(length, height, 0), new THREE.Vector3(length / 2, height + gable, 0)], stuff, paint);
    if (dado === 'red' && this.fine) this.box(length / 2, foot - .02, .012, length, .05, .024, 'plaster', 'oxblood');
    for (const gap of gaps) this.opening(...gap, stuff, paint);
  }
  opening(x, y, w, h, kind, stuff, paint) {
    const deep = kind === 'shop' ? 2.2 : .26, f = this.fine, m = x + w / 2, q = (...p) => this.quad(...p, kind === 'shop' ? 'plaster' : stuff, kind === 'shop' ? 'cream' : paint);
    q([x, y, 0], [x, y, -deep], [x, y + h, -deep], [x, y + h, 0]); q([x + w, y, -deep], [x + w, y, 0], [x + w, y + h, 0], [x + w, y + h, -deep]);
    q([x, y + h, 0], [x, y + h, -deep], [x + w, y + h, -deep], [x + w, y + h, 0]); this.quad([x, y, -deep], [x, y, 0], [x + w, y, 0], [x + w, y, -deep], 'hewn', 'tufa');
    if (kind === 'door') {
      for (const s of [-1, 1]) {
        const c = m + s * w / 4; this.box(c, y, -deep + .03, w / 2 - .02, h, .06, 'wood', 'oak');
        if (f) { for (const [py, ph] of [[.12, h * .3], [h * .42, h * .22], [h * .72, h * .22]]) { this.box(c, y + py, -deep + .075, w / 2 - .16, ph, .03, 'wood', 'deep'); } for (const v of [.2, h * .38, h * .68, h - .12]) for (const u of [-.3, 0, .3]) this.turned(c + u * w / 2, y + v, -deep + .06, [[.035, 0], [.0, .03]], 'marble', 'bronze', 6); }
      }
      this.box(m, y + h, .03, w + .5, .24, .2, 'hewn', 'tufa'); if (f) this.box(m, y + h + .24, .05, w + .7, .09, .3, 'marble', 'white');
      for (const s of [-1, 1]) this.box(m + s * (w / 2 + .1), 0, .02, .2, y + h, .1, 'hewn', 'tufa'); this.box(m, 0, .16, w + .5, y, .42, 'hewn', 'tufa');
      if (f) this.turned(m + .16, y + h * .5, -deep + .1, [[.05, 0], [.06, .03], [.05, .06]], 'marble', 'bronze', 8);
    } else if (kind === 'shop') {
      this.quad([x, y, -deep], [x + w, y, -deep], [x + w, y + h, -deep], [x, y + h, -deep], 'plaster', 'soot');
      this.box(m, y + h - .02, .02, w + .3, .2, .16, 'wood', 'oak', { grain: 1 }); this.box(m, 0, .1, w + .1, y, .26, 'hewn', 'tufa');
      const run = w * .62; this.box(x + run / 2 + .02, y, -.32, run, .92, .5, 'plaster', 'red'); this.box(x + run / 2 + .02, y + .92, -.32, run + .08, .07, .58, 'marble', 'white');
      if (f) { for (let i = 0; i < 3; i++) this.turned(x + .25 + i * run * .32, y + .99, -.34, [[.13, 0], [.15, .02], [.12, .03], [.1, .0]], 'clay', 'clay'); for (const v of [1.25, 1.75]) { this.box(m, y + v, -deep + .16, w - .1, .05, .3, 'wood', 'oak', { grain: 1, under: true }); for (let i = 0; i < 6; i++) this.jar(x + .22 + i * (w - .44) / 5, y + v + .05, -deep + .16, .3 + i % 3 * .05); } }
    } else {
      this.quad([x, y, -deep], [x + w, y, -deep], [x + w, y + h, -deep], [x, y + h, -deep], 'plaster', 'dark');
      if (f) {
        for (const u of w > .5 ? [.25, .5, .75] : [.5]) this.box(x + w * u, y, -deep + .06, .035, h, .035, 'wood', 'soot'); this.box(m, y + h / 2 - .02, -deep + .06, w, .035, .03, 'wood', 'soot', { grain: 1 });
        this.box(m, y + h, .015, w + .3, .14, .06, 'wood', 'oak', { grain: 1 }); this.box(m, y - .07, .05, w + .2, .07, .16, 'hewn', 'tufa');
      }
      if (kind === 'shutters') for (const s of [-1, 1]) this.within(m + s * (w / 2 + .01), y, .03, -s * .22, b => { b.box(s * w / 4, 0, .02, w / 2, h, .045, 'wood', 'oak'); if (f) for (const v of [.16, .84]) b.box(s * w / 4, h * v - .04, .05, w / 2 - .04, .07, .03, 'wood', 'deep', { grain: 1 }); });
    }
  }
  jar(x, y, z, h, paint = 'clay') { this.turned(x, y, z, [[.03, 0], [.1, .05], [.24, .3], [.29, .55], [.26, .72], [.11, .87], [.1, .94], [.14, 1], [.1, .99], [.08, .9]].map(([r, v]) => [r * h, v * h]), 'clay', paint, this.fine ? 14 : 5); }
  /**
   * A slope of tiles between its eave (a to b) and its ridge (d to c). Close by, every flat tile overlaps the one below and
   * round cover tiles run up the joints; from far off the same slope is one painted face.
   */
  tiles(a, b, c, d, paint = 'tile') {
    [a, b, c, d] = [a, b, c, d].map(p => new THREE.Vector3(...p));
    const side = new THREE.Vector3().subVectors(b, a), wide = side.length(), up = new THREE.Vector3().subVectors(d, a); side.divideScalar(wide);
    // A hip or a valley cuts the slope on the slant: where its ends stand at each height, measured along the eave.
    const from = up.dot(side), to = new THREE.Vector3().subVectors(c, a).dot(side) - wide; up.addScaledVector(side, -from);
    const long = up.length(), n = new THREE.Vector3().crossVectors(side, up).normalize(), at = (s, v, lift = 0) => a.clone().addScaledVector(side, s).addScaledVector(up, v).addScaledVector(n, lift), left = v => from * v, right = v => wide + to * v;
    const grain = Math.abs(n.x) > Math.abs(n.z) ? 1 : 0, drop = new THREE.Vector3(0, -.09, 0), lip = [a, b, c, d];
    // The boards and their thickness under the tiles.
    this.face([a, d, c, b].map(p => p.clone().add(drop)), 'wood', 'oak', { grain });
    for (let i = 0; i < 4; i++) { const p = lip[i], q = lip[(i + 1) % 4]; this.face([p.clone().add(drop), q.clone().add(drop), q, p], 'wood', 'deep', { grain: 1 }); }
    if (!this.fine) { this.face(lip, 'roof', paint, { grain }); return; }
    const rows = Math.max(2, Math.round(long / .5)), step = .035, first = Math.min(0, from), last = Math.max(wide, wide + to), cols = Math.max(2, Math.round((last - first) / .46));
    for (let j = 0; j < rows; j++) { const v = j / rows, w = (j + 1) / rows; this.face([at(left(v), v, step), at(right(v), v, step), at(right(w), w), at(left(w), w)], 'clay', TILE[j % 3], { grain }); this.face([at(left(v), v), at(right(v), v), at(right(v), v, step), at(left(v), v, step)], 'clay', 'deep'); }
    const r = .085, arc = [-1, -.62, 0, .62, 1].map(t => [t * r, Math.sqrt(1 - t * t * .98) * r * 1.05, new THREE.Vector3().copy(n).multiplyScalar(Math.sqrt(1 - t * t * .9)).addScaledVector(side, t).normalize()]);
    for (let i = 0; i <= cols; i++) {
      const s = first + (last - first) * i / cols, low = Math.max(from < 0 && s < 0 ? s / from : 0, to > 0 && s > wide ? (s - wide) / to : 0), high = Math.min(from > 0 && s < from ? s / from : 1, to < 0 && s > wide + to ? (s - wide) / to : 1);
      for (let j = 0; j < rows; j++) {
        const v = Math.max(low, j / rows - (j ? .02 : .012)), w = Math.min(high, (j + 1) / rows); if (w - v < .02) continue;
        const tone = COVER[(i * 7 + j * 3) % 5], foot = arc.map(([x, h]) => at(s + x * 1.12, v, h + step)), head = arc.map(([x, h]) => at(s + x * .9, w, h * .84 + .004));
        for (let k = 0; k < 4; k++) this.face([foot[k], foot[k + 1], head[k + 1], head[k]], 'clay', tone, { grain, normals: [arc[k][2], arc[k + 1][2], arc[k + 1][2], arc[k][2]] });
        if (!j) this.face([...foot].reverse(), 'clay', 'deep');
      }
    }
    // Rafter ends under the eave.
    const inward = up.clone().setY(0).normalize(), angle = Math.atan2(-side.z, side.x);
    for (let i = 0, m = Math.round(wide / .7); i <= m; i++) { const p = at(wide * (.02 + .96 * i / m), 0).addScaledVector(inward, .22); this.within(p.x, p.y - .2, p.z, angle, w => w.box(0, 0, 0, .09, .11, .5, 'wood', 'deep')); }
  }
  ridge(a, b) {
    const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), length = p.distanceTo(q), n = this.fine ? Math.max(2, Math.round(length / .5)) : 1, angle = Math.atan2(-(q.z - p.z), q.x - p.x), r = .13, k = this.fine ? 5 : 2;
    for (let i = 0; i < n; i++) this.within(...p.clone().lerp(q, i / n).toArray(), angle, w => {
      const l = length / n + .03, rise = i % 2 * .012; for (let j = 0; j < k; j++) { const e = m => { const t = Math.PI * m / k; return [Math.sin(t - Math.PI / 2) * r, Math.cos(t - Math.PI / 2) * r + rise + .02]; }, [z0, y0] = e(j), [z1, y1] = e(j + 1); w.quad([0, y1, z1], [0, y0, z0], [l, y0, z0], [l, y1, z1], 'clay', COVER[i % 5], { normals: [[0, y1, z1], [0, y0, z0], [0, y0, z0], [0, y1, z1]].map(v => new THREE.Vector3(...v)) }); }
    });
  }
  /** Two slopes and their gables' boards over a block, ridge along x. */
  gabled(x, y, z, w, d, rise, out = .42) {
    const l = x - w / 2 - .28, r = x + w / 2 + .28, k = rise / (d / 2), f = z + d / 2 + out, b = z - d / 2 - out, e = y - k * out, t = y + rise;
    this.tiles([l, e, f], [r, e, f], [r, t, z], [l, t, z]); this.tiles([r, e, b], [l, e, b], [l, t, z], [r, t, z]); this.ridge([l, t + .02, z], [r, t + .02, z]);
  }
  /** One slope over a block, high side at the back (-z). */
  lean(x, y, z, w, d, rise, out = .38, side = .2) { const l = x - w / 2 - side, r = x + w / 2 + side, k = rise / d, f = z + d / 2 + out, b = z - d / 2; this.tiles([l, y - k * out, f], [r, y - k * out, f], [r, y + rise, b], [l, y + rise, b]); }
  /** Four walls round a block; `sides` gives the options of front, right, back and left. */
  block(x, y, z, w, d, h, sides = {}, common = {}) {
    for (const [name, px, pz, angle, length] of [['front', x - w / 2, z + d / 2, 0, w], ['right', x + w / 2, z + d / 2, Math.PI / 2, d], ['back', x + w / 2, z - d / 2, Math.PI, w], ['left', x - w / 2, z - d / 2, -Math.PI / 2, d]])
      if (sides[name] !== null) this.within(px, y, pz, angle, b => b.wall(length, h, { ...common, ...sides[name] }));
  }
  shrub(x, y, z, r, paint = 'leaf') { this.turned(x, y, z, [[r * .5, 0], [r * .95, r * .35], [r * 1.05, r * .8], [r * .8, r * 1.3], [r * .3, r * 1.6], [0, r * 1.65]], 'grass', paint, this.fine ? 9 : 5); }
  geometry() {
    const g = new THREE.BufferGeometry();
    for (const [name, data, size] of [['position', this.position, 3], ['normal', this.normal, 3], ['color', this.color, 3], ['skin', this.skin, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(data, size));
    g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  }
}
const TILE = ['#c98a66', '#bf7d5a', '#d29673'], COVER = ['#c57a56', '#b86a48', '#cf8a64', '#c2754f', '#a95f42'];
const win = (x, y, w = .62, h = .8, kind = 'shutters') => [x, y, w, h, kind], slit = (x, y) => [x, y, .34, .5, 'window'];

/** Foot of the plot: a kerb of rough blocks under the walls. */
const plinth = (b, w, d, x = 0, z = 0) => b.box(x, 0, z, w + .16, .16, d + .16, 'rubble', 'tufa');
const yardGoods = (b, x, z, n = 3) => { for (let i = 0; i < n; i++) b.jar(x + i * .42, .1, z + (i % 2) * .2, .8 + (i % 3) * .14, i % 2 ? 'clay' : 'rose'); };
const bench = (b, x, z, angle = 0) => b.within(x, 0, z, angle, w => { w.box(0, .4, 0, 1.3, .07, .34, 'wood', 'oak', { grain: 1, under: true }); for (const s of [-.5, .5]) w.box(s, 0, 0, .1, .4, .3, 'hewn', 'tufa'); });
const pergola = (b, x, z, w, d) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.post(x + sx * w / 2, 0, z + sz * d / 2, .06, 2.3); for (let i = 0; i < 5; i++) b.box(x, 2.3, z - d / 2 + i * d / 4, w + .5, .07, .07, 'wood', 'oak', { grain: 1, under: true }); for (let i = 0; i < (b.fine ? 12 : 4); i++) b.shrub(x - w / 2 + (i * 37 % 100) / 100 * w, 2.3, z - d / 2 + (i * 61 % 100) / 100 * d, .32, i % 3 ? 'leaf' : 'green'); };
const pool = (b, x, z, w, d) => { b.box(x, .1, z, w + .5, .14, d + .5, 'marble', 'tufa'); b.quad([x - w / 2, .245, z + d / 2], [x + w / 2, .245, z + d / 2], [x + w / 2, .245, z - d / 2], [x - w / 2, .245, z - d / 2], 'marble', 'water'); };

/** A house round an atrium: four ranges whose roofs fall to an opening over the basin; shops beside the street door. */
function atrium(b, s) {
  const W = 8.7, D = 8.7, h = 3.5, hole = 2.3, k = .32, top = h + .25 + k * (W - hole) / 2, open = h + .25; plinth(b, W, D);
  b.block(0, .1, 0, W, D, h, { front: { gaps: [[3.72, .16, 1.26, 2.35, 'door'], ...(s.shops ? [[.6, .16, 2.05, 2.3, 'shop'], [6.05, .16, 2.05, 2.3, 'shop']] : [win(1.4, 1.5), win(6.6, 1.5)])] }, right: { gaps: [slit(2, 2.1), win(5, 1.6)] }, back: { gaps: [slit(1.5, 2.2), slit(4.2, 2.2), slit(6.8, 2.2)] }, left: { gaps: [slit(2.4, 2.1), slit(6, 2.1)] } }, s);
  // The outer walls rise to the ridge that runs round the plot, and the roofs fall inward from it.
  const H = hole / 2, X = W / 2 + .12, Z = D / 2 + .12, y = h + .1; b.block(0, y, 0, W, D, top - y - .06, {}, { ...s, dado: null });
  b.tiles([H, open, H], [-H, open, H], [-X, top, Z], [X, top, Z]); b.tiles([-H, open, -H], [H, open, -H], [X, top, -Z], [-X, top, -Z]); b.tiles([H, open, -H], [H, open, H], [X, top, Z], [X, top, -Z]); b.tiles([-H, open, H], [-H, open, -H], [-X, top, -Z], [-X, top, Z]);
  for (const [p, q] of [[[-X, Z], [X, Z]], [[X, Z], [X, -Z]], [[X, -Z], [-X, -Z]], [[-X, -Z], [-X, Z]]]) b.ridge([p[0], top + .02, p[1]], [q[0], top + .02, q[1]]);
  // The court below the opening.
  b.quad([-3.3, .14, 3.3], [3.3, .14, 3.3], [3.3, .14, -3.3], [-3.3, .14, -3.3], 'marble', 'cream'); pool(b, 0, 0, 1.7, 1.7);
  for (const [px, pz, a] of [[3.2, 3.2, Math.PI], [3.2, -3.2, -Math.PI / 2], [-3.2, -3.2, 0], [-3.2, 3.2, Math.PI / 2]]) b.within(px, .1, pz, a, w => w.wall(6.4, h, { paint: 'ochre', dado: 'oxblood', gaps: [win(2.7, .1, 1, 2, 'window')] }));
  if (s.columns) for (const x of [-H - .05, H + .05]) for (const z of [-H - .05, H + .05]) b.column(x, .14, z, .16, h - .1);
  bench(b, -3.1, D / 2 + .3); if (b.fine) { b.shrub(-H - .6, .14, H + .5, .3); b.jar(H + .7, .14, -H - .6, .9); }
}
/** Two floors on the street with a gallery, a walled court behind and a kitchen range along it. */
function storeyed(b, s) {
  const W = 8.6; plinth(b, W, 4.4, 0, 2.05); plinth(b, 3.2, 4.3, -2.7, -2.2);
  b.block(0, .1, 2.05, W, 4.3, 5.7, { front: { gaps: [[3.9, .16, 1.2, 2.3, 'door'], s.shops ? [.5, .16, 2.3, 2.3, 'shop'] : win(1.3, 1.5), win(6.3, 1.5), win(1.2, 3.75), win(3.95, 3.75, .95, 1.6, 'shutters'), win(6.6, 3.75)] }, right: { gable: 0, gaps: [slit(1.8, 1.9), win(1.8, 3.9)] }, left: { gaps: [win(1.9, 3.9)] }, back: { gaps: [win(1.6, 3.9), win(6.3, 3.9), win(3.8, .16, 1, 2.1, 'window')] } }, s);
  for (const x of [-W / 2, W / 2]) b.within(x, 5.8, 2.05 + (x > 0 ? 2.15 : -2.15), x > 0 ? Math.PI / 2 : -Math.PI / 2, w => w.wall(4.3, .01, { ...s, dado: null, gable: 1.02 }));
  b.gabled(0, 5.85, 2.05, W, 4.3, 1.02, .5);
  if (s.gallery) { b.box(0, 3.35, 4.62, W - .5, .12, .95, 'wood', 'oak', { grain: 1, under: true }); for (let i = 0; i < 7; i++) b.box(-W / 2 + .5 + i * 1.27, 3.1, 4.6, .14, .25, .9, 'wood', 'deep'); for (let i = 0; i <= (b.fine ? 26 : 6); i++) b.box(-W / 2 + .35 + i * (W - .7) / (b.fine ? 26 : 6), 3.47, 5.05, .045, .85, .045, 'wood', 'oak'); b.box(0, 4.3, 5.05, W - .6, .08, .09, 'wood', 'oak', { grain: 1, under: true }); for (const x of [-W / 2 + .35, 0, W / 2 - .35]) b.post(x, .1, 5.02, .075, 3.3); }
  b.block(-2.7, .1, -2.2, 3.2, 4.2, 2.7, { right: { gaps: [win(1.5, .16, .95, 2, 'window'), slit(3.2, 1.6)] }, front: null }, { ...s, dado: null }); b.within(-2.7, 2.85, -2.2, -Math.PI / 2, w => w.lean(0, 0, 0, 4.2, 3.2, -.0 + 1.0, .3, .1));
  // The court: a wall to the lane, a tree-shaded table and the household's jars.
  b.box(1.7, 0, -4.25, 5.6, 2, .28, 'rubble', 'tufa'); b.box(1.7, 2, -4.25, 5.7, .1, .42, 'clay', 'clay'); b.box(4.2, 0, -2.2, .28, 2, 4.2, 'rubble', 'tufa'); b.box(4.2, 2, -2.2, .42, .1, 4.3, 'clay', 'clay');
  b.quad([-1, .06, -.1], [4.1, .06, -.1], [4.1, .06, -4.1], [-1, .06, -4.1], 'gravel', 'pale'); yardGoods(b, .1, -3.8, 5); pergola(b, 2.7, -1.5, 2, 1.9); bench(b, 2.7, -1.5);
}
/** A cottage on two sides of a working yard. */
function angled(b, s) {
  plinth(b, 8.4, 3.7, 0, -2.3); plinth(b, 3.4, 4.4, -2.5, 1.85);
  b.block(0, .1, -2.3, 8.4, 3.6, 3, { front: { gaps: [[4.9, .16, 1.1, 2.15, 'door'], win(6.8, 1.4)] }, back: { gaps: [slit(1.4, 1.9), slit(4, 1.9), slit(6.6, 1.9)] }, right: { gaps: [win(1.5, 1.4)] } }, s);
  for (const x of [-4.2, 4.2]) b.within(x, 3.1, -2.3 + (x > 0 ? 1.8 : -1.8), x > 0 ? Math.PI / 2 : -Math.PI / 2, w => w.wall(3.6, .01, { ...s, dado: null, gable: .82 })); b.gabled(0, 3.15, -2.3, 8.4, 3.6, .82);
  b.block(-2.5, .1, 1.85, 3.4, 4.5, 2.6, { front: { gaps: s.shops ? [[.7, .16, 2, 2.1, 'shop']] : [win(1.35, 1.35)], gable: .72 }, right: { gaps: [win(2, 1.35)] }, back: null }, s);
  b.within(-2.5, 2.75, 1.85, Math.PI / 2, w => w.gabled(0, 0, 0, 4.5, 3.4, .72, .3));
  b.quad([-.8, .05, 4], [4.2, .05, 4], [4.2, .05, -.5], [-.8, .05, -.5], 'earth', 'pale'); pergola(b, 2.1, .6, 3.2, 1.6); bench(b, 2, .4); yardGoods(b, 3.1, 3.4, 3);
  b.box(3.4, 0, 4.1, 1.8, .9, .26, 'rubble', 'tufa'); b.box(4.2, 0, 2.1, .26, .9, 3.8, 'rubble', 'tufa'); b.box(.2, 0, 4.1, 1.4, .9, .26, 'rubble', 'tufa');
  b.turned(1.1, .05, 3, [[.75, 0], [.78, .4], [.62, .85], [.3, 1.1], [0, 1.16]], 'plaster', 'rose'); b.box(1.1, .3, 3.72, .4, .42, .12, 'plaster', 'dark');
}
/** A tall front under one long roof, let floor by floor, with a stair up its side. */
function tenement(b, s) {
  const W = 8.2, D = 6.6; plinth(b, W, D, 0, .3);
  b.block(0, .1, .3, W, D, 6.2, { front: { gaps: [[.45, .16, 2.1, 2.35, 'shop'], [3.55, .16, 1.1, 2.35, 'door'], [5.6, .16, 2.1, 2.35, 'shop'], ...[1, 3.75, 6.4].flatMap(x => [win(x, 3.35), win(x, 4.95, .55, .7)])] }, right: { gaps: [win(1.2, 3.4), win(4.4, 3.4), slit(2.8, 5)] }, left: { gaps: [win(1.4, 3.4), slit(4.6, 5)] }, back: { gaps: [1, 3.7, 6.5].map(x => slit(x, 3.6)) } }, s);
  for (const x of [-W / 2, W / 2]) b.within(x, 6.3, .3 + (x > 0 ? D / 2 : -D / 2), x > 0 ? Math.PI / 2 : -Math.PI / 2, w => w.wall(D, .01, { ...s, dado: null, gable: 1.3 }));
  b.gabled(0, 6.35, .3, W, D, 1.3, .55); b.box(0, 2.95, 3.85, W + .1, .14, .6, 'wood', 'oak', { grain: 1, under: true }); b.within(0, 3.1, 3.92, 0, w => w.lean(0, 0, 0, W, .75, .3, .1, .05));
  for (let i = 0; i < 9; i++) b.box(-W / 2 + .9 + i * .33, 0, -3.42, .33, .24 * (i + 1), .85, 'hewn', 'tufa');
  yardGoods(b, 2.2, -3.6, 4);
}
/** Flat roofs with parapets round a small court, as they were built across the sea in Africa and Spain. */
function terraced(b, s) {
  const W = 8.6, high = s.high ?? 5.4, sill = high > 4.4 ? 3.3 : 1.5; plinth(b, W, 8.6);
  b.block(0, .1, -2.4, W, 3.8, high, { front: { gaps: [win(1.2, sill), win(6.6, sill), win(3.7, .16, 1.1, 2.1, 'window')] }, back: { gaps: [slit(1.5, 2), slit(4.1, sill + .3), slit(6.8, 2)] }, right: { gaps: [win(1.5, sill)] }, left: { gaps: [slit(1.7, sill)] } }, s);
  b.block(0, .1, 2.6, W, 3.2, 3, { front: { gaps: [[3.75, .16, 1.15, 2.15, 'door'], win(1.3, 1.5, .5, .7), win(6.7, 1.5, .5, .7)] }, back: { gaps: [win(3.7, .16, 1.1, 2.1, 'window')] } }, s); b.block(-3.4, .1, .25, 1.8, 1.6, 2.9, { front: null, back: null }, s);
  for (const [z, d, y] of [[-2.4, 3.8, high + .1], [2.6, 3.2, 3.1]]) { b.quad([-W / 2, y - .3, z + d / 2], [W / 2, y - .3, z + d / 2], [W / 2, y - .3, z - d / 2], [-W / 2, y - .3, z - d / 2], 'plaster', 'mud'); for (const [px, pz, w, q] of [[0, z + d / 2 - .1, W, .22], [0, z - d / 2 + .1, W, .22], [-W / 2 + .1, z, .22, d], [W / 2 - .1, z, .22, d]]) b.box(px, y - .3, pz, w, .75, q, 'plaster', s.paint); if (b.fine) for (let i = 0; i < 9; i++) b.post(-W / 2 + .7 + i * .9, y - .62, z + d / 2 + .1, .06, .1); }
  b.quad([-2.5, .12, 1], [W / 2, .12, 1], [W / 2, .12, -.5], [-2.5, .12, -.5], 'hewn', 'tufa'); b.box(W / 2 - .1, 0, .25, .24, 2.6, 1.6, 'plaster', s.paint);
  for (const x of [1.2, 3.8]) for (const z of [1.5, 3.9]) b.post(x, 2.8, z, .05, 2); b.quad([1.1, 4.8, 4], [3.9, 4.8, 4], [3.9, 4.9, 1.4], [1.1, 4.9, 1.4], 'linen', 'rose'); b.quad([1.1, 4.88, 1.4], [3.9, 4.88, 1.4], [3.9, 4.78, 4], [1.1, 4.78, 4], 'linen', 'rose');
  b.turned(-1.2, .12, .3, [[.5, 0], [.5, .55], [.36, .55], [.36, .1]], 'hewn', 'tufa'); yardGoods(b, 1.4, .2, 3); for (let i = 0; i < 10; i++) b.box(-3.95 + i * .3, 0, 4.6, .3, .26 * (i + 1) * .9, .5, 'plaster', s.paint);
}
/** Timber, wattle and a deep thatch, with a stack, a loom hung in the light and a pen. */
function thatched(b, s) {
  const round = s.round, r = 3.5, h = 1.9, sides = b.fine ? 26 : 9;
  if (round) {
    b.turned(-.3, 0, -.5, [[r + .1, 0], [r + .1, .35], [r, .36], [r, h]], 'plaster', 'mud', sides); for (let i = 0; i < 13; i++) { const a = i / 13 * Math.PI * 2 + .24; b.post(-.3 + Math.sin(a) * (r + .02), 0, -.5 + Math.cos(a) * (r + .02), .09, h); }
    b.turned(-.3, 0, -.5, [[r + .85, h - .45], [r + .8, h - .22], [r * .62, h + 1.9], [r * .22, h + 3.5], [.12, h + 4.1], [0, h + 4.2]], 'thatch', 'straw', sides); b.turned(-.3, 0, -.5, [[r - .1, h], [r + .85, h - .45]], 'thatch', 'thatched', sides);
    b.box(-.3, .05, -.5 + r, 1.1, h - .1, .3, 'wood', 'oak'); b.box(-.3, .05, -.5 + r + .16, .85, h - .35, .05, 'wood', 'dark'); b.box(-.3, h - .1, -.5 + r + .1, 1.5, .16, .4, 'wood', 'oak', { grain: 1 });
  } else {
    plinth(b, 7.6, 4.6, 0, -1.2); b.block(0, .1, -1.2, 7.4, 4.4, 2.3, { front: { gaps: [[3.1, .1, 1.05, 1.62, 'door'], win(1, 1.1, .5, .6), win(5.7, 1.1, .5, .6)] } }, { ...s, paint: 'mud', dado: null });
    for (let i = 0; i < 7; i++) b.box(-3.7 + i * 1.233, .1, 1.02, .13, 2.3, .08, 'wood', 'deep'); for (const x of [-3.7, 3.7]) b.within(x, 2.4, -1.2 + (x > 0 ? 2.2 : -2.2), x > 0 ? Math.PI / 2 : -Math.PI / 2, w => w.wall(4.4, .01, { paint: 'mud', dado: null, gable: 2.6 }));
    const e = 1.75, t = 5.1, f = 1.65, k = -4.05, m = -1.2; for (const [z0, z1, flip] of [[f, m, false], [k, m, true]]) { const l = flip ? 4.2 : -4.2; b.quad([l, e, z0], [-l, e, z0], [-l, t, z1], [l, t, z1], 'thatch', 'straw'); b.quad([l, e - .3, z0], [-l, e - .3, z0], [-l, e, z0], [l, e, z0], 'thatch', 'thatched'); b.quad([l, e - .3, z0], [l, t - .35, z1], [-l, t - .35, z1], [-l, e - .3, z0], 'thatch', 'thatched'); }
    for (const s2 of [-1, 1]) for (const [z0, z1] of [[f, m], [m, k]]) { const p = s2 > 0 ? [z0, z1] : [z1, z0], y = z => z === m ? t : e; b.quad([s2 * 4.2, y(p[0]) - .33, p[0]], [s2 * 4.2, y(p[1]) - .33, p[1]], [s2 * 4.2, y(p[1]), p[1]], [s2 * 4.2, y(p[0]), p[0]], 'thatch', 'thatched'); } b.box(0, t - .1, m, 8.5, .2, .4, 'thatch', 'straw', { grain: 1 });
  }
  b.quad([-4.2, .03, 4.2], [4.2, .03, 4.2], [4.2, .03, 1.2], [-4.2, .03, 1.2], 'earth', 'pale');
  for (let i = 0; i < 9; i++) { b.post(1.6 + i * .32, 0, 4.1, .04, 1); } for (const y of [.35, .75]) b.box(2.9, y, 4.1, 2.7, .06, .05, 'wood', 'oak', { grain: 1, under: true }); b.turned(-2.8, 0, 3, [[.95, 0], [1.1, .5], [.8, 1.4], [.1, 2.1], [0, 2.1]], 'thatch', 'straw'); for (let i = 0; i < 5; i++) b.within(3.2, .12 + (i > 2 ? .2 : 0), 2.6 + (i % 3) * .24, 0, w => w.box(0, 0, 0, 1.4, .18, .2, 'bark', 'white', { grain: 1 }));
  yardGoods(b, .8, 3.7, 2);
}
/** An open-fronted shop with its loft, bench, rack and fuel. */
function workshop(b, s) {
  plinth(b, 8.5, 7, 0, -.6); const flat = s.flat;
  b.block(0, .1, -.9, 8.4, 6.2, 3.4, { front: { gaps: [[.6, .16, 3, 2.7, 'shop'], [4.6, .16, 3.1, 2.7, 'shop']] }, right: { gaps: [win(3, 1.6)] }, left: { gaps: [win(2.6, 1.6)] }, back: { gaps: [slit(2, 2.2), slit(6, 2.2)] } }, s);
  if (flat) { b.quad([-4.2, 3.35, 2.2], [4.2, 3.35, 2.2], [4.2, 3.35, -4], [-4.2, 3.35, -4], 'plaster', 'mud'); for (const [x, z, w, d] of [[0, 2.1, 8.4, .22], [0, -3.9, 8.4, .22], [-4.1, -.9, .22, 6.2], [4.1, -.9, .22, 6.2]]) b.box(x, 3.4, z, w, .6, d, 'plaster', s.paint); }
  else { for (const x of [-4.2, 4.2]) b.within(x, 3.5, -.9 + (x > 0 ? 3.1 : -3.1), x > 0 ? Math.PI / 2 : -Math.PI / 2, w => w.wall(6.2, .01, { ...s, dado: null, gable: 1.35 })); b.gabled(0, 3.55, -.9, 8.4, 6.2, 1.35); }
  for (const x of [-4, -1.35, 1.35, 4]) b.post(x, .1, 3.75, .09, 2.55); b.box(0, 2.62, 3.75, 8.5, .15, .15, 'wood', 'oak', { grain: 1, under: true }); if (flat) b.quad([-4.3, 2.7, 4], [4.3, 2.7, 4], [4.3, 3.2, 2.2], [-4.3, 3.2, 2.2], 'thatch', 'straw'); else b.within(0, 2.8, 3, 0, w => w.lean(0, 0, 0, 8.3, 1.6, .55, .25, .1));
  b.box(2.4, .7, 3.2, 2.2, .1, .7, 'wood', 'oak', { grain: 1, under: true }); for (const x of [1.5, 3.3]) for (const z of [2.95, 3.45]) b.box(x, 0, z, .1, .7, .1, 'wood', 'oak'); for (let i = 0; i < 6; i++) b.within(-3.4 + (i % 3) * .1, .1 + Math.floor(i / 3) * .2, 3.1 + (i % 3) * .22, 0, w => w.box(0, 0, 0, 1.5, .18, .2, 'bark', 'white', { grain: 1 })); yardGoods(b, -1.6, 3.3, 4);
}
/** A corn store on piers: thick buttressed walls, slits for air and a loading door. */
function storehouse(b, s) {
  for (const x of [-3.4, -1.1, 1.1, 3.4]) for (const z of [-3, 0, 3]) b.box(x, 0, z, .7, .7, .7, 'hewn', 'tufa'); b.box(0, .7, 0, 8.6, .22, 7.4, 'wood', 'oak', { grain: 1, under: true });
  const gaps = n => Array.from({ length: n }, (_, i) => [.95 + i * 1.32, 2.4, .2, .75, 'window']); b.block(0, .92, 0, 8.3, 7.1, 3.9, { front: { gaps: [[3.3, .05, 1.7, 2.4, 'door'], ...gaps(6).filter((_, i) => i < 2 || i > 3)] }, right: { gaps: gaps(5) }, left: { gaps: gaps(5) }, back: { gaps: gaps(6) } }, { ...s, stuff: s.stuff ?? 'stone', paint: s.stuff ? s.paint : 'white', dado: null });
  for (const x of [-4.15, -2.6, 2.6, 4.15]) for (const z of [-3.6, 3.6]) b.box(x, 0, z, .42, 4.3, .42, 'stone', 'white', { slope: z > 0 ? .3 : 0 }); for (const z of [-1.2, 1.2]) for (const x of [-4.2, 4.2]) b.box(x, 0, z, .42, 4.3, .42, 'stone', 'white');
  if (s.flat) { b.quad([-4.2, 4.8, 3.6], [4.2, 4.8, 3.6], [4.2, 4.8, -3.6], [-4.2, 4.8, -3.6], 'plaster', 'mud'); for (const [x, z, w, d] of [[0, 3.5, 8.4, .22], [0, -3.5, 8.4, .22], [-4.1, 0, .22, 7.1], [4.1, 0, .22, 7.1]]) b.box(x, 4.7, z, w, .55, d, 'plaster', s.paint); }
  else if (s.thatch) { for (const f of [1, -1]) b.quad([-4.6 * f, 4.4, 4.2 * f], [4.6 * f, 4.4, 4.2 * f], [4.6 * f, 7.6, 0], [-4.6 * f, 7.6, 0], 'thatch', 'straw'); for (const x of [-4.15, 4.15]) b.within(x, 4.82, x > 0 ? 3.55 : -3.55, x > 0 ? Math.PI / 2 : -Math.PI / 2, w => w.wall(7.1, .01, { ...s, dado: null, gable: 2.4 })); }
  else { for (const x of [-4.15, 4.15]) b.within(x, 4.82, x > 0 ? 3.55 : -3.55, x > 0 ? Math.PI / 2 : -Math.PI / 2, w => w.wall(7.1, .01, { ...s, stuff: 'stone', paint: 'cream', dado: null, gable: 1.5 })); b.gabled(0, 4.87, 0, 8.3, 7.1, 1.5, .55); }
  for (let i = 0; i < 4; i++) b.box(0, 0, 4.72 - i * .3, 2, .23 * (i + 1), .3, 'hewn', 'tufa'); for (let i = 0; i < 6; i++) b.turned(2 + (i % 3) * .55, i > 2 ? .4 : 0, 4.1 + (i % 2) * .2, [[.2, 0], [.28, .12], [.27, .3], [.12, .42], [.1, .5]], 'linen', 'cream', b.fine ? 9 : 5);
}
/** A farmstead: the house, a byre, a walled yard with a stack, a cart shelter and a kitchen garden. */
function farmstead(b, s) {
  plinth(b, 5.6, 3.6, -1.5, -2.6); b.block(-1.5, .1, -2.6, 5.6, 3.6, 4.4, { front: { gaps: [[2.2, .16, 1.1, 2.1, 'door'], win(.8, 1.4), win(4.2, 1.4), win(.9, 3.1, .5, .6), win(4.2, 3.1, .5, .6)] }, back: { gaps: [slit(1.4, 2), slit(4, 2)] }, left: { gaps: [win(1.5, 3, .5, .6)] }, right: { gaps: [win(1.5, 3, .5, .6)] } }, s);
  if (s.flat) { b.quad([-4.3, 4.35, -.8], [1.3, 4.35, -.8], [1.3, 4.35, -4.4], [-4.3, 4.35, -4.4], 'plaster', 'mud'); for (const [x, z, w, d] of [[-1.5, -.9, 5.6, .22], [-1.5, -4.3, 5.6, .22], [-4.2, -2.6, .22, 3.6], [1.2, -2.6, .22, 3.6]]) b.box(x, 4.4, z, w, .55, d, 'plaster', s.paint); } else { for (const x of [-4.3, 1.3]) b.within(x, 4.5, -2.6 + (x > 0 ? 1.8 : -1.8), x > 0 ? Math.PI / 2 : -Math.PI / 2, w => w.wall(3.6, .01, { ...s, dado: null, gable: .85 })); b.gabled(-1.5, 4.55, -2.6, 5.6, 3.6, .85); }
  b.block(3, .1, -2.4, 2.7, 4, 2.3, { front: { gaps: [[.5, .1, 1.6, 1.9, 'window']] }, left: null }, { ...s, stuff: 'rubble', paint: 'tufa', dado: null }); b.within(3, 2.45, -2.4, Math.PI / 2, w => w.lean(0, 0, 0, 4, 2.7, .8, .3, .1));
  b.quad([-4.4, .04, 4.3], [4.4, .04, 4.3], [4.4, .04, -.7], [-4.4, .04, -.7], 'earth', 'pale'); for (const [x, z, w, d] of [[-4.35, 1.7, .3, 5.2], [4.35, 1.7, .3, 5.2], [-2.9, 4.3, 3.1, .3], [2.7, 4.3, 3.5, .3]]) { b.box(x, 0, z, w, 1.15, d, 'rubble', 'tufa'); b.box(x, 1.15, z, w + .1, .09, d + .1, 'clay', 'clay'); }
  b.turned(-3.1, 0, 2.6, [[.9, 0], [1.05, .6], [.95, 1.4], [.4, 2.3], [0, 2.6]], 'thatch', 'straw', b.fine ? 16 : 7); pergola(b, 2.6, 1, 2.4, 1.6); for (let i = 0; i < 3; i++) { b.box(.3 + i * .75, 0, 3, .55, .12, 1.8, 'tilth', 'pale'); for (let j = 0; j < 4; j++) b.shrub(.3 + i * .75, .1, 2.3 + j * .46, .15, i % 2 ? 'leaf' : 'green'); }
  for (let i = 0; i < 3; i++) b.turned(-1.6 + i * .95, 0, -.25, [[.2, 0], [.42, .3], [.46, .7], [.3, 1], [.24, 1.02], [.3, 1.08]], 'clay', 'clay');
}

const ITALIC = { paint: 'white', dado: 'red' }, GREEK = { paint: 'cream', dado: 'ochre' }, PUNIC = { paint: 'white', dado: null, flat: true }, IBERIAN = { paint: 'mud', dado: 'white', flat: true, high: 4.6 }, GALLIC = { paint: 'mud', dado: null, stuff: 'plaster', thatch: true };
/** What stands for each house the town knows by name. */
const DESIGNS = {
  roman_house_a: [atrium, { ...ITALIC, shops: true }], roman_house_b: [storeyed, { ...ITALIC, paint: 'cream', gallery: true }], roman_house_c: [angled, { ...ITALIC, paint: 'ochre' }], roman_house_d: [tenement, { ...ITALIC, paint: 'pale' }],
  rome_fc: [farmstead, ITALIC], rome_workshop: [workshop, { ...ITALIC, paint: 'cream' }], rome_storehouse: [storehouse, ITALIC],
  hele_house_a: [atrium, { ...GREEK, columns: true }], hele_storehouse: [storehouse, GREEK], hele_workshop: [workshop, GREEK],
  kart_house_01: [terraced, PUNIC], kart_house_02: [terraced, { ...PUNIC, paint: 'rose', high: 6.3 }], kart_storehouse: [storehouse, { ...PUNIC, stuff: 'stone', paint: 'cream' }], kart_workshop: [workshop, PUNIC],
  gaul_house_a: [thatched, { ...GALLIC, round: true }], gaul_house_b: [thatched, GALLIC], gaul_storehouse_a: [storehouse, { ...GALLIC, stuff: 'wood', paint: 'oak' }], gaul_workshop: [workshop, { ...GALLIC, flat: true }],
  iber_house_1: [terraced, IBERIAN], iber_house_2: [terraced, { ...IBERIAN, paint: 'ochre', high: 3.4 }], iber_storehouse: [storehouse, { ...IBERIAN, stuff: 'rubble', paint: 'cream' }], iber_siege_workshop_struct1: [workshop, IBERIAN]
};
/** The shape of a named house, with its plain twin in `userData.plain`. */
export function houseShape(name) {
  const [design, style] = DESIGNS[name], [fine, plain] = [true, false].map(detail => { const b = new Builder(detail); design(b, style); return b.geometry(); });
  fine.userData.plain = plain; return fine;
}
export const hasDesign = name => Object.hasOwn(DESIGNS, name);
export const houseSurface = (forge, tint, wall, roof) => edificeSurface(new THREE.MeshStandardMaterial({ vertexColors: true, color: tint, roughness: .92 }), forge, wall, roof);
