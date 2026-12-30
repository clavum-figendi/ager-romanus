import { tally } from './number-words.js';
import { waterText } from './water-measure.js';
import { MARKET_WALK, FARMS_NEEDED, supplyFault, townSupply, worstWord } from './town-supply.js';
import { escapeHTML as e } from './view.js';
import { ico } from './icons.js';

/** One link: its share, red where the share is not enough, and what stands behind it. */
const row = (icon, label, value, detail, short = value < 100) => `<div class="row"><span class="with-ico">${ico(icon, 20)} ${label}</span><b>${value}%</b></div><div class="meter ${short ? 'low' : ''}" role="img" aria-label="${label}: ${value}%"><span style="width:${value}%"></span></div><small>${detail}</small>`;

/** How bread gets from the fields to the table, link by link. */
export function supplyPanel(w) {
  const s = townSupply(w);
  if (!s) return '';
  const fault = supplyFault(s);
  return `<section class="petition town-supply"><h3 class="with-ico">${ico('bread', 22)} From field to table</h3>
 ${fault ? `<p class="why">${ico('cross', 18)}${e(fault)} Homes get ${s.share}% of the usual bread.</p>` : ''}
 ${row('road', 'Carts from the farms', s.haul, `${tally(s.farms, 'farms')} stand on a road to the forum. ${FARMS_NEEDED} are enough.`)}
 ${row('market', 'Homes supplied by a market', s.stalls ? Math.floor(100 * s.served / s.homes) : s.market, s.worst ? `${s.served} of ${tally(s.homes, 'homes')} can reach a market by the streets. Slopes and open ground count more than paving.${worstWord(s.worst.bread, 'bread')}` : `${s.served} of ${tally(s.homes, 'homes')} have a street and a market within ${tally(MARKET_WALK, 'parcels')}. Half are enough: the rest rely on their neighbours.`, s.market < 100)}
 ${row('well', 'Homes supplied with water', s.water, `${s.drink ? waterText(s.drink) : `${s.watered} of ${s.homes} are near a well or cistern.`}${worstWord(s.worst?.water, 'water')}`, !s.healthy)}
 <p class="with-ico">${ico('granary', 20)} Dry room for ${s.room.toLocaleString('en')} grain. ${w.grain > s.room ? `<strong>${(w.grain - s.room).toLocaleString('en')} lies in the open and loses a tenth each month.</strong>` : `${w.grain.toLocaleString('en')} in store.`}</p></section>`;
}

/** What the town would lose if the work or street on a parcel went, in a sentence, or nothing. */
export function removalWarning(w, tile) {
  const now = townSupply(w);
  if (!now) return '';
  const t = w.map.tiles[tile], tiles = w.map.tiles.with(tile, t.building ? { ...t, building: null } : { ...t, road: false }), then = townSupply({ ...w, map: { ...w.map, tiles } });
  return [
    then.share < now.share && `Bread falls to ${then.share}% of what the town needs. ${supplyFault(then)}`,
    then.water < now.water && 'Too few homes would be near water, and health would suffer.',
    then.room < now.room && w.grain > then.room && `${(w.grain - then.room).toLocaleString('en')} grain would lie in the open and spoil.`,
  ].filter(Boolean).join(' ');
}
