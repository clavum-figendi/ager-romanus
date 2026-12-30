// What a man is known for. Nobody picks a profession: people name you after the places where they keep seeing you. The
// fields make a farmer of you, the wall a soldier, the court an advocate, the scaffolding a builder, the quay a merchant.
import { YEAR, fit } from './state.js';

export const KNOWN = Object.freeze({
  farmer: { skill: 'farming', name: 'a farmer', text: 'You are seen in the fields.', wins: { smallholders: 6, landed: 4, tenants: 4 } },
  soldier: { skill: 'war', name: 'a soldier', text: 'You are seen on the wall and at the levy.', wins: { veterans: 8, soldiers: 8, landed: 2 } },
  advocate: { skill: 'law', name: 'an advocate', text: 'You are heard in the forum when others are in trouble.', wins: { labourers: 5, women: 6, tenants: 4, freed: 4 } },
  builder: { skill: 'building', name: 'a builder', text: 'You are seen where the cranes are.', wins: { labourers: 6, new: 5, traders: 3 } },
  merchant: { skill: 'trade', name: 'a man of business', text: 'You are seen at the quay and the counters.', wins: { traders: 8, freed: 6 } },
});
/** Which kind of business makes which name. */
const BY_AFFAIR = Object.freeze({ lease: 'farmer', spend: 'merchant', levy: 'soldier', alarm: 'soldier', justice: 'advocate', capital: 'advocate', census: 'advocate', works: 'builder', market: 'merchant', coin: 'merchant', foreign: 'advocate' });
const ENOUGH = 6, MOST = 60;
export const newRenown = () => Object.fromEntries(Object.keys(KNOWN).map(k => [k, 0]));
export function seen(w, kind, n = 1) { const r = w.constitution.renown; if (Object.hasOwn(r, kind)) r[kind] = fit(r[kind] + n, 0, MOST); }
/** Business you settled or looked at yourself: going there counts for more than a word from your chair. */
export const seenAt = (w, affair, present) => { const k = BY_AFFAIR[affair]; if (k) seen(w, k, present ? 3 : 1); };
/** The one or two things people say first about you, or none while there is nothing to say. */
export function knownFor(w) {
  const list = Object.entries(w.constitution.renown).filter(([, n]) => n >= ENOUGH).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])); return list.filter(([, n], i) => i === 0 || i === 1 && n * 4 >= list[0][1] * 3).map(([k]) => k);
}
/** What your name is worth with one interest. */
export const warmth = (w, interest) => knownFor(w).reduce((n, k) => n + (KNOWN[k].wins[interest] ?? 0), 0);
/** The same for anybody else: he is known for what he does best, once he does it well enough to be talked about. */
const TALKED = 55;
export function repute(p, interest) { const best = Object.values(KNOWN).filter(k => p.skills[k.skill] >= TALKED).sort((a, b) => p.skills[b.skill] - p.skills[a.skill] || a.skill.localeCompare(b.skill))[0]; return best?.wins[interest] ?? 0; }
/** People forget: a quarter of it every year, so that a man may become something else. */
export function renownYear(w) { if (w.day % YEAR === 0) for (const k of Object.keys(w.constitution.renown)) w.constitution.renown[k] -= Math.ceil(w.constitution.renown[k] / 4); }
export function validateRenown(w, must, record, int) { record(w.constitution.renown, Object.keys(KNOWN).join(' ')); must(Object.values(w.constitution.renown).every(n => int(n, 0, MOST)), 'renown'); }
