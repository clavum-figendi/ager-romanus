// The engineer's plan for a decree: where a work would stand, on whose ground, for how many doors, what it costs in coins
// and hands, what it eats every month, and who will thank you for it. Beside it the cheaper way: to mend what is there.
import { tally } from './number-words.js';
import { getBuildings } from './content.js';
import { ahead } from './civil-calendar.js';
import { counted, lower, upper } from './kernel.js';
import { validateCommand } from './sim.js';
import { escapeHTML as e, number as n, whereabouts } from './view.js';
import { worksImpact } from './works-impact.js';
import { days, none, order } from './polity-ui-kit.js';
import { left } from './polity/decrees.js';
import { YEAR } from './polity/state.js';
import { INTERESTS } from './polity/people.js';
import { PURPOSES, purposeOfWork, worksOf } from './polity/purposes.js';
import { mendCost, mendDays, mendable, sites, street } from './polity/plans.js';
import { harvestDay } from './polity/fields.js';

const CREW = 6, both = list => list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : list[0];
/** Who in this town would thank you for a work, and who would not. */
export function thanks(w, type, purpose = purposeOfWork(w, type)) {
  const here = new Set(w.people.map(p => p.interest)), said = sign => Object.entries(PURPOSES[purpose].wanted).filter(([k, v]) => v * sign >= 4 && here.has(k)).sort((a, b) => sign * (b[1] - a[1])).slice(0, 3).map(([k]) => INTERESTS[k]), for_ = said(1), against = said(-1);
  return `${for_.length ? `${upper(both(for_))} will thank you.` : 'Nobody will thank you much.'}${against.length ? ` ${upper(both(against))} will not.` : ''}`;
}
/** The hands a work takes, and what they are missing from. */
function hands(w, time) {
  const reap = (harvestDay(w) - w.day % YEAR + YEAR) % YEAR;
  return `${tally(CREW, 'men')} for ${days(time)}. ${w.labor} are free now${reap < time ? `, and the harvest begins ${ahead(reap)}` : ''}.`;
}
const card = (title, rows, button) => `<article class="pl-plan"><h4>${title}</h4><dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>${button}</article>`;
function newWork(w, d, { building, plots }) {
  const found = plots.find(p => validateCommand(w, { type: 'build', building, tile: p.tile }).ok); if (!found) return null;
  const def = getBuildings(w)[building], impact = worksImpact(w, building, found.tile), t = w.map.tiles[found.tile];
  return card(`${e(def.name)}, ${whereabouts(w.map, t)}`, [
    ['Ground', 'The town’s own'],
    ['Doors', !impact.radius ? 'For the whole town' : found.served ? `${counted(found.served, 'house that has', 'houses that have')} none within reach${impact.coveredHomes.length ? `, and ${counted(impact.coveredHomes.length, 'that has', 'that have')} one` : ''}` : 'Every house near it has one already'],
    ['Price', `About ${tally(n(impact.cost.coins), 'coins')}, of ${n(left(d).coins)} voted`],
    ['Hands', hands(w, def.days)], ['Every month', `${tally(n(impact.monthlyUpkeep), 'coins')} to keep it up`], ['Thanks', e(thanks(w, building))],
  ], order(w, { type: 'build', building, tile: found.tile }, 'Let it here', { hint: 'Two parts of the day' }));
}
function repair(w, d, t) {
  const def = getBuildings(w)[t.building.type], state = t.building.condition;
  return card(`Mend the ${e(lower(def.name))}, ${whereabouts(w.map, t)}`, [
    ['State', state < 25 ? 'Nobody can use it' : state < 50 ? 'Cracked and leaking' : 'Worn, and still in use'], ['Price', `${tally(n(mendCost(w, t)), 'coins')}. A new one costs ${n(def.cost)}`],
    ['Hands', `A mason and his boy for ${days(mendDays(t))}`], ['Every month', 'No more than now'], ['Thanks', 'Few people notice a roof that does not leak.'],
  ], order(w, { type: 'polity.mend', decree: d.id, tile: t.id }, 'Send the mason'));
}
/** What the engineer lays before you for a decree that you carry out yourself. */
export function plans(w, d) {
  if (d.mend) return `<p>The mason is at work on the ${e(getBuildings(w)[w.map.tiles[d.mend.tile].building?.type]?.name.toLowerCase() ?? 'building')}. He needs ${days(Math.max(1, d.mend.until - w.day))} more.</p>`;
  const works = worksOf(w, d.terms.purpose), { place } = d.terms, cards = [];
  if (d.terms.purpose === 'streets') {
    const plots = street(w); if (!plots.length) return none('Every house has a street to the forum.');
    cards.push(card('A street to the nearest house without one', [['Ground', 'The town’s own'], ['Length', plots.length === 1 ? 'One plot' : `${tally(n(plots.length), 'plots')}`], ['Hands', 'Laid by those who owe the town their days'], ['Thanks', e(thanks(w, 'road', 'streets'))]], order(w, { type: 'polity.carry', decree: d.id, quantity: 0 }, 'Lay it', { hint: 'One part of the day' })));
  } else {
    // First what was voted for a plot; the yards decree then has no other choice.
    const voted = place && newWork(w, d, { building: place.building, plots: [place] }); if (voted) cards.push(voted);
    else if (!place || PURPOSES[d.terms.purpose].works) cards.push(...sites(w, works, left(d).coins).map(s => newWork(w, d, s)).filter(Boolean).slice(0, 2));
    const worn = mendable(w, works); if (worn && mendCost(w, worn) <= left(d).coins) cards.push(repair(w, d, worn));
  }
  return `<div class="pl-plans"><h4>The engineer’s plan</h4>${cards.length ? cards.join('') : none('He has found no site that this money would pay for.')}<p class="fine-print">Or choose the work and the site yourself on the map.</p></div>`;
}
