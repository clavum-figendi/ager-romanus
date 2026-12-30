// Bread at a glance: who eats, where the grain lies, and how long it lasts, month by month up to the harvest that ends the want.
import { foresight } from './polity/foresight.js';
import { untilHarvest } from './polity/fields.js';
import { harbourOf } from './seaways.js';
import { ico } from './icons.js';
import { date } from './polity-ui-kit.js';
import { tally } from './number-words.js';
import { escapeHTML as e, number as n } from './view.js';

const MONTH = 30, YEAR = 360, SHOWN = 13, FED = 75;
/** Where the grain of the country lies, by who holds it. */
const HELD = Object.freeze({ store: 'Town store', farms: 'The farms', estates: 'The estates', jars: 'Houses in town' });

/** Everybody who eats in the town, with how much of what they need they get. Of the hungry, whether it is the money that they lack. */
function eaters(w, { text }) {
  const groups = w.society.groups.filter(g => g.count).sort((a, b) => a.food - b.food), short = groups.filter(g => g.food < FED);
  const row = g => `<li class="${g.food < FED ? 'short' : ''}"><span>${e(g.name)} <small>${n(g.count)}</small>${g.food < FED ? `<small class="means"><span>${tally(n(Math.floor(g.wealth / g.count)), 'coins')} a head</span>${g.debt ? ` · <span>${n(g.debt)} owed</span>` : ''}</small>` : ''}</span><i class="eats" role="img" aria-label="${g.food}%"><b style="width:${Math.min(100, g.food)}%"></b></i><strong>${g.food}%</strong></li>`;
  return `<p>${e(text)}</p>${short.length ? `<ul class="bread-eaters">${short.map(row).join('')}</ul>` : ''}<details class="bread-all"><summary>All groups</summary><ul class="bread-eaters">${groups.map(row).join('')}</ul></details>`;
}
/**
 * What `hunger` has to say, the last market day in a sentence, where the grain lies as one bar, and the months ahead as a ribbon:
 * green while there is bread, red while there is not, with the harvest marked.
 */
export function breadHTML(w, hunger) {
  const f = foresight(w), reaped = w.day + untilHarvest(w), months = Array.from({ length: SHOWN }, (_, i) => w.day + i * MONTH);
  const lacks = at => f.day !== null && at + MONTH > f.day && (!f.relief || at < f.relief), cut = at => [reaped, reaped + YEAR].some(d => d >= at && d < at + MONTH), { country, dealers, short } = w.constitution.dealt, { from } = hunger;
  return `<div class="bread">${eaters(w, hunger)}
    <p>${country + dealers + short ? `Last market day the near farms sold ${n(country)} measures and dealers ${n(dealers)}${short ? `; ${n(short)} more were wanted` : ''}. ` : ''}${from ? `Dealers can reach ${e(from.name)} in ${tally(from.days, 'days')}; ${w.price >= 125 ? 'at this price they come' : 'at this price they stay away'}.` : harbourOf(w) ? 'No ship can reach a grain port now.' : 'Everything comes by road, in small lots.'}</p>
    <div class="bread-held"><div class="bread-bar">${Object.keys(HELD).map(k => f.held[k] ? `<i class="${k}" style="flex-grow:${f.held[k]}"></i>` : '').join('')}</div><ul>${Object.entries(HELD).map(([k, name]) => `<li class="${k}"><span>${name}</span><b>${n(f.held[k])}</b></li>`).join('')}</ul></div>
    <ol class="bread-months" aria-label="The months ahead">${months.map(at => `<li class="${lacks(at) ? 'lacks' : 'has'}${cut(at) ? ' reaped' : ''}"><i>${cut(at) ? ico('sickle', 22) : ''}</i><small>${date(w, at, true).replace(/^\d+ /, '').replace(/^(Quin|Sext|...).*/, '$1')}</small></li>`).join('')}</ol>
    <p class="bread-key"><span class="has"><i></i>Bread for all</span><span class="lacks"><i></i>Too little</span><span>${ico('sickle', 20)}Harvest</span></p></div>`;
}
