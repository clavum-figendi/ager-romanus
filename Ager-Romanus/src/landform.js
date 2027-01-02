// The shape of the land from the forum to the horizon, as one surface in the parcels of the scene. Inside the map of the
// rules it follows that map's water, hills and streets; outside, the measured relief of the real place, drawn together by
// tools/build-landforms.mjs; between the two it passes from one to the other. Presentation only: no rule reads it.
import { unzlibSync } from 'fflate';
import SOURCE, { SHEETS } from '../content/geography/landforms.js';
import { looseBytes } from './loose-data.js';
import { terrainHeights } from './landscape-engine.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** For every cell of a grid the distance to the nearest cell `is` holds for, in cells (exact, in two passes over each line). */
export function distances(width, height, is) {
  const FAR = 1e12, d = new Float64Array(width * height), n = Math.max(width, height), f = new Float64Array(n), at = new Int32Array(n), z = new Float64Array(n + 1);
  for (let i = 0; i < d.length; i++) d[i] = is(i) ? 0 : FAR;
  const line = (start, stride, count) => {
    for (let q = 0; q < count; q++) f[q] = d[start + q * stride];
    let k = 0; at[0] = 0; z[0] = -Infinity; z[1] = Infinity;
    for (let q = 1; q < count; q++) {
      let s; do { const p = at[k]; s = (f[q] + q * q - f[p] - p * p) / (2 * (q - p)); } while (s <= z[k] && --k >= 0);
      at[++k] = q; z[k] = s; z[k + 1] = Infinity;
    }
    k = 0; for (let q = 0; q < count; q++) { while (z[k + 1] < q) k++; const p = at[k]; d[start + q * stride] = (q - p) * (q - p) + f[p]; }
  };
  for (let x = 0; x < width; x++) line(x, width, height);
  for (let y = 0; y < height; y++) line(y * width, 1, width);
  for (let i = 0; i < d.length; i++) d[i] = Math.sqrt(d[i]);
  return d;
}

// In the builds each place has a file of its own, fetched before its town is first drawn.
const files = new Map(), coming = new Map(), sheets = new Map(), placeOf = geography => { const id = geography?.placeId ?? geography?.like ?? (geography?.atlasId === 'ostia-castrum' ? 'ostia' : null); return id && Object.hasOwn(SOURCE, id) ? id : 'ostia'; };
export function loadLandform(geography) {
  const id = placeOf(geography), entry = SOURCE[id]; if (!entry.file || files.has(id)) return Promise.resolve();
  if (!coming.has(id)) coming.set(id, looseBytes(entry.file).then(b => { files.set(id, b); }).finally(() => coming.delete(id)));
  return coming.get(id);
}
function sheetsFor(id) {
  if (sheets.has(id)) return sheets.get(id);
  const entry = SOURCE[id]; if (entry.file && !files.has(id)) return null;
  const [scale, near, far] = entry.file ? entry.parts : entry, bytes = part => typeof part === 'string' ? Uint8Array.from(atob(part), c => c.charCodeAt(0)) : files.get(id).subarray(part[0], part[0] + part[1]);
  const read = part => { const raw = unzlibSync(bytes(part)), d = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)), out = new Float32Array(d.length); for (let i = 0, h = 0; i < d.length; i++) { h = (h + d[i]) << 16 >> 16; out[i] = h / SHEETS.unit; } return out; };
  const made = { scale, near: read(near), far: read(far) }; sheets.set(id, made); return made;
}
/** A height between the posts of a sheet: a smooth surface through their weighted means. */
function sampled(data, { reach, n }, x, z) {
  const u = clamp((x + reach) / (2 * reach) * (n - 1), 1, n - 2.001), v = clamp((z + reach) / (2 * reach) * (n - 1), 1, n - 2.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
  const w = t => [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6], p = w(a), q = w(b); let h = 0;
  for (let k = 0; k < 4; k++) { const row = clamp(j - 1 + k, 0, n - 1) * n; h += q[k] * (p[0] * data[row + i - 1] + p[1] * data[row + i] + p[2] * data[row + i + 1] + p[3] * data[row + Math.min(n - 1, i + 2)]); }
  return h;
}
const hash = (x, y) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
/** Chance that changes slowly from place to place, 0 to 1. */
export const value = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), g = hash(i, j), h = hash(i + 1, j), k = hash(i, j + 1), l = hash(i + 1, j + 1); return g + (h - g) * u + (k - g) * v + (g - h - k + l) * u * v; };
/** Folds of the ground between the measured posts: gullies on slopes, none on the plain. */
function folds(x, z) { let s = 0, a = .5; x *= .11; z *= .11; for (let o = 0; o < 4; o++) { s += a * (1 - 2 * Math.abs(value(x, z) * 2 - 1)); a *= .5; const t = x * 1.63 + z * 1.37 + 7.1; z = z * 1.63 - x * 1.37 - 3.7; x = t; } return s; }

/** The eight ways a borrowed country can be laid round a town that is not on any map. */
const TURNS = [[1, 0, 0, 1], [0, -1, 1, 0], [-1, 0, 0, -1], [0, 1, -1, 0], [-1, 0, 0, 1], [1, 0, 0, -1], [0, 1, 1, 0], [0, -1, -1, 0]];
/** How steep the ground may be, in parcels of height to a parcel: on the forum, in and about the town, on worked land, elsewhere. */
const STEEP = { forum: .012, built: .12, field: .26, wild: .45 };
/** Between which distances from its forum the ground of a town passes into open country, in parcels. A village on a rock is soon at the edge. */
const BROW = [15, 25], BROWS = { muranum: [6, 8], tarracina: [8, 15] };
/** Parcels beyond the edge of the map over which its land passes into the measured country. */
const SEAM = 34;

/**
 * The land of a world: `heights` at the corners of its parcels (row by row, one more than there are parcels each way),
 * `at(x, z)` anywhere, `coastal` whether it has the sea, and `rivers`, the courses of its rivers beyond the map.
 */
export function shapeLand(world) {
  const { map, geography = {} } = world, ready = !!sheetsFor(placeOf(geography)); let key = ready ? 7 : 11;
  // The land is laid out once for a town: it must not heave when a house is built. Only its ground and its forum count.
  for (const t of map.tiles) key = Math.imul(key ^ (t.terrain.charCodeAt(0) * 31 + t.terrain.length + (t.building?.type === 'forum' ? 977 : 0)), 16777619);
  key = `${geography.placeId ?? geography.like ?? geography.atlasId ?? ''}/${map.width}/${key}`; if (shaped?.key === key) return shaped.land;
  shaped = { key, land: layOut(world) }; return shaped.land;
}
let shaped = null;
function layOut(world) {
  const { map, geography = {} } = world, { width: W, height: H, tiles } = map, base = terrainHeights(map, geography);
  const place = sheetsFor(placeOf(geography)), own = !!geography.placeId && Object.hasOwn(SOURCE, geography.placeId) || geography.atlasId === 'ostia-castrum';
  const forum = tiles.find(t => t.building?.type === 'forum'), centre = forum ? { x: forum.x + .5, z: forum.y + .5 } : { x: W / 2, z: H / 2 };
  const wet = i => tiles[i].terrain === 'water', toWater = distances(W, H, wet), toLand = distances(W, H, i => !wet(i)), hasWater = tiles.some(t => t.terrain === 'water');
  // A sea is broad or reaches far along an edge; a river is neither.
  const broad = new Uint8Array(W * H); { const seen = new Uint8Array(W * H); for (let i = 0; i < seen.length; i++) if (!seen[i] && wet(i)) { const pool = [i]; seen[i] = 1; let wide = 0; for (let k = 0; k < pool.length; k++) { const c = pool[k], x = c % W; wide = Math.max(wide, toLand[c]); for (const m of [x ? c - 1 : -1, x < W - 1 ? c + 1 : -1, c - W, c + W]) if (m >= 0 && m < seen.length && !seen[m] && wet(m)) { seen[m] = 1; pool.push(m); } } if (wide >= 5) for (const c of pool) broad[c] = 1; }
    // A river that runs into the sea is not the sea: only what lies near open water counts.
    const open = distances(W, H, i => broad[i] && toLand[i] >= 3); for (let i = 0; i < broad.length; i++) if (open[i] > 3.6) broad[i] = 0; }
  let turn = TURNS[0];
  const measured = (x, z) => {
    if (!place) return .4;
    const dx = x - centre.x, dz = z - centre.z, a = turn[0] * dx + turn[1] * dz, b = turn[2] * dx + turn[3] * dz, r = Math.max(Math.abs(a), Math.abs(b));
    if (r > 157) return sampled(place.far, SHEETS.far, a, b);
    const near = sampled(place.near, SHEETS.near, a, b), k = smooth(128, 156, r); return k ? near + (sampled(place.far, SHEETS.far, a, b) - near) * k : near;
  };
  const rim = (u, side) => side === 0 ? [u, 0] : side === 1 ? [W - 1, u] : side === 2 ? [u, H - 1] : [0, u];
  if (!own && place) {
    // Turn the borrowed country until its sea lies where the map ends in water.
    let best = -Infinity; for (const t of TURNS) { turn = t; let score = 0; for (let side = 0; side < 4; side++) for (let u = 4; u < W; u += 8) { const [x, y] = rim(u, side), sea = broad[y * W + x] ? 1 : -1, out = [x + .5 + (side === 1 ? 26 : side === 3 ? -26 : 0), y + .5 + (side === 2 ? 26 : side === 0 ? -26 : 0)]; score += measured(...out) < 0 ? sea : -sea; } if (score > best) { best = score; t.score = score; turn = t; TURNS.chosen = t; } } turn = TURNS.chosen;
  }

  // Inside the map: the country's own heights as far as water and use allow, never steeper than carts, terraces or crags stand.
  const brow = BROWS[geography.placeId] ?? BROW, w1 = W + 1, n = w1 * (H + 1), heights = new Float32Array(n), limit = new Float32Array(n).fill(STEEP.wild), shore = new Float32Array(n), corner = (x, y, take) => { let v = null; for (const [i, j] of [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]]) if (i >= 0 && j >= 0 && i < W && j < H) v = take(v, j * W + i); return v; };
  for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) {
    const at = y * w1 + x, near = corner(x, y, (v, i) => Math.min(v ?? Infinity, toWater[i])), far = hasWater ? near : 60; shore[at] = far;
    const wild = corner(x, y, (v, i) => Math.min(v ?? Infinity, tiles[i].terrain === 'field' ? STEEP.field : STEEP.wild)), off = Math.hypot(x - centre.x, y - centre.z), town = STEEP.forum + (STEEP.built - STEEP.forum) * smooth(3, 8, off); limit[at] = town + (wild - town) * smooth(...brow, off);
    const real = Math.max(0, measured(x, y)) + folds(x * 1.9, y * 1.9) * .16 * Math.min(1, far / 9), room = far <= 1 ? 0 : .34 * (far - 1) ** 1.12;
    heights[at] = far <= .99 ? 0 : Math.min(room, Math.max(real - .05, 0));
  }
  // Each corner may stand no higher than its neighbour allows: four sweeps carry that across the map.
  const D = Math.SQRT2; for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) { const i = y * w1 + x, s = limit[i]; let h = heights[i]; if (x) h = Math.min(h, heights[i - 1] + s); if (y) { h = Math.min(h, heights[i - w1] + s); if (x) h = Math.min(h, heights[i - w1 - 1] + s * D); if (x < W) h = Math.min(h, heights[i - w1 + 1] + s * D); } heights[i] = h; }
    for (let y = H; y >= 0; y--) for (let x = W; x >= 0; x--) { const i = y * w1 + x, s = limit[i]; let h = heights[i]; if (x < W) h = Math.min(h, heights[i + 1] + s); if (y < H) { h = Math.min(h, heights[i + w1] + s); if (x) h = Math.min(h, heights[i + w1 - 1] + s * D); if (x < W) h = Math.min(h, heights[i + w1 + 1] + s * D); } heights[i] = h; }
  }
  /** Round off the creases: each corner goes the share `soft(i)` of the way to the mean of its neighbours, `passes` times. */
  const spare = new Float32Array(n), soften = (field, passes, soft) => {
    for (let pass = 0; pass < passes; pass++) {
      for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) { const i = y * w1 + x, mean = (field[x ? i - 1 : i] + field[x < W ? i + 1 : i] + field[y ? i - w1 : i] + field[y < H ? i + w1 : i]) / 4; spare[i] = field[i] + (mean - field[i]) * soft(i); }
      field.set(spare);
    }
  };
  soften(heights, 5, i => shore[i] <= 1.01 ? 0 : limit[i] <= STEEP.built + .02 ? .8 : limit[i] <= STEEP.field ? .6 : .35);
  // What the map itself knows of hills is laid on top where the country is too flat to show it.
  const keep = clamp(1.15 - heights.reduce((a, h) => Math.max(a, h), 0) / 4, .35, 1), hills = Float32Array.from(base, h => Math.max(0, h)); soften(hills, 3, () => .6);
  for (let i = 0; i < n; i++) heights[i] += base[i] < 0 ? base[i] : hills[i] * keep * smooth(.99, 3, shore[i]);

  // The bed falls away from the bank.
  for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) { const deep = corner(x, y, (v, i) => Math.min(v ?? Infinity, toLand[i])); if (deep >= 1) heights[y * w1 + x] = Math.min(heights[y * w1 + x], -.05 - .035 * Math.min(6, deep - 1)); }

  const inner = (x, z) => { const i = clamp(Math.floor(x), 0, W - 1), j = clamp(Math.floor(z), 0, H - 1), u = clamp(x - i, 0, 1), v = clamp(z - j, 0, 1), k = j * w1 + i, a = heights[k] * (1 - u) + heights[k + 1] * u; return a + (heights[k + w1] * (1 - u) + heights[k + w1 + 1] * u - a) * v; };
  const edge = (x, z) => { const h = inner(x, z), i = clamp(Math.floor(x), 0, W - 1), j = clamp(Math.floor(z), 0, H - 1), at = j * W + i; return broad[at] ? Math.min(h, -.05 - .06 * toLand[at]) : wet(at) ? .1 : h; };
  // Rivers run on beyond the map, by the lowest of the ways that lead outward.
  const mouths = []; for (let side = 0; side < 4; side++) { let run = []; const size = side % 2 ? H : W; for (let u = 0; u <= size; u++) { const [x, y] = u < size ? rim(u, side) : [0, 0], i = y * W + x; if (u < size && wet(i) && !broad[i]) run.push([x + .5, y + .5]); else { if (run.length) mouths.push({ side, at: run[run.length >> 1], wide: Math.min(4, run.length) }); run = []; } } }
  const raw = (x, z) => { const ex = Math.max(-x, x - W, 0), ez = Math.max(-z, z - H, 0), e = Math.hypot(ex, ez); if (!e) return inner(x, z); const k = smooth(0, SEAM, e), real = measured(x, z); if (k >= 1) return real;
    // What lies at the edge is spread wider the farther out it is asked about, or every parcel there would throw a stripe.
    const px = clamp(x, 0, W - .001), pz = clamp(z, 0, H - .001), along = ex > ez, spread = e * .3; let near = 0, weight = 0;
    for (let i = -2; i <= 2; i++) { const g = 3 - Math.abs(i), u = i * spread; near += g * (along ? edge(px, clamp(pz + u, 0, H - .001)) : edge(clamp(px + u, 0, W - .001), pz)); weight += g; }
    return near / weight * (1 - k) + real * k; };
  const rivers = mouths.map(({ side, at, wide }) => {
    let heading = [-Math.PI / 2, 0, Math.PI / 2, Math.PI][side], x = at[0] + Math.cos(heading) * .5, z = at[1] + Math.sin(heading) * .5; const line = [[x, z]], out = heading;
    for (let step = 0; step < 90; step++) {
      const stride = 2.5 + step * .16; let best = null;
      for (let t = -4; t <= 4; t++) { const a = heading + t * .16, off = Math.atan2(Math.sin(a - out), Math.cos(a - out)); if (Math.abs(off) > 1.25) continue; const h = Math.max(0, raw(x + Math.cos(a) * stride * 2, z + Math.sin(a) * stride * 2)), cost = h + Math.abs(t) * .03 + Math.abs(off) * .12 + value(x * .09 + t, z * .09) * .22; if (!best || cost < best.cost) best = { cost, a }; }
      heading = best?.a ?? out; x += Math.cos(heading) * stride; z += Math.sin(heading) * stride; line.push([x, z]); if (raw(x, z) < -.05) break;
    }
    return { line, wide };
  });
  /** How far a point lies from the nearest river beyond the map, less half its breadth; and the parcels from the town. */
  const bed = new Map(); for (const { line, wide } of rivers) for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], pad = 14; for (let cx = Math.floor((Math.min(a[0], b[0]) - pad) / 16); cx <= (Math.max(a[0], b[0]) + pad) / 16; cx++) for (let cz = Math.floor((Math.min(a[1], b[1]) - pad) / 16); cz <= (Math.max(a[1], b[1]) + pad) / 16; cz++) { const key = cx * 8192 + cz; if (!bed.has(key)) bed.set(key, []); bed.get(key).push([...a, ...b, wide]); } }
  const riverAt = (x, z) => { let best = Infinity; for (const [ax, az, bx, bz, wide] of bed.get(Math.floor(x / 16) * 8192 + Math.floor(z / 16)) ?? []) { const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t) - wide * .55); } return best; };
  const outer = (x, z) => {
    let h = raw(x, z); const e = Math.max(-x, x - W, -z, z - H, 0), far = Math.hypot(x - centre.x, z - centre.z);
    if (h > .12) h += folds(x, z) * clamp(h * .5, 0, 3) * .36 * smooth(0, 14, e) * smooth(.3, 1.4, h) * (1 + far / 500);
    // The valley opens as it leaves the map, whose own ground keeps its banks.
    const d = riverAt(x, z); if (d < 13) { const bank = smooth(-.1, 9, d), valley = Math.max(smooth(0, 10, e), 1 - smooth(.3, 2, d)); h = h < 0 ? h : Math.max(-.12, -.12 * (1 - smooth(-.6, .35, d)) + h * (1 - valley + valley * bank * bank) + (d > .3 ? .03 : 0)); }
    return h;
  };
  return { heights, centre, own, broad, rivers, riverAt, project(lon, lat, from) {
      // The other way round from tools/build-landforms.mjs: where a real place lies among the parcels of the scene.
      const k = place.scale[0], X = (lon - from.lon) * 111320 * Math.cos(from.lat * Math.PI / 180) / k, Z = (from.lat - lat) * 111320 / k; let g = 1;
      for (let i = 0; i < 30; i++) { const x = X / g - place.scale[1], z = Z / g - place.scale[2]; g += (1 + (x * x + z * z) / 108900 - g) * .5; }
      return [centre.x + X / g - place.scale[1], centre.z + Z / g - place.scale[2]];
    }, scale: place?.scale[0] ?? 50, level: place?.scale[3] ?? 0, coastal: broad.some(Boolean) || !!place && place.near.some(h => h < 0), at: (x, z) => { if (x < 0 || z < 0 || x > W || z > H) return outer(x, z); const h = inner(x, z), i = Math.min(H - 1, z | 0) * W + Math.min(W - 1, x | 0); return broad[i] && toLand[i] > 1.5 ? Math.min(h, -.05 - .06 * toLand[i]) : h; } };
}
