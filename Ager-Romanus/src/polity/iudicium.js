// The trial. Eleven names are drawn from the council; your accuser has struck out two more, who were your friends, and you
// strike out two. Nine sit. You plead three times: what the question is, what proves it, and how it ends (Ad Herennium 1.18-25
// on the kinds of question, 2.47-50 on the close). Then each drops a tablet: A for absolvo, C for condemno; when they are
// equal you go free (attested for the courts of Rome). The number of judges and what moves each of them are the game's.
// Everything here follows from the record and from what is chosen: there is no throw of the dice when the tablets fall.
import { roll } from '../kernel.js';
import { HOUSE, councillors, fit, inTown, nameOf, personOf, you } from './state.js';
import { tie } from './people.js';
import { no } from './decrees.js';

export const STRIKES = 2, SEATS = 9;
const traits = (p, table) => p.traits.reduce((n, t) => n + (table[t] ?? 0), 0);
export const trialOf = (w, id) => w.desk.cases.find(c => c.id === id && c.kind === 'charge' && c.state !== 'settled') ?? null;
const clean = w => !w.constitution.fraud && w.constitution.gifts < 3 && !w.constitution.episodes.some(e => e.conflict);
const accuserOf = (w, c) => personOf(w, c.data.accuser) ?? null;
/** The names drawn, less the two whom the accuser would not have; each with where he stands before a word is said. */
export function panel(w, c) {
  const foe = accuserOf(w, c), drawn = (list => list.length >= SEATS + STRIKES + 1 ? list : [...list, ...w.people.filter(p => p.roles.includes('broker') && !p.roles.includes('council') && p.household !== HOUSE && inTown(w, p.id) && p.id !== foe?.id)])(councillors(w).filter(p => p.id !== you(w) && p.household !== HOUSE && p.id !== foe?.id && (inTown(w, p.id) || p.where === 'country')))
    .map(p => [roll(w, `jury-${c.id}`, p.id, 1000), p]).sort((a, b) => a[0] - b[0] || a[1].id.localeCompare(b[1].id)).slice(0, SEATS + STRIKES * 2).map(([, p]) => p);
  const spare = Math.max(0, Math.min(STRIKES, drawn.length - SEATS)), gone = new Set([...drawn].sort((a, b) => tie(b, HOUSE) - tie(a, HOUSE) || a.id.localeCompare(b.id)).slice(0, spare));
  return drawn.filter(p => !gone.has(p)).map(p => ({ id: p.id, name: p.name, trait: p.traits[0] ?? 'careful', at: opening(w, c, p) }));
}
function opening(w, c, p) {
  const foe = accuserOf(w, c), me = personOf(w, you(w));
  return Math.trunc(tie(p, HOUSE) / 4) - (foe ? Math.trunc(tie(p, foe.household) / 8) : 0) + Math.trunc((me.standing - 50) / 6) - 10 - w.constitution.convictions * 6 + roll(w, `mind-${c.id}`, p.id, 7) - 3;
}
/** The three times you speak, and what can be said each time. `move` says how far one judge goes along with it. */
export const ROUNDS = Object.freeze([
  { name: 'What is the question?', gloss: 'Constitutio', lines: [
    { id: 'fact', title: 'It did not happen like that', say: 'He tells you a story. Ask him for the day, the hour, and who held the lamp.', move: (w, c, p) => (clean(w) && !c.data.sum ? 7 : -5) + traits(p, { careful: 2, honest: clean(w) && !c.data.sum ? 2 : -4 }) },
    { id: 'need', title: 'It had to be done', say: 'I did it. I would have asked you, if hunger and water had been willing to wait for a quorum.', move: (w, c, p) => (c.data.served ? 6 : c.data.sum ? 1 : -3) + traits(p, { bold: 4, honest: 2, stubborn: -2, careful: -2 }) },
    { id: 'law', title: 'Show me the law', say: 'I have heard what he feels. I have not yet heard which law I have broken.', move: (w, c, p) => 1 + traits(p, { careful: 5, stubborn: 4, honest: -3, bold: -1, vain: 1 }) }] },
  { name: 'What proves it?', gloss: 'Argumentatio', lines: [
    { id: 'tablets', title: 'Read the tablets aloud', say: 'Here is every coin, and the name of the man who took it. Read slowly. Some of you are in it.', move: (w, c, p) => (clean(w) ? 6 : -7) + traits(p, { careful: 3, honest: 3, greedy: -3, idle: -2 }) },
    { id: 'witness', title: 'Call a witness', say: 'He owes me something, and you all know it. Hear him anyway.', move: (w, c, p) => (w.obligations.some(o => o.settled === null && o.creditor === you(w)) ? 5 : 0) + traits(p, { devout: 3, vain: 1, honest: -1 }) },
    { id: 'accuser', title: 'Ask who gains by it', say: 'And now ask yourselves whose office begins when mine is spoiled.', move: (w, c, p) => { const foe = accuserOf(w, c); return (foe ? Math.max(-4, Math.min(5, Math.trunc(-tie(p, foe.household) / 6))) : 1) + traits(p, { greedy: 4, vain: 3, bold: 2, careful: -3, devout: -2 }); } }] },
  { name: 'How does it end?', gloss: 'Peroratio', lines: [
    { id: 'house', title: 'Bring in your family', say: 'They stand behind you in dark wool, and the youngest does not understand why nobody speaks to him.', move: (w, c, p) => 2 + traits(p, { devout: 5, vain: 3, idle: 3, stubborn: -4, honest: -1 }) },
    { id: 'deeds', title: 'Say what you have done', say: 'Go out by the gate, any gate, and look. Then come back and vote.', move: (w, c, p) => Math.max(-5, Math.min(7, Math.trunc((personOf(w, you(w)).standing - 46) / 4))) + traits(p, { bold: 3, honest: 1, greedy: -1 }) },
    { id: 'mercy', title: 'Leave it to them', say: 'I have nothing to add. You know me, and you will meet me tomorrow, whatever you do.', move: (w, c, p) => 2 + traits(p, { honest: 4, stubborn: 3, careful: 1, vain: -2, greedy: -2 }) }] }
]);
const voice = w => Math.trunc((personOf(w, you(w)).skills.speech - 38) / 9);
/** How the bench stands after each plea so far: a list of judges with `at`, above nothing for you and below it against you. */
export function weighed(w, c, { strike = [], pleas = '', patron = false } = {}) {
  const seats = panel(w, c), out = strike.filter(id => seats.some(p => p.id === id)); while (seats.length - out.length > SEATS) out.push(seats.findLast(p => !out.includes(p.id)).id);
  return seats.filter(p => !out.includes(p.id)).map(p => { const who = personOf(w, p.id); return { ...p, at: fit([...pleas].reduce((n, k, i) => n + ROUNDS[i].lines[k].move(w, c, who) + voice(w), p.at + (patron ? 5 : 0)), -40, 40) }; });
}
export const count = bench => ({ a: bench.filter(p => p.at > 0).length, c: bench.filter(p => p.at < 0).length, silent: bench.filter(p => p.at === 0).length });
export const free = ({ a, c }) => a >= c;
export const TRIAL_ORDER = Object.freeze({
  parts: () => 1, syntax: c => Object.keys(c).length === 5 && typeof c.case === 'string' && c.case.length < 20 && Array.isArray(c.strike) && c.strike.length <= STRIKES && c.strike.every(x => typeof x === 'string' && x.length < 20) && typeof c.pleas === 'string' && /^[012]{3}$/.test(c.pleas) && typeof c.patron === 'boolean',
  issue(w, c, ctx, decide) { const k = trialOf(w, c.case); return !k ? no('NOT_ASKED', 'That matter is closed.') : new Set(c.strike).size !== c.strike.length || c.strike.some(id => !panel(w, k).some(p => p.id === id)) ? no('MALFORMED', 'He was not drawn.') : decide({ type: 'polity.case', case: k.id, way: 'decide', option: c.patron ? 'patron' : 'plead', person: '' }); },
  run(w, c, ctx, settle) { const k = trialOf(w, c.case), votes = count(weighed(w, k, c)); k.data.verdict = votes; settle(w, k, c.patron ? 'patron' : 'plead', you(w), ctx); const last = w.constitution.answers.at(-1); if (last) { last.vote = { for: votes.a, against: votes.c, voices: [] }; last.did = free(votes) ? 'Absolvo' : 'Condemno'; last.said = free(votes) ? `${votes.a} tablets with an A, ${votes.c} with a C. ${nameOf(w, k.data.accuser) || 'Your accuser'} folds up his speech, which was longer than yours.` : `${votes.c} tablets with a C, ${votes.a} with an A. The herald reads it twice. People look at their feet, and then at your house.`; } }
});
