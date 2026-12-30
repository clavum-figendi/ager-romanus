// Icon-first summaries shown at the top of administrative panels.
// They read existing world state only; the detailed registers below them
// (panels.js, society-ui.js, logistics-ui.js) remain the authoritative views.
import { tally } from './number-words.js';
import { ico } from './icons.js';
import { SIGNS } from './signs.js';
import { escapeHTML as e, number as n, foodSummary, civilMonths, civilShort, dayLabel, monthNames, monthOf } from './view.js';
import { advisorNotes } from './advisor-notes.js';
import { publicStock } from './logistics.js';
import { HONOURS, dignitas, CHRONICLE, harvestDayOf, deedsFor, deedProgress, honourOf } from './living.js';
import { personOf, titleIn } from './polity/state.js';
import { regardWord } from './polity/regard.js';
import { MONTHS, almanacDate, almanacForWorld } from './almanac.js';
import { feria, feriaeAhead } from './house.js';
import { calendarDisclosure } from './evidence-ui.js';
import { moonOf, moonIcon } from './moon.js';
import { starSigns, campaignYear } from './night-sky.js';
import { latitudeOf } from './scene-scale.js';
import { yearLabel } from './civil-calendar.js';
import { dateLinesOf } from './date-lines.js';
import { titleMapCrop, placeOf } from './title-map.js';
import { hinterlandModel } from './hinterland-model.js';
import { worksCount, harborCapacityBp, securityBonusBp, levyShareBp } from './maritime.js';
import { getBuildings } from './content.js';

const FACTION_ICON = { people: 'housing', landowners: 'curia', priests: 'temple' };
const tone = v => (v >= 75 ? 'good' : v >= 45 ? 'fair' : 'poor');
export const tile = (icon, value, label, extra = '') =>
  `<div class="vt" title="${e(label)}">${ico(icon, 44)}<strong>${value}</strong><small>${e(label)}</small>${extra}</div>`;
const gauge = (value, label, icon) => {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return `<div class="vg ${tone(v)}" title="${e(label)}: ${v}%"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" class="ring-track"/><circle cx="18" cy="18" r="15" class="ring-fill" style="stroke-dasharray:${(v * 0.9425).toFixed(1)} 94.25"/></svg>${ico(icon, 26)}<strong>${v}%</strong><small>${e(label)}</small></div>`;
};
const bar = (value, max = 100) => `<span class="vbar ${tone((value / max) * 100)}"><span style="width:${Math.max(0, Math.min(100, (value / max) * 100))}%"></span></span>`;


// Thumbnail of the town map: one rect per horizontal run of like parcels.
const PARCEL_FILL = { water: '#5f9fb0', forest: '#4f6b45', hill: '#b2a582', field: '#d8c27c', grass: '#a9b878', road: '#e8dcc0', built: '#b5553f', estate: '#c79a4b' };
function townThumb(w) {
  const m = w.map, kind = t => t.building ? (t.building.type === 'farm' ? 'field' : 'built') : t.road ? 'road' : t.estateId !== undefined ? 'estate' : t.terrain;
  let rects = '';
  for (let y = 0; y < m.height; y++) for (let x = 0; x < m.width;) {
    const k = kind(m.tiles[y * m.width + x]); let run = 1;
    while (x + run < m.width && kind(m.tiles[y * m.width + x + run]) === k) run++;
    rects += `<rect x="${x}" y="${y}" width="${run}" height="1" fill="${PARCEL_FILL[k]}"/>`; x += run;
  }
  return `<svg viewBox="0 0 ${m.width} ${m.height}" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}
/** Three doors on every advisor screen: the town, its countryside and the wider world. */
function lands(w) {
  if (!w.map) return '';
  const rural = hinterlandModel(w), linked = rural.estates.filter(e => e.connected).length, next = Math.min(...rural.estates.map(e => e.production.daysUntil));
  const place = w.geography?.placeId || placeOf(w.options.scenario)?.id;
  return `<div class="vlands">
  <button class="vland" data-view-level="city">${townThumb(w)}<span>${ico('city', 30)}<strong>Town</strong><small>${tally(n(w.population), 'residents')}</small></span></button>
  <button class="vland rural" data-view-level="hinterland">${linked ? `<i style="--p:${Math.round(linked * 100 / Math.max(1, rural.estates.length))}%" title="${linked} of ${tally(rural.estates.length, 'estates')} on a farm track"></i>` : ''}<span>${ico('hinterland', 30)}<strong>Countryside</strong><small>${linked ? `${linked} of ${tally(rural.estates.length, 'estates')} on a farm track` : `${tally(rural.estates.length, 'estates')}, none on a farm track`} · harvest in ${tally((Number.isFinite(next) ? next : '–'), 'days')}</small></span></button>
  <button class="vland world" data-view-level="world">${titleMapCrop(place)}<span>${ico('region', 30)}<strong>Region</strong><small>${e(rural.region.name.split(' · ')[0])}</small></span></button></div>`;
}

// Waterfront and defence works and what they are doing for the town right now.
function works(w) {
  const defs = getBuildings(w), k = worksCount(w, t => defs[t]?.role);
  const items = [
    k.harbor && ['harbor', `+${(harborCapacityBp(k) - 10000) / 100}%`, 'Water freight'],
    k.shipyard && ['shipyard', `${k.shipyard}`, k.shipyard > 1 ? 'Working shipyards' : 'Working shipyard'],
    k.fishery && ['fishery', `+${24 * k.fishery}`, 'Coins a month from fish'],
    k.tower && ['tower', `+${securityBonusBp(k) / 100}%`, 'Road and coast safety'],
    k.barracks && ['barracks', `−${(10000 - levyShareBp(k)) / 100}%`, 'Labour lost to levies'],
  ].filter(Boolean);
  return items.map(([i, v, l]) => tile(i, v, l)).join('');
}

const notesBlock = notes => notes.length ? `<h3 class="vnotes-title">Advisors’ notes</h3><div class="vnotes">${notes.map(m => `<article class="vnote-card ${m.tone}">${ico(m.icon, 34)}<div><strong>${e(m.title)}</strong><p>${e(m.text)}</p></div>${m.action?.command ? `<form class="note-form" data-society-command="${e(m.action.command)}"><button type="submit" class="secondary">${e(m.action.label)}</button></form>` : m.action ? `<button class="secondary" ${m.action.panel ? `data-panel="${m.action.panel}"` : m.action.overlay ? `data-overlay="${m.action.overlay}"` : `data-diagnostic="${e(m.action.diagnostic)}"`}>${e(m.action.label)}</button>` : ''}</article>`).join('')}</div>` : '';

function advisors(w) {
  return `${lands(w)}<div class="vstrip glance-works">${tile('tools', n(w.labor), 'Free hands')}${works(w)}</div>
  ${notesBlock(advisorNotes(w))}`;
}

function economy(w) {
  // Every action of this page stands beside its figure further down; the strip is for reading. The outlook can pass 100%, so it is a figure, not a ring.
  return `<div class="vstrip">${tile('coin', n(w.treasury), SIGNS.chest.name)}${tile('grain', n(w.grain), SIGNS.store.name)}${tile('market', (w.price / 100).toFixed(2), 'Grain price')}${tile('farm', `${Math.round(w.harvestForecast)}%`, 'Harvest outlook')}${tile('economy', `${w.taxRate}%`, 'Tax rate')}</div>`;
}

function people(w) {
  const total = Math.max(1, w.cohorts.reduce((s, c) => s + c.count, 0));
  return `${demography(w)}<div class="vstrip">${tile('people', n(w.population), SIGNS.people.name)}${tile('housing', n(w.housing), 'Housing')}${tile('tools', n(w.labor), 'Free hands')}${gauge(foodSummary(w), 'Can eat', 'bread')}</div>
  
  <div class="vcohorts">${w.cohorts.map(c => `<div class="vcohort" title="${e(c.name)}"><span class="vc-share" style="--share:${((c.count / total) * 100).toFixed(1)}%"></span><strong>${e(c.name)}</strong><span class="vc-n">${ico('people', 18)}${n(c.count)}</span><span class="vc-food">${ico('bread', 18)}${bar(c.food)}</span><span class="vc-w">${ico('coin', 18)}${n(c.wealth)}</span>${c.debt ? `<span class="vc-d">${ico('debt', 18)}${n(c.debt)}</span>` : ''}</div>`).join('')}</div>`;
}

function vitals(years) {
  const ys = years.slice(-12);
  if (!ys.length) return '';
  const max = Math.max(1, ...ys.flatMap(y => [y.births, y.deaths, y.arrivals || 0, y.departures || 0]));
  const col = (v, cls) => `<i class="${cls}" style="height:${Math.max(2, (v / max) * 100)}%"></i>`;
  return `<div class="vitals" aria-label="Births, deaths, arrivals and departures by year">${ys.map(y => `<span title="Year ${y.year}: ${y.births} born, ${y.deaths} died, ${y.arrivals || 0} arrived, ${y.departures || 0} left">${col(y.births, 'b')}${col(y.deaths, 'd')}${col(y.arrivals || 0, 'a')}${col(y.departures || 0, 'l')}<small>Year ${y.year}</small></span>`).join('')}</div><div class="vkey"><span><i class="b"></i>Born</span><span><i class="d"></i>Died</span><span><i class="a"></i>Arrived</span><span><i class="l"></i>Moved away</span></div>`;
}

function demography(w) {
  const L = w.living;
  if (!L) return '';
  const [c, a, e] = L.ages, total = Math.max(1, c + a + e), pct = v => ((v / total) * 100).toFixed(1);
  return `<div class="vdemo"><div class="vages" aria-label="Age structure"><div class="vage e" style="--w:${pct(e)}%"><span>Old, 60 and over</span><b>${n(e)}</b></div><div class="vage a" style="--w:${pct(a)}%"><span>Grown, 15 to 59</span><b>${n(a)}</b></div><div class="vage c" style="--w:${pct(c)}%"><span>Children</span><b>${n(c)}</b></div></div>${L.years.length ? `<div class="vvitals">${vitals(L.years)}</div>` : ''}</div>`;
}

function council(w) {
  return `<div class="vstrip">${tile('petition', w.decisions.length, 'Petitions')}${tile('military', n(w.activeLevy || 0), 'On service')}${w.factions.map(f => gauge(f.support, f.name, FACTION_ICON[f.id] ?? 'people')).join('')}</div>`;
}

function resources(w) {
  const s = k => n(publicStock(w, k));
  return `<div class="vstrip">${tile('timber', s('timber'), 'Timber')}${tile('stone', s('stone'), 'Stone')}${tile('ore', s('ore'), 'Ore')}${tile('iron', s('iron'), 'Iron')}${tile('tools', s('tools'), 'Tools')}${tile('people', n(w.labor), 'Free hands')}</div>`;
}

function honours(w) {
  const L = w.living, got = new Map((L?.honours || []).map(h => [h.id, h.day]));
  const deeds = deedsFor(w), governed = !!w.constitution;
  return `${governed ? '' : `<div class="vdign">${ico('laurel', 64)}<span><strong>${dignitas(w)}</strong><small>Dignitas</small></span><span class="vdign-n">${got.size} / ${HONOURS.length + deeds.length} honours</span></div>`}
  ${deeds.length ? `<h3 class="vdeeds-h">Deeds of ${e(w.content.scenarios[w.options.scenario].name.split(' · ')[0])}</h3><div class="vdeeds">${deeds.map(d => { const p = deedProgress(w, d.id); return `<div class="vdeed ${got.has(d.id) ? 'on' : ''}">${ico(d.icon, 52)}<div><strong>${e(d.title)}</strong><small>${e(d.text)}</small><i style="--p:${p}%"></i></div><b>${governed ? '' : '●'.repeat(d.points)}</b></div>`; }).join('')}</div>` : ''}
  ${governed ? '' : `<div class="vhonours">${HONOURS.map(h => `<div class="vhon ${got.has(h.id) ? 'on' : ''}" title="${e(h.text)}">${ico('laurel', 40)}<strong>${e(h.title)}</strong><small>${e(h.text)}</small><b>${'●'.repeat(h.points)}</b></div>`).join('')}</div>`}
  ${L ? '' : '<p class="vnote">Honours are recorded in campaigns using the Living rules.</p>'}`;
}

// One row per crop across the March-to-February year: sowing and harvest windows, the day the crop comes in, and today.
function cropYear(w, crops) {
  const pct = day => `${((day - 1) * 100 / 360).toFixed(2)}%`, today = w.day % 360 + 1;
  const first = w.day - w.day % 360, on = day => dayLabel(w, first + day), months = civilMonths(w), now = months.findLastIndex(([at]) => at <= today - 1);
  const span = ([from, to], kind, label) => (from <= to ? [[from, to]] : [[from, 360], [1, to]]).map(([a, b]) => `<i class="${kind}" style="left:${pct(a)};width:${((b - a + 1) * 100 / 360).toFixed(2)}%" title="${e(label)}"></i>`).join('');
  return `<figure class="vyear"><figcaption>Crop production through the year</figcaption><div class="vyear-months"><span></span><div>${months.map(([at, month], i) => { const m = civilShort(month), to = months[i + 1]?.[0] ?? 360; return `<b class="${i === now ? 'now' : ''}" style="flex:${to - at} 1 0;min-width:0;overflow:hidden">${to - at < 12 ? '' : m}</b>`; }).join('')}</div></div>
  ${crops.map(c => `<div class="vyear-row"><span>${ico(c.id, 20)}${e(c.label)}</span><div>${c.sowing.map(x => span(x, 'sow', `Sowing: ${on(x[0] - 1)} to ${on(x[1] - 1)}`)).join('')}${c.harvestWindow ? span(c.harvestWindow, 'reap', `Harvest: ${on(c.harvestWindow[0] - 1)} to ${on(c.harvestWindow[1] - 1)}`) : ''}<u style="left:${pct(c.harvestDay % 360 + 1)}" title="Comes in on ${e(on(c.harvestDay % 360))}"></u><s style="left:${pct(today)}"></s></div><small>${e(c.harvestNow ? 'Harvest' : c.sowingNow ? 'Sowing' : `In on ${on(c.harvestDay % 360)}`)}</small></div>`).join('')}
  <div class="vkey"><span><i class="sow"></i>Sowing</span><span><i class="reap"></i>Harvest</span><span><i class="in"></i>Crop comes in</span><span><i class="today"></i>Today</span></div></figure>`;
}

// The sky as a farmer read it: the moon of tonight with the rule kept for it, and the four risings and settings
// that divided his year, computed for the town's latitude and the campaign's year (night-sky.js). They belong to
// the sun's year, so each is also given the civil date it falls on this year.
function skyCard(w) {
  const moon = moonOf(w), first = w.day - w.day % 360, today = w.day - first, signs = starSigns(campaignYear(w), latitudeOf(w));
  const next = signs.find(s => s.day >= today) ?? signs[0];
  return `<figure class="vsky"><figcaption>The sky</figcaption>
   <div class="vmoon">${moonIcon(moon.elongation, 44)}<span><strong>${e(moon.latin)}</strong><small>${e(moon.english)} · ${moon.key === 'silens' ? 'no moon tonight' : `${tally(Math.round(moon.age), 'days')} old`}</small><em>${e(moon.lore)}</em></span></div>
   <ol class="vsigns">${signs.map(s => { const away = (s.day - today + 360) % 360; return `<li class="${s === next ? 'next' : ''}"><strong>${e(s.latin)}</strong><small>${e(dayLabel(w, first + s.day))}${s === next ? ` · ${away === 0 ? 'this dawn' : `in ${away} day${away === 1 ? '' : 's'}`}` : ''}</small><p>${e(s.meaning)}</p></li>`; }).join('')}</ol>
   <p class="vnote">The moon’s phase is the real one for this season of ${e(yearLabel((w.startYearBCE ?? 240) - Math.floor(w.day / 360)))}. The star signs are worked out for this town’s latitude, with the stars where the precession of the equinoxes had them then; the farm calendars give rounder dates, taken from Greek and Egyptian observers. See both from the street: <b>Street</b> in the map switch, after dark.</p></figure>`;
}

/** The day in full: as the town writes it, the Gregorian date, whose consulship it is at Rome and who is archon at Athens. The last two are folded away where the page is about something else. */
export function dayCard(w, icon, folded = false) {
  const { roman, auc } = almanacDate(w.day, w.startYearBCE ?? 240), [city, ...lines] = dateLinesOf(w), small = line => `<small>${e(line)}</small>`, head = `<strong data-tip="${e(city)}">${e(roman)} ${auc}\u00a0AUC</strong>${small(lines.pop())}`, more = lines.map(small).join('');
  return folded && more ? `<details class="valm-now"><summary>${ico(icon, 34)}<span>${head}</span></summary>${more}</details>` : `<div class="valm-now">${ico(icon, 56)}<span>${head}${more}</span></div>`;
}
function almanac(w) {
  const seasonal = almanacForWorld(w), now = seasonal.date, evidenced = seasonal.calendar.profile === 'mediterranean-v1';
  const harvestMonths = new Set((evidenced ? seasonal.calendar.crops.filter(c => (w.logistics?.crops || []).some(x => x.crop === c.id)).map(c => c.harvestDay) : (w.logistics?.crops || []).map(c => w.content?.crops?.[c.crop]).filter(Boolean).map(c => harvestDayOf(w, c))).map(d => Math.floor(d % 360 / 30)));
  // Feasts fall on their civil dates; the work of the fields follows the sun. Each month of the farmer's year shows the feasts that land in it this year.
  const first = w.day - w.day % 360, feasts = MONTHS.map(() => []);
  for (let d = first; d < first + 360; d++) { const f = feria(w, d); if (f) feasts[Math.floor((d - first) / 30)].push(f[2].replace(/^the /, '')); }
  const soon = feriaeAhead(w, 30), spans = MONTHS.map((_, i) => [...new Set([0, 29].map(d => monthOf(w, first + i * 30 + d)))].join('–'));
  const c = now.civil, feast = i => feasts[i].length ? feasts[i].join(', ') : 'No public feast';
  return `${dayCard(w, seasonal.month.icon)}
  <p class="intro">${e(seasonal.month.work)}</p><p class="vfeast">${ico('festival', 18)}In the next 30 days: ${e(soon.length ? soon.map(([day, name]) => `${name.replace(/^the /, '')}, ${dayLabel(w, day)}`).join('; ') : 'no public feast')}.</p>
  ${evidenced ? cropYear(w, seasonal.calendar.crops) : ''}${skyCard(w)}
  <div class="valm">${MONTHS.map((m, i) => `<div class="vmon ${i === now.month ? 'now' : ''} ${harvestMonths.has(i) ? 'reap' : ''}">${ico(m.icon, 34)}<strong>${monthNames()[i].startsWith(spans[i].replace('.', '')) ? monthNames()[i] : `${spans[i]} <small>by the sun, ${monthNames()[i]}</small>`}</strong><p>${e(m.work)}</p><small>${ico('festival', 14)}${e(feast(i))}</small>${harvestMonths.has(i) ? `<b class="vreap">${ico('grain', 14)}Your estates reap</b>` : ''}</div>`).join('')}</div>
  <p class="vnote">The months above are the sun’s: the farmer’s year after Cato, Varro and Columella, in twelve even months from the spring. The town’s calendar is the Roman civil one, of 355 days with a month put in when the pontifices choose. ${c.julian ? 'Since Caesar’s reform it keeps step with the sun.' : c.ahead > 20 ? `It stands ${tally(c.ahead, 'days')} ahead of the sun this year, so each feast falls that much early in the season.` : 'This year it stands close to the sun.'} Every date is therefore given twice: as the town wrote it, and in the Gregorian calendar carried back, which tells you the season.</p>${calendarDisclosure(w)}`;
}

function chronicleHero(w) {
  const L = w.living;
  if (!L) return '';
  const next = CHRONICLE.slice(L.news).find(e => e.yearBCE <= w.startYearBCE);
  return `<div class="vstrip">${tile(L.war ? 'military' : 'laurel', L.war ? e(L.war) : 'Peace', L.war ? 'At war' : 'The Republic')}${tile('shield', L.wars, 'Wars seen through')}${tile('landing', L.served, 'Grain sent to the legions')}${next && w.historyMode === 'chronology' ? tile('clepsydra', `${next.yearBCE} BCE`, 'Next recorded event') : ''}</div>`;
}

const BUILDERS = { advisors, economy, people, council, resources, honours, almanac, chronicle: chronicleHero };

/** Visual summary HTML for a panel, or '' when the panel has none. Never throws. */
export function panelHero(world, panel) {
  try {
    return BUILDERS[panel] ? `<section class="vhero" aria-label="Summary">${BUILDERS[panel](world)}</section>` : '';
  } catch {
    return '';
  }
}

/** Year-end card shown when a new census year is recorded (living rules). */
export function yearReport(w, y) {
  const honours = (w.living?.honours || []).filter(h => h.day > (y.year - 1) * 360 && h.day <= y.year * 360).map(h => honourOf(h.id)).filter(Boolean);
  const dPop = y.population - y.startPopulation, dCoin = y.treasury - y.startTreasury;
  const sign = v => (v > 0 ? `+${n(v)}` : v < 0 ? `−${n(-v)}` : '0');
  const soc = w.society, vote = soc?.elections.findLast(x => x.office === soc.primaryOffice && x.day > (y.year - 1) * 360 && x.day <= y.year * 360), mine = vote?.ballots.find(b => b.actor === soc.player), best = vote?.ballots.find(b => b.actor !== soc.player), seat = soc?.offices.find(o => o.id === soc.primaryOffice);
  const polls = w.constitution?.polls.filter(p => p.day > (y.year - 1) * 360 && p.day <= y.year * 360) ?? [];
  const chosen = polls.length ? `<p class="yr-vote">${ico('laurel', 22)}${polls.map(p => `${e(p.order.slice(0, p.seats).map(o => personOf(w, o.person)?.name ?? 'somebody since dead').join(' and '))} ${p.seats > 1 ? 'were' : 'was'} chosen ${e(titleIn(w, p.office))}`).join('; ')}.</p><p>What is said of the town: ${e(regardWord(w.constitution.regard.now).toLowerCase())}.</p>` : '';
  const three = w.constitution?.closed?.three ?? [], because = three.length ? `<section class="yr-three"><h3>Because of you, or because you were not there</h3><ul>${three.map(d => `<li class="${d.good ? 'pro' : 'con'}">${e(d.text)}</li>`).join('')}</ul></section>` : '';
  const verdict = !vote ? chosen : `<p class="yr-vote ${vote.winner === soc.player ? 'won' : 'lost'}">${ico('laurel', 22)}${vote.winner === soc.player ? `The town returned you as ${e(seat.name.replace(/^(?!Latin|Roman|Sicilian)[A-Z]/, c => c.toLowerCase()))}, with ${tally(n(mine.votes), 'votes')}${best ? `; ${e(soc.actors.find(a => a.id === best.actor)?.name ?? 'your rival')} had ${n(best.votes)}` : ''}.` : `${e(soc.actors.find(a => a.id === vote.winner)?.name ?? 'Another household')} won the vote for ${e(seat.name.replace(/^(?!Latin|Roman|Sicilian)[A-Z]/, c => c.toLowerCase()))}${mine ? `, ${n(vote.ballots[0].votes)} to your ${n(mine.votes)}` : ''}. Works, spending and taxes are theirs until the next vote.`}</p>`;
  return `<div class="yr-head">${ico('laurel', 54)}<div><small>Year ${y.year}${y.war ? ` · ${e(y.war)}` : ''}</small><strong>The year’s reckoning</strong></div></div>
  <div class="vstrip">${tile('people', sign(dPop), 'Residents')}${tile('spring', n(y.births), 'Born')}${tile('urn', n(y.deaths), 'Died')}${tile('landing', n(y.arrivals), 'Settled')}${tile('road', n(y.departures || 0), 'Moved away')}${tile('grain', n(y.harvest), 'Harvest')}${tile('coin', sign(dCoin), SIGNS.chest.name)}${gauge(y.minFood, 'Leanest month', 'bread')}</div>
  ${because}${verdict}
  ${honours.length ? `<div class="yr-hon">${honours.map(h => `<span>${ico('laurel', 26)}${e(h.title)}</span>`).join('')}</div>` : ''}`;
}
