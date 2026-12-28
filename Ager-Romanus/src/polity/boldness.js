// On your own word. A magistrate who will not wait for the council can spend the town's money first and be asked about it
// afterwards. A colleague may forbid it on the spot; the council remembers that it was passed over; and when he has laid
// his office down, somebody can bring him before judges. That magistrates answered for public money after their year is
// attested in the charters (Tarentum, Urso). A private man could summon an aedile or a quaestor in his very year, but nobody
// who had imperium (Varro in Gellius 13.13); that this held in a town is inferred. The sums, days and odds are the game's.
import { lower } from '../kernel.js';
import { tally } from '../number-words.js';
import { HOUSE, YEAR, affairs, councillors, fit, holdersOf, inTown, isOffice, personOf, rights, titleOf, you, yourOffices } from './state.js';
import { changeTie, tie } from './people.js';
import { alreadyPut, no, opinion } from './decrees.js';
import { PURPOSES } from './purposes.js';
import { record } from './answers.js';
import { deed } from './absence.js';
import { because } from './reasons.js';

const AFFAIRS = new Set(['spend', 'works', 'market', 'alarm', 'rites']), REST = 45, SOONEST = 30, LATEST = 300, STOPS = -8, FORGIVES = 12;
/** Those who cannot be summoned while they hold it: whoever commands or judges. Those who keep money, streets and lists can. */
const HIGHER = /chief-magistrate|^magistrate$|praetor|duovir|duumvir|dictator|consul|prefect|commander|governor|commission|strategos|suffete|sufet|quattuorvir/i, shielded = w => yourOffices(w).some(id => HIGHER.test(id) || HIGHER.test(titleOf(w, id)));
const list = w => w.constitution.bold ?? [], open = w => list(w).filter(b => !b.answered);
/** Why you may not simply do a thing; null when you may, at your own risk. */
export function boldIssue(w, purpose) {
  const p = PURPOSES[purpose], me = you(w); if (!p || !AFFAIRS.has(p.affair) || !p.budget) return no('MALFORMED', 'That cannot be done without a vote.');
  if (!yourOffices(w).length) return no('NO_OFFICE', 'Without an office nobody would open the chest for you.');
  if (!affairs(w)[p.affair].decide.length) return no('NO_OFFICE', 'Nobody settles this affair here.');
  if (rights(w, me, p.affair).alone) return no('BLOCKED', 'You may settle this alone: propose it.');
  if (!inTown(w, me)) return no('NOT_PRESENT', 'You are away from the town.');
  if (alreadyPut(w, purpose)) return no('BLOCKED', 'This has been put already, or is in force.');
  const last = list(w).at(-1); if (last && w.day - last.day < REST) return no('RECENT', `They are still talking about the last time. Wait ${tally(REST - w.day + last.day, 'days')}.`);
  return p.budget > w.treasury ? no('OVER_BUDGET', `The chest has not the ${tally(p.budget, 'coins')}.`) : null;
}
/** Whoever shares your power, is in town, and minds enough to say no: he need give no reason. */
function vetoer(w, purpose) {
  const p = PURPOSES[purpose], me = you(w), offices = [...new Set([...yourOffices(w), ...affairs(w)[p.affair].block.filter(id => isOffice(w, id))])], motion = { id: 9000 + w.day, terms: { purpose }, proposer: me, fund: 'public', budget: p.budget, pledges: {} };
  return offices.flatMap(id => holdersOf(w, id)).map(h => personOf(w, h.holder)).filter((x, i, all) => x && x.id !== me && x.household !== HOUSE && inTown(w, x.id) && all.indexOf(x) === i).map(x => ({ x, v: opinion(w, x, motion) })).filter(({ v }) => v < STOPS).sort((a, b) => a.v - b.v || a.x.id.localeCompare(b.x.id))[0]?.x ?? null;
}
export const BOLD_ORDER = Object.freeze({
  syntax: c => Object.keys(c).length === 2 && typeof c.purpose === 'string' && Object.hasOwn(PURPOSES, c.purpose), parts: () => 1, issue: (w, c) => boldIssue(w, c.purpose),
  run(w, c, ctx) {
    const g = w.constitution, p = PURPOSES[c.purpose], me = personOf(w, you(w)), veto = vetoer(w, c.purpose), needed = p.need(w) >= 12;
    if (veto) {
      because(w, `you tried to act alone: ${lower(p.name)}`, () => { changeTie(veto, HOUSE, -8); me.standing = fit(me.standing - 4, 0, 100); });
      (g.bold ??= []).push({ day: w.day, purpose: c.purpose, budget: 0, decree: null, answered: true }); trim(g);
      record(w, { title: p.name, did: 'You act without asking, and are stopped', who: veto.id, said: `${veto.name} has come into the forum with his toga pulled tight. “I forbid it,” he says, and gives no reason, because he need not.` }); ctx.report('politics', `${veto.name} forbids it`, `${p.name}: you had not asked anybody. The clerk puts the key back on its nail.`, 'significant'); return;
    }
    const d = { id: g.nextDecree++, caseId: null, affair: p.affair, proposer: me.id, decidedBy: [yourOffices(w)[0]], terms: { purpose: c.purpose, place: null, limit: p.grain, used: 0 }, budget: p.budget, spent: 0, until: w.day + p.days, closed: false, fund: 'public', rebate: p.affair === 'works' ? 1 : 0 };
    g.decrees.push(d); while (g.decrees.length > 64) { const i = g.decrees.findIndex(x => x.closed); g.decrees.splice(i < 0 ? 0 : i, 1); }
    (g.bold ??= []).push({ day: w.day, purpose: c.purpose, budget: p.budget, decree: d.id, answered: false }); trim(g);
    because(w, `you did it without asking the council: ${lower(p.name)}`, () => { me.standing = fit(me.standing + (needed ? 4 : -2), 0, 100); for (const x of w.people) if (x.household !== HOUSE) { const wants = p.wanted[x.interest] ?? 0, n = Math.trunc(wants / 3) - (x.roles.includes('council') ? wants > 8 ? 3 : 7 : 0); if (n) changeTie(x, HOUSE, n); } });
    deed(w, `${p.name}: you did it on your own word, and asked nobody.`, needed, 6 + p.budget / 60);
    const loud = councillors(w).filter(x => x.id !== me.id && x.household !== HOUSE && inTown(w, x.id)).sort((a, b) => (p.wanted[a.interest] ?? 0) - (p.wanted[b.interest] ?? 0) || a.id.localeCompare(b.id))[0];
    record(w, { title: p.name, did: 'You act on your own word', who: loud?.id ?? null, teller: !loud, said: `${needed ? 'By evening the men are at work, and people stop to watch.' : 'The clerk counts out the money and asks twice whose name he should write.'} ${loud ? `“A good thing, perhaps,” says ${loud.name}. “I look forward to the day when he explains to us who voted for it.”` : ''}` });
    ctx.report('politics', `On your own word: ${lower(p.name)}`, `${tally(p.budget, 'coins')} may be drawn from the chest. Nobody has voted it. ${shielded(w) ? 'Nobody summons a man with your powers. Afterwards somebody will.' : 'A man in your place can be summoned any day.'}`, 'significant');
  }
});
const trim = g => { while (g.bold.length > 12) g.bold.splice(0, 1); };
/** What nobody voted and you may still be asked about. */
export const unanswered = open;
/** When you can be summoned, or when they have waited long enough, whoever likes you least reads out the sums. */
export function boldDay(w, ctx) {
  const due = open(w); if (!due.length || w.desk.cases.some(c => c.kind === 'charge' && c.state !== 'settled')) return; const age = w.day - due[0].day, free = !shielded(w); if (age < SOONEST || !free && age < LATEST) return;
  const sum = due.reduce((n, b) => n + b.budget, 0), what = due.map(b => lower(PURPOSES[b.purpose].name)), accuser = councillors(w).filter(p => p.id !== you(w) && p.household !== HOUSE && inTown(w, p.id)).sort((a, b) => tie(a, HOUSE) - tie(b, HOUSE) || a.id.localeCompare(b.id))[0]; for (const b of due) b.answered = true;
  if (!accuser || tie(accuser, HOUSE) > FORGIVES) { ctx.report('politics', 'Nobody asks', `The tablets for ${what[0]} were read out in the council. There was a silence. Then somebody asked about the weather.`, 'significant'); return; }
  ctx.open('charge', { cause: `${tally(sum, 'coins')} spent on ${what.slice(0, 2).join(' and ')} that nobody had voted`, accuser: accuser.id, sum, served: due.some(b => PURPOSES[b.purpose].need(w) >= 8) || w.day - due[0].day < YEAR && due.length === 1 });
}
export function validateBold(w, must, record_, int) { const b = w.constitution.bold; if (b === undefined) return; must(Array.isArray(b) && b.length <= 12, 'what you did unasked'); for (const x of b) { record_(x, 'day purpose budget decree answered'); must(int(x.day, 0, w.day) && Object.hasOwn(PURPOSES, x.purpose) && int(x.budget, 0, 1e6) && (x.decree === null || int(x.decree, 0, 1e9)) && typeof x.answered === 'boolean', 'a thing done unasked'); } }
