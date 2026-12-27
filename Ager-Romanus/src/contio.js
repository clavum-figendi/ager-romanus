import { civicEngine } from './civic-engine.js';
// The magistrate addresses the town. A contio is called by a man in office, decides nothing and is heard standing
// (Cicero, For Flaccus 15-16). The five parts and the three voices follow the oldest Latin handbook of speaking
// (Rhetorica ad Herennium 1.4 and 3.19-27, written in the 80s BCE): begin quietly, tell what was done, prove, answer the other man,
// close with the full voice. What can be truthfully said is read from the town; the weights are the game's.
//
// The order carries only what the speaker chose and how well he was heard. This module works out what it was worth.
import { PURPOSES } from './polity/purposes.js';
import { latest } from './civic-year.js';
import { foodSummary } from './food-summary.js';
import { getBuildings } from './content.js';
import { functioning } from './built.js';
import { lastGames } from './games.js';

export const SPEECH_ORDER = 'civic.speech';
export const SPEECH_EVERY = 120, PLEDGE_DAYS = 180;

export const PARTS = Object.freeze([
  { id: 'exordium', name: 'Exordium', gloss: 'Win their ears', rule: 'Begin calmly. A shout at the start tires the voice and the listener.' },
  { id: 'narratio', name: 'Narratio', gloss: 'Tell what was done', rule: 'Tell it as you would to a neighbour. Tallies can be checked.' },
  { id: 'confirmatio', name: 'Confirmatio', gloss: 'Bind yourself', rule: 'Press the point. What you promise here will be remembered.' },
  { id: 'confutatio', name: 'Confutatio', gloss: 'Answer your rival', rule: 'Meet the charge. A joke is safest in an easy voice.' },
  { id: 'conclusio', name: 'Conclusio', gloss: 'Send them home burning', rule: 'Now the full voice, in long breaths.' }
]);
/** Ad Herennium 3.23: conversation, debate, amplification. `force` carries over a crowd; `cost` is taken from the throat. */
export const VOICES = Object.freeze([
  { id: 'sermo', name: 'Sermo', gloss: 'Conversation', text: 'Easy and near to speech. Rests the throat, but only a quiet crowd hears it.', hand: 'The right hand moves a little.', force: .42, cost: -8 },
  { id: 'contentio', name: 'Contentio', gloss: 'Debate', text: 'Quick, full, pressing. Carries over a murmur.', hand: 'The arm goes out, the look is keen.', force: .66, cost: 20 },
  { id: 'amplificatio', name: 'Amplificatio', gloss: 'Swelling voice', text: 'Fills the forum. Few throats bear it twice.', hand: 'He strikes his thigh and paces the platform.', force: .92, cost: 42 }
]);
/** How well a voice suits a part, in percent. */
const FIT = [[100, 60, 30], [100, 75, 45], [55, 100, 75], [70, 100, 60], [40, 75, 100]];

export const hasContio = w => latest(w.options?.civicRevision);
const spoken = w => w.journal.filter(e => e.command.type === SPEECH_ORDER);
export const lastSpeech = w => spoken(w).at(-1) ?? null;

/** What the clerk's tallies say today. */
export function tallies(w) {
  const defs = getBuildings(w), recent = w.journal.filter(e => e.command.type === 'build' && e.day > w.day - 360);
  const works = [...new Set(recent.filter(e => { const t = w.map.tiles[e.command.tile]; return t.building?.type === e.command.building && functioning(t) && !['road', 'housing'].includes(t.building.type); }).map(e => defs[e.command.building].name.toLowerCase()))];
  return {
    months: Math.floor(w.grain / Math.max(1, w.population * 3)), fed: foodSummary(w), coins: w.treasury, tax: w.taxRate, works,
    waiting: w.decisions.length, threat: !!w.settlement?.world?.threats?.length,
    feast: w.day - Math.max(w.lastFestival, lastGames(w)?.day ?? -360) < 360, rival: rivalName(w)
  };
}
function rivalName(w) {
  const s = w.society, office = s.offices.find(o => o.id === s.primaryOffice), ballots = s.elections.filter(e => e.office === office.id).at(-1)?.ballots;
  const other = ballots?.find(b => b.actor !== s.player)?.actor, a = s.actors.find(x => x.id === other) ?? s.actors.find(x => x.id !== s.player && x.kind !== 'network' && x.name);
  return a?.name ?? 'Your rival';
}
const list = names => names.length < 2 ? names[0] ?? '' : names.slice(0, -1).join(', ') + ' and ' + names.at(-1);
const line = (title, say, effect, extra = {}) => ({ title, say, effect, ...extra });

/** The charge a rival can make, and whether the tallies bear him out. A false boast in the narratio is the one he will use. */
function charge(w, t, told) {
  if (told?.boast) return { text: `He told you ${told.boast} Go and count, neighbours! I have.`, real: true, caught: true };
  if (t.fed < 90) return { text: `Ask him why ${100 - t.fed} of every hundred of you went short of bread this month!`, real: true };
  if (t.tax > 10) return { text: `Ask him where your ${t.tax} parts in the hundred went!`, real: true };
  if (t.waiting > 1) return { text: `${t.waiting} petitions lie unanswered on his table while he makes speeches!`, real: true };
  if (t.months < 4) return { text: 'Look into the public bins before you clap. You will see the floor!', real: true };
  if (!t.works.length) return { text: 'Show me one roof he has raised for you this year!', real: true };
  return { text: 'He counts your grain into his own barns. Everyone says so!', real: false };
}

/** The three lines open to the speaker in a part, given what he has said already. */
export function linesFor(w, part, lines = '') {
  const t = tallies(w);
  if (part === 0) return [
    line('The chair is yours', 'This chair was not my father’s, neighbours, and it will not be my son’s. You lent it to me, and I have come to give you an account of it.', [2, 1, 1]),
    line('My house and this town', 'My family drew its lot when this land was first measured. We buried our dead beside yours, and paid for the wall that keeps them.', [-1, 4, 1]),
    line('You are the masters here', 'Some men call this a mob. I call it the people. Every one of us on the front benches holds what you gave him, and only as long as you please.', [4, -2, 0])
  ];
  if (part === 1) return [
    t.months >= 5 && t.fed >= 90
      ? line('Bread', `I will not ask you to believe me. Ask the measurer. There is bread in the public bins for ${t.months} months, and it is dry.`, [4, 1, 0])
      : line('Bread', 'There is bread enough in the public bins for all of us, whatever you may have heard. No house here will go short.', [4, 0, 0], { boast: 'the bins were full!' }),
    t.works.length
      ? line('Works', `Walk through your town. This year we finished ${list(t.works.slice(0, 3).map(n => 'the ' + n))}. Your own hands were paid for it.`, [2 + Math.min(2, t.works.length), 2, 0])
      : line('Works', 'You have seen the scaffolding, neighbours. No year in memory has seen so much built for this town.', [3, 2, 0], { boast: 'he had built for you!' }),
    t.coins >= 1200 && t.tax <= 10
      ? line('Accounts', `The chest holds ${t.coins.toLocaleString('en')} coins${w.constitution ? ', and nobody was asked for a levy to fill it' : `, and I have not taken more than ${t.tax} in the hundred to fill it`}. The tablets hang in the forum.`, [1, 4, 1])
      : line('Accounts', 'The public chest is sound, and nobody has been asked for more than his share.', [1, 3, 0], { boast: 'the chest was sound!' })
  ];
  if (part === 2) return [
    line('Bread for all', 'Hold me to this: while I sit in that chair, this town will eat. If in half a year a child goes hungry here, come to my door.', [5, -1, 0], { pledge: 'bread' }),
    w.constitution ? line('No levy on property', 'Nobody will come to your door with a tablet and a purse. Not this season, not for anybody’s column of soldiers. Let it be cut in bronze.', [1, 5, 0], { pledge: 'tenth' }) : line('A tenth and no more', 'I will not have the assessment pass a tenth. Not this season, not for anybody’s column of soldiers. Let it be cut in bronze.', [1, 5, 0], { pledge: 'tenth' }),
    line('What the gods are owed', 'We have asked much of heaven. Before half a year is out there will be a feast or games for Jupiter, Juno and Minerva, and I will see to it.', [2, 1, 5], { pledge: 'gods' })
  ];
  if (part === 3) {
    const told = lines.length > 1 ? linesFor(w, 1)[lines[1]] : null, c = charge(w, t, told);
    return [
      line('Grant it', 'He is right, and I will not wrap it in fine words. It should have been done, and it was not. It will be done.', c.caught ? [-2, -2, 0] : c.real ? [2, 1, 1] : [-1, -1, 0]),
      line('Bring the tablets', 'Read out the tallies! Read them slowly. Then let him who said that say it again.', c.caught ? [-6, -5, -2] : c.real ? [-4, -3, -1] : [3, 4, 1]),
      line('Laugh at him', 'My friend has been so busy counting my faults that he forgot to pay his baker. Is he here? Is the baker here?', c.caught ? [-1, -4, -2] : c.real ? [1, -1, -1] : [3, 0, 0])
    ];
  }
  return [
    line('By our dead', 'By Jupiter, and by the men who lie outside that gate, who dug this ground out of a marsh and never saw it bear: do not let go of it now!', [1, 3, 3]),
    line('Look at their hands', 'Look at the hands round you. Look at the widow by the well, and her boys. For whom do we do this, if not for them?', [5, 0, 1]),
    line('Let them come', 'Let the brigands come down, and the lean year, and the letters from Rome. They will find us standing, as they find us today!', [3, 3, 0])
  ];
}
export const chargeFor = (w, lines) => charge(w, tallies(w), linesFor(w, 1)[lines[1]]);

export const speechSyntax = c => Object.keys(c).length === 4 && ['lines', 'voices', 'heard'].every(k => typeof c[k] === 'string') &&
  /^[0-2]{5}$/.test(c.lines) && /^[0-2]{5}$/.test(c.voices) && /^\d{5}$/.test(c.heard);

/** What a speech is worth, part by part: three groups of listeners, the strain on the throat, and the sum. */
export function weighSpeech(w, { lines, voices, heard }) {
  const parts = [], sum = [0, 0, 0];
  let throat = 100;
  for (let i = 0; i < heard.length; i++) {
    const voice = +voices[i], chosen = linesFor(w, i, lines)[lines[i]];
    throat = Math.min(100, throat - VOICES[voice].cost);
    const hoarse = throat < 0, quality = civicEngine(w)?.rules.civic_speech(i,voice,+heard[i],throat) ?? Math.floor((25 + Math.floor(+heard[i] * 75 / 9)) * FIT[i][voice] * (hoarse ? 55 : 100) / 1e4);
    // Words half heard do little good; an ugly line does its harm all the same.
    const moved = chosen.effect.map(n => n < 0 ? n : Math.round(n * quality / 100));
    moved.forEach((n, k) => { sum[k] += n; });
    parts.push({ ...chosen, voice, quality, moved, throat, hoarse });
  }
  return { parts, throat, total: sum.map(n => Math.max(-8, Math.min(8, Math.round(n * .55)))) };
}
export function speechIssue(w) {
  if (!hasContio(w)) return 'This campaign keeps earlier rules.';
  if (!w.authority.spend) return 'Only a magistrate in office may call the people together.';
  if (!w.map.tiles.some(t => t.building?.type === 'forum' && functioning(t))) return 'There is no forum to speak in.';
  const last = lastSpeech(w), wait = last ? last.day + SPEECH_EVERY - w.day : 0;
  return wait > 0 ? `They heard you not long ago. Wait ${wait} days.` : '';
}
const move = (w, change) => change.forEach((n, i) => { const f = w.factions[i]; f.support = Math.max(0, Math.min(100, f.support + n)); });
export function giveSpeech(w, c, ctx) {
  const { total, parts } = weighSpeech(w, c);
  move(w, total);
  const best = parts.reduce((a, b) => b.moved.reduce((x, y) => x + y) > a.moved.reduce((x, y) => x + y) ? b : a);
  ctx.report('politics', total[0] + total[1] + total[2] >= 9 ? 'The forum roared' : total.some(n => n < 0) ? 'A divided forum' : 'You spoke in the forum',
    `“${best.title}” was the part they repeated on the way home. You promised ${PLEDGES[parts[2].pledge].promise}.`, 'significant');
}
const PLEDGES = Object.freeze({
  bread: { promise: 'that nobody would go hungry within the half-year', group: 0, kept: (w) => foodSummary(w) >= 90 },
  tenth: { promise: 'an assessment of no more than a tenth for half a year', group: 1, kept: (w, since) => w.constitution ? !w.constitution.decrees.some(d => d.terms.purpose === 'levy' && d.until - PURPOSES.levy.days >= since) : w.taxRate <= 10 && !w.journal.some(e => e.day >= since && e.command.type === 'tax' && e.command.rate > 10) },
  gods: { promise: 'a feast or games for the gods within the half-year', group: 2, kept: (w, since) => w.lastFestival >= since || (lastGames(w)?.day ?? -1) >= since }
});
/** A promise in the words that fit the town: where there is no standing tax, nobody promises a rate. */
const promised = (w, key) => key === 'tenth' && w.constitution ? { ...PLEDGES.tenth, promise: 'that there would be no levy on property for half a year' } : PLEDGES[key];
/** The promise now running, from the last speech. */
export function pledgeRunning(w) {
  const last = lastSpeech(w);
  if (!last || w.day >= last.day + PLEDGE_DAYS) return null;
  const key = linesFor(w, 2)[last.command.lines[2]].pledge;
  return { ...promised(w, key), key, due: last.day + PLEDGE_DAYS, holds: PLEDGES[key].kept(w, last.day) };
}
/** Half a year later the town holds the speaker to his word, in office or out of it. */
export function contioDay(w, ctx, since = w.day - PLEDGE_DAYS) {
  if (since < 0) return;
  for (const { day, command } of w.journal) {
    if (day !== since || command.type !== SPEECH_ORDER) continue;
    const pledge = promised(w, linesFor(w, 2)[command.lines[2]].pledge), kept = pledge.kept(w, day);
    move(w, [0, 1, 2].map(i => civicEngine(w)?.rules.civic_pledge(pledge.group,i,kept) ?? (i === pledge.group ? kept ? 4 : -7 : kept ? 0 : -1)));
    ctx.report('politics', kept ? 'You kept your word' : 'He promised us in the forum', `Half a year ago you promised ${pledge.promise}. ${kept ? 'It was done, and it is remembered.' : 'It was not done. They say your own words back to you in the street.'}`, 'significant');
  }
}
