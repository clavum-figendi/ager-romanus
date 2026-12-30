// Neighbours can accept the private word of a household in every constitution.
// No decree, public money, transfer of title or criminal jurisdiction is implied.
// They bring their dispute to your door (private-matters.js); what is written here begins when you hear them.
import { dice } from '../kernel.js';
import { dayText } from '../civil-calendar.js';
import { isLesson } from '../lesson-seeds.js';
import { HOUSE, inTown, personOf, purse, you } from './state.js';
import { changeTie, owe } from './people.js';
import { mood } from './kit.js';
import { known } from './tale-kit.js';
import { toldOf } from './tales.js';
import { judged } from './regard.js';
import { freeParts } from './desk.js';
import { no } from './decrees.js';
import { firstHearing, localTestimony, ORIGINAL_HEARINGS, hearingList } from './local-testimony.js';
import { HEARINGS } from './hearing-stories.js';

const KINDS = Object.keys(HEARINGS);
const DELAY = 8;
export const HEARING_INTERVAL = 30;
const WITNESS = ['first', 'second', 'brief'], INQUIRY = ['inspect', 'hire', 'enough'];
const PLEA = ['left', 'right', 'split', 'accord'], REPLY = ['support', 'repay', 'benefit', 'release'];
const ACTS = [...WITNESS, ...INQUIRY, ...PLEA, ...REPLY];
// The three-key orders in the old journal used a different calendar.
const takes = id => Number(id === 'first' || id === 'second' || id === 'inspect');
export const hearingParts = (w, c) => c.revision === 2 ? Number(!['brief', 'enough'].includes(c.act)) : takes(c.act);
export function hearingVenue(w) {
  const c = begun(w);
  return c ? HEARINGS[c.kind].venue : null;
}
const cost = (s, id) => ({ hire: 12, split: s.cost, benefit: 24, repay: s.cost })[id] ?? 0;
const truth = (w, c) => dice(w, 'hearing-' + c.kind, 0, 2);
const verdict = (w, c) => c.plea === 'split' || c.plea === 'accord' ? 0 : PLEA.indexOf(c.plea) === truth(w, c) ? 1 : -1;
const last = w => w?.constitution?.hearings?.at(-1);
/** The dispute that you are hearing, or have closed in the last days. */
const begun = w => { const c = isLesson(w) ? null : last(w); return c && (!c.reply || w.day < c.closed + HEARING_INTERVAL) ? c : null; };
export const hearingDue = w => {
  const c = last(w);
  return c && !c.reply ? c.due : null;
};

/** `other`: the first of the two, when the second is looked for: two of one name are hard to tell apart. */
function party(w, kind, i, other = null) {
  const interests = HEARINGS[kind].parties[i];
  const sex = HEARINGS[kind].female === i ? 'f' : 'm';
  const list = w.people.filter(p => p.household !== HOUSE && p.sex === sex && p.roles.includes('broker')
    && p.where === 'town' && interests.includes(p.interest) && p.condition !== 'enslaved');
  const apart = other ? list.filter(p => !p.name.split(' ').some(x => other.name.split(' ').includes(x))) : [], from = apart.length ? apart : list;
  const p = from[dice(w, 'hearing-party-' + kind, i, from.length || 1)];
  return p && { id: p.id, name: p.name };
}

const couple = (w, kind) => { const one = party(w, kind, 0); return [one, one && party(w, kind, 1, one)]; };
/** The disputes of this town that you have not heard yet and whose two households live here, that of the opening first. None while you hear one. */
export function untoldStories(w) {
  const prev = last(w); if (prev && !prev.reply) return [];
  const heard = new Set((w.constitution.hearings ?? []).map(c => c.kind));
  return hearingList(w).filter(kind => !heard.has(kind) && couple(w, kind).every(Boolean));
}
/** The first words of a dispute. Whoever was not heard, and comes again years later, begins in the other way. */
const onset = (w, kind) => { const s = HEARINGS[kind]; return s.also && (dice(w, 'hearing-onset-' + kind, 0, 2) + (toldOf(w, 'two-stories/' + kind)?.n ?? 1)) % 2 === 0 ? s.also : s.opening; };
/** A dispute as it is brought to your door: what it is about, between whom, and the ways to begin with it. `ids`: the two, once they have come. */
export function summons(w, kind, ids = null) {
  const s = HEARINGS[kind], local = localTestimony(w, kind), parties = ids ? [ids.man, ids.other].map(id => ({ id, name: personOf(w, id)?.name ?? 'The other' })) : couple(w, kind);
  return { title: s.title, place: s.place, venue: s.venue, parties, text: onset(w, kind)(...parties.map(p => p.name)), source: `Invented dispute. ${local.source} Compare ${s.source}`, ways: options(w, { parties, district: 0 }, s, 'witness').map(([id, label, hint]) => ({ id, label, hint })) };
}
/** Begins to hear those who came to your door, in whatever order they came. */
export const beginHearing = (w, kind, ids, act, ctx) => answer(w, { kind, revision: 3, parties: summons(w, kind, ids).parties, district: dice(w, 'hearing-country', w.constitution.hearings?.length ?? 0, w.country.length), witness: null, inquiry: null, plea: null, due: null, reply: null, closed: null }, act, ctx);

// Unversioned replays must still see the same four requests, in the same order,
// on the same days. A player resuming a save can hear all remaining matters.
function sequence(w, revision, previous) {
  // Honour the request already announced by an old save before changing the order.
  if (revision === 2 && (!previous || previous.revision >= 2)) return hearingList(w);
  const i = ORIGINAL_HEARINGS.indexOf(firstHearing(w));
  const old = ORIGINAL_HEARINGS.slice(i).concat(ORIGINAL_HEARINGS.slice(0, i));
  return revision === 2 ? [...old, ...hearingList(w).filter(k => !old.includes(k))] : old;
}

// The first visit is an ordinary read. Only an answer writes a record to the campaign.
function current(w, revision = 2) {
  if (!w?.constitution || isLesson(w)) return null;
  const prev = last(w), chain = w.constitution.hearings ?? [];
  if (prev && (!prev.reply || w.day < prev.closed + HEARING_INTERVAL)) return prev;
  const kind = sequence(w, revision, prev).find(k => !chain.some(c => c.kind === k));
  if (!kind) return prev;
  const parties = [party(w, kind, 0), party(w, kind, 1)];
  if (parties.some(p => !p) || !w.country.length) return null;
  const district = dice(w, 'hearing-country', chain.length, w.country.length);
  return { kind, ...(revision === 2 ? { revision } : {}), parties, district, witness: null, inquiry: null, plea: null, due: null, reply: null, closed: null };
}

const stageOf = (w, c) => !c.witness ? 'witness' : !c.inquiry ? 'inquiry' : !c.plea ? 'plea'
  : w.day < c.due ? 'wait' : c.reply ? 'end' : 'return';

function evidence(w, c, s) {
  const clues = [];
  if (c.witness) {
    const i = WITNESS.indexOf(c.witness);
    if (i === 2) clues.push({ label: 'The account', text: s.brief });
    else clues.push({ label: c.parties[i].name, text: s.witness[i] + ' ' + (truth(w, c) === i ? s.tell[i] : s.doubt[i]) });
  }
  if (c.inquiry === 'inspect') clues.push({ label: 'Under your eye', text: s.evidence[truth(w, c)] });
  if (c.inquiry === 'hire') clues.push({ label: 'Another voice', text: s.report[truth(w, c)] });
  return clues;
}

function refusal(w, c, act, revision = 2) {
  if (w.fate.over || w.fate.town || w.fate.house) return no('BLOCKED', 'The fate of your house must be settled first.');
  if (!inTown(w, you(w))) return no('NOT_PRESENT', 'You must be in town to hear this.');
  if (hearingParts(w, { act, revision }) && !freeParts(w)) return no('NO_TIME', 'Today is spent. Come back tomorrow.');
  const coins = cost(HEARINGS[c.kind], act);
  if (coins && purse(w).wealth < coins) return no('OVER_BUDGET', `Your family needs ${coins} coins for this.`);
  if (act === 'support' && !personOf(w, c.parties[truth(w, c)].id)) return no('NOT_ASKED', 'That promise can no longer be made.');
  return null;
}

function options(w, c, s, stage) {
  const [a, b] = c.parties, district = w.country[c.district].name;
  switch (stage) {
    case 'witness': return [
      ['first', `Hear ${a.name}`, 'A private word earns trust.'],
      ['second', `Hear ${b.name}`, 'A private word earns trust.'],
      ['brief', 'Take the short account', 'Save the time. Neither gets a private hearing.'],
    ];
    case 'inquiry': return [
      ['inspect', s.inspect, s.accord?.[0] === 'inspect' ? 'The evidence may offer a way to reconcile them.' : 'See the evidence for yourself.'],
      ['hire', s.hire, s.accord?.[0] === 'hire' ? 'A witness may help the families agree.' : 'Both sides trust an independent witness.'],
      ['enough', 'I have heard enough', 'Rely on what you know.'],
    ];
    case 'plea': return [
      ['left', s.terms[0], `Stand by ${a.name}. Risk the other household’s anger.`],
      ['right', s.terms[1], `Stand by ${b.name}. Risk the other household’s anger.`],
      ['split', s.terms[2], s.split],
      ...(s.accord?.[0] === c.inquiry ? [['accord', s.accord[1], s.accord[2]]] : []),
    ];
    case 'return': return [
      verdict(w, c) < 0
        ? ['repay', 'Make good the loss', 'Mend the injured household’s trust and recover your standing.']
        : ['support', 'Ask for a favour in return', `${c.parties[truth(w, c)].name} will owe your house support.`],
      ['benefit', s.benefit, `Win goodwill in the district · ${district}.`],
      ['release', 'Leave it between the families', 'Settle the quarrel quietly and ask for nothing.'],
    ];
    default: return [];
  }
}

function ending(w, c, s) {
  const party = c.parties[truth(w, c)], [promised, repaid, released] = s.after;
  const winner = personOf(w, party.id) ? party.name : `The house of ${party.name}`;
  switch (c.reply) {
    case 'support': return `${winner} has given your house a promise of support. ${promised}`;
    case 'repay': return `${winner} takes the money. ${repaid}`;
    case 'benefit': return s.epilogue;
    case 'release': return `No money changes hands. ${released}`;
  }
}

// How the town takes it: mistaken, a compromise, upheld, and an agreement of the two.
const TAKEN = [
  ['The wrong household bore the loss. People think less of your judgement.', 'You had believed the better talker. People think less of your judgement.', 'The wrong people have paid, and everybody knows on whose word. People think less of your judgement.'],
  ['Your compromise kept the peace.', 'Nobody has lost much, and so nobody has much to say.', 'It cost you something, and the two houses still greet each other.'],
  ['Your word has held up. Your standing has risen.', 'People say that they had thought so all along. Your standing has risen.', 'Even the other side nods. Your standing has risen.'],
  ['The neighbours praise the agreement. Other families want to follow it.', 'Two other families have asked how it was done. People speak well of it.', 'It is the first quarrel in years that ended at one table. People speak well of it.'],
];

function scene(w, c, s, stage) {
  const i = truth(w, c), me = c.parties[WITNESS.indexOf(c.witness)];
  const decision = PLEA.indexOf(c.plea);
  switch (stage) {
    case 'inquiry': return me ? [2, 'Whose word is enough?', s.brief, me] : [2, s.heading, 'The two accounts differ. Take time to check them or decide now.', null];
    case 'plea': return [3, s.question, `Both households agree to abide by your word. They will bring what they learn on ${dayText(w, w.day + (s.delay ?? DELAY))}.`, me];
    case 'wait': {
      if (c.plea === 'accord') return [4, s.accord[1], `${s.accord[3]} They will be back on ${dayText(w, c.due)}.`, null];
      return [4, s.terms[decision], `${s.result[decision]} They will be back on ${dayText(w, c.due)}.`, c.parties[decision]];
    }
    case 'return': {
      const result = TAKEN[c.plea === 'accord' ? 3 : verdict(w, c) + 1][dice(w, 'hearing-taken-' + c.kind, 0, 3)];
      return [4, `${c.parties[i].name} was right`, `${s.reveal[i]} ${result}`, c.parties[i]];
    }
    case 'end': return [4, 'What they remember', ending(w, c, s), c.parties[i]];
  }
}

/** Read only settled matters, so that the archive can never betray an open case. */
export function settledHearings(w) {
  return (w.constitution?.hearings ?? []).filter(c => c.reply).map(c => {
    const s = HEARINGS[c.kind];
    return {
      title: s.title, day: dayText(w, c.closed), closed: c.closed, kind: c.kind, venue: s.venue, people: c.parties.map(p => p.id),
      parties: c.parties.map(p => p.name).join(' · '), terms: c.plea === 'accord' ? s.accord[1] : s.terms[PLEA.indexOf(c.plea)],
      finding: c.plea === 'accord' ? 'Agreement' : ['Mistaken', 'Compromise', 'Upheld'][verdict(w, c) + 1],
      evidence: s.reveal[truth(w, c)], outcome: ending(w, c, s),
      coins: cost(s, c.inquiry) + cost(s, c.plea) + cost(s, c.reply),
    };
  });
}

/** What was ruled between two households and what came of it, for whatever grows out of it later (aftermath.js): nothing that is still open. */
export const ruled = w => (w.constitution?.hearings ?? []).flatMap((c, i) => {
  if (!c.reply) return []; const s = HEARINGS[c.kind], at = truth(w, c);
  return [{ id: `hearing-${i}`, day: c.closed, title: s.title, right: c.parties[at].id, wrong: c.parties[1 - at].id, verdict: verdict(w, c), accord: c.plea === 'accord', repaid: c.reply === 'repay', cost: s.cost }];
});

/** Plain text for both the desk and the scene. The eventual answer is never exposed before the return. */
export function hearingView(w) {
  const c = begun(w);
  if (!c) return null;
  const { kind } = c, s = HEARINGS[kind], stage = stageOf(w, c);
  const local = localTestimony(w, kind), [step, heading, text, actor] = scene(w, c, s, stage);
  const clues = evidence(w, c, s);
  const choices = options(w, c, s, stage).map(([id, label, hint]) => {
    const coins = cost(s, id), command = { type: 'polity.hearing', kind, act: id, revision: 2 };
    return { id, label, hint: coins ? `${coins} family coins · ${hint}` : hint, parts: hearingParts(w, command), coins,
      reason: refusal(w, c, id)?.message ?? null, command };
  });
  return {
    kind, number: w.constitution.hearings.length, total: hearingList(w).length, title: s.title, stage, step, due: c.reply ? null : c.due,
    art: s.art, venue: s.venue, venueLabel: s.place, delay: s.delay ?? DELAY, parties: c.parties.map(p => ({ ...p })),
    place: s.place, heading, text, context: c.inquiry ? '' : local.text,
    source: `${local.source} Compare ${s.source}`,
    speaker: actor && personOf(w, actor.id) ? actor.id : null, clues, choices,
  };
}

function answer(w, c, act, ctx) {
  const s = HEARINGS[c.kind], coins = cost(s, act);
  if (coins) ctx.pay(w, coins);
  const lean = (i, n) => changeTie(personOf(w, c.parties[i].id), HOUSE, n);
  if (!c.witness) {
    (w.constitution.hearings ??= []).push(c);
    c.witness = act;
    if (act !== 'brief') lean(WITNESS.indexOf(act), 6);
  } else if (!c.inquiry) {
    c.inquiry = act;
    if (act === 'hire' && c.revision >= 2) { lean(0, 3); lean(1, 3); }
  } else if (!c.plea) {
    c.plea = act; c.due = w.day + (s.delay ?? DELAY);
    const i = PLEA.indexOf(act);
    if (act === 'accord') { lean(0, 3); lean(1, 3); }
    else if (act === 'split') { lean(0, 5); lean(1, 5); }
    else { lean(i, 12); lean(1 - i, -10); }
    ctx.report('politics', s.title, scene(w, c, s, 'wait')[2]);
  } else {
    c.reply = act; c.closed = w.day;
    const i = truth(w, c);
    if (act === 'support') owe(w, c.parties[i].id, you(w), 'support');
    if (act === 'repay') { lean(i, 16); known(w, 3); }
    if (act === 'benefit') { mood(w, c.district, 12); known(w, 1); }
    if (act === 'release') { lean(0, 4); lean(1, 4); }
    ctx.report('politics', s.title, ending(w, c, s), 'significant');
  }
}

export const HEARING_ORDER = {
  syntax: c => ACTS.includes(c.act) && (c.revision === 2
    ? Object.keys(c).length === 4 && KINDS.includes(c.kind)
    : Object.keys(c).length === 3 && ORIGINAL_HEARINGS.includes(c.kind) && c.act !== 'accord'),
  parts: hearingParts,
  issue(w, cmd) {
    const c = current(w, cmd.revision ?? 1);
    if (cmd.revision !== 2 && last(w)?.revision >= 2) return no('NOT_ASKED', 'That account has been superseded.');
    if (!c || c.kind !== cmd.kind || !options(w, c, HEARINGS[c.kind], stageOf(w, c)).some(([id]) => cmd.act === id))
      return no('NOT_ASKED', 'That question is no longer before you.');
    return refusal(w, c, cmd.act, cmd.revision ?? 1);
  },
  run(w, cmd, ctx) {
    const c = current(w, cmd.revision ?? 1);
    if (cmd.revision === 2) c.revision ??= 2;
    answer(w, c, cmd.act, ctx);
  },
};

/** Both clocks call this on the very same day. The reckoning happens even if you are away. */
export function hearingDay(w, ctx) {
  const c = last(w);
  if (!c) return;
  if (c.due === w.day) {
    const result = verdict(w, c);
    known(w, result * 3);
    if (c.plea === 'accord') {
      judged(w, 1, false);
      mood(w, c.district, 8);
    } else {
      judged(w, result, c.inquiry === 'inspect');
      mood(w, c.district, result * 4);
    }
    const s = HEARINGS[c.kind];
    ctx.report('politics', s.title, scene(w, c, s, 'return')[2], 'significant');
  }
}

export function validateHearings(w, must, record, int) {
  const chain = w.constitution.hearings;
  if (chain === undefined) return;
  must(Array.isArray(chain) && chain.length > 0 && chain.length <= hearingList(w).length, 'private hearings');
  const seen = new Set();
  for (const [i, c] of chain.entries()) {
    record(c, 'kind parties district witness inquiry plea due reply closed', 'revision');
    must([2, 3].includes(c.revision) || (c.revision === undefined && !chain[i - 1]?.revision), 'hearing revision');
    // What came to the door came in any order; the older ones followed one another in the order of the opening.
    const brought = c.revision === 3;
    must((brought ? hearingList(w).includes(c.kind) && !seen.has(c.kind) : c.kind === sequence(w, c.revision, chain[i - 1]).find(k => !seen.has(k))) && int(c.district, 0, w.country.length - 1), 'hearing place');
    seen.add(c.kind);
    must(Array.isArray(c.parties) && c.parties.length === 2 && c.parties[0].id !== c.parties[1].id, 'two households');
    for (const p of c.parties) {
      record(p, 'id name');
      must(typeof p.id === 'string' && /^p\d+$/.test(p.id) && typeof p.name === 'string' && p.name.length <= 60, 'hearing witness');
    }
    must(WITNESS.includes(c.witness) && (c.inquiry === null || INQUIRY.includes(c.inquiry)), 'hearing evidence');
    const start = i === 0 ? 0 : chain[i - 1].closed + (brought ? 0 : HEARING_INTERVAL);
    const s = HEARINGS[c.kind], delay = s.delay ?? DELAY;
    must(c.plea !== 'accord' || s.accord?.[0] === c.inquiry, 'hearing agreement');
    must(start <= w.day && (c.plea === null ? c.due === null : c.inquiry && PLEA.includes(c.plea) && int(c.due, start + delay, w.day + delay)), 'hearing settlement');
    must(c.reply === null ? i === chain.length - 1 && c.closed === null : c.plea && REPLY.includes(c.reply) && int(c.closed, c.due, w.day)
      && !(c.reply === 'support' && verdict(w, c) < 0 || c.reply === 'repay' && verdict(w, c) >= 0), 'hearing return');
  }
}
