// How a town or a house is lost. Never by one roll, never by one raid, never by an election: at least two earlier
// failures stand in the record first, each has reached you as a person or a letter, and the end names its causes.
import { tally } from '../number-words.js';
import { roll } from '../kernel.js';
import { builtTiles, touchBuilt } from '../built.js';
import { YEAR, fit, nameOf, personOf, recordOf, yearNow, you } from './state.js';
import { changeTie } from './people.js';
import { HOUSE } from './state.js';
import { sumHouseholds } from './purposes.js';
import { newEstate } from './estate.js';
import { recent } from './kit.js';
import { whyHungry } from './bread.js';

const strikes = (w, kind) => w.fate.warnings.filter(x => x.kind === kind);
/** A visible failure, once in a hundred days for each kind. The second or third makes the end possible. */
export function warn(w, kind, title, text, ctx, person = null) {
  if (strikes(w, kind).some(x => w.day - x.day < 100)) return; w.fate.warnings.push({ kind, day: w.day, text: title, person });
  if (w.fate.warnings.length > 24) w.fate.warnings.shift();
  ctx.report('politics', title, text, 'urgent');
}
export function fall(w, what, kind, text, ctx) {
  if (w.fate[what]) return; const past = w.fate.warnings.filter(x => x.kind === kind);
  w.fate[what] = { kind, day: w.day, text, causes: past.map(x => x.text).slice(-4), people: [...new Set(past.map(x => x.person).filter(Boolean).map(id => nameOf(w, id)))].slice(0, 4) };
  ctx.report('politics', what === 'town' ? 'The town is lost' : 'The house is ruined', text, 'urgent');
}
export const FATES = Object.freeze({ sacked: 'The town was sacked', emptied: 'The town emptied', dissolved: 'Rome ended its self-rule', bankrupt: 'The house is bankrupt', condemned: 'You were condemned', exile: 'You went into exile', rising: 'The town rose and was broken', extinct: 'The line has ended' });
/** Whoever is left of a ruined house may live on under somebody else’s roof. */
export const mayGoOn = w => !w.fate.over && (w.fate.house && !w.fate.town ? w.settlement.realm.house.members.some(m => m.id !== w.settlement.realm.house.head) : !!w.fate.town && !w.fate.house);
export function goOn(w, ctx) {
  const h = w.settlement.realm.house, f = w.fate;
  if (f.house) {
    if (['condemned', 'exile'].includes(f.house.kind) || h.members.find(m => m.id === h.head)?.sex === 'm') { h.members = h.members.filter(m => m.id !== h.head); const next = [...h.members].sort((a, b) => (b.sex === 'm') - (a.sex === 'm') || a.born - b.born || a.id - b.id)[0]; if (next) { h.head = next.id; next.tie = 'head'; } ctx.syncHouse(w); }
    if (f.house.kind === 'bankrupt') seize(w);
    const p = personOf(w, you(w)); if (p) p.standing = 30; w.constitution.convictions = 0; f.past.push(f.house); f.house = null; f.warnings = f.warnings.filter(x => !['bankrupt', 'condemned', 'extinct'].includes(x.kind));
    const roof = w.people.filter(x => x.roles.includes('candidate')).sort((a, b) => (b.ties[HOUSE] ?? 0) - (a.ties[HOUSE] ?? 0) || a.id.localeCompare(b.id))[0]; changeTie(roof, HOUSE, 10);
    ctx.report('politics', 'Under another roof', `${p?.name ?? 'The heir'} is received by ${roof?.name ?? 'a friend'}, and sits below his sons at table.`, 'significant');
  } else if (f.town) {
    // The survivors go to Rome and ask to refound it.
    f.past.push(f.town); f.town = null; f.warnings = []; w.settlement.realm.rome.influence = Math.trunc(w.settlement.realm.rome.influence / 2); w.treasury += 600; w.grain += 800; w.stats.grainLedger.imports += 800; w.constitution.arrivals.country += 80; w.constitution.arrivals.town += 20;
    ctx.report('politics', 'You lead the survivors to Rome', 'The senate hears you on the ninth day. There will be new families in the spring.', 'urgent');
  }
}
/** Everything goes with the estate: fields, press, shops, and the people who had no say in any of it. */
function seize(w) {
  for (const d of w.country) for (const f of d.fields) if (f.tenure === 'yours') Object.assign(f, { tenure: 'estate', planted: null, plan: 'careful', kept: true });
  const held = new Set(w.familia.members.map(m => m.person)); w.people = w.people.filter(p => !held.has(p.id)); w.familia.members = []; w.familia.deputy = null;
  w.constitution.estate = newEstate(); const g = w.society.groups.find(x => x.id === w.society.actors.find(a => a.id === w.society.player).group); w.cohorts[g.cohort].debt -= g.debt; w.society.aggregate[g.cohort].debt -= g.debt; g.debt = 0;
}
export function end(w) { w.fate.over = true; }

/** What the town can set against an army: its ditch or walls, its men, and what others think of it. */
export const holdsAgainst = (w, standing) => 12 * Math.min(6, standing(w, ['wall'])) + 14 * Math.min(3, standing(w, ['tower'])) + 12 * Math.min(2, standing(w, ['barracks'])) + Math.trunc(w.settlement.realm.garrison / 3) + 6 * w.constitution.ditch + Math.trunc(w.settlement.world.repute / 4) + 5 * w.settlement.realm.peoples.filter(p => p.stance === 'ally').length + (w.settlement.realm.reliefUntil > w.day ? 30 : 0);
/** A town where nobody has done anything has three towers, a sleepy guard and at best a ditch dug in the last month by then: between 40 and 92 in eleven seeds of twelve. One that has been made ready has 123 and more. */
const NEEDED = Object.freeze({ easy: 60, normal: 105, hard: 120 });
/** Placentia, 200 BCE (Livy 31.10): plundered and mostly burned, barely two thousand people left in the ruins. A town made ready may keep the Gauls out; the record is then diverged from, and the chronicle says so. */
export function sack(w, ctx, standing) {
  const need = NEEDED[w.options.difficulty ?? 'normal'], ready = w.constitution.readied, have = holdsAgainst(w, standing), foe = 'Hamilcar and the Gauls'; w.constitution.readied = null;
  if (ready === 'buy' && roll(w, 'bought', w.day, 100) < 55) { w.constitution.diverged.push({ day: w.day, text: 'Placentia bought itself free in 200. Livy has it sacked and burned (31.10).' }); ctx.report('region', 'They take the money', `${foe} drive your oxen away over the ford and burn somebody else. This departs from the record: Livy has the town sacked and burned (31.10).`, 'urgent'); return; }
  // Whoever went over the river in time is alive.
  const lost = ready === 'leave' ? 6 : 1;
  if (have >= need) { w.settlement.world.repute = fit(w.settlement.world.repute + 15, 0, 100); w.constitution.diverged.push({ day: w.day, text: 'Placentia held in 200. Livy has it sacked and burned (31.10).' }); ctx.report('region', 'Placentia holds', `${foe} go round the walls for eleven days and cross the river to Cremona. This departs from the record: Livy has the town sacked and burned (31.10).`, 'urgent'); return; }
  const before = w.population, burnt = burn(w, 65, need - have);
  for (const c of w.cohorts) { const n = Math.floor(c.count * 2 / (3 * lost)); c.count -= n; c.wealth = Math.floor(c.wealth / 3); c.inventory = Math.floor(c.inventory / 4); }
  for (const d of w.country) { for (const k of Object.keys(d.households)) d.households[k] -= Math.floor(d.households[k] / (2 * lost)); d.grain = Math.floor(d.grain / 5); d.mood = 15; }
  w.stats.grainLedger.losses += w.grain - Math.floor(w.grain / 5); w.stats.losses += w.grain - Math.floor(w.grain / 5); w.grain = Math.floor(w.grain / 5); w.treasury = Math.floor(w.treasury / 5);
  const dead = w.people.filter(p => !/^[hr]/.test(p.id) && !p.roles.includes('roman') && roll(w, 'sack-person', p.id, 3 * lost) === 0); w.people = w.people.filter(p => !dead.includes(p));
  w.constitution.arrivals.town += Math.floor(before / 24); w.constitution.arrivals.country += Math.floor(before / 12);   // Livy 31.21: about two thousand freeborn captives were brought back
  ctx.refresh();
  w.fate.warnings.push({ kind: 'sacked', day: w.day, text: `The town was taken with ${have} to set against ${need}`, person: null });
  ctx.report('region', 'Placentia is sacked', `${foe} have plundered and burned it: ${burnt} buildings are gone, and of ${tally(before, 'people')} in the town ${w.population} are left. ${ready === 'leave' ? 'Most of them had gone over the river in time, and watched it from there.' : have < 20 ? 'There was no wall worth the name.' : 'The walls were not enough.'} (Livy 31.10.) Captives will be brought back when the praetor has beaten them (31.21).`, 'urgent');
  if (strikes(w, 'sacked').length >= 3) fall(w, 'town', 'sacked', 'Hamilcar’s Gauls took a town that nobody had made ready.', ctx);
}
/** Fire goes through a share of the buildings, private and public. */
function burn(w, share, worse) {
  let n = 0; const ids = new Set();
  for (const t of builtTiles(w)) if (!['forum', 'farm', 'annex', 'necropolis', 'quarry', 'mine', 'claypit', 'pasture', 'forester'].includes(t.building.type) && t.owner !== 'sacred' && roll(w, 'sack-tile', t.id, 100) < Math.min(85, share + Math.trunc(worse / 4))) { ids.add(t.id); n++; }
  raze(w, ids); return n;
}
/** Takes buildings off the ground with everything that points at them: annexes, work in hand, dedications. */
export function raze(w, ids) {
  for (const t of w.map.tiles) if (t.building?.type === 'annex' && ids.has(t.building.of)) t.building = null;
  for (const t of w.map.tiles) if (ids.has(t.id)) t.building = null;
  w.queue = w.queue.filter(e => !(e.type === 'construction' && ids.has(e.data.tile))).sort((a, b) => a.day - b.day || a.phase - b.phase || a.priority - b.priority || a.seq - b.seq);
  w.settlement.realm.dedications = w.settlement.realm.dedications.filter(d => !ids.has(d.tile));
  touchBuilt(w);
}

/** The monthly look at what is failing. */
export function fateMonth(w, ctx, standing) {
  const f = w.fate, g = w.constitution, purse = ctx.purse(w).wealth, debts = ctx.purse(w).debt, year = yearNow(w);
  if (f.town || f.house) return;
  // The house
  if (purse < 25 && debts > 300) { warn(w, 'bankrupt', 'A creditor at the door', `Your house owes ${tally(debts, 'coins')} and has ${purse}. He is polite today.`, ctx); if (strikes(w, 'bankrupt').length === 2 && !recent(w, 'creditors', 500)) ctx.open('creditors', {}); if (strikes(w, 'bankrupt').length >= 3) fall(w, 'house', 'bankrupt', 'The land was sold in lots before the temple, to people you had dined with. Those who served your house were sold with it, and you could do nothing for them.', ctx); }
  if (!w.settlement.realm.house.members.some(m => m.id !== w.settlement.realm.house.head && m.sex === 'm') && w.day % YEAR === 0) warn(w, 'extinct', 'There is no heir', 'If you die tomorrow, the name dies with you. A kinsman could be adopted.', ctx);
  // The town
  const full = Math.max(g.peak, w.population); g.peak = full;
  if (w.population * 5 < full * 2) { warn(w, 'emptied', 'Shuttered doors', `Of ${tally(full, 'people')} who once lived here, ${w.population} are left. Those who are leaving tell nobody.`, ctx); if (strikes(w, 'emptied').length === 2 && !recent(w, 'empty-town', 500)) ctx.open('empty-town', {}); if (strikes(w, 'emptied').length >= 3 && w.population * 4 < full) fall(w, 'town', 'emptied', 'The last families went before the winter. Rome was not asked in time for others.', ctx); }
  if (recordOf(w).status === 'latin-colony' && w.settlement.world.arrears >= 2) { warn(w, 'dissolved', 'Rome has a list', 'The town is on it, for men and money that it owes. In 204 the twelve that had refused were made to give double (Livy 29.15).', ctx); if (strikes(w, 'dissolved').length === 2 && !recent(w, 'rome-list', 500)) ctx.open('rome-list', {}); if (strikes(w, 'dissolved').length >= 4 && w.settlement.world.arrears >= 3 && w.settlement.realm.rome.influence < 5) fall(w, 'town', 'dissolved', 'A praetor read out the senate’s decree in your own forum. The magistrates laid down their seats, and he took the keys.', ctx); }
  if (recordOf(w).id.startsWith('fregellae') && year === 125 && w.day % YEAR === 210) {
    if (w.settlement.realm.rome.influence >= 45) { g.diverged.push({ day: w.day, text: 'Fregellae did not rise in 125. The sources have it revolt and razed.' }); ctx.report('politics', 'Fregellae does not rise', 'Those who wanted to fight were outvoted. This departs from the record: in 125 the town rebelled and was razed.', 'urgent'); }
    else { f.warnings.push({ kind: 'dissolved', day: w.day, text: 'Rome refused the allies its citizenship', person: null }); fall(w, 'town', 'dissolved', 'The town rose, was betrayed by one of its own, and was razed by the praetor Opimius.', ctx); }
  }
}
/** Hunger, step by step: rumour, hoarding, tools and beasts sold, seed eaten, debt, flight, death, a failed sowing. Each step leaves something behind. */
export const FAMINE = Object.freeze(['', 'There is talk about the price of bread.', 'Some houses are buying more than they eat.', 'Oxen and ploughs are for sale, and nobody asks why.', 'Seed corn is being ground.', 'Farms are pledged for a month of bread.', 'Families are on the road.', 'The old are dying first.', 'Fields lie unsown.']);
export function famineMonth(w, ctx) {
  const poor = w.society.groups.filter(g => g.cohort < 2), n = poor.reduce((a, g) => a + g.count, 0), food = n ? Math.floor(poor.reduce((a, g) => a + g.food * g.count, 0) / n) : 100, bare = w.country.filter(d => d.grain < sumHouseholds(d) * 3).length, g = w.constitution, worse = food < 55 || bare * 2 > w.country.length;
  const next = fit(g.famine + (worse ? 1 : food > 75 ? -1 : 0), 0, 8); if (next > g.famine) {
    ctx.report('population', ['', 'Talk in the market', 'Buyers with too many sacks', 'Oxen for sale', 'Seed in the mill', 'Farms are pledged', 'Families on the road', 'The old are dying', 'Unsown fields'][next], `${FAMINE[next]}${next === 2 || next === 4 ? ` ${whyHungry(w)}` : ''}`, next >= 4 ? 'urgent' : 'significant');
    if (next === 3) for (const h of w.herds) h.count -= Math.floor(h.count / 8);
    if (next === 4) for (const d of w.country) d.grain += Math.floor(sumHouseholds(d) * 2);
    if (next === 5) for (const d of w.country) d.debt += sumHouseholds(d) * 6;
    if (next === 6) for (const d of w.country) { const q = Math.floor(d.households.settlers / 10) + Math.floor(d.households.tenants / 10); d.households.settlers -= Math.floor(d.households.settlers / 10); d.households.tenants -= Math.floor(d.households.tenants / 10); g.left += q; }
    if (next === 7) { const c = w.cohorts[1]; c.count -= Math.floor(c.count / 14); ctx.refresh(); }
    if (next === 8) { w.constitution.unsown = w.day + YEAR; warn(w, 'emptied', 'A failed sowing', 'There was nothing to sow with.', ctx); }
  }
  g.famine = next;
}
