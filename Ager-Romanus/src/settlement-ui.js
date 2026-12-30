// Towns & trades interface: the house comfort card, the comfort lens and the trades register.
import { tally } from './number-words.js';
import { shut } from './ask-instead.js';
import {nearWater} from './water-service.js';
import { townOf } from './towns.js';
import { seaParcels } from './water-bodies.js';
import { getBuildings } from './content.js';
import { ico } from './icons.js';
import { HOUSE_LEVELS, TRADE_GOODS, COMMODITIES, PERENNIAL } from './settlement-catalog.js';
import { traded } from './private-trade.js';
import { tile } from './panel-visuals.js';
import { fold } from './polity-ui-kit.js';
import { houseCapacity, houseOutlook, serviceSites, yearBCE, settlementLevel, DRAINAGE } from './settlement.js';

import { escapeHTML as esc, supplyBar as bar } from './view.js';
const COMFORT_COLORS = Object.freeze([null, '#d8c79a', '#a7c46b', '#4f9f62', '#2f6f9a']);
export const COMFORT_LEGEND = Object.freeze(HOUSE_LEVELS.slice(1).map((l, i) => [COMFORT_COLORS[i + 1], l.name.replace(' house', '')]));
const isHouse = (w, t) => t?.building?.progress === 100 && getBuildings(w)[t.building.type]?.role === 'housing';

/** Comfort lens: every finished house coloured by its step. */
export function housingLens(w,kind) {
  if(!w.settlement)return [];
  const sites=serviceSites(w),defs=getBuildings(w);
  return sites.houses.map(t=>{
    const level=t.building.level;
    if(kind==='thirsty')return {id:t.id,color:sites.carried?.has(t.id)?'#d2ac47':(sites.reached?sites.reached.has(t.id):nearWater(t,sites.water,defs))?'#227f93':'#c03927'};
    const next=houseOutlook(w,t,sites).level;
    return {id:t.id,color:next<level?'#c03927':level===4?'#2f6f9a':next>level?'#4f9f62':'#d2ac47'};
  });
}

export function comfortCells(w) {
  return w.settlement ? w.map.tiles.filter(t => isHouse(w, t)).map(t => ({ id: t.id, color: COMFORT_COLORS[t.building.level] })) : [];
}

/** House name for the inspector title, or null for anything that is not a finished house. */
export const houseTitle = (w, t) => w.settlement && isHouse(w, t) ? HOUSE_LEVELS[t.building.level].name : null;

/** Inspector card: comfort step, room, and the first thing standing in the way of the next step. */
export function houseComfort(w, id) {
  const t = w.map.tiles[id];
  if (!w.settlement || !isHouse(w, t)) return '';
  const level = t.building.level, { lacking,level: attainable } = houseOutlook(w, t), next = HOUSE_LEVELS[level + 1];
  const dots = HOUSE_LEVELS.slice(1).map((_, i) => `<i class="${i < level ? 'on' : ''}"></i>`).join('');
  return `<div class="comfort"><span class="comfort-steps" aria-label="Comfort step ${level} of 4">${dots}</span><span>${ico('people', 18)}Room for ${houseCapacity(w, level)}</span>
   ${attainable<level?`<p>At risk of decline. Restore ${esc(lacking)}.</p>`:next ? `<p>${ico(lacking ? 'warning' : 'check', 16)}${lacking ? `To become a ${esc(next.name.toLowerCase())}: needs ${esc(lacking)}.` : `Will become a ${esc(next.name.toLowerCase())} next month.`}</p>` : `<p>${ico('laurel', 16)}The finest house a colony can offer.</p>`}</div>`;
}

/** Build-card note for works whose time has not yet come. */
export function eraNote(w, d) {
  return Object.hasOwn(d, 'fromYearBCE') && yearBCE(w) > d.fromYearBCE ? `<span class="card-era">from ${d.fromYearBCE} BCE</span><span class="era-context">${esc(({theatre:'Stone theatres in Italy',bakery:'Professional bakers at Rome',basilica:'The Basilica Porcia',macellum:'Rome’s fish market',arch:'Victory arches at Rome',amphitheatre:'Stone arena at Pompeii',baths:'Public bath houses',aqueduct:'Aqueducts in Italian towns',fountain:'Stone basins at Rome',temple:'Colonial Capitolia',porticus:'Porticus Aemilia at Rome'})[d.visual]??'See the historical note')}</span>` : '';
}

export function tradesPanel(w) {
  const st = w.settlement; if (!st) return '';
  const s = serviceSites(w), counts = [0, 0, 0, 0, 0], room = 300 + 600 * s.warehouse;
  for (const t of s.houses) counts[t.building.level]++;
  // Only goods the town holds or has moved this month; the rest are named in one line.
  const flows = k => [st.sold[k], st.exported[k], st.bought[k], st.spoiled[k]].map(q => q || 0), theirs = k => traded(w, k), ruled = !!w.constitution, active = TRADE_GOODS.filter(k => w.inventory[k] || theirs(k) || flows(k).some(Boolean)), idle = TRADE_GOODS.filter(k => !active.includes(k));
  const goods = active.map(k => `<tr><th>${ico(k, 18)}${esc(COMMODITIES[k][0])}</th><td class="num">${w.inventory[k]}</td>${ruled ? `<td class="num">${theirs(k) || '<span class="nil">–</span>'}</td>` : ''}${flows(k).map(q => `<td class="num">${q || '<span class="nil">–</span>'}</td>`).join('')}</tr>`).join('');
  const groves = st.groves.map(g => `<li>${ico(g.crop === 'grapes' ? 'grapes' : 'olives', 18)}${esc(w.estates[g.estate].name.replace(/ \(schematic\)$/, ''))}: ${g.mixed ? 'vines and trees among the grain' : g.bearsFrom > w.day ? `young ${g.crop === 'grapes' ? 'vineyard' : 'olive grove'}, bears in ${Math.ceil((g.bearsFrom - w.day) / 360)} year${g.bearsFrom - w.day > 360 ? 's' : ''}` : g.crop === 'grapes' ? 'vineyard' : 'olive grove'}</li>`).join('');
  return `<section class="trades"><h3>${ico('amphora', 22)}Trades &amp; comforts</h3>
   <p class="intro">${ruled ? 'Houses rise when services and goods are within reach, and fall back when they are long without. The better ones have to be paid for, and there are builders for one or two in a month. Select a house to see what it lacks; the comfort lens shows every house.' : 'Houses rise one step a month when services and goods are within reach, and fall back when they are not. Select a house to see what it lacks; the comfort lens shows every house.'}</p>
   <div class="vstrip">${COMFORT_LEGEND.map(([color, name], i) => tile('housing', counts[i + 1], `${name} · room ${houseCapacity(w, i + 1)}`, `<i class="lens-key" style="background:${color}"></i>`)).join('')}</div>
   <h4>Household goods this month</h4>
   <div class="supply">${['salt', 'oil', 'wine', 'cloth'].map(k => `<span>${ico(k, 18)}${esc(COMMODITIES[k][0])} ${bar(st.supply[k])}<small>${st.supply[k]}%</small></span>`).join('')}</div>
   ${active.length ? `<div class="table-scroll"><table><thead><tr><th>Goods</th><th class="num">In store</th>${ruled ? '<th class="num">With the traders</th>' : ''}<th class="num">Sold in town</th><th class="num">Exported</th><th class="num">Bought in</th><th class="num">Spoiled</th></tr></thead><tbody>${goods}</tbody></table></div>` : ''}
   <p class="small">The stores have room for ${room} of each good.${idle.length ? ` None in store, and none moved this month: ${esc(idle.map(k => COMMODITIES[k][0].toLowerCase()).join(', '))}.` : ''}</p>
   <p>Sales to households and merchants: <b>${st.revenue.toLocaleString('en-US')}</b> coins · harvest purchases, salt and freight: <b>${st.spent.toLocaleString('en-US')}</b> coins.</p>
   <div class="button-row"><button class="secondary with-ico" data-action="trade-exports" data-enabled="${!st.exports}" aria-pressed="${st.exports}" ${shut(w, { type: 'settlement.exports', enabled: !st.exports })}>${ico(st.exports ? 'check' : 'cross', 20)}Merchants export the surplus: ${st.exports ? 'allowed' : 'forbidden'}</button></div>
   ${ruled ? '<p class="fine-print">Traders bring salt, wine, oil, cloth and roof tiles with their own money, and first from the farms round about. What they hold above 40 of a good goes abroad.</p>' : ''}<p class="fine-print">Above a reserve of 150, merchants buy wine, oil, cloth, tiles and amphorae at two-thirds of the price and cart them away. Without a farm track, hired mules bring 40 a month from an estate.</p>
   ${fold('Vineyards and olive groves', `<ul class="groves">${groves || '<li>None yet.</li>'}</ul>
   <p class="fine-print">In the game, vines first bear fruit after ${tally(PERENNIAL.grapes / 360, 'years')} and olives after ${PERENNIAL.olives / 360}. While presses lack fruit, one estate a year may turn from grain to vines or olives. Assign your own family’s estate in the countryside view.</p>`)}</section>`;
}

const GROUND = { marsh: 'Marsh', shore: 'Shore' };
/** What a water parcel is: the open sea (or an inland town's lake or great river), an inlet beside it, or a river. */
export function waterTitle(w, t) {
  if (!seaParcels(w.map).has(t.id)) return 'River';
  const town = townOf(w.options?.scenario);
  return t.ground === 'sea' ? town?.openWater ?? 'Open sea' : town?.innerWater ?? (town?.openWater ? 'Backwater' : 'Inlet of the sea');
}
/** Parcel name from its ground (v2), or null to keep the terrain name. */
export const groundTitle = (w, t) => t.building ? null : t.terrain === 'water' ? waterTitle(w, t) : settlementLevel(w) >= 2 ? GROUND[t.ground] ?? null : null;
/** What the lie of the land brings a parcel, as lines for its card. */
export function groundFacts(w, id) {
  const t = w.map.tiles[id];
  if (settlementLevel(w) < 2 || t.terrain === 'water') return [];
  const m = w.map, near = r => m.tiles.some(o => o.ground === 'marsh' && Math.max(Math.abs(o.x - t.x), Math.abs(o.y - t.y)) <= r);
  const wet = [[0, -1], [-1, 0], [1, 0], [0, 1]].some(([dx, dy]) => m.tiles[(t.y + dy) * m.width + t.x + dx]?.terrain === 'water' && Math.abs(dx) + Math.abs(dy) === 1 && t.x + dx >= 0 && t.x + dx < m.width);
  return [
    ...(t.elevation >= 6 ? [{ icon: 'landscape', text: 'High ground.', tone: '' }] : []),
    ...(t.elevation <= 1 && wet ? [{ icon: 'rain', text: 'Floods in storms.', tone: 'warn' }] : []),
    ...(t.elevation < 5 && near(3) ? [{ icon: 'health', text: 'Summer fever from the marsh.', tone: 'warn' }] : []),
  ];
}
/** The order to drain a public marsh, on its card. */
export const drainButton = (w, { ground, owner }) => settlementLevel(w) >= 2 && ground === 'marsh' && owner === 'public' ? `<button class="act wide" data-action="drain-marsh">${ico('water', 26)}<span>Drain the marsh</span><span class="chips"><span class="chip">${ico('coin', 16)}${DRAINAGE.coins}</span><span class="chip">${ico('timber', 16)}${DRAINAGE.timber}</span></span></button>` : '';
/** Elevation lens: low ground blue-green to high ground ochre; marsh in olive. */
export function groundCells(w) {
  if (settlementLevel(w) < 2) return [];
  const ramp = ['#3f7f8c', '#5f9a8e', '#86ad86', '#a9b97a', '#c6bf72', '#d6b867', '#d9a95e', '#c98f52', '#b07548', '#93603f'];
  return w.map.tiles.filter(t => t.terrain !== 'water').map(t => ({ id: t.id, color: t.ground === 'marsh' ? '#6e7d3c' : ramp[t.elevation] }));
}
export const GROUND_LEGEND = Object.freeze([['#3f7f8c', 'Low'], ['#c6bf72', 'Middle'], ['#93603f', 'High'], ['#6e7d3c', 'Marsh']]);
