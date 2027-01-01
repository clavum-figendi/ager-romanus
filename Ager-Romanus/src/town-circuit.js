import {forumFront} from './civic-place.js';
import {SURVEYED_GREEK_TEMPLES} from './surveyed-temples.js';
// The town circuit, shared by the rules (burials outside the walls) and the renderers (the walls).
// Combat reads the original coarse pieces. The walking camera and the
// renderers share the fitted ones and the same gateway clearances.
import { defencesOf, hasCircuit, GATE_HALF } from './fortifications.js';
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
const isStreet = t => t.road || t.building?.type === 'road';
const surveys = new WeakMap();
/** What is known of a town's circuit as its works and streets stand now: the mask, and what has been made of it since. */
function survey(map) {
  const { width: W, height: H, tiles } = map, kinds = new Uint8Array(W * H);
  let sig = 0;
  for (let i = 0; i < W * H; i++) { const t = tiles[i]; kinds[i] = kind(t); sig = Math.imul(sig ^ kinds[i] ^ (isStreet(t) ? 8 : 0) ^ (t.terrain === 'water' ? 16 : 0), 16777619) + i | 0; }
  let known = surveys.get(map); if (known?.sig !== sig) surveys.set(map, known = { sig, mask: maskOf(map, kinds), made: new Map() });
  return known;
}
/** One answer for each question about the circuit until the town changes. Callers share it and leave it as it is. */
function once(map, key, make) { const { made, mask } = survey(map); if (!made.has(key)) made.set(key, make(mask)); return made.get(key); }
/** The parcels inside the town circuit, as a byte per parcel (empty when the town has no forum or too few works). */
export const townMask = map => survey(map).mask;
function maskOf(map, kinds) {
  const { width: W, height: H, tiles } = map;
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
  return mask;
}
/** True when a parcel lies inside the circuit or within `margin` parcels of it. */
export function insideCircuit(map, t, margin = 0) {
  const mask = townMask(map);
  for (let y = Math.max(0, t.y - margin); y <= Math.min(map.height - 1, t.y + margin); y++) for (let x = Math.max(0, t.x - margin); x <= Math.min(map.width - 1, t.x + margin); x++) if (mask[y * map.width + x]) return true;
  return false;
}

// The line of the walls, for the renderers. A colony's circuit was laid out in long straight stretches: a rectangle
// where the ground allowed (the Ostia castrum, 194 by 126 metres), a polygon of straight faces along the brow of a
// hill elsewhere (Cosa, Alba Fucens). It enclosed more than the houses: open ground inside the walls was normal.
// So the edge of the built town is first closed over its notches, then traced, and each stretch is replaced by the
// straight line that lies closest to it, moved outward until nothing of the town is left outside. A shore needs no
// wall, so a run ends where the circuit meets water. Points are in parcel units; the inside lies to the right of travel.
import {frontage, streetPlan} from './town-streets.js';

const TOLERANCE = 1.3, STAND_OFF = .14;
/** The stored circuit used by combat and automatic siting must replay
 * unchanged. The drawn circuit measures the ground within the ring. */
export const enceinte = map => once(map, 'ground', mask => enclosed(map, mask));
const drawnGround = (map, place) => once(map, `drawn ${place}`, mask => enclosed(map, mask, true, place));
function enclosed(map, mask, fitted=false, place) {
  const { width: W, height: H, tiles } = map, R = 2;
  const dry = i => tiles[i].terrain !== 'water';
  const grown = new Uint8Array(W * H), out = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let any = 0;
    for (let v = Math.max(0, y - R); v <= Math.min(H - 1, y + R) && !any; v++) for (let u = Math.max(0, x - R); u <= Math.min(W - 1, x + R); u++) if (mask[v * W + u]) { any = 1; break; }
    grown[y * W + x] = any;
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (mask[i]) { out[i] = 1; continue; }
    if (!dry(i)) continue;
    let all = 1;
    for (let v = y - R; v <= y + R && all; v++) for (let u = x - R; u <= x + R; u++) if (u < 0 || v < 0 || u >= W || v >= H || !grown[v * W + u]) { all = 0; break; }
    out[i] = all;
  }
  // A planned town has a street running round inside its walls. Where the streets close a ring about the forum,
  // the ground inside the ring is the town, built on or not: the wall stands outside that street, as it did.
  const street = i => isStreet(tiles[i]), forum = tiles.findIndex(t => t.building?.progress === 100 && t.building.type === 'forum');
  if (forum >= 0 && mask[forum]) {
    const outside = new Uint8Array(W * H), queue = [], enter = i => { if (!outside[i] && !street(i)) { outside[i] = 1; queue.push(i); } };
    for (let x = 0; x < W; x++) { enter(x); enter((H - 1) * W + x); } for (let y = 0; y < H; y++) { enter(y * W); enter(y * W + W - 1); }
    for (let q = 0; q < queue.length; q++) { const i = queue[q], x = i % W; if (x) enter(i - 1); if (x < W - 1) enter(i + 1); if (i >= W) enter(i - W); if (i + W < W * H) enter(i + W); }
    if (!outside[forum]) {
      const ring = new Uint8Array(W * H), stack = [forum]; ring[forum] = 1; let size = 0;
      while (stack.length) { const i = stack.pop(), x = i % W, y = (i - x) / W; size++; for (let v = y - 1; v <= y + 1; v++) for (let u = x - 1; u <= x + 1; u++) { const j = v * W + u; if (u >= 0 && v >= 0 && u < W && v < H && !ring[j] && !outside[j] && dry(j)) { ring[j] = 1; stack.push(j); } } }
      // Outgoing highways count towards neither the size nor the area
      // of the drawn ring. Otherwise Cosa loses its walls in 197 solely
      // because its country roads are longer than they were in 218.
      const spur = i => {
        const x=i%W, y=(i-x)/W;
        return street(i) && !STEPS8.some(([u,v]) => x+u>=0 && x+u<W && y+v>=0 && y+v<H &&
          ring[i+u+v*W] && !street(i+u+v*W));
      };
      let built = 0;
      for (let i = 0; i < W * H; i++) {
        built += mask[i];
        if(fitted && ring[i] && spur(i)){ ring[i]=0; size--; }
      }
      // The two largest surveyed grids are 25 by 21 and 25 by 17.
      const min = fitted && place==='placentia' ? 25*21 : fitted && place==='narbo' ? 25*17 : 400;
      if (size <= Math.max(built * 6, min) && size >= 16) {
        // A ring that holds most of the town is then the whole circuit. Houses joined to the town from outside it (a landing,
        // a suburb along a road) stay outside the walls, as suburbs did, in place of dragging a spur of wall out to them.
        let held = 0; for (let i = 0; i < W * H; i++) held += mask[i] & ring[i];
        if (held * 5 >= built * 3) out.fill(0);
        for (let i=0;i<W*H;i++) if(ring[i] && (fitted || !spur(i))) out[i]=1;
      }
    }
  }
  return out;
}
function fit(points, a, b) {
  let cx = 0, cy = 0; const n = b - a + 1;
  for (let i = a; i <= b; i++) { cx += points[i][0]; cy += points[i][1]; }
  cx /= n; cy /= n;
  let xx = 0, xy = 0, yy = 0;
  for (let i = a; i <= b; i++) { const u = points[i][0] - cx, v = points[i][1] - cy; xx += u * u; xy += u * v; yy += v * v; }
  const angle = .5 * Math.atan2(2 * xy, xx - yy); let dx = Math.cos(angle), dy = Math.sin(angle);
  if (dx * (points[b][0] - points[a][0]) + dy * (points[b][1] - points[a][1]) < 0) { dx = -dx; dy = -dy; }
  return { cx, cy, dx, dy };
}
const across = (l, p) => (p[0] - l.cx) * l.dy - (p[1] - l.cy) * l.dx; // positive towards the outside
const along = (l, p) => { const t = (p[0] - l.cx) * l.dx + (p[1] - l.cy) * l.dy; return [l.cx + l.dx * t, l.cy + l.dy * t]; };
/** A traced edge as straight faces: each the closest line to its stretch, stood off so the whole stretch lies inside it. */
function faces(points) {
  const runs = [], split = (a, b) => {
    const line = fit(points, a, b); let far = 0, at = a;
    for (let i = a; i <= b; i++) { const d = Math.abs(across(line, points[i])); if (d > far) { far = d; at = i; } }
    if (far <= TOLERANCE || b - a < 2) return runs.push({ a, b, line });
    if (at === a || at === b) at = (a + b) >> 1;
    split(a, at); split(at, b);
  };
  split(0, points.length - 1);
  for (const r of runs) { let out = 0; for (let i = r.a; i <= r.b; i++) out = Math.max(out, across(r.line, points[i])); r.line.cx += r.line.dy * (out + STAND_OFF); r.line.cy -= r.line.dx * (out + STAND_OFF); }
  return runs;
}
function meet(p, q, shared) {
  const cross = p.dx * q.dy - p.dy * q.dx;
  if (Math.abs(cross) > .3) { const t = ((q.cx - p.cx) * q.dy - (q.cy - p.cy) * q.dx) / cross, c = [p.cx + p.dx * t, p.cy + p.dy * t]; if (Math.hypot(c[0] - shared[0], c[1] - shared[1]) < 3) return [c]; }
  // Nearly parallel faces at different stand-offs are joined by a short return.
  return [along(p, shared), along(q, shared)];
}
/** Drops doubled points and spikes where the trace runs out and straight back. */
function tidy(points, closed) {
  let out = points.slice();
  for (let pass = 0; pass < 6; pass++) {
    const n = out.length, keep = [];
    for (let i = 0; i < n; i++) {
      const p = out[i], a = out[(i + n - 1) % n], b = out[(i + 1) % n], ends = !closed && (i === 0 || i === n - 1);
      if (keep.length && Math.hypot(p[0] - keep.at(-1)[0], p[1] - keep.at(-1)[1]) < .45 && !(ends && i === n - 1)) continue;
      if (!ends) { const ux = p[0] - a[0], uy = p[1] - a[1], vx = b[0] - p[0], vy = b[1] - p[1], l = Math.hypot(ux, uy) * Math.hypot(vx, vy); if (l > 1e-9 && (ux * vx + uy * vy) / l < -.6) continue; }
      keep.push(p);
    }
    if (closed && keep.length > 2 && Math.hypot(keep[0][0] - keep.at(-1)[0], keep[0][1] - keep.at(-1)[1]) < .45) keep.pop();
    if (keep.length === out.length) break; out = keep;
  }
  return out;
}
function straighten(points, closed) { return tidy(straightened(points, closed), closed); }
function straightened(points, closed) {
  if (points.length < 3) return points;
  if (!closed) { const runs = faces(points), out = [along(runs[0].line, points[0])]; for (let r = 1; r < runs.length; r++) out.push(...meet(runs[r - 1].line, runs[r].line, points[runs[r].a])); out.push(along(runs.at(-1).line, points.at(-1))); return out; }
  // A closed circuit is opened at its two most distant points, so no face is cut short at an arbitrary start.
  let a = 0, b = 0, far = -1;
  for (let i = 0; i < points.length; i += Math.max(1, points.length >> 6)) for (let j = i + 1; j < points.length; j++) { const d = Math.hypot(points[i][0] - points[j][0], points[i][1] - points[j][1]); if (d > far) { far = d; a = i; b = j; } }
  const one = points.slice(a, b + 1), two = [...points.slice(b), ...points.slice(0, a + 1)], runs = [...faces(one).map(r => ({ ...r, at: one[r.a] })), ...faces(two).map(r => ({ ...r, at: two[r.a] }))], out = [];
  runs.forEach((r, i) => out.push(...meet(runs[(i + runs.length - 1) % runs.length].line, r.line, r.at)));
  return out;
}
// Approximate ridgelines, not excavated wall coordinates. Keep the town
// road ring inside the curtain and take in the spurs overlooking it.
function hillCircuit(map,place,points,fitted) {
  if(!['cosa','alba-fucens','tarracina'].includes(place)||points.length<3)return points;
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  if(x1-x0<6||y1-y0<6)return points;
  const rim=points.slice();
  // The occupation of Colle S. Pietro changes, the spur does not. Keep
  // that part of the surveyed hill inside Alba's drawn circuit even
  // before Apollo's sanctuary. Leave the old battle outline untouched.
  const alba=fitted && place==='alba-fucens' && map.width===96 &&
    map.tiles[46*96+46]?.building?.type==='forum' && x0<40 && x1>46 && y0<46 && y1>50;
  if(alba)rim.push([35.5,55.5]);
  for(const side of [-1,1])for(const axis of [0,1]){
    const left=axis?y0:x0,right=axis?y1:x1;
    const edge=axis?(side<0?x0:x1):(side<0?y0:y1);
    let top=null,best=-Infinity;
    for(const t of map.tiles){
      const u=(axis?t.y:t.x)+.5,v=(axis?t.x:t.y)+.5,d=(v-edge)*side;
      if(d<.4||d>(place==='cosa'?3:4)||u<left+1||u>right-1||t.terrain==='water'||t.building||t.road)continue;
      // Leave room for the jambs where the western road crosses the slope.
      if((alba && axis && side<0 || place==='tarracina') && STEPS8.some(([dx,dy])=>map.tiles[t.id+dy*map.width+dx]?.road))continue;
      const score=(t.elevation??0)+(t.terrain==='hill'?6:0)+d-Math.abs(u-(left+right)/2)*.2;
      if(score>best){best=score;top=[t.x+.5,t.y+.5];}
    }
    if(top)rim.push(top);
  }
  rim.sort(([x,y],[u,v])=>x-u||y-v);
  const arc=list=>{
    const hull=[];
    for(const p of list){
      while(hull.length>=2){
        const a=hull.at(-2),b=hull.at(-1);
        if((b[0]-a[0])*(p[1]-a[1])>(b[1]-a[1])*(p[0]-a[0]))break;
        hull.pop();
      }
      hull.push(p);
    }
    return hull.slice(0,-1);
  };
  return [...arc(rim),...arc(rim.reverse())];
}
// Roman Carthage had no walls before 425 CE, so neither Junonia nor Caesar's colony is given any. At Turris and at Equestris no wall of the colony is known, and Muranum was a village.
/** The first and last parcels [x0, y0, x1, y1] of the town with its walls, or null before there is a town. */
export function townExtent(map, place) {
  const W = map.width, mask = townMask(map), out = [Infinity, Infinity, -Infinity, -Infinity], reach = (x, y, u = x, v = y) => { out[0] = Math.min(out[0], x); out[1] = Math.min(out[1], y); out[2] = Math.max(out[2], u); out[3] = Math.max(out[3], v); };
  mask.forEach((within, i) => { if (within) reach(i % W, Math.floor(i / W)); }); if (out[2] < 0) return null;
  // The corners of a wall lie on the lines between parcels: the last parcel inside is the one before the line.
  for (const { points } of townWalls(map, place)) for (const [x, y] of points) reach(Math.floor(x), Math.floor(y), Math.ceil(x) - 1, Math.ceil(y) - 1);
  return out;
}
/** Wall runs as { points, closed }: none where the town had no walls. */
export const townWalls = (map, place, fitted = true) => !hasCircuit(place) ? [] : once(map, `walls ${place} ${fitted}`, () => traced(map, place, fitted));
/** The ground out to the line of the walls, one byte a parcel: they run straight past the notches of the town and out along a brow. Render-only. */
export const withinWalls = (map, place) => once(map, `within ${place}`, () => {
  const { width: W, height: H } = map, held = Uint8Array.from(drawnGround(map, place));
  for (const { points } of townWalls(map, place)) for (let y = 0; y < H; y++) {
    const v = y + .5, cuts = points.flatMap(([a, b], i) => { const [c, d] = points[(i + 1) % points.length]; return b > v === d > v ? [] : a + (v - b) * (c - a) / (d - b); }).sort((a, b) => a - b);
    for (let i = 1; i < cuts.length; i += 2) held.fill(1, y * W + Math.max(0, Math.ceil(cuts[i - 1] - .5)), y * W + Math.min(W, Math.ceil(cuts[i] - .5)));
  }
  return held;
});
function traced(map, place, fitted) {
  const { width: W, height: H, tiles } = map, mask = fitted ? drawnGround(map, place) : enceinte(map), out = new Map(), into = new Map(), key = (x, y) => y * (W + 1) + x;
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
  for (const [k, ends] of out) while (ends.length && !into.get(k)) runs.push({ points: straighten(trace([k % (W + 1), Math.floor(k / (W + 1))]), false), closed: false });
  for (const [k, ends] of out) while (ends.length) { const loop = trace([k % (W + 1), Math.floor(k / (W + 1))]); runs.push({ points: hillCircuit(map,place,straighten(loop.slice(0, -1), true),fitted), closed: true }); }
  // A scrap of wall a parcel or two long is no circuit.
  return runs.filter(r => r.points.length > 1 && (r.closed || r.points.reduce((n, p, i) => i ? n + Math.hypot(p[0] - r.points[i - 1][0], p[1] - r.points[i - 1][1]) : 0, 0) > 2.5));
}
/** Where the straightened streets cross a face of the wall, as distances along it. */
function crossings(a, b, lines) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), out = [];
  for (const line of lines) for (let i = 1; i < line.length; i++) {
    const p = line[i - 1], q = line[i], ex = q[0] - p[0], ey = q[1] - p[1], cross = dx * ey - dy * ex; if (Math.abs(cross) < 1e-9) continue;
    const t = ((p[0] - a[0]) * ey - (p[1] - a[1]) * ex) / cross, u = ((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / cross;
    // A street that only touches the wall along its length is not a gate: it must pass through at an angle.
    if (t > 0 && t < 1 && u >= -.02 && u <= 1.02 && Math.abs(cross) / (len * Math.hypot(ex, ey)) > .35) out.push(t * len);
  }
  out.sort((m, n) => m - n);
  return out.filter((d, i) => !i || d - out[i - 1] > 1.6);
}
/**
 * The circuit as pieces to draw: lengths of wall about half a parcel long (from a to b); a gate wherever a street
 * passes through; and towers. Towers were few on the walls of the middle Republic: they stand at the salient corners
 * and at long intervals on a straight face, not every few paces (Cosa has eighteen on a mile of wall, most of them
 * on its two exposed sides). `towers: false` leaves them out, for a circuit known to have had none.
 * Every piece carries `turn`, the bearing of its face, so that gates and towers stand square to the wall.
 */
export const wallPieces = (map, { towers = true, place, spacing = 9, fitted = false, visible = true } = {}) =>
  visible ? once(map, `pieces ${towers} ${place} ${spacing} ${fitted}`, () => pieced(map, towers, place, spacing, fitted)) : [];

// A replay numbers the crossings of the half-parcel grid. Keep these IDs
// in perimeter order when a rounded hill or longer road shifts a door. A
// nearest-neighbour match can cross the approaches (Placentia, Aquileia).
// When several old posts represent one doorway, any breach opens that door.
export function gateAssignments(map, policy) {
  const gates = pieces => pieces.filter(p => p.kind === 'gate');
  const doors = gates(wallPieces(map, policy)), posts = gates(wallPieces(map, {towers:false, place:policy.place}));
  const result = new Map(doors.map(p => [p, []]));
  if (!doors.length || !posts.length) return result;
  const before = townWalls(map,policy.place,false), after = townWalls(map,policy.place,true);
  const cost = (a,b) => (a.x-b.x)**2 + (a.y-b.y)**2;

  if (before.length === 1 && after.length === 1 && posts.length >= doors.length) {
    // Partition consecutive posts among doors by least squared displacement.
    // Closed rings have no common first post, so try each possible seam.
    const n = posts.length, m = doors.length;
    let best = Infinity, groups;
    for (let start = 0; start < (before[0].closed || after[0].closed ? n : 1); start++) {
      const previous = [], scores = new Float64Array(m+1).fill(Infinity);
      scores[0] = 0;
      for (let i=0; i<n; i++) {
        const p = posts[(start+i)%n], row = new Uint8Array(m+1);
        for (let j=Math.min(i+1,m); j>0; j--) {
          row[j] = scores[j-1] <= scores[j] ? 1 : 0;
          scores[j] = scores[j-row[j]] + cost(p,doors[j-1]);
        }
        scores[0] = Infinity;
        previous.push(row);
      }
      if (scores[m] >= best) continue;
      best = scores[m];
      groups = doors.map(()=>[]);
      for (let i=n-1,j=m; i>=0; i--) {
        groups[j-1].unshift((start+i)%n);
        j -= previous[i][j];
      }
    }
    return new Map(doors.map((p,i)=>[p,groups[i]]));
  }
  // Separate waterfront stretches have no single perimeter order. Give
  // unmatched doors their closest spare post, never duplicating a breach.
  const nearest = (p,list) => list.reduce((a,b) => cost(p,a) <= cost(p,b) ? a : b);
  posts.forEach((p,i) => result.get(nearest(p,doors)).push(i));
  for (const [door, ids] of result) if (!ids.length) {
    const spare = [...result.values()].filter(group=>group.length>1).flat();
    if (!spare.length) break;
    const id = posts.indexOf(nearest(door,spare.map(i=>posts[i])));
    const group = [...result.values()].find(row=>row.includes(id));
    group.splice(group.indexOf(id),1);
    ids.push(id);
  }
  return result;
}

// The stored street can meet a wall anywhere along a half-parcel block.
// Cut to the actual jambs so no block extends into a passage or falls
// short of its pier. Preserve the original cell sampling for combat.
function wallSpans(len, gates, fitted) {
  const spans = [];
  const add = (a, b) => {
    if (b - a < 1e-6) return;
    const count = Math.max(1, Math.round((b - a) / .5));
    for (let i = 0; i < count; i++) {
      const x = a + (b - a) * i / count, y = a + (b - a) * (i + 1) / count;
      if (fitted || !gates.some(g => Math.abs(g - (x + y) / 2) < .46)) spans.push([x, y]);
    }
  };
  let a = 0;
  if (fitted) for (const gate of [...gates].sort((a,b) => a-b)) {
    add(a, gate - GATE_HALF);
    a = gate + GATE_HALF;
  }
  add(a, len);
  return spans;
}
function pieced(map, towers, place, spacing, fitted) {
  const { width: W, height: H, tiles } = map, pieces = [], tile = (x, y) => x >= 0 && y >= 0 && x < W && y < H ? tiles[Math.floor(y) * W + Math.floor(x)] : null;
  const wet = (x, y) => (tile(x, y)?.terrain ?? 'water') === 'water', lines = streetPlan(map).lines;
  const tower = (x, y, turn) => { if (towers && !wet(x, y) && !pieces.some(p => p.kind !== 'wall' && Math.hypot(p.x - x, p.y - y) < 1.4)) pieces.push({ kind: 'tower', x, y, turn }); };
  for (const { points, closed } of townWalls(map,place,fitted)) {
    const n = points.length, faces = closed ? n : n - 1;
    // Gates first, so that no tower is set in a gateway.
    const gates = [];
    for (let i = 0; i < faces; i++) {
      const a = points[i], b = points[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy); if (len < 1.2) { gates.push([]); continue; }
      const here = crossings(a, b, lines).filter(d => d > .7 && d < len - .7 && !wet(a[0] + dx * d / len, a[1] + dy * d / len));
      gates.push(here);
      for (const d of here) pieces.push({ kind: 'gate', x: a[0] + dx * d / len, y: a[1] + dy * d / len, turn: Math.atan2(dx, dy) });
    }
    for (let i = 0; i < faces; i++) {
      const a = points[i], b = points[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy); if (len < 1e-6) continue;
      const turn = Math.atan2(dx, dy);
      for (const [d0, d1] of wallSpans(len, gates[i], fitted)) {
        const mid = (d0 + d1) / 2, x = a[0] + dx * mid / len, y = a[1] + dy * mid / len;
        if (wet(x, y)) continue;
        pieces.push({ kind: 'wall', x, y, a: [a[0] + dx * d0 / len, a[1] + dy * d0 / len], b: [a[0] + dx * d1 / len, a[1] + dy * d1 / len], turn });
      }
      // A tower at a salient corner (the wall turns by more than a sixth of a right angle), and at intervals along a straight face.
      const before = points[(i + n - 1) % n], bx = a[0] - before[0], by = a[1] - before[1], bl = Math.hypot(bx, by);
      const corner = (closed || i > 0) && bl > 1e-6 ? Math.acos(Math.max(-1, Math.min(1, (bx * dx + by * dy) / (bl * len)))) : closed ? 0 : Math.PI;
      if (corner > .26) tower(a[0], a[1], turn);
      const spans = Math.floor(len / spacing);
      for (let k = 1; k <= spans; k++) { const d = len * k / (spans + 1); if (!gates[i].some(g => Math.abs(g - d) < 1.5)) tower(a[0] + dx * d / len, a[1] + dy * d / len, turn); }
    }
    if (!closed) { const a = points.at(-2), b = points.at(-1); tower(b[0], b[1], Math.atan2(b[0] - a[0], b[1] - a[1])); }
  }
  return pieces;
}

/** Works that belong to the water or the street stay where they are; farms and folds move, but never turn. */
const FAST = new Set(['road', 'wall', 'bridge', 'landing', 'harbor', 'fishery', 'shipyard']), SQUARE = new Set(['farm', 'pasture']);
const ALONG_GRID = Object.freeze({ turn: 0, shift: Object.freeze([0, 0]) }), CLEAR = .02;
/** The lengths of wall and the towers beside each parcel. */
const wallsBeside = (map, place) => once(map, `beside ${place}`, () => {
  const beside = new Map();
  // Leave room for the eventual tower footprint even before a bank is
  // strengthened. Interior buildings should not move as their walls age.
  const forts=defencesOf({geography:{placeId:place},startYearBCE:60});
  for (const p of wallPieces(map,forts)) if (p.kind !== 'gate') for (const [dx, dy] of [[0, 0], ...STEPS8]) {
    const id = (Math.floor(p.y) + dy) * map.width + Math.floor(p.x) + dx; if (beside.has(id)) beside.get(id).push(p); else beside.set(id, [p]);
  }
  return beside;
});
/**
 * How the works of a town stand on their parcels, as a function of the parcel, what is drawn on it and whether it takes up
 * four: `turn`, square to the street, and `shift`, back from the street and off the town wall, in parcels.
 */
export function stances(map, place) {
  const plan = streetPlan(map), beside = wallsBeside(map, place), W = map.width;
  return (tile, visual, large = false) => {
    if (FAST.has(visual)) return ALONG_GRID;
    const { turn: skew, shift } = SQUARE.has(visual) ? ALONG_GRID : frontage(map, tile, plan), walls = (large ? [0, 1, W, W + 1] : [0]).flatMap(i => beside.get(tile.id + i) ?? []);
    let turn = skew;
    if (visual === 'forum') {
      const [dx, dz] = forumFront(map, tile);
      turn = Math.atan2(dx, dz);
    } else if (visual === 'temple' && !large && W === 96) {
      // The long axes run across the strip of public land at Poseidonia.
      // The Roman entrance to Apollo at Corinth is at the western end.
      const site = place === 'paestum' ? 'paestum-273' : place === 'corinth' ? 'corinth-44' : null;
      if (site && SURVEYED_GREEK_TEMPLES[site].some(([x, z]) => tile.x === x && tile.y === z)) turn = place === 'paestum' ? Math.PI / 2 : -Math.PI / 2;
    }
    if (!walls.length) return large ? { turn, shift: ALONG_GRID.shift } : { turn, shift };
    const half = large ? .9 : .47, own = large ? [0, 0] : [...shift], x = tile.x + (large ? 1 : .5), z = tile.y + (large ? 1 : .5);
    for (const p of walls) {
      const [thick, long] = p.kind === 'tower' ? [place==='tarraco'?.4:.34, .34] : [place==='tarraco'?.237:.15, .25], sx = Math.sin(p.turn), sz = Math.cos(p.turn), reach = half * (Math.abs(sx) + Math.abs(sz)) + CLEAR;
      const dx = x + own[0] - p.x, dz = z + own[1] - p.y, off = dx * sz - dz * sx; if (Math.abs(dx * sx + dz * sz) >= half + long || Math.abs(off) >= reach + thick) continue;
      const push = (reach + thick - Math.abs(off)) * (off < 0 ? -1 : 1); own[0] += sz * push; own[1] -= sx * push;
    }
    // Where a neighbour stands on the other side there is little room to give.
    const far = Math.hypot(...own), next = far && map.tiles[tile.id + Math.round(own[0] / far) * (large && own[0] > 0 ? 2 : 1) + Math.round(own[1] / far) * (large && own[1] > 0 ? 2 : 1) * W], most = next?.building && !FAST.has(next.building.type) ? .12 : .5;
    return { turn, shift: far > most ? own.map(v => v * most / far) : own };
  };
}
