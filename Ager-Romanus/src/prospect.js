// How a thing would fare before those who decide it, asked before it is put. No lot of the day is in it, and nobody's secret
// vote: only what their interest, their friendships and the state of the chest would have them say. Read-only.
import { opinion } from './polity/decrees.js';
import { pleads } from './polity/petitions.js';
import { affairs, bodyDef, councillors, holdersOf, inTown, isOffice, personOf, table, you } from './polity/state.js';
import { PURPOSES } from './polity/purposes.js';

const TRIED = 7, SURE = 85, LIKELY = 60, OPEN = 40, POOR = 15;
/** The odds in words that a vote passes. */
export const chance = n => n >= SURE ? 'Almost certain' : n >= LIKELY ? 'Likely' : n > OPEN ? 'Even' : n > POOR ? 'Unlikely' : 'Hardly a chance';
/**
 * Everybody who has to agree, in their order: `{ id, kind, pro, con, odds, voices }`. `kind`: `own` (he who brings it decides it),
 * `one` (one man), `body` (a vote), `far` (Rome, or somebody else who answers by letter). `put`: a motion that lies before them already.
 */
export function road(w, { purpose, budget, limit = 0, fund = 'public' }, by = you(w), put = null) {
  const p = PURPOSES[purpose], DRAWS = put ? 1 : TRIED, motion = i => put ?? { id: 1e6 + i, affair: p.affair, proposer: by, terms: { purpose, limit, used: 0 }, budget, fund, pledges: {} }, ask = x => { let n = 0; for (let i = 0; i < DRAWS; i++) n += opinion(w, x, motion(i)); return Math.round(n / DRAWS); };
  return table(w, p.affair, fund).map(id => {
    if (isOffice(w, id)) {
      const holds = holdersOf(w, id); if (holds.some(h => h.holder === by)) return { id, kind: 'own', pro: 1, con: 0, odds: 100, voices: [] };
      const man = personOf(w, holds.find(h => inTown(w, h.holder))?.holder ?? holds[0]?.holder); if (!man || pleads(w, p.affair) && affairs(w)[p.affair].decide.includes(id)) return { id, kind: 'far', pro: 0, con: 0, odds: null, voices: man ? [{ id: man.id, n: 0 }] : [] };
      let yes = 0; for (let i = 0; i < DRAWS; i++) if (opinion(w, man, motion(i)) > 0) yes++; return { id, kind: 'one', pro: +(yes * 2 > DRAWS), con: +(yes * 2 <= DRAWS), odds: Math.round(yes * 100 / DRAWS), voices: [{ id: man.id, n: ask(man) }] };
    }
    const def = bodyDef(w, id); if (def.kind === 'outside') return { id, kind: 'far', pro: 0, con: 0, odds: null, voices: [] };
    const sit = (def.kind === 'council' && def.filledBy !== 'own-custom' ? councillors(w).filter(x => inTown(w, x.id) || x.where === 'country') : w.people.filter(x => (x.roles.includes('broker') || x.roles.includes('council')) && (def.filledBy === 'own-custom' ? x.interest === 'earlier' : x.citizenship !== 'none'))).filter(x => x.id !== by && x.id !== you(w)), said = Math.sign(put?.pledges[you(w)] ?? 0), voices = sit.map(x => ({ id: x.id, n: ask(x) }));
    // Of a motion that lies before them one hears how they lean, and no more: the nearer to even, the less certain.
    const pro = voices.filter(v => v.n > 0).length, con = voices.filter(v => v.n < 0).length; if (put) return { id, kind: 'body', pro, con, odds: (share => share > 66 ? 90 : share > 52 ? 65 : share > 42 ? 50 : share > 28 ? 30 : 8)((pro + (said > 0)) * 100 / Math.max(1, pro + con + !!said)), voices };
    let passed = 0; for (let i = 0; i < DRAWS; i++) { let sum = said; for (const x of sit) sum += Math.sign(opinion(w, x, motion(i))); if (sum >= 0) passed++; }
    return { id, kind: 'body', pro, con, odds: Math.round(passed * 100 / DRAWS), voices };
  });
}
/** Who speaks loudest on either side of the first vote. */
export const loudest = (step, side, k = 3) => (step?.voices ?? []).filter(v => v.n * side > 0).sort((a, b) => Math.abs(b.n) - Math.abs(a.n) || a.id.localeCompare(b.id)).slice(0, k);
