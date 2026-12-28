// Two armed men on the sand: what they carry, what it lets them do, and how they think. Nothing is drawn here (munus-ui.js, stage/munus-scene.js).
// Metres and seconds; the fight goes on in steps of a sixtieth, and the same hands with the same seed give the same fight.
//
// The three kinds are those that writers of the Republic or the wars of the time vouch for. The Samnite has the long shield and one greave of
// Livy 9.40. The Gaul has the long blade without a point that Polybius describes (2.30, 2.33): good for a cut, useless too near, and apt to bend.
// The Thracian has the small shield and the curved blade that reaches round another man's.

export const STEP = 1 / 60, RING = 5.4;
/** `reach` to the point of the blade, `near` where it begins to lose its force; `wind`, `heavy` and `rest` are seconds before and after a blow; `stop` is the share of a blow the shield keeps out, `thrust` how far a blow drives the other man back. */
export const ARMS = Object.freeze({
  samnis: { name: 'The Samnite', latin: 'Samnis', text: 'A long shield, a short sword, one greave. Slow and hard to open.', reach: 1.42, near: .72, wind: .46, heavy: .9, rest: .42, blow: 9.6, stop: .97, burden: 1, skin: .95, pace: 1.6, thrust: .16 },
  gallus: { name: 'The Gaul', latin: 'Gallus', text: 'A long blade that only cuts. Far reach, great force, and it can bend.', reach: 1.88, near: 1.02, wind: .56, heavy: 1.02, rest: .48, blow: 13, stop: .92, burden: 1, skin: 1, pace: 1.8, thrust: .34, bends: .26 },
  thraex: { name: 'The Thracian', latin: 'Thraex', text: 'A small shield, two greaves, a curved blade. Quick, and it reaches round.', reach: 1.24, near: .5, wind: .39, heavy: .78, rest: .36, blow: 7.8, stop: .85, burden: 1, skin: 1.16, pace: 2, thrust: .12, hooks: .16 }
});
export const KINDS = Object.freeze(Object.keys(ARMS));
const SHOVE = { reach: 1.02, wind: .24, rest: .42, cost: 13 }, PARRY = .17, HOLD = .17, HIT = .1, CLOSE = .72, { min, max, hypot, abs, cos, sin } = Math;
const clamp = (v, a = 0, b = 1) => max(a, min(b, v));

/** The same chance for the same seed. */
export const chance = seed => { let s = seed >>> 0 || 1; return () => { s = Math.imul(s ^ s >>> 15, 1 | s); s ^= s + Math.imul(s ^ s >>> 7, 61 | s); return ((s ^ s >>> 14) >>> 0) / 4294967296; }; };
/** `men` are two of { arms, skill, name, tempo }: `skill` 0 to 1 makes his own mind better, `tempo` above 1 slows his hands. */
export function createDuel({ seed = 1, men }) {
  const fighter = (m, i) => ({ id: i, name: m.name, arms: m.arms, kit: ARMS[m.arms], skill: m.skill ?? .5, tempo: m.tempo ?? 1, x: i ? 2.1 : -2.1, z: 0, act: 'ready', t: 0, turn: 0, heavy: false, struck: false, hurt: 0, health: 100, breath: 100, favour: 42, bent: false, shield: false, raised: 9, still: 0, mind: { act: -1, saw: -1, plan: null, when: 0, wait: .5, step: 0, cover: false, holding: 0, blocked: .4 }, ask: null, stun: 0, pace: 0, was: {} });
  return { time: 0, random: chance(seed * 7919 + 13), men: men.map(fighter), events: [], over: null, idle: 0, count: 1.6, drift: 0, sway: seed % 7 };
}
export const gap = d => hypot(d.men[1].x - d.men[0].x, d.men[1].z - d.men[0].z);
/** How long he draws back before the blow falls: longer when he is out of breath. */
export const windOf = f => (f.act === 'shove' ? SHOVE.wind : f.heavy ? f.kit.heavy : f.kit.wind) * f.tempo * (f.breath < 18 ? 1.3 : 1);
const restOf = f => (f.act === 'shove' ? SHOVE.rest : f.kit.rest * (f.heavy ? 1.35 : 1)) * (f.breath < 18 ? 1.25 : 1);
/** Where he is in what he does: 'wind', 'hit', 'rest', or nothing when his hands are free. */
export const phase = f => f.act !== 'strike' && f.act !== 'shove' ? '' : f.t < windOf(f) ? 'wind' : f.t < windOf(f) + HIT ? 'hit' : 'rest';
const free = f => f.act === 'ready', begin = (f, act, t = 0) => { f.act = act; f.t = t; f.turn++; f.struck = false; };
const please = (f, n) => { f.favour = clamp(f.favour + n * (n > 0 ? (110 - f.favour) / 70 : 1), 0, 100); }, tire = (f, n) => { f.breath = max(0, f.breath - n * f.kit.burden); f.still = 0; };

/** A blow arrives. */
function land(d, a, b) {
  const { kit } = a, g = gap(d), shove = a.act === 'shove', reach = shove ? SHOVE.reach : kit.reach; a.struck = true;
  if (g > reach + .06 || b.act === 'fallen') { d.events.push({ kind: 'miss', who: a.id }); return; }
  d.idle = 0;
  if (shove) {
    const heavy = phase(b) === 'hit' ? .35 : 1; push(d, b, a, .75 * heavy); if (heavy === 1) { begin(b, 'reel'); b.stun = b.shield ? .62 : .44; b.shield = false; } tire(b, 7); please(a, 1); d.events.push({ kind: 'shove', who: a.id, broke: heavy === 1 }); return;
  }
  const cramped = g < kit.near ? .5 : 1, force = kit.blow * (a.heavy ? 1.75 : 1) * cramped * (a.bent ? .45 : 1) * (.92 + .16 * d.random());
  if (b.shield && (b.act === 'ready' || b.act === 'guard')) {
    // Raised at the last moment, the shield throws the blade aside and leaves him open.
    if (b.raised < PARRY) { begin(a, 'reel'); a.stun = .66; please(b, 4); b.breath = min(100, b.breath + 6); d.events.push({ kind: 'parry', who: b.id }); bend(d, a, .5); return; }
    const cost = force * (a.heavy ? 1.5 : 1) * .72, spent = b.breath < cost; tire(b, cost); b.mind.blocked += (1 - b.mind.blocked) * .2;
    const past = force * (1 - b.kit.stop) + (kit.hooks && g < 1 ? force * kit.hooks : 0) + (spent ? force * .45 : 0); if (spent) { begin(b, 'reel'); b.stun = .5; b.shield = false; }
    if (past > 1.5) wound(d, b, past); please(b, .7); d.events.push({ kind: 'block', who: b.id, power: force / 20, spent, past: past > 1.5 }); push(d, b, a, a.heavy ? .28 : .12); a.mind.blocked += (1 - a.mind.blocked) * .25; bend(d, a, a.heavy ? 1 : .5); return;
  }
  a.mind.blocked *= .8; const open = phase(b) === 'wind' ? 1.2 : b.act === 'reel' ? 1.12 : 1, power = force * open; wound(d, b, power); please(a, a.heavy ? 4.5 : 2.6); please(b, -.9); push(d, b, a, kit.thrust * (a.heavy ? 2 : 1)); d.events.push({ kind: 'blow', who: a.id, power: power / 20, heavy: a.heavy });
  if (b.health > 0 && (a.heavy || phase(b) === 'wind')) { begin(b, 'reel'); b.stun = a.heavy ? .5 : .3; b.shield = false; }
}
function wound(d, b, n) { b.health = max(0, b.health - n * b.kit.skin); b.hurt = .35; if (!b.health && !d.over) { begin(b, 'yield'); b.shield = false; d.over = { loser: b.id, winner: 1 - b.id, time: d.time }; d.events.push({ kind: 'yield', who: b.id }); } }
/** The long blade that only cuts bends on a shield, and has to be straightened under the foot (Polybius 2.33). */
function bend(d, a, share) { if (a.kit.bends && !a.bent && d.random() < a.kit.bends * share) { a.bent = true; d.events.push({ kind: 'bend', who: a.id }); } }
function push(d, b, a, far) { const g = gap(d) || 1; b.x += (b.x - a.x) / g * far; b.z += (b.z - a.z) / g * far; }

/** One sixtieth of a second. `hands` are two of { step: −1 back to 1 forward, strike, shield, shove }, held or not; null leaves a man to his own mind. */
export function step(d, hands = [null, null]) {
  d.time += STEP; if (d.count > 0) { d.count -= STEP; if (d.count <= 0) d.events.push({ kind: 'begin' }); return; }
  const [a, b] = d.men, will = d.over ? [REST, REST] : d.men.map((f, i) => hands[i] ?? mind(d, f, d.men[1 - i])); d.idle += STEP;
  // Neither has the first word: they take it by turns.
  const lead = Math.round(d.time / STEP) & 1; for (const i of [lead, 1 - lead]) {
    const f = d.men[i], foe = d.men[1 - i], w = will[i], was = f.was, spent = f.breath < 18, g = gap(d) || 1, ux = (foe.x - f.x) / g, uz = (foe.z - f.z) / g; f.t += STEP; f.hurt = max(0, f.hurt - STEP); f.still += STEP;
    if (f.act === 'yield' || f.act === 'won') { f.was = w; f.pace = f.act === 'won' && g < 2.3 && f.t > .3 ? -1.1 : 0; f.x += ux * f.pace * STEP; f.z += uz * f.pace * STEP; continue; }
    if (d.over && free(f)) begin(f, 'won');
    // A blow asked for a moment too soon is given as soon as the hands are free.
    if (w.strike && !was.strike) f.ask = ['strike', d.time]; if (w.shove && !was.shove) f.ask = ['shove', d.time];
    if (f.act === 'reel' && f.t >= f.stun || (f.act === 'strike' || f.act === 'shove') && f.t >= windOf(f) + HIT + restOf(f) || f.act === 'mend' && f.t >= 1.05) { if (f.act === 'mend') { f.bent = false; d.events.push({ kind: 'mend', who: f.id }); } begin(f, 'ready'); }
    if (free(f) && f.ask && d.time - f.ask[1] < .28) { const [act] = f.ask, cost = act === 'shove' ? SHOVE.cost : 11; if (f.breath > 4) { begin(f, act); f.heavy = false; f.shield = false; tire(f, cost); } else d.events.push({ kind: 'blown', who: f.id }); f.ask = null; }
    if (f.act === 'strike' && !f.heavy && w.strike && f.t >= HOLD && f.t < HOLD + STEP * 1.5) { f.heavy = true; tire(f, 10); }
    const up = free(f) && !!w.shield; if (up && !f.shield) f.raised = 0; else if (up) f.raised += STEP; f.shield = up;
    if (free(f) && f.bent && !up && !w.step && f.t > .3 && g > foe.kit.reach + .55) begin(f, 'mend');
    // He closes in with the blow itself, and is slow behind a raised shield.
    const now = phase(f), go = now === 'wind' && f.act === 'strike' ? clamp((g - f.kit.reach * .86) * 3, 0, .7) : now === 'hit' ? (g > CLOSE + .25 ? 1.25 : 0) : now === 'rest' ? min(0, w.step) * .4 : f.act === 'shove' ? 1.3 : f.act === 'reel' ? -.25 : f.act === 'mend' ? 0 : w.step * (w.step < 0 ? .84 : 1);
    const v = f.kit.pace * go * (up ? .58 : 1) * (spent ? .72 : 1), room = max(0, (g - CLOSE) / STEP); f.pace = min(v, room); f.x += ux * f.pace * STEP; f.z += uz * f.pace * STEP;
    if (phase(f) === 'hit' && !f.struck) land(d, f, foe);
    if (free(f) || f.act === 'mend') f.breath = min(100, f.breath + STEP * (up ? 4 : abs(w.step) > .1 ? 10 : 16) * (f.still > .45 ? 1 : .35)); f.was = { ...w };
  }
  // They circle one another a little, as men do who look for an opening, and nobody leaves the sand.
  const g = gap(d) || 1, mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2; d.drift += (.2 * sin(d.time * .33 + d.sway) - d.drift) * STEP; const turn = d.over ? 0 : d.drift * STEP * (g > 1 ? 1 : .4), c = cos(turn), s = sin(turn);
  for (const f of d.men) { const x = f.x - mx, z = f.z - mz; f.x = mx + x * c - z * s; f.z = mz + x * s + z * c; const r = hypot(f.x, f.z); f.rope = r > RING - .05; if (r > RING) { f.x *= RING / r; f.z *= RING / r; } }
  const [p, q] = d.men, near = gap(d); if (near < CLOSE) { const o = (CLOSE - near) / 2 / (near || 1), x = (q.x - p.x) * o, z = (q.z - p.z) * o; p.x -= x; p.z -= z; q.x += x; q.z += z; }
  // A crowd that sees nothing for a while says so.
  if (!d.over && d.idle > 5.5) { d.idle = 2.5; for (const f of d.men) please(f, -5); d.events.push({ kind: 'boo' }); }
  if (!d.over && d.time > 180) { d.over = { loser: -1, winner: -1, time: d.time }; d.events.push({ kind: 'stand' }); }
}
const REST = Object.freeze({ step: 0, strike: false, shield: false, shove: false });

/** What a man does by his own wits: he sees late, guesses distances, minds his breath, and learns how often his blows are kept out. */
function mind(d, f, foe) {
  const m = f.mind, r = d.random, s = f.skill, g = gap(d), out = { step: 0, strike: false, shield: false, shove: false }, now = phase(foe), theirs = foe.kit.reach, mine = f.kit.reach, danger = foe.act === 'strike' && now !== 'rest' && g < theirs + .5;
  const go = (step_, cover, wait) => { m.step = step_; m.cover = cover; m.wait = wait; };
  if (danger && foe.turn !== m.act && foe.t > .36 - .24 * s) {
    // A blow is seen coming, and once for each he makes up his mind.
    m.act = foe.turn; const left = windOf(foe) - foe.t, fine = r() < .06 + .42 * s; m.plan = r() < .5 + .48 * s ? f.breath < 20 || r() < (foe.heavy ? .4 : .14) ? 'away' : fine || left > PARRY ? 'shield' : null : r() < .5 ? 'trade' : null; m.when = fine ? windOf(foe) - PARRY * .65 : 0;
  }
  if (danger && m.act === foe.turn && m.plan && m.plan !== 'trade') { m.holding = 0; if (m.plan === 'away') out.step = -1; else out.shield = foe.t >= m.when; return out; }
  if (m.holding > 0) { m.holding -= STEP; out.strike = true; return out; }
  const far = g + (r() - .5) * .3 * (1 - s), open = foe.act === 'reel' || foe.act === 'mend' || now === 'rest' && foe.act !== 'ready';
  // An opening does not wait. Whoever sees it late has missed it.
  if (open && far < mine + .22 && f.breath > 12 && m.saw !== foe.turn && foe.t > .1) { m.saw = foe.turn; if (r() < .3 + .65 * s) { out.strike = true; if (foe.act === 'reel' && foe.stun - foe.t > .42 && r() < s) m.holding = HOLD + .05; go(0, r() < s, .35 + .4 * r()); return out; } }
  if ((m.wait -= STEP) > 0) { out.step = m.step > 0 && g < max(f.kit.near + .08, CLOSE + .1) ? 0 : m.step; out.shield = m.cover && g < theirs + .25 && f.breath > 15; return out; }
  if (f.bent && g < theirs + .75) { go(-1, r() < s, .3); return out; }
  if (f.breath < 34 - 8 * s) { go(far < theirs + .6 ? -1 : 0, r() < .3 + .3 * s, .4 + .4 * r()); return out; }
  if (foe.shield && foe.raised > .3 && far < SHOVE.reach + .2 && f.breath > 40 && r() < .3 + .35 * s) { out.shove = true; go(0, false, .4); return out; }
  if (far < mine + .08 && far > f.kit.near - .1 && r() < .62 - m.blocked * .3) { out.strike = true; if (r() < .1 + m.blocked * .3) m.holding = HOLD + .05; go(r() < .4 ? 0 : -1, r() < .4, (.5 + .8 * r()) * (1.15 - .4 * s)); return out; }
  // Too near for a long blade, or still too far for a short one; and now and then a step back, to draw the other on.
  if (far < f.kit.near + .05) go(-1, r() < .4, .2 + .2 * r()); else if (far > mine || foe.shield && f.kit.near < .8) go(1, r() < .4, .18 + .3 * r()); else go(r() < .45 ? -1 : 0, r() < .45, .25 + .45 * r());
  return out;
}

/** How well the crowd must think of a beaten man before it asks for him. */
const MERCY = 52;
/** Whether the giver lets a beaten man go: the crowd remembers how he stood. `mercy` is how the day has gone so far, −1 to 1. */
export const released = (d, mercy = 0) => { const f = d.men[d.over.loser]; return f.favour + mercy * 12 + (d.random() - .5) * 16 > MERCY; };
/** The whole fight at once, each left to his own mind. */
export function fightOut(d) { while (!d.over) step(d); return d.over; }

// ── A show of three pairs ──
const NAMES = { samnis: ['Herius', 'Statius', 'Trebius', 'Pacius', 'Ovius', 'Minatus'], gallus: ['Cintus', 'Vepo', 'Brennos', 'Matugenos', 'Suadurix', 'Litavis'], thraex: ['Bithus', 'Dizalas', 'Sitas', 'Cotys', 'Muca', 'Teres'] };
/** Six men of a trainer's troop, two of each kind: { name, arms, fights, skill, worth }. The more fights, the better the man, and the dearer. */
export function troopOf(seed) {
  const r = chance(seed * 31 + 5), pick = list => list.splice(Math.floor(r() * list.length), 1)[0], fights = [0, 2, 5, 9, 14, 21].map(n => n + Math.floor(r() * 3)), kinds = [...KINDS, ...KINDS], names = Object.fromEntries(KINDS.map(k => [k, [...NAMES[k]]]));
  return kinds.map(arms => { const n = pick(fights); return { name: pick(names[arms]), arms, fights: n, skill: min(.92, .12 + n * .036), worth: 40 + n * 14 }; });
}
/** What the benches want for a beaten man. */
export const wantsMercy = d => d.men[d.over.loser].favour > MERCY;
/** What people say afterwards of a pair and of the giver's word: they praise a fight that could have gone either way between men of equal practice, and grumble when the giver goes against the benches. `spared` is null where nobody was beaten. */
export function talkOf(d, spared) {
  const [a, b] = d.men, liked = (a.favour + b.favour) / 2 - 52, close = d.over.loser < 0 ? 3 : 5 - d.men[d.over.winner].health / 9, uneven = Math.abs(a.skill - b.skill) * 10;
  return Math.round(liked / 4 + close - uneven + (spared === null ? 0 : spared === wantsMercy(d) ? 2 : -4));
}
/** How the day as a whole went down. */
export const verdictOf = talk => talk >= 12 ? 'won' : talk >= 4 ? 'drawn' : 'lost';
