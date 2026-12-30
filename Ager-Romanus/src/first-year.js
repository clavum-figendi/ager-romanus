// The one course by which the game is learnt: the first year of whatever campaign one has chosen, in short chapters. Each
// has one thing to do, shown where it is to be pressed (spotlight.js), and opens the part of the page that it is about; the
// rest of the page waits until it is needed, or until the player asks for all of it. A chapter that can also be practised by
// itself names the prepared morning for it (lessons.js). Read-only: the simulation knows nothing of the guide. Every step is
// judged from the world and its journal, so that a guided campaign has the same hash, save and replay as another with the same
// orders. A step that a town or an office does not know (a vote at Tarraco, a proposal by a man without a seat) is passed over.
// What the player has finished is kept beside the save (progress.guides in lessons-ui.js).
import { getBuildings } from './sim.js';
import { functioning } from './built.js';
import { siteCheck, firstSite } from './works-impact.js';
import { enceinte } from './town-circuit.js';
import { RADIUS } from './settlement-catalog.js';
import { daysPlayed } from './towns.js';
import { harvestDay } from './polity/fields.js';
import { openDecrees } from './polity/decrees.js';
import { eligible, nextPoll, runners } from './polity/government.js';
import { suggested } from './polity/position.js';
import { PURPOSES } from './polity/purposes.js';
import { isYours, openCases, view } from './polity/desk.js';
import { upper } from './kernel.js';
import { HOUSE, affairs, assembled, nameOf, personOf, rights, titleIn, you } from './polity/state.js';

const orders = (w, type, test = () => true) => w.journal.filter(j => j.command?.type === type && test(j.command)).length;
const plural = (n, one, many = `${one}s`) => `${n.toLocaleString('en')} ${n === 1 ? one : many}`;

// ── Sites the guide marks on the map ─────────────────────────────────────────
/** For every parcel, how many of `homes` lie within `r` parcels (Chebyshev). Linear in parcels plus homes. */
function reachCounts({ width, height }, homes, r) {
  const stride = width + 1, sum = new Int32Array(stride * (height + 1));
  for (const { x, y } of homes) {
    const x0 = Math.max(0, x - r), x1 = Math.min(width, x + r + 1), y0 = Math.max(0, y - r), y1 = Math.min(height, y + r + 1);
    sum[y0 * stride + x0]++; sum[y0 * stride + x1]--; sum[y1 * stride + x0]--; sum[y1 * stride + x1]++;
  }
  for (let y = 0; y <= height; y++) for (let x = 0; x <= width; x++) {
    const i = y * stride + x;
    sum[i] += (x ? sum[i - 1] : 0) + (y ? sum[i - stride] : 0) - (x && y ? sum[i - stride - 1] : 0);
  }
  return (x, y) => sum[y * stride + x];
}
const SITE_SPREAD = 2, SITE_SHARE = .75, FORUM_CLEAR = 2;
/** The parcel from which a work would newly serve the most homes, and the good parcels around it. */
function serviceSites(w, key, radius, rivals) {
  const defs = getBuildings(w), tiles = w.map.tiles, homes = [], served = [], forum = tiles.find(t => defs[t.building?.type]?.role === 'forum');
  // Within the walls and a parcel back from them, where houses are; and not on the open ground of the forum, which is
  // for market and assembly.
  const { width } = w.map, inside = enceinte(w.map), walled = inside.length > 0 && (id => [id, id - 1, id + 1, id - width, id + width].every(i => inside[i]));
  const clear = t => (!forum || Math.max(Math.abs(t.x - forum.x), Math.abs(t.y - forum.y)) > FORUM_CLEAR) && (!walled || walled(t.id));
  for (const t of tiles) if (functioning(t)) {
    const role = defs[t.building.type]?.role;
    if (role === 'housing') homes.push(t); else if (rivals.includes(role)) served.push(t);
  }
  const covered = reachCounts(w.map, served, radius), count = reachCounts(w.map, homes.filter(h => !covered(h.x, h.y)), radius);
  // The most homes first; only the few leading parcels need the full rules.
  const ranked = tiles.filter(t => t.owner === 'public' && !t.road && !t.building && t.terrain !== 'water' && clear(t) && count(t.x, t.y)).sort((a, b) => count(b.x, b.y) - count(a.x, a.y) || a.id - b.id);
  const best = firstSite(w, key, ranked);
  if (!best) return null;
  const homesServed = count(best.x, best.y);
  const cells = tiles.filter(t => Math.max(Math.abs(t.x - best.x), Math.abs(t.y - best.y)) <= SITE_SPREAD && clear(t) && count(t.x, t.y) >= homesServed * SITE_SHARE && siteCheck(w, key, t.id).ok).map(t => t.id);
  return { tile: best.id, cells, homes: homesServed };
}

const wellSite = w => serviceSites(w, 'well', RADIUS.water, ['well', 'cistern']);

// ── The chapters ─────────────────────────────────────────────────────────────
/** The mark left when a page or a view is opened during a chapter: a look given earlier, unprompted, is not the lesson. */
export const sight = (chapter, kind, key) => `${chapter}/${kind}:${key}`;
// A step is something to be read where it stands (`see`), a page to open and read (`page`), a view to open (`look`), an order to
// give (`order`) or time to let pass (`time`). `target`: where on the page it is to be pressed, the nearest first, or a function of
// the world that says so.
const see = (id, text, target) => ({ id, kind: 'see', target, text: () => text, done: (w, seen) => seen.has(`step:${id}`) });
const look = (chapter, kind, key, text, label, target = []) => ({ id: `look-${key.replace(':', '-')}`, kind: 'look', [kind]: key, label, target, text: () => text, done: (w, seen) => seen.has(sight(chapter, kind, key)) });
/** A page to open and to read: `text` leads there, `here` says on the page what is to be seen on it, and the player goes on when he has seen it. */
const page = (key, text, here, label, target = []) => ({ id: `page-${key}`, kind: 'page', panel: key, label, target, text: w => typeof text === 'string' ? text : text(w), here, done: (w, seen) => seen.has(`step:page-${key}`) });
/** Where the light of a step may lie, the nearest first. */
export const targetsOf = (w, { target = [] }) => typeof target === 'function' ? target(w) : target;
const motionOf = (w, test = () => true) => w.constitution.motions.find(m => (m.proposer === you(w) || m.asked === you(w)) && test(m.terms)) ?? null;
/** What you ordered on a full day is set down for the next free one: it is not done before that day has come. */
const setDown = (w, ...types) => w.agenda.some(a => a.person === you(w) && a.order && (!types.length || types.includes(a.order.type)));
const done = (w, type, test) => orders(w, type, test) > 0 && !setDown(w, type);
const brought = w => !!motionOf(w) || setDown(w, 'polity.propose', 'polity.ask');
/** A work that the council is to pay for: whether a proposal is one, and the one that the town needs most among those you may bring or ask for. */
const isWork = c => PURPOSES[c.purpose]?.affair === 'works', workWanted = w => suggested(w).find(o => isWork(o.command)) ?? null;
const maySpeakUp = w => personOf(w, you(w))?.roles.includes('council') || Object.keys(affairs(w)).some(a => rights(w, you(w), a).propose);
const votes = w => !!nextPoll(w), mine = w => votes(w) && runners(w, nextPoll(w).office).some(p => p.household === HOUSE);
const yours = w => openCases(w).filter(c => isYours(w, c)).sort((a, b) => a.due - b.due)[0] ?? null;
const bids = w => openCases(w).find(c => c.kind === 'letting' && isYours(w, c)) ?? null;
export const CHAPTERS = Object.freeze([
  {
    id: 'door', opens: ['hub:council'], practice: 'lesson-1', refs: ['bar:name', 'bar:debts'], title: 'Somebody at your door', icon: 'door', flow: [['people', 'Somebody asks'], ['eye', 'You weigh it'], ['uti', 'You answer'], ['ring', 'It is remembered']],
    lesson: 'People come to you with what they want. Every answer costs something, and changes what somebody thinks of you.',
    more: 'Every matter has one owner and a date. Yours are yours; those of others are settled without you, but you may write, send somebody or go. Silence is an answer too. When you have settled the same thing often enough you can say “And always so”, and it comes back only when something in it has changed.',
    source: 'Handbook on Electioneering, ascribed to Quintus Cicero, 34–35, on morning callers.',
    steps: [
      see('signs', 'The chest and the store belong to the town, the purse to your family. Point at any figure, name or underlined word, or press it, and it explains itself.', ['.ledger']),
      { id: 'answer', kind: 'order', act: 'coram', label: 'Let him in', target: w => ['.coram-answers', '#talk-card .pl-choices', '#modal[data-panel="desk"] .pl-card .pl-choices', `#knock:not([hidden])[data-case="${yours(w)?.id}"]`, `.matter[data-matter="${yours(w)?.id}"]`], text: w => { const c = yours(w); return c ? `“${view(w, c).title}”. Beneath each answer stands what it asks of you. Point at one, or press the mark beside it, to see whom it pleases and whom it angers. Then choose.` : 'Nobody is waiting. Let the days pass until somebody knocks.'; }, idle: w => !yours(w), done: w => orders(w, 'polity.case', c => c.way !== 'go') + orders(w, 'decide') > 0 },
    ],
  },
  {
    id: 'day', opens: ['hub:town'], practice: 'lesson-1', refs: ['badge:parts', 'order:polity.case'], title: 'Your day', icon: 'clepsydra', flow: [['dawn', 'Dawn'], ['fair', 'Morning'], ['dusk', 'Afternoon'], ['moon', 'Evening']],
    lesson: 'A day has four parts. What no longer fits into it is done tomorrow. Reading costs nothing.',
    source: 'The Twelve Tables named only sunrise and sunset; noon was cried out later (Pliny, Natural History 7.212). Four parts are a rule of the game.',
    steps: [
      page('day', w => w.agenda.some(a => a.person === you(w) && a.day === w.day) ? 'You have used a part of today. See what is left of it.' : 'See what today has room for.', 'Four parts: dawn, morning, afternoon, evening. An answer takes one, a visit two, a ride most of the day.', 'Open the day', ['#modal[data-panel="day"] .pl-parts']),
      { id: 'go', kind: 'order', panel: 'day', types: ['polity.inspect', 'polity.case'], label: 'Ride out', target: ['#modal[data-panel="day"] .pl-do:has([data-order*="polity.inspect"])'], text: w => setDown(w, 'polity.inspect', 'polity.case') ? 'Today is full, so you ride tomorrow.' : 'Go and see something yourself: ride out to the farms. People there will know you.', done: w => done(w, 'polity.inspect') || done(w, 'polity.case', c => c.way === 'go') },
    ],
  },
  {
    id: 'hands', opens: ['hub:people'], practice: 'lesson-5', refs: ['order:polity.mandate'], title: 'Your people', icon: 'messenger', flow: [['plough', 'A charge'], ['people', 'Somebody able'], ['clepsydra', 'He is taken'], ['coin', 'More comes in']],
    lesson: 'You cannot see to everything. Leave a charge to somebody who is good at it. One charge to each: whoever has one has no time for another.',
    more: 'About sixty people in and around the town are known to you by name. What they think of your house, what they want and who owes whom decides votes, bids and testimony. Some of the people under your own roof are held as slaves. You decide how they live and whether they go free, and nothing else about them is a business here.',
    source: 'Cato, On Agriculture 5, on the duties of the steward.',
    steps: [{ id: 'charge', kind: 'order', panel: 'estate', types: ['polity.mandate'], label: 'Choose somebody for your land', target: ['#charge-estate form', '#charge-estate'], text: w => setDown(w, 'polity.mandate') ? 'Today is full. He begins tomorrow.' : 'Who runs your land while you see to the town? Choose whoever does it best, and give him the charge.', done: w => done(w, 'polity.mandate') }],
  },
  {
    id: 'decide', opens: [], practice: 'lesson-2', refs: ['affair:spend', 'body:council', 'refusal:NO_OFFICE'], title: 'Who decides', icon: 'uti', flow: [['petition', 'Somebody brings it'], ['clasp', 'You win voices'], ['uti', 'They vote'], ['coin', 'It is paid']],
    lesson: 'Nobody decides here alone. Every proposal shows who brings it, who is for it and who against it. Whoever brings yours for you has a good turn to ask.',
    more: 'Public money and grain move only under a decree that says what for, how much and until when. For every affair you can see who begins it, who must agree, who pays, who can stop it and who answers for it. If you may not bring something yourself, ask somebody who may; you will owe him a good turn.',
    source: 'Charter of Urso, chapters 97 to 100 and 129–130, on decrees and quorums; the contract of Puteoli of 105. How Cosa voted is not recorded.',
    steps: [
      page('groups', 'What pleases one part of the town angers another. See who there is.', 'Green lines join those who want the same, red ones those who want the opposite. Point at a group, or press it, to see what it wants and whom it listens to.', 'See the groups', ['.group-ring']),
      { id: 'propose', kind: 'order', panel: 'government', types: ['polity.propose', 'polity.ask'], label: 'Bring what the town needs', target: ['#modal[data-panel="government"] .pl-choices'], skip: w => !maySpeakUp(w), text: w => setDown(w, 'polity.propose', 'polity.ask') ? 'Today is full. It is brought tomorrow.' : 'Bring something that the town needs. The bar shows who is for it and who against it.', done: w => done(w, 'polity.propose') || done(w, 'polity.ask') },
      { id: 'talk', kind: 'order', panel: 'government', types: ['polity.persuade'], label: 'Speak with somebody', follows: true, target: ['#modal[data-panel="government"] .motion details[open] .pl-people', '#modal[data-panel="government"] .motion details > summary'], skip: w => !maySpeakUp(w) || !brought(w), text: () => 'Before they vote, speak with somebody who is undecided.', done: w => done(w, 'polity.persuade') },
      { id: 'vote', kind: 'time', follows: true, skip: w => !maySpeakUp(w), text: w => brought(w) ? 'They vote on the next day fit for business. Let the days pass.' : 'It is settled.', done: w => !brought(w) },
    ],
  },
  {
    id: 'bread', opens: ['hub:records'], practice: 'lesson-4', refs: ['bar:price', 'decree:store'], title: 'Bread and money', icon: 'bread', flow: [['farm', 'Farms'], ['market', 'Market day'], ['coin', 'Money'], ['bread', 'Households']],
    lesson: 'Households buy their bread at the market. The public store is a reserve, and only a decree opens it.',
    more: 'Farms sell what they can spare every eighth day; dealers bring grain when the price is worth the journey. A family without money goes hungry beside a full barn. What the bailiff tells you of the country is a month old: ride out and see.',
    source: 'Livy 2.34, 4.12 and 38.35, on dear years, purchases abroad and dealers fined for hoarding at Rome.',
    steps: [page('books', 'See what the town has, and who eats.', 'Who eats, what comes in, what goes out, and what could be done in time.', 'Open the books', ['#modal[data-panel="books"] .pl-block']), page('country', 'Most people live outside the walls. See how their barns stand.', 'What you have not seen yourself you know only from hearsay: ride out, and you know it.', 'Look at the country', ['#modal[data-panel="country"] .pl-districts'])],
  },
  {
    id: 'land', opens: [], practice: 'lesson-5', refs: ['order:polity.field'], title: 'Your own land', icon: 'plough', flow: [['plough', 'Autumn sowing'], ['rain', 'Winter'], ['sickle', 'Harvest'], ['domus', 'Your purse']],
    lesson: 'Your land pays for whatever you do as a private man. What you write today is done at the autumn sowing.',
    more: 'You see the result in summer. Tired ground, standing water and too few hands each leave their own mark.',
    source: 'Cato, On Agriculture 1–5 and 144–150, on the master’s visit, the steward’s duties and the bargains for each crop.',
    steps: [{ id: 'write', kind: 'order', panel: 'estate', types: ['polity.field', 'polity.estate'], label: 'Write to the steward', target: ['#modal[data-panel="estate"] .pl-list details[open] .pl-choices', '#modal[data-panel="estate"] .pl-list details > summary'], text: w => `Give one instruction, for a field or for the crop. The next harvest is in ${plural((harvestDay(w) - w.day % 360 + 360) % 360 || 360, 'day')}.`, done: w => done(w, 'polity.field') || done(w, 'polity.estate') }],
  },
  {
    id: 'right', opens: ['hearing'], refs: ['bar:talk-justice', 'order:polity.inquest', 'order:polity.hearing'], title: 'Right and wrong', icon: 'council', flow: [['petition', 'Two stories'], ['eye', 'The evidence'], ['council', 'Your ruling'], ['people', 'Both remember it']],
    lesson: 'People bring you their quarrels. Look at the evidence before you rule: a wrong finding wrongs somebody.',
    source: 'Plutarch, Cato the Elder 1, on pleading for neighbours in the towns nearby. Digest 4.3.18.3 and 19.1.32, on false measures.',
    steps: [{ id: 'measure', kind: 'order', act: 'inquest', types: ['polity.inquest'], label: 'Find the missing sack', target: ['#inquest:not(:has(.gm-clue.read)) .gm-clues'], text: () => 'A sack of grain is missing. The seller and the buyer each say that the other is wrong. Find out what happened, and rule.', done: w => orders(w, 'polity.inquest', c => c.act === 'judge') > 0 }],
  },
  {
    id: 'works', opens: ['works', 'lenses'], practice: 'lesson-3', refs: ['decree:water', 'thing:contract'], title: 'A work by contract', icon: 'tools', flow: [['uti', 'Decree'], ['target', 'Site'], ['people', 'Bids'], ['check', 'Approval']],
    lesson: 'The town has no builders. It lets its works by contract: half the price at once, half when the work is approved.',
    more: 'Whoever carries out a decree for works chooses the site and calls for bids. Go and look at the last wall of a builder before you choose him, and at this one before you pay.',
    source: 'The wall contract of Puteoli, 105 BCE (CIL X 1781): sureties, half in advance, half on approval by twenty former magistrates on oath.',
    steps: [
      { id: 'work', kind: 'order', panel: 'government', types: ['polity.propose', 'polity.ask'], label: 'See what is needed', target: w => [`#modal[data-panel="government"] .pl-choices [data-order*='"purpose":"${workWanted(w)?.command.purpose}"']`], skip: w => !maySpeakUp(w) || !workWanted(w) || rights(w, you(w), 'works').carry && !!openDecrees(w, 'works', 'water').length, text: w => { const by = workWanted(w)?.command.person; return setDown(w, 'polity.propose', 'polity.ask') ? 'Today is full. It is brought tomorrow.' : by ? `You do not let works yourself. Ask ${nameOf(w, by)} for what the town needs.` : `${upper(assembled(w))} must first vote the money. Bring the work that the town needs.`; }, done: w => done(w, 'polity.propose', isWork) || done(w, 'polity.ask', isWork) },
      { id: 'work-vote', kind: 'time', follows: true, text: () => 'They vote on the next day fit for business. Let the days pass.', done: w => !motionOf(w, isWork) && !setDown(w, 'polity.propose', 'polity.ask') },
      { id: 'site', kind: 'order', tool: 'well', site: wellSite, label: 'Show me where', skip: w => !rights(w, you(w), 'works').carry || !openDecrees(w, 'works', 'water').length, text: (w, site) => site ? `Water has been voted. On the marked ground a well would serve ${plural(site.homes, 'house')} that none reaches today.` : 'Water has been voted. Choose public ground near houses for a well.', done: w => orders(w, 'build') > 0 || w.constitution.contracts.some(x => x.by === you(w)) },
      { id: 'bids', kind: 'order', act: 'coram', label: 'See the bids', skip: w => !w.constitution.contracts.some(x => x.by === you(w)) && !bids(w), text: w => bids(w) ? 'The bids are in. Compare the prices and the builders, and choose one.' : 'A crier calls for bids. They are opened on a market day.', idle: w => !bids(w), done: w => w.constitution.contracts.some(x => x.man) },
      look('works', 'overlay', 'thirsty', 'A lens over the town shows what you cannot see from above. This one shows who lacks water.', 'Look through the lens', ['#lens-list:not([hidden]) [data-overlay="thirsty"]', '#lens-toggle']),
    ],
  },
  {
    id: 'beyond', opens: ['scales', 'hub:trade', 'map', 'rounds'], practice: 'lesson-8', refs: ['order:polity.neighbour', 'order:visit.go'], title: 'Street, country, neighbours', icon: 'walk', flow: [['walk', 'Street'], ['city', 'Town'], ['hinterland', 'Country'], ['region', 'Neighbours']],
    lesson: 'Street, town, country and region are one world. What you decide at the desk can be seen in all of them.',
    more: 'Each neighbour has a man who speaks for it, another who would like to, and something it wants. A promise kept keeps a road open; one broken costs your friend there his place. War and peace belong to Rome. So does judging between two towns, unless both ask you.',
    source: 'Rome settled boundaries between towns: the judgment of the Minucii at Genua, 117 BCE (ILLRP 517).',
    steps: [
      look('beyond', 'view', 'walk', 'Go down into the street. Whoever has business with you stands where he lives.', 'Walk the town', ['.scales [data-action="walk"]']),
      look('beyond', 'view', 'hinterland', 'Now the country: your fields, the farms and the roads between them.', 'See the country', ['.scales [data-view-level="hinterland"]']),
      { id: 'learn', kind: 'order', panel: 'region', types: ['polity.neighbour'], label: 'Ask about a neighbour', target: ['#modal[data-panel="region"] .pl-leader'], text: w => setDown(w, 'polity.neighbour') ? 'Today is full. You hear of it tomorrow.' : 'Find out who speaks for the town next door, and what he wants.', done: w => done(w, 'polity.neighbour') },
    ],
  },
  {
    id: 'alarm', opens: [], practice: 'lesson-7', refs: ['thing:raid', 'bar:talk-safety'], title: 'The alarm', icon: 'shield', flow: [['tower', 'A watch'], ['military', 'Men'], ['wall', 'The wall'], ['shield', 'It holds']],
    lesson: 'Raiders do not wait for a decree. Who stands at the wall is settled beforehand.',
    source: 'Charter of Urso, chapter 103, on arming the colonists and those who live with them in defence of the town.',
    steps: [page('realm:arms', 'See who would stand at the wall if a band came today.', 'These are the men whom a fight counts: those on guard, and those who come when they are called.', 'See the posts', ['#modal[data-panel="realm:arms"] .rl-defence'])],
  },
  {
    id: 'year', opens: ['goals'], practice: 'lesson-6', refs: ['bar:name', 'order:polity.stand', 'order:polity.canvass'], title: 'The vote', icon: 'laurel', flow: [['ring', 'A name'], ['clasp', 'Friends'], ['uti', 'The vote'], ['laurel', 'An office']],
    lesson: 'Office lasts a year. Most of a vote is decided by those who bring others to it. Whoever loses keeps his seat, his land and his friends.',
    more: 'Before a vote, names are given in forty days ahead, men walk round asking, and two may stand together. Losing is an ordinary year. You watch the first three things the winner does.',
    source: 'Law of Bantia on the order of offices; Handbook on Electioneering, ascribed to Quintus Cicero, on the canvass.',
    steps: [
      page('goals', 'See what your life here may come to.', 'Aim at one or two of these. The others come and go.', 'See your aims', ['.aims']),
      { id: 'stand', kind: 'order', panel: 'government', types: ['polity.stand'], label: 'Stand for office', target: ['#modal[data-panel="government"] .pl-stand'], skip: w => !votes(w) || !Object.keys(w.constitution.offices).some(o => eligible(w, personOf(w, you(w)), o)) && !mine(w), text: w => `The next vote is for ${titleIn(w, nextPoll(w).office)}, in ${plural(Math.max(0, nextPoll(w).day - w.day), 'day')}. Say who of your house is to stand.`, done: w => orders(w, 'polity.stand') > 0 },
      { id: 'canvass', kind: 'order', panel: 'faces', types: ['polity.canvass'], label: 'Ask for votes', skip: w => !votes(w) || !mine(w) || nextPoll(w).day - w.day > 60, text: () => 'The names are known. Call on somebody who brings others to the vote.', done: w => done(w, 'polity.canvass') },
      { id: 'close', kind: 'time', text: w => votes(w) ? `The town votes in ${plural(Math.max(0, nextPoll(w).day - w.day), 'day')}. Until then the year is yours.` : 'Nobody votes here. Your year is judged by whoever gave you the post.', done: w => w.constitution.polls.length > 0 || daysPlayed(w) >= 360 },
    ],
  },
]);

// ── Where the player stands ──────────────────────────────────────────────────
/** A new guide: nothing finished, the card open, and only that much of the page shown which the first chapter needs. */
export const newGuide = () => ({ done: [], skipped: [], folded: false, all: false, ended: false, judged: false });
/** Reads a stored guide, tolerating damage. One begun before the page opened part by part has had all of it open. */
export const readGuide = g => g && Array.isArray(g.done) ? { ...Object.fromEntries(['done', 'skipped'].map(k => [k, (Array.isArray(g[k]) ? g[k] : []).filter(x => typeof x === 'string')])), ...Object.fromEntries(['folded', 'ended', 'judged'].map(k => [k, !!g[k]])), all: g.all !== false } : null;

const keyOf = (chapter, i) => `${chapter.id}/${chapter.steps[i]?.id}`;
function settled(w, guide, seen, chapter, i) {
  const s = chapter.steps[i], skipped = at => guide.skipped.includes(keyOf(chapter, at));
  if (skipped(i) || s.follows && skipped(i - 1) || s.skip?.(w)) return true;
  return guide.done.includes(keyOf(chapter, i)) || s.done(w, seen);
}
/** The chapter and step now open, as { chapter, index, step, at }; null when all of it is through. */
export function currentStep(w, guide, seen) {
  for (const [index, chapter] of CHAPTERS.entries()) {
    const at = chapter.steps.findIndex((_, i) => !settled(w, guide, seen, chapter, i));
    if (at >= 0) return { chapter, index, step: chapter.steps[at], at };
  }
  return null;
}
/** Records what is finished, up to the open step, so that a step once done stays done. Returns the newly finished keys. */
export function recordSteps(w, guide, seen) {
  const now = currentStep(w, guide, seen), fresh = [];
  for (const [i, c] of CHAPTERS.entries()) for (const j of c.steps.keys()) {
    if (now && (i > now.index || i === now.index && j >= now.at)) return fresh;
    const key = keyOf(c, j); if (!guide.done.includes(key)) { guide.done.push(key); fresh.push(key); }
  }
  return fresh;
}
/** Whether everything in a chapter has been done, or passed over. */
export const learnt = (guide, chapter) => !!guide && chapter.steps.every((_, i) => guide.done.includes(keyOf(chapter, i)));
/** Whether what the open step asks for has been ordered and waits for tomorrow, or cannot be begun today: one sleeps on it. */
export const tomorrow = (w, step, parts) => step.kind === 'order' && !!step.types && (setDown(w, ...step.types) || parts(w) === 0);
/** What of the page is open so far. Null: all of it, because the player has asked for it or is through. */
export const opened = (guide, now) => guide.all || !now ? null : new Set(CHAPTERS.slice(0, now.index + 1).flatMap(c => c.opens));
/** All parts of the page that the course opens one after the other. */
export const PARTS_OF_PAGE = Object.freeze(CHAPTERS.flatMap(c => c.opens));

const sites = new WeakMap();
/** What the open step marks on the map: { tile, cells, homes }. Kept for the day, since the search reads the whole map. */
export function markedGround(w, step) {
  const find = step.site; if (!find) return null;
  const key = `${step.id}/${w.day}/${w.journal.length}`, kept = sites.get(w);
  if (kept?.key === key) return kept.value;
  const value = find(w); sites.set(w, { key, value }); return value;
}
