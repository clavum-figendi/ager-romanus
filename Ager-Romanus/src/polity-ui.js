import { translate } from './localization.js';
// The screens of a governed town: the day, the desk, the people, the books, and who decides what. They read the
// campaign and hand back orders; nothing here changes it, and no rule is repeated here: a button is grey because the
// same check that would refuse the order has refused it, and it says why.
import { invitation } from './seal-ui.js';
import { tally } from './number-words.js';
import { counted, listed, lower, upper } from './kernel.js';
import { escapeHTML as e, number as n } from './view.js';
import { date, dotKey, days, fold, foldRest, inDays, line, mark, none, order, owner, person, section, why as ask } from './polity-ui-kit.js';
import { estatePanel, fieldLine } from './estate-ui.js';
import { changedBlock, positionPanel } from './position-ui.js';
import { ico } from './icons.js';
import { civil, civilYear, yearLabel } from './civil-calendar.js';
import { monthlyUpkeep } from './civic-costs.js';
import { accountsToDate, chart } from './panels.js';
import { ROME } from './visit.js';
import { placeId } from './places.js';
import { monthOf, harbourOf, WEATHER_RISK } from './seaways.js';
import { source, supply } from './polity/dealers.js';
import { getContent } from './content.js';
import { whereabouts } from './view.js';
import { AFFAIRS, AFFAIR_NAMES, HOUSE, affairIn, affairs, assembled, bodyDef, councilId, dutiesNow, holdersOf, inCouncil, inTown, isOffice, nameIn, nameOf, officeDef, officesOf, personOf, phaseOf, placeIn, recordOf, rights, table, theTitle, titleIn, titleOf, voters, yearNow, you, yourOffices } from './polity/state.js';
import { INTERESTS, KINDS, ageOf, debtsOf, feeling, hasYourWord, standingWord, tie } from './polity/people.js';
import { PURPOSES, worksOf } from './polity/purposes.js';
import { alreadyPut, forecast, left, opinion, wayToPut } from './polity/decrees.js';
import { PROFESSED, eligible, yourCandidate, mateOf, nextPoll, outlook, prospects, units, waitsForYou, why } from './polity/government.js';
import { plans } from './plans-ui.js';
import { atHome, worthGoing, PARTS, REPORTS, SCOPES, agents, isYours, mayspeak, openCases, partsWord, sentence, view } from './polity/desk.js';
import { KINDS as FARMS, reaping, reportOn, visitParts, wanted } from './polity/country.js';
import { untilHarvest } from './polity/fields.js';
import { openContracts, thing } from './polity/contracts.js';
import { STAGES, causeWord } from './polity/unrest.js';
import { SHELTER } from './polity/billets.js';
import { atSea, consignments, word } from './polity/merchants.js';
import { annals, feasts, posts } from './polity/registers.js';
import { income } from './polity/revenue.js';
import { overseer, regardWord, talk, yieldOf } from './polity/regard.js';
import { MOOD, TERMS, countOpen, jobOf, rodHolder, taxOf, valueOf } from './polity/familia.js';
import { FAMINE, FATES, mayGoOn } from './polity/fates.js';
import { deedsIn, knownFor, leaving, likelyNext, monthlyLines, purse } from './polity/index.js';
import { KNOWN } from './polity/renown.js';
import { breadAnswers, reckoning } from './polity/bread.js';
import { reasonsFor } from './polity/reasons.js';
import { fromFarms } from './polity/muster.js';
import { raidPanel } from './raid-ui.js';
import { businessPanel } from './business-ui.js';
import { outside, pleads, roman } from './polity/petitions.js';
import { getBuildings } from './content.js';
import { faceHTML } from './face-picture.js';
import { boldIssue } from './polity/boldness.js';
import { boardButton } from './board-ui.js';
import { WELCOME } from './board-games.js';
import { answerHTML, settledByOthers } from './answer-ui.js';

const TITLES = Object.freeze({ day: ['clepsydra', 'The day', 'Where you are, who is waiting, what fits before dark'], position: ['laurel', 'Your position', 'What you are here, what you can do, and how to come to more'], desk: ['petition', 'The desk', 'Matters that need you, and those that belong to others'], government: ['council', 'Who decides', 'Offices, votes and proposals'], faces: ['people', 'Faces', 'Whom you know, what they want and who owes whom'], familia: ['domus', 'Your household', 'The people who live under your roof'], estate: ['estate', 'Your estate', 'Fields, cellar, flock, shops and what is pledged on them'], books: ['coin', 'The books', 'Money, stores and claims on them'], country: ['estate', 'The country', 'Farms, market days and the bailiff’s word'], business: ['amphora', 'Your business', 'Contracts, and what else your house does for money'], raid: ['shield', 'The alarm', 'Who is coming, who decides, and what you can do'], posts: ['shield', 'Posts and watches', 'Who stands where, and until when'], feasts: ['festival', 'Feasts of the year', 'Which are kept, who pays and who presides'], annals: ['chronicle', 'The annals', 'What has happened, by date'] });
export const POLITY_PANELS = Object.freeze(Object.keys(TITLES));
export const polityTitle = key => TITLES[key];
// ── The day ──
const NAMED = Object.freeze({ 'polity.elapsed': 'Passed', 'polity.custom': 'A custom', 'polity.revoke': 'An order withdrawn', 'battle.pursue': 'The pursuit', 'realm.dedicate': 'A dedication', 'polity.inquest': 'The short measure', 'polity.hearing': 'A private hearing', 'polity.seal': 'At the market', 'civic.speech': 'A speech', 'games.open': 'The games', 'board.open': 'A game with a friend', 'battle.fight': 'The wall', 'polity.propose': 'You bring a proposal', 'polity.ask': 'A favour asked', 'polity.persuade': 'A word before the vote', 'polity.canvass': 'A round among the voters', 'polity.inspect': 'A district', 'polity.case': 'A matter', 'polity.mandate': 'Instructions', 'polity.block': 'A veto', build: 'A contractor', decide: 'A hearing', field: 'Your fields', furrow: 'Your fields', 'society.resolveDispute': 'A lawsuit', 'caller.deal': 'A dealer', 'envoy.receive': 'Envoys', 'civic.answer': 'A hearing', 'civic.case': 'A hearing' });
const daysAhead = (w, day) => { const mine = w.agenda.filter(a => a.person === you(w) && a.day === day); return PARTS.map((name, i) => { const a = mine.find(x => x.part <= i && i < x.part + x.parts); return `<li class="${a ? 'taken' : 'free'}"><span>${name}</span><b>${a ? e(a.caseId ? w.desk.cases.find(c => c.id === a.caseId) ? view(w, w.desk.cases.find(c => c.id === a.caseId))?.title ?? NAMED[a.act] : NAMED[a.act] ?? 'Business' : NAMED[a.act] ?? 'Business') : 'Free'}</b></li>`; }).join(''); };
const goingTakes = c => atHome(c) ? 'One part of the day: the caller is at your door' : 'Two parts of the day';
export const steward = w => w.people.find(p => p.roles.includes('steward')) ?? null;
/** What your steward says first in the morning: the one thing that will bite soonest. */
export function morning(w) {
  const g = w.constitution, yours = openCases(w).filter(c => isYours(w, c)).sort((a, b) => a.due - b.due), h = hunger(w), chest = lowest(w);
  if (g.famine >= 4) return FAMINE[g.famine];
  if (yours[0]?.due - w.day <= 3) return `“${view(w, yours[0]).title}” cannot wait. After that it is settled without you.`;
  if (g.unrest.stage >= 2) return `${STAGES[g.unrest.stage]}, about ${causeWord(g.unrest)}. It will not go away by itself.`;
  if (h.short) return h.text;
  if (chest.low < 0) return `At this rate the chest is empty ${inDays(w, chest.day)}.`;
  const poll = nextPoll(w); if (poll && poll.day - w.day < 40) return `They vote for ${titleIn(w, poll.office)} ${inDays(w, poll.day)}. You have not been round to everybody.`;
  if (!yourOffices(w).length) return 'Nobody is waiting for you as a magistrate. Your farms, your friends and the council are still yours.';
  if (yours[0]) return `There is time, but “${view(w, yours[0]).title}” is waiting.`;
  return 'Nothing presses. It would be a good day to look at something nobody has asked you to look at.';
}
/** The lowest the chest will stand before the harvest, on present income and upkeep. */
export function lowest(w) { const month = income(w).reduce((t, x) => t + x.coins, 0) - upkeep(w), until = untilHarvest(w), months = Math.floor(until / 30); return { low: Math.min(w.treasury, w.treasury + month * months), day: month < 0 ? w.day + Math.floor(w.treasury / -month) * 30 : w.day, month }; }
const upkeep = monthlyUpkeep;
/** What hangs over the town: anger, an army under its roofs, an audience to come. */
function troubles(w) {
  const { unrest: u, billet: b, audience: a } = w.constitution, lines = [u.stage && `<strong>${STAGES[u.stage]}.</strong> It is about ${causeWord(u)}.${personOf(w, u.spokesman) ? ` ${person(w, u.spokesman)} speaks for them.` : ''}${u.promised ? ` You have promised an answer by ${date(w, u.promised)}.` : ''}`, b && `<strong>${tally(n(b.men), 'soldiers')}</strong> are quartered ${SHELTER[b.where].name}. They hold ${n(b.fodder)} measures of fodder and have written ${tally(n(b.receipts), 'coins')} of receipts.${b.sick ? ' There is coughing.' : ''}`, a?.state === 'waiting' && `<strong>The senate.</strong> ${e(a.sponsor)} has put your name forward. They may hear you ${inDays(w, a.meets)}.`].filter(Boolean);
  const c = w.governance?.comitia, link = '<button type="button" class="pl-link" data-panel="society" data-goto-ledger="service">See to it</button>';
  if (c?.status === 'announced') lines.push(`<strong>The consuls are to be elected at Rome.</strong> Voters leave ${inDays(w, c.depart)}.${c.funded ? ' The journey of the poorer ones is paid.' : ` The poorer ones will stay at home unless somebody pays. ${link}`}`);
  if (c?.status === 'away') lines.push(`<strong>${n(c.count)} voters</strong> are away at Rome, home by ${date(w, c.returns)}.`);
  const g = w.constitution, m = g.muster;
  if (w.activeLevy) lines.push(`<strong>${tally(n(w.activeLevy), 'men')}</strong> are serving with the army${m ? `, ${n(m.away.reduce((a, b) => a + b, 0))} of them from the farms. Among them ${m.named.filter(s => s.state === 'serving').slice(0, 4).map(s => e(s.name)).join(', ')}${m.lost ? `. Dead: ${m.named.filter(s => s.state === 'dead').map(s => e(s.name)).join(', ')}` : ''}` : ''}. ${link.replace('See to it', 'The roll')}`);
  if (g.vowed && w.settlement.realm.vow) lines.push(`<strong>A vow is owed.</strong> ${e(g.vowed.name)} spoke the words on ${date(w, g.vowed.day)}, before ${e(g.vowed.witness)}: games and a gift, by ${date(w, w.settlement.realm.vow.due)}.`);
  if (g.sacred) lines.push(`<strong>The temple is owed</strong> ${tally(n(g.sacred.coins), 'coins')} by ${date(w, g.sacred.due)}.`);
  return lines.length ? section('Over the town', `<ul class="pl-list">${lines.map(x => `<li>${x}</li>`).join('')}</ul>`) : '';
}
function dayPanel(w) {
  const me = you(w), here = inTown(w, me), v = w.peers.visit, mine = openCases(w).filter(c => isYours(w, c)).sort((a, b) => a.due - b.due), others = openCases(w).filter(c => mayspeak(w, c)).sort((a, b) => a.due - b.due), far = [...w.country].sort((a, b) => a.lastSeen - b.lastSeen || b.daysFromTown - a.daysFromTown)[0], s = steward(w), letter = monthlyLines(w), ahead = w.agenda.filter(a => a.person === me && a.day > w.day).sort((a, b) => a.day - b.day);
  const held = yourOffices(w).map(o => titleOf(w, o)), known = knownFor(w);
  return `<div class="pl pl-day"><p class="pl-lead"><strong>${e(personOf(w, me)?.name ?? '')}</strong>, ${held.length ? e(held.map(lower).join(' and ')) : 'without office'}, ${standingWord(personOf(w, me)?.standing ?? 40)}${ask('bar:name', 'your name')}. <button type="button" class="pl-link" data-panel="position">Your position</button>. ${known.length ? `People call you ${known.map(k => KNOWN[k].name).join(' and ')}. ` : ''}${here ? 'You are in town.' : v?.home === null ? `You are away: ${w.day < v.arrive ? `there ${inDays(w, v.arrive)}` : 'you have arrived'}.` : `You are on the way home, there ${inDays(w, v?.home ?? w.day)}.`}</p>
    <ol class="pl-parts" aria-label="The parts of today">${daysAhead(w, w.day)}</ol>
    <div class="pl-dispatch"><div class="pl-morning">${s ? `<p><strong>${e(s.name)}, your steward.</strong> ${e(morning(w))}</p>` : `<p>${e(morning(w))}</p>`}
      ${mine[0] ? `<p><strong>At the door.</strong> <button type="button" class="pl-link" data-action="coram" data-case="${e(mine[0].id)}">${e(view(w, mine[0]).title)}</button>${mine.length > 1 ? `, and ${mine.length - 1} more.` : /[?!.]$/.test(view(w, mine[0]).title) ? '' : '.'}</p>` : ''}
      ${letter[0] ? `<p><strong>A letter.</strong> ${e(letter[0])} <button type="button" class="pl-link" data-panel="position">Your position</button></p>` : ''}</div>${invitation(w)}</div>
    ${here ? section('Where do you go?', `<div class="pl-choices">
      ${mine[0] ? order(w, { type: 'polity.case', case: mine[0].id, way: 'go', option: '', person: '' }, `See for yourself: “${e(view(w, mine[0]).title)}”`, { hint: goingTakes(mine[0]) }) : ''}
      ${others[0] ? order(w, { type: 'polity.case', case: others[0].id, way: 'go', option: '', person: '' }, `Look in on ${isOffice(w, others[0].owner) || !personOf(w, others[0].owner) ? assembled(w) : e(nameOf(w, others[0].owner))}: “${e(view(w, others[0]).title)}”`, { hint: 'Two parts of the day' }) : ''}
      ${order(w, { type: 'polity.inspect', district: far.id }, `${reaping(w) ? 'Go to the harvest at' : 'Ride out to'} ${e(placeIn(far.name))}`, { hint: `${upper(partsWord(visitParts(w, far)))}${reaping(w) ? '. More of the crop comes in where you stand by' : ''}` })}
      <span class="pl-do"><button type="button" class="secondary" data-panel="journeys">Leave town</button><small>First see what falls due meanwhile</small></span></div>`) : ''}
    <p class="pl-row"><button type="button" class="cta" data-action="quiet-days">${ico('play', 20)}Let the days pass</button><small>Time stops when something reaches you.</small></p>
    ${troubles(w)}
    ${ahead.length ? section('Promised already', `<ul class="pl-list">${ahead.slice(0, 5).map(a => `<li>${date(w, a.day)}: ${e(NAMED[a.act] ?? 'Business')}</li>`).join('')}</ul>`) : ''}
    ${dutiesNow(w).length ? section('What the town owes', `<ul class="pl-list">${dutiesNow(w).map(d => `<li><strong>${e(d.name)}</strong>, to ${e(nameIn(w, d.owedTo))}. ${e(d.terms)} ${mark(d.evidence, w)}</li>`).join('')}</ul>`) : ''}</div>`;
}

// ── The desk ──
/** The five questions about any public affair: who begins it, who must agree, who pays, who can stop it, and who answers for it afterwards. */
function fiveQuestions(w, affair, { payer = 'the chest, within the decree', answers = null } = {}) {
  const a = affairs(w)[affair], list = ids => ids.length ? ids.map(id => titleOf(w, id).replace(/^The /, 'the ')).join(' or ') : 'nobody', same = a.propose.join() === a.decide.join() && a.decide.join() === a.carryOut.join();
  return `<dl class="pl-five">${(same ? [['Begins, decides and answers for it', list(a.decide)], ['Pays', payer], ['Can stop it', list(a.block)]] : [['Begins it', list(a.propose)], ['Must agree', table(w, affair).map(id => titleOf(w, id).replace(/^The /, 'the ')).join(', then ') || 'nobody'], ['Pays', payer], ['Can stop it', list(a.block)], ['Answers for it', answers ?? list(a.carryOut)]]).map(([q, x]) => `<div><dt>${q}</dt><dd>${e(x)}</dd></div>`).join('')}</dl>`;
}
const price = o => [o.coins > 0 && `${tally(o.coins, 'coins')}`, o.coins < 0 && `brings ${tally(-o.coins, 'coins')}`, o.grain > 0 && `${o.grain} grain`, o.family > 0 && `${o.family} from your family`].filter(Boolean).join(', ');
function optionRow(w, c, o, way, person_ = '') { return order(w, { type: 'polity.case', case: c.id, way, option: o.id, person: person_ }, `${e(o.label)}${o.present ? ' <i class="only-here">if you go there</i>' : ''}`, { kind: way === 'decide' ? 'cta plain' : 'secondary', hint: e([o.text, o.label.includes('·') ? '' : price(o)].filter(Boolean).join(' ')) }); }
/** `plain` leaves out what the page has said already. */
function card(w, c, state, plain = false) {
  const v = view(w, c); if (!v) return ''; const mine = isYours(w, c), sendable = agents(w).slice(0, 8);
  return `<article class="pl-card ${v.grave ? 'grave' : ''}" id="${c.id}"><header><h4>${e(v.title)} ${ask(`matter:${c.kind}`, 'this matter')}</h4><p>${e(v.place ?? c.place)} · ${mine ? 'settled without you' : 'settled'} <b>${inDays(w, c.due)}</b></p></header>
    ${c.data.changed ? `<p class="pl-changed">${e(c.data.changed)}</p>` : ''}${plain ? '' : `<p>${e(v.text)}</p>`}<p class="pl-fall"><strong>If you do nothing:</strong> ${e(v.fallback)}</p>${mine ? '' : `<p class="pl-owner">It is for ${owner(w, c.owner)}.${c.word ? ` You have asked for: ${e(v.options.find(o => o.id === c.word.option)?.label ?? '')}.` : ''}</p>`}
    <div class="pl-choices">${v.options.map(o => optionRow(w, c, o, mine ? 'decide' : 'write')).join('')}</div>
    <div class="pl-ways"><span class="pl-do in-person"><button type="button" class="cta plain" data-action="coram" data-case="${e(c.id)}">${ico('petition', 20)} Hear it in person</button></span>${worthGoing(w, c) ? order(w, { type: 'polity.case', case: c.id, way: 'go', option: '', person: '' }, atHome(c) ? 'Have a word' : 'Go and see', { hint: goingTakes(c) }) : c.seen ? '' : '<p class="fine-print">There is nothing to see that you have not been told.</p>'}
      ${sendable.length ? `<details class="pl-send"><summary>Send somebody</summary><form class="pl-form" data-order-form="polity.case" data-case="${c.id}" data-way="send"><label>Your messenger <select name="person">${sendable.map(p => `<option value="${e(p.id)}">${e(p.name)}</option>`).join('')}</select></label>${mine ? '<input type="hidden" name="option" value="">' : `<label>to ask for <select name="option"><option value="">what is true</option>${v.options.map(o => `<option value="${e(o.id)}">${e(o.label)}</option>`).join('')}</select></label>`}<button class="secondary">Send</button></form></details>` : ''}</div>
    <details ${state?.open === c.id ? 'open' : ''}><summary>What is known, and from whom</summary>${c.facts.length ? `<ul class="pl-list">${c.facts.map(f => `<li>${e(f.claim)} <small>${f.seenBy ? `${f.seenBy === you(w) ? 'You saw it' : `Seen by ${e(nameOf(w, f.seenBy))}`}, ${date(w, f.day)}` : f.heardFrom ? `Heard from ${e(nameOf(w, f.heardFrom))}` : 'Hearsay'}</small></li>`).join('')}</ul>` : none(worthGoing(w, c) ? 'Nobody has looked into it.' : 'What you were told is all there is.')}
      ${c.witnesses.length ? `<p>Who is in it: ${c.witnesses.map(id => person(w, id)).join(', ')}.</p>` : ''}${c.log?.length ? `<p>So far: ${c.log.map(l => `${e(nameOf(w, l.by))}, ${date(w, l.day)}`).join('; ')}.</p>` : ''}${c.affair === 'house' ? '<p>It is your family’s own business.</p>' : fiveQuestions(w, AFFAIRS.includes(c.affair) ? c.affair : 'spend', { answers: mine ? 'you' : nameOf(w, c.owner) })}${v.source ? `<p class="fine-print">${e(v.source)}</p>` : ''}</details></article>`;
}
/** Whether a matter that is somebody else's is worth a look from you. */
export const worthALook = (w, c) => mayspeak(w, c);
/** A matter as it is spoken of on the spot (world-matters.js): what is said, what follows from silence, the answers, and going in to hear more. */
export function talkBody(w, c) {
  const v = view(w, c), mine = isYours(w, c), known = c.facts.filter(f => f.id.startsWith(`${c.step}.`));
  return `<div class="talk-text">${c.data.changed ? `<p class="pl-changed">${e(c.data.changed)}</p>` : ''}<p>${e(v.text)}</p>${known.length ? `<p class="visit-saw">${known.map(f => `${e(f.claim)} <small>${f.seenBy === you(w) ? 'You saw it' : f.seenBy ? `Seen by ${e(nameOf(w, f.seenBy))}` : f.heardFrom ? `Says ${e(nameOf(w, f.heardFrom))}` : 'So they say'}</small>`).join('<br>')}</p>` : ''}</div>
    ${mine ? '' : `<p class="pl-owner">It is for ${owner(w, c.owner)}.${c.word ? ` You have asked for: ${e(v.options.find(o => o.id === c.word.option)?.label ?? '')}.` : ' You may ask for one of these.'}</p>`}
    <div class="pl-choices">${v.options.map(o => optionRow(w, c, o, mine ? 'decide' : 'write')).join('')}</div>
    <p class="pl-fall"><strong>If you do nothing:</strong> ${e(v.fallback)}</p>
    <div class="talk-ways">${worthGoing(w, c) ? order(w, { type: 'polity.case', case: c.id, way: 'go', option: '', person: '' }, atHome(c) ? 'Hear him out' : 'Look into it yourself', { hint: goingTakes(c) }) : ''}<button type="button" class="pl-link" data-panel="desk" data-open-case="${e(c.id)}">All that is known, and sending somebody</button></div>`;
}
/** What was chosen, in the words of the choice; a contract is told by the man who got it. */
function outcomeText(w, c) {
  const id = c.outcome.option, x = id.startsWith('bid-') && w.constitution.contracts.find(q => q.id === c.data.contract), bid = x?.bids?.[+id.slice(4)];
  return bid ? `${nameOf(w, bid.person)}, for ${tally(n(bid.price), 'coins')}` : c.data.answer ?? view(w, c)?.options.find(o => o.id === id)?.label ?? id.replaceAll('-', ' ');
}
function deskPanel(w, state) {
  const mine = openCases(w).filter(c => isYours(w, c)).sort((a, b) => (view(w, b)?.grave ?? 0) - (view(w, a)?.grave ?? 0) || a.due - b.due), others = openCases(w).filter(c => !isYours(w, c)).sort((a, b) => a.due - b.due), done = w.desk.cases.filter(c => c.state === 'settled' && c.outcome?.option).sort((a, b) => b.outcome.day - a.outcome.day).slice(0, 5);
  const callers = mine.some(c => c.kind === 'petition'), decreed = w.constitution.decrees.filter(d => waitsForYou(w, d));
  return `<div class="pl">${decreed.length ? section('Decreed, and yours to carry out', `<ul class="pl-decrees">${decreed.map(d => decreeRow(w, d)).join('')}</ul>`, 'You brought these and hold the office. Nothing happens until you see to it, or leave the affair to somebody below.') : ''}${callers ? `<p class="pl-row"><button type="button" class="secondary" data-action="audience">Receive your callers in the atrium</button><small>Hear those who came with petitions face to face.</small></p>` : ''}${section(mine.length ? `For you: ${mine.length}` : 'Nothing is waiting for you', mine.map((c, i) => c.id === (state.open && mine.some(x => x.id === state.open) ? state.open : mine[0].id) ? card(w, c, state) : `<details class="pl-other"><summary><b>${e(view(w, c)?.title ?? '')}</b> <span>${inDays(w, c.due)}</span></summary>${card(w, c, state)}</details>`).join(''))}
    ${heardOf(w)}${others.length ? fold(`For others: ${others.length}`, others.map(c => `<details class="pl-other"><summary><b>${e(view(w, c)?.title ?? '')}</b> <span>${personOf(w, c.owner) ? e(nameOf(w, c.owner)) : e(titleOf(w, c.owner))} · ${inDays(w, c.due)}</span></summary>${card(w, c, state)}</details>`).join(''), 'They settle these whether you look or not. You may write, send somebody, or go.') : ''}
    ${fold('People who act for you', mandates(w))}
    ${done.length ? fold('Settled lately', `<ul class="pl-list">${done.map(c => { const title = view(w, c)?.title ?? c.data.title ?? (c.data.kind ? upper(c.data.kind.replaceAll('-', ' ')) : ''); return `<li>${e(title)}${/[?!.]$/.test(title) ? '' : ':'} ${e(outcomeText(w, c))}. <small>${e(c.outcome.decidedBy === you(w) ? 'You' : nameOf(w, c.outcome.decidedBy))}, ${date(w, c.outcome.day)}</small>${c.data.custom && c.outcome.decidedBy === you(w) && !w.desk.rules.some(r => r.option === c.outcome.option && r.kind === (c.kind === 'petition' ? `petition:${c.data.kind}` : c.kind)) ? ` ${order(w, { type: 'polity.custom', case: c.id, end: -1 }, 'And always so')}` : ''}</li>`; }).join('')}</ul>`, '“And always so” answers the same question by itself next time. It comes back to you when something in it has changed.') : ''}
    ${w.desk.rules.length ? fold('Your rules', `<ul class="pl-list">${w.desk.rules.map(r => `<li><strong>${e(r.title)}</strong>: ${e(r.label)}. <small>Since ${date(w, r.day)}${r.used ? `, used ${r.used === 1 ? 'once' : `${r.used} times`}` : ''}</small> ${order(w, { type: 'polity.custom', case: '', end: r.id }, 'End it')}</li>`).join('')}</ul>`) : ''}</div>`;
}
/** What others settled, and how people took it. */
const heardOf = w => { const list = settledByOthers(w); return list.length ? fold(`What others have settled: ${list.length} ${ask('thing:absence', 'what is left lying')}`, `<div class="pl-heard">${list.map(a => `<article>${answerHTML(w, a)}<small>${date(w, a.day)}</small></article>`).join('')}</div>`, 'Who decided it, and how people took it.') : ''; };
function mandates(w) {
  const list = agents(w), scopes = SCOPES.filter(s => ['estate', 'house'].includes(s) || rights(w, you(w), s).carry || rights(w, you(w), s).decides);
  return `${w.desk.mandates.map(m => `<div class="pl-mandate"><p>${e(sentence(w, m))}</p>${m.log.length ? `<p class="fine-print">Lately: ${m.log.slice(-3).map(l => `${e(l.option.replaceAll('-', ' '))} (${date(w, l.day)})`).join('; ')}.</p>` : ''}${(next => next ? `<p class="fine-print">Next: “${e(next.title)}”. ${next.answer ? `Probably: ${e(next.answer)}.` : `This will come to you, because ${next.why}.`}</p>` : '')(likelyNext(w, m))}${order(w, { type: 'polity.revoke', id: m.id }, 'End it')}</div>`).join('') || none('Nobody. What you do not see to yourself goes to a fellow holder, or lapses.')}
    ${list.length ? `<details><summary>Leave something to somebody</summary><form class="pl-form stacked" data-order-form="polity.mandate"><label>Who <select name="to">${list.map(p => `<option value="${e(p.id)}">${e(p.name)}${jobOf(p) && p.roles.includes('household') ? `, ${e(jobOf(p))}` : ''}</option>`).join('')}</select></label>
      <label>What <select name="scope">${scopes.map(s => `<option value="${s}">${s === 'estate' ? 'Your land' : s === 'house' ? 'Callers at your door' : e(AFFAIR_NAMES[s])}</option>`).join('')}</select></label><label>Spend at most <input name="ceiling" type="number" inputmode="numeric" min="0" max="10000" value="80"> coins at a time</label><label>Leave <input name="reserve" type="number" inputmode="numeric" min="0" max="100000" step="100" value="800"> grain untouched</label>
      <label>That person <select name="report">${Object.entries(REPORTS).map(([k, t]) => `<option value="${k}"${k === 'above-loss' ? ' selected' : ''}>${e(t)}</option>`).join('')}</select></label><button class="cta plain">Give the instruction</button><small>Somebody held as a slave can see to your land and your door, but not to the town’s business.</small></form></details>` : ''}`;
}

// ── Who decides ──
const names = (w, ids) => ids.length ? ids.map(id => e(titleOf(w, id))).join(', ') : '<i>nobody</i>';
/** What a word before a vote costs, said before it is spoken. */
const WORDS = Object.freeze([['reason', 'Reason with him', 'One part of the day'], ['promise', 'Promise a vote', 'One part of the day, and your voice when he asks for it'], ['favour', 'Call in a favour', 'One part of the day, and what he owes you'], ['gift', 'A gift', 'One part of the day, 40 coins of your family’s']]);
/** What a petition is waiting for, when it lies before a Roman. */
const pleaWord = (w, m) => m.plea?.state === 'named' ? 'He has let it be known what he would like. It lies on your desk.' : m.plea?.state === 'promised' ? `It has been promised for ${date(w, m.plea.until)}.` : `It has gone as a petition to ${roman(w, m.affair)}. Nobody here can say what will come of it.`;
/** Those at Rome who might put in a word, each with what it would take. */
function friendsAtRome(w, terms) {
  return `<details><summary>Write to a friend at Rome</summary><p>He takes it straight to whoever decides. It costs some of his good will, and the others here notice that they were not asked.</p><div class="pl-choices">${w.settlement.realm.rome.friends.map((f, friend) => order(w, { type: 'polity.patron', ...terms, friend }, e(f.name), { hint: f.favour >= 50 ? 'He thinks well of you' : f.favour >= 20 ? 'He knows who you are' : 'He hardly knows you' })).join('')}</div></details>`;
}
function motionCard(w, m) {
  const p = PURPOSES[m.terms.purpose], id = table(w, m.affair, m.fund)[m.at], abroad = pleads(w, m.affair) && outside(w, id), me = you(w), votes = rights(w, me, m.affair).votes || rights(w, me, m.affair).decides, list = abroad ? [] : w.people.filter(x => x.id !== me && x.id !== m.proposer && x.where === 'town' && x.roles.includes(bodyDef(w, id)?.kind === 'council' ? 'council' : 'broker')).map(x => ({ x, v: opinion(w, x, m) })).sort((a, b) => Math.abs(a.v) - Math.abs(b.v)).slice(0, 6);
  return `<article class="pl-card"><header><h4>${e(p.name)} ${ask(`decree:${m.terms.purpose}`, p.name)}</h4><p>Brought by ${owner(w, m.proposer)} · before ${e(theTitle(w, id))}</p></header><p>${e(p.text)} ${m.budget ? `${tally(n(m.budget), 'coins')}${m.fund === 'family' ? ', from the proposer’s family' : ''}.` : ''} ${m.terms.limit ? `${n(m.terms.limit)} grain.` : ''}</p>${m.terms.place ? `<p>${e(getBuildings(w)[m.terms.place.building].name)}, ${whereabouts(w.map, w.map.tiles[m.terms.place.tile])}.</p>` : ''}<p><strong>${abroad ? e(pleaWord(w, m)) : e(forecast(w, m))}</strong>${hasYourWord(w, m.proposer) && m.asked !== me ? ` <b class="pl-word">He has your word that you will stand by him.</b>` : ''}</p>
    ${abroad ? friendsAtRome(w, { purpose: m.terms.purpose, budget: m.budget, limit: m.terms.limit, fund: 'public' }) : ''}${votes && !abroad && m.proposer !== me ? `<div class="pl-choices">${order(w, { type: 'polity.vote', motion: m.id, yes: true }, m.pledges[me] > 0 ? '✓ You speak for it' : 'Speak for it')}${order(w, { type: 'polity.vote', motion: m.id, yes: false }, m.pledges[me] < 0 ? '✓ You speak against it' : 'Speak against it')}</div>` : ''}
    ${list.length ? `<details><summary>Who could be moved</summary><ul class="pl-people">${list.map(({ x, v }) => `<li>${person(w, x.id)}<small>${e(INTERESTS[x.interest])} · leans ${v > 0 ? 'for' : v < 0 ? 'against' : 'neither way'}</small><span class="pl-row">${WORDS.map(([how, label, cost]) => order(w, { type: 'polity.persuade', motion: m.id, person: x.id, how, against: m.pledges[me] < 0 }, label.replace('him', x.sex === 'f' ? 'her' : 'him'), { hint: cost })).join('')}</span></li>`).join('')}</ul></details>` : ''}<details><summary>Who settles it, and who pays</summary>${fiveQuestions(w, m.affair, { payer: m.fund === 'family' ? `the family of ${nameOf(w, m.proposer)}` : 'the chest' })}</details></article>`;
}
function proposals(w, state) {
  const me = you(w), byAffair = Map.groupBy(Object.entries(PURPOSES).filter(([, p]) => affairs(w)[p.affair].decide.length && affairs(w)[p.affair].propose.length), ([, p]) => p.affair), first = [...byAffair.values()].flat().filter(([id]) => !alreadyPut(w, id)).sort((a, b) => rights(w, me, b[1].affair).propose - rights(w, me, a[1].affair).propose || b[1].need(w) - a[1].need(w))[0], chosen = state.purpose && PURPOSES[state.purpose] && affairs(w)[PURPOSES[state.purpose].affair].decide.length ? state.purpose : first?.[0] ?? byAffair.values().next().value?.[0][0], p = PURPOSES[chosen]; if (!p) return none('Nothing can be proposed here. Others decide.');
  const own = rights(w, me, p.affair).propose, bringers = affairs(w)[p.affair].propose.flatMap(id => isOffice(w, id) ? holdersOf(w, id).map(h => h.holder) : w.people.filter(x => x.roles.includes('council')).map(x => x.id)).filter((x, i, all) => x !== me && all.indexOf(x) === i && inTown(w, x)).slice(0, 12), member = personOf(w, me)?.roles.includes('council');
  const at = state.place && worksOf(w, chosen)?.includes(getBuildings(w)[state.place.building]?.role) ? state.place : null, again = alreadyPut(w, chosen, false, at), work = at && getBuildings(w)[at.building], sum = at ? Math.max(state.budget ?? 0, work.cost) : p.budget, rome = affairs(w)[p.affair].decide.some(id => outside(w, id));
  return `<form class="pl-form stacked" data-order-form="${own ? 'polity.propose' : 'polity.ask'}"${at ? ` data-place="${e(JSON.stringify(at))}"` : ''}>${at ? `<p class="pl-lead">${e(work.name)}, ${whereabouts(w.map, w.map.tiles[at.tile])}. It is worth about ${n(work.cost)} coins. If you pay for it yourself, it comes out of the ${n(purse(w).wealth)} of your family.</p>` : ''}<label>Matter <select name="purpose" data-purpose>${[true, false].map(own => [own, [...byAffair].filter(([a]) => !!rights(w, me, a).propose === own)]).filter(([, l]) => l.length).map(([own, l]) => `<optgroup label="${own ? 'Yours to bring' : 'Somebody else must bring it'}">${l.flatMap(([a, list]) => list.map(([id, x]) => `<option value="${id}"${id === chosen ? ' selected' : ''}>${e(x.name)}${own ? '' : ` · ask ${e(affairs(w)[a].propose.map(x => theTitle(w, x)).join(' or '))}`}${alreadyPut(w, id) ? ` · in force or before ${assembled(w)}` : ''}</option>`)).join('')}</optgroup>`).join('')}</select></label>
    <p>${e(p.text)}</p><details><summary>Who settles it, and who pays</summary>${fiveQuestions(w, p.affair, { payer: 'the town, or your own family if you say so' })}</details><label>Coins <input name="budget" type="number" inputmode="numeric" min="0" max="${p.budget * 4}" value="${sum}"></label><label>Grain <input name="limit" type="number" inputmode="numeric" min="0" max="${Math.max(1, p.grain) * 4}" value="${p.grain}"></label>
    <label>Paid by <select name="fund"><option value="public">the town</option>${member || own ? '<option value="family">your family</option>' : ''}</select></label>${own ? '' : `<label>Ask <select name="person">${bringers.map(id => `<option value="${e(id)}">${e(nameOf(w, id))}</option>`).join('')}</select> to bring it</label>`}
    <button class="cta plain" ${!own && !bringers.length || again && alreadyPut(w, chosen, true, at) ? 'disabled' : ''}>${own ? 'Propose it' : 'Ask him'}</button><small>${!again ? 'One part of the day.' : alreadyPut(w, chosen, true, at) ? 'This lies before them already.' : 'The town has voted this already. More of it would be at your family’s cost.'} ${own ? '' : 'You have not the right to bring this yourself; you will owe him a good turn.'}</small></form>${rome ? friendsAtRome(w, { purpose: chosen, budget: sum, limit: p.grain, fund: 'public', ...(at ? { place: at } : {}) }) : ''}${yourOffices(w).length && !['MALFORMED', 'NO_OFFICE'].includes(boldIssue(w, chosen)?.code) && !rights(w, me, p.affair).alone ? `<div class="pl-bold">${order(w, { type: 'polity.overstep', purpose: chosen }, `Do it on your own word · ${n(p.budget)}`, { hint: `Nobody has voted it. It begins at once. A colleague may forbid it, ${assembled(w)} will remember it, and you can be tried for it: at once if you only keep the money, and after your year if you command.` })}</div>` : ''}`;
}
function decreeRow(w, d) { const p = PURPOSES[d.terms.purpose], l = left(d); return `<li>${line(`decree:${d.terms.purpose}`, `<strong>${e(p.name)}</strong>`)} <span>${d.budget ? `${n(d.spent)} of ${tally(n(d.budget), 'coins')}` : 'no money'}${d.terms.limit ? `, ${n(d.terms.used)} of ${n(d.terms.limit)} grain` : ''}, until ${date(w, d.until)}</span><br><small>Brought by ${e(nameOf(w, d.proposer))}${d.fund === 'family' ? ', at his own cost' : ''}. ${l.coins || l.grain || !d.budget ? '' : 'Spent.'}</small>${rights(w, you(w), d.affair).block && !d.spent ? order(w, { type: 'polity.block', decree: d.id }, 'Forbid it') : ''}${waitsForYou(w, d) ? carryOut(w, d) : ''}</li>`; }
/** What you brought and must see to yourself: nobody else will. Works may also be placed by hand on the map. */
function carryOut(w, d) {
  const works = worksOf(w, d.terms.purpose);
  return d.terms.purpose === 'store' ? `<form class="pl-form" data-order-form="polity.carry" data-decree="${d.id}"><label>Hand out <input name="quantity" type="number" inputmode="numeric" min="1" max="${Math.max(1, Math.min(left(d).grain, w.grain))}" value="${Math.max(1, Math.min(left(d).grain, w.grain, Math.ceil(d.terms.limit / 4)))}"> grain</label><button class="cta plain">Open the store</button><small>One part of the day. It waits for you.</small></form>`
    : works ? plans(w, d) : order(w, { type: 'polity.carry', decree: d.id, quantity: 0 }, 'See to it', { kind: 'cta plain', hint: 'One part of the day. It waits for you.' });
}
function officeRow(w, id) {
  const o = officeDef(w, id), list = holdersOf(w, id), other = o.title.candidates?.length ? ` <small>or ${e(o.title.candidates.join(', '))}</small>` : '';
  return `<li><div>${line(`office:${id}`, `<strong>${e(titleOf(w, id))}</strong>`)}${other} ${mark(o.evidence, w)}</div>${list.length ? list.map(h => `<p>${person(w, h.holder)}${h.until ? ` <small>until ${date(w, h.until)}</small>` : ''}${h.acts.length ? ` <small>· has done: ${e(deedsIn(w, h.acts).join(', '))}</small>` : h.aims.length && h.holder !== you(w) ? ` <small>· means to ${e(h.aims.map(a => /^(Open|Lay|Mark|Let|Buy|Free|Strike|Call|Hear|Bring|Hold|Draw|Ask) /.test(PURPOSES[a].name) ? PURPOSES[a].name.replace(/^./, x => x.toLowerCase()) : `see to ${lower(PURPOSES[a].name)}`).join(', to '))}</small>` : ''}</p>`).join('') : '<p><i>Empty</i></p>'}<small>${{ election: 'Elected', meeting: 'Chosen at the meeting', appointment: 'Appointed', commission: 'Sent by commission', hire: 'Hired' }[o.filledBy] ?? 'Chosen'}${o.term.kind === 'years' ? `, for ${o.term.years === 1 ? 'a year' : `${tally(o.term.years, 'years')}`}` : o.term.kind === 'every' ? `, every ${tally(o.term.years, 'years')}` : ''}.${o.requires.length ? ` Only after ${o.requires.map(r => e(titleIn(w, r))).join(' and ')}.` : ''}</small></li>`;
}
/** The last vote in which your house stood, or the last of any: the one the herald reads. */
const pollToRead = w => { const all = w.constitution.polls.filter(r => r.read?.length); return all.findLast(r => r.order.some(o => personOf(w, o.person)?.household === HOUSE)) ?? all.at(-1) ?? null; };
/** Steps of the reading: one for each group, then the declaration. */
export const pollSteps = w => (pollToRead(w)?.read.length ?? 0) + 1;
/** Election day in a governed town: the groups are read in an order drawn by lot, as at Malaca (chapters 55 to 57), until the places are filled. */
export function pollPanel(w, step) {
  const r = pollToRead(w); if (!r) return none('No vote has been held yet.');
  const read = Math.min(step, r.read.length), declared = step > r.read.length, voice = yearLabel(civilYear(civil(r.day, w.startYearBCE))), aloud = parseInt(voice, 10) > 139 && voice.endsWith('BCE');
  const got = Object.fromEntries(r.order.map(o => [o.person, 0])); for (const [, ...ids] of r.read.slice(0, read)) for (const id of ids) got[id]++;
  const rows = declared ? r.order : r.order.toSorted((a, b) => got[b.person] - got[a.person] || a.name.localeCompare(b.name)), last = read ? r.read[read - 1] : null, ours = r.order.find(o => personOf(w, o.person)?.household === HOUSE), won = r.order.slice(0, r.seats);
  return `<div class="comitia" data-step="${step}"><p class="comitia-date">${date(w, r.day)} · ${e(titleOf(w, r.office))}</p>
    <p class="comitia-herald">${declared ? `<b>${e(won.map(o => o.name).join(' and '))}</b> ${won.length > 1 ? 'are' : 'is'} declared ${e(titleIn(w, r.office))}. ${e(ours ? why(w, r, ours.person) : '')}` : last ? `<b>${e(last[0])}</b>: ${e(last.slice(1).map(id => r.order.find(o => o.person === id)?.name ?? '').join(' and '))}.` : `${n(r.groups)} groups have voted, each for ${r.seats === 1 ? 'one man' : `${tally(r.seats, 'men')}`}. ${aloud ? 'Every man named his choice aloud to a teller.' : 'Every man marked a tablet and dropped it in the basket.'} The herald reads the groups in the order of the lot.`}</p>
    <div class="comitia-table">${rows.map(o => { const seat = declared && won.includes(o), mine = o === ours, count = declared ? o.units : got[o.person]; return `<div class="comitia-row ${mine ? 'you' : ''} ${seat ? 'elected' : declared ? 'out' : ''}"><span class="comitia-name">${seat ? '<b class="comitia-laurel" aria-hidden="true">❦</b>' : ''}${e(o.name)}${mine ? ' <em>your house</em>' : ''}</span><span class="comitia-bar" role="img" aria-label="${e(o.name)}: ${count} of ${r.groups} groups">${`<i style="width:${(100 / r.groups).toFixed(2)}%;background:${mine ? '#c9a545' : '#7a8f4e'}"></i>`.repeat(count)}</span><strong class="comitia-total">${count}</strong><small class="comitia-gain">${last?.slice(1).includes(o.person) && !declared ? '+1' : ''}</small></div>`; }).join('')}</div>
    <div class="comitia-actions">${declared ? '<button class="primary" data-panel="position">Your position</button><button class="secondary" data-panel="government">Offices and votes</button><button data-action="close">Leave the voting ground</button>' : `<button class="primary" data-action="comitia-next">${read === r.read.length ? 'Hear the declaration' : read ? 'Read the next group' : 'Begin the reading'}</button><button data-action="comitia-all">Skip to the declaration</button>`}</div>
    <p class="fine-print">Ten groups are assumed. No source says how these towns voted under the Republic.</p></div>`;
}
/** How your man stands, group by group, and who might stand beside him. Nobody's secret ballot is guessed at: only what can be heard in the street. */
function standsHow(w, office) {
  const p = prospects(w, office); if (!p) return ''; const list = xs => xs.map(g => e(g.name)).join(', '), mate = mateOf(w, office);
  return `<div class="pl-outlook"><p><strong>${e(nameOf(w, p.ours))}.</strong> ${e(outlook(w, p))}</p><p>${[p.held.length && `Yours: ${list(p.held)}.`, p.close.length && `Undecided: ${list(p.close)}.`, p.lost.length && `Lost: ${list(p.lost)}.`].filter(Boolean).join(' ')}</p>
    ${mate ? `<p>He asks for votes together with ${person(w, mate.id)}.</p>` : p.seats > 1 && p.rivals.length ? `<details><summary>Stand together with somebody</summary><p>Each lends the other his friends. You will owe him a good turn.</p><div class="pl-row">${p.rivals.slice(0, 5).map(id => order(w, { type: 'polity.pair', office, person: id }, e(nameOf(w, id)))).join('')}</div></details>` : ''}</div>`;
}
/** Whoever beat your man, and the first three things he has done with it. */
function beatenBy(w) {
  const b = w.constitution.beaten; if (!b) return '';
  return b.by.map(id => { const h = holdersOf(w, b.office).find(x => x.holder === id), acts = deedsIn(w, (h?.acts ?? []).filter(a => a.day >= b.day)); return h ? `<p>${person(w, id)} won it on ${date(w, b.day)}. ${acts.length ? `First he saw to ${e(acts.join(', then '))}.` : 'He has done nothing yet that anybody has noticed.'}</p>` : ''; }).join('');
}
function polls(w) {
  const mine = w.people.filter(p => p.household === HOUSE && !p.roles.includes('household') && p.sex === 'm'), open = phaseOf(w).offices.filter(id => ['election', 'meeting'].includes(officeDef(w, id).filledBy)), last = w.constitution.polls.slice(-4).reverse(); if (!open.length) return '';
  const next = nextPoll(w);
  return section('Standing for office', `${next ? `<p>The next vote is for ${e(titleIn(w, next.office))}, ${inDays(w, next.day)}.${next.day - w.day > PROFESSED ? ` Names are given in ${tally(PROFESSED, 'days')} before.` : ''}</p>${standsHow(w, next.office)}` : ''}${beatenBy(w)}${open.map(id => `<div class="pl-stand"><strong>${e(titleOf(w, id))}</strong> ${w.constitution.standing[id] ? `<span>${w.constitution.standing[id] === 'nobody' ? 'Your house stands aside' : `${e(nameOf(w, w.constitution.standing[id]))} will stand`}</span>` : ''}<span class="pl-row">${mine.filter(p => eligible(w, p, id)).slice(0, 3).map(p => order(w, { type: 'polity.stand', office: id, person: p.id }, `${e(p.name.split(' ')[0])} stands`)).join('')}${order(w, { type: 'polity.stand', office: id, person: 'nobody' }, 'Nobody of ours')}</span></div>`).join('')}`, 'Whoever you name stands. If you name nobody, you stand yourself for the next step open to you. Men bring their friends to the vote, and that settles most of it.')
    + (last.length ? section('How the votes went', last.map(r => { const ours = r.order.find(o => personOf(w, o.person)?.household === HOUSE); return `<details class="pl-poll"><summary>${e(titleOf(w, r.office))}, ${date(w, r.day)}: ${r.order.slice(0, r.seats).map(o => e(o.name)).join(' and ')}</summary><ol>${r.order.map(o => `<li>${e(o.name)}: ${o.units} of ${r.groups}</li>`).join('')}</ol><p>${e(ours ? why(w, r, ours.person) : `${listed(r.names.map(x => x.name))} moved the most men.`)}</p></details>`; }).join('') + (pollToRead(w) ? '<button type="button" class="secondary" data-action="comitia-replay">Hear the last count read out</button>' : ''), 'Ten voting groups are assumed. No source says how these towns voted.') : '')
    + section('The ten groups', `<table class="pl-table"><thead><tr><th>Group</th><th>Voters</th><th>Would come today</th></tr></thead><tbody>${units(w).map(u => `<tr><td>${e(u.name)}</td><td>${n(u.men)}</td><td>${n(u.come)}</td></tr>`).join('')}</tbody></table>`, 'The far farms come only when the reaping is done.');
}
/** What is said of the town, worst first, with the decree that would mend it. The figures are those the rules use. */
function repute(w) {
  const { now, was, went } = w.constitution.regard, list = talk(w);
  return section('What is said of the town', `<p><strong>${regardWord(now)}.</strong> ${ask('bar:regard', 'what is said of the town')} ${Math.abs(now - was) < 3 ? 'It is as it was at the new year.' : now > was ? 'More good is said than at the new year.' : 'Less good is said than at the new year.'}${went ? ` ${counted(went, 'person has', 'people have')} left since.` : ''}</p>
    <ul class="pl-list pl-talk">${list.map((t, i) => `<li><span class="pl-meter"><strong>${line(`bar:talk-${t.id}`, e(t.name))}</strong><meter min="0" max="100" low="45" high="70" optimum="100" value="${t.value}" aria-label="${e(t.name)}: ${t.value} of 100"></meter></span><small>${e(t.text)}</small>${t.purpose && t.value < 75 && i < 4 ? `<button type="button" class="secondary" data-panel="government" data-purpose-go="${t.purpose}">${e(PURPOSES[t.purpose].name)}</button>` : ''}</li>`).join('')}</ul>`, 'Families come to a town of good name and leave a bad one. The worst of the great needs counts for a third of it.');
}
/** Up to three things that the town needs most, each with one button: you bring it, or you ask somebody who may. */
export function suggested(w) {
  return Object.entries(PURPOSES).filter(([id, p]) => affairs(w)[p.affair].decide.length && !alreadyPut(w, id) && p.need(w) > 0).map(([id, p]) => ({ id, p, own: !!rights(w, you(w), p.affair).propose, need: p.need(w) })).sort((a, b) => b.own - a.own || b.need - a.need || a.id.localeCompare(b.id)).flatMap(({ id, p, own }) => {
    const terms = { purpose: id, budget: p.budget, limit: p.grain, fund: 'public' }, way = wayToPut(w, { ...terms, days: p.days }), price = [p.budget && `${tally(p.budget, 'coins')}`, p.grain && `${p.grain} grain`].filter(Boolean).join(', ') || 'No money';
    return way.self ? [{ command: { type: 'polity.propose', ...terms }, label: `Bring it: ${lower(p.name)}`, hint: `${price}. One part of the day` }] : way.through ? [{ command: { type: 'polity.ask', ...terms, person: way.through.id }, label: `Ask ${way.through.name}: ${lower(p.name)}`, hint: `${price}. One part of the day, and you will owe a good turn` }] : [];
  }).slice(0, 3);
}
function governmentPanel(w, state) {
  const rec = recordOf(w), g = w.constitution, phase = phaseOf(w), open = g.decrees.filter(d => !d.closed), waiting = g.requests.filter(r => r.answer === null), last = g.changes.at(-1);
  const next = nextPoll(w), quick = suggested(w);
  return `<div class="pl pl-government">${next ? `<p class="pl-lead">The next vote is for ${e(titleIn(w, next.office))}, ${inDays(w, next.day)}.${next.day - w.day <= PROFESSED ? ' The names are known.' : ''}</p>` : ''}
    ${section('Under discussion', g.motions.length ? g.motions.map(m => motionCard(w, m)).join('') : none(`Nothing lies before ${assembled(w)} today.`))}
    ${section('What you may bring', quick.length ? `<div class="pl-choices">${quick.map(x => order(w, x.command, e(x.label), { hint: e(x.hint) })).join('')}</div>` : none('The town needs nothing today that has not been brought already.'))}
    ${fold('Bring something else', proposals(w, state), '', !!state.purpose)}
    ${fold('How the town is governed', `<p><strong>${e(phase.name)}.</strong> ${e(rec.summary)}${last ? ` It began on ${date(w, last.day)}${last.ahead ? ', ahead of the record' : ''}.` : ''}</p>`)}
    ${repute(w)}
    ${section('In force', open.length ? `<ul class="pl-decrees">${open.map(d => decreeRow(w, d)).join('')}</ul>` : none('No decree is open. Public money waits for one.'))}
    ${openContracts(w).length ? section('Works let by contract', `<ul class="pl-list">${openContracts(w).map(x => `<li><strong>${e(thing(w, x).replace(/^./, c => c.toUpperCase()))}</strong>: ${x.state === 'called' ? 'announced; bids are taken on a market day' : x.state === 'bidding' ? 'the bids are on the table' : `${person(w, x.man)}, ${tally(n(x.price), 'coins')}, ${n(x.paid)} paid; ${x.state === 'mending' ? 'he is putting it right' : x.state === 'shown' ? 'waiting for approval' : `due ${inDays(w, x.due)}${x.late ? ', and late' : ''}`}`}.</li>`).join('')}</ul>`, 'Half in advance against sureties, half on approval, as at Puteoli in 105.') : ''}
    ${waiting.length ? section('Letters on the road', `<ul class="pl-list">${waiting.map(r => `<li>To ${e(titleOf(w, r.to).replace(/^The /, 'the '))}, sent ${date(w, r.sent)}. An answer is expected ${inDays(w, r.due)}.</li>`).join('')}</ul>`) : ''}
    ${section('Offices', `<ul class="pl-offices">${phase.offices.map(id => officeRow(w, id)).join('')}</ul>`, `${dotKey}. Open a mark for its source.`)}
    ${polls(w)}
    ${section('Who settles what', `<div class="pl-scroll"><table class="pl-table"><thead><tr><th>Affair</th><th>Proposes</th><th>Decides</th><th>Carries out</th><th>May forbid</th><th></th></tr></thead><tbody>${AFFAIRS.map(a => { const x = affairs(w)[a]; return `<tr><td>${line(`affair:${a}`, e(AFFAIR_NAMES[a]))}</td><td>${names(w, x.propose)}</td><td>${names(w, x.decide)}</td><td>${names(w, x.carryOut)}</td><td>${names(w, x.block)}</td><td>${mark(x.evidence, w)}</td></tr>`; }).join('')}</tbody></table></div>`)}
    ${section('Bodies', `<ul class="pl-list">${phase.bodies.map(id => { const b = bodyDef(w, id); return `<li>${line(`body:${id}`, `<strong>${e(b.name)}</strong>`)}${b.size ? `, about ${b.size}` : ''} ${mark(b.evidence, w)}</li>`; }).join('')}</ul>`)}</div>`;
}

// ── Faces ──
/** The last thing that changed how somebody looks on you, in a clause. */
const lately = (w, id) => { const t = tie(personOf(w, id), HOUSE), r = reasonsFor(w, id).find(r => Math.abs(t) < 15 || Math.sign(r.n) === Math.sign(t)); return r ? `, since ${e(r.why)}` : ''; };
const role = (w, p) => { const o = Object.keys(w.constitution.offices).filter(id => holdersOf(w, id).some(h => h.holder === p.id)).map(id => titleIn(w, id)); return o.length ? o.join(', ') : p.roles.includes('council') ? inCouncil(w) ? 'councillor' : 'leading man' : p.roles.includes('household') ? jobOf(p) : p.household === HOUSE ? 'of your house' : p.roles.find(r => !['broker', 'freed'].includes(r)) ?? 'known in the town'; };
/** What each word on a round among the voters costs, said before it is spoken. */
const ROUND = Object.freeze([['greet', 'Greet', 'One part of the day'], ['promise', 'Promise a good turn', 'One part of the day, and your voice when it is asked for'], ['favour', 'Remind of a debt', 'One part of the day, and what is owed to you'], ['gift', 'Send a gift', 'One part of the day, 40 coins of your family’s']]);
function facePanel(w, p) {
  const debts = debtsOf(w, p.id).filter(o => o.debtor === you(w) || o.creditor === you(w)), next = nextPoll(w), t = tie(p, HOUSE), said = w.constitution.agreements[p.id];
  return `<article class="pl-face">${faceHTML(p.id, p.name, 'large')}<header><h4>${e(p.name)}</h4><p>${e(role(w, p))} · ${tally(ageOf(w, p), 'years')} old · ${{ freeborn: 'freeborn', freed: 'freed', enslaved: 'enslaved' }[p.condition]}${p.citizenship !== 'none' ? `, ${{ roman: 'Roman citizen', latin: 'Latin', local: 'of the older people', peregrine: 'foreigner' }[p.citizenship] ?? e(p.citizenship)}` : ''}</p></header>
    <p>${p.household === HOUSE ? '' : `Towards your house: ${feeling(t)}${lately(w, p.id)}. ${ask('bar:tie', 'friends and enemies')} `}Speaks for ${e(INTERESTS[p.interest] ?? 'nobody')}. ${upper(standingWord(p.standing))}. ${p.traits.length ? `Said to be ${e(p.traits.join(' and '))}.` : ''} ${p.where !== 'town' ? `Lives in the ${p.where === 'country' ? 'country' : e(p.where)}.` : ''}</p>
    ${debts.length ? `<ul class="pl-list">${debts.map(o => `<li>${o.debtor === you(w) ? `You owe ${p.sex === 'f' ? 'her' : 'him'}` : `${p.sex === 'f' ? 'She' : 'He'} owes you`}: ${e(KINDS[o.kind] ?? o.kind)}${o.due ? `, by ${date(w, o.due)}` : ''}${o.public ? '. Others know of it' : ''}.</li>`).join('')}</ul>` : ''}
    ${said ? `<p>${p.sex === 'f' ? 'She' : 'He'} has given ${p.sex === 'f' ? 'her' : 'his'} word for ${e(nameOf(w, said))}.</p>` : ''}
    ${p.household !== HOUSE && t >= WELCOME && p.where === 'town' ? `<div class="pl-choices">${boardButton(w, p.id)}</div>` : ''}
    ${next && p.household !== HOUSE && !p.roles.includes('roman') ? `<p class="fine-print">Before the vote for ${e(titleIn(w, next.office))}:</p><div class="pl-choices">${ROUND.map(([how, label, cost]) => order(w, { type: 'polity.canvass', person: p.id, office: next.office, how }, label, { hint: cost })).join('')}</div>` : ''}</article>`;
}
/** Before a vote in which your house stands: those who sway most men and have not given their word. */
function beforeTheVote(w) {
  const next = nextPoll(w); if (!next || next.day - w.day > 150 || !waitsForVote(w, next.office)) return ''; const free = w.people.filter(p => p.roles.includes('broker') && p.where === 'town' && p.household !== HOUSE && !w.constitution.agreements[p.id]).sort((a, b) => tie(b, HOUSE) - tie(a, HOUSE) || a.id.localeCompare(b.id)).slice(0, 4), gone = Object.values(w.constitution.agreements).length;
  return `<section class="pl-block"><h3>Before the vote for ${e(titleIn(w, next.office))}, ${inDays(w, next.day)} ${ask('thing:rivals', 'those who stand against you')}</h3><p>${free.length ? `These sway many, and have not given their word: ${free.map(p => person(w, p.id)).join(', ')}.` : 'All who sway many have given their word to somebody.'}${gone ? ` ${gone} have given theirs already.` : ''}</p><p class="pl-row"><button type="button" class="cta plain" data-action="walk-forum" ${w.constitution.walked > w.day || !inTown(w, you(w)) ? `disabled title="${inTown(w, you(w)) ? 'You have been round today.' : 'You are away.'}"` : ''}>Walk the forum</button><small>Your nomenclator has the names. One part of the day.</small></p></section>`;
}
const waitsForVote = (w, office) => !!yourCandidate(w, office);
function facesPanel(w, state) {
  const q = (state.find ?? '').toLowerCase(), kind = state.kind ?? 'near', tests = { near: p => p.id !== you(w) && (Math.abs(tie(p, HOUSE)) >= 15 || debtsOf(w, p.id).some(o => o.debtor === you(w) || o.creditor === you(w))) && p.household !== HOUSE, council: p => p.roles.includes('council'), office: p => Object.values(w.constitution.offices).some(l => l.some(h => h.holder === p.id)), broker: p => p.roles.includes('broker'), house: p => p.household === HOUSE, all: () => true };
  const list = w.people.filter(p => q ? `${p.name} ${role(w, p)} ${INTERESTS[p.interest] ?? ''} ${translate(role(w, p))} ${translate(INTERESTS[p.interest] ?? '')}`.toLowerCase().includes(q) : tests[kind](p)).sort((a, b) => Math.abs(tie(b, HOUSE)) - Math.abs(tie(a, HOUSE)) || a.name.localeCompare(b.name)), chosen = state.face ? personOf(w, state.face) : null;
  return `<div class="pl"><form class="pl-find" data-face-find><label>Find <input type="search" name="find" value="${e(state.find ?? '')}" placeholder="A name, an office, a trade"></label><label>Show <select data-face-kind>${[['near', 'Friends, enemies, debts'], ['office', 'In office'], ['council', inCouncil(w) ? 'The council' : 'The leading men'], ['broker', 'Those who sway votes'], ['house', 'Your house'], ['all', 'Everybody you know']].map(([k, t]) => `<option value="${k}"${k === kind ? ' selected' : ''}>${t} (${w.people.filter(tests[k]).length})</option>`).join('')}</select></label></form>
    ${chosen ? facePanel(w, chosen) : beforeTheVote(w)}${list.length ? `<ul class="pl-people">${list.map(p => `<li>${person(w, p.id)}<small>${e(role(w, p))}${p.household === HOUSE ? '' : ` · ${feeling(tie(p, HOUSE))}`}</small></li>`).join('')}</ul>` : none('Nobody.')}<p class="fine-print">Names are invented unless a card or a mark says otherwise.</p></div>`;
}

// ── Your household ──
function familiaPanel(w) {
  const f = w.familia, rod = rodHolder(w);
  return `<div class="pl"><p class="pl-lead">${f.members.length} of the people under your roof are held as slaves. The law calls them property. They have kin, savings and plans, and they talk to one another. ${ask('bar:resentment', 'what they think')}</p>
    ${section('How they live', `<div class="pl-choices">${Object.entries(TERMS).map(([k, t]) => order(w, { type: 'polity.household', act: 'terms', person: '', value: k }, `${f.terms === k ? '✓ ' : ''}${e(t)}`)).join('')}</div>`)}
    ${f.members.map(m => { const p = personOf(w, m.person); if (!p) return ''; const act = (a, label, value = '', hint = '') => order(w, { type: 'polity.household', act: a, person: p.id, value }, label, { hint }); return `<details class="pl-other"><summary><b>${e(p.name)}</b> <span>${e(jobOf(p))} · ${e(MOOD(m.resentment))}</span></summary><article class="pl-card"><header><h4>${e(p.name)}</h4><p>${e(jobOf(p))} · ${tally(ageOf(w, p), 'years')} old · here ${tally(Math.floor((w.day - m.since) / 360), 'years')}${m.kin ? ` · of one family with the ${e(m.kin)}` : ''}</p></header><p>${upper(MOOD(m.resentment))}.${f.deputy === p.id ? ' Works under the steward, and holds the second keys.' : ''}${m.willed ? ' Will be free when you die.' : ''}${m.savings > 0 ? ` Has put by ${tally(m.savings, 'coins')}.` : ''}${m.promise ? ` You promised freedom ${m.promise.kind === 'year' ? `by ${date(w, m.promise.amount)}` : `for ${tally(m.promise.amount, 'coins')}`}.` : ''}</p><div class="pl-row">${act('free', 'Free before the magistrate', '', `${rod ? rod === you(w) ? 'You hold the court yourself' : `Before ${e(nameOf(w, rod))}` : ''}${taxOf(w, p) ? `. The tax is ${tally(taxOf(w, p), 'coins')}` : ''}`)}${m.promise ? '' : act('promise', 'Promise it in four years', 'year') + act('promise', `Promise it for ${tally(valueOf(w, p), 'coins')}`, 'price')}${m.savings ? act('take', 'Take the savings') : act('savings', 'Let them keep what they earn')}${act('will', m.willed ? 'Take out of your will' : 'Name in your will')}${countOpen(w) ? act('count', 'Free by the count at Rome') : ''}${f.deputy === p.id ? '' : act('deputy', 'Make deputy to the steward')}</div></article></details>`; }).join('')}
    <p class="fine-print">${f.freed} freed and ${f.fled} fled since the campaign began. Nobody is bought or sold here. Cato’s farming manual shows how such a household was usually run. The names here are invented.</p></div>`;
}

// ── The books ──
/** Why somebody goes hungry while there is grain in the town. Your steward says it in causes, and says what he does not know. */
export function hunger(w) {
  const groups = w.society.groups.filter(g => g.count && g.food < 75), hungry = groups.reduce((t, g) => t + g.count, 0), estates = w.estates.reduce((t, x) => t + x.grain, 0), country = w.country.reduce((t, d) => t + d.grain, 0), months = untilHarvest(w), seed = w.constitution.seedOwed, deal = supply(w), from = harbourOf(w) ? source(w) : null, want = wanted(w).reduce((a, b) => a + b, 0), poor = groups.filter(g => g.wealth * 100 < g.count * w.price);
  const short = hungry > 0 && w.price > 0, text = !short ? 'Everybody eats.' : `${counted(groups.length, 'group', 'groups')}, ${counted(hungry, 'person', 'people')}, cannot get enough. ${poor.length ? `They have not the money: bread stands at ${(w.price / 100).toFixed(1)} times its usual price. ` : 'There is money, and too little for sale. '}${w.grain > w.population ? `${n(w.grain)} measures lie under the town’s seal. ` : 'The public store is almost bare. '}${estates > w.population ? 'The estates hold more than they admit; I can only guess how much. ' : ''}The next crop is ${counted(Math.round(months / 30), 'month', 'months')} off.`;
  return { short, text, groups, estates, country, months, seed, deal, from, want };
}
/** Goods on the way, whoever owns them, and the men who trade on their own account. */
function cargoes(w) {
  const list = consignments(w), g = w.constitution;
  return section('On the way', list.length ? `<ul class="pl-list">${list.slice(0, 10).map(x => `<li><strong>${n(x.quantity)} ${e(x.what)}</strong> from ${e(x.from)}, ${inDays(w, x.due)}. ${e(x.owner)}.${x.risk > 8 ? ` Danger: ${x.risk} in the hundred.` : ''}${x.claims.length ? ` ${e(x.claims.join('; '))}.` : ''}</li>`).join('')}</ul>` : none('Nothing is on the road or at sea.'))
    + section('Merchants', `<ul class="pl-people">${g.merchants.map(m => { const p = personOf(w, m.person); return p ? `<li>${person(w, p.id)}<small>${m.ship ? 'has a ship' : 'has mules'} · ${word(m)}${m.lost ? ` · ${m.lost} ${m.lost === 1 ? 'cargo' : 'cargoes'} lost` : ''} · ${atSea(w, p.id) ? `away, bringing ${e(atSea(w, p.id).good)}` : 'in town'}</small><span class="pl-row">${[40, 120].map(coins => order(w, { type: 'polity.stake', merchant: p.id, coins }, `Lend ${tally(coins, 'coins')}`)).join('')}</span></li>` : ''; }).join('')}</ul>`, 'A loan at sea pays back 130 for every 100 if the ship comes home, and nothing if it does not. A freedman signs for you, as for Cato (Plutarch, Cato 21.6).');
}
/** What the steward has reckoned for the months ahead, and what could still be done, by you or through somebody. */
function breadAhead(w) {
  const told = reckoning(w), list = breadAnswers(w); return `<h4>The months ahead</h4><p>${told ? e(told) : 'By his reckoning there is bread until well after the next harvest, if it is an ordinary one.'}</p>${list.length ? `<div class="pl-choices">${list.map(a => { const { days: _days, ...terms } = a.terms, by = a.way.through; return order(w, by ? { type: 'polity.ask', ...terms, person: by.id } : { type: 'polity.propose', ...terms }, `${e(a.label)}${by ? `: ask ${e(by.name)}` : ''}`, { hint: e([terms.budget ? `${tally(n(terms.budget), 'coins')}` : '', a.against ? `against it: ${a.against}` : ''].filter(Boolean).join('; ')) }); }).join('')}</div>` : ''}`;
}
function booksPanel(w) {
  const lines = income(w), up = upkeep(w), low = lowest(w), h = hunger(w), g = w.constitution, spent = g.decrees.filter(d => d.spent && d.fund === 'public').slice(-6).reverse(), army = dutiesNow(w).some(d => ['consul', 'commander', 'praetor'].includes(d.owedTo)), claims = [['Seed lent out, to come back after the harvest', g.seedOwed], ['Bread for the men on duty, a month', Math.ceil(w.settlement.realm.garrison / 2)], ...g.decrees.filter(d => !d.closed && d.terms.limit).map(d => [`Voted: ${lower(PURPOSES[d.terms.purpose].name)}`, left(d).grain])].filter(([, q]) => q > 0);
  return `<div class="pl two">${section('Who eats', `<p>${e(h.text)}</p>${h.groups.length ? `<ul class="pl-list">${h.groups.map(x => `<li>${e(x.name)}: ${counted(x.count, 'person', 'people')}, ${x.food}% of what they need, ${counted(Math.floor(x.wealth / Math.max(1, x.count)), 'coin', 'coins')} each${x.debt ? `, ${n(x.debt)} owed` : ''}</li>`).join('')}</ul>` : ''}
      <p>Last market day the near farms sold ${n(g.dealt.country)} measures and dealers ${n(g.dealt.dealers)}; ${n(g.dealt.short)} more were wanted. ${h.from ? `Dealers can reach ${e(h.from.name)} in ${tally(h.from.days, 'days')}; ${w.price >= 125 ? 'at this price they come' : 'at this price they stay away'}.` : harbourOf(w) ? 'No ship can reach a grain port now.' : 'Everything comes by road, in small lots.'}</p>
      ${breadAhead(w)}`, `${e(steward(w)?.name ?? 'Your steward')} says so. He is unsure about private stores.`)}
    ${section('The chest', `<table class="pl-table"><tbody><tr><th>In the chest</th><td>${n(w.treasury)}</td></tr>${lines.map(x => `<tr><td>${e(x.name)}${x.by ? `<br><small>${overseer(w, x.by)?.id === you(w) ? 'You see' : `${e(overseer(w, x.by)?.name ?? 'Nobody')} sees`} to it: ${yieldOf(w, x.by)} in the hundred comes in</small>` : ''}</td><td>+${n(x.coins)}</td></tr>`).join('')}<tr><td>Repairs and wages</td><td>−${n(up)}</td></tr><tr><th>A month brings</th><td>${low.month >= 0 ? '+' : '−'}${n(Math.abs(low.month))}</td></tr><tr><th>Lowest before the harvest</th><td>${n(low.low)}</td></tr></tbody></table><p>There is no standing tax. Money comes from what the town owns and what it charges. ${tally(n(g.labourDays), 'days')} of labour are owed to the town.</p>`, 'Coins are game values: one stands for ten sesterces.')}
    ${w.stats.priceHistory?.length > 1 ? section(`What grain has cost ${ask('bar:price', 'the price of grain')}`, chart(w.stats.priceHistory)) : ''}
    ${section('What it was spent on', spent.length ? `<ul class="pl-list">${spent.map(d => `<li>${e(PURPOSES[d.terms.purpose].name)}: ${tally(n(d.spent), 'coins')}, brought by ${e(nameOf(w, d.proposer))}</li>`).join('')}</ul>` : none('Nothing yet under a decree.'))}
    ${section('The public store', `<p><strong>${n(w.grain)}</strong> measures, of about five modii each.</p>${claims.length ? `<ul class="pl-list">${claims.map(([t, q]) => `<li>${e(t)}: ${n(q)}</li>`).join('')}</ul>` : ''}${army ? '<p>Rome may ask for some of it at any time.</p>' : ''}`)}
    ${section('Since the beginning', `<table class="pl-table"><tbody>${accountsToDate(w).map(([k, v]) => `<tr><td>${k}</td><td>${n(v)}</td></tr>`).join('')}</tbody></table>`)}
    ${section('Your family', `<p>${tally(n(purse(w).wealth), 'coins')}${purse(w).debt ? `, and ${n(purse(w).debt)} owed` : ''}. ${(k => k ? `${k} ${k === 1 ? 'farm' : 'farms'} in the family’s name.` : 'No farm in the family’s name.')(w.society.tenures.filter(t => t.owner === purse(w).id).length)}</p><button type="button" class="secondary" data-panel="estate">Your estate</button>`)}
    ${cargoes(w)}
    ${g.episodes.length ? section('Cargoes remembered', `<ul class="pl-list">${g.episodes.slice(-4).reverse().map(x => `<li>${date(w, x.day)}: ${n(x.lost)} lost to damp, ${tally(n(x.spent), 'coins')} paid, ${n(x.seed)} of seed owed, ${tally(n(x.missed), 'families')} missed${x.conflict ? ', and your family’s money in it' : ''}</li>`).join('')}</ul>`) : ''}</div>`;
}

// ── Posts, feasts, annals ──
const postRow = (w, p) => `<li><strong>${e(p.name)}</strong>${p.men ? `: ${n(p.men)}` : ''}${p.until ? `, until ${date(w, p.until)}` : ''}</li>`;
function postsPanel(w) {
  const r = posts(w);
  return `<div class="pl two"><p class="pl-lead">${r.threat ? `They come ${inDays(w, r.threat.arrives)}. ${tally(n(r.total), 'men')} would stand against them. <button type="button" class="pl-link" data-panel="raid">The alarm</button>.` : `If a band came today, ${tally(n(r.total), 'men')} would stand at the wall.`} Standing order: ${e(r.stand.toLowerCase())}.${w.activeLevy ? ` ${tally(n(w.activeLevy), 'men')} who would stand there are with the army, ${n(fromFarms(w))} of them from the farms.` : ''}</p>
    ${section('At the wall', `<ul class="pl-list">${r.wall.map(p => postRow(w, p)).join('')}</ul><button type="button" class="secondary" data-panel="realm:arms">Set the garrison and the gates</button>`, 'These are the men the fight itself counts.')}
    ${section('By night', `<ul class="pl-list">${r.night.map(p => postRow(w, p)).join('')}</ul><div class="pl-row"><button type="button" class="secondary" data-panel="quarter">Send a night crew</button><button type="button" class="secondary" data-panel="signals">Signal fires</button></div>`, 'One crew carries lamps, buckets and staves alike.')}</div>`;
}
/** How many feasts, or entries of the annals, are shown before the rest is folded. */
const SOON = 5;
function feastsPanel(w) {
  const f = feasts(w);
  return `<div class="pl"><p class="pl-lead">${f.office.person ? `${person(w, f.office.person)}, ${e(lower(f.office.office))}, sees to the rites.` : 'Nobody has charge of the rites.'}${f.last ? ` ${e(f.last.name)} were last given on ${date(w, f.last.day)}.` : ''}</p>
    ${f.ahead.length ? (list => `<ul class="pl-list">${list.slice(0, SOON).join('')}</ul>${list.length > SOON ? fold('Later in the year', `<ul class="pl-list">${list.slice(SOON).join('')}</ul>`) : ''}`)(f.ahead.map(x => `<li><strong>${e(x.name)}</strong> <small>${date(w, x.day)}</small><br>${e(x.scale)}${x.payer ? `. Paid by ${e(x.payer.replace(/^The /, 'the '))}` : ''}${x.president ? `. ${e(nameOf(w, x.president))} presides` : ''}.</li>`)) : none('The feasts of this town are its own, and the sources do not list them.')}
    <div class="pl-row"><button type="button" class="secondary" data-panel="realm:gods">Settle the festal year, or make a vow</button><button type="button" class="secondary" data-panel="stage">Give games</button></div></div>`;
}
const KIND = Object.freeze({ town: 'The town', rome: 'Rome and the wars', office: 'Offices', works: 'Works', departs: 'Departures', failure: 'Failures' });
function annalsPanel(w, state) {
  const all = annals(w), list = state.annal ? all.filter(x => x.kind === state.annal) : all, years = Map.groupBy(list.slice(0, 160), x => civilYear(civil(x.day, w.startYearBCE)));
  return `<div class="pl"><p class="pl-row">${[['', 'Everything'], ...Object.entries(KIND)].filter(([k]) => !k || all.some(x => x.kind === k)).map(([k, t]) => `<button type="button" class="secondary" data-annal="${k}" aria-pressed="${(state.annal ?? '') === k}">${t}</button>`).join('')}</p>
    ${[...years].map(([y, xs], i) => (i ? fold : section)(yearLabel(y), (list => `<ul class="pl-list">${list.slice(0, i ? list.length : SOON).join('')}</ul>${!i && list.length > SOON ? `<details><summary>Earlier in the year</summary><ul class="pl-list">${list.slice(SOON).join('')}</ul></details>` : ''}`)(xs.map(x => `<li><strong>${e(x.title)}</strong> <small>${date(w, x.day, true)}</small>${x.text ? `<br>${e(x.text)}` : ''}</li>`)))).join('') || none('Nothing worth writing down yet.')}</div>`;
}

// ── The country ──
/** The four fields of a district. Your own you always know; the others only when you have walked them. */
function fieldsOf(w, d, seen) {
  const shown = d.fields.map((f, i) => ({ f, i })).filter(({ f }) => seen || f.tenure === 'yours'); if (!shown.length) return '';
  return `<details class="pl-fields"><summary>${seen ? 'The fields' : 'Your own fields'}</summary><ul class="pl-list">${shown.map(({ f, i }) => fieldLine(w, d, f, i)).join('')}</ul></details>`;
}
function countryPanel(w) {
  const risk = harbourOf(w) ? WEATHER_RISK[monthOf(w.day)] : 0;
  return `<div class="pl"><p class="pl-lead">Most people of the town live out here. ${n(w.country.reduce((t, d) => t + Object.values(d.households).reduce((a, b) => a + b, 0), 0) * 4)} people, on farms you do not see from the wall.</p>
    <ul class="pl-districts">${w.country.map(d => { const r = reportOn(w, d), kinds = Object.entries(d.households).filter(([, q]) => q), all = kinds.reduce((t, [, q]) => t + q, 0) || 1; return `<li><header><strong>${e(d.name)}</strong><span>${d.daysFromTown ? `${d.daysFromTown} day${d.daysFromTown > 1 ? 's' : ''} away` : 'under the walls'}</span></header><div class="pl-bar" role="img" aria-label="${kinds.map(([k, q]) => counted(q, ...FARMS[k])).join(', ')}">${kinds.map(([k, q]) => `<i class="${k}" style="flex:${q}"></i>`).join('')}</div><p>${kinds.map(([k, q]) => counted(q, ...FARMS[k])).join(', ')}. ${all > 1 ? `${r.bread ? `Bread for about ${r.bread === 1 ? 'a month' : `${tally(r.bread, 'months')}`}` : 'Hardly any bread left'}; ${r.mood > 60 ? 'content' : r.mood > 40 ? 'grumbling' : 'bitter'}${d.debt ? `; they owe ${n(d.debt)}` : ''}.` : ''}${w.constitution.muster?.away[d.id] ? ` ${counted(w.constitution.muster.away[d.id], 'of its men is', 'of its men are')} with the army.` : ''} <small>${e(r.source)}</small></p>${order(w, { type: 'polity.inspect', district: d.id }, reaping(w) ? 'Stay for the harvest' : 'Ride out', { hint: upper(partsWord(visitParts(w, d))) })}${fieldsOf(w, d, r.seen)}</li>`; }).join('')}</ul>
    <p class="fine-print">Colours: citizen farms, new farms, older inhabitants, tenants, estates, families waiting for a plot. ${w.constitution.foreclosed ? `${counted(w.constitution.foreclosed, 'farm has', 'farms have')} passed to lenders. ` : ''}${w.constitution.left ? `${counted(w.constitution.left, 'family has', 'families have')} gone. ` : ''}${w.constitution.arrivals.town + w.constitution.arrivals.country ? `${counted(w.constitution.arrivals.town + w.constitution.arrivals.country, 'family is', 'families are')} still to come. ` : ''}${risk > 20 ? 'The sea is dangerous now.' : ''}</p></div>`;
}

// ── Leaving, ending, changing ──
/** Before you leave: who holds what, and what falls due. */
export function leavingPanel(w, places) {
  return `<div class="pl"><p class="pl-lead">While you are away you decide nothing here. Whoever is named below does.</p>${places.filter(p => p.way).map(p => { const l = leaving(w, p.way.days * 2 + 8), risk = p.way.danger ?? null; return `<details class="pl-other"><summary><b>${e(p.name)}</b> <span>${days(p.way.days)} there · ${tally(p.way.coins, 'coins')}${risk?.percent > 20 ? ` · ${risk.percent}% danger` : ''}</span></summary>
      <ol class="pl-legs">${(p.way.legs ?? []).map(x => `<li>${{ road: 'By road', sea: 'By sea', river: 'By river' }[x.mode]}: ${e(x.name)}, ${days(x.days)}</li>`).join('')}</ol>${risk ? `<p>The worst of it is ${e(risk.worst)}, for ${risk.cause}.</p>` : ''}
      <p>You could be back about ${date(w, l.back)}. ${l.held.length ? l.held.map(h => `${e(h.office)}: ${h.name ? `<b>${e(h.name)}</b> acts alone` : '<b>nobody</b> acts'}`).join('. ') + '.' : 'You hold no office.'}</p>${l.due.length ? `<p>Falls due meanwhile: ${l.due.map(c => e(view(w, c)?.title ?? '')).join('; ')}.</p>` : '<p>Nothing of yours falls due meanwhile.</p>'}${l.votes.length ? `<p>The town votes meanwhile for ${l.votes.map(e).join(', ').toLowerCase()}.</p>` : ''}${l.mandates.length ? '' : '<p>Nobody has instructions from you.</p>'}${order(w, { type: 'visit.go', to: placeId(w, p.to) }, `Leave for ${e(p.name)}`, { kind: 'cta plain', hint: 'Your family pays for the journey' })}</details>`; }).join('')}
    <p class="fine-print">${places.some(p => p.to === ROME) ? 'To be heard in the senate you need letters from the town (a decree for envoys), a friend to bring you in, and time to wait.' : ''}</p></div>`;
}
/** One page when the government changes: what ended and what began. */
export function phasePanel(w) {
  const c = w.constitution.changes.at(-1), rec = recordOf(w), t = rec.transitions.find(x => x.from === c.from && x.to === c.to), before = rec.phases[c.from], now = rec.phases[c.to], gone = before.offices.filter(id => !now.offices.includes(id)), fresh = now.offices.filter(id => !before.offices.includes(id));
  return `<div class="pl"><p class="pl-lead"><strong>${e(before.name)}</strong> is over. Now: <strong>${e(now.name)}</strong>.</p>${c.ahead ? `<p>This is ahead of the record: the sources place it around ${t.recordedAroundBCE} BCE.</p>` : ''}${gone.length ? `<p>Gone: ${gone.map(id => e(rec.offices[id].title.text ?? rec.offices[id].title.generic)).join(', ')}.</p>` : ''}${fresh.length ? `<p>New: ${fresh.map(id => `${e(titleOf(w, id))} (${holdersOf(w, id).map(h => e(nameOf(w, h.holder))).join(', ') || 'empty'})`).join('; ')}.</p>` : ''}<p>${yourOffices(w).length ? `You are ${e(yourOffices(w).map(o => titleIn(w, o)).join(' and '))}.` : c.lost.length ? 'Your own office went with it. Your land, your friends and your name remain.' : 'You hold no office in it.'}</p>${mark(t?.evidence, w)}${changedBlock(w)}<div class="pl-choices"><button type="button" class="cta" data-panel="position">Your position</button><button type="button" class="secondary" data-panel="government">See who decides now</button></div></div>`;
}
/** The end, with its causes and the people in it, and what may still follow. */
/** What a life in this town has left so far: offices, works, votes and freed people, as others would list them. */
export function rememberedPanel(w) {
  const g = w.constitution, kin = w.people.filter(p => p.household === HOUSE), mine = new Set(kin.map(p => p.id)), decrees = g.decrees.filter(d => mine.has(d.proposer)), known = knownFor(w);
  const held = kin.map(p => [p, [...new Set([...p.past, ...officesOf(w, p.id)])]]).filter(([, list]) => list.length), works = g.contracts.filter(x => x.state === 'done' && decrees.some(d => d.id === x.decree)), words = g.leaders.reduce((n, l) => [n[0] + l.kept, n[1] + l.broken], [0, 0]);
  const lines = [
    ...held.map(([p, list]) => `<strong>${e(p.name)}</strong>${p.id === you(w) ? ' (you)' : ''}: ${e(list.map(o => titleIn(w, o)).join(', '))}.`),
    known.length && `People call you ${known.map(k => KNOWN[k].name).join(' and ')}.`,
    decrees.length && `${decrees.length} decree${decrees.length === 1 ? '' : 's'} passed on a motion of your house.`,
    works.length && `Built and approved on your motion: ${e([...new Set(works.map(x => lower(getContent(w).buildings[x.building].name)))].join(', '))}.`,
    words[0] + words[1] && `Your word to the neighbours: kept ${words[0]}, broken ${words[1]}.`,
    w.familia?.freed && `${w.familia.freed} ${w.familia.freed === 1 ? 'person walks' : 'people walk'} free who served your house as slaves.`,
    w.constitution.convictions && 'A court has found against you.',
  ].filter(Boolean);
  return lines.length ? `<div class="pl">${section('What there is to say of you', `<ul class="pl-list">${lines.map(x => `<li>${x}</li>`).join('')}</ul>`)}</div>` : '';
}
export function fatePanel(w) {
  const f = w.fate, x = f.town ?? f.house;
  return `<div class="pl"><p class="pl-lead"><strong>${e(FATES[x.kind] ?? 'It is over')}.</strong> ${e(x.text)}</p>${x.causes.length ? section('How it came to this', `<ol class="pl-list">${x.causes.map(c => `<li>${e(c)}</li>`).join('')}</ol>`) : ''}${x.people.length ? `<p>${e(x.people.join(', '))} had a part in it.</p>` : ''}<div class="pl-choices">${mayGoOn(w) ? order(w, { type: 'polity.fate', on: true }, f.house ? 'Go on under another roof' : 'Lead the survivors to Rome', { kind: 'cta' }) : ''}${f.over ? '' : order(w, { type: 'polity.fate', on: false }, 'Let the story end here')}</div></div>`;
}
/** The page before the first day: who you are, what is yours to decide, and whose word you need for the rest. */
/** What an office lets you decide, what you may put to others, and what you must ask somebody else for. */
function inYourHands(w) {
  const me = you(w), names_ = list => list.slice(0, 4).map(affairIn).join('; '), alone = AFFAIRS.filter(a => rights(w, me, a).alone), brings = AFFAIRS.filter(a => !alone.includes(a) && rights(w, me, a).propose), sees = AFFAIRS.filter(a => !alone.includes(a) && !brings.includes(a) && rights(w, me, a).carry), asks = AFFAIRS.filter(a => ![...alone, ...brings, ...sees].includes(a) && affairs(w)[a].propose.some(id => isOffice(w, id)));
  return [alone.length && `You decide alone: ${names_(alone)}.`, brings.length && `You may bring before ${assembled(w)}: ${names_(brings)}.`, sees.length && `You can only ask for these, and carry them out once they are decided: ${names_(sees)}.`, asks.length && `Somebody else brings and settles: ${names_(asks)}.`].filter(Boolean).join(' ');
}
export function firstLines(w) {
  const rec = recordOf(w), me = you(w), town = w.population, land = w.country.reduce((t, d) => t + Object.values(d.households).reduce((a, b) => a + b, 0), 0) * 4;
  return [`You are ${nameOf(w, me)}: ${rec.player.role.replace(/^(A|An|The)\b/, x => x.toLowerCase())}. ${rec.summary}`,
    yourOffices(w).length ? inYourHands(w) : 'No office is yours. You have land, a name and a place at some tables, and others decide.',
    `${tally(n(town), 'people')} live inside the walls and some ${n(land)} on the land around.`];
}
export const roleOf = w => recordOf(w).player.role;
/** The chip in the header: what you are, and what waits. */
export function officeLine(w) { const held = yourOffices(w), poll = nextPoll(w); return { held: held.map(o => titleOf(w, o)).join(' · ') || 'No office', vote: poll ? `${titleOf(w, poll.office)}: vote ${inDays(w, poll.day)}` : voters(w) ? 'No vote is due' : `${titleOf(w, councilId(w) ?? phaseOf(w).bodies[0])} decides`, waiting: openCases(w).filter(c => isYours(w, c)).length }; }
/** How many sections of each page stand open: what needs you today. The rest is folded under its heading. */
const OPEN = Object.freeze({ day: 1, desk: 2, government: 2, faces: 2, familia: 1, estate: 1, books: 1, country: 1, posts: 2, feasts: 9, annals: 1, raid: 9, position: 9 });
export function polityPanel(w, key, state = {}) { return foldRest({ day: dayPanel, position: positionPanel, desk: deskPanel, government: governmentPanel, faces: facesPanel, familia: familiaPanel, estate: estatePanel, books: booksPanel, country: countryPanel, business: businessPanel, raid: w => raidPanel(w, (x, c) => card(x, c, null, c.kind !== 'petition')), posts: postsPanel, feasts: feastsPanel, annals: annalsPanel }[key](w, state), OPEN[key] ?? 9); }
export { mark, yearNow };
