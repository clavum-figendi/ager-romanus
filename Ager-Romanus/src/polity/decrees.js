import { economy } from '../economy-engine.js';
import { rulesOf } from '../civic-engine.js';
// How an affair runs: propose, decide, decree, carry out, block. The same steps serve you, your colleague and your rivals:
// nothing here asks who the player is.
import { tally } from '../number-words.js';
import { lower, roll, upper } from '../kernel.js';
import { civil, dayText } from '../civil-calendar.js';
import { comitial } from '../house.js';
import { YEAR, HOUSE, affairs, actorFor, bodyDef, councillors, fit, holdersOf, inTown, instead, isOffice, nameOf, notYours, officeDef, personOf, phaseOf, recordOf, rights, table, theTitle, titleIn, whoDecides, withArticle, you, yourCall } from './state.js';
import { changeTie, owe, standBy, tie } from './people.js';
import { PURPOSES, purposeOfWork } from './purposes.js';
import { fromTheLine } from '../battle.js';
import { deed } from './absence.js';
import { contractable, supplied } from './contracts.js';
import { hear, letFromRome, named, ofYours, plead, pleads } from './petitions.js';
import { asked, putForward, record, voicesOn, voted, wordTold } from './answers.js';
import { firstDaysStill } from './first-days.js';

export const no = (code, message) => ({ ok: false, code, message });
const gov = w => w.constitution;
export const openDecrees = (w, affair, purpose = null) => gov(w).decrees.filter(d => !d.closed && d.affair === affair && (!purpose || d.terms.purpose === purpose));
export const left = d => ({ coins: Math.max(0, d.budget - d.spent), grain: Math.max(0, d.terms.limit - d.terms.used) });
const drop = (list, max, closed) => { while (list.length > max) { const i = list.findIndex(closed); list.splice(i < 0 ? 0 : i, 1); } };

/** Days a letter to Rome, or to a commander in the province, takes each way. */
export function journeyDays(w, body) { const def = bodyDef(w, body); return def && body !== 'roman-senate' && recordOf(w).status !== 'latin-colony' && recordOf(w).status !== 'roman-colony' ? 6 : Math.max(1, gov(w).romeDays); }

// ── Proposing ──
/** Why a man may not bring a proposal; null when he may. */
/** Whether the same thing lies before somebody already, or has been voted and has most of its money left. */
export function alreadyPut(w, purpose, gift = false, place = null) {
  // Men paid by the month are one thing, and a workshop on a plot that somebody has chosen is another.
  const same = x => x.terms.purpose === purpose && (purpose !== 'yards' || !x.terms.place === !place);
  return gov(w).motions.some(same) || !gift && openDecrees(w, PURPOSES[purpose].affair).some(d => same(d) && d.until - w.day > 60 && left(d).coins * 3 > d.budget);
}
/** What a family may offer to pay for although it has no right to bring it forward. */
const GIVEN = new Set(['spend', 'works', 'market', 'alarm', 'rites']);
export function proposalIssue(w, person, { purpose, budget, limit, fund, place }) {
  const p = PURPOSES[purpose]; if (!p) return no('MALFORMED', 'Nobody has heard of such a proposal.');
  const r = rights(w, person, p.affair), gift = fund === 'family' && GIVEN.has(p.affair);
  if (!r.propose && !(gift && personOf(w, person)?.roles.includes('council'))) return no('NO_OFFICE', `${affairs(w)[p.affair].propose.length ? `Only ${affairs(w)[p.affair].propose.map(x => withArticle(titleIn(w, x))).join(' or ')} may propose this.${instead(w, p.affair)}` : 'Nobody in this town may propose this.'}`);
  if (!affairs(w)[p.affair].decide.length) return no('NO_OFFICE', 'Nobody settles this affair here.');
  if (!inTown(w, person)) return no('NOT_PRESENT', 'A proposal is made in person.');
  if (alreadyPut(w, purpose, gift, place)) return no('BLOCKED', 'This has been put already.');
  if (budget > p.budget * 4 || limit > Math.max(1, p.grain) * 4) return no('OVER_BUDGET', 'No council would hear such a sum.');
  return null;
}
/** Whoever hears it first, and whoever after him, in words. */
const upTo = (w, affair, fund) => { const [first, ...rest] = table(w, affair, fund), own = bodyDef(w, first)?.filledBy === 'notables'; return own ? `${theTitle(w, first)}${rest.length ? ', and from them as a petition to ' + whoDecides(w, affair) : ''}` : whoDecides(w, affair); };
/** Puts terms before whoever decides. One man decides at once; a body takes a day and a vote; a distant decider takes the journey. */
export function propose(w, person, { purpose, budget, limit, days, place = null, caseId = null, fund = 'public' }, ctx, more = {}) {
  const p = PURPOSES[purpose], m = { id: gov(w).nextMotion++, affair: p.affair, proposer: person, terms: { purpose, place, limit, used: 0 }, fund, budget, days, at: 0, day: w.day + 1, caseId, pledges: {}, ...more };
  gov(w).motions.push(m); drop(gov(w).motions, 24, () => true);
  if (person === you(w)) ctx.report('politics', `You propose: ${lower(p.name)}`, `${p.text} ${budget ? `${tally(budget, 'coins')}. ` : ''}${limit ? `${limit} grain. ` : ''}It goes to ${upTo(w, p.affair, fund)}.`);
  step(w, m, ctx); if (person === you(w) && gov(w).motions.includes(m)) putForward(w, m, forecast(w, m)); return m;
}
/** Those who may bring an affair before the ones who decide it, and are in town: holders first, then the council where it has the right. */
export const bringers = (w, affair) => [...new Set(affairs(w)[affair].propose.flatMap(id => isOffice(w, id) ? holdersOf(w, id).map(h => h.holder) : bodyDef(w, id).kind === 'council' && bodyDef(w, id).filledBy !== 'own-custom' ? councillors(w).map(p => p.id) : []))].filter(id => id !== you(w) && inTown(w, id));
/** Whom you asked for something not long ago does not want to be asked again. */
export const askedLately = (w, id) => gov(w).asked?.[id] > w.day - 20;
/** Those of them who can be asked for a purpose, the most willing first: for their own interest, or for you. */
export function inclined(w, purpose) {
  const { affair, wanted } = PURPOSES[purpose], will = p => tie(p, HOUSE) / 2 + (wanted[p.interest] ?? 0);
  return bringers(w, affair).map(id => personOf(w, id)).sort((a, b) => askedLately(w, a.id) - askedLately(w, b.id) || will(b) - will(a) || a.id.localeCompare(b.id));
}
/** You ask somebody with the right to bring a thing. He does it for the town’s need, his own interest or your friendship, and you owe him a good turn. */
export function ask(w, p, terms, ctx) {
  const q = PURPOSES[terms.purpose], will = (q.wanted[p.interest] ?? 0) + q.need(w) + Math.trunc(tie(p, HOUSE) / 2) + Math.trunc((personOf(w, you(w)).skills.speech - 40) / 4) - (terms.budget > w.treasury / 2 ? 15 : 0) + roll(w, `ask-${terms.purpose}`, w.day, 15);
  (gov(w).asked ??= {})[p.id] = w.day; const a = record(w, { title: q.name, did: `You ask ${p.name} to bring it`, who: p.id, ...asked(w, p, terms.purpose, terms.budget, will > 0) });
  if (will > 0) { const m = propose(w, p.id, terms, ctx); m.asked = you(w); owe(w, you(w), p.id, 'support', { due: w.day + 400 }); ctx.report('politics', `${p.name} will bring it`, `${q.name}. ${a.said}`, 'significant'); }
  else ctx.report('politics', `${p.name} will not bring it`, a.said);
}
/** Whether a thing can be put at all, by you or through somebody: `{ self }`, `{ through }` or the refusal. */
export function wayToPut(w, terms) {
  const mine = proposalIssue(w, you(w), terms); if (!mine) return { self: true };
  const through = inclined(w, terms.purpose).find(p => !askedLately(w, p.id) && !proposalIssue(w, p.id, terms));
  return through ? { through } : { issue: mine };
}
/** Puts it that way. */
export function bring(w, terms, ctx) { const way = wayToPut(w, terms); if (way.self) propose(w, you(w), terms, ctx); else if (way.through) ask(w, way.through, terms, ctx); }
/** Takes a motion off the table. Whoever brought it and had your word has now seen what you did. */
function motionOver(w, m) {
  gov(w).motions = gov(w).motions.filter(x => x !== m); const me = you(w); if (m.proposer === me || m.asked === me || !inTown(w, me) || !(rights(w, me, m.affair).votes || rights(w, me, m.affair).decides)) return;
  const p = personOf(w, m.proposer), how = standBy(w, m.proposer, me, m.pledges[me] ?? 0); if (how && p) record(w, { title: PURPOSES[m.terms.purpose].name, did: how === 'kept' ? 'You stood by your word' : 'You had given your word', who: p.id, ...wordTold(w, p, how) });
}
/** A petition before a Roman: `yes`, `no` or `wait`. To Rome it takes the road there and back; the man in the town hears it the next day. */
function petition(w, m, id, ctx) {
  const at = plead(w, m, id, ctx); if (at !== 'hear') return at; let man = null;
  if (isOffice(w, id)) { man = personOf(w, actorFor(w, [id])); if (!man || w.day < m.day) return 'wait'; }
  else { if (m.sent === undefined) { m.sent = w.day; send(w, m, id); } const q = gov(w).requests.find(r => r.id === m.request); if (!q) { delete m.sent; return 'wait'; } if (w.day < q.due) return 'wait'; q.answer = 'heard'; }
  const says = hear(w, m, man); return says === 'grant' ? 'yes' : says === 'price' ? named(w, m, id, ctx) : 'no';
}
/** Moves a motion past every decider who can answer today. */
function step(w, m, ctx) {
  const deciders = table(w, m.affair, m.fund);
  while (m.at < deciders.length) {
    const id = deciders[m.at];
    if (pleads(w, m.affair) && affairs(w)[m.affair].decide.includes(id)) {
      const word = petition(w, m, id, ctx); if (word === 'wait') return; if (word === 'no') { refuse(w, m, id, ctx, null, true); return; }
    } else if (isOffice(w, id)) {
      const mine = holdersOf(w, id).some(h => h.holder === m.proposer), who = mine ? m.proposer : actorFor(w, [id]);
      if (!who) return;                                   // the office is empty or its holder is away: the affair waits
      if (!mine) {
        if (who === you(w)) { if (m.pledges[who] === undefined) return; if (m.pledges[who] < 0) { refuse(w, m, id, ctx); return; } }
        else if (w.day < m.day) return;
        else if (opinion(w, personOf(w, who), m) <= 0) { refuse(w, m, id, ctx); return; }
      }
    } else if (bodyDef(w, id).kind === 'outside') {
      if (!m.sent) { m.sent = w.day; send(w, m, id); }
      const q = gov(w).requests.find(r => r.id === m.request); if (!q || q.answer === null) return;
      if (q.answer === 'no') { refuse(w, m, id, ctx); return; }
    } else {
      if (w.day < m.day || !comitial(w, w.day) && ['assembly'].includes(bodyDef(w, id).kind)) return;
      const result = vote(w, m, id); if (!result.passed) { refuse(w, m, id, ctx, result); return; }
      m.day = w.day + 1; m.last = result;
    }
    m.at++;
  }
  decree(w, m, ctx);
}
/** What the town says of a thing that was put, when nobody counted heads. */
const inTheStreet = (w, m) => voicesOn(w, m, w.people.filter(p => p.where === 'town' && !p.roles.includes('roman') && (p.roles.includes('council') || p.roles.includes('broker'))).map(p => ({ person: p.id, weight: opinion(w, p, m) })));
function refuse(w, m, id, ctx, result = null, silent = false) {
  motionOver(w, m); const p = PURPOSES[m.terms.purpose];
  if (ofYours(w, m)) voted(w, m, { passed: false, result, judge: isOffice(w, id) ? actorFor(w, [id]) ?? id : id, voices: result ? m.voices : inTheStreet(w, m) });
  if (ofYours(w, m) && silent) ctx.report('politics', `No answer: ${lower(p.name)}`, `${upper(isOffice(w, id) ? nameOf(w, actorFor(w, [id]) ?? id) : theTitle(w, id))} ${isOffice(w, id) ? 'says' : 'say'} nothing about it, and the messenger has stopped asking. Another man will sit there next year. A friend at Rome might be heard sooner, and what you pay for yourself needs no answer.`, 'significant');
  else if (ofYours(w, m)) ctx.report('politics', `Refused: ${lower(p.name)}`, `${upper(theTitle(w, id))} will not have it.${result ? ` ${result.against} against, ${result.for} for. ${voices(w, result, -1)}`.trimEnd() : ''}`, 'significant');
}
/** The people whose voices settled a vote, in words. */
export function voices(w, result, side) { const names = result.names.filter(n => n.side === side).slice(0, 3).map(n => personOf(w, n.person)?.name).filter(Boolean); return names.length ? `${names.join(', ')} spoke ${side > 0 ? 'for' : 'against'} it.` : ''; }
function decree(w, m, ctx) {
  const { affair, terms, budget, days, proposer, caseId, fund } = m, p = PURPOSES[terms.purpose];
  motionOver(w, m);
  const d = { id: gov(w).nextDecree++, caseId, affair, proposer, decidedBy: [...table(w, affair, fund)], terms, budget, spent: 0, until: w.day + days, closed: false, fund, rebate: affair === 'works' ? 1 : 0, ...(m.friend ? { friend: true } : {}) };
  gov(w).decrees.push(d); drop(gov(w).decrees, 64, x => x.closed);
  const who = affairs(w)[affair].carryOut.map(x => theTitle(w, x)).join(' or ');
  log(w, proposer, affair, terms.purpose);
  if (ofYours(w, m)) { deed(w, `${p.name}: it was decreed because you ${proposer === you(w) ? 'brought it' : 'had it brought'}.`, true, 6 + budget / 60); const last = table(w, affair, fund).at(-1); voted(w, m, { passed: true, result: m.last ?? null, judge: isOffice(w, last) ? actorFor(w, [last]) ?? last : last, voices: m.last ? m.voices : inTheStreet(w, m) }); }
  if (proposer === you(w) || rights(w, you(w), affair).carry) ctx.report('politics', `Decreed: ${lower(p.name)}`, `${budget ? `Up to ${tally(budget, 'coins')}` : 'No money'}${terms.limit ? ` and ${terms.limit} grain` : ''}, until ${dayText(w, d.until)}.${who ? ` It is for ${who} to carry out.` : ''}${m.last ? ` ${m.last.for} for, ${m.last.against} against.` : ''}`, 'significant');
  return d;
}
/** What a holder has done in office, newest last: his first three decisions are what a rival is judged by. */
export function log(w, person, affair, act) {
  const held = Object.entries(gov(w).offices).flatMap(([id, list]) => list.filter(h => h.holder === person).map(h => [id, h])), { propose, decide, carryOut } = affairs(w)[affair], own = held.filter(([id]) => carryOut.includes(id) || propose.includes(id) || decide.includes(id));
  for (const [, h] of own.length ? own.slice(0, 1) : held) { h.acts.push({ day: w.day, affair, act }); if (h.acts.length > 8) h.acts.splice(3, 1); }
}

// ── Opinions and votes ──
const crowd = Object.freeze({ landed: ['landowners'], old: ['landowners'], traders: ['landowners', 'people'] });
/** What a person makes of a motion before anyone counts: his interest, his ties to the man who brings it, what he was promised, and the state of the chest. */
export function opinion(w, person, m) {
  if (!person) return 0;
  const p = PURPOSES[m.terms.purpose], proposer = personOf(w, m.proposer), pledge = m.pledges[person.id] ?? 0;
  return rulesOf(w).civic_opinion(p.wanted[person.interest] ?? 0, tie(person, proposer?.household),
    p.need(w), m.fund === 'family', m.budget, w.treasury, pledge, proposer?.skills.speech ?? 30,
    person.traits.includes('stubborn'), gov(w).agreements[person.id] === m.proposer, roll(w, `opinion-${firstDaysStill(w) ? 0 : m.id}`, person.id, 21)); // In the first days nobody changes his mind overnight.
}
const strongest = (list, n) => list.sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight) || a.person.localeCompare(b.person)).slice(0, n);
/** A vote. The council counts heads; an assembly counts groups with one vote each. How Cosa's assembly voted is unknown: the groups are invented. */
export function vote(w, m, body) {
  const def = bodyDef(w, body); let yes = 0, nay = 0; const names = [];
  if (def.kind === 'council' && def.filledBy !== 'own-custom') {
    for (const p of councillors(w)) {
      if (!inTown(w, p.id) && p.where !== 'country') continue;
      const v = p.id === m.proposer ? 60 : p.id === you(w) ? (m.pledges[p.id] ?? 0) : opinion(w, p, m); if (!v) continue;
      if (v > 0) yes++; else nay++; if (p.id !== m.proposer) names.push({ person: p.id, side: Math.sign(v), weight: v });
    }
    // The benches nobody has named follow the mood of the room.
    const rest = Math.max(0, (def.size ?? 0) - yes - nay), share = rulesOf(w).civic_benches(def.size ?? 0, yes, nay); yes += share; nay += rest - share;
  } else {
    const units = Array.from({ length: 10 }, () => ({ score: roll(w, `unit-${m.id}`, yes, 11) - 5, n: 0 }));
    for (const p of w.people) if (p.roles.includes('broker') || p.roles.includes('council')) {
      if (def.filledBy === 'own-custom' ? p.interest !== 'earlier' : p.citizenship === 'none') continue;
      const v = opinion(w, p, m), u = units[p.unit % 10]; u.score += p.roles.includes('broker') ? v : Math.trunc(v / 2); u.n++; names.push({ person: p.id, side: Math.sign(v) || 1, weight: v });
    }
    for (const [i, u] of units.entries()) if ((u.n ? u.score : roll(w, `unit-empty-${m.id}`, i, 21) - 8) > 0) yes++; else nay++;
  }
  const result = { id: m.id, day: w.day, body, affair: m.affair, purpose: m.terms.purpose, for: yes, against: nay, passed: yes > nay, names: strongest(names, 5).map(({ person, side }) => ({ person, side })) };
  m.voices = voicesOn(w, m, names); gov(w).votes.push(result); if (gov(w).votes.length > 16) gov(w).votes.shift();
  return result;
}
/** How a vote would go today, in words: a guess, not a count. */
export function forecast(w, m) {
  const id = table(w, m.affair, m.fund)[m.at], def = bodyDef(w, id); if (!def || def.kind === 'outside') return 'Nobody here can say.';
  const list = (def.kind === 'council' ? councillors(w) : w.people.filter(p => p.roles.includes('broker'))).filter(p => p.id !== m.proposer).map(p => opinion(w, p, m)), n = list.filter(v => v > 0).length * 100 / Math.max(1, list.length);
  return n > 66 ? 'Likely to pass.' : n > 52 ? 'Leaning towards yes.' : n > 42 ? 'Too close to call.' : n > 28 ? 'Leaning towards no.' : 'Likely to fail.';
}

// ── Letters to those who decide from far away ──
function send(w, m, to) {
  const days = journeyDays(w, to), waiting = to === 'roman-senate' ? 12 + roll(w, 'senate-wait', m.id, 40) : 2, q = { id: gov(w).nextRequest++, caseId: m.caseId, to, sent: w.day, due: w.day + 2 * days + waiting, answer: null, motion: m.id };
  m.request = q.id; gov(w).requests.push(q); drop(gov(w).requests, 16, r => r.answer !== null);
}
/** An outside body answers by what it thinks of the town and of whoever asks. */
function answer(w, q, m) {
  const p = PURPOSES[m.terms.purpose], rome = w.settlement.realm.rome, favour = Math.max(...rome.friends.map(f => f.favour));
  if (m.terms.purpose === 'settlers') { const year = w.startYearBCE - Math.floor(w.day / YEAR); if (recordOf(w).id === 'cosa-218') return year <= 197; }
  if (m.terms.purpose === 'charter') return favour >= 60 && rome.influence >= 40;
  return p.need(w) * 2 + rome.influence + Math.trunc(favour / 2) + (gov(w).service - 50) - (m.budget * 2 > w.treasury ? 25 : 0) + roll(w, 'answer', q.id, 41) >= 62;
}
/** The day's business: letters answered, votes taken, decrees that have run out. */
export function decreesDay(w, ctx) {
  for (const q of gov(w).requests) if (q.answer === null && w.day >= q.due) {
    const m = gov(w).motions.find(x => x.id === q.motion); if (m && pleads(w, m.affair)) continue; q.answer = m && answer(w, q, m) ? 'yes' : 'no';
    if (m && q.answer === 'yes') gov(w).grants[q.to] = w.day;
  }
  for (const m of [...gov(w).motions]) { if (!personOf(w, m.proposer)) motionOver(w, m); else step(w, m, ctx); if (w.day - m.day > 400) motionOver(w, m); }
  const rules = rulesOf(w);
  for (const d of gov(w).decrees) if (!d.closed && rules.civic_close_decree(w.day, d.until, d.budget, d.spent, d.terms.limit ?? 0)) d.closed = true;
}
/**
 * At Bantia nobody could forbid an assembly before he had sworn that he did it for the public good and not from favour or
 * enmity, and the greater part of the council had to be of the same mind (first clause). Borrowed for the Latin colonies.
 */
export function oathIssue(w, d) {
  if (recordOf(w).status !== 'latin-colony') return null;
  const list = councillors(w).filter(p => p.id !== you(w) && p.id !== d.proposer && inTown(w, p.id)).map(p => (PURPOSES[d.terms.purpose].wanted[p.interest] ?? 0) + PURPOSES[d.terms.purpose].need(w) + Math.trunc(tie(p, personOf(w, d.proposer)?.household) / 3) - Math.trunc(tie(p, HOUSE) / 3)), against = list.filter(v => v < 0).length;
  return against * 2 > list.length ? null : no('BLOCKED', `You would have to swear that it harms the town, with the council behind you. ${against} of ${list.length} are.`);
}
/** Stops a decree before it is carried out, at a cost in goodwill. */
export function block(w, person, d, ctx) {
  d.closed = true; const proposer = personOf(w, d.proposer), p = personOf(w, person); changeTie(proposer, p.household, -25); changeTie(p, proposer?.household, -10);
  p.standing = fit(p.standing - 2, 0, 100); log(w, person, d.affair, 'blocked');
  ctx.report('politics', `${p.name} forbids it`, `${PURPOSES[d.terms.purpose].name} had been decreed. ${proposer?.name ?? 'Its author'} will remember who stopped it.`, 'significant');
}

// ── Doing: which order belongs to which affair, and whose money it spends ──
const EXACT = Object.freeze({
  build: 'works', demolish: 'works', relocate: 'works', 'construction.cancel': 'works', 'construction.set': 'works', 'battle.mend': 'works', 'realm.vessel': 'works', 'settlement.drain': 'works',
  purchase: 'lease', 'society.purchaseLand': 'lease', conserve: 'lease', 'settlement.transhumance': 'lease',
  import: 'market', convoy: 'market', 'civic.contract': 'market', 'civic.bid': 'market', 'realm.voyage': 'market', 'realm.route': 'market', fair: 'market', retainer: 'market', 'settlement.exports': 'market', 'caller.deal': 'market', 'settlement.mules': 'market', 'logistics.trade': 'market', 'logistics.purchaseProduct': 'market', 'logistics.haul': 'market', 'logistics.extract': 'works', 'logistics.remit': 'tax',
  release: 'spend', water: 'spend', 'governance.readiness': 'spend', 'civic.case': 'justice', 'civic.answer': 'justice', 'society.resolveDispute': 'justice', 'battle.ransom': 'spend',
  levy: 'levy', 'realm.garrison': 'alarm', 'realm.tumultus': 'alarm', 'settlement.sally': 'alarm', 'battle.fight': 'alarm', 'battle.pursue': 'alarm', 'civic.watch': 'alarm', 'civic.gates': 'alarm', 'civic.patrol': 'alarm', quarter: 'alarm', signal: 'alarm', 'fire.fight': null,
  'civic.story': 'spend',
  festival: 'rites', 'realm.sacra': 'rites', 'realm.dedicate': 'rites', 'realm.vow': 'rites', 'games.open': 'rites', 'games.close': 'rites', 'realm.enrol': 'admission',
});
/** What your own purse pays for: journeys, gifts to friends, your own fields. */
const PRIVATE = new Set(['visit.go', 'visit.act', 'furrow', 'field']);
/** On a journey: what you do for your house, and what you do for the town. */
const ABROAD = Object.freeze({ cargo: 'market', gift: 'spend', capitol: 'spend' });
const paidByFamily = c => PRIVATE.has(c.type) && !(c.type === 'visit.act' && ABROAD[c.act]) || c.type === 'realm.rome' && c.act === 'gift' || c.type === 'governance.comitia' && c.fund === 'family';
/** What a town may do with its neighbours without the senate: a present, a road, a loan of grain, terms for the market, a common festival. Boundaries between towns were settled by Rome (Livy 45.13; the judgment of the Minucii at Genua, 117, ILLRP 517). */
const NEIGHBOURLY = Object.freeze({ gift: 'spend', road: 'works', aid: 'market', commerce: 'market', sanctuary: 'rites', boundary: 'foreign' });
/** What another people owes, and every treaty with it, belongs to war, peace and envoys. */
const WARLIKE = new Set(['war', 'peace', 'alliance', 'raid', 'demand', 'dues-light', 'dues-custom', 'dues-heavy', 'works']);
export function affairOf(w, c) {
  // Whoever stands in the line commands nobody, and needs no right to be there.
  if (c.type === 'battle.fight' && fromTheLine(w)) return null;
  if (c.type === 'errand') return affairOf(w, c.command);
  if (c.type === 'realm.people') return WARLIKE.has(c.act) ? 'foreign' : 'market';
  if (c.type === 'visit.act') return ABROAD[c.act] ?? null;
  if (c.type === 'realm.rome') return c.act === 'envoy' ? 'spend' : null;
  if (c.type === 'diplomacy') return NEIGHBOURLY[c.action];
  if (c.type === 'society.negotiate') return NEIGHBOURLY[c.policy];
  // A household, a burial club and a country shrine keep their own days at their own cost; the town’s gathering is the town’s.
  if (c.type === 'society.ritual' || c.type === 'society.calendar') return c.source === 'public' || c.network === 'civic' ? 'rites' : null;
  if (c.type === 'society.charity') return c.source === 'public' ? 'spend' : null;
  // A patron may pay his clients’ journey to the vote himself.
  if (c.type === 'governance.comitia') return c.fund === 'family' ? null : 'spend';
  return EXACT[c.type] ?? null;
}
const purposeOf = (w, c) => c.type === 'errand' ? purposeOf(w, c.command) : c.type === 'realm.rome' ? 'embassy' : c.type === 'build' ? purposeOfWork(w, c.building) : c.type === 'release' || c.type === 'society.charity' ? 'store' : ['import', 'convoy', 'civic.contract', 'civic.bid'].includes(c.type) ? 'purchase' : null;
/** Runs something with the powers of an office for its own affair and nothing beyond it. */
function empowered(w, run) { const kept = w.authority; w.authority = {construct:true,spend:true,tax:true,trade:true,ritual:true,levy:true}; try { return run(); } finally { w.authority = kept; } }
/** Runs something with only part of the public chest in sight, so that the ordinary checks of cost keep to the decree. */
function within(w, coins, grain, run) {
  const chest = w.treasury, store = w.grain, held = { coins: Math.max(0, chest - coins), grain: Math.max(0, store - grain) };
  w.treasury = chest - held.coins; w.grain = store - held.grain;
  try { return run(); } finally { w.treasury += held.coins; w.grain += held.grain; }
}
/** Runs something at the family's cost: what it takes from the chest is taken from the purse instead. */
export function byFamily(w, ctx, run) {
  const chest = w.treasury, purse = ctx.purse(w).wealth; w.treasury = purse;
  try { return run(); } finally { const change = w.treasury - purse; w.treasury = chest; if (change) ctx.pay(w, -change); }
}
/** Whether a decree of its own waits for this workshop on this plot. */
const ownPlot=(w,c)=>gov(w).decrees.some(d=>!d.closed&&d.terms.purpose==='yards'&&d.terms.place?.tile===c.tile&&d.terms.place.building===c.building);
/** Who has to agree before a thing is done. Nobody is told to ask himself. */
export const mustAgree = (w, affair, what = 'to it') => yourCall(w, affair) ? 'You may propose it.' : `${upper(whoDecides(w, affair))} must agree ${what} first.`;
/** The decrees in force that may pay for an order: whatever was voted for it, then others of its affair, then the running costs. */
function payers(w, c, affair) {
  const want = purposeOf(w, c), named = [], others = [], running = [];
  for (const d of gov(w).decrees) {
    if (d.closed) continue;
    if (d.affair === 'spend' && d.terms.purpose === 'running') running.push(d);
    if (d.affair !== affair) continue;
    // A workshop voted for a plot is paid by that decree, which pays for nothing else.
    if (want === 'yards' && c.type === 'build' && (d.terms.place ? d.terms.place.tile !== c.tile || d.terms.place.building !== c.building : ownPlot(w, c))) continue;
    if (d.terms.purpose === want && (d.fund === 'public' || d.budget > d.spent || !d.budget)) named.push(d);
    else if (d.fund === 'public') others.push(d);
  }
  if (want === 'store' || want === 'embassy' || want && affair === 'works') return named;
  return [...named, ...others, ...['market', 'alarm', 'rites'].includes(affair) ? running : []];
}
/** The decree an order is charged to, if it has the money. */
export const decreeFor = (w, c, affair) => payers(w, c, affair)[0] ?? null;
/** Orders that a messenger carries: they are weighed again when he arrives, by the first decree alone, as in games begun before. */
const SENT = new Set(['errand', 'realm.people', 'realm.rome', 'society.negotiate', 'diplomacy', 'festival']);
const FREE = new Set(['construction.set', 'construction.cancel', 'civic.watch', 'conserve', 'settlement.exports', 'settlement.transhumance', 'society.resolveDispute', 'civic.answer', 'civic.case', 'realm.sacra', 'realm.dedicate', 'society.calendar', 'battle.fight', 'battle.pursue', 'settlement.sally']);
/** The household that is yours, and whether a farm belongs to it. */
const yourHouse = w => w.society.actors.find(a => a.id === w.society.player).group, yourFarm = (w, estate) => w.society.tenures.find(t => t.estate === estate)?.owner === yourHouse(w);
/** A sale, a lease or a loan in which your house is a party. */
function ownBargain(w, c) {
  const mine = yourHouse(w), loan = c.type === 'society.repay' ? w.society.loans.find(l => l.id === c.loan) : null;
  return c.type === 'society.lease' ? yourFarm(w, c.estate) : c.type === 'society.landSale' ? c.buyer === mine || yourFarm(w, c.estate) : c.type === 'society.repay' ? !loan || loan.borrower === mine || loan.lender === mine : c.lender === mine || c.borrower === mine;
}
/** Stands for the men whom Rome sends to a work that she has let. */
export const OUTSIDE = 'outside';
/**
 * Whether a person may give an order, and out of what. Returns `{ ok, decree, family }` or a refusal that names who can.
 * `core` is the order's own check, run with the powers and the money the decree allows. `ctx.direct` marks an order that you give yourself.
 */
export function gate(w, person, c, core, ctx) {
  if (c.type === 'tax') return no('TAX', 'There is no standing tax. Money comes from rents, dues, fines and contracts; a special levy needs a decree.');
  if (c.type === 'ration') return no('NO_DECREE', 'There is no standing ration. A decree can open the store for a stated amount and time.');
  // Nobody draws men, money or grain from Rome by a letter of his own: the senate hears envoys who bring the town's words.
  const sent = c.type === 'errand' ? c.command : c; if (sent.type === 'realm.rome' && !['gift', 'envoy'].includes(sent.act)) return no('ENVOYS', `Only the senate gives that, and it hears envoys who carry the town’s letters. ${mustAgree(w, 'spend', 'to send them')}`);
  // The right is the principal's; whoever acts for him must be on the spot.
  const affair = affairOf(w, c), family = paidByFamily(c), here = ctx.proxy === OUTSIDE || inTown(w, ctx.proxy ?? person);
  if (affair === null) {
    if (['society.landSale', 'society.lease', 'society.credit', 'society.repay'].includes(c.type) && !ownBargain(w, c)) return no('NOT_ASKED', 'Other families make their own bargains.');
    if (c.type === 'field' || c.type === 'furrow') {
      if (!yourFarm(w, c.estate)) return no('NOT_ASKED', 'This is somebody else’s land. Your family pays for work on its own.');
      if (c.task === 'seed') return no('NO_DECREE', 'Seed from the public store needs a decree.');
    }
    if (!here && !AWAY.has(c.type)) return no('NOT_PRESENT', 'You are away from the town. Write to somebody who is there.');
    const issue = family ? empowered(w, () => byFamily(w, { ...ctx, pay: () => {} }, core)) : empowered(w, core);
    return issue ?? { ok: true, decree: null, family };
  }
  const r = rights(w, person, affair), a = affairs(w)[affair], d = decreeFor(w, c, affair), agent = ctx.proxy === OUTSIDE || d?.fund === 'family' && d.proposer === person && letFromRome(w, affair);
  const shared=r.alone&&['spend','works','market','rites'].includes(affair)&&affairs(w).spend.decide.every(x=>a.decide.includes(x));
  const ruling=economy.order_gate(!!r.carry,!!r.alone,!!agent,!!here,c.type==='visit.act',!!d,FREE.has(c.type),!!shared);
  if(ruling===1)return no('NO_OFFICE',notYours(w,affair));
  if(ruling===2)return no('NOT_PRESENT','You are away from the town. A fellow holder may act for you.');
  if(ruling===3)return no('NO_DECREE',`This needs a decree. ${mustAgree(w, affair)}`);
  const chest = ruling === 4;
  if (d?.fund === 'family') { const issue = empowered(w, () => byFamily(w, { ...ctx, pay: () => {} }, core)); return issue ?? { ok: true, decree: d, family: true }; }
  const look = contractable(w, c, d) ? () => supplied(w, c.building, core) : core;
  const under = x => { const funds = x ? left(x) : { coins: 0, grain: 0 }; return empowered(w, () => within(w, funds.coins, x?.terms.limit ? funds.grain : ['release', 'society.charity'].includes(c.type) ? 0 : w.grain, look)); };
  const issue = chest ? empowered(w, look) : under(d);
  if (!issue) return { ok: true, decree: d, family: false };
  if (chest || empowered(w, look) !== null) return issue;
  // The chest could pay, and this decree does not allow it. What you order yourself, and no decree names, is paid by another that has the money left.
  const want = purposeOf(w, c), open = payers(w, c, affair), any = ctx.direct && want === null && !SENT.has(c.type), other = any && open.find(x => !under(x));
  if (other) return { ok: true, decree: other, family: false };
  if (!open.length) return no('NO_DECREE', `Public money needs a decree. ${mustAgree(w, 'spend')}`);
  if (want && !open.some(x => x.terms.purpose === want)) return no('OVER_BUDGET', `Nothing is decreed for this yet. ${mustAgree(w, affair)}`);
  const most = any ? open.reduce((a, b) => left(b).coins > left(a).coins ? b : a) : d, funds = left(most);
  return no('OVER_BUDGET', `The decree has ${tally(funds.coins, 'coins')}${most.terms.limit ? ` and ${funds.grain} grain` : ''} left. ${yourCall(w, most.affair) ? 'You may propose more.' : `Ask ${whoDecides(w, most.affair)} for more.`}`);
}
/** Business that goes on while a man is on the road. */
const AWAY = new Set(['visit.go', 'visit.act', 'visit.home', 'board.open', 'board.close', 'promise', 'realm.house', 'decide']);
/** Carries out an order that has passed the gate, and charges it where it belongs. */
export function carry(w, person, c, pass, apply, ctx) {
  const before = w.treasury, store = w.grain, d = pass.decree;
  const r = empowered(w, () => pass.family ? byFamily(w, ctx, apply) : apply());
  if (r.ok && d && !pass.family) {
    let coins = Math.max(0, before - w.treasury);
    // Labour owed to the town stands in for hired hands: five days a year from each man, as at Urso.
    if (d.affair === 'works' && c.type === 'build') { const saved = economy.decree_credit(before,w.treasury,gov(w).labourDays); if (saved) { gov(w).labourDays -= saved * 6; w.treasury += saved; coins -= saved; } }
    d.spent += coins; d.terms.used += Math.max(0, store - w.grain);
    if (d.budget) d.budget = Math.max(d.budget, d.spent);                      // only a man who decides alone can go past his own figure: he has just raised it
  }
  if (r.ok) { const affair = affairOf(w, c); if (affair) log(w, person, affair, c.type === 'build' ? c.building : c.type); }
  return r;
}
/** The six powers of the older modules, worked out from the record: true when the affair is yours alone, or yours to carry out under an open decree with money left. */
export function bridge(w) {
  const me = you(w), can = affair => { const r = rights(w, me, affair); return inTown(w, me) && (r.alone || r.carry && gov(w).decrees.some(d => !d.closed && d.affair===affair && economy.decree_available(d.budget,d.spent,d.terms.limit,d.terms.used))); };
  return { construct: can('works'), spend: can('spend'), tax: can('tax'), trade: can('market'), ritual: can('rites'), levy: can('alarm') || can('levy') };
}
/** Whether any war or treaty is yours to decide. */
export const mayTreat = w => rights(w, you(w), 'foreign').alone;
export { HOUSE, crowd, civil, officeDef, phaseOf, owe };
