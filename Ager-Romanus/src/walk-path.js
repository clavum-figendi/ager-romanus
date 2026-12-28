// Where a person on foot can go. Presentation only: it reads the map and changes nothing.
//
// The street-level view (scene-walk.js) walks the town as it is drawn, not as it is stored. Houses stand
// where the renderer stands them, turned and set back beside a straightened street (town-streets.js); the
// walls are the long straight faces of town-circuit.js and can be passed only at a gate; water is crossed
// only by a street or a bridge. Open works (the forum, a market, pasture, groves, a threshing floor, the
// tombs along the road) can be walked across.
import { streetPlan, frontage } from './town-streets.js';
import { wallPieces, insideCircuit } from './town-circuit.js';

/** A walker's half-width in parcels: about a quarter of a pace either side. */
export const BODY = .06;
/** Works with no building to walk round: open ground, or a surface to walk on. */
const OPEN = new Set(['road', 'bridge', 'forum', 'market', 'pasture', 'vineyard', 'olivegrove', 'orchard', 'threshingfloor', 'necropolis', 'common', 'grove', 'compitum']);
/** Works the renderer never turns to a street (scene-architecture.js). */
const SQUARE = new Set(['road', 'wall', 'farm', 'pasture', 'landing', 'fishery', 'shipyard', 'bridge']);
const visualOf = (type, definitions) => definitions?.[type]?.visual || type;
const street = t => !!t && (t.road || t.building?.type === 'road' || t.building?.type === 'bridge');

/** The solid things of a town: turned boxes for buildings and wall faces, discs for towers. */
export function obstacles(map, definitions = null, { towers = true,place, fences = [] } = {}) {
  const out = [...fences], plan = streetPlan(map);
  for (const t of map.tiles) {
    const b = t.building; if (!b) continue;
    const visual = visualOf(b.type, definitions);
    // The forum is an open square, but the hall at its middle is walked round.
    if (visual === 'forum' && (b.progress ?? 100) >= 100) { const big = definitions?.[b.type]?.footprint === 2, turn = frontage(map, t, plan).turn; out.push({ x: t.x + (big ? 1 : .5), z: t.y + (big ? 1 : .5), hx: big ? .5 : .27, hz: big ? .5 : .27, turn, tile: t.id }); continue; }
    if (OPEN.has(visual)) continue;
    const large = definitions?.[b.type]?.footprint === 2, stands = SQUARE.has(visual) ? null : frontage(map, t, plan);
    if (large) out.push({ x: t.x + 1, z: t.y + 1, hx: .9, hz: .9, turn: stands?.turn ?? 0, tile: t.id });
    else out.push({ x: t.x + .5 + (stands?.shift[0] ?? 0), z: t.y + .5 + (stands?.shift[1] ?? 0), hx: visual === 'well' || visual === 'shrine' ? .16 : .47, hz: visual === 'well' || visual === 'shrine' ? .16 : .47, turn: stands?.turn ?? 0, tile: t.id });
  }
  for (const p of wallPieces(map, { towers,place })) {
    if (p.kind === 'tower') out.push({ x: p.x, z: p.y, r: .34 });
    else if (p.kind === 'wall') out.push({ x: p.x, z: p.y, hx: .15, hz: Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]) / 2 + .02, turn: p.turn });
    // A gate is an arch over the street: its two piers stand either side of the roadway.
    else for (const side of [-1, 1]) out.push({ x: p.x + Math.sin(p.turn) * .4 * side, z: p.y + Math.cos(p.turn) * .4 * side, r: .13 });
  }
  return out;
}

/**
 * The ground of a town for someone on foot:
 *  blocked(x, z)      whether a body cannot stand there;
 *  step(x, z, dx, dz) where a stride ends, sliding along whatever is in the way;
 *  route(from, to)    a way round the buildings as a list of [x, z], or null when there is none;
 *  nearest(x, z)      the closest place to stand.
 */
export function walkGround(map, definitions = null, options = {}) {
  const { width: W, height: H, tiles } = map, cells = new Map(), solid = obstacles(map, definitions, options);
  for (const o of solid) {
    const reach = o.r ?? Math.hypot(o.hx, o.hz);
    for (let z = Math.floor(o.z - reach - BODY); z <= Math.floor(o.z + reach + BODY); z++)for (let x = Math.floor(o.x - reach - BODY); x <= Math.floor(o.x + reach + BODY); x++) {
      const key = z * 4096 + x; if (!cells.has(key)) cells.set(key, []); cells.get(key).push(o);
    }
    if (o.turn !== undefined) { o.c = Math.cos(o.turn); o.s = Math.sin(o.turn); }
  }
  const tileAt = (x, z) => x >= 0 && z >= 0 && x < W && z < H ? tiles[Math.floor(z) * W + Math.floor(x)] : null;
  function blocked(x, z, body = BODY) {
    if (!(x >= .2 && z >= .2 && x <= W - .2 && z <= H - .2)) return true;
    const t = tileAt(x, z); if (!t || (t.terrain === 'water' && !street(t))) return true;
    const near = cells.get(Math.floor(z) * 4096 + Math.floor(x)); if (!near) return false;
    for (const o of near) {
      const dx = x - o.x, dz = z - o.z;
      if (o.r !== undefined) { if (dx * dx + dz * dz < (o.r + body) * (o.r + body)) return true; continue; }
      // Into the box's own frame: `turn` is a turn about the vertical, as the renderer applies it.
      const u = dx * o.c - dz * o.s, v = dx * o.s + dz * o.c;
      if (Math.abs(u) < o.hx + body && Math.abs(v) < o.hz + body) return true;
    }
    return false;
  }
  function step(x, z, dx, dz) {
    // Short strides, so that nothing thin is stepped through.
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .04)); dx /= n; dz /= n;
    for (let i = 0; i < n; i++) {
      if (!blocked(x + dx, z + dz)) { x += dx; z += dz; }
      else if (dx && !blocked(x + dx, z)) x += dx;
      else if (dz && !blocked(x, z + dz)) z += dz;
      else break;
    }
    return [x, z];
  }
  function nearest(x, z) {
    if (!blocked(x, z)) return [x, z];
    x = Math.max(.3, Math.min(W - .3, x)); z = Math.max(.3, Math.min(H - .3, z));
    if (!blocked(x, z)) return [x, z];
    for (let r = .15; r < Math.max(W, H); r += .15)for (let k = 0, n = Math.ceil(r * 24); k < n; k++) {
      const a = k / n * 2 * Math.PI, u = x + Math.cos(a) * r, v = z + Math.sin(a) * r;
      if (!blocked(u, v, BODY * 1.6)) return [u, v];
    }
    return null;
  }
  const clear = (a, b, body = BODY * 1.5) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .08); for (let i = 1; i < n; i++)if (blocked(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, body)) return false; return true; };
  // Routes are found on a grid of four nodes to the parcel side, then pulled straight wherever the way is clear. The nodes lie
  // on the middle lines of the parcels, where a garden has its way in and a gate its arch.
  const N = 4, GW = W * N, GH = H * N; let free = null;
  const node = p => Math.min(GH - 1, Math.max(0, Math.round(p[1] * N))) * GW + Math.min(GW - 1, Math.max(0, Math.round(p[0] * N)));
  const centre = i => [i % GW / N, Math.floor(i / GW) / N];
  function route(from, to, limit = 60000) {
    const goal = nearest(to[0], to[1]); if (!goal || blocked(from[0], from[1], 0) && !nearest(from[0], from[1])) return null;
    if (clear(from, goal)) return [from, goal];
    if (!free) { free = new Uint8Array(GW * GH); for (let i = 0; i < free.length; i++) { const c = centre(i); free[i] = blocked(c[0], c[1], BODY * 1.5) ? 0 : 1; } }
    let a = node(from), b = node(goal);
    // At a threshold the nearest free node may be on the far side of the wall.
    const open = (g, end) => {
      for (let r = 0; r < 6; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        const x = g % GW + dx, z = Math.floor(g / GW) + dz, i = z * GW + x;
        if (x >= 0 && z >= 0 && x < GW && z < GH && free[i] && clear(end, centre(i), BODY)) return i;
      }
      return -1;
    };
    a = open(a, from); b = open(b, goal); if (a < 0 || b < 0) return null;
    // A* over eight neighbours with a binary heap; corners are not cut.
    const cost = new Float32Array(GW * GH).fill(Infinity), came = new Int32Array(GW * GH).fill(-1), heap = [], bx = b % GW, bz = Math.floor(b / GW);
    const h = i => { const dx = Math.abs(i % GW - bx), dz = Math.abs(Math.floor(i / GW) - bz); return Math.max(dx, dz) + .4142 * Math.min(dx, dz); };
    const push = (i, f) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break;[heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (; ;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break;[heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top[1]; };
    cost[a] = 0; push(a, h(a)); let seen = 0, found = false;
    while (heap.length && seen++ < limit) {
      const i = pop(); if (i === b) { found = true; break; }
      const x = i % GW, z = Math.floor(i / GW);
      for (let dz = -1; dz <= 1; dz++)for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dz) continue; const u = x + dx, v = z + dz; if (u < 0 || v < 0 || u >= GW || v >= GH) continue;
        const j = v * GW + u; if (!free[j] || (dx && dz && (!free[z * GW + u] || !free[v * GW + x]))) continue;
        // A post or fence can stand between two free nodes. Validate each
        // improving edge before relying on it, including adjacent grid cells.
        const c = Math.fround(cost[i] + (dx && dz ? 1.4142 : 1));
        if (c < cost[j] && clear(centre(i), centre(j), BODY)) { cost[j] = c; came[j] = i; push(j, c + h(j)); }
      }
    }
    if (!found) return null;
    const raw = [goal]; for (let i = b; i >= 0; i = came[i]) raw.push(centre(i)); raw.push(from); raw.reverse();
    const path = [raw[0]]; let at = 0;
    while (at < raw.length - 1) { let next = raw.length - 1; while (next > at + 1 && !clear(raw[at], raw[next])) next--; path.push(raw[next]); at = next; }
    return path;
  }
  return { blocked, step, nearest, route, solid, clear };
}

/** Where to set someone down in a town: on the street nearest the forum, or failing a forum, the middle of the map. */
export function arrival(map, definitions = null, ground = walkGround(map, definitions)) {
  const forum = map.tiles.find(t => t.building && visualOf(t.building.type, definitions) === 'forum'), cx = forum ? forum.x + .5 : map.width / 2, cz = forum ? forum.y + .5 : map.height / 2;
  let best = null;
  for (const t of map.tiles) { if (!street(t) || t.terrain === 'water') continue; const d = Math.hypot(t.x + .5 - cx, t.y + .5 - cz); if (!best || d < best.d) best = { d, t }; }
  const plan = streetPlan(map), p = best ? plan.point(best.t.id) : [cx, cz], spot = ground.nearest(p[0], p[1]) ?? ground.nearest(cx, cz);
  if (!spot) return null;
  // Face the forum from the street, or along the street when standing in it.
  const heading = best?.d > .3 ? Math.atan2(cx - spot[0], cz - spot[1]) : 0;
  return { x: spot[0], z: spot[1], heading };
}

/** The finished work a walker stands before: the nearest within `reach` parcels (of those `accept` passes, if given), as a parcel id, or null. Streets and houses are not works. */
export function workBefore(world, definitions, x, z, reach = 1.6, accept = null) {
  const map = world?.map; if (!map || !(x >= 0 && z >= 0 && x < map.width && z < map.height)) return null;
  let best = null;
  for (let v = Math.max(0, Math.floor(z - reach - 1)); v <= Math.min(map.height - 1, Math.floor(z + reach + 1)); v++)for (let u = Math.max(0, Math.floor(x - reach - 1)); u <= Math.min(map.width - 1, Math.floor(x + reach + 1)); u++) {
    const t = map.tiles[v * map.width + u], b = t.building; if (!b || b.type === 'road' || (b.progress ?? 100) < 100) continue;
    const visual = visualOf(b.type, definitions); if (visual === 'housing' || visual === 'farm') continue;
    const large = definitions?.[b.type]?.footprint === 2, d = Math.hypot(t.x + (large ? 1 : .5) - x, t.y + (large ? 1 : .5) - z) - (large ? .5 : 0);
    if (d <= reach && (!best || d < best.d) && (!accept || accept(t.id))) best = { d, id: t.id };
  }
  return best ? best.id : null;
}

const article = name => /^[aeiou]/i.test(name) ? 'an' : 'a';
/**
 * A line on where one stands, for the header of the street view: the nearest finished work within a few paces,
 * else the kind of ground. `definitions` give the works their names.
 */
export function standingAt(world, definitions, x, z) {
  const map = world?.map; if (!map) return '';
  const tile = x >= 0 && z >= 0 && x < map.width && z < map.height ? map.tiles[Math.floor(z) * map.width + Math.floor(x)] : null; if (!tile) return '';
  const nameOf = t => definitions?.[t.building.type]?.name ?? t.building.type, inside = insideCircuit(map, tile);
  let best = null;
  for (let dz = -2; dz <= 2; dz++)for (let dx = -2; dx <= 2; dx++) {
    const t = map.tiles[(tile.y + dz) * map.width + tile.x + dx]; if (!t || t.x !== tile.x + dx || !t.building || t.building.type === 'road' || (t.building.progress ?? 100) < 100) continue;
    const visual = visualOf(t.building.type, definitions), d = Math.hypot(t.x + .5 - x, t.y + .5 - z) - (visual === 'housing' ? -.6 : visual === 'farm' ? -.2 : 0);
    if (d < 2.2 && (!best || d < best.d)) best = { d, t, visual };
  }
  const on = street(tile) ? (tile.terrain === 'water' ? 'On the bridge' : inside ? 'In the street' : 'On the road') : tile.terrain === 'field' ? 'In the fields' : tile.terrain === 'forest' ? 'In the wood' : tile.terrain === 'hill' ? 'On the hillside' : inside ? 'On open ground within the walls' : 'On open ground';
  if (!best) return inside ? on : `${on}, outside the town`;
  const name = String(nameOf(best.t)).toLowerCase(), near = best.visual === 'forum' && best.d < .8 ? 'In the forum' : best.visual === 'housing' ? `${on}, among the houses` : `${on}, by ${best.visual === 'forum' ? 'the forum' : `${article(name)} ${name}`}`;
  return near;
}
