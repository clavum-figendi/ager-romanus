// Grain that comes from elsewhere without being sent for. Private dealers follow the price: they bring what hungry towns
// will pay for, by sea while the sea is open, by mule at any time and in small lots. An army feeds its own post.
import { tally } from '../number-words.js';
import { roll } from '../kernel.js';
import { dayText } from '../civil-calendar.js';
import { danger, harbourOf, monthOf, SEASON_DAYS, sailing } from '../seaways.js';
import { EMPORIA } from '../emporia.js';
import { recordOf, yearNow } from './state.js';
import { buy, wanted } from './country.js';
import { openDecrees } from './decrees.js';

/** The price, in the hundred of an ordinary one, at which a dealer thinks the journey worth it. */
const WORTH = 125, STEADY = 160;
/** The same when the town has freed grain ships from its dues. */
const INVITED = 100;
/** Where the grain of the sea trade came from, by the year (Livy 23.38, 25.15, 27.5; Sicily, Sardinia, Africa, Egypt). Which of them is open is worked out from the waters. */
const GRANARIES = Object.freeze(['Syracuse', 'Carthage', 'Alexandria', 'Tarentum', 'Rhodes'].map(name => EMPORIA.find(e => e.name === name)));
/** The granary that can be reached today by the shortest passage, or null. */
export function source(w) {
  const year = yearNow(w); let best = null;
  for (const e of GRANARIES) { if (e.closed.some(([a, b]) => year <= a && year >= b)) continue; const days = sailing(w, e); if (days !== null && (!best || days < best.days)) best = { name: e.name, days, port: e }; }
  return best;
}
/** How much grain dealers can land in one market week, and how it comes. */
export function supply(w) {
  const invited = openDecrees(w, 'market', 'dealers').length > 0, worth = invited ? INVITED : WORTH; if (w.price < worth) return { q: 0, by: null, from: null };
  const eager = Math.min(4, 1 + Math.floor((w.price - worth) / (STEADY - WORTH))) + (invited ? 1 : 0), from = harbourOf(w) ? source(w) : null;
  if (from) { const risk = danger(w, from.port).percent; return { q: Math.floor(w.population * eager * (100 - Math.min(90, risk * 2)) * 100 / (11 * 100 * SEASON_DAYS[monthOf(w.day)])), by: 'sea', from: from.name }; }
  return w.routes.some(r => r.type !== 'sea' && r.open && r.closedUntil <= w.day) ? { q: Math.floor(w.population * eager / 40), by: w.routes.some(r => r.type === 'river' && r.open && r.closedUntil <= w.day) ? 'river' : 'road', from: null } : { q: 0, by: null, from: null };
}
/** What a measure costs the town that sends its own ship: the price at the granary, and the freight by the day. */
const PORT_PRICE = 90, FREIGHT = 3, HOLD = 1200;
/** What the town's money would buy over the sea today, or null when no ship can sail: the season, the wars and the pirates decide. */
export function overseas(w, coins) {
  const from = harbourOf(w) ? source(w) : null, month = monthOf(w.day); if (!from || month < 1 || month > 7) return null;
  const unit = PORT_PRICE + from.days * FREIGHT, q = Math.min(HOLD, Math.floor(coins * 100 / unit)); return q < 60 ? null : { q, coins: Math.ceil(q * unit / 100), unit, days: 2 * from.days + 6, from: from.name, risk: Math.trunc(danger(w, from.port).percent / 2) };
}
/** The ship leaves with the town's money. */
export function sendShip(w, plan, ctx) { w.constitution.afar.push({ q: plan.q, from: plan.from, sent: w.day, due: w.day + plan.days, risk: plan.risk }); ctx.report('region', `A ship goes to ${plan.from} for grain`, `${plan.q} measures for ${tally(plan.coins, 'coins')}, if the sea allows it. She should be back in ${tally(plan.days, 'days')}.`, 'significant'); }
export function shipsDay(w, ctx) {
  const list = w.constitution.afar; if (!list.some(s => s.due <= w.day)) return;
  for (const s of list) if (s.due <= w.day) {
    if (roll(w, 'grain-ship', s.sent, 100) < s.risk) { ctx.report('region', 'The grain ship has not come back', `She left for ${s.from} on ${dayText(w, s.sent)}. A fishing boat has found a steering oar.`, 'urgent'); continue; }
    w.grain += s.q; w.stats.grainLedger.imports += s.q; w.stats.imported += s.q; ctx.report('region', `The grain ship is back from ${s.from}`, `${s.q} measures go up to the store, one sack after another.`, 'significant');
  }
  w.constitution.afar = list.filter(s => s.due > w.day);
}
export function validateShips(w, must, record, int) { must(Array.isArray(w.constitution.afar) && w.constitution.afar.length <= 32, 'grain ships'); for (const s of w.constitution.afar) { record(s, 'q from sent due risk'); must(int(s.q, 1, HOLD) && int(s.sent, 0, w.day) && int(s.due, 0, 1e9) && int(s.risk, 0, 100) && typeof s.from === 'string', 'grain ship'); } }
/** Whoever can pay buys. The coins leave the town with the ship: a dear year makes a town poorer as well as thinner. */
export function dealersDay(w) {
  const offer = supply(w), want = wanted(w), dealt = w.constitution.dealt; let left = offer.q;
  for (const c of [...w.cohorts].sort((a, b) => a.food - b.food || a.id - b.id)) { if (!left) break; const { q } = buy(w, c, left, want[c.id]); left -= q; want[c.id] -= q; }
  // While the sea is open, men with money lay in what the stalls did not take, and sell it dear in the winter.
  const month = monthOf(w.day), rich = w.cohorts[2].wealth > w.cohorts[3].wealth ? w.cohorts[2] : w.cohorts[3];
  if (left && month >= 2 && month <= 8 && w.estates.reduce((n, e) => n + e.grain, 0) < w.population * 9) { const q = Math.min(left, Math.floor(rich.wealth * 25 / w.price)); rich.wealth -= Math.ceil(q * w.price / 100); w.estates[0].grain += q; left -= q; }
  dealt.dealers = offer.q - left; dealt.short = want.reduce((a, b) => a + b, 0);
}
/** A post is fed by the army that needs it: ships from March to October, and in winter from what was stored. */
export function armyRations(w, ctx) {
  if (recordOf(w).status !== 'command-post') return;
  const men = w.cohorts.slice(0, 2), need = men.map(c => Math.max(0, Math.min(c.count, Math.ceil(c.count * 3 / 2) - c.inventory))), all = need.reduce((a, b) => a + b, 0), port = EMPORIA.find(e => e.name === 'Syracuse'), open = sailing(w, port) !== null && danger(w, port).percent < 40;
  const drawn = open ? 0 : Math.min(all, Math.floor(w.grain / 3)), given = open ? all : drawn; if (drawn) { w.grain -= drawn; w.stats.grainLedger.rations += drawn; }
  let rest = given; for (const [i, c] of men.entries()) { const q = Math.min(rest, need[i]); c.inventory += q; rest -= q; }
  // The quaestor’s ships also fill the store while they can.
  if (open && w.grain < w.population * 3) { const q = Math.floor(w.population / 2); w.grain += q; w.stats.grainLedger.imports += q; }
  if (given < all && w.day % 90 === 0) ctx.report('administration', 'Short rations', `The ships are laid up. ${given} measures were given out where ${all} were due.`, 'urgent');
  w.constitution.rationed = given;
}
