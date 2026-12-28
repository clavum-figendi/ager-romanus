// What you have left behind: every matter that you settled, every work and decree that you brought, whom you visited and to
// whom you gave your word, as long as the town keeps a record of it. The map, the pages and the end of the year all read
// this one list, so that a thing done at the desk is met again where it happened. Read-only.
import { getBuildings } from './sim.js';
import { lower, upper } from './kernel.js';
import { view } from './polity/desk.js';
import { HOUSE, personOf, you } from './polity/state.js';
import { PURPOSES } from './polity/purposes.js';
import { reasonsFor } from './polity/reasons.js';
import { parties } from './polity/inquest.js';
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
  const g = w.constitution; if (!g) return []; const me = you(w), out = [], put = x => out.push({ people: [], ...x }), owned = new Set(g.decrees.filter(d => mine(w, d.proposer)).map(d => d.id));
  for (const c of w.desk.cases) if (c.state === 'settled' && c.outcome?.option && mine(w, c.outcome.decidedBy)) put({ id: c.id, day: c.outcome.day, kind: 'matter', affair: c.affair, title: view(w, c)?.title ?? c.data.title ?? '', text: label(w, c), people: [...new Set([c.petitioner, ...c.witnesses])].filter(id => id && id !== me && personOf(w, id)), at: { case: c.id } });
  const built = new Set(); for (const x of g.contracts) if (mine(w, x.by) || owned.has(x.decree)) { built.add(x.decree); put({ id: `work-${x.id}`, day: x.called, kind: 'work', title: upper(lower(getBuildings(w)[x.building]?.name ?? x.building)), text: STATE[x.state] ?? STATE.building, people: x.man && personOf(w, x.man) ? [x.man] : [], at: { tile: x.tile } }); }
  for (const d of g.decrees) if (owned.has(d.id) && !built.has(d.id)) put({ id: `decree-${d.id}`, day: d.until - (PURPOSES[d.terms.purpose].days ?? 360), kind: 'decree', purpose: d.terms.purpose, title: PURPOSES[d.terms.purpose].name, text: d.closed ? 'It has run its time' : 'It is in force', at: { where: ['store', 'stock', 'purchase', 'dealers', 'seed'].includes(d.terms.purpose) ? 'granary' : ['feast', 'vow', 'temple'].includes(d.terms.purpose) ? 'temple' : ['trade', 'measures'].includes(d.terms.purpose) ? 'market' : 'forum' } });
  for (const j of w.journal) { const c = j.command; if (c?.type !== 'polity.inquest' || c.act !== 'judge' || !c.ruling) continue; const who = parties(w, c.file); put({ id: `sale-${c.file}`, day: j.day, kind: 'sale', title: findings[c.index][1], text: rulings[c.index][c.ruling][0], people: [who.seller, who.buyer].filter(Boolean), at: { where: 'granary' } }); }
  for (const d of w.country) if (d.lastSeen > 0) put({ id: `district-${d.id}`, day: d.lastSeen, kind: 'ride', title: upper(d.name), text: 'You rode out and saw it', at: { district: d.id } });
  g.leaders.forEach((l, i) => { if (l.kept + l.broken) put({ id: `word-${i}`, day: g.reasons.findLast(r => r.of === `n:${i}`)?.day ?? 0, kind: 'word', title: w.neighbors[i].name, text: l.broken ? 'You broke your word' : 'You kept your word', at: { neighbor: i } }); });
  return out.sort((a, b) => b.day - a.day || a.id.localeCompare(b.id));
}
export const traceOf = (w, id) => traces(w).find(t => t.id === id) ?? null;
/** Why somebody in it thinks of you as he does today, if it goes back to that day. */
export const since = (w, t, id) => reasonsFor(w, id, t.day)[0] ?? null;
