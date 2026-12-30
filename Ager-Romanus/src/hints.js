// A word in time. Eleven things are worth knowing about this game, and each is told once, by the steward of the house, when it is
// about to matter: the bread when it is dear, the wall when a sail has been seen, the vote when it is two months off. Whoever says
// “Show me” is led to it press by press (spotlight.js); whoever has done a thing by himself is not told how. Nothing is told on
// the first days of a campaign, seldom two things in one week, and nothing at all to whoever wants no hints. The same eleven stand
// under “How to play”, where each can be shown at any time, and practised on a prepared morning (lessons.js). Read-only: the
// simulation knows nothing of it.
import { waterSite } from './good-ground.js';
import { daysPlayed } from './towns.js';
import { harvestDay } from './polity/fields.js';
import { openDecrees } from './polity/decrees.js';
import { eligible, nextPoll, runners } from './polity/government.js';
import { suggested } from './polity/position.js';
import { agents, freeParts, isYours, openCases } from './polity/desk.js';
import { HOUSE, affairs, personOf, rights, you } from './polity/state.js';
import { building, hearing, on, persuading, tap, way } from './taps.js';

const orders = (w, type, test = () => true) => w.journal.some(j => j.command?.type === type && test(j.command));
const yours = (w, test = () => true) => openCases(w).filter(c => isYours(w, c) && test(c)).sort((a, b) => a.due - b.due)[0] ?? null;
const maySpeakUp = w => personOf(w, you(w))?.roles.includes('council') || Object.keys(affairs(w)).some(a => rights(w, you(w), a).propose);
const motionOf = w => w.constitution.motions.find(m => m.proposer === you(w) || m.asked === you(w)) ?? null;
const pollIn = w => (nextPoll(w)?.day ?? Infinity) - w.day, mine = w => !!nextPoll(w) && runners(w, nextPoll(w).office).some(p => p.household === HOUSE);
const maystand = w => !!nextPoll(w) && !mine(w) && Object.keys(w.constitution.offices).some(o => eligible(w, personOf(w, you(w)), o));
const waterVoted = w => rights(w, you(w), 'works').carry && openDecrees(w, 'works', 'water').length > 0 && !w.constitution.contracts.some(x => x.by === you(w));
const DISPUTES = new Set(['two-stories', 'missing-sack']), SOWING = 255, CALLED = 3;

/** A page to be opened and read: `why` leads there, `here` says on the page what is to be seen on it, `keys` is what explains it. */
const page = (panel, why, here, at, keys) => ({ id: panel, done: (w, seen) => seen.has(`step:${panel}`), taps: (w, now) => [tap(on(panel, at), '', here, { go: 'Go on', clear: keys ? [on(panel, keys)] : [] }), ...way(now, panel, why)] });
const LET = Object.freeze({ door: 'Have them read out.', why: 'The bids are in.', press: 'Choose a builder.', how: 'He gets half the money now, and half when the work is approved. A low price from a man of bad name is a high one.' });

// `when`: the time has come; `steps`: what is shown. A step is passed over where `skip` says so: a vote at Tarraco, a proposal by a man without a seat.
export const CHAPTERS = Object.freeze([
  {
    id: 'door', practice: 'lesson-1', refs: ['bar:name', 'bar:debts'], title: 'Somebody at your door', icon: 'door', flow: [['people', 'Somebody asks'], ['eye', 'You weigh it'], ['uti', 'You answer'], ['ring', 'It is remembered']],
    lesson: 'People come to you with what they want. Every answer costs something, and changes what somebody thinks of you.',
    more: 'Every matter has one owner and a date. Yours are yours; those of others are settled without you, but you may write, send somebody or go. Silence is an answer too. When you have settled the same thing often enough you can say “And always so”, and it comes back only when something in it has changed.',
    source: 'Handbook on Electioneering, ascribed to Quintus Cicero, 34–35, on morning callers.',
    when: w => !!yours(w, c => !DISPUTES.has(c.kind)),
    steps: [{ id: 'answer', skip: w => !yours(w), done: w => orders(w, 'polity.case', c => c.way !== 'go') || orders(w, 'decide'), taps: w => hearing(yours(w), { press: 'Answer as you like.', how: 'No answer is the right one. Beneath each stands what it costs you. Point at one, or press its mark, and you see whom it pleases.' }) }]
  },
  {
    id: 'day', practice: 'lesson-1', refs: ['badge:parts', 'order:polity.case'], title: 'Your day', icon: 'clepsydra', flow: [['dawn', 'Dawn'], ['fair', 'Morning'], ['dusk', 'Afternoon'], ['moon', 'Evening']],
    lesson: 'A day has four parts. What no longer fits into it is done tomorrow. Reading costs nothing.',
    source: 'The Twelve Tables named only sunrise and sunset; noon was cried out later (Pliny, Natural History 7.212). Four parts are a rule of the game.',
    when: w => freeParts(w) < 2 && w.journal.length > 0,
    steps: [
      page('day', 'See what is left of today.', 'Four parts: dawn, morning, afternoon, evening. An answer takes one, a visit two, a ride most of the day.', '.pl-parts'),
      { id: 'go', skip: w => freeParts(w) < 3, done: w => orders(w, 'polity.inspect') || orders(w, 'polity.case', c => c.way === 'go'), taps: (w, now) => [tap(on('day', '.pl-do:has([data-order*="polity.inspect"])'), 'Ride out.', 'Go and see something yourself: ride out to the farms. People there will know you.'), ...way(now, 'day')] }
    ]
  },
  {
    id: 'hands', practice: 'lesson-5', refs: ['order:polity.mandate'], title: 'Your people', icon: 'messenger', flow: [['plough', 'A charge'], ['people', 'Somebody able'], ['clepsydra', 'He is taken'], ['coin', 'More comes in']],
    lesson: 'You cannot see to everything. Leave a charge to somebody who is good at it. One charge to each: whoever has one has no time for another.',
    more: 'About sixty people in and around the town are known to you by name. What they think of your house, what they want and who owes whom decides votes, bids and testimony. Some of the people under your own roof are held as slaves. You decide how they live and whether they go free, and nothing else about them is a business here.',
    source: 'Cato, On Agriculture 5, on the duties of the steward.',
    when: w => !w.desk.mandates.length && agents(w).length > 0 && (daysPlayed(w) >= 45 || openCases(w).filter(c => isYours(w, c)).length >= CALLED),
    steps: [{ id: 'charge', done: w => w.desk.mandates.length > 0 || orders(w, 'polity.mandate'), taps: (w, now) => [tap('#charge-estate .duty-whom[open] form', 'Choose whoever does it best, and give him the charge.', 'Who runs your land while you see to the town?'), tap('#charge-estate .duty-whom > summary', 'Press “Choose somebody”.', 'Who runs your land while you see to the town?'), ...way(now, 'estate', 'Who runs your land while you see to the town?')] }]
  },
  {
    id: 'decide', practice: 'lesson-2', refs: ['affair:spend', 'body:council', 'refusal:NO_OFFICE'], title: 'Who decides', icon: 'uti', flow: [['petition', 'Somebody brings it'], ['clasp', 'You win voices'], ['uti', 'They vote'], ['coin', 'It is paid']],
    lesson: 'Nobody decides here alone. Every proposal shows who brings it, who is for it and who against it. Whoever brings yours for you has a good turn to ask.',
    more: 'Public money and grain move only under a decree that says what for, how much and until when. For every affair you can see who begins it, who must agree, who pays, who can stop it and who answers for it. If you may not bring something yourself, ask somebody who may; you will owe him a good turn.',
    source: 'Charter of Urso, chapters 97 to 100 and 129–130, on decrees and quorums; the contract of Puteoli of 105. How Cosa voted is not recorded.',
    when: w => daysPlayed(w) >= 16 && maySpeakUp(w) && (w.constitution.motions.length > 0 || suggested(w).length > 0),
    steps: [
      page('groups', 'What pleases one part of the town angers another. See who there is.', 'Green lines join those who want the same, red ones those who want the opposite. Point at a group, or press it, to see what it wants and whom it listens to.', '.group-ring'),
      { id: 'propose', skip: w => !maySpeakUp(w) || !suggested(w).length, done: w => !!motionOf(w) || orders(w, 'polity.propose') || orders(w, 'polity.ask'), taps: (w, now) => [tap(on('government', '.pl-choices'), 'Bring something that the town needs.', 'Beneath each stands what it costs, and who would be against it.'), ...way(now, 'government')] },
      { id: 'talk', skip: w => !motionOf(w), done: w => orders(w, 'polity.persuade'), taps: (w, now) => [...persuading('The bar shows who is for it and who against it.', 'Before they vote, speak with somebody who is undecided.'), ...way(now, 'government')] }
    ]
  },
  {
    id: 'bread', practice: 'lesson-4', refs: ['bar:price', 'decree:store'], title: 'Bread and money', icon: 'bread', flow: [['farm', 'Farms'], ['market', 'Market day'], ['coin', 'Money'], ['bread', 'Households']],
    lesson: 'Households buy their bread at the market. The public store is a reserve, and only a decree opens it.',
    more: 'Farms sell what they can spare every eighth day; dealers bring grain when the price is worth the journey. A family without money goes hungry beside a full barn. What the bailiff tells you of the country is a month old: ride out and see.',
    source: 'Livy 2.34, 4.12 and 38.35, on dear years, purchases abroad and dealers fined for hoarding at Rome.',
    when: w => w.price > 0 && w.society.groups.some(g => g.count && g.food < 75),
    steps: [page('books', 'See what the town has, and who eats.', 'Who eats, what comes in, what goes out, and what could be done in time.', '.pl-block'), page('country', 'Most people live outside the walls. See how their barns stand.', 'What you have not seen yourself you know only from hearsay: ride out, and you know it.', '.pl-districts')]
  },
  {
    id: 'land', practice: 'lesson-5', refs: ['order:polity.field'], title: 'Your own land', icon: 'plough', flow: [['plough', 'Autumn sowing'], ['rain', 'Winter'], ['sickle', 'Harvest'], ['domus', 'Your purse']],
    lesson: 'Your land pays for whatever you do as a private man. What you write today is done at the autumn sowing.',
    more: 'You see the result in summer. Tired ground, standing water and too few hands each leave their own mark.',
    source: 'Cato, On Agriculture 1–5 and 144–150, on the master’s visit, the steward’s duties and the bargains for each crop.',
    when: w => { const day = w.day % 360; return day > harvestDay(w) + 20 && day < SOWING - 4 && w.country.some(d => d.fields.some(f => f.tenure === 'yours')); },
    steps: [{ id: 'write', done: w => orders(w, 'polity.field') || orders(w, 'polity.estate'), taps: (w, now) => [tap(on('estate', '.pl-list details[open] .pl-choices'), 'Give one instruction, for a field or for the crop.', 'You will see after the harvest whether it was done.'), tap(on('estate', '.pl-list details > summary'), 'Open one of them.', 'Each field has its own ground and its own year.'), ...way(now, 'estate', 'The sowing is not far off.')] }]
  },
  {
    id: 'right', refs: ['bar:talk-justice', 'order:polity.inquest', 'order:polity.hearing'], title: 'Right and wrong', icon: 'council', flow: [['petition', 'Two stories'], ['eye', 'The evidence'], ['council', 'Your ruling'], ['people', 'Both remember it']],
    lesson: 'People bring you their quarrels. Look at the evidence before you rule: a wrong finding wrongs somebody.',
    source: 'Plutarch, Cato the Elder 1, on pleading for neighbours in the towns nearby. Digest 4.3.18.3 and 19.1.32, on false measures.',
    when: w => !!yours(w, c => DISPUTES.has(c.kind)),
    steps: [{ id: 'hear', skip: w => !yours(w, c => DISPUTES.has(c.kind)) && !w.constitution.hearings?.length, done: w => orders(w, 'polity.hearing') || orders(w, 'polity.inquest', c => c.act === 'judge'), taps: w => hearing(yours(w, c => DISPUTES.has(c.kind)), { why: 'Each of them says that the other is wrong.', press: 'Hear both of them.', how: 'You need not rule at once. Ask, look, and then decide.' }) }]
  },
  {
    id: 'works', practice: 'lesson-3', refs: ['decree:water', 'thing:contract'], title: 'A work by contract', icon: 'tools', flow: [['uti', 'Decree'], ['target', 'Site'], ['people', 'Bids'], ['check', 'Approval']],
    lesson: 'The town has no builders. It lets its works by contract: half the price at once, half when the work is approved.',
    more: 'Whoever carries out a decree for works chooses the site and calls for bids. Go and look at the last wall of a builder before you choose him, and at this one before you pay.',
    source: 'The wall contract of Puteoli, 105 BCE (CIL X 1781): sureties, half in advance, half on approval by twenty former magistrates on oath.',
    when: w => waterVoted(w) || !!yours(w, c => c.kind === 'letting'),
    steps: [
      { id: 'site', tool: 'well', site: w => waterSite(w, 'well'), skip: w => !waterVoted(w), done: w => orders(w, 'build') || w.constitution.contracts.some(x => x.by === you(w)), taps: () => building('well', 'Take the well.', 'Water has been voted. Choose public ground near houses for a well.', 'From there a well reaches houses that have no water.') },
      { id: 'bids', skip: w => !yours(w, c => c.kind === 'letting'), done: w => w.constitution.contracts.some(x => x.man), taps: w => hearing(yours(w, c => c.kind === 'letting'), LET) }
    ]
  },
  {
    id: 'beyond', practice: 'lesson-8', refs: ['order:polity.neighbour', 'order:visit.go'], title: 'Street, country, neighbours', icon: 'walk', flow: [['walk', 'Street'], ['city', 'Town'], ['hinterland', 'Country'], ['region', 'Neighbours']],
    lesson: 'Street, town, country and region are one world. What you decide at the desk can be seen in all of them.',
    more: 'Each neighbour has a man who speaks for it, another who would like to, and something it wants. A promise kept keeps a road open; one broken costs your friend there his place. War and peace belong to Rome. So does judging between two towns, unless both ask you.',
    source: 'Rome settled boundaries between towns: the judgment of the Minucii at Genua, 117 BCE (ILLRP 517).',
    when: w => daysPlayed(w) >= 30,
    steps: [
      { id: 'walk', skip: (w, now) => !now.walks, done: (w, seen) => seen.has('view:walk'), taps: () => [tap('.scales [data-action="walk"]', 'Go down into the street.', 'Whoever has business with you stands where he lives.')] },
      { id: 'country', done: (w, seen) => seen.has('view:hinterland'), taps: () => [tap('.scales [data-view-level="hinterland"]', 'Now see the country.', 'Your fields, the farms and the roads between them.')] },
      { id: 'learn', done: w => orders(w, 'polity.neighbour'), taps: (w, now) => [tap([on('region', '.pl-leader .pl-do'), on('region', '.pl-leader')], 'Ask about him.', 'Find out who speaks for the town next door, and what he wants.'), ...way(now, 'region', 'Now the towns next door.')] }
    ]
  },
  {
    id: 'alarm', practice: 'lesson-7', refs: ['thing:raid', 'bar:talk-safety'], title: 'The alarm', icon: 'shield', flow: [['tower', 'A watch'], ['military', 'Men'], ['wall', 'The wall'], ['shield', 'It holds']],
    lesson: 'Raiders do not wait for a decree. Who stands at the wall is settled beforehand.',
    source: 'Charter of Urso, chapter 103, on arming the colonists and those who live with them in defence of the town.',
    when: w => !!w.constitution.raid && !w.constitution.raid.over && w.constitution.raid.arrives - w.day > 1,
    steps: [page('realm:arms', 'See who would stand at the wall if a band came today.', 'These are the men whom a fight counts: those on guard, and those who come when they are called.', '.rl-defence', '.rl-legend')]
  },
  {
    id: 'year', practice: 'lesson-6', refs: ['bar:name', 'order:polity.stand', 'order:polity.canvass'], title: 'The vote', icon: 'laurel', flow: [['ring', 'A name'], ['clasp', 'Friends'], ['uti', 'The vote'], ['laurel', 'An office']],
    lesson: 'Office lasts a year. Most of a vote is decided by those who bring others to it. Whoever loses keeps his seat, his land and his friends.',
    more: 'Before a vote, names are given in forty days ahead, men walk round asking, and two may stand together. Losing is an ordinary year. You watch the first three things the winner does.',
    source: 'Law of Bantia on the order of offices; Handbook on Electioneering, ascribed to Quintus Cicero, on the canvass.',
    when: w => pollIn(w) <= 75 && (maystand(w) || mine(w)),
    steps: [
      { id: 'stand', skip: w => !maystand(w), done: w => mine(w) || orders(w, 'polity.stand'), taps: (w, now) => [tap(on('government', '.pl-stand'), 'Say who of your house is to stand.', 'Names are given in forty days ahead.'), ...way(now, 'government', 'The town votes before long.')] },
      { id: 'canvass', skip: w => !mine(w), done: w => orders(w, 'polity.canvass'), taps: (w, now) => [tap(on('faces', '.pl-do:has([data-order*="polity.canvass"])'), 'Greet him, or offer him something.', 'He brings others with him, or he knows who does.'), tap(on('faces', '.pl-people'), 'Call on somebody who brings others to the vote.', 'The names are known, and most of a vote is decided by a few.'), ...way(now, 'faces', 'The names are known.')] },
      page('goals', 'See what your life here may come to.', 'Aim at one or two of these. The others come and go.', '.aims')
    ]
  }
]);
export const chapterOf = id => CHAPTERS.find(c => c.id === id) ?? null;

/** Whether nothing of a chapter is left to be shown: done already, or not to be done in this town. */
const through = (w, c, seen, now) => c.steps.every(s => s.done(w, seen) || s.skip?.(w, now));
/** In what order they press: a sail before a quarrel, a quarrel before a price. */
const PRESSING = ['alarm', 'right', 'door', 'works', 'bread', 'year', 'land', 'decide', 'day', 'hands', 'beyond'].map(chapterOf);
/** Quiet at the start of a campaign, and between two hints, in days. A raid waits for nobody. */
const QUIET = 5, APART = 7;
/** What would be worth a word today, or null. `learnt`: the chapters known already; `last`: the day of the last hint in this campaign. */
export function hintFor(w, learnt, last, seen, now) {
  const early = daysPlayed(w) < QUIET || w.day - last < APART; return PRESSING.find(c => !(early && c.id !== 'alarm') && !learnt.includes(c.id) && c.when(w) && !through(w, c, seen, now)) ?? null;
}
/** The step a chapter has reached: { step, at, of }, or null when all of it is shown. */
export function stepNow(w, chapter, seen, now) {
  const steps = chapter.steps.filter(s => !s.skip?.(w, now)), at = steps.findIndex(s => !s.done(w, seen)); return at < 0 ? null : { step: steps[at], at, of: steps.length };
}

/** The chapters of which something could be shown in this town now, whatever has been learnt. */
export const showable = (w, now) => CHAPTERS.filter(c => c.steps.some(s => !s.skip?.(w, now) && !s.done(w, NOTHING))).map(c => c.id);
const NOTHING = new Set();

/** The chapters learnt in the guided years of earlier releases, whose record was kept for every campaign by itself. */
const OLD = Object.freeze({ door: ['door/answer'], day: ['day/page-day'], hands: ['hands/charge'], decide: ['decide/vote'], bread: ['bread/page-country'], land: ['land/write'], right: ['right/measure'], works: ['works/look-thirsty'], beyond: ['beyond/learn'], alarm: ['alarm/page-posts'], year: ['year/close'] });
export const learntBefore = guides => CHAPTERS.map(c => c.id).filter(id => guides.some(g => Array.isArray(g?.done) && OLD[id].every(k => g.done.includes(k))));
