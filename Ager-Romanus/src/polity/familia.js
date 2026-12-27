// Your household: six to twelve people with names, some of them enslaved. You decide the terms they live under and whether
// they go free. Nobody is bought or sold here, nobody counts in anyone's wealth, and the game does not praise you for it.
// A value appears only to work out the tax on freedom or a promised price.
import { tally } from '../number-words.js';
import { roll } from '../kernel.js';
import { stale } from './tales.js';
import { YEAR, HOUSE, affairs, fit, holdersOf, inTown, isOffice, personOf, recordOf, yearNow, you } from './state.js';
import { changeTie, makePerson, owe, tie } from './people.js';

export const TERMS = Object.freeze({ kind: 'Enough food, rest days kept, families together', ordinary: 'As most houses do', harsh: 'Little rest, short rations' });
const PLACES = [['steward', 'm', 41, { law: 50, trade: 55, farming: 45 }], ['secretary', 'm', 29, { law: 60, speech: 45 }], ['bailiff', 'm', 44, { farming: 65, building: 45 }], ['nurse', 'f', 47, { rites: 45 }], ['weaver', 'f', 26, { trade: 45 }], ['groom', 'm', 21, { war: 45 }], ['cook', 'm', 35, {}], ['kitchen maid', 'f', 17, {}]];
const NAMES = Object.freeze({ m: ['Dama', 'Syrus', 'Stichus', 'Philo', 'Geta', 'Sosia', 'Diphilus'], f: ['Phrygia', 'Eutychis', 'Chreste', 'Melissa', 'Thallusa'] });
export function seedFamilia(w) {
  w.familia = { terms: 'ordinary', members: [], freed: 0, fled: 0, last: null, deputy: null };
  PLACES.forEach(([job, sex, age, skills], i) => {
    const freed = job === 'steward', p = makePerson(w, { sex, household: HOUSE, name: NAMES[sex][(roll(w, 'familia', 0, 7) + i) % NAMES[sex].length], condition: freed ? 'freed' : 'enslaved', citizenship: freed ? recordOf(w).status === 'latin-colony' ? 'latin' : 'roman' : 'none', roles: ['household', job], ties: {}, interest: 'freed', standing: 25 });
    p.born = w.day - age * YEAR - i * 17; Object.assign(p.skills, skills);
    if (!freed) w.familia.members.push({ person: p.id, since: w.day - (2 + roll(w, 'familia-years', i, 9)) * YEAR, savings: 0, promise: null, resentment: 25 + roll(w, 'familia-mood', i, 16), willed: false, kin: job === 'nurse' ? 'kitchen maid' : job === 'kitchen maid' ? 'nurse' : null });
  });
}
export const memberOf = (w, id) => w.familia.members.find(m => m.person === id) ?? null;
export const jobOf = p => p.roles.find(r => !['household'].includes(r)) ?? '';
/** What the law would call his worth, only for the tax and the promised price. */
export const valueOf = (w, p) => 60 + Math.max(...Object.values(p.skills)) + (p.skills.law >= 55 ? 40 : 0);
/** Five in the hundred when the owner is a Roman citizen (Livy 7.16); none is known for Latin colonies or for Agyrium. */
export const taxOf = (w, p) => personOf(w, you(w))?.citizenship === 'roman' ? Math.ceil(valueOf(w, p) / 20) : 0;
/** The rod needs a magistrate with the right to use it. */
export const rodHolder = w => affairs(w).justice.decide.filter(id => isOffice(w, id)).flatMap(id => holdersOf(w, id)).find(h => inTown(w, h.holder))?.holder ?? null;
const all = (w, n) => { for (const m of w.familia.members) m.resentment = fit(m.resentment + n, 0, 100); };
export const MOOD = r => r < 20 ? 'at ease' : r < 40 ? 'does what is asked' : r < 55 ? 'silent' : r < 70 ? 'slow at work, and looks away' : r < 85 ? 'has been seen at the road' : 'whispers at night';
export const FAMILIA_ACTS = Object.freeze(['terms', 'savings', 'take', 'promise', 'free', 'deputy', 'will', 'count']);
/** Whoever heads the household for you and may have somebody under him. */
const stewardOf = w => w.people.find(p => p.household === HOUSE && p.roles.includes('steward')) ?? null;
/** Whether names are being taken for a Roman count this season: every fifth year, and only a Roman citizen’s people could be freed by it (Cicero, Topica 10). */
export const countOpen = w => personOf(w, you(w))?.citizenship === 'roman' && yearNow(w) % 5 === 4 && w.day % YEAR < 300;
export function familiaIssue(w, c, no) {
  const m = memberOf(w, c.person), p = personOf(w, c.person);
  if (c.act === 'terms') return Object.hasOwn(TERMS, c.value) ? null : no('MALFORMED', 'Choose how the household is to live.');
  if (!m || !p) return no('NOT_ASKED', 'Nobody of that name is held in your house.');
  if (c.act === 'savings') return m.savings < 0 || m.savings > 0 ? no('BLOCKED', 'That is agreed already.') : null;
  if (c.act === 'take') return m.savings > 0 ? null : no('BLOCKED', 'There is nothing put by.');
  if (c.act === 'deputy') return !stewardOf(w) ? no('NOT_ASKED', 'You have no steward whose deputy it could be.') : w.familia.deputy === p.id ? no('BLOCKED', 'That is so already.') : null;
  if (c.act === 'will') return null;
  if (c.act === 'count') return countOpen(w) ? null : no('BLOCKED', personOf(w, you(w))?.citizenship === 'roman' ? 'The censors at Rome are not taking names this year.' : 'Only a Roman citizen could free somebody by the count at Rome.');
  if (c.act === 'promise') return m.promise ? no('BLOCKED', 'A promise has been made and stands.') : null;
  if (c.act === 'free') {
    if (!rodHolder(w)) return no('NOT_PRESENT', 'The rod needs a magistrate with the right to judge, and there is none in town today.');
    const judge = personOf(w, rodHolder(w)); if (judge.id !== you(w) && tie(judge, HOUSE) <= -50) return no('BLOCKED', `${judge.name} will not sit for you.`);
    return null;
  }
  return null;
}
export function runFamilia(w, c, ctx) {
  const m = memberOf(w, c.person), p = personOf(w, c.person), f = w.familia;
  switch (c.act) {
    case 'terms': f.terms = c.value; ctx.report('population', 'The household', TERMS[c.value] + '.'); break;
    case 'savings': m.savings = 1; ctx.report('population', `${p.name} may keep what is put by`, 'Yours in law, theirs in practice.'); break;
    case 'take': ctx.pay(w, -m.savings); m.savings = 0; m.resentment = fit(m.resentment + 30, 0, 100); all(w, 6); ctx.report('population', `You take back what ${p.name} had saved`, 'The law allows it. Nobody in the kitchen speaks when you come in.', 'significant'); break;
    case 'promise': { const year = c.value === 'year', o = owe(w, you(w), p.id, 'freedom', { open: true, due: year ? w.day + 4 * YEAR : null }); m.promise = { kind: year ? 'year' : 'price', amount: year ? w.day + 4 * YEAR : valueOf(w, p), debt: o.id }; if (!year && !m.savings) m.savings = 1; ctx.report('population', `A promise to ${p.name}`, year ? 'Freedom in four years. You said it before the household gods.' : `Freedom when ${tally(m.promise.amount, 'coins')} are put by.`, 'significant'); break; }
    case 'free': free(w, p, m, ctx, 'rod'); break;
    case 'count': free(w, p, m, ctx, 'count'); break;
    case 'deputy': f.deputy = p.id; m.resentment = fit(m.resentment - 8, 0, 100); ctx.report('population', `${tally(p.name, 'works')} under ${stewardOf(w).name}`, 'A deputy, whom others would have had to buy. He keeps the second set of keys, and learns what they are for.'.replace(/He/, p.sex === 'f' ? 'She' : 'He')); break;
    case 'will': m.willed = !m.willed; m.resentment = fit(m.resentment + (m.willed ? -6 : 14), 0, 100); ctx.report('population', m.willed ? `${p.name} is in your will` : `${p.name} is no longer in your will`, m.willed ? '“Let him be free.” Seven witnesses have pressed their rings into the wax, and by evening the kitchen knows.'.replace('him', p.sex === 'f' ? 'her' : 'him') : 'One line has been smoothed out. The kitchen knows that too.'); break;
  }
}
/** How somebody is set free: before a magistrate, by being entered at the count, or by the master’s will. */
const HOW = Object.freeze({ rod: w => `Touched with the rod before ${personOf(w, rodHolder(w))?.name ?? 'the magistrate'}.`, count: () => 'Entered with the citizens at Rome, with your word for it.', will: () => 'It stood in the will, and the seals were whole.' });
function free(w, p, m, ctx, how) {
  const tax = taxOf(w, p), latin = recordOf(w).status === 'latin-colony'; if (tax) ctx.pay(w, tax);
  w.familia.members = w.familia.members.filter(x => x !== m); w.familia.freed++; all(w, -8); w.familia.last = { name: p.name, how: 'freed', day: w.day };
  const o = m.promise && w.obligations.find(x => x.id === m.promise.debt); if (o && o.settled === null) o.settled = w.day;
  p.condition = 'freed'; p.citizenship = latin ? 'latin' : recordOf(w).status === 'provincial-city' ? 'peregrine' : 'roman'; p.household = `house:${p.id}`; p.roles = ['broker', 'freed']; p.standing = 30; p.unit = roll(w, 'freed-unit', Number(p.id.slice(1)), 4);
  // They owe respect and some agreed days, and have a memory and aims of their own.
  if (w.familia.deputy === p.id) w.familia.deputy = null;
  p.ties = { [HOUSE]: fit(70 - m.resentment, -20, 70) }; owe(w, p.id, you(w), 'support', { open: true });
  ctx.report('population', `${p.name} is free`, `${HOW[how](w)}${tax ? ` The tax is ${tally(tax, 'coins')}.` : ''}${latin && yearNow(w) <= 177 ? ' A Roman magistrate would ask you to swear that it was not done to change citizenship (Livy 41.9).' : ''} ${p.sex === 'f' ? 'She' : 'He'} will come on the agreed days, and otherwise has a door of ${p.sex === 'f' ? 'her' : 'his'} own.`, 'significant');
}
export function familiaMonth(w) {
  for (const m of w.familia.members) if (m.savings > 0) { const p = personOf(w, m.person); m.savings += p ? 1 + Math.floor(Math.max(...Object.values(p.skills)) / 40) : 1; }
}
/** When the master dies his will is read: those named in it are free. Heirs who have less than they hoped for obey it all the same. */
export function willRead(w, ctx) { for (const m of w.familia.members.filter(x => x.willed)) { const p = personOf(w, m.person); if (p) free(w, p, m, ctx, 'will'); } }
/** A deputy learns the steward’s work, and takes his place when he is gone. */
function deputyYear(w, ctx) {
  const f = w.familia, d = f.deputy && personOf(w, f.deputy); if (!d) { f.deputy = null; return; }
  for (const k of ['law', 'trade', 'farming']) d.skills[k] = fit(d.skills[k] + 3, 0, 100);
  if (!stewardOf(w)) { d.roles = ['household', 'steward']; f.deputy = null; ctx.report('population', `${d.name} has the keys`, 'The old steward is gone, and nobody had to ask where anything was.'); }
}
export function familiaYear(w, ctx) {
  const f = w.familia; if (!f.members.length) return; deputyYear(w, ctx);
  for (const m of f.members) {
    let n = 5 + (w.day - m.since > 6 * YEAR && !m.promise ? 4 : 0) + (f.terms === 'harsh' ? 6 : 0) - (m.savings ? 5 : 0) - (m.promise || m.willed ? 4 : 0) - (f.terms === 'kind' ? 2 : 0);
    if (m.promise?.kind === 'year' && w.day >= m.promise.amount) { n += 30; m.promise = null; for (const o of f.members) if (o !== m) o.resentment = fit(o.resentment + 6, 0, 100); ctx.report('population', 'A broken promise in the house', `The year you named to ${personOf(w, m.person)?.name} has gone by.`, 'significant'); }
    m.resentment = fit(m.resentment + n, 0, 100);
  }
  for (const m of [...f.members]) {
    const p = personOf(w, m.person), r = m.resentment; if (!p) { f.members = f.members.filter(x => x !== m); continue; }
    if (m.promise?.kind === 'price' && m.savings >= m.promise.amount) { if (rodHolder(w)) { ctx.pay(w, -m.savings); free(w, p, m, ctx, 'rod'); } continue; }
    const chance = 30 + (r > 50 ? Math.floor((r - 50) * 100 / 9) : 0);
    if (roll(w, 'flight', w.day * 128 + Number(p.id.slice(1)), 10000) < chance) {
      f.members = f.members.filter(x => x !== m); f.fled++; f.last = { name: p.name, how: 'fled', day: w.day }; if (f.deputy === p.id) f.deputy = null; w.people = w.people.filter(x => x !== p); all(w, 2);
      ctx.report('population', `${p.name} is gone`, 'The bed is cold and the back door was on the latch. Somebody has seen a figure on the road towards the hills.', 'significant');
    }
  }
  const mean = f.members.length ? Math.floor(f.members.reduce((n, m) => n + m.resentment, 0) / f.members.length) : 0;
  if (mean > 75 && roll(w, 'plot', w.day, 100) < 3) ctx.open('house-plot', {}); else if (mean > 55 && !stale(w, 'house-petition')) ctx.open('house-petition', {});
}
export function validateFamilia(w, must, record, int) {
  const f = w.familia; record(f, 'terms members freed fled last deputy'); must(Object.hasOwn(TERMS, f.terms) && f.members.length <= 12 && int(f.freed, 0, 1e4) && int(f.fled, 0, 1e4) && (f.deputy === null || !!personOf(w, f.deputy)), 'the household');
  for (const m of f.members) { record(m, 'person since savings promise resentment willed kin'); must(int(m.resentment, 0, 100) && int(m.savings, 0, 1e6) && typeof m.willed === 'boolean', 'somebody of the household'); }
}
export { changeTie };
