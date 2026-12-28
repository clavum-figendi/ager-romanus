// The shops and workshops of the townspeople, on the page of works and trades and on the map: who keeps what, with whose
// money, who buys there, what keeps one idle, and why nobody opens what the houses still go without.
import { tally } from './number-words.js';
import { upper } from './kernel.js';
import { escapeHTML as e, number as n, whereabouts } from './view.js';
import { ico } from './icons.js';
import { date, none, person, why } from './polity-ui-kit.js';
import { LACKS, OBSTACLE, SHOPS, openings, shopAt, shopsOf, standsWords } from './polity/shops.js';

/** Whom a new shop would serve, or what it would bring in a month. */
export const whoComes = x => x.houses ? `${tally(n(x.houses), 'houses')} would send there.` : `It could bring about ${tally(n(Math.max(1, x.month)), 'coins')} a month.`;
/** One line for a shop that stands idle. */
export function trouble(w, tile) { const s = shopAt(w, tile); return s?.lacks ? `<small class="pl-why">${LACKS[s.lacks]}</small>` : ''; }
const custom = s => s.houses ? `${tally(n(s.houses), 'houses')} send there` : null;
const state = (w, s) => { const { progress } = w.map.tiles[s.tile].building; return progress < 100 ? `being built, ${progress}% done` : s.lacks ? LACKS[s.lacks] : [custom(s), s.net > 0 ? `about ${tally(n(s.net), 'coins')} a month` : 'hardly pays'].filter(Boolean).join(' · '); };
const keeper = (w, s) => s.person ? person(w, s.person) : e(s.name);
const own = (w, s) => w.constitution.estate.shops.some(x => x.tile === s.tile);

/** On the map: whose shop it is, and how it goes. */
export function shopCard(w, id) {
  const s = w.constitution ? shopAt(w, id) : null; if (!s) return '';
  return `<div class="comfort"><p>${ico('people', 16)}Kept by ${keeper(w, s)} · since ${date(w, s.since)}</p><p>${ico('coin', 16)}${own(w, s) ? 'The money is your family’s, and a third of what it makes.' : standsWords(s)}</p>
    <p>${ico(s.lacks ? 'warning' : 'market', 16)}${upper(state(w, s))}${s.lacks ? '' : '.'}</p><p>${ico('ownership', 16)}${s.rent ? `The plot is the town’s, for ${tally(s.rent, 'coins')} a month.` : 'The town asks no rent for the plot.'}</p></div>`;
}
/** Every shop that somebody keeps for himself, and what nobody has opened yet, with the reason. */
export function shopsPanel(w) {
  if (!w.constitution) return '';
  const list = shopsOf(w), missing = openings(w).filter(x => Object.hasOwn(OBSTACLE, x.state) && (x.state !== 'goods' || x.type === 'winepress' || x.type === 'oilpress'));
  return `<section class="trades"><h3>${ico('market', 22)}Shops of the townspeople ${why('thing:shops', 'shops that people open for themselves')}</h3>
    <p class="intro">People open a shop with their own money where houses go without something, on a plot that the town lets to them. A shop that brings nothing for more than a year is shut again.</p>
    ${list.length ? `<ul class="pl-people">${list.map(s => `<li><span>${ico(ICON[s.type], 18)}<button type="button" class="pl-link" data-tile="${s.tile}">${upper(SHOPS[s.type].a)}</button>, ${whereabouts(w.map, w.map.tiles[s.tile])}</span><small>${keeper(w, s)}${own(w, s) ? ', with your money' : ''} · ${state(w, s)}</small></li>`).join('')}</ul>` : none('Nobody has opened one yet.')}
    ${missing.length ? `<h4>What nobody offers yet</h4><ul class="pl-list">${missing.map(x => `<li><strong>${upper(SHOPS[x.type].a)}</strong>. ${x.state === 'ready' || x.state === 'money' || x.houses ? `${x.tile === null ? `${tally(n(x.houses), 'houses')} go without.` : whoComes(x)} ` : ''}${OBSTACLE[x.state]}</li>`).join('')}</ul><div class="button-row"><button type="button" class="secondary with-ico" data-panel="estate">${ico('estate', 18)}Set up one of your own people</button></div>` : ''}</section>`;
}
const ICON = Object.freeze({ tavern: 'wine', bakery: 'bread', claypit: 'clay', pottery: 'amphorae', ludus: 'chronicle', winepress: 'grapes', oilpress: 'oil', weaver: 'cloth' });
