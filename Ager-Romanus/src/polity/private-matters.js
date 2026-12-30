// What people bring you who want nothing from the town: a quarrel between two households, a share in somebody’s bargain, a sale that
// came out a sack short. Each stands at your door like any other caller, in the season in which such a thing comes up, and each
// opens a scene of its own (hearing.js, seal.js, inquest.js). Whoever is sent away, or waits in vain, goes to somebody else.
import { roll } from '../kernel.js';
import { isLesson } from '../lesson-seeds.js';
import { openingDay } from '../towns.js';
import { changeTie } from './people.js';
import { doy, o } from './kit.js';
import { HOUSE, inTown, personOf, you } from './state.js';
import { beginHearing, summons, untoldStories } from './hearing.js';
import { nextSale, saleOf } from './inquest.js';
import { broughtLot, declineLot, lotOf, sealSource } from './seal.js';
import { note, stale, toldOf, words } from './tales.js';

/** Days of the year from the first of March on, from one to another. */
const between = (...spans) => w => { const d = doy(w); return spans.some(([from, to]) => d >= from && d < to); };
/** When a quarrel of each kind is likely to break out. The first of a campaign belongs to its opening and comes at any time. */
const SEASONS = Object.freeze({
  boundary: between([0, 255]), measure: between([95, 330]), cart: between([20, 260]), wine: between([25, 80], [215, 360]), flock: between([0, 45], [215, 360]), tiles: between([35, 245]),
  // Interest fell due on the first of the month (Horace, Satires 1.3.87).
  surety: w => doy(w) % 30 < 8, water: between([85, 215]), cargo: between([15, 85], [165, 265]), tithe: between([100, 230]), offering: between([0, 290]),
  cloaks: w => !!w.living.war || w.activeLevy > 0 || between([200, 330])(w),
  rain: between([0, 60], [195, 360]), oxen: between([60, 260]), lantern: between([165, 360]), trunk: between([15, 265]), snakes: between([30, 215]),
  // A schoolmaster had his money on the Ides (Horace, Satires 1.6.75).
  letters: between(...Array.from({ length: 12 }, (_, i) => [i * 30 + 12, i * 30 + 20]))
});
/** When there is most of each ware to be had, or most need of it. */
const WARES = Object.freeze({
  fish: between([40, 250]), salt: between([85, 215]), oil: between([0, 60], [250, 360]), wine: between([25, 80], [205, 360]), grain: between([100, 270]), timber: between([0, 25], [200, 360]), wool: between([25, 120]), cloth: between([175, 345]),
  honey: between([85, 145], [195, 250]), tools: between([0, 120], [170, 235], [310, 360]), amphorae: between([130, 260]), tiles: between([55, 215])
});
/** When each of the four sales is likely: the first at any time, bread paid for in advance before the harvest, the carters after it, a wedding when people marry: not in May, nor before the middle of June (Ovid, Fasti 5.487, 6.223). */
const SALES = Object.freeze([() => true, between([0, 100], [230, 360]), between([100, 260]), between([15, 60], [105, 340])]);

const named = (w, id) => personOf(w, id)?.name ?? 'Your neighbour';
const away = (c, n) => w => { for (const id of [c.data.man, c.data.other]) changeTie(personOf(w, id), HOUSE, n); };
const quarrel = (w, c) => summons(w, c.data.story, c.data);
/** `personal`: they want you and nobody who acts for you. `scene`: what opens when you have not sent them away. */
const brought = more => Object.freeze({ affair: 'house', once: true, personal: true, days: 9, opens: () => false, ...more }), door = more => brought({ place: 'Your door', home: true, ...more });
export const PRIVATE_MATTERS = Object.freeze({
  // The two of them wait where the thing can be seen: by the track, at the stall, on the steps of the sanctuary.
  'two-stories': brought({
    scene: 'private-hearing', place: (w, c) => quarrel(w, c).place, where: (w, c) => quarrel(w, c).venue, source: (w, c) => quarrel(w, c).source, title: (w, c) => quarrel(w, c).title, text: (w, c) => quarrel(w, c).text, fallback: 'They find somebody who has time for them.',
    options: (w, c) => [...quarrel(w, c).ways.map(({ id, label, hint }) => o(id, label, hint, { effect: (v, k, ctx) => beginHearing(v, k.data.story, k.data, id, ctx) })), o('away', 'Send them to somebody else', 'Both will remember it.', { effect: away(c, -3) })]
  }),
  'sealed-lot': door({
    scene: 'under-seal', source: sealSource, title: (w, c) => lotOf(w, c.data.lot).title, text: (w, c) => `${named(w, c.data.man)} is at your door before the stalls open. ${lotOf(w, c.data.lot).story}`, fallback: (w, c) => `${words(w, c.data.man).He} finds another partner.`,
    options: () => [o('look', 'Go and see the goods', 'Looking costs nothing. The offer ends with the market.', { light: true }), o('no', 'Not this time', 'You keep your money, and hear what became of it.', { light: true, effect: (w, c, ctx) => declineLot(w, c.data.lot, ctx) })]
  }),
  'missing-sack': door({
    scene: 'inquest', source: 'Invented. Whoever sold by a false measure could be sued for the rest.', title: () => 'The short measure', text: (w, c) => `${saleOf(w, c.data.file)} ${named(w, c.data.man)} sold eight sacks to ${named(w, c.data.other).replace(/^Y/, 'y')}, and seven have been counted. Each says that it is the other’s affair.`, fallback: 'They go to law over one sack of wheat.',
    options: (w, c) => [o('look', 'Find out where the sack went', 'You can ask the measure, the tablet, the porter and the bin.', { light: true }), o('away', 'Leave it to the two of them', 'Both will remember it.', { effect: away(c, -3) })]
  })
});
const SENT_AWAY = ['away', 'no'], fresh = (w, kind, about) => !stale(w, `${kind}/${about}`);
/** The scene that this order, an answer you have just given, leads on to; null for every other. */
export function sceneAfter(w, order) {
  const c = order.type === 'polity.case' && order.way === 'decide' && !SENT_AWAY.includes(order.option) ? w.desk.cases.find(c => c.id === order.case) : null;
  return c?.outcome && c.outcome.option === order.option && c.outcome.day === w.day ? PRIVATE_MATTERS[c.kind]?.scene ?? null : null;
}
/** The orders with which one goes into a bargain or a sale by oneself, and how to know it among the matters at the door. */
const ALONE = Object.freeze({ 'polity.seal': (d, order) => d.lot === order.id, 'polity.inquest': (d, order) => d.file === order.file });
/** Whoever has gone there by himself has answered those who still stand at the door about it. */
export function goneAlone(w, order) {
  const same = ALONE[order.type], c = same && w.desk.cases.find(c => c.state !== 'settled' && PRIVATE_MATTERS[c.kind] && same(c.data, order));
  if (c) Object.assign(c, { state: 'settled', outcome: { decidedBy: you(w), option: 'look', day: w.day } });
}
/** Whether a matter only led on to a scene, which leaves its own trace. */
export const ledOn = c => !!PRIVATE_MATTERS[c.kind] && !SENT_AWAY.includes(c.outcome?.option);

/**
 * What of each kind could come today: `about`, the dispute, ware or sale that nobody comes about twice within two years, and what the
 * matter has to know of it. The first dispute and the first bargain of a campaign belong to its opening.
 */
const FIND = Object.freeze({
  'two-stories'(w) {
    const list = untoldStories(w).filter(k => fresh(w, 'two-stories', k)), ripe = toldOf(w, 'two-stories') || w.constitution.hearings ? list.filter(k => SEASONS[k](w)) : list.slice(0, 1); if (!ripe.length) return null;
    const story = ripe[roll(w, 'which-story', w.day, ripe.length)], { parties: [a, b] } = summons(w, story); return { about: story, data: { story, man: a.id, other: b.id } };
  },
  'sealed-lot'(w) { const lot = broughtLot(w); return lot && (!lot.id || WARES[lot.good](w)) && fresh(w, 'sealed-lot', lot.good) ? { about: lot.good, data: { lot: lot.id, man: lot.man }, due: lot.due } : null; },
  'missing-sack'(w) { const sale = nextSale(w); return sale?.seller && sale.buyer && SALES[sale.file](w) && fresh(w, 'missing-sack', sale.file) ? { about: sale.file, data: { file: sale.file, man: sale.seller, other: sale.buyer } } : null; }
});
/** For how many days one of a kind is not followed by another. The market has a bargain in every week, for whoever goes there. */
const APART = Object.freeze({ 'two-stories': 0, 'sealed-lot': 75, 'missing-sack': 120 }), KINDS = Object.keys(FIND);
/** The quiet before one of them: from the start of a campaign, between the first few, and later on, each with what may be added to it. */
const WAITS = Object.freeze([[2, 3], [7, 9], [12, 14], [26, 34]]), WINTER = between([265, 350]), IN_WINTER = 14;
/** Towns in which the journal of an earlier release is played on, which knew nothing of these callers: its orders name the matters by number. */
const older = new WeakSet();
/** Plays on in a town without them, as long as `run` lasts. */
export function withoutCallers(w, run) { older.add(w); try { return run(); } finally { older.delete(w); } }
/**
 * Lets one of them come when the house has been quiet for a while; `busy` is how much waits for you already. Never two at once, and
 * never one kind twice running while there is another. `open(kind, data)` puts it on the desk.
 */
export function privateDay(w, busy, open) {
  if (busy > 1 || w.day - w.constitution.lastCall < 2 || older.has(w) || isLesson(w) || w.fate.over || w.fate.town || w.fate.house || !inTown(w, you(w))) return;
  if (w.desk.cases.some(c => c.state !== 'settled' && PRIVATE_MATTERS[c.kind])) return;
  const told = KINDS.map(kind => ({ kind, day: toldOf(w, kind)?.day ?? -1, n: toldOf(w, kind)?.n ?? 0 })), last = told.reduce((a, b) => b.day > a.day ? b : a), n = told.reduce((sum, t) => sum + t.n, 0);
  const [least, more] = WAITS[Math.min(n, WAITS.length - 1)], from = Math.max(openingDay(w), last.day); if (w.day - from < least + roll(w, 'private-quiet', from, more) + (n >= WAITS.length && WINTER(w) ? IN_WINTER : 0)) return;
  const ready = told.flatMap(({ kind, day }) => { const found = day >= 0 && w.day - day < APART[kind] ? null : FIND[kind](w); return found ? [{ kind, ...found }] : []; }); if (!ready.length) return;
  const other = ready.filter(r => r.kind !== last.kind || last.day < 0), list = other.length ? other : ready, own = list.find(r => r.kind === 'sealed-lot' && !r.data.lot) ?? list.find(r => r.kind === 'two-stories' && !toldOf(w, 'two-stories'));
  const { kind, about, data, due } = own ?? list[roll(w, 'private-kind', w.day, list.length)]; note(w, `${kind}/${about}`);
  const c = open(kind, data); if (due) c.due = due;
}
