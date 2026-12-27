// Your own trade: a share in somebody’s cargo, or one small ship or a string of mules that one of your people runs in your
// name. It is private money at private risk, and no business of the town’s. The law of 218 kept senators at Rome and their
// sons from ships of more than three hundred jars (Livy 21.63); it said nothing about families in the towns, though many of
// them thought that trade was better done by a freedman (Plutarch, Cato 21.6). Hulls, prices and profits are invented; the
// ports, what they sold, the seasons and the dangers are those of seaways.js and emporia.js.
import { roll } from '../kernel.js';
import { EMPORIA } from '../emporia.js';
import { danger, harbourOf, mishap, sailing } from '../seaways.js';
import { produceCommodity } from '../logistics.js';
import { HOUSE, affairs, fit, inTown, nameOf, personOf, yearNow, you, yourOffices } from './state.js';
import { changeTie, tie } from './people.js';
import { atSea } from './merchants.js';
import { because } from './reasons.js';
import { o, who } from './kit.js';

export const KINDS = Object.freeze({ ship: { name: 'a small ship', price: 420, hold: 160, keep: 5, wear: 14 }, mules: { name: 'a string of eight mules', price: 140, hold: 70, keep: 4, wear: 8 } });
const LEAST = 20, DUE = 40, BOOK = 8, WORN = 40;

// ── A share in a cargo ──
/** The most that anybody but the shipmaster may have in one cargo is a third. */
export const mostOf = m => Math.floor(Math.min(260, Math.floor(m.capital * 3 / 4)) / 2);
export const SHARE_ORDER = Object.freeze({
  parts: () => 0, syntax: (c, keys, int, text) => keys(c, 3) && text(c.merchant) && int(c.coins, LEAST, 400),
  issue(w, c, no, purse) {
    const m = w.constitution.merchants.find(x => x.person === c.merchant); if (!m) return no('NOT_ASKED', 'He is no merchant.');
    if (atSea(w, c.merchant)) return no('NOT_PRESENT', 'He is on a voyage. Wait until he is back.'); if (tie(personOf(w, c.merchant), HOUSE) < -20) return no('TRUST', 'He would rather sail alone.');
    if (w.constitution.stakes.some(s => s.merchant === c.merchant && s.cargo === null)) return no('BLOCKED', 'He has your money for his next voyage already.');
    return c.coins > mostOf(m) ? no('OVER_BUDGET', `A third of his next cargo is ${mostOf(m)} coins, and he sells no more than that.`) : purse.wealth < c.coins ? no('OVER_BUDGET', `The family has not the ${c.coins} coins.`) : null;
  },
  run(w, c, ctx) { ctx.known('merchant', 2); ctx.pay(w, c.coins); w.constitution.stakes.push({ merchant: c.merchant, coins: c.coins, cargo: null, day: w.day, share: true }); ctx.report('economy', `A share in the next cargo of ${nameOf(w, c.merchant)}`, `${c.coins} coins. What it brings is divided by what each has put in, and so is what the sea takes.`); },
});
/** What a sharer gets when the cargo has been sold. It is better than a loan in a good year, and there is no such thing as a year known in advance. */
export function shared(w, s, x, m, p, arrived, ctx) {
  const pct = 122 + roll(w, 'margin', x.id, 16) + roll(w, `sold-${x.id}`, s.day, 50) - 15, back = Math.floor(s.coins * pct * arrived / 10000), quarrel = roll(w, 'quarrel', x.id, 100) < (p.traits.includes('greedy') ? 45 : p.traits.includes('honest') ? 6 : 20);
  if (quarrel && ctx.open('share-quarrel', { man: p.id, due: back, says: Math.floor(back * 7 / 10), cheat: roll(w, 'cheat', x.id, 100) < (p.traits.includes('greedy') ? 80 : 45), from: x.from })) return;
  ctx.pay(w, -back); changeTie(p, HOUSE, 4); ctx.report('economy', `Your share from ${x.from}`, `${p.name} has sold the ${x.good}. ${back} coins come to you, for the ${s.coins} that you had put in.${arrived < 100 ? ' Part of the cargo was lost on the way, and part of yours with it.' : ''}`);
}

// ── A ship or mules of your own ──
const own = w => w.constitution.carrier;
/** Who could run it: one of your freedmen, or a grown man of your kin. You do not do it yourself. */
export const skippers = w => w.people.filter(p => p.household === HOUSE && p.id !== you(w) && p.sex === 'm' && p.where === 'town' && w.day - p.born >= 17 * 360 && (p.condition === 'freed' || p.roles.includes('kin') && p.condition !== 'enslaved'));
/** Where it could go today, in this season, with what it would bring back. */
export function routes(w, kind = own(w)?.kind) {
  const year = yearNow(w);
  if (kind === 'ship') return EMPORIA.flatMap((e, i) => { if (e.closed.some(([a, b]) => year <= a && year >= b)) return []; const days = sailing(w, e); return days === null ? [] : [{ to: `port:${i}`, name: e.name, days, risk: danger(w, e).percent, out: e.seeks[0], good: e.offers[roll(w, `own-good-${i}`, Math.floor(w.day / 30), e.offers.length)] }]; }).sort((a, b) => a.days - b.days || a.to.localeCompare(b.to));
  return w.routes.filter(r => r.type !== 'sea' && r.open && r.closedUntil <= w.day).map(r => ({ to: `road:${r.from}`, name: w.neighbors[r.from].name, days: Math.max(2, r.travelDays ?? 4), risk: 3, out: 'oil', good: ['cloth', 'salt', 'tools'][roll(w, 'own-mules', Math.floor(w.day / 30) + r.from, 3)] })).filter((r, i, all) => all.findIndex(x => x.to === r.to) === i);
}
export const canKeep = (w, kind) => kind === 'ship' ? !!harbourOf(w) : w.routes.some(r => r.type !== 'sea');
const mendFor = c => Math.ceil((100 - c.hull) * KINDS[c.kind].price / 260);
export const CARRIER_ORDER = Object.freeze({
  parts: (w, c) => c.act === 'buy' || c.act === 'sell' ? 1 : 0,
  syntax: (c, keys, int) => keys(c, 4) && ['buy', 'send', 'mend', 'sell', 'agent'].includes(c.act) && typeof c.what === 'string' && c.what.length < 20 && int(c.coins, 0, 400),
  issue(w, c, no, purse) {
    const x = own(w); if (!inTown(w, you(w))) return no('NOT_PRESENT', 'You are away from the town.'); if (w.constitution.offices && !personOf(w, you(w))) return no('NOT_ASKED', 'Nobody is there to do it.');
    if (c.act === 'buy') return x ? no('BLOCKED', 'Your house has one already, and one is what your people can look after.') : !Object.hasOwn(KINDS, c.what) ? no('MALFORMED', 'Nobody sells that.') : !canKeep(w, c.what) ? no('ROUTE', c.what === 'ship' ? 'There is no harbour here.' : 'No road leads to another market.') : !skippers(w).length ? no('PEOPLE', 'You have nobody to run it: neither a freedman nor a grown man of your kin.') : purse.wealth < KINDS[c.what].price ? no('OVER_BUDGET', `It costs ${KINDS[c.what].price} coins.`) : null;
    if (!x) return no('NOT_FOUND', 'Your house has neither ship nor mules.'); if (c.act === 'agent') return skippers(w).some(p => p.id === c.what) ? null : no('PEOPLE', 'He cannot do it.'); if (x.voyage) return no('NOT_PRESENT', `It is on the way to ${x.voyage.name}.`);
    if (c.act === 'mend') return x.hull >= 95 ? no('BLOCKED', 'It is sound.') : purse.wealth < mendFor(x) ? no('OVER_BUDGET', `It would cost ${mendFor(x)} coins.`) : null; if (c.act === 'sell') return null;
    const r = routes(w).find(r => r.to === c.what); if (!r) return no('ROUTE', 'Nobody goes there now.'); if (!inTown(w, x.agent)) return no('PEOPLE', 'Whoever runs it is not in town.'); if (c.coins < LEAST || c.coins > KINDS[x.kind].hold) return no('CAPACITY', `It takes goods for ${LEAST} to ${KINDS[x.kind].hold} coins.`);
    return purse.wealth < c.coins + crew(x.kind, r) ? no('OVER_BUDGET', `The goods and the men cost ${c.coins + crew(x.kind, r)} coins.`) : null;
  },
  run(w, c, ctx) {
    const x = own(w);
    if (c.act === 'buy') { const p = skippers(w).sort((a, b) => b.skills.trade - a.skills.trade || a.id.localeCompare(b.id))[0]; ctx.pay(w, KINDS[c.what].price); w.constitution.carrier = { kind: c.what, agent: p.id, hull: 88, trips: 0, mixed: 0, voyage: null, book: [] }; ctx.report('economy', `Your house has ${KINDS[c.what].name}`, `${p.name} goes over ${c.what === 'ship' ? 'her with a hammer, and listens' : 'them, lifts each foot, and says something in each ear'}. He will run it in your name.`, 'significant'); return; }
    if (c.act === 'agent') { x.agent = c.what; ctx.report('economy', `${nameOf(w, c.what)} runs it now`, 'He has asked for the old accounts, and is reading them with his eyebrows up.'); return; }
    if (c.act === 'mend') { ctx.pay(w, mendFor(x)); x.hull = 100; ctx.report('economy', x.kind === 'ship' ? 'She is on the slip' : 'New girths and new shoes', x.kind === 'ship' ? 'Four planks, a barrel of pitch, and a new eye painted on the bow, because the old one had begun to squint.' : 'Two of the old ones have been given to a farm, where they stand under a tree.'); return; }
    if (c.act === 'sell') { const coins = Math.floor(KINDS[x.kind].price * x.hull / 180); ctx.pay(w, -coins); w.constitution.carrier = null; ctx.report('economy', `Sold: ${KINDS[x.kind].name}`, `${coins} coins. The buyer has begun to find fault with it already.`); return; }
    const r = routes(w).find(r => r.to === c.what); ctx.pay(w, c.coins + crew(x.kind, r)); ctx.known('merchant', 2);
    x.voyage = { to: r.to, name: r.name, out: r.out, good: r.good, coins: c.coins, left: w.day, days: r.days, due: w.day + 2 * r.days + 8, late: false }; ctx.report('economy', `Away to ${r.name}`, `${nameOf(w, x.agent)} has loaded ${r.out} for ${c.coins} coins, and means to bring back ${r.good}. He could be home in about ${x.voyage.due - w.day} days.`);
  },
});
/** Wages, water and dues abroad. */
export const crew = (kind, r) => kind === 'ship' ? 12 + Math.ceil(r.days / 2) : 4 + r.days;
const note = (x, text, coins) => { x.book.push({ text, coins }); if (x.book.length > BOOK) x.book.shift(); };
/** What you may decide about the harbour or the market for the town, while your own goods lie there. */
export const mixing = w => yourOffices(w).some(id => affairs(w).market.carryOut.includes(id) || affairs(w).market.decide.includes(id));
export function venturesDay(w, ctx) {
  const x = own(w); if (!x) return; if (w.day % 30 === 0) ctx.pay(w, KINDS[x.kind].keep);
  if (!personOf(w, x.agent)) { const next = skippers(w)[0]; if (next) x.agent = next.id; else if (!x.voyage) { w.constitution.carrier = null; ctx.pay(w, -Math.floor(KINDS[x.kind].price * x.hull / 220)); ctx.report('economy', 'Nobody is left to run it', `Your house has sold ${KINDS[x.kind].name}.`); return; } }
  const v = x.voyage; if (!v || w.day < v.due) return; const p = personOf(w, x.agent), ship = x.kind === 'ship', e = v.late ? null : ship ? mishap(w, { id: `own${x.trips}-${v.left}` }, EMPORIA[Number(v.to.slice(5))], false) : roll(w, 'own-road', v.left, 100) < 3 ? { kind: 'part', cause: 'bandits', where: 'the road', days: 0 } : null, frail = x.hull < WORN && roll(w, 'own-hull', v.left, 100) < 18;
  if (e?.kind === 'late') { v.due = w.day + e.days; v.late = true; return; }
  x.voyage = null; x.trips++;
  if (e?.kind === 'lost' || frail && ship) { w.constitution.carrier = null; ctx.report('economy', `Lost: ${KINDS[x.kind].name}`, `${frail && !e ? 'A plank gave way in a flat calm' : e.cause === 'pirates' ? `Pirates, off ${e.where}` : `A storm, off ${e.where}`}. ${p?.name ?? 'Your man'} has come home on foot with two of the crew. ${v.coins} coins of ${v.good} lie on the bottom, or on somebody else’s table.`, 'urgent'); return; }
  const skill = p?.skills.trade ?? 30, part = e?.kind === 'part' ? 50 : 100, pct = ship ? 112 + Math.min(40, v.days) + Math.trunc(skill / 4) + roll(w, 'own-sale', v.left, 36) - 14 : 108 + v.days + Math.trunc(skill / 5) + roll(w, 'own-sale', v.left, 18) - 6, gross = Math.floor(v.coins * pct * part / 10000), dues = Math.ceil(gross / DUE), back = gross - dues;
  x.hull = fit(x.hull - KINDS[x.kind].wear, 5, 100); w.treasury += dues; ctx.pay(w, -back); const q = 6 + Math.floor(v.coins * part / 1000); if (Object.hasOwn(w.logistics.market.goods, v.good)) { produceCommodity(w, v.good, q); w.logistics.market.goods[v.good] += q; }
  if (p) p.skills.trade = fit(p.skills.trade + 1, 0, 100); note(x, `${v.name}, ${v.good}`, back - v.coins); if (mixing(w)) x.mixed++;
  ctx.report('economy', `Home from ${v.name}`, `${p?.name ?? 'Your man'} has sold the ${v.good}. ${back} coins for the ${v.coins} that he took out, after ${dues} in dues to the town.${part < 100 ? ' Half of it went over the side, or into other hands.' : ''}${mixing(w) ? ' The clerk at the landing had written his name down first, before anybody asked him to. Somebody else has written that down too.' : ''}`, 'significant');
  if (roll(w, 'own-tale', v.left, 100) < 40) ctx.open('carrier-tale', { man: x.agent, tale: roll(w, 'own-which', v.left, TALES.length), coins: v.coins });
}
/** What an accuser would find: your goods at a landing over which you had something to say. */
export const mixed = w => (own(w)?.mixed ?? 0) > 0;

const TALES = [
  { title: 'A passenger', text: n => `${n} has brought somebody with him. He is young, speaks good Greek, has paid for his place, and has a mark on his ankle. He is sitting in the kitchen.`, options: [['ask', 'Ask him who he is', 'He tells you a name. It is a very good name, and he has to think about it.', { name: 1 }], ['send', 'Have it cried in the forum that he is here', 'Two men come from the coast road before evening. He gets up when he hears their voices.', { name: 1, crowd: ['landed', 4] }], ['go', 'Give him bread and show him the back door', 'The bread is gone, and so is the kitchen knife. In its place lies a ring.', { family: -12, crowd: ['freed', 4] }]] },
  { title: 'It was cheap', text: n => `${n} has bought forty bronze vessels at half the price. They have been cleaned very thoroughly. On one of them somebody has overlooked a dedication to a goddess.`, options: [['back', 'Have them brought back to the temple', 'The priest counts them, and one is still missing. He says that it has always been missing.', { family: 30, name: 3 }], ['sell', 'Sell them inland', 'They go up the valley under straw. Nobody asks. That is why one goes up the valley.', { family: -60, name: -2 }], ['melt', 'Give them to the smith', 'He looks at the letters for a long time, and then he works the bellows.', { family: -25, crowd: ['women', -5] }]] },
  { title: 'He would like his own', text: n => `${n} has turned his hat round in his hands three times by now. He would like to load a few jars for himself on the next voyage, at the back, where there is room anyway.`, options: [['yes', 'Let him have the space', 'He has been thinking about it for a year, he says. He has a list.', { man: 12 }], ['share', 'Let him, for a third of what they bring', 'He works it out, and comes to the same figure as you, a little later.', { man: 3, family: -10 }], ['no', 'Say that the room is yours', 'He puts his hat on again. On the next voyage there is less room than there used to be.', { man: -12 }]] },
  { title: 'A letter for the wrong man', text: n => `Among the sacks ${n} has found a sealed letter. It is for a dealer in the next town, and it feels as if something were in it besides words.`, options: [['on', 'Send it on as it is', 'The dealer pays the boy, and sends you a jar of honey, and a look.', { crowd: ['traders', 5] }], ['read', 'Hold it over the lamp', 'It says what wheat will cost in Sicily in two months. The seal goes back on, nearly straight.', { family: -35, name: -1 }], ['burn', 'Put it in the fire', 'The thing that was not words turns out to be lead. It runs under the grate.', { crowd: ['traders', -2] }]] },
];
const tale = c => TALES[c.data.tale] ?? TALES[0];
export const VENTURE_MATTERS = {
  'carrier-tale': { affair: 'house', afterwards: true, opens: () => false, days: 9, place: 'Your hall', home: true, source: 'Invented. Runaways, stolen bronze and the captain’s own jars are in the lawyers of a later time.', title: (w, c) => tale(c).title, text: (w, c) => tale(c).text(who(w, c, 'man')), fallback: 'He waits, and then he does what he would have done anyway.',
    options: (w, c) => tale(c).options.map(([id, label, after, x]) => o(id, label, after, { ...(x.family > 0 ? { family: x.family } : {}), ...(x.crowd ? { leans: { [x.crowd[0]]: x.crowd[1] } } : {}), effect: (v, k, ctx) => { if (x.family < 0) ctx.pay(v, x.family); const me = personOf(v, you(v)), p = personOf(v, k.data.man); if (x.name) me.standing = fit(me.standing + x.name, 0, 100); if (p && x.man) { changeTie(p, HOUSE, x.man); p.skills.trade = fit(p.skills.trade + Math.sign(x.man) * 3, 0, 100); } } })) },
  'share-quarrel': { affair: 'house', afterwards: true, opens: () => false, days: 9, place: 'The quay', source: 'Invented. Speeches for Athenian merchants about just such cargoes survive (Demosthenes 32 and 35).', title: () => 'So many jars were broken', text: (w, c) => `${who(w, c, 'man')} is back from ${c.data.from}, and has counted out ${c.data.says} coins. It should be nearer ${c.data.due}. Jars were broken, he says, and there were dues, and a man had to be given something.`, fallback: 'You have taken what he counted out, he says, and so it is settled.', close: (w, c, ctx) => { if (!c.outcome) ctx.pay(w, -c.data.says); },
    facts: (w, c) => [{ claim: 'He swears by Castor.', from: 'man' }, { claim: c.data.cheat ? 'Behind the sail lie eleven jars with your mark on them, whole.' : 'The bilge is ankle deep in potsherds, and it smells of good wine.', seen: true }], options: (w, c) => [
      o('take', 'Take what he gives you', 'He is so relieved that he stays for a cup, and then for another.', { effect: (v, k, ctx) => { ctx.pay(v, -k.data.says); changeTie(personOf(v, k.data.man), HOUSE, 5); } }),
      o('halves', 'Meet him in the middle', 'You shake hands on it, and both look as if they had lost.', { effect: (v, k, ctx) => ctx.pay(v, -Math.floor((k.data.says + k.data.due) / 2)) }),
      o('judge', 'Have two merchants go through his tablets', c.data.cheat ? 'They find it on the second tablet. He pays the rest, and does not look at you.' : 'They find nothing. They tell it to everybody, and so does he.', { effect: (v, k, ctx) => { ctx.pay(v, -(k.data.cheat ? k.data.due : k.data.says)); because(v, 'you had a merchant’s tablets gone through', () => changeTie(personOf(v, k.data.man), HOUSE, k.data.cheat ? -14 : -22)); } }),
      ...(c.data.cheat ? [o('mark', 'Ask him whose jars those are behind the sail', 'He looks at the sail, and at you. Then he unties his purse.', { present: true, fair: 1, effect: (v, k, ctx) => { ctx.pay(v, -k.data.due); changeTie(personOf(v, k.data.man), HOUSE, -4); } })] : [])] },
};
export function validateVentures(w, must, record, int) {
  const x = own(w); if (x === null) return; record(x, 'kind agent hull trips mixed voyage book'); must(Object.hasOwn(KINDS, x.kind) && int(x.hull, 0, 100) && int(x.trips, 0, 1e6) && int(x.mixed, 0, 1e6) && x.book.length <= BOOK, 'your carrier');
  if (x.voyage) { record(x.voyage, 'to name out good coins left days due late'); must(/^(port|road):\d+$/.test(x.voyage.to) && int(x.voyage.coins, 0, 1000) && int(x.voyage.due, x.voyage.left, 1e9), 'your voyage'); }
}
