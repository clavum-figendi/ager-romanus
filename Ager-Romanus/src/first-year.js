// The guide of the first year in a governed town: nine short chapters, each about one page of the game and one thing to do
// there. Read-only. The simulation knows nothing of the guide: every step is judged from the world and its journal, so a
// guided campaign has the same hash, save and replay as an unguided one with the same orders. Nothing is locked. A step
// that a town or an office does not know (a vote at Tarraco, a proposal by a man without a seat) is passed over. What the
// player has finished is kept beside the save (progress.guides in lessons-ui.js).
import { getBuildings } from './sim.js';
import { functioning } from './built.js';
import { siteCheck } from './works-impact.js';
import { enceinte } from './town-circuit.js';
import { RADIUS } from './settlement-catalog.js';
import { harvestDay } from './polity/fields.js';
import { openDecrees } from './polity/decrees.js';
import { eligible, nextPoll, runners } from './polity/government.js';
import { isYours, mayspeak, openCases, view } from './polity/desk.js';
import { HOUSE, affairs, personOf, rights, titleIn, you } from './polity/state.js';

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
  const best = ranked.find(t => siteCheck(w, key, t.id).ok);
  if (!best) return null;
  const homesServed = count(best.x, best.y);
  const cells = tiles.filter(t => Math.max(Math.abs(t.x - best.x), Math.abs(t.y - best.y)) <= SITE_SPREAD && clear(t) && count(t.x, t.y) >= homesServed * SITE_SHARE && siteCheck(w, key, t.id).ok).map(t => t.id);
  return { tile: best.id, cells, homes: homesServed };
}

const wellSite = w => serviceSites(w, 'well', RADIUS.water, ['well', 'cistern']);

// ── The chapters ─────────────────────────────────────────────────────────────
/** The mark left when a register or a view is opened during a chapter: a look given earlier, unprompted, is not the lesson. */
export const sight = (chapter, kind, key) => `${chapter}/${kind}:${key}`;
// A step is an order to give, a page to look at, or time to let pass. While an order or a look of the first chapters is
// open the calendar waits (`holds`): nothing falls due while the player is still finding the way about.
const look = (chapter, kind, key, text, label) => ({ id: `look-${key.replace(':', '-')}`, kind: 'look', [kind]: key, label, text: () => text, done: (w, seen) => seen.has(sight(chapter, kind, key)) });
const motionOf = w => w.constitution.motions.find(m => m.proposer === you(w) || m.asked === you(w)) ?? null;
/** What you ordered on a full day is set down for the next free one. */
const setDown = (w, ...types) => w.agenda.some(a => a.person === you(w) && a.order && (!types.length || types.includes(a.order.type)));
const brought = w => !!motionOf(w) || setDown(w, 'polity.propose', 'polity.ask');
const maySpeakUp = w => personOf(w, you(w))?.roles.includes('council') || Object.keys(affairs(w)).some(a => rights(w, you(w), a).propose);
const votes = w => !!nextPoll(w), mine = w => votes(w) && runners(w, nextPoll(w).office).some(p => p.household === HOUSE);
const reaches = w => openCases(w).find(c => isYours(w, c)) ?? openCases(w).find(c => mayspeak(w, c)) ?? null;
export const CHAPTERS = Object.freeze([
  {
    id: 'day', refs: ['badge:parts', 'order:polity.case'], title: 'The day', icon: 'clepsydra', flow: [['clepsydra', 'Four parts'], ['walk', 'Go yourself'], ['petition', 'Or leave it']],
    lesson: 'A day has four parts. To see something for yourself costs two of them, a word or a decision one, and a long ride the whole day. Reading costs nothing. When the day is full, what you order is set down for the next.',
    source: 'The Romans counted twelve hours of daylight, long in summer and short in winter. Four parts are a rule of the game.',
    steps: [
      look('day', 'panel', 'day', 'Open the day. Your steward says what will bite first, and the four parts show what still fits before dark.', 'Open the day'),
      look('day', 'panel', 'position', 'Then your position: what you are in this town, who can stop you, and the three things most worth doing first. A tap on “?” explains anything, anywhere.', 'See where you stand'),
      { id: 'go', kind: 'order', panel: 'day', label: 'Where do you go?', text: () => 'Go somewhere in person: to a matter that is waiting, or out to a district. You learn what no letter would have told you.', done: w => orders(w, 'polity.case', c => c.way === 'go') + orders(w, 'polity.inspect') > 0 },
    ],
  },
  {
    id: 'desk', refs: ['order:polity.custom', 'order:polity.mandate'], title: 'The desk', icon: 'petition', flow: [['petition', 'A matter'], ['eye', 'What is known'], ['council', 'An answer'], ['people', 'Who remembers it']],
    lesson: 'Every matter has one owner and a date. Yours are yours; those of others are settled without you, but you may write, send somebody or go. Silence is an answer too. When you have settled the same thing often enough you can say “And always so”, and it comes back only when something in it has changed.',
    source: 'The matters are typical of small towns. Each says on its back whether a source stands behind it.',
    steps: [
      { id: 'wait', kind: 'time', text: () => 'Let the days pass. Time stops by itself when a matter reaches you.', done: w => !!reaches(w) || orders(w, 'polity.case') > 0 },
      { id: 'answer', kind: 'order', panel: 'desk', label: 'Open the desk', text: w => { const c = reaches(w), t = c && view(w, c)?.title; return !t ? 'Nothing is waiting. Let some days pass.' : isYours(w, c) ? `“${t}” is for you. Choose an answer, or go and look first.` : `“${t}” is for somebody else. Say what you would like: write, or send a messenger.`; }, done: w => orders(w, 'polity.case', c => c.way !== 'go') + orders(w, 'decide') > 0 },
    ],
  },
  {
    id: 'decrees', refs: ['affair:spend', 'refusal:NO_OFFICE'], title: 'Who decides', icon: 'council', flow: [['petition', 'Proposal'], ['people', 'Persuasion'], ['council', 'Vote'], ['coin', 'Decree']],
    lesson: 'Public money and grain move only under a decree that says what for, how much and until when. For every affair you can see who begins it, who must agree, who pays, who can stop it and who answers for it. If you may not bring something yourself, ask somebody who may; you will owe him a good turn.',
    source: 'Charter of Urso, chapters 97 to 100 and 129–130, on decrees and quorums; the contract of Puteoli of 105. How Cosa voted is not recorded.',
    steps: [
      look('decrees', 'panel', 'government', 'Open the page of offices and votes. Look at what is said of the town: the worst comes first, with the decree that would mend it.', 'See who decides'),
      { id: 'propose', kind: 'order', panel: 'government', label: 'Bring a proposal', skip: w => !maySpeakUp(w), text: () => 'Bring a proposal, or ask somebody with the right to bring it.', done: w => orders(w, 'polity.propose') + orders(w, 'polity.ask') > 0 },
      { id: 'talk', kind: 'order', panel: 'government', label: 'Who could be moved?', follows: true, skip: w => !maySpeakUp(w) || !brought(w), text: w => motionOf(w) ? 'Before it is voted on, speak with somebody who is undecided.' : 'Today is full, so you bring it tomorrow. Let a day pass, then speak with somebody who is undecided.', done: w => orders(w, 'polity.persuade') > 0 },
      { id: 'vote', kind: 'time', follows: true, skip: w => !maySpeakUp(w), text: w => brought(w) ? 'They decide on the next day fit for business. An answer from Rome takes the journey both ways.' : 'It is settled.', done: w => !brought(w) },
    ],
  },
  {
    id: 'bread', refs: ['bar:price', 'decree:store'], title: 'Bread', icon: 'bread', flow: [['farm', 'Farms'], ['market', 'Market day'], ['coin', 'Money'], ['bread', 'Households']],
    lesson: 'Farms sell what they can spare every eighth day; dealers bring grain when the price is worth the journey. A family without money goes hungry beside a full barn. The public store is a reserve that a decree can open. What the bailiff tells you of the country is a month old: ride out and see.',
    source: 'Livy 2.34, 4.12 and 38.35, on dear years, purchases abroad and dealers fined for hoarding at Rome. Amounts are rules of the game.',
    steps: [
      look('bread', 'panel', 'books', 'Open the books. Your steward tells you who eats, who does not, and why.', 'Open the books'),
      look('bread', 'panel', 'country', 'Then the country, where most people live. Notice what you have seen yourself and what you have only heard.', 'Look at the country'),
      { id: 'ride', kind: 'order', panel: 'country', label: 'Ride out', text: () => 'Ride out to a district. You will know how its barns stand, and people there will know you.', done: w => orders(w, 'polity.inspect') > 0 },
    ],
  },
  {
    id: 'land', refs: ['order:polity.field'], title: 'Your own land', icon: 'estate', flow: [['estate', 'Fields'], ['petition', 'Instructions'], ['grain', 'Harvest'], ['coin', 'The strong-box']],
    lesson: 'Your fields, cellar, flock and shops pay for everything you do as a private man: gifts, journeys, dowries, games. What you write to the steward is done at the autumn sowing, and you see the result in summer. Tired ground, standing water and too few hands each leave their own mark.',
    source: 'Cato, On Agriculture 1–5 and 144–150, on the master’s visit, the steward’s duties and the bargains for each crop.',
    steps: [
      look('land', 'panel', 'estate', 'Open your estate: three fields in the country round the town, and what is done with their crop.', 'Open your estate'),
      { id: 'write', kind: 'order', panel: 'estate', label: 'Write to the steward', text: w => `Write one instruction, for a field or for the crop. The next harvest is in ${plural((harvestDay(w) - w.day % 360 + 360) % 360 || 360, 'day')}.`, done: w => orders(w, 'polity.field') + orders(w, 'polity.estate') + orders(w, 'polity.mandate', c => c.scope === 'estate') > 0 },
    ],
  },
  {
    id: 'people', refs: ['bar:tie', 'bar:debts', 'bar:resentment'], title: 'Faces', icon: 'people', flow: [['people', 'Sixty people'], ['coin', 'Who owes whom'], ['laurel', 'A name']],
    lesson: 'About sixty people in and around the town are known to you by name. What they think of your house, what they want and who owes whom decides votes, bids and testimony. Some of the people under your own roof are held as slaves. You decide how they live and whether they go free, and nothing else about them is a business here.',
    source: 'Names are invented unless a card says otherwise. On savings, promises and freedom: Plautus, Rudens and Asinaria; Cicero, Topica 10.',
    steps: [
      look('people', 'panel', 'faces', 'Open the faces: friends, enemies, and those who sway votes.', 'See who is who'),
      look('people', 'panel', 'familia', 'Then your own household. Read how they live before you decide whether to change it.', 'Go into the kitchen'),
    ],
  },
  {
    id: 'works', refs: ['decree:water'], title: 'A work by contract', icon: 'tools', flow: [['council', 'Decree'], ['target', 'Site'], ['people', 'Bids'], ['check', 'Inspection']],
    lesson: 'The town has no builders. Whoever carries out a decree for works chooses the site and calls for bids; one man gets it, with sureties, half his price at once and half when the work is approved. Go and look at his last wall before you choose, and at this one before you pay.',
    source: 'The wall contract of Puteoli, 105 BCE (CIL X 1781): sureties, half in advance, half on approval by twenty former magistrates on oath.',
    steps: [{ id: 'site', kind: 'order', tool: 'well', site: wellSite, label: 'Show me where', skip: w => !rights(w, you(w), 'works').carry || !openDecrees(w, 'works', 'water').length, text: (w, site) => site ? `Water has been voted. On the marked ground a well would serve ${plural(site.homes, 'house')} that none reaches today.` : 'Water has been voted. Choose public ground near houses for a well.', done: w => orders(w, 'build') > 0 || w.constitution.contracts.some(x => x.by === you(w)) }],
  },
  {
    id: 'neighbours', refs: ['order:polity.neighbour'], title: 'Next door', icon: 'region', flow: [['region', 'Four towns'], ['people', 'Who speaks for them'], ['petition', 'Your word']],
    lesson: 'Each neighbour has a man who speaks for it, another who would like to, and something it wants. A promise kept keeps a road open; one broken costs your friend there his place. War and peace belong to Rome. So does judging between two towns, unless both ask you.',
    source: 'Rome settled boundaries between towns: the judgment of the Minucii at Genua, 117 BCE (ILLRP 517). The people named are invented.',
    steps: [
      look('neighbours', 'panel', 'region', 'Open the neighbours: who is at peace, who is hungry, and which roads are open.', 'Look over the wall'),
      { id: 'learn', kind: 'order', panel: 'region', label: 'Ask about one of them', text: () => 'Find out who speaks for one of them, and what he wants.', done: w => orders(w, 'polity.neighbour') > 0 },
    ],
  },
  {
    id: 'year', refs: ['bar:name', 'order:polity.stand', 'order:polity.canvass'], title: 'The end of the year', icon: 'laurel', flow: [['sella', 'A year in office'], ['people', 'Ten groups'], ['laurel', 'A name lasts']],
    lesson: 'Office lasts a year, or as long as the man who gave it to you pleases. Before a vote, names are given in forty days ahead, men walk round asking, and two may stand together. Losing is an ordinary year. You keep your seat in the council, your land and your friends, and you watch the first three things the winner does.',
    source: 'Law of Bantia on the order of offices; Handbook on Electioneering, ascribed to Quintus Cicero, on the canvass. The ten groups are invented.',
    steps: [
      { id: 'stand', kind: 'order', panel: 'government', label: 'Standing for office', skip: w => !votes(w) || !Object.keys(w.constitution.offices).some(o => eligible(w, personOf(w, you(w)), o)) && !mine(w), text: w => `The next vote is for ${titleIn(w, nextPoll(w).office)}, in ${plural(Math.max(0, nextPoll(w).day - w.day), 'day')}. Say who of your house is to stand, or that nobody is.`, done: w => orders(w, 'polity.stand') > 0 },
      { id: 'canvass', kind: 'order', panel: 'faces', label: 'Walk round', skip: w => !votes(w) || !mine(w) || nextPoll(w).day - w.day > 60, text: () => 'Names are in. Call on somebody who sways votes, and mind what you promise.', done: w => orders(w, 'polity.canvass') > 0 },
      { id: 'close', kind: 'time', text: w => votes(w) ? `The town votes in ${plural(Math.max(0, nextPoll(w).day - w.day), 'day')}. Until then the year is yours.` : 'Let the year run out. What you owe Rome is looked at when it closes.', done: w => w.constitution.polls.length > 0 || w.day >= 360 },
    ],
  },
]);
const HOLDING = 3;

// ── Where the player stands ──────────────────────────────────────────────────
/** A new guide: nothing finished, the card open. */
export const newGuide = () => ({ done: [], skipped: [], folded: false, ended: false, judged: false });
/** Reads a stored guide, tolerating damage. */
export const readGuide = g => g && Array.isArray(g.done) ? { ...Object.fromEntries(['done', 'skipped'].map(k => [k, (Array.isArray(g[k]) ? g[k] : []).filter(x => typeof x === 'string')])), folded: !!g.folded, ended: !!g.ended, judged: !!g.judged } : null;

const keyOf = (chapter, i) => `${chapter.id}/${chapter.steps[i]?.id}`;
function settled(w, guide, seen, chapter, i) {
  const s = chapter.steps[i], skipped = at => guide.skipped.includes(keyOf(chapter, at));
  if (skipped(i) || s.follows && skipped(i - 1) || s.skip?.(w)) return true;
  if (s.live && !guide.done.includes(keyOf(chapter, i + 1))) return s.done(w, seen);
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
/** Whether the calendar waits for the player: an order or a look of the opening chapters that can be carried out today. */
export const holds = (w, now) => !!now && now.index < HOLDING && now.step.kind !== 'time' && !setDown(w) && !(now.step.tool && w.labor < 12);

const sites = new WeakMap();
/** What the open step marks on the map: { tile, cells, homes }. Kept for the day, since the search reads the whole map. */
export function markedGround(w, step) {
  const find = step.site; if (!find) return null;
  const key = `${step.id}/${w.day}/${w.journal.length}`, kept = sites.get(w);
  if (kept?.key === key) return kept.value;
  const value = find(w); sites.set(w, { key, value }); return value;
}
