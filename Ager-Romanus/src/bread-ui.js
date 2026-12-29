// Bread at a glance: who eats, where the grain lies, and how long it lasts, month by month up to the harvest that ends the want.
import { foresight } from './polity/foresight.js';
import { untilHarvest } from './polity/fields.js';
import { source } from './polity/dealers.js';
import { harbourOf } from './seaways.js';
import { ico } from './icons.js';
import { date } from './polity-ui-kit.js';
import { escapeHTML as e, number as n } from './view.js';

const MONTH = 30, YEAR = 360, SHOWN = 13, FED = 75;
/** Where the grain of the country lies, by who holds it. */
const HELD = Object.freeze({ store: ['grain', 'The public store'], farms: ['hinterland', 'The farms'], estates: ['estate', 'The estates'], jars: ['modius', 'Houses in town'] });

/** Everybody who eats in the town, with how much of what they need they get. */
function eaters(w) {
  const groups = w.society.groups.filter(g => g.count).sort((a, b) => a.food - b.food), short = groups.filter(g => g.food < FED);
  const row = g => `<li class="${g.food < FED ? 'short' : ''}"><span>${e(g.name)} <small>${n(g.count)}</small></span><i class="eats" role="img" aria-label="${g.food}%"><b style="width:${Math.min(100, g.food)}%"></b></i><strong>${g.food}%</strong></li>`;
  return `<p class="bread-word ${short.length ? 'short' : ''}">${ico(short.length ? 'warning' : 'bread', 30)}<strong>${short.length ? 'Some go hungry' : 'Everybody eats'}</strong></p>${short.length ? `<ul class="bread-eaters">${short.map(row).join('')}</ul>` : ''}<details class="bread-all"><summary>All groups</summary><ul class="bread-eaters">${groups.map(row).join('')}</ul></details>`;
}
/** The stores as one bar, and the months ahead as a ribbon: green while there is bread, red while there is not, with the harvest marked. */
export function breadHTML(w) {
  const f = foresight(w), all = Math.max(1, Object.values(f.held).reduce((t, q) => t + q, 0)), reaped = w.day + untilHarvest(w), months = Array.from({ length: SHOWN }, (_, i) => w.day + i * MONTH);
  const lacks = at => f.day !== null && at + MONTH > f.day && (!f.relief || at < f.relief), cut = at => [reaped, reaped + YEAR].some(d => d >= at && d < at + MONTH), from = harbourOf(w) ? source(w) : null, { country, dealers, short } = w.constitution.dealt;
  return `<div class="bread">${eaters(w)}
    <div class="bread-held"><div class="bread-bar">${Object.entries(HELD).map(([k]) => f.held[k] ? `<i class="${k}" style="flex-grow:${f.held[k]}"></i>` : '').join('')}</div><ul>${Object.entries(HELD).map(([k, [icon, name]]) => `<li class="${k}">${ico(icon, 24)}<span>${name}</span><b>${n(f.held[k])}</b></li>`).join('')}</ul></div>
    <ol class="bread-months" aria-label="The months ahead">${months.map(at => `<li class="${lacks(at) ? 'lacks' : 'has'}${cut(at) ? ' reaped' : ''}"><i>${cut(at) ? ico('sickle', 22) : ''}</i><small>${date(w, at, true).replace(/^\d+ /, '').replace(/^(Quin|Sext|...).*/, '$1')}</small></li>`).join('')}</ol>
    <p class="bread-key"><span class="has"><i></i>Bread for all</span><span class="lacks"><i></i>Too little</span><span>${ico('sickle', 20)}Harvest</span></p>
    <ul class="bread-market"><li>${ico('market', 24)}<div><span>Last market day</span> <span><b>${n(country + dealers)}</b> <small>sold</small></span> <span><b>${n(short)}</b> <small>still wanted</small></span></div></li>${from ? `<li>${ico('landing', 24)}<div><span>Nearest grain port</span> <span><b translate="no">${e(from.name)}</b> <small>${from.days} days</small></span></div></li>` : `<li>${ico('wagon', 24)}<div>Grain comes by road, in small lots</div></li>`}</ul></div>`;
}
