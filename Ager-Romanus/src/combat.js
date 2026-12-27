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
const FREE = 0, SOLID = 1, WALL = 2, GATE = 3;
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

export function near(g, x, y, fit = () => true) { let cx = Math.floor(x / CELL), cy = Math.floor(y / CELL); for (let r = 0; r < 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const X = cx + dx, Y = cy + dy; if (X >= 0 && Y >= 0 && X < g.W && Y < g.H && g.kind[Y * g.W + X] === FREE && fit(Y * g.W + X)) return [X * CELL + 25, Y * CELL + 25]; } return [x, y]; }

import bytes from './wasm/combat.js';
// The worker, the page and a second simultaneous battle each get independent
// linear memory. Compile once, lazily, and allow reuse until the next collection.
let module, spare;
const games = new WeakMap(), results = new WeakMap();
const arms = Object.keys(ARMS), stats = arms.flatMap(k => Object.values(ARMS[k]));
const groups = [...GROUPS, 'foe'], orders = Object.keys(ORDERS);
const states = ['go','sleep','hack','ladder','loot','hurt','dead','gone'];
const goods = ['coins','grain','cattle','captives'];
const spoils = ['coins','grain','cattle','houses'];
const loads = ([coins,grain,cattle,captives]) => ({ coins, grain, cattle, captives });
function acquire() {
  const cached = spare?.deref();
  spare = null;
  if (cached) return cached;
  module ??= new WebAssembly.Module(Uint8Array.fromBase64 ? Uint8Array.fromBase64(bytes) : Uint8Array.from(atob(bytes), c => c.charCodeAt(0)));
  return new WebAssembly.Instance(module).exports;
}
// Words: dimensions, gate count, plane offset, gates, then plan or goals.
// Planes: one byte each for obstacles, interior and gate indices.
function upload(engine, g, data) {
  const n = g.W * g.H, words = 4 + g.gates.length * 3 + data.length;
  const ptr = engine.buffer(words + Math.ceil(n * 3 / 4));
  const a = new Int32Array(engine.memory.buffer, ptr, words);
  a.set([g.W, g.H, g.gates.length, words]);
  let i = 4;
  for (const gate of g.gates) { a[i++] = gate.x; a[i++] = gate.y; a[i++] = +gate.open; }
  a.set(data, i);
  const planes = new Uint8Array(engine.memory.buffer, ptr + words * 4, n * 3);
  planes.set(g.kind); planes.set(g.inside, n); planes.set(g.gateAt, 2*n);
}
export function field({ground}, side, goals, ladders = false) {
  const engine = acquire();
  upload(engine, ground, goals);
  const ptr = engine.field(side === 'town' ? 1 : side === 'away' ? 2 : 0, ladders);
  const copy = new Int32Array(engine.memory.buffer, ptr, ground.W * ground.H).slice();
  spare = new WeakRef(engine);
  return copy;
}
function start({ground, foe, town, sites, forum, muster = forum, seed, camp = false}, batch) {
  const engine = acquire(), enemy = arms.indexOf(foe.kind);
  if (enemy < 0) throw Error('Unknown enemy');
  const data = [...forum, ...foe.from, ...muster, seed, camp, foe.field, foe.ladders !== false,
    foe.shy ?? (enemy >= 5 ? 38 : 28), enemy, town.arms, town.barred, town.walls, town.reserve,
    foe.count, town.garrison, town.ally, town.militia, town.sally, ...stats];
  for (const p of sites) data.push(p.x, p.y, p.tile, spoils.indexOf(p.kind), p.worth);
  upload(engine, ground, data);
  engine.start();
  const s = {ground: {...ground, gates: ground.gates.map(g => ({...g}))}, foe, town, forum, camp,
    sites: sites.map(p => ({...p})), men: [], orders: {}, tick: 0, over: false,
    events: [], ladders: [], breaches: [], rout: {}, start: {foe: foe.count, town: 0}};
  games.set(s, engine);
  if (!batch) publish(s, engine);
  return s;
}
export const createFight = plan => start(plan, false);
const event = (kind, a, b, c) => {
  switch(kind) {
    case 0: return {kind:'dead', id:a};
    case 1: return {kind:'throw', id:a, x:b, y:c};
    case 2: return {kind:'off', id:a, load:goods[b]};
    case 3: return {kind:'hack', gate:a};
    case 4: return {kind:'gate', gate:a, x:b, y:c};
    case 5: case 6: case 7: return {kind:['ladder','thrown','top'][kind-5], x:a, y:b};
    case 8: return {kind:'loot', tile:a, what:goods[b]};
    case 9: return {kind:'fire', tile:a};
    case 10: return {kind:'rout', side:a ? 'town' : 'foe'};
    case 11: return {kind:'end'};
    default: throw Error('Unknown combat event');
  }
};
// Decode only at a presentation boundary. Keep object identities stable for
// the renderer. Reacquire the memory view after every potentially growing call.
function publish(s, engine) {
  const ptr = engine.snapshot(), a = new Int32Array(engine.memory.buffer, ptr);
  s.tick = a[0]; s.over = !!a[1]; s.seed = a[2] >>> 0; s.rout.foe = !!a[3]; s.rout.town = !!a[4];
  if (s.tick) s.within = !!a[5];
  s.start.town = a[6] - s.start.foe;
  s.loot = loads(a.subarray(11,15));
  results.set(s, a.slice(15,25));
  let i = 25;
  if (a[10]) s.points ??= Array.from(a.subarray(i, i+a[10]));
  i += a[10];
  for (const group of GROUPS) {
    const name = orders[a[i]];
    s.orders[group] = a[i+1] ? [name,a[i+2],a[i+3]] : [name];
    i += 4;
  }
  for (const g of s.ground.gates) { g.open = !!a[i++]; g.hold = a[i++]; }
  for (const p of s.sites) {
    p.left = a[i++]; p.door = a[i++]; p.burning = !!a[i++];
    if (a[i++] || p.stale) p.stale = !!a[i-1];
  }
  for (let id = 0; id < a[6]; id++, i+=19) {
    const m = s.men[id] ??= {id, side:a[i+15] === 3 ? 'foe' : 'town', arms:arms[a[i+16]], group:groups[a[i+15]]};
    m.x=a[i]; m.y=a[i+1]; m.fx=a[i+2]; m.fy=a[i+3]; m.hp=a[i+4]; m.shots=a[i+5]; m.rest=a[i+6];
    m.state=states[a[i+7]]; m.wait=a[i+8]; m.up=!!a[i+9];
    m.load=a[i+10] < 0 ? null : [goods[a[i+10]],a[i+11]];
    m.goal=a[i+12]; m.hit=a[i+13]; m.moved=!!a[i+14];
    if (a[i+17]>=0) m.post=a[i+17];
    if (a[i+18]>=0) m.slot=a[i+18];
  }
  for (let k=0; k<a[7]; k++, i+=8) {
    const l = s.ladders[k] ??= {cell:a[i],x:a[i+1],y:a[i+2],fx:a[i+3],fy:a[i+4]};
    l.up=!!a[i+5]; l.ready=a[i+6]; l.man=a[i+7];
  }
  while (s.breaches.length < a[8]) s.breaches.push(a[i+s.breaches.length]);
  i+=a[8];
  for (let k=0; k<a[9]; k++, i+=4) s.events.push(event(a[i],a[i+1],a[i+2],a[i+3]));
  if (s.over) { games.delete(s); spare = new WeakRef(engine); }
}
export function command(s, group, order, x=0, y=0) {
  const engine = games.get(s);
  if (!engine?.order(GROUPS.indexOf(group), orders.indexOf(order), x, y)) return false;
  s.orders[group] = order === 'stand' ? [order,...near(s.ground,x,y)] : [order];
  return true;
}
export const down = m => m.state === 'dead' || m.state === 'hurt';
export const standing = (s,side) => s.men.reduce((n,m) => n + (m.side===side && !down(m) && m.state!=='gone' ? 1 : 0), 0);
export function step(s) {
  if (s.over) return;
  const engine = games.get(s);
  engine.advance(-1);
  publish(s,engine);
}
export function outcome(s) {
  const a = results.get(s);
  return {won:!!a[0],foeDead:a[1],foeLeft:a[2],garrison:a[3],ally:a[4],dead:a[5],
    taken:loads(a.subarray(6)), burnt:s.sites.filter(p=>p.burning).map(p=>p.tile).sort((x,y)=>x-y),
    gates:[...s.breaches].sort((x,y)=>x-y), ladders:s.ladders.length, ticks:s.tick};
}
export function resolve(s, timeline=[]) {
  if (!s.over) {
    const engine = games.get(s);
    for (const [tick,group,order,x=0,y=0] of timeline) {
      if (engine.advance(tick)) break;
      engine.order(GROUPS.indexOf(group), orders.indexOf(order), x, y);
    }
    engine.advance(LIMIT);
    s.events.length = 0;
    publish(s,engine);
  }
  return outcome(s);
}
// ── A fight worked out beforehand ──
// While the page of a raid is open the clock stands still, and a worker plays the coming day (background.js). When the
// day comes and everything that decides the fight is as it was then, its result is taken; otherwise it is fought again.
const FIELDS = ['kind', 'inside', 'gateAt'], bare = ({ ground: { kind, inside, gateAt, ...ground }, ...plan }, orders) => JSON.stringify([ground, plan, orders]);
let rehearsed = null, last = null;
/** The fight of `plan` (the argument of createFight) with these orders, run to its end: where its men are, and its outcome. */
export function fought(plan, orders) {
  const key = bare(plan, orders), known = rehearsed; rehearsed = null;
  if (known?.key === key && FIELDS.every(f => known.ground[f].length === plan.ground[f].length && known.ground[f].every((v, i) => v === plan.ground[f][i]))) return known;
  const s = start(plan, true), result = resolve(s, orders);
  return last = { key, ground: Object.fromEntries(FIELDS.map(f => [f, plan.ground[f]])), foe: s.foe, men: s.men, outcome: result };
}
/** What was fought last here, for the page to keep. */
export const lastFought = () => last;
export const rehearse = result => { rehearsed = result; };
