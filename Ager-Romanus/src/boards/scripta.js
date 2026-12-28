// Ludus duodecim scriptorum, the game of twelve points: three rows of twelve, fifteen stones a side, two dice. The way round the
// board is that of the lettered board from Ostia (CIL XIV 5317), the rest follows Ulrich Schädler’s reconstruction (1995; the rules
// published by the project Locus Ludi). Dice and board are attested, the rules of moving are inferred from Zeno’s later game
// (Palatine Anthology 9.482) and from backgammon.
// Pure: a position goes in, a position comes out. The dice are thrown by whoever keeps the game.

/** Places on the way: 1 to 12 the middle row, 13 to 36 round the outside. 0 is off the board before, OUT after. */
export const PLACES = 36, OUT = 37, ENTRY = 12, HOME = 31;
/** Where a place lies as [column, row], both counted from the top left. Both sides go the same way round. */
export const spot = p => p <= 12 ? [p - 1, 1] : p <= 24 ? [24 - p, 0] : [p - 25, 2];
export const letter = p => p <= 12 ? `A${p}` : `${'BCDE'[Math.floor((p - 13) / 6)]}${(p - 13) % 6 + 1}`;
const sign = side => side ? -1 : 1;
/** `at[p]` counts the stones on a place, the first player’s positive; `hand` those not yet entered, `struck` those sent back, `out` those home. */
export const begin = ({ stones = 15, first = 0 } = {}) => ({ at: new Int8Array(OUT), stones, hand: [stones, stones], struck: [0, 0], out: [0, 0], turn: first, dice: [], entered: false });
/** Puts a throw on the table. Two of a kind count four times. */
export const cast = (s, a, b) => ({ ...s, dice: a === b ? [a, a, a, a] : [Math.max(a, b), Math.min(a, b)], entered: false });
const open = (s, t, p) => s.at[p] * t >= -1;
const waiting = (s, side) => s.hand[side] + s.struck[side];
/** The hindmost stone of a side that is on the board. */
const last = (s, t) => { for (let p = 1; p < OUT; p++) if (s.at[p] * t > 0) return p; return OUT; };
/** Where a throw takes a stone from `from`, or 0 where it may not go. */
function landing(s, side, from, die) {
  const t = sign(side), to = from + die; if (to < OUT) return open(s, t, to) && (from === 0 || from > ENTRY || to <= ENTRY || !waiting(s, side)) ? to : 0;
  const hind = last(s, t); return waiting(s, side) || hind < HOME || to > OUT && from > hind ? 0 : OUT;
}
/** Legal moves as [from, die, to]. Stones off the board come first: all that were struck, and of the others one in every turn. */
export function moves(s) {
  const side = s.turn, t = sign(side), out = [], sizes = [...new Set(s.dice)];
  if (waiting(s, side)) for (const die of sizes) if (open(s, t, die)) out.push([0, die, die]);
  if (s.struck[side] || s.hand[side] && !s.entered && out.length) return out;
  for (let p = 1; p < OUT; p++) if (s.at[p] * t > 0) for (const die of sizes) { const to = landing(s, side, p, die); if (to) out.push([p, die, to]); }
  return out;
}
/** The position after a move; `struck` is the place where an enemy stood alone, or 0. The turn passes when `pass` says so. */
export function play(s, [from, die, to]) {
  const side = s.turn, t = sign(side), at = s.at.slice(), hand = [...s.hand], struck = [...s.struck], out = [...s.out], dice = [...s.dice]; dice.splice(dice.indexOf(die), 1);
  if (from) at[from] -= t; else if (struck[side]) struck[side]--; else hand[side]--;
  let hit = 0; if (to === OUT) out[side]++; else { if (at[to] === -t) { at[to] = 0; struck[1 - side]++; hit = to; } at[to] += t; }
  return { state: { ...s, at, hand, struck, out, dice, entered: s.entered || !from }, hit };
}
export const pass = s => ({ ...s, turn: 1 - s.turn, dice: [], entered: false });
export const outcome = s => { const side = s.out.indexOf(s.stones); return side < 0 ? null : { winner: side, why: 'home' }; };
/** Points a side has still to go. */
export function pips(s, side) { const t = sign(side); let n = waiting(s, side) * OUT; for (let p = 1; p < OUT; p++) if (s.at[p] * t > 0) n += Math.abs(s.at[p]) * (OUT - p); return n; }

// ── The opponent ──
const THROWS = Array.from({ length: 6 }, (_, a) => Array.from({ length: 6 - a }, (_, b) => [a + 1, a + b + 1, b ? 2 : 1])).flat();
/** What each part of a position counts for, found by letting the program play itself (points of the way). */
const WORTH = Object.freeze({ blot: .9, wall: 1.9, row: 1.5, tower: .5, shut: 9.5, home: 5.9 });
/** In how many of the 36 throws a stone of `foe` strikes the place `p`: straight, with both dice by way of a free place, or with doubles. */
function danger(s, foe, p) {
  const t = sign(foe), from = [], free = q => q > 0 && q < OUT && open(s, t, q); let n = 0;
  if (waiting(s, foe)) from.push(0); if (!s.struck[foe]) for (let q = Math.max(1, p - 24); q < p; q++) if (s.at[q] * t > 0 && (q > ENTRY || p <= ENTRY || !waiting(s, foe))) from.push(q);
  for (const [a, b, times] of THROWS) for (const q of from) { const d = p - q; if (d === a || d === b || a !== b && d === a + b && (free(q + a) || free(q + b)) || a === b && (d === 2 * a && free(q + a) || d === 3 * a && free(q + a) && free(q + 2 * a) || d === 4 * a && free(q + a) && free(q + 2 * a) && free(q + 3 * a))) { n += times; break; } }
  return n;
}
/** What a position is worth to `side` when the other is about to throw. */
export function weigh(s, side, k = WORTH) {
  let v = 0;
  for (const who of [side, 1 - side]) {
    const t = sign(who), foe = 1 - who, hind = waiting(s, foe) ? 0 : last(s, -t); let n = -pips(s, who) + s.out[who] * k.home, run = 0;
    for (let p = 1; p < OUT; p++) {
      const c = s.at[p] * t; if (c < 2) run = 0;
      if (c === 1 && p > hind) n -= danger(s, foe, p) / 36 * (p + 4) * k.blot * (who === side ? 1 : .45);
      if (c >= 2 && p > hind) { run++; n += k.wall + (run > 1 ? k.row * run : 0) + (p <= 6 ? waiting(s, foe) * k.shut / 6 : 0); }
      if (c > 3) n -= (c - 3) * k.tower;
    }
    v += who === side ? n : -n;
  }
  return v;
}
/** Every way of playing out a throw, one for each position it can lead to: [first move, position]. */
function plays(s) {
  const ends = new Map(), met = new Set(), walk = (at, first) => {
    const key = `${at.at}/${at.struck}/${at.hand}/${at.out}/${at.dice}`; if (met.has(key)) return; met.add(key); const list = at.dice.length ? moves(at) : [];
    if (!list.length) { ends.set(key, [first, at]); return; } for (const m of list) walk(play(at, m).state, first ?? m);
  };
  walk(s, null); return [...ends.values()];
}
/** The next move of a throw that lies on the table. `ahead` positions are looked at a throw further; `noise` clouds the judgement, in points. */
export function think(s, { ahead = 0, noise = 0, chance = Math.random, worth = WORTH } = {}) {
  const side = s.turn, list = plays(s).filter(([m]) => m).map(([m, end]) => ({ m, end, v: weigh(end, side, worth) + (chance() - .5) * 2 * noise })).sort((a, b) => b.v - a.v); if (!list.length) return null;
  if (!ahead || list.length < 2 || list[0].v - list[1].v > 40) return list[0].m;
  let best = null;
  for (const o of list.slice(0, ahead)) {
    if (outcome(o.end)) return o.m; const next = pass(o.end); let v = 0;
    for (const [a, b, times] of THROWS) { let top = -1e9; for (const [, end] of plays(cast(next, a, b))) top = Math.max(top, weigh(end, 1 - side, worth)); v -= top * times / 36; }
    if (!best || v > best.v) best = { m: o.m, v };
  }
  return best.m;
}
