// The other side of a contract: your house takes a work that somebody else lets. It bids a price and a day, openly or
// through one of its own people, with somebody who stands surety. Half is paid in advance. Then lime, stone and men have
// to be found, something goes wrong, and at the end somebody scratches at the wall. The form follows the wall contract of
// Puteoli, 105 BCE (CIL X 1781); prices, men and mishaps are invented. Whoever lets, approves or pays for a work cannot
// have it: at Urso the chief magistrate might take nothing from a contractor, a lessee or a surety (lex Ursonensis 93), and
// the thought is taken to be older than that bronze.
import { roll } from '../kernel.js';
import { daysPlayed } from '../towns.js';
import { dayText } from '../civil-calendar.js';
import { getBuildings } from '../content.js';
import { HOUSE, affairs, fit, inTown, nameOf, personOf, recordOf, rights, you, yourOffices } from './state.js';
import { changeTie, owe, tie } from './people.js';
import { award, contractOf, room, sendBack, settle, tender, thing, worth } from './contracts.js';
import { OUTSIDE } from './decrees.js';
import { siteFor } from './government.js';
import { letFromRome } from './petitions.js';
import { PURPOSES } from './purposes.js';
import { because } from './reasons.js';
import { o } from './kit.js';

/** Lime and stone, and hands: what each costs in the hundred of what the work is worth, and what it does. */
export const STONE = Object.freeze({ good: { cost: 38, risk: 2 }, near: { cost: 26, risk: 30 }, poor: { cost: 14, risk: 88 } });
/** `pace` is the days a gang needs, in the hundred of what the town’s own people would take. */
export const GANG = Object.freeze({ own: { cost: 8, pace: 165 }, hired: { cost: 32, pace: 120 }, double: { cost: 48, pace: 70 } });
const SURETY = 10;

/** Why your house cannot bid for a work, or an empty string. */
export function mayBid(w, x) {
  if (x.state !== 'called') return 'The bids have been opened.';
  const r = rights(w, you(w), 'works'); if (x.by === you(w) || r.carry || r.alone || r.decides) return 'You would be letting it to yourself.';
  if (yourOffices(w).some(id => affairs(w).spend.carryOut.includes(id) || affairs(w).spend.decide.includes(id))) return 'You pay out the town’s money, and would be paying yourself.';
  return x.offer ? 'Your bid has been handed in.' : '';
}
/** Your people who can put their name to it: you, and whoever of your house is a grown man in town. */
export const fronts = w => w.people.filter(p => p.household === HOUSE && p.sex === 'm' && p.condition !== 'enslaved' && inTown(w, p.id) && w.day - p.born >= 17 * 360 && (p.id === you(w) || p.condition === 'freed' || p.roles.includes('kin')));
/** Who would stand surety for you. */
export const sureties = w => w.people.filter(p => p.household !== HOUSE && p.sex === 'm' && !p.roles.includes('roman') && p.where === 'town' && tie(p, HOUSE) >= SURETY).sort((a, b) => tie(b, HOUSE) - tie(a, HOUSE) || a.id.localeCompare(b.id));
/** What it will cost you done well, and the days that such a work has usually taken. */
export const estimate = (w, x) => ({ worth: worth(w, x), well: Math.ceil(worth(w, x) * (STONE.good.cost + GANG.hired.cost) / 100), days: 12 + Math.ceil(getBuildings(w)[x.building].days * 3 / 2) });

export const BID_ORDER = Object.freeze({
  parts: () => 1,
  syntax: (c, keys, int) => keys(c, 6) && int(c.contract, 0, 1e9) && int(c.price, 1, 1e5) && int(c.days, 5, 720) && typeof c.person === 'string' && c.person.length < 20 && typeof c.surety === 'string' && c.surety.length < 20,
  issue(w, c, no) {
    const x = contractOf(w, c.contract); if (!x) return no('NOT_ASKED', 'Nobody is asking for bids on that.');
    const why = mayBid(w, x); if (why) return no(x.state !== 'called' || x.offer ? 'BLOCKED' : 'SUBJECT', why);
    if (!inTown(w, you(w))) return no('NOT_PRESENT', 'Bids are handed in at the forum.');
    if (!fronts(w).some(p => p.id === c.person)) return no('PEOPLE', 'He cannot put his name to a contract.');
    if (c.surety && !sureties(w).some(p => p.id === c.surety)) return no('TRUST', 'He would not stand surety for you.');
    return c.price > room(w, x) ? no('OVER_BUDGET', `The decree has ${room(w, x)} coins for it, and everybody knows it.`) : null;
  },
  run(w, c, ctx) {
    const x = contractOf(w, c.contract); x.offer = { person: c.person, price: c.price, days: c.days, surety: c.surety || null }; if (c.surety) owe(w, you(w), c.surety, 'support', { due: w.day + 400 });
    ctx.report('construction', `Your bid is in: ${thing(w, x)}`, `${c.price} coins, ${c.days} days${c.person === you(w) ? '' : `, in the name of ${nameOf(w, c.person)}`}. ${c.surety ? `${nameOf(w, c.surety)} stands surety for you.` : 'Your own land is the surety.'} The seals are broken on the next market day.`);
  },
});

/** The contractor of the river mouth has a contract in his hand before the first week is out (the record of the opening says so). */
export const IN_HAND = 6;
export function contractInHand(w, ctx) {
  // A campaign begun before 6.6 had it on the first day.
  if (daysPlayed(w) !== IN_HAND || w.constitution.contracts.length || !recordOf(w).duties.some(d => /contract/i.test(d.name)) || !letFromRome(w, 'works')) return;
  const purpose = 'trade', { budget, days } = PURPOSES[purpose], works = ['landing', 'harbor', 'warehouse'], decree = { id: w.constitution.nextDecree++, caseId: null, affair: 'works', proposer: you(w), decidedBy: [...affairs(w).works.decide], terms: { purpose, place: null, limit: 0, used: 0 }, budget: budget * 2, spent: 0, until: days, closed: false, fund: 'public', rebate: 1 };
  w.constitution.decrees.push(decree); const site = siteFor(w, you(w), works, budget, ctx, null, OUTSIDE); if (!site) { decree.closed = true; return; } tender(w, affairs(w).works.carryOut[0], site, decree, ctx);
  const x = w.constitution.contracts.at(-1); x.bids = [{ person: you(w), price: Math.ceil(worth(w, x) * 115 / 100), days: estimate(w, x).days, surety: sureties(w)[0]?.id ?? null, flaw: false }]; award(w, x, 0, ctx);
}

// ── The work ──
export function begin(w, x, b, ctx) {
  x.job = { front: b.person, surety: b.surety, stone: null, gang: null, spent: 0, trouble: false, laid: 0 }; x.flaw = false;
  ctx.report('construction', `Your house has the contract: ${thing(w, x)}`, `${x.price} coins, to be ready by ${dayText(w, x.due)}. ${x.paid} are counted out to you today, and the rest when it is approved.`, 'significant'); ctx.open('job', { contract: x.id });
}
const part = (w, x, pct) => Math.ceil(worth(w, x) * pct / 100);
function spend(w, x, coins, ctx) { if (coins <= 0) return; x.job.spent += coins; ctx.pay(w, coins); w.cohorts[2].wealth += Math.floor(coins / 2); w.cohorts[0].wealth += Math.floor(coins / 4); }
/** What your men get done in a day, in thousandths of the whole. */
const daily = (w, x) => x.job.gang ? Math.ceil(100000 / (getBuildings(w)[x.building].days * GANG[x.job.gang].pace)) : 0;
/** A day on the site, and how much of the work is done after it. On your contract nobody works whom you do not pay. Part of the way through, something happens. */
export function work(w, x, b, ctx) {
  if (!x.job.trouble && b.progress >= 35 && ctx.open('job-trouble', { contract: x.id, mishap: roll(w, 'mishap', x.id, MISHAPS.length) })) x.job.trouble = true;
  x.job.laid = Math.min(1000, x.job.laid + daily(w, x)); return Math.floor(b.required * x.job.laid / 1000);
}
/** Ninety days late: the contract is taken away, and the surety pays. */
export function forfeit(w, x, ctx) {
  const fine = Math.ceil(x.paid / 2), s = personOf(w, x.job.surety), me = personOf(w, you(w)); x.state = 'void'; w.treasury += fine;
  because(w, 'your house did not finish what it had contracted for', () => { me.standing = fit(me.standing - 6, 0, 100); if (s) changeTie(s, HOUSE, -35); });
  if (!s) ctx.pay(w, fine); ctx.report('construction', `The contract is taken from you: ${thing(w, x)}`, s ? `${s.name} has paid ${fine} coins for your promise. He has brought the receipt, and laid it on your table without sitting down.` : `${fine} coins are to be paid back. Somebody has been to look at your land.`, 'urgent');
}
const jobOf = (w, c) => contractOf(w, c.data.contract), named = (w, c) => { const x = jobOf(w, c); return x ? thing(w, x) : 'work'; };
/** Who comes to look at it, and how closely he looks. */
function inspect(w, x, look, ctx) {
  const judge = personOf(w, x.by), eye = 40 + Math.trunc((judge?.skills.building ?? 40) / 3) + (judge?.traits.includes('honest') ? 15 : 0) + look;
  if (x.flaw && roll(w, 'inspected', x.id, 100) < eye) {
    const again = part(w, x, 18); because(w, `the ${thing(w, x)} had to be done again`, () => { const me = personOf(w, you(w)); me.standing = fit(me.standing - 3, 0, 100); }); spend(w, x, again, ctx); sendBack(w, x);
    ctx.report('construction', `Sent back: the ${thing(w, x)}`, `A piece of the edge has come away in his hand. He gives it to you. It is to be done again at your cost, and ${again} coins go into it.`, 'significant'); return;
  }
  because(w, `the ${thing(w, x)} that your house built was approved`, () => { const me = personOf(w, you(w)); me.standing = fit(me.standing + (x.late ? 0 : 2), 0, 100); if (judge) changeTie(judge, HOUSE, 5); }); settle(w, x, x.late ? 90 : 100, ctx);
}
const SOURCE = 'The form follows the wall contract of Puteoli, 105 BCE (CIL X 1781): sureties, half in advance, lime and stone laid down in the text, half on approval by former magistrates. Everything else is invented.';
/** What goes wrong, and what can be done about it: a cost in the hundred, days lost, a chance of a flaw. */
const MISHAPS = [
  { title: 'Rain in the trench', text: 'It has rained for four days. The lime is under a cloth, the men are under the cloth as well, and there is a frog in the footing.', options: [['wait', 'Let it dry', 'Nobody is glad to be sent home without pay.', { days: 12 }], ['bail', 'Have them bail, and burn wood in the trench', 'It smokes for two days. Then it is dry enough.', { cost: 8 }], ['on', 'Go on, wet as it is', 'The mortar takes a long time, and then it looks like any other.', { flaw: 55 }]] },
  { title: 'Somebody lies here', text: 'A foot down there is a jar with ashes in it, and a small lamp. The men have put their tools away, and are looking at you.', options: [['rite', 'Have the rite done, and move the jar', 'A pig, a priest, and a day. The men dig again.', { cost: 6, days: 2 }], ['round', 'Build round it', 'It costs a corner. Nobody will ever know why the wall steps back there.', { cost: 9 }], ['quiet', 'Cover it, and say nothing', 'One of the men has said something.', { name: -2 }]] },
  { title: 'The lime has not come', text: 'The burner says that the cart has broken. The carter says that nobody has given him any lime.', options: [['buy', 'Buy what the next man has', 'He knows why you have come, and asks accordingly.', { cost: 10 }], ['wait', 'Wait for it', 'It comes after nine days, on the same cart.', { days: 9 }], ['clay', 'Use clay where nobody sees it', 'The foreman does it, and does not look at you while he does.', { flaw: 60 }]] },
  { title: 'A man under a stone', text: 'A block has slipped. His leg is broken below the knee. His wife is there already, and two of his children.', options: [['doctor', 'Send for the doctor, and pay him until he walks', 'He comes back to work before he should, because you did.', { cost: 5, name: 2 }], ['home', 'Have him carried home', 'They carry him on a door. The others work on, and do not talk.', { name: -2 }], ['help', 'Give his wife his wages for the year', 'She counts it twice, because she thinks that it is a mistake.', { cost: 9, name: 3 }]] },
];
const mishap = c => MISHAPS[c.data.mishap] ?? MISHAPS[0];
function mend(w, c, more, ctx) {
  const x = jobOf(w, c); if (!x?.job) return; spend(w, x, part(w, x, more.cost ?? 0), ctx); if (more.days) x.job.laid = Math.max(0, x.job.laid - more.days * daily(w, x));
  if (more.flaw && roll(w, 'mishap-flaw', x.id, 100) < more.flaw) x.flaw = true; if (more.name) { const me = personOf(w, you(w)); me.standing = fit(me.standing + more.name, 0, 100); }
}
const costs = (w, c, pct) => { const x = jobOf(w, c); return x ? part(w, x, pct) : 0; };
export const JOB_MATTERS = {
  job: { affair: 'house', afterwards: true, opens: () => false, place: 'The site', source: SOURCE, close: (w, c, ctx) => { const x = jobOf(w, c); if (!x?.job) return; if (!x.job.stone) lay(w, x, 'near', ctx); x.job.gang ??= 'own'; }, steps: [
    { days: 8, title: (w, c) => `Lime and stone for the ${named(w, c)}`, text: (w, c) => `The contract says one part of slaked lime to three of clean sand, and squared stone at the corners. Your foreman has it by heart. He also knows what other people do.`, fallback: 'He buys what lies nearest.',
      options: (w, c) => [o('good', 'Buy as it is written', 'The stones ring when one knocks on them.', { family: costs(w, c, STONE.good.cost), effect: (v, k, ctx) => lay(v, jobOf(v, k), 'good', ctx, true) }), o('near', 'Take what lies near, and the sand from the beach', 'It is sand, says the foreman. Whether it is clean is a matter of opinion.', { family: costs(w, c, STONE.near.cost), effect: (v, k, ctx) => lay(v, jobOf(v, k), 'near', ctx, true) }), o('poor', 'Rubble inside, a good face outside', 'From the street it is the best wall in the town.', { family: costs(w, c, STONE.poor.cost), effect: (v, k, ctx) => lay(v, jobOf(v, k), 'poor', ctx, true) })] },
    { days: 6, title: (w, c) => `Hands for the ${named(w, c)}`, text: (w, c) => `The day in the contract is ${jobOf(w, c)?.due ? dayText(w, jobOf(w, c).due) : 'near'}. There are men in the forum every morning who will carry anything for anybody.`, fallback: 'Your own people begin by themselves.',
      options: (w, c) => [o('own', 'Your own people', 'They do it, beside everything else that they do.', { family: costs(w, c, GANG.own.cost), effect: hire('own') }), o('hired', 'Hire a gang by the day', 'Eleven men, and a boy who knows where the water is.', { family: costs(w, c, GANG.hired.cost), effect: hire('hired') }), o('double', 'Two gangs, one on each side', 'They race. The foreman lets them.', { family: costs(w, c, GANG.double.cost), effect: hire('double') })] },
  ] },
  'job-trouble': { affair: 'house', afterwards: true, opens: () => false, days: 6, place: 'The site', source: SOURCE, title: (w, c) => mishap(c).title, text: (w, c) => mishap(c).text, fallback: 'The foreman does what he thinks best, and the men take their time over it.', close: (w, c, ctx) => { if (!c.outcome) mend(w, c, { days: 8 }, ctx); },
    options: (w, c) => mishap(c).options.map(([id, label, after, more]) => o(id, label, after, { ...(more.cost ? { family: costs(w, c, more.cost) } : {}), effect: (v, k, ctx) => mend(v, k, more, { ...ctx, pay: () => {} }) })) },
  'job-shown': { affair: 'house', afterwards: true, opens: () => false, days: 8, place: 'The site', source: SOURCE, title: (w, c) => `They come to look at the ${named(w, c)}`, text: (w, c) => `${jobOf(w, c)?.by && personOf(w, jobOf(w, c).by) ? nameOf(w, jobOf(w, c).by) : 'A man from Rome'} has brought a plumb line and two old men who have been magistrates. The second half is in a bag, and the bag is under the clerk’s arm.`, fallback: 'They look at it without you.',
    facts: (w, c) => [{ claim: jobOf(w, c)?.flaw ? 'By the north corner the mortar can be scraped out with a fingernail. Nobody has stood there yet.' : 'You have scratched at it yourself, all the way round, before they came.', seen: true }], close: (w, c, ctx) => { const x = jobOf(w, c); if (x?.state === 'shown') inspect(w, x, 0, ctx); },
    options: [
      o('round', 'Walk round it with them', 'You talk about the drains, and about somebody else’s wall.', { effect: (w, c, ctx) => judged(w, c, -15, ctx) }), o('alone', 'Leave them alone with it', 'You wait at the well. It takes longer than you had thought.', { effect: (w, c, ctx) => judged(w, c, 10, ctx) }),
      o('say', 'Say yourself what is weak', 'They look at each other. One of them puts the plumb line away.', { fair: 1, effect: (w, c, ctx) => { const x = jobOf(w, c); if (!x) return; if (x.flaw) { x.flaw = false; spend(w, x, part(w, x, 10), ctx); } const j = personOf(w, x.by); if (j) changeTie(j, HOUSE, 6); judged(w, c, 0, ctx); } })] },
};
function judged(w, c, look, ctx) { const x = jobOf(w, c); if (x?.state === 'shown') inspect(w, x, look, ctx); }
/** `paid` when the desk has charged the price already. */
function lay(w, x, stone, ctx, paid = false) { if (!x?.job) return; const coins = part(w, x, STONE[stone].cost); x.job.stone = stone; if (paid) { x.job.spent += coins; w.cohorts[2].wealth += Math.floor(coins / 2); } else spend(w, x, coins, ctx); if (roll(w, 'stone', x.id, 100) < STONE[stone].risk) x.flaw = true; }
function hire(gang) { return (w, c) => { const x = jobOf(w, c); if (!x?.job) return; const coins = part(w, x, GANG[gang].cost); x.job.gang = gang; x.job.spent += coins; w.cohorts[0].wealth += Math.floor(coins / 2); }; }
export function validateJob(x, must, record, int) {
  if (x.offer !== null) { record(x.offer, 'person price days surety'); must(int(x.offer.price, 1, 1e5) && int(x.offer.days, 5, 720), 'offer'); }
  if (x.job !== null) { record(x.job, 'front surety stone gang spent trouble laid'); must((x.job.stone === null || Object.hasOwn(STONE, x.job.stone)) && (x.job.gang === null || Object.hasOwn(GANG, x.job.gang)) && int(x.job.spent, 0, 1e6) && int(x.job.laid, 0, 1000) && typeof x.job.trouble === 'boolean', 'job'); }
}
