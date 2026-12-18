// The line of the streets, for the renderers. The survey records a street as a run of square parcels, so a street
// that crosses the grid at an angle is stored as a staircase. Roman surveyors laid streets out straight with the
// groma, sighting from stake to stake, and a colony's streets met at right angles in its own orientation, which
// seldom matched the compass: the Ostia castrum lies some 28 degrees off the east-west line. This module recovers
// the straight streets from the staircases. It reads the map and changes nothing: parcels, ownership and every rule
// stay on the grid, and only where a street is drawn, and where people walk along it, follows the line.
// Imports nothing, like town-circuit.js.

/** How far, in parcels, a parcel's centre may lie from the straightened line of its street. */
export const STREET_TOLERANCE = .75;
const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const road = t => !!t && (t.road || t.building?.type === 'road');
const plans = new WeakMap();

/** The line through a run of points that lies closest to all of them (total least squares): [cx, cy, dx, dy]. */
function fit(points, a, b) {
  let cx = 0, cy = 0; const n = b - a + 1;
  for (let i = a; i <= b; i++) { cx += points[i][0]; cy += points[i][1]; }
  cx /= n; cy /= n;
  let xx = 0, xy = 0, yy = 0;
  for (let i = a; i <= b; i++) { const u = points[i][0] - cx, v = points[i][1] - cy; xx += u * u; xy += u * v; yy += v * v; }
  const angle = .5 * Math.atan2(2 * xy, xx - yy);
  return [cx, cy, Math.cos(angle), Math.sin(angle)];
}
const off = (line, p) => Math.abs((p[0] - line[0]) * line[3] - (p[1] - line[1]) * line[2]);
const onto = (line, p) => { const t = (p[0] - line[0]) * line[2] + (p[1] - line[1]) * line[3]; return [line[0] + line[2] * t, line[1] + line[3] * t]; };
/**
 * A staircase of parcel centres as the fewest straight stretches that pass within `tolerance` of every centre.
 * Unlike a chord between two centres, a fitted line is free to run between the steps, which is where the
 * surveyor's line lay. Corners are where neighbouring stretches cross.
 */
function simplify(points, tolerance) {
  if (points.length < 3) return points.slice();
  const runs = [], split = (a, b) => {
    const line = fit(points, a, b); let far = 0, at = a;
    for (let i = a; i <= b; i++) { const d = off(line, points[i]); if (d > far) { far = d; at = i; } }
    if (far <= tolerance || b - a < 2) return runs.push({ a, b, line });
    if (at === a || at === b) at = (a + b) >> 1;
    split(a, at); split(at, b);
  };
  split(0, points.length - 1);
  const out = [onto(runs[0].line, points[0])];
  for (let r = 1; r < runs.length; r++) {
    const [ax, ay, adx, ady] = runs[r - 1].line, [bx, by, bdx, bdy] = runs[r].line, shared = points[runs[r].a], cross = adx * bdy - ady * bdx;
    let corner = null;
    if (Math.abs(cross) > .12) { const t = ((bx - ax) * bdy - (by - ay) * bdx) / cross; corner = [ax + adx * t, ay + ady * t]; }
    if (!corner || Math.hypot(corner[0] - shared[0], corner[1] - shared[1]) > 1.1) { const p = onto(runs[r - 1].line, shared), q = onto(runs[r].line, shared); corner = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; }
    out.push(corner);
  }
  out.push(onto(runs.at(-1).line, points.at(-1)));
  return out;
}
/** The nearest point to p on segment ab, as [x, y, t]. */
function project(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
  return [a[0] + dx * t, a[1] + dy * t, t];
}

/**
 * The street plan of a map: { lines, point(id), heading(id), streets }.
 * `lines` are the straightened streets as polylines of [x, y] in parcel units; `point(id)` is where a street parcel's
 * traffic passes (its own centre for anything that is not a street); `heading(id)` is the unit direction of the
 * street at that parcel, or null. Cached per map until its streets change.
 */
export function streetPlan(map) {
  const { width: W, height: H, tiles } = map, n = W * H;
  let sig = 0; const is = new Uint8Array(n);
  for (let i = 0; i < n; i++) if (road(tiles[i])) { is[i] = 1; sig = Math.imul(sig ^ i, 16777619) + 1 | 0; }
  const cached = plans.get(map); if (cached?.sig === sig) return cached.plan;
  const links = i => { const x = i % W, y = (i - x) / W, out = []; for (const [dx, dy] of STEPS) { const u = x + dx, v = y + dy; if (u >= 0 && v >= 0 && u < W && v < H && is[v * W + u]) out.push(v * W + u); } return out; };
  const centre = i => [i % W + .5, Math.floor(i / W) + .5];
  const degree = new Uint8Array(n); for (let i = 0; i < n; i++) if (is[i]) degree[i] = links(i).length;
  // Runs of street between crossings, ends and corners of wide paving.
  const chains = [], walked = new Set(), edge = (a, b) => a < b ? a * n + b : b * n + a;
  const walk = (from, first) => {
    const chain = [from, first]; walked.add(edge(from, first));
    for (let prev = from, at = first; degree[at] === 2 && at !== from;) {
      const next = links(at).find(j => j !== prev); if (next === undefined || walked.has(edge(at, next))) break;
      walked.add(edge(at, next)); chain.push(next); prev = at; at = next;
    }
    chains.push(chain);
  };
  for (let i = 0; i < n; i++) if (is[i] && degree[i] !== 2) for (const j of links(i)) if (!walked.has(edge(i, j))) walk(i, j);
  for (let i = 0; i < n; i++) if (is[i] && degree[i] === 2) for (const j of links(i)) if (!walked.has(edge(i, j))) walk(i, j); // closed circuits
  // At a crossing the two runs that carry on most nearly straight are one street.
  const ends = new Map(), toward = (chain, end) => { const a = centre(chain[end ? chain.length - 1 : 0]), b = centre(chain[end ? Math.max(0, chain.length - 4) : Math.min(chain.length - 1, 3)]), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  chains.forEach((chain, c) => { for (const end of [0, 1]) { const at = chain[end ? chain.length - 1 : 0]; if (!ends.has(at)) ends.set(at, []); ends.get(at).push({ c, end, dir: toward(chain, end) }); } });
  const joined = new Map(), key = (c, end) => c * 2 + end;
  for (const list of ends.values()) {
    const pairs = [];
    for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) if (list[a].c !== list[b].c) pairs.push([list[a].dir[0] * list[b].dir[0] + list[a].dir[1] * list[b].dir[1], list[a], list[b]]);
    pairs.sort((p, q) => p[0] - q[0] || key(p[1].c, p[1].end) - key(q[1].c, q[1].end));
    for (const [dot, a, b] of pairs) if (dot < -.72 && !joined.has(key(a.c, a.end)) && !joined.has(key(b.c, b.end))) { joined.set(key(a.c, a.end), b); joined.set(key(b.c, b.end), a); }
  }
  const used = new Uint8Array(chains.length), streets = [];
  const follow = (c, end) => { // leave chain c by its far end from `end`
    const seq = [];
    for (let guard = 0; guard <= chains.length && !used[c]; guard++) {
      used[c] = 1; const chain = end ? chains[c].slice().reverse() : chains[c];
      seq.push(...(seq.length ? chain.slice(1) : chain));
      const next = joined.get(key(c, end ? 0 : 1)); if (!next) break;
      c = next.c; end = next.end;
    }
    return seq;
  };
  chains.forEach((_, c) => { for (const end of [0, 1]) if (!used[c] && !joined.has(key(c, end))) streets.push(follow(c, end)); });
  chains.forEach((_, c) => { if (!used[c]) streets.push(follow(c, 0)); });
  streets.sort((a, b) => b.length - a.length || a[0] - b[0]);
  // The longest streets are laid out first; shorter ones start from where they meet them.
  const at = new Float32Array(n * 2).fill(NaN), dir = new Float32Array(n * 2), lines = [];
  for (const seq of streets) {
    const pts = seq.map(i => Number.isNaN(at[i * 2]) ? centre(i) : [at[i * 2], at[i * 2 + 1]]);
    // Fixed where it meets a street already laid, free elsewhere.
    const fixed = seq.map(i => !Number.isNaN(at[i * 2])), line = [];
    let from = 0;
    for (let k = 1; k < seq.length; k++) if (fixed[k] || k === seq.length - 1) { const part = simplify(pts.slice(from, k + 1), STREET_TOLERANCE); if (fixed[from]) part[0] = pts[from]; if (fixed[k]) part[part.length - 1] = pts[k]; line.push(...(line.length ? part.slice(1) : part)); from = k; }
    if (!line.length) line.push(pts[0]);
    // A crossing in the middle of a straight stretch is not a corner.
    for (let k = line.length - 2; k > 0; k--) { const [p, q, r] = [line[k - 1], line[k], line[k + 1]]; if (Math.abs((q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0])) < 1e-6 && (q[0] - p[0]) * (r[0] - q[0]) + (q[1] - p[1]) * (r[1] - q[1]) > 0) line.splice(k, 1); }
    lines.push(line);
    let segment = 0;
    seq.forEach((i, k) => {
      let best = null, bestD = Infinity, bestS = segment;
      for (let s = segment; s < Math.min(line.length - 1, segment + 3); s++) { const q = project(pts[k], line[s], line[s + 1]), d = Math.hypot(q[0] - pts[k][0], q[1] - pts[k][1]); if (d < bestD - 1e-9) { best = q; bestD = d; bestS = s; } }
      if (!best) best = [pts[k][0], pts[k][1]];
      segment = bestS;
      // A crossing pinned from two sides can pull a line off its parcels: no parcel's traffic leaves it by more than the tolerance.
      const c = centre(i), away = Math.hypot(best[0] - c[0], best[1] - c[1]);
      if (away > STREET_TOLERANCE + .05) best = [c[0] + (best[0] - c[0]) * STREET_TOLERANCE / away, c[1] + (best[1] - c[1]) * STREET_TOLERANCE / away];
      if (!fixed[k]) { at[i * 2] = best[0]; at[i * 2 + 1] = best[1]; }
      if (line.length > 1 && !(dir[i * 2] || dir[i * 2 + 1])) { const a = line[bestS], b = line[bestS + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; dir[i * 2] = (b[0] - a[0]) / l; dir[i * 2 + 1] = (b[1] - a[1]) / l; }
    });
  }
  for (let i = 0; i < n; i++) if (is[i] && Number.isNaN(at[i * 2])) { const c = centre(i); at[i * 2] = c[0]; at[i * 2 + 1] = c[1]; }
  const plan = {
    lines, streets,
    isStreet: id => !!is[id],
    point: id => is[id] ? [at[id * 2], at[id * 2 + 1]] : centre(id),
    heading: id => is[id] && (dir[id * 2] || dir[id * 2 + 1]) ? [dir[id * 2], dir[id * 2 + 1]] : null
  };
  plans.set(map, { sig, plan });
  return plan;
}

const wrap = a => { const q = Math.PI / 2; a = ((a % q) + q) % q; return a > q / 2 ? a - q : a; };
/**
 * How a building on a parcel stands to its street: { turn, shift }. `turn` is the angle (radians about the vertical,
 * counter-clockwise seen from above with +x east and +y south being a clockwise turn of the plan) by which a building
 * drawn square to the grid must be turned to stand square to the street; `shift` moves it back from a street whose
 * straightened line passes closer than the grid allowed. Both are zero for a building on a street that follows the grid.
 */
export function frontage(map, tile, plan = streetPlan(map)) {
  const { width: W, height: H } = map, none = { turn: 0, shift: [0, 0] };
  const near = [];
  for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const x = tile.x + dx, y = tile.y + dy; if (x < 0 || y < 0 || x >= W || y >= H) continue;
    const id = y * W + x, h = plan.heading(id); if (h) near.push({ id, h, side: Math.abs(dx) + Math.abs(dy) === 1 });
  }
  if (!near.length) return none;
  const first = near.find(x => x.side) ?? near[0], angle = wrap(Math.atan2(first.h[1], first.h[0]));
  // A street a few degrees off the grid is within what a surveyor's stakes allowed: buildings keep to the grid.
  if (Math.abs(angle) < .1) return none;
  // Keep the building clear of every straightened street beside it.
  const c = [tile.x + .5, tile.y + .5], shift = [0, 0];
  for (const { id, h } of near) {
    const p = plan.point(id), nx = -h[1], ny = h[0], d = (c[0] + shift[0] - p[0]) * nx + (c[1] + shift[1] - p[1]) * ny, along = Math.abs((c[0] - p[0]) * h[0] + (c[1] - p[1]) * h[1]);
    if (along < 1.2 && Math.abs(d) < FRONT) { const push = (FRONT - Math.abs(d)) * (d < 0 ? -1 : 1); shift[0] += nx * push; shift[1] += ny * push; }
  }
  const reach = Math.hypot(shift[0], shift[1]); if (reach > .32) { shift[0] *= .32 / reach; shift[1] *= .32 / reach; }
  return { turn: -angle, shift };
}
/** The least distance a building's centre keeps from the line of a street. */
const FRONT = .8;
