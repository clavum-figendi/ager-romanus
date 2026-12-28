// The card behind whatever stands on a page: a person, a group, a figure, a measure, an office, a word. One reference opens
// one card, wherever it is met, and what a card names can be opened from it in turn. It reads the town and changes nothing.
// What holds for every town is in polity/entries.js; what is counted here is counted from the campaign.
import { tally } from './number-words.js';
import { lower, upper } from './kernel.js';
import { escapeHTML as e, number as n } from './view.js';
import { ico } from './icons.js';
import { date, mark } from './polity-ui-kit.js';
import { faceHTML } from './face-picture.js';
import { AFFAIRS, HOUSE, affairIn, affairs, holdersOf, inTown, isOffice, nameOf, officesOf, personOf, purse, rights, titleIn, you } from './polity/state.js';
import { INTERESTS, KINDS, ageOf, debtsOf, feeling, standingWord, tie } from './polity/people.js';
import { PURPOSES } from './polity/purposes.js';
import { jobOf } from './polity/familia.js';
import { reasonsFor } from './polity/reasons.js';
import { talk } from './polity/regard.js';
import { income } from './polity/revenue.js';
import { monthlyUpkeep } from './civic-costs.js';
import { PARTS } from './polity/desk.js';
import { nextPoll } from './polity/government.js';
import { entry } from './polity/entries.js';
import { AIMS, GROUPS, KIND, PURPOSE_SIGNS, SIGNS, SKILLS } from './signs.js';
import { aimsFor } from './polity/aims.js';
import { traceOf } from './traces.js';

// ── The pieces of a card ──
/** A thing that can be opened: its sign and its short name. */
export const link = (ref, html, more = '') => `<button type="button" class="card-tag ${more}" data-about="${e(ref)}">${html}</button>`;
export const groupTag = (id, more = '') => { const g = GROUPS[id]; return g ? link(`group:${id}`, `${ico(g.icon, 22)}<span>${g.short}</span>`, more) : ''; };
export const purposeTag = (id, more = '') => link(`decree:${id}`, `${ico(PURPOSE_SIGNS[id]?.[0] ?? 'petition', 22)}<span>${e(PURPOSES[id].name)}</span>`, more);
export const personTag = (w, id, more = '') => { const p = personOf(w, id); return p ? link(`person:${id}`, `${faceHTML(id, p.name, 'tiny')}<span translate="no">${e(p.name)}</span>`, more) : ''; };
const line = (icon, html) => `<li>${ico(icon, 20)}<div>${html}</div></li>`;
const lines = list => { const kept = list.filter(Boolean); return kept.length ? `<ul class="about-lines">${kept.join('')}</ul>` : ''; };
const tags = list => list.length ? `<div class="tags">${list.join('')}</div>` : '';
/** From enemy to friend, with where somebody stands on it. */
const scale = (value, low, high, label) => `<div class="about-scale" role="img" aria-label="${e(label)}"><i style="--at:${Math.round((value - low) * 100 / (high - low))}%" class="${value * 3 > high ? 'good' : value * 3 < low ? 'bad' : ''}"></i></div>`;
const go = (panel, label) => panel ? `<button type="button" class="about-go" data-panel="${e(panel)}">${e(label)}${ico('forward', 16)}</button>` : '';
const head = (picture, title, kicker, right = '', plain = false) => `<header>${picture}<div><strong${plain ? ' translate="no"' : ''}>${e(title)}</strong>${kicker ? `<small>${kicker}</small>` : ''}</div>${right}</header>`;

// ── People ──
const TRAIT = Object.freeze({ careful: 'Weighs a thing twice. What he pays for is sound, and late.', greedy: 'Takes the profitable course, and some of what passes through his hands.', honest: 'Takes the fair course. He sends a gift back, and remembers that it was offered.', idle: 'What he looks after brings in less.', bold: 'Says yes sooner than others.', vain: 'Likes to be asked, and to be named.', devout: 'Listens when the gods are spoken of.', stubborn: 'Hardly changes his mind before a vote.' });
const TRAIT_SIGN = Object.freeze({ careful: 'modius', greedy: 'coin', honest: 'council', idle: 'clouds', bold: 'arms', vain: 'laurel', devout: 'temple', stubborn: 'stone' });
/** What somebody may do for the town by the offices he holds, in the order in which one would ask him. */
const canBring = (w, id) => AFFAIRS.filter(a => affairs(w)[a].propose.some(o => isOffice(w, o) && holdersOf(w, o).some(h => h.holder === id)));
const roleOf = (w, p) => { const held = officesOf(w, p.id).map(o => titleIn(w, o)); return held.length ? held.join(', ') : p.household === HOUSE ? p.roles.includes('household') ? jobOf(p) || 'of your household' : 'of your family' : p.roles.includes('council') ? 'councillor' : p.roles.find(r => !['broker', 'freed'].includes(r)) ?? 'known in the town'; };
function person(w, id) {
  const p = personOf(w, id); if (!p) return ''; const own = p.household === HOUSE, t = tie(p, HOUSE), why = own ? [] : reasonsFor(w, id).slice(0, 2), debts = debtsOf(w, id).filter(o => o.debtor === you(w) || o.creditor === you(w)), brings = canBring(w, id), word = w.constitution.agreements[id], his = p.sex === 'f' ? 'Her' : 'His', best = Object.entries(p.skills).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 2);
  return `${head(faceHTML(id, p.name, 'large'), p.name, `${e(roleOf(w, p))} · ${tally(ageOf(w, p), 'years')} old`, '', true)}
    ${own ? '' : `<div class="about-tie">${scale(t, -100, 100, feeling(t))}<p><b>${upper(feeling(t))}</b>${why[0] ? ` <span class="${why[0].n > 0 ? 'up' : 'down'}">since ${e(why[0].why)}</span>` : ''}</p></div>`}
    ${lines([
      GROUPS[p.interest] && line(GROUPS[p.interest].icon, `<span>Speaks for</span> ${groupTag(p.interest)}`),
      brings.length && line('petition', `<span>May bring before the council</span> ${tags(brings.slice(0, 6).map(a => link(`affair:${a}`, `<span>${e(affairIn(a))}</span>`)))}`),
      !brings.length && p.roles.includes('council') && line('council', '<span>Has a voice in the council</span>'),
      p.roles.includes('broker') && line('uti', '<span>Brings others to the vote</span>'),
      ...debts.map(o => line('clasp', o.debtor === you(w) ? `<span>${o.kind === 'support' ? 'You owe a good turn' : `You promised: ${e(KINDS[o.kind] ?? o.kind)}`}</span>${o.due ? ` <small>${date(w, o.due)}</small>` : ''} ${link('turn:owe', '<span>What is that?</span>')}` : `<span>${o.kind === 'support' ? 'Owes you a good turn' : `Promised you: ${e(KINDS[o.kind] ?? o.kind)}`}</span> ${link('turn:owed', '<span>What is that?</span>')}`)),
      word && line('uti', `<span>${his} word is given to</span> ${personTag(w, word)}`),
      ...p.traits.map(t => line(TRAIT_SIGN[t] ?? 'ring', link(`trait:${t}`, `<span>${upper(t)}</span>`))),
      best.length && line(SKILLS[best[0][0]][0], best.map(([k, v]) => `<span class="about-skill">${SKILLS[k][1]} <meter min="0" max="100" value="${v}"></meter></span>`).join(' ')),
      p.condition !== 'freeborn' && line('pileus', `<span>${upper(p.condition)}</span>`),
      !own && line('ring', `<span>${upper(standingWord(p.standing))}</span>`),
      p.where !== 'town' && line('walk', `<span>${p.where === 'country' ? 'Lives in the country' : p.where === 'army' ? 'Is with the army' : 'Is away'}</span>`),
    ])}<footer>${go('faces', 'Faces').replace('data-panel', `data-face-page="${e(id)}" data-panel`)}</footer>`;
}

// ── Groups ──
const LIKED = 6;
/** How far two groups want the same: over all that can be decreed, −100 to 100. */
export function agreement(a, b) { let sum = 0, all = 0; for (const { wanted } of Object.values(PURPOSES)) { const x = wanted[a] ?? 0, y = wanted[b] ?? 0; if (x && y) { sum += Math.sign(x * y) * Math.min(Math.abs(x), Math.abs(y)); all += Math.min(Math.abs(x), Math.abs(y)); } } return all ? Math.round(sum * 100 / all) : 0; }
/** The groups that live in this town, each with those who are known in it, how they feel towards you and what they weigh. */
export function groupsOf(w) {
  const by = Map.groupBy(w.people.filter(p => p.household !== HOUSE && !p.roles.includes('roman')), p => p.interest), here = [...by.keys()].filter(k => GROUPS[k]);
  return here.map(id => {
    const all = by.get(id), speak = all.filter(p => p.roles.includes('broker') || officesOf(w, p.id).length).concat(all.filter(p => p.roles.includes('council'))).filter((p, i, list) => list.indexOf(p) === i), others = here.filter(k => k !== id).map(k => ({ id: k, n: agreement(id, k) })).sort((a, b) => b.n - a.n || a.id.localeCompare(b.id));
    return { id, known: all.length, council: all.filter(p => p.roles.includes('council')).length, brokers: all.filter(p => p.roles.includes('broker')).length, feeling: Math.round(all.reduce((n, p) => n + tie(p, HOUSE), 0) / all.length), speak, near: others.filter(o => o.n >= 25).slice(0, 2).map(o => o.id), far: others.filter(o => o.n <= -25).reverse().slice(0, 2).map(o => o.id) };
  }).sort((a, b) => b.council * 2 + b.brokers * 3 - a.council * 2 - a.brokers * 3 || a.id.localeCompare(b.id));
}
/** What a group would like to see decreed, and what it would not. */
export const wishes = (id, side, k = 4) => Object.entries(PURPOSES).filter(([, p]) => (p.wanted[id] ?? 0) * side >= LIKED).sort((a, b) => ((b[1].wanted[id] ?? 0) - (a[1].wanted[id] ?? 0)) * side || a[0].localeCompare(b[0])).slice(0, k).map(([p]) => p);
function group(w, id) {
  const g = GROUPS[id], x = groupsOf(w).find(x => x.id === id); if (!g) return ''; if (!x) return `${head(ico(g.icon, 44), g.short, '')}<p>Nobody here speaks for them.</p>`;
  return `${head(ico(g.icon, 44), g.short, `${tally(x.council, 'councillors')} · ${tally(x.brokers, 'people')} who bring others to the vote`)}
    <div class="about-tie">${scale(x.feeling, -60, 60, feeling(x.feeling))}<p><b>Towards your house: ${feeling(x.feeling)}</b></p></div>
    ${lines([line('people', `<span>They listen to</span> ${tags(x.speak.slice(0, 3).map(p => personTag(w, p.id)))}`), line('uti', `<span>They would like</span> ${tags(wishes(id, 1).map(p => purposeTag(p, 'up')))}`), line('antiquo', `<span>They are against</span> ${tags(wishes(id, -1).map(p => purposeTag(p, 'down'))) || '<small>nothing in particular</small>'}`),
      x.near.length && line('clasp', `<span>Often of one mind with</span> ${tags(x.near.map(k => groupTag(k)))}`), x.far.length && line('council', `<span>Often against</span> ${tags(x.far.map(k => groupTag(k)))}`)])}<footer>${go('groups', 'All the groups')}</footer>`;
}

// ── Stores and money ──
const signed = q => `${q < 0 ? '−' : '+'}${n(Math.abs(q))}`;
const RES = Object.freeze({
  chest: w => { const list = income(w), up = monthlyUpkeep(w), sum = list.reduce((t, x) => t + x.coins, 0) - up; return { value: w.treasury, unit: 'coins', what: 'The town’s money. It is paid out only under a decree.', rows: [...list.map(x => [x.name, x.coins]), ['Repairs and wages', -up]], sum: ['In a month', sum], more: ['rents', 'measures', 'levy'], panel: ['books', 'The books'] }; },
  store: w => { const g = w.stats.grainLedger ?? {}; return { value: w.grain, unit: 'measures', what: 'The town’s own grain, under seal. Households buy their bread at the market; the store is opened by a decree.', rows: [g.imports && ['Bought and landed', g.imports], g.aid && ['Handed out', -g.aid]].filter(Boolean), more: ['stock', 'purchase', 'dealers'], also: 'unit:measure', panel: ['books', 'The books'] }; },
  purse: w => { const p = purse(w); return { value: p.wealth, unit: 'coins', what: 'The money of your own house. It pays for gifts, journeys, your fields, and whatever the town will not pay for.', rows: [p.debt && ['Owed', -p.debt]].filter(Boolean), how: 'Your crops, rents, shops and voyages fill it.', panel: ['estate', 'Your estate'] }; },
  timber: w => ({ value: w.timber, unit: 'loads', what: 'Timber in the public yard, for works and for householders who build.', rows: [], more: ['yards'], panel: ['resources', 'Works & trades'] }), stone: w => ({ value: w.stone, unit: 'loads', what: 'Stone in the public yard, for works and for householders who build.', rows: [], more: ['yards'], panel: ['resources', 'Works & trades'] }),
  people: w => ({ value: w.population, unit: 'people', what: 'Those who live inside the walls.', rows: [], more: ['plots', 'settlers', 'water'], panel: ['people', 'Households'] }), labour: w => ({ value: w.constitution.labourDays, unit: 'days', what: 'Days of work that citizens owe the town. They stand in for hired hands on public works.', rows: [], panel: ['government', 'Who decides'] }),
});
function res(w, id) {
  const r = RES[id]?.(w); if (!r) return ''; const s = SIGNS[id];
  return `${head(ico(s.icon, 44), s.name, '', `<b class="about-value">${n(r.value)}</b>`)}<p>${r.what}</p>${r.rows.length ? `<table class="about-table"><tbody>${r.rows.map(([k, v]) => `<tr><td>${e(k)}</td><td class="${v < 0 ? 'down' : 'up'}">${signed(v)}</td></tr>`).join('')}${r.sum ? `<tr class="sum"><th>${r.sum[0]}</th><td class="${r.sum[1] < 0 ? 'down' : 'up'}">${signed(r.sum[1])}</td></tr>` : ''}</tbody></table>` : ''}
    ${lines([r.how && line('plus', `<span>${r.how}</span>`), r.more && line('plus', `<span>What brings more</span> ${tags(r.more.map(p => purposeTag(p)))}`), r.also && line('modius', link(r.also, '<span>How much is a measure?</span>'))])}<footer>${go(...r.panel)}</footer>`;
}

// ── Good turns ──
function turn(w, side) {
  const me = you(w), list = debtsOf(w, me).filter(o => side === 'owe' ? o.debtor === me : o.creditor === me);
  return `${head(ico('clasp', 44), 'A good turn', side === 'owe' ? 'owed by you' : 'owed to you')}<p>${side === 'owe' ? 'Somebody has done something for you. When he brings something of his own before the council, you speak for it. Then you are quits.' : 'Somebody is in your debt. You can call it in once: for his voice in the council, or for the men he brings to a vote.'}</p>
    ${lines([side === 'owe' ? line('uti', '<span>Speak for him: you are quits, and your name gains</span>') : line('uti', '<span>His voice, once, when you ask for it</span>'), side === 'owe' ? line('antiquo', '<span>Say nothing, or speak against him: he remembers it, and tells others</span>') : line('clepsydra', '<span>It does not run out by itself</span>'), list.length ? line('people', tags(list.slice(0, 8).map(o => personTag(w, side === 'owe' ? o.creditor : o.debtor)))) : line('people', `<small>${side === 'owe' ? 'You owe nobody anything.' : 'Nobody owes you anything.'}</small>`)])}<footer>${go('faces', 'Faces')}</footer>`;
}

// ── Measures ──
const UNIT = Object.freeze({
  sextarius: ['sextarius', 'Sextarius', 'About half a litre: a large cup.', [['modius', 'Sixteen fill a modius.']], 'attested'], modius: ['modius', 'Modius', 'A little under nine litres: a bucket of grain.', [['sextarius', 'It holds sixteen sextarii.'], ['military', 'A soldier ate about four in a month.']], 'attested'],
  measure: ['modius', 'A measure', 'What the store is counted in: about five modii, or forty-four litres.', [['people', 'It feeds a grown man for a month and a little more.']], 'invented'], load: ['sack', 'A load', 'What one mule carries: a sack on each side.', [['modius', 'In this account it is told in modii.']], 'inferred'],
  iugerum: ['land', 'Iugerum', 'A quarter of a hectare: what a yoke of oxen ploughs in a day.', [], 'attested'], coin: ['coin', 'A coin', 'It stands for ten sesterces.', [['basket', 'A labourer earns about three sesterces in a day.']], 'invented'],
});
const unit = (w, id) => { const u = UNIT[id]; if (!u) return ''; const [icon, name, what, rows, label] = u; return `${head(ico(icon, 44), name, 'a measure', disc(label))}<p>${what}</p>${lines(rows.map(([i, t]) => line(i, `<span>${t}</span>`)))}`; };

// ── The day ──
function time(w) {
  const mine = w.agenda.filter(a => a.person === you(w) && a.day === w.day);
  return `${head(ico('clepsydra', 44), 'The parts of the day', 'today')}<ol class="about-parts">${PARTS.map((name, i) => { const a = mine.some(x => x.part <= i && i < x.part + x.parts); return `<li class="${a ? 'taken' : 'free'}"><i></i><span>${name}</span></li>`; }).join('')}</ol>
    ${lines([line('petition', '<span>One: a word, a proposal, an answer</span>'), line('eye', '<span>Two: to go and see</span>'), line('walk', '<span>Three or four: a ride to the far farms</span>'), line('dawn', '<span>When the day is full, it is done on the next that has room</span>')])}<footer>${go('day', 'The day')}</footer>`;
}

// ── How firmly something is known ──
const SURE = Object.freeze({ attested: ['Attested', 'A source says so for this town and this time.'], partly: ['Attested in part', 'A source says part of it. The rest is worked out or made up.'], inferred: ['Inferred', 'Worked out from other towns, or from later sources.'], invented: ['Invented', 'Made up for the game, because no source says.'] });
const disc = kind => `<button type="button" class="sure ${kind}" data-about="sure:${kind}" aria-label="${SURE[kind][0]}"><i class="pl-dot ${kind}" aria-hidden="true"></i></button>`;
const sure = id => { const s = SURE[id]; return s ? `${head(`<i class="pl-dot big ${id}"></i>`, s[0], '')}<p>${s[1]}</p><ul class="sure-key">${Object.entries(SURE).map(([k, [name]]) => `<li class="${k === id ? 'now' : ''}"><i class="pl-dot ${k}"></i> ${name}</li>`).join('')}</ul><footer>${go('history', 'The Compendium')}</footer>` : ''; };

// ── Everything else has an entry ──
/** The sign at the head of a card that is told by an entry. */
const ENTRY_SIGN = Object.freeze({ office: () => 'laurel', body: () => 'curia', affair: k => ({ spend: 'coin', works: 'tools', lease: 'land', market: 'market', tax: 'coin', coin: 'coin', levy: 'military', alarm: 'shield', foreign: 'region', justice: 'council', capital: 'sella', elections: 'uti', census: 'petition', admission: 'wagon', rites: 'temple' })[k], decree: k => PURPOSE_SIGNS[k]?.[0], bar: k => ({ name: 'ring', known: 'laurel', tie: 'people', debts: 'clasp', service: 'military', rome: 'rome', patron: 'chronicle', purse: 'domus', regard: 'city', health: 'health', mood: 'hinterland', resentment: 'door', temper: 'realm', price: 'market', unrest: 'warning', support: 'people', skill: 'history', 'talk-bread': 'bread', 'talk-justice': 'council', 'talk-water': 'water', 'talk-debt': 'debt', 'talk-quiet': 'warning', 'talk-safety': 'shield', 'talk-market': 'market', 'talk-gods': 'temple' })[k], matter: () => 'petition', order: k => ({ 'polity.stand': 'sella', 'polity.canvass': 'uti', 'polity.inspect': 'hinterland', 'polity.inquest': 'modius', 'polity.vote': 'uti', 'polity.mandate': 'sella', 'polity.ask': 'clasp', 'polity.patron': 'chronicle', 'polity.field': 'plough', 'polity.neighbour': 'region', 'realm.garrison': 'shield', 'visit.go': 'route', 'civic.speech': 'rostra', build: 'tools' })[k] ?? 'petition', refusal: () => 'cross', latin: () => 'history', status: () => 'city', phase: () => 'curia', thing: () => 'info', badge: () => 'info', defeat: () => 'cypress', path: () => 'milestone' });
/** Who is for a decree and who is against it, as signs. */
const sides = (w, id) => { const here = new Set(groupsOf(w).map(g => g.id)), side = s => Object.entries(PURPOSES[id].wanted).filter(([k, v]) => v * s >= 4 && here.has(k)).sort((a, b) => (b[1] - a[1]) * s).slice(0, 5).map(([k]) => groupTag(k, s > 0 ? 'up' : 'down')); return lines([line('uti', tags(side(1)) || '<small>Nobody in particular</small>'), side(-1).length && line('antiquo', tags(side(-1)))]); };
/** How a figure stands at present and what last moved it. */
function measured(w, key) {
  const g = w.constitution, need = key.startsWith('talk-') ? talk(w).find(t => `talk-${t.id}` === key) : null, value = need?.value ?? { name: personOf(w, you(w))?.standing, rome: w.settlement.realm.rome.influence, patron: w.settlement.realm.rome.friends[0].favour, service: g.service, regard: g.regard.now }[key], causes = ['name', 'rome', 'patron', 'service'].includes(key) ? reasonsFor(w, key).slice(0, 4) : [];
  if (key === 'price') return `<p><b class="about-value">${(w.price / 100).toFixed(2).replace(/0$/, '')} ×</b> the usual price</p>`; if (value === undefined) return '';
  return `<meter class="about-meter" min="0" max="100" low="40" high="60" optimum="100" value="${value}" aria-label="${value} of 100"></meter>${need ? `<p>${e(need.text)}</p>` : ''}${causes.length ? `<ul class="about-causes">${causes.map(r => `<li><i class="arrows ${r.n > 0 ? 'up' : 'down'}">${r.n > 0 ? '▲' : '▼'}</i> <span>${e(upper(r.why))}</span> <small>${date(w, r.day)}</small></li>`).join('')}</ul>` : ''}`;
}
function told(w, ref) {
  const x = entry(w, ref); if (!x) return ''; const [kind, key] = [ref.slice(0, ref.indexOf(':')), ref.slice(ref.indexOf(':') + 1)], holders = kind === 'office' ? holdersOf(w, key) : [], a = kind === 'affair' ? affairs(w)[key] : null, step = (icon, label, ids) => ids.length ? line(icon, `<span>${label}</span> ${tags(ids.map(id => link(`${isOffice(w, id) ? 'office' : 'body'}:${id}`, `<span>${e(titleIn(w, id))}</span>`)))}`) : '';
  return `${head(ico(ENTRY_SIGN[kind]?.(key) ?? 'info', 44), x.title, '', x.evidence ? mark(x.evidence, w) : '')}${kind === 'bar' ? measured(w, key) : ''}<p>${e(x.what)}</p>${kind === 'decree' ? sides(w, key) : a?.decide.length ? lines([step('petition', 'Brings it', a.propose), step('uti', 'Must agree', a.decide), step('tools', 'Carries it out', a.carryOut), step('antiquo', 'May forbid it', a.block)]) : x.why ? `<p><b>For you.</b> ${e(x.why)}</p>` : ''}
    ${holders.length ? tags(holders.map(h => personTag(w, h.holder))) : ''}${x.moves && !a ? `<p><b>What moves it.</b> ${e(x.moves)}</p>` : ''}${x.source ? `<p class="fine-print">${e(x.source)}</p>` : ''}${x.go ? `<footer>${go(x.go, x.label)}</footer>` : ''}`;
}

/** What a scene of its own rests on: how firmly, and on which sources. */
const CASE = Object.freeze({
  measure: ['modius', 'The short measure', 'partly', ['The measures are Roman: a modius holds sixteen sextarii.', 'Whoever sold by a false measure could be sued for the rest. Trebatius, in Cicero’s time, also gave an action for fraud against a man who lent false weights.', 'Aediles broke false measures in the market.', 'The four sales are made up, between people of this town.'], 'Digest 4.3.18.3; 19.1.32. Persius 1.129–130; Juvenal 10.100–102. Volusius Maecianus, Distributio. Varro, On Agriculture 1.57, on storage.'],
});
const rests = (w, id) => { const c = CASE[id]; return c ? `${head(ico(c[0], 44), c[1], SURE[c[2]][0], disc(c[2]))}${lines(c[3].map(t => line(c[0], `<span>${t}</span>`)))}<p class="fine-print">${c[4]}</p>` : ''; };
/** What may help towards an aim, each a way to its card. */
export const helpTag = (w, ref) => { const [kind, key] = [ref.slice(0, ref.indexOf(':')), ref.slice(ref.indexOf(':') + 1)]; return kind === 'decree' ? purposeTag(key) : link(ref, `${ico(kind === 'turn' ? 'clasp' : ENTRY_SIGN[kind]?.(key) ?? 'info', 22)}<span>${kind === 'turn' ? 'A good turn' : e(entry(w, ref)?.title ?? '')}</span>`); };
/** How far one has come with an aim: a bar with the figure and the goal. */
export function aimBar(w, g) { const now = g.now(w), all = g.goal; return now === null ? '<span class="aim-bar later"></span>' : `<span class="aim-bar${now >= all ? ' full' : ''}" role="img" aria-label="${n(now)} of ${n(all)}"><i style="width:${Math.min(100, Math.round(now * 100 / all))}%"></i><b>${n(now)} / ${n(all)}</b></span>`; }
function aim(w, id) { const g = aimsFor(w).goals.find(g => g.id === id), x = AIMS[id]; return g ? `${head(ico(x.icon, 44), x.title, 'one of your aims')}<p>${e(g.text)}.</p>${aimBar(w, g)}${lines([line('milestone', `<span>What brings you nearer</span> ${tags(x.helps.map(r => helpTag(w, r)))}`)])}<footer>${go('goals', 'All your aims')}</footer>` : ''; }
/** The sign of whatever a reference names. */
export const signOfRef = ref => { const i = ref.indexOf(':'); return ENTRY_SIGN[ref.slice(0, i)]?.(ref.slice(i + 1)); };
/** The sign of something that you did (traces.js). */
export const traceIcon = t => t.kind === 'work' ? 'tools' : t.kind === 'decree' ? PURPOSE_SIGNS[t.purpose][0] : t.kind === 'sale' ? 'modius' : t.kind === 'ride' ? 'hinterland' : t.kind === 'word' ? 'region' : t.affair === 'house' ? 'door' : signOfRef(`affair:${t.affair}`) ?? 'petition';
/** What you did somewhere, and who has not forgotten it. */
function trace(w, id) {
  const t = traceOf(w, id); if (!t) return ''; const c = t.at.case && w.desk.cases.find(c => c.id === t.at.case);
  return `${head(ico(traceIcon(t), 44), t.title, `${date(w, t.day)}`)}<p><b>${e(t.text)}.</b></p>${lines([...t.people.map(id => { const r = reasonsFor(w, id, t.day)[0], p = personOf(w, id); return line('people', `${personTag(w, id)} <small>${feeling(tie(p, HOUSE))}</small>${r ? ` <small class="${r.n > 0 ? 'up' : 'down'}">since ${e(r.why)}</small>` : ''}`); }), c && w.constitution.answers.filter(a => a.mine && a.title === t.title).slice(-1).map(a => a.heard ? line('ring', `<span>${e(a.heard)}</span>`) : '').join('')].filter(Boolean))}<footer>${t.at.neighbor === undefined ? `<button type="button" class="about-go" data-trace="${e(t.id)}">Show it on the map${ico('target', 16)}</button>` : ''}</footer>`;
}
const MADE = { aim, trace, case: rests, person, group, res, turn, unit, time, sure: (w, id) => sure(id), trait: (w, id) => TRAIT[id] ? `${head(ico(TRAIT_SIGN[id], 44), upper(id), 'a character')}<p>${TRAIT[id]}</p>` : '' };
/** The card behind a reference as HTML, or an empty string where there is nothing to say. */
export function about(w, ref) { const i = ref.indexOf(':'), kind = ref.slice(0, i), key = ref.slice(i + 1); return MADE[kind]?.(w, key) ?? told(w, ref); }
/** What a card is for, in a few words, for whoever cannot see it. */
export const nextVote = w => nextPoll(w);
export { disc, SURE, KIND, inTown, nameOf, rights, INTERESTS, lower };
