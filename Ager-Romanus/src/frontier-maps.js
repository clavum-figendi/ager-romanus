// Authored 64×64 town maps for the expanded frontier campaigns. Deterministic:
// soil fertility is the only random draw and uses the kernel RNG like every map.
// Geography follows each site's known form (Cosa's coastal hill and port lagoon,
// Fregellae's plateau above the Liris–Sacco confluence, Agyrium's height above
// the Chrysas valley); street grids, houses and estates are gameplay layouts.
import {survey,surveys} from './survey.js';
import {roll} from './kernel.js';
import {TOWNS,SITE_ATLASES} from './towns.js';

const SIZE = 64, ESTATE_REACH = 2;
const FRONTIER_ATLASES = Object.freeze({
  'cosa-arx': 'cosa',
  'fregellae-plateau': 'fregellae',
  'agyrium-height': 'agyrium',
  ...SITE_ATLASES,
});
export const ATLAS_IDS = Object.freeze(['ostia-castrum', ...Object.keys(FRONTIER_ATLASES), 'generated', ...surveys]);
export const placeOfAtlas = id => id === 'ostia-castrum' ? 'ostia' : FRONTIER_ATLASES[id] ?? null;

function canvas(w) {
  const tiles = [];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const id = y * SIZE + x;
    tiles.push({ id, x, y, terrain: 'grass', owner: 'public', road: false, building: null, fertility: 75 + roll(w, 'soil', id, 25) });
  }
  w.map = { width: SIZE, height: SIZE, tiles };
  const at = (x, y) => x >= 0 && y >= 0 && x < SIZE && y < SIZE ? tiles[y * SIZE + x] : null;
  const paint = (test, terrain) => { for (const t of tiles) if (test(t.x, t.y)) t.terrain = terrain; };
  const mark = t => { if (t && t.terrain !== 'water') { t.road = true; t.owner = 'public'; if (t.terrain === 'field' || t.terrain === 'forest') t.terrain = 'grass'; } };
  const lane = (a, b) => {
    let [x, y] = a; const [ex, ey] = b, dx = Math.abs(ex - x), dy = Math.abs(ey - y), sx = x < ex ? 1 : -1, sy = y < ey ? 1 : -1;
    let error = dx - dy;
    mark(at(x, y));
    while (x !== ex || y !== ey) { const e = 2 * error; if (e > -dy && x !== ex) { error -= dy; x += sx; mark(at(x, y)); } if (e < dx && y !== ey) { error += dx; y += sy; mark(at(x, y)); } }
  };
  const put = (x, y, type, owner = 'public', terrain) => {
    const t = at(x, y); t.owner = owner; t.road = false;
    t.terrain = terrain ?? (type === 'farm' ? 'field' : 'grass');
    t.building = { type, progress: 100, level: 1, condition: 100 };
  };
  // Twenty estate parcels, scanned in reading order from the given field band.
  // Twenty estate parcels spread evenly through the eligible farmland.
  const estates = test => {
    const open = tiles.filter(t => t.terrain === 'field' && !t.building && !t.road && test(t.x, t.y));
    if (open.length < 20) throw new Error('Map needs twenty estate parcels');
    for (let i = 0; i < 20; i++) { const t = open[Math.floor((i + .5) * open.length / 20)]; t.owner = 'private'; t.estateId = i; }
    // The ploughland round each estate's parcel is the estate's own; what lies beyond stays the town's to let.
    for (const e of tiles.filter(t => t.estateId !== undefined)) for (let dy = -ESTATE_REACH; dy <= ESTATE_REACH; dy++) for (let dx = -ESTATE_REACH; dx <= ESTATE_REACH; dx++) {
      const t = at(e.x + dx, e.y + dy); if (t && t.terrain === 'field' && !t.building && !t.road) t.owner = 'private';
    }
  };
  const wobble = (x, y, a, b) => Math.sin(x * a + y * b) + Math.sin(x * b * 1.7 - y * a * 1.3) * .5;
  return { tiles, at, mark, paint, lane, put, estates, wobble };
}

// A hilltop town: a plateau (stretched east–west by `stretch`) ringed by slopes, its grid stopping at the brow.
function hillTown(m, cx, cy, r, { gates, slope = 3, shape, stretch = 1 }) {
  m.paint((x, y) => { const d = Math.hypot((x - cx) / stretch, (y - cy) * 1.15) + m.wobble(x, y, .5, .7) * .8; return d >= r && d < r + slope; }, 'hill');
  return grid(m, cx, cy, gates, shape, true);
}
// The block grid of a planned town: `cols`×`rows` blocks of `sx`×`sy` parcels round (cx, cy), with lanes out to its
// gates. Each colony's plan differs: Paestum's long Greek strigae, Placentia's square castrum blocks, Cosa's narrow
// insulae on the hill. On a hill site the streets stop at the brow and only the gate roads climb the slope.
const PLAN = Object.freeze([3, 2, 4, 4]);
function grid(m, cx, cy, gates, [cols, rows, sx, sy] = PLAN, brow = false) {
  const hx = Math.floor(cols * sx / 2), hy = Math.floor(rows * sy / 2), clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  for (const g of gates) m.lane([clamp(g[0], cx - hx, cx + hx), clamp(g[1], cy - hy, cy + hy)], g);
  const street = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const t = m.at(x, y); if (!(brow && t?.terrain === 'hill')) m.mark(t); } };
  for (let i = 0; i <= cols; i++) street(cx - hx + i * sx, cy - hy - 2, cx - hx + i * sx, cy + hy + 2);
  for (let j = 0; j <= rows; j++) street(cx - hx - 1, cy - hy + j * sy, cx + hx + 1, cy - hy + j * sy);
  return { cx, cy, hx, hy, sx, sy, cols, rows };
}

function core(m, { cx, cy, hx, hy, sx, sy, cols, rows }, { forum, temple, granary, market, well }) {
  m.put(cx + forum[0], cy + forum[1], 'forum');
  m.put(cx + granary[0], cy + granary[1], 'granary');
  m.put(cx + market[0], cy + market[1], 'market');
  m.put(cx + well[0], cy + well[1], 'well');
  m.put(cx + temple[0], cy + temple[1], 'temple', 'sacred', temple[2]);
  const free = (x, y) => { const t = m.at(cx + x, cy + y); return t && !t.building && !t.road && !['water', 'hill'].includes(t.terrain); };
  // The lots that touch the forum stay open: they are its square.
  const square = (x, y) => Math.max(Math.abs(x - forum[0]), Math.abs(y - forum[1])) <= 1;
  const linesX = Array.from({ length: cols + 1 }, (_, i) => i * sx - hx), linesY = Array.from({ length: rows + 1 }, (_, j) => j * sy - hy);
  // The smiths keep a forge on the first open lot in the middle of a block.
  const forge = linesY.slice(0, -1).flatMap(y => linesX.slice(0, -1).map(x => [x + (sx >> 1), y + (sy >> 1)])).find(([x, y]) => free(x, y) && !square(x, y));
  if (forge) m.put(cx + forge[0], cy + forge[1], 'smithy');
  // Houses line the street fronts of every block; the middle of a deep block is gardens and the town's own lots.
  const fronts = [...new Set(linesY.flatMap(y => [y - 1, y + 1]))].filter(y => !linesY.includes(y)).sort((a, b) => a - b);
  for (const y of fronts) for (let x = 1 - hx; x < hx; x++) if (!linesX.includes(x) && free(x, y) && !square(x, y)) m.put(cx + x, cy + y, 'housing', 'private');
}

function cosa(w) {
  const m = canvas(w), { paint, wobble } = m, cx = 27, cy = 27;
  // Tyrrhenian shore to the south and the port lagoon east of the hill, joined
  // to the sea by a cut channel: Portus Cosanus and the "Tagliata".
  const shore = x => 50 + Math.round(3 * Math.sin(x / 7) + (x > 40 ? -(x - 40) * .35 : 0));
  paint((x, y) => y >= shore(x), 'water');
  paint((x, y) => ((x - 49) / 8) ** 2 + ((y - 38) / 3.4) ** 2 <= 1, 'water');
  paint((x, y) => x >= 46 && x <= 47 && y >= 40 && y < shore(x), 'water');
  // Macchia on the northern ridges; the ager Cosanus on the plains.
  paint((x, y) => y < 5 + wobble(x, y, .3, .2) * 2 || (x < 5 && y < 30), 'forest');
  paint((x, y) => x >= 6 && x <= 18 && y >= 10 && y <= 24 && wobble(x, y, .9, .6) > -1.1, 'field');
  paint((x, y) => x >= 40 && x <= 60 && y >= 11 && y <= 30 && !(((x - 49) / 8) ** 2 + ((y - 38) / 3.4) ** 2 <= 1), 'field');
  paint((x, y) => x >= 8 && x <= 13 && y >= 38 && y <= 43, 'hill');
  const plan = hillTown(m, cx, cy, 9, { gates: [[cx - 11, cy - 6], [cx + 12, cy - 4], [cx + 6, cy + 11]], shape: [4, 3, 3, 4] });
  // The arx: a rocky summit at the south-west corner of the circuit.
  paint((x, y) => Math.hypot(x - (cx - 5), y - (cy + 6)) < 2.3, 'hill');
  core(m, plan, { forum: [3, -2], temple: [-5, 6, 'hill'], granary: [1, -2], market: [3, 2], well: [-1, -2] });
  m.put(cx - 1, cy - 6, 'temple', 'sacred');
  // Via Aurelia along the coast, the road down to the port, and farm lanes.
  m.lane([0, 45], [63, 41]);
  m.lane([cx + 6, cy + 11], [45, 41]);
  m.lane([cx - 11, cy - 6], [12, 17]);
  m.lane([cx + 12, cy - 4], [50, 20]);
  m.lane([38, 30], [38, 44]);
  m.put(45, 42, 'landing');
  for (let i = 0; i < 6; i++) m.put(43 + (i % 3) * 5, 14 + Math.floor(i / 3) * 6, 'farm', 'private');
  m.estates((x, y) => (x >= 6 && x <= 18) || (x >= 40 && y <= 30));
}

function fregellae(w) {
  const m = canvas(w), { paint, wobble } = m, cx = 26, cy = 24;
  // The Liris runs south past the plateau; the Sacco (Trerus) comes in from the
  // west and joins it below the town.
  const liris = y => 48 - Math.round(y * .2 + 2 * Math.sin(y / 6));
  paint((x, y) => x >= liris(y) && x <= liris(y) + 1, 'water');
  const sacco = x => 50 + Math.round(2 * Math.sin(x / 9));
  paint((x, y) => x <= liris(y) && y >= sacco(x) && y <= sacco(x) + 1, 'water');
  paint((x, y) => (x > liris(y) + 6 && y < 26 + 3 * Math.sin(x / 6)) || (y < 6 + Math.sin(x / 4) && x < 20), 'forest');
  paint((x, y) => y > 38 && y < sacco(x) - 1 && x < liris(y) - 1, 'field');
  paint((x, y) => x > liris(y) + 2 && y > 30, 'field');
  paint((x, y) => x >= 3 && x <= 9 && y >= 30 && y <= 35, 'hill');
  const plan = hillTown(m, cx, cy, 9, { gates: [[cx - 12, cy - 8], [cx + 13, cy + 2], [cx - 2, cy + 12]], slope: 4, shape: [4, 3, 4, 4] });
  core(m, plan, { forum: [1, 0], temple: [-1, -4], granary: [-1, 0], market: [1, 4], well: [3, 0] });
  // Via Latina: from the north-west through the town to the Liris crossing.
  m.lane([0, 8], [cx - 12, cy - 8]);
  m.lane([cx + 13, cy + 2], [liris(cy + 2) - 1, cy + 2]);
  m.lane([liris(cy + 2) + 2, cy + 2], [63, cy - 2]);
  m.lane([cx - 2, cy + 12], [cx - 2, 47]);
  m.lane([cx - 2, 44], [liris(44) - 2, 44]);
  m.put(liris(cy + 2) - 1, cy + 3, 'landing');
  for (let i = 0; i < 6; i++) m.put(8 + (i % 3) * 8, 41 + Math.floor(i / 3) * 4, 'farm', 'private');
  m.estates(() => true);
}

function agyrium(w) {
  const m = canvas(w), { paint, wobble } = m, cx = 30, cy = 25;
  // The Chrysas winds through the valley floor south of the height.
  const river = x => 52 + Math.round(3 * Math.sin(x / 9));
  paint((x, y) => y >= river(x) && y <= river(x) + 1, 'water');
  paint((x, y) => y > 36 && y < river(x) - 1, 'field');
  paint((x, y) => y > river(x) + 2, 'field');
  paint((x, y) => (y < 6 + 2 * Math.sin(x / 5)) || (x > 55 + Math.sin(y / 4) * 2 && y < 30), 'forest');
  paint((x, y) => x >= 4 && x <= 12 && y >= 6 && y <= 16 && wobble(x, y, .7, .5) > -.6, 'field');
  paint((x, y) => x >= 50 && x <= 55 && y >= 32 && y <= 36, 'hill');
  const plan = hillTown(m, cx, cy, 9, { gates: [[cx - 13, cy + 4], [cx + 12, cy - 6], [cx + 2, cy + 12]], slope: 5 });
  core(m, plan, { forum: [-1, 0], temple: [1, -4], granary: [1, 0], market: [-1, 4], well: [3, 2] });
  // Roads to Henna (west), Centuripae and Catina (east) and down to the valley.
  m.lane([cx - 13, cy + 4], [0, 32]);
  m.lane([cx + 12, cy - 6], [63, 18]);
  m.lane([cx + 2, cy + 12], [cx + 2, river(cx + 2) - 1]);
  m.lane([4, 44], [60, 44]);
  for (let i = 0; i < 6; i++) m.put(10 + (i % 3) * 18, 40 + Math.floor(i / 3) * 5, 'farm', 'private');
  m.estates(() => true);
}

// A new foundation on a landscape drawn from the world seed (Towns & trades v2): an optional coast,
// a meandering river, hill country, woodland and fields round a gridded town. Integer random walks
// only, so the same seed always draws the same map.
function generated(w) {
  const m = canvas(w), { tiles, at, paint, put } = m, r = (key, n, id = 0) => roll(w, 'generated-' + key, id, n);
  const coast = r('coast', 3); // 0 inland, 1 sea to the west, 2 sea to the south
  let edge = 5 + r('shore', 4);
  for (let i = 0; i < SIZE; i++) {
    edge = Math.max(3, Math.min(10, edge + r('shore-step', 3, i) - 1));
    for (let j = 0; j < edge; j++) { const t = coast === 1 ? at(j, i) : coast === 2 ? at(i, SIZE - 1 - j) : null; if (t) t.terrain = 'water'; }
  }
  let rx = 20 + r('river', 24);
  for (let y = 0; y < SIZE; y++) {
    rx = Math.max(6, Math.min(SIZE - 8, rx + r('meander', 3, y) - 1));
    for (const x of [rx, rx + 1]) at(x, y).terrain = 'water';
  }
  const blob = (key, terrain, count, radius) => {
    for (let k = 0; k < count; k++) {
      const bx = 6 + r(key + '-x', SIZE - 12, k), by = 6 + r(key + '-y', SIZE - 12, k), rad = radius + r(key + '-r', 3, k);
      paint((x, y) => at(x, y).terrain !== 'water' && (x - bx) ** 2 + (y - by) ** 2 <= rad * rad - r(key + '-edge', rad + 1, y * SIZE + x), terrain);
    }
  };
  blob('hill', 'hill', 2, 4); blob('wood', 'forest', 3, 4);
  paint((x, y) => at(x, y).terrain === 'grass' && (x < 2 || y < 2 || x > SIZE - 3 || y > SIZE - 3), 'forest');
  // Town site: dry ground clear of water and hills, as close to the river as allowed.
  const clear = (cx, cy) => { for (let y = cy - 8; y <= cy + 8; y++) for (let x = cx - 9; x <= cx + 9; x++) { const t = at(x, y); if (!t || t.terrain === 'water' || t.terrain === 'hill') return false; } return true; };
  let site = null;
  for (let cy = 12; cy < SIZE - 12; cy++) for (let cx = 12; cx < SIZE - 12; cx++) {
    if (!clear(cx, cy)) continue;
    const gap = Math.abs(cx - 10 - rx) + r('site', 4, cy * SIZE + cx);
    if (!site || gap < site[2]) site = [cx, cy, gap];
  }
  if (!site) { site = [32, 32]; paint((x, y) => Math.abs(x - 32) <= 9 && Math.abs(y - 32) <= 8, 'grass'); }
  const [cx, cy] = site;
  paint((x, y) => Math.abs(x - cx) <= 9 && Math.abs(y - cy) <= 8, 'grass');
  // The plan is the surveyors' choice: three or four blocks each way, of three or four parcels.
  core(m, grid(m, cx, cy, [], [3 + r('cols', 2), 2 + r('rows', 2), 3 + r('sx', 2), 3 + r('sy', 2)]), { forum: [-1, 0], temple: [1, -4], granary: [1, 0], market: [-1, 4], well: [3, 2] });
  // Roads out to the four edges where the ground allows.
  for (const [ex, ey] of [[cx, 2], [cx, SIZE - 3], [2, cy], [SIZE - 3, cy]]) if (at(ex, ey).terrain !== 'water') m.lane([cx, cy], [ex, ey]);
  // Fields in the open country round the town, patchy rather than ruled.
  paint((x, y) => { const t = at(x, y), d = Math.abs(x - cx) + Math.abs(y - cy); return t.terrain === 'grass' && !t.road && !t.building && d >= 12 && d <= 30 && r('field', 100, y * SIZE + x) < 72; }, 'field');
  for (let i = 0; i < 6; i++) { const t = tiles.find(t => t.terrain === 'field' && !t.road && !t.building && r('farm', 40, t.id) === i); if (t) put(t.x, t.y, 'farm', 'private'); }
  m.estates(() => true);
}

// A town drawn from its registry spec (towns.js): water first, then land cover, the town and its
// works. Land cover never replaces water, so a spec can paint broad bands across rivers and shores.
const SPECS = Object.fromEntries(Object.values(TOWNS).filter(t => t.map).map(t => [t.atlas, t.map]));
function siteMap(w, { town: [cx, cy], ops }) {
  const m = canvas(w), { paint, wobble } = m;
  let plan = null;
  const cover = (terrain, test) => paint((x, y) => test(x, y) && (terrain === 'water' || m.at(x, y).terrain !== 'water'), terrain);
  for (const [op, ...a] of ops) switch (op) {
    case 'sea': { const [side, base, amp, period, tilt] = a, edge = v => base + Math.round(amp * Math.sin(v / period) + tilt * (v - 32));
      cover('water', (x, y) => side === 's' ? y >= edge(x) : side === 'n' ? y <= edge(x) : side === 'e' ? x >= edge(y) : x <= edge(y)); break; }
    case 'river': { const [axis, base, drift, amp, period, width, from = 0, to = SIZE - 1] = a, course = v => base + Math.round(drift * v + amp * Math.sin(v / period));
      cover('water', (x, y) => { const [along, across] = axis === 'x' ? [x, y] : [y, x], c = course(along); return along >= from && along <= to && across >= c && across < c + width; }); break; }
    case 'blob': { const [terrain, bx, by, rx, ry, wob] = a;
      cover(terrain, (x, y) => ((x - bx) / rx) ** 2 + ((y - by) / ry) ** 2 + wob * .25 * wobble(x, y, .5, .7) <= 1); break; }
    case 'rect': { const [terrain, x0, y0, x1, y1, wob] = a;
      cover(terrain, (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && (!wob || wobble(x, y, .9, .6) > -1.5 * wob)); break; }
    case 'hilltown': plan = hillTown(m, cx, cy, a[0], { slope: a[1], gates: a[2], shape: a[3], stretch: a[4] }); break;
    case 'grid': plan = grid(m, cx, cy, a[0], a[1]); break;
    case 'core': { const [forum, temple, granary, market, well] = a; core(m, plan, { forum, temple, granary, market, well }); break; }
    case 'lane': m.lane([a[0], a[1]], [a[2], a[3]]); break;
    case 'put': m.put(a[0], a[1], a[2], a[3] ?? 'public', a[4]); break;
    case 'farms': for (let i = 0; i < 6; i++) m.put(a[0] + (i % 3) * a[2], a[1] + Math.floor(i / 3) * a[3], 'farm', 'private'); break;
    case 'estates': m.estates((x, y) => x >= a[0] && x <= a[2] && y >= a[1] && y <= a[3]); break;
    default: throw new Error('Unknown map operation');
  }
}
const MAKERS = { 'cosa-arx': cosa, 'fregellae-plateau': fregellae, 'agyrium-height': agyrium, generated };
export function makeFrontierMap(w, atlasId) {
  if (Object.hasOwn(SPECS, atlasId)) return siteMap(w, SPECS[atlasId]);
  if (surveys.includes(atlasId)) return survey(w, canvas(w), atlasId.slice(7));
  const make = MAKERS[atlasId];
  if (!make) throw new Error('Unknown frontier atlas');
  make(w);
}
