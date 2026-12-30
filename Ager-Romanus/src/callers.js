// Who is at the gate and on the quay today. Pedlars, carriers and captains come round with each market (every eight days): more of
// them where a road is open and a neighbour well disposed, foreigners where there is a harbour and the sea is at peace. Who they are
// follows from the seed and the state of the world; only a bargain struck with one of them, or an envoy received, is an order.
import { clamp, dice } from './kernel.js';
import { latinName, strangerFrom, tongueOf } from './onomastics.js';
import { bump } from './settlement-story.js';
import { functioning } from './built.js';
import { EMPORIA, SPECIALTIES, passage } from './realm.js';
import { changePublic, produceCommodity } from './logistics.js';
import { warm, stateOf } from './peers.js';
import { notYours, yearNow } from './polity/state.js';

export const DEAL_ORDER = 'caller.deal', AUDIENCE_ORDER = 'envoy.receive', MARKET_DAYS = 8, TRIES = 3;
const STAY = 5;
const term = w => Math.floor((w.day - 1) / MARKET_DAYS);
/** The language a man swears in, for his dress and his name. */
const SPEECH = { Massalia: 'greek', Rhodes: 'greek', Syracuse: 'greek', Tarentum: 'greek', Athens: 'greek', Delos: 'greek', Ephesus: 'greek', Alexandria: 'greek', Carthage: 'punic', Gades: 'punic', Tyre: 'punic', 'Head of the Adriatic': 'venetic' };
const NAMES = { italic: ['Vibius', 'Trebius', 'Novius', 'Statius', 'Salvius', 'Ovius', 'Pacius', 'Herius'], greek: ['Zenon', 'Philon', 'Apollonios', 'Nikias', 'Dromon', 'Herakleides', 'Sosos', 'Agathon'], punic: ['Hanno', 'Bostar', 'Himilco', 'Gisco', 'Mago', 'Abdeshmun', 'Baalyaton', 'Adherbal'], venetic: ['Voltiomnos', 'Kellos', 'Ostiakos', 'Fremaistos', 'Iantus', 'Egestos', 'Moldon', 'Enno'] };
/** What a dealer is called. Towns without a constitution keep the short lists they were released with. */
function calledBy(w, t, k, home, speech) {
  if (!w.constitution) return NAMES[speech][(dice(w, 'caller-name', t, 8) + k * 3) % 8];
  const draw = (key, n) => dice(w, `caller-${key}`, t * 8 + k, n); const tongue = tongueOf(home, yearNow(w)) ?? (speech === 'italic' ? null : speech);
  return tongue ? strangerFrom(home, tongue, draw) : latinName('', yearNow(w), draw);
}
/** How a neighbour’s dealer greets and dresses: as a Greek, a Carthaginian or a Venetian where his town is one, and else like the rest of Italy. */
const manner = (w, town) => { const tongue = w.constitution && tongueOf(town, yearNow(w)); return Object.hasOwn(NAMES, tongue ?? '') ? tongue : 'italic'; };
const TEMPERS = ['patient', 'quick', 'merry', 'close-fisted'];
let last = null;
/** Where a dealer is at home, inside a sentence: all are towns but one, “the head of the Adriatic”. */
export const whence = ({ home }) => home.replace(/^Head /, 'the head ');
/**
 * The dealers in town today: `{k, place: 'market'|'quay'|'gate', from, name, home, speech, temper, sells, good, quantity, ask, tries, done}`.
 * `ask` is what he names first, in coins for the whole; a man who `sells: false` offers that sum for the town's grain instead.
 */
export function callers(w) {
  if (!w.peers || !w.logistics?.market) return [];
  const key = `${w.day}/${w.journal.length}/${w.seed}`; if (last?.w === w && last.key === key) return last.list;
  const t = term(w), today = (w.day - 1) % MARKET_DAYS, prices = w.logistics.market.prices, list = [];
  const add = (from, home, speech, place, good, load, sells, dear) => {
    const k = list.length, id = t * 8 + k, start = dice(w, 'caller-day', id, MARKET_DAYS - STAY + 1); if (today < start || today >= start + STAY) { list.push(null); return; }
    const quantity = load + load / 5 * dice(w, 'caller-load', id, 5), each = good === 'grain' ? w.price / 100 : prices[good], ask = Math.max(12, Math.round(quantity * each * dear / 100));
    list.push({ k, from, name: calledBy(w, t, k, home, speech), home, speech, temper: TEMPERS[dice(w, 'caller-temper', id, 4)], place, sells, good, quantity, ask, leaves: t * MARKET_DAYS + start + STAY + 1 });
  };
  for (const [i, n] of w.neighbors.entries()) {
    const state = stateOf(w, i), way = w.routes.find(r => r.from === i && r.open && r.closedUntil <= w.day), route = w.settlement.realm.routes.includes(i);
    const comes = way && state !== 'siege' && state !== 'taken' && (route || dice(w, 'caller', t * 16 + i, 100) < 12 + Math.floor(n.trust / 3));
    if (!comes) { list.push(null); continue; }
    if (state === 'hungry') add(i, n.name, manner(w, n.name), 'gate', 'grain', 100, false, 128);
    else add(i, n.name, manner(w, n.name), way.type === 'road' ? 'market' : 'quay', SPECIALTIES[i], 20, true, 118);
  }
  if (w.map.tiles.some(p => ['harbor', 'landing', 'shipyard'].includes(p.building?.type) && functioning(p))) for (let s = 0; s < 2; s++) {
    const m = dice(w, 'caller-port', t * 4 + s, EMPORIA.length), e = EMPORIA[m];
    if (passage(w, w.neighbors.length + m, 'sea') === null || dice(w, 'caller-sail', t * 4 + s, 100) >= 55) { list.push(null); continue; }
    if (dice(w, 'caller-buys', t * 4 + s, 100) < 22) add(4 + m, e.name, SPEECH[e.name], 'quay', 'grain', 200, false, 112);
    else add(4 + m, e.name, SPEECH[e.name], 'quay', e.offers[dice(w, 'caller-good', t * 4 + s, e.offers.length)], 20, true, 122);
  }
  const met = new Map();
  for (const e of w.journal) if (e.command.type === DEAL_ORDER && e.day > t * MARKET_DAYS) { const m = met.get(e.command.caller) ?? { tries: 0, done: false }; m.tries++; m.done ||= e.command.closes; met.set(e.command.caller, m); }
  last = { w, key, list: list.filter(Boolean).map(c => ({ tries: 0, done: false, ...c, ...met.get(c.k) })) };
  return last.list;
}
/** The least a seller will take, or the most a buyer will give, in percent of what he first named. He gives a little with every round. */
export function limitOf(w, c) {
  const id = term(w) * 8 + c.k, kind = c.from < 4 ? Math.floor((w.neighbors[c.from].trust - 50) / 8) : 0, soft = dice(w, 'caller-limit', id, 18) + kind + c.tries * 3 - (c.temper === 'close-fisted' ? 6 : 0);
  return c.sells ? clamp(92 - soft, 62, 96) : clamp(106 + soft, 104, 134);
}
/** What he does with an offer: `deal`, `no` (he will hear another), or `leaves` (he is offended, or tired of it). */
export function answerTo(w, c, offer) {
  const limit = limitOf(w, c), short = c.sells ? limit - offer : offer - limit;
  return short <= 0 ? 'deal' : short > (c.temper === 'quick' ? 14 : 24) || c.tries + 1 >= TRIES ? 'leaves' : 'no';
}
const costOf = (c, offer) => Math.ceil(c.ask * offer / 100);
export const deal = Object.freeze({
  syntax: c => Object.keys(c).length === 4 && Number.isInteger(c.caller) && c.caller >= 0 && c.caller < 16 && Number.isInteger(c.offer) && c.offer >= 40 && c.offer <= 160 && typeof c.closes === 'boolean',
  issue(w, c) {
    const who = callers(w).find(x => x.k === c.caller);
    if (!who || who.done) return 'He has packed up and gone.';
    if (!w.authority.spend || !w.authority.trade) return notYours(w, 'market') ?? 'Only a magistrate in office buys and sells for the town.';
    if (c.closes !== (answerTo(w, who, c.offer) !== 'no')) return 'He has not answered that yet.';
    if (who.sells && w.treasury < costOf(who, c.offer)) return `The treasury cannot find ${costOf(who, c.offer)} coins.`;
    return who.sells || w.grain >= who.quantity ? '' : `The public store has not ${who.quantity} grain to sell.`;
  },
  run(w, c, ctx) {
    const who = callers(w).find(x => x.k === c.caller); if (answerTo(w, who, c.offer) !== 'deal') return;
    const price = costOf(who, c.offer);
    if (who.sells) { w.treasury -= price; changePublic(w, who.good, who.quantity); produceCommodity(w, who.good, who.quantity); }
    else { w.grain -= who.quantity; w.stats.grainLedger.aid += who.quantity; if (who.from < 4) w.neighbors[who.from].grain += who.quantity; else w.stats.grainExported += who.quantity; w.treasury += price; }
    if (who.from < 4) warm(w, who.from, 1);
    ctx.report('economy', `A bargain with ${who.name} of ${who.home}`, who.sells ? `${who.quantity} ${who.good} for ${price} coins, where he first asked ${who.ask}. You struck hands on it.` : `${who.quantity} grain sold for ${price} coins, where he first offered ${who.ask}.`);
  }
});

// ── Envoys received in person ──
export const MANNERS = Object.freeze([
  { name: 'Dine with them', text: 'A place at your own table and a bed: 40 coins, trust +6.', coins: 40, trust: 6 },
  { name: 'Hear them before the people', text: 'In the open forum: trust +2, common households +1.', trust: 2, support: [1, 0, 0] },
  { name: 'Keep them waiting', text: 'Let them stand in the sun: trust −6, landed council +1, and they will think twice of you.', trust: -6, support: [0, 1, 0], fear: 8 }
]);
/** The neighbour whose men brought a petition, by position: null where it did not come from a neighbour. */
export function envoyOf(w, d) {
  if (d.kind === w.peers?.matter?.kind) return w.peers.matter.i;
  const e = w.settlement?.realm?.event; return e?.kind === d.kind ? e.neighbor : null;
}
export const received = (w, d) => w.journal.some(e => e.command.type === AUDIENCE_ORDER && e.command.id === d.id);
export const audience = Object.freeze({
  syntax: c => Object.keys(c).length === 3 && typeof c.id === 'string' && c.id.length <= 40 && Number.isInteger(c.manner) && c.manner >= 0 && c.manner < MANNERS.length,
  issue(w, c) {
    const d = w.decisions.find(d => d.id === c.id), m = MANNERS[c.manner];
    if (!d || envoyOf(w, d) === null) return 'No envoys are waiting.';
    if (received(w, d)) return 'You have received them already.';
    return m.coins && (!w.authority.spend || w.treasury < m.coins) ? `This needs ${m.coins} coins.` : '';
  },
  run(w, c, ctx) {
    const i = envoyOf(w, w.decisions.find(d => d.id === c.id)), m = MANNERS[c.manner], r = w.settlement.world.relations[i];
    if (m.coins) w.treasury -= m.coins;
    warm(w, i, m.trust); if (m.support) bump(w, m.support); if (m.fear && r) r.fear = clamp(r.fear + m.fear, 0, 100);
    ctx.report('politics', `The men of ${w.neighbors[i].name} are received`, m.text);
  }
});
