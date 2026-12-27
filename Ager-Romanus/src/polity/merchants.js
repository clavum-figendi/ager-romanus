// Men who trade on their own account. They have a ship or a string of mules, partners, debts and a memory. They go where
// the profit is; they may pass your harbour by, and they may be lost. Your house may put money into a voyage through a
// freedman, as Cato did (Plutarch, Cato 21.6), who spread it over many ships. Names and sums are invented.
import { tally } from '../number-words.js';
import { roll } from '../kernel.js';
import { EMPORIA } from '../emporia.js';
import { danger, harbourOf, mishap, sailing } from '../seaways.js';
import { produceCommodity } from '../logistics.js';
import { HOUSE, nameOf, personOf, yearNow } from './state.js';
import { changeTie, makePerson, tie } from './people.js';
import { shared } from './ventures.js';

const KEPT = 40, LOAN = 30, MARGIN = 22;
export const seedMerchants = w => {
  const sea = !!harbourOf(w), known = w.people.filter(p => p.interest === 'traders' && !p.roles.includes('council') && p.id.startsWith('p')).slice(0, 2);
  while (known.length < (sea ? 5 : 3)) known.push(makePerson(w, { roles: ['merchant'], interest: known.length % 2 ? 'freed' : 'traders', condition: known.length % 2 ? 'freed' : 'freeborn', standing: 38 }));
  w.constitution.merchants = known.map((p, i) => ({ person: p.id, ship: sea && i !== 1, capital: 160 + roll(w, 'capital', i, 180), debt: 0, partners: known.filter((q, k) => k === (i + 1) % known.length).map(q => q.id), trips: 0, lost: 0, skips: 0 }));
  w.constitution.cargoes = [];
};
const merchantOf = (w, id) => w.constitution.merchants.find(m => m.person === id) ?? null;
export const atSea = (w, id) => w.constitution.cargoes.find(c => c.owner === id && c.state === 'under way') ?? null;
/** The best voyage a shipmaster can see today: what is worth fetching, set against days and danger. */
function venture(w, m) {
  const year = yearNow(w), crowd = name => w.constitution.cargoes.filter(x => x.state === 'under way' && x.from === name).length * 22;
  if (!m.ship) { const road = w.routes.filter(r => r.type !== 'sea' && r.open && r.closedUntil <= w.day)[roll(w, 'mule-road', w.day + m.trips, Math.max(1, w.routes.length))] ?? w.routes.find(r => r.type !== 'sea' && r.open && r.closedUntil <= w.day); return road ? { port: null, name: w.neighbors[road.from]?.name ?? 'the next town', days: Math.max(2, road.travelDays ?? 4), risk: 3, good: ['cloth', 'salt', 'tools'][roll(w, 'mule-good', w.day, 3)] } : null; }
  return EMPORIA.map((e, i) => { if (e.closed.some(([a, b]) => year <= a && year >= b)) return null; const days = sailing(w, e); if (days === null) return null; const risk = danger(w, e).percent; return { port: i, name: e.name, days, risk, good: e.offers[roll(w, `good-${m.person}`, w.day + i, e.offers.length)], worth: 60 - days - risk * 2 - crowd(e.name) + roll(w, `venture-${m.person}`, w.day + i, 30) }; }).filter(v => v && v.worth > 0).sort((a, b) => b.worth - a.worth || a.port - b.port)[0] ?? null;
}
export function merchantsMonth(w, ctx) {
  const c = w.constitution;
  for (const m of c.merchants) {
    const p = personOf(w, m.person); if (!p || atSea(w, m.person)) continue;
    if (m.capital < 60) { const friend = c.merchants.find(x => m.partners.includes(x.person) && x.capital > 200); if (friend) { friend.capital -= 80; m.capital += 80; m.debt += 100; } else if (roll(w, 'ruin', w.day, 4) === 0) { m.capital += 60; m.debt += 80; } continue; }
    // Money made at sea ends in land.
    if (m.capital > 520) m.capital -= Math.floor((m.capital - 320) / 2);
    if (m.debt && m.capital > 220) { const q = Math.min(m.debt, m.capital - 180); m.capital -= q; m.debt -= q; }
    const v = venture(w, m); if (!v || roll(w, 'stay', w.day * 8 + m.trips, 3) === 0) continue;
    const coins = Math.min(260, Math.floor(m.capital * 3 / 4)), stakes = c.stakes.filter(s => s.merchant === m.person && s.cargo === null); m.capital -= coins;
    const cargo = { id: c.nextCargo++, owner: m.person, good: v.good, quantity: 10 + Math.floor(coins / 8), coins, from: v.name, port: v.port, left: w.day, due: w.day + v.days * 2 + 6, risk: v.risk, state: 'under way', note: '' };
    for (const s of stakes) { s.cargo = cargo.id; if (s.share) cargo.coins += s.coins; }
    c.cargoes.push(cargo); while (c.cargoes.length > KEPT) c.cargoes.shift();
  }
}
/** A dead man’s son, or his freedman, takes over the ship and the accounts on the same day. */
export function heirsDay(w) { const c = w.constitution; for (const m of c.merchants) if (!personOf(w, m.person)) { const heir = w.people.find(p => p.household === `house:${m.person}`) ?? makePerson(w, { roles: ['merchant'], interest: 'traders', standing: 36 }); for (const x of c.cargoes) if (x.owner === m.person) x.owner = heir.id; for (const s of c.stakes) if (s.merchant === m.person) s.merchant = heir.id; for (const x of c.merchants) x.partners = x.partners.map(id => id === m.person ? heir.id : id); m.person = heir.id; } }
/** Ships come in. What happened on the way decides what is unloaded; what the town has done to a man decides where he unloads it. */
export function merchantsDay(w, ctx) {
  const c = w.constitution;
  for (const x of c.cargoes) if (x.state === 'under way' && w.day >= x.due) {
    const m = merchantOf(w, x.owner), p = personOf(w, x.owner), e = x.port === null ? (roll(w, 'mule-loss', x.id, 100) < x.risk ? { kind: 'part', cause: 'bandits', where: 'the road', days: 0 } : null) : x.note ? null : mishap(w, { id: `m${x.id}` }, EMPORIA[x.port], false), staked = c.stakes.filter(s => s.cargo === x.id), told = staked.length;
    if (e?.kind === 'late') { x.due = w.day + e.days; x.note = `Waited out the wind off ${e.where}`; continue; }
    const share = e?.kind === 'lost' ? 0 : e?.kind === 'part' ? 50 : 100; if (e) x.note = `${{ weather: 'Storm', pirates: 'Pirates', bandits: 'Bandits' }[e.cause]}: ${e.where}`;
    if (!m || !p) { x.state = 'lost'; c.stakes = c.stakes.filter(s => s.cargo !== x.id); continue; }
    m.trips++;
    if (!share) { x.state = 'lost'; m.lost++; if (told || roll(w, 'news-loss', x.id, 2) === 0) ctx.report('region', `${p.name} has lost a cargo`, `${x.quantity} ${x.good} from ${x.from}. ${x.note}.${told ? ` Your ${staked.reduce((n, s) => n + s.coins, 0)} coins went down with it: that is the bargain in a sea loan.` : ''}`, told ? 'significant' : 'info'); }
    else {
      const offended = tie(p, HOUSE) < -30, skip = offended || w.price < 80 && roll(w, 'pass-by', x.id, 2) === 0;
      m.capital += Math.floor((x.coins - staked.reduce((n, s) => n + (s.share ? s.coins : 0), 0)) * share * (100 + MARGIN + roll(w, 'margin', x.id, 16)) / 10000);
      if (skip) { x.state = 'sold elsewhere'; m.skips++; if (offended) ctx.report('economy', `${p.name} sold to somebody else`, `His ${x.good} went ashore at the next harbour. He says that he is not welcome here.`); }
      else { x.state = 'sold here'; const q = Math.floor(x.quantity * share / 100); if (Object.hasOwn(w.logistics.market.goods, x.good)) { produceCommodity(w, x.good, q); w.logistics.market.goods[x.good] += q; } }
      for (const s of staked) { if (s.share) { shared(w, s, x, m, p, share, ctx); continue; } const back = Math.min(m.capital, Math.floor(s.coins * (100 + LOAN) * (share === 100 ? 100 : 60) / 10000)); m.capital -= back; ctx.pay(w, -back); ctx.report('economy', `Your money is back from ${x.from}`, `${tally(back, 'coins')} for the ${s.coins} that ${p.name} had of your house.${share < 100 ? ' Part of the cargo was thrown over the side.' : ''}`); changeTie(p, HOUSE, 4); }
    }
    c.stakes = c.stakes.filter(s => s.cargo !== x.id);
  }
}
/** Money put into a man's next voyage, by a freedman's hand. */
export const STAKE = {
  syntax: (c, keys, int, text) => keys(c, 3) && text(c.merchant) && int(c.coins, 10, 400), parts: () => 0,
  issue: (w, c, no, purse) => { const m = merchantOf(w, c.merchant); return !m ? no('NOT_ASKED', 'He is no merchant.') : purse.wealth < c.coins ? no('OVER_BUDGET', `The family has not the ${tally(c.coins, 'coins')}.`) : w.constitution.stakes.some(s => s.merchant === c.merchant && s.cargo === null) ? no('BLOCKED', 'He has your money for his next voyage already.') : tie(personOf(w, c.merchant), HOUSE) < -30 ? no('NOT_ASKED', 'He will not take your money.') : atSea(w, c.merchant) ? no('NOT_PRESENT', 'He is on a voyage. Wait until he is back.') : null; },
  run(w, c, ctx) { ctx.known('merchant', 2); ctx.pay(w, c.coins); w.constitution.stakes.push({ merchant: c.merchant, coins: c.coins, cargo: null, day: w.day, share: false }); merchantOf(w, c.merchant).capital += c.coins; const agent = w.people.find(p => p.household === HOUSE && p.condition === 'freed'); ctx.report('economy', `A loan at sea to ${nameOf(w, c.merchant)}`, `${agent ? `${agent.name} counts out` : 'You count out'} ${tally(c.coins, 'coins')}. If the ship comes home you have ${Math.floor(c.coins * (100 + LOAN) / 100)}; if it does not, you have nothing.`); },
};
/** Everything on its way to or from the town, whoever owns it, in one form. */
export function consignments(w) {
  const { logistics: l, settlement: { realm: r } } = w, V = EMPORIA, at = i => i < w.neighbors.length ? w.neighbors[i].name : V[i - w.neighbors.length]?.name ?? '';
  return [
    ...w.constitution.cargoes.filter(x => x.state === 'under way').map(x => ({ id: `cargo-${x.id}`, owner: nameOf(w, x.owner), kind: 'private', what: x.good, quantity: x.quantity, from: x.from, due: x.due, risk: x.risk, claims: w.constitution.stakes.filter(s => s.cargo === x.id).map(s => `${tally(s.coins, 'coins')} of your house`) })),
    ...w.constitution.afar.map((s, i) => ({ id: `ship-${i}`, owner: 'The town', kind: 'public', what: 'grain', quantity: s.q, from: s.from, due: s.due, risk: s.risk, claims: [] })),
    ...r.voyages.map(v => ({ id: `voyage-${v.id}`, owner: 'The town', kind: 'public', what: v.back || 'silver', quantity: v.backQuantity || v.value, from: at(v.market), due: v.returns, risk: v.mode === 'sea' && V[v.market - w.neighbors.length] ? danger(w, V[v.market - w.neighbors.length], r.fleet.warship > 0)?.percent ?? 0 : 3, claims: v.good ? [`paid for with ${v.quantity} ${v.good}`] : [] })),
    ...w.shipments.filter(s => s.status === 'transit').map((s, i) => ({ id: `shipment-${i}`, owner: s.to === 'city' ? 'The town' : 'Dealers', kind: s.to === 'city' ? 'public' : 'private', what: s.commodity ?? 'grain', quantity: s.quantity, from: w.neighbors[s.from]?.name ?? 'the next town', due: s.arrival ?? s.due ?? w.day + 1, risk: 3, claims: [] })),
    ...l.shipments.filter(s => s.status !== 'arrived').map(s => ({ id: `haul-${s.id}`, owner: 'The town', kind: 'public', what: s.commodity, quantity: s.quantity, from: 'an outlying store', due: s.due, risk: 0, claims: [] })),
    ...(w.peers.visit?.cargo ? [{ id: 'visit', owner: 'The town', kind: 'public', what: w.peers.visit.cargo, quantity: 50, from: 'your own journey', due: w.peers.visit.home ?? w.peers.visit.arrive, risk: 0, claims: [] }] : []),
  ].sort((a, b) => a.due - b.due || a.id.localeCompare(b.id));
}
export const word = m => m.capital > 300 ? 'doing well' : m.capital > 140 ? 'getting by' : 'close to the wall';
export function validateMerchants(w, must, record, int) {
  const c = w.constitution; must(c.merchants.length <= 6 && c.cargoes.length <= KEPT && c.stakes.length <= 12, 'merchants');
  for (const m of c.merchants) { record(m, 'person ship capital debt partners trips lost skips'); must(int(m.capital, 0, 1e7) && int(m.debt, 0, 1e7), 'merchant'); }
  for (const x of c.cargoes) { record(x, 'id owner good quantity coins from port left due risk state note'); must(int(x.quantity, 0, 1e6) && int(x.due, x.left, 1e9) && (x.port === null || int(x.port, 0, EMPORIA.length - 1)) && ['under way', 'sold here', 'sold elsewhere', 'lost'].includes(x.state), 'cargo'); }
  for (const s of c.stakes) { record(s, 'merchant coins cargo day share'); must(typeof s.share === 'boolean' && int(s.coins, 10, 400), 'stake'); }
}
