// What comes of it. A ruling, a bargain or a finding is not over when it is written down: some weeks later somebody stands at your
// door with what has become of it. A ham in a cloth, a song about you, a wedding between two houses that you reconciled, the man
// who bought what you had let go by. Which of them comes depends on what you did, on who was right and on the lot; not everything
// has an aftermath, nothing has two, and none is told twice within two years. What they think of you then goes with them to the next vote.
import { roll } from '../kernel.js';
import { daysPlayed } from '../towns.js';
import { changeTie, owe, tie } from './people.js';
import { doy, o } from './kit.js';
import { free, known, trader } from './tale-kit.js';
import { nextPoll, yourCandidate } from './government.js';
import { found } from './inquest.js';
import { ruled } from './hearing.js';
import { bargained } from './seal.js';
import { HOUSE, inTown, nameOf, personOf, you } from './state.js';
import { stale, words } from './tales.js';

const lean = (w, id, n) => { const p = personOf(w, id); if (p) changeTie(p, HOUSE, n); };
/** The man who has come and the other one. */
const both = (a, b = a) => (w, c) => { lean(w, c.data.man, a); lean(w, c.data.other, b); };
const all = (...run) => (w, c, ctx) => { for (const f of run) f(w, c, ctx); };
const name = n => w => known(w, n), gets = n => (w, c, ctx) => ctx.pay(w, -n), merchant = (w, c, ctx) => ctx.known('merchant', 1);
/** How it falls out, in the hundred: the same for whoever looks twice, and not to be known beforehand. */
const luck = (w, c) => roll(w, 'after-luck', c.id, 100), skill = (w, k) => personOf(w, you(w))?.skills[k] ?? 0;
/** One answer with two ends: `odds` in the hundred for the first of them. Each end is what is told of it and what it does. */
const either = (id, label, odds, [text, effect], [other, less], more = {}) => (w, c) => {
  // Once it has been answered it stays as it fell out, whatever the answer has changed.
  const well = c.data.well ?? Number(luck(w, c) < (typeof odds === 'function' ? odds(w, c) : odds));
  return o(id, label, say(well ? text : other, w, c), { ...more, effect: (v, k, ctx) => { k.data.well = well; (well ? effect : less)(v, k, ctx); } });
};
const once = (id, label, text, effect, more = {}) => (w, c) => o(id, label, say(text, w, c), { ...(typeof more === 'function' ? more(w, c) : more), effect });
const say = (v, w, c) => typeof v === 'function' ? v({ ...words(w, c.data.man), a: nameOf(w, c.data.man), b: c.data.other ? nameOf(w, c.data.other) : '', t: `“${c.data.about}”` }) : v;
const after = ({ title, texts, options, ...more }) => Object.freeze({
  affair: 'house', once: true, personal: true, afterwards: true, days: 11, opens: () => false, place: 'Your door', home: true, source: 'Invented.', fallback: 'It is left as it is.', ...more,
  title: () => title, text: (w, c) => say(texts[c.data.turn % texts.length], w, c), options: (w, c) => options.map(x => x(w, c))
});

export const AFTERMATHS = Object.freeze({
  // ── After a ruling between two households ──
  'after-ham': after({
    title: 'Something in a cloth', texts: [({ a, t, his, He }) => `${t} went ${his} way, and ${a} has not forgotten it. ${He} has come in by the kitchen, with a ham in a cloth.`, ({ a, t }) => `${a} has sent you a ham. The boy who carries it has been told to say aloud, in the street, that it is for ${t}.`],
    options: [
      either('take', 'Keep the ham', 50, ['It is a good ham, and nobody asks where it came from.', both(6, 0)], ['It is a good ham. By evening the other household has smelled it.', all(both(6, -8), name(-1))]),
      once('back', 'Send it back', 'It goes home through the whole street, and does your name more good than it would have done your kitchen.', all(both(-4, 3), name(2))),
      either('share', 'Ask the others to eat it with you', (w, c) => 45 + Math.trunc(tie(personOf(w, c.data.other), HOUSE) / 2), ['They come. Nobody speaks until they reach the bone, and then everybody does.', both(3, 12)], ['They let you know that they have eaten.', both(3, -3)])
    ]
  }),
  'after-grudge': after({
    title: 'What is told at the fountain', texts: [({ a, t }) => `Since ${t} ${a} tells everybody who comes for water that you had made up your mind before you came.`, ({ a, t }) => `${a} has made a song about ${t}. It has four verses, and you are in the third.`],
    options: [
      either('go', 'Go there and talk it over', w => 35 + Math.trunc(skill(w, 'speech') / 2), [({ he }) => `It takes a whole morning. At the end ${he} says that ${he} had not looked at it like that.`, both(14, 0)], [({ He, he }) => `${He} says the same to your face, and ${he} says it better.`, both(-4, 0)]),
      once('tell', 'Have the evidence told again in the forum', 'Some of them had never heard of the evidence. They go home quieter than they came.', all(both(-8, 2), name(2)), { fair: 1 }),
      either('leave', 'Let people talk', 55, ['By the new moon they are talking about somebody else.', both(1, 0)], ['They go on talking. It gets better in the telling.', name(-2)])
    ]
  }),
  'after-wrong': after({
    title: 'It has come out', texts: [({ a, t, He }) => `You ruled against ${a} in ${t}. Now somebody has said over his third cup how it really was. ${He} stands at your door and does not say anything.`, ({ a, t }) => `You ruled against ${a} in ${t}. The other household has quarrelled with its own neighbour since, and he has told everybody what he had seen.`],
    options: [
      once('pay', 'Pay what it cost', ({ He, he }) => `${He} counts it. Then ${he} counts it again, because ${he} had not expected it.`, all(both(16, 0), name(1)), (w, c) => ({ family: c.data.coins })),
      either('say', 'Say in the forum that you were wrong', 50, ['It is so quiet that one can hear the fountain. Then an old man claps.', all(both(10, 0), name(2))], ['It is so quiet that one can hear the fountain.', all(both(10, 0), name(-2))], { fair: 2 }),
      once('stand', 'Stand by what you said', ({ He, he }) => `${He} nods, as if ${he} had known it.`, both(-14, 3), { fair: -2 })
    ]
  }),
  'after-wedding': after({
    title: 'A wedding out of it', texts: [({ a, b, t }) => `Something has come of ${t} that nobody had ordered. A son of one house is marrying a daughter of the other, and ${a} and ${b} both want you at the table.`],
    options: [
      either('go', 'Go, and bring wine', 60, ['You sit between the two fathers. By the second jug they are quarrelling again, about which of them was more in the right.', all(both(7), name(1))], ['You sit between the two fathers. The whole evening nobody says a word about it, and that is how you know.', both(9)], { family: 12 }),
      once('send', 'Send the wine', 'It is drunk to your health. Somebody says that you were too fine to come.', all(both(3), name(-1)), { family: 12 }),
      once('no', 'Let them know that you have work', 'There is an empty place at the table, and everybody explains it to everybody.', both(-4), { light: true })
    ]
  }),
  'after-again': after({
    title: 'It has begun again', texts: [({ a, b, t }) => `You gave each of them half in ${t}. Now ${a} and ${b} have fallen out over which half.`],
    options: [
      either('go', 'Go there with both of them', 60, ['You settle it on the spot, in front of both. It takes until dusk, and it holds.', all(both(6), name(1))], ['They agree that you have made it worse. It is the first thing on which they have ever agreed, and they go home together.', both(-2)]),
      once('hold', 'Hold them to their word', 'Each of them goes home with half a quarrel.', both(-3), { fair: 1 }),
      once('law', 'Tell them to go to law', 'They will be at it for years. So will their sons.', both(-7), { light: true })
    ]
  }),
  // ── After a bargain ──
  'after-more': after({
    title: 'The brother of the seller', texts: [({ a, t }) => `${a} is here again, about ${t}. The man who sold it has a brother, and the brother has a shed.`],
    options: [
      either('in', 'Put up half', 58, [({ a }) => `It is gone in two days. ${a} begins to talk about a ship.`, all(both(6), gets(64), merchant)], [({ a }) => `The shed was damp. ${a} shows you what is left of it, in a bowl.`, both(-5)], { family: 40 }),
      either('look', 'Look at the shed first', 58, ['It is dry, and everything is as you were told. While you were looking somebody else has bought it.', both(-2)], [({ He }) => `One smells it from the road. ${He} would have bought it, and thanks you for your nose.`, all(both(9), merchant)]),
      once('no', 'One shed was enough', ({ He }) => `${He} finds another partner, and tells him how careful you are.`, both(-1), { light: true })
    ]
  }),
  'after-cheated': after({
    title: 'He is paying for everybody', texts: [({ a, t }) => `${a} has seen him: the man who sold you ${t}. He is sitting in the tavern at the gate, and he is paying for everybody.`],
    options: [
      (w, c) => either('go', 'Go to the tavern', v => 35 + Math.trunc(skill(v, 'speech') / 4), ['He counts half of it back on to the table, so that you should go.', all(both(6), gets(Math.trunc(c.data.coins / 2)))], ['He has gone out by the kitchen. You pay for everybody.', all(both(-1), gets(-5))])(w, c),
      once('give', 'Give his name to the market officers', 'He is gone before anybody comes. He will not sell here again.', all(both(2), name(1)), { fair: 1, leans: { traders: 3 } }),
      once('let', 'Let him drink', ({ a, He }) => `“As you like,” says ${a}. ${He} would have liked to go.`, both(-4), { light: true })
    ]
  }),
  'after-missed': after({
    title: 'What you did not want', texts: [({ a, t, He }) => `You let ${t} go by. ${a} found the money elsewhere. ${He} has a new roof, and has come to show you that one can see it from here.`],
    options: [
      once('praise', 'Go and praise the roof', ({ He }) => `${He} shows you every beam. There are a good many.`, both(7)),
      either('next', 'Ask to be told first the next time', 60, [({ he }) => `“You did not want it,” ${he} says. But ${he} will come.`, all(both(4), merchant)], [({ he }) => `“You did not want it,” ${he} says.`, both(-2)], { light: true }),
      once('shrug', 'Say that you had other plans', ({ He }) => `${He} asks which.`, both(-1), { light: true })
    ]
  }),
  'after-spared': after({
    title: 'The man who bought it', texts: [({ a, t, He, he }) => `You let ${t} go by, and ${a} bought it. Now ${he} has the loss and a creditor. ${He} asks whether you had known.`],
    options: [
      once('lend', 'Lend him the money', ({ He }) => `${He} takes it in both hands, and will speak for you when it matters.`, (w, c) => { lean(w, c.data.man, 12); if (personOf(w, c.data.man)) owe(w, c.data.man, you(w), 'support', { caseId: c.id, due: w.day + 300 }); }, { family: 30 }),
      once('tell', 'Tell him that you had not liked the look of it', ({ He }) => `${He} asks why you had told nobody.`, all(both(-7), merchant), { light: true }),
      once('sorry', 'Say that you are sorry for it', ({ He }) => `It is what everybody says. ${He} had hoped for somebody else.`, both(-1), { light: true })
    ]
  }),
  // ── After a missing sack ──
  'after-measure': after({
    title: 'A new measure', texts: [({ a, He, his }) => `${a} has had a new modius made, with one floor. ${He} asks you to set your seal on it, so that people come back to ${his} stall.`, ({ a, He, him }) => `You had the measure of ${a} broken in the forum. ${He} has had a new one made, with one floor, and asks you to set your seal on it. It has cost ${him} something to come.`],
    options: [
      once('seal', 'Fill it, and seal it', 'Sixteen, to the rim. It is carried through the market like a god.', both(10, 0), { leans: { traders: 2 } }),
      once('open', 'Do it in the market, where everybody can count', 'They count aloud. Somebody gets to seventeen, and there is an argument.', all(both(4, 3), name(1)), { fair: 1, leans: { smallholders: 3 } }),
      once('no', 'Let that be won back without you', 'It takes a year.', both(-7, 1), { light: true })
    ]
  }),
  'after-clerk': after({
    title: 'Nothing to write', texts: [({ a, He }) => `Since one sack was written down twice nobody lets ${a} near a tablet. ${He} asks whether your house has something to count.`],
    options: [
      once('give', 'Hand over your own accounts', ({ He }) => `${He} writes everything twice now, on purpose, and compares.`, both(14, 0), { family: 6 }),
      either('speak', 'Put in a word at the market', 50, [({ him }) => `Two stalls take ${him} back.`, both(9, 0)], ['They will think about it, they say. They have thought about it already.', both(3, 0)]),
      once('no', 'Advise learning to count first', ({ He, he }) => `${He} can count. That is why ${he} has come.`, both(-8, 0), { light: true })
    ]
  }),
  'after-blamed': after({
    title: 'The eighth sack', texts: [
      ({ a }) => `It was the measure after all: it has a second floor. ${a}, against whom you had found, has brought it along, and fills it in front of you.`, ({ a }) => `It was the tablet after all: one sack had been written down twice. ${a}, against whom you had found, has brought it along, and lays a finger on the line.`,
      ({ a }) => `The eighth sack has come. It had lain in a ditch with a broken wheel. ${a}, against whom you had found, has had it carried here, and set down in your hall.`, ({ a }) => `The eighth sack has been found, at the bottom of the bin, black with damp. ${a}, against whom you had found, has brought you some of it in a cloth.`],
    options: [
      either('admit', 'Say in the market that you were wrong', 50, ['Somebody laughs, and then nobody. It has cost you less than you thought.', both(14, 0)], ['Somebody laughs, and then all of them.', all(both(14, 0), name(-3))], { fair: 2 }),
      once('pay', 'Pay for it', ({ He }) => `${He} takes the money, and leaves you what was brought.`, both(7, 0), (w, c) => ({ family: c.data.coins })),
      once('no', 'Say that it is long ago', 'It is all carried home again. It is a long way back.', both(-14, 0), { fair: -1, light: true })
    ]
  }),
  // ── A good turn that has been owed for a while ──
  'after-debt': after({
    title: 'What is owed to you', texts: [({ a, He, him }) => `${a} owes you a good turn, and it keeps ${him} awake. ${He} would like to be quit of it, and asks what you would take.`],
    options: [
      either('calf', 'Take a calf for it', 70, [({ He }) => `It is a good calf. ${He} walks home lighter.`, all(both(3), gets(30), quit)], [({ He }) => `The calf coughs. ${He} had said that it was a good calf.`, all(both(-2), gets(8), quit)]),
      (w, c) => { const poll = nextPoll(w), counts = personOf(w, c.data.man)?.roles.some(r => VOICES.includes(r)), shut = !c.outcome && (!poll || !counts || !!w.constitution.agreements[c.data.man]); return o('voice', 'Ask for a voice at the next vote', shut ? 'No vote is near in which it would help.' : say(({ He }) => `${He} gives you a hand on it.`, w, c), { closed: shut, effect: all(both(2), quit, (v, k) => { v.constitution.agreements[k.data.man] = yourCandidate(v, poll.office)?.id ?? you(v); }) }); },
      once('wait', 'Say that it can wait', ({ him }) => `You are thanked for it. It goes on keeping ${him} awake.`, both(-1), { light: true })
    ]
  })
});
/** Whose word moves others when there is a vote. */
const VOICES = Object.freeze(['broker', 'council']);
/** The good turn that was owed is paid. */
function quit(w, c) { const debt = w.obligations.find(x => x.id === c.data.debt); if (debt) debt.settled = w.day; }

const here = (w, id) => { const p = personOf(w, id); return !!p && p.where === 'town' && p.household !== HOUSE; }, marrying = w => { const d = doy(w); return d >= 15 && d < 60 || d >= 105 && d < 340; };
/** What can come of a ruling, a bargain or a finding, each with the one who comes, the other whom it concerns, and what it has to know. */
const FROM = Object.freeze({
  ruling: (w, r) => [
    r.verdict > 0 && ['after-ham', r.right, r.wrong], r.verdict > 0 && ['after-grudge', r.wrong, r.right], r.verdict < 0 && ['after-grudge', r.right, r.wrong],
    r.verdict < 0 && !r.repaid && ['after-wrong', r.right, r.wrong], r.accord && marrying(w) && ['after-wedding', r.right, r.wrong], !r.verdict && !r.accord && ['after-again', r.right, r.wrong]
  ],
  bargain: (w, r) => r.act === 'help' ? [] : r.act !== 'pass' ? [[r.net > 0 ? 'after-more' : 'after-cheated', r.man]] : r.bad ? [['after-spared', stranger(w, r)]] : [['after-missed', r.man]],
  finding: (w, r) => !r.holds ? [['after-blamed', r.wronged, r.finding === 1 ? r.buyer : r.clerk]] : r.finding === 0 ? [['after-measure', r.seller, r.buyer]] : r.finding === 1 ? [['after-clerk', r.clerk, r.buyer]] : [],
  debt: (w, r) => [['after-debt', r.man]]
});
/** Somebody else of the market who bought what you had let go by. */
function stranger(w, r) { const list = w.people.filter(p => trader(p) && free(p) && p.id !== r.man && here(w, p.id)); return list.length ? list[roll(w, 'after-buyer', r.id, list.length)].id : null; }
/** Good turns owed to you for a season or more. They are known by their number; the day on which they were promised is not. */
const debts = w => w.obligations.filter(x => x.settled === null && x.creditor === you(w) && x.kind === 'support' && here(w, x.debtor)).map(x => ({ id: `debt-${x.id}`, day: null, man: x.debtor, debt: x.id }));

/** How long until it comes, what may be added to that, after how many days nobody comes any more, and how many in a hundred have an aftermath at all. */
const SOON = 24, SPREAD = 45, LATE = 250, OFTEN = 78, SOME = 40;
/** Everything that could come of something today: `{ kind, about, data }`. `about` marks it as told, so that nothing comes twice. */
export function aftermaths(w) {
  if (!inTown(w, you(w))) return [];
  const sources = [...ruled(w).map(r => ['ruling', r]), ...bargained(w).map(r => ['bargain', r]), ...found(w, LATE).map(r => ['finding', r]), ...debts(w).map(r => ['debt', r])];
  return sources.flatMap(([from, r]) => {
    const since = w.day - (r.day ?? w.day), rare = from === 'debt';
    if (stale(w, `after/${r.id}`) || roll(w, 'after-any', r.id, 100) >= (rare ? SOME : OFTEN) || !rare && (since < SOON + roll(w, 'after-wait', r.id, SPREAD) || since > LATE) || rare && daysPlayed(w) < 120) return [];
    const ways = FROM[from](w, r).filter(x => x && here(w, x[1]) && (!x[2] || here(w, x[2])) && !stale(w, x[0])); if (!ways.length) return [];
    const [kind, man, other = null] = ways[roll(w, 'after-which', r.id, ways.length)];
    return [{ kind, about: `after/${r.id}`, data: { man, other, about: r.title ?? 'The short measure', turn: from === 'finding' ? r.holds ? Number(r.ruling === 'smash') : r.cause : roll(w, 'after-turn', r.id, 2), coins: Math.max(12, r.cost ?? r.stake ?? r.coins ?? 0), debt: r.debt ?? null } }];
  });
}
