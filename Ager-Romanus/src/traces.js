// What you have left behind: every matter that you settled, every work and decree that you brought, the shops that stand on your
// money, whom you visited and to whom you gave your word, as long as the town keeps a record of it. The map, the pages and the end of the year all read
// this one list, so that a thing done at the desk is met again where it happened. Read-only.
import { getBuildings } from './sim.js';
import { lower, upper } from './kernel.js';
import { tally } from './number-words.js';
import { view } from './polity/desk.js';
import { HOUSE, personOf, you } from './polity/state.js';
import { PURPOSES } from './polity/purposes.js';
import { reasonsFor } from './polity/reasons.js';
import { inquestView, parties } from './polity/inquest.js';
import { settledHearings } from './polity/hearing.js';
import { ledOn } from './polity/private-matters.js';
import { shopName } from './polity/estate.js';
import { findings, rulings } from './grain-case.js';

const label = (w, c) => { const o = view(w, c)?.options.find(o => o.id === c.outcome.option); return o?.label.split(' · ')[0] ?? c.data.answer?.split(' · ')[0] ?? ''; };
const mine = (w, id) => personOf(w, id)?.household === HOUSE;
/** How a work stands. */
const STATE = Object.freeze({ called: 'A crier calls for bids', bidding: 'The bids are in', building: 'It is being built', shown: 'It waits to be approved', mending: 'It is being put right', done: 'It is finished and approved' });
/**
 * All of it, the newest first: `{ id, day, kind, icon | purpose, title, text, people, at }`. `at`: `{ case }`, `{ tile }`, `{ where }` in the
 * town, `{ district }` or `{ neighbor }` outside it.
 */
export function traces(w) {
  const g = w.constitution; if (!g) return []; const me = you(w), out = [], put = x => out.push({ people: [], ...x });
  // Yours is what you brought before the council, and what somebody brought because you had asked him.
  const begun = d => d.until - (PURPOSES[d.terms.purpose].days ?? 360), asked = new Map(w.journal.filter(j => j.command?.type === 'polity.ask').map(j => [`${j.command.person}/${j.command.purpose}`, j.day])), owned = new Map(g.decrees.flatMap(d => mine(w, d.proposer) ? [[d.id, []]] : begun(d) >= asked.get(`${d.proposer}/${d.terms.purpose}`) ? [[d.id, [d.proposer]]] : []));
  for (const c of w.desk.cases) if (c.state === 'settled' && c.outcome?.option && mine(w, c.outcome.decidedBy) && !ledOn(c)) put({ id: c.id, day: c.outcome.day, kind: 'matter', affair: c.affair, title: view(w, c)?.title ?? c.data.title ?? '', text: label(w, c), people: [...new Set([c.petitioner, ...c.witnesses])].filter(id => id && id !== me && personOf(w, id)), at: { case: c.id } });
  const built = new Set(); for (const x of g.contracts) if (mine(w, x.by) || owned.has(x.decree)) { built.add(x.decree); put({ id: `work-${x.id}`, day: x.called, kind: 'work', title: upper(lower(getBuildings(w)[x.building]?.name ?? x.building)), text: STATE[x.state] ?? STATE.building, people: [...owned.get(x.decree) ?? [], x.man].filter(id => id && personOf(w, id)), at: { tile: x.tile } }); }
  for (const d of g.decrees) if (owned.has(d.id) && !built.has(d.id)) put({ id: `decree-${d.id}`, day: begun(d), kind: 'decree', purpose: d.terms.purpose, title: PURPOSES[d.terms.purpose].name, text: !d.closed ? 'It is in force' : d.spent ? `It is over: ${tally(d.spent.toLocaleString('en'), 'coins')} spent` : 'It has run its time', people: owned.get(d.id).filter(id => personOf(w, id)), at: { where: ['store', 'stock', 'purchase', 'dealers', 'seed'].includes(d.terms.purpose) ? 'granary' : ['feast', 'vow', 'temple'].includes(d.terms.purpose) ? 'temple' : ['trade', 'measures'].includes(d.terms.purpose) ? 'market' : 'forum' } });
  for (const h of settledHearings(w)) put({ id: `hearing-${h.kind}`, day: h.closed, kind: 'matter', affair: 'house', title: h.title, text: h.terms, people: h.people.filter(id => personOf(w, id)), at: { where: h.venue } });
  const sales = w.journal.filter(({ command: c }) => c?.type === 'polity.inquest' && c.act === 'judge' && c.ruling), scores = sales.length ? inquestView(w).scores : [];
  for (const { command: c, day } of sales) { const who = parties(w, c.file); put({ id: `sale-${c.file}`, day, kind: 'sale', title: findings[c.index][1], text: scores[c.file] ? rulings[c.index][c.ruling][0] : 'Your finding is overturned', people: [who.seller, who.buyer].filter(Boolean), at: { where: 'granary' } }); }
  for (const s of g.estate.shops) put({ id: `shop-${s.person}`, day: s.since, kind: 'shop', title: upper(shopName(w, s)), text: 'Set up with your money', people: [s.person].filter(id => personOf(w, id)), at: s.tile === null ? { where: 'market' } : { tile: s.tile } });
  for (const d of w.country) if (d.lastSeen > 0) put({ id: `district-${d.id}`, day: d.lastSeen, kind: 'ride', title: upper(d.name), text: 'You rode out and saw it', at: { district: d.id } });
  g.leaders.forEach((l, i) => { if (l.kept + l.broken) put({ id: `word-${i}`, day: g.reasons.findLast(r => r.of === `n:${i}`)?.day ?? 0, kind: 'word', title: w.neighbors[i].name, text: l.broken ? 'You broke your word' : 'You kept your word', at: { neighbor: i } }); });
  return out.sort((a, b) => b.day - a.day || a.id.localeCompare(b.id));
}
export const traceOf = (w, id) => traces(w).find(t => t.id === id) ?? null;
/** Why somebody in it thinks of you as he does today, if it goes back to that day. */
export const since = (w, t, id) => reasonsFor(w, id, t.day)[0] ?? null;
