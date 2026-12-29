// Knucklebones for money. Four bones are thrown; a dog (one) or a six costs a coin into the middle for each bone that shows it, and
// whoever throws Venus, four faces and no two alike, takes everything that lies there. So Augustus played with his guests (Suetonius,
// Augustus 71.2). That a man may go on throwing, up to three times, before he hands the bones on is ours: without it there is nothing to decide.

/** The faces a bone can come to rest on, and how often it does: the two broad ones about three times as often as the narrow. */
export const FACES = Object.freeze([1, 3, 4, 6]);
const OFTEN = [.12, .39, .37, .12], BONES = 4;
export const THROWS = 3;
const dear = v => v === 1 || v === 6;
export const isVenus = bones => new Set(bones).size === BONES;
/** What a throw is called. */
export const nameOf = bones => isVenus(bones) ? 'Venus' : bones.every(v => v === 1) ? 'Four vultures' : bones.filter(v => v === 1).length > 1 ? 'Dogs' : bones.every(v => v === bones[0]) ? 'Four of a kind' : '';
export const costOf = bones => bones.filter(dear).length;
export const roll = random => Array.from({ length: BONES }, () => { let r = random(), i = 0; while (i < 3 && (r -= OFTEN[i]) >= 0) i++; return FACES[i]; });

/** Every throw by what it does: the share of Venus, and of paying 0 to 4 coins without her. */
export const CHANCES = (() => {
  const pays = Array(BONES + 1).fill(0); let venus = 0;
  for (let n = 0; n < 256; n++) { const at = Array.from({ length: BONES }, (_, k) => n >> 2 * k & 3), p = at.reduce((q, i) => q * OFTEN[i], 1), bones = at.map(i => FACES[i]); if (isVenus(bones)) venus += p; else pays[costOf(bones)] += p; }
  return Object.freeze({ venus, pays: Object.freeze(pays) });
})();

/** `put` is what each has paid into the middle since it was last taken; `risky` when the game is against the law of the day. */
export const begin = ({ players = 3, purse = 30, rounds = 3, first = 0, risky = false } = {}) => ({ purse: Array(players).fill(purse), brought: purse, put: Array(players).fill(0), turn: first, thrown: 0, taken: 0, rounds, risky, raided: false });
export const pot = s => s.put.reduce((a, b) => a + b, 0);
/** The bones as they fell, for whoever threw them. He who cannot pay puts in what he has. */
export function cast(s, bones) {
  const purse = [...s.purse], put = [...s.put], who = s.turn;
  if (isVenus(bones)) { const won = pot(s); purse[who] += won; return { state: { ...s, purse, put: put.fill(0), thrown: THROWS, taken: s.taken + 1 }, won, paid: 0 }; }
  const paid = Math.min(costOf(bones), purse[who]); purse[who] -= paid; put[who] += paid; return { state: { ...s, purse, put, thrown: s.thrown + 1 }, won: 0, paid };
}
/** Whoever has thrown may throw again as long as he has throws and coins left. */
export const mayThrow = s => s.thrown < THROWS && s.purse[s.turn] > 0;
/** The bones go to the next who still has something to lose. */
export function pass(s) { let turn = s.turn; do turn = (turn + 1) % s.purse.length; while (!s.purse[turn]); return { ...s, turn, thrown: 0 }; }

// ── A knock at the door ──
/** The chance of a knock after a throw in a back room: the more lies in the middle, the louder it is there. */
export const knocks = s => s.risky ? Math.min(.09, .018 + pot(s) * .0024) : 0;
/** One knock in three is the aedile's man. */
export const RAID = 1 / 3, FINE = 4;
/** The bones vanish into a sleeve, and everybody takes back what he put in. */
export const sweep = s => ({ ...s, purse: s.purse.map((p, i) => p + s.put[i]), put: s.put.map(() => 0) });
/** They play on. If it was the aedile's man, what lies there is gone, and each owes four times what he staked. */
export const playOn = (s, raid) => raid ? { ...s, raided: true, purse: s.purse.map((p, i) => Math.max(0, p - FINE * Math.max(1, s.put[i]))), put: s.put.map(() => 0) } : s;

/** Over when Venus has come often enough, when the law came in, or when you or all the others have nothing left: whoever remains takes what lies there. The fullest purse has won. */
export function outcome(s) {
  const left = s.purse.flatMap((p, i) => p ? [i] : []), why = s.raided ? 'raid' : s.taken >= s.rounds ? 'venus' : !s.purse[0] || left.length < 2 ? 'broke' : null; if (!why) return null;
  const purse = left.length === 1 ? s.purse.map((p, i) => i === left[0] ? p + pot(s) : p) : s.purse, most = Math.max(...purse), first = purse.flatMap((p, i) => p === most ? [i] : []); return { why, purse, winner: first.length === 1 ? first[0] : -1 };
}

// ── The others at the table ──
const DEEP = 90, WORTH = new Map();
/**
 * What the game is worth to everybody round the table before a throw, for every sum in the middle and every throw of a turn, if all play
 * as well as can be. Found by going over the table until it no longer changes; a turn handed on is the same game seen from the next seat.
 */
function worth(players) {
  if (WORTH.has(players)) return WORTH.get(players);
  const at = (p, k) => (Math.min(p, DEEP) * THROWS + k) * players, v = new Float64Array((DEEP + 1) * THROWS * players), again = new Uint8Array((DEEP + 1) * THROWS), { venus, pays } = CHANCES;
  for (let change = 1; change > 1e-7;) {
    change = 0;
    for (let p = DEEP; p >= 0; p--) for (let k = THROWS - 1; k >= 0; k--) {
      const here = at(p, k), sum = new Float64Array(players); sum[0] = venus * p;
      pays.forEach((share, c) => { const q = Math.min(p + c, DEEP), on = at(q, k + 1), next = at(q, 0), more = k + 1 < THROWS && v[on] > v[next + players - 1]; again[q * THROWS + k] = +more; for (let j = 0; j < players; j++) sum[j] += share * (more ? v[on + j] : v[next + (j - 1 + players) % players]); sum[0] -= share * c; });
      for (let j = 0; j < players; j++) { change = Math.max(change, Math.abs(sum[j] - v[here + j])); v[here + j] = sum[j]; }
    }
  }
  const told = { again: (p, k) => !!again[Math.min(p, DEEP) * THROWS + k - 1] }; WORTH.set(players, told); return told;
}
/** Whether to throw again, after the first throw of a turn. `nerve` 0 goes by his feelings, 1 by the sum that pays for a throw, 2 reckons with the others as well. */
export function think(s, { nerve }, random = Math.random) {
  if (!mayThrow(s)) return false; const p = pot(s);
  if (nerve === 2) return worth(s.purse.length).again(p, s.thrown);
  if (nerve === 1) return p * CHANCES.venus > costPer;
  return random() < .2 + p / 60;
}
const costPer = CHANCES.pays.reduce((a, share, c) => a + share * c, 0);
/** The sum in the middle from which another throw pays for itself. */
export const EVEN = Math.ceil(costPer / CHANCES.venus);
