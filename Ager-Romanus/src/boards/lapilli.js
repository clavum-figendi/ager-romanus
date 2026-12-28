// Terni lapilli, three pebbles a side: “a small board takes three stones each; to win is to have brought yours into a line” (Ovid,
// Art of Love 3.365–366; also Tristia 2.481–482). The lines of the board are scratched into pavements all over the Roman world. That the stones
// are pushed along them when all six are down is how Alfonso X describes the game in 1284, and Schädler takes it to be the old way.
// The board is small enough to be known to the end: whoever may begin in the middle has won. Here the first stone may not.

/** Pushes in one round after which nobody expects a line any more. */
export const ENOUGH = 40;
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]], ALL = 511, MIDDLE = 4;
/** Points joined by a line, as [point, point] steps: along the edge, and every point with the middle. */
export const NEXT = Array.from({ length: 9 }, (_, i) => Array.from({ length: 9 }, (_, j) => j).filter(j => { const dx = Math.abs(i % 3 - j % 3), dy = Math.abs((i / 3 | 0) - (j / 3 | 0)); return i !== j && Math.max(dx, dy) === 1 && (dx + dy === 1 || i === MIDDLE || j === MIDDLE); }));
const ROWS = LINES.map(l => l.reduce((m, i) => m | 1 << i, 0)), bits = m => { let n = 0; for (; m; m &= m - 1) n++; return n; };
/** The three points in a line that a side holds, or null. */
export const line = mask => { const i = ROWS.findIndex(r => (mask & r) === r); return i < 0 ? null : LINES[i]; };

/** `own` holds each side’s points as bits; `seen` counts how often each position with all stones down has stood. */
export const begin = ({ first = 0 } = {}) => ({ own: [0, 0], turn: first, seen: {} });
const steps = (me, foe) => {
  const out = [], down = bits(me); if (down < 3) { for (let i = 0; i < 9; i++) if (!((me | foe) >> i & 1) && (me | foe || i !== MIDDLE)) out.push([-1, i]); return out; }
  for (let i = 0; i < 9; i++) if (me >> i & 1) for (const j of NEXT[i]) if (!((me | foe) >> j & 1)) out.push([i, j]); return out;
};
const after = (me, [from, to]) => (from < 0 ? me : me & ~(1 << from)) | 1 << to;
export const placing = s => bits(s.own[s.turn]) < 3;
/** Legal moves as [from, to]; from is −1 for a stone put down. */
export const moves = s => steps(s.own[s.turn], s.own[1 - s.turn]);
export function play(s, m) {
  const own = [...s.own], turn = 1 - s.turn, seen = { ...s.seen }; own[s.turn] = after(own[s.turn], m); if (m[0] >= 0) { const key = own[0] << 10 | own[1] << 1 | turn; seen[key] = (seen[key] ?? 0) + 1; }
  return { state: { own, turn, seen } };
}
/** A line wins; whoever cannot move has lost; a position that stands for the third time, or too many pushes, and it is nobody’s. */
export function outcome(s) {
  for (const side of [0, 1]) { const row = line(s.own[side]); if (row) return { winner: side, why: 'line', row }; }
  if (!moves(s).length) return { winner: 1 - s.turn, why: 'shut' };
  let pushes = 0; for (const n of Object.values(s.seen)) { if (n > 2) return { winner: -1, why: 'circle' }; pushes += n; } return pushes < ENOUGH ? null : { winner: -1, why: 'circle' };
}

// ── The opponent ──
let known = null;
/** Every position worked out backwards from the finished ones: > 0 won for who is to move, < 0 lost, the nearer the end the larger. */
function solve() {
  const at = (me, foe) => me << 9 | foe, all = new Map([[0, [0, 0]]]), value = new Map();
  for (const [me, foe] of all.values()) if (line(foe)) value.set(at(me, foe), -100); else for (const m of steps(me, foe)) { const next = after(me, m), key = at(foe, next); if (!all.has(key)) all.set(key, [foe, next]); }
  for (let round = 1, more = true; more; round++) {
    const settled = [];
    for (const [key, [me, foe]] of all) if (!value.has(key)) { const ends = steps(me, foe).map(m => value.get(at(foe, after(me, m)))); if (ends.some(v => v < 0)) settled.push([key, 100 - round]); else if (ends.every(v => v > 0)) settled.push([key, round - 100]); }
    for (const [key, v] of settled) value.set(key, v); more = settled.length > 0;
  }
  return value;
}
/** `reach` is how many turns ahead the opponent sees; beyond that every move looks alike to him. */
export function think(s, { reach = 100, chance = Math.random } = {}) {
  known ??= solve(); const me = s.own[s.turn], foe = s.own[1 - s.turn];
  const list = moves(s).map(m => { const next = after(me, m), v = -(known.get(foe << 9 | next) ?? 0), tired = s.seen[(s.turn ? foe << 10 | next << 1 : next << 10 | foe << 1) | 1 - s.turn] ?? 0; return { m, v: 100 - Math.abs(v) > reach ? 0 : v, tired }; });
  const top = Math.max(...list.map(o => o.v)), good = list.filter(o => o.v === top), fresh = Math.min(...good.map(o => o.tired)), pick = good.filter(o => o.tired === fresh); return pick[Math.floor(chance() * pick.length)]?.m ?? null;
}
