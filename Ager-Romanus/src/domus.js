// Houses as they were built: walls with real openings and reveals, tiles laid in courses, shutters, thresholds, courts with
// their basins. Everything is measured in metres on a plot about nine metres square, facing +z, and merged into one shape a
// house, whose vertices say what each face is made of. A plain twin with the same outline serves from far away.
import * as THREE from 'three';
import { SURFACES, edificeSurface } from './forge.js';
import { finishCoordinates } from './architectural-finish.js';
import { noise } from './scene-model.js';

const METRE = .1, skin = name => SURFACES[name].layer;
const PAINT = { white: '#fbf6e8', cream: '#f2e3bf', ochre: '#e3b878', rose: '#dcae8f', red: '#a04a39', oxblood: '#743229', dark: '#1f1a14', soot: '#4a4137', oak: '#d8c3a0', pale: '#f3e6cd', green: '#a9cf95', blue: '#6f8fa3', leaf: '#c3dc86', bronze: '#c79a4e', tufa: '#eadcc0', tile: '#ffffff', deep: '#e9d6c8', water: '#5f8f94', straw: '#ffe9b4', thatched: '#a48e62', clay: '#d08a62', mud: '#dcc49a' };

/** Collects faces. Every piece is put through the current frame, so a wing or a wall is described in its own square. */
export class Builder {
  constructor(fine, { cover = 'tile', arch = 'roman', loose = 0, seed = 0, trim = 'oak' } = {}) { Object.assign(this, { fine, cover, arch, loose, seed, trim, walls: 0 }); this.position = []; this.normal = []; this.color = []; this.skin = []; this.frame = new THREE.Matrix4(); this.turn = new THREE.Matrix3(); this.v = new THREE.Vector3(); this.c = new THREE.Color(); }
  within(x, y, z, angle, draw) {
    const outer = this.frame, spin = this.turn;
    this.frame = outer.clone().multiply(new THREE.Matrix4().makeRotationY(angle).setPosition(x, y, z)); this.turn = new THREE.Matrix3().getNormalMatrix(this.frame);
    draw(this); this.frame = outer; this.turn = spin; return this;
  }
  /**
   * A face through its corners, counter-clockwise from outside. `grain` lays the surface across instead of along;
   * `role` says that the face is the field (1) or the dado (2) of a painted wall, whose colours belong to the house. */
  face(corners, stuff, paint, { grain = 0, normals = null, role = 0 } = {}) {
    const [a, b, c] = corners, flat = normals ? null : new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize(), layer = skin(stuff);
    this.c.set(PAINT[paint] ?? paint);
    for (let i = 1; i < corners.length - 1; i++) for (const k of [0, i, i + 1]) {
      this.v.copy(corners[k]).applyMatrix4(this.frame); this.position.push(this.v.x * METRE, this.v.y * METRE, this.v.z * METRE);
      this.v.copy(normals ? normals[k] : flat).applyMatrix3(this.turn).normalize(); this.normal.push(this.v.x, this.v.y, this.v.z);
      this.color.push(this.c.r, this.c.g, this.c.b); this.skin.push(layer, grain + (stuff === 'plaster' ? role * 2 : 0));
    }
  }
  quad(a, b, c, d, stuff, paint, more) { this.face([a, b, c, d].map(p => p.isVector3 ? p : new THREE.Vector3(...p)), stuff, paint, more); }
  /** A block standing on y, centred on x and z. `open` leaves out faces nobody sees. */
  box(x, y, z, w, h, d, stuff, paint, { grain = 0, under = false, slope = 0, role = 0 } = {}) {
    const l = x - w / 2, r = x + w / 2, b = z - d / 2, f = z + d / 2, t = y + h, s = slope, q = (...p) => this.quad(...p, stuff, paint, { grain, role });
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
  /** A full sack, tied at the neck. */
  sack(x, y, z, paint = 'cream') { this.turned(x, y, z, this.fine ? [[.2, 0], [.27, .05], [.29, .2], [.27, .38], [.2, .51], [.06, .6], [.12, .69], [.01, .67]] : [[.22, 0], [.29, .2], [.06, .6], [.1, .69]], 'linen', paint, this.fine ? 12 : 5); }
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
    gaps = this.settle(gaps, length);
    const cuts = [...new Set([0, length, ...gaps.flatMap(([x, , w]) => [x, x + w])])].sort((a, b) => a - b), rows = [...new Set([0, dado ? Math.min(foot, height) : 0, height, ...gaps.flatMap(([, y, , h]) => [y, y + h])])].sort((a, b) => a - b);
    for (let i = 0; i < cuts.length - 1; i++) for (let j = 0; j < rows.length - 1; j++) {
      const [a, b, c, d] = [cuts[i], cuts[i + 1], rows[j], rows[j + 1]], x = (a + b) / 2, y = (c + d) / 2;
      if (gaps.some(([gx, gy, w, h]) => x > gx && x < gx + w && y > gy && y < gy + h)) continue;
      this.quad([a, c, 0], [b, c, 0], [b, d, 0], [a, d, 0], stuff, dado && y < foot ? dado : paint, { role: dado && y < foot ? 2 : 1 });
    }
    if (gable) this.face([new THREE.Vector3(0, height, 0), new THREE.Vector3(length, height, 0), new THREE.Vector3(length / 2, height + gable, 0)], stuff, paint, { role: 1 });
    // Painted rules stop at the reveals. Longer panels get a row of lozenges
    // below the line, in local house colours.
    if (dado && this.fine && stuff === 'plaster' && height > foot+.15) {
      const pattern = Math.floor(noise(this.seed,73)*5), ink = ['oxblood','soot','oxblood','blue','soot'][pattern];
      for (let i=1; i<cuts.length; i++) {
        const a=cuts[i-1], b=cuts[i], mid=(a+b)/2;
        if (gaps.some(([x,y,w,h])=>mid>x && mid<x+w && y<foot+.13 && y+h>foot-.32)) continue;
        const line=(y,h,hue)=>this.quad([a,y,.007],[b,y,.007],[b,y+h,.007],[a,y+h,.007],'plaster',hue);
        line(foot-.04,.055,ink);
        if (!pattern) continue;
        line(foot+.07,.024,ink);
        line(foot-.098,.019,'cream');
        if (b-a<1.6 || pattern===1) continue;
        const count=Math.floor((b-a)/1.25);
        for(let j=0;j<count;j++){
          const x=a+(j+.5)*(b-a)/count, y=foot-.21;
          this.quad([x-.135,y,.009],[x,y-.08,.009],[x+.135,y,.009],[x,y+.08,.009],'plaster','cream');
          this.quad([x-.075,y,.013],[x,y-.039,.013],[x+.075,y,.013],[x,y+.039,.013],'plaster',ink);
        }
      }
    }
    for (const gap of gaps) this.opening(...gap, stuff, paint);
  }
  /** No two builders set their windows alike: each is moved, cut wider or narrower, left without shutters, or walled up. */
  settle(gaps, length) {
    const n = this.walls++; if (!this.loose) return gaps;
    return gaps.flatMap((gap, i) => {
      const [x, y, w, h, kind] = gap, r = k => noise(this.seed * 53 + n * 17 + i, k); if (kind === 'door' || kind === 'plank' || kind === 'shop' || h > 1.5) return [gap];
      if (r(1) < .1 * this.loose) return [];
      const wide = w * (1 + (r(2) - .5) * .5 * this.loose), tall = h * (1 + (r(3) - .5) * .4 * this.loose), left = Math.max(.25, ...gaps.filter(g => g !== gap && g[0] < x).map(g => g[0] + g[2] + .75)), right = Math.min(length - .25, ...gaps.filter(g => g !== gap && g[0] > x).map(g => g[0] - .75)) - wide;
      return [[right > left ? Math.min(right, Math.max(left, x + (r(4) - .5) * .9 * this.loose)) : x, y + (r(5) - .5) * .24 * this.loose, wide, tall, r(6) < .14 * this.loose ? 'blind' : kind === 'shutters' && r(7) < .3 * this.loose ? 'window' : kind]];
    });
  }
  opening(x, y, w, h, kind, stuff, paint) {
    if (kind === 'blind') { this.quad([x, y, -.07], [x + w, y, -.07], [x + w, y + h, -.07], [x, y + h, -.07], 'rubble', 'tufa'); for (const [a, b] of [[[x, y], [x, y + h]], [[x + w, y + h], [x + w, y]], [[x, y + h], [x + w, y + h]], [[x + w, y], [x, y]]]) this.quad([...a, 0], [...a, -.07], [...b, -.07], [...b, 0], stuff, paint); return; }
    const deep = kind === 'shop' ? 2.2 : .26, f = this.fine, m = x + w / 2, q = (...p) => this.quad(...p, kind === 'shop' ? 'plaster' : stuff, kind === 'shop' ? 'cream' : paint);
    q([x, y, 0], [x, y, -deep], [x, y + h, -deep], [x, y + h, 0]); q([x + w, y, -deep], [x + w, y, 0], [x + w, y + h, 0], [x + w, y + h, -deep]);
    q([x, y + h, 0], [x, y + h, -deep], [x + w, y + h, -deep], [x + w, y + h, 0]); this.quad([x, y, -deep], [x, y, 0], [x + w, y, 0], [x + w, y, -deep], 'hewn', 'tufa');
    if (kind === 'door' || kind === 'plank') {
      for (const s of [-1, 1]) {
        const c = m + s * w / 4; this.box(c, y, -deep + .03, w / 2 - .02, h, .06, 'wood', this.trim);
        if (kind === 'plank' && (f || this.compact)) {
          // Simple battens and board joints on sheds and small houses.
          for (const v of [.16, .82]) this.box(c, y + h * v, -deep + .078, w / 2 - .044, .086, .04, 'wood', 'oak', { grain: 1 });
          if (f) for (const u of [-.09, .09]) this.box(c + u * w, y, -deep + .061, .008, h, .003, 'wood', 'soot');
        }
        if (f && kind === 'door') { for (const [py, ph] of [[.12, h * .3], [h * .42, h * .22], [h * .72, h * .22]]) { this.box(c, y + py, -deep + .075, w / 2 - .16, ph, .03, 'wood', 'deep'); } for (const v of [.2, h * .38, h * .68, h - .12]) for (const u of [-.3, 0, .3]) this.turned(c + u * w / 2, y + v, -deep + .06, [[.035, 0], [.0, .03]], 'marble', 'bronze', 6); }
      }
      this.box(m, y + h, .03, w + .5, kind === 'plank' ? .16 : .24, .2, kind === 'plank' ? 'wood' : 'hewn', kind === 'plank' ? 'oak' : 'tufa', { grain: 1, under: true }); if (f && kind === 'door') this.box(m, y + h + .24, .05, w + .7, .09, .3, 'marble', 'white');
      for (const s of [-1, 1]) this.box(m + s * (w / 2 + .1), 0, .02, .2, y + h, .1, 'hewn', 'tufa'); this.box(m, 0, .16, w + .5, y, .42, 'hewn', 'tufa');
      if (f && kind === 'door') this.turned(m + .16, y + h * .5, -deep + .1, [[.05, 0], [.06, .03], [.05, .06]], 'marble', 'bronze', 8);
      if (f && kind === 'plank') this.box(m + .065, y + h * .5, -deep + .076, .22, .045, .045, 'wood', 'soot');
    } else if (kind === 'shop') {
      this.quad([x, y, -deep], [x + w, y, -deep], [x + w, y + h, -deep], [x, y + h, -deep], 'plaster', 'soot');
      this.box(m, y + h - .02, .02, w + .3, .2, .16, 'wood', 'oak', { grain: 1, under: true }); this.box(m, 0, .1, w + .1, y, .26, 'hewn', 'tufa');
      const run = w * .62; this.box(x + run / 2 + .02, y, -.32, run, .92, .5, 'plaster', 'red'); this.box(x + run / 2 + .02, y + .92, -.32, run + .08, .07, .58, 'marble', 'white');
      if (f || this.compact) this.shopWindow(x, y, w, h, run, deep);
    } else {
      this.quad([x, y, -deep], [x + w, y, -deep], [x + w, y + h, -deep], [x, y + h, -deep], 'plaster', 'dark');
      if (f) {
        for (const u of w > .5 ? [.25, .5, .75] : [.5]) this.box(x + w * u, y, -deep + .06, .035, h, .035, 'wood', 'soot'); this.box(m, y + h / 2 - .02, -deep + .06, w, .035, .03, 'wood', 'soot', { grain: 1 });
        this.box(m, y + h, .015, w + .3, .14, .06, 'wood', 'oak', { grain: 1 }); this.box(m, y - .07, .05, w + .2, .07, .16, 'hewn', 'tufa');
      }
      if (kind === 'shutters') for (const s of [-1, 1]) {
        const spread = .12+.86*noise(this.seed+this.walls,Math.round(m*97)+s);
        this.within(m + s * (w / 2 + .01), y, .03, -s * spread, b => {
          b.box(s * w / 4, 0, .02, w / 2, h, .045, 'wood', b.trim);
          if (!f) return;
          for (const v of [.16, .84]) {
            b.box(s * w / 4, h * v - .04, .05, w / 2 - .04, .07, .03, 'wood', 'deep', { grain: 1 });
            b.box(s * w / 8, h * v - .018, .07, w / 4, .037, .016, 'marble', 'soot');
          }
        });
      }
    }
  }
  // A shaded shop bay, described in metres from the left reveal. A single
  // textile hangs from the lintel over two brackets, above walking height.
  shopWindow(x, y, w, h, run, deep) {
    const seed = this.seed * 47 + Math.round(x * 100), draw = k => noise(seed, k);
    const dye = ['oxblood', 'blue', 'ochre', 'green'][Math.floor(draw(31) * 4)];
    const lip = .56, head = y + h + .12, hem = head - .29;
    const folds = this.fine ? 24 : 8;
    const point = (i, depth, drop) => {
      const u = i / folds, sag = Math.sin(Math.PI * u);
      return [x + u * w, head - drop - sag * (.044 + depth * .052) + (i % 2) * .022, depth];
    };
    if (draw(16) > .18) {
      for (let i = 0; i < folds; i++) {
        const a = point(i, lip, .29), c = point(i + 1, lip, .29);
        const hue = Math.floor(i * 8 / folds) % 2 ? dye : 'pale';
        const top = [a, c, point(i + 1, .04, 0), point(i, .04, 0)];
        this.quad(...top, 'linen', hue);
        this.quad(...top.reverse(), 'linen', hue);
        this.quad(point(i, lip, .405), point(i + 1, lip, .405), c, a, 'linen', hue);
        if (this.fine) this.quad(point(i, lip + .003, .39), point(i + 1, lip + .003, .39),
          point(i + 1, lip + .003, .373), point(i, lip + .003, .373), 'linen', 'ochre');
      }
      for (const end of [x + .04, x + w - .04]) {
        this.box(end, hem - .036, lip / 2, .056, .062, lip, 'wood', 'deep', { under: true });
        if (this.fine) this.box(end, hem - .206, .105, .065, .17, .21, 'wood', 'oak', { under: true });
      }
    }
    const trade = Math.floor(draw(7) * 3), counter = y + .99;
    if (trade === 0) {
      for (let i = 0; i < 3; i++) {
        this.turned(x + .05 + (i + .5) * run / 3, counter, -.34,
          this.fine ? [[.13, 0], [.15, .02], [.12, .045], [.1, 0]] : [[.13, 0], [.15, .04], [.1, 0]],
          'clay', i ? 'clay' : 'rose', this.fine ? 14 : 6);
      }
    } else if (trade === 1) {
      for (let j = 0; j < 2; j++) {
        const px = x + (j + .5) * run / 2;
        for (let i = 0; i < (this.fine ? 4 : 2); i++) {
          const py = counter + i * .072;
          this.box(px, py, -.3, run * .42, .072, .37, 'linen', [dye,'cream','red','pale'][(i + j) % 4]);
          if (this.fine) this.box(px + .026, py + .016, -.11, run * .34, .012, .012, 'linen', 'ochre');
        }
      }
    } else {
      for (let i = 0; i < 2; i++) {
        const px = x + (i + .5) * run * .5;
        const sides = this.fine ? 12 : 6;
        this.turned(px, counter, -.31, this.fine ? [[.12, 0], [.207, .113], [.22, .14], [.173, .134]] : [[.12, 0], [.22, .14], [.173, .134]], 'wood', 'oak', sides);
        this.turned(px, counter + .12, -.31, [[.182, 0], [0, .105]], 'gravel', i ? 'straw' : 'cream', sides);
      }
    }
    const shelves = this.fine ? [1.16, 1.67] : [1.32];
    for (const v of shelves) {
      this.box(x + w / 2, y + v, -deep + .16, w - .1, .05, .3, 'wood', 'oak', { grain: 1, under: true });
      const count = this.fine ? 6 : 2;
      for (let i = 0; i < count; i++) {
        const n = draw(71 + i + Math.round(v * 10));
        const size = Math.min(.43, h - v - .07) * (.7 + .3 * n);
        this.jar(x + .2 + (w - .4) * i / (count - 1), y + v + .05, -deep + .16, size,
          n < .22 ? 'soot' : n > .68 ? 'pale' : 'clay');
      }
    }
  }
  jar(x, y, z, h, paint = 'clay') {
    if (this.compact) {
      this.turned(x, y, z, [[.09, 0], [.29, .55], [.105, .87], [.123, 1]].map(([r, v]) => [r * h, v * h]), 'clay', paint, 6);
      return;
    }
    this.turned(x, y, z, [[.03, 0], [.1, .05], [.24, .3], [.29, .55], [.26, .72], [.11, .87], [.1, .94], [.14, 1], [.1, .99], [.08, .9]].map(([r, v]) => [r * h, v * h]), 'clay', paint, this.fine ? 14 : 5); }
  /**
   * A slope of tiles between its eave (a to b) and its ridge (d to c). Close by, every flat tile overlaps the one below and
   * round cover tiles run up the joints; from far off the same slope is one painted face.
   */
  tiles(a, b, c, d, paint = 'tile') {
    if (this.cover !== 'tile') { this.thatch(...[a, b, c, d].map(p => new THREE.Vector3(...p))); return; }
    [a, b, c, d] = [a, b, c, d].map(p => new THREE.Vector3(...p));
    const side = new THREE.Vector3().subVectors(b, a), wide = side.length(), up = new THREE.Vector3().subVectors(d, a); side.divideScalar(wide);
    // A hip or a valley cuts the slope on the slant: where its ends stand at each height, measured along the eave.
    const from = up.dot(side), to = new THREE.Vector3().subVectors(c, a).dot(side) - wide; up.addScaledVector(side, -from);
    const long = up.length(), n = new THREE.Vector3().crossVectors(side, up).normalize(), at = (s, v, lift = 0) => a.clone().addScaledVector(side, s).addScaledVector(up, v).addScaledVector(n, lift), left = v => from * v, right = v => wide + to * v;
    const grain = Math.abs(n.x) > Math.abs(n.z) ? 1 : 0, drop = new THREE.Vector3(0, -.09, 0), lip = [a, b, c, d];
    // The boards and their thickness under the tiles.
    this.face([a, d, c, b].map(p => p.clone().add(drop)), 'wood', 'oak', { grain });
    for (let i = 0; i < 4; i++) { const p = lip[i], q = lip[(i + 1) % 4]; this.face([p.clone().add(drop), q.clone().add(drop), q, p], 'wood', 'deep', { grain: 1 }); }
    if (!this.fine) {
      this.face(lip, 'roof', paint, { grain });
      if (this.compact) {
        // Keep the eave rhythm legible without paying for the mouldings
        // of every cover tile. Clip both ends of each rib to hips/valleys.
        const first = Math.min(0, from), span = wide + Math.max(0, to) - first;
        const cols = Math.max(2, Math.round(span / .54));
        for (let i = 0; i < cols; i++) {
          const u = first + span * (i + .5) / cols, r = .061;
          const low = Math.max(0, from < 0 ? (u - r) / from : 0, to > 0 ? (u + r - wide) / to : 0);
          const high = Math.min(1, from > 0 ? (u - r) / from : 1, to < 0 ? (u + r - wide) / to : 1);
          if (high - low < .06) continue;
          this.face([at(u - r, low, .002), at(u, low, .062), at(u, high, .062), at(u - r, high, .002)], 'roof', 'cream');
          this.face([at(u, low, .062), at(u + r, low, .002), at(u + r, high, .002), at(u, high, .062)], 'roof', '#dfc5b3');
        }
      }
      return;
    }
    const rows = Math.max(2, Math.round(long / .5)), step = .035, first = Math.min(0, from), last = Math.max(wide, wide + to), cols = Math.max(2, Math.round((last - first) / .46));
    for (let j = 0; j < rows; j++) { const v = j / rows, w = (j + 1) / rows; this.face([at(left(v), v, step), at(right(v), v, step), at(right(w), w), at(left(w), w)], 'clay', TILE[j % 3], { grain }); this.face([at(left(v), v), at(right(v), v), at(right(v), v, step), at(left(v), v, step)], 'clay', 'deep'); }
    // Corinthian cover tiles are pitched like little roofs; the others are half round, the Laconian broader.
    const pitched = this.arch === 'corinthian', r = this.arch === 'laconian' ? .115 : .085, arc = [-1, -.62, 0, .62, 1].map(t => [t * r, (pitched ? 1.05 - Math.abs(t) : Math.sqrt(1 - t * t * .98)) * r * 1.05, new THREE.Vector3().copy(n).multiplyScalar(Math.sqrt(1 - t * t * .9)).addScaledVector(side, t).normalize()]);
    for (let i = 0; i <= cols; i++) {
      const s = first + (last - first) * i / cols, low = Math.max(from < 0 && s < 0 ? s / from : 0, to > 0 && s > wide ? (s - wide) / to : 0), high = Math.min(from > 0 && s < from ? s / from : 1, to < 0 && s > wide + to ? (s - wide) / to : 1);
      for (let j = 0; j < rows; j++) {
        const v = Math.max(low, j / rows - (j ? .02 : .012)), w = Math.min(high, (j + 1) / rows); if (w - v < .02) continue;
        const tone = COVER[Math.floor(noise(this.seed + i, j + 73) * COVER.length)], foot = arc.map(([x, h]) => at(s + x * 1.12, v, h + step)), head = arc.map(([x, h]) => at(s + x * .9, w, h * .84 + .004));
        for (let k = 0; k < 4; k++) this.face([foot[k], foot[k + 1], head[k + 1], head[k]], 'clay', tone, { grain, normals: [arc[k][2], arc[k + 1][2], arc[k + 1][2], arc[k][2]] });
        if (!j) this.face([...foot].reverse(), 'clay', 'deep');
      }
    }
    // Rafter ends under the eave.
    const inward = up.clone().setY(0).normalize(), angle = Math.atan2(-side.z, side.x);
    for (let i = 0, m = Math.round(wide / .7); i <= m; i++) { const p = at(wide * (.02 + .96 * i / m), 0).addScaledVector(inward, .22); this.within(p.x, p.y - .2, p.z, angle, w => w.box(0, 0, 0, .09, .11, .5, 'wood', 'deep')); }
  }
  /** A slope of thatch a hand and a half thick, or of shingles in their courses. */
  thatch(a, b, c, d) {
    const shingle = this.cover === 'shingle', deep = shingle ? .07 : .34, n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize(), grain = Math.abs(n.x) > Math.abs(n.z) ? 1 : 0, stuff = shingle ? 'shingle' : 'thatch', paint = shingle ? 'white' : 'straw', lift = p => p.clone().addScaledVector(n, deep);
    const lip = [a, b, c, d], top = lip.map(lift); this.face([a, d, c, b], shingle ? 'wood' : 'thatch', shingle ? 'oak' : 'thatched', { grain });
    // Old thatch sags between its rafters; shingles are laid in lines.
    const m = this.fine ? shingle ? Math.max(2, Math.round(a.distanceTo(d) / .3)) : 5 : this.compact ? 5 : 1;
    const w = !shingle ? (this.fine ? 6 : this.compact ? 4 : 1) : 1, at = (u, v) => { const p = top[0].clone().lerp(top[1], u).lerp(top[3].clone().lerp(top[2], u), v); return shingle ? p : p.addScaledVector(n, -.09 * Math.sin(Math.PI * v) - .05 * Math.sin(u * 9 + v * 5) * Math.sin(Math.PI * Math.min(1, v * 1.2)) * Math.sin(Math.PI * u)); };
    for (let j = 0; j < m; j++) for (let i = 0; i < w; i++) { const p = [at(i / w, j / m), at((i + 1) / w, j / m), at((i + 1) / w, (j + 1) / m), at(i / w, (j + 1) / m)]; if (shingle && (this.fine || this.compact)) { for (const k of [0, 1]) p[k].addScaledVector(n, .035); this.face([p[0].clone().addScaledVector(n, -.035), p[1].clone().addScaledVector(n, -.035), p[1], p[0]], 'shingle', 'soot', { grain }); } this.face(p, stuff, this.compact && j % 2 ? 'pale' : paint, { grain }); }
    for (let i = 0; i < 4; i++) { const p = lip[i], q = lip[(i + 1) % 4]; if (p.distanceTo(q) > .05) this.face([p, q, lift(q), lift(p)], shingle ? 'wood' : 'thatch', shingle ? 'oak' : 'thatched', { grain: 1 }); }
  }
  ridge(a, b) {
    if (this.cover === 'shingle') { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), l = p.distanceTo(q); this.within((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .03, (a[2] + b[2]) / 2, Math.atan2(-(q.z - p.z), q.x - p.x), w => w.box(0, 0, 0, l, .1, .3, 'wood', 'oak', { grain: 1 })); return; }
    if (this.cover !== 'tile') { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), l = p.distanceTo(q), n = this.fine ? Math.round(l / .7) : 0; this.within((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .16, (a[2] + b[2]) / 2, Math.atan2(-(q.z - p.z), q.x - p.x), w => { for (const s of [-1, 1]) w.quad([-l / 2 * s, -.12, .46 * s], [l / 2 * s, -.12, .46 * s], [l / 2 * s, .24, 0], [-l / 2 * s, .24, 0], 'thatch', 'thatched'); for (let i = 0; i < n; i++) for (const s of [-1, 1]) w.within(-l / 2 + (i + .5) * l / n, .02, .3 * s, (i % 2 ? .5 : -.5) * s, v => v.box(0, 0, 0, .05, .06, .7, 'wood', 'deep')); }); return; }
    const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), length = p.distanceTo(q), n = this.fine ? Math.max(2, Math.round(length / .5)) : 1, angle = Math.atan2(-(q.z - p.z), q.x - p.x), r = .13, k = this.fine ? 5 : 2;
    for (let i = 0; i < n; i++) this.within(...p.clone().lerp(q, i / n).toArray(), angle, w => {
      const l = length / n + .03, rise = i % 2 * .012; for (let j = 0; j < k; j++) { const e = m => { const t = Math.PI * m / k; return [Math.sin(t - Math.PI / 2) * r, Math.cos(t - Math.PI / 2) * r + rise + .02]; }, [z0, y0] = e(j), [z1, y1] = e(j + 1); w.quad([0, y0, z0], [0, y1, z1], [l, y1, z1], [l, y0, z0], 'clay', COVER[i % 5], { normals: [[0, y0, z0], [0, y1, z1], [0, y1, z1], [0, y0, z0]].map(v => new THREE.Vector3(...v)) }); }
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
  /** Leaves in a loose ball; from far off, the ball. */
  shrub(x, y, z, r, paint = 'leaf') {
    if (!this.fine) { this.turned(x, y, z, [[r * .5, 0], [r * 1.05, r * .7], [r * .5, r * 1.5], [0, r * 1.65]], 'grass', paint, 5); return; }
    const big = Math.max(1, r / .34), n = Math.round(26 * big * big), at = Math.round(x * 91 + z * 57), v = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const h = 1 - 2 * (i + .5) / n, a = i * 2.399963 + at, q = Math.sqrt(1 - h * h), out = new THREE.Vector3(Math.cos(a) * q, h, Math.sin(a) * q); side.set(noise(i, at) - .5, noise(at, i) - .5, noise(i + 9, at) - .5).cross(out).normalize(); up.crossVectors(out, side).addScaledVector(out, .7).normalize();
      const deep = r * (.62 + .5 * noise(i + 3, at)), w = r * .26 / big, l = r * .46 / big, p = (u, t) => v.set(x, y + r * .85, z).addScaledVector(out, deep).addScaledVector(side, u).addScaledVector(up, t).clone(), lit = out.clone().setY(out.y * .7 + .5).normalize();
      this.face([p(0, -l), p(w, 0), p(0, l), p(-w, 0)], 'grass', i % 3 ? paint : 'leaf', { normals: [lit, lit, lit, lit] });
    }
  }
  /** A wall that goes round: from angle `from` to `to` about (x, z), its outside away from the middle. */
  bow(x, y, z, r, h, from, to, stuff, paint, role = 1) {
    const n = this.fine ? 14 : 5, p = (i, up) => { const a = from + (to - from) * i / n; return new THREE.Vector3(x + Math.sin(a) * r, y + up, z + Math.cos(a) * r); }, q = i => { const a = from + (to - from) * i / n; return new THREE.Vector3(Math.sin(a), 0, Math.cos(a)); };
    for (let i = 0; i < n; i++) this.face([p(i, 0), p(i + 1, 0), p(i + 1, h), p(i, h)], stuff, paint, { role, normals: [q(i), q(i + 1), q(i + 1), q(i)] });
  }
  /** A flat roof of beaten clay behind its parapet, with beam ends and a spout through the wall. */
  deck(x, y, z, w, d, paint = 'white', rail = .5, stuff = 'plaster', landing = null) {
    const l = x - w / 2, r = x + w / 2, front = z + d / 2, back = z - d / 2;
    this.quad([l, y, front], [r, y, front], [r, y, back], [l, y, back], 'daub', 'white');
    // Stop the side parapets inside the end walls. Overlapping coplanar
    // caps flickered in the sun. The stair opens through the rear parapet.
    const parapet = (a, b, at) => this.box((a + b) / 2, y, at, b - a, rail, .24, stuff, paint, { role: 1 });
    parapet(l, r, front - .12);
    if (landing) {
      parapet(l, landing[0], back + .12);
      parapet(landing[1], r, back + .12);
    } else parapet(l, r, back + .12);
    for (const px of [l + .12, r - .12]) this.box(px, y, z, .24, rail, d - .48, stuff, paint, { role: 1 });
    if (this.fine || this.compact) {
      const spacing = this.fine ? .8 : 1.34;
      for (let i = 1; i * spacing < w - .15; i++) this.box(l + i * spacing, y - .27, front + .04, .125, .14, .22, 'wood', 'oak', { under: true });
      this.box(x + w * .4, y + .015, front + .14, .16, .1, .41, 'clay', 'clay', { under: true });
    }
  }
  geometry(mirrored = false) {
    const g = new THREE.BufferGeometry(), n = this.position.length / 3, position = new Float32Array(this.position), normal = new Int8Array(n * 4), color = new Uint8Array(n * 4).fill(255), skin = new Uint8Array(n * 4);
    // Normals, colours and skins are small numbers and are kept as such: a town holds many shapes. Colours are kept by their square roots.
    for (let i = 0; i < n; i++) {
      // The mirror image is the same faces read the other way round.
      const from = mirrored ? i - i % 3 + (3 - i % 3) % 3 : i; for (let k = 0; k < 3; k++) { position[i * 3 + k] = this.position[from * 3 + k] * (mirrored && !k ? -1 : 1); normal[i * 4 + k] = Math.round(this.normal[from * 3 + k] * 127) * (mirrored && !k ? -1 : 1); color[i * 4 + k] = Math.round(Math.sqrt(Math.min(1, this.color[from * 3 + k])) * 255); } for (let k = 0; k < 2; k++) skin[i * 4 + k] = this.skin[from * 2 + k];
    }
    for (const [name, data, size, whole] of [['position', position, 3, false], ['normal', normal, 4, true], ['color', color, 4, true], ['skin', skin, 4, false]]) g.setAttribute(name, new THREE.BufferAttribute(data, size, whole));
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
  const W = 8.7, D = 8.7, h = span(s, 1, 3.1, 3.9), hole = span(s, 2, 1.7, 2.9), k = .32, top = h + .25 + k * (W - hole) / 2, open = h + .25; plinth(b, W, D);
  b.block(0, .1, 0, W, D, h, { front: { gaps: [[3.72, .16, 1.26, 2.35, 'door'], ...((s.seed ? s.r(3) < .55 : s.shops) ? [[.6, .16, 2.05, 2.3, 'shop'], [6.05, .16, 2.05, 2.3, 'shop']] : [win(1.4, 1.5), win(6.6, 1.5)])] }, right: { gaps: [slit(2, 2.1), win(5, 1.6)] }, back: { gaps: [slit(1.5, 2.2), slit(4.2, 2.2), slit(6.8, 2.2)] }, left: { gaps: [slit(2.4, 2.1), slit(6, 2.1)] } }, s);
  // The outer walls rise to the ridge that runs round the plot, and the roofs fall inward from it.
  const H = hole / 2, X = W / 2 + .12, Z = D / 2 + .12, y = h + .1; b.block(0, y, 0, W, D, top - y - .01, {}, { ...s, dado: null });
  // Timber fascia underneath the ridge caps ties all four upper walls together.
  for (const side of [-1, 1]) {
    b.box(0, top - .16, side * (Z - .08), X * 2, .19, .18, 'wood', 'oak', { grain: 1, under: true });
    b.box(side * (X - .08), top - .16, 0, .18, .19, Z * 2 - .34, 'wood', 'oak', { grain: 1, under: true });
  }
  b.tiles([H, open, H], [-H, open, H], [-X, top, Z], [X, top, Z]); b.tiles([-H, open, -H], [H, open, -H], [X, top, -Z], [-X, top, -Z]); b.tiles([H, open, -H], [H, open, H], [X, top, Z], [X, top, -Z]); b.tiles([-H, open, H], [-H, open, -H], [-X, top, -Z], [-X, top, Z]);
  for (const [p, q] of [[[-X, Z], [X, Z]], [[X, Z], [X, -Z]], [[X, -Z], [-X, -Z]], [[-X, -Z], [-X, Z]]]) b.ridge([p[0], top - .035, p[1]], [q[0], top - .035, q[1]]);
  // The court below the opening.
  b.quad([-3.3, .14, 3.3], [3.3, .14, 3.3], [3.3, .14, -3.3], [-3.3, .14, -3.3], 'marble', 'cream'); pool(b, 0, 0, hole - .6, hole - .6);
  for (const [px, pz, a] of [[3.2, 3.2, Math.PI], [3.2, -3.2, -Math.PI / 2], [-3.2, -3.2, 0], [-3.2, 3.2, Math.PI / 2]]) b.within(px, .1, pz, a, w => w.wall(6.4, h, { paint: 'ochre', dado: 'oxblood', gaps: [win(2.7, .1, 1, 2, 'window')] }));
  if (s.columns) {
    for (const x of [-H - .05, H + .05]) for (const z of [-H - .05, H + .05]) b.column(x, .16, z, .16, h - .14);
    for (const k of [-H - .05, H + .05]) {
      b.box(k, h + .02, 0, .22, .15, hole + .32, 'wood', 'deep', { under: true });
      b.box(0, h + .02, k, hole -.12, .15, .22, 'wood', 'deep', { grain: 1, under: true });
    }
  }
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
  const W = 8.6, high = s.seed ? span(s, 1, 3.1, 6.4) : s.high ?? 5.4, sill = high > 4.4 ? 3.3 : 1.5; plinth(b, W, 8.6);
  b.block(0, .1, -2.4, W, 3.8, high, { front: { gaps: [win(1.2, sill), win(6.6, sill), win(3.7, .16, 1.1, 2.1, 'window')] }, back: { gaps: [slit(1.5, 2), slit(4.1, sill + .3), slit(6.8, 2)] }, right: { gaps: [win(1.5, sill)] }, left: { gaps: [slit(1.7, sill)] } }, s);
  b.block(0, .1, 2.6, W, 3.2, 3, { front: { gaps: [[3.75, .16, 1.15, 2.15, 'door'], win(1.3, 1.5, .5, .7), win(6.7, 1.5, .5, .7)] }, back: { gaps: [win(3.7, .16, 1.1, 2.1, 'window')] } }, s); b.block(-3.4, .1, .25, 1.8, 1.6, 2.9, { front: null, back: null }, s);
  for (const [z, d, y] of [[-2.4, 3.8, high + .1], [2.6, 3.2, 3.1]]) { b.quad([-W / 2, y - .3, z + d / 2], [W / 2, y - .3, z + d / 2], [W / 2, y - .3, z - d / 2], [-W / 2, y - .3, z - d / 2], 'plaster', 'mud'); for (const [px, pz, w, q] of [[0, z + d / 2 - .1, W, .22], [0, z - d / 2 + .1, W, .22], [-W / 2 + .1, z, .22, d], [W / 2 - .1, z, .22, d]]) b.box(px, y - .3, pz, w, .75, q, 'plaster', s.paint, { role: 1 }); if (b.fine) for (let i = 0; i < 9; i++) b.post(-W / 2 + .7 + i * .9, y - .62, z + d / 2 + .1, .06, .1); }
  b.quad([-2.5, .12, 1], [W / 2, .12, 1], [W / 2, .12, -.5], [-2.5, .12, -.5], 'hewn', 'tufa'); b.box(W / 2 - .1, 0, .25, .24, 2.6, 1.6, 'plaster', s.paint, { role: 1 });
  for (const x of [1.2, 3.8]) for (const z of [1.5, 3.9]) b.post(x, 2.8, z, .05, 2); b.quad([1.1, 4.8, 4], [3.9, 4.8, 4], [3.9, 4.9, 1.4], [1.1, 4.9, 1.4], 'linen', 'rose'); b.quad([1.1, 4.88, 1.4], [3.9, 4.88, 1.4], [3.9, 4.78, 4], [1.1, 4.78, 4], 'linen', 'rose');
  b.turned(-1.2, .12, .3, [[.5, 0], [.5, .55], [.36, .55], [.36, .1]], 'hewn', 'tufa'); yardGoods(b, 1.4, .2, 3); for (let i = 0; i < 10; i++) b.box(-3.95 + i * .3, 0, 4.6, .3, .26 * (i + 1) * .9, .5, 'plaster', s.paint, { role: 1 });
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
  if (flat) { b.quad([-4.2, 3.35, 2.2], [4.2, 3.35, 2.2], [4.2, 3.35, -4], [-4.2, 3.35, -4], 'plaster', 'mud'); for (const [x, z, w, d] of [[0, 2.1, 8.4, .22], [0, -3.9, 8.4, .22], [-4.1, -.9, .22, 6.2], [4.1, -.9, .22, 6.2]]) b.box(x, 3.4, z, w, .6, d, 'plaster', s.paint, { role: 1 }); }
  else { for (const x of [-4.2, 4.2]) b.within(x, 3.5, -.9 + (x > 0 ? 3.1 : -3.1), x > 0 ? Math.PI / 2 : -Math.PI / 2, w => w.wall(6.2, .01, { ...s, dado: null, gable: 1.35 })); b.gabled(0, 3.55, -.9, 8.4, 6.2, 1.35); }
  for (const x of [-4, -1.35, 1.35, 4]) b.post(x, .1, 3.75, .09, 2.55); b.box(0, 2.62, 3.75, 8.5, .15, .15, 'wood', 'oak', { grain: 1, under: true }); if (flat) b.quad([-4.3, 2.7, 4], [4.3, 2.7, 4], [4.3, 3.2, 2.2], [-4.3, 3.2, 2.2], 'thatch', 'straw'); else b.within(0, 2.8, 3, 0, w => w.lean(0, 0, 0, 8.3, 1.6, .55, .25, .1));
  b.box(2.4, .7, 3.2, 2.2, .1, .7, 'wood', 'oak', { grain: 1, under: true }); for (const x of [1.5, 3.3]) for (const z of [2.95, 3.45]) b.box(x, 0, z, .1, .7, .1, 'wood', 'oak'); for (let i = 0; i < 6; i++) b.within(-3.4 + (i % 3) * .1, .1 + Math.floor(i / 3) * .2, 3.1 + (i % 3) * .22, 0, w => w.box(0, 0, 0, 1.5, .18, .2, 'bark', 'white', { grain: 1 })); yardGoods(b, -1.6, 3.3, 4);
}
/** An open-sided work bay beside the enclosed room. Keep the charcoal
 * hearth under a high roof, with a clear run between it and the anvil. */
function smithy(b, s) {
  const h = 3.62, rise = s.cover === 'shingle' ? 2.16 : 1.43;
  const wall = { ...own(s), dado: null };
  b.box(0, -.19, -.19, 8.22, .31, 7.77, 'earth', 'pale');
  b.block(-2.4, .12, -.5, 3.1, 6, h - .12, {
    front: { gaps: [[.85, .04, 1.22, 2.19, 'plank']] },
    right: { gaps: [[2.21, .04, 1.17, 2.17, 'window']] },
    left: { gable: s.flat ? 0 : rise }
  }, wall);
  b.box(1.54, .12, -3.36, 4.8, h - .12, .28, 'rubble', 'white');
  b.box(3.76, .12, -.5, .31, 1.12, 5.91, 'rubble', 'white');
  for (const z of [-3.38, -.5, 2.41]) {
    b.box(3.81, 1.22, z, .19, h - 1.22, .19, 'wood', 'oak');
    b.box(1.58, h - .21, z, 4.86, .22, .22, 'wood', 'deep', { grain: 1, under: true });
  }
  b.box(3.81, h - .23, -.5, .18, .23, 6.22, 'wood', 'deep', { under: true });
  if (!s.flat) {
    b.within(3.91, h, 2.5, Math.PI / 2, w => w.wall(6, .01, { gable: rise, stuff: 'wood', paint: 'oak', dado: null }));
    b.gabled(0, h + (s.cover === 'shingle' ? 0 : .07), -.5, 7.9, 6, rise, .47);
  } else {
    b.box(0, h - .05, -.5, 7.94, .11, 6.05, 'wood', 'oak', { under: true });
    b.deck(0, h + .06, -.5, 7.94, 6.05, s.paint, .31);
  }
  b.box(.41, .12, -1.61, 1.93, .67, 1.57, 'rubble', 'tufa');
  b.box(.41, .79, -1.61, 1.89, .11, 1.56, 'adobe', 'soot');
  for (const x of [-.42, 1.24]) b.box(x, .9, -1.61, .23, .34, 1.58, 'clay', 'deep');
  b.box(.41, .9, -2.29, 1.46, .34, .24, 'clay', 'deep');
  b.turned(.39, .9, -1.64, [[.57, 0], [.51, .11], [.26, .14], [0, .16]], 'basalt', '#ad4531', 9);
  const anvil = 1.54;
  b.turned(anvil, .12, .27, [[.34, 0], [.29, .57], [.22, .59], [0, .59]], 'bark', 'oak', 8);
  b.box(anvil, .71, .27, .37, .27, .33, 'basalt', 'soot');
  b.box(anvil, .98, .27, .5, .08, .35, 'basalt', 'pale');
  if (b.fine) for (const z of [.19, .32]) b.box(anvil, 1.06, z, .73, .026, .025, 'basalt', 'soot');
  b.turned(3, .12, 1.83, [[.31, 0], [.45, .75], [.39, .75], [.34, .38]], 'hewn', 'tufa', 10);
  b.turned(3, .12, 1.83, [[.37, .59], [0, .59]], 'marble', 'water', 10);
  b.sack(-.26, .12, 2.47, 'pale');
  b.sack(.14, .12, 2.78, 'cream');
}

/** Two raised grain bins, with separate loading steps. Keep them small
 * enough to span on timber and let air move under both floors. */
function raisedStore(b, s) {
  b.box(0, -.21, -.34, 8.36, .29, 7.36, 'gravel', 'pale');
  for (const x of [-2.08, 2.08]) {
    const d = span(s, x < 0 ? 1 : 2, 3.76, 4.75), z = -3.21 + d / 2, face = z + d / 2;
    for (const dx of [-1.23, 1.23]) {
      for (const dz of [-.39, 0, .39]) {
        b.post(x + dx, -.13, z + dz * d, .17, 1.08, 'wood', 'oak');
        b.box(x + dx, .91, z + dz * d, .54, .13, .54, 'hewn', 'tufa', { under: true });
      }
      b.box(x + dx, 1.04, z, .27, .19, d + .27, 'wood', 'oak', { under: true });
    }
    b.box(x, 1.23, z, 3.48, .14, d + .42, 'wood', 'deep', { grain: 1, under: true });
    const rise = s.cover === 'thatch' ? 1.62 : 1.21;
    b.block(x, 1.37, z, 3.12, d, 2.28, {
      front: { gable: rise, gaps: [[1, .02, 1.12, 1.81, 'plank']] },
      back: { gable: rise }, left: { gaps: [slit(.81, 1.56)] }, right: { gaps: [slit(.81, 1.56)] }
    }, { stuff: 'wood', paint: 'pale', dado: null });
    for (const dx of [-1.56, 1.56]) {
      for (const at of [z - d / 2, z, face]) b.box(x + dx, 1.35, at, .16, 2.28, .16, 'wood', 'oak');
      for (const y of [1.41, 3.47]) b.box(x + dx, y, z, .18, .13, d + .15, 'wood', 'deep');
    }
    b.within(x, 3.65, z, Math.PI / 2, w => w.gabled(0, 0, 0, d, 3.12, rise, .28));
    for (let j = 0; j < 6; j++) b.box(x, .08, face + 1.43 - j * .24, 1.27, (j + 1) * .215, .24, 'wood', 'oak', { grain: 1 });
    for (const sign of [-1, 1]) b.sack(x + sign * 1.03, .08, face + .86);
  }
}

/** A corn store on piers: thick buttressed walls, slits for air and a loading door. */
function storehouse(b, s) {
  for (const x of [-3.4, -1.1, 1.1, 3.4]) for (const z of [-3, 0, 3]) b.box(x, 0, z, .7, .7, .7, 'hewn', 'tufa'); b.box(0, .7, 0, 8.6, .22, 7.4, 'wood', 'oak', { grain: 1, under: true });
  const gaps = n => Array.from({ length: n }, (_, i) => [.95 + i * 1.32, 2.4, .2, .75, 'window']); b.block(0, .92, 0, 8.3, 7.1, 3.9, { front: { gaps: [[3.3, .05, 1.7, 2.4, 'door'], ...gaps(6).filter((_, i) => i < 2 || i > 3)] }, right: { gaps: gaps(5) }, left: { gaps: gaps(5) }, back: { gaps: gaps(6) } }, { ...s, stuff: s.stuff ?? 'stone', paint: s.stuff ? s.paint : 'white', dado: null });
  for (const x of [-4.15, -2.6, 2.6, 4.15]) for (const z of [-3.6, 3.6]) b.box(x, 0, z, .42, 4.3, .42, 'stone', 'white', { slope: z > 0 ? .3 : 0 }); for (const z of [-1.2, 1.2]) for (const x of [-4.2, 4.2]) b.box(x, 0, z, .42, 4.3, .42, 'stone', 'white');
  if (s.flat) { b.quad([-4.2, 4.8, 3.6], [4.2, 4.8, 3.6], [4.2, 4.8, -3.6], [-4.2, 4.8, -3.6], 'plaster', 'mud'); for (const [x, z, w, d] of [[0, 3.5, 8.4, .22], [0, -3.5, 8.4, .22], [-4.1, 0, .22, 7.1], [4.1, 0, .22, 7.1]]) b.box(x, 4.7, z, w, .55, d, 'plaster', s.paint, { role: 1 }); }
  else if (s.thatch) { for (const f of [1, -1]) b.quad([-4.6 * f, 4.4, 4.2 * f], [4.6 * f, 4.4, 4.2 * f], [4.6 * f, 7.6, 0], [-4.6 * f, 7.6, 0], 'thatch', 'straw'); for (const x of [-4.15, 4.15]) b.within(x, 4.82, x > 0 ? 3.55 : -3.55, x > 0 ? Math.PI / 2 : -Math.PI / 2, w => w.wall(7.1, .01, { ...s, dado: null, gable: 2.4 })); }
  else { for (const x of [-4.15, 4.15]) b.within(x, 4.82, x > 0 ? 3.55 : -3.55, x > 0 ? Math.PI / 2 : -Math.PI / 2, w => w.wall(7.1, .01, { ...s, stuff: 'stone', paint: 'cream', dado: null, gable: 1.5 })); b.gabled(0, 4.87, 0, 8.3, 7.1, 1.5, .55); }
  for (let i = 0; i < 4; i++) b.box(0, 0, 4.72 - i * .3, 2, .23 * (i + 1), .3, 'hewn', 'tufa'); for (let i = 0; i < 6; i++) b.turned(2 + (i % 3) * .55, i > 2 ? .4 : 0, 4.1 + (i % 2) * .2, [[.2, 0], [.28, .12], [.27, .3], [.12, .42], [.1, .5]], 'linen', 'cream', b.fine ? 9 : 5);
}
/** A farmstead: the house, a byre, a walled yard with a stack, a cart shelter and a kitchen garden. */
function farmstead(b, s) {
  plinth(b, 5.6, 3.6, -1.5, -2.6); b.block(-1.5, .1, -2.6, 5.6, 3.6, 4.4, { front: { gaps: [[2.2, .16, 1.1, 2.1, 'plank'], win(.8, 1.4), win(4.2, 1.4), win(.9, 3.1, .5, .6), win(4.2, 3.1, .5, .6)] }, back: { gaps: [slit(1.4, 2), slit(4, 2)] }, left: { gaps: [win(1.5, 3, .5, .6)] }, right: { gaps: [win(1.5, 3, .5, .6)] } }, s);
  if (s.flat) { b.quad([-4.3, 4.35, -.8], [1.3, 4.35, -.8], [1.3, 4.35, -4.4], [-4.3, 4.35, -4.4], 'plaster', 'mud'); for (const [x, z, w, d] of [[-1.5, -.9, 5.6, .22], [-1.5, -4.3, 5.6, .22], [-4.2, -2.6, .22, 3.6], [1.2, -2.6, .22, 3.6]]) b.box(x, 4.4, z, w, .55, d, 'plaster', s.paint, { role: 1 }); } else { for (const x of [-4.3, 1.3]) b.within(x, 4.5, -2.6 + (x > 0 ? 1.8 : -1.8), x > 0 ? Math.PI / 2 : -Math.PI / 2, w => w.wall(3.6, .01, { ...s, dado: null, gable: .85 })); b.gabled(-1.5, 4.55, -2.6, 5.6, 3.6, .85); }
  // The byre leans against the house. Close the high side and both
  // half-gables under its slope, including when the roof is thick thatch.
  b.block(3, .1, -2.4, 2.7, 4, 2.3, { front: { gaps: [[.5, .1, 1.6, 1.9, 'window']] } },
    { ...s, stuff: 'rubble', paint: 'tufa', dado: null });
  const over = b.cover;
  if (s.flat) b.cover = 'thatch';
  b.within(3, 2.4, -2.4, Math.PI / 2, w => {
    w.quad([-2, 0, -1.35], [-2, 0, 1.35], [-2, .01, 1.35], [-2, .8, -1.35], 'rubble', 'tufa');
    w.quad([2, 0, 1.35], [2, 0, -1.35], [2, .8, -1.35], [2, .01, 1.35], 'rubble', 'tufa');
    w.quad([2, 0, -1.35], [-2, 0, -1.35], [-2, .8, -1.35], [2, .8, -1.35], 'rubble', 'tufa');
    w.lean(0, b.cover === 'tile' ? .07 : 0, 0, 4, 2.7, .8, .3, .1);
  });
  b.cover = over;
  b.quad([-4.4, .04, 4.3], [4.4, .04, 4.3], [4.4, .04, -.7], [-4.4, .04, -.7], 'earth', 'pale'); for (const [x, z, w, d] of [[-4.35, 1.7, .3, 5.2], [4.35, 1.7, .3, 5.2], [-2.9, 4.3, 3.1, .3], [2.7, 4.3, 3.5, .3]]) { b.box(x, 0, z, w, 1.15, d, 'rubble', 'tufa'); b.box(x, 1.15, z, w + .1, .09, d + .1, 'clay', 'clay'); }
  b.turned(-3.1, 0, 2.6, [[.9, 0], [1.05, .6], [.95, 1.4], [.4, 2.3], [0, 2.6]], 'thatch', 'straw', b.fine ? 16 : 7); pergola(b, 2.6, 1, 2.4, 1.6); for (let i = 0; i < 3; i++) { b.box(.3 + i * .75, 0, 3, .55, .12, 1.8, 'tilth', 'pale'); for (let j = 0; j < 4; j++) b.shrub(.3 + i * .75, .1, 2.3 + j * .46, .15, i % 2 ? 'leaf' : 'green'); }
  for (let i = 0; i < 3; i++) b.turned(-1.6 + i * .95, 0, -.25, [[.2, 0], [.42, .3], [.46, .7], [.3, 1], [.24, 1.02], [.3, 1.08]], 'clay', 'clay');
}

// The kinds that differ from place to place. `s.r(k)` is the house's own draw in [0, 1); half gives the middling house.
const span = (s, k, lo, hi) => lo + (hi - lo) * s.r(k);
const own = s => s.stuff && s.stuff !== 'plaster' ? { ...s, dado: null } : s;
const ends = (b, x, y, z, w, d, rise, s) => { for (const e of [-1, 1]) b.within(x + e * w / 2, y, z + e * d / 2, e * Math.PI / 2, v => v.wall(d, .01, { ...s, dado: null, gable: rise })); };
/** Four slopes over a block, the ridge along the longer side. */
function hips(b, x, y, z, w, d, rise, out = .45) {
  const k = rise / (d / 2), X = w / 2 + out, Z = d / 2 + out, e = y - k * out, t = y + rise, l = Math.max(.02, w / 2 - d / 2), at = (px, py, pz) => [x + px, py, z + pz];
  b.tiles(at(-X, e, Z), at(X, e, Z), at(l, t, 0), at(-l, t, 0)); b.tiles(at(X, e, -Z), at(-X, e, -Z), at(-l, t, 0), at(l, t, 0)); b.tiles(at(X, e, Z), at(X, e, -Z), at(l, t, .01), at(l, t, -.01)); b.tiles(at(-X, e, -Z), at(-X, e, Z), at(-l, t, -.01), at(-l, t, .01)); if (l > .1) b.ridge(at(-l, t + .02, 0), at(l, t + .02, 0));
}
const woodpile = (b, x, z, angle = 0, n = 9) => b.within(x, 0, z, angle, w => { for (let i = 0; i < n; i++) w.within(0, .02 + Math.floor(i / 4) * .2, (i % 4) * .22 + (Math.floor(i / 4) % 2) * .1, 0, v => v.box(0, 0, 0, 1.3 + (i * 7 % 5) * .08, .17, .19, 'bark', 'white', { grain: 1 })); });
const oven = (b, x, z) => { b.box(x, 0, z, 1.7, .5, 1.6, 'rubble', 'tufa'); b.turned(x, .5, z, [[.72, 0], [.74, .3], [.6, .66], [.28, .86], [0, .9]], 'daub', 'white'); b.box(x, .56, z + .7, .42, .4, .12, 'plaster', 'dark'); };
const hen = (b, x, z) => { for (const [u, v] of [[-.5, -.35], [.5, -.35], [-.5, .35], [.5, .35]]) b.post(x + u, 0, z + v, .05, .9); b.box(x, .9, z, 1.2, .7, .9, 'wood', 'pale'); b.within(x, 1.6, z, 0, w => w.gabled(0, 0, 0, 1.2, .9, .35, .15)); };
const cropBeds = (b, x, z, n = 3) => { for (let i = 0; i < n; i++) { b.box(x + i * .72, 0, z, .5, .12, 1.8, 'tilth', 'pale'); for (let j = 0; j < 4; j++) b.shrub(x + i * .72, .1, z - .7 + j * .46, .13 + (i + j) % 3 * .03, (i + j) % 2 ? 'leaf' : 'green'); } };
const rack = (b, x, z) => { for (const u of [-.8, .8]) b.post(x + u, 0, z, .05, 1.7); b.box(x, 1.62, z, 1.8, .06, .06, 'wood', 'oak', { grain: 1, under: true }); for (let i = 0; i < 3; i++) for (const f of [-1, 1]) b.quad([x - .55 * f + (i - 1) * .1, .75 + i * .1, z + .02 * f], [x + .1 * f + (i - 1) * .3, .75 + i * .1, z + .02 * f], [x + .1 * f + (i - 1) * .3, 1.62, z + .02 * f], [x - .55 * f + (i - 1) * .1, 1.62, z + .02 * f], 'linen', ['cream', 'rose', 'blue'][i]); };
const trough = (b, x, z) => { b.box(x, 0, z, 1.5, .5, .6, 'hewn', 'tufa'); b.quad([x - .62, .505, z + .18], [x + .62, .505, z + .18], [x + .62, .505, z - .18], [x - .62, .505, z - .18], 'marble', 'water'); };
const cistern = (b, x, z) => { b.turned(x, .05, z, [[.48, 0], [.5, .1], [.42, .16], [.42, .6], [.5, .68], [.36, .7], [.34, .2]], 'hewn', 'tufa'); };
const YARD = [(b, x, z) => woodpile(b, x, z), oven, hen, cropBeds, rack, trough, cistern, (b, x, z) => yardGoods(b, x - .4, z, 4), (b, x, z) => pergola(b, x, z, 2, 1.5), (b, x, z) => b.turned(x, 0, z, [[.7, 0], [.85, .5], [.7, 1.2], [.2, 1.9], [0, 2]], 'thatch', 'straw', b.fine ? 12 : 6), (b, x, z) => { b.shrub(x, .9, z, .8, 'leaf'); b.post(x, 0, z, .08, 1.2, 'bark', 'white'); }];
/** Puts what the household's own draw gives into each of the free places of its yard. */
const furnish = (b, s, places, from = 40) => places.forEach(([x, z], i) => { if (s.r(from + i * 3) > .2) YARD[Math.floor(noise(s.seed * 7 + i * 101 + 5, from) * YARD.length)](b, x, z); });
const edging = (b, s, runs, k = 60) => { const kind = Math.floor(s.r(k) * 3), h = span(s, k + 1, .8, 1.7); for (const [x, z, w, d] of runs) if (kind < 2) { b.box(x, 0, z, w, h, d, kind ? s.core ?? 'rubble' : 'rubble', kind ? 'white' : 'tufa'); if (kind) b.box(x, h, z, w + .14, .09, d + .14, 'clay', 'clay'); } else { const n = Math.max(2, Math.round(Math.max(w, d) / .34)); for (let i = 0; i < n; i++) b.post(x + (w > d ? (i / (n - 1) - .5) * w : 0), 0, z + (w > d ? 0 : (i / (n - 1) - .5) * d), .035, h * .75 + i % 3 * .05); b.box(x, h * .45, z, w > d ? w : .05, .06, w > d ? .05 : d, 'wood', 'oak', { grain: 1, under: true }); } };

/** One or two rooms under one roof with a strip of yard: how most people lived. */
function cottage(b, s) {
  const o = own(s), W = span(s, 1, 4.9, 6.9), D = span(s, 2, 3.7, 4.7), h = span(s, 3, 2.25, 2.95), rise = span(s, 4, .75, 1.15) * (s.steep ?? 1) * D / 4.2, x = span(s, 5, -1, 1), z = -4.25 + D / 2, side = s.r(6) < .5 ? -1 : 1; plinth(b, W, D, x, z);
  b.block(x, .1, z, W, D, h, { front: { gaps: [[W * .42, .06, 1, 1.95, 'plank'], win(.7, 1.25, .5, .55), ...(W > 5.6 ? [win(W - 1.4, 1.25, .5, .55)] : [])] }, back: { gaps: [slit(W * .3, 1.6)] }, right: { gaps: [slit(D * .4, 1.6)] }, left: {} }, o);
  if (s.flat) b.deck(x, h + .1, z, W, D, s.paint, span(s, 7, .25, .6), s.stuff ?? 'plaster'); else { ends(b, x, h + .1, z, W, D, rise, o); b.gabled(x, h + .15, z, W, D, rise, span(s, 7, .3, .6)); }
  // A lean-to for the beast or the wood, more often than not.
  if (s.r(8) < .62) { const w = 8.5 - W > 2 ? 1.7 : 1.35, lx = x + side * (W / 2 + w / 2), d = D * .8; if (Math.abs(lx) + w / 2 < 4.45) { b.block(lx, .05, z, w, d, 1.6, { front: { gaps: [[.25, .02, w - .5, 1.4, 'window']] } }, { ...o, stuff: s.core ?? 'rubble', paint: 'white', dado: null }); b.within(lx, 1.7, z, side * Math.PI / 2, v => v.lean(0, 0, 0, d, w, .5, .25, .08)); } }
  b.quad([-4.3, .04, 4.3], [4.3, .04, 4.3], [4.3, .04, z + D / 2], [-4.3, .04, z + D / 2], 'earth', 'pale'); edging(b, s, [[-4.25, 2.2, .26, 4], [4.25, 2.2, .26, 4], [-2.7, 4.25, 3.2, .26], [2.9, 4.25, 2.8, .26]]); furnish(b, s, [[-2.9, 2.6], [2.9, 2.4], [2.6, .8], [-3, .9]]);
}
/** A run of narrow shops with rooms over them, let to different people and mended at different times. */
function row(b, s) {
  const o = own(s), n = s.r(1) < .4 ? 2 : 3, W = 8.6, w = W / n, D = span(s, 2, 5, 6.6), h = span(s, 3, 4.3, 5.6), z = 4.1 - D / 2 - 1.1; plinth(b, W, D, 0, z);
  const front = Array.from({ length: n }, (_, i) => { const a = i * w, broad = Math.min(2.2, w - 1.1); return [[a + .35, .12, broad, 2.25, s.r(20 + i) < .8 ? 'shop' : 'window'], [a + broad + .5 < a + w - .2 ? a + w - .42 : a + w - .4, 1.5, .24, .5, 'window'], win(a + w * .32, 3.2, .7, .8), ...(w > 3.4 ? [win(a + w * .7, 3.2, .6, .7)] : [])]; }).flat();
  b.block(0, .1, z, W, D, h, { front: { gaps: front }, back: { gaps: [slit(1.6, 1.9), win(4, 3), slit(6.6, 1.9)] }, right: { gaps: [win(D * .4, 3.1)] }, left: { gaps: [slit(D * .5, 3)] } }, o);
  if (s.flat) b.deck(0, h + .1, z, W, D, s.paint, .5, s.stuff ?? 'plaster'); else if (s.r(4) < .55) { const rise = span(s, 5, .95, 1.35) * (s.steep ?? 1); ends(b, 0, h + .1, z, W, D, rise, o); b.gabled(0, h + .15, z, W, D, rise, .5); } else { const rise = 1.1; b.within(0, h + .1, z, 0, v => { v.quad([-W / 2, 0, -D / 2], [-W / 2, 0, D / 2], [-W / 2, .02, D / 2], [-W / 2, rise, -D / 2], s.stuff ?? 'plaster', s.paint, { role: 1 }); v.quad([W / 2, 0, D / 2], [W / 2, 0, -D / 2], [W / 2, rise, -D / 2], [W / 2, .02, D / 2], s.stuff ?? 'plaster', s.paint, { role: 1 }); v.quad([W / 2, 0, -D / 2], [-W / 2, 0, -D / 2], [-W / 2, rise, -D / 2], [W / 2, rise, -D / 2], s.stuff ?? 'plaster', s.paint, { role: 1 }); v.lean(0, .05, 0, W, D, rise, .5, .15); }); }
  for (let i = 0; i < n; i++) { const x = -W / 2 + (i + .5) * w, f = z + D / 2; if (s.r(30 + i) < .5) { b.quad([x - w * .42, 2.35, f + 1.15], [x + w * .42, 2.35, f + 1.15], [x + w * .42, 2.85, f], [x - w * .42, 2.85, f], s.r(33 + i) < .5 ? 'linen' : 'wood', ['rose', 'cream', 'straw'][i]); b.quad([x - w * .42, 2.84, f], [x + w * .42, 2.84, f], [x + w * .42, 2.34, f + 1.15], [x - w * .42, 2.34, f + 1.15], 'linen', 'cream'); for (const e of [-1, 1]) b.post(x + e * w * .4, 0, f + 1.1, .05, 2.36); } if (s.r(36 + i) < .6) yardGoods(b, x - w * .3, f + .5, 2 + i % 2); else bench(b, x, f + .4); }
  furnish(b, s, [[-2.8, -3.9], [2.8, -3.9]]);
}
/** The atrium house with its roof closed: a hall lit by the door, under four slopes (Vitruvius 6.3.2, testudinatum). */
function hipped(b, s) {
  const o = own(s), W = span(s, 1, 7.6, 8.6), D = span(s, 2, 6.4, 7.6), h = span(s, 3, 3.1, 4.2), z = -.5; plinth(b, W, D, 0, z);
  b.block(0, .1, z, W, D, h, { front: { gaps: [[W / 2 - .6, .14, 1.2, 2.3, 'door'], ...(s.r(4) < .45 ? [[.6, .14, 2, 2.25, 'shop']] : [win(1.4, 1.5)]), win(W - 2, 1.5)] }, back: { gaps: [slit(1.5, 2.1), slit(W - 2, 2.1)] }, right: { gaps: [slit(2, 2), win(D - 2.2, 1.7)] }, left: { gaps: [slit(D * .5, 2)] } }, o);
  if (s.flat) b.deck(0, h + .1, z, W, D, s.paint, .55, s.stuff ?? 'plaster'); else hips(b, 0, h + .15, z, W, D, span(s, 5, 1.2, 1.7) * (s.steep ?? 1));
  if (s.r(6) < .5) for (const e of [-1, 1]) { b.column(e * 1.05, .1, z + D / 2 + .95, .16, 2.55); } if (s.r(6) < .5) b.within(0, 2.72, z + D / 2 + .55, 0, v => v.lean(0, 0, 0, 2.7, 1.15, .4, .2, .1)); else { bench(b, -2.6, z + D / 2 + .4); bench(b, 2.6, z + D / 2 + .4); }
}
/** The Greek house: blank to the street, its rooms along the north side behind a porch, everything turned to the court. */
function pastas(b, s) {
  const o = own(s), h = span(s, 1, 4.4, 5.6), D = span(s, 2, 3, 3.7), w = span(s, 3, 2.1, 2.7), zb = -4.25 + D / 2; plinth(b, 8.7, D, 0, zb); b.block(0, .1, zb, 8.7, D, h, { front: { gaps: [[1.1, .1, 1, 2.1, 'door'], [3.9, .1, 1, 2.1, 'door'], [6.6, .1, 1, 2.1, 'door'], win(1.2, 3.1, .6, .7), win(4, 3.1, .6, .7), win(6.8, 3.1, .6, .7)] }, back: { gaps: [slit(2, 3.3), slit(5.6, 3.3)] }, left: { gaps: [slit(1.4, 3.2)] }, right: { gaps: [slit(1.4, 3.2)] } }, o);
  const rise = span(s, 4, .7, .95); ends(b, 0, h + .1, zb, 8.7, D, rise, o); b.gabled(0, h + .15, zb, 8.7, D, rise, .4);
  // The porch, on posts or on columns, with its roof falling to the court.
  const f = zb + D / 2, n = 5; for (let i = 0; i < n; i++) { const x = -4 + i * 2; s.r(5) < .5 ? b.column(x, .1, f + 1.7, .15, 2.4) : b.post(x, .1, f + 1.7, .1, 2.4); } b.box(0, 2.5, f + 1.7, 8.5, .18, .2, 'wood', 'oak', { grain: 1, under: true }); b.within(0, 2.75, f + .85, 0, v => v.lean(0, 0, 0, 8.4, 1.75, .5, .3, .1));
  const wz = f + 1.9, len = 4.2 - wz; for (const [e, k] of [[-1, 6], [1, 7]]) if (s.r(k) < (e < 0 ? .85 : .5)) { const x = e * (4.35 - w / 2); b.block(x, .1, wz + len / 2, w, len, 2.5, { [e < 0 ? 'right' : 'left']: { gaps: [[len * .3, .05, .9, 1.95, 'window']] }, front: { gaps: [slit(w * .4, 1.6)] } }, o); b.within(x, 2.65, wz + len / 2, e * -Math.PI / 2, v => v.lean(0, 0, 0, len, w, .55, .25, .05)); } else b.box(e * 4.25, 0, wz + len / 2, .3, 2.4, len, s.core ?? 'rubble', 'white');
  b.within(-4.35, 0, 4.3, 0, v => v.wall(8.7, 2.5, { ...o, gaps: [[3.6 + span(s, 8, -.5, 1), .08, 1.3, 2.1, 'door']] })); b.box(0, 2.5, 4.12, 8.8, .12, .5, 'clay', 'clay'); b.within(4.35, 0, 3.98, Math.PI, v => v.wall(8.7, 2.5, { ...o, dado: null }));
  b.quad([-4.2, .08, 4], [4.2, .08, 4], [4.2, .08, f], [-4.2, .08, f], s.r(9) < .5 ? 'cobble' : 'gravel', 'white'); b.box(.1, .08, 1.9, .7, .75, .7, 'hewn', 'tufa'); furnish(b, s, [[.9, 3], [-.9, .9]]);
}
/** Rooms piled up on a small plot, a roof to sleep on at the top, as the houses round the harbours of Punic cities stood (Appian, Punica 128). */
function towerhouse(b, s) {
  const o = own(s), W = span(s, 1, 5.2, 6.4), D = span(s, 2, 5, 6.2), floors = s.r(3) < .45 ? 2 : 3, h = 2.9 * floors + .4, x = span(s, 4, -1.1, 1.1), z = -4.2 + D / 2, up = Array.from({ length: floors - 1 }, (_, i) => [win(.9, 3.9 + i * 2.8, .55, .75), win(W - 1.6, 3.9 + i * 2.8, .55, .75)]).flat(); plinth(b, W, D, x, z);
  b.block(x, .1, z, W, D, h, { front: { gaps: [[W / 2 - .55, .12, 1.1, 2.15, 'door'], ...up] }, back: { gaps: [slit(1.4, 2), slit(W - 1.8, 4.9)] }, right: { gaps: [win(D * .4, 4, .5, .7), slit(1.2, 2)] }, left: { gaps: [slit(D * .5, 4)] } }, o); b.deck(x, h + .1, z, W, D, s.paint, .75, s.stuff ?? 'plaster');
  if (s.r(5) < .6) { b.block(x - W / 4, h + .1, z - D / 5, W * .42, D * .45, 2, { front: { gaps: [[.7, .02, .85, 1.6, 'window']] } }, { ...o, dado: null }); b.deck(x - W / 4, h + 2.1, z - D / 5, W * .42, D * .45, s.paint, .3, s.stuff ?? 'plaster'); } else { for (const u of [-1, 1]) for (const v of [-1, 1]) b.post(x + u * 1.3, h, z + v * 1.2, .05, 2.1); b.quad([x - 1.5, h + 2.1, z + 1.4], [x + 1.5, h + 2.1, z + 1.4], [x + 1.5, h + 2.15, z - 1.4], [x - 1.5, h + 2.15, z - 1.4], 'thatch', 'straw'); }
  if (s.r(6) < .7) { const y = 3.35, f = z + D / 2; b.box(x, y, f + .45, W * .7, .12, .9, 'wood', 'oak', { grain: 1, under: true }); for (let i = 0; i <= 8; i++) b.box(x - W * .34 + i * W * .085, y + .12, f + .86, .05, .8, .05, 'wood', 'oak'); b.box(x, y + .9, f + .86, W * .7, .07, .08, 'wood', 'oak', { grain: 1, under: true }); }
  const f = z + D / 2; b.quad([-4.3, .05, 4.3], [4.3, .05, 4.3], [4.3, .05, f], [-4.3, .05, f], 'earth', 'pale'); edging(b, s, [[-4.2, (f + 4.2) / 2, .28, 4.2 - f], [4.2, (f + 4.2) / 2, .28, 4.2 - f], [-2.6, 4.2, 3.3, .28], [2.8, 4.2, 3, .28]]); furnish(b, s, [[-2.9, 2.6], [2.8, 2.5]]);
}
/** A long house with one round end, as they were built in Languedoc: stone and earth below, thatch above. */
function apsidal(b, s) {
  const o = { ...own(s), dado: null }, stuff = s.stuff ?? 'daub', R = span(s, 1, 1.9, 2.4), L = span(s, 2, 3.4, 4.6), h = span(s, 3, 1.8, 2.3), x = -.9, z = -.1, a = -L / 2, rise = R * span(s, 4, .95, 1.2);
  // The straight walls run along x; the apse closes the west end.
  b.block(x + .6, .05, z, L, R * 2, h, { front: { gaps: [[L * .55, .05, .95, 1.6, 'plank'], win(.6, 1, .4, .45)] }, left: null, back: { gaps: [slit(L * .5, 1.2)] }, right: {} }, { ...o, stuff }); b.bow(x + .6 + a, .05, z, R, h, Math.PI, Math.PI * 2, stuff, 'white'); b.bow(x + .6 + a, 0, z, R + .1, .5, Math.PI, Math.PI * 2, 'rubble', 'tufa', 0);
  const e = h - .3, t = h + rise, Z = R + .5, cx = x + .6 + a, r = cx + L + .4; b.cover = s.cover === 'tile' ? 'thatch' : s.cover ?? 'thatch'; b.tiles([cx, e, z + Z], [r, e, z + Z], [r, t, z], [cx, t, z]); b.tiles([r, e, z - Z], [cx, e, z - Z], [cx, t, z], [r, t, z]);
  const n = b.fine ? 14 : 5; for (let i = 0; i < n; i++) { const p = k => { const g = Math.PI + Math.PI * k / n; return new THREE.Vector3(cx + Math.sin(g) * Z, e, z + Math.cos(g) * Z); }, up = new THREE.Vector3(cx, t + .3, z), lift = new THREE.Vector3(0, .34, 0), q = [p(i), p(i + 1)], out = k => { const g = Math.PI + Math.PI * k / n; return new THREE.Vector3(Math.sin(g), .9, Math.cos(g)).normalize(); }; b.face([q[0].clone().add(lift), q[1].clone().add(lift), up], 'thatch', 'straw', { normals: [out(i), out(i + 1), out(i + .5)] }); b.face([q[0], q[1], q[1].clone().add(lift), q[0].clone().add(lift)], 'thatch', 'thatched', { grain: 1 }); }
  b.within(cx + L + .6 - .6, h + .05, z + R, Math.PI / 2, v => v.wall(R * 2, .01, { ...o, stuff, gable: rise - .1 })); b.ridge([cx - .3, t + .1, z], [r, t + .1, z]);
  b.quad([-4.3, .04, 4.3], [4.3, .04, 4.3], [4.3, .04, z + R], [-4.3, .04, z + R], 'earth', 'pale'); edging(b, s, [[-2.7, 4.25, 3, .24], [2.6, 4.25, 3.2, .24]]); furnish(b, s, [[-3, 3.1], [3, 3], [3.2, -2.9], [-3, -3.4]]);
}
/** The Gallic house: posts set in the ground, daub between them, low eaves and a great roof; its corn on four legs beside it. */
function longhouse(b, s) {
  const stuff = s.stuff ?? 'daub', W = span(s, 1, 6, 8.4), D = span(s, 2, 4, 5.2), h = span(s, 3, 1.5, 2.2), z = -4.1 + D / 2, rise = D * span(s, 4, .5, .64), n = Math.round(W / 1.25); b.cover = s.cover === 'tile' ? 'thatch' : s.cover ?? 'thatch';
  b.block(0, .05, z, W, D, h, { front: { gaps: [[W * .44, .04, 1.05, Math.min(1.75, h - .1), 'plank'], win(W * .14, .85, .4, .45), win(W * .78, .85, .4, .45)] } }, { stuff, paint: 'white', dado: null }); for (let i = 0; i <= n; i++) for (const e of [-1, 1]) b.box(-W / 2 + i * W / n, .05, z + e * (D / 2 + .02), .17, h, .1, 'wood', 'deep'); b.box(0, h - .12, z + D / 2 + .03, W + .1, .16, .1, 'wood', 'deep', { grain: 1 });
  if (s.r(5) < .45) hips(b, 0, h + .1, z, W, D, rise, .6); else { ends(b, 0, h + .05, z, W, D, rise, { stuff: s.r(6) < .5 ? 'wood' : stuff, paint: 'white' }); b.gabled(0, h + .1, z, W, D, rise, .62); }
  b.quad([-4.3, .04, 4.3], [4.3, .04, 4.3], [4.3, .04, z + D / 2], [-4.3, .04, z + D / 2], 'earth', 'pale');
  if (s.r(7) < .6) { const x = s.r(8) < .5 ? -2.8 : 2.8, g = 2.7; for (const u of [-.8, .8]) for (const v of [-.7, .7]) b.post(x + u, 0, g + v, .1, 1); b.box(x, 1, g, 2, .1, 1.8, 'wood', 'oak', { grain: 1, under: true }); b.block(x, 1.1, g, 1.8, 1.6, 1.15, { front: { gaps: [[.6, .1, .6, .8, 'window']] } }, { stuff: 'daub', paint: 'white', dado: null }); b.within(x, 2.25, g, 0, v => v.gabled(0, 0, 0, 1.8, 1.6, 1, .3)); furnish(b, s, [[-x, 2.6]]); } else furnish(b, s, [[-2.8, 2.6], [2.8, 2.6]]);
  edging(b, { ...s, r: k => k === 60 ? .9 : s.r(k) }, [[-2.8, 4.25, 3, .1], [2.8, 4.25, 3, .1]]);
}
/** Dry stone laid without mortar, thick walls with rounded corners and an earth roof, as in the islands and the Spanish hills. */
function drystone(b, s) {
  const W = span(s, 1, 5.6, 7.4), D = span(s, 2, 4, 5), h = span(s, 3, 1.9, 2.5), r = span(s, 4, .7, 1.4), z = -4 + D / 2, stuff = s.r(5) < .4 ? 'polygon' : 'rubble', white = 'white';
  for (const [x, y, w, a] of [[-W / 2 + r, z + D / 2, W - 2 * r, 0], [W / 2, z + D / 2 - r, D - 2 * r, Math.PI / 2], [W / 2 - r, z - D / 2, W - 2 * r, Math.PI], [-W / 2, z - D / 2 + r, D - 2 * r, -Math.PI / 2]]) b.within(x, 0, y, a, v => v.wall(w, h, { stuff, paint: white, dado: null, gaps: a ? [] : [[w * .45, .05, .95, 1.65, 'window']] }));
  for (const [x, y, a] of [[W / 2 - r, z + D / 2 - r, 0], [W / 2 - r, z - D / 2 + r, Math.PI / 2], [-W / 2 + r, z - D / 2 + r, Math.PI], [-W / 2 + r, z + D / 2 - r, Math.PI * 1.5]]) b.bow(x, 0, y, r, h, a, a + Math.PI / 2, stuff, white);
  // Earth beaten over brushwood, crowned a little, with a kerb of stones to hold it.
  const n = b.fine ? 7 : 3, m = b.fine ? 24 : 10, rim = (k, u) => { const a = u / m * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), e = Math.pow(Math.pow(Math.abs(c), 4) + Math.pow(Math.abs(q), 4), -.25) * k; return new THREE.Vector3(c * e * W / 2, h - .06 + .42 * (1 - k * k), z - q * e * D / 2); };
  for (let i = 0; i < n; i++) for (let u = 0; u < m; u++) b.face([rim((i + 1) / n * .97, u), rim((i + 1) / n * .97, u + 1), rim(i / n * .97, u + 1), rim(i / n * .97, u)], noise(u + s.seed * 9, i + 5) < .3 ? 'grass' : 'daub', 'pale'); for (let u = 0; u < m; u++) { const p = rim(.95, u); b.within(p.x, p.y - .05, p.z, u * 2.1, v => v.box(0, 0, 0, .5, .2, .34, 'hewn', 'tufa')); }
  b.quad([-4.3, .04, 4.3], [4.3, .04, 4.3], [4.3, .04, z + D / 2], [-4.3, .04, z + D / 2], 'earth', 'pale'); edging(b, { ...s, r: k => k === 60 ? .1 : s.r(k) }, [[-4.15, 2.1, .5, 4], [4.15, 2.1, .5, 4], [-2.7, 4.1, 3.2, .5], [2.8, 4.1, 3, .5]]); furnish(b, s, [[-2.8, 2.5], [2.8, 2.4]]);
}
/** River stones under a timber frame filled with brick and daub, wide eaves against the rain: the houses of the Po plain. */
function framed(b, s) {
  const o = own(s), W = span(s, 1, 6.4, 8.4), D = span(s, 2, 4.6, 5.8), high = s.r(3) < .55, h = high ? 4.9 : 2.8, z = -4 + D / 2, rise = D / 2 * span(s, 4, .5, .68) * (s.steep ?? 1), n = Math.round(W / 1.45);
  b.box(0, 0, z, W + .14, .85, D + .14, 'cobble', 'white'); b.block(0, .85, z, W, D, h - .75, { front: { gaps: [[W * .44, 0, 1.1, 1.75, 'plank'], win(W * .16, .55, .6, .7), win(W * .78, .55, .6, .7), ...(high ? [win(W * .16, 2.6, .6, .7), win(W * .47, 2.6, .6, .7), win(W * .78, 2.6, .6, .7)] : [])] }, back: { gaps: [slit(W * .4, .9)] }, right: { gaps: high ? [win(D * .4, 2.6, .5, .6)] : [] } }, { ...o, dado: null });
  for (let i = 0; i <= n; i++) for (const e of [-1, 1]) b.box(-W / 2 + i * W / n, .85, z + e * (D / 2 + .02), .16, h - .75, .09, 'wood', 'deep'); for (const y of [.85, high ? 2.95 : 1.9, h - .02]) for (const e of [-1, 1]) b.box(0, y, z + e * (D / 2 + .03), W + .1, .15, .09, 'wood', 'deep', { grain: 1 });
  ends(b, 0, h + .1, z, W, D, rise, { ...o, stuff: 'wood', paint: 'pale' }); b.gabled(0, h + .15, z, W, D, rise, .85);
  if (high && s.r(6) < .6) { const f = z + D / 2; b.box(0, 2.9, f + .6, W, .12, 1.15, 'wood', 'oak', { grain: 1, under: true }); for (let i = 0; i <= (b.fine ? 22 : 6); i++) b.box(-W / 2 + .1 + i * (W - .2) / (b.fine ? 22 : 6), 3.02, f + 1.12, .05, .8, .05, 'wood', 'oak'); b.box(0, 3.8, f + 1.12, W, .08, .09, 'wood', 'oak', { grain: 1, under: true }); for (const x of [-W / 2 + .1, 0, W / 2 - .1]) b.post(x, 0, f + 1.1, .08, 2.9); }
  b.quad([-4.3, .04, 4.3], [4.3, .04, 4.3], [4.3, .04, z + D / 2], [-4.3, .04, z + D / 2], 'earth', 'pale'); edging(b, s, [[-4.2, 2.6, .2, 3], [4.2, 2.6, .2, 3]]); furnish(b, s, [[-2.9, 3], [2.8, 2.9]]);
}

/** Gable to the lane, a deep narrow room and a covered passage down one
 * side. A compact alternative to a whole range of multi-storey shops. */
function strip(b, s) {
  const width = span(s, 1, 4.65, 5.25), depth = span(s, 2, 5.6, 6.6);
  const x = -1.13, z = -3.88 + depth / 2, front = z + depth / 2;
  const h = span(s, 3, 2.8, 3.18), rise = width * .216 * (s.steep ?? 1);
  const wall = own(s), edge = x + width / 2, passage = 4 - edge;
  if (s.tileSill) {
    // Three thin tile courses bedded in clay below the mud brick.
    b.box(x, -.26, z, width + .08, .55, depth + .08, 'earth', 'mud');
    for (let j = 0; j < 3; j++) {
      b.box(x, .065 + j * .08, z, width + .13, .055, depth + .13, 'clay', j === 1 ? '#b66043' : '#cb7853');
    }
  } else b.box(x, -.26, z, width + .13, .55, depth + .13, s.footMaterial ?? 'rubble', 'tufa');
  b.block(x, .29, z, width, depth, h - .29, {
    front: { gable: rise, gaps: [[.73, .02, 1.28, 2, 'plank'], slit(width - 1.35, 1.46)] },
    back: { gable: rise, gaps: [slit(1, 1.55)] },
    right: { gaps: [[depth * .6, .02, 1, 1.95, 'plank']] }
  }, wall);
  b.within(x, h + .075, z, Math.PI / 2, w => w.gabled(0, 0, 0, depth, width, rise, .27));
  // Low aisle for work or storage. Uprights carry the beam at its eaves.
  b.within(edge + passage / 2, 2.12, z, Math.PI / 2, w => w.lean(0, 0, 0, depth - .2, passage, .51, .24, .14));
  b.box(4, 1.84, z, .17, .2, depth, 'wood', 'deep', { under: true });
  for (const at of [z - depth / 2 + .18, z, front - .18]) {
    b.box(4, -.14, at, .34, .35, .34, 'hewn', 'tufa');
    b.post(4, .21, at, .083, 1.64);
  }
  b.box(2.85, -.12, -3.52, 2.25, .27, .72, 'hewn', 'tufa');
  for (let i = 0; i < (b.fine ? 4 : 2); i++) b.jar(2.09 + .49 * i, .15, -3.55, .72 + i % 2 * .12);
  b.box(x - width / 2 + 1.37, -.18, front + .29, 1.8, .335, .59, 'hewn', 'tufa');
  b.box(0, -.09, (front + 4.2) / 2, 8.25, .14, 4.2 - front, 'gravel', 'white');
  if (s.r(4) < .5) cistern(b, 2.3, 3.36);
  else bench(b, 2.42, 3.41);
  if (b.fine) {
    for (const i of [-1, 0, 1]) b.box(x + i * 1.01, h - .17, front + .09, .13, .15, .23, 'wood', 'deep');
    b.box(x, h, front + .046, width + .1, .13, .105, 'wood', 'oak', { grain: 1 });
  }
}

/** A timber and earth house with posts on a low stone sill and projecting
 * eaves. Keep the studwork clear of doors and apertures. */
function posthouse(b, s) {
  const w = span(s, 1, 6.35, 7.4), d = span(s, 2, 3.66, 4.3), z = -3.64 + d / 2;
  const h = span(s, 3, 2.78, 3), rise = d * (s.cover === 'thatch' ? .54 : s.cover === 'tile' ? .24 : .36);
  const face = z + d / 2, foot = .38, stuff = s.r(4) < .35 ? 'adobe' : 'daub';
  const bay = w / 4, door = bay * 1.5;
  b.box(0, -.25, z, w + .2, foot + .25, d + .2, s.footMaterial ?? 'rubble', 'white');
  b.block(0, foot, z, w, d, h - foot, {
    front: { gaps: [[door - .51, .01, 1.02, 1.84, 'plank'], slit(bay * 3.5 - .17, 1.22)] },
    left: { gable: rise }, right: { gable: rise }
  }, { stuff, paint: 'white', dado: null });
  for (const side of [-1, 1]) {
    const p = z + side * (d / 2 + .02);
    for (let k = 0; k <= 4; k++) b.box(-w / 2 + k * bay, foot, p, .145, h - foot, .15, 'wood', 'oak');
    b.box(0, h - .16, p, w + .22, .19, .19, 'wood', 'deep', { grain: 1 });
  }
  b.gabled(0, h + (s.cover === 'tile' ? .07 : 0), z, w, d, rise, .51);
  b.box(door - w / 2, -.13, face + .37, 1.42, .31, .51, 'rubble', 'tufa');
  // A freestanding rack. The four legs raise the fuel above damp ground.
  const x = 2.68, at = 2.47;
  for (const dx of [-.92, .92]) for (const dz of [-.61, .61]) b.post(x + dx, -.14, at + dz, .083, 1.94);
  b.box(x, .32, at, 2, .14, 1.4, 'wood', 'oak', { under: true });
  for (const dz of [-.61, .61]) b.box(x, 1.67, at + dz, 2.1, .15, .17, 'wood', 'deep', { grain: 1, under: true });
  b.gabled(x, 1.8, at, 1.88, 1.26, .52, .17);
  b.within(x, .44, at - .46, 0, v => woodpile(v, 0, 0, 0, b.fine ? 13 : 7));
  if (s.r(5) > .5) trough(b, -2.8, 2.45);
  else oven(b, -2.8, 2.45);
  if (b.fine) {
    // Opposite strands pass alternately in front of and behind each stake.
    for (let i = 0; i <= 8; i++) b.post(-3.94 + i * .31, -.12, 3.96, .041, 1.02 + .028 * (i % 3));
    for (let i = 0; i < 8; i++) for (let row = 0; row < 9; row++) {
      const flip = (i + row) % 2 ? 1 : -1;
      b.within(-3.94 + (i + .5) * .31, .025 + row * .085, 3.96, flip * .34,
        v => v.box(0, 0, 0, .35, .058, .029, 'bark', row % 3 ? 'oak' : 'pale', { grain: 1 }));
    }
  }
}

/** A recessed porch between two antae and a chamber beside it. This
 * selected feature distinguishes it from a long covered court gallery. */
function prostas(b, s) {
  const w = 8.28, d = span(s, 1, 3.12, 3.67), z = -4.11 + d / 2;
  const front = z + d / 2, h = span(s, 2, 3.5, 4.1), rise = .232 * d;
  const wall = own(s), floor = .22;
  b.box(0, -.31, 0, w + .14, .47, 8.42, 'rubble', 'tufa');
  b.box(0, .16, 0, w, .06, 8.23, 'cobble', 'white');
  b.block(0, floor, z, w, d, h - floor, {
    front: { gaps: [[1.95, .03, 1.07, 2.12, 'plank'], [6.16, .03, .92, 2.06, 'plank']] },
    back: { gaps: [slit(1.66, 2.45), slit(6.26, 2.45)] },
    right: { gable: rise }, left: { gable: rise }
  }, wall);
  b.gabled(0, h + .06, z, w, d, rise, .36);
  const end = front + 1.85, beam = 2.62;
  b.box(-1.56, floor, front + .98, 5.13, .11, 2.01, 'hewn', 'tufa');
  for (const x of [-3.96, .84]) {
    b.box(x, floor, front + .915, .32, beam - floor, 1.83, wall.stuff ?? 'plaster', s.paint, { role: 1 });
    b.box(x, beam - .13, end, .42, .13, .42, 'hewn', 'tufa');
  }
  const columns = s.r(3) < .5 ? [-1.56] : [-2.41, -.71];
  for (const x of columns) b.column(x, .33, end, .148, beam - .33, 'cream');
  b.box(-1.56, beam, end, 5.31, .19, .27, 'wood', 'oak', { grain: 1, under: true });
  b.lean(-1.56, beam + .28, front + .925, 5.12, 1.85, .51, .27, .048);
  // A separate, lower side chamber, with its gable facing the lane.
  const sideW = 3.05, sideD = 3.85, sx = 4.14 - sideW / 2, shade = 2.92;
  b.block(sx, floor, front + sideD / 2, sideW, sideD, shade - floor, {
    front: { gable: .68, gaps: [slit(1.32, 1.69)] }, back: null,
    left: { gaps: [[2.37, .02, .96, 2.06, 'plank']] }
  }, wall);
  b.within(sx, shade + .07, front + sideD / 2, Math.PI / 2, w => w.gabled(0, 0, 0, sideD, sideW, .68, .13));
  b.box(-4.01, .15, (end + 4.16) / 2, .26, 1.82, 4.16 - end, 'rubble', 'white');
  b.box(4.01, .15, (front + sideD + 4.16) / 2, .26, 1.82, 4.16 - front - sideD, 'rubble', 'white');
  // The door opens off-centre to the court.
  const hinge = span(s, 4, 1.22, 3.12);
  b.within(-4.14, .15, 4.16, 0, v => v.wall(w, 2.23, { ...wall, gaps: [[hinge, .06, 1.16, 1.91, 'plank']] }));
  b.box(0, .15, 3.87, w, 2.23, .04, 'plaster', s.paint, { role: 1 });
  b.box(0, 2.38, 4.02, w + .1, .105, .48, 'clay', 'clay');
  b.within(0, .17, 0, 0, v => cistern(v, -.05, 2.78));
  if (b.fine) {
    for (let i = 0; i < 4; i++) b.jar(-3.44 + i * .52, .22, 3.42, .61 + .07 * (i % 3), i % 2 ? 'cream' : 'clay');
    b.box(-1.56, beam + .04, end + .14, 5.24, .043, .026, 'plaster', 'oxblood');
  }
}

/** A dog-legged entrance beside a low street room. The rainwater court
 * sits between that room, a taller range and stairs to the roof. */
function terraceCourt(b, s) {
  const stone = s.piers, wall = { ...s, stuff: stone ? 'rubble' : 'adobe', paint: 'white', dado: null };
  const w = 8.28, f = .18, height = stone ? (s.r(2) > .46 ? 5.24 : 3.86) : 3.18;
  // Broad stone feet, beaten floors and lime-rendered rooms.
  b.box(0, -.34, 0, 8.48, .47, 8.48, 'rubble', 'tufa');
  b.box(0, .13, 0, w, .05, w, stone ? 'signinum' : 'daub', 'pale');
  b.block(0, f, -2.62, w, 3, height - f, {
    front: { gaps: [[1.16, .05, 1, 2.11, 'plank'], [4.76, .05, 1.13, 2.11, 'plank'],
      ...(height > 4 ? [slit(1.45, 3.32), slit(5, 3.32)] : [])] },
    back: { gaps: [slit(2.3, 2.23)] }
  }, own(s));
  b.deck(0, height, -2.62, w, 3, s.paint, stone ? .48 : .21);
  b.block(-2.83, f, .1, 2.62, 2.44, 2.7, { back: null, front: null, right: { gaps: [slit(1.07, 1.71)] } }, wall);
  b.deck(-2.83, 2.88, .1, 2.62, 2.44, 'cream', .26);
  b.block(0, f, 2.72, w, 2.8, 2.8, {
    front: { gaps: [[5.61, .05, 1.16, 2.12, 'plank'], slit(1.05, 1.9)] },
    back: { gaps: [[3.07, .05, 1.13, 2.1, 'window']] }
  }, { ...wall, stuff: 'plaster', dado: stone ? null : 'oxblood' });
  b.deck(0, 2.98, 2.72, w, 2.8, 'cream', stone ? .42 : .18, 'plaster', [-1.19, -.11]);
  if (stone) {
    // Leave one stretch bare to show how the upright blocks tie the infill.
    const n = b.fine ? 5 : 2;
    for (const x of [-4.16, -1.5]) for (const z of [-.91, .96]) {
      for (let i = 0; i < n; i++) {
        const tie = i % 2 === 1;
        b.box(x, f + i * 2.7 / n, z, .21, 2.7 / n - .012, tie ? .62 : .33, 'hewn', tie ? 'cream' : 'tufa');
      }
    }
    b.box(.09, f, -.36, 1.21, .075, .93, 'signinum', 'rose');
    b.turned(.09, f + .075, -.36, [[.4, 0], [.4, .39], [.45, .39], [.45, .53], [.31, .53], [.31, .025]], 'hewn', 'tufa', b.fine ? 14 : 6);
  } else {
    b.within(0, .13, 0, 0, v => cistern(v, -.08, -.24));
  }
  // The stair turns onto the roof through a break in the parapet.
  const steps = b.fine ? 14 : 7;
  for (let i = 0; i < steps; i++) {
    b.box(3.55 - (i + .5) * 3.74 / steps, f, .86, 3.74 / steps, (i + 1) * 2.8 / steps, .92, 'hewn', 'tufa');
  }
  b.box(-.665, f, .86, .95, 2.8, .92, 'hewn', 'tufa');
  b.box(4, f, .1, .28, 2.4, 2.44, 'adobe', 'white');
  if (!stone) {
    // A light reed shade on the low clay terrace.
    const roof = 4.82;
    for (const x of [-3.53, -1.29]) {
      for (const z of [1.94, 3.49]) b.post(x, 2.98, z, .062, roof - 2.98);
      b.box(x, roof - .11, 2.715, .115, .14, 1.95, 'wood', 'oak', { under: true });
    }
    for (const z of [1.94, 3.49]) b.box(-2.41, roof, z, 2.63, .095, .105, 'wood', 'deep', { grain: 1, under: true });
    const count = b.fine ? 19 : 6;
    for (let i = 0; i < count; i++) {
      b.box(-3.79 + (i + .5) * 2.76 / count, roof + .09, 2.715, 2.64 / count, .064, 2.13 + .05 * (i % 3), 'thatch', i % 3 ? 'straw' : 'pale', { under: true });
    }
  }
  for (const x of [-3.09, -2.36]) b.jar(x, 2.98, 2.16, .71, 'rose');
}

/** A plain building of a given size, for the many small works that need one: `s.size` is breadth, depth and height to the eaves. */
function cabin(b, s) {
  const o = own(s), [W, D, h] = s.size, tall = h > 4.1, rise = Math.min(W, D) * .5 * span(s, 1, .42, .56) * (s.steep ?? 1); plinth(b, W, D);
  b.block(0, .05, 0, W, D, h, { front: { gaps: [[W * .5 - .5, .06, 1, Math.min(2, h - .3), 'plank'], ...(W > 4 ? [win(W * .16, 1.3, .5, .6), win(W * .76, 1.3, .5, .6)] : []), ...(tall ? [win(W * .2, 3.1, .55, .65), win(W * .68, 3.1, .55, .65)] : [])] }, right: { gaps: D > 2.4 ? [slit(D * .42, 1.5)] : [] }, left: { gaps: D > 2.4 && s.r(2) < .6 ? [win(D * .4, tall ? 3 : 1.4, .5, .6)] : [] }, back: { gaps: W > 4 ? [slit(W * .3, 1.6)] : [] } }, o);
  if (s.flat) b.deck(0, h + .05, 0, W, D, s.paint, .4, s.stuff ?? 'plaster'); else if (D > W * 1.25) { b.within(0, 0, 0, Math.PI / 2, w => { ends(w, 0, h + .05, 0, D, W, rise, o); w.gabled(0, h + .1, 0, D, W, rise, .35); }); } else { ends(b, 0, h + .05, 0, W, D, rise, o); b.gabled(0, h + .1, 0, W, D, rise, .35); }
}
/** Nothing but a roof on its trusses, `s.size` being breadth, depth and rise. */
function gable(b, s) { const [W, D, rise] = s.size; for (const e of [-1, 1]) b.within(e * W / 2, 0, e * D / 2, e * Math.PI / 2, v => v.wall(D, .01, { stuff: 'wood', paint: 'oak', dado: null, gable: rise })); b.gabled(0, .05, 0, W, D, rise, .3); }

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
/** Everything a household or a trade is housed in, by kind; `building-ways.js` says which stand where. */
/** What fills the gap between two houses of one row: a closed room, an open shed, or a room bridging the passage to the yards. */
function infill(b, s) {
  const o = { ...own(s), dado: null }, W = 2.5, D = span(s, 1, 3.2, 5.2), z = span(s, 2, -1.7, -.4), form = s.seed % 3, h = form === 2 ? 2.15 : span(s, 3, 2.1, 2.6), base = form === 2 ? 2.45 : .04, top = base + h, sides = { left: null, right: null };
  if (form === 1) { b.block(0, .04, z, W, D, h, { ...sides, front: null, back: {} }, { ...o, stuff: s.core ?? 'rubble', paint: 'white' }); b.box(0, h - .12, z + D / 2, W, .16, .16, 'wood', 'oak', { grain: 1 }); for (const x of [-1.02, 1.02]) b.post(x, 0, z + D / 2, .07, h - .1); woodpile(b, .2, z - D / 4); yardGoods(b, -.6, z + D / 5, 3); }
  else b.block(0, base, z, W, D, h, { ...sides, front: { gaps: form ? [win(.85, .75, .6, .7)] : [[.75, .04, .95, 1.85, 'plank']] }, back: { gaps: [slit(1.1, 1.2)] } }, o);
  if (form === 2) { for (const e of [z + D / 2 - .1, z, z - D / 2 + .1]) b.box(0, base - .18, e, W, .18, .2, 'wood', 'oak', { grain: 1 }); b.quad([-W / 2, base - .01, z - D / 2], [W / 2, base - .01, z - D / 2], [W / 2, base - .01, z + D / 2], [-W / 2, base - .01, z + D / 2], 'wood', 'deep'); b.quad([-W / 2, .05, 4.4], [W / 2, .05, 4.4], [W / 2, .05, z - D / 2], [-W / 2, .05, z - D / 2], 'earth', 'pale'); }
  if (s.flat) b.deck(0, top, z, W, D, s.paint, .3, s.stuff ?? 'plaster'); else b.lean(0, top + .02, z, W, D, span(s, 4, .7, 1.1) * (s.steep ?? 1), .3, .02);
}
/** A penthouse roof run out from the front of a house over the edge of the street, with what the household keeps or sells there. */
function pentice(b, s) {
  const W = span(s, 1, 2.3, 3.5), h = span(s, 2, 2.15, 2.5), what = s.seed % 4, D = 1.15;
  for (const x of [-W / 2 + .1, W / 2 - .1]) b.post(x, 0, D, .06, h - .28); b.box(0, h - .32, D, W, .1, .1, 'wood', 'oak', { grain: 1, under: true });
  if (s.flat) { b.quad([-W / 2, h - .2, D + .2], [W / 2, h - .2, D + .2], [W / 2, h + .1, 0], [-W / 2, h + .1, 0], 'thatch', 'straw'); b.quad([-W / 2, h + .06, 0], [W / 2, h + .06, 0], [W / 2, h - .24, D + .2], [-W / 2, h - .24, D + .2], 'thatch', 'thatched'); } else b.lean(0, h - .12, D / 2, W - .3, D, .34, .22, .15);
  if (what === 0) { b.box(0, .72, .72, W - .7, .08, .5, 'wood', 'oak', { grain: 1, under: true }); for (const x of [-1, 1]) b.box(x * (W / 2 - .55), 0, .72, .09, .72, .42, 'wood', 'oak'); yardGoods(b, -W / 4, .3, 3); }
  else if (what === 1) woodpile(b, 0, .4); else if (what === 2) { b.box(0, 0, .3, W - .6, .44, .42, 'hewn', 'tufa'); b.jar(W / 2 - .45, 0, .75, .8); } else { yardGoods(b, -.2, .5, 5); b.jar(-W / 2 + .5, 0, .3, .9); }
}
/** The wall two yards share, under a coping of tiles, now and then with a door through it. */
function bounds(b, s) {
  const h = span(s, 1, 1.5, 2.1), door = s.seed % 3 === 0, stuff = s.core ?? 'rubble', at = span(s, 2, -2, 2), run = (from, to) => { b.box((from + to) / 2, 0, 0, to - from, h, .3, stuff, 'white', { role: 1 }); if (s.flat) return; b.box((from + to) / 2, h, 0, to - from + .06, .09, .46, 'clay', 'clay'); };
  if (door) { run(-4.7, at - .5); run(at + .5, 4.7); b.box(at, .02, 0, .96, h - .1, .07, 'wood', 'oak'); } else run(-4.7, 4.7);
}
const fruit = (b, x, z, size = 1) => { b.post(x, 0, z, .09, 1.3 * size, 'bark', 'white'); b.shrub(x, 1 * size, z, .95 * size, 'leaf'); b.shrub(x + .5 * size, 1.4 * size, z + .2, .6 * size, 'green'); };
/** Open ground inside the walls, which was never lawn: beds and a tank, vines on frames, an orchard with hens, a pen, or a lot whose house has fallen in. */
function plot(b, s) {
  const form = (s.seed - 1) % 5, runs = [[-4.6, 0, .26, 9.2], [4.6, 0, .26, 9.2], [0, -4.6, 9.2, .26], [-2.9, 4.6, 3.4, .26], [2.9, 4.6, 3.4, .26]]; edging(b, s, form === 4 ? runs.slice(1, 4) : runs, 10);
  b.quad([-1, .03, 4.7], [1, .03, 4.7], [1, .03, -4], [-1, .03, -4], 'earth', 'pale');
  if (form === 0) { for (const x of [-3.9, 1.6]) for (const z of [-3.1, -.6, 1.9]) cropBeds(b, x, z, 4); cistern(b, 0, -3.4); }
  else if (form === 1) { for (const z of [-2.9, .1]) { pergola(b, -2.8, z, 2.6, 2.2); pergola(b, 2.8, z, 2.6, 2.2); } cropBeds(b, -3.8, 3, 3); fruit(b, 3, 3); }
  else if (form === 2) { for (const [x, z, k] of [[-3, -3, 1.1], [2.8, -2.8, .9], [-2.7, 1.2, 1], [3, 1.4, 1.15]]) fruit(b, x, z, k); hen(b, -2.6, 3.4); woodpile(b, 2.6, 3.2); }
  else if (form === 3) { b.block(-2.5, .04, -3.2, 3.6, 2.2, 1.9, { front: null, back: {} }, { ...own(s), stuff: s.core ?? 'rubble', paint: 'white', dado: null }); if (s.flat) b.deck(-2.5, 1.94, -3.2, 3.6, 2.2, s.paint, .2); else b.lean(-2.5, 1.96, -3.2, 3.6, 2.2, .7); trough(b, 2.6, -1); YARD[9](b, 3, -3.2); b.quad([-4.3, .035, 3.6], [-1.2, .035, 3.6], [-1.2, .035, -1.9], [-4.3, .035, -1.9], 'earth', 'pale'); }
  else { const r = own(s).stuff ?? s.core ?? 'rubble'; for (const [x, z, w, d, h] of [[-1.6, -3.4, 5, .42, 1.5], [-3.9, -1.6, .42, 3.4, .9], [.7, -2.6, .42, 1.4, .6], [-2.2, .1, 2.6, .42, .4]]) b.box(x, 0, z, w, h, d, r === 'plaster' ? 'rubble' : r, 'tufa', { role: 1 }); for (let i = 0; i < 9; i++) b.within(-3 + s.r(20 + i) * 4, .02, -2.6 + s.r(30 + i) * 3, s.r(40 + i) * 3, w => w.box(0, 0, 0, .5, .26, .36, 'rubble', 'tufa')); for (const [x, z, k] of [[-2.7, -2.3, .6], [.2, -3.7, .5], [2.9, .6, .7], [-3.2, 2.6, .55]]) b.shrub(x, 0, z, k, 'green'); fruit(b, 2.6, -2.6, .8); }
}
const KINDS = {
  smithy, raisedStore,
  strip, posthouse, prostas, adobeCourt: terraceCourt,
  piercourt: (b, s) => terraceCourt(b, { ...s, piers: true }),
  tetrastyle: (b, s) => atrium(b, { ...s, columns: true }),
  infill, pentice, bounds, plot, cabin, gable, atrium, hipped, storeyed, angled, tenement, row, cottage, pastas, terraced, towerhouse, apsidal, longhouse, drystone, framed, workshop, storehouse, farmstead };
const shaped = (design, style, seed = 0) => { const [fine, plain] = [true, false].map(detail => { const b = new Builder(detail, { ...style, seed }); design(b, { ...style, seed, r: k => seed ? noise(seed * 31, k) : .5 }); return b.geometry(seed % 2 === 1); }); fine.userData.plain = plain; return fine; };
/** The shape of a named house, with its plain twin in `userData.plain`. */
export const houseShape = name => shaped(...DESIGNS[name]);
/** One house of a kind as `seed` would have it built: its own size, windows, roof and yard. */
export const houseOf = (kind, style, seed) => shaped(KINDS[kind], style, seed);
/** Any other shape made with these tools: `draw(builder, draws)` in metres, with its plain twin. */
export const madeOf = (draw, style = {}, seed = 0) => shaped(draw, style, seed);
// Without the material array the static software pass only sees vertex
// colours. Retain the principal changes of surface, including painted dados,
// the local building stone and the warm/cool distinction between roof types.
// All tints are sRGB. plainWork() converts the packed values back to linear.
const PLAIN_TINT = Object.fromEntries(Object.entries({
  roof:'#c6754e', clay:'#d89368', stone:'#c4ad88', hewn:'#cfb791', marble:'#e4d8c3',
  rubble:'#ad957b', cobble:'#998b7a', polygon:'#b3a28b', tuff:'#b79473', schist:'#88847d',
  linen:'#e9debd', gravel:'#c2a783', wood:'#a47750', bark:'#7a5838', earth:'#af8964',
  daub:'#dbb785', adobe:'#d4a073', thatch:'#ceb071', shingle:'#967258', grass:'#779050',
  tilth:'#88684c', signinum:'#d28f73'
}).map(([name, colour]) => [skin(name), new THREE.Color(colour)]));

/** A single mesh for software. No detailed twin is built.
 * Bake per-face colour here so life() data never acts as a colour multiplier.
 * Static batching expects XYZ normals, not the GPU's padded packed bytes. */
export function compactHouse({kind, style, seed}) {
  const b = new Builder(false, {...style, seed});
  b.compact = true;
  KINDS[kind](b, {...style, seed, r: k => noise(seed * 31, k)});
  return compactGeometry(b.geometry(seed % 2 === 1), style);
}

/** Preserve authored wall colours on civic buildings. Houses additionally
 * supply a parcel-specific pair of pigments to replace the paint roles. */
export function compactGeometry(g, style = {}) {
  const {position, skin: layers, normal, color} = g.attributes;
  const normals = new Float32Array(position.count * 3), dyes = new Uint8Array(position.count * 3);
  const field = new THREE.Color(style.wash), band = style.band ? new THREE.Color(style.band) : field;
  const tint = new THREE.Color(), v = new THREE.Vector3(), xyz = position.array;
  for (let i = 0; i < position.count; i++) {
    const at = 3 * i;
    v.fromBufferAttribute(normal, i).normalize().toArray(normals, at);
    const layer = layers.getX(i), role = layers.getY(i) >> 1;
    if (role && style.wash) tint.copy(role === 2 ? band : field);
    else {
      tint.setRGB(color.getX(i) ** 2, color.getY(i) ** 2, color.getZ(i) ** 2);
      const hue = PLAIN_TINT[layer];
      if (hue) tint.multiply(hue);
    }
    // The lowest courses see little sky. Preserve this contact in the
    // software pass, including when the town has no shadow map.
    tint.multiplyScalar(.64 + .36 * Math.min(1, Math.max(0, xyz[at + 1] / .09)));
    dyes[at] = Math.round(255 * Math.sqrt(tint.r));
    dyes[at + 1] = Math.round(255 * Math.sqrt(tint.g));
    dyes[at + 2] = Math.round(255 * Math.sqrt(tint.b));
  }
  g.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  g.setAttribute('color', new THREE.BufferAttribute(dyes, 3, true));
  g.setAttribute('workUV', finishCoordinates(position, normals, layers));
  g.deleteAttribute('skin');
  return g;
}

/** A block one parcel each way on its foot, to be stretched: the wall of any work, painted and worn like a house's. */
export function wallBlock() { const b = new Builder(true); b.box(0, 0, 0, 10, 10, 10, 'plaster', 'white', { role: 1 }); return b.geometry(); }
export const hasDesign = name => Object.hasOwn(DESIGNS, name);
export const houseSurface = (forge, colours, finish) => edificeSurface(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92 }), forge, colours, finish);
