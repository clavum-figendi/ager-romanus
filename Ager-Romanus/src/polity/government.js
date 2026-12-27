import { economy } from '../economy-engine.js';
import {touchHousing} from '../built.js';
import { civicEngine } from '../civic-engine.js';
// Who holds office: how each seat is filled, what its holder means to do with it, and how one form of government gives
// way to another. Everybody is chosen by the same rules, you among them.
import { tally } from '../number-words.js';
import { counted, roll } from '../kernel.js';
import { graphPass } from '../logistics.js';
import { civilYearDays, dayText } from '../civil-calendar.js';
import { comitial, mayStand } from '../house.js';
import { YEAR, HOUSE, affairs, bodyDef, councillors, fit, holdersOf, holds, inTown, isOffice, namedHolders, nameOf, officeDef, officesOf, personOf, phaseOf, recordOf, rights, titleIn, titleOf, voters, yearNow, you } from './state.js';
import { ageOf, changeTie, divided, makePerson, tie, joined } from './people.js';
import { PURPOSES, purposesOf, sumHouseholds } from './purposes.js';
import { harvestDay } from './fields.js';
import { spareOf } from './country.js';
import { overseas, sendShip } from './dealers.js';
import { contractable, hopeless, openContracts, tender, tendering } from './contracts.js';
import { mendCost, mendDays, mendable, sites, street } from './plans.js';
import { repute, warmth } from './renown.js';
import { countRead } from './matters-house.js';
import { OUTSIDE, decreeFor, left, log, openDecrees, proposalIssue, propose } from './decrees.js';
import { letFromRome } from './petitions.js';
import { mixed } from './ventures.js';

const gov = w => w.constitution;
const outsider = (w, office) => !officeDef(w, office).playable && officeDef(w, office).chosenBy.every(x => bodyDef(w, x)?.kind === 'outside');
/** The day a term ends when it begins today; null while it lasts at pleasure, for life or until the task is done. */
function termEnd(w, office, from) {
  const t = officeDef(w, office).term;
  if (t.kind === 'years') { let day = from; for (let i = 0; i < t.years; i++) day += civilYearDays(day, w.startYearBCE); return day; }
  // Censors were chosen every fifth year and laid the office down within eighteen months (the Roman rule; borrowed).
  if (t.kind === 'every') return from + YEAR * 3 / 2;
  return null;
}
const aimsOf = (w, p, office) => {
  const open = Object.entries(affairs(w)).filter(([, a]) => a.propose.includes(office) || a.decide.includes(office)).flatMap(([id]) => purposesOf(id)).filter(id => !['charge', 'poll', 'suits', 'levy', 'contingent', 'stock', 'dealers', 'hold'].includes(id));
  return open.sort((a, b) => (PURPOSES[b].wanted[p.interest] ?? 0) - (PURPOSES[a].wanted[p.interest] ?? 0) || roll(w, `aim-${p.id}`, a, 97) - roll(w, `aim-${p.id}`, b, 97) || a.localeCompare(b)).slice(0, 3);
};
/** An office of the yearly round, or a censor's. Nobody held two at once (at Rome a law of 342 said so: Livy 7.42); priesthoods and commissions do not count. */
const afield = (w, office) => office === 'contingent-commander';
const yearly = (w, office) => office !== 'priest' && ['election', 'meeting'].includes(officeDef(w, office).filledBy) && ['years', 'every'].includes(officeDef(w, office).term.kind);
export function install(w, office, person, from = w.day, ctx = null) {
  if (yearly(w, office)) for (const id of officesOf(w, person)) if (id !== office && (yearly(w, id) || officeDef(w, id).filledBy === 'appointment' && officeDef(w, id).term.kind === 'years')) for (const h of holdersOf(w, id).filter(x => x.holder === person)) layDown(w, id, h);
  const p = personOf(w, person), list = gov(w).offices[office] ??= [];
  list.push({ holder: person, from, until: termEnd(w, office, from), aims: aimsOf(w, p, office), acts: [] });
  if (officeDef(w, office).decides && !p.roles.includes('roman') && !p.roles.includes('council') && p.id !== you(w) && p.condition !== 'enslaved' && officeDef(w, office).filledBy !== 'hire') p.roles.push('council');
  if (person === you(w) && ctx) ctx.report('politics', `You are ${titleIn(w, office)}`, `${list.at(-1).until ? `Your term runs until ${dayText(w, list.at(-1).until)}.` : 'You serve until you are recalled.'}`, 'significant');
}
function layDown(w, office, h) {
  gov(w).offices[office] = holdersOf(w, office).filter(x => x !== h); const p = personOf(w, h.holder); if (!p) return;
  if (!p.past.includes(office)) p.past.push(office);
  // From 124 a man who had held a magistracy in a Latin colony might become a Roman, he and his; the date and reach are disputed.
  if (recordOf(w).status === 'latin-colony' && gov(w).phase !== 'municipium' && yearNow(w) <= 124 && officeDef(w, office).requires.length && p.citizenship === 'latin') { p.citizenship = 'roman'; gov(w).romans.push(p.id); }
}

// ── Choosing ──
/** What no canvasser can foresee: the talk of the day about a man, the same everywhere, and how each group takes it. */
const TALK = 30, PRIOR = 14;
/**
 * Where freed men could hold office. Corinth: Strabo 8.6.23 and its first coins. Carthage: Marcus Caelius Phileros, freedman of
 * Marcus, was aedile there and prefect for jurisdiction, and duovir only at Clupea (CIL X 6104 = ILS 1945, from Formiae).
 */
const FREED = Object.freeze({ 'corinth-44': () => true, 'palma-123': () => true, 'carthage-44': office => ['aedile', 'prefect'].includes(office) });
export function eligible(w, p, office) {
  const def = officeDef(w, office), done = r => p.past.includes(r) || holds(w, p.id, r);
  if (p.sex !== 'm' || p.condition === 'enslaved' || p.roles.includes('roman') || ageOf(w, p) < 25 || holdersOf(w, office).some(h => h.holder === p.id && h.until === null)) return false;
  // Whoever has just been chosen for one yearly office is not asked again for another on the same day.
  if (yearly(w, office) && officesOf(w, p.id).some(o => o !== office && yearly(w, o) && holdersOf(w, o).some(h => h.holder === p.id && w.day - h.from < 60 && w.day > 60))) return false;
  // Whoever leads the contingent is with the army, and nobody leads it while he has an office at home.
  if (officesOf(w, p.id).some(o => o !== office && (afield(w, office) ? o !== 'priest' : yearly(w, office) && afield(w, o)))) return false;
  if (p.condition === 'freed' && !(FREED[recordOf(w).id]?.(office))) return false;
  if (p.citizenship === 'local' && recordOf(w).status !== 'provincial-city') return false;
  if (p.id.startsWith('h')) { const m = w.settlement.realm.house.members.find(x => `h${x.id}` === p.id); if (!m || m.service || !mayStand(w, m)) return false; }
  // Nobody can have held an office that did not exist before this phase opened.
  // Nobody counts the people before he has governed them: the first censors wait for the first former magistrates (inferred).
  return def.requires.every(r => done(r) || def.term.kind !== 'every' && (w.day - gov(w).opened[r] < YEAR || !phaseOf(w).offices.includes(r) && gov(w).opened[r] === undefined));
}
/** Who your house puts forward: whoever you named, else yourself for the next step you may take. */
export function yourCandidate(w, office) {
  const named = gov(w).standing[office]; if (named === 'nobody') return null;
  const p = personOf(w, named ?? you(w)); if (!p || !eligible(w, p, office)) return null;
  if (named) return p;
  const next = Object.keys(gov(w).offices).filter(o => officeDef(w, o).filledBy === officeDef(w, office).filledBy && officeDef(w, o).playable && eligible(w, p, o) && !p.past.includes(o) && !holds(w, p.id, o));
  // In a young town several steps are open at once: a man takes the lowest first, unless he says otherwise (inferred).
  return !next.length || next.includes(office) && !officeDef(w, office).requires.some(r => next.includes(r)) ? p : null;
}
/** The vote that comes next, for whatever office. */
export function nextPoll(w) { return Object.entries(w.constitution.offices).filter(([id]) => ['election', 'meeting'].includes(officeDef(w, id).filledBy)).flatMap(([office, list]) => list.filter(h => h.until !== null).map(h => ({ office, day: h.until }))).sort((a, b) => a.day - b.day)[0] ?? null; }
export function candidates(w, office) {
  const own = yourCandidate(w, office), seats = officeDef(w, office).seats, kin = own ? joined(w).kin : new Set();
  // A house joined to yours by marriage puts nobody up against your man.
  const others = w.people.filter(p => p.household !== HOUSE && !kin.has(p.id) && !p.roles.includes('household') && (p.roles.includes('candidate') || p.roles.includes('council') && p.standing >= 40) && eligible(w, p, office));
  const keen = p => p.standing + (p.roles.includes('candidate') ? 12 : 0) + (p.past.includes(office) ? -14 : 0) + roll(w, `keen-${office}-${w.day}`, p.id, 25);
  return [...(own ? [own] : []), ...others.sort((a, b) => keen(b) - keen(a) || a.id.localeCompare(b.id)).slice(0, seats + 2)];
}
/** Names are given in so many days before a vote. From then on everybody knows who stands. */
export const PROFESSED = 40;
/** Who stands: those whose names were given in and who may still hold the office, and whoever your house puts up in the meantime. */
export function runners(w, office) {
  const ids = gov(w).field[office]; if (!ids) return candidates(w, office);
  const own = yourCandidate(w, office), list = ids.map(id => personOf(w, id)).filter(p => p && p.household !== HOUSE && eligible(w, p, office)); return [...(own ? [own] : []), ...list];
}
function profess(w, office, ctx) {
  const list = candidates(w, office); gov(w).field[office] = list.filter(p => p.household !== HOUSE).map(p => p.id); const own = list.find(p => p.household === HOUSE);
  if (list.length) ctx.report('politics', `Names for ${titleIn(w, office)}`, `Given in before the magistrate: ${list.map(p => p.name).join(', ')}. ${own ? `${own.id === you(w) ? 'Yours is' : 'Your man is'} among them.` : 'Nobody of your house is among them.'} They vote in ${tally(PROFESSED, 'days')}.`, own ? 'significant' : 'info');
}
/** Two men who ask for votes together. Each lends the other his friends, and answers for what the other does. */
export const mateOf = (w, office) => personOf(w, gov(w).pairs[office]);
export function pairIssue(w, office, person, no) {
  const ours = yourCandidate(w, office), p = personOf(w, person); if (officeDef(w, office).seats < 2) return no('BLOCKED', 'There is only one place to fill.');
  return !ours ? no('NOT_ASKED', 'Nobody of your house stands for it.') : gov(w).pairs[office] ? no('BLOCKED', 'Your man has his partner.') : !p || !runners(w, office).includes(p) || p.household === HOUSE ? no('NOT_ASKED', 'He is not standing.') : tie(p, HOUSE) < -10 ? no('NOT_ASKED', `${p.name} would rather lose.`) : null;
}
/** A lead of so much in a group is called safe. */
const SAFE = 8;
/** How the vote looks from outside: no roll of the day is in it, because nobody can know that. Null when your house does not stand. */
export function prospects(w, office) {
  const list = runners(w, office), ours = list.find(p => p.household === HOUSE); if (!ours || list.length < 2) return null;
  const { seats } = officeDef(w, office), { kin, bound } = joined(w), friends = new Set([...kin, ...bound]), tally = new Map(list.map(c => [c.id, 0])), held = [], close = [], lost = [];
  for (const u of units(w, holdersOf(w, office).find(h => h.until !== null)?.until ?? w.day).filter(u => u.come > 0 || u.id < 4)) {
    const ranked = list.map(c => ({ c, s: appeal(w, u, c, office, [], friends, true) })).sort((a, b) => b.s - a.s || a.c.id.localeCompare(b.c.id)), at = ranked.findIndex(r => r.c === ours), edge = at < seats ? ranked[at].s - (ranked[seats]?.s ?? 0) : ranked[at].s - ranked[seats - 1].s;
    ranked.slice(0, seats).forEach(r => tally.set(r.c.id, tally.get(r.c.id) + 1));
    const speaker = w.people.filter(b => b.unit % 10 === u.id && b.roles.includes('broker')).sort((a, b) => tie(a, HOUSE) - tie(b, HOUSE) || a.id.localeCompare(b.id))[0]?.id ?? null;
    (Math.abs(edge) < SAFE ? close : edge > 0 ? held : lost).push({ name: u.name, far: u.id >= 4 && u.come * 2 < u.men, speaker });
  }
  const place = [...tally].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).findIndex(([id]) => id === ours.id); return { ours: ours.id, place, seats, held, close, lost, rivals: list.filter(c => c !== ours).map(c => c.id) };
}
const PLACES = ['first', 'second', 'third', 'fourth', 'fifth'];
/** The forecast in words: what is likely, and what it hangs on. Who broke his word last time is never told. */
export function outlook(w, p) {
  const all = p.held.length + p.close.length + p.lost.length, sure = p.held.length * 2 > all, hopeless = p.lost.length * 3 > all * 2, far = p.close.find(g => g.far) ?? p.held.find(g => g.far), hinge = p.close.find(g => g.speaker);
  const first = hopeless ? 'He will not get in as things stand.' : sure ? `Likely ${PLACES[p.place] ?? 'last'}.` : `${p.place < p.seats ? 'In front' : 'Behind'}, and it could go either way.`;
  return `${first} ${hinge ? `The group “${hinge.name}” is undecided, and listens to ${nameOf(w, hinge.speaker)}.` : ''} ${far ? `Vulnerable if the men from ${far.name.replace(/^The /, 'the ')} stay at home.` : ''}`.replace(/\s+/g, ' ').trim();
}
/** The ten groups that vote, with who sways each and how many of its men can come today. */
export function units(w, day = w.day) {
  const country = w.country, votersIn = w.society.groups.filter(g => g.legalCondition !== 'enslaved' && ['roman', 'latin'].concat(recordOf(w).status === 'provincial-city' ? 'local' : []).includes(g.citizenship)).reduce((n, g) => n + g.count, 0), doy = day % YEAR, ripe = harvestDay(w), harvest = doy >= ripe - 50 && doy <= ripe;
  return Array.from({ length: 10 }, (_, i) => {
    const d = i < 4 ? null : country[(i - 4) % Math.max(1, country.length)], men = d ? d.households.voters + d.households.settlers : Math.floor(votersIn / 16);
    const serving = d && w.constitution.muster && day - w.constitution.muster.day < 180 ? w.constitution.muster.away[d.id] : 0, turnout = d ? fit(85 - d.daysFromTown * 18 - (harvest ? 30 : 0), 5, 85) : 75;
    return { id: i, name: d ? d.name : ['By the forum', 'By the gate', 'The upper streets', 'The lower streets'][i], men, come: civicEngine(w)?.rules.civic_turnout(men, serving, d ? d.daysFromTown : -1, harvest) ?? Math.floor(Math.max(0, men - serving) * turnout / 100), mood: d?.mood ?? 50 };
  });
}
/** The most that friends can do for one man in one group: beyond that the group thinks for itself. */
const SWAY = 14;
/** What a group's men make of a candidate, and whose word moved them. */
export function appeal(w, u, c, office, swayed, friends, guess = false) {
  const draw = (guess ? PRIOR + TALK >> 1 : roll(w, `poll-${office}-${w.day}-${u.id}`, c.id, PRIOR) + roll(w, `talk-${office}-${w.day}`, c.id, TALK)); let sway = 0;
  const mate = mateOf(w, office), other = !mate ? null : c.household === HOUSE ? mate.household : c === mate ? HOUSE : null, named = c.id === you(w);
  const governs = officesOf(w, c.id).length > 0;
  for (const b of w.people) if (b.unit % 10 === u.id && b.id !== c.id && (b.roles.includes('broker') || b.roles.includes('council'))) {
    const weight = b.roles.includes('broker') ? 3 : 1, favour = Math.trunc(tie(b, c.household) / 4) + (b.interest === c.interest ? 5 : 0) + (gov(w).agreements[b.id] === c.id ? 16 : 0) + (c.household === HOUSE && friends.has(b.id) ? 16 : 0) + (other ? Math.trunc(tie(b, other) / 8) : 0) + (named ? warmth(w, b.interest) : repute(c, b.interest)), v = Math.trunc(favour * weight / 2);
    sway += v; if (v) swayed.push({ person: b.id, for: c.id, weight: v });
  }
  const rules = civicEngine(w)?.rules;
  if (rules) return rules.civic_appeal(c.standing, c.skills.speech, c.past.includes(office), draw, !!other, governs, w.factions[0].support, sway, u.come, u.men);
  let score = Math.floor(c.standing * 2 / 3) + Math.floor(c.skills.speech / 5) + (c.past.includes(office) ? 6 : 0) + draw;
  if (other) score += 4;
  if (governs) score += Math.trunc((w.factions[0].support - 50) / 6);
  // Where few of a group have come to town, the few who speak for it count for more.
  const cap = u.come * 2 < u.men ? SWAY + 6 : SWAY; return score + fit(sway, -cap, cap);
}
/** The vote for an office. Each group has one vote for each seat; the groups are invented, since no source says how these towns voted. */
export function poll(w, office, ctx) {
  const def = officeDef(w, office), given = runners(w, office), list = given.length ? given : candidates(w, office), seats = def.seats; if (!list.length) return false;
  const { kin, bound } = joined(w), friends = new Set([...kin, ...bound]), swayed = [], read = [], tally = Object.fromEntries(list.map(c => [c.id, { units: 0, score: 0 }])), groups = units(w).filter(u => u.come > 0 || u.id < 4);
  const engine = civicEngine(w);
  let order;
  if (engine) {
    const n = list.length, results = (1 + groups.length)*n;
    let data = engine.ledger(results + 3*n);
    const byName = list.map((c,i) => i).sort((a,b) => list[a].id.localeCompare(list[b].id));
    byName.forEach((candidate,rank) => { data[candidate] = rank; });
    let at = n;
    for (const u of groups) for (const c of list) data[at++] = appeal(w,u,c,office,swayed,friends);
    engine.rules.civic_poll(n,groups.length,seats);
    // A large candidate list can grow Wasm memory and detach the input view.
    if (!data.length) data = engine.ledger(results + 3*n);
    for (let i=0; i<groups.length; i++) {
      const winners = [groups[i].name];
      for (let j=0; j<Math.min(n,seats); j++) winners.push(list[data[n*(1+i)+j]].id);
      read.push(winners);
    }
    order = [];
    for (let i=0; i<n; i++) {
      tally[list[i].id] = {units:data[results+i], score:data[results+n+i]};
      order.push(list[data[results+2*n+i]]);
    }
  } else {
    for (const u of groups) {
      const ranked = list.map(c => ({ c, s: appeal(w, u, c, office, swayed, friends) })).sort((a, b) => b.s - a.s || a.c.id.localeCompare(b.c.id));
      ranked.forEach(({ c, s }, i) => { tally[c.id].score += s; if (i < seats) tally[c.id].units++; });
      read.push([u.name, ...ranked.slice(0, seats).map(x => x.c.id)]);
    }
    order = [...list].sort((a, b) => tally[b.id].units - tally[a.id].units || tally[b.id].score - tally[a.id].score || a.id.localeCompare(b.id));
  }
  const won = order.slice(0,seats);
  const ours = list.find(c => c.household === HOUSE), about = ours ? swayed.filter(s => s.for === ours.id || won.some(x => x.id === s.for)) : swayed;
  const result = { office, day: w.day, groups: groups.length, seats, read: read.sort((a, b) => roll(w, 'lot', groups.findIndex(u => u.name === a[0]), 1000) - roll(w, 'lot', groups.findIndex(u => u.name === b[0]), 1000) || a[0].localeCompare(b[0])), order: order.map(c => ({ person: c.id, name: c.name, units: tally[c.id].units })), names: about.sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight) || a.person.localeCompare(b.person)).filter((s, i, all) => all.findIndex(x => x.person === s.person) === i).slice(0, 5).map(s => ({ person: s.person, name: nameOf(w, s.person), for: s.for, side: Math.sign(s.weight) })) };
  gov(w).polls.push(result); if (gov(w).polls.length > 12) gov(w).polls.shift();
  for (const h of [...holdersOf(w, office)]) layDown(w, office, h);
  for (const c of won) install(w, office, c.id, w.day, ctx);
  const beaten = ours && !won.includes(ours); if (beaten) gov(w).beaten = { office, day: w.day, by: won.map(c => c.id) }; else if (ours && gov(w).beaten?.office === office) gov(w).beaten = null;
  delete gov(w).standing[office]; delete gov(w).field[office]; delete gov(w).pairs[office]; for (const k of Object.keys(gov(w).agreements)) if (won.concat(order).some(c => c.id === gov(w).agreements[k])) delete gov(w).agreements[k];
  const lost = ours && !won.includes(ours), title = titleOf(w, office);
  ctx.report('politics', `${title}: ${won.map(c => c.name).join(' and ')}`, `${ours ? lost ? `${ours.name} came ${['first', 'second', 'third', 'fourth', 'fifth'][order.indexOf(ours)] ?? 'last'}, with ${tally[ours.id].units} of ${groups.length} groups. ${why(w, result, ours.id)}` : `${ours.name} carried ${tally[ours.id].units} of ${groups.length} groups. ${why(w, result, ours.id)}` : `They carried ${won.map(c => tally[c.id].units).join(' and ')} of ${groups.length} groups.`} Holding no office is an ordinary year: the council, your land and your friends remain.`.replace(ours && !lost || !ours ? / Holding no office.*$/ : /$^/, ''), ours ? 'significant' : 'info');
  return true;
}
/** Why a vote went as it did, naming the people who moved it. Nobody's secret ballot is given away: these are the men who spoke. */
export function why(w, result, person) {
  const pro = result.names.filter(n => n.for === person && n.side > 0).map(n => n.name), against = result.names.filter(n => n.for === person ? n.side < 0 : n.side > 0).map(n => n.name);
  return `${pro.length ? `${pro.join(', ')} brought men to him. ` : ''}${against.length ? `${against.join(', ')} worked for others.` : ''}`.trim();
}
/** Fills one seat in the way the record says. */
function choose(w, office, ctx, open = () => true) {
  const def = officeDef(w, office), free = def.seats - holdersOf(w, office).length; if (free < 1) return;
  if (outsider(w, office)) { for (let i = 0; i < free; i++) install(w, office, roman(w, office, i).id); return; }
  const pool = def.filledBy === 'hire' ? w.people.filter(p => p.condition === 'freed' && !p.roles.includes('household') && !p.roles.includes('council') && !p.id.startsWith('r') && !officesOf(w, p.id).length)
    : w.people.filter(p => open(p) && eligible(w, p, office) && !officesOf(w, p.id).length && (p.household !== HOUSE || p.id === you(w)) && !p.roles.includes('household'));
  const chooser = def.chosenBy.flatMap(o => isOffice(w, o) ? holdersOf(w, o).map(h => personOf(w, h.holder)) : []).filter(Boolean)[0];
  const worth = p => p.standing + (chooser ? Math.trunc(tie(p, chooser.household) / 2) + Math.trunc(tie(chooser, p.household) / 2) : 0) + (def.filledBy === 'hire' ? p.skills.law : p.skills[office === 'priest' ? 'rites' : office.includes('commander') || office.includes('officer') ? 'war' : 'law'] / 2) + roll(w, `choice-${office}-${w.day}`, p.id, 20);
  pool.sort((a, b) => worth(b) - worth(a) || a.id.localeCompare(b.id)).slice(0, free).forEach(p => install(w, office, p.id, w.day, ctx));
}
/** A man sent from Rome. His name is the one the sources give, when they give one. */
function roman(w, office, i) {
  const names = namedHolders(recordOf(w).id, gov(w).phase, office, w.startYearBCE - Math.floor((w.day + 30) / YEAR)), known = w.people.find(p => p.roles.includes('roman') && p.name === names[i]);
  if (known) return known;
  return makePerson(w, { ...(names[i] && !gov(w).sent.includes(names[i]) ? (gov(w).sent.push(names[i]), { name: names[i] }) : {}), roles: ['roman'], citizenship: 'roman', interest: 'landed', standing: 60, native: false, where: office === 'commander' || office === 'metellus' || office === 'praetor' ? 'province' : 'town', household: `house:roman-${office}-${i}` });
}

/** The holders as a campaign opens. */
export function seedOffices(w) {
  const g = gov(w), rec = recordOf(w), present = phaseOf(w).offices;
  for (const id of present) { g.offices[id] = []; g.opened[id] ??= -YEAR; }
  const order = [...present].sort((a, b) => (rec.offices[b].chosenBy.some(x => rec.bodies[x]?.kind === 'outside')) - (rec.offices[a].chosenBy.some(x => rec.bodies[x]?.kind === 'outside')) || rec.offices[b].requires.length - rec.offices[a].requires.length);
  // The player's place comes first; a seeded holder has the past his office asks for.
  if (rec.player.office) { const p = personOf(w, you(w)); p.past.push(...rec.offices[rec.player.office].requires.filter(r => !p.past.includes(r))); install(w, rec.player.office, p.id, 0); }
  for (const id of order) {
    const def = rec.offices[id]; if (def.term.kind === 'every') continue;   // censors come with the next count
    namedHolders(rec.id, g.phase, id, yearNow(w)).slice(0, def.seats - g.offices[id].length).forEach(name => { if (def.playable) { const p = w.people.find(x => x.name === name) ?? makePerson(w, { name, roles: ['council'], interest: 'landed', standing: 58 }); p.past.push(...def.requires); install(w, id, p.id, 0); } });
    for (const p of w.people) if (def.requires.length && p.roles.includes('council') && p.id !== you(w) && !p.id.startsWith('h') && roll(w, `past-${id}`, p.id, 3) === 0) p.past.push(...def.requires.filter(r => !p.past.includes(r)));
    // Whoever the record leaves without an office begins without one, and may stand at the first vote.
    choose(w, id, null, p => rec.player.office !== null || p.id !== you(w));
  }
  g.censusDue = Object.values(rec.offices).some(o => o.term.kind === 'every') ? nextCount(w) : null;
}
/** The Roman count falls every fifth year: 214, 209, 204, 199, 194 (general knowledge). Local censors are taken to keep the same years. */
function nextCount(w) { let year = yearNow(w); while (year % 5 !== 4) year--; return Math.max(w.day + 30, (w.startYearBCE - year) * YEAR + 45); }

/** The daily round: seats that fall empty, votes that fall due, and the change of phase at the end of a day. */
export function officesDay(w, ctx) {
  const g = gov(w); succession(w, ctx); for (const d of g.decrees) if (d.mend && w.day >= d.mend.until) mended(w, d, ctx);
  for (const id of phaseOf(w).offices) {
    const def = officeDef(w, id), list = holdersOf(w, id), votes = def.filledBy === 'election' || def.filledBy === 'meeting';
    const next = def.term.kind === 'every' ? g.censusDue : list.find(h => h.until !== null)?.until ?? null; if (votes && next !== null && next > w.day && next - w.day <= PROFESSED && !g.field[id]) profess(w, id, ctx);
    for (const h of [...list]) if (!personOf(w, h.holder)) { g.offices[id] = holdersOf(w, id).filter(x => x !== h); }
    if (def.term.kind === 'every') {
      for (const h of [...holdersOf(w, id)]) if (h.until <= w.day) layDown(w, id, h);
      if (g.censusDue !== null && w.day >= g.censusDue && comitial(w, w.day)) g.censusDue = w.day + YEAR * (poll(w, id, ctx) ? def.term.years : 1);
      continue;
    }
    const due = holdersOf(w, id).some(h => h.until !== null && w.day >= h.until), vacant = def.seats > holdersOf(w, id).length;
    const count = holdersOf(w, id).length;
    // 0 wait, 1 replace an appointee, 2 hold a poll, 3 fill a partial vacancy.
    const action = civicEngine(w)?.rules.civic_office(w.day, votes, due, count, def.seats)
      ?? (!due && !vacant ? 0 : !votes ? 1 : due || !count ? 2 : w.day % 30 === 0 ? 3 : 0);
    if (action === 2) { if (comitial(w, w.day)) poll(w, id, ctx); }
    else if (action === 3) choose(w, id, ctx);
    else if (action === 1) {
      for (const h of [...holdersOf(w, id)]) if (h.until !== null && w.day >= h.until) layDown(w, id, h);
      choose(w, id, ctx);
    }
  }
}

/** Ten days after a lost vote the winner goes through what you left behind. A friend carries it on, a cool man puts his own name on it, an enemy stops it, and a man with a grudge and a reason asks for your accounts. */
function succession(w, ctx) {
  const b = gov(w).beaten; if (!b || w.day !== b.day + 10) return; const winner = b.by.map(id => personOf(w, id)).find(Boolean); if (!winner) return;
  const feeling = tie(winner, HOUSE), yours = gov(w).decrees.filter(d => !d.closed && d.proposer === you(w) && !STANDING.has(d.terms.purpose) && (d.budget === 0 || d.spent * 2 < d.budget)), d = yours[0];
  if (d && feeling < -10) { d.closed = true; ctx.report('politics', `${winner.name} stops your plan`, `${PURPOSES[d.terms.purpose].name}: it was decreed on your motion, and is not going to happen. The money stays in the chest, he says, and lets that sound like a virtue.`, 'significant'); }
  else if (d && feeling < 25) { d.proposer = winner.id; ctx.report('politics', `${winner.name} takes over your plan`, `${PURPOSES[d.terms.purpose].name} will be done, and his name will be on it. He has thanked you in passing.`, 'significant'); }
  else if (d) ctx.report('politics', `${winner.name} carries your plan on`, `${PURPOSES[d.terms.purpose].name}. When he speaks of it he says whose idea it was.`);
  if (feeling < -20 && (gov(w).gifts > 0 || mixed(w) || gov(w).episodes.some(e => e.conflict))) ctx.open('accusation', { rival: winner.id });
}
// ── From one form of government to another ──
const mules = w => w.settlement.realm;
/** Facts are worked out from the world and never stored. */
export const FACTS = Object.freeze({
  'accepted-citizenship': w => mules(w).municipium ? 1 : 0,
  'scipios-killed': w => yearNow(w) < 211 || yearNow(w) === 211 && w.day % YEAR >= 152 ? 1 : 0,
  // Only families with a plot and a season's residence count.
  'settler-households': w => w.country.reduce((n, d) => n + d.households.settlers + d.households.voters, 0),
  'market-founded': w => w.map.tiles.some(t => t.building?.type === 'market' && t.building.progress === 100) ? 1 : 0,
  'common-chest': w => w.treasury,
  'patron-at-rome': w => mules(w).rome.friends.some(f => f.favour >= 60) ? 1 : 0,
  'settlers-left': w => gov(w).thinSince !== null && w.day - gov(w).thinSince >= YEAR ? 1 : 0,
  'commissioners-fled': w => yearNow(w) < 218 || yearNow(w) === 218 && w.day >= 112 ? 1 : 0,
  'rubrian-law-repealed': w => yearNow(w) < 121 || yearNow(w) === 121 && w.day % YEAR >= 138 ? 1 : 0,
});
function holdsTrue(w, c) {
  switch (c.kind) {
    case 'year': return yearNow(w) <= c.yearBCE;
    case 'elapsed': return w.day - gov(w).since >= c.years * YEAR;
    case 'fact': return (FACTS[c.fact]?.(w) ?? 0) >= c.atLeast;
    case 'grant': return (gov(w).grants[c.from] ?? -1) >= gov(w).since;
    default: return false;
  }
}
/** The transition that fires at the end of today, if any: the first listed whose conditions all hold. */
export const transitionDue = w => recordOf(w).transitions.find(t => t.from === gov(w).phase && t.when.every(c => holdsTrue(w, c))) ?? null;
/** What people here say about each condition; what only a later reader could know has no words. */
const SAID = Object.freeze({
  'accepted-citizenship': () => 'if Rome offers its citizenship, and the people accept it', 'scipios-killed': () => 'if anything should happen to the commanders', 'commissioners-fled': () => 'if the commissioners should be driven out',
  'settler-households': (w, c) => `when ${tally(c.atLeast, 'families')} have settled (there are ${FACTS['settler-households'](w)})`, 'market-founded': () => 'when there is a market place', 'common-chest': (w, c) => `when the chest holds ${tally(c.atLeast, 'coins')} (it holds ${w.treasury})`,
  'patron-at-rome': () => 'when a friend at Rome speaks for the town', 'settlers-left': () => 'if the settlers go away again', 'rubrian-law-repealed': () => 'if the law that founded the colony is struck down at Rome',
});
/** The changes that may follow the present form, in words: `{ to, when, day }`. Years that only the record knows are left out. */
export const transitions = w => recordOf(w).transitions.filter(t => t.from === gov(w).phase).map(t => {
  const elapsed = t.when.find(c => c.kind === 'elapsed'), facts = t.when.filter(c => c.kind === 'fact').map(c => SAID[c.fact](w, c)), grant = t.when.some(c => c.kind === 'grant') ? ['when the senate allows it'] : [];
  return { to: recordOf(w).phases[t.to].name, day: elapsed ? gov(w).since + elapsed.years * YEAR : null, when: [...(elapsed ? [`after ${counted(elapsed.years, 'year', 'years')} of the present order`] : []), ...facts, ...grant], evidence: t.evidence };
}).filter(t => t.when.length);
export function change(w, t, ctx) {
  const g = gov(w), rec = recordOf(w), before = phaseOf(w), old = g.offices, held = officesOf(w, you(w)), then = g.phase;
  for (const [id, list] of Object.entries(old)) if (!rec.phases[t.to].offices.includes(id) || !t.keepsHolders) for (const h of [...list]) layDown(w, id, h);
  const kept = t.keepsHolders ? Object.fromEntries(Object.entries(g.offices).filter(([id]) => rec.phases[t.to].offices.includes(id))) : {};
  g.phase = t.to; g.since = w.day; g.offices = {}; g.grants = {}; g.field = {}; g.pairs = {}; g.beaten = null;
  for (const id of phaseOf(w).offices) { g.offices[id] = kept[id] ?? []; if (!before.offices.includes(id)) g.opened[id] = w.day; }
  g.motions = g.motions.filter(m => affairs(w)[m.affair].decide.length); for (const d of g.decrees) if (!affairs(w)[d.affair].carryOut.length) d.closed = true;
  // Those who came from Rome go home, unless the new order keeps them.
  w.people = w.people.filter(p => !p.roles.includes('roman') || Object.values(g.offices).some(list => list.some(h => h.holder === p.id)));
  // The founders name the first holders, and a settler of good name is among them.
  const first = phaseOf(w).offices.filter(id => !g.offices[id].length && officeDef(w, id).playable && officeDef(w, id).filledBy === 'election' && officeDef(w, id).term.kind !== 'every').sort((a, b) => officeDef(w, a).requires.length - officeDef(w, b).requires.length)[0];
  if (first && rec.player.office === null && personOf(w, you(w))?.standing >= 45 && eligible(w, personOf(w, you(w)), first)) install(w, first, you(w), w.day, ctx);
  for (const id of phaseOf(w).offices) if (officeDef(w, id).term.kind !== 'every' && officeDef(w, id).filledBy !== 'meeting') { const def = officeDef(w, id); while (g.offices[id].length < def.seats) { const n = g.offices[id].length; choose(w, id, ctx); if (g.offices[id].length === n) break; } }
  if (g.censusDue === null && phaseOf(w).offices.some(id => officeDef(w, id).term.kind === 'every')) g.censusDue = nextCount(w);
  const year = yearNow(w), ahead = t.recordedAroundBCE !== null && year > t.recordedAroundBCE + 1;
  g.changes.push({ day: w.day, from: then, to: t.to, ahead, lost: held });
  ctx.report('politics', `${phaseOf(w).name}`, `What went before has ended: ${before.name.replace(/^The /, 'the ')}.${ahead ? ` Ahead of the record: the sources place this around ${t.recordedAroundBCE} BCE.` : ''} ${officesOf(w, you(w)).length ? `You are ${officesOf(w, you(w)).map(o => titleIn(w, o)).join(' and ')}.` : held.length ? 'Your office went with it.' : ''}`.trim(), 'urgent');
}

// ── What holders do ──
/** A full chest makes for larger plans. */
export const cost = (w, p) => ({ budget: p.budget * Math.max(1, Math.min(3, Math.floor(w.treasury / Math.max(1, p.budget * 6)))), limit: portion(w, p), days: p.days });
/** How much grain a decree is asked for: a full store opens wider than a poor one. */
export const portion = (w, p) => p.grain && fit(Math.min(w.grain / 2, w.population * 2), p.grain, p.grain * 4);
/** Once a month every man in office looks to his programme: he brings a proposal, or carries out what has been decreed. */
export function programme(w, ctx) {
  const g = gov(w), seen = new Set();
  for (const [id, list] of Object.entries(g.offices)) for (const [i, h] of list.entries()) {
    if (h.holder === you(w) || seen.has(h.holder) || !inTown(w, h.holder)) continue; seen.add(h.holder);
    const p = personOf(w, h.holder); if (!p || !officeDef(w, id).decides || p.traits.includes('idle') && roll(w, 'idle', w.day + i, 2)) continue;
    // Everybody must see to the running of the town; after that each has his own aims. What neither he nor the people
    // he speaks for care about waits until it is urgent, or until somebody else brings it.
    const wants = ['running', 'rents', ...h.aims, 'store', 'stock', 'dealers', 'purchase', 'hold', 'levy', 'watch', 'trade', 'water', 'yards', 'plots'].filter((x, k, all) => all.indexOf(x) === k);
    for (const purpose of wants) {
      const q = PURPOSES[purpose], need = q.need(w); if (!h.aims.includes(purpose) && need < ((q.wanted[p.interest] ?? 0) >= 8 || ['running', 'rents'].includes(purpose) ? 10 : 20)) continue;
      if (openDecrees(w, q.affair, purpose).length || w.treasury < q.budget && purpose !== 'levy' || w.day < (g.tried[purpose] ?? -YEAR) + (h.aims.includes(purpose) && !need ? 240 : 75)) continue;
      const terms = { purpose, ...cost(w, q) }; if (purpose === 'levy') terms.budget = 0;
      if (proposalIssue(w, p.id, terms)) continue;
      g.tried[purpose] = w.day; propose(w, p.id, terms, ctx); break;
    }
  }
}
/** A site for a building of the wanted kinds that passes the ordinary checks: the engineer's first choice that can be had. */
export function siteFor(w, person, roles, coins, ctx, place = null, proxy) {
  if (place) { const c = { type: 'build', ...place }; if (ctx.may(w, person, c, proxy).ok) return c; }
  for (const { building, plots } of sites(w, roles, coins, new Set(openContracts(w).map(x => x.tile)))) for (const { tile } of plots) { const c = { type: 'build', tile, building }; if (ctx.may(w, person, c, proxy).ok) return c; }
  return null;
}
/** Sends the mason to a public building. The decree pays him when he begins, and the work is done when his days are over. */
export function mend(w, d, t) { d.mend = { tile: t.id, until: w.day + mendDays(t) }; const q = pay(w, d, mendCost(w, t)); w.cohorts[2].wealth += q; }
/** The mason has finished, whatever has become of the decree that paid him. */
function mended(w, d, ctx) {
  const t = w.map.tiles[d.mend.tile]; d.mend = null; if (!t.building) return;
  touchHousing(w); t.building.condition = 100; ctx.report('construction', `Mended: ${ctx.buildings(w)[t.building.type].name.toLowerCase()}`, 'The mason has gone over it with a mallet, and his boy has swept up.');
}
/** Whoever is charged with a decree gets on with it, unless it is you: then it waits, or your delegate sees to it. */
export function execute(w, d, person, ctx) {
  const p = PURPOSES[d.terms.purpose], proxy = letFromRome(w, d.affair) && d.fund === 'public' ? OUTSIDE : undefined, act = c => { const r = ctx.act(w, person, c, proxy); if (r.ok) log(w, person, d.affair, d.terms.purpose); return r.ok; };
  switch (d.terms.purpose) {
    case 'seed': {
      const g = Math.min(left(d).grain, w.grain), hungry = [...w.country].sort((a, b) => a.grain * Math.max(1, sumHouseholds(b)) - b.grain * Math.max(1, sumHouseholds(a)) || a.id - b.id)[0]; if (g < 20 || !hungry) return close(d);
      w.grain -= g; w.stats.grainLedger.aid += g; hungry.grain += g; hungry.debt += Math.ceil(g * 11 / 10); gov(w).seedOwed += Math.ceil(g * 11 / 10); d.terms.used += g; pay(w, d, Math.min(left(d).coins, 40));
      ctx.report('agriculture', 'Seed is lent out', `${g} grain goes to ${hungry.name}, to be returned with a tenth after the harvest.`); return close(d);
    }
    case 'store': { if (w.day % 8 && !ctx.now) return; const q = Math.min(left(d).grain, ctx.now > 1 ? ctx.now : Math.ceil(d.terms.limit / 8), w.grain), jars = w.cohorts.map(c => c.inventory); if (q > 0 && act({ type: 'release', quantity: q })) for (const [i, c] of w.cohorts.entries()) { const paid = Math.min(c.inventory - jars[i], Math.floor(c.wealth / 3)); c.wealth -= paid; w.treasury += paid; } return; }
    // Bought on market days while it is cheap: from the estates, and from farms that have more than they eat.
    case 'stock': {
      if (w.day % 8 && !ctx.now) return; if (w.price >= 160 || left(d).coins < 20) return close(d); let coins = Math.min(left(d).coins, w.treasury, Math.ceil(d.budget / 3));
      const take = (from, most, seller) => { const q = Math.min(most, Math.floor(coins * 100 / w.price)); if (q <= 0) return; const cost = Math.ceil(q * w.price / 100); from.grain -= q; w.grain += q; w.stats.grainLedger.imports += q; coins -= cost; pay(w, d, cost); w.cohorts[seller].wealth += cost; };
      for (const f of [...w.country].sort((a, b) => b.grain - a.grain || a.id - b.id)) take(f, spareOf(f) * 2, 2);
      for (const e of [...w.estates].sort((a, b) => b.grain - a.grain || a.id - b.id)) take(e, Math.floor(Math.max(0, e.grain - e.seed) / 4), 3);
      return;
    }
    case 'hold': gov(w).held = w.day + YEAR; pay(w, d, Math.min(left(d).coins, 40)); ctx.report('population', 'The next families are to wait', `Rome keeps the list, and sends nobody before ${dayText(w, gov(w).held)}. Some who were on the road turn round.`, 'significant'); return close(d);
    case 'embassy': pay(w, d, Math.min(left(d).coins, 60)); w.settlement.realm.rome.influence = fit(w.settlement.realm.rome.influence + 5, 0, 100); log(w, person, d.affair, 'embassy'); return close(d);
    case 'relief': { const c = w.cohorts[0], q = Math.min(left(d).coins, c.debt, w.treasury); pay(w, d, q); c.debt -= q; w.cohorts[3].wealth += q; return close(d); }
    case 'purchase': {
      const coins = Math.min(left(d).coins, w.treasury), ship = gov(w).afar.length < 4 ? overseas(w, coins) : null, cheap = Math.min(...w.neighbors.map(n => n.grain >= 200 ? n.price + 13 : Infinity));
      if (ship && ship.unit <= cheap) { pay(w, d, ship.coins); sendShip(w, ship, ctx); log(w, person, d.affair, 'purchase'); if (left(d).coins < 100) close(d); return; }
      const i = graphPass(w, () => [...w.neighbors.keys()].sort((a, b) => w.neighbors[a].price - w.neighbors[b].price || a - b).find(i => ctx.may(w, person, { type: 'import', neighbor: i, quantity: 200 }).ok)); if (i !== undefined) act({ type: 'import', neighbor: i, quantity: 200 }); if (left(d).coins < 100) close(d); return; }
    case 'measures': case 'rents': case 'running': case 'suits': case 'roll': case 'plots': case 'yards': case 'dealers': return;                // these work by being in force (revenue.js, country.js)
    case 'levy': { let sum = 0; for (const c of w.cohorts) { const q = Math.floor(c.wealth * (c.id === 3 ? 3 : 2) / 100); c.wealth -= q; sum += q; } w.treasury += sum; w.stats.taxCollected += sum; ctx.report('economy', 'The special levy is collected', `${tally(sum, 'coins')}, by property.`, 'significant'); return close(d); }
    // In danger somebody speaks the words before the people: what is vowed, by whom, and before which witness.
    case 'vow': if (!w.settlement.realm.vow && act({ type: 'realm.vow', act: 'make' })) { const me = personOf(w, person), witness = w.people.filter(p => p.id !== person && p.roles.includes('council')).sort((a, b) => b.standing - a.standing || a.id.localeCompare(b.id))[0]; gov(w).vowed = { by: person, name: me?.name ?? titleOf(w, person), witness: witness?.name ?? 'the whole people', day: w.day }; } else if (w.settlement.realm.vow && w.settlement.realm.vow.due - w.day < 120 && left(d).coins >= 300 && act({ type: 'realm.vow', act: 'fulfil' })) { gov(w).vowed = null; close(d); } return;
    case 'strike': pay(w, d, Math.min(left(d).coins, 80)); w.treasury += 220; w.settlement.world.repute = fit(w.settlement.world.repute + 2, 0, 100); return close(d);
    case 'watch': if (w.settlement.realm.garrison < 40) act({ type: 'realm.garrison', size: Math.min(40, w.settlement.realm.garrison + Math.min(40, w.labor)) }); return;
    case 'feast': if (act({ type: 'festival' })) close(d); return;
    case 'treaty': { const r = [...w.settlement.world.relations].sort((a, b) => a.trust - b.trust || a.neighbor - b.neighbor)[0]; pay(w, d, Math.min(left(d).coins, 100)); w.neighbors[r.neighbor].trust = fit(w.neighbors[r.neighbor].trust + 10, 0, 100); w.neighbors[r.neighbor].wealth += Math.min(100, d.spent); return close(d); }
    // The men go when Rome calls for them; until then the decree holds the grain and the paymaster’s money ready.
    case 'contingent': if (w.levyDue > w.day && act({ type: 'levy', accept: true })) { const q = pay(w, d, left(d).coins); w.cohorts[0].wealth += q; gov(w).service = fit(gov(w).service + 6, 0, 100); close(d); } return;
    // A street is laid plot by plot towards the nearest house that has none.
    case 'streets': { if (w.day % 10 && !ctx.now) return; const plots = street(w); if (!plots.length || !plots.slice(0, 6).filter(tile => act({ type: 'build', tile, building: 'road' })).length) close(d); return; }
    default: if (p.works && (w.day % 10 === 0 || ctx.now)) { if (d.terms.place && w.map.tiles[d.terms.place.tile].building) return close(d); const worn = d.mend || d.terms.place ? null : mendable(w, p.works, 50); if (d.mend) return; if (worn && mendCost(w, worn) <= left(d).coins && !ctx.now) return mend(w, d, worn); if (w.map.tiles.some(t => t.building && !t.building.private && t.building.progress < 100 && ctx.buildings(w)[t.building.type] && p.works.includes(ctx.buildings(w)[t.building.type].role))) return; if (tendering(w, d)) return; if (hopeless(w, d)) return close(d); const c = siteFor(w, person, p.works, left(d).coins, ctx, d.terms.place, proxy); if (!c || !(contractable(w, c, d) ? tender(w, person, c, d, ctx).ok : act(c))) { if (left(d).coins < 60 || d.until - w.day < 60) close(d); } }
  }
}
const close = d => { d.closed = true; };
/** Decrees that work by being in force: nobody has to go and do anything. */
export const STANDING = Object.freeze(new Set(['measures', 'rents', 'running', 'suits', 'roll', 'plots', 'yards', 'dealers']));
/** Decrees that wait for you, because you brought them and hold the office that carries them out. */
export const waitsForYou = (w, d) => !d.closed && !(letFromRome(w, d.affair) && d.fund === 'public') && !STANDING.has(d.terms.purpose) && carrier(w, d) === you(w) && (left(d).coins > 0 || left(d).grain > 0 || d.budget === 0 && !d.terms.limit);
export function pay(w, d, coins) { const q = Math.min(coins, w.treasury); w.treasury -= q; d.spent += q; return q; }
/** Whoever has the contract from Rome, before he has a name. */
export const ROME = 'roman-magistrates';
/** The man who carries a decree out: another holder first, for he has nothing better to do; you only when there is nobody else and you have named a delegate. */
export function carrier(w, d) {
  if (letFromRome(w, d.affair) && d.fund === 'public') return ROME;
  const player=you(w);
  let holds=false, other=null, alternative=false;
  for(const office of affairs(w)[d.affair].carryOut){
    if(!isOffice(w,office)){alternative=true;continue;}
    for(const {holder} of holdersOf(w,office)){
      if(holder===player)holds=true;
      else if(other===null && inTown(w,holder))other=holder;
    }
  }
  switch(economy.decree_carrier(d.proposer===player,holds,other!==null,alternative)){
    case 1:return player;
    case 2:return other;
    case 3:return d.proposer;
    default:return null;
  }
}
/** What people make of you follows from what you do and fail to do; it settles slowly towards the ordinary. */
export function standingMonth(w) {
  for (const p of w.people) {
    if (p.roles.includes('roman')) continue;
    const natural = p.roles.includes('candidate') || p.roles.includes('head') ? 50 : 42; p.standing += Math.sign(natural - p.standing) * (w.day % 60 === 0 ? 1 : 0);
    for (const k of Object.keys(p.ties)) if (w.day % 90 === 0) { p.ties[k] -= Math.sign(p.ties[k]); if (!p.ties[k] && k !== HOUSE) delete p.ties[k]; }
  }
}
/** The council is enrolled afresh by whoever keeps the rolls: his friends, and the interests he speaks for, gain seats. */
export function enrol(w, person, ctx) {
  const c = personOf(w, person); if (!c) return;
  const out = councillors(w).filter(p => !/^[hr]/.test(p.id) && !officesOf(w, p.id).length).sort((a, b) => tie(a, c.household) + a.standing - tie(b, c.household) - b.standing || a.id.localeCompare(b.id)).slice(0, 3);
  for (const p of out) p.roles = p.roles.filter(r => r !== 'council').concat('struck');
  for (let i = 0; i < out.length; i++) makePerson(w, { roles: ['council'], interest: divided(w) ? ['old', 'landed'].includes(c.interest) && i !== 1 ? 'old' : 'new' : c.interest, ties: { [c.household]: 25, [HOUSE]: c.household === HOUSE ? 40 : Math.trunc(tie(c, HOUSE) / 3) } });
  w.people = w.people.filter(p => !p.roles.includes('struck') || w.obligations.some(o => o.settled === null && (o.debtor === p.id || o.creditor === p.id)));
  countRead(w, person, ctx); gov(w).counted = w.day; ctx.report('politics', 'The council is enrolled', `${c.name} reads out the list. ${out.length} names are missing, and ${out.length} are new.`, 'significant');
}
export { rights, decreeFor, changeTie, voters };
