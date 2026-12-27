import { civicEngine } from '../civic-engine.js';
// How a town turns against those who govern it. Never at once: talk, a meeting by night, a refusal, a crowd, a seized
// store, and only then a rising. Each step has a cause and a spokesman, and each can be answered.
import { tally } from '../number-words.js';
import { roll } from '../kernel.js';
import { HOUSE, fit, personOf } from './state.js';
import { changeTie, makePerson, tie } from './people.js';
import { poorFood, sumHouseholds } from './purposes.js';
import { fall, warn } from './fates.js';
import { toldOf } from './tales.js';

/** Days before a crowd that was sent away comes back with an answer to ask for. */
const PATIENCE = 90;

export const STAGES = Object.freeze(['', 'Grumbling', 'A meeting by night', 'A refusal', 'A crowd', 'A seizure', 'A rising']);
const CAUSES = Object.freeze({ bread: 'bread', debt: 'their debts', land: 'the land they lost', levy: 'the men who were taken' });
export const causeWord = u => CAUSES[u.cause] ?? 'the way things are';
const homesOf = w => w.country.reduce((n, d) => n + sumHouseholds(d), 0);
/** How hard each grievance presses, 0 to about 60. */
export function grievances(w) {
  const poor = w.society.groups.filter(g => g.cohort < 2), heads = poor.reduce((n, g) => n + g.count, 0) || 1, homes = homesOf(w) || 1, owed = poor.reduce((n, g) => n + g.debt, 0), farms = w.country.reduce((n, d) => n + d.debt, 0), lost = w.country.reduce((n, d) => n + d.households.waiting, 0) + w.constitution.foreclosed;
  return { bread: Math.max(0, 85 - poorFood(w)), debt: Math.min(45, Math.floor(owed * 3 / heads) + Math.floor(farms / homes)), land: Math.min(35, Math.floor(lost * 60 / homes)), levy: Math.min(40, Math.floor(w.activeLevy * 100 / Math.max(1, w.population))) };
}
const anger = w => { const list = Object.entries(grievances(w)).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])), mood = Math.floor(w.country.reduce((n, d) => n + d.mood * sumHouseholds(d), 0) / (homesOf(w) || 1)); return { cause: list[0][0], force: list[0][1] + Math.floor(list[1][1] / 2) + Math.max(0, 50 - w.factions[0].support) / 2 + Math.max(0, 45 - mood) / 2 | 0 }; };
export const seedUnrest = () => ({ stage: 0, since: 0, cause: 'bread', spokesman: null, promised: null, risings: 0 });
function spokesman(w, u) {
  const known = personOf(w, u.spokesman); if (known) return known;
  const list = w.people.filter(p => p.roles.includes('broker') && ['smallholders', 'tenants', 'labourers', 'veterans', 'new'].includes(p.interest)).sort((a, b) => tie(a, HOUSE) - tie(b, HOUSE) || a.id.localeCompare(b.id)), p = list[0] ?? makePerson(w, { roles: ['broker'], interest: 'labourers', standing: 40 });
  u.spokesman = p.id; return p;
}
export function unrestMonth(w, ctx) {
  const u = w.constitution.unrest, a = anger(w), angry = a.force >= 26 + u.stage * 6, broken = u.promised !== null && w.day > u.promised;
  if (w.fate.town) return; if (!u.stage && !angry) return;
  if (!u.stage) u.cause = a.cause;
  if (broken) u.promised = null;
  // A promise buys a season; one that is not kept is worse than none.
  const step = u.promised !== null ? 0 : broken && a.force > 20 ? 2 : angry ? 1 : a.force < 18 ? -2 : -1, before = u.stage; u.stage = civicEngine(w)?.rules.civic_unrest(before, a.force, u.promised !== null, broken) ?? fit(before + step, 0, Math.min(6, before + 2)); if (u.stage === before) return; u.since = w.day;
  if (!u.stage) { ctx.report('politics', 'The streets are quiet again', 'People have gone back to complaining about the weather.'); u.spokesman = null; return; }
  if (u.stage < before) return;
  const p = spokesman(w, u), why = causeWord(u);
  const TEXT = ['', `At the well they stop talking when your people come. It is about ${why}.`, `Lamps were seen in a barn. ${p.name} spoke, and nobody will say what he said.`, `Market fees and rents were not paid this month. ${p.name} told them to wait. It is about ${why}.`, `Three hundred people stand before the council house and do not shout. ${p.name} is in front.`, '', ''];
  if (u.stage === 5) { const q = Math.min(w.grain, Math.floor(w.population * 2)); w.grain -= q; w.stats.grainLedger.releases += q; w.cohorts[0].inventory += Math.ceil(q / 2); w.cohorts[1].inventory += Math.floor(q / 2); ctx.report('politics', 'The store is broken open', `${p.name} stood at the door with a tablet and wrote down who took what: ${q} measures. Nobody was hurt.`, 'urgent'); }
  else if (u.stage === 6) {
    u.risings++; const q = Math.floor(w.treasury / 4); w.treasury -= q; w.settlement.realm.rome.influence = fit(w.settlement.realm.rome.influence - 15, 0, 100); for (const x of w.people) if (['landed', 'traders'].includes(x.interest)) x.standing = fit(x.standing - 3, 0, 100);
    warn(w, 'rising', 'The town has risen', `The gates are held by ${p.name}’s people, two of the large houses have burned, and ${tally(q, 'coins')} are gone from the chest. They ask for terms about ${why}.`, ctx, p.id); u.stage = 4;
    if (w.fate.warnings.filter(x => x.kind === 'rising').length >= 3 && u.risings >= 3) fall(w, 'town', 'rising', 'The third rising was not about bread any more. Rome sent soldiers, and after them a man with a list.', ctx);
  } else ctx.report('politics', STAGES[u.stage], TEXT[u.stage], u.stage >= 4 ? 'urgent' : 'significant');
  if (u.stage >= 3 && !w.fate.town && w.day - (toldOf(w, 'spokesman')?.day ?? -PATIENCE) >= PATIENCE) ctx.open('spokesman', { man: p.id });
}
/** While dues are refused the town collects only part of them. */
export const duesPaid = w => w.constitution.unrest.stage >= 3 ? 50 : 100;
const calm = (w, n) => { const u = w.constitution.unrest; u.stage = fit(u.stage - n, 0, 6); u.since = w.day; };
export const answers = Object.freeze({
  grant(w) { const u = w.constitution.unrest; if (u.cause === 'debt') { for (const c of w.cohorts.slice(0, 2)) c.debt -= Math.floor(c.debt / 4); for (const d of w.country) d.debt -= Math.floor(d.debt / 4); } if (u.cause === 'land') for (const d of w.country) { const n = Math.min(d.households.waiting, 8); d.households.waiting -= n; d.households.settlers += n; } if (u.cause === 'bread') { const half = Math.floor(Math.min(w.grain, w.population) / 2); w.grain -= half * 2; w.stats.grainLedger.aid += half * 2; for (const c of w.cohorts.slice(0, 2)) c.inventory += half; } if (u.cause === 'levy') w.activeLevy = Math.floor(w.activeLevy * 3 / 4); calm(w, 3); },
  promise(w) { w.constitution.unrest.promised = w.day + 120; calm(w, 1); },
  seize(w, c) { const p = personOf(w, c.data.man), hot = roll(w, 'arrest', w.day, 100) < 55; if (p) { changeTie(p, HOUSE, -40); if (!hot) p.where = 'country'; } const u = w.constitution.unrest; if (hot) u.stage = fit(u.stage + 1, 0, 5); else { calm(w, 2); u.spokesman = null; } },
  talk(w, c) { changeTie(personOf(w, c.data.man), HOUSE, 12); calm(w, 2); },
});
export function validateUnrest(w, must, record, int) { const u = w.constitution.unrest; record(u, 'stage since cause spokesman promised risings'); must(int(u.stage, 0, 6) && int(u.since, 0, w.day) && Object.hasOwn(CAUSES, u.cause) && int(u.risings, 0, 1e4), 'unrest'); }
