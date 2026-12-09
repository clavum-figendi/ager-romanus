// The town circuit, shared by the rules (burials outside the walls) and the renderers (the walls). Imports nothing.
// The town circuit. The walls close round the built town (its houses, civic buildings, the streets between them and
// the yards they enclose) and never round fields, estates or rural works; they reach out to a landing that lies close
// by, so the quays sit inside a gate; a shore needs no wall. Settlements that grow beyond the circuit are suburbs.
const CORE = new Set(['housing', 'forum', 'temple', 'market', 'well', 'granary', 'smithy']);
const DOCKS = new Set(['landing', 'harbor', 'shipyard']);
const RURAL = new Set(['farm', 'pasture', 'quarry', 'forester', 'mine', 'necropolis', 'claypit', 'saltworks']);
const STEPS4 = [[0, -1], [-1, 0], [1, 0], [0, 1]], STEPS8 = [...STEPS4, [-1, -1], [1, -1], [-1, 1], [1, 1]];
const BOX2 = [-2, -1, 0, 1, 2].flatMap(dy => [-2, -1, 0, 1, 2].map(dx => [dx, dy])).filter(([dx, dy]) => dx || dy);
const built = t => t.building?.progress === 100;
const open = t => t.terrain !== 'water' && t.terrain !== 'field' && t.ground !== 'marsh' && t.estateId === undefined && !(t.building && RURAL.has(t.building.type));
const kind = t => built(t) && CORE.has(t.building.type) ? 1 : built(t) && DOCKS.has(t.building.type) ? 2 : open(t) ? 3 : 0;
const masks = new WeakMap();
/** The parcels inside the town circuit, as a byte per parcel (empty when the town has no forum or too few works). */
export function townMask(map) {
  const { width: W, height: H, tiles } = map, kinds = new Uint8Array(W * H);
  let sig = 0;
  for (let i = 0; i < W * H; i++) { kinds[i] = kind(tiles[i]); sig = Math.imul(sig ^ kinds[i], 16777619) + i | 0; }
  const cached = masks.get(map); if (cached?.sig === sig) return cached.mask;
  const mask = new Uint8Array(W * H), near = (i, steps, f) => { const x = i % W, y = (i - x) / W; for (const [dx, dy] of steps) { const u = x + dx, v = y + dy; if (u >= 0 && v >= 0 && u < W && v < H) f(v * W + u); } };
  const forum = tiles.findIndex(t => built(t) && t.building.type === 'forum');
  if (forum >= 0 && kinds.filter(k => k === 1).length >= 3) {
    // The built core and the open parcels round it, kept to the piece that holds the forum.
    const grown = new Uint8Array(W * H);
    kinds.forEach((k, i) => { if (k === 1) { grown[i] = 1; near(i, STEPS8, j => { if (kinds[j] >= 2) grown[j] = 1; }); } });
    const stack = [forum]; mask[forum] = 1;
    while (stack.length) near(stack.pop(), STEPS8, j => { if (grown[j] && !mask[j]) { mask[j] = 1; stack.push(j); } });
    // Notches between blocks up to four parcels wide are closed, so the circuit runs straight past them.
    const wide = Uint8Array.from(mask);
    mask.forEach((m, i) => { if (m) near(i, BOX2, j => { if (kinds[j] >= 2) wide[j] = 1; }); });
    wide.forEach((m, i) => { if (m && !mask[i]) { let shut = true; near(i, BOX2, j => { if (!wide[j] && tiles[j].terrain !== 'water') shut = false; }); if (shut) mask[i] = 1; } });
    // A landing within six parcels is joined to the town by a walled lane three parcels wide.
    kinds.forEach((k, i) => {
      if (k !== 2 || mask[i]) return;
      const from = new Map([[i, -1]]), queue = [[i, 0]];
      for (let q = 0; q < queue.length; q++) {
        const [at, d] = queue[q];
        if (mask[at]) { for (let p = from.get(at); p >= 0; p = from.get(p)) { mask[p] = 1; near(p, STEPS4, j => { if (kinds[j] >= 2) mask[j] = 1; }); } break; }
        if (d < 6) near(at, STEPS4, j => { if (!from.has(j) && (mask[j] || kinds[j] >= 2)) { from.set(j, at); queue.push([j, d + 1]); } });
      }
    });
    // Yards and gardens the town encloses are inside it.
    const outside = new Uint8Array(W * H), edge = [];
    for (let i = 0; i < W * H; i++) { const x = i % W, y = (i - x) / W; if (!mask[i] && (x === 0 || y === 0 || x === W - 1 || y === H - 1)) { outside[i] = 1; edge.push(i); } }
    while (edge.length) near(edge.pop(), STEPS4, j => { if (!mask[j] && !outside[j]) { outside[j] = 1; edge.push(j); } });
    for (let i = 0; i < W * H; i++) if (!outside[i]) mask[i] = 1;
  }
  masks.set(map, { sig, mask });
  return mask;
}
/** True when a parcel lies inside the circuit or within `margin` parcels of it. */
export function insideCircuit(map, t, margin = 0) {
  const mask = townMask(map);
  for (let y = Math.max(0, t.y - margin); y <= Math.min(map.height - 1, t.y + margin); y++) for (let x = Math.max(0, t.x - margin); x <= Math.min(map.width - 1, t.x + margin); x++) if (mask[y * map.width + x]) return true;
  return false;
}

// The line of the walls, for the renderers: the edge of the circuit traced into runs of wall and simplified to a
// polygonal trace, as the colonists laid their circuits along the brow of the ground. A shore needs no wall, so a run
// ends where the circuit meets water. Points are in parcel units; the inside lies to the right of travel.

const TOLERANCE = .7;
function simplify(points) {
  if (points.length < 3) return points;
  const [ax, ay] = points[0], [bx, by] = points.at(-1), dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
  let far = 0, at = 0;
  for (let i = 1; i < points.length - 1; i++) { const d = Math.abs(dx * (points[i][1] - ay) - dy * (points[i][0] - ax)) / len; if (d > far) { far = d; at = i; } }
  return far <= TOLERANCE ? [points[0], points.at(-1)] : [...simplify(points.slice(0, at + 1)).slice(0, -1), ...simplify(points.slice(at))];
}
/** Wall runs as { points, closed }. */
export function townWalls(map) {
  const { width: W, height: H, tiles } = map, mask = townMask(map), out = new Map(), into = new Map(), key = (x, y) => y * (W + 1) + x;
  const edge = (x0, y0, x1, y1) => { const k = key(x0, y0); if (!out.has(k)) out.set(k, []); out.get(k).push([x1, y1]); into.set(key(x1, y1), (into.get(key(x1, y1)) ?? 0) + 1); };
  const wall = (x, y) => !(x >= 0 && y >= 0 && x < W && y < H) ? false : !mask[y * W + x] && tiles[y * W + x].terrain !== 'water';
  for (let i = 0; i < W * H; i++) {
    if (!mask[i]) continue;
    const x = i % W, y = (i - x) / W;
    if (wall(x, y - 1)) edge(x, y, x + 1, y);
    if (wall(x + 1, y)) edge(x + 1, y, x + 1, y + 1);
    if (wall(x, y + 1)) edge(x + 1, y + 1, x, y + 1);
    if (wall(x - 1, y)) edge(x, y + 1, x, y);
  }
  // At a corner where two runs touch, turn right (towards the inside) so each run keeps to its own piece of town.
  const step = ([x, y], from) => {
    const ends = out.get(key(x, y)); if (!ends?.length) return null;
    let pick = 0;
    if (ends.length > 1 && from) { const [dx, dy] = [x - from[0], y - from[1]]; pick = Math.max(0, ends.findIndex(([u, v]) => u - x === -dy && v - y === dx)); }
    const [next] = ends.splice(pick, 1); into.set(key(...next), into.get(key(...next)) - 1);
    return next;
  };
  const trace = start => { const points = [start]; for (let p = step(start, null); p; p = step(p, points.at(-2))) points.push(p); return points; };
  const runs = [];
  for (const [k, ends] of out) while (ends.length && !into.get(k)) runs.push({ points: simplify(trace([k % (W + 1), Math.floor(k / (W + 1))])), closed: false });
  for (const [k, ends] of out) while (ends.length) {
    const loop = trace([k % (W + 1), Math.floor(k / (W + 1))]), [x0, y0] = loop[0];
    let far = 0; loop.forEach(([x, y], i) => { if (Math.hypot(x - x0, y - y0) > Math.hypot(loop[far][0] - x0, loop[far][1] - y0)) far = i; });
    runs.push({ points: [...simplify(loop.slice(0, far + 1)).slice(0, -1), ...simplify(loop.slice(far)).slice(0, -1)], closed: true });
  }
  return runs;
}
/**
 * The circuit as pieces to draw: lengths of wall about half a parcel long (from a to b), and towers at its corners and
 * ends, every three parcels along it and either side of a gate, which stands wherever a street passes through.
 */
export function wallPieces(map) {
  const { width: W, height: H, tiles } = map, pieces = [], tile = (x, y) => x >= 0 && y >= 0 && x < W && y < H ? tiles[Math.floor(y) * W + Math.floor(x)] : null;
  const wet = (x, y) => (tile(x, y)?.terrain ?? 'water') === 'water', tower = (x, y) => { if (!wet(x, y)) pieces.push({ kind: 'tower', x, y }); };
  for (const { points, closed } of townWalls(map)) {
    for (let i = 0; i < points.length - (closed ? 0 : 1); i++) {
      const [x0, y0] = points[i], [x1, y1] = points[(i + 1) % points.length], dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy), n = Math.max(1, Math.ceil(len / .5)), nx = -dy / len * .35, ny = dx / len * .35;
      tower(x0, y0);
      let gate = false;
      for (let k = 0; k < n; k++) {
        const x = x0 + dx * (k + .5) / n, y = y0 + dy * (k + .5) / n;
        if (wet(x, y)) continue;
        if (tile(x + nx, y + ny)?.road && tile(x - nx, y - ny)?.road) { if (!gate) { tower(x - dx / len * .42, y - dy / len * .42); tower(x + dx / len * .42, y + dy / len * .42); } gate = true; continue; }
        gate = false;
        pieces.push({ kind: 'wall', x, y, a: [x0 + dx * k / n, y0 + dy * k / n], b: [x0 + dx * (k + 1) / n, y0 + dy * (k + 1) / n] });
        if (k % 6 === 5) tower(x, y);
      }
    }
    if (!closed) tower(...points.at(-1));
  }
  return pieces;
}
