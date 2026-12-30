// Your own land as one book: what the fields, the vines, the olives and the flock bring, whether it is sold at once or
// worked up and kept, what is pledged on it, and the shops your freed people run with your money. The bargains are those of
// Cato's manual: olives sold on the tree (146), grapes on the vine (147), wine in the jar (148), winter pasture let for a
// season (149), the yield of a flock (150), and the working of oil (64-67). Quantities and prices are game values.
import { tally } from '../number-words.js';
import { roll } from '../kernel.js';
import { HOUSE, YEAR, fit, nameOf, personOf, placeIn, yearNow, you } from './state.js';
import { changeTie, feeling, owe, tie } from './people.js';
import { SHOPS, chance, openShop, rentFor, shopAt } from './shops.js';
import { TRADERS } from '../private-trade.js';
import { getBuildings } from '../content.js';

/** Days of the farmer's year, counted from 1 March: shearing, the sale of last year's wine and oil, the vintage, the pasture let, the olives, the dear months. */
export const DATES = Object.freeze({ shear: 50, cellar: 64, vintage: 212, pasture: 184, olives: 276, dear: 320 });
/** The years a planted field takes to bear: vines three, olives seven. */
export const BEARS = Object.freeze({ vines: 3, olives: 7 });
/** What is done with each crop. The first is what a steward does unasked. */
export const USES = Object.freeze({
  grain: { name: 'The grain', field: 'grain', list: { sell: ['Sell it from the threshing floor', 'At once, when everybody sells.'], hold: ['Keep it until the dear months', 'Sold at midwinter. Weevils take a little, and people notice a full barn in a hungry winter.'], share: ['Give it to those who depend on you', 'No money. Tenants and labourers remember it.'] } },
  vines: { name: 'The grapes', field: 'vines', list: { sell: ['Sell them on the vine', 'A sure sum; the buyer takes the risk of the weather (Cato 147).'], press: ['Tread and press them yourself', 'Needs a press. Wine is dearer, and sometimes turns.'] } },
  olives: { name: 'The olives', field: 'olives', list: { sell: ['Sell them on the tree', 'The buyer brings his own gatherers (Cato 146).'], press: ['Press the oil yourself', 'Needs a press. A tree bears heavily every second winter.'] } },
  flock: { name: 'Winter pasture and flock', field: 'flock', list: { let: ['Let the winter pasture', 'From autumn to spring, to a man with sheep (Cato 149).'], keep: ['Keep your own ewes', 'Wool in spring, cheese through the spring, and dung for the fields.'] } },
});
export const PRESS = 90, EWES = 20, FLOCK = 80, SHOP = 100, LOANS = Object.freeze([150, 300]);
/** Simple interest for a year, in the hundred. A twelfth of the capital was the old legal ceiling (Tacitus, Annals 6.16; its meaning is disputed). */
const INTEREST = 12;
export const TRADES = Object.freeze({ bakery: 'a bakery', cloth: 'a cloth shop', metal: 'a metalworker’s shop', wine: 'a wine shop' });
/** Before the war with Perseus nobody at Rome baked for a living; there were mills (Pliny 18.107). */
const FIRST_BAKERS = 171;
export const tradeName = (w, trade) => trade === 'bakery' && yearNow(w) > FIRST_BAKERS ? 'a flour mill' : TRADES[trade];
/** What one of your people keeps: a shop on a plot of its own, or the front room of a house. */
export const shopName = (w, s) => s.tile === null ? tradeName(w, s.trade) : SHOPS[s.trade].a;
/** An order for a shop on a plot of its own names the trade behind this word. */
export const PLOT = 'plot:';
export const newEstate = () => ({ uses: { grain: 'sell', vines: 'sell', olives: 'sell', flock: 'let' }, store: { grain: 0, wine: 0, oil: 0 }, press: false, ewes: 0, loans: [], shops: [], book: [] });

const book = (w, text, coins) => { const b = w.constitution.estate.book; b.push({ day: w.day, text, coins }); if (b.length > 14) b.shift(); };
const own = (w, tree) => w.country.flatMap(d => d.fields).filter(f => f.tenure === 'yours' && (tree ? f.planted !== null && f.plan === tree && w.day - f.planted >= BEARS[tree] * YEAR : f.planted === null));
const crop = (list, at) => list.reduce((n, f) => n + Math.floor((f.last?.yield ?? Math.min(100, f.soil)) * at / 100), 0);
const receive = (w, ctx, coins, title, text, kind = 'agriculture') => { if (coins) ctx.pay(w, -coins); book(w, title, coins); ctx.report(kind, title, text); };
const dependants = (w, n) => { for (const p of w.people) if (p.household !== HOUSE && ['tenants', 'labourers', 'smallholders'].includes(p.interest)) changeTie(p, HOUSE, n); };

/** Your own corn, on the day it is reaped. */
export function garner(w, measures, ctx) {
  const e = w.constitution.estate, use = e.uses.grain;
  if (use === 'hold') { e.store.grain += measures; receive(w, ctx, 0, 'Your grain goes into the barn', `${measures} measures, under your own seal, until the winter.`); return; }
  if (use === 'share') { dependants(w, 6); w.cohorts[0].inventory += measures; receive(w, ctx, 0, 'Your grain is given away', `${measures} measures go to tenants and labourers. They say your name when they eat it, and at the vote.`); return; }
  const coins = Math.floor(measures * w.price * 9 / 1000); receive(w, ctx, coins, 'Your grain is sold', `${measures} measures from your own fields, for ${tally(coins, 'coins')}. Everybody sells in the same week.`);
}
/** Whether the wine turned: one year in six, and rarer when somebody who knows farming looks after it. */
const sour = w => roll(w, 'wine-sour', w.day, 100) < 17 - Math.floor(Math.max(0, ...w.people.filter(p => p.household === HOUSE).map(p => p.skills.farming)) / 10);
export function estateDay(w, ctx) {
  const e = w.constitution.estate, day = w.day % YEAR;
  if (day === DATES.shear && e.ewes) { const coins = Math.floor(e.ewes * 5 / 4), more = Math.min(6, Math.floor(e.ewes / 5)); e.ewes = Math.min(60, e.ewes + more); receive(w, ctx, coins, 'Shearing', `${tally(coins, 'coins')} for wool and spring cheese. ${more} ewe lambs are kept.`); for (const f of own(w)) f.soil = fit(f.soil + 2, 45, 130); }
  if (day === DATES.cellar && e.store.wine + e.store.oil) { const { wine, oil } = e.store, coins = wine * 3 + oil * 4; e.store.wine = e.store.oil = 0; receive(w, ctx, coins, 'The cellar is sold', `${[wine && `${tally(wine, 'jars')} of wine`, oil && `${tally(oil, 'jars')} of oil`].filter(Boolean).join(' and ')}, for ${tally(coins, 'coins')}.`); }
  if (day === DATES.pasture && e.uses.flock === 'let') receive(w, ctx, 14, 'Winter pasture let', '14 coins until the spring. The dung stays where it falls.');
  if (day === DATES.vintage) { const list = own(w, 'vines'); if (list.length) { const q = crop(list, 20); if (e.uses.vines === 'press' && e.press) { const good = sour(w) ? Math.floor(q / 2) : q; e.store.wine += good; receive(w, ctx, 0, 'The vintage is in', good < q ? `${tally(good, 'jars')}. Half the vats turned, and the hands will drink it.` : `${tally(good, 'jars')} stand sealed until the spring.`); } else { const coins = Math.floor(q * 3 / 2); receive(w, ctx, coins, 'Grapes sold on the vine', `${tally(coins, 'coins')}. The buyer’s people pick them.`); } } }
  if (day === DATES.olives) { const list = own(w, 'olives'), full = (Math.floor(w.day / YEAR) + w.seed) % 2 === 0; if (list.length) { const q = Math.floor(crop(list, 14) * (full ? 135 : 55) / 100), year = full ? 'It is a full year.' : 'It is the trees’ year of rest.'; if (e.uses.olives === 'press' && e.press) { e.store.oil += q; receive(w, ctx, 0, 'Your olives are pressed', `${tally(q, 'jars')} of oil. ${year}`); } else { const coins = q * 2; receive(w, ctx, coins, 'Olives sold on the tree', `${tally(coins, 'coins')}. ${year}`); } } }
  if (day === DATES.dear && e.store.grain) {
    const q = e.store.grain - Math.floor(e.store.grain * 6 / 100), coins = Math.floor(q * w.price / 100), hungry = w.price > 150; e.store.grain = 0; w.cohorts[0].inventory += q; if (hungry) dependants(w, -5);
    receive(w, ctx, coins, 'Your barn is opened', `${q} measures sold for ${tally(coins, 'coins')}.${hungry ? ' People have watched that door all winter, and the price is what it is.' : ''}`);
  }
  for (const l of [...e.loans]) if (w.day >= l.due) callIn(w, l, ctx);
  if (w.day % 30 === 0) shopsMonth(w, ctx);
}
/** Your freed people pay in what they agreed: a third of what the shop makes. A capable one makes more, and grows rich on the rest. */
function shopsMonth(w, ctx) {
  const e = w.constitution.estate;
  // What a freedman without heirs leaves goes to his patron (Gaius 3.40), and what a slave has is his master’s.
  for (const s of e.shops.filter(s => !personOf(w, s.person))) { const coins = s.due + Math.floor(s.worth / 2); receive(w, ctx, coins, 'A shop of yours is given up', `${nameOf(w, s.person)} is gone, and nobody carries it on. The stock is sold, and ${tally(coins, 'coins')} come back to you.`, 'economy'); }
  e.shops = e.shops.filter(s => personOf(w, s.person) && (s.tile === null || shopAt(w, s.tile)));
  for (const s of e.shops) {
    const p = personOf(w, s.person), ability = Math.floor((p.skills.trade + tie(p, HOUSE) / 2) / 12), shop = s.tile === null ? null : shopAt(w, s.tile);
    // A shop on its own plot brings what is really bought there, and nothing once it has burned down; the front room of a house, what such rooms bring.
    const made = !shop ? 6 + ability : shop.net > 0 && w.map.tiles[s.tile].building?.progress === 100 ? shop.net + Math.floor(ability / 2) : 0; if (!made) continue; s.worth = Math.min(5000, s.worth + made); s.due += Math.floor(made / 3) + 1;
  }
}
/** The lender wants his money: it is paid, or what was pledged goes to him. */
function callIn(w, l, ctx) {
  const e = w.constitution.estate, sum = l.coins + Math.ceil(l.coins * INTEREST * Math.max(1, Math.floor((l.due - l.from) / YEAR)) / 100), who = personOf(w, l.person)?.name; e.loans = e.loans.filter(x => x !== l);
  if (ctx.purse(w).wealth >= sum) { ctx.pay(w, sum); book(w, 'A loan repaid', -sum); ctx.report('economy', 'The loan is repaid', `${tally(sum, 'coins')} to ${who ?? 'the lender’s heirs'}, counted before witnesses. The stones come off your boundary.`); return; }
  const f = w.country[l.district]?.fields[l.field]; if (f?.tenure === 'yours') { f.tenure = 'estate'; f.planted = null; f.plan = 'careful'; f.kept = true; }
  book(w, 'A pledged field lost', 0); personOf(w, you(w)).standing = fit(personOf(w, you(w)).standing - 6, 0, 100); ctx.report('economy', 'The pledged field is taken', `The day has come and the purse has not ${tally(sum, 'coins')}. ${who ? `${who} walks` : 'The lender’s heirs walk'} the boundary with two witnesses. People talk about it.`, 'urgent');
}
export const lenders = w => w.people.filter(p => p.household !== HOUSE && !p.roles.includes('roman') && ['landed', 'traders', 'old', 'freed'].includes(p.interest) && p.standing >= 35 && tie(p, HOUSE) > -30).sort((a, b) => tie(b, HOUSE) - tie(a, HOUSE) || a.id.localeCompare(b.id)).slice(0, 6);
const pledged = (w, d, i) => w.constitution.estate.loans.some(l => l.district === d && l.field === i);
/** A field of yours that nobody has a claim on. */
const freeField = w => { for (const d of w.country) for (const [i, f] of d.fields.entries()) if (f.tenure === 'yours' && !pledged(w, d.id, i)) return { d, i, f }; return null; };
/** Freed people who could run a shop with your money. */
export const keepers = w => w.people.filter(p => p.condition === 'freed' && !w.constitution.estate.shops.some(s => s.person === p.id) && (p.household === HOUSE || tie(p, HOUSE) >= 10) && !p.roles.includes('steward'));
const ESTATE_ACTS = Object.freeze(['use', 'press', 'ewes', 'borrow', 'shop', 'collect']);
export const ESTATE_ORDER = {
  syntax: (c, keys, text) => keys(c, 4) && ESTATE_ACTS.includes(c.act) && text(c.what) && typeof c.person === 'string' && c.person.length < 20,
  parts: (w, c) => ['borrow', 'shop'].includes(c.act) ? 1 : 0,
  issue(w, c, no, purse) {
    const e = w.constitution.estate, plot = c.act === 'shop' && c.what.startsWith(PLOT) ? chance(w, c.what.slice(PLOT.length)) : null;
    switch (c.act) {
      case 'use': { const [kind, use] = c.what.split(':'), u = USES[kind]; return !u || !Object.hasOwn(u.list, use ?? '') ? no('MALFORMED', 'Nobody does that with it.') : e.uses[kind] === use ? no('BLOCKED', 'That is the instruction already.') : use === 'press' && !e.press ? no('BLOCKED', 'You have no press.') : use === 'keep' && !e.ewes ? no('BLOCKED', 'You have no ewes.') : null; }
      case 'press': return e.press ? no('BLOCKED', 'The press stands already.') : purse.wealth < PRESS ? no('OVER_BUDGET', `A press, vats and jars cost ${tally(PRESS, 'coins')}.`) : null;
      case 'ewes': return e.ewes ? no('BLOCKED', 'You have a flock.') : purse.wealth < FLOCK ? no('OVER_BUDGET', `${EWES} ewes and two dogs cost ${tally(FLOCK, 'coins')}.`) : null;
      case 'borrow': return !lenders(w).some(p => p.id === c.person) ? no('NOT_ASKED', 'He will not lend to you.') : !LOANS.includes(+c.what) ? no('MALFORMED', 'Nobody lends that sum.') : !freeField(w) ? no('BLOCKED', 'You have no field left to pledge.') : null;
      case 'shop': return !keepers(w).some(p => p.id === c.person) ? no('NOT_ASKED', 'That person cannot take a shop for you.') : c.what.startsWith(PLOT) && !plot ? no('BLOCKED', 'There is no plot for it, or nobody goes without it.') : !plot && !Object.hasOwn(TRADES, c.what) ? no('MALFORMED', 'There is no such trade.') : e.shops.length > 3 ? no('BLOCKED', 'Four shops are as many as you can watch.') : purse.wealth < (plot?.coins ?? SHOP) ? no('OVER_BUDGET', plot ? `The building and the stock cost ${tally(plot.coins, 'coins')}.` : `The stock costs ${tally(SHOP, 'coins')}.`) : null;
      default: return personOf(w, c.person) && e.shops.some(s => s.person === c.person && s.due > 0) ? null : no('BLOCKED', 'Nothing is due.');
    }
  },
  run(w, c, ctx) {
    const e = w.constitution.estate, p = personOf(w, c.person);
    switch (c.act) {
      case 'use': { const [kind, use] = c.what.split(':'); e.uses[kind] = use; if (kind === 'flock' && use === 'let' && e.ewes) { ctx.pay(w, -e.ewes * 3); book(w, 'The flock sold', e.ewes * 3); e.ewes = 0; } ctx.report('agriculture', `Written to the steward: ${USES[kind].name.toLowerCase()}`, USES[kind].list[use][0] + '.'); break; }
      case 'press': ctx.pay(w, PRESS); e.press = true; book(w, 'A press and vats', -PRESS); ctx.report('agriculture', 'A press for the farm', 'Beam, stone, vats and jars. Say now which crop it is for.'); break;
      case 'ewes': ctx.pay(w, FLOCK); e.ewes = EWES; e.uses.flock = 'keep'; book(w, `${EWES} ewes bought`, -FLOCK); ctx.report('agriculture', 'A flock of your own', `${EWES} ewes, bought with the usual warranty that they are sound (Varro 2.2.6).`); break;
      case 'borrow': { const { d, i } = freeField(w), coins = +c.what; ctx.pay(w, -coins); e.loans.push({ person: p.id, coins, from: w.day, due: w.day + 2 * YEAR, district: d.id, field: i }); book(w, `Borrowed from ${p.name}`, coins); ctx.report('economy', `${p.name} lends you ${tally(coins, 'coins')}`, `For two years, at ${INTEREST} in the hundred. A field in ${placeIn(d.name)} is pledged for it, and witnesses have seen the stones.`, 'significant'); break; }
      case 'shop': {
        const plot = c.what.startsWith(PLOT) ? chance(w, c.what.slice(PLOT.length)) : null, coins = plot?.coins ?? SHOP, s = { person: p.id, trade: plot?.type ?? c.what, since: w.day, worth: coins, due: 0, tile: plot?.tile ?? null };
        if (plot) openShop(w, { type: plot.type, tile: plot.tile, stands: 'freed', person: p.id, name: p.name, rent: rentFor(w) }, () => ctx.pay(w, coins), ctx); else ctx.pay(w, SHOP);
        e.shops.push(s); if (!w.obligations.some(o => o.settled === null && o.debtor === p.id && o.creditor === you(w))) owe(w, p.id, you(w), 'support', { open: true }); changeTie(p, HOUSE, 10); book(w, plot ? `For ${shopName(w, s)}` : `Stock for ${shopName(w, s)}`, -coins); ctx.report('economy', `${p.name} opens ${shopName(w, s)}`, `Your money, and somebody else’s name over the door. A third of what it makes is yours.${plot ? ` The builders need about ${tally(getBuildings(w)[plot.type].days, 'days')}.` : ''}`, 'significant'); break;
      }
      default: { const s = e.shops.find(x => x.person === c.person), coins = s.due; s.due = 0; if (s.tile !== null) w.cohorts[TRADERS].wealth -= Math.min(w.cohorts[TRADERS].wealth, coins); ctx.pay(w, -coins); book(w, `From ${p.name}’s shop`, coins); ctx.report('economy', `${p.name} pays in`, `${tally(coins, 'coins')} from ${shopName(w, s)}. It is worth ${s.worth} now, and ${p.sex === 'f' ? 'she is' : 'he is'} ${feeling(tie(p, HOUSE))}.`); }
    }
  },
};
/** What the family has, owes and may expect, for one page. */
export function balance(w, purse) {
  const e = w.constitution.estate, loans = e.loans.reduce((n, l) => n + l.coins + Math.ceil(l.coins * INTEREST * 2 / 100), 0), corn = crop(own(w), 22), vines = crop(own(w, 'vines'), 20), olives = crop(own(w, 'olives'), 14);
  return { cash: purse.wealth, debt: purse.debt, loans, shops: e.shops.reduce((n, s) => n + s.due, 0), stored: Math.floor(e.store.grain * w.price / 100) + e.store.wine * 3 + e.store.oil * 4, corn, vines, olives, fields: w.country.flatMap(d => d.fields).filter(f => f.tenure === 'yours').length, pledged: e.loans.length, sureties: w.obligations.filter(o => o.settled === null && o.kind === 'surety' && o.debtor === you(w)).length };
}
export function validateEstate(w, must, record, int) {
  const e = w.constitution.estate; record(e, 'uses store press ewes loans shops book'); record(e.uses, 'grain vines olives flock'); record(e.store, 'grain wine oil');
  must(Object.entries(USES).every(([k, u]) => Object.hasOwn(u.list, e.uses[k])) && Object.values(e.store).every(n => int(n, 0, 1e6)) && int(e.ewes, 0, 200) && typeof e.press === 'boolean', 'estate book');
  must(e.loans.length <= 16 && e.shops.length <= 4 && e.book.length <= 14, 'estate bounds');
  for (const l of e.loans) { record(l, 'person coins from due district field'); must(LOANS.includes(l.coins) && int(l.from, 0, w.day) && int(l.due, l.from, 1e9), 'pledge'); }
  for (const s of e.shops) { record(s, 'person trade since worth due tile'); must((s.tile === null ? Object.hasOwn(TRADES, s.trade) : Object.hasOwn(SHOPS, s.trade) && int(s.tile, 0, w.map.tiles.length - 1)) && int(s.worth, 0, 5000) && int(s.due, 0, 1e6), 'shop'); }
}
