// Ludus latrunculorum, the game of the little soldiers, as Ulrich Schädler puts it together (Homo Ludens 4, 1994; Abstract Games 7,
// 2001) from Varro’s grid (On the Latin Language 10.22), Ovid’s stone lost between two enemies (Art of Love 3.357–358), the tied
// stone that may yet get out (Seneca, Letters 117.30) and the open board of the Praise of Piso (192–208). No ancient rule book exists.
// Pure: a position goes in, a position comes out. The search below is the opponent.

export const SIDE = 8, CELLS = SIDE * SIDE;
/** Turns without a stone taken after which the stones are counted, as Julius Canus counted his (Seneca, On Tranquillity 14.7). */
export const QUIET = 40;
const on = (x, y) => x >= 0 && y >= 0 && x < SIDE && y < SIDE ? y * SIDE + x : -1, WAYS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const each = make => Array.from({ length: CELLS }, (_, i) => make(i % SIDE, Math.floor(i / SIDE), i));
/** Squares one step away; the squares two away with the one leapt over. */
const STEP = each((x, y) => WAYS.map(([a, b]) => on(x + a, y + b)).filter(i => i >= 0));
const LEAP = each((x, y) => WAYS.map(([a, b]) => [on(x + a, y + b), on(x + 2 * a, y + 2 * b)]).filter(l => l[1] >= 0));
/** The pairs of squares from which a stone is held: either side of it, and in a corner the two squares beside it. */
export const FLANK = each((x, y, i) => { const pairs = [[0, 2], [1, 3]].map(([p, q]) => [WAYS[p], WAYS[q]].map(([a, b]) => on(x + a, y + b))).filter(p => p.every(c => c >= 0)); return pairs.length ? pairs : [STEP[i]]; });
/** For a stone that arrives: whom it can hold, and where its fellow must stand. */
const TRAP = each((_x, _y, i) => STEP[i].flatMap(v => FLANK[v].filter(p => p.includes(i)).map(([a, b]) => [v, a === i ? b : a])));

/** A cell holds 0, ±1 for a free stone, ±2 for a tied one; the first player’s are positive. */
const sign = side => side ? -1 : 1;
export const begin = ({ stones = 16, first = 0 } = {}) => ({ cells: new Int8Array(CELLS), hand: [stones, stones], turn: first, back: [-1, -1], quiet: 0 });
export const placing = s => s.hand[s.turn] > 0;
/** A move is `from * 64 + to`. Where both are the same square a stone is put down, or a tied one taken up. */
export const pack = (from, to) => from << 6 | to;
export const unpack = m => [m >> 6, m & 63];
export const count = (cells, side) => { let n = 0; const t = sign(side); for (let i = 0; i < CELLS; i++) if (cells[i] * t > 0) n++; return n; };

/** Whether a stone of `t` from `from` may stop on `to`: between two free enemies only if it ties one of them by coming. */
function safe(c, t, from, to) {
  for (const [a, b] of FLANK[to]) if (c[a] === -t && c[b] === -t) {
    for (const [v, p] of TRAP[to]) if ((v === a || v === b) && p !== from && c[p] === t) return true;
    return false;
  }
  return true;
}
const seen = new Uint32Array(CELLS), trail = new Int8Array(CELLS); let mark = 0;
/** Every square a stone can come to by leaping over single stones of either side, any number of times. */
function leaps(c, from, visit) {
  mark++; seen[from] = mark; let n = 0; trail[n++] = from;
  while (n) { const at = trail[--n]; for (const [over, land] of LEAP[at]) if (c[over] !== 0 && over !== from && c[land] === 0 && seen[land] !== mark) { seen[land] = mark; trail[n++] = land; visit(land, at); } }
}
/** Legal moves of `t` into `out`; `back` is the move that would only undo the last one. Returns their number. */
function generate(c, t, inHand, back, out) {
  let n = 0;
  if (inHand) { for (let i = 0; i < CELLS; i++) if (c[i] === 0) out[n++] = pack(i, i); return n; }
  for (let i = 0; i < CELLS; i++) {
    if (c[i] === -2 * t) out[n++] = pack(i, i);
    else if (c[i] === t) {
      const put = to => { const m = pack(i, to); if (m !== back && safe(c, t, i, to)) out[n++] = m; };
      for (const to of STEP[i]) if (c[to] === 0) put(to);
      leaps(c, i, put);
    }
  }
  return n;
}
/** Carries a move out on the cells: the arrival ties, and whoever was held by a stone now tied or gone is free. */
function advance(c, t, from, to, inHand) {
  if (inHand) { c[to] = t; return; }
  if (from === to) { c[to] = 0; return; }
  c[from] = 0; c[to] = t;
  for (const [v, p] of TRAP[to]) if (c[v] === -t && c[p] === t) c[v] = -2 * t;
  let free = 0;
  for (let i = 0; i < CELLS; i++) { const v = c[i]; if (v !== 2 && v !== -2) continue; const foe = -v / 2; let held = false; for (const [a, b] of FLANK[i]) if (c[a] === foe && c[b] === foe) { held = true; break; } if (!held) trail[free++] = i; }
  while (free) c[trail[--free]] /= 2;
}
const buffer = new Uint16Array(1024);
export function moves(s) { return Array.from(buffer.subarray(0, generate(s.cells, sign(s.turn), placing(s), s.back[s.turn], buffer))); }
/** The squares a stone touches on its way: one step, or the shortest chain of leaps. */
export function path(s, m) {
  const [from, to] = unpack(m); if (from === to || STEP[from].includes(to)) return [from, to];
  const via = new Map([[from, -1]]), queue = [from];
  for (const at of queue) for (const [over, land] of LEAP[at]) if (s.cells[over] && over !== from && !s.cells[land] && !via.has(land)) { via.set(land, at); queue.push(land); }
  const way = []; for (let at = to; at >= 0; at = via.get(at)) way.unshift(at); return way;
}
/** The position after a move, and what it did: `tied` and `freed` squares, `taken` the square of a stone lifted. */
export function play(s, m) {
  const [from, to] = unpack(m), t = sign(s.turn), put = placing(s), cells = s.cells.slice(), hand = [...s.hand], back = [...s.back];
  advance(cells, t, from, to, put); if (put) hand[s.turn]--; const lifted = !put && from === to; back[s.turn] = put || lifted ? -1 : pack(to, from);
  const tied = [], freed = []; for (let i = 0; i < CELLS; i++) if (i !== to && i !== from && cells[i] !== s.cells[i]) (Math.abs(cells[i]) === 2 ? tied : freed).push(i);
  return { state: { cells, hand, turn: 1 - s.turn, back, quiet: put || lifted ? 0 : s.quiet + 1 }, tied, freed, taken: lifted ? to : -1 };
}
/** null while it goes on; else `{ winner, why }`, winner -1 when nobody has the better of it. */
export function outcome(s) {
  if (s.hand[0] || s.hand[1]) return null; const left = [count(s.cells, 0), count(s.cells, 1)];
  for (const side of [0, 1]) if (left[side] < 2) return { winner: 1 - side, why: 'alone' };
  if (!generate(s.cells, sign(s.turn), false, s.back[s.turn], buffer)) return { winner: 1 - s.turn, why: 'shut' };
  return s.quiet >= QUIET ? { winner: left[0] === left[1] ? -1 : left[0] > left[1] ? 0 : 1, why: 'counted' } : null;
}

// ── The opponent ──
const WON = 30000, DEEP = 24, TABLE = 1 << 17;
let random = 0x9e3779b9; const word = () => (random ^= random << 13, random ^= random >>> 17, random ^= random << 5) >>> 0;
const KEYS = Array.from({ length: 5 }, () => Uint32Array.from({ length: CELLS }, word)), OTHER = word(), HELD = word();
const boards = Array.from({ length: DEEP + 1 }, () => new Int8Array(CELLS)), lists = Array.from({ length: DEEP + 1 }, () => new Uint16Array(512)), marks = Array.from({ length: DEEP + 1 }, () => new Int32Array(512));
const store = { key: new Uint32Array(TABLE), move: new Uint16Array(TABLE), value: new Int16Array(TABLE), info: new Uint8Array(TABLE) }, history = new Int32Array(2 * CELLS * CELLS), killers = new Uint16Array(DEEP + 1);
/** What a position is worth to `t`, who is to move: stones, those tied, those that stand open to be taken between two, and room to move. */
function weigh(c, t) {
  let v = 0, ax = 0, ay = 0, an = 0, bx = 0, by = 0, bn = 0;
  for (let i = 0; i < CELLS; i++) {
    const p = c[i]; if (!p) continue; const s = p > 0 ? 1 : -1, own = s === t;
    if (own) { ax += i & 7; ay += i >> 3; an++; } else { bx += i & 7; by += i >> 3; bn++; }
    let w = 100; if (p === 2 || p === -2) w = own ? 36 : 21;
    else { for (const [a, b] of FLANK[i]) if (c[a] === -s && c[b] === 0 || c[b] === -s && c[a] === 0) w -= own ? 9 : 14; for (const j of STEP[i]) if (c[j] === 0) w += .8; }
    v += own ? w : -w;
  }
  if (an < 2) return -WON; if (bn < 2) return WON;
  // The side with more stones wants to come to blows.
  const far = Math.abs(ax / an - bx / bn) + Math.abs(ay / an - by / bn); return Math.round(v * (1 + .5 / Math.min(an, bn)) - far * 4 * (an >= bn ? 1 : -.5));
}
const hash = (c, t, inHand) => { let h = t > 0 ? OTHER : 0; if (inHand) h ^= HELD; for (let i = 0; i < CELLS; i++) if (c[i]) h ^= KEYS[c[i] + 2][i]; return h >>> 0; };
const tick = () => performance.now();
/** Best move for the side to move within `ms` and `depth` turns ahead; `slack` lets it be content with a move that is worse by so much. */
export function think(s, { ms = 600, depth = 12, slack = 0, chance = Math.random } = {}) {
  const t = sign(s.turn), until = tick() + ms, hands = s.hand[0] + s.hand[1]; let nodes = 0, stop = false;
  const inHand = ply => hands - ply > 0;
  function settle(c, t, ply, alpha, beta) {
    // Only what can be lifted at once is looked at beyond the horizon.
    const stand = weigh(c, t); nodes++; if (stand >= beta || ply >= DEEP) return stand; let best = stand; alpha = Math.max(alpha, stand);
    for (let i = 0; i < CELLS; i++) if (c[i] === -2 * t) { const next = boards[ply + 1]; next.set(c); next[i] = 0; const v = -settle(next, -t, ply + 1, -beta, -alpha); if (v > best) { best = v; if (v > alpha) alpha = v; if (v >= beta) break; } }
    return best;
  }
  function search(c, t, left, ply, alpha, beta, before, last) {
    if ((++nodes & 1023) === 0 && tick() > until) stop = true; if (stop) return 0;
    const put = inHand(ply); if (left <= 0 && !put || ply >= DEEP) return settle(c, t, ply, alpha, beta); if (left <= 0) return weigh(c, t);
    const key = hash(c, t, put), slot = key & TABLE - 1, known = store.key[slot] === key, first = known ? store.move[slot] : 0xffff;
    if (known && ply) { const info = store.info[slot], v = store.value[slot]; if (info >> 2 >= left && ((info & 3) === 0 || (info & 3) === 1 && v >= beta || (info & 3) === 2 && v <= alpha)) return v; }
    const list = lists[ply], rank = marks[ply], n = generate(c, t, put, before, list), side = t > 0 ? 0 : CELLS * CELLS; if (!n) return -WON + ply;
    for (let i = 0; i < n; i++) { const m = list[i], to = m & 63; let r = history[side + m]; if (m === first) r = 2e9; else if (m >> 6 === to && !put) r = 1e9; else { if (m === killers[ply]) r += 4e8; for (const [v, p] of TRAP[to]) if (c[v] === -t && c[p] === t && p !== m >> 6) r += 5e8; } rank[i] = r; }
    let best = -WON * 2, chosen = 0xffff, low = alpha;
    for (let i = 0; i < n; i++) {
      let top = i; for (let j = i + 1; j < n; j++) if (rank[j] > rank[top]) top = j; const m = list[top]; list[top] = list[i]; rank[top] = rank[i];
      const from = m >> 6, to = m & 63, next = boards[ply + 1]; next.set(c); advance(next, t, from, to, put); const undo = put || from === to ? -1 : pack(to, from);
      // Late moves are first tried with a narrow window and less depth.
      let v; if (i > 3 && left > 1) { v = -search(next, -t, left - 1 - (i > 12 && left > 2 ? 1 : 0), ply + 1, -low - 1, -low, last, undo); if (v > low && !stop) v = -search(next, -t, left - 1, ply + 1, -beta, -low, last, undo); } else v = -search(next, -t, left - 1, ply + 1, -beta, -low, last, undo);
      if (stop) return 0; if (v > best) { best = v; chosen = m; } if (v > low) low = v; if (low >= beta) { killers[ply] = m; history[side + m] += left * left; break; }
    }
    store.key[slot] = key; store.move[slot] = chosen; store.value[slot] = best; store.info[slot] = Math.min(63, left) << 2 | (best >= beta ? 1 : best <= alpha ? 2 : 0); return best;
  }
  history.fill(0); killers.fill(0xffff); store.key.fill(0);
  let order = moves(s).map(m => ({ m, v: 0 })); if (order.length < 2) return order[0]?.m ?? -1;
  for (const o of order) o.v = chance();
  for (let d = 1; d <= depth && !stop; d++) {
    const round = []; let top = -WON * 2;
    for (const { m } of order) {
      const from = m >> 6, to = m & 63, put = inHand(0), next = boards[1]; next.set(s.cells); advance(next, t, from, to, put);
      const v = -search(next, -t, d - 1, 1, -WON * 2, -(top - slack - 1), s.back[1 - s.turn], put || from === to ? -1 : pack(to, from)); if (stop) break; round.push({ m, v }); if (v > top) top = v;
    }
    // A round cut short still counts for the moves it has weighed, the best of the last round first among them.
    if (!stop || round.length) order = [...round.sort((a, b) => b.v - a.v), ...order.filter(o => !round.some(r => r.m === o.m)).map(o => ({ m: o.m, v: -WON * 2 }))];
    if (Math.abs(top) > WON - 100) break;
  }
  const good = order.filter(o => o.v >= order[0].v - slack); return good[Math.floor(chance() * (slack ? good.length : 1))].m;
}
