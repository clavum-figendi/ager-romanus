// The land register: what stands where, and whose it is, read off a plan of the town. It gives no orders; a parcel found
// here is shown on the map.
import { loadCanvasArt } from './city-sprites.js';
import { ico } from './icons.js';
import { townSheet } from './market-map.js';
import { OWNERS, parcelIcon, parcelName } from './parcel-name.js';
import { escapeHTML as e, forumOf, number as n, onward, whereabouts } from './view.js';

const vacant = t => !t.building && !t.road && t.terrain !== 'water';
const VIEWS = Object.freeze({
  built: ['Buildings', 'city', t => t.building && t.building.type !== 'annex'],
  public: ['Vacant public land', 'ownership', t => t.owner !== 'private' && vacant(t)],
  private: ['Private land', 'coin', t => t.owner === 'private' && vacant(t)],
});

/** The parcels of a view by kind and owner, the commonest kind first, and within a kind from the forum outwards. */
export function landKinds(w, view) {
  const forum = forumOf(w.map) ?? w.map.tiles[w.map.tiles.length >> 1], far = t => Math.max(Math.abs(t.x - forum.x), Math.abs(t.y - forum.y));
  return [...Map.groupBy(w.map.tiles.filter(VIEWS[view][2]), t => `${parcelName(w, t)}/${t.owner}`)]
    .map(([key, tiles]) => ({ key, name: parcelName(w, tiles[0]), icon: parcelIcon(w, tiles[0]), owner: tiles[0].owner, tiles: tiles.sort((a, b) => far(a) - far(b) || a.id - b.id) }))
    .sort((a, b) => b.tiles.length - a.tiles.length || a.name.localeCompare(b.name));
}

/** What is chosen: a kind of land in one of the views, and one parcel of that kind. */
function chosen(w, { view = 'built', kind: key, at = 0 }) {
  const kinds = landKinds(w, view), kind = kinds.find(k => k.key === key) ?? kinds[0], i = Math.min(at, (kind?.tiles.length ?? 1) - 1);
  return { view, kinds, kind, at: i, here: kind?.tiles[i] };
}
export function landHTML(w, state) {
  const { view, kinds, kind, at, here } = chosen(w, state);
  return `<section class="fo lr"><div class="fo-layout">
    <div class="fo-desk"><div class="fo-layers">${Object.entries(VIEWS).map(([k, [name, icon]]) => `<button type="button" data-view="${k}" aria-pressed="${k === view}">${ico(icon, 22)} ${name}</button>`).join('')}</div>
      <canvas width="1120" height="960" aria-label="Plan of the town. Select a parcel to read whose it is."></canvas>
      <p class="fo-orders"><button type="button" data-overlay="ownership">${ico('ownership', 20)} Map: ownership</button><button type="button" data-panel="society" data-goto-ledger="land">${ico('sella', 20)} Deeds, leases & credit ${onward}</button></p></div>
    <div class="fo-detail">${here ? `<div class="lr-here">${ico(kind.icon, 44)}<div><b class="fo-count">${e(kind.name)}</b><span>${OWNERS[kind.owner]} · ${whereabouts(w.map, here)}</span></div></div>
      <div class="fo-orders"><button type="button" data-step="-1" aria-label="Previous parcel">‹</button><span>${n(at + 1)} / ${n(kind.tiles.length)}</span><button type="button" data-step="1" aria-label="Next parcel">›</button><button type="button" data-tile="${here.id}">Show on the map</button></div>` : '<p>No such land.</p>'}
      <ul class="lr-kinds">${kinds.map(k => `<li><button type="button" data-kind="${e(k.key)}" aria-pressed="${k === kind}">${ico(k.icon, 24)}<span>${e(k.name)}</span><small>${OWNERS[k.owner]}</small><b>${n(k.tiles.length)}</b></button></li>`).join('')}</ul></div>
  </div></section>`;
}

export function openLand(body, w, state) {
  const top = body.scrollTop, { kind, at, here } = chosen(w, state);
  body.innerHTML = landHTML(w, state);
  const root = body.querySelector('.lr'), canvas = root.querySelector('canvas'), show = change => { Object.assign(state, change); openLand(body, w, state); };
  loadCanvasArt(() => {
    if (!canvas.isConnected) return;
    const { c, xy, s, at: tileAt } = townSheet(canvas, w, [], true), size = Math.max(s, 7);
    c.fillStyle = '#b3261ed9'; for (const t of kind?.tiles ?? []) { const [x, y] = xy(t); c.fillRect(x - size / 2, y - size / 2, size, size); }
    if (here) { const [x, y] = xy(here); for (const [color, width] of [['#2b1d14', 9], ['#ffe49b', 5]]) { c.beginPath(); c.arc(x, y, size + 12, 0, Math.PI * 2); c.strokeStyle = color; c.lineWidth = width; c.stroke(); } }
    canvas.onclick = ev => {
      let t = tileAt(ev.offsetX * canvas.width / canvas.clientWidth, ev.offsetY * canvas.height / canvas.clientHeight); if (t?.building?.type === 'annex') t = w.map.tiles[t.building.of];
      const found = t && Object.keys(VIEWS).find(k => VIEWS[k][2](t)); if (!found) return;
      const list = landKinds(w, found), k = list.find(x => x.tiles.includes(t)); show({ view: found, kind: k.key, at: k.tiles.indexOf(t) });
    };
  });
  for (const b of root.querySelectorAll('[data-view]')) b.onclick = () => show({ view: b.dataset.view, kind: null, at: 0 });
  for (const b of root.querySelectorAll('[data-kind]')) b.onclick = () => show({ kind: b.dataset.kind, at: 0 });
  for (const b of root.querySelectorAll('[data-step]')) b.onclick = () => show({ kind: kind.key, at: (at + Number(b.dataset.step) + kind.tiles.length) % kind.tiles.length });
  body.scrollTop = top;
}
