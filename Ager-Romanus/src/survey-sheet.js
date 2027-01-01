import { civicSide } from './civic-place.js';
import { tally } from './number-words.js';
// The drawing board for the surveyed town plans (surveyed-towns.js): a 96×96 sheet of parcels with the tools to lay
// out a coast, rivers, lagoons, hills, woods, centuriated fields, a gridded town, roads and the works of a colony.
// Pure and deterministic: all irregularity comes from an integer hash, never from Math.random or the clock.
// It is used once, when a campaign is created, to write the plan into the campaign's content as ordinary initial
// parcels. Neither core runs it afterwards, so saves, replays and the Rust core see only data.
export const SIZE = 96;
const LAND = ['grass', 'field', 'forest', 'hill', 'water'], GRASS = 0, FIELD = 1, FOREST = 2, HILL = 3, WATER = 4;
const PRECINCT = 2; // held through both setup passes as unbuilt sacred ground
const hash = (x, y, k) => { let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(k | 0, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const smooth = t => t * t * (3 - 2 * t);
/** Smooth value noise in 0–1 with features about `scale` parcels across. */
export function noise(x, y, scale, k = 0) {
  const u = x / scale, v = y / scale, ix = Math.floor(u), iy = Math.floor(v), fx = smooth(u - ix), fy = smooth(v - iy);
  const a = hash(ix, iy, k), b = hash(ix + 1, iy, k), c = hash(ix, iy + 1, k), d = hash(ix + 1, iy + 1, k);
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}
/** Two octaves, centred on zero, in about -1…1. */
const rough = (x, y, scale, k) => (noise(x, y, scale, k) * .68 + noise(x, y, scale / 2.3, k + 7) * .32 - .5) * 2;
/** Distance from a point to a polyline. */
export function distance(x, y, line) {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], [bx, by] = line[i], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0;
    best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  }
  return best;
}
const inside = (x, y) => x >= 0 && y >= 0 && x < SIZE && y < SIZE;
const SHORE_WORKS = new Set(['landing', 'harbor', 'shipyard', 'fishery', 'saltworks', 'garum', 'navalia']);
const FORUM_SIDE = ['temple', 'capitolium', 'market', 'granary', 'basilica', 'curia', 'comitium', 'macellum', 'baths', 'theatre', 'porticus', 'school'];
const GATE_SIDE = ['pottery', 'tannery', 'dyeworks', 'foundry', 'barracks', 'tower', 'wall', 'stabulum', 'necropolis', 'claypit'];

/** A blank sheet. `seed` varies the irregular edges from town to town. */
export function sheet(seed, scenario = null) {
  const land = new Uint8Array(SIZE * SIZE), road = new Uint8Array(SIZE * SIZE), work = new Array(SIZE * SIZE).fill(null), held = new Uint8Array(SIZE * SIZE), urban = new Uint8Array(SIZE * SIZE);
  const allotted = new Uint8Array(SIZE * SIZE); // lots given to families who have not built yet
  const estate = new Uint8Array(SIZE * SIZE); // estate number + 1 where an estate stands
  const id = (x, y) => y * SIZE + x, warnings = [];
  const each = f => { for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) f(x, y, id(x, y)); };
  const paint = (kind, test, over = null) => each((x, y, i) => { if (!road[i] && !work[i] && !urban[i] && !estate[i] && (over === null || over.includes(land[i])) && test(x, y)) land[i] = kind; });
  const s = {
    seed, land, work, warnings, n: (x, y, scale, amp, k = 0) => rough(x, y, scale, seed * 31 + k) * amp,
    is: (x, y, kind) => inside(x, y) && land[id(x, y)] === LAND.indexOf(kind),
    /** Open sea or any water where `test` holds. */
    water(test) { paint(WATER, test); return s; },
    /** A river along a line, `width` parcels wide, with a slight natural wander. */
    river(line, width = 2, wander = .5) { paint(WATER, (x, y) => distance(x + s.n(x, y, 9, wander, 3), y + s.n(x, y, 9, wander, 4), line) <= width / 2); return s; },
    /** A rounded body: lake, lagoon, hill, wood. `ragged` 0–1 breaks its outline. */
    blob(kind, cx, cy, rx, ry, ragged = .3, over = null) { paint(LAND.indexOf(kind), (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + s.n(x, y, 7, ragged, cx + cy) <= 1, over); return s; },
    /** Ground of a kind within `width` of a line: a ridge, a dune belt, a strip of wood. */
    band(kind, line, width, ragged = .3, over = null) { paint(LAND.indexOf(kind), (x, y) => distance(x, y, line) + s.n(x, y, 8, ragged * width, 11) <= width / 2, over); return s; },
    /** Ground of a kind wherever `test` holds (on grass only unless `over` says otherwise). */
    cover(kind, test, over = [GRASS]) { paint(LAND.indexOf(kind), test, over.map(k => typeof k === 'string' ? LAND.indexOf(k) : k)); return s; },
    /** Scattered woodland on open grass where `test` holds: `density` is the share wooded. */
    woods(test, density = .3, grain = 9) { paint(FOREST, (x, y) => test(x, y) && noise(x, y, grain, seed * 13 + 5) * .7 + noise(x, y, grain / 2.5, seed * 13 + 6) * .3 > 1 - density, [GRASS]); return s; },
    /**
     * Ploughland on open grass where `test` holds. With `pitch`, it is centuriated: divided into squares by the
     * surveyors' limites, which stay as grass baulks (a century of 200 iugera was 20 actus, about 710 metres, square).
     * `fallow` is the share left unploughed in irregular patches.
     */
    fields(test, { pitch = 0, ox = 0, oy = 0, fallow = .12, waste = .3 } = {}) {
      // Two grains of unploughed ground: small fallows among the strips, and broad stretches of pasture, scrub and
      // wet ground that no survey ever turned wholly into ploughland. Land is tilled closest to the town and its roads.
      const t = s.towns[0], far = (x, y) => t ? Math.max(0, Math.hypot(x - t.cx, y - t.cy) - 26) / 60 : 0;
      paint(FIELD, (x, y) => test(x, y) && !(pitch && (((x - ox) % pitch + pitch) % pitch === 0 || ((y - oy) % pitch + pitch) % pitch === 0))
        && noise(x, y, 6, seed * 17 + 9) > fallow && noise(x, y, 19, seed * 17 + 10) * .75 + noise(x, y, 8, seed * 17 + 11) * .25 > waste + far(x, y) - (s.nearRoad(x, y, 3) ? .16 : 0), [GRASS]);
      return s;
    },
    /** Whether a road runs within `reach` parcels. */
    nearRoad(x, y, reach) { for (let b = -reach; b <= reach; b++) for (let a = -reach; a <= reach; a++) if (inside(x + a, y + b) && road[id(x + a, y + b)]) return true; return false; },
    /**
     * Sets out the twenty estates on ploughland where `test` holds, spread evenly through it and none too far from
     * the town: each takes the parcel it is named for, and the ploughland round it is its own.
     */
    allot(test = () => true, reach = 40) {
      const t = s.towns[0], cx = t ? t.cx : 48, cy = t ? t.cy : 48, open = [];
      each((x, y, i) => { if (land[i] === FIELD && !road[i] && !work[i] && !urban[i] && x > 3 && y > 3 && x < SIZE - 4 && y < SIZE - 4 && test(x, y) && Math.hypot(x - cx, y - cy) <= reach) open.push([x, y]); });
      if (open.length < 20) { warnings.push(`only ${tally(open.length, 'parcels')} of ploughland for the estates`); return s; }
      // Farthest-point choice: each estate goes where it is farthest from those already set, starting nearest the town.
      const chosen = [open.reduce((a, b) => Math.hypot(a[0] - cx, a[1] - cy) <= Math.hypot(b[0] - cx, b[1] - cy) ? a : b)], gap = open.map(p => Math.hypot(p[0] - chosen[0][0], p[1] - chosen[0][1]));
      while (chosen.length < 20) { let best = 0; for (let k = 1; k < open.length; k++) if (gap[k] > gap[best]) best = k; chosen.push(open[best]); open.forEach((p, k) => { gap[k] = Math.min(gap[k], Math.hypot(p[0] - open[best][0], p[1] - open[best][1])); }); }
      chosen.sort((a, b) => a[1] - b[1] || a[0] - b[0]).forEach(([x, y], k) => { estate[id(x, y)] = k + 1; });
      return s;
    },
    /** A road through the given points, stepping parcel by parcel; it stops at water and takes up again beyond. */
    road(...points) { return s.way(points, false); },
    /** A road that goes over the water it meets on a bridge. */
    bridge(...points) { return s.way(points, true); },
    way(points, spans) {
      for (let p = 1; p < points.length; p++) {
        let [x, y] = points[p - 1].map(Math.round); const [ex, ey] = points[p].map(Math.round), dx = Math.abs(ex - x), dy = Math.abs(ey - y), sx = x < ex ? 1 : -1, sy = y < ey ? 1 : -1; let error = dx - dy;
        const mark = () => { if (!inside(x, y)) return; const i = id(x, y); if (land[i] === WATER && !spans || work[i] || estate[i]) return; road[i] = 1; if (land[i] === FIELD || land[i] === FOREST) land[i] = GRASS; };
        mark();
        while (x !== ex || y !== ey) { const e = 2 * error; if (e > -dy && x !== ex) { error -= dy; x += sx; mark(); } if (e < dx && y !== ey) { error += dx; y += sy; mark(); } }
      }
      return s;
    },
    /**
     * A planned town: `cols`×`rows` blocks (insulae) of `bw`×`bh` lots with streets between and a street inside the
     * walls all round. `shape(x, y)` may cut the plan to the ground (a hilltop, a headland). The forum takes the block
     * `forum: [col, row]`: the forum building in its middle and the lots round it left open as its square.
     * A place that grew by itself has `lanes` instead: lines that take the place of the grid.
     * Returns the town for placing works: { x0, y0, x1, y1, lots, fronts, blocks, gate(side, at) }.
     */
    town({ x, y, cols, rows, bw = 3, bh = 3, forum = [cols >> 1, rows >> 1], shape = null, ground = 'grass', lanes = null }) {
      const x1 = x + cols * (bw + 1), y1 = y + rows * (bh + 1), ok = (u, v) => !shape || shape(u, v), lots = [], blocks = [];
      for (let v = y - 1; v <= y1 + 1; v++) for (let u = x - 1; u <= x1 + 1; u++) if (inside(u, v) && ok(u, v) && land[id(u, v)] !== WATER) { land[id(u, v)] = LAND.indexOf(ground); }
      for (const lane of lanes ?? []) s.road(...lane);
      for (let v = y; v <= y1; v++) for (let u = x; u <= x1; u++) {
        if (!inside(u, v) || !ok(u, v) || land[id(u, v)] === WATER) continue;
        const street = lanes ? road[id(u, v)] : (u - x) % (bw + 1) === 0 || (v - y) % (bh + 1) === 0;
        urban[id(u, v)] = 1;
        if (street) road[id(u, v)] = 1; else lots.push([u, v]);
      }
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) blocks.push({ c, r, x: x + c * (bw + 1) + 1, y: y + r * (bh + 1) + 1 });
      const fb = blocks.find(b => b.c === forum[0] && b.r === forum[1]), fx = fb.x + (bw >> 1), fy = fb.y + (bh >> 1);
      const square = (u, v) => u >= fb.x && u < fb.x + bw && v >= fb.y && v < fb.y + bh;
      // Make the approach from the side of the town's principal business.
      // A clipped block or a street already abutting the hall needs no stub.
      const [du, dv] = civicSide(scenario, 'forum') ?? [0, 1];
      if (!s.byRoad(fx, fy)) {
        for (let u = fx + du, v = fy + dv; square(u, v) && inside(u, v) && land[id(u, v)] !== WATER; u += du, v += dv) road[id(u, v)] = 1;
      }
      const t = { x0: x, y0: y, x1, y1, bw, bh, cols, rows, blocks, forum: [fx, fy], square, shape: ok, cx: (x + x1) / 2, cy: (y + y1) / 2, lots: lots.filter(([u, v]) => !square(u, v)) };
      // A lot fronts a street when a street parcel is beside it.
      t.fronts = t.lots.filter(([u, v]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => inside(u + a, v + b) && road[id(u + a, v + b)]));
      /** The parcel just outside the wall on a side ('n','e','s','w') at the street nearest to `at` (0–1 along that side). */
      t.gate = (side, at = .5) => {
        const along = side === 'n' || side === 's', count = along ? cols : rows, k = Math.max(0, Math.min(count, Math.round(at * count)));
        return along ? [x + k * (bw + 1), side === 'n' ? y : y1] : [side === 'w' ? x : x1, y + k * (bh + 1)];
      };
      s.towns.push(t);
      return t;
    },
    towns: [],
    /** Sets a work on a parcel. */
    put(x, y, type, ground = null) {
      x = Math.round(x); y = Math.round(y); if (!inside(x, y)) return false; const i = id(x, y);
      if (work[i] || estate[i] || land[i] === WATER) return false;
      work[i] = type; road[i] = 0; land[i] = ground !== null ? LAND.indexOf(ground) : type === 'farm' ? FIELD : land[i] === HILL ? HILL : GRASS; held[i] = 1;
      return true;
    },
    /** Keeps parcels clear of everything else set out: the rest of a work larger than one parcel. */
    hold(...points) { for (const [x, y] of points) held[id(x, y)] = 1; return s; },
    /** Keep the temple approaches open even when the dated opening adds ruins or new buildings. */
    precinct(...points) {
      for (const [x, y] of points) if (s.free(x, y)) held[id(x, y)] = PRECINCT;
      return s;
    },
    free: (x, y) => inside(x, y) && !held[id(x, y)] && !work[id(x, y)] && !road[id(x, y)] && !estate[id(x, y)] && land[id(x, y)] !== WATER,
    /** The free land parcel nearest to a point that passes `test`, or null. */
    nearest(px, py, test = () => true, reach = 40) {
      let best = null, bestD = Infinity;
      for (let y = Math.max(0, Math.floor(py - reach)); y <= Math.min(SIZE - 1, Math.ceil(py + reach)); y++) for (let x = Math.max(0, Math.floor(px - reach)); x <= Math.min(SIZE - 1, Math.ceil(px + reach)); x++) {
        if (!s.free(x, y) || !test(x, y)) continue;
        const d = Math.hypot(x - px, y - py) + hash(x, y, seed) * .01; if (d < bestD) { bestD = d; best = [x, y]; }
      }
      return best;
    },
    beside: (x, y, kind) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => inside(x + a, y + b) && land[id(x + a, y + b)] === LAND.indexOf(kind)),
    byRoad: (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => inside(x + a, y + b) && road[id(x + a, y + b)]),
    /**
     * Sets out everything the colony had, taken from `works` (type → count), so that the town owns exactly what it
     * owned before. `sites` names where particular works belong: { temple: [[x, y], …], landing: [[x, y]], … } as
     * points to stand at or nearest to. Whatever has no named site is placed by its kind: public buildings round the
     * forum, trades in the blocks, houses on the street fronts, farms among the fields, shrines at the crossroads.
     */
    settle(works, sites = {}, { share = .78, vacant = 6 } = {}) {
      const t = s.towns[0], left = { ...works }, take = type => { if (!left[type]) return false; left[type]--; return true; };
      const place = (type, at, test, ground = null) => { const p = at && s.nearest(at[0], at[1], test, 60); if (!p || !take(type)) return false; s.put(p[0], p[1], type, ground); return true; };
      const lot = (u, v) => t && urban[id(u, v)] && !road[id(u, v)] && !t.square(u, v);
      if (t && take('forum')) { work[id(...t.forum)] = 'forum'; held[id(...t.forum)] = 1; }
      // Named sites first.
      for (const [type, points] of Object.entries(sites)) for (const p of points) {
        if (!left[type]) break;
        const [px, py, ground] = p;
        if (SHORE_WORKS.has(type)) place(type, [px, py], (x, y) => s.beside(x, y, 'water') && !urban[id(x, y)]);
        else if (inside(px, py) && s.free(px, py) || land[id(px, py)] === HILL && !work[id(px, py)]) { if (take(type)) { road[id(px, py)] = 0; s.put(px, py, type, ground ?? null); } }
        else place(type, [px, py]);
      }
      if (t) {
        const [fx, fy] = t.forum, near = (a, b) => Math.hypot(a[0] - fx, a[1] - fy) - Math.hypot(b[0] - fx, b[1] - fy) || a[1] - b[1] || a[0] - b[0];
        // Keep public works on street fronts. Look first towards the
        // approaches and the waterside of this particular survey. A corner
        // or steep site may have only one available side.
        const facing = t.lots.filter(([u, v]) => s.free(u, v) && Math.max(Math.abs(u - fx), Math.abs(v - fy)) <= Math.max(t.bw, t.bh) + 1);
        for (const type of FORUM_SIDE) {
          if (!left[type]) continue;
          const [dx, dy] = civicSide(scenario, type) ?? (type === 'temple' ? [0, -1] : [0, 0]);
          const score = ([u, v]) => Math.hypot(u - fx - dx * 2.5, v - fy - dy * 2.5) + (s.byRoad(u, v) ? 0 : 8);
          facing.sort((a, b) => score(a) - score(b) || near(a, b));
          while (left[type] && facing.length) { const p = facing.shift(); if (s.free(...p) && take(type)) s.put(p[0], p[1], type); }
        }
        // Trades and services in the middle of the blocks nearest the forum, where a block has a middle; else on its fronts.
        const inner = t.lots.filter(p => !t.fronts.includes(p)).sort(near), trades = Object.keys(left).filter(k => left[k] && !['housing', 'farm', 'pasture', 'compitum', 'forester', 'quarry', 'mine', 'winepress', 'oilpress', ...SHORE_WORKS, ...GATE_SIDE, 'emporium', 'warehouse'].includes(k)).sort();
        const spots = [...inner, ...t.fronts.slice().sort(near).filter((_, i) => i % 5 === 3)];
        for (const type of trades) while (left[type]) { const p = spots.find(q => s.free(...q)); if (!p) break; take(type); s.put(p[0], p[1], type); }
        // Works that belong at the gates stand just outside the walls on the roads.
        const outside = (x, y) => !urban[id(x, y)] && s.byRoad(x, y) && land[id(x, y)] !== FIELD;
        for (const type of GATE_SIDE) for (let k = 0; left[type] && k < 12; k++) { const side = ['e', 's', 'w', 'n'][(k + type.length) % 4], g = t.gate(side, .5); if (!place(type, g, type === 'claypit' ? (x, y) => !urban[id(x, y)] : outside)) break; }
      }
      // By the water.
      for (const type of ['emporium', 'warehouse']) while (left[type]) { const quay = [...Object.entries(sites)].find(([k]) => SHORE_WORKS.has(k))?.[1]?.[0] ?? (t ? [t.cx, t.cy] : [48, 48]); if (!place(type, quay, (x, y) => !urban[id(x, y)] && s.byRoad(x, y))) break; }
      for (const type of SHORE_WORKS) while (left[type]) { const from = t ? [t.cx, t.cy] : [48, 48]; if (!place(type, from, (x, y) => s.beside(x, y, 'water') && !urban[id(x, y)])) break; }
      // Houses: the corners and sides of the plan first, so the circuit is the town's and not a huddle's; then outward from the forum.
      if (t && left.housing) {
        const [fx, fy] = t.forum, inTown = Math.min(left.housing, Math.round(left.housing * share), t.fronts.length);
        // A house every fourth lot round the inside of the walls, and one in each corner, so that the circuit the
        // town-circuit rules trace from the built ground is the plan's own outline and not a huddle round the forum.
        const edge = ([u, v]) => u === t.x0 + 1 || u === t.x1 - 1 || v === t.y0 + 1 || v === t.y1 - 1, corner = ([u, v]) => (u === t.x0 + 1 || u === t.x1 - 1) && (v === t.y0 + 1 || v === t.y1 - 1);
        const rim = t.fronts.filter(p => edge(p) && (corner(p) || ((p[0] - t.x0) + (p[1] - t.y0)) % 4 === 0)).sort((a, b) => corner(b) - corner(a));
        const core = t.fronts.slice().sort((a, b) => Math.hypot(a[0] - fx, (a[1] - fy) * 1.15) + hash(a[0], a[1], seed) * 2.2 - Math.hypot(b[0] - fx, (b[1] - fy) * 1.15) - hash(b[0], b[1], seed) * 2.2);
        let n = 0;
        for (const p of [...rim.slice(0, Math.floor(inTown * .45)), ...core]) { if (n >= inTown) break; if (s.free(...p)) { s.put(p[0], p[1], 'housing'); left.housing--; n++; } }
      }
      // Farmsteads stand among the fields, spread through the territory, each within reach of a road where one runs.
      const fieldsBy = k => { const out = []; each((x, y, i) => { if (land[i] === FIELD && !work[i] && !road[i] && !estate[i] && x > 2 && y > 2 && x < SIZE - 3 && y < SIZE - 3) out.push([x, y, hash(x, y, seed + k) + (s.byRoad(x, y) ? -.35 : 0)]); }); return out.sort((a, b) => a[2] - b[2]); };
      const spread = (type, candidates, gap, ground = null) => { const set = []; for (let g = gap; g >= 2 && left[type]; g -= 1) for (const [x, y] of candidates) { if (!left[type]) break; if (!s.free(x, y) || set.some(q => Math.hypot(q[0] - x, q[1] - y) < g)) continue; take(type); s.put(x, y, type, ground); set.push([x, y]); } return set; };
      const farms = spread('farm', fieldsBy(1), 9);
      for (const type of ['winepress', 'oilpress']) while (left[type]) { const f = farms[(left[type] * 3) % Math.max(1, farms.length)] ?? [48, 48]; if (!place(type, f, (x, y) => land[id(x, y)] !== HILL)) break; }
      // Country houses gather by the farms as hamlets (vici); the rest line the roads outside the gates.
      for (let k = 0; left.housing && farms.length && k < farms.length * 3; k++) { const f = farms[k % farms.length]; if (!place('housing', f, (x, y) => !urban[id(x, y)] && Math.hypot(x - f[0], y - f[1]) < 3)) break; }
      // They stand a little way off, not under the wall: the ground before a wall was kept clear.
      const clear = (x, y) => !t || x < t.x0 - 3 || x > t.x1 + 3 || y < t.y0 - 3 || y > t.y1 + 3;
      while (left.housing) { const g = t ? t.gate(['e', 's', 'w', 'n'][left.housing % 4], .5) : [48, 48]; if (!place('housing', g, (x, y) => !urban[id(x, y)] && clear(x, y) && s.byRoad(x, y))) break; }
      // Pasture on open grass away from the town; woodcutters at the wood's edge; quarries and mines in the hills.
      const grass = []; each((x, y, i) => { if (land[i] === GRASS && !urban[i] && !road[i] && !work[i] && !estate[i] && x > 2 && y > 2 && x < SIZE - 3 && y < SIZE - 3 && (!t || Math.hypot(x - t.cx, y - t.cy) > Math.max(t.x1 - t.x0, t.y1 - t.y0) * .5 + 5)) grass.push([x, y, hash(x, y, seed + 4)]); }); grass.sort((a, b) => a[2] - b[2]);
      spread('pasture', grass, 8);
      const from = t ? [t.cx, t.cy] : [48, 48];
      while (left.forester) if (!place('forester', from, (x, y) => land[id(x, y)] === GRASS && s.beside(x, y, 'forest') && !urban[id(x, y)])) break;
      for (const type of ['quarry', 'mine']) while (left[type]) if (!place(type, from, (x, y) => land[id(x, y)] === HILL && !urban[id(x, y)], 'hill')) break;
      // Shrines of the crossroads (compita) where country roads meet, then along them.
      const roads = []; each((x, y, i) => { if (road[i] && !urban[i]) { let n = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) n += inside(x + a, y + b) && road[id(x + a, y + b)] ? 1 : 0; roads.push([x, y, (n >= 3 ? 0 : 1) + hash(x, y, seed + 6)]); } }); roads.sort((a, b) => a[2] - b[2]);
      const shrines = [];
      for (const [x, y] of roads) { if (!left.compitum) break; if (shrines.some(q => Math.hypot(q[0] - x, q[1] - y) < 10) || t && Math.hypot(x - t.cx, y - t.cy) < 12) continue; if (place('compitum', [x, y], (u, v) => !urban[id(u, v)] && Math.hypot(u - x, v - y) < 2.5 && land[id(u, v)] !== HILL)) shrines.push([x, y]); }
      // Whatever is left finds the nearest free ground to the town.
      for (const type of Object.keys(left)) while (left[type]) if (!place(type, from, (x, y) => land[id(x, y)] !== HILL || type === 'quarry')) { warnings.push(`no room for ${left[type]} ${type}`); break; }
      // Lots given to families who have not built yet (six, or more in a town that waits for settlers), toward the edge of the plan: a third on a street, the others at
      // the back of a block beside an open front, where a lane must be led in first. Fronts make up what backs are wanting.
      if (t) {
        const [fx, fy] = t.forum, open = t.lots.filter(p => s.free(...p) && land[id(...p)] === GRASS).sort((a, b) => Math.hypot(b[0] - fx, b[1] - fy) - Math.hypot(a[0] - fx, a[1] - fy));
        const fronts = open.filter(p => s.byRoad(...p)), given = fronts.splice(0, Math.floor(vacant / 3)), behind = vacant - given.length;
        const backs = open.filter(([x, y]) => !s.byRoad(x, y) && fronts.some(([u, v]) => Math.abs(u - x) + Math.abs(v - y) === 1)).slice(0, behind);
        for (const p of [...given, ...backs, ...fronts.slice(0, behind - backs.length)]) allotted[id(...p)] = 1;
      }
      return s;
    },
    /** The finished sheet as parcels: { terrain, owner, road, building } for every parcel id, with `estate` where one stands. */
    parcels() {
      // The estates keep their ploughland, and the land round each is its own.
      const own = new Uint8Array(SIZE * SIZE);
      if (!estate.some(Boolean)) warnings.push('the estates were not set out');
      each((x, y, i) => { if (!estate[i]) return; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const u = x + a, v = y + b; if (!inside(u, v)) continue; const j = id(u, v); if (estate[j] || work[j] || road[j] || urban[j] || land[j] === WATER || land[j] === HILL) continue; land[j] = FIELD; own[j] = 1; } });
      // Both cores require stone and ore in hill parcels and timber in woodland: a sheet without either cannot be played.
      if (!land.includes(HILL)) warnings.push('no hill parcels'); if (!land.includes(FOREST)) warnings.push('no woodland');
      const out = [];
      each((x, y, i) => {
        if (estate[i]) { out.push({ terrain: 'field', owner: 'private', road: false, building: null, estate: estate[i] - 1 }); return; }
        if (held[i] === PRECINCT) { out.push({ terrain: LAND[land[i]], owner: 'sacred', road: false, building: null }); return; }
        const b = work[i], terrain = LAND[land[i]];
        out.push({ terrain, owner: b === 'housing' || b === 'farm' || allotted[i] || (!b && own[i] && terrain === 'field') ? 'private' : b === 'temple' ? 'sacred' : 'public', road: !!road[i] && !b, building: terrain === 'water' ? null : b });
      });
      return out;
    }
  };
  return s;
}
