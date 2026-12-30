// Public works are let, not run. The town calls for bids, two or three known men name a price and a time, half is paid
// when the work begins and half when it is approved. The form follows the wall contract of Puteoli, 105 BCE; the men and
// their figures are invented. The same steps serve every magistrate.
import { tally } from '../number-words.js';
import { approve } from '../inscriptions.js';
import { lower, roll, upper } from '../kernel.js';
import { dayText } from '../civil-calendar.js';
import { getBuildings } from '../content.js';
import {touchHousing, touchBuilt } from '../built.js';
import { HOUSE, actorFor, affairs, fit, nameOf, personOf, recordOf, rights, you } from './state.js';
import { changeTie, tie } from './people.js';
import { OUTSIDE } from './decrees.js';
import { letFromRome } from './petitions.js';
import { begin, forfeit, mayBid, validateJob, work } from './jobs.js';
import { changePublic, produceCommodity, publicStock } from '../logistics.js';

const LEAST = 60, KEPT = 24, CALL = 6, ALONE = new Set(['road', 'bridge']);
const works = w => w.constitution.contracts;
export const contractOf = (w, id) => works(w).find(x => x.id === id) ?? null;
const running = x => !['done', 'void'].includes(x.state);
export const openContracts = w => works(w).filter(running);
const thing = (w, x) => lower(getBuildings(w)[x.building].name);
/** An army builds with its own hands, and a street is laid by the men who owe the town their days. */
export function contractable(w, c, decree) {
  const d = c.type === 'build' && getBuildings(w)[c.building];
  return !!d && !!decree && decree.fund === 'public' && d.cost >= LEAST && !ALONE.has(d.role) && recordOf(w).status !== 'command-post';
}
/** What the town's yards lack for a work: the contractor brings it, and puts it in his price at a coin the load. */
function lacking(w, building) {
  const d = getBuildings(w)[building], need = { ...d.materials }; need.timber = (need.timber ?? 0) + d.timber; need.stone = (need.stone ?? 0) + d.stone;
  return Object.entries(need).map(([good, q]) => [good, q - publicStock(w, good)]).filter(([, q]) => q > 0);
}
const loads = list => list.reduce((n, [, q]) => n + q, 0);
/** Looks at a work as if the materials he will bring lay in the yard already. */
export function supplied(w, building, run) {
  const list = lacking(w, building), put = sign => { for (const [good, q] of list) (Object.hasOwn(w.inventory, good) ? w.inventory : w)[good] += sign * q; };
  put(1); try { return run(); } finally { put(-1); }
}
/** Twice cried and not let: the magistrate gives it up. */
export const hopeless = (w, decree) => works(w).filter(x => x.decree === decree.id && x.state === 'void').length >= 2;
export const tendering = (w, decree) => openContracts(w).some(x => x.decree === decree.id && ['called', 'bidding'].includes(x.state));
/** The crier reads out the work. Bids are taken on a market day about a week later. */
export function tender(w, person, c, decree, ctx) {
  const x = { id: w.constitution.nextContract++, decree: decree.id, building: c.building, tile: c.tile, by: person, called: w.day, state: 'called', bids: [], man: null, price: 0, paid: 0, due: null, late: false, flaw: false, cracks: null, brings: loads(lacking(w, c.building)), offer: null, job: null };
  works(w).push(x); while (works(w).length > KEPT) { const i = works(w).findIndex(y => !running(y)); if (i < 0) break; works(w).splice(i, 1); }
  if (!mayBid(w, x)) ctx.report('construction', `Work to be had: ${thing(w, x)}`, `The crier reads the terms: half in advance against sureties, half when it is approved. Sealed bids are taken until about ${dayText(w, w.day + CALL + 1)}.`, 'significant');
  else if (person === you(w) || rights(w, you(w), 'works').carry) ctx.report('construction', `A contract is announced: ${thing(w, x)}`, 'The crier reads the terms: half in advance against sureties, half when it is approved. Bids are taken in about a week.');
  return { ok: true, tender: x.id };
}
/** What a work is worth: the town’s own figure, and a coin for each load that has to be brought. */
export const worth = (w, x) => getBuildings(w)[x.building].cost + x.brings;
/** Who wants the work, and on what terms. A low price is a warning, not a proof. */
function bidders(w, x) {
  // The figure in the decree is public, so nobody asks for more than it.
  const base = worth(w, x), most = room(w, x), days = getBuildings(w)[x.building].days, busy = new Set(openContracts(w).map(y => y.man)), key = `bid-${x.id}`;
  const pool = w.people.filter(p => p.sex === 'm' && p.household !== HOUSE && !p.roles.includes('roman') && !p.roles.includes('household') && !busy.has(p.id) && ['traders', 'freed', 'landed', 'old', 'smallholders'].includes(p.interest)).sort((a, b) => b.skills.building + roll(w, key, b.id, 40) - a.skills.building - roll(w, key, a.id, 40) || a.id.localeCompare(b.id));
  const bids = pool.slice(0, 2 + roll(w, key, 'n', 2)).map((p, i) => {
    const pct = Math.min(82 + roll(w, `${key}-price`, i, 48), Math.max(82, Math.floor(most * 100 / base))), risk = 52 - (pct - 82) - Math.trunc(p.skills.building / 3) + (p.traits.includes('greedy') ? 18 : 0) - (p.traits.includes('honest') ? 25 : 0);
    return { person: p.id, price: Math.ceil(base * pct / 100), days: 12 + Math.ceil(days * (120 + roll(w, `${key}-days`, i, 80)) / 100), surety: w.people.filter(q => q.id !== p.id && !q.roles.includes('roman') && q.household !== HOUSE)[roll(w, `${key}-surety`, i, Math.max(1, w.people.length - 12))]?.id ?? null, flaw: roll(w, `${key}-flaw`, i, 100) < risk };
  });
  if (x.offer && personOf(w, x.offer.person)) bids.push({ ...x.offer, flaw: false }); return bids;
}
const decreeOf = (w, x) => w.constitution.decrees.find(d => d.id === x.decree) ?? null;
export const room = (w, x) => { const d = decreeOf(w, x); return d ? Math.max(0, d.budget - d.spent) : 0; };
const put = (d, coins) => { d.spent = Math.max(0, d.spent + coins); d.budget = Math.max(d.budget, d.spent); };
/** Who would be glad of it: his own kind, and a judge who thinks well of his house. */
function liking(man, judge) { const kind = man?.interest ?? 'traders', out = { [kind]: 4 }; if (judge) out[judge.interest] = (out[judge.interest] ?? 0) + Math.trunc(tie(judge, man?.household) / 8); return out; }
/** The bids that the decree can pay for, as choices. */
export const bidOptions = (w, c) => { const x = contractOf(w, c.data.contract), judge = personOf(w, c.owner); return !x ? [] : x.bids.map((b, i) => ({ b, i })).filter(({ b }) => b.price <= room(w, x)).map(({ b, i }) => ({ id: `bid-${i}`, label: `${nameOf(w, b.person)} · ${tally(b.price, 'coins')} in all`, text: `Ready in ${tally(b.days, 'days')}${x.brings ? `, and he brings ${tally(x.brings, 'loads')} of timber and stone himself` : ''}. ${b.surety ? `${upper(nameOf(w, b.surety))} stands surety.` : 'He pledges his own land.'}`, weight: b.price, leans: liking(personOf(w, b.person), judge), fair: 0, effect: (v, k, ctx) => award(v, x, i, ctx) })); };
export function award(w, x, i, ctx) {
  const b = x.bids[i], d = decreeOf(w, x), man = personOf(w, b.person), site = w.map.tiles[x.tile], chest = w.treasury, spent = d?.spent ?? 0;
  const bring = lacking(w, x.building); for (const [good, q] of bring) changePublic(w, good, q);
  // Whoever ordered the work may be out of office by the time the bids are in: his successor signs.
  const rome = letFromRome(w, 'works'); if (!rome && !rights(w, x.by, 'works').carry && !rights(w, x.by, 'works').alone) x.by = actorFor(w, affairs(w).works.carryOut) ?? x.by;
  const done = d && !d.closed && man && !site.building ? ctx.act(w, x.by, { type: 'build', tile: x.tile, building: x.building }, rome ? OUTSIDE : undefined, true) : { ok: false };
  if (!done.ok) { for (const [good, q] of bring) changePublic(w, good, -q); x.state = 'void'; ctx.report('construction', `No contract for the ${thing(w, x)}`, `${done.message ?? 'The site or the money is gone.'} The bidders go home.`); return; }
  for (const [good, q] of bring) produceCommodity(w, good, q);
  // The ordinary order has charged its own price; the contract puts the agreed one in its place.
  w.treasury = chest; d.spent = spent; const first = Math.min(w.treasury, Math.ceil(b.price / 2)); w.treasury -= first; put(d, b.price);
  const mine = man.household === HOUSE; if (mine) ctx.pay(w, -first); else w.cohorts[2].wealth += Math.floor(first / 2);
  Object.assign(x, { state: 'running', man: b.person, price: b.price, paid: first, due: w.day + b.days, flaw: b.flaw });
  if (x.offer) { if (!mine) ctx.report('construction', `Not to your house: ${thing(w, x)}`, `${man.name} has it, for ${b.price} coins. You had asked ${x.offer.price}.`, 'significant'); x.offer = null; }
  if (mine) { begin(w, x, b, ctx); return; }
  changeTie(man, personOf(w, x.by)?.household, 6); ctx.report('construction', `${man.name} has the contract`, `The ${thing(w, x)}, for ${tally(b.price, 'coins')}, by ${dayText(w, x.due)}. ${first} are paid over today.`);
}
/** Pays what is still owed and closes the account. `share` in the hundred of the second half. */
export function settle(w, x, share, ctx) {
  const d = decreeOf(w, x), rest = x.price - x.paid, due = Math.floor(rest * share / 100), paid = Math.min(w.treasury, due); w.treasury -= paid; x.paid += paid; if (x.job) ctx.pay(w, -paid); else w.cohorts[2].wealth += Math.floor(paid / 2);
  if (d) put(d, paid - rest);
  const man = personOf(w, x.man); if (paid < due && man) { changeTie(man, personOf(w, x.by)?.household, -15); ctx.report('economy', `${man.name} is not paid in full`, `The chest is ${tally(due - paid, 'coins')} short of what was promised him.`, 'significant'); }
  if (x.job) ctx.report('construction', `The account is closed: ${thing(w, x)}`, `${x.paid} coins came in, ${x.job.spent} went out. ${x.paid > x.job.spent ? `${x.paid - x.job.spent} stay with your house.` : x.paid < x.job.spent ? `Your house has put in ${x.job.spent - x.paid} of its own.` : 'It has cost you nothing but the summer.'}`, 'significant');
  x.state = 'done'; approve(w, x); if (x.flaw) x.cracks = w.day + 200 + roll(w, 'cracks', x.id, 300);
}
/** He mends it at his own cost, and shows it again. */
export function sendBack(w, x) { const t = w.map.tiles[x.tile], sound = !x.flaw; x.flaw = false; x.state = 'mending'; x.due = w.day + 24; if (t.building) { t.building.condition = 100; touchHousing(w); } return sound; }
/** At Rome the lowest price has it, unless a magistrate has a friend. */
function awardedAtRome(w, x, ctx) {
  const d = decreeOf(w, x), base = worth(w, x); if (d?.friend) x.bids = x.bids.slice(0, 1).map(b => ({ ...b, price: Math.max(b.price, Math.min(room(w, x), Math.ceil(base * 118 / 100))), flaw: roll(w, 'friend-flaw', x.id, 100) < 60 }));
  const i = x.bids.map((b, k) => ({ b, k })).filter(({ b }) => b.price <= room(w, x)).sort((a, b) => a.b.price - b.b.price || a.k - b.k)[0]?.k; if (i === undefined) { x.state = 'void'; return; } award(w, x, i, ctx);
}
export function contractsDay(w, ctx) {
  for (const x of works(w)) {
    const b = w.map.tiles[x.tile].building, standing = b?.type === x.building;
    if (x.state === 'called' && w.day >= x.called + CALL && w.day % 8 === 0) { x.bids = bidders(w, x); if (letFromRome(w, 'works')) awardedAtRome(w, x, ctx); else if (ctx.open('letting', { contract: x.id })) x.state = 'bidding'; }
    else if (x.state === 'bidding' && !w.desk.cases.some(c => c.kind === 'letting' && c.state !== 'settled' && c.data.contract === x.id)) x.state = 'void';
    else if (x.state === 'running') {
      if (!standing) { x.state = 'void'; const d = decreeOf(w, x); if (d) put(d, x.paid - x.price); continue; }
      if (b.progress < 100) {
        // His own people work beside those the town sends.
        b.work = x.job ? Math.min(b.required, work(w, x, b, ctx)) : Math.max(b.work, Math.min(b.required - 1, b.work + 3)); if (b.work >= b.required) b.work = b.required - 1; b.progress = Math.min(99, Math.floor(b.work * 100 / b.required));
        if (w.day > x.due && !x.late) { x.late = true; if (x.job) ctx.report('construction', `You are late: ${thing(w, x)}`, 'The day that stands in the contract has passed. A tenth of the second half is forfeit, and those who stood surety have been to ask.', 'significant'); else if (x.by === you(w)) ctx.report('construction', `The ${thing(w, x)} is late`, `${nameOf(w, x.man)} blames the rain. A tenth of the second half is forfeit.`); }
        if (x.job && w.day > x.due + 90) forfeit(w, x, ctx);
      } else if (x.job) { if (ctx.open('job-shown', { contract: x.id })) x.state = 'shown'; }
      else if (letFromRome(w, 'works')) { if (x.flaw && roll(w, 'seen-at-rome', x.id, 100) < 45) sendBack(w, x); else settle(w, x, x.late ? 90 : 100, ctx); }
      else if (ctx.open('approval', { contract: x.id })) x.state = 'shown';
    } else if (x.state === 'shown' && !w.desk.cases.some(c => ['approval', 'job-shown'].includes(c.kind) && c.state !== 'settled' && c.data.contract === x.id)) settle(w, x, x.late ? 90 : 100, ctx);   // silence approves
    else if (x.state === 'mending' && w.day >= x.due) settle(w, x, 90, ctx);
    else if (x.cracks !== null && w.day >= x.cracks) {
      x.cracks = null; if (!standing) continue; b.condition = Math.min(b.condition, 40); touchBuilt(w); const man = personOf(w, x.man), judge = personOf(w, x.by); if (judge) judge.standing = fit(judge.standing - 2, 0, 100);
      ctx.report('construction', `The ${thing(w, x)} has cracked`, `${man?.name ?? 'The contractor'} built it, and ${nameOf(w, x.by)} approved it. The mortar was poor from the first day.`, 'significant');
    }
  }
}
export function validateContracts(w, must, record, int) {
  must(Array.isArray(works(w)) && works(w).length <= KEPT * 2, 'contracts');
  for (const x of works(w)) { record(x, 'id decree building tile by called state bids man price paid due late flaw cracks brings offer job'); must(Object.hasOwn(getBuildings(w), x.building) && int(x.tile, 0, w.map.tiles.length - 1) && int(x.price, 0, 1e6) && int(x.brings, 0, 1e5) && int(x.paid, 0, x.price) && ['called', 'bidding', 'running', 'shown', 'mending', 'done', 'void'].includes(x.state) && x.bids.length <= 4, 'contract'); validateJob(x, must, record, int); }
}
export { thing };
