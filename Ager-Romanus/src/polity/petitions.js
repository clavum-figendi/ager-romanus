// Towns that Rome governs through her own magistrates. The leading men agree among themselves, and what they agree goes as
// a petition to whoever Rome has put in charge. He grants it, says nothing, or lets it be known what would please him. Next
// year another man sits there, who has promised nobody anything. The steps and the odds are invented. That a citizen
// colony without magistrates went to Rome with its business is inferred from Antium (Livy 9.20) and from the spokesmen of
// Ostia in 207 (Livy 27.38); that Romans in office took presents from those they governed was a complaint of the next
// century, from the provinces (Livy 43.2).
import { roll } from '../kernel.js';
import { HOUSE, YEAR, affairs, bodyDef, councillors, fit, holdersOf, inTown, isOffice, nameOf, personOf, phaseOf, rights, table, titleIn, you } from './state.js';
import { changeTie, tie } from './people.js';
import { PURPOSES } from './purposes.js';
import { because } from './reasons.js';
import { o, who } from './kit.js';
import { street } from './plans.js';

/** Whoever decides for Rome: a body in the city, or the man she has sent. */
export const outside = (w, id) => bodyDef(w, id)?.kind === 'outside' || isOffice(w, id) && holdersOf(w, id).some(h => personOf(w, h.holder)?.roles.includes('roman'));
/** Whether a proposal has to be agreed by leading men first and then goes to a Roman: the town asks, and does not decide. */
export const pleads = (w, affair) => table(w, affair).length > affairs(w)[affair].decide.length && affairs(w)[affair].decide.some(id => outside(w, id));
/** Whether Rome lets a work itself, by contract, because nobody in the town carries it out. */
export const letFromRome = (w, affair) => { const { carryOut } = affairs(w)[affair]; return carryOut.length > 0 && carryOut.every(id => bodyDef(w, id)?.kind === 'outside'); };

/** What he makes of it, before he has slept on it: above GRANT he agrees, above PRICE he can be moved. */
const GRANT = 80, PRICE = 54, KINDS = ['gift', 'service', 'delay', 'friend'];
const LETTER = 14;
/** The Roman hears a petition: `grant`, `price` or `silence`. `man` is the one who sits in the town, null for those at Rome. */
export function hear(w, m, man) {
  const { influence, friends } = w.settlement.realm.rome, by = personOf(w, m.proposer), friend = m.patron === undefined ? null : friends[m.patron], liked = man ? Math.trunc(tie(man, by?.household) / 2) + 12 : Math.trunc(Math.max(...friends.map(f => f.favour)) / 2);
  const score = PURPOSES[m.terms.purpose].need(w) * 2 + influence + liked + (w.constitution.service - 50) + (friend ? LETTER + Math.trunc(friend.favour / 3) : 0) - (m.budget * 2 > w.treasury ? 25 : 0) + roll(w, `plea-${m.id}`, w.day, 41);
  return score >= GRANT ? 'grant' : score >= PRICE ? 'price' : 'silence';
}
/** Whoever sits there today: the quaestor by name, or the year’s magistrates at Rome. */
const seat = (w, id) => isOffice(w, id) ? holdersOf(w, id)[0]?.holder ?? '' : `year-${Math.floor(w.day / YEAR)}`;
/**
 * Moves a petition past a Roman. Returns `yes`, `no` or `wait`. `m.plea` is what stands between the asking and the answer:
 * a price that has been named, or a promise that somebody in particular has made.
 */
export function plead(w, m, id, ctx) {
  const plea = m.plea, man = isOffice(w, id) ? personOf(w, seat(w, id)) : null;
  if (plea?.state === 'met') { m.plea = null; return 'yes'; }
  if (plea?.state === 'left') { m.plea = null; return 'no'; }
  if (plea?.state === 'named') return w.day - plea.day > 30 ? 'no' : 'wait';
  if (plea?.state === 'promised') {
    if (w.day < plea.until) return 'wait'; m.plea = null; if (plea.written || seat(w, id) === plea.by || roll(w, 'remembers', m.id, 100) < 30) return 'yes';
    // Another man sits there, and nobody has told him.
    delete m.request; delete m.sent; if (ofYours(w, m)) ctx.report('politics', 'Nobody knows of any promise', `${man ? `${man.name} has gone through his predecessor’s tablets` : 'There are other magistrates this year, and they have asked the clerks'}. ${PURPOSES[m.terms.purpose].name}: it is put to them as if for the first time.`, 'significant');
  }
  return 'hear';
}
export const ofYours = (w, m) => m.proposer === you(w) || m.asked === you(w);
/** He has named a price. If it is your petition it comes to you; the others settle such things among themselves. */
export function named(w, m, id, ctx) {
  const man = isOffice(w, id) ? personOf(w, seat(w, id)) : null, kind = KINDS[roll(w, `price-${m.id}`, w.day, KINDS.length)];
  if (ofYours(w, m) && inTown(w, you(w))) { if (ctx.open('roman-price', { motion: m.id, kind, man: man?.id ?? null })) m.plea = { state: 'named', kind, day: w.day, by: seat(w, id) }; return 'wait'; }
  return roll(w, `settled-${m.id}`, w.day, 100) < 60 ? 'yes' : 'no';
}
const motionOf = (w, c) => w.constitution.motions.find(m => m.id === c.data.motion) ?? null;
/** What you did about it. `state` is `met`, `left` or `promised`. */
export function answerPrice(w, c, state, { written = false } = {}) {
  const m = motionOf(w, c); if (!m?.plea) return;
  m.plea = state === 'promised' ? { state, until: w.day + 150 + roll(w, 'promise-day', m.id, 60), by: m.plea.by, written } : { ...m.plea, state }; m.day = w.day; if (state === 'met' && c.data.kind === 'friend') m.friend = true;
}

const PRICE_WORDS = Object.freeze({
  gift: { title: () => 'What he admired', text: (w, c) => `${he(w, c)} has said nothing about the petition. ${c.data.man ? 'At your table he asked twice where the silver cup came from, the one with the vine.' : 'Their clerk writes how much everybody at Rome admires the oil of the coast. He writes it twice.'}` },
  service: { title: () => 'Six boats', text: (w, c) => `${he(w, c)} would like to see it done. There is only this: a house at Rome is being furnished, and the furniture is lying on the quay, and it rains.` },
  delay: { title: () => 'After the vote', text: (w, c) => `${he(w, c)} is for it with all his heart. But not before the vote at Rome, when people look at every coin. Afterwards, certainly.` },
  friend: { title: () => 'A man who builds', text: (w, c) => `${he(w, c)} knows somebody who could do it. He is a freedman of the house, very experienced, and he happens to be in town.` },
});
const he = (w, c) => c.data.man ? who(w, c, 'man') : 'The magistrate';
const met = (w, c) => answerPrice(w, c, 'met'), left = (w, c) => answerPrice(w, c, 'left');
const PRICE_OPTIONS = Object.freeze({
  gift: [o('send', 'Send it to him · 60', 'It is unpacked before the messenger has gone.', { family: 60, effect: (w, c) => { met(w, c); w.constitution.gifts++; } }), o('half', 'Send something smaller · 20', 'He thanks you, and turns it over to look at the bottom.', { family: 20, effect: (w, c) => { if (roll(w, 'half', c.data.motion, 100) < 50) met(w, c); else left(w, c); } }), o('not', 'Say that it was your father’s', '“Of course,” he says. The petition is not mentioned again.', { fair: 1, effect: left })],
  service: [o('boats', 'Lend him your boatmen for a week · 30', 'They bring it all up the river, and a dog that nobody had mentioned.', { family: 30, leans: { freed: -4, labourers: -4 }, effect: met }), o('hire', 'Hire six boats for him · 55', 'The men are paid, and nobody has to thank anybody.', { family: 55, leans: { freed: 6, traders: 4 }, effect: met }), o('not', 'Say that the boats are carrying salt', 'So they are. The furniture lies there until the autumn.', { leans: { freed: 4 }, effect: left })],
  delay: [o('trust', 'Take his word for it', 'He gives you his hand on it. It is a warm, dry hand.', { effect: (w, c) => answerPrice(w, c, 'promised') }), o('written', 'Ask for a line to his successor · 25', 'The clerk writes it. The clerk wants something for it.', { family: 25, effect: (w, c) => answerPrice(w, c, 'promised', { written: true }) }), o('not', 'Say that it is wanted now', 'He is sorry. He is sorry for a long time, and then he has an appointment.', { effect: left })],
  friend: [o('take', 'Let the freedman have it', 'He has brought his drawings with him. They are of another town.', { leans: { traders: -8, smallholders: -2 }, effect: met }), o('watch', 'Take him, and have somebody look at his mortar · 25', 'He says that he has nothing against it, and looks as if he had.', { family: 25, leans: { traders: -4 }, effect: (w, c) => { met(w, c); const m = motionOf(w, c); if (m) m.friend = false; } }), o('not', 'Say that bids are taken in the open', 'The bidders of the town hear of it, and greet you for a week.', { fair: 1, leans: { traders: 10 }, effect: left })],
});
export const PETITION_MATTERS = {
  'roman-price': { affair: 'house', afterwards: true, opens: () => false, days: 14, place: 'Your desk', source: 'Invented. That Romans in office took presents from those they governed was complained of in the senate in 171, from the provinces (Livy 43.2).', title: (w, c) => PRICE_WORDS[c.data.kind].title(w, c), text: (w, c) => { const m = motionOf(w, c); return `${PRICE_WORDS[c.data.kind].text(w, c)}${m ? ` It is about this: ${PURPOSES[m.terms.purpose].name.toLowerCase()}.` : ''}`; }, fallback: 'He hears nothing from you, and you hear nothing from him.', close: (w, c) => { if (!c.outcome) left(w, c); }, options: (w, c) => PRICE_OPTIONS[c.data.kind] },
};

// ── A friend at Rome puts in a word ──
const COOL = 90, SPENT = 10;
export const PATRON_ORDER = Object.freeze({
  /** Only where a Roman decides, and only if the friend thinks well enough of you. */
  issue(w, c, no, putIssue) {
    const p = PURPOSES[c.purpose], f = w.settlement.realm.rome.friends[c.friend], { decide } = affairs(w)[p.affair];
    if (!decide.some(id => outside(w, id))) return no('NO_OFFICE', 'This is not settled at Rome. A friend there can do nothing for it.');
    if (!affairs(w)[p.affair].propose.length) return no('NO_OFFICE', 'Nobody in this town may ask for this.');
    if (!inTown(w, you(w))) return no('NOT_PRESENT', 'You are away from the town.');
    if (w.constitution.asked?.[`friend-${c.friend}`] > w.day - COOL) return no('BLOCKED', `${f.name} had a letter from you not long ago.`);
    return f.favour < 20 ? no('FAVOUR', `${f.name} would not know what to say about you. He must think better of you first.`) : putIssue();
  },
  /** He takes it straight to whoever decides. Those who should have been asked first notice it. */
  run(w, c, ctx, put) {
    const f = w.settlement.realm.rome.friends[c.friend]; (w.constitution.asked ??= {})[`friend-${c.friend}`] = w.day; f.favour = fit(f.favour - SPENT, 0, 100);
    const m = put({ patron: c.friend }); if (rights(w, you(w), PURPOSES[c.purpose].affair).propose && pleads(w, PURPOSES[c.purpose].affair)) because(w, 'you went to Rome over the heads of the others', () => { for (const p of councillors(w)) if (p.id !== you(w)) changeTie(p, HOUSE, -3); });
    return m;
  },
});

// ── What the leading men bring by themselves ──
/** Once a month they look at what the town needs. Whoever cares most for it brings it, and he may ask for your word. */
export function tableMonth(w, ctx, put) {
  const g = w.constitution, open = Object.keys(PURPOSES).filter(id => pleads(w, PURPOSES[id].affair)); if (!open.length) return;
  for (const { id, need } of open.map(id => ({ id, need: PURPOSES[id].need(w) })).filter(x => x.need >= 6 && x.id !== 'running' && (x.id !== 'streets' || street(w).length) && w.day >= (g.tried[`table-${x.id}`] ?? -YEAR) + 200).sort((a, b) => b.need - a.need || a.id.localeCompare(b.id))) {
    const p = PURPOSES[id], who = councillors(w).filter(x => x.id !== you(w) && inTown(w, x.id)).sort((a, b) => (p.wanted[b.interest] ?? 0) - (p.wanted[a.interest] ?? 0) || b.standing - a.standing || a.id.localeCompare(b.id))[0];
    if (!who || w.treasury < p.budget) continue; if (put(who.id, id)) { g.tried[`table-${id}`] = w.day; return; }
  }
}
/** Whoever decides at last, in words, for the page and the reports. */
export const roman = (w, affair) => { const id = affairs(w)[affair].decide.find(x => outside(w, x)); return !id ? null : isOffice(w, id) ? `${nameOf(w, seat(w, id))}, ${titleIn(w, id)}` : 'the magistrates at Rome'; };
export const underRome = w => phaseOf(w).bodies.some(id => bodyDef(w, id).filledBy === 'notables');
