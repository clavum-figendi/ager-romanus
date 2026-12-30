// Bread before it runs out: what the steward has reckoned (foresight.js), what can still be done about it, what each
// thing costs and who will be against it, and afterwards why a town went hungry. The same list serves his warning, the
// books, and the page that says where you stand.
import { lower } from '../kernel.js';
import { daysPlayed } from '../towns.js';
import { tally } from '../number-words.js';
import { dayText } from '../civil-calendar.js';
import { INTERESTS } from './people.js';
import { fit, recordOf, whoDecides, yourCall } from './state.js';
import { portion } from './government.js';
import { PURPOSES, poorFood, sumHouseholds } from './purposes.js';
import { alreadyPut, bring, wayToPut } from './decrees.js';
import { WARN } from './foresight.js';
import { o, recent } from './kit.js';

/** In what order they help, and when each is of any use. */
const ANSWERS = Object.freeze({
  dealers: { label: 'Free grain ships from dues for a year', now: () => true },
  stock: { label: 'Lay in grain while it is cheap', now: w => w.price < 160 },
  store: { label: 'Open the public store to the poor', now: w => poorFood(w) < 85 && w.grain > 300 },
  purchase: { label: 'Buy grain abroad with the town’s money', now: () => true },
  seed: { label: 'Lend seed to the farms that have none', now: w => w.country.some(d => d.grain < sumHouseholds(d) * 4) },
  plots: { label: 'Mark out more plots', now: w => w.country.some(d => d.households.waiting > 0) },
  hold: { label: 'Ask for the next families to come later', now: w => w.constitution.arrivals.town + w.constitution.arrivals.country > 0 && w.day > w.constitution.held },
});
const sum = (w, p) => p.budget ? fit(w.treasury / 3, Math.min(p.budget, w.treasury), p.budget * 4) : 0;
/** Who will dislike a thing, in a few words. Only people who live here are named. */
export function against(w, purpose) {
  const here = new Set(w.people.filter(p => p.where !== 'province').map(p => p.interest)), list = Object.entries(PURPOSES[purpose].wanted).filter(([k, v]) => v <= -6 && here.has(k)).sort((a, b) => a[1] - b[1]).slice(0, 2).map(([k]) => INTERESTS[k]);
  return list.length ? list.join(' and ') : null;
}
/** What can still be done before the bread runs short: the terms, what they cost, who is against it, and how you would put it. */
export function breadAnswers(w) {
  return Object.entries(ANSWERS).filter(([id, a]) => a.now(w) && !alreadyPut(w, id)).map(([purpose, a]) => {
    const p = PURPOSES[purpose], terms = { purpose, budget: sum(w, p), limit: portion(w, p), days: p.days, fund: 'public' };
    return { purpose, label: a.label, terms, way: wayToPut(w, terms), against: against(w, purpose) };
  });
}
const round = n => n >= 1000 ? Math.round(n / 100) * 100 : Math.round(n / 10) * 10, count = n => round(n).toLocaleString('en-GB');
/** The reckoning in the steward's words. */
export function reckoning(w) {
  const g = w.constitution.gap; if (!g) return null; const held = w.estates.reduce((n, e) => n + Math.max(0, e.grain - e.seed), 0) + w.cohorts.reduce((n, c) => n + c.inventory, 0), farms = w.country.reduce((n, d) => n + d.grain, 0);
  return `By ${dayText(w, g.day)} there will be ${count(g.mouths)} mouths in the town and ${tally(count(g.homes), 'families')} on the land. The estates and the jars hold ${count(held)} measures, the farms ${count(farms)}, and the town’s store ${count(w.grain)}. The farms eat first. With an ordinary crop, and no ship that nobody sent for, bread runs short about ${dayText(w, g.day)}, and ${count(g.lacking)} measures are lacking before the harvest after that.`;
}
/** Why bread is short, for whoever asks afterwards: what was known, and what was done or left undone in the year before. */
export function whyHungry(w) {
  const told = w.desk.cases.findLast(c => c.kind === 'bread-ahead' && w.day - c.opened < 540), did = [...new Set(w.constitution.decrees.filter(d => Object.hasOwn(ANSWERS, d.terms.purpose) && d.until > w.day - 360 && (d.spent > 0 || d.terms.purpose === 'dealers')).map(d => lower(PURPOSES[d.terms.purpose].name)))];
  return `${told ? `It was reckoned out for you on ${dayText(w, told.opened)}. ` : ''}${did.length ? `What was done: ${did.join(', ')}. It was not enough.` : 'Nothing was bought or laid in, and nobody was asked to wait.'}`;
}
/** Bread for your own people, at today's price, out of the first barn that has it. */
const ownBarn = (w, ctx) => { const g = ctx.purse(w), barn = [...w.estates].sort((a, b) => b.grain - a.grain || a.id - b.id)[0], q = Math.min(Math.floor(6000 / w.price), Math.floor(barn.grain / 4)); barn.grain -= q; g.inventory += q; w.cohorts[g.cohort].inventory += q; w.society.aggregate[g.cohort].inventory += q; };
export const BREAD_MATTERS = Object.freeze({
  'bread-ahead': { affair: 'house', days: 25, place: 'Your house', source: 'The reckoning is invented; the remedies are ordinary ones. Towns bought grain abroad and favoured those who brought it (Livy 2.34, 4.12; many Greek decrees).', once: true,
    opens: w => { const g = w.constitution.gap; return !!g && recordOf(w).status !== 'command-post' && w.day % 30 === 2 && daysPlayed(w) > 60 && g.day - w.day <= WARN * 2 && !recent(w, 'bread-ahead', WARN - 10); },
    title: w => `Your steward has been counting${recent(w, 'bread-ahead', 540) && w.desk.cases.filter(c => c.kind === 'bread-ahead').length > 1 ? ' again' : ''}`,
    text: w => `${reckoning(w) ?? 'It comes out better than he feared.'} He has put a mark beside each thing that could still be proposed.`,
    fallback: 'He puts the tablet away, and will be asked about it.',
    options: w => [...breadAnswers(w).map(a => o(a.purpose, a.label, `${a.terms.budget ? `${tally(a.terms.budget, 'coins')} of the town’s. ` : ''}${a.way.self ? yourCall(w, PURPOSES[a.purpose].affair) ? 'You bring it, and you decide.' : `You bring it; ${whoDecides(w, PURPOSES[a.purpose].affair)} must agree.` : a.way.through ? `${a.way.through.name} would have to bring it, and you would owe him a good turn.` : a.way.issue.message}${a.against ? ` Against it: ${a.against}.` : ''}`, { closed: !!a.way.issue, effect: (v, c, ctx) => { v.constitution.shown = v.day; bring(v, a.terms, ctx); } })),
      o('own', 'Fill your own barn, and say nothing', 'Sixty coins now, or two hundred in the winter. Somebody will see the carts.', { family: 60, fair: -1, leans: { labourers: -6, tenants: -6 }, effect: (v, c, ctx) => ownBarn(v, ctx) }),
      o('wait', 'Thank him, and wait for the harvest', 'It may be better than ordinary.', {})] },
});
