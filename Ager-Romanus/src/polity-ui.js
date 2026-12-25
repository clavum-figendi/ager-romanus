// The screens of a governed town: the day, the desk, the people, the books, and who decides what. They read the
// campaign and hand back orders; nothing here changes it, and no rule is repeated here: a button is grey because the
// same check that would refuse the order has refused it, and it says why.
import { escapeHTML as e, number as n, dateLabel } from './view.js';
import { ico } from './icons.js';
import { validateCommand } from './sim.js';
import { monthlyUpkeep } from './civic-costs.js';
import { ROME } from './visit.js';
import { danger, monthOf, harbourOf, WEATHER_RISK } from './seaways.js';
import { source, supply } from './polity/dealers.js';
import { AFFAIRS, AFFAIR_NAMES, HOUSE, SOURCES, affairs, bodyDef, councilId, dutiesNow, holdersOf, inTown, isOffice, nameOf, officeDef, personOf, phaseOf, recordOf, rights, titleOf, voters, whoDecides, yearNow, you, yourOffices } from './polity/state.js';
import { INTERESTS, KINDS, ageOf, debtsOf, tie } from './polity/people.js';
import { PURPOSES } from './polity/purposes.js';
import { forecast, left, opinion } from './polity/decrees.js';
import { eligible, units, why } from './polity/government.js';
import { PARTS, REPORTS, SCOPES, agents, isYours, mayspeak, openCases, sentence, view } from './polity/desk.js';
import { KINDS as FARMS, reportOn, wanted } from './polity/country.js';
import { income } from './polity/revenue.js';
import { MOOD, TERMS, jobOf, rodHolder, taxOf, valueOf } from './polity/familia.js';
import { FAMINE, FATES, mayGoOn } from './polity/fates.js';
import { leaving, monthlyLines, purse } from './polity/index.js';

const TITLES = Object.freeze({ day: ['clepsydra', 'The day', 'Where you are, who is waiting, what fits before dark'], desk: ['petition', 'The desk', 'Matters that need you, and those that belong to others'], government: ['council', 'Who decides', 'Offices, votes and proposals'], faces: ['people', 'Faces', 'Whom you know, what they want and who owes whom'], familia: ['domus', 'Your household', 'The people who live under your roof'], books: ['coin', 'The books', 'Money, stores and claims on them'], country: ['estate', 'The country', 'Farms, market days and the bailiff’s word'] });
export const POLITY_PANELS = Object.freeze(Object.keys(TITLES));
export const polityTitle = key => TITLES[key];
const LABEL = Object.freeze({ attested: ['●', 'Attested', 'A source says so for this town and time'], inferred: ['◐', 'Inferred', 'Worked out from other towns or later sources'], invented: ['○', 'Invented', 'Made up for the game'] });
/** The mark of how firmly something is known, with its source behind it. */
export function mark(ev) {
  if (!ev) return ''; const [sign, word, text] = LABEL[ev.label], from = ev.from ? ` From ${ev.from.town}, ${ev.from.yearBCE} BCE${ev.from.why ? `: ${ev.from.why}` : ''}` : '';
  const sources = (ev.sources ?? []).map(id => SOURCES[id]).filter(Boolean);
  return `<details class="pl-mark ${ev.label}"><summary aria-label="${word}${ev.disputed ? ', disputed' : ''}: show why"><span aria-hidden="true">${sign}</span>${ev.disputed ? '<b title="Disputed">?</b>' : ''}</summary><p><strong>${word}${ev.disputed ? ', and disputed' : ''}.</strong> ${text}.${e(from)} ${e(ev.note ?? '')} ${sources.map(s => `<a href="${e(s.url)}" target="_blank" rel="noopener noreferrer">${e(s.cite)}</a>`).join('; ')}</p></details>`;
}
const date = (w, day) => e(dateLabel(day, w.startYearBCE).split(' · ')[0]);
const inDays = (w, day) => { const d = day - w.day; return d <= 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${n(d)} days`; };
/** A button that gives an order. Refused orders stay visible, grey, with the reason beneath. */
function order(w, command, label, { kind = 'secondary', hint = '' } = {}) {
  const r = validateCommand(w, command);
  return `<span class="pl-do"><button type="button" class="${kind}" data-order="${e(JSON.stringify(command))}" ${r.ok ? '' : `aria-disabled="true" data-refused="${e(r.message ?? r.code)}"`}>${label}</button>${!r.ok ? `<small class="pl-why">${e(r.message ?? r.code)}</small>` : hint ? `<small>${hint}</small>` : ''}</span>`;
}
const feeling = v => v >= 45 ? 'a friend' : v >= 15 ? 'well disposed' : v > -15 ? 'neither one nor the other' : v > -45 ? 'cool' : 'an enemy';
const standingWord = v => v >= 70 ? 'highly thought of' : v >= 55 ? 'respected' : v >= 40 ? 'of ordinary name' : v >= 25 ? 'talked about' : 'in bad odour';
const person = (w, id) => { const p = personOf(w, id); return p ? `<button type="button" class="pl-name" data-face="${e(id)}">${e(p.name)}</button>` : e(titleOf(w, id)); };
const owner = (w, id) => personOf(w, id) ? person(w, id) : e(titleOf(w, id));
const section = (title, body, note = '') => `<section class="pl-block"><h3>${title}</h3>${note ? `<p class="fine-print">${note}</p>` : ''}${body}</section>`;
const none = text => `<p class="pl-none">${text}</p>`;

// ── The day ──
const NAMED = Object.freeze({ 'civic.speech': 'A speech', 'games.open': 'The games', 'battle.fight': 'The wall', 'polity.propose': 'You bring a proposal', 'polity.ask': 'A favour asked', 'polity.persuade': 'A word before the vote', 'polity.canvass': 'A round among the voters', 'polity.inspect': 'A district', 'polity.case': 'A matter', 'polity.mandate': 'Instructions', 'polity.block': 'A veto', build: 'A contractor', decide: 'A hearing', field: 'Your fields', furrow: 'Your fields', 'society.resolveDispute': 'A lawsuit', 'caller.deal': 'A dealer', 'envoy.receive': 'Envoys', 'civic.answer': 'A hearing', 'civic.case': 'A hearing' });
const daysAhead = (w, day) => { const mine = w.agenda.filter(a => a.person === you(w) && a.day === day); return PARTS.map((name, i) => { const a = mine.find(x => x.part <= i && i < x.part + x.parts); return `<li class="${a ? 'taken' : 'free'}"><span>${name}</span><b>${a ? e(a.caseId ? w.desk.cases.find(c => c.id === a.caseId) ? view(w, w.desk.cases.find(c => c.id === a.caseId))?.title ?? NAMED[a.act] : NAMED[a.act] ?? 'Business' : NAMED[a.act] ?? 'Business') : 'Free'}</b></li>`; }).join(''); };
const steward = w => w.people.find(p => p.roles.includes('steward')) ?? null;
/** What your steward says first in the morning: the one thing that will bite soonest. */
export function morning(w) {
  const g = w.constitution, yours = openCases(w).filter(c => isYours(w, c)).sort((a, b) => a.due - b.due), h = hunger(w), chest = lowest(w);
  if (g.famine >= 4) return FAMINE[g.famine];
  if (yours[0]?.due - w.day <= 3) return `“${view(w, yours[0]).title}” cannot wait. After that it is settled without you.`;
  if (h.short) return h.text;
  if (chest.low < 0) return `At this rate the chest is empty ${inDays(w, chest.day)}.`;
  const poll = nextPoll(w); if (poll && poll.day - w.day < 40) return `They vote for ${titleOf(w, poll.office).toLowerCase()} ${inDays(w, poll.day)}. You have not been round to everybody.`;
  if (!yourOffices(w).length) return 'Nobody is waiting for you as a magistrate. Your farms, your friends and the council are still yours.';
  if (yours[0]) return `There is time, but “${view(w, yours[0]).title}” is waiting.`;
  return 'Nothing presses. It would be a good day to look at something nobody has asked you to look at.';
}
export function nextPoll(w) { return Object.entries(w.constitution.offices).filter(([id]) => ['election', 'meeting'].includes(officeDef(w, id).filledBy)).flatMap(([office, list]) => list.filter(h => h.until !== null).map(h => ({ office, day: h.until }))).sort((a, b) => a.day - b.day)[0] ?? null; }
/** The lowest the chest will stand before the harvest, on present income and upkeep. */
function lowest(w) { const month = income(w).reduce((t, x) => t + x.coins, 0) - upkeep(w), until = 150 - w.day % 360 > 0 ? 150 - w.day % 360 : 510 - w.day % 360, months = Math.floor(until / 30); return { low: Math.min(w.treasury, w.treasury + month * months), day: month < 0 ? w.day + Math.floor(w.treasury / -month) * 30 : w.day, month }; }
const upkeep = monthlyUpkeep;
function dayPanel(w) {
  const me = you(w), here = inTown(w, me), v = w.peers.visit, mine = openCases(w).filter(c => isYours(w, c)).sort((a, b) => a.due - b.due), others = openCases(w).filter(c => mayspeak(w, c)).sort((a, b) => a.due - b.due), far = [...w.country].sort((a, b) => a.lastSeen - b.lastSeen || b.daysFromTown - a.daysFromTown)[0], s = steward(w), letter = monthlyLines(w), ahead = w.agenda.filter(a => a.person === me && a.day > w.day).sort((a, b) => a.day - b.day);
  const held = yourOffices(w).map(o => titleOf(w, o));
  return `<div class="pl pl-day"><p class="pl-lead"><strong>${e(personOf(w, me)?.name ?? '')}</strong>, ${held.length ? e(held.join(' and ').toLowerCase()) : 'without office'}, ${standingWord(personOf(w, me)?.standing ?? 40)}. ${here ? 'You are in town.' : v?.home === null ? `You are away: ${w.day < v.arrive ? `there ${inDays(w, v.arrive)}` : 'you have arrived'}.` : `You are on the way home, there ${inDays(w, v?.home ?? w.day)}.`}</p>
    <ol class="pl-parts" aria-label="The parts of today">${daysAhead(w, w.day)}</ol>
    <div class="pl-morning">${s ? `<p><strong>${e(s.name)}, your steward.</strong> ${e(morning(w))}</p>` : `<p>${e(morning(w))}</p>`}
      ${mine[0] ? `<p><strong>At the door.</strong> <button type="button" class="pl-link" data-panel="desk">${e(view(w, mine[0]).title)}</button>${mine.length > 1 ? `, and ${mine.length - 1} more` : ''}.</p>` : ''}
      ${letter[0] ? `<p><strong>A letter.</strong> ${e(letter[0])}</p>` : ''}</div>
    ${here ? section('Where do you go?', `<div class="pl-choices">
      ${mine[0] ? order(w, { type: 'polity.case', case: mine[0].id, way: 'go', option: '', person: '' }, `See for yourself: ${e(view(w, mine[0]).title.toLowerCase())}`, { hint: 'Two parts of the day' }) : ''}
      ${others[0] ? order(w, { type: 'polity.case', case: others[0].id, way: 'go', option: '', person: '' }, `Look in on ${isOffice(w, others[0].owner) || !personOf(w, others[0].owner) ? 'the council' : e(nameOf(w, others[0].owner))}: ${e(view(w, others[0]).title.toLowerCase())}`, { hint: 'Two parts of the day' }) : ''}
      ${order(w, { type: 'polity.inspect', district: far.id }, `Ride out to ${e(far.name)}`, { hint: far.daysFromTown ? 'The whole day' : 'Two parts of the day' })}
      <span class="pl-do"><button type="button" class="secondary" data-panel="journeys">Leave town</button><small>First see what falls due meanwhile</small></span></div>`) : ''}
    ${section('Until something needs you', `<div class="pl-choices"><button type="button" class="cta" data-action="quiet-days">${ico('play', 20)}Let the days pass</button></div>`, 'Time stops when a matter reaches you, a vote comes or somebody dies.')}
    ${ahead.length ? section('Promised already', `<ul class="pl-list">${ahead.slice(0, 5).map(a => `<li>${date(w, a.day)}: ${e(NAMED[a.act] ?? 'Business')}</li>`).join('')}</ul>`) : ''}
    ${dutiesNow(w).length ? section('What the town owes', `<ul class="pl-list">${dutiesNow(w).map(d => `<li><strong>${e(d.name)}</strong>, to ${e(nameOf(w, d.owedTo).replace(/^The /, 'the '))}. ${e(d.terms)} ${mark(d.evidence)}</li>`).join('')}</ul>`) : ''}</div>`;
}

// ── The desk ──
const price = o => [o.coins > 0 && `${o.coins} coins`, o.coins < 0 && `brings ${-o.coins} coins`, o.grain > 0 && `${o.grain} grain`, o.family > 0 && `${o.family} from your family`].filter(Boolean).join(', ');
function optionRow(w, c, o, way, person_ = '') { return order(w, { type: 'polity.case', case: c.id, way, option: o.id, person: person_ }, e(o.label), { kind: way === 'decide' ? 'cta plain' : 'secondary', hint: e([o.text, o.label.includes('·') ? '' : price(o)].filter(Boolean).join(' ')) }); }
function card(w, c, state) {
  const v = view(w, c); if (!v) return ''; const mine = isYours(w, c), sendable = agents(w).slice(0, 8);
  return `<article class="pl-card ${v.grave ? 'grave' : ''}" id="${c.id}"><header><h4>${e(v.title)}</h4><p>${e(v.place ?? c.place)} · ${mine ? 'settled without you' : 'settled'} <b>${inDays(w, c.due)}</b></p></header>
    <p>${e(v.text)}</p><p class="pl-fall"><strong>If you do nothing:</strong> ${e(v.fallback)}</p>${mine ? '' : `<p class="pl-owner">It is for ${owner(w, c.owner)}.${c.word ? ` You have asked for: ${e(v.options.find(o => o.id === c.word.option)?.label ?? '')}.` : ''}</p>`}
    <div class="pl-choices">${v.options.map(o => optionRow(w, c, o, mine ? 'decide' : 'write')).join('')}</div>
    <div class="pl-ways">${order(w, { type: 'polity.case', case: c.id, way: 'go', option: '', person: '' }, 'Go and see', { hint: 'Two parts of the day' })}
      ${sendable.length ? `<form class="pl-form" data-order-form="polity.case" data-case="${c.id}" data-way="send"><label>Send <select name="person">${sendable.map(p => `<option value="${e(p.id)}">${e(p.name)}</option>`).join('')}</select></label>${mine ? '<input type="hidden" name="option" value="">' : `<label>to ask for <select name="option"><option value="">what is true</option>${v.options.map(o => `<option value="${e(o.id)}">${e(o.label)}</option>`).join('')}</select></label>`}<button class="secondary">Send</button></form>` : ''}</div>
    <details ${state?.open === c.id ? 'open' : ''}><summary>What is known, and from whom</summary>${c.facts.length ? `<ul class="pl-list">${c.facts.map(f => `<li>${e(f.claim)} <small>${f.seenBy ? `${f.seenBy === you(w) ? 'You saw it' : `Seen by ${e(nameOf(w, f.seenBy))}`}, ${date(w, f.day)}` : f.heardFrom ? `Heard from ${e(nameOf(w, f.heardFrom))}` : 'Hearsay'}</small></li>`).join('')}</ul>` : none('Nobody has looked into it.')}
      ${c.witnesses.length ? `<p>Who is in it: ${c.witnesses.map(id => person(w, id)).join(', ')}.</p>` : ''}${c.log?.length ? `<p>So far: ${c.log.map(l => `${e(nameOf(w, l.by))}, ${date(w, l.day)}`).join('; ')}.</p>` : ''}<p>${c.affair === 'house' ? 'It is your family’s own business.' : `The affair: ${e(AFFAIR_NAMES[c.affair] ?? c.affair)}. Decided by ${e(whoDecides(w, AFFAIRS.includes(c.affair) ? c.affair : 'spend'))}.`}</p>${v.source ? `<p class="fine-print">${e(v.source)}</p>` : ''}</details></article>`;
}
function deskPanel(w, state) {
  const mine = openCases(w).filter(c => isYours(w, c)).sort((a, b) => (view(w, b)?.grave ?? 0) - (view(w, a)?.grave ?? 0) || a.due - b.due), others = openCases(w).filter(c => !isYours(w, c)).sort((a, b) => a.due - b.due), shown = state.all ? mine : mine.slice(0, 3), done = w.desk.cases.filter(c => c.state === 'settled' && c.outcome?.option).slice(-5).reverse();
  return `<div class="pl">${section(mine.length ? `For you: ${mine.length}` : 'Nothing is waiting for you', shown.map(c => card(w, c, state)).join('') + (mine.length > shown.length ? `<button type="button" class="secondary" data-desk-all>Show ${mine.length - shown.length} more</button>` : ''))}
    ${others.length ? section('For others', others.map(c => `<details class="pl-other"><summary><b>${e(view(w, c)?.title ?? '')}</b> <span>${personOf(w, c.owner) ? e(nameOf(w, c.owner)) : e(titleOf(w, c.owner))} · ${inDays(w, c.due)}</span></summary>${card(w, c, state)}</details>`).join(''), 'They settle these whether you look or not. You may write, send somebody, or go.') : ''}
    ${section('People who act for you', mandates(w))}
    ${done.length ? section('Settled lately', `<ul class="pl-list">${done.map(c => { const v = view(w, c), o = v?.options.find(x => x.id === c.outcome.option); return `<li>${e(v?.title ?? (c.data.kind ? c.data.kind.replaceAll('-', ' ').replace(/^./, x => x.toUpperCase()) : ''))}: ${e(o?.label ?? c.outcome.option.replaceAll('-', ' '))}. <small>${e(c.outcome.decidedBy === you(w) ? 'You' : nameOf(w, c.outcome.decidedBy))}, ${date(w, c.outcome.day)}</small></li>`; }).join('')}</ul>`) : ''}</div>`;
}
function mandates(w) {
  const list = agents(w), scopes = SCOPES.filter(s => ['estate', 'house'].includes(s) || rights(w, you(w), s).carry || rights(w, you(w), s).decides);
  return `${w.desk.mandates.map(m => `<div class="pl-mandate"><p>${e(sentence(w, m))}</p>${m.log.length ? `<p class="fine-print">Lately: ${m.log.slice(-3).map(l => `${e(l.option.replaceAll('-', ' '))} (${date(w, l.day)})`).join('; ')}.</p>` : ''}${order(w, { type: 'polity.revoke', id: m.id }, 'End it')}</div>`).join('') || none('Nobody. What you do not see to yourself goes to a fellow holder, or lapses.')}
    ${list.length ? `<details><summary>Leave something to somebody</summary><form class="pl-form stacked" data-order-form="polity.mandate"><label>Who <select name="to">${list.map(p => `<option value="${e(p.id)}">${e(p.name)}${jobOf(p) && p.roles.includes('household') ? `, ${e(jobOf(p))}` : ''}</option>`).join('')}</select></label>
      <label>What <select name="scope">${scopes.map(s => `<option value="${s}">${s === 'estate' ? 'Your land' : s === 'house' ? 'Callers at your door' : e(AFFAIR_NAMES[s])}</option>`).join('')}</select></label><label>Spend at most <input name="ceiling" type="number" inputmode="numeric" min="0" max="10000" value="80"> coins at a time</label><label>Leave <input name="reserve" type="number" inputmode="numeric" min="0" max="100000" step="100" value="800"> grain untouched</label>
      <label>And he <select name="report">${Object.entries(REPORTS).map(([k, t]) => `<option value="${k}"${k === 'above-loss' ? ' selected' : ''}>${e(t)}</option>`).join('')}</select></label><button class="cta plain">Give the instruction</button></form></details>` : ''}`;
}

// ── Who decides ──
const names = (w, ids) => ids.length ? ids.map(id => e(titleOf(w, id))).join(', ') : '<i>nobody</i>';
function motionCard(w, m) {
  const p = PURPOSES[m.terms.purpose], id = affairs(w)[m.affair].decide[m.at], me = you(w), votes = rights(w, me, m.affair).votes || rights(w, me, m.affair).decides, list = w.people.filter(x => x.id !== me && x.id !== m.proposer && x.where === 'town' && x.roles.includes(bodyDef(w, id)?.kind === 'council' ? 'council' : 'broker')).map(x => ({ x, v: opinion(w, x, m) })).sort((a, b) => Math.abs(a.v) - Math.abs(b.v)).slice(0, 6);
  return `<article class="pl-card"><header><h4>${e(p.name)}</h4><p>Brought by ${owner(w, m.proposer)} · before ${e(titleOf(w, id).replace(/^The /, 'the '))}</p></header><p>${e(p.text)} ${m.budget ? `${n(m.budget)} coins${m.fund === 'family' ? ', from the proposer’s family' : ''}.` : ''} ${m.terms.limit ? `${n(m.terms.limit)} grain.` : ''}</p><p><strong>${e(forecast(w, m))}</strong></p>
    ${votes && m.proposer !== me ? `<div class="pl-choices">${order(w, { type: 'polity.vote', motion: m.id, yes: true }, m.pledges[me] > 0 ? '✓ You speak for it' : 'Speak for it')}${order(w, { type: 'polity.vote', motion: m.id, yes: false }, m.pledges[me] < 0 ? '✓ You speak against it' : 'Speak against it')}</div>` : ''}
    ${list.length ? `<details><summary>Who could be moved</summary><ul class="pl-people">${list.map(({ x, v }) => `<li>${person(w, x.id)}<small>${e(INTERESTS[x.interest])} · leans ${v > 0 ? 'for' : v < 0 ? 'against' : 'neither way'}</small><span class="pl-row">${[['reason', 'Reason with him'], ['promise', 'Promise a vote'], ['favour', 'Call in a favour'], ['gift', 'A gift']].map(([how, label]) => order(w, { type: 'polity.persuade', motion: m.id, person: x.id, how, against: m.pledges[me] < 0 }, label.replace('him', x.sex === 'f' ? 'her' : 'him'))).join('')}</span></li>`).join('')}</ul></details>` : ''}</article>`;
}
function proposals(w, state) {
  const me = you(w), byAffair = Map.groupBy(Object.entries(PURPOSES).filter(([, p]) => affairs(w)[p.affair].decide.length && affairs(w)[p.affair].propose.length), ([, p]) => p.affair), chosen = state.purpose && PURPOSES[state.purpose] && affairs(w)[PURPOSES[state.purpose].affair].decide.length ? state.purpose : byAffair.values().next().value?.[0][0], p = PURPOSES[chosen]; if (!p) return none('Nothing can be proposed here. Others decide.');
  const own = rights(w, me, p.affair).propose, bringers = affairs(w)[p.affair].propose.flatMap(id => isOffice(w, id) ? holdersOf(w, id).map(h => h.holder) : w.people.filter(x => x.roles.includes('council')).map(x => x.id)).filter((x, i, all) => x !== me && all.indexOf(x) === i && inTown(w, x)).slice(0, 12), member = personOf(w, me)?.roles.includes('council');
  return `<form class="pl-form stacked" data-order-form="${own ? 'polity.propose' : 'polity.ask'}"><label>Matter <select name="purpose" data-purpose>${[...byAffair].map(([a, list]) => `<optgroup label="${e(AFFAIR_NAMES[a])}">${list.map(([id, x]) => `<option value="${id}"${id === chosen ? ' selected' : ''}>${e(x.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>
    <p>${e(p.text)} Decided by ${e(whoDecides(w, p.affair))}.</p><label>Coins <input name="budget" type="number" inputmode="numeric" min="0" max="${p.budget * 4}" value="${p.budget}"></label><label>Grain <input name="limit" type="number" inputmode="numeric" min="0" max="${Math.max(1, p.grain) * 4}" value="${p.grain}"></label>
    <label>Paid by <select name="fund"><option value="public">the town</option>${member || own ? '<option value="family">your family</option>' : ''}</select></label>${own ? '' : `<label>Ask <select name="person">${bringers.map(id => `<option value="${e(id)}">${e(nameOf(w, id))}</option>`).join('')}</select> to bring it</label>`}
    <button class="cta plain" ${!own && !bringers.length ? 'disabled' : ''}>${own ? 'Propose it' : 'Ask him'}</button><small>One part of the day. ${own ? '' : 'You have not the right to bring this yourself; you will owe him a good turn.'}</small></form>`;
}
function decreeRow(w, d) { const p = PURPOSES[d.terms.purpose], l = left(d); return `<li><strong>${e(p.name)}</strong> <span>${d.budget ? `${n(d.spent)} of ${n(d.budget)} coins` : 'no money'}${d.terms.limit ? `, ${n(d.terms.used)} of ${n(d.terms.limit)} grain` : ''}, until ${date(w, d.until)}</span><br><small>Brought by ${e(nameOf(w, d.proposer))}${d.fund === 'family' ? ', at his own cost' : ''}. ${l.coins || l.grain || !d.budget ? '' : 'Spent.'}</small>${rights(w, you(w), d.affair).block && !d.spent ? order(w, { type: 'polity.block', decree: d.id }, 'Forbid it') : ''}</li>`; }
function officeRow(w, id) {
  const o = officeDef(w, id), list = holdersOf(w, id), other = o.title.candidates?.length ? ` <small>or ${e(o.title.candidates.join(', '))}</small>` : '';
  return `<li><div><strong>${e(titleOf(w, id))}</strong>${other} ${mark(o.evidence)}</div>${list.length ? list.map(h => `<p>${person(w, h.holder)}${h.until ? ` <small>until ${date(w, h.until)}</small>` : ''}${h.acts.length ? ` <small>· has done: ${h.acts.slice(0, 3).map(a => e(PURPOSES[a.act]?.name.toLowerCase() ?? a.act.replace(/^[a-z]+\./, '').replaceAll('-', ' '))).join(', ')}</small>` : h.aims.length && h.holder !== you(w) ? ` <small>· means to see to ${h.aims.map(a => e(PURPOSES[a].name.toLowerCase())).join(', ')}</small>` : ''}</p>`).join('') : '<p><i>Empty</i></p>'}<small>${{ election: 'Elected', meeting: 'Chosen at the meeting', appointment: 'Appointed', commission: 'Sent by commission', hire: 'Hired' }[o.filledBy] ?? 'Chosen'}${o.term.kind === 'years' ? `, for ${o.term.years === 1 ? 'a year' : `${o.term.years} years`}` : o.term.kind === 'every' ? `, every ${o.term.years} years` : ''}.${o.requires.length ? ` Only after ${o.requires.map(r => e(titleOf(w, r).toLowerCase())).join(' and ')}.` : ''}</small></li>`;
}
function polls(w) {
  const mine = w.people.filter(p => p.household === HOUSE && !p.roles.includes('household') && p.sex === 'm'), open = phaseOf(w).offices.filter(id => ['election', 'meeting'].includes(officeDef(w, id).filledBy)), last = w.constitution.polls.slice(-4).reverse(); if (!open.length) return '';
  const next = nextPoll(w);
  return section('Standing for office', `${next ? `<p>The next vote is for ${e(titleOf(w, next.office).toLowerCase())}, ${inDays(w, next.day)}.</p>` : ''}${open.map(id => `<div class="pl-stand"><strong>${e(titleOf(w, id))}</strong> ${w.constitution.standing[id] ? `<span>${w.constitution.standing[id] === 'nobody' ? 'Your house stands aside' : `${e(nameOf(w, w.constitution.standing[id]))} will stand`}</span>` : ''}<span class="pl-row">${mine.filter(p => eligible(w, p, id)).slice(0, 3).map(p => order(w, { type: 'polity.stand', office: id, person: p.id }, `${e(p.name.split(' ')[0])} stands`)).join('')}${order(w, { type: 'polity.stand', office: id, person: 'nobody' }, 'Nobody of ours')}</span></div>`).join('')}`, 'Whoever you name stands. If you name nobody, you stand yourself for the next step open to you. Men bring their friends to the vote, and that settles most of it.')
    + (last.length ? section('How the votes went', last.map(r => { const ours = r.order.find(o => personOf(w, o.person)?.household === HOUSE); return `<details class="pl-poll"><summary>${e(titleOf(w, r.office))}, ${date(w, r.day)}: ${r.order.slice(0, r.seats).map(o => e(o.name)).join(' and ')}</summary><ol>${r.order.map(o => `<li>${e(o.name)}: ${o.units} of ${r.groups}</li>`).join('')}</ol><p>${e(ours ? why(w, r, ours.person) : `${r.names.map(x => x.name).join(', ')} moved the most men.`)}</p></details>`; }).join(''), 'Ten voting groups are assumed. No source says how these towns voted.') : '')
    + section('The ten groups', `<table class="pl-table"><thead><tr><th>Group</th><th>Voters</th><th>Would come today</th></tr></thead><tbody>${units(w).map(u => `<tr><td>${e(u.name)}</td><td>${n(u.men)}</td><td>${n(u.come)}</td></tr>`).join('')}</tbody></table>`, 'The far farms come only when the reaping is done.');
}
function governmentPanel(w, state) {
  const rec = recordOf(w), g = w.constitution, phase = phaseOf(w), open = g.decrees.filter(d => !d.closed), waiting = g.requests.filter(r => r.answer === null), last = g.changes.at(-1);
  return `<div class="pl"><p class="pl-lead"><strong>${e(phase.name)}.</strong> ${e(rec.summary)}${last ? ` It began on ${date(w, last.day)}${last.ahead ? ', ahead of the record' : ''}.` : ''}</p>
    ${g.motions.length ? section('Under discussion', g.motions.map(m => motionCard(w, m)).join('')) : ''}
    ${section('Bring a proposal', proposals(w, state))}
    ${section('In force', open.length ? `<ul class="pl-decrees">${open.map(d => decreeRow(w, d)).join('')}</ul>` : none('No decree is open. Public money waits for one.'))}
    ${waiting.length ? section('Letters on the road', `<ul class="pl-list">${waiting.map(r => `<li>To ${e(titleOf(w, r.to).replace(/^The /, 'the '))}, sent ${date(w, r.sent)}. An answer is expected ${inDays(w, r.due)}.</li>`).join('')}</ul>`) : ''}
    ${section('Offices', `<ul class="pl-offices">${phase.offices.map(id => officeRow(w, id)).join('')}</ul>`, '● attested · ◐ inferred · ○ invented. Open a mark for its source.')}
    ${polls(w)}
    ${section('Who settles what', `<div class="pl-scroll"><table class="pl-table"><thead><tr><th>Affair</th><th>Proposes</th><th>Decides</th><th>Carries out</th><th>May forbid</th><th></th></tr></thead><tbody>${AFFAIRS.map(a => { const x = affairs(w)[a]; return `<tr><td>${e(AFFAIR_NAMES[a])}</td><td>${names(w, x.propose)}</td><td>${names(w, x.decide)}</td><td>${names(w, x.carryOut)}</td><td>${names(w, x.block)}</td><td>${mark(x.evidence)}</td></tr>`; }).join('')}</tbody></table></div>`)}
    ${section('Bodies', `<ul class="pl-list">${phase.bodies.map(id => { const b = bodyDef(w, id); return `<li><strong>${e(b.name)}</strong>${b.size ? `, about ${b.size}` : ''} ${mark(b.evidence)}</li>`; }).join('')}</ul>`)}</div>`;
}

// ── Faces ──
const role = (w, p) => { const o = Object.keys(w.constitution.offices).filter(id => holdersOf(w, id).some(h => h.holder === p.id)).map(id => titleOf(w, id).toLowerCase()); return o.length ? o.join(', ') : p.roles.includes('council') ? 'councillor' : p.roles.includes('household') ? jobOf(p) : p.household === HOUSE ? 'of your house' : p.roles.find(r => !['broker', 'freed'].includes(r)) ?? 'known in the town'; };
function facePanel(w, p) {
  const debts = debtsOf(w, p.id).filter(o => o.debtor === you(w) || o.creditor === you(w)), next = nextPoll(w), t = tie(p, HOUSE), said = w.constitution.agreements[p.id];
  return `<article class="pl-face"><header><h4>${e(p.name)}</h4><p>${e(role(w, p))} · ${ageOf(w, p)} years old · ${{ freeborn: 'freeborn', freed: 'freed', enslaved: 'enslaved' }[p.condition]}${p.citizenship !== 'none' ? `, ${{ roman: 'Roman citizen', latin: 'Latin', local: 'of the older people', peregrine: 'foreigner' }[p.citizenship] ?? e(p.citizenship)}` : ''}</p></header>
    <p>${p.household === HOUSE ? '' : `Towards your house: ${feeling(t)}. `}Speaks for ${e(INTERESTS[p.interest] ?? 'nobody')}. ${standingWord(p.standing).replace(/^./, x => x.toUpperCase())}. ${p.traits.length ? `Said to be ${e(p.traits.join(' and '))}.` : ''} ${p.where !== 'town' ? `Lives in the ${p.where === 'country' ? 'country' : e(p.where)}.` : ''}</p>
    ${debts.length ? `<ul class="pl-list">${debts.map(o => `<li>${o.debtor === you(w) ? `You owe ${p.sex === 'f' ? 'her' : 'him'}` : `${p.sex === 'f' ? 'She' : 'He'} owes you`}: ${e(KINDS[o.kind] ?? o.kind)}${o.due ? `, by ${date(w, o.due)}` : ''}${o.public ? '. Others know of it' : ''}.</li>`).join('')}</ul>` : ''}
    ${said ? `<p>${p.sex === 'f' ? 'She' : 'He'} has given ${p.sex === 'f' ? 'her' : 'his'} word for ${e(nameOf(w, said))}.</p>` : ''}
    ${next && p.household !== HOUSE && !p.roles.includes('roman') ? `<p class="fine-print">Before the vote for ${e(titleOf(w, next.office).toLowerCase())}:</p><div class="pl-row">${[['greet', 'Greet'], ['promise', 'Promise a good turn'], ['favour', 'Remind of a debt'], ['gift', 'Send a gift, 40 coins']].map(([how, label]) => order(w, { type: 'polity.canvass', person: p.id, office: next.office, how }, label)).join('')}</div>` : ''}</article>`;
}
function facesPanel(w, state) {
  const q = (state.find ?? '').toLowerCase(), kind = state.kind ?? 'near', tests = { near: p => p.id !== you(w) && (Math.abs(tie(p, HOUSE)) >= 15 || debtsOf(w, p.id).some(o => o.debtor === you(w) || o.creditor === you(w))) && p.household !== HOUSE, council: p => p.roles.includes('council'), office: p => Object.values(w.constitution.offices).some(l => l.some(h => h.holder === p.id)), broker: p => p.roles.includes('broker'), house: p => p.household === HOUSE, all: () => true };
  const list = w.people.filter(p => q ? `${p.name} ${role(w, p)} ${INTERESTS[p.interest] ?? ''}`.toLowerCase().includes(q) : tests[kind](p)).sort((a, b) => Math.abs(tie(b, HOUSE)) - Math.abs(tie(a, HOUSE)) || a.name.localeCompare(b.name)), chosen = state.face ? personOf(w, state.face) : null;
  return `<div class="pl"><form class="pl-find" data-face-find><label>Find <input type="search" name="find" value="${e(state.find ?? '')}" placeholder="A name, an office, a trade"></label><label>Show <select data-face-kind>${[['near', 'Friends, enemies, debts'], ['office', 'In office'], ['council', 'The council'], ['broker', 'Those who sway votes'], ['house', 'Your house'], ['all', 'Everybody you know']].map(([k, t]) => `<option value="${k}"${k === kind ? ' selected' : ''}>${t} (${w.people.filter(tests[k]).length})</option>`).join('')}</select></label></form>
    ${chosen ? facePanel(w, chosen) : ''}${list.length ? `<ul class="pl-people">${list.map(p => `<li>${person(w, p.id)}<small>${e(role(w, p))}${p.household === HOUSE ? '' : ` · ${feeling(tie(p, HOUSE))}`}</small></li>`).join('')}</ul>` : none('Nobody.')}<p class="fine-print">Names are invented unless a card or a mark says otherwise.</p></div>`;
}

// ── Your household ──
function familiaPanel(w) {
  const f = w.familia, rod = rodHolder(w);
  return `<div class="pl"><p class="pl-lead">${f.members.length} of the people under your roof are held as slaves. The law calls them property. They have kin, savings and plans, and they talk to one another.</p>
    ${section('How they live', `<div class="pl-choices">${Object.entries(TERMS).map(([k, t]) => order(w, { type: 'polity.household', act: 'terms', person: '', value: k }, `${f.terms === k ? '✓ ' : ''}${e(t)}`)).join('')}</div>`)}
    ${f.members.map(m => { const p = personOf(w, m.person); if (!p) return ''; const act = (a, label, value = '', hint = '') => order(w, { type: 'polity.household', act: a, person: p.id, value }, label, { hint }); return `<article class="pl-card"><header><h4>${e(p.name)}</h4><p>${e(jobOf(p))} · ${ageOf(w, p)} years old · here ${Math.floor((w.day - m.since) / 360)} years${m.kin ? ` · of one family with the ${e(m.kin)}` : ''}</p></header><p>${MOOD(m.resentment).replace(/^./, x => x.toUpperCase())}.${m.savings > 0 ? ` Has put by ${m.savings} coins.` : ''}${m.promise ? ` You promised freedom ${m.promise.kind === 'year' ? `by ${date(w, m.promise.amount)}` : `for ${m.promise.amount} coins`}.` : ''}</p><div class="pl-row">${act('free', 'Free', '', `${rod ? `Before ${e(nameOf(w, rod))}` : ''}${taxOf(w, p) ? `. The tax is ${taxOf(w, p)} coins` : ''}`)}${m.promise ? '' : act('promise', 'Promise it in four years', 'year') + act('promise', `Promise it for ${valueOf(w, p)} coins`, 'price')}${m.savings ? act('take', 'Take the savings') : act('savings', 'Let them keep what they earn')}</div></article>`; }).join('')}
    <p class="fine-print">${f.freed} freed and ${f.fled} fled since the campaign began. Nobody is bought or sold here. Cato’s farming manual shows how such a household was usually run. The names here are invented.</p></div>`;
}

// ── The books ──
/** Why somebody goes hungry while there is grain in the town. Your steward says it in causes, and says what he does not know. */
export function hunger(w) {
  const groups = w.society.groups.filter(g => g.count && g.food < 75), hungry = groups.reduce((t, g) => t + g.count, 0), estates = w.estates.reduce((t, x) => t + x.grain, 0), country = w.country.reduce((t, d) => t + d.grain, 0), months = (150 - w.day % 360 + 360) % 360, seed = w.constitution.seedOwed, deal = supply(w), from = harbourOf(w) ? source(w) : null, want = wanted(w).reduce((a, b) => a + b, 0), poor = groups.filter(g => g.wealth * 100 < g.count * w.price);
  const short = hungry > 0 && w.price > 0, text = !short ? 'Everybody eats.' : `${groups.length} ${groups.length === 1 ? 'group' : 'groups'}, ${n(hungry)} people, cannot get enough. ${poor.length ? `They have not the money: bread stands at ${(w.price / 100).toFixed(1)} times its usual price. ` : 'There is money, and too little for sale. '}${w.grain > w.population ? `${n(w.grain)} measures lie under the town’s seal. ` : 'The public store is almost bare. '}${estates > w.population ? 'The estates hold more than they admit; I can only guess how much. ' : ''}The next crop is ${Math.round(months / 30)} months off.`;
  return { short, text, groups, estates, country, months, seed, deal, from, want };
}
function booksPanel(w) {
  const lines = income(w), up = upkeep(w), low = lowest(w), h = hunger(w), g = w.constitution, spent = g.decrees.filter(d => d.spent && d.fund === 'public').slice(-6).reverse(), army = dutiesNow(w).some(d => ['consul', 'commander', 'praetor'].includes(d.owedTo)), claims = [['Seed lent out, to come back after the harvest', g.seedOwed], ['Bread for the men on duty, a month', Math.ceil(w.settlement.realm.garrison / 2)], ...g.decrees.filter(d => !d.closed && d.terms.limit).map(d => [`Voted: ${PURPOSES[d.terms.purpose].name.toLowerCase()}`, left(d).grain])].filter(([, q]) => q > 0);
  return `<div class="pl">${section('Who eats', `<p>${e(h.text)}</p>${h.groups.length ? `<ul class="pl-list">${h.groups.map(x => `<li>${e(x.name)}: ${n(x.count)} people, ${x.food}% of what they need, ${n(Math.floor(x.wealth / Math.max(1, x.count)))} coins each${x.debt ? `, ${n(x.debt)} owed` : ''}</li>`).join('')}</ul>` : ''}
      <p>Last market day the near farms sold ${n(g.dealt.country)} measures and dealers ${n(g.dealt.dealers)}; ${n(g.dealt.short)} more were wanted. ${h.from ? `Dealers can reach ${e(h.from.name)} in ${h.from.days} days; ${w.price >= 125 ? 'at this price they come' : 'at this price they stay away'}.` : harbourOf(w) ? 'No ship can reach a grain port now.' : 'Everything comes by road, in small lots.'}</p>
      <div class="pl-choices"><button type="button" class="secondary" data-panel="government" data-purpose-go="store">Propose to open the store</button><button type="button" class="secondary" data-panel="government" data-purpose-go="purchase">Propose to buy grain abroad</button></div>`, `${e(steward(w)?.name ?? 'Your steward')} says so. He is unsure about private stores.`)}
    ${section('The chest', `<table class="pl-table"><tbody><tr><th>In the chest</th><td>${n(w.treasury)}</td></tr>${lines.map(x => `<tr><td>${e(x.name)}</td><td>+${n(x.coins)}</td></tr>`).join('')}<tr><td>Repairs and wages</td><td>−${n(up)}</td></tr><tr><th>A month brings</th><td>${low.month >= 0 ? '+' : '−'}${n(Math.abs(low.month))}</td></tr><tr><th>Lowest before the harvest</th><td>${n(low.low)}</td></tr></tbody></table><p>There is no standing tax. Money comes from what the town owns and what it charges. ${n(g.labourDays)} days of labour are owed to the town.</p>`, 'Coins are game values: one stands for ten sesterces.')}
    ${section('What it was spent on', spent.length ? `<ul class="pl-list">${spent.map(d => `<li>${e(PURPOSES[d.terms.purpose].name)}: ${n(d.spent)} coins, brought by ${e(nameOf(w, d.proposer))}</li>`).join('')}</ul>` : none('Nothing yet under a decree.'))}
    ${section('The public store', `<p><strong>${n(w.grain)}</strong> measures, of about five modii each.</p>${claims.length ? `<ul class="pl-list">${claims.map(([t, q]) => `<li>${e(t)}: ${n(q)}</li>`).join('')}</ul>` : ''}${army ? '<p>Rome may ask for some of it at any time.</p>' : ''}`)}
    ${section('Your family', `<p>${n(purse(w).wealth)} coins${purse(w).debt ? `, and ${n(purse(w).debt)} owed` : ''}. ${w.society.tenures.filter(t => t.owner === purse(w).id).length} farms.</p>`)}
    ${g.episodes.length ? section('Cargoes remembered', `<ul class="pl-list">${g.episodes.slice(-4).reverse().map(x => `<li>${date(w, x.day)}: ${n(x.lost)} lost to damp, ${n(x.spent)} coins paid, ${n(x.seed)} of seed owed, ${n(x.missed)} families missed${x.conflict ? ', and your family’s money in it' : ''}</li>`).join('')}</ul>`) : ''}</div>`;
}

// ── The country ──
function countryPanel(w) {
  const risk = harbourOf(w) ? WEATHER_RISK[monthOf(w.day)] : 0;
  return `<div class="pl"><p class="pl-lead">Most people of the town live out here. ${n(w.country.reduce((t, d) => t + Object.values(d.households).reduce((a, b) => a + b, 0), 0) * 4)} people, on farms you do not see from the wall.</p>
    <ul class="pl-districts">${w.country.map(d => { const r = reportOn(w, d), kinds = Object.entries(d.households).filter(([, q]) => q), all = kinds.reduce((t, [, q]) => t + q, 0) || 1; return `<li><header><strong>${e(d.name)}</strong><span>${d.daysFromTown ? `${d.daysFromTown} day${d.daysFromTown > 1 ? 's' : ''} away` : 'under the walls'}</span></header><div class="pl-bar" role="img" aria-label="${kinds.map(([k, q]) => `${q} ${FARMS[k]}`).join(', ')}">${kinds.map(([k, q]) => `<i class="${k}" style="flex:${q}"></i>`).join('')}</div><p>${kinds.map(([k, q]) => `${n(q)} ${FARMS[k]}`).join(', ')}. ${all > 1 ? `Bread for about ${r.bread} months; ${r.mood > 60 ? 'content' : r.mood > 40 ? 'grumbling' : 'bitter'}${d.debt ? `; they owe ${n(d.debt)}` : ''}.` : ''} <small>${e(r.source)}</small></p>${order(w, { type: 'polity.inspect', district: d.id }, 'Ride out')}</li>`; }).join('')}</ul>
    <p class="fine-print">Colours: citizen farms, new farms, older inhabitants, tenants, estates, families waiting for a plot. ${w.constitution.foreclosed ? `${n(w.constitution.foreclosed)} farms have passed to lenders. ` : ''}${w.constitution.left ? `${n(w.constitution.left)} families have gone. ` : ''}${w.constitution.arrivals.town + w.constitution.arrivals.country ? `${n(w.constitution.arrivals.town + w.constitution.arrivals.country)} families are still to come. ` : ''}${risk > 20 ? 'The sea is dangerous now.' : ''}</p></div>`;
}

// ── Leaving, ending, changing ──
/** Before you leave: who holds what, and what falls due. */
export function leavingPanel(w, places) {
  return `<div class="pl"><p class="pl-lead">While you are away you decide nothing here. Whoever is named below does.</p>${places.filter(p => p.way).map(p => { const l = leaving(w, p.way.days * 2 + 8), risk = p.way.danger ?? null; return `<details class="pl-other"><summary><b>${e(p.name)}</b> <span>${p.way.days} days there · ${p.way.coins} coins${risk?.percent > 20 ? ` · ${risk.percent}% danger` : ''}</span></summary>
      <ol class="pl-legs">${(p.way.legs ?? []).map(x => `<li>${{ road: 'By road', sea: 'By sea', river: 'By river' }[x.mode]}: ${e(x.name)}, ${x.days} days</li>`).join('')}</ol>${risk ? `<p>The worst of it is ${e(risk.worst)}, for ${risk.cause}.</p>` : ''}
      <p>You could be back about ${date(w, l.back)}. ${l.held.length ? l.held.map(h => `${e(h.office)}: ${h.name ? `<b>${e(h.name)}</b> acts alone` : '<b>nobody</b> acts'}`).join('. ') + '.' : 'You hold no office.'}</p>${l.due.length ? `<p>Falls due meanwhile: ${l.due.map(c => e(view(w, c)?.title ?? '')).join('; ')}.</p>` : '<p>Nothing of yours falls due meanwhile.</p>'}${l.votes.length ? `<p>The town votes meanwhile for ${l.votes.map(e).join(', ').toLowerCase()}.</p>` : ''}${l.mandates.length ? '' : '<p>Nobody has instructions from you.</p>'}${order(w, { type: 'visit.go', to: p.to }, `Leave for ${e(p.name)}`, { kind: 'cta plain', hint: 'Your family pays for the journey' })}</details>`; }).join('')}
    <p class="fine-print">${places.some(p => p.to === ROME) ? 'An audience in the senate needs a friend to bring you in, and a day when it meets.' : ''}</p></div>`;
}
/** One page when the government changes: what ended and what began. */
export function phasePanel(w) {
  const c = w.constitution.changes.at(-1), rec = recordOf(w), t = rec.transitions.find(x => x.from === c.from && x.to === c.to), before = rec.phases[c.from], now = rec.phases[c.to], gone = before.offices.filter(id => !now.offices.includes(id)), fresh = now.offices.filter(id => !before.offices.includes(id));
  return `<div class="pl"><p class="pl-lead"><strong>${e(before.name)}</strong> is over. Now: <strong>${e(now.name)}</strong>.</p>${c.ahead ? `<p>This is ahead of the record: the sources place it around ${t.recordedAroundBCE} BCE.</p>` : ''}${gone.length ? `<p>Gone: ${gone.map(id => e(rec.offices[id].title.text ?? rec.offices[id].title.generic)).join(', ')}.</p>` : ''}${fresh.length ? `<p>New: ${fresh.map(id => `${e(titleOf(w, id))} (${holdersOf(w, id).map(h => e(nameOf(w, h.holder))).join(', ') || 'empty'})`).join('; ')}.</p>` : ''}<p>${yourOffices(w).length ? `You are ${e(yourOffices(w).map(o => titleOf(w, o).toLowerCase()).join(' and '))}.` : c.lost.length ? 'Your own office went with it. Your land, your friends and your name remain.' : 'You hold no office in it.'}</p>${mark(t?.evidence)}<div class="pl-choices"><button type="button" class="cta" data-panel="government">See who decides now</button></div></div>`;
}
/** The end, with its causes and the people in it, and what may still follow. */
export function fatePanel(w) {
  const f = w.fate, x = f.town ?? f.house;
  return `<div class="pl"><p class="pl-lead"><strong>${e(FATES[x.kind] ?? 'It is over')}.</strong> ${e(x.text)}</p>${x.causes.length ? section('How it came to this', `<ol class="pl-list">${x.causes.map(c => `<li>${e(c)}</li>`).join('')}</ol>`) : ''}${x.people.length ? `<p>${e(x.people.join(', '))} had a part in it.</p>` : ''}<div class="pl-choices">${mayGoOn(w) ? order(w, { type: 'polity.fate', on: true }, f.house ? 'Go on under another roof' : 'Lead the survivors to Rome', { kind: 'cta' }) : ''}${f.over ? '' : order(w, { type: 'polity.fate', on: false }, 'Let the story end here')}</div></div>`;
}
/** The page before the first day: who you are, what is yours to decide, and whose word you need for the rest. */
export function firstLines(w) {
  const rec = recordOf(w), me = you(w), mine = AFFAIRS.filter(a => rights(w, me, a).alone || rights(w, me, a).carry), town = w.population, land = w.country.reduce((t, d) => t + Object.values(d.households).reduce((a, b) => a + b, 0), 0) * 4;
  return [`You are ${nameOf(w, me)}: ${rec.player.role.replace(/^(A|An|The)\b/, x => x.toLowerCase())}. ${rec.summary}`,
    mine.length ? `In your hands: ${mine.slice(0, 4).map(a => AFFAIR_NAMES[a].toLowerCase()).join(', ')}. Money moves only when ${whoDecides(w, 'spend').replace(/^The /, 'the ')} agrees.` : 'No office is yours. You have land, a name and a place at some tables, and others decide.',
    `${n(town)} people live inside the walls and some ${n(land)} on the land around.`];
}
export const roleOf = w => recordOf(w).player.role;
/** The chip in the header: what you are, and what waits. */
export function officeLine(w) { const held = yourOffices(w), poll = nextPoll(w); return { held: held.map(o => titleOf(w, o)).join(' · ') || 'No office', vote: poll ? `${titleOf(w, poll.office)}: vote ${inDays(w, poll.day)}` : voters(w) ? 'No vote is due' : `${titleOf(w, councilId(w) ?? phaseOf(w).bodies[0])} decides`, waiting: openCases(w).filter(c => isYours(w, c)).length }; }
export function polityPanel(w, key, state = {}) { return { day: dayPanel, desk: deskPanel, government: governmentPanel, faces: facesPanel, familia: familiaPanel, books: booksPanel, country: countryPanel }[key](w, state); }
export { yearNow };
