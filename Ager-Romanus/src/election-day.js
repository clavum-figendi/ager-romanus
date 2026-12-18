// Election day, read out group by group. Presentation only: the vote itself is decided in society.js and
// recorded in w.society.elections; this module re-tells that record as a count the player can watch.
//
// What it rests on. At Rome, until the lex Gabinia of 139 BCE, a citizen gave his vote aloud to a teller
// (rogator), who pricked a point (punctum) against the candidate's name on a tablet; afterwards the vote was
// written on a small waxed tablet (tabella) and dropped into a basket (Cicero, De legibus 3.33–39 on the
// ballot laws; Pro Plancio 53 for candidates "carrying the points"). Assemblies voted by groups and the
// results were read out group by group (renuntiatio) until the places were filled. The charter of the
// Flavian municipium of Malaca (lex Malacitana 55–57) shows a town doing the same by curiae, in an order
// drawn by lot. How a Republican colony voted is not recorded, so the groups here are the game's own three
// constituencies and each candidate's personal following, and the order of reading is the game's choice.
import {houseRunner} from './house.js';

const PARTS = Object.freeze([
  ['people', 'The common households', 'Smallholders, tenants and craftsmen: the many, with little property each.'],
  ['landowners', 'The landed families', 'The houses that hold the estates and sit in the council.'],
  ['priests', 'The priesthoods', 'The colleges that keep the town’s rites, and those who follow their lead.'],
  ['own', 'Friends, clients and the day', 'Each man’s own following: kin, clients, the weight of office held, and the luck of the day.']
]);
const ORDINAL = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
const sum = a => a.reduce((n, v) => n + v, 0);
const compare = totals => (a, b) => totals[b] - totals[a] || (a < b ? -1 : a > b ? 1 : 0);

/** The most recent poll for the town's chief office, or null where no vote has been held (or none is held at all). */
export function lastPoll(w) {
  const s = w?.society; if (!s?.elections?.length) return null;
  return s.elections.findLast(x => x.office === s.primaryOffice) ?? null;
}
/** How votes were given in the year of a poll: aloud before the ballot law of 139 BCE, on tablets after it. */
export const votingManner = yearBCE => yearBCE > 139 ? 'voice' : 'tablet';

/**
 * The count of a poll, in the order it is read out. Each step adds one group's votes to every candidate.
 * The order runs from the group that separates the candidates least to the one that separates them most,
 * so the result stays open as long as the figures allow. Deterministic: the same poll always reads the same way.
 */
export function comitiaCount(w, poll = lastPoll(w)) {
  const s = w?.society; if (!s || !poll?.ballots?.length) return null;
  const office = s.offices.find(o => o.id === poll.office), house = poll.office === s.primaryOffice ? w.settlement?.realm?.house : null;
  const seats = house ? Math.min(2, poll.ballots.length) : 1, runner = house ? houseRunner(w) : null;
  const names = new Map(s.actors.map(a => [a.id, a.name]));
  const candidates = poll.ballots.map(b => {
    const parts = { people: b.factions.people ?? 0, landowners: b.factions.landowners ?? 0, priests: b.factions.priests ?? 0 };
    parts.own = Math.max(0, b.votes - sum(Object.values(parts)));
    const you = b.actor === s.player;
    return { actor: b.actor, name: you && runner?.name ? runner.name : names.get(b.actor) ?? b.actor, you, total: b.votes, parts };
  });
  const spread = id => { const v = candidates.map(c => c.parts[id]); return Math.max(...v) - Math.min(...v); };
  const order = PARTS.map(([id], i) => ({ id, i, spread: spread(id) })).sort((a, b) => a.spread - b.spread || a.i - b.i).map(x => x.id);
  const running = Object.fromEntries(candidates.map(c => [c.actor, 0])), steps = [];
  for (const id of order) {
    for (const c of candidates) running[c.actor] += c.parts[id];
    const totals = { ...running }, ranking = candidates.map(c => c.actor).sort(compare(totals));
    const [, label, blurb] = PARTS.find(p => p[0] === id);
    steps.push({ id, label, blurb, gained: Object.fromEntries(candidates.map(c => [c.actor, c.parts[id]])), totals, ranking });
  }
  // The record is the authority: the final order is the order of the stored ballots' votes.
  const final = candidates.map(c => c.actor).sort(compare(Object.fromEntries(candidates.map(c => [c.actor, c.total]))));
  const mine = candidates.find(c => c.you), place = mine ? final.indexOf(mine.actor) + 1 : 0;
  const yearBCE = (w.startYearBCE ?? 240) - Math.floor((poll.day - 1) / 360);
  return {
    day: poll.day, yearBCE, manner: votingManner(yearBCE), office: office?.name ?? poll.office, seats, candidates, steps, final,
    elected: final.slice(0, seats), place, standing: !mine ? 'absent' : place === 1 ? 'first' : place <= seats ? 'colleague' : 'defeated',
    margin: mine && final.length > seats ? mine.total - candidates.find(c => c.actor === final[place <= seats ? seats : seats - 1]).total : null
  };
}
/** One line on where the count stands after a step, from the player's side when his house has a man standing. */
export function standingLine(count, stepIndex) {
  const step = count.steps[stepIndex]; if (!step) return '';
  const name = id => count.candidates.find(c => c.actor === id).name, mine = count.candidates.find(c => c.you);
  const lead = step.ranking[0], next = step.ranking[1], gap = next ? step.totals[lead] - step.totals[next] : 0;
  const head = !next ? `${name(lead)} stands alone.` : gap === 0 ? `${name(lead)} and ${name(next)} are level.` : `${name(lead)} leads ${name(next)} by ${gap}.`;
  if (!mine || stepIndex === count.steps.length - 1) return head;
  const at = step.ranking.indexOf(mine.actor);
  if (at < count.seats) {
    const chaser = step.ranking[count.seats]; if (!chaser) return head;
    return `${head} Your house holds the ${ORDINAL[at]} place, ${step.totals[mine.actor] - step.totals[chaser]} clear of ${name(chaser)}.`;
  }
  const last = step.ranking[count.seats - 1];
  return `${head} Your house is ${ORDINAL[at] ?? 'far'} and needs ${step.totals[last] - step.totals[mine.actor] + 1} more to take a seat from ${name(last)}.`;
}
/** The herald's declaration and what it means for the player's house. */
export function declaration(count) {
  const name = id => count.candidates.find(c => c.actor === id).name, [a, b] = count.elected;
  const who = b ? `${name(a)} and ${name(b)}` : name(a);
  const verdict = {
    first: b ? `Your house takes the first place. ${name(b)} sits beside you as colleague, with the same powers.` : 'Your house holds the office for another term.',
    colleague: `Your house comes second and sits beside ${name(a)} as colleague. The two hold the same powers, and each may check the other.`,
    defeated: `Your house is out of office this term. The town’s works and money pass to other hands; your own purse, your clients and your voice in the forum remain, and the town votes again next year.`,
    absent: 'Your house had no man standing.'
  }[count.standing];
  return { who, text: `The votes are read. ${who} ${b ? 'are' : 'is'} declared elected.`, verdict };
}
