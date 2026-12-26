import {deadlineCost} from './civic-costs.js';
// The town at a glance: monthly trend lines, what wants the magistrate now, the years of the town on one strip, the
// chapters of its history with a verdict on the house and the colony, and which numbers a decision moved.
// Presentation only: everything is read from the world record.
import {outOfOffice, foodSummary, escapeHTML as e, number as n, familyOf} from './view.js';
import {ico} from './icons.js';
import {personPortrait} from './city-sprites.js';
import {townOf} from './towns.js';
import {standing} from './lessons.js';
import {civil, civilYear, yearLabel} from './civil-calendar.js';
import {holdersOf, phaseOf, officeDef, titleIn, titleOf, personOf, HOUSE} from './polity/state.js';
import {nextPoll} from './polity/government.js';

const MONTH = 30, KEEP = 48;
/** What the town thinks: under a constitution its good name, in older worlds the mean support of the three groups. */
const support = w => w.constitution ? w.constitution.regard.now : Math.round(w.factions.reduce((s, f) => s + f.support, 0) / Math.max(1, w.factions.length));
/** Appends a monthly sample (treasury, grain, food, support) to `series`; the record's yearly book seeds an empty one. */
export function sampleSeries(series, w) {
  if (series.length && w.day < series.at(-1).day) series.length = 0;
  if (!series.length) for (const y of w.living?.years ?? []) series.push({ day: y.year * 360 - 1, treasury: y.treasury, grain: null, food: y.minFood, support: null });
  // The newest point always shows today; a new point starts each month.
  const now = { day: w.day, treasury: w.treasury, grain: w.grain, food: foodSummary(w), support: support(w), live: true };
  if (series.at(-1)?.live && w.day - series.at(-1).day < MONTH) series[series.length - 1] = { ...now, day: series.at(-1).day }; else series.push(now);
  if (series.length > KEEP) series.splice(0, series.length - KEEP);
  return series;
}
/** A small trend line with its last value marked; up is green, down is red. */
export function sparkline(values, label, width = 120, height = 30) {
  const v = values.filter(x => Number.isFinite(x));
  if (v.length < 2) return `<svg class="spark-mini" viewBox="0 0 ${width} ${height}" role="img" aria-label="${e(label)}: too early to tell"><line x1="2" y1="${height / 2}" x2="${width - 2}" y2="${height / 2}" stroke="#c9b993" stroke-dasharray="3 3"/></svg>`;
  const lo = Math.min(...v), hi = Math.max(...v), span = hi - lo || 1, x = i => 2 + i * (width - 6) / (v.length - 1), y = q => height - 3 - (q - lo) / span * (height - 6);
  const tone = v.at(-1) > v[0] ? 'up' : v.at(-1) < v[0] ? 'down' : 'flat';
  return `<svg class="spark-mini ${tone}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${e(label)}: ${tone === 'up' ? 'rising' : tone === 'down' ? 'falling' : 'steady'}, from ${n(v[0])} to ${n(v.at(-1))}"><polyline points="${v.map((q, i) => `${x(i).toFixed(1)},${y(q).toFixed(1)}`).join(' ')}"/><circle cx="${x(v.length - 1).toFixed(1)}" cy="${y(v.at(-1)).toFixed(1)}" r="2.6"/></svg>`;
}
export const TRENDS = [['treasury', 'Treasury', 'coin'], ['grain', 'Public grain', 'grain'], ['food', 'Households fed', 'bread'], ['support', 'Goodwill', 'laurel']];
/** The four trend lines as a strip of tiles. */
export const trendStrip = (series, governed) => `<div class="trend-strip">${TRENDS.map(([k, name, icon]) => { const label = k === 'support' && governed ? 'Name of the town' : name, v = series.map(s => s[k]); return `<figure>${ico(icon, 18)}<figcaption>${label}<b>${Number.isFinite(v.at(-1)) ? n(v.at(-1)) + (k === 'food' ? '%' : '') : '—'}</b></figcaption>${sparkline(v, label)}</figure>`; }).join('')}</div>`;

// ── What wants the magistrate now ────────────────────────────────────────────
/** Items that need an answer, most urgent first: [icon, title, detail, button attributes, tone]. `tips` are the advisers' notes. */
export function needsNow(w, tips = []) {
  const out = [], s = w.settlement, threat = s?.world?.threats?.[0], vote = w.governance?.comitia, realm = s?.realm;
  if (threat) out.push(['shield', `${threat.kind[0].toUpperCase() + threat.kind.slice(1)}, ${threat.strength} strong`, `${Math.max(0, threat.arrives - w.day)} days away. Send men out, muster, shelter or pay.`, 'data-panel="realm:arms"', 'urgent']);
  for (const d of w.decisions.slice(0,4)) {
    const cost = deadlineCost(w,d);
    const deadline = d.expires ? `Answer within ${Math.max(0,d.expires-w.day)} days.` : 'Waiting for your answer.';
    out.push(['petition', d.title, deadline+(cost ? ` Delay can cost up to ${cost} coins.` : ''), 'data-panel="council"', d.kind === 'threat' ? 'urgent' : '']);
  }
  if (vote?.status === 'announced') out.push(['rome', 'Comitia at Rome', `Voters leave in ${Math.max(0, vote.depart - w.day)} days. Pay the journey of poorer citizens?`, 'data-panel="society"', '']);
  const poll = w.constitution && nextPoll(w);
  if (poll && poll.day - w.day <= 45) out.push(['laurel', 'The town votes', `For ${titleIn(w, poll.office)}, in ${Math.max(0, poll.day - w.day)} days. Friends bring men to the vote.`, 'data-panel="government"', '']);
  const seat = !w.constitution && w.society?.offices?.find(o => o.id === w.society.primaryOffice), toVote = seat ? seat.nextElection - w.day : Infinity;
  if (toVote <= 45) out.push(['laurel', 'The town votes', `Election in ${Math.max(0, toVote)} days. Platform and patronage win votes.`, 'data-panel="society"', '']);
  if (realm?.vow && realm.vow.due - w.day <= 45) out.push(['vow', 'A vow falls due', `Pay it within ${Math.max(0, realm.vow.due - w.day)} days or the priests turn.`, 'data-panel="realm:gods"', 'urgent']);
  const worn = w.map.tiles.filter(t => t.owner !== 'private' && t.building?.progress === 100 && (t.building.condition ?? 100) < 40).length;
  if (worn) out.push(['timber', `${worn} public work${worn > 1 ? 's' : ''} in disrepair`, 'Below 40% condition they work badly; repairs cost timber and stone.', 'data-panel="advisors"', '']);
  for (const t of tips) if (!out.some(o => o[1] === t.title) && t.key !== 'petitions') out.push([t.icon, t.title, t.text, t.tool ? `data-tool="${t.tool}"` : `data-panel="${t.panel}"`, '']);
  return out;
}
export const needsHTML = items => items.length ? `<ul class="needs-list">${items.map(([icon, title, text, attrs, tone]) => `<li class="${tone}">${ico(icon, 24)}<div><strong>${e(title)}</strong><small>${e(text)}</small></div><button class="secondary" ${attrs}>Open</button></li>`).join('')}</ul>` : `<p class="empty">${ico('check', 22)}Nothing needs you this moment.</p>`;

// ── Chapters of the town's history and the verdict ───────────────────────────
// The turning points of the age, as markers on every colony's long game.
const AGES = [[218, 'Hannibal in Italy'], [201, 'Peace with Carthage'], [168, 'Pydna and the riches of the East'], [133, 'The Gracchi and the land'], [91, 'The Social War'], [49, 'Civil war'], [43, 'The triumvirs']];
const yearOf = w => (w.startYearBCE ?? 240) - Math.floor(w.day / 360);
/** The chapters of this campaign: from the start through each turning point and town era it lives through. */
export function chapters(w) {
  const start = w.startYearBCE ?? 240, town = townOf(w.options?.scenario);
  const marks = [...AGES, ...(town?.eras ?? []).map(x => [x.start, x.name])].filter(([y]) => y < start && y > 0).sort((a, b) => b[0] - a[0]);
  const list = [[start, !town ? 'The first years' : town.founded - start <= 5 ? `The founding of ${town.town}` : `${town.town} when you take office`], ...marks].filter((m, i, a) => a.findIndex(x => x[0] === m[0]) === i);
  const now = yearOf(w);
  return list.map(([from, name], i) => ({ from, to: list[i + 1]?.[0] ?? null, name, current: now <= from && (list[i + 1] ? now > list[i + 1][0] : true), done: list[i + 1] ? now <= list[i + 1][0] : false }));
}
const GRADES = [[80, 'remembered with honour'], [60, 'well regarded'], [40, 'unremarkable'], [20, 'in decline'], [0, 'a ruin']];
/** Two harvests must pass before anybody draws a line under a house or a town. */
const EARLY = 720;
const grade = (score, w) => w.day < EARLY ? 'too early to tell' : GRADES.find(([min]) => score >= min)[1];
/** The verdict on the house and on the colony as things stand. */
export function verdict(w) {
  const house = w.settlement?.realm?.house, fam = familyOf(w), wins = (w.society?.elections ?? []).filter(x => x.winner === w.society.player).length;
  const men = house?.members.filter(m => m.sex === 'm').length ?? 0, served = house?.members.filter(m => m.served).length ?? 0, terms = house?.members.reduce((s, m) => s + (m.terms ?? 0), 0) ?? 0;
  const years = w.constitution ? w.people.reduce((t, p) => t + (p.household === HOUSE ? p.past.length : 0), 0) : Math.max(wins, terms), houseScore = Math.min(100, years * 7 + served * 6 + Math.min(15, men * 3) + Math.min(20, Math.floor((fam?.wealth ?? 0) / 2500)));
  const start = w.living?.years?.[0]?.startPopulation ?? w.stats?.populationHistory?.[0]?.count ?? w.population, st = standing(w).score, repelled = w.settlement?.world?.repelled ?? 0;
  const colonyScore = Math.min(100, Math.round(st * .6 + Math.max(0, Math.min(25, (w.population - start) / Math.max(1, start) * 100)) + Math.min(15, repelled * 5)));
  return {
    house: { score: houseScore, grade: grade(houseScore, w), lines: [w.constitution ? `${years} office${years === 1 ? '' : 's'} held by men of the family` : `${years} year${years === 1 ? '' : 's'} in the town’s magistracy`, `${served} ${served === 1 ? 'man' : 'men'} who served with the legions`, `${men} ${men === 1 ? 'man' : 'men'} of the name living`, `${n(fam?.wealth ?? 0)} coins in the family chest`] },
    colony: { score: colonyScore, grade: grade(colonyScore, w), lines: [`${n(w.population)} residents (from ${n(start)})`, `Standing ${st} of 100`, `${repelled} raid${repelled === 1 ? '' : 's'} driven off`, `${foodSummary(w)}% of households fed`] },
  };
}
export function chapterHTML(w) {
  const list = chapters(w), v = verdict(w), now = list.find(c => c.current);
  const bar = score => `<div class="verdict-bar"><span style="width:${score}%"></span><b>${score} / 100</b></div>`;
  return `<section class="chapters"><h4>${ico('chronicle', 20)}The story of the town</h4><ol class="chapter-line">${list.map(c => `<li class="${c.current ? 'now' : c.done ? 'done' : ''}"><b>${c.from} BCE</b><span>${e(c.name)}</span></li>`).join('')}</ol>
   ${now ? `<p class="small">Now: <strong>${e(now.name)}</strong>${now.to ? `, until ${now.to} BCE (${yearOf(w) - now.to} years)` : ''}.</p>` : ''}
   <div class="town-verdict"><div><h5>${ico('domus', 18)}Your house: ${e(v.house.grade)}</h5>${bar(v.house.score)}<ul>${v.house.lines.map(l => `<li>${e(l)}</li>`).join('')}</ul></div><div><h5>${ico('city', 18)}The town: ${e(v.colony.grade)}</h5>${bar(v.colony.score)}<ul>${v.colony.lines.map(l => `<li>${e(l)}</li>`).join('')}</ul></div></div></section>`;
}

// ── The years of the town on one strip ───────────────────────────────────────
/** One column per year: the two magistrates, the war and the year's chief events. */
export function timelineHTML(w) {
  const start = w.startYearBCE ?? 240, years = Math.floor(w.day / 360) + 1, actors = new Map((w.society?.actors ?? []).map(a => [a.id, a.name]));
  const elections = w.society?.elections ?? [], wars = new Map((w.living?.years ?? []).map(y => [y.year, y.war]));
  // Under a constitution the names are those of the last vote for the town's first office, or of its holders before any vote.
  const chief = w.constitution && (phaseOf(w).offices.find(id => ['election', 'meeting'].includes(officeDef(w, id).filledBy)) ?? phaseOf(w).offices[0]);
  const ruling = to => { const r = w.constitution.polls.filter(x => x.office === chief && x.day < to).at(-1); return r ? r.order.slice(0, r.seats).map(o => ({ name: o.name, ours: personOf(w, o.person)?.household === HOUSE })) : holdersOf(w, chief).map(h => personOf(w, h.holder)).filter(Boolean).map(p => ({ name: p.name, ours: p.household === HOUSE })); };
  const sat = to => { const poll = elections.filter(x => x.day < to).at(-1); return (poll ? [...poll.ballots].sort((a, b) => b.votes - a.votes || (a.actor < b.actor ? -1 : 1)).slice(0, 2).map(b => b.actor) : [w.society?.player].filter(Boolean)).map(id => ({ name: actors.get(id) ?? id, ours: id === w.society?.player })); };
  const cols = Array.from({ length: years }, (_, i) => {
    // The two who sat that year: those of the last vote by its end, or the founding magistrate before any vote.
    const from = i * 360, to = from + 360, pair = (w.constitution ? ruling : sat)(to).slice(0, 2), evs = w.events.filter(ev => ev.day >= from && ev.day < to && ev.severity !== 'info').slice(0, 4), war = wars.get(i + 1) ?? (i === years - 1 ? w.living?.war : null);
    return `<li class="${war ? 'war' : ''}${i === years - 1 ? ' now' : ''}"><b>${yearLabel(civilYear(civil(from, start)))}</b>${pair.map(p => `<small class="${p.ours ? 'ours' : ''}">${ico('laurel', 12)}${e(p.name)}</small>`).join('')}${war ? `<small class="war-tag">${ico('military', 12)}${e(war)}</small>` : ''}${evs.map(ev => `<i title="${e(ev.title)}">${ico(ev.severity === 'urgent' ? 'warning' : ev.category === 'politics' ? 'council' : ev.category === 'region' ? 'region' : 'chronicle', 14)}<span>${e(ev.title)}</span></i>`).join('')}</li>`;
  }).join('');
  return `<ol class="timeline-strip" aria-label="Years of the town">${cols}</ol>`;
}

// ── Which numbers a decision moved ───────────────────────────────────────────
export const moveSnapshot = w => ({ treasury: w.treasury, grain: w.grain, population: w.population, family: familyOf(w)?.wealth ?? null, ...Object.fromEntries(w.factions.map(f => [`f:${f.id}`, f.support])) });
/** The changes between two snapshots as [label, signed amount, key], largest first. */
export function moved(before, after, w) {
  const names = { treasury: 'Treasury', grain: 'Grain', population: 'Residents', family: 'Family purse', ...Object.fromEntries(w.factions.map(f => [`f:${f.id}`, f.name])) };
  return Object.keys(after).filter(k => before[k] !== null && after[k] !== before[k]).map(k => [names[k], after[k] - before[k], k]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
}

// ── Standing orders ──────────────────────────────────────────────────────────
// The routine business of every year can be answered by a standing order, leaving the council for the decisions that
// change the town. Each order is [petition kind, title, [[choice, label], ...]].
export const STANDING = Object.freeze([
  ['tributum', 'The tributum', [['collect', 'Collect from households'], ['treasury', 'Pay from the treasury']]],
  ['levy', 'Rome’s recruitment demand', [['accept', 'Supply the dilectus'], ['refuse', 'Negotiate exemption']]],
  ['contingent', 'The colony’s contingent', [['supply', 'Supply it'], ['defer', 'Plead hardship']]],
  ['requisition', 'Grain for the legions', [['supply', 'Send grain'], ['plead', 'Plead poverty']]],
  ['festival', 'A feast for the community', [['fund', 'Fund the feast'], ['postpone', 'Postpone']]],
  ['harvest', 'A reserve policy', [['ration', 'Open the civic ration'], ['watch', 'Watch the stores']]],
  ['debt', 'Pleas from indebted households', [['relief', 'Fund debt relief'], ['defer', 'Leave contracts untouched']]],
  ['credit-squeeze', 'Moneylenders calling in loans', [['mediate', 'Settle part of the debts'], ['stand', 'Contracts are contracts']]],
  ['veterans', 'Veterans coming home', [['allot', 'Settle them on the land'], ['reward', 'A cash reward']]],
]);
/** A Latin colony alone owes a contingent; a tithe-paying provincial city pays no citizen war tax and has no citizen soldiers to come home. */
const ordersFor = profile => STANDING.filter(([kind]) => kind === 'contingent' ? profile === 'latin-colony' : !['tributum', 'veterans'].includes(kind) || profile !== 'provincial-city');
export const standingHTML = (orders, profile) => `<section class="standing"><h4>${ico('council', 20)}Standing orders</h4><p class="small">Routine business answered the same way each time it comes, so the council brings you only what is new. Choose “Ask me” to decide case by case.</p><div class="standing-grid">${ordersFor(profile).map(([kind, title, choices]) => `<label>${e(title)}<select data-standing-kind="${kind}"><option value="">Ask me</option>${choices.map(([id, label]) => `<option value="${id}" ${orders?.[kind] === id ? 'selected' : ''}>${e(label)}</option>`).join('')}</select></label>`).join('')}</div></section>`;
/** The open petitions a standing order answers: [decision id, choice]. */
export const standingAnswers = (w, orders) => w.decisions.filter(d => orders?.[d.kind] && d.choices.some(c => c.id === orders[d.kind])).map(d => [d.id, orders[d.kind], d.title]);

// ── The other houses ─────────────────────────────────────────────────────────
// What each rival house stands for follows the two parts of the town that love it most.
const PROGRAMMES = {
  'people-landowners': ['Bread and title', 'Cheap grain and secure leases; debt relief paid from the treasury.'], 'people-priests': ['Feasts and old rites', 'Games and banquets for the commons, the temples kept in repair.'],
  'landowners-people': ['Order with bread', 'Low taxes and firm courts, with a public ration in a dearth.'], 'landowners-priests': ['Property and piety', 'Low taxes, firm courts for creditors, the calendar kept to the day.'],
  'priests-people': ['The gods of the commons', 'Ceres and the plebeian feasts honoured, vows paid in full.'], 'priests-landowners': ['Old custom', 'The auspices, the temples and the rights of the founding families.'] };
const faceOf = (w, actor) => { const h = w.settlement?.realm?.houses?.find(x => x.actor === actor); return h ? personPortrait('house-' + h.id % 6) : ''; };
const initials = name => name.split(' ').filter(x => /^[A-Z]/.test(x)).slice(0, 2).map(x => x[0]).join('');
/** The rival houses with their heads, programmes and latest moves; the colleague in office is marked. */
export function rivalsHTML(w, colleague) {
  const s = w.society; if (!s) return '';
  const poll = s.elections.at(-1), votes = new Map(poll?.ballots.map(b => [b.actor, b.votes]) ?? []), allied = new Set((w.settlement?.realm?.house?.alliances ?? []).filter(a => a.until > w.day).map(a => a.actor));
  const rivals = s.actors.filter(a => a.id !== s.player && ['candidate', 'elite'].includes(a.kind));
  if (!rivals.length) return '';
  return `<section class="rivals"><h4>${ico('council', 20)}Who stands against you</h4>${colleague ? `<p class="small">The town elects two magistrates with the same powers. ${outOfOffice(w) ? `<strong>${e(colleague.name)}</strong> sits beside the holder` : `Your colleague is <strong>${e(colleague.name)}</strong>${colleague.appeal.people >= 60 && !allied.has(colleague.id) ? ', who will veto a steep rise in the assessment' : ''}`}.</p>` : ''}<div class="rival-cards">${rivals.map(a => {
    const [first, second] = Object.entries(a.appeal).sort((x, y) => y[1] - x[1]).map(([k]) => k), lean = first, [banner, programme] = PROGRAMMES[`${first}-${second}`], last = w.events.find(ev => ev.title.includes(a.name) || ev.text?.includes(a.name.split(' ').slice(0, 2).join(' ')));
    return `<article class="rival ${lean}">${faceOf(w, a.id) || `<span class="medal" aria-hidden="true">${initials(a.name)}</span>`}<div><strong>${e(a.name)}</strong>${colleague?.id === a.id ? '<b class="tag">Colleague</b>' : ''}${allied.has(a.id) ? '<b class="tag ally">Allied by marriage</b>' : ''}<small>${e(banner)}: ${e(programme)}</small><small>${votes.has(a.id) ? `${n(votes.get(a.id))} votes at the last poll` : poll ? 'Did not stand at the last poll' : 'No poll held yet'}</small>${last ? `<small class="lately">Lately: ${e(last.title)}</small>` : ''}</div></article>`;
  }).join('')}</div></section>`;
}

// ── Inscriptions ──────────────────────────────────────────────────────────
// The record of each public work, cut as the towns cut theirs: the magistrates' names, their office, by decree of the
// council, the work, "faciundum coeravere eidemque probavere". Before the Social War the decree is "de senatu sententia"
// (Aletrium, CIL I² 1529); later "decurionum decreto", as on the small theatre of Pompeii (CIL I² 1633).
const PRAE = { Marcus: 'M', Lucius: 'L', Gaius: 'C', Quintus: 'Q', Publius: 'P', Titus: 'T', Gnaeus: 'CN', Aulus: 'A', Sextus: 'SEX', Decimus: 'D', Numerius: 'N', Tiberius: 'TI', Spurius: 'SP', Servius: 'SER' };
const OPUS = { well: 'PVTEVM', granary: 'HORREVM', market: 'MERCATVM', temple: 'AEDEM', capitolium: 'CAPITOLIVM', forum: 'FORVM', harbor: 'PORTVM', tower: 'TVRRIM', cistern: 'LACVM', fountain: 'LACVM·SALIENTEM', aqueduct: 'AQVAM', baths: 'BALNEVM', theatre: 'THEATRVM', amphitheatre: 'SPECTACVLA', monument: 'STATVAM', arch: 'FORNICEM', ludus: 'LVDVM', porticus: 'PORTICVM', compitum: 'COMPITVM', comitium: 'COMITIVM', basilica: 'BASILICAM', macellum: 'MACELLVM', bridge: 'PONTEM', curia: 'CVRIAM', wall: 'MVRVM', emporium: 'EMPORIVM', warehouse: 'HORREA' };
// Words are parted by the interpunct, with a hidden break after it so a long line wraps on the stone.
const DOT = '·\u200b', cut = text => text.replaceAll('·', DOT);
const latin = name => name.split(' ').map((p, i) => i === 0 ? PRAE[p] ?? p[0] : p.toUpperCase().replaceAll('U', 'V')).join(DOT);
export function inscriptionsHTML(w, buildings) {
  const list = w.settlement?.realm?.inscriptions ?? []; if (!list.length) return '';
  const office = w.society.offices.find(o => o.id === w.society.primaryOffice)?.name ?? '';
  const title = n => /raetor/i.test(office) ? 'PR' : n > 1 ? 'IIVIRI' : 'IIVIR';
  return `<h4 class="glance-h">${ico('chronicle', 18)}Inscriptions</h4><div class="inscriptions">${list.slice().reverse().map(x => {
    const year = w.startYearBCE - Math.floor(x.day / 360), decree = year > 89 ? 'DE·SENATVS·SENTENTIA' : 'DECVRIONVM·DECRETO', work = buildings[x.type]?.name ?? x.type;
    return `<figure class="inscription"><blockquote lang="la">${x.names.map(latin).join(' ')} ${title(x.names.length)} ${cut(`${decree} ${OPUS[x.type] ?? 'OPVS'} FACIVNDVM·${x.names.length > 1 ? 'COERAVERE·EIDEMQVE·PROBAVERE' : 'COERAVIT·IDEMQVE·PROBAVIT'}`)}</blockquote><figcaption>${e(x.names.join(' and '))}, ${x.names.length > 1 ? 'the two magistrates' : 'magistrate'}, by decree of the council, saw to the building of the ${e(work.toLowerCase())} and approved it. ${year} BCE.</figcaption></figure>`;
  }).join('')}</div>`;
}
