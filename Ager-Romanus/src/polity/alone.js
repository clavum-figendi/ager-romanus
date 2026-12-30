// What somebody in your place settles by himself, without a decree and without asking. Whoever keeps the money decides who
// is paid first, whom he presses, and when he opens his books. A settler in a town that is being founded speaks for others,
// swaps plots and stands witness. A man without office calls people to his table and writes letters. Each of these pleases
// somebody and lets somebody else wait, and they remember it. The keeping of money is inferred from quaestors at Firmum and
// Rome; the forms that it takes here, and all the rest, are invented.
import { tally } from '../number-words.js';
import { lower, roll } from '../kernel.js';
import { HOUSE, affairs, councillors, fit, inTown, nameOf, personOf, phaseOf, recordOf, you, yourOffices } from './state.js';
import { changeTie, feeling, tie } from './people.js';
import { pleads } from './petitions.js';
import { harbourOf } from '../seaways.js';
import { because } from './reasons.js';
import { record } from './answers.js';

const month = w => Math.floor(w.day / 30), crowd = (w, kinds, n) => { for (const p of w.people) if (p.household !== HOUSE && kinds.includes(p.interest)) changeTie(p, HOUSE, n); };
const name = (w, n) => { const p = personOf(w, you(w)); p.standing = fit(p.standing + n, 0, 100); };
/** The same few people for a month: whoever has a claim, a debt or a quarrel this time. */
function some(w, key, count, test) {
  return w.people.filter(p => p.where === 'town' && p.household !== HOUSE && !p.roles.includes('roman') && test(p)).map(p => [roll(w, `${key}-${month(w)}`, p.id, 1000), p]).sort((a, b) => a[0] - b[0] || a[1].id.localeCompare(b[1].id)).slice(0, count).map(([, p]) => p);
}
const man = test => p => p.sex === 'm' && test(p);
const claimants = w => some(w, 'claim', 3, man(p => ['traders', 'freed', 'smallholders', 'labourers', 'veterans'].includes(p.interest))), debtors = w => some(w, 'debtor', 2, man(p => ['landed', 'old', 'tenants', 'smallholders', 'traders', 'new'].includes(p.interest) && !p.roles.includes('candidate')));
const neighbours = w => some(w, 'plot', 2, man(p => ['smallholders', 'new', 'veterans', 'tenants'].includes(p.interest))), parties = w => some(w, 'witness', 2, man(p => p.condition !== 'enslaved'));
const GROUPS = Object.freeze({ new: 'Those who came with the last carts', veterans: 'The old soldiers', tenants: 'Those who have no plot yet', freed: 'The freedmen' });
const keeper = w => yourOffices(w).some(id => affairs(w).spend.carryOut.includes(id) && !affairs(w).spend.decide.includes(id));
const founding = w => w.constitution.phase === 'founding' && !yourOffices(w).length, commons = w => recordOf(w).id === 'carthage-122' && w.constitution.phase === 'repealed', free = w => !yourOffices(w).length && !founding(w);
const farm = w => { const group = w.society.actors.find(a => a.id === w.society.player).group; return w.estates.find(e => w.society.tenures.some(t => t.owner === group && t.estate === e.id)) ?? null; };

/**
 * Every act: who can do it, whom it can be done with, how many days must pass before it is done again, and what it does.
 * `run` returns what is said, and by whom.
 */
export const ACTS = Object.freeze({
  first: { when: keeper, rest: 30, title: 'Whom to pay first', text: 'Three men have claims on the chest, all of them just. It is market day once.', label: p => `Pay ${p.name}`, who: claimants, run(w, p) {
    for (const q of claimants(w)) changeTie(q, HOUSE, q === p ? 9 : -4); return [p, 'He counts it twice, and the second time aloud, so that the other two can hear.']; } },
  press: { when: keeper, rest: 30, group: 'debt', title: 'A debt to the town', text: 'Two names have stood in the tablets since last year.', label: p => `Press ${p.name}`, who: debtors, run(w, p) { const q = 20 + roll(w, 'pressed', w.day, 30); w.treasury += q; changeTie(p, HOUSE, -9); crowd(w, ['landed'], 1); return [p, `“You could have said it quietly,” says ${p.name}, and puts ${q} coins on the table, one at a time.`]; } },
  time: { when: keeper, rest: 30, group: 'debt', title: 'A debt to the town', text: 'Two names have stood in the tablets since last year.', label: p => `Give ${p.name} until the harvest`, who: debtors, run(w, p) { changeTie(p, HOUSE, 9); for (const q of debtors(w)) if (q !== p) changeTie(q, HOUSE, -3); return [p, 'He says that he will not forget it. He says it on the doorstep, and again from the street.']; } },
  books: { when: keeper, rest: 170, title: 'Open your books', text: 'You may lay the tablets out in the forum before anybody asks for them.', label: () => 'Lay the tablets out', who: () => [null], run(w) {
    const reader = some(w, 'reader', 1, man(p => p.traits.includes('honest') || p.traits.includes('careful')))[0] ?? some(w, 'reader', 1, man(() => true))[0], clean = !w.constitution.episodes.some(e => e.conflict) && w.constitution.gifts < 3; name(w, clean ? 2 : -2);
    for (const p of councillors(w)) if (p.id !== you(w)) changeTie(p, HOUSE, p.traits.includes('greedy') ? -4 : 2); return [reader, clean ? 'He reads all of it, with his finger, and moves his lips. Then he says: “It is right.” He sounds a little disappointed.' : 'He stops at one line and goes back. He does not say anything. He asks somebody else to read it to him.']; } },
  speak: { when: founding, rest: 25, title: 'Speak for somebody', text: 'The commissioners sit under an awning and hear whoever is loudest. Four groups have asked you to go with them.', label: (p, w, which) => GROUPS[which], who: () => Object.keys(GROUPS), group: 'speak', run(w, which) {
    crowd(w, [which], 8); crowd(w, Object.keys(GROUPS).filter(k => k !== which), -2); name(w, 1); const p = some(w, 'spoke', 1, q => q.interest === which)[0] ?? null; return [p, 'They are heard on the same afternoon. The others are told to come back tomorrow, and look at you.']; } },
  swap: { when: w => founding(w) && !!farm(w), rest: 60, title: 'Swap plots with a neighbour', text: 'He has a wet corner beside your land, and you have a dry one beside his. The surveyors do not mind, as long as the stones are moved together.', label: p => `Swap with ${p.name}`, who: neighbours, run(w, p) { const e = farm(w); e.soil = fit(e.soil + 3, 0, 100); changeTie(p, HOUSE, 10); for (const q of neighbours(w)) if (q !== p) changeTie(q, HOUSE, -3); return [p, 'You carry the stone between you. He sets it straight, steps back, and sets it straight again.']; } },
  witness: { when: founding, rest: 20, title: 'Stand witness', text: 'Two men each say that the other’s ox is his. Both of them were there when you bought yours.', label: p => `Stand witness for ${p.name}`, who: parties, run(w, p) { for (const q of parties(w)) changeTie(q, HOUSE, q === p ? 12 : -9); return [p, 'The ox goes with him. It goes very slowly, and everybody has time to look at everybody else.']; } },
  gather: { when: free, rest: 60, coins: 20, title: 'Call people to your table', text: 'Twelve couches, two kinds of fish, and whatever is said after the second jug.', label: () => 'Send round the invitations · 20', who: () => [null], run(w) {
    const guests = (commons(w) ? w.people.filter(p => p.roles.includes('broker')) : councillors(w)).filter(p => p.household !== HOUSE && inTown(w, p.id) && tie(p, HOUSE) > -40); for (const p of guests) changeTie(p, HOUSE, 4); const host = guests[roll(w, 'guest', w.day, Math.max(1, guests.length))] ?? null; crowd(w, ['labourers'], -1);
    return [host, `${guests.length} have come. ${host ? 'He stays longest. On the way out he says what he had come to say.' : 'Nobody stays long.'}`]; } },
  letter: { when: free, rest: 60, title: 'Write to Rome', text: 'A letter that asks for nothing is read more gladly than any other.', label: (p, w, which) => w.settlement.realm.rome.friends[which].name, who: () => ['0', '1', '2'], run(w, which) { const f = w.settlement.realm.rome.friends[which]; f.favour = fit(f.favour + 4, 0, 100); return [null, `${f.name} answers in his own hand, eleven words, and one of them is “soon”.`]; } },
  boats: { when: w => free(w) && !!harbourOf(w) && pleads(w, 'works'), rest: 45, title: 'Your boatmen', text: 'The dealers have named a price for bringing sacks up from the ships. Your men do whatever you say, and the other boats do whatever your men do.', label: (p, w, which) => which === 'in' ? 'Take their price' : 'Keep the boats on the bank', who: () => ['in', 'out'], run(w, which, ctx) {
    const p = some(w, 'boat', 1, man(q => ['freed', 'labourers'].includes(q.interest)))[0] ?? null;
    if (which === 'in') { ctx.pay(w, -24); crowd(w, ['traders'], 5); crowd(w, ['freed', 'labourers'], -4); return [p, 'He spits on the rope, and pulls. By evening the sacks are up, and he has not said good night.']; }
    w.price = Math.min(400, w.price + 6); crowd(w, ['freed', 'labourers'], 7); crowd(w, ['traders'], -7); name(w, 1); return [p, 'Forty boats lie on the mud with their keels up. After three days there is another price. He tells you what it is, and grins.']; } },
  chest: { when: commons, rest: 40, title: 'The common chest', text: 'There is no town, so there is no treasury. There is a box, and you keep the key.', label: p => `Give ${p.name} what she needs until the harvest`, who: w => some(w, 'chest', 2, p => p.sex === 'f'), run(w, p) { w.treasury = Math.max(0, w.treasury - 20); for (const q of some(w, 'chest', 2, x => x.sex === 'f')) changeTie(q, HOUSE, q === p ? 12 : -4); name(w, 1); return [p, 'She asks what she has to sign. There is nothing to sign, you say. She looks at the box as if it might change its mind.']; } },
  spokesman: { when: commons, rest: 120, title: 'Who speaks to the governor', text: 'Somebody has to ride to Utica and stand in the hall until he is noticed.', label: p => `Send ${p.name}`, who: w => some(w, 'spokesman', 3, p => p.sex === 'm' && p.skills.speech >= 35), run(w, p) { const good = p.skills.speech + roll(w, 'utica', w.day, 40) > 70; changeTie(p, HOUSE, 8); for (const q of some(w, 'spokesman', 3, x => x.sex === 'm' && x.skills.speech >= 35)) if (q !== p) changeTie(q, HOUSE, -3); w.constitution.service = fit(w.constitution.service + (good ? 4 : -1), 0, 100); return [p, good ? 'He was noticed on the second day. The governor has written your names down, with the plots beside them.' : 'He stood there for five days. On the sixth he was asked whether he was waiting for somebody.']; } },
});
const last = (w, act) => w.constitution.alone[ACTS[act].group ?? act] ?? null;
const people = act => ['speak', 'letter', 'boats'].includes(act);
/** Everything that you could settle by yourself today, each with the people or things it could be about. */
export const offered = w => Object.entries(ACTS).filter(([act, a]) => a.when(w) && (last(w, act) === null || w.day - last(w, act) >= a.rest)).map(([act, a]) => ({ act, title: a.title, text: a.text, choices: a.who(w).map(x => ({ which: x === null ? '' : typeof x === 'string' ? x : x.id, label: a.label(typeof x === 'string' ? null : x, w, x), hint: x && typeof x !== 'string' ? feeling(tie(x, HOUSE)) : '' })) })).filter(x => x.choices.length);
export const ALONE_ORDER = Object.freeze({
  parts: () => 1, syntax: (c, keys) => keys(c, 3) && typeof c.act === 'string' && Object.hasOwn(ACTS, c.act) && typeof c.which === 'string' && c.which.length < 20,
  issue(w, c, no, purse) {
    const a = ACTS[c.act]; if (!a.when(w)) return no('NO_OFFICE', 'This is not yours to settle in your place.'); if (!inTown(w, you(w))) return no('NOT_PRESENT', 'You are away from the town.');
    const day = last(w, c.act); if (day !== null && w.day - day < a.rest) return no('RECENT', `It was settled not long ago. Ask again in ${tally(a.rest - w.day + day, 'days')}.`);
    if ((a.coins ?? 0) > purse.wealth) return no('OVER_BUDGET', `The family has not the ${a.coins} coins.`);
    return a.who(w).some(x => (x === null ? '' : typeof x === 'string' ? x : x.id) === c.which) ? null : no('NOT_ASKED', 'He has not asked you.');
  },
  run(w, c, ctx) {
    const a = ACTS[c.act], x = people(c.act) || !c.which ? c.which || null : personOf(w, c.which), label = a.label(typeof x === 'string' ? null : x, w, x).split(' · ')[0]; w.constitution.alone[a.group ?? c.act] = w.day; if (a.coins) ctx.pay(w, a.coins);
    const [p, said] = because(w, `you settled it by yourself: ${lower(a.title)}`, () => a.run(w, x, ctx)); record(w, { title: a.title, did: label, who: p?.id ?? null, said }); ctx.report('politics', a.title, `${label}. ${p && !said.includes(p.name) ? `${nameOf(w, p.id)}: ` : ''}${said}`);
  },
});
export function validateAlone(w, must, record_, int) { const a = w.constitution.alone; must(!!a && Object.entries(a).every(([k, d]) => (Object.hasOwn(ACTS, k) || k === 'debt') && int(d, 0, w.day)) && phaseOf(w).name.length > 0, 'what you settled alone'); }
