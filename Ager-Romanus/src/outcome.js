// What an order would do at once, as far as somebody can tell who has not seen the lots. The same order is given in a few
// copies of the town in which the lots fall otherwise: what moves in every one of them is certain, and what moves only in
// some is told with its odds. The rules are tried and not repeated, so no page keeps a list of its own, and nothing that
// the player could not know is given away. Read-only: the town itself is never touched.
import { command, validateCommand } from './sim.js';
import { mapToLend, trialTown, trialWorld, untouched } from './trial-world.js';
import { ORDERS, hindrance, leaning, settleFor } from './polity/index.js';
import { firstFree, hoursOf, openCases, view } from './polity/desk.js';
import { contractOf } from './polity/contracts.js';
import { HOUSE, inTown, personOf, you } from './polity/state.js';
import { familyOf } from './view.js';
import { waterOf } from './water-measure.js';
import { poorFood } from './polity/purposes.js';
import { aimsFor } from './polity/aims.js';

/** How often an order is tried, and how often once the tries have disagreed. */
const TRIES = 5, MORE = 9, SEEDS = 2147483647;
/** The odds of a change that came every time, when others just like it did not: the lot fell on it, and need not. */
const DRAWN = 90;
/** How many answers are kept for one state of the town: more than any page asks for. */
const DIGEST = 512;

// ── What is looked at ──
/** The figures of one state of the town by key. A person is `p:` and his id, a district `d:`, a neighbour `n:`, a people beyond the border `b:`, a skill `s:`, a name for you `k:`. */
export function figures(w) {
  const g = w.constitution, rome = w.settlement.realm.rome, me = personOf(w, you(w)), own = familyOf(w), out = new Map([
    ['chest', w.treasury], ['store', w.grain], ['purse', own.wealth - own.debt], ['timber', w.timber], ['stone', w.stone], ['people', w.population],
    ['name', me?.standing ?? 0], ['rome', rome.influence], ['patron', rome.friends[0].favour], ['service', g.service], ['justice', g.justice], ['unrest', g.unrest.stage],
    ['price', w.price], ['bread', poorFood(w)], ['water', waterOf(w).share], ['labour', g.labourDays], ['men', w.settlement.realm.garrison], ['levy', w.activeLevy], ['roof', g.roof],
  ]);
  for (const p of w.people) if (p.household !== HOUSE) out.set(`p:${p.id}`, p.ties[HOUSE] ?? 0);
  for (const d of w.country) { out.set(`d:${d.id}`, d.mood); }
  w.neighbors.forEach((n, i) => out.set(`n:${i}`, n.trust)); w.settlement.realm.peoples.forEach((p, i) => out.set(`b:${i}`, p.temper));
  if (me) for (const [k, n] of Object.entries(me.skills)) out.set(`s:${k}`, n);
  for (const [k, n] of Object.entries(g.renown)) out.set(`k:${k}`, n);
  for (const g of aimsFor(w).goals) { const n = g.now(w); if (n !== null) out.set(`g:${g.id}`, n); }
  if (w.familia?.members.length) out.set('roofs', -Math.round(w.familia.members.reduce((n, m) => n + m.resentment, 0) / w.familia.members.length));
  return out;
}
/** What moved between two states: `[key, change]`, what stayed as it was left out. */
export const moves = (before, after) => { const out = []; for (const [k, v] of after) { const old = before.get(k); if (old !== undefined && old !== v) out.push([k, v - old]); } return out; };
/** As much of a town as is needed to say afterwards what has moved in it. */
export const snapshot = w => ({ figures: figures(w), obligations: w.obligations.map(({ id, settled }) => ({ id, settled })), desk: { cases: w.desk.cases.map(({ id }) => ({ id })) }, constitution: { motions: w.constitution.motions.map(({ id, decidedBy, pledges }) => ({ id, decidedBy, pledges: { ...pledges } })), decrees: w.constitution.decrees.map(({ id, decidedBy }) => ({ id, decidedBy })), agreements: { ...w.constitution.agreements }, shops: w.constitution.shops.map(({ tile }) => ({ tile })) } });
/** What has moved since a snapshot, in the shape of `outcome`. */
export const since = (w, was) => ({ ok: true, locked: false, parts: 0, day: w.day, moves: moves(was.figures, figures(w)).map(([key, n]) => ({ key, n, lo: n, hi: n, odds: 100 })), events: events(was, w).map(x => ({ ...x, odds: 100 })) });
/** Good turns that were promised or paid back, and matters that began, between two states of one town. */
function events(a, b) {
  const me = you(b), out = [], open = new Map(a.obligations.map(o => [o.id, o]));
  for (const o of b.obligations) {
    if (o.debtor !== me && o.creditor !== me) continue; const was = open.get(o.id), mine = o.debtor === me, who = mine ? o.creditor : o.debtor;
    if (!was && o.settled === null) out.push({ key: `t:${mine ? 'owe' : 'owed'}:${who}:${o.kind}`, turn: mine ? 'owe' : 'owed', who, what: o.kind, days: o.due === null ? null : o.due - b.day });
    else if (was && was.settled === null && o.settled !== null) out.push({ key: `t:paid:${who}:${o.kind}`, turn: mine ? 'quit' : 'spent', who, what: o.kind });
  }
  const known = new Set(a.desk.cases.map(c => c.id)); for (const c of b.desk.cases) if (!known.has(c.id) && c.state !== 'settled') out.push({ key: `c:${c.kind}`, matter: c.kind, title: view(b, c)?.title ?? '' });
  const put = new Set([...a.constitution.motions, ...a.constitution.decrees].map(m => m.id + (m.decidedBy ? 'd' : 'm'))); for (const m of [...b.constitution.motions, ...b.constitution.decrees]) if (!put.has(m.id + (m.decidedBy ? 'd' : 'm'))) out.push({ key: `m:${m.terms.purpose}`, purpose: m.terms.purpose, decreed: !!m.decidedBy });
  for (const m of b.constitution.motions) { const old = a.constitution.motions.find(x => x.id === m.id)?.pledges; if (old) for (const [id, side] of Object.entries(m.pledges)) if (Math.sign(old[id] ?? 0) !== Math.sign(side)) out.push({ key: `v:${m.id}:${id}`, voice: Math.sign(side), who: id }); }
  const doors = new Set(a.constitution.shops.map(s => s.tile)); for (const s of b.constitution.shops) if (!doors.has(s.tile)) out.push({ key: `s:${s.type}`, shop: s.type });
  const said = Object.keys(b.constitution.agreements).filter(id => !a.constitution.agreements[id]); for (const id of said) out.push({ key: `w:${id}`, word: true, who: id });
  return out;
}

// ── What a person on the spot does not know yet ──
/** A fact that the town keeps and that you have not seen: in each try it is another. */
const VEILED = Object.freeze({
  approval: (w, c, i) => { const x = contractOf(w, c.data.contract); if (x) x.flaw = i % 2 === 1; },
  letting: (w, c, i) => { const x = contractOf(w, c.data.contract); x?.bids?.forEach((b, k) => { b.flaw = (i + k) % 3 === 0; }); },
  legacy: (w, c, i) => { c.data.forged = i % 3 === 0; },
});
/** What is known to change a parcel is tried on whole copies from the beginning: these orders, and these matters when they are settled. */
const PARCELS = new Set(['approval', 'letting', 'petition', 'plot-wanted', 'polity.carry', 'polity.mend']);
const whole = (c, k) => !c.type.startsWith('polity.') || PARCELS.has(c.type) || PARCELS.has(k?.kind) && ['decide', 'write'].includes(c.way);

const kept = new WeakMap();
/** What is kept of one state of the town while it lasts: the answers, as a page is drawn many times, and the map that its light copies borrow. */
function memory(w) {
  const at = `${w.day}/${w.journal.length}/${w.nextEvent}`; let now = kept.get(w); if (now?.at !== at) kept.set(w, now = { at, answers: new Map(), map: null });
  return now;
}
/** What is gathered from several tries: what moved in each, and what began. */
function gathering(w) {
  const before = figures(w), tallies = new Map(), happened = new Map(); let runs = 0;
  return {
    add(trial) {
      runs++; for (const [key, n] of moves(before, figures(trial))) { if (!tallies.has(key)) tallies.set(key, []); tallies.get(key).push(n); }
      for (const x of events(w, trial)) { if (!happened.has(x.key)) happened.set(x.key, { ...x, times: 0 }); happened.get(x.key).times++; }
    },
    /** Whether the tries disagree; `ties`: also about who takes it to heart. */
    wavers: ties => [...tallies].some(([key, list]) => (ties || !key.startsWith('p:')) && (list.length !== runs || list.some(n => Math.abs(n - list[0]) > 1))) || [...happened.values()].some(x => x.times !== runs),
    told() {
      const middle = list => list.toSorted((a, b) => a - b)[list.length >> 1], kin = (key, list) => `${key.slice(0, 2)}${middle(list)}`, lots = new Set([...tallies].filter(([, list]) => list.length < runs).map(([key, list]) => kin(key, list)));
      return { moves: [...tallies].map(([key, list]) => ({ key, n: middle(list), lo: Math.min(...list, ...(list.length < runs ? [0] : [])), hi: Math.max(...list, ...(list.length < runs ? [0] : [])), odds: list.length < runs || !lots.has(kin(key, list)) ? Math.round(list.length * 100 / runs) : DRAWN })), events: [...happened.values()].map(({ times, ...x }) => ({ ...x, odds: Math.round(times * 100 / runs) })) };
    }
  };
}
/**
 * What an order would do: `{ ok, why, code, parts, day, moves, events }`. Each move is `{ key, n, lo, hi, odds }`: the usual change, the
 * least and the most, and in how many of a hundred tries it comes at all. Of a matter that somebody else decides, `plea` tells the rest:
 * `{ who, due, why, free, odds, moves, events }`: what stands in the way of it, how likely he is to do it without your word and with it, and what
 * would move if he did.
 */
export function outcome(w, c) {
  const known = recall(w, c); if (known) return known;
  const { answers } = memory(w), made = tried(w, c); if (answers.size >= DIGEST) answers.delete(answers.keys().next().value); answers.set(JSON.stringify(c), made); return made;
}
/** What is known of an order already, without trying it. */
export const recall = (w, c) => memory(w).answers.get(JSON.stringify(c)) ?? null;
/** An answer that is open only to somebody who has gone to see: it is shut, and what it would do is told all the same. */
const forWitness = (w, k, c) => !!k && !k.seen && c.way === 'decide' && !!view(w, k)?.options.find(o => o.id === c.option)?.present;
/**
 * An order given in a few copies of the town: what moved in them, `now` by the order and, where it asks something of somebody else, `then`
 * once he has done it, and his `odds` of doing it, before he had your word and with it.
 */
function attempts(w, c, k, { day, locked, asks }, copy) {
  const now = gathering(w), then = gathering(w), odds = [0, 0]; let runs = 0;
  // A full day has it set down for another: what it would do is asked of an empty one.
  const once = i => {
    const trial = copy(); trial.seed = (w.seed * 31 + 7919 * (i + 1)) % SEEDS; if (day !== w.day) trial.agenda = [];
    const mine = k && trial.desk.cases.find(x => x.id === k.id); if (k && !k.seen) VEILED[k.kind]?.(trial, mine, i); if (locked) mine.seen = true;
    const likely = () => leaning(trial, k.id).get(c.option) ?? 0, free = asks && likely();
    // A try that comes to grief says nothing.
    try { if (!command(trial, c).ok) return; runs++; now.add(trial); if (asks) { odds[0] += free; odds[1] += likely(); settleFor(trial, k.id, c.option); then.add(trial); } } catch { return; }
  };
  for (let i = 0; i < TRIES; i++) once(i);
  if (now.wavers(true) || then.wavers(false)) for (let i = TRIES; i < MORE; i++) once(i);
  return { runs, now, then, odds: odds.map(n => Math.round(n / (runs || 1))) };
}
function tried(w, c) {
  const k = c.type === 'polity.case' ? openCases(w).find(x => x.id === c.case) : null, check = validateCommand(w, c), shut = !check.ok, locked = shut && forWitness(w, k, c);
  if (shut && !locked) return { ok: false, locked, why: check.message ?? check.code, code: check.code, parts: 0, day: w.day, moves: [], events: [] };
  const own = ORDERS[c.type], me = you(w), parts = own ? own.parts(w, c) : hoursOf(w, c), day = parts && inTown(w, me) ? firstFree(w, me, parts) : w.day, state = { ok: !shut, locked, ...(shut ? { why: check.message ?? check.code, code: check.code } : {}), parts, day };
  const plea = !!k && c.way === 'write', why = plea ? hindrance(w, k.id, c.option) : null, terms = { day, locked, asks: plea && !why }, store = memory(w), borrowed = whole(c, k) ? null : store.map ??= mapToLend(w), entire = () => trialWorld(w);
  let t = attempts(w, c, k, terms, borrowed ? () => trialTown(w, borrowed) : entire);
  // It has changed a parcel after all: this map is lent no more, and it is tried again on whole copies.
  if (borrowed && !untouched(w, borrowed)) { store.map = null; t = attempts(w, c, k, terms, entire); }
  if (!t.runs) return { ...state, moves: [], events: [] };
  return { ...state, ...t.now.told(), ...(plea ? { plea: { who: k.owner, due: k.due, why, free: t.odds[0], odds: t.odds[1], ...t.then.told() } } : {}) };
}

// ── The groups ──
/** The ties of a list of moves gathered by what people live from: how much a group shifts on the whole, and those named who shift most. */
export function byGroup(w, list) {
  const of = new Map(), sizes = new Map(); for (const p of w.people) if (p.household !== HOUSE && !p.roles.includes('roman')) sizes.set(p.interest, (sizes.get(p.interest) ?? 0) + 1);
  for (const m of list) { if (!m.key.startsWith('p:')) continue; const p = personOf(w, m.key.slice(2)); if (p) of.set(p.interest, (of.get(p.interest) ?? 0) + m.n * m.odds / 100); }
  return [...of].map(([id, sum]) => ({ id, n: Math.round(sum / Math.max(1, sizes.get(id) ?? 1)), sum: Math.round(sum) })).filter(g => g.n).sort((a, b) => Math.abs(b.n) - Math.abs(a.n) || a.id.localeCompare(b.id));
}
