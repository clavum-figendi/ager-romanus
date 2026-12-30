// The card of a hamlet or of a holding: the painting, facts and buttons that the card of a parcel in the town has too.
// What the rules shut is folded away, and each reason stands once above everything it shuts.
import { askInstead, beside } from './ask-instead.js';
import { newContracts } from './contracts.js';
import { cropName } from './crop-calendars.js';
import { estateScene, hamletSummary } from './hinterland-detail.js';
import { farmTrack, hinterlandModel } from './hinterland-model.js';
import { ico } from './icons.js';
import { canonicalHash, lower } from './kernel.js';
import { tally } from './number-words.js';
import { PLATES } from './plates.js';
import { command as apply, validateCommand } from './sim.js';
import { trialWorld } from './trial-world.js';
import { dateLabel, dayLabel, escapeHTML as esc, number } from './view.js';

const SIGNS = Object.freeze({ road: 'road', haul: 'cart', crew: 'people', lease: 'lease', crop: 'grain', title: 'coin' });
/** What the town does for a whole hamlet. Planting, leases and sales are each holding’s own affair, and stand on its card. */
const PUBLIC_WORKS = new Set(['road', 'haul', 'crew']);
const PERENNIALS = Object.freeze({ grapes: ['Plant vines', 'Vines among it'], olives: ['Plant olives', 'Olive trees among it'] });

// A farm track is a batch of public road works, checked in order on a copy so that later parcels see the stocks the earlier ones spend.
function trackAction(w, e) {
  const path = farmTrack(w, e.id); if (!path) return null;
  const commands = path.map(tile => ({ type: 'build', building: 'road', tile })), candidate = trialWorld(w), d = w.content.buildings.road;
  let reason = ''; for (const c of commands) { const r = validateCommand(candidate, c); if (!r.ok) { reason = r.message; break; } apply(candidate, c); }
  return { id: `rural-track-${e.id}-${path.join('.')}`, estate: e.id, label: 'Lay a farm track', picture: 'road', command: commands[0], commands, enabled: !reason, reason,
    cost: `${tally(path.length, 'parcels')} · ${tally(path.length * d.cost, 'coins')} · ${path.length * d.stone} stone` };
}

export function hinterlandActions(w, selection, m = w.map && hinterlandModel(w)) {
  if (!m) return [];
  const members = selection?.kind === 'hamlet' ? m.hamlets.find(h => h.id === selection.id)?.members ?? [] : selection?.kind === 'estate' ? [selection.id] : [];
  const estates = m.estates.filter(e => members.includes(e.id)), out = estates.map(e => trackAction(w, e)).filter(Boolean);
  const actor = w.society?.actors.find(a => a.id === w.society.player), family = w.society?.groups.find(g => g.id === actor?.group);
  if (!family || !w.logistics) return out;
  const add = (e, label, picture, command, cost) => { const r = validateCommand(w, command); out.push({ id: `rural-${canonicalHash(command)}`, estate: e.id, label, picture, command, enabled: r.ok, reason: r.ok ? '' : r.message, cost }); };
  const carters = (q, haul) => `${tally(Math.ceil(q * haul.cost / 100), 'coins')} for the carters`;
  for (const e of estates) {
    if (e.owner === family.id) {
      for (const [crop, d] of Object.entries(w.content.crops)) if (crop !== e.crop) add(e, PERENNIALS[crop]?.[0] ?? `Plant ${lower(cropName(d))}`, 'crop', { type: 'logistics.crop', estate: e.id, crop }, `5 of your family’s coins · ${newContracts(w) && crop === 'grain' ? 'seed when the field is sown' : '20 grain from its barn'}`);
      const tenant = !e.tenure.tenant && w.society.groups.find(g => g.id !== e.owner && g.tenure === 'tenant');
      if (tenant) add(e, 'Let it to a tenant', 'lease', { type: 'society.lease', estate: e.id, tenant: tenant.id, rent: e.area, days: 360 }, `${tenant.name} · ${tally(e.area, 'coins')} every 30 days, for a year`);
    } else {
      // Offer only a purchase by the player's family; never a forced sale to somebody else.
      const owner = w.society.groups.find(g => g.id === e.owner), offer = Math.max(20, e.area * 12 + Math.floor(e.grain / 20) - Math.min(e.area * 6, Math.floor((owner?.debt ?? 0) / 10)));
      add(e, 'Buy it for your family', 'title', { type: 'society.landSale', estate: e.id, buyer: family.id, offer }, `${offer} of your family’s coins`);
    }
    for (const [commodity, held] of Object.entries(e.products)) if (held > 0) {
      const quantity = Math.min(held, 50);
      add(e, `Buy ${quantity} ${commodity} for the town`, 'haul', { type: 'logistics.purchaseProduct', estate: e.id, commodity, quantity }, `${tally(quantity * w.logistics.market.prices[commodity], 'coins')} · ${carters(quantity, e.haul)}`);
    }
    for (const site of e.sites) if (site.owner === 'public') {
      for (const workers of [4, 8, 12]) if (workers !== site.workers) add(e, `${site.name} · ${tally(workers, 'workers')}`, 'crew', { type: 'logistics.extract', tile: site.tile, workers }, 'Free hands of the town · it uses up tools');
      for (const { tile, goods, haul } of site.buffers) for (const [commodity, held] of Object.entries(goods)) if (held > 0) {
        const quantity = Math.min(held, 50);
        add(e, `Haul ${quantity} ${commodity}`, 'haul', { type: 'logistics.haul', tile, commodity, quantity }, carters(quantity, haul));
      }
    }
  }
  return [...new Map(out.map(a => [a.id, a])).values()];
}

const fact = ([icon, label, text, tone = '']) => `<li class="${tone}">${ico(icon, 18)}<span><b>${label}</b> ${text}</span></li>`;
const fold = (icon, title, body) => `<details class="more"><summary>${ico(icon, 18)}${title}</summary><div class="more-body">${body}</div></details>`;
const short = e => esc(e.name.replace(/^Fundus /, ''));
const cropOf = (w, e) => esc(w.content.crops[e.crop] ? cropName(w.content.crops[e.crop]) : e.crop);
/** What is on its way from a holding, or waits for a way or for the carters’ pay. */
const freight = (w, e, named) => e.shipments.filter(s => s.status !== 'arrived').map(s => {
  const load = `${named ? `${short(e)} · ` : ''}${s.quantity} ${esc(s.commodity)}`;
  return s.status === 'held' ? ['warning', 'Held up', load, 'warn'] : ['cart', 'On the road', `${load} · arrives ${esc(dayLabel(w, s.due))}`];
});

function holdingFacts(w, e, track) {
  const { tenure, production } = e, tenant = tenure?.tenant && w.society.groups.find(g => g.id === tenure.tenant);
  return [
    ['grain', 'In the barn', [[e.grain, 'grain'], ...Object.entries(e.products).filter(([, q]) => q).map(([k, q]) => [q, esc(k)])].map(([q, k]) => `${number(q)} ${k}`).join(' · ')],
    ['farm', 'In the fields', [cropOf(w, e), PERENNIALS[e.grove]?.[1], production.stage].filter(Boolean).join(' · ')],
    ['clepsydra', 'Next harvest', `${esc(dayLabel(w, production.harvestDay))} · in ${tally(production.daysUntil, 'days')}`],
    ['landscape', 'Soil', `${e.soil} of 100`],
    ['people', 'Hands', `${e.labor} · ${estateScene(e, w.day).activity}`],
    e.connected ? ['road', 'Farm track', `${tally(e.haul.days, 'days')} by cart to the town`, 'ok'] : ['road', 'No farm track', `Only mules carry its harvest, a little each month.${track ? '' : ' No open public land leads there to lay one.'}`, 'warn'],
    ['land', 'Owner', esc(e.ownerName)],
    ...tenant ? [['lease', 'Tenant', `${esc(tenant.name)} · ${tally(tenure.rent, 'coins')} every 30 days · lease ends ${esc(dateLabel(tenure.expires, w.startYearBCE))}`]] : [],
    ...tenure?.arrears ? [['coin', 'Rent owed', tally(tenure.arrears, 'coins'), 'warn']] : [],
    ...freight(w, e),
  ];
}
function hamletFacts(w, m, hamlet, members) {
  const { grain, labor, connected, holdings } = hamletSummary(m, hamlet);
  return [['grain', 'In the barns', `${number(grain)} grain`], ['people', 'Hands', labor], ['road', 'Farm tracks', `${connected} of ${tally(holdings, 'holdings')}`, connected < holdings ? 'warn' : 'ok'], ...members.flatMap(e => freight(w, e, true))];
}
/** The columns of the table have the signs of the facts above it: words would not fit in every language. */
const COLUMNS = [['grain', 'Grain'], ['landscape', 'Soil'], ['people', 'Hands'], ['clepsydra', 'Days to harvest'], ['road', 'Farm track']];
const holdingsTable = (w, members) => `<p class="hint">Choose a holding to see its owner and what can be done there.</p>
  <table class="ins-table"><thead><tr><th>Holding</th>${COLUMNS.map(([icon, name]) => `<th title="${name}">${ico(icon, 20, name)}</th>`).join('')}</tr></thead><tbody>${members.map(e => `<tr><th scope="row"><button type="button" data-rural-estate="${e.id}">${short(e)}<small>${cropOf(w, e)}</small></button></th><td>${number(e.grain)}</td><td>${e.soil}</td><td>${e.labor}</td><td>${e.production.daysUntil}</td><td>${e.connected ? 'Yes' : 'No'}</td></tr>`).join('')}</tbody></table>`;

/** What is shown of a farm or a hamlet. `district`: the account of the district that a hamlet is in the town’s books, by its number. */
export function inspectorHTML(w, selection, district) {
  const m = hinterlandModel(w), hamlet = selection?.kind === 'hamlet', entity = (hamlet ? m.hamlets : m.estates).find(e => e.id === selection?.id); if (!entity) return '';
  const members = hamlet ? m.estates.filter(e => entity.members.includes(e.id)) : [entity], { source, caption } = m.region;
  const { open = [], shut = [] } = Object.groupBy(hinterlandActions(w, selection, m).filter(a => !hamlet || PUBLIC_WORKS.has(a.picture)), a => a.enabled ? 'open' : 'shut');
  const button = a => `<button class="act wide" data-rural-action="${a.id}" ${a.enabled ? '' : 'disabled'}>${ico(SIGNS[a.picture], 26)}<span>${esc(a.label)}<small>${hamlet ? `${short(members.find(e => e.id === a.estate))} · ` : ''}${esc(a.cost)}</small></span></button>`;
  const shutBy = ([reason, group]) => { const way = askInstead(w, group[0].command); return `<p class="why">${ico('cross', 18)}${esc(beside(way, reason))}</p>${group.map(button).join('')}${way}`; };
  return `<button class="x" data-action="close-rural" aria-label="Close rural inspector" data-ico-btn="close"></button>
   <div class="portrait unit"><img class="painted" src="${PLATES[hamlet ? 'field' : 'farm']}" alt=""></div>
   <div class="ins-head"><h3>${esc(entity.name)}</h3><span class="owner">${ico(hamlet ? 'hinterland' : 'coin', 20)}</span></div>
   <p class="sub">${hamlet ? `Hamlet · ${tally(members.length, 'holdings')}` : `Private holding · ${tally(entity.area, 'iugera')}`}</p>
   <div class="facts"><ul>${(hamlet ? hamletFacts(w, m, entity, members) : holdingFacts(w, entity, [...open, ...shut].some(a => a.picture === 'road'))).map(fact).join('')}</ul></div>
   ${hamlet && district && entity.district !== null ? `<div class="rural-district">${district(entity.district)}</div>` : ''}
   ${hamlet ? holdingsTable(w, members) : ''}
   <div class="ins-actions">${open.map(button).join('')}${hamlet ? '' : `<div class="act-row"><button class="act" data-action="survey-fields">${ico('farm', 20)}<span>Field survey</span></button>${Number.isInteger(entity.tile) ? `<button class="act" data-tile="${entity.tile}">${ico('city', 20)}<span>Show on the map</span></button>` : ''}</div>`}</div>
   ${shut.length ? fold('clepsydra', `Not possible now (${shut.length})`, `<div class="ins-actions">${[...Map.groupBy(shut, a => a.reason)].map(shutBy).join('')}</div>`) : ''}
   ${source ? fold('history', 'About this countryside', `<p>${esc(caption)}</p><p><a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.title)}</a></p>`) : ''}`;
}

// Recompute against the current world at click time: a button drawn earlier has no privilege.
export function bindHinterlandInspector(root, { getWorld, getSelection, onCommand, onSelect }) {
  const click = event => {
    const target = event.target.closest('[data-rural-action],[data-rural-estate]'); if (!target || !root.contains(target)) return;
    if (target.dataset.ruralEstate !== undefined) { onSelect?.({ kind: 'estate', id: Number(target.dataset.ruralEstate) }); return; }
    const a = hinterlandActions(getWorld(), getSelection()).find(a => a.id === target.dataset.ruralAction); if (a?.enabled) for (const c of a.commands ?? [a.command]) onCommand?.({ ...c });
  };
  root.addEventListener('click', click); return () => root.removeEventListener('click', click);
}
