// The three board games: what their rules say in the cases that matter, that nothing is lost or made in play, that the better
// opponent is the better opponent, and what an evening at a friend's board does in a campaign.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as L from '../src/boards/latrunculi.js';
import * as S from '../src/boards/scripta.js';
import * as T from '../src/boards/lapilli.js';
import { BOARD_GAMES, LEVELS } from '../src/boards/lore.js';
import { RULES, reply } from '../src/boards/opponents.js';
import { JOBS } from '../src/background.js';
import { startCampaign } from '../tools/start-campaign.mjs';
import { startCampaign as freeTown } from './helpers/free-town.mjs';
import { advance, command, exportReplay, loadWorld, playReplay, saveWorld, stateHash, validateCommand } from '../src/sim.js';
import { BOARD_CLOSE, BOARD_OPEN, EVERY, HOST, WORTH, boardIssue, openBoard, rivalOf, strengthOf } from '../src/board-games.js';
import { changeTie, tie } from '../src/polity/people.js';
import { HOUSE } from '../src/polity/state.js';
import { ROME } from '../src/visit.js';

/** The same chance every time. */
const chance = seed => () => { seed = Math.imul(seed ^ seed >>> 15, 1 | seed); seed ^= seed + Math.imul(seed ^ seed >>> 7, 61 | seed); return ((seed ^ seed >>> 14) >>> 0) / 4294967296; };

// ── Little soldiers ──
/** A position from a picture: o and x are free, O and X tied; o belongs to the first side. */
const field = (rows, turn = 0) => ({ ...L.begin(), cells: Int8Array.from(rows.join('').replace(/ /g, ''), c => ({ '.': 0, o: 1, x: -1, O: 2, X: -2 })[c]), hand: [0, 0], turn });
const sq = name => (8 - name[1]) * 8 + name.charCodeAt(0) - 97, go = (s, from, to) => L.play(s, L.pack(sq(from), sq(to))), may = (s, from, to) => L.moves(s).includes(L.pack(sq(from), sq(to)));
const EMPTY = '........';

test('soldiers: a stone between two enemies is tied, cannot move, and is lifted in a later turn', () => {
  const s = field([EMPTY, EMPTY, '..ox....', EMPTY, '....o...', EMPTY, EMPTY, '.....x.x']), near = go(s, 'e4', 'e5').state; assert.equal(near.turn, 1);
  const t = go({ ...near, turn: 0 }, 'e5', 'e6'); assert.deepEqual(t.tied, [sq('d6')]); assert.equal(t.state.cells[sq('d6')], -2);
  assert.ok(!L.moves(t.state).some(m => L.unpack(m)[0] === sq('d6')), 'it is tied');
  const mine = { ...t.state, turn: 0 }; assert.ok(may(mine, 'd6', 'd6')); const u = go(mine, 'd6', 'd6'); assert.equal(u.taken, sq('d6')); assert.equal(u.state.cells[sq('d6')], 0); assert.equal(L.count(u.state.cells, 1), 2);
});
test('soldiers: a tied stone is free when a captor leaves or is tied himself', () => {
  const s = field([EMPTY, EMPTY, '..oXo...', EMPTY, '....x...', EMPTY, EMPTY, EMPTY]), off = go(s, 'c6', 'c5'); assert.deepEqual(off.freed, [sq('d6')]); assert.equal(off.state.cells[sq('d6')], -1);
  const r = field([EMPTY, '....x...', '..oXo...', EMPTY, '....x...', EMPTY, EMPTY, 'o.......'], 1), help = go(r, 'e4', 'e5'); assert.deepEqual(help.tied, [sq('e6')]); assert.deepEqual(help.freed, [sq('d6')]);
});
test('soldiers: steps, leaps in a chain, no way back at once, and nobody walks into a trap', () => {
  const s = field(['x.......', EMPTY, EMPTY, EMPTY, EMPTY, 'ox.xo...', EMPTY, 'x......o']); assert.ok(may(s, 'a3', 'a4')); assert.ok(may(s, 'a3', 'c3')); assert.ok(!may(s, 'a3', 'd3')); assert.ok(!may(s, 'a3', 'e3')); assert.deepEqual(L.path(field([EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, 'ox.x....', EMPTY, EMPTY]), L.pack(sq('a3'), sq('e3'))), [sq('a3'), sq('c3'), sq('e3')]);
  const shut = field([EMPTY, EMPTY, EMPTY, '..x.x...', '...o....', EMPTY, EMPTY, 'o.......']); assert.ok(!may(shut, 'd4', 'd5'), 'between two enemies'); const strikes = field([EMPTY, EMPTY, EMPTY, '.ox.x...', '...o....', EMPTY, EMPTY, EMPTY]); assert.ok(may(strikes, 'd4', 'd5')); assert.deepEqual(go(strikes, 'd4', 'd5').tied, [sq('c5')]);
  const back = go(go(field([EMPTY, EMPTY, EMPTY, EMPTY, '...o....', EMPTY, EMPTY, 'x.x....o']), 'd4', 'd5').state, 'a1', 'a2').state; assert.ok(!may(back, 'd5', 'd4')); assert.ok(may(back, 'd5', 'd6'));
});
test('soldiers: a corner is held from the two squares beside it, and one stone alone has lost', () => {
  const s = field(['x.......', 'o.......', '.o......', EMPTY, EMPTY, EMPTY, EMPTY, '.......x']), r = go(field(['x.o.....', 'o.......', EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, '.......x']), 'c8', 'b8'); assert.deepEqual(r.tied, [sq('a8')]); assert.equal(L.outcome(s), null);
  assert.deepEqual(L.outcome(field(['x.......', 'oo......', EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY])), { winner: 0, why: 'alone' }); assert.equal(L.outcome({ ...field(['xx......', EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, 'ooo.....']), quiet: L.QUIET }).winner, 0);
});
test('soldiers: played at random, every tied stone is held by two free ones, and stones leave only by being taken', () => {
  const random = chance(7), held = (c, i) => L.FLANK[i].some(p => p.every(q => c[q] === -Math.sign(c[i])));
  for (let k = 0; k < 40; k++) { let s = L.begin({ stones: 16 + k % 9 }); for (let n = 0; n < 200 && !L.outcome(s); n++) { const list = L.moves(s); assert.equal(new Set(list).size, list.length); const before = L.count(s.cells, 0) + L.count(s.cells, 1), put = L.placing(s), r = L.play(s, list[Math.floor(random() * list.length)]); assert.equal(L.count(r.state.cells, 0) + L.count(r.state.cells, 1), before + (put ? 1 : r.taken >= 0 ? -1 : 0)); r.state.cells.forEach((v, i) => { if (Math.abs(v) === 2) assert.ok(held(r.state.cells, i)); }); s = r.state; } }
});

// ── Twelve points ──
const lane = (mine, theirs, more = {}) => { const s = S.begin({ stones: 5 }), at = s.at.slice(); for (const p of mine) at[p]++; for (const p of theirs) at[p]--; return { ...s, at, hand: [0, 0], ...more }; }, tos = (s, from) => S.moves(s).filter(m => m[0] === from).map(m => m[2]).sort((a, b) => a - b);
test('points: the way is that of the board from Ostia', () => {
  assert.deepEqual([1, 12, 13, 24, 25, 36].map(S.spot), [[0, 1], [11, 1], [11, 0], [0, 0], [0, 2], [11, 2]]); assert.deepEqual([1, 12, 13, 19, 25, 31, 36].map(S.letter), ['A1', 'A12', 'B1', 'C1', 'D1', 'E1', 'E6']);
  assert.equal(new Set(Array.from({ length: 36 }, (_, i) => S.spot(i + 1).join())).size, 36);
});
test('points: stones come in first, none leaves the middle row before all are in, two hold a place, one is sent back', () => {
  assert.deepEqual(S.moves(S.cast(S.begin(), 3, 5)), [[0, 5, 5], [0, 3, 3]]); const s = { ...S.cast(lane([10, 10, 8, 5], [9, 9, 12], { hand: [1, 0] }), 4, 1), entered: true }; assert.deepEqual(tos(s, 10), [11]); assert.deepEqual(tos(s, 8), [12]); assert.deepEqual(tos(s, 5), [6]); assert.deepEqual(tos({ ...s, hand: [0, 0] }, 10), [11, 14]);
  const hit = S.play(s, [8, 4, 12]); assert.equal(hit.hit, 12); assert.equal(hit.state.struck[1], 1); assert.equal(hit.state.at[12], 1); const back = S.cast(S.pass(hit.state), 5, 2); assert.ok(S.moves(back).every(m => m[0] === 0), 'what was struck comes in before anything moves');
});
test('points: doubles count four times, and stones are borne off only when all are in the last six', () => {
  assert.equal(S.cast(S.begin(), 6, 6).dice.length, 4); assert.deepEqual(tos(S.cast(lane([31, 33, 36, 36, 30], []), 6, 1), 36), []); const s = S.cast(lane([31, 33, 36, 36, 34], []), 4, 1); assert.deepEqual(tos(s, 33), [34, S.OUT]); assert.deepEqual(tos(s, 34), [35]); assert.deepEqual(tos(s, 36), [S.OUT]);
  assert.deepEqual(tos(S.cast(lane([34, 36], []), 6, 5), 34), [S.OUT, S.OUT], 'a high throw takes the hindmost'); let e = S.cast(lane([36], [], { out: [4, 0] }), 1, 2); e = S.play(e, [36, 1, S.OUT]).state; assert.deepEqual(S.outcome(e), { winner: 0, why: 'home' });
});
/** Whole games between two ways of playing; how many the first wins. */
function points(a, b, games, seed) {
  const random = chance(seed), die = () => 1 + Math.floor(random() * 6); let won = 0;
  for (let k = 0; k < games; k++) { let s = S.begin({ stones: 5, first: k % 2 }); for (let n = 0; !S.outcome(s); n++) { assert.ok(n < 3000); s = S.cast(s, die(), die()); while (s.dice.length && !S.outcome(s)) { const m = S.think(s, { ...(s.turn ? b : a), chance: random }); if (!m) { assert.equal(S.moves(s).length, 0); break; } s = S.play(s, m).state; } for (const [side, t] of [[0, 1], [1, -1]]) assert.equal(s.at.reduce((x, v) => x + Math.max(0, v * t), 0) + s.hand[side] + s.struck[side] + s.out[side], 5); if (!S.outcome(s)) s = S.pass(s); } won += S.outcome(s).winner === 0; }
  return won;
}
test('points: whoever sees more wins more', () => { const { levels } = BOARD_GAMES.scripta; assert.ok(points(levels.normal, levels.easy, 60, 3) >= 42); });

// ── Three pebbles ──
const pebbles = (own, turn = 0) => ({ ...T.begin(), own: own.map(l => l.reduce((m, i) => m | 1 << i, 0)), turn });
test('pebbles: three each, along the lines, the first not in the middle', () => {
  assert.deepEqual(T.moves(T.begin()).map(m => m[1]), [0, 1, 2, 3, 5, 6, 7, 8]); assert.ok(T.moves(pebbles([[0], []], 1)).some(m => m[1] === 4)); assert.deepEqual(T.NEXT[1], [0, 2, 4]); assert.deepEqual(T.NEXT[4], [0, 1, 2, 3, 5, 6, 7, 8]);
  assert.deepEqual(T.moves(pebbles([[0, 1, 5], [3, 4, 8]])), [[1, 2], [5, 2]]); assert.deepEqual(T.outcome(pebbles([[2, 4, 6], [0, 1, 5]])), { winner: 0, why: 'line', row: [2, 4, 6] });
});
test('pebbles: two who see everything never beat one another, and nobody beats either of them', () => {
  const random = chance(11), play = (a, b, first) => { let s = T.begin({ first }), o; while (!(o = T.outcome(s))) s = T.play(s, T.think(s, { ...(s.turn ? b : a), chance: random })).state; return o.winner; };
  for (let k = 0; k < 20; k++) { assert.equal(play({}, {}, k % 2), -1); assert.notEqual(play({}, { reach: k % 5 }, k % 2), 1); }
});

// ── All three ──
test('every rule says what it rests on, and every level answers with a legal move', () => {
  for (const [game, g] of Object.entries(BOARD_GAMES)) {
    assert.ok(g.how.every(r => ['attested', 'inferred', 'invented'].includes(r.mark) && r.text && r.from), game); assert.deepEqual(new Set(g.how.map(r => r.mark)).size, 3, game); assert.deepEqual(Object.keys(g.levels), [...LEVELS]);
    const rules = RULES[game]; let state = rules.begin({ stones: g.stones[0][0] }); if (state.dice) state = rules.cast(state, 3, 2); const legal = new Set(rules.moves(state).map(String));
    for (const level of LEVELS) { assert.ok(legal.has(String(reply({ game, state, level }))), `${game} ${level}`); assert.ok(legal.has(String(JOBS.board(structuredClone({ game, state, level })))), 'also beside the page'); }
  }
});
test('soldiers: the learner loses to whoever thinks three turns ahead', () => {
  const { levels } = BOARD_GAMES.latrunculi, random = chance(5), side = [0, 0]; for (let k = 0; k < 4; k++) { let s = L.begin({ first: k % 2 }), o; while (!(o = L.outcome(s))) s = L.play(s, L.think(s, { ...(s.turn === k % 2 ? levels.normal : levels.easy), ms: 1e6, chance: random })).state; if (o.winner >= 0) side[o.winner === k % 2 ? 0 : 1]++; } assert.ok(side[0] >= 3, String(side));
});

// ── In a campaign ──
const friendOf = w => w.people.find(p => boardIssue(w, p.id) === ''), sit = (w, person, game = 'scripta') => command(w, { type: BOARD_OPEN, game, person }), rise = (w, end) => command(w, { type: BOARD_CLOSE, end });
test('a game at a friend’s takes a part of the day and earns a little, whoever wins', () => {
  for (const [end, n] of Object.entries(WORTH)) {
    const w = startCampaign('cosa-218'), p = friendOf(w), before = tie(p, HOUSE), day = w.agenda.length; assert.equal(rise(w, end).ok, false, 'nobody is at the board'); assert.ok(sit(w, p.id).ok); assert.equal(openBoard(w).person, p.id); assert.equal(w.agenda.length, day + 1); assert.equal(tie(p, HOUSE), before, 'nothing before the end');
    assert.ok(rise(w, end).ok); assert.equal(tie(p, HOUSE), before + n, end); assert.equal(openBoard(w), null); assert.match(w.events[0].title, new RegExp(p.name)); assert.match(validateCommand(w, { type: BOARD_OPEN, game: 'lapilli', person: p.id }).message, /not long ago/); advance(w, EVERY); assert.equal(boardIssue(w, p.id), '');
  }
  assert.ok(Object.values(WORTH).every(n => n <= 2), 'less than a greeting is worth');
});
test('only somebody who likes you, in town, and with time left in the day', () => {
  const w = startCampaign('cosa-218'), p = friendOf(w), cool = w.people.find(x => x.household !== HOUSE && x.where === 'town' && tie(x, HOUSE) < 0); assert.match(boardIssue(w, cool.id), /well enough/); assert.notEqual(boardIssue(w, w.people.find(x => x.household === HOUSE).id), ''); assert.notEqual(boardIssue(w, HOST), ''); assert.notEqual(boardIssue(w, 'nobody'), '');
  for (const c of [{ game: 'chess', person: p.id }, { game: 'toString', person: p.id }, { game: 'scripta' }, { game: 'scripta', person: 7 }]) assert.equal(validateCommand(w, { type: BOARD_OPEN, ...c }).ok, false); assert.equal(validateCommand(w, { type: BOARD_CLOSE, end: 'cheated' }).ok, false);
  const free = w.people.filter(x => boardIssue(w, x.id) === ''); for (const x of w.people) if (x.household !== HOUSE && x.where === 'town') changeTie(x, HOUSE, 60); let n = 0; for (const x of w.people) if (boardIssue(w, x.id) === '' && sit(w, x.id).ok) { rise(w, 'lost'); n++; } assert.ok(free.length && n >= 1 && n <= 4, `${n} games in one day`);
  assert.ok(LEVELS.includes(strengthOf(w, p.id, 'latrunculi'))); p.skills.war = p.skills.law = 100; assert.equal(strengthOf(w, p.id, 'latrunculi'), 'hard'); p.skills.war = p.skills.law = 5; assert.equal(strengthOf(w, p.id, 'latrunculi'), 'easy');
});
test('abroad your host plays once in a visit, in a town, a port and at Rome', () => {
  for (const [to, read] of [[1, w => w.neighbors[1].trust], [4, w => w.settlement.world.repute], [ROME, w => w.settlement.realm.rome.friends[0].favour]]) {
    const w = freeTown('colony'); w.peers.visit = { to, left: 0, arrive: 1, home: null, done: [], cargo: null }; advance(w, 1); const before = read(w); assert.equal(boardIssue(w, HOST), ''); assert.ok(rivalOf(w, HOST).name.length > 3); assert.ok(sit(w, HOST, 'latrunculi').ok); assert.ok(rise(w, 'won').ok); assert.equal(read(w), Math.min(100, before + 2), String(to)); assert.match(boardIssue(w, HOST), /You have played/);
  }
});
test('a campaign with games in it is saved, read and replayed the same', () => {
  const w = startCampaign('cosa-218'), p = friendOf(w); sit(w, p.id); rise(w, 'won'); advance(w, 40); sit(w, p.id, 'latrunculi'); rise(w, 'drawn'); advance(w, 20); assert.equal(stateHash(loadWorld(saveWorld(w))), stateHash(w)); assert.equal(stateHash(playReplay(exportReplay(w))), stateHash(w));
});
