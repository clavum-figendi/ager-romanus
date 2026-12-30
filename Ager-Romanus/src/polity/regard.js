import { rulesOf } from '../civic-engine.js';
// What is said of a town elsewhere, and what follows from it. Families came to a place that fed, watered and judged them
// fairly, and left one that did not: in 187 the Latin towns complained that 12,000 of their people had moved to Rome
// (Livy 39.3), in 177 that their towns and fields would soon be empty (41.8); Cosa had to ask for new settlers twice.
// The eight things looked at come from the campaign as it stands. Their weights are game values.
import { counted } from '../kernel.js';
import { tally } from '../number-words.js';
import { fit, holdersOf, isOffice, affairs, personOf, you } from './state.js';
import { mandateHolder } from './mandate-holder.js';
import { poorFood, sources, standing, WELL_SERVES } from './purposes.js';
import { waterOf, waterText } from '../water-measure.js';
import { holdsAgainst } from './fates.js';
import { openDecrees } from './decrees.js';
import { produceCommodity } from '../logistics.js';
/** What is said of those who left: another thing from quarter to quarter. */
const GONE = Object.freeze([', to Rome or to their kin.', '. They sold the bed first, and the hens last.', '. The doors are tied shut with string, as if they meant to come back.']);
import { reconcileSociety } from '../society.js';

const YEAR = 360;
const share = (part, whole) => whole > 0 ? Math.min(100, Math.floor(part * 100 / whole)) : 100;
/** How much of the town has water within reach, in the hundred. */
export const watered = w => waterOf(w).share;
const poor = w => w.cohorts.slice(0, 2);
const threatened = w => !!w.living.war || w.settlement.world.threats.length > 0;
/** Each thing said, with its weight, how it stands (0 to 100), and the decree that would mend it. From `plain` upwards, 60 unless given, its words complain of nothing. */
export const TALK = Object.freeze([
  { id: 'bread', name: 'Bread', weight: 3, purpose: 'store', value: w => fit(poorFood(w), 0, 100), text: w => `The poorer half eats ${Math.min(100, poorFood(w))}% of what it needs.` },
  { id: 'justice', name: 'Fair dealing', weight: 3, purpose: null, plain: 40, value: w => w.constitution.justice, text: w => w.constitution.justice >= 65 ? 'A poor man gets a hearing here.' : w.constitution.justice >= 40 ? 'Judgements are like those anywhere.' : 'It is said that everything here has a price.' },
  { id: 'water', name: 'Water', weight: 2, purpose: 'water', value: watered, text: w => waterText(waterOf(w)) },
  { id: 'debt', name: 'Debts', weight: 2, purpose: 'relief', value: w => { const owed = poor(w).reduce((n, c) => n + c.debt, 0); return 100 - share(owed, owed + poor(w).reduce((n, c) => n + c.wealth, 0) || 1); }, text: w => { const owed = poor(w).reduce((n, c) => n + c.debt, 0); return owed ? `The poorer half owes ${tally(owed.toLocaleString('en'), 'coins')}.` : 'The poorer half owes nothing.'; } },
  { id: 'quiet', name: 'Quiet streets', weight: 2, purpose: null, value: w => 100 - w.constitution.unrest.stage * 16, text: w => w.constitution.unrest.stage ? 'There is talk against those who govern.' : 'Nobody gathers at night.' },
  { id: 'safety', name: 'Safety', weight: 2, purpose: 'walls', value: w => { const held = fit(holdsAgainst(w, standing), 0, 100); return threatened(w) ? held : Math.max(70, held); }, text: w => threatened(w) ? 'There is war about, and people look at the walls.' : 'No enemy is near.' },
  { id: 'market', name: 'Market and stores', weight: 1, purpose: 'trade', value: w => 30 + (standing(w, ['market', 'macellum']) ? 40 : 0) + (standing(w, ['granary']) ? 30 : 0), text: w => `${standing(w, ['market', 'macellum']) ? 'There is a market place' : 'There is no market place'}, and ${standing(w, ['granary']) ? 'a public granary' : 'no public granary'}.` },
  { id: 'gods', name: 'Gods and feasts', weight: 1, purpose: 'feast', value: w => (standing(w, ['temple']) ? 50 : 20) + (w.day - w.lastFestival <= YEAR ? 50 : 10), text: w => w.day - w.lastFestival <= YEAR ? 'A public feast was kept within the year.' : 'No public feast was kept this year.' },
]);
const WEIGHT = TALK.reduce((n, t) => n + t.weight, 0);
/** Everything said today, worst first. */
export const talk = w => TALK.map(t => ({ id: t.id, name: t.name, weight: t.weight, purpose: t.purpose, plain: t.plain ?? 60, value: t.value(w), text: t.text(w) })).sort((a, b) => a.value - b.value || b.weight - a.weight);
/** Two parts the whole, one part the worst of the things nobody can do without: a town with bread and no water is a town without water. */
export function regardOf(w) { let sum = 0, worst = 100; for (const t of TALK) { const v = t.value(w); sum += v * t.weight; if (t.weight > 1) worst = Math.min(worst, v); } return rulesOf(w).civic_regard(sum, WEIGHT, worst); }
export const WORDS = Object.freeze([[84, 'People speak of it as far as Rome'], [73, 'A good place to live'], [62, 'A town like others'], [50, 'Some think of leaving'], [0, 'Whoever can leave does']]);
export const regardWord = v => WORDS.find(([least]) => v >= least)[1];

/** The person who sees to an affair day by day: your deputy or you where the office is yours, else its holder. */
export function overseer(w, affair) {
  const list = affairs(w)[affair].carryOut.filter(id => isOffice(w, id)).flatMap(id => holdersOf(w, id)).map(h => h.holder), id = list.find(p => p !== you(w)) ?? list[0];
  return list.includes(you(w)) ? mandateHolder(w, affair) ?? personOf(w, you(w)) : personOf(w, id);
}
export const SKILL = Object.freeze({ lease: 'law', market: 'trade', justice: 'law', works: 'building', spend: 'law' });
/** How much of what is due comes in through somebody's hands, in the hundred. A greedy man loses more of it than a slow one. */
export const yieldOf = (w, affair) => yieldBy(overseer(w, affair), affair);
/** The same for whoever might see to it. */
export function yieldBy(p, affair) {
  if (!p) return 70;
  return fit(72 + Math.floor(p.skills[SKILL[affair]] * 2 / 5) + (p.traits.includes('greedy') ? -22 : p.traits.includes('idle') ? -14 : p.traits.includes('honest') || p.traits.includes('careful') ? 6 : 0), 40, 115);
}
/** A decision heard about. A fair one is expected and earns little, unless somebody took the trouble to go and look; an unfair one travels. */
export const judged = (w, fair, seen) => { w.constitution.justice = fit(w.constitution.justice + (fair > 0 ? seen ? 5 : 1 : fair * 5), 0, 100); };
/** Whether people with some money build here of their own accord: lots are marked out under a decree, and the town is worth it. */
export const lotsOpen = w => !!w.constitution && w.constitution.regard.now >= 62 && openDecrees(w, 'lease', 'plots').length > 0;
/** How newcomers answer, in the hundred of the ordinary: nobody comes to a bad place, twice as many to a good one. */
export const drawn = w => w.constitution ? fit((w.constitution.regard.now - 52) * 4, 0, 200) : 100;

const FULL = 240, WAGES = 20;
/** The town's woodcutters and quarrymen, while a decree pays them: more where wood and stone are near, and under a man who knows the work. */
export function yardsMonth(w) {
  const d = openDecrees(w, 'works', 'yards').find(d => !d.terms.place); if (!d) return; const paid = Math.min(WAGES, d.budget - d.spent, w.treasury); if (paid < WAGES) return;
  const near = { timber: 'forest', stone: 'hill' }, found = new Set(w.map.tiles.map(t => t.terrain)); w.treasury -= paid; d.spent += paid; w.cohorts[0].wealth += paid;
  for (const [good, land] of Object.entries(near)) { const q = Math.min(Math.max(0, FULL - w[good]), Math.floor((found.has(land) ? 26 : 14) * yieldOf(w, 'works') / 100)); w[good] += q; produceCommodity(w, good, q); }
}
/** At the turn of a month: what is said is taken down, and those who have had enough go. */
export function regardMonth(w, ctx) {
  const g = w.constitution, r = g.regard; r.now = regardOf(w); g.justice += Math.sign(50 - g.justice);
  const gone = Math.floor(w.population * Math.max(0, 60 - r.now) / 1600); if (!gone) return; let left = 0;
  reconcileSociety(w);
  for (const c of w.cohorts.slice(0, 3)) {
    // Only people who may go: the largest household group of the stratum that is not enslaved, each with his share of its purse.
    const g = w.society.groups.filter(x => x.cohort === c.id && x.legalCondition !== 'enslaved').sort((a, b) => b.count - a.count || a.id.localeCompare(b.id))[0], n = g ? Math.min(Math.floor(gone * c.count / Math.max(1, w.population)) + (c.id ? 0 : 1), Math.max(0, g.count - 5)) : 0; if (n < 1) continue;
    const purse = Math.floor(g.wealth * n / g.count); for (const x of [g, c, w.society.aggregate.find(a => a.id === c.id)]) { x.count -= n; x.wealth -= purse; } left += n;
  }
  if (!left) return; r.went += left; g.left += Math.ceil(left / 4);
  ctx.refresh(); if (w.day % 90 === 0) { const worst = talk(w)[0]; ctx.report('population', 'Families leave the town', `${counted(r.went, 'person has', 'people have')} gone since the new year${GONE[w.day / 90 % GONE.length]} ${worst.name}: ${worst.text}`, 'significant'); }
}
/** The year in a few lines, on the first of March. */
export function regardYear(w, ctx) {
  const r = w.constitution.regard, list = talk(w), best = list.at(-1), worst = list[0], more = w.population - r.people, trend = r.now - r.was;
  if (w.day) ctx.report('population', `The year: ${regardWord(r.now).replace(/^./, x => x.toLowerCase())}`, `${tally(w.population, 'people')} live in the town, ${more ? `${Math.abs(more)} ${more > 0 ? 'more' : 'fewer'} than a year ago` : 'as many as a year ago'}. ${r.went ? `${r.went} went away for good. ` : ''}${Math.abs(trend) < 3 ? 'Little has changed in what is said of it.' : trend > 0 ? 'More good is said of it than last year.' : 'Less good is said of it than last year.'} Best: ${best.name.toLowerCase()}. Worst: ${worst.name.toLowerCase()}. ${worst.text}`, 'significant');
  w.constitution.regard = { now: r.now, was: r.now, went: 0, people: w.population };
}
/** Every town that was lived in had some water: three people in five are served on the first day, however few wells the map shows. */
export function seedRegard(w) { w.constitution.springs = Math.max(0, Math.floor(w.population * 3 / 5) - sources(w) * WELL_SERVES); const now = regardOf(w); w.constitution.regard = { now, was: now, went: 0, people: w.population }; }
export function validateRegard(w, must, record, int) { const { regard: r, justice } = w.constitution; record(r, 'now was went people'); must(int(r.now, 0, 100) && int(r.was, 0, 100) && int(r.went, 0, 1e6) && int(r.people, 0, 1e6) && int(justice, 0, 100) && int(w.constitution.springs, 0, 1e6), 'regard'); }
