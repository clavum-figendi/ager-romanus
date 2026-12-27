// What the map is for, for somebody in your place. Whoever carries out public works builds; whoever does not may point at a
// place and ask for it there. The answer comes from the record, never from who is playing.
import { getBuildings, roleTable } from '../content.js';
import { affairs, governed, rights, you } from './state.js';
import { PURPOSES, purposeOfWork } from './purposes.js';
import { openDecrees } from './decrees.js';
import { siteFree } from './index.js';

/** Streets are laid by the town plot by plot: one asks for them, and not for one of them. */
const LAID = new Set(['road', 'bridge']);
const covered = (w, building) => { const role = roleTable(w).get(building) ?? building, id = purposeOfWork(w, building); return PURPOSES[id].works?.includes(role) ? id : null; };
/** `build`, `ask`, or an empty string where nobody in this town can bring such a thing forward. */
export function role(w, building) {
  if (!governed(w)) return 'build'; const r = rights(w, you(w), 'works'), purpose = covered(w, building), a = affairs(w).works;
  if (r.alone || purpose && openDecrees(w, 'works', purpose).some(d => r.carry || d.fund === 'family' && d.proposer === you(w))) return 'build';
  return purpose && a.decide.length && (a.propose.length || r.propose) ? 'ask' : '';
}
/** The terms with which one asks for a work on a plot: what it is for, how much, and where. */
export function terms(w, building, tile) {
  const purpose = covered(w, building), d = getBuildings(w)[building], bring = d.timber + d.stone; return { purpose, budget: Math.min(PURPOSES[purpose].budget * 4, Math.max(Math.ceil((d.cost + bring) * 13 / 10), 40)), ...(LAID.has(d.role) ? {} : { place: { tile, building } }) };
}
/** Whether it could stand there, whoever builds it and whoever pays. */
export const siteFor = (w, building, tile) => siteFree(w, { tile, building }) ?? { ok: true };
