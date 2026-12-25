// Who holds office: how each seat is filled, what its holder means to do with it, and how one form of government gives
// way to another. Everybody is chosen by the same rules, you among them.
import { roll } from '../kernel.js';
import { builtTiles } from '../built.js';
import { civilYearDays } from '../civil-calendar.js';
import { comitial, mayStand } from '../house.js';
import { YEAR, HOUSE, affairs, bodyDef, councillors, fit, holdersOf, holds, inTown, isOffice, namedHolders, nameOf, officeDef, officesOf, personOf, phaseOf, recordOf, rights, titleIn, titleOf, voters, yearNow, you } from './state.js';
import { ageOf, changeTie, divided, makePerson, tie, joined } from './people.js';
import { PURPOSES, purposesOf, sumHouseholds } from './purposes.js';
import { harvestDay } from './fields.js';
import { contractable, hopeless, openContracts, tender, tendering } from './contracts.js';
import { decreeFor, left, log, openDecrees, proposalIssue, propose } from './decrees.js';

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
  const open = Object.entries(affairs(w)).filter(([, a]) => a.propose.includes(office) || a.decide.includes(office)).flatMap(([id]) => purposesOf(id)).filter(id => !['charge', 'poll', 'suits', 'levy', 'contingent'].includes(id));
  return open.sort((a, b) => (PURPOSES[b].wanted[p.interest] ?? 0) - (PURPOSES[a].wanted[p.interest] ?? 0) || roll(w, `aim-${p.id}`, a, 97) - roll(w, `aim-${p.id}`, b, 97) || a.localeCompare(b)).slice(0, 3);
};
export function install(w, office, person, from = w.day, ctx = null) {
  const p = personOf(w, person), list = gov(w).offices[office] ??= [];
  list.push({ holder: person, from, until: termEnd(w, office, from), aims: aimsOf(w, p, office), acts: [] });
  if (officeDef(w, office).decides && !p.roles.includes('roman') && !p.roles.includes('council') && p.id !== you(w) && p.condition !== 'enslaved' && officeDef(w, office).filledBy !== 'hire') p.roles.push('council');
  if (person === you(w) && ctx) ctx.report('politics', `You are ${titleIn(w, office)}`, `${list.at(-1).until ? `Your term runs to day ${list.at(-1).until}.` : 'You serve until you are recalled.'}`, 'significant');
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
export function eligible(w, p, office) {
  const def = officeDef(w, office), done = r => p.past.includes(r) || holds(w, p.id, r);
  if (p.sex !== 'm' || p.condition === 'enslaved' || p.roles.includes('roman') || ageOf(w, p) < 25 || holdersOf(w, office).some(h => h.holder === p.id && h.until === null)) return false;
  if (p.condition === 'freed' && !['corinth-44', 'palma-123'].includes(recordOf(w).id)) return false;
  if (p.citizenship === 'local' && recordOf(w).status !== 'provincial-city') return false;
  if (p.id.startsWith('h')) { const m = w.settlement.realm.house.members.find(x => `h${x.id}` === p.id); if (!m || m.service || !mayStand(w, m)) return false; }
  // Nobody can have held an office that did not exist before this phase opened.
  return def.requires.every(r => done(r) || w.day - gov(w).opened[r] < YEAR || !phaseOf(w).offices.includes(r) && gov(w).opened[r] === undefined);
}
/** Who your house puts forward: whoever you named, else yourself for the next step you may take. */
export function yourCandidate(w, office) {
  const named = gov(w).standing[office]; if (named === 'nobody') return null;
  const p = personOf(w, named ?? you(w)); if (!p || !eligible(w, p, office)) return null;
  if (named) return p;
  const next = Object.keys(gov(w).offices).filter(o => officeDef(w, o).filledBy === officeDef(w, office).filledBy && officeDef(w, o).playable && eligible(w, p, o) && !p.past.includes(o) && !holds(w, p.id, o));
  return !next.length || next.includes(office) ? p : null;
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
/** The ten groups that vote, with who sways each and how many of its men can come today. */
export function units(w, day = w.day) {
  const country = w.country, votersIn = w.society.groups.filter(g => g.legalCondition !== 'enslaved' && ['roman', 'latin'].concat(recordOf(w).status === 'provincial-city' ? 'local' : []).includes(g.citizenship)).reduce((n, g) => n + g.count, 0), doy = day % YEAR, ripe = harvestDay(w), harvest = doy >= ripe - 50 && doy <= ripe;
  return Array.from({ length: 10 }, (_, i) => {
    const d = i < 4 ? null : country[(i - 4) % Math.max(1, country.length)], men = d ? Math.floor((d.households.voters + d.households.settlers) * 4 / 4) : Math.floor(votersIn / 16);
    const turnout = d ? fit(85 - d.daysFromTown * 18 - (harvest ? 30 : 0), 5, 85) : 75;
    return { id: i, name: d ? d.name : ['By the forum', 'By the gate', 'The upper streets', 'The lower streets'][i], men, come: Math.floor(men * turnout / 100), mood: d?.mood ?? 50 };
  });
}
/** The most that friends can do for one man in one group: beyond that the group thinks for itself. */
const SWAY = 14;
/** What a group's men make of a candidate, and whose word moved them. */
function appeal(w, u, c, office, swayed, friends) {
  let score = Math.floor(c.standing * 2 / 3) + Math.floor(c.skills.speech / 5) + (c.past.includes(office) ? 6 : 0) + roll(w, `poll-${office}-${w.day}-${u.id}`, c.id, PRIOR) + roll(w, `talk-${office}-${w.day}`, c.id, TALK), sway = 0;
  // A colonist house of good name is not a stranger at the poll.
  if (c.household === HOUSE) score += 5;
  // Whoever governed is judged by how the group fares.
  if (officesOf(w, c.id).length) score += Math.trunc((w.factions[0].support - 50) / 6);
  for (const b of w.people) if (b.unit % 10 === u.id && b.id !== c.id && (b.roles.includes('broker') || b.roles.includes('council'))) {
    const weight = b.roles.includes('broker') ? 3 : 1, favour = Math.trunc(tie(b, c.household) / 4) + (b.interest === c.interest ? 5 : 0) + (gov(w).agreements[b.id] === c.id ? 16 : 0) + (c.household === HOUSE && friends.has(b.id) ? 16 : 0), v = Math.trunc(favour * weight / 2);
    sway += v; if (v) swayed.push({ person: b.id, for: c.id, weight: v });
  }
  return score + fit(sway, -SWAY, SWAY);
}
/** The vote for an office. Each group has one vote for each seat; the groups are invented, since no source says how these towns voted. */
export function poll(w, office, ctx) {
  const def = officeDef(w, office), list = candidates(w, office), seats = def.seats; if (!list.length) return false;
  const { kin, bound } = joined(w), friends = new Set([...kin, ...bound]), swayed = [], read = [], tally = Object.fromEntries(list.map(c => [c.id, { units: 0, score: 0 }])), groups = units(w).filter(u => u.come > 0 || u.id < 4);
  for (const u of groups) {
    const ranked = list.map(c => ({ c, s: appeal(w, u, c, office, swayed, friends) })).sort((a, b) => b.s - a.s || a.c.id.localeCompare(b.c.id));
    ranked.forEach(({ c, s }, i) => { tally[c.id].score += s; if (i < seats) tally[c.id].units++; });
    read.push([u.name, ...ranked.slice(0, seats).map(x => x.c.id)]);
  }
  const order = [...list].sort((a, b) => tally[b.id].units - tally[a.id].units || tally[b.id].score - tally[a.id].score || a.id.localeCompare(b.id)), won = order.slice(0, seats);
  const ours = list.find(c => c.household === HOUSE), about = ours ? swayed.filter(s => s.for === ours.id || won.some(x => x.id === s.for)) : swayed;
  const result = { office, day: w.day, groups: groups.length, seats, read: read.sort((a, b) => roll(w, 'lot', groups.findIndex(u => u.name === a[0]), 1000) - roll(w, 'lot', groups.findIndex(u => u.name === b[0]), 1000) || a[0].localeCompare(b[0])), order: order.map(c => ({ person: c.id, name: c.name, units: tally[c.id].units })), names: about.sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight) || a.person.localeCompare(b.person)).filter((s, i, all) => all.findIndex(x => x.person === s.person) === i).slice(0, 5).map(s => ({ person: s.person, name: nameOf(w, s.person), for: s.for, side: Math.sign(s.weight) })) };
  gov(w).polls.push(result); if (gov(w).polls.length > 12) gov(w).polls.shift();
  for (const h of [...holdersOf(w, office)]) layDown(w, office, h);
  for (const c of won) install(w, office, c.id, w.day, ctx);
  delete gov(w).standing[office]; for (const k of Object.keys(gov(w).agreements)) if (won.concat(order).some(c => c.id === gov(w).agreements[k])) delete gov(w).agreements[k];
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
function choose(w, office, ctx) {
  const def = officeDef(w, office), free = def.seats - holdersOf(w, office).length; if (free < 1) return;
  if (outsider(w, office)) { for (let i = 0; i < free; i++) install(w, office, roman(w, office, i).id); return; }
  const pool = def.filledBy === 'hire' ? w.people.filter(p => p.condition === 'freed' && !p.roles.includes('household'))
    : w.people.filter(p => eligible(w, p, office) && !officesOf(w, p.id).length && (p.household !== HOUSE || p.id === you(w)) && !p.roles.includes('household'));
  const chooser = def.chosenBy.flatMap(o => isOffice(w, o) ? holdersOf(w, o).map(h => personOf(w, h.holder)) : []).filter(Boolean)[0];
  const worth = p => p.standing + (chooser ? Math.trunc(tie(p, chooser.household) / 2) + Math.trunc(tie(chooser, p.household) / 2) : 0) + (def.filledBy === 'hire' ? p.skills.law : p.skills[office === 'priest' ? 'rites' : office.includes('commander') || office.includes('officer') ? 'war' : 'law'] / 2) + roll(w, `choice-${office}-${w.day}`, p.id, 20);
  pool.sort((a, b) => worth(b) - worth(a) || a.id.localeCompare(b.id)).slice(0, free).forEach(p => install(w, office, p.id, w.day, ctx));
}
/** A man sent from Rome. His name is the one the sources give, when they give one. */
function roman(w, office, i) {
  const names = namedHolders(recordOf(w).id, gov(w).phase, office), known = w.people.find(p => p.roles.includes('roman') && p.name === names[i]);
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
    namedHolders(rec.id, g.phase, id).slice(0, def.seats - g.offices[id].length).forEach(name => { if (def.playable) { const p = w.people.find(x => x.name === name) ?? makePerson(w, { name, roles: ['council'], interest: 'landed', standing: 58 }); p.past.push(...def.requires); install(w, id, p.id, 0); } });
    for (const p of w.people) if (def.requires.length && p.roles.includes('council') && p.id !== you(w) && !p.id.startsWith('h') && roll(w, `past-${id}`, p.id, 3) === 0) p.past.push(...def.requires.filter(r => !p.past.includes(r)));
    const taken = w.people.filter(p => p.id === you(w)); void taken;
    choose(w, id, null);
  }
  g.censusDue = Object.values(rec.offices).some(o => o.term.kind === 'every') ? nextCount(w) : null;
}
/** The Roman count falls every fifth year: 214, 209, 204, 199, 194 (general knowledge). Local censors are taken to keep the same years. */
function nextCount(w) { let year = yearNow(w); while (year % 5 !== 4) year--; return Math.max(w.day + 30, (w.startYearBCE - year) * YEAR + 45); }

/** The daily round: seats that fall empty, votes that fall due, and the change of phase at the end of a day. */
export function officesDay(w, ctx) {
  const g = gov(w);
  for (const id of phaseOf(w).offices) {
    const def = officeDef(w, id), list = holdersOf(w, id);
    for (const h of [...list]) if (!personOf(w, h.holder)) { g.offices[id] = holdersOf(w, id).filter(x => x !== h); }
    if (def.term.kind === 'every') {
      for (const h of [...holdersOf(w, id)]) if (h.until <= w.day) layDown(w, id, h);
      if (g.censusDue !== null && w.day >= g.censusDue && comitial(w, w.day)) { g.censusDue = w.day + YEAR * def.term.years; poll(w, id, ctx); }
      continue;
    }
    const due = holdersOf(w, id).some(h => h.until !== null && w.day >= h.until), vacant = def.seats > holdersOf(w, id).length;
    if (!due && !vacant) continue;
    if (def.filledBy === 'election' || def.filledBy === 'meeting') {
      if (due || !holdersOf(w, id).length) { if (comitial(w, w.day)) poll(w, id, ctx); }
      else if (vacant && w.day % 30 === 0) choose(w, id, ctx);                // a man chosen to fill out a dead colleague's year
    } else { for (const h of [...holdersOf(w, id)]) if (h.until !== null && w.day >= h.until) layDown(w, id, h); choose(w, id, ctx); }
  }
}

// ── From one form of government to another ──
const mules = w => w.settlement.realm;
/** Facts are worked out from the world and never stored. */
export const FACTS = Object.freeze({
  'accepted-citizenship': w => mules(w).municipium ? 1 : 0,
  'scipios-killed': w => yearNow(w) < 211 || yearNow(w) === 211 && w.day % YEAR >= 60 ? 1 : 0,
  // Only families with a plot and a season's residence count.
  'settler-households': w => w.country.reduce((n, d) => n + d.households.settlers + d.households.voters, 0),
  'market-founded': w => w.map.tiles.some(t => t.building?.type === 'market' && t.building.progress === 100) ? 1 : 0,
  'common-chest': w => w.treasury,
  'patron-at-rome': w => mules(w).rome.friends.some(f => f.favour >= 60) ? 1 : 0,
  'settlers-left': w => gov(w).thinSince !== null && w.day - gov(w).thinSince >= YEAR ? 1 : 0,
  'commissioners-fled': w => yearNow(w) < 218 || yearNow(w) === 218 && w.day >= 70 ? 1 : 0,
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
export function change(w, t, ctx) {
  const g = gov(w), rec = recordOf(w), before = phaseOf(w), old = g.offices, held = officesOf(w, you(w)), then = g.phase;
  for (const [id, list] of Object.entries(old)) if (!rec.phases[t.to].offices.includes(id) || !t.keepsHolders) for (const h of [...list]) layDown(w, id, h);
  const kept = t.keepsHolders ? Object.fromEntries(Object.entries(g.offices).filter(([id]) => rec.phases[t.to].offices.includes(id))) : {};
  g.phase = t.to; g.since = w.day; g.offices = {}; g.grants = {};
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
  ctx.report('politics', `${phaseOf(w).name}`, `${before.name} is over.${ahead ? ` Ahead of the record: the sources place this around ${t.recordedAroundBCE} BCE.` : ''} ${officesOf(w, you(w)).length ? `You are ${officesOf(w, you(w)).map(o => titleIn(w, o)).join(' and ')}.` : held.length ? 'Your office went with it.' : ''}`.trim(), 'urgent');
}

// ── What holders do ──
/** A full chest makes for larger plans. */
const cost = (w, p) => ({ budget: p.budget * Math.max(1, Math.min(3, Math.floor(w.treasury / Math.max(1, p.budget * 6)))), limit: p.grain, days: p.days });
/** Once a month every man in office looks to his programme: he brings a proposal, or carries out what has been decreed. */
export function programme(w, ctx) {
  const g = gov(w), seen = new Set();
  for (const [id, list] of Object.entries(g.offices)) for (const [i, h] of list.entries()) {
    if (h.holder === you(w) || seen.has(h.holder) || !inTown(w, h.holder)) continue; seen.add(h.holder);
    const p = personOf(w, h.holder); if (!p || !officeDef(w, id).decides || p.traits.includes('idle') && roll(w, 'idle', w.day + i, 2)) continue;
    // Everybody must see to the running of the town; after that each has his own aims. What neither he nor the people
    // he speaks for care about waits until it is urgent, or until somebody else brings it.
    const wants = ['running', 'rents', ...h.aims, 'store', 'purchase', 'levy', 'watch', 'trade', 'water', 'yards', 'plots'].filter((x, k, all) => all.indexOf(x) === k);
    for (const purpose of wants) {
      const q = PURPOSES[purpose], need = q.need(w); if (!h.aims.includes(purpose) && need < ((q.wanted[p.interest] ?? 0) >= 8 || ['running', 'rents'].includes(purpose) ? 10 : 20)) continue;
      if (openDecrees(w, q.affair, purpose).length || w.treasury < q.budget && purpose !== 'levy' || w.day < (g.tried[purpose] ?? -YEAR) + (h.aims.includes(purpose) && !need ? 240 : 75)) continue;
      const terms = { purpose, ...cost(w, q) }; if (purpose === 'levy') terms.budget = 0;
      if (proposalIssue(w, p.id, terms)) continue;
      g.tried[purpose] = w.day; propose(w, p.id, terms, ctx); break;
    }
  }
}
/** A site for a building of the wanted kinds, near the forum, that passes the ordinary checks. */
function siteFor(w, person, roles, coins, ctx) {
  const have = Map.groupBy(builtTiles(w), t => t.building.type), count = k => have.get(k)?.length ?? 0, promised = new Set(openContracts(w).map(x => x.tile));
  const forum = w.map.tiles.find(t => t.building?.type === 'forum') ?? w.map.tiles[Math.floor(w.map.tiles.length / 2)], types = Object.keys(ctx.buildings(w)).filter(k => roles.includes(ctx.buildings(w)[k].role) && ctx.buildings(w)[k].placeable && !['road', 'bridge', 'arch', 'ludus', 'necropolis'].includes(k) && count(k) <= w.population / 400 && ctx.buildings(w)[k].cost <= coins).sort((a, b) => ctx.buildings(w)[a].cost - ctx.buildings(w)[b].cost || a.localeCompare(b));
  const near = w.map.tiles.filter(t => t.owner === 'public' && !t.building && !t.road && !promised.has(t.id) && Math.abs(t.x - forum.x) < 14 && Math.abs(t.y - forum.y) < 14).sort((a, b) => Math.hypot(a.x - forum.x, a.y - forum.y) - Math.hypot(b.x - forum.x, b.y - forum.y) || a.id - b.id);
  const kind = types.filter(k => !w.map.tiles.some(t => t.building?.type === k)).concat(types)[0];
  for (const building of [...new Set([kind, ...types])].filter(Boolean).slice(0, 3)) for (const t of near.slice(0, 120)) { const c = { type: 'build', tile: t.id, building }; if (ctx.may(w, person, c).ok) return c; }
  return null;
}
/** Whoever is charged with a decree gets on with it, unless it is you: then it waits, or your delegate sees to it. */
export function execute(w, d, person, ctx) {
  const p = PURPOSES[d.terms.purpose], act = c => { const r = ctx.act(w, person, c); if (r.ok) log(w, person, d.affair, d.terms.purpose); return r.ok; };
  switch (d.terms.purpose) {
    case 'seed': {
      const g = Math.min(left(d).grain, w.grain), hungry = [...w.country].sort((a, b) => a.grain * Math.max(1, sumHouseholds(b)) - b.grain * Math.max(1, sumHouseholds(a)) || a.id - b.id)[0]; if (g < 20 || !hungry) return close(d);
      w.grain -= g; w.stats.grainLedger.aid += g; hungry.grain += g; hungry.debt += Math.ceil(g * 11 / 10); gov(w).seedOwed += Math.ceil(g * 11 / 10); d.terms.used += g; pay(w, d, Math.min(left(d).coins, 40));
      ctx.report('agriculture', 'Seed is lent out', `${g} grain goes to ${hungry.name}, to be returned with a tenth after the harvest.`); return close(d);
    }
    case 'store': { if (w.day % 8 && !ctx.now) return; const q = Math.min(left(d).grain, ctx.now > 1 ? ctx.now : Math.ceil(d.terms.limit / 8), w.grain); if (q > 0) act({ type: 'release', quantity: q }); return; }
    case 'embassy': pay(w, d, Math.min(left(d).coins, 60)); w.settlement.realm.rome.influence = fit(w.settlement.realm.rome.influence + 5, 0, 100); log(w, person, d.affair, 'embassy'); return close(d);
    case 'relief': { const c = w.cohorts[0], q = Math.min(left(d).coins, c.debt, w.treasury); pay(w, d, q); c.debt -= q; w.cohorts[3].wealth += q; return close(d); }
    case 'purchase': { const i = [...w.neighbors.keys()].sort((a, b) => w.neighbors[a].price - w.neighbors[b].price || a - b).find(i => ctx.may(w, person, { type: 'import', neighbor: i, quantity: 200 }).ok); if (i !== undefined) act({ type: 'import', neighbor: i, quantity: 200 }); if (left(d).coins < 100) close(d); return; }
    case 'measures': case 'rents': case 'running': case 'suits': case 'roll': case 'plots': case 'yards': return;                // these work by being in force (revenue.js, country.js)
    case 'levy': { let sum = 0; for (const c of w.cohorts) { const q = Math.floor(c.wealth * (c.id === 3 ? 3 : 2) / 100); c.wealth -= q; sum += q; } w.treasury += sum; w.stats.taxCollected += sum; ctx.report('economy', 'The special levy is collected', `${sum} coins, by property.`, 'significant'); return close(d); }
    case 'strike': pay(w, d, Math.min(left(d).coins, 80)); w.treasury += 220; w.settlement.world.repute = fit(w.settlement.world.repute + 2, 0, 100); return close(d);
    case 'watch': if (w.settlement.realm.garrison < 40) act({ type: 'realm.garrison', size: Math.min(40, w.settlement.realm.garrison + Math.min(40, w.labor)) }); return;
    case 'feast': if (act({ type: 'festival' })) close(d); return;
    case 'treaty': { const r = [...w.settlement.world.relations].sort((a, b) => a.trust - b.trust || a.neighbor - b.neighbor)[0]; pay(w, d, Math.min(left(d).coins, 100)); w.neighbors[r.neighbor].trust = fit(w.neighbors[r.neighbor].trust + 10, 0, 100); w.neighbors[r.neighbor].wealth += Math.min(100, d.spent); return close(d); }
    // The men go when Rome calls for them; until then the decree holds the grain and the paymaster’s money ready.
    case 'contingent': if (w.levyDue > w.day && act({ type: 'levy', accept: true })) { const q = pay(w, d, left(d).coins); w.cohorts[0].wealth += q; gov(w).service = fit(gov(w).service + 6, 0, 100); close(d); } return;
    default: if (p.works && (w.day % 10 === 0 || ctx.now)) { if (w.map.tiles.some(t => t.building && !t.building.private && t.building.progress < 100 && ctx.buildings(w)[t.building.type] && p.works.includes(ctx.buildings(w)[t.building.type].role))) return; if (tendering(w, d)) return; if (hopeless(w, d)) return close(d); const c = siteFor(w, person, p.works, left(d).coins, ctx); if (!c || !(contractable(w, c, d) ? tender(w, person, c, d, ctx).ok : act(c))) { if (left(d).coins < 60 || d.until - w.day < 60) close(d); } }
  }
}
const close = d => { d.closed = true; };
/** Decrees that work by being in force: nobody has to go and do anything. */
export const STANDING = Object.freeze(new Set(['measures', 'rents', 'running', 'suits', 'roll', 'plots', 'yards']));
/** Decrees that wait for you, because you brought them and hold the office that carries them out. */
export const waitsForYou = (w, d) => !d.closed && !STANDING.has(d.terms.purpose) && carrier(w, d) === you(w) && (left(d).coins > 0 || left(d).grain > 0 || d.budget === 0 && !d.terms.limit);
export function pay(w, d, coins) { const q = Math.min(coins, w.treasury); w.treasury -= q; d.spent += q; return q; }
/** The man who carries a decree out: another holder first, for he has nothing better to do; you only when there is nobody else and you have named a delegate. */
export function carrier(w, d) {
  const list = affairs(w)[d.affair].carryOut.filter(id => isOffice(w, id)).flatMap(id => holdersOf(w, id)).map(h => h.holder);
  const yours = d.proposer === you(w) && list.includes(you(w));
  return yours ? you(w) : list.find(x => x !== you(w) && inTown(w, x)) ?? list.find(x => x === you(w)) ?? (affairs(w)[d.affair].carryOut.some(id => !isOffice(w, id)) ? d.proposer : null);
}
/** What people make of you follows from what you do and fail to do; it settles slowly towards the ordinary. */
export function standingMonth(w) {
  for (const p of w.people) {
    if (p.roles.includes('roman')) continue;
    const natural = p.roles.includes('candidate') ? 50 : p.id === you(w) ? 52 : p.household === HOUSE ? 44 : 42; p.standing += Math.sign(natural - p.standing) * (w.day % 60 === 0 ? 1 : 0);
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
  gov(w).counted = w.day; ctx.report('politics', 'The council is enrolled', `${c.name} reads out the list. ${out.length} names are missing, and ${out.length} are new.`, 'significant');
}
export { rights, decreeFor, changeTie, voters };
