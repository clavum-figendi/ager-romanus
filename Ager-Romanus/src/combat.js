// A raid as it is fought, man by man, on the ground of the town itself: its streets, houses, wall and gates. Every figure on the map is
// one man here, and what befalls him decides the day. There is no other reckoning: the same fight is run whether or not anybody watches.
//
// Whole numbers only, in tenths of a metre (a parcel is 100 across), half a second to a step, chance from one seeded stream: the same
// ground, men, seed and orders always end the same way, so a save needs only the orders.
import { enceinte, wallPieces } from './town-circuit.js';

export const CELL = 50, STEP_SECONDS = .5, LIMIT = 3600;
/** Skill and armour in a hundred, wounds a man can take, javelins he carries, tenths of a metre at a walk and a run in one step. */
export const ARMS = Object.freeze({
  soldier: { skill: 58, armour: 42, wounds: 3, shots: 2, walk: 8, run: 13 }, militia: { skill: 42, armour: 20, wounds: 2, shots: 3, walk: 8, run: 13 }, ally: { skill: 50, armour: 30, wounds: 3, shots: 2, walk: 8, run: 13 },
  brigands: { skill: 44, armour: 8, wounds: 2, shots: 1, walk: 8, run: 15 }, pirates: { skill: 50, armour: 12, wounds: 2, shots: 1, walk: 8, run: 14 }, raiders: { skill: 52, armour: 24, wounds: 3, shots: 1, walk: 8, run: 14 }, foragers: { skill: 56, armour: 34, wounds: 3, shots: 2, walk: 8, run: 13 }
});
export const GROUPS = Object.freeze(['garrison', 'militia', 'sally']);
export const ORDERS = Object.freeze({ wall: 'To the wall', stand: 'Stand here', charge: 'At them', forum: 'To the forum' });
const FREE = 0, SOLID = 1, WALL = 2, GATE = 3, FAR = 1e9, REACH = 14, THROW = 240, SIGHT = 900;
const NEAR = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

/** The ground: what bars the way in each half parcel, which side of the wall it is on, and the gates. */
export function groundOf(map, place, roleOf, open = []) {
  const W = map.width * 2, H = map.height * 2, kind = new Uint8Array(W * H), inside = new Uint8Array(W * H), gateAt = new Int8Array(W * H).fill(-1), set = (x, y, v) => { if (x >= 0 && y >= 0 && x < W && y < H) kind[y * W + x] = v; }, within = enceinte(map);
  for (const t of map.tiles) {
    const solid = t.terrain === 'water' || t.building && t.building.progress > 0 && !['road', 'field', 'pasture', 'forum', 'market', 'necropolis', 'vineyard', 'olivegrove', 'orchard', 'annex', 'bridge'].includes(roleOf(t)) && !t.road;
    for (let k = 0; k < 4; k++) { const c = (t.y * 2 + (k >> 1)) * W + t.x * 2 + (k & 1); if (solid) kind[c] = SOLID; inside[c] = within[t.id]; }
  }
  const pieces = wallPieces(map, { place }), half = v => Math.floor(Math.round(v * 1e4) / 5e3), gates = pieces.filter(p => p.kind === 'gate').map(p => [half(p.x), half(p.y)]);
  for (const p of pieces) if (p.kind === 'wall') {
    const [ax, ay, bx, by] = [half(p.a[0]), half(p.a[1]), half(p.b[0]), half(p.b[1])]; let x = ax, y = ay; set(x, y, WALL);
    // Step from corner to corner without cutting any, so that nobody slips between two pieces.
    while (x !== bx || y !== by) { if (Math.abs(bx - x) >= Math.abs(by - y)) x += Math.sign(bx - x); else y += Math.sign(by - y); set(x, y, WALL); }
  }
  gates.forEach(([x, y], i) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const c = (y + dy) * W + x + dx; if (c < 0 || c >= W * H) continue; if (kind[c] === WALL || !dx && !dy) { kind[c] = GATE; gateAt[c] = i; } else if (kind[c] === SOLID) kind[c] = FREE; } });
  return { W, H, kind, inside, gateAt, gates: gates.map(([x, y], i) => ({ x: x * CELL + 25, y: y * CELL + 25, open: open.includes(i), hold: 0 })), walled: gates.length > 0 };
}

const mix = n => { n = Math.imul(n ^ (n >>> 15), 2246822507); n = Math.imul(n ^ (n >>> 13), 3266489909); return (n ^ (n >>> 16)) >>> 0; };
/** Whole square root, the same on every machine. */
const root = n => Math.floor(Math.sqrt(n));

/**
 * `foe`: { kind, count, from: [x, y], boats, ladders }: `ladders: false` for a band that has carried none and must come in by the gate; `town`: { garrison, militia, ally, sally }, in men, with { arms, barred, walls, reserve };
 * `sites`: [{ x, y, tile, kind, worth }] what they come for; `forum`: [x, y], where the beaten run to; `muster`: where the town's men gather, if not there; `camp`: they are asleep round `foe.from` and the town comes to them.
 */
export function createFight({ ground, foe, town, sites, forum, muster: gather = forum, seed, camp = false }) {
  const g = { ...ground, gates: ground.gates.map(x => ({ ...x, hold: x.open ? 0 : (town.barred ? 900 : 600) + 80 * town.walls })) }, men = [], units = [];
  const s = { ground: g, men, sites: sites.map(p => ({ ...p, left: p.worth, burning: false })), forum, foe, town, camp, tick: 0, over: false, rout: { foe: false, town: false }, orders: { garrison: [foe.field ? 'charge' : 'wall'], militia: [foe.field ? 'charge' : 'wall'], sally: [camp || foe.field ? 'charge' : 'stand'] }, events: [], fields: {}, seed: mix(seed), ladders: [], start: { foe: foe.count, town: 0 }, loot: { coins: 0, grain: 0, cattle: 0, captives: 0 }, breaches: [] };
  const chance = n => { s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0; return (s.seed >>> 8) % n; }; s.chance = chance;
  s.fields.reach = field(s, 'foe', [cellOf(g, spot(foe.from))], true);
  const add = (side, arms, group, x, y, n) => { const a = ARMS[arms], wide = Math.max(4, root(n * 2)); for (let i = 0; i < n; i++) { const X = x + (i % wide - (wide >> 1)) * 9, Y = y + Math.floor(i / wide) * 9 - 12, open = X >= 0 && Y >= 0 && X < g.W * CELL && Y < g.H * CELL && g.kind[Math.floor(Y / CELL) * g.W + Math.floor(X / CELL)] === FREE && s.fields.reach[Math.floor(Y / CELL) * g.W + Math.floor(X / CELL)] < FAR; men.push({ id: men.length, side, arms, group, x: open ? X : x + i % 7 * 3 - 9, y: open ? Y : y + i % 5 * 4 - 8, fx: 0, fy: 1, hp: a.wounds, shots: a.shots, rest: chance(6), state: 'go', wait: 0, up: false, load: null, goal: -1, hit: 0, moved: false }); } };
  add('foe', foe.kind, 'foe', ...foe.from, foe.count);
  const muster = near(g, ...gather, c => s.fields.reach[c] < FAR); add('town', 'soldier', 'garrison', ...muster, town.garrison); add('town', 'ally', 'garrison', ...muster, town.ally ?? 0); add('town', 'militia', 'militia', ...muster, town.militia);
  add('town', town.garrison > town.militia ? 'soldier' : 'militia', 'sally', ...muster, town.sally); s.start.town = men.length - foe.count; if (camp) for (const m of men) if (m.side === 'foe') { m.state = 'sleep'; m.wait = 30 + chance(40); }
  // Where they mean to come in: the gate, or the stretch of wall, by which the way to what they want is shortest.
  aim(s); if (!camp) post(s, muster); return s;
}
export function near(g, x, y, fit = () => true) { let cx = Math.floor(x / CELL), cy = Math.floor(y / CELL); for (let r = 0; r < 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const X = cx + dx, Y = cy + dy; if (X >= 0 && Y >= 0 && X < g.W && Y < g.H && g.kind[Y * g.W + X] === FREE && fit(Y * g.W + X)) return [X * CELL + 25, Y * CELL + 25]; } return [x, y]; }

/** Steps from every half parcel to the nearest goal, for one side: attackers pay to break a gate or climb a wall, defenders use their own gates and walk, and men in flight (`away`) do neither, but lift the bar from within. */
const RING = 256, rings = Array.from({ length: RING }, () => []), DX = Int8Array.from(NEAR, n => n[0]), DY = Int8Array.from(NEAR, n => n[1]);
export function field(s, side, goals, ladders = false) {
  const { W, H, kind, inside, gateAt, gates } = s.ground, dist = new Int32Array(W * H).fill(FAR), town = side === 'town', away = side === 'away'; let waiting = 0;
  for (const c of goals) if (dist[c]) { dist[c] = 0; rings[0].push(c); waiting++; }
  for (let d = 0; waiting; d++) {
    const ring = rings[d & RING - 1];
    for (let i = 0; i < ring.length; i++) {
      const c = ring[i]; waiting--; if (dist[c] !== d) continue; const x = c % W, y = (c - x) / W, here = kind[c], shut = here === GATE && !gates[gateAt[c]].open;
      for (let k = 0; k < 8; k++) {
        const X = x + DX[k], Y = y + DY[k]; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const n = Y * W + X; let toll = k > 3 ? 3 : 2; if (dist[n] <= d + toll) continue; const was = kind[n]; if (was === SOLID) continue;
        if (k > 3 && (was === WALL || here === WALL || kind[y * W + X] === SOLID || kind[Y * W + x] === SOLID)) continue;
        if (town) { if (was === WALL && here === FREE && !inside[c] || here === WALL && was === FREE && !inside[n]) continue; }
        else if (away) { if ((here === WALL || shut) && was === FREE && !inside[n]) continue; }
        else if (here === WALL && was !== WALL) toll += inside[n] ? 6 : ladders ? 24 : 150; else if (shut && was !== GATE) toll += ladders ? 170 : 34;
        const t = d + toll; if (t < dist[n]) { dist[n] = t; rings[t & RING - 1].push(n); waiting++; }
      }
    }
    ring.length = 0;
  }
  return dist;
}
const spot = ([x, y]) => ({ x, y });
const cellOf = (g, m) => Math.floor(m.y / CELL) * g.W + Math.floor(m.x / CELL);
function aim(s) {
  const g = s.ground, { reach } = s.fields, doors = p => cellOf(g, spot(near(g, p.x, p.y, c => reach[c] < FAR)));
  for (const p of s.sites) if (p.door === undefined) { p.door = doors(p); if (reach[p.door] >= FAR) p.left = 0; }
  const open = s.sites.filter(p => p.left > 0);
  const goals = open.length ? open.map(p => p.door) : [Math.floor(s.forum[1] / CELL) * g.W + Math.floor(s.forum[0] / CELL)];
  s.fields.gate = field(s, 'foe', goals); s.fields.ladder = g.walled && s.foe.ladders !== false ? field(s, 'foe', goals, true) : s.fields.gate;
  s.fields.away = field(s, 'away', [cellOf(g, { x: s.foe.from[0], y: s.foe.from[1] })]);
}
/** Follows a field downhill from a man's place to where it crosses the wall: the threatened point. */
function crossing(s, dist, from) {
  const { W, H, kind, inside } = s.ground; let c = from;
  for (let i = 0; i < 2000 && dist[c] > 0 && dist[c] < FAR; i++) { const x = c % W, y = (c - x) / W; let best = c; for (const [dx, dy] of NEAR) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const n = Y * W + X; if (dist[n] < dist[best]) best = n; } if (best === c) break; c = best; if (kind[c] !== FREE || inside[c]) break; }
  return c;
}
/** Those who hold the wall are at it before the enemy is: spread to either side of the points he makes for. */
function post(s, muster) {
  const g = s.ground, from = cellOf(g, { x: s.foe.from[0], y: s.foe.from[1] }); s.points = [...new Set([crossing(s, s.fields.gate, from), crossing(s, s.fields.ladder, from)])];
  if (!s.points.length) return;
  s.fields.posts = s.points.map(p => field(s, 'town', [p])); const slots = s.fields.posts.map((d, k) => { const on = g.kind[s.points[k]] === FREE ? FREE : WALL, list = []; for (let c = 0; c < d.length; c++) if (g.kind[c] === on && d[c] < (on ? 36 : 14)) list.push(c); return list.sort((a, b) => d[a] - d[b] || a - b); });
  let i = 0; for (const m of s.men) if (m.side === 'town' && m.group !== 'sally') { const k = i % slots.length, list = slots[k]; m.post = k; if (list.length) { const c = list[Math.floor(i / slots.length / 2) % list.length]; m.slot = c; if (s.foe.kind !== 'pirates' && (!s.town.reserve || i % 3)) { m.x = (c % g.W) * CELL + 10 + s.chance(30); m.y = Math.floor(c / g.W) * CELL + 10 + s.chance(30); m.up = g.kind[c] === WALL; } } i++; }
  // Men sent out wait before the gate he makes for.
  const door = g.gates.reduce((a, b) => !a || (b.x - s.foe.from[0]) ** 2 + (b.y - s.foe.from[1]) ** 2 < (a.x - s.foe.from[0]) ** 2 + (a.y - s.foe.from[1]) ** 2 ? b : a, null);
  if (door) { const dx = s.foe.from[0] - door.x, dy = s.foe.from[1] - door.y, len = Math.max(1, root(dx * dx + dy * dy)), at = near(g, door.x + Math.floor(dx * 220 / len), door.y + Math.floor(dy * 220 / len)); if (!s.foe.field) s.orders.sally = ['stand', ...at]; for (const m of s.men) if (m.group === 'sally') { m.x += at[0] - muster[0]; m.y += at[1] - muster[1]; } }
}

/** Gives an order to a group; `x`, `y` in tenths of a metre for `stand`. */
export function command(s, group, order, x = 0, y = 0) {
  if (s.over || !GROUPS.includes(group) || !Object.hasOwn(ORDERS, order)) return false;
  s.orders[group] = order === 'stand' ? [order, ...near(s.ground, x, y)] : [order]; delete s.fields[group]; return true;
}
export const down = m => m.state === 'dead' || m.state === 'hurt';
const gone = m => down(m) || m.state === 'gone';
export const standing = (s, side) => s.men.reduce((n, m) => n + (m.side === side && !gone(m) ? 1 : 0), 0);

function walk(s, m, dist, pace) {
  const g = s.ground, { W, H, kind, inside, gateAt, gates } = g, cx = Math.floor(m.x / CELL), cy = Math.floor(m.y / CELL), c = cy * W + cx, here = dist[c]; let best = -1, least = here;
  const flight = dist === s.fields.away && kind[c] === FREE && !inside[c];
  for (let k = 0; k < 8; k++) {
    const X = cx + NEAR[k][0], Y = cy + NEAR[k][1]; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const n = Y * W + X; if (kind[n] === SOLID || dist[n] >= least || flight && (kind[n] === WALL || kind[n] === GATE && !gates[gateAt[n]].open)) continue;
    if (k > 3 && (kind[cy * W + X] === SOLID || kind[Y * W + cx] === SOLID || kind[n] === WALL || kind[c] === WALL)) continue;
    if (m.side === 'town' && (kind[c] === WALL && kind[n] === FREE && !inside[n] || kind[n] === WALL && kind[c] === FREE && !inside[c])) continue;
    least = dist[n]; best = n;
  }
  if (best < 0) return false;
  if (m.side === 'foe' && kind[best] === GATE && kind[c] !== GATE && !gates[gateAt[best]].open) { if (inside[c]) { gates[gateAt[best]].open = true; return true; } m.state = 'hack'; m.goal = gateAt[best]; return true; }
  if (m.side === 'foe' && kind[best] === WALL && kind[c] !== WALL && !inside[c]) { m.state = 'ladder'; m.goal = best; m.wait = 0; return true; }
  // Each man keeps to his own side of the way, so that a crowd fills the street.
  const lane = (m.id * 37 % 7 - 3) * 6, tx = (best % W) * CELL + 25 + (m.id & 1 ? lane : 0), ty = Math.floor(best / W) * CELL + 25 + (m.id & 1 ? 0 : lane); go(s, m, tx, ty, pace); return true;
}
function go(s, m, tx, ty, pace) {
  const dx = tx - m.x, dy = ty - m.y, len = root(dx * dx + dy * dy); if (len < 2) return; const step = Math.min(pace, len), g = s.ground, X = m.x + Math.trunc(dx * step / len), Y = m.y + Math.trunc(dy * step / len);
  const pass = (x, y) => { const n = Math.floor(y / CELL) * g.W + Math.floor(x / CELL), k = g.kind[n], was = g.kind[cellOf(g, m)]; return x >= 0 && y >= 0 && x < g.W * CELL && y < g.H * CELL && k !== SOLID && (k !== WALL || was === WALL || was === GATE || !!g.inside[cellOf(g, m)]) && !(k === GATE && m.side === 'foe' && was !== GATE && !g.gates[g.gateAt[n]].open); };
  if (pass(X, Y)) { m.x = X; m.y = Y; } else if (pass(X, m.y)) m.x = X; else if (pass(m.x, Y)) m.y = Y; else return; m.fx = dx; m.fy = dy; m.moved = true; m.up = g.kind[cellOf(g, m)] === WALL;
}
/** One in three of those struck down is killed; the rest lie where they fell until somebody fetches them. */
function fall(s, m) { m.state = s.chance(3) ? 'hurt' : 'dead'; m.wait = s.tick; s.events.push({ kind: 'dead', id: m.id }); if (m.load) { back(s, m.load); m.load = null; } }
const back = (s, load) => { s.loot[load[0]] -= load[1]; };
function strike(s, m, e) {
  m.fx = e.x - m.x; m.fy = e.y - m.y; const a = ARMS[m.arms], b = ARMS[e.arms], arms = m.side === 'town' ? s.town.arms ?? 0 : 0, guard = e.side === 'town' ? s.town.arms ?? 0 : 0; m.rest = 4 + s.chance(3); m.hit = 3;
  // From the wall's head down on a man on a ladder; or up at one who stands behind a parapet.
  const height = m.up && !e.up ? 14 : !m.up && e.up ? -14 : 0, tired = s.camp && e.state === 'sleep' ? 40 : 0;
  if (s.chance(100) < a.skill + arms + height + tired && s.chance(100) >= b.armour + guard) { if (--e.hp <= 0) fall(s, e); else e.hit = 2; } if (e.state === 'sleep') e.wait = 0;
}
function throwAt(s, m, e, gap) {
  m.fx = e.x - m.x; m.fy = e.y - m.y; m.shots--; m.rest = 7 + s.chance(5); m.hit = 3; s.events.push({ kind: 'throw', id: m.id, x: e.x, y: e.y });
  const aimed = ARMS[m.arms].skill + (m.up ? 12 : 0) - (e.up ? 28 : 0) - Math.floor(gap / 10); if (s.chance(100) < aimed && s.chance(100) >= ARMS[e.arms].armour + 14) { if (--e.hp <= 0) fall(s, e); else e.hit = 2; }
}
const SPOIL = { grain: ['grain', 8], coins: ['coins', 7], cattle: ['cattle', 2], houses: ['coins', 5] };
/** One half second. */
export function step(s) {
  if (s.over) return; s.tick++; const g = s.ground, buckets = new Map(), W2 = Math.ceil(g.W / 4) + 1, B = CELL * 4, key = m => Math.floor(m.y / B) * W2 + Math.floor(m.x / B);
  const live = s.men.filter(m => !gone(m)); for (const m of live) { const k = key(m); let b = buckets.get(k); if (!b) buckets.set(k, b = []); b.push(m); m.moved = false; if (m.rest) m.rest--; if (m.hit) m.hit--; }
  const nearest = (m, far) => { let best = null, least = far * far + 1; const r = Math.ceil(far / B), bx = Math.floor(m.x / B), by = Math.floor(m.y / B); for (let y = by - r; y <= by + r; y++) for (let x = bx - r; x <= bx + r; x++) for (const e of buckets.get(y * W2 + x) ?? []) { if (e.side === m.side || gone(e)) continue; const d = (e.x - m.x) ** 2 + (e.y - m.y) ** 2; if (d < least) { least = d; best = e; } } return best && [best, root(least)]; };
  // A wall between two men stops a sword but not a javelin: one above the other may meet only at the ladder's head.
  const touch = (m, e) => m.up === e.up || e.state === 'ladder' && e.wait > 14 || m.state === 'ladder' && m.wait > 14;
  if (s.tick % 40 === 1) {
    if (s.sites.some(p => p.stale)) { for (const p of s.sites) p.stale = false; aim(s); }
    const foes = live.filter(m => m.side === 'foe' && m.state !== 'ladder' && (!m.up)), cells = foes.map(m => cellOf(g, m)); if (cells.length) s.fields.charge = field(s, 'town', cells); s.within = foes.some(m => g.inside[cellOf(g, m)]) || live.some(m => m.side === 'foe' && m.up);
    s.fields.forum ??= field(s, 'town', [cellOf(g, { x: near(g, ...s.forum)[0], y: near(g, ...s.forum)[1] })]); s.fields.home ??= g.gates.length ? field(s, 'town', g.gates.map(d => cellOf(g, d))) : s.fields.forum;
    for (const [group, [what, x, y]] of Object.entries(s.orders)) if (what === 'stand' && x !== undefined) s.fields[group] ??= field(s, 'town', [cellOf(g, { x, y })]);
  }
  for (const m of live) {
    if (gone(m)) continue; const foe = m.side === 'foe', a = ARMS[m.arms];
    if (m.state === 'sleep') { if (s.tick >= m.wait || !m.wait) m.state = 'go'; else continue; }
    const seen = nearest(m, m.shots && !m.load ? THROW + (m.up ? 60 : 0) : 60), fleeing = s.rout[m.side] || m.load;
    if (seen && seen[1] <= REACH && touch(m, seen[0]) && (!fleeing || s.chance(3) === 0)) { if (m.state === 'hack' || m.state === 'loot') m.state = 'go'; if (!m.rest) strike(s, m, seen[0]); else { m.fx = seen[0].x - m.x; m.fy = seen[0].y - m.y; } if (!fleeing && m.state !== 'ladder') continue; }
    if (seen && m.shots && !fleeing && !m.rest && seen[1] > 30 && m.state !== 'ladder' && m.state !== 'loot') { throwAt(s, m, seen[0], seen[1]); continue; }
    if (foe) {
      if (fleeing) { if (m.state !== 'ladder') m.state = 'go'; if ((m.x - s.foe.from[0]) ** 2 + (m.y - s.foe.from[1]) ** 2 < 14400) { m.state = 'gone'; if (m.load) s.events.push({ kind: 'off', id: m.id, load: m.load[0] }); continue; } if (m.state === 'ladder') m.state = 'go'; walk(s, m, s.fields.away, m.load?.[0] === 'captives' || m.load?.[0] === 'cattle' ? a.walk : a.run); continue; }
      if (m.state === 'hack') { const d = g.gates[m.goal]; if (d.open) m.state = 'go'; else { m.fx = d.x - m.x; m.fy = d.y - m.y; if (!m.rest) { m.rest = 2; m.hit = 2; d.hold -= 2 + s.chance(3); if (s.chance(6) === 0) s.events.push({ kind: 'hack', gate: m.goal }); if (d.hold <= 0) { d.open = true; s.breaches.push(m.goal); s.events.push({ kind: 'gate', gate: m.goal, x: d.x, y: d.y }); aim(s); } } } continue; }
      if (m.state === 'ladder') { climb(s, m, live); continue; }
      if (m.state === 'loot') { loot(s, m); continue; }
      const c = cellOf(g, m), dist = g.walled && !g.inside[c] && m.id % 3 === 0 ? s.fields.ladder : s.fields.gate, site = s.sites.find(p => p.left > 0 && Math.abs(p.door - c) % g.W <= 1 && (m.x - (p.door % g.W * CELL + 25)) ** 2 + (m.y - (Math.floor(p.door / g.W) * CELL + 25)) ** 2 < 3000);
      // Nobody fills a sack with armed men running at him.
      const pressed = m.id % 4 && nearest(m, 300); if (pressed && (site || pressed[1] < 160) && touch(m, pressed[0])) { go(s, m, pressed[0].x, pressed[0].y, a.run); continue; }
      if (site) { m.state = 'loot'; m.goal = s.sites.indexOf(site); m.wait = s.tick + (s.foe.field ? 60 : 30) + s.chance(20); continue; }
      if (seen && seen[1] < 60 && touch(m, seen[0]) && !seen[0].up) { go(s, m, seen[0].x, seen[0].y, a.run); continue; }
      walk(s, m, dist, g.inside[c] || s.tick > 40 && nearest(m, 300) ? a.run : a.walk); continue;
    }
    // ── The town's men ──
    const [what] = s.orders[m.group]; if (s.rout.town) { walk(s, m, s.fields.forum, a.run); continue; }
    if (what !== 'forum' && seen && seen[1] < 60 && (touch(m, seen[0]) || m.up && !seen[0].up && g.inside[cellOf(g, seen[0])])) { go(s, m, seen[0].x, seen[0].y, a.run); continue; }
    const hunt = what === 'charge' || what === 'wall' && s.within && !(m.up && m.id % 3 === 0) || (what === 'stand' || what === 'wall' && !(s.points && g.kind[s.points[m.post ?? 0]] !== FREE)) && !s.camp && s.fields.charge && s.fields.charge[cellOf(g, m)] < (what === 'wall' ? 60 : m.group === 'sally' ? 40 : 14);
    if (hunt && s.fields.charge) walk(s, m, s.fields.charge, a.run);
    else if (what === 'wall' && s.fields.posts) { if (m.slot !== undefined && s.fields.posts[m.post][cellOf(g, m)] > 34) walk(s, m, s.fields.posts[m.post], a.run); }
    else if (what === 'forum') walk(s, m, s.fields.forum, a.run);
    else if (what === 'stand' && s.fields[m.group]) { if (s.fields[m.group][cellOf(g, m)] > 2) walk(s, m, s.fields[m.group], a.run); }
    else if (s.fields.charge && !g.walled) walk(s, m, s.fields.charge, a.run);
  }
  // Nobody stands in another man's place.
  for (const b of buckets.values()) for (let i = 0; i < b.length; i++) for (let j = i + 1; j < Math.min(b.length, i + 9); j++) { const p = b[i], q = b[j]; if (gone(p) || gone(q) || p.up !== q.up || p.state === 'ladder' || q.state === 'ladder') continue; const dx = q.x - p.x, dy = q.y - p.y; if (dx * dx + dy * dy < 49) { const sx = dx || (p.id < q.id ? 1 : -1), sy = dy || (p.id & 1 ? 1 : -1), move = (m, x, y) => { const k = g.kind[Math.floor(y / CELL) * g.W + Math.floor(x / CELL)]; if (k === g.kind[cellOf(g, m)]) { m.x = x; m.y = y; } }; move(q, q.x + Math.sign(sx) * 2, q.y + Math.sign(sy) * 2); move(p, p.x - Math.sign(sx) * 2, p.y - Math.sign(sy) * 2); } }
  judge(s);
}
/** Up a ladder: one man at a time on each, some eight seconds to the top, and anybody up there may throw it down. */
function climb(s, m, live) {
  const g = s.ground; let l = s.ladders.find(l => l.cell === m.goal);
  if (!l) { if (s.ladders.filter(l => l.up).length >= Math.max(1, Math.ceil(s.foe.count / 18))) { const other = s.ladders.find(l => l.up); if (!other) { m.state = 'go'; return; } m.goal = other.cell; l = other; } else { l = { cell: m.goal, x: (m.goal % g.W) * CELL + 25, y: Math.floor(m.goal / g.W) * CELL + 25, fx: m.x, fy: m.y, up: false, ready: s.tick + 16, man: -1 }; s.ladders.push(l); s.events.push({ kind: 'ladder', x: l.x, y: l.y }); } }
  if (s.tick < l.ready) return; l.up = true;
  if (l.man !== m.id) { if (l.man >= 0 && !gone(s.men[l.man]) && s.men[l.man].state === 'ladder') { go(s, m, l.fx, l.fy, 6); return; } l.man = m.id; m.wait = 1; m.x = l.fx; m.y = l.fy; }
  m.fx = l.x - m.x; m.fy = l.y - m.y; m.wait++;
  const holder = live.find(e => e.side === 'town' && !gone(e) && e.up && (e.x - l.x) ** 2 + (e.y - l.y) ** 2 < 3600);
  if (holder && m.wait > 9 && s.chance(100) < 5) { l.ready = s.tick + 30; l.up = false; l.man = -1; m.wait = 0; s.events.push({ kind: 'thrown', x: l.x, y: l.y }); if (s.chance(100) < 45 && --m.hp <= 0) return fall(s, m); m.state = 'go'; return; }
  if (m.wait >= 17) { m.x = l.x; m.y = l.y; m.up = true; m.state = 'go'; l.man = -1; s.events.push({ kind: 'top', x: l.x, y: l.y }); }
}
function loot(s, m) {
  const p = s.sites[m.goal]; m.fx = p.x - m.x; m.fy = p.y - m.y; if (s.tick < m.wait) return; m.state = 'go'; if (p.left <= 0) return; p.left--; if (!p.left) p.stale = true;
  // One in five who break into a house drags somebody out of it; the rest take what they can carry.
  const load = p.kind === 'houses' && s.chance(5) === 0 ? ['captives', 1] : SPOIL[p.kind]; m.load = load; s.loot[load[0]] += load[1]; s.events.push({ kind: 'loot', tile: p.tile, what: load[0] });
  if (!p.burning && s.chance(100) < (s.foe.kind === 'foragers' ? 10 : 18)) { p.burning = true; s.events.push({ kind: 'fire', tile: p.tile }); }
}
/** Who has had enough. Men who came for plunder do not die for it; townsmen at their own doors hold longer. */
function judge(s) {
  const foe = s.men.filter(m => m.side === 'foe'), up = foe.filter(m => !gone(m)), town = standing(s, 'town'), dead = foe.filter(down).length;
  if (!s.rout.foe && (dead * 100 > s.start.foe * (s.foe.shy ?? (s.foe.kind === 'foragers' || s.foe.kind === 'raiders' ? 38 : 28)) || s.tick > 1500 || s.sites.every(p => p.left <= 0))) { s.rout.foe = true; s.events.push({ kind: 'rout', side: 'foe' }); }
  if (!s.rout.town && s.start.town && (s.start.town - town) * 100 > s.start.town * (s.camp ? 40 : s.foe.field ? 34 : 48)) { s.rout.town = true; s.events.push({ kind: 'rout', side: 'town' }); }
  if (!up.length || s.camp && s.rout.town || s.tick >= LIMIT) { for (const m of up) if (m.load || s.rout.foe) m.state = 'gone'; s.over = true; s.events.push({ kind: 'end' }); }
}
/** What came of it, in whole numbers. The enemy's wounded are taken; the town's come home in time. */
export function outcome(s) {
  const lost = (side, group) => s.men.reduce((n, m) => n + (m.side === side && m.state === 'dead' && (!group || group === m.arms) ? 1 : 0), 0), away = s.men.filter(m => m.side === 'foe' && !down(m)), taken = { coins: 0, grain: 0, cattle: 0, captives: 0 };
  for (const m of away) if (m.load) taken[m.load[0]] += m.load[1];
  return { won: s.camp ? s.rout.foe && !s.rout.town || !away.length : taken.coins + taken.grain + taken.cattle + taken.captives * 8 < 10 && !s.sites.some(p => p.burning), foeDead: s.foe.count - away.length, foeLeft: away.length, garrison: lost('town', 'soldier'), ally: lost('town', 'ally'), dead: lost('town'), taken, burnt: s.sites.filter(p => p.burning).map(p => p.tile).sort((a, b) => a - b), gates: [...s.breaches].sort((a, b) => a - b), ladders: s.ladders.length, ticks: s.tick };
}
/** Runs it to the end with the orders given: `[tick, group, order, x, y]`. */
export function resolve(s, orders = []) { let i = 0; while (!s.over) { while (i < orders.length && orders[i][0] <= s.tick) command(s, ...orders[i++].slice(1)); step(s); s.events.length = 0; } return outcome(s); }
// ── A fight worked out beforehand ──
// While the page of a raid is open the clock stands still, and a worker plays the coming day (background.js). When the
// day comes and everything that decides the fight is as it was then, its result is taken; otherwise it is fought again.
const FIELDS = ['kind', 'inside', 'gateAt'], bare = ({ ground: { kind, inside, gateAt, ...ground }, ...plan }, orders) => JSON.stringify([ground, plan, orders]);
let rehearsed = null, last = null;
/** The fight of `plan` (the argument of createFight) with these orders, run to its end: where its men are, and its outcome. */
export function fought(plan, orders) {
  const key = bare(plan, orders), known = rehearsed; rehearsed = null;
  if (known?.key === key && FIELDS.every(f => known.ground[f].length === plan.ground[f].length && known.ground[f].every((v, i) => v === plan.ground[f][i]))) return known;
  const s = createFight(plan), result = resolve(s, orders);
  return last = { key, ground: Object.fromEntries(FIELDS.map(f => [f, plan.ground[f]])), foe: s.foe, men: s.men, outcome: result };
}
/** What was fought last here, for the page to keep. */
export const lastFought = () => last;
export const rehearse = result => { rehearsed = result; };
