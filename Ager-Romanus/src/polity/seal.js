// Private purchases. A new lot on the town's eight-day market cycle. Nothing enters
// the save, the clock or the public accounts just because a player looked at a lot.
import { NUNDINAE } from '../civil-calendar.js';
import { dice } from '../kernel.js';
import { openingDay } from '../towns.js';
import { HOUSE, inTown, personOf, purse, you } from './state.js';
import { changeTie, INTERESTS, owe, tie } from './people.js';
import { knownFor } from './renown.js';
import { because } from './reasons.js';
import { freeParts } from './desk.js';
import { no } from './decrees.js';
import { CLAIMS, GOODS, OPENINGS } from './seal-lots.js';

const KEEP = 12, GIFT = 20, TERM = 120;
const DECISION = { trust: 'Took the seller’s word', test: 'Required sound goods', clear: 'Required debts cleared', pass: 'Walked away', help: 'Covered the deposit' };
const CHECK = { inspect: 1, ask: 2 }, DEALS = ['trust', 'test', 'clear'], ANSWERS = [...DEALS, 'pass', 'help'];
const cycle = day => Math.floor(day / NUNDINAE);
const book = w => w.constitution.seals;
const current = w => book(w)?.[0]?.id === cycle(w.day) ? book(w)[0] : null;
const waiting = (w, x) => x?.day === w.day && DEALS.includes(x.act);

/** Constant time for the HUD. A transaction on the last day still pays out on the first day of the next cycle. */
export function sealPhase(w) {
  if (!w?.constitution || w.fate.over) return null;
  const id = cycle(w.day), x = current(w), next = (id + 1) * NUNDINAE;
  if (!x?.act) return { id, phase: 'offer', due: next - 1 };
  return waiting(w, x) ? { id, phase: 'waiting', due: w.day + 1 } : { id, phase: 'settled', due: next };
}

// The local trade leads. Then a permutation of the other eleven lots. Stepping
// by 1..10 around a ring of prime length visits each exactly once in a circuit.
const goods = Object.keys(GOODS);
function opening(w) {
  const id = w.constitution.id, key = w.options.founding ? id + '-' + w.startYearBCE : id;
  return OPENINGS[key] ?? ['grain', 'The market', GOODS.grain.title, GOODS.grain.pitch];
}
const draw = (w, id, key, n) => dice(w, 'seal-' + key + '-' + w.startYearBCE, id, n);
// The broker's reference piece is in the left pan. Targets alternate between
// small and large amounts. Each requires at least two weights. Some require
// putting a weight on the same side as the metal. The units are invented.
const FEE = 4;
const RACKS = [
  [[1, 3, 6, 12], [4, 5, 7, 8, 9, 10, 11, 13, 14]],
  [[1, 2, 4, 8, 16], [15, 17, 18, 19, 20, 21, 22, 23, 25, 26, 27, 28]],
  [[1, 2, 5, 10], [3, 4, 6, 7, 8, 9, 11, 12, 13, 14]],
  [[2, 5, 9, 15, 20], [16, 17, 18, 19, 21, 22, 23, 24, 25, 26, 27, 28]],
  [[1, 4, 6, 12], [3, 5, 7, 8, 9, 10, 11, 13, 14]],
  [[1, 3, 7, 14, 21], [15, 16, 17, 18, 19, 20, 22, 23, 24, 25, 26, 27, 28]],
];
function scale(w, id) {
  const first = 2 * draw(w, 0, 'rack', RACKS.length / 2);
  const [weights, amounts] = RACKS[(first + id) % RACKS.length];
  return { weights: [...weights], target: amounts[draw(w, id, 'amount', amounts.length)], bonus: FEE };
}
const positions = pans => typeof pans === 'string' && /^[LR-]{4,5}$/.test(pans);
function balanced(w, id, pans) {
  if (!positions(pans)) return false;
  const { weights, target } = scale(w, id);
  return pans.length === weights.length &&
    weights.reduce((sum, q, i) => sum + (pans[i] === 'R' ? q : pans[i] === 'L' ? -q : 0), 0) === target;
}

/** The week in which the bargain that belongs to the opening is at the market: one of the first few, by lot, written down when the campaign begins. In one begun before 6.6 it was the first of the calendar. */
const WEEKS = 5, ownWeek = w => w.constitution.ownWeek ?? 0, firstWeek = w => 'ownWeek' in w.constitution ? cycle(openingDay(w)) : 0;
export const drawOwnWeek = w => { w.constitution.ownWeek = cycle(openingDay(w)) + draw(w, 0, 'own-week', WEEKS); };
function kind(w, id) {
  // The opening’s own trade leads the round. In the first round it changes places with the ware of its week.
  const first = firstWeek(w), own = ownWeek(w) - first, week = id - first, local = opening(w)[0], at = (week === own ? 0 : week === 0 ? own : week) % goods.length;
  if (!at) return local;
  const round = Math.floor(week / goods.length), rest = goods.filter(g => g !== local);
  return rest[(draw(w, round, 'first', rest.length) + (at - 1) * (1 + draw(w, round, 'step', rest.length - 1))) % rest.length];
}
/** The facts of the lot are fixed before anyone looks. No draw on inspection, signature or settlement. */
function lot(w, id) {
  const good = kind(w, id), spec = GOODS[good], [, place, title, story] = opening(w);
  const flaw = draw(w, id, 'quality', 100) < 40, pledged = draw(w, id, 'debt', 100) < 36;
  const [paid, held] = CLAIMS[draw(w, id, 'witness', CLAIMS.length)];
  const profit = 8 + 2 * draw(w, id, 'price', 5), stake = 6 * profit;
  return { good, spec, place, own: id === ownWeek(w), title: id === ownWeek(w) ? title : spec.title, story: id === ownWeek(w) ? story : spec.pitch, profit, stake,
    flaw, pledged, inspect: flaw ? spec.bad : spec.sound, ask: pledged ? held : paid };
}

// Pick local intermediaries, including people with a voice in town but without a vote.
// Merchants who can leave with a cargo are already doing business elsewhere.
function neighbour(w, id) {
  const pool = w.people.filter(p => p.roles.includes('broker') && p.where === 'town' && p.condition !== 'enslaved'
    && p.household !== HOUSE && !p.roles.includes('married') && !w.constitution.merchants.some(m => m.person === p.id));
  return pool.length ? pool[draw(w, id, 'partner', pool.length)] : null;
}
const contact = (w, x) => x ? personOf(w, x.person) : neighbour(w, cycle(w.day));
const discovered = (x, l) => !!(x && (x.checked & CHECK.inspect && l.flaw || x.checked & CHECK.ask && l.pledged));
const inquiry = act => Object.hasOwn(CHECK, act);
// People the town calls traders have their own informants. A close partner can
// also vouch for a stranger and spare them a visit to the lender.
const close = p => p && tie(p, HOUSE) >= 25;
function parts(w, c) {
  if (c.act === 'inspect') return 1;
  if (c.act !== 'ask') return 0;
  return close(contact(w, current(w))) || knownFor(w).includes('merchant') ? 0 : 1;
}
function issue(w, c, snapshot) {
  const x = current(w);
  if (c.id !== cycle(w.day) || x?.act) return no('NOT_ASKED', 'That offer is closed.');
  if (!inTown(w, you(w))) return no('NOT_PRESENT', 'You must be here to make a bargain.');
  const p = snapshot?.partner ?? contact(w, x);
  if (!p || !inTown(w, p.id)) return no('NOT_PRESENT', 'Your partner is away.');
  if (c.act === 'weigh') {
    if (x?.pans) return no('BLOCKED', 'The weighing is done.');
    return balanced(w, c.id, c.pans) ? null : no('BLOCKED', 'The pans are uneven. Move the weights and try again.');
  }
  if (inquiry(c.act)) {
    if (x?.checked & CHECK[c.act]) return no('BLOCKED', 'You have already been there.');
    // An inquiry belongs to this lot. Never automatically book a visit after the sale.
    if (parts(w, c) > freeParts(w)) return no('NO_TIME', 'Today is full. You can still settle now.');
    return null;
  }
  if (c.act === 'pass') return null;
  const l = snapshot?.terms ?? lot(w, c.id);
  if (c.act === 'help') {
    if (!discovered(x, l)) return no('NOT_ASKED', 'You have found no reason to intervene.');
    if (w.obligations.some(o => o.settled === null && o.debtor === p.id && o.creditor === you(w))) return no('BLOCKED', 'Your partner already owes you a favour.');
  }
  const cost = c.act === 'help' ? GIFT : l.stake;
  return purse(w).wealth < cost ? no('OVER_BUDGET', 'Your family needs ' + cost + ' coins in hand.') : null;
}

/** The seller will take just one extra condition. With both risks present a buyer must cut losses or decline. */
function outcome(w, x, l = lot(w, x.id)) {
  const { spec, stake, profit, pledged, flaw } = l;
  function receipt(proceeds, story) {
    const solved = !!x.pans, bonus = solved && proceeds > 0 ? FEE : 0;
    const decision = (solved ? 'Balanced the scales. ' : '') + DECISION[x.act] + '.';
    const text = bonus ? story + ' The broker adds ' + bonus + ' coins for the weighing.' : story;
    return { id: x.id, decision, day: x.day + Number(DEALS.includes(x.act)), good: l.good, title: l.title, name: x.name, solved, bonus, net: proceeds + bonus, text };
  }
  if (x.act === 'help') return receipt(-GIFT, '“I can go home now.” You make good your partner’s lost deposit. In return you have a promise of support.');
  if (x.act === 'pass') return receipt(0, pledged ? 'Before the next buyer can count out the money a creditor lays claim to the goods.' : flaw ? spec.lost + ' You kept your money.' : spec.sold + ' Somebody else takes the profit.');
  if (pledged && x.act !== 'clear') return receipt(-stake, 'The seller is gone with the money. A creditor takes the entire lot.' + (x.act === 'test' ? ' Your condition covered quality alone.' : ' The goods had been pledged.'));
  if (flaw && x.act !== 'test') return receipt(-stake / 2, spec.lost + ' Your partner salvages half the price.' + (x.act === 'clear' ? ' Your condition covered debts alone.' : ''));
  const detail = flaw ? 'The seller has to replace the bad stock. ' : pledged ? 'Before you pay, the seller must buy off a creditor. ' : '';
  return receipt(x.act === 'trust' ? profit : profit / 2, detail + spec.sold + ' Your partner counts out your share.');
}

/** No open transaction can be carried twice, even if a save is loaded on the morning of payment. */
export function sealDay(w, ctx) {
  const x = book(w)?.[0];
  if (!x) return;
  if (!x.act && x.id !== cycle(w.day)) { book(w).shift(); return; }
  if (x.day + 1 !== w.day || !DEALS.includes(x.act)) return;
  const l = lot(w, x.id), { net, title, text } = outcome(w, x, l);
  ctx.pay(w, -l.stake - net);
  const why = net > 0 ? 'you shared the profit on ' : 'you shared a loss on ';
  because(w, why + '“' + title + '”', () => changeTie(personOf(w, x.person), HOUSE, net > 0 ? 5 : -5));
  if (net > 0) ctx.known('merchant', 2);
  ctx.report('economy', title, x.name + ' · ' + text + ' ' + balance(net), 'significant');
}

/** The bargain of these days as its broker brings it to your door: null once you have looked at it, or when it is beyond your purse. */
export function broughtLot(w) {
  const phase = sealPhase(w), p = phase?.phase === 'offer' && !current(w) ? neighbour(w, phase.id) : null, l = p && lot(w, phase.id);
  return l && purse(w).wealth >= l.stake ? { id: phase.id, due: phase.due, good: l.good, own: l.own, man: p.id } : null;
}
/** The bargains of the last months and what became of each, for whatever grows out of them later (aftermath.js). */
export const bargained = w => (book(w) ?? []).filter(x => x.act && !waiting(w, x)).map(x => { const l = lot(w, x.id); return { id: `lot-${x.id}`, day: x.day, title: l.title, man: x.person, act: x.act, net: outcome(w, x, l).net, bad: l.flaw || l.pledged, stake: l.stake }; });
export const lotOf = (w, id) => { const { title, story } = lot(w, id); return { title, story }; };
/** To say no at the door is to say it at the market. */
export function declineLot(w, id, ctx) { const c = { type: 'polity.seal', id, act: 'pass' }; if (!issue(w, c)) SEAL_ORDER.run(w, c, ctx); }

export const SEAL_ORDER = {
  syntax: c => Number.isSafeInteger(c.id) && c.id >= 0 && c.id <= 1e9 && typeof c.act === 'string' &&
    (c.act === 'weigh' ? Object.keys(c).length === 4 && positions(c.pans)
      : Object.keys(c).length === 3 && (inquiry(c.act) || ANSWERS.includes(c.act))),
  parts, issue: (w, c) => issue(w, c),
  run(w, c, ctx) {
    const l = lot(w, c.id);
    let x = current(w);
    if (!x) {
      const p = neighbour(w, c.id), history = w.constitution.seals ??= [];
      x = { id: c.id, person: p.id, name: p.name, checked: 0, act: null, day: w.day };
      history.unshift(x);
      if (history.length > KEEP) history.pop();
    }
    if (c.act === 'weigh') {
      x.pans = c.pans;
      ctx.report('economy', 'An even balance', 'If the sale brings a profit the broker will pay you ' + FEE + ' coins for the weighing.');
      return;
    }
    if (inquiry(c.act)) {
      x.checked |= CHECK[c.act];
      ctx.report('economy', l.title, l[c.act]);
      return;
    }
    x.act = c.act;
    x.day = w.day;
    if (DEALS.includes(c.act)) {
      ctx.pay(w, l.stake);
      ctx.report('economy', l.title, sealed(x, l));
      return;
    }
    if (c.act === 'help') {
      ctx.pay(w, GIFT);
      changeTie(personOf(w, x.person), HOUSE, 7);
      owe(w, x.person, you(w), 'support', { due: w.day + TERM });
    }
    ctx.report('economy', l.title, outcome(w, x, l).text);
  },
};

const balance = n => !n ? 'No money changed hands.' : n > 0 ? 'Your family gained ' + n + ' coins.' : 'Your family paid out ' + -n + ' coins.';
const promise = { trust: 'You took the seller’s word.', test: 'The seller must replace faulty goods.', clear: 'The seller must clear any prior claim.' };
const sealed = (x, l) => promise[x.act] + ' Your house has put up ' + l.stake + ' coins. The reckoning comes at dawn.';
export function sealSource(w) {
  const caution = w.startYearBCE > 160 ? 'His manual is later than this opening.' : 'The local terms are conjectural.';
  return 'Invented bargain. In Italy Cato describes pledges and a wine test (On Agriculture 146, 148). ' + caution +
    ' For a seller’s duty to disclose faults, see Cicero, On Duties 3.54–57 (44 BCE). ' +
    'Gaius, Institutes 1.119–122, recalls weighed bronze centuries later. The puzzle and its weights are invented.';
}
function position(p) {
  if (!p) return 'Your partner';
  if (close(p)) return 'A friend of your house';
  if (tie(p, HOUSE) < -15) return 'A wary neighbour';
  return INTERESTS[p.interest] ? 'Speaks for ' + INTERESTS[p.interest] : 'A neighbour';
}

/** The most recent deal with this neighbour colours the next invitation. */
function memory(w, p, id) {
  if (!p) return '';
  const previous = book(w)?.find(x => x.person === p.id && x.id < id && x.act !== 'pass');
  if (!previous) return '';
  if (previous.act === 'help') return '“I remember who saved my deposit.” ';
  if (outcome(w, previous).net < 0) return '“This time we go carefully.” ';
  return '“We did well together before.” ';
}

/** Plain text for every surface. Only the chosen inspections disclose the underlying facts. */
export function sealView(w) {
  const phase = sealPhase(w);
  if (!phase) return null;
  const { id } = phase, x = current(w), p = contact(w, x);
  if (!x && !p) return null;
  const l = lot(w, id), { title, place, good, spec, stake, profit } = l;
  const record = (book(w) ?? []).filter(y => y.act && !waiting(w, y)).map(y => outcome(w, y));
  const view = { ...phase, title, place, good, person: p?.id ?? null, name: x?.name ?? p.name, role: position(p),
    source: sealSource(w), purse: purse(w).wealth, stake, story: l.story, terms: '', record, clues: [], choices: [] };
  if (phase.phase === 'settled') {
    view.story = record[0].text;
    view.terms = balance(record[0].net);
    if (p && x.act === 'help') {
      const owed = w.obligations.find(o => o.settled === null && o.debtor === p.id && o.creditor === you(w));
      if (owed?.due) view.terms += ' A favour owed to you for ' + (owed.due - w.day) + ' more days.';
    }
    if (p && DEALS.includes(x.act)) view.terms += record[0].net > 0 ? ' You have grown closer.' : ' Your partner blames you.';
    return view;
  }
  const snapshot = { partner: p, terms: l };
  const choice = (act, label, hint) => {
    const order = { type: 'polity.seal', id, act };
    const refusal = w.fate.house || w.fate.town ? 'First decide whether to go on.' : issue(w, order, snapshot)?.message ?? null;
    return { label, hint, order, issue: refusal };
  };
  for (const [act, label] of [['inspect', spec.inspect], ['ask', 'Ask about debts']]) {
    const text = x?.checked & CHECK[act] ? l[act] : null;
    if (x?.act && !text) continue;
    const hint = parts(w, { act }) ? 'One part of the day' : close(p) ? 'Free · a friend asks' : 'Free · traders know you';
    view.clues.push({ ...choice(act, label, hint), text });
  }
  if (phase.phase === 'waiting') { view.terms = sealed(x, l); return view; }
  const bonus = x?.pans ? FEE : 0;
  // Weighing has the same presence requirements as declining. No purse or time is needed.
  const pass = choice('pass', 'Walk away', 'Keep your money.');
  view.scale = { ...scale(w, id), solved: !!x?.pans, pans: x?.pans ?? null, issue: pass.issue };
  view.story = memory(w, p, id) + view.story;
  view.terms = 'Put up ' + stake + ' family coins. The seller accepts one condition. Faulty goods cost half your stake. A prior claim costs it all.';
  view.choices = [
    choice('trust', 'Take the seller’s word', 'Gain ' + (profit + bonus) + ' coins if both checks would pass.'),
    choice('test', 'Require sound goods', 'Gain ' + (profit / 2 + bonus) + ' coins unless someone has a claim.'),
    choice('clear', 'Have debts cleared', 'Gain ' + (profit / 2 + bonus) + ' coins unless the goods are faulty.'),
  ];
  if (discovered(x, l)) view.choices.push(choice('help', 'Cover the deposit', 'Give ' + GIFT + ' coins for a favour. No purchase.'));
  view.choices.push(pass);
  return view;
}

export function validateSeals(w, must, record, int) {
  must(int(ownWeek(w) - firstWeek(w), 0, WEEKS - 1), 'week of the opening’s bargain');
  if (!Object.hasOwn(w.constitution, 'seals')) return;
  const rows = book(w);
  must(Array.isArray(rows) && rows.length <= KEEP, 'market book');
  let last = cycle(w.day) + 1;
  for (const x of rows) {
    record(x, 'id person name checked act day', 'pans');
    must(int(x.day, 0, w.day) && x.id === cycle(x.day) && x.id < last && int(x.checked, 0, 3), 'market days');
    if (Object.hasOwn(x, 'pans')) must(balanced(w, x.id, x.pans), 'market balance');
    must(typeof x.person === 'string' && /^p\d+$/.test(x.person) && typeof x.name === 'string' && x.name.length <= 60, 'market partner');
    must(x.act === null ? (x.checked || x.pans) && x.id === cycle(w.day) : ANSWERS.includes(x.act), 'market answer');
    if (x.act === 'help') must(discovered(x, lot(w, x.id)), 'market warning');
    last = x.id;
  }
}
