// Knucklebones, flashing fingers and the gladiators: what their rules say in the cases that matter, that no coin is lost or made, that the
// better opponent is the better opponent, and that a show well matched is a better show.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../src/pastimes/tali.js';
import * as M from '../src/pastimes/micare.js';
import * as D from '../src/pastimes/duel.js';
import { PASTIMES } from '../src/pastimes/lore.js';
import { BOARD_GAMES, LEVELS } from '../src/boards/lore.js';
import { POSTERS } from '../src/stage-plates.js';

const near = (a, b, by, what = '') => assert.ok(Math.abs(a - b) <= by, `${what} ${a} is not within ${by} of ${b}`), total = s => s.purse.reduce((a, b) => a + b, 0) + T.pot(s), share = (n, once) => { let won = 0; for (let i = 0; i < n; i++) won += once(i); return won / n; };

// ── Knucklebones ──
test('bones: a dog and a six cost a coin each, and Venus takes what lies there', () => {
  const s = T.begin(), a = T.cast(s, [1, 6, 3, 3]); assert.equal(a.paid, 2); assert.deepEqual(a.state.purse, [28, 30, 30]); assert.equal(T.pot(a.state), 2); assert.ok(T.mayThrow(a.state));
  const v = T.cast(T.pass(a.state), [6, 3, 1, 4]); assert.equal(v.won, 2); assert.equal(v.paid, 0, 'the dog and the six in Venus cost nothing'); assert.deepEqual(v.state.purse, [28, 32, 30]); assert.equal(T.pot(v.state), 0); assert.ok(!T.mayThrow(v.state), 'the bones go on after Venus');
  assert.deepEqual([[1, 3, 4, 6], [1, 1, 1, 1], [1, 1, 3, 6], [4, 4, 4, 4], [3, 3, 4, 1]].map(T.nameOf), ['Venus', 'Four vultures', 'Dogs', 'Four of a kind', '']);
});
test('bones: three throws at most, a poor man pays what he has, and the bones pass over whoever has nothing', () => {
  let s = T.begin(); for (let i = 0; i < T.THROWS; i++) { assert.ok(T.mayThrow(s)); s = T.cast(s, [3, 3, 4, 4]).state; } assert.ok(!T.mayThrow(s));
  const poor = T.cast({ ...T.begin(), purse: [2, 0, 30] }, [1, 1, 1, 6]); assert.equal(poor.paid, 2); assert.deepEqual(poor.state.purse, [0, 0, 30]); assert.equal(T.pass({ ...T.begin(), purse: [2, 0, 30] }).turn, 2); assert.equal(T.outcome(poor.state).why, 'broke');
});
test('bones: the chances are those of the faces, and the throws of a long evening agree with them', () => {
  near(T.CHANCES.venus + T.CHANCES.pays.reduce((a, b) => a + b), 1, 1e-12); near(T.CHANCES.venus, 24 * .12 * .39 * .37 * .12, 1e-12); const random = D.chance(9); near(share(60000, () => T.isVenus(T.roll(random))), T.CHANCES.venus, .004); assert.ok(T.EVEN > 12 && T.EVEN < 25);
});
test('bones: at a knock whoever sweeps loses nothing; one knock in three costs four times the stake', () => {
  assert.equal(T.knocks(T.begin()), 0, 'nobody knocks at the Saturnalia'); let s = T.begin({ risky: true }); s = T.cast(s, [1, 1, 6, 3]).state; assert.ok(T.knocks(s) > 0 && T.knocks(s) <= .09);
  assert.deepEqual(T.sweep(s).purse, [30, 30, 30]); assert.equal(T.playOn(s, false), s); const caught = T.playOn(s, true); assert.deepEqual(caught.purse, [15, 26, 26]); assert.equal(T.pot(caught), 0); assert.equal(T.outcome(caught).why, 'raid');
});
/** An evening between players of these nerves; what each has won. */
function evening(nerves, random, first) {
  let s = T.begin({ players: nerves.length, first }); const all = total(s);
  for (;;) { do { s = T.cast(s, T.roll(random)).state; assert.equal(total(s), all, 'no coin is lost or made'); } while (!T.outcome(s) && T.think(s, { nerve: nerves[s.turn] }, random)); const end = T.outcome(s); if (end) return end.purse.map(p => p - 30); s = T.pass(s); }
}
test('bones: whoever reckons wins from whoever does not, and an evening comes to an end', () => {
  const random = D.chance(4); for (const nerves of [[1, 0, 0], [2, 0, 0], [2, 1, 1]]) { const won = [0, 0, 0], n = 3000; for (let i = 0; i < n; i++) evening(nerves, random, i % 3).forEach((x, k) => { won[k] += x / n; }); assert.ok(won[0] > (won[1] + won[2]) / 2 + .5, `${nerves}: ${won}`); }
});

// ── Flashing fingers ──
test('fingers: whoever calls the sum has the point, and nobody when both or neither do', () => {
  assert.deepEqual([M.point(3, 2, 5, 6), M.point(3, 2, 6, 5), M.point(3, 2, 5, 5), M.point(3, 2, 4, 6)], [0, 1, -1, -1]); assert.deepEqual(M.sums(4), [5, 6, 7, 8, 9]);
  let s = M.begin(); for (let i = 0; i < M.GOAL; i++) { assert.equal(M.outcome(s), null); s = M.play(s, [{ fingers: 1, call: 3 }, { fingers: 2, call: 7 }]).state; } assert.deepEqual(M.outcome(s), { winner: 0 });
});
test('fingers in the dark: a believed lie counts, a lie by lamplight gives the point away, and doubt wrongly cast costs one more', () => {
  const s = M.begin({ dark: true }), hands = [{ fingers: 3, call: 6 }, { fingers: 2, call: 9 }]; assert.equal(M.teller(s), 0);
  assert.deepEqual(M.playDark(s, hands, 4, false).state.score, [1, 0], 'he said four, and was believed'); const caught = M.playDark(s, hands, 4, true); assert.ok(caught.lied); assert.deepEqual(caught.state.score, [0, 1]); assert.equal(caught.state.lies[0], 1); assert.equal(M.teller(caught.state), 1);
  const honest = [{ fingers: 4, call: 6 }, { fingers: 2, call: 9 }]; assert.deepEqual(M.playDark(s, honest, 4, false).state.score, [1, 0]); assert.deepEqual(M.playDark(s, honest, 4, true).state.score, [2, 0]);
});
test('fingers: his calls can be true, he lies only where it pays, and doubts only what would cost him', () => {
  const random = D.chance(21); let s = M.begin({ dark: true });
  for (let i = 0; i < 600; i++) {
    const a = { fingers: 1 + i % 5, call: 2 + i % 9 }, b = M.think(s, PASTIMES.micare.levels[LEVELS[i % 3]], random); assert.ok(b.fingers >= 1 && b.fingers <= 5 && b.call > b.fingers && b.call <= b.fingers + 5);
    const said = M.claim(s, [a, b], { lies: 1 }, random); if (said !== b.fingers) { assert.equal(a.fingers + said, b.call); assert.ok(said >= 1 && said <= 5); } if (M.doubt(s, [a, b], a.fingers, { lamp: 1 }, random)) assert.equal(M.point(a.fingers, b.fingers, a.call, b.call), 0); s = M.playDark(s, [a, b], M.teller(s) ? said : a.fingers, false).state;
  }
});
/** How often he beats a hand that shows `habit(last)` and calls at random. */
const beats = (level, habit, random) => share(500, () => { let s = M.begin(); while (!M.outcome(s)) { const fingers = habit(s.heard.at(-1)?.[0], random); s = M.play(s, [{ fingers, call: fingers + 1 + Math.floor(random() * 5) }, M.think(s, PASTIMES.micare.levels[level], random)]).state; } return M.outcome(s).winner; });
test('fingers: whoever never shows the same twice is read, better by the better reader, and pure chance by nobody', () => {
  const random = D.chance(33), never = (last, r) => { let n; do n = 1 + Math.floor(r() * 5); while (n === last || n === 5 && r() < .6); return n; }, [easy, normal, hard] = LEVELS.map(l => beats(l, never, random)); near(easy, .5, .09); assert.ok(normal > .55 && hard > normal + .03, `${easy} ${normal} ${hard}`); near(beats('hard', (_, r) => 1 + Math.floor(r() * 5), random), .5, .09);
});

// ── Gladiators ──
const bout = (seed, men) => { const d = D.createDuel({ seed, men }); D.fightOut(d); return d; }, wins = (a, b, n = 160) => share(n, i => bout(i + 1, [a, b]).over.winner === 0);
test('gladiators: the same seed is the same fight, inside the ropes, and it ends', () => {
  const men = [{ arms: 'samnis', skill: .6 }, { arms: 'gallus', skill: .5 }], [a, b] = [bout(5, men), bout(5, men)]; assert.deepEqual([a.time, a.over, a.men[0].health], [b.time, b.over, b.men[0].health]);
  for (let seed = 1; seed < 40; seed++) { const d = D.createDuel({ seed, men }); while (!d.over) { D.step(d); assert.ok(d.time < 400); for (const f of d.men) { assert.ok(Math.hypot(f.x, f.z) <= D.RING + .01); for (const k of ['health', 'breath', 'favour']) assert.ok(f[k] >= 0 && f[k] <= 100, k); } } if (d.over.loser >= 0) assert.equal(d.men[d.over.loser].health, 0); }
});
test('gladiators: a shield raised at the last moment throws the blade aside; one raised early only stops it; a shove opens it', () => {
  /** He strikes at a man who does `ward(d)`; everything that happened until the first blow was over. */
  const meet = (ward, act = 'strike') => { const d = D.createDuel({ seed: 3, men: [{ arms: 'samnis' }, { arms: 'samnis' }] }), none = { step: 0, strike: false, shield: false, shove: false }; d.men[0].x = act === 'shove' ? -.42 : -.6; d.men[1].x = -d.men[0].x; const heard = []; for (let i = 0; i < 260 && !heard.some(e => /parry|block|blow|shove|miss/.test(e.kind)); i++) { D.step(d, [{ ...none, [act]: d.count <= 0 && i % 60 < 4 }, { ...none, shield: ward(d) }]); heard.push(...d.events.splice(0)); } return { d, kinds: heard.map(e => e.kind) }; };
  const late = meet(d => { const f = d.men[0]; return D.phase(f) === 'wind' && f.t > D.windOf(f) - .1 || D.phase(f) === 'hit'; }); assert.ok(late.kinds.includes('parry'), late.kinds.join()); assert.equal(late.d.men[1].health, 100); assert.equal(late.d.men[0].act, 'reel');
  const early = meet(() => true); assert.ok(early.kinds.includes('block'), early.kinds.join()); assert.ok(early.d.men[1].breath < 100); const open = meet(() => false); assert.ok(open.kinds.includes('blow')); assert.ok(open.d.men[1].health < 100); const shoved = meet(() => true, 'shove'); assert.ok(shoved.kinds.includes('shove'), shoved.kinds.join()); assert.equal(shoved.d.men[1].act, 'reel');
});
test('gladiators: no arms are hopeless against others, and practice tells', () => {
  for (const [a, b] of [['samnis', 'gallus'], ['samnis', 'thraex'], ['gallus', 'thraex']]) near(wins({ arms: a, skill: .5 }, { arms: b, skill: .5 }), .5, .2, `${a} against ${b}`); for (const arms of D.KINDS) assert.ok(wins({ arms, skill: .85 }, { arms, skill: .2 }) > .66, arms);
});
test('gladiators: only the long blade bends, and is straightened again', () => {
  const seen = { samnis: 0, gallus: 0, thraex: 0 }; let mended = 0; for (let i = 0; i < 60; i++) { const men = [{ arms: D.KINDS[i % 3], skill: .5 }, { arms: D.KINDS[(i + 1) % 3], skill: .5 }], d = bout(i + 1, men); for (const e of d.events) { if (e.kind === 'bend') seen[men[e.who].arms]++; mended += e.kind === 'mend'; } } assert.ok(seen.gallus > 10); assert.equal(seen.samnis + seen.thraex, 0); assert.ok(mended > 5);
});
test('gladiators: a troop is two of each kind, and men well matched make the better show', () => {
  const shows = order => { let good = 0; for (let seed = 1; seed <= 60; seed++) { const men = order(D.troopOf(seed).sort((a, b) => a.fights - b.fights)); let talk = 0; for (let k = 0; k < 3; k++) { const d = bout(seed * 7 + k, men.slice(k * 2, k * 2 + 2)); talk += D.talkOf(d, d.over.loser < 0 ? null : D.wantsMercy(d)); } good += D.verdictOf(talk) === 'won'; } return good / 60; };
  const troop = D.troopOf(8); for (const k of D.KINDS) assert.equal(troop.filter(m => m.arms === k).length, 2); assert.equal(new Set(troop.map(m => m.name)).size, 6); assert.ok(shows(m => m) > shows(([a, b, c, d, e, f]) => [a, f, b, e, c, d]) + .25);
  const d = bout(2, troop.slice(0, 2)); if (d.over.loser >= 0) assert.ok(D.talkOf(d, D.wantsMercy(d)) > D.talkOf(d, !D.wantsMercy(d)), 'the benches like to be heard');
});

// ── In words ──
test('every pastime has its picture, its three partners and rules that say where they come from', () => {
  for (const [id, g] of Object.entries({ ...BOARD_GAMES, ...PASTIMES })) { assert.match(POSTERS[id], /^data:image\/webp/, id); for (const k of ['name', 'latin', 'kind', 'text', 'source']) assert.ok(g[k], `${id}.${k}`); assert.ok(g.how.length > 2); for (const r of g.how) { assert.ok(['attested', 'inferred', 'invented'].includes(r.mark.toLowerCase()), r.mark); assert.ok(r.text && r.from !== undefined); } }
  for (const g of Object.values(PASTIMES)) assert.deepEqual(Object.keys(g.levels), [...LEVELS]);
});
