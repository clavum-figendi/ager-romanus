// Supply for an army overseas, by contract. A magistrate at Rome wants so much grain, or so many cloaks, on a beach in
// Spain by a certain day. Whoever takes it finds the goods and the hull, and is paid half now and half when a receipt
// comes back. In 215 three companies of nineteen men took such contracts on credit and had the state bear the risk of the
// sea (Livy 23.48–49); in 218 nothing is said of terms, so here the sea is the contractor’s own affair, which is inferred
// from what they asked for later. The figures, and what lies in the sacks, are invented.
import { roll } from '../kernel.js';
import { daysPlayed } from '../towns.js';
import { dayText } from '../civil-calendar.js';
import { YEAR, fit, inTown, personOf, phaseOf, recordOf, you } from './state.js';
import { because } from './reasons.js';
import { o, seldom } from './kit.js';
import { toldOf } from './tales.js';

const GOODS = Object.freeze({
  grain: { name: 'grain for the army', title: 'Wheat for Spain', ask: 'Six hundred measures of wheat, dry and of this year, on the beach at Emporiae.', cost: w => Math.ceil(600 * Math.min(180, w.price) / 100) },
  cloaks: { name: 'cloaks for the army', title: 'Cloaks for Spain', ask: 'Two hundred cloaks and as many tunics, of whole cloth, on the beach at Emporiae.', cost: () => 420 },
});
const HALVES = 2, SAIL = 26;
/** Towns whose people live from such contracts: the record says so of the man you are. */
export const supplier = w => recordOf(w).id === 'ostia-218';
const open = w => w.constitution.supply;
const winter = w => { const d = w.day % YEAR; return d >= 250 || d < 10; };
const share = (s, coins) => Math.ceil(coins * s.part / 3);
function pay(w, s, coins, ctx) { s.spent += coins; ctx.pay(w, coins); }
const me = w => personOf(w, you(w)), name = (w, n) => { me(w).standing = fit(me(w).standing + n, 0, 100); };
/** Takes the contract at so much in the hundred of what the goods cost today; `part` of three are yours, the rest is your partners’. */
const take = (pct, part, odds = 100) => (w, c, ctx) => {
  const g = GOODS[c.data.good], cost = g.cost(w); if (roll(w, 'supply-let', w.day, 100) >= odds) { ctx.report('economy', `Somebody else has it: ${g.name}`, 'A man from Puteoli has asked for less. He is already looking for ships.', 'significant'); c.data.lost = true; return; }
  const price = Math.ceil(cost * pct / 100), s = w.constitution.supply = { good: c.data.good, cost, price, part, spent: 0, paid: 0, due: w.day + 75, goods: null, ship: null, sails: null, state: 'taken' };
  s.paid = Math.floor(share(s, price) / HALVES); ctx.pay(w, -s.paid); ctx.report('economy', `You have the contract: ${g.name}`, `${price} coins, by ${dayText(w, s.due)}. ${part < 3 ? 'You have a third of it, and two partners the rest. ' : ''}${s.paid} are paid to you at once.`, 'significant'); ctx.open('supply-goods', {});
};
const LOAD = Object.freeze({ good: 100, mixed: 74, own: 60 });
/** What goes into the sacks. Refused goods come back at your cost. */
const load = goods => (w, c, ctx) => { const s = open(w); if (!s || s.state !== 'taken') return; s.goods = goods; const coins = share(s, Math.ceil(s.cost * LOAD[goods] / 100)); s.spent += coins; if (goods === 'own') for (const e of w.society.tenures.filter(t => t.owner === ctx.purse(w).id).map(t => w.estates.find(x => x.id === t.estate))) if (e) e.grain = Math.max(0, e.grain - 60); if (!c.data.free) ctx.open('supply-ship', {}); };
const HULL = Object.freeze({ sound: { cost: 22, risk: 5, wait: 0 }, old: { cost: 8, risk: 24, wait: 0 }, convoy: { cost: 13, risk: 3, wait: 30 } });
const send = ship => (w, c, ctx) => { const s = open(w); if (!s || s.state !== 'taken') return; s.ship = ship; s.spent += share(s, Math.ceil(s.cost * HULL[ship].cost / 100)); s.sails = w.day + HULL[ship].wait + SAIL; s.state = 'sent'; };
const cost = (w, pct) => { const s = open(w); return s ? share(s, Math.ceil(s.cost * pct / 100)) : 0; };
/** The day on which the first contract is read out. */
const FIRST = 8;
const SOURCE = 'Livy 23.48–49 has the companies that supplied the army in Spain on credit in 215. Contracts of 218, their terms and their goods are invented.';
export const SUPPLY_MATTERS = {
  supply: { affair: 'house', afterwards: true, opens: w => supplier(w) && !open(w) && (daysPlayed(w) === FIRST && !toldOf(w, 'supply') || seldom('supply', 2, 170, v => !!v.living.war && !winter(v))(w)), yearly: true, days: 9, place: 'The quay', source: SOURCE, data: w => ({ good: roll(w, 'supply-good', w.day, 2) || daysPlayed(w) === FIRST ? 'grain' : 'cloaks' }), title: (w, c) => GOODS[c.data.good].title,
    text: (w, c) => `${GOODS[c.data.good].ask} A clerk from the praetor has read it out on the quay, and is now being bought wine. It would cost about ${GOODS[c.data.good].cost(w)} coins to find it all.`, fallback: 'Two men from Puteoli take it between them.', options: (w, c) => [
      o('price', `Take it for what he offers · ${Math.ceil(GOODS[c.data.good].cost(w) * 150 / 100)} coins to come in`, 'He writes it down at once, a little too fast.', { leans: { labourers: -4, traders: -2 }, effect: take(150, 3) }), o('more', 'Ask for a fifth more', 'He lets you wait until he has finished the jug.', { leans: { labourers: -4 }, effect: take(180, 3, 50) }), o('partners', 'Take it with two partners, a third each', 'You shake hands on it all three, crosswise, which is not easy.', { leans: { traders: 8, labourers: -4 }, effect: take(150, 1) }), o('not', 'Let others feed the army', 'He nods, and looks past you to the next man.', { leans: { labourers: 3 } })] },
  'supply-goods': { affair: 'house', afterwards: true, opens: () => false, days: 7, place: 'Your warehouse', source: SOURCE, title: () => 'What goes into the sacks', text: w => `${open(w)?.good === 'cloaks' ? 'The weavers have shown you two kinds. One of them can be seen through against the light.' : 'The dealer has two heaps. One of them smells of last winter.'} Nobody in Spain will know whose sack it was. It says so on the sack, though.`, fallback: 'Your foreman buys from the nearer heap.', close: (w, c, ctx) => { if (!c.outcome) { pay(w, open(w), cost(w, LOAD.mixed), ctx); open(w).spent -= cost(w, LOAD.mixed); load('mixed')(w, c, ctx); } },
    facts: () => [{ claim: 'The dealer says that the army has never complained.', from: null }, { claim: 'In the second heap your hand comes out grey, and something moves.', seen: true }], options: w => [
      o('good', 'Only the good', 'He has it carried past you sack by sack, so that you see it.', { family: cost(w, LOAD.good), fair: 1, effect: load('good') }), o('mixed', 'Good on top, the other below', 'He does it very well. He has done it before.', { family: cost(w, LOAD.mixed), effect: load('mixed') }), ...(open(w)?.good === 'grain' ? [o('own', 'Fill up with grain from your own farm', 'Your bailiff counts the sacks out of the gate, and has gone quiet.', { family: cost(w, LOAD.own), effect: load('own') })] : [])] },
  'supply-ship': { affair: 'house', afterwards: true, opens: () => false, days: 7, place: 'The quay', source: SOURCE, title: () => 'Three hulls', text: w => `One is new and knows her price. One is old, and lies a little deeper every morning. And the fleet sails in a month: whoever sails with it is in company.${winter(w) ? ' Nobody else is at sea at this time of the year.' : ''}`, fallback: 'The old one is loaded, because she lies nearest.', close: (w, c, ctx) => { if (!c.outcome) { ctx.pay(w, cost(w, HULL.old.cost)); send('old')(w, c, ctx); } }, options: w => [
      o('sound', 'The new one', 'She goes out with the land breeze, and does not look back.', { family: cost(w, HULL.sound.cost), effect: send('sound') }), o('old', 'The old one', 'The captain crosses his fingers behind his back. You are standing behind him.', { family: cost(w, HULL.old.cost), effect: send('old') }), o('convoy', 'Wait for the fleet', 'A clerk puts your sacks on a list between oars and vinegar.', { family: cost(w, HULL.convoy.cost), effect: send('convoy') })] },
};
/** The receipt comes back, or it does not. */
export function supplyDay(w, ctx) {
  const s = open(w); if (!s) return; const g = GOODS[s.good];
  if (s.state === 'taken' && w.day > s.due + 20 && inTown(w, you(w))) { const back = s.paid; w.constitution.supply = null; ctx.pay(w, back); name(w, -5); ctx.report('economy', `Nothing was sent: ${g.name}`, `The praetor’s clerk is back. He wants ${back} coins returned, and does not want any wine.`, 'urgent'); return; }
  if (s.state !== 'sent' || w.day < s.sails) return; w.constitution.supply = null;
  const lost = roll(w, 'supply-sea', w.day, 100) < HULL[s.ship].risk + (winter(w) ? 22 : 0), spoiled = s.goods === 'mixed' && roll(w, 'supply-seen', w.day, 100) < 45, late = w.day > s.due, rest = share(s, s.price) - s.paid;
  because(w, `the ${g.name} that you had contracted for`, () => {
    if (lost) { name(w, -1); ctx.report('economy', `She has not arrived: ${g.name}`, `A plank with half a name on it has been washed up at Pisae. The second half of the money will not be paid. ${s.spent} coins went out, and ${s.paid} came in.`, 'urgent'); return; }
    if (spoiled) { name(w, -4); ctx.report('economy', `Refused on the beach: ${g.name}`, 'A centurion has put his arm into a sack up to the shoulder. He has written down what he found there, with your name, and the letter has been read out at Rome.', 'urgent'); return; }
    const paid = Math.floor(rest * (late ? 85 : 100) / 100); ctx.pay(w, -paid); name(w, s.goods === 'good' ? 3 : 1); ctx.report('economy', `The receipt is here: ${g.name}`, `${late ? 'It came late, and a part has been kept back. ' : ''}${paid} coins are paid out to you. ${s.spent} went out in all, and ${s.paid + paid} came in.${s.goods === 'good' ? ' Somebody has written underneath: “Dry.”' : ''}`, 'significant');
  });
}
export function validateSupply(w, must, record, int) {
  const s = open(w); if (s === null) return; record(s, 'good cost price part spent paid due goods ship sails state');
  must(Object.hasOwn(GOODS, s.good) && int(s.cost, 0, 1e5) && int(s.price, 0, 1e5) && [1, 3].includes(s.part) && int(s.spent, 0, 1e6) && int(s.paid, 0, 1e5) && (s.goods === null || Object.hasOwn(LOAD, s.goods)) && (s.ship === null || Object.hasOwn(HULL, s.ship)) && ['taken', 'sent'].includes(s.state) && phaseOf(w).bodies.length > 0, 'supply contract');
}
