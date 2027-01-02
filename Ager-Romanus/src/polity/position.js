// Your position: what you are in this town today, what you may do, who can stop you, and how a person in your place comes
// to more. Everything is read from the record of the town and from the campaign; the page and the tests ask the same
// functions. What you could not know is not here: no rival’s purse, no secret vote, no hidden store.
import { tally } from '../number-words.js';
import { ahead } from '../civil-calendar.js';
import { listed, lower, upper } from '../kernel.js';
import { AFFAIRS, AFFAIR_NAMES, HOUSE, YEAR, actorFor, affairs, bodyDef, dutiesNow, holdersOf, inTown, isOffice, many, nameIn, nameOf, officeDef, officesOf, personOf, phaseOf, placeIn, recordOf, rights, theTitle, titleIn, titleOf, voters, whoDecides, withArticle, you, yourOffices } from './state.js';
import { KINDS, debtsOf, feeling, standingWord, tie } from './people.js';
import { PURPOSES, poorFood, provisioningWatch, purposesOf } from './purposes.js';
import { alreadyPut, journeyDays, proposalIssue, wayToPut } from './decrees.js';
import { eligible, nextPoll, prospects, runners, transitions, waitsForYou, yourCandidate } from './government.js';
import { KNOWN, knownFor } from './renown.js';
import { isYours, openCases, view } from './desk.js';
import { offered } from './alone.js';
import { clause, powers, reasonsFor, rightsIn } from './reasons.js';
import { ageOf as ageInHouse, houseOf } from '../house.js';
import { familyOf } from '../view.js';

const LATELY = 200, list = (xs, or = 'or') => listed(xs, or);
const spanOf = n => n === 1 ? 'a day' : `${tally(n, 'days')}`;
const me = w => personOf(w, you(w)), termsOf = (w, purpose, fund = 'public') => { const p = PURPOSES[purpose]; return { purpose, budget: p.budget, limit: p.grain, days: p.days, fund }; };
const asOrder = (type, { days: _days, ...terms }, more = {}) => ({ type, ...terms, ...more });
/** The order by which you put a purpose, or by which you ask somebody who may, and the words of it. `way` as wayToPut gives it. */
const offer = (w, id, way, terms = termsOf(w, id)) => { const name = lower(PURPOSES[id].name); return way.self ? { command: asOrder('polity.propose', terms), label: `Bring it: ${name}` } : { command: asOrder('polity.ask', terms, { person: way.through.id }), label: `Ask ${way.through.name}: ${name}` }; };
/** A smaller order when the watch is down to half its reserve. Leave two thirds of the chest for other commitments. */
export function watchProvision(w) {
  if (!provisioningWatch(w) || w.grain >= w.population * 2 || w.constitution.gap || poorFood(w) < 85 || alreadyPut(w, 'stock')) return null;
  const terms = termsOf(w, 'stock');
  terms.budget = Math.min(terms.budget, Math.floor(w.treasury / 3));
  const way = wayToPut(w, terms);
  if (terms.budget < 60 || way.issue) return { panel: 'books', label: 'Accounts & stores' };
  return offer(w, 'stock', way, terms);
}
/** Up to three things that the town needs most, each with one button: you bring it, or you ask somebody who may. */
export const suggested = w => Object.entries(PURPOSES).filter(([id, p]) => affairs(w)[p.affair].decide.length && !alreadyPut(w, id) && p.need(w) > 0).map(([id, p]) => ({ id, own: !!rights(w, you(w), p.affair).propose, need: p.need(w) }))
  .sort((a, b) => b.own - a.own || b.need - a.need || a.id.localeCompare(b.id)).flatMap(({ id }) => { const way = wayToPut(w, termsOf(w, id)); return way.issue ? [] : [offer(w, id, way)]; }).slice(0, 3);

/** The kind of place you are in: it chooses the sentences, never the rules. */
export function kindOf(w) {
  const g = w.constitution, held = yourOffices(w), status = recordOf(w).status, lost = g.beaten && w.day - g.beaten.day <= YEAR;
  if (status === 'command-post') return held.length ? 'officer' : 'recalled';
  if (held.some(id => officeDef(w, id).decides)) return 'magistrate';
  if (held.length) return 'servant';
  if (lost) return 'beaten';
  return elective(w).length ? 'notable' : 'subject';
}
/** Offices of today that are filled by a vote here. */
export const elective = w => phaseOf(w).offices.filter(id => ['election', 'meeting'].includes(officeDef(w, id).filledBy));

// ── 1. Who you are ──
const HOW = Object.freeze({ election: 'The voters chose you', meeting: 'The meeting chose you', appointment: 'You were appointed', 'co-option': 'The priests took you among them', hire: 'You were hired', founder: 'You came with the founders' });
const choosers = (w, id) => officeDef(w, id).chosenBy.filter(x => isOffice(w, x) ? phaseOf(w).offices.includes(x) : phaseOf(w).bodies.includes(x)), chosenBy = (w, id) => list(choosers(w, id).map(x => theTitle(w, x)), 'and');
/** Who can take an office from its holder. */
function remover(w, id) {
  const { term } = officeDef(w, id), by = choosers(w, id);
  if (term.kind === 'pleasure') return `${upper(list(by.map(x => theTitle(w, x))))} can recall you on any day.`;
  return term.kind === 'life' ? 'It is for life.' : `Until then nobody can dismiss you${affairs(w).spend.carryOut.includes(id) || affairs(w).spend.decide.includes(id) ? ', but your accounts will be read' : ''}.`;
}
export function who(w) {
  return { name: me(w)?.name ?? '', kind: kindOf(w), offices: yourOffices(w).map(id => { const h = holdersOf(w, id).find(x => x.holder === you(w)); return { id, title: titleOf(w, id), since: h.from, until: h.until, how: `${HOW[officeDef(w, id).filledBy]}${officeDef(w, id).filledBy === 'appointment' ? ` by ${chosenBy(w, id)}` : ''}.`, remover: remover(w, id), fellows: holdersOf(w, id).filter(x => x.holder !== you(w)).map(x => x.holder) }; }), council: !!me(w)?.roles.includes('council'), body: phaseOf(w).bodies.find(b => bodyDef(w, b).kind === 'council' && bodyDef(w, b).filledBy !== 'own-custom') ?? null, past: (me(w)?.past ?? []).filter(id => isOffice(w, id)) };
}

// ── 2. How you stand ──
export function standing(w) {
  const p = me(w), rome = w.settlement.realm.rome, status = recordOf(w).status, near = w.people.filter(x => x.household !== HOUSE && !x.roles.includes('household')).map(x => ({ x, t: tie(x, HOUSE) })).sort((a, b) => b.t - a.t || a.x.id.localeCompare(b.x.id)), owed = debtsOf(w, you(w)), known = knownFor(w);
  const why = (of, n = 3) => reasonsFor(w, of).slice(0, n);
  return [
    { id: 'name', ref: 'bar:name', name: 'Your name', value: p?.standing ?? 0, word: upper(standingWord(p?.standing ?? 40)), good: 'It counts at every vote, and in whether people believe you.', why: why('name') },
    { id: 'known', ref: 'bar:known', name: 'What they call you', value: null, word: known.length ? upper(known.map(k => KNOWN[k].name).join(' and ')) : 'Nothing yet', good: known.length ? known.map(k => KNOWN[k].text).join(' ') : 'People name you after the places where they keep seeing you.', why: [] },
    { id: 'friends', ref: 'bar:tie', name: 'Friends', value: null, word: near.filter(q => q.t >= 15).length ? `${near.filter(q => q.t >= 15).length} are well disposed` : 'Nobody in particular', good: 'They speak for what you bring, and come to the vote with others.', people: near.filter(q => q.t >= 15).slice(0, 4).map(q => ({ id: q.x.id, word: feeling(q.t), why: why(q.x.id, 1) })), why: [] },
    { id: 'enemies', ref: 'bar:tie', name: 'Against you', value: null, word: near.filter(q => q.t <= -15).length ? `${near.filter(q => q.t <= -15).length} are cool, or worse` : 'Nobody you know of', good: 'They speak against you, and remember.', people: near.filter(q => q.t <= -15).slice(-4).reverse().map(q => ({ id: q.x.id, word: feeling(q.t), why: why(q.x.id, 1) })), why: [] },
    { id: 'debts', ref: 'bar:debts', name: 'Good turns', value: null, word: `${owed.filter(o => o.creditor === you(w)).length} owed to you, ${owed.filter(o => o.debtor === you(w)).length} by you`, good: 'One that is owed to you can be called in once. One that you owe and forget is remembered longer.', why: [] },
    status === 'command-post' ? { id: 'service', ref: 'bar:service', name: 'The commander’s trust', value: w.constitution.service, word: w.constitution.service >= 60 ? 'He leaves things to you' : w.constitution.service >= 40 ? 'He is content' : w.constitution.service >= 25 ? 'He has begun to ask others' : 'He is looking for somebody else', good: 'He gave you the post and can take it back. He counts stores, letters and quiet.', why: why('service') }
      : { id: 'rome', ref: 'bar:rome', name: 'Rome', value: rome.influence, word: rome.influence >= 60 ? 'Your town is listened to' : rome.influence >= 35 ? 'They know where your town is' : 'Hardly anybody has heard of your town', good: 'The senate answers the town’s letters by it.', why: why('rome') },
    { id: 'patron', ref: 'bar:patron', name: `${rome.friends[0].name}, your patron`, value: rome.friends[0].favour, word: rome.friends[0].favour >= 60 ? 'He opens your letters first' : rome.friends[0].favour >= 30 ? 'He would bring you before the senate' : 'He answers when he remembers', good: 'Nobody is heard at Rome without somebody who brings him in.', why: why('patron') },
    { id: 'purse', ref: 'bar:purse', name: 'Your purse', value: null, word: `${tally(familyOf(w).wealth.toLocaleString('en'), 'coins')}${familyOf(w).debt ? `, and ${familyOf(w).debt.toLocaleString('en')} owed` : ''}`, good: 'It pays for dinners, gifts and journeys, and for whatever the town will not pay for.', why: [] },
  ];
}

// ── 3 and 4. What you may do, and what you may not ──
const put = (w, purpose, fund = 'public') => ({ purpose, name: PURPOSES[purpose].name, command: asOrder('polity.propose', termsOf(w, purpose, fund)) });
/** Every affair of this town with what is in it for you: `alone`, `yes` (you bring it, others agree), `ask` (somebody else must bring it) or `none`. */
export function mandate(w) {
  const seat = !!me(w)?.roles.includes('council');
  return AFFAIRS.map(affair => {
    const a = affairs(w)[affair], r = rights(w, you(w), affair), purposes = purposesOf(affair), idle = !a.decide.length, base = { affair, name: AFFAIR_NAMES[affair], decides: a.decide, does: a.carryOut, brings: a.propose, may: { carry: r.carry, votes: r.votes || r.decides, block: r.block } };
    if (idle) return { ...base, way: 'none', items: [], routes: [], idle };
    if (r.propose) return { ...base, way: r.alone ? 'alone' : 'yes', items: purposes.map(p => put(w, p)), routes: [] };
    const asked = purposes.map(p => { const way = wayToPut(w, termsOf(w, p)); return way.through ? { purpose: p, name: PURPOSES[p].name, person: way.through.id, command: asOrder('polity.ask', termsOf(w, p), { person: way.through.id }) } : null; }).filter(Boolean);
    return { ...base, way: asked.length ? 'ask' : 'none', items: asked, routes: routes(w, affair, seat, asked) };
  });
}
/** The ways round a door that is shut to you, of which there are never more than four. */
function routes(w, affair, seat, asked) {
  const a = affairs(w)[affair], first = purposesOf(affair).find(p => !alreadyPut(w, p, true)), open = a.propose.filter(id => elective(w).includes(id)), holder = actorFor(w, [...a.carryOut, ...a.decide], you(w)), matter = openCases(w).find(c => c.affair === affair && !isYours(w, c)), out = [];
  if (asked.length) out.push({ text: `Ask ${nameOf(w, asked[0].person)} to bring it. You will owe a good turn.`, command: asked[0].command, label: `Ask ${nameOf(w, asked[0].person)}: ${lower(asked[0].name)}` });
  if (matter) out.push({ text: `“${view(w, matter).title}” is before ${nameIn(w, matter.owner) || 'somebody else'} now. Go and speak, or write.`, command: { type: 'polity.case', case: matter.id, way: 'go', option: '', person: '' }, label: 'Go and speak' });
  else if (holder && inTown(w, holder)) out.push({ text: `When something of this kind comes up, it goes to ${nameOf(w, holder)}. You may go there and speak. ${upper(feeling(tie(personOf(w, holder), HOUSE)))}, as far as you can tell.`, face: holder });
  if (seat && first && PURPOSES[first].budget && !proposalIssue(w, you(w), termsOf(w, first, 'family'))) out.push({ text: 'Offer it at your own family’s cost. Whoever sits among the leading men may do that.', command: put(w, first, 'family').command, label: `Offer from your purse: ${lower(PURPOSES[first].name)}` });
  if (open.length) out.push({ text: `Become ${withArticle(titleIn(w, open[0]))} yourself.`, path: 'office' });
  if (a.decide.some(id => bodyDef(w, id)?.kind === 'outside')) out.push({ text: `Write to ${list(a.decide.filter(id => bodyDef(w, id)?.kind === 'outside').map(id => theTitle(w, id)))}: a letter takes ${spanOf(journeyDays(w, a.decide[0]))} each way, and is read sooner when a friend carries it in.`, path: 'rome' });
  return out.slice(0, 4);
}
/** What anybody in your place may do without asking a soul. */
export function own(w) {
  const mine = openCases(w).filter(c => isYours(w, c)), decrees = w.constitution.decrees.filter(d => waitsForYou(w, d)), far = [...w.country].sort((a, b) => a.lastSeen - b.lastSeen || b.daysFromTown - a.daysFromTown)[0];
  return [
    ...offered(w).map(x => ({ text: `${x.title}. ${x.text}`, choices: x.choices.map(c => ({ command: { type: 'polity.alone', act: x.act, which: c.which }, label: c.label, hint: c.hint })), ref: 'order:polity.alone' })),
    ...mine.slice(0, 3).map(c => ({ text: `“${view(w, c).title}” waits for your answer.`, panel: 'desk', label: 'Answer it', ref: `matter:${c.kind}` })),
    ...decrees.slice(0, 3).map(d => ({ text: `${PURPOSES[d.terms.purpose].name} has been decreed, and is yours to carry out.`, panel: 'desk', label: 'See to it', ref: `decree:${d.terms.purpose}` })),
    { text: 'Your fields, your cellar and your flock.', panel: 'estate', label: 'Your estate', ref: 'order:polity.field' }, { text: 'How the people under your roof live, and who looks after what.', panel: 'familia', label: 'Your household', ref: 'order:polity.household' },
    ...(far ? [{ text: `Ride out to ${placeIn(far.name)} and see it for yourself.`, command: { type: 'polity.inspect', district: far.id }, label: 'Ride out', ref: 'order:polity.inspect' }] : []),
    { text: 'Contracts, shares in cargoes, and what your house does for money.', panel: 'business', label: 'Your business', ref: 'thing:trade' },
    { text: 'Leave town: to Rome, to a neighbour, or to your farms.', panel: 'journeys', label: 'Leave town', ref: 'order:visit.go' },
  ];
}

// ── 5. How to come to more ──
const met = (ok, yes, no) => ({ ok: !!ok, text: ok ? yes : no });
/** The next office you could hold: the first you may stand for, or failing that the first whose conditions you can still meet. */
function nextOffice(w) {
  // Whoever has been chief magistrate does not go back to keeping the money.
  const p = me(w), below = new Set([...(p?.past ?? []), ...officesOf(w, you(w))].filter(id => isOffice(w, id)).flatMap(id => officeDef(w, id).requires)), offices = elective(w).filter(id => officeDef(w, id).playable && !holdersOf(w, id).some(h => h.holder === you(w)) && !below.has(id)); if (!p || !offices.length) return null;
  const poll = id => holdersOf(w, id).map(h => h.until).filter(Boolean).sort((a, b) => a - b)[0] ?? (officeDef(w, id).term.kind === 'every' ? w.constitution.censusDue : null);
  const open = offices.map(id => ({ id, may: eligible(w, p, id), lacks: officeDef(w, id).requires.filter(r => !p.past.includes(r) && !holdersOf(w, r).some(h => h.holder === p.id)), held: p.past.includes(id), day: poll(id) })).filter(o => o.day !== null);
  return open.sort((a, b) => b.may - a.may || a.held - b.held || officeDef(w, b.id).requires.length - officeDef(w, a.id).requires.length || a.lacks.length - b.lacks.length || a.day - b.day)[0] ?? null;
}
const interests = Object.freeze({ landed: 'large landowners', old: 'older families', new: 'new settlers', smallholders: 'smallholders', tenants: 'tenants', labourers: 'day labourers', traders: 'traders', freed: 'freed people', veterans: 'veterans', soldiers: 'soldiers', women: 'matrons', foreigners: 'foreigners', earlier: 'people who were here before' });
/** Those who bring others to a vote, the undecided first, with what they care for. */
function swayers(w) {
  const next = nextPoll(w), p = next && prospects(w, next.office), hinge = new Set(p?.close.map(g => g.speaker).filter(Boolean));
  return w.people.filter(x => x.roles.includes('broker') && x.household !== HOUSE && inTown(w, x.id) && !w.constitution.agreements[x.id]).map(x => ({ x, t: tie(x, HOUSE) + (hinge.has(x.id) ? 60 : 0) })).filter(q => tie(q.x, HOUSE) > -40).sort((a, b) => b.t - a.t || a.x.id.localeCompare(b.x.id)).map(({ x }) => ({ id: x.id, name: x.name, speaksFor: interests[x.interest] ?? 'some', hinge: hinge.has(x.id) }));
}
export function paths(w) {
  const p = me(w), out = [], office = nextOffice(w), brokers = swayers(w), known = knownFor(w), house = houseOf(w), rome = w.settlement.realm.rome, seat = p?.roles.includes('council'), body = who(w).body, owing = debtsOf(w, you(w)).filter(o => o.creditor === you(w)), wealth = familyOf(w).wealth;
  if (office) {
    const title = titleIn(w, office.id), day = office.day, need = officeDef(w, office.id).requires, stands = runners(w, office.id).filter(x => x.household !== HOUSE), look = prospects(w, office.id), ours = yourCandidate(w, office.id);
    out.push({ id: 'office', ref: `office:${office.id}`, title: `Become ${withArticle(title)}`, lines: [
      ...need.map(r => met(!office.lacks.includes(r), `You have been ${withArticle(titleIn(w, r))}.`, `First you must have been ${withArticle(titleIn(w, r))}.`)),
      met(office.may, 'Nothing stands in the way of your name.', need.length && office.lacks.length ? 'Until then your name is not taken.' : 'Your name would not be taken this time.'),
      { ok: null, text: `The vote is ${ahead(day - w.day)}.${stands.length ? ` Others who are spoken of: ${list(stands.slice(0, 4).map(x => x.name), 'and')}.` : ''}` },
      ...(look?.close.length ? [{ ok: null, text: `Undecided: ${list(look.close.slice(0, 3).map(g => `${g.name}${g.speaker ? ` (they listen to ${nameOf(w, g.speaker)})` : ''}`), 'and')}.` }] : [])],
    acts: office.may && ours?.id !== you(w) ? [{ command: { type: 'polity.stand', office: office.id, person: you(w) }, label: 'Put your name down' }] : office.may && brokers[0] ? [{ command: { type: 'polity.canvass', person: brokers[0].id, office: office.id, how: 'greet' }, label: `Greet ${brokers[0].name}` }] : [], panel: 'government' });
  }
  const praise = reasonsFor(w, 'name').filter(r => r.n > 0)[0], blame = reasonsFor(w, 'name').filter(r => r.n < 0)[0];
  out.push({ id: 'name', ref: 'bar:name', title: 'A better name', lines: [met(praise, praise && `It rose when ${clause(praise.why)}.`, 'Nothing you did has been talked about yet.'), ...(blame ? [met(false, '', `It fell when ${clause(blame.why)}.`)] : []), { ok: null, text: 'Go and look before you settle a matter: an answer that only somebody on the spot can give is the one that is told afterwards.' }], acts: [], panel: 'desk' });
  if (brokers.length) out.push({ id: 'people', ref: 'bar:tie', title: 'People who bring others', lines: [...brokers.slice(0, 3).map(b => ({ ok: null, text: `${b.name} speaks for the ${b.speaksFor}.${b.hinge ? ' That group is undecided.' : ''}` })), met(owing.length, `${list([...new Set(owing.map(o => nameOf(w, o.debtor)))].slice(0, 3), 'and')} ${owing.length === 1 ? 'owes' : 'owe'} you a good turn.`, 'Nobody owes you anything. A matter settled in somebody’s favour changes that.')], acts: [], face: brokers[0].id, panel: 'faces' });
  if (body) out.push({ id: 'council', ref: `body:${body}`, title: `A seat ${among(w, body)}`, lines: [met(seat, 'You have one.', 'You have none.'), { ok: null, text: `${upper(COUNCIL[bodyDef(w, body).filledBy] ?? 'It chooses its own members.')} ${seat ? 'Whoever draws up the next list can leave you off it.' : 'Whoever draws up the list looks at friends first, and at offices held.'}` }], acts: [], panel: 'government' });
  const gift = ['water', 'feast', 'streets'].find(id => !proposalIssue(w, you(w), termsOf(w, id, 'family')));
  if (gift) out.push({ id: 'purse', ref: 'bar:purse', title: 'Your own purse', lines: [met(wealth >= PURPOSES[gift].budget, `${PURPOSES[gift].name} would cost about ${tally(PURPOSES[gift].budget, 'coins')}, and the house has ${wealth}.`, `${PURPOSES[gift].name} would cost about ${tally(PURPOSES[gift].budget, 'coins')}. The house has ${wealth}.`), { ok: null, text: 'What a family gives, people walk past every day, with its name on it. A bad harvest after it is paid for by the family too.' }], acts: [{ command: asOrder('polity.propose', termsOf(w, gift, 'family')), label: `Offer it: ${lower(PURPOSES[gift].name)}` }], panel: 'estate' });
  out.push({ id: 'rome', ref: 'bar:rome', title: 'Rome', lines: [met(rome.friends[0].favour >= 30, `${rome.friends[0].name} would bring you before the senate.`, `${rome.friends[0].name} does not know you well enough to bring you in.`), met(w.constitution.decrees.some(d => d.terms.purpose === 'embassy' && !d.closed), 'The town has given you letters.', 'To be heard there you need letters from the town: a decree for envoys.'), { ok: null, text: `The journey takes ${spanOf(w.constitution.romeDays)} each way. A gift goes faster.` }], acts: [{ command: { type: 'realm.rome', act: 'gift', friend: 0 }, label: `A gift for ${rome.friends[0].name}` }], panel: 'realm:rome' });
  if (house) { const wed = house.members.filter(m => !m.wed && ['son', 'daughter', 'brother'].includes(m.tie) && !m.service && ageInHouse(w, m) >= (m.sex === 'f' ? 14 : 17)), sons = house.members.filter(m => m.sex === 'm' && m.id !== house.head && ageInHouse(w, m) >= 17); out.push({ id: 'family', ref: 'path:family', title: 'The family', lines: [met(wed.length, `${list(wed.map(m => m.name), 'and')} could marry. A house joined to yours puts nobody up against you.`, 'Nobody in the house is of an age to marry and still free.'), met(sons.length, `${list(sons.map(m => m.name), 'and')} could go to the army or stand for office.`, 'There is no second grown man to serve or to stand.')], acts: [], panel: 'realm:house' }); }
  out.push({ id: 'presence', ref: 'bar:known', title: 'Being seen', lines: [met(known.length, `People call you ${known.map(k => KNOWN[k].name).join(' and ')}.`, 'People have no word for you yet.'), { ok: null, text: 'The fields make a farmer of you, the wall a soldier, lawsuits an advocate, building sites a builder and the quay a man of business. Each is liked by different people.' }], acts: own(w).filter(x => x.command?.type === 'polity.inspect').map(({ command, label }) => ({ command, label })), panel: 'country' });
  if (phaseOf(w).offices.includes('priest') && !yourOffices(w).includes('priest')) { const free = officeDef(w, 'priest').seats - holdersOf(w, 'priest').length; out.push({ id: 'priest', ref: 'office:priest', title: 'A priesthood', lines: [met(free > 0, 'There is an empty place.', `It is held by ${list(holdersOf(w, 'priest').map(h => nameOf(w, h.holder)), 'and')}, for life.`), { ok: null, text: `${upper(chosenBy(w, 'priest') || 'the priests')} choose${choosers(w, 'priest').length === 1 && !many(theTitle(w, choosers(w, 'priest')[0])) ? 's' : ''}. A good name counts, and knowing the words.` }], acts: [], panel: 'realm:gods' }); }
  if (recordOf(w).status === 'command-post') out.push({ id: 'service', ref: 'bar:service', title: 'Service under a commander', lines: [met(w.grain >= 900, `There are ${w.grain.toLocaleString('en')} measures in the stores. He wants 900 at the end of the year.`, `There are ${w.grain} measures in the stores. He wants at least 900 at the end of the year.`), met(w.constitution.service >= 40, 'He is content with you.', 'He has begun to ask others about you.'), { ok: null, text: 'He values full stores, a true letter before the ships stop sailing, and quiet at the gate of Kese. Excuses, and men killed for nothing, lose his trust.' }], acts: [], panel: 'books' });
  return out;
}
/** In the council, or among the leading colonists. */
export const among = (w, body) => { const name = theTitle(w, body); return `${many(name) ? 'among' : 'in'} ${name}`; };
const COUNCIL = Object.freeze({ censors: 'the censors draw up the list every fifth year.', magistrates: 'the magistrates call men to it.', 'own-custom': 'it follows its own custom.' });

/** The three things most worth doing now, for a person in exactly your place. Each names its reason. */
export function steps(w) {
  const g = w.constitution, kind = kindOf(w), out = [], add = (weight, id, text, more) => out.push({ weight, id, text, ...more }), mine = openCases(w).filter(c => isYours(w, c)).sort((a, b) => a.due - b.due), brokers = swayers(w), poll = nextPoll(w), office = nextOffice(w), hungry = poorFood(w) < 70, gap = g.gap, first = mine[0], friend = w.settlement.realm.rome.friends[0];
  if (first && first.due - w.day <= 6) add(95, 'due', `Answer “${view(w, first).title}”. After ${first.due - w.day <= 1 ? 'tomorrow' : `${tally(first.due - w.day, 'days')}`} it is settled without you.`, { panel: 'desk', label: 'Answer it' });
  if (g.auditDue !== null && g.auditDue - w.day <= 45) add(92, 'audit', `Your accounts are read ${ahead(g.auditDue - w.day)}. Look at them before others do.`, { panel: 'books', label: 'Accounts & stores' });
  const debt = debtsOf(w, you(w)).filter(o => o.debtor === you(w) && o.due !== null && o.due - w.day <= 60).sort((a, b) => a.due - b.due)[0];
  const left = debt && Math.max(0, debt.due - w.day); if (debt) add(84, 'debt', `Keep your word to ${nameOf(w, debt.creditor)}: ${KINDS[debt.kind] ?? debt.kind}. There ${left === 1 ? 'is' : 'are'} ${tally(left, 'days')} left.`, { face: debt.creditor, label: nameOf(w, debt.creditor) });
  if (gap || hungry) { const way = ['store', 'purchase', 'stock'].map(id => ({ id, way: wayToPut(w, termsOf(w, id)) })).find(x => !x.way.issue); add(gap && gap.day - w.day > 120 ? 66 : 88, 'bread', gap ? `Your steward reckons that bread runs short in about ${tally(Math.max(1, gap.day - w.day), 'days')}. Whoever brings the answer is remembered for it.` : 'People are hungry now. Whoever brings the answer is remembered for it.', way ? offer(w, way.id, way.way) : { panel: 'books', label: 'Accounts & stores' }); }
  const reserve = watchProvision(w);
  if (reserve) add(85, 'stores', 'The watch eats from the public granary. Buy grain while it is cheap or the men may go home.', reserve);
  if (kind === 'beaten') {
    const by = g.beaten.by.map(id => personOf(w, id)).filter(Boolean)[0], last = g.polls.findLast(r => r.office === g.beaten.office), against = last?.names.filter(x => x.for === you(w) && x.side < 0 || x.for !== you(w) && x.side > 0).map(x => personOf(w, x.person)).find(x => x && inTown(w, x.id));
    add(90, 'mend', against ? `${against.name} brought men to the other side. Go and find out what it would have taken.` : 'Go round among those who did not come. They will tell you why, if you do not ask it as a question.', { face: against?.id ?? brokers[0]?.id, label: against?.name ?? brokers[0]?.name ?? 'Faces', panel: 'faces' });
    if (by) add(70, 'watch', `${by.name} has your place now. His first three decisions are what he will be measured by, and you can see them.`, { panel: 'government', label: 'Who decides' });
  }
  if (office?.may && poll && office.day - w.day <= YEAR) add(kind === 'beaten' ? 78 : office.day - w.day <= 90 ? 86 : kind === 'magistrate' ? 48 : 72, 'vote', brokers[0] ? `The vote for ${titleIn(w, office.id)} is ${ahead(office.day - w.day)}. ${brokers[0].hinge ? `The ${brokers[0].speaksFor} are undecided, and listen to` : `The ${brokers[0].speaksFor} listen to`} ${brokers[0].name}. Start there.` : `The vote for ${titleIn(w, office.id)} is ${ahead(office.day - w.day)}.`, brokers[0] ? { command: { type: 'polity.canvass', person: brokers[0].id, office: office.id, how: 'greet' }, label: `Greet ${brokers[0].name}` } : { panel: 'government', label: 'Votes' });
  const wants = Object.keys(PURPOSES).filter(id => PURPOSES[id].budget && !['running', 'rents', 'measures', 'contingent', 'store', 'purchase', 'stock'].includes(id) && !alreadyPut(w, id)).map(id => ({ id, n: PURPOSES[id].need(w), way: wayToPut(w, termsOf(w, id)) })).filter(x => !x.way.issue && x.n >= 8).sort((a, b) => (kind === 'magistrate') * (!!b.way.self - !!a.way.self) || b.n - a.n || a.id.localeCompare(b.id))[0];
  if (kind === 'magistrate') { const mine = mandate(w).filter(m => m.items.length && m.way !== 'ask').map(m => lower(m.name)); add(70, 'year', `Your year is short. ${mine.length > 5 ? 'Almost everything here may be brought forward by you.' : `Yours to bring forward: ${mine.join('; ')}.`} Choose the one thing it is to be remembered for.`, { panel: 'government', label: 'What can be decreed' }); }
  if (kind === 'notable') add(65, 'seen', `Let people see you. ${upper(knownFor(w).length ? `They call you ${knownFor(w).map(k => KNOWN[k].name).join(' and ')}, and forget it within a few years.` : 'They have no word for you yet, and the vote goes to names.')}`, { panel: 'country', label: 'The country' });
  if (wants) add(kind === 'magistrate' || kind === 'officer' ? 74 : 60, 'need', wants.way.self ? `The town needs it, and you may bring it: ${lower(PURPOSES[wants.id].name)}.` : `The town needs it, and ${wants.way.through.name} can bring it: ${lower(PURPOSES[wants.id].name)}. You would owe a good turn, and have your part in it.`, offer(w, wants.id, wants.way));
  if (kind === 'officer') add(w.grain < 900 ? 82 : 50, 'stores', w.grain < 900 ? `Fill the stores. There are ${w.grain} measures, and the commander wants 900 at the end of the year.` : 'The stores are full enough for the commander. Write it to him before anybody else does.', { panel: 'books', label: 'Accounts & stores' });
  if (kind === 'recalled') add(80, 'patron', 'You have no post. A letter from a friend at Rome is how one comes to another.', { command: { type: 'realm.rome', act: 'gift', friend: 0 }, label: `A gift for ${friend.name}` });
  if (['notable', 'subject', 'servant'].includes(kind)) { const holder = openCases(w).filter(c => !isYours(w, c) && c.affair !== 'house').sort((a, b) => a.due - b.due)[0]; if (holder) add(68, 'speak', `“${view(w, holder).title}” is before ${nameIn(w, holder.owner) || 'others'}. Go and speak. People see who comes when nobody has sent for him.`, { command: { type: 'polity.case', case: holder.id, way: 'go', option: '', person: '' }, label: 'Go and speak' }); }
  if (kind === 'subject') add(64, 'rome', 'Whatever is decided here is decided by men from Rome. A friend there is worth an office here.', { command: { type: 'realm.rome', act: 'gift', friend: 0 }, label: `A gift for ${friend.name}` });
  if (first && first.due - w.day > 6) add(58, 'matter', `“${view(w, first).title}” is waiting. Look at it yourself before you answer.`, { command: { type: 'polity.case', case: first.id, way: 'go', option: '', person: '' }, label: 'Go and see' });
  for (const x of own(w)) if (x.command) add(45, 'ride', `${x.text} You are told that all is well, and it is kindly meant.`, { command: x.command, label: x.label });
  if (brokers[0]) add(40, 'friend', `Get to know ${brokers[0].name}, who speaks for the ${brokers[0].speaksFor}.`, { face: brokers[0].id, label: brokers[0].name });
  add(20, 'estate', 'Look after your farm. A house without money has no friends either.', { panel: 'estate', label: 'Your estate' });
  return out.sort((a, b) => b.weight - a.weight).slice(0, 3);
}

// ── 6. What can cost you ──
export function dangers(w) {
  const g = w.constitution, p = familyOf(w), realm = w.settlement.realm, lines = [], add = (ref, text, day = null, panel = null) => lines.push({ ref, text, day, panel });
  if (g.auditDue !== null) add('matter:audit', 'Your accounts are read.', g.auditDue, 'books');
  for (const c of openCases(w)) if (c.kind === 'charge') add('matter:charge', 'A charge against you is heard.', c.due, 'desk');
  for (const o of debtsOf(w, you(w))) if (o.debtor === you(w) && o.due !== null) add('bar:debts', `You have promised ${nameOf(w, o.creditor)}: ${KINDS[o.kind] ?? o.kind}.`, o.due, 'faces');
  if (g.unrest.promised) add('defeat:rising', 'You have promised the angry people an answer.', g.unrest.promised, 'day');
  if (realm.vow) add('decree:vow', 'A vow has to be paid.', realm.vow.due, 'realm:gods');
  if (g.sacred) add('decree:vow', `The temple is owed ${tally(g.sacred.coins, 'coins')}.`, g.sacred.due, 'day');
  if (p.debt) add('defeat:bankrupt', `The family owes ${tally(p.debt, 'coins')}${p.debt > p.wealth ? ', more than it has' : ''}.`, null, 'estate');
  if (recordOf(w).status === 'command-post' && yourOffices(w).length) add('bar:service', 'The commander can recall you. He looks at the stores and the letters at the new year.', w.day + YEAR - w.day % YEAR, 'books');
  for (const d of dutiesNow(w)) add('bar:rome', `${d.name}, to ${nameIn(w, d.owedTo)}. It is looked at every year.`, w.day + YEAR - w.day % YEAR, null);
  const marks = [...new Set(w.fate.warnings.filter(x => w.day - x.day < YEAR * 2).map(x => x.kind))]; for (const k of marks) add(`defeat:${k}`, `It has been noticed: “${w.fate.warnings.findLast(x => x.kind === k).text}”.`, null, null);
  return lines.sort((a, b) => (a.day ?? 1e9) - (b.day ?? 1e9)).slice(0, 10);
}
// ── 7. If you fall ──
const KEEP = Object.freeze({
  magistrate: ['When your year ends, or a vote is lost, you keep your land, your friends and your seat among the leading men. You lose the right to bring things forward yourself, and what you brought is carried out by others.', 'People come back. Whoever has held an office has it behind him for the next one, and a lost vote is an ordinary thing: go round to those who stayed away, and stand again.'],
  officer: ['A recall takes the post and nothing else. Your land, your people and your name go home with you.', 'The next commander brings his own friends, and he needs somebody who knows where things are. A patron at Rome who writes for you is worth more than an explanation.'],
  recalled: ['You have lost the post. You have not lost your land, your people or your friends.', 'A patron at Rome, a good word from Kese, and a commander who needs somebody who knows where things are: that is how one comes back.'],
  servant: ['You can lose the place, and keep your land and your friends.', 'It was never the place that people came to you for.'],
  beaten: ['You lost the vote. You have kept your land, your friends and your seat among the leading men.', 'Those who win are measured by what they promised. In a year there is another vote, and by then people have something to compare.'],
  notable: ['You hold no office, so nobody can take one from you. What you can lose is your name and your money.', 'Names recover when somebody is seen to do something nobody had asked him to do. Money takes harvests.'],
  subject: ['You hold no office, and here nobody votes for one. What you can lose is your name, your money, and your friend at Rome.', 'The men from Rome change every year. You stay, and that is worth something: by the second year you are the one who knows.'],
});
export const falling = w => KEEP[kindOf(w)];

// ── 8. How the town is governed ──
/** What will change the government, as far as anybody here can tell. What only later writers know is not told. */
export function town(w) {
  const phase = phaseOf(w), rec = recordOf(w);
  return {
    phase: phase.name, summary: rec.summary, status: rec.status,
    offices: phase.offices.map(id => ({ id, by: officeDef(w, id).chosenBy.filter(x => isOffice(w, x) ? phase.offices.includes(x) : phase.bodies.includes(x)), how: officeDef(w, id).filledBy, holders: holdersOf(w, id).map(h => h.holder), evidence: officeDef(w, id).evidence })),
    bodies: phase.bodies.map(id => ({ id, evidence: bodyDef(w, id).evidence })), voters: voters(w), ahead: transitions(w),
  };
}

// ── When it changes ──
const DOES = Object.freeze({ propose: 'bring', carry: 'carry out', decides: 'decide', votes: 'vote on', block: 'forbid' });
/** What the last change of your office, or of the government, gave you and took from you; null when it is long past. */
export function changed(w) {
  const t = w.constitution.turned; if (!t || w.day - t.day > LATELY) return null;
  const now = powers(w), moved = (a, b) => AFFAIRS.flatMap(x => { const more = rightsIn(a[x] & ~b[x]); return more.length ? [{ affair: x, text: `${upper(list(more.map(k => DOES[k]), 'and'))}: ${lower(AFFAIR_NAMES[x])}` }] : []; }), before = t.from.offices, after = officesOf(w, you(w)), title = id => isOffice(w, id) ? titleOf(w, id) : upper(id.replaceAll('-', ' '));
  return { day: t.day, gained: after.filter(o => !before.includes(o)).map(title), lost: before.filter(o => !after.includes(o)).map(title), phase: t.from.phase === w.constitution.phase ? null : phaseOf(w).name, head: t.from.you !== you(w), can: moved(now, t.from.powers), cannot: moved(t.from.powers, now), first: steps(w)[0] };
}
export { whoDecides };
