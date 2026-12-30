// Lessons and campaign goals. A lesson is an ordinary governed campaign at Cosa, opened at a day when one thing can be
// learnt, with only the pages and tools that thing needs. It is known by its seed, so that a saved lesson is a saved
// campaign like any other. Goals are read-only judgements of the world; the simulation never sees them. How each lesson's
// opening is prepared is in lesson-worlds.js.
import { aimsFor } from './polity/aims.js';
import { personOf, you } from './polity/state.js';
import { standingWord } from './polity/people.js';
import { poorFood } from './polity/purposes.js';
import { deepFreeze, getBuildings } from './content.js';
import { upper } from './kernel.js';
import { foodSummary } from './food-summary.js';
import { TOWNS, daysPlayed, openingDay } from './towns.js';

const working = (w, role) => w.map.tiles.filter(t => t.building?.progress === 100 && (t.building.condition ?? 100) >= 25 && getBuildings(w)[t.building.type]?.role === role).length;
const roads = w => w.map.tiles.filter(t => t.road).length;
const orders = (w, type, test = () => true) => w.journal.filter(j => j.command?.type === type && test(j.command)).length;
const look = (id, panel, text, hint) => ({ id, text, hint, done: (w, ui) => !!ui?.seen?.has(`panel:${panel}`) });

/**
 * The lessons in order. `tools`, `panels` and `views` list what the interface shows; `year` is the opening of Cosa they use, `art` the painting.
 * `seed` marks a campaign as this lesson.
 */
export const LESSONS = deepFreeze([
  {
    id: 'lesson-1', seed: 1970197001, year: 197, art: 'office', title: 'A day at Cosa', teaches: 'The parts of a day, the desk, and going to see for yourself',
    briefing: [
      'You are the new quaestor of Cosa. You keep the town’s chest, and this morning it does not balance.',
      'A day has four parts: dawn, morning, afternoon and evening. To go somewhere costs two of them, and most answers cost one. Reading costs nothing.',
      'Matters reach your desk with a date on them. If you do nothing, they are settled without you. Those who go themselves see what nobody reported, and are given choices that nobody else has.',
    ],
    tools: [], panels: ['day', 'desk'], views: ['city'],
    goals: [
      look('day', 'day', 'Open the day', 'The first button on the rail: The day.'),
      { id: 'go', text: 'Go to the treasury and look at the tablets yourself', hint: 'The desk, then “Go and see” under the matter.', done: w => orders(w, 'polity.case', c => c.way === 'go') > 0 },
      { id: 'settle', text: 'Settle the matter of the chest', hint: 'The desk: choose one of the answers. One of them is open only because you went.', done: w => w.desk.cases.some(c => c.state === 'settled' && c.outcome?.option && c.outcome.decidedBy === you(w)) },
      { id: 'pass', text: 'Let the first week go by', hint: 'The day, then “Let the days pass”, or ▶ at the bottom. Time stops by itself when somebody needs you.', done: w => w.day >= 9 },
    ],
    success: 'That is the whole rhythm: look at the day, go where it matters, and let the rest be settled by those whose business it is.',
  },
  {
    id: 'lesson-2', seed: 1970197002, year: 197, art: 'curia', title: 'Somebody must agree', teaches: 'Proposals, votes, decrees and carrying them out',
    briefing: [
      'You keep the chest, and you may not open it. Public money moves only when the council has decreed it: what for, how much, and until when.',
      'Bring a proposal, talk to those who are undecided, and let the council vote. If the vote is lost, ask why: every vote names the men who swayed it.',
      'A decree that you brought waits for you. Nothing happens until you see to it, or leave it to somebody.',
    ],
    tools: [], panels: ['day', 'desk', 'government', 'faces'], views: ['city'],
    goals: [
      { id: 'propose', text: 'Propose to open the public store', hint: 'Who decides, then Bring a proposal: “Open the public store”.', done: w => orders(w, 'polity.propose', c => c.purpose === 'store') > 0 },
      { id: 'talk', text: 'Speak with two people before the vote', hint: 'Who decides, then Under discussion: “Who could be moved”.', done: w => orders(w, 'polity.persuade') >= 2 },
      { id: 'decree', text: 'See your proposal become a decree', hint: 'Let a day or two pass. If it fails, win more people over and bring it again.', done: w => w.constitution.decrees.some(d => d.proposer === you(w) && d.terms.purpose === 'store') },
      { id: 'carry', text: 'Open the store and hand out some grain', hint: 'The desk: “Decreed, and yours to carry out”.', done: w => orders(w, 'polity.carry') > 0 },
    ],
    success: 'Nobody rules a town like this alone. Who begins a thing, who must agree, who pays, who can stop it and who answers for it later: every affair shows you those five.',
  },
  {
    id: 'lesson-3', seed: 1970197003, year: 197, art: 'well', title: 'A well by contract', teaches: 'Building: the site, the bids, the inspection, and streets',
    briefing: [
      'Some years have passed, and you are chief magistrate. The council has voted money for water and for streets, on your motion.',
      'The town has no builders of its own. You choose the site; a crier calls for bids; you choose the man; he has half his money at once and the rest when the work is approved. Look at it before you pay.',
      'Streets are laid by the town’s own people. Pick the road in the tray below, and drag from one end to the other.',
    ],
    tools: ['well', 'road'], panels: ['day', 'desk', 'government', 'water'], views: ['city'], overlays: ['access'],
    goals: [
      { id: 'site', text: 'Choose a place for a well', hint: 'Water in the building tray, then the well, then open public ground near houses.', done: w => w.constitution.contracts.some(x => x.building === 'well') },
      { id: 'let', text: 'Choose the man who is to dig it', hint: 'Bids are taken on a market day. Then the matter lies on your desk. Go and see before you choose.', done: w => w.constitution.contracts.some(x => x.man) },
      { id: 'paid', text: 'Have the finished well approved', hint: 'He shows you the work when it is done. It pays to look into it.', done: w => w.constitution.contracts.some(x => x.building === 'well' && x.state === 'done') },
      { id: 'street', text: 'Lay five parcels of new street', hint: 'Roads in the tray, then the gravel road: drag it over public ground.', done: w => orders(w, 'build', c => c.building === 'road') >= 5 },
    ],
    success: 'The terms are those of a contract we can still read, cut in stone at Puteoli in 105. A cheap bid, a friend’s bid and a sound one are seldom the same.',
  },
  {
    id: 'lesson-4', seed: 1970197004, year: 197, art: 'lesson-2', title: 'Bread before the harvest', teaches: 'Who eats, why not, the country, and the store',
    briefing: [
      'It is spring, and last year’s corn is running out. There is grain in the town, and there are people without bread. Both are true, and your steward can tell you why.',
      'Households buy their bread. When they cannot, it is money or supply that is missing, and those need different cures. The council has already voted that the store may be opened.',
      'Most people live outside the walls. What you hear of them from the bailiff is a month old and a little kinder than the truth.',
    ],
    tools: [], panels: ['day', 'desk', 'books', 'country', 'government'], views: ['city'],
    goals: [
      look('books', 'books', 'Ask your steward who goes hungry, and why', 'Books, then Accounts and stores.'),
      { id: 'hand', text: 'Hand out 150 measures from the store', hint: 'The desk: “Decreed, and yours to carry out”. A little every market day goes further than all of it at once.', done: w => w.constitution.decrees.some(d => d.terms.purpose === 'store' && d.terms.used >= 150) },
      { id: 'ride', text: 'Ride out to a district and see its barns', hint: 'Books, then The country: “Ride out”.', done: w => orders(w, 'polity.inspect') > 0 },
      { id: 'fed', text: 'See the poorer half eat at least three quarters of what they need, a month from now', hint: 'Watch “Who eats” in the books.', done: w => w.day >= 60 && poorFood(w) >= 75 },
    ],
    success: 'A full granary is not the same as fed households. Price, money, roads and trust decide who eats.',
  },
  {
    id: 'lesson-5', seed: 1970197005, year: 197, art: 'tenant-harvest', title: 'Your own land', teaches: 'Fields, instructions, the crop, and people who act for you',
    briefing: [
      'Office lasts a year. Land lasts longer. You have three fields of your own in the districts round the town, and they bore badly last summer.',
      'What you write to the steward is carried out at the sowing, if he is a good man and the letter comes in time. Next summer you can see whether it was.',
      'You cannot be everywhere. Leave an affair to somebody in one plain sentence: what, how much, and when to ask you.',
    ],
    tools: [], panels: ['day', 'desk', 'estate', 'weather', 'almanac', 'familia'], views: ['city', 'hinterland'],
    goals: [
      { id: 'write', text: 'Write an instruction for one of your fields', hint: 'People, then Your estate: open “Instructions” under a field.', done: w => orders(w, 'polity.field') > 0 },
      { id: 'use', text: 'Decide what is to be done with the crop', hint: 'Your estate: “What is done with the crop”. Think of the winter.', done: w => orders(w, 'polity.estate', c => c.act === 'use') > 0 },
      { id: 'leave', text: 'Leave your land to somebody', hint: 'Your estate: open “Choose somebody” under Your land.', done: w => w.desk.mandates.some(m => m.scope.includes('estate')) },
      { id: 'reap', text: 'See your own corn reaped', hint: 'Cosa reaps at midsummer. Go by the fields and not by the date: in these years the priests’ calendar runs three months ahead of the sun.', done: w => w.constitution.estate.book.some(b => b.day >= 110) },
    ],
    success: 'Fields remember what was done to them. So do stewards, and so do the people who ate your bread in the winter.',
  },
  {
    id: 'lesson-6', seed: 1970197006, year: 197, art: 'comitium', title: 'Asking for votes', teaches: 'Candidates, a canvass, a running mate and the count',
    briefing: [
      'In five weeks Cosa votes for its two chief magistrates. Names are given in forty days before; then everybody knows who stands.',
      'Ten groups vote, and each has one voice for each seat. Men bring their friends, and that settles most of it. So you walk: a greeting, a promise, an old debt, a gift that an honest man sends back by daylight.',
      'A promise is written down as a debt. It falls due on the day on which he has something of his own before the council. The others go round as well, and whoever has given them his word is not free for you.',
    ],
    tools: [], panels: ['day', 'desk', 'government', 'faces', 'realm:house'], views: ['city'],
    goals: [
      { id: 'stand', text: 'Give in your name for chief magistrate', hint: 'Who decides, then Standing for office.', done: w => orders(w, 'polity.stand') > 0 },
      { id: 'canvass', text: 'Walk round to three people who sway votes', hint: 'Faces, then “Those who sway votes”: open a face and choose how to speak.', done: w => orders(w, 'polity.canvass') >= 3 },
      { id: 'mate', text: 'Find somebody to stand beside you', hint: 'Who decides: “Stand together with somebody”.', done: w => orders(w, 'polity.pair') > 0 },
      { id: 'count', text: 'Hear the count', hint: 'Let the days pass until the vote. The desk will stop you when somebody wants something.', done: w => w.constitution.polls.some(r => r.office === 'chief-magistrate') },
    ],
    success: 'Losing is an ordinary year: your seat in the council, your land and your friends remain, and the winner now has to do what he promised.',
  },
  {
    id: 'lesson-7', seed: 1970197007, year: 218, art: 'raid', title: 'Sails off the headland', teaches: 'Watches, the garrison, the alarm and the wall',
    briefing: [
      'It is 218, and Rome is at war. Pirates have been seen, and the men who would stand against them are the men who plough.',
      'You are chief magistrate, and the alarm is yours to give. See who stands where, by day and by night. Every man on the wall is one fewer in the fields.',
      'Time stops when they are seen, when they are there and when it is over. The council must say yes before the men are armed. Then you may lead them yourself, or leave it to those on the wall.',
    ],
    tools: ['tower', 'wall'], panels: ['day', 'desk', 'posts', 'realm:arms', 'quarter', 'region'], views: ['city'],
    goals: [
      look('posts', 'posts', 'See who stands where', 'The desk, then Posts and watches.'),
      { id: 'garrison', text: 'Put twenty men under arms', hint: 'Posts and watches, then Garrison and walls.', done: w => orders(w, 'realm.garrison', c => c.size >= 20) > 0 },
      { id: 'night', text: 'Send out a night crew', hint: 'Posts and watches, then Night watch.', done: w => orders(w, 'quarter') > 0 },
      { id: 'raid', text: 'See the raid out', hint: 'Let the days pass until they come, and take command at the wall if you wish.', done: w => w.day > 20 && !w.settlement.world.threats.length },
    ],
    success: 'A town is seldom taken in a night. It is lost in the years when nobody counted the men on the wall.',
  },
  {
    id: 'lesson-8', seed: 1970197008, year: 197, art: 'landing', title: 'Next door and over the sea', teaches: 'Neighbours, merchants and a journey',
    briefing: [
      'The towns round about have their own quarrels. Each has somebody who speaks for it and somebody who would like to, and each wants something it will not say in public.',
      'You own no ships. Merchants do, and they sail with other people’s money. A loan at sea pays back 130 for every 100 if the ship comes home, and nothing if it does not.',
      'You may also go yourself. Look first at who will act for you and what falls due while you are away.',
    ],
    tools: [], panels: ['day', 'desk', 'region', 'realm:trade', 'books', 'journeys'], views: ['city', 'world'],
    goals: [
      { id: 'learn', text: 'Find out who speaks for one of your neighbours', hint: 'Trade, then Neighbours and supply.', done: w => orders(w, 'polity.neighbour', c => c.act === 'learn') > 0 },
      { id: 'word', text: 'Promise a neighbour what he wants, or help his rival', hint: 'The same page. A promise has a date.', done: w => orders(w, 'polity.neighbour', c => c.act !== 'learn') > 0 },
      { id: 'lend', text: 'Lend a merchant money for a voyage', hint: 'Books, then Merchants.', done: w => orders(w, 'polity.stake') > 0 },
      { id: 'journey', text: 'Go to a neighbouring town and come home', hint: 'Trade, then Leave town.', done: w => orders(w, 'visit.go') > 0 && !w.peers.visit },
    ],
    success: 'That is all of it. Choose a town now. You will hold an office in some of them and none in others, and the sources will be shown wherever there are any.',
  },
]);
const BY_SEED = new Map(LESSONS.map(l => [l.seed, l]));
export const lessonOf = w => w?.constitution && w.options?.scenario === 'cosa-218' ? BY_SEED.get(w.seed) ?? null : null;
export const nextLesson = lesson => LESSONS[LESSONS.indexOf(lesson) + 1] ?? null;
const health = w => Math.round(w.cohorts.reduce((s, c) => s + c.health * c.count, 0) / Math.max(1, w.cohorts.reduce((s, c) => s + c.count, 0)));

/** Goal status for the current world; `ui.seen` holds interface milestones such as 'panel:books'. */
export const goalStatus = (w, goals, ui) => goals.map(g => ({ ...g, met: !!g.done(w, ui) }));

// Campaign goals for the real towns, judged against the term of office.
const residents = n => ({ id: 'residents', text: `Grow to ${n.toLocaleString('en')} residents`, now: w => w.population, done: w => w.population >= n });
const fed = p => ({ id: 'fed', text: `Feed ${p}% of households after the first year`, done: w => daysPlayed(w) >= 360 && foodSummary(w) >= p });
const works = roles => ({ id: 'works', text: `Run ${roles.map(r => `a ${ROLE_NAMES[r] ?? r}`).join(' and ')}`, done: w => roles.every(r => working(w, r) >= 1) });
const coin = n => ({ id: 'coin', text: `Hold ${n.toLocaleString('en')} coins in the treasury`, now: w => w.treasury, done: w => w.treasury >= n });
const reserve = n => ({ id: 'reserve', text: `Hold ${n.toLocaleString('en')} grain in reserve after two years`, done: w => daysPlayed(w) >= 720 && w.grain >= n });
const ROLE_NAMES = { clinic: 'care house', market: 'market', firewatch: 'watch house', landing: 'landing', granary: 'granary', temple: 'temple', well: 'well', tower: 'watchtower', pasture: 'managed pasture', harbor: 'stone quay', barracks: 'drill ground', warehouse: 'warehouse', shipyard: 'shipyard' };
const GOAL_KINDS = { residents, fed, works, reserve, coin };
export const CAMPAIGN_GOALS = deepFreeze({
  colony: { years: 5, goals: [residents(650), fed(90), works(['clinic', 'firewatch']), coin(5000)] },
  harbor: { years: 5, goals: [residents(650), { id: 'imports', text: 'Bring 3,000 grain in by trade', done: w => w.stats.imported >= 3000 }, fed(90), coin(7000)] },
  'wartime-218': { years: 3, goals: [reserve(1500), fed(85), { id: 'levy', text: 'Answer Rome’s dilectus', done: w => w.stats.levied > 0 }, works(['clinic'])] },
  'cosa-218': { years: 4, goals: [residents(600), fed(85), works(['market', 'clinic']), reserve(3000)] },
  'fregellae-209': { years: 4, goals: [residents(600), reserve(4000), fed(90), works(['market', 'firewatch'])] },
  'sicily-agyrium': { years: 4, goals: [residents(560), fed(90), coin(8000), works(['clinic'])] },
  ...Object.fromEntries(Object.entries(TOWNS).filter(([, t]) => t.lessons).map(([id, t]) => [id, { years: t.lessons.years, goals: t.lessons.goals.map(([kind, n]) => GOAL_KINDS[kind](n)) }])),
});
export const campaignGoals = w => w?.constitution ? aimsFor(w) : CAMPAIGN_GOALS[w?.options?.scenario] ?? null;
/** The day on which the accounts of a campaign are closed; NaN, which no day reaches, where it has no term. */
export const closingDay = w => { const plan = campaignGoals(w); return plan ? openingDay(w) + plan.years * 360 : NaN; };

const RANKS = [[90, 'Celebrated'], [80, 'Esteemed'], [65, 'Respected'], [45, 'Tolerated'], [0, 'Disgraced']];
const share = v => Math.max(0, Math.min(1, v));
/** Standing out of 100 from food, a year's growth, health, upkeep covered, condition of works and faction support. */
export function standing(w) {
  // Under a constitution standing is not worked out from the town’s accounts: it is what people think of you.
  if (w.constitution) { const score = personOf(w, you(w))?.standing ?? 0; return { score, rank: upper(standingWord(score)), parts: [] }; }
  const defs = getBuildings(w), works = w.map.tiles.filter(t => t.owner !== 'private' && t.building?.progress === 100 && !['road', 'forum', 'annex', 'farm'].includes(defs[t.building.type]?.role));
  const upkeep = 8 + works.length * 3 + Math.floor(roads(w) / 8), yearAgo = w.stats.populationHistory.find(h => h.day >= w.day - 360)?.count ?? w.population;
  const parts = [
    ['Food', 20, share((foodSummary(w) - 60) / 40)],
    ['Growth', 25, share(.4 + (w.population - yearAgo) / Math.max(1, yearAgo) * 6)],
    ['Health', 15, share((health(w) - 60) / 40)],
    ['Solvency', 15, share(w.treasury / (upkeep * 24))],
    ['Upkeep', 10, works.length ? works.reduce((s, t) => s + (t.building.condition ?? 100), 0) / works.length / 100 : 1],
    ['Support', 15, share((w.factions.reduce((s, f) => s + f.support, 0) / Math.max(1, w.factions.length) - 40) / 40)],
  ].map(([label, weight, part]) => ({ label, weight, points: Math.round(weight * part) }));
  const score = parts.reduce((s, p) => s + p.points, 0);
  return { score, rank: RANKS.find(([min]) => score >= min)[1], parts };
}
