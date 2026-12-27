import { civicEngine } from '../civic-engine.js';
// What a harvest is made of. Every district has four fields of different ground; their soil, drainage, slope and
// distance, the year's rain and what was done with them explain the crop. Some are yours: walk them, ask why one failed,
// leave written instructions, and see next year whether they were followed. Figures are game values.
import { roll } from '../kernel.js';
import { HOUSE, YEAR, fit } from './state.js';
import { mandateHolder } from './mandate-holder.js';

/** Plans that put trees or vines in the ground, and the years until they bear. */
const PLANTED = Object.freeze({ vines: 3, olives: 7 });

/**
 * The day the district farms reap, counted from 1 March. Africa and Greece begin in late May, Italy in June, the Po plain at
 * the end of it, the mountains and Gaul in July (general; the days of each place are inferred from its climate).
 */
const HARVEST = Object.freeze({ carthage: 85, corinth: 90, carteia: 92, agyrium: 100, palma: 98, brundisium: 100, paestum: 105, tarraco: 108, puteoli: 108, narbo: 112, cosa: 116, ostia: 114, fregellae: 120, placentia: 124, aquileia: 126, sinope: 130, lugdunum: 134, 'alba-fucens': 142 });
export const harvestDay = w => HARVEST[w.geography?.placeId] ?? 115;
export const untilHarvest = w => { const n = harvestDay(w) - w.day % YEAR; return n > 0 ? n : n + YEAR; };
/** What may be written to a steward: what it does this year, and what it does to the ground. */
export const PLANS = Object.freeze({
  careful: { name: 'Sow two parts, rest the third', text: 'What a careful steward does by himself.', now: 0, soil: 0, drain: 0, coins: 0 },
  full: { name: 'Sow all of it', text: 'More this year, and tired ground after.', now: 22, soil: -7, drain: 0, coins: 0 },
  rest: { name: 'Let it lie, and graze it', text: 'Little this year. The ground recovers.', now: -55, soil: 10, drain: 0, coins: 0 },
  dung: { name: 'Beans and dung', text: 'Cartage from the town’s stables, and a row of beans to plough in.', now: 5, soil: 5, drain: 0, coins: 12 },
  ditch: { name: 'Cut ditches', text: 'Work in the wet months. The low end stops drowning.', now: -4, soil: 0, drain: 18, coins: 18 },
  vines: { name: 'Plant vines', text: 'Nothing for three years, then grapes every autumn.', now: 0, soil: 0, drain: 0, coins: 45 },
  olives: { name: 'Plant olives', text: 'Nothing for seven years. Your sons will thank you, every second winter.', now: 0, soil: 0, drain: 0, coins: 60 },
});
const GROUND = Object.freeze([['the bottom land', 14, -28, 4, 0], ['the middle field', 4, 0, 12, 0], ['the terraces', -8, 18, 34, 1], ['the stony end', -16, 10, 22, 2]]);
export const fieldName = f => GROUND[f.kind][0];
export function seedFields(w) {
  for (const d of w.country) d.fields = GROUND.map(([, soil, drain, slope, far], kind) => ({ kind, tenure: kind === 1 && d.id < 2 || kind === 2 && d.id === 0 ? 'yours' : ['farms', 'farms', 'tenants', 'estate'][(kind + d.id) % 4], soil: 92 + soil + roll(w, 'field-soil', d.id * 4 + kind, 25), drain: fit(56 + drain + roll(w, 'field-drain', d.id * 4 + kind, 29), 10, 95), slope: slope + roll(w, 'field-slope', d.id * 4 + kind, 8), far, plan: 'careful', asked: 0, kept: true, planted: null, last: null }));
}
/** How wet the growing season was: below nought is dry. One roll for each year, leaning with the climate of the campaign. */
export const rain = (w, year = Math.floor(w.day / YEAR)) => roll(w, 'season-rain', year, 61) - 30 + ({ dry: -12, wet: 12 }[w.options.climate] ?? 0);
const REASONS = ['Nothing went badly wrong.', 'The low end stood under water.', 'The slope dried out before the ears filled.',
  'It is far and steep, and the carts came late.', 'There were not enough hands in the dry week.', 'The ground is tired.', 'It was resting.'];
/** What a field bears, in the hundred of an ordinary one, and why it bore no more. Pure: the panel and the reaping both read it. */
export function bearing(w, f, { wet = rain(w), hands = 100 } = {}) {
  const plan = PLANS[f.plan], young = f.planted !== null && w.day - f.planted < PLANTED[f.plan] * YEAR;
  if (young) return { yield: 0, why: `The ${f.plan} are still young.` };
  const rules = civicEngine(w)?.rules;
  if (rules) {
    const result = rules.civic_field(f.soil, f.drain, f.slope, f.far, f.kept ? plan.now : 0, wet, hands);
    return { yield: result & 255, why: REASONS[result >> 8] };
  }
  const drowned = wet > 0 ? Math.trunc(wet * (100 - f.drain) / 60) : 0, parched = wet < 0 ? Math.trunc(-wet * (f.slope + 14) / 58) : 0, carting = f.far * 4 + (f.slope >> 3), idle = Math.trunc((100 - hands) / 2), tired = Math.max(0, 100 - f.soil);
  const losses = [drowned, parched, carting, idle, tired, -Math.min(0, f.kept ? plan.now : 0)];
  const worst = Math.max(...losses);
  return { yield: fit(f.soil + (f.kept ? plan.now : 0) - drowned - parched - carting - idle, 5, 160),
    why: REASONS[worst > 7 ? losses.indexOf(worst) + 1 : 0] };
}
/** A district's crop in the hundred of an ordinary one: its four fields together. */
export const districtYield = (w, d, hands) => Math.floor(d.fields.reduce((n, f) => n + bearing(w, f, { hands }).yield, 0) / d.fields.length);
/** After the reaping: what each field bore is written down and the ground is changed by how it was used. Returns the measures your own corn fields bore; vines and olives have their own seasons (estate.js). */
export function reap(w, d, hands) {
  let corn = 0;
  for (const f of d.fields) {
    const b = bearing(w, f, { hands }), plan = PLANS[f.kept ? f.plan : 'careful']; f.last = { day: w.day, yield: b.yield, why: b.why, plan: f.plan, kept: f.kept };
    f.soil = fit(f.soil + plan.soil, 45, 130); f.drain = fit(f.drain + plan.drain, 10, 95);
    if (f.tenure === 'yours' && f.planted === null) corn += Math.floor(b.yield * 22 / 100);
    if (f.plan === 'ditch' && f.kept) f.plan = 'careful';
  }
  return corn;
}
/** In autumn the instructions are carried out, or not: a good man keeps them, a bad one has reasons, and with nobody in charge it is a matter of luck. */
export function sowing(w, ctx) {
  const steward = mandateHolder(w, 'estate') ?? w.people.find(p => p.household === HOUSE && p.roles.includes('steward')) ?? null, able = steward ? steward.skills.farming + (steward.traits.includes('careful') || steward.traits.includes('honest') ? 25 : 0) - (steward.traits.includes('idle') ? 30 : 0) : 10; const slack = [];
  for (const d of w.country) for (const f of d.fields) if (f.tenure === 'yours') {
    f.kept = f.plan === 'careful' || roll(w, 'instruction', w.day + d.id * 4 + f.kind, 100) < able + 25;
    if (!f.kept) slack.push(`${fieldName(f)} in ${d.name}`); else { if (PLANS[f.plan].coins) ctx.pay(w, PLANS[f.plan].coins); if (!PLANTED[f.plan]) f.planted = null; else if (f.planted === null) f.planted = w.day; }
  }
  if (slack.length) ctx.report('agriculture', 'Instructions not followed', `${steward ? steward.name : 'The hands'} did otherwise with ${slack.join(' and ')}: the oxen were lame, or the letter came late.`);
}
export const FIELD_ORDER = {
  syntax: (c, keys, int) => keys(c, 4) && int(c.district, 0, 15) && int(c.field, 0, 3) && Object.hasOwn(PLANS, c.plan), parts: () => 0,
  issue: (w, c, no) => { const f = w.country[c.district]?.fields[c.field]; return !f ? no('NOT_ASKED', 'There is no such field.') : f.tenure !== 'yours' ? no('NOT_ASKED', 'It belongs to somebody else.') : f.plan === c.plan ? no('BLOCKED', 'That is the instruction already.') : f.planted !== null && w.day - f.planted < 3 * YEAR ? no('BLOCKED', `The ${f.plan} are in the ground.`) : null; },
  run(w, c, ctx) { const d = w.country[c.district], f = d.fields[c.field]; f.plan = c.plan; f.asked = w.day; ctx.known('farmer', 1); ctx.report('agriculture', `Written for ${fieldName(f)} in ${d.name}`, `${PLANS[c.plan].name}. You will see after the harvest whether it was done.`); },
};
export function validateFields(w, must, record, int) {
  for (const d of w.country) { must(Array.isArray(d.fields) && d.fields.length === GROUND.length, 'fields'); for (const [i, f] of d.fields.entries()) { record(f, 'kind tenure soil drain slope far plan asked kept planted last'); must(f.kind === i && int(f.soil, 0, 200) && int(f.drain, 0, 100) && int(f.slope, 0, 100) && Object.hasOwn(PLANS, f.plan) && (f.planted === null || int(f.planted, 0, w.day)), 'field'); } }
}
