import { FEAST_SCENES } from './scene-feasts.js';
import { distributionRoute, pathPosition } from './town-journeys.js';
import { activeSites, siteChanges } from './town-feedback.js';
import { answerOf, eventPlace, happenings } from './happenings.js';
import { travellers } from './travellers.js';
import { escapeHTML as e, prose } from './view.js';
import { bare } from './citations.js';
import { ico, ALIAS } from './icons.js';
import { footed, overlaps, unchanged } from './map-chrome.js';
import { PHONE } from './mobile-hud.js';

const iconFor = t => t.kind === 'envoy' ? 'route' : t.kind === 'ship' ? 'landing' : t.kind === 'cargo' || t.kind === 'caravan' ? 'cart' : 'people';
const badge = (icon, text) => ico(icon, 20) + '<span>' + e(text) + '</span>';
const eta = t => t.left > 0 ? t.left + ' d' : 'today';

/** The marks of the scenes on the map (happenings.js); anything else is a matter of people. */
const MARK = { ...Object.fromEntries(Object.keys(FEAST_SCENES).map(scene => [scene, scene === 'tombs' || scene === 'cleansing' || scene === 'blight' ? 'temple' : 'festival'])), pedlars: 'market', captain: 'landing', drover: 'cart', refuge: 'people', column: 'military', watchers: 'warning', ladders: 'warning', horizon: 'warning', circus: 'quadriga', play: 'festival', players: 'festival', feast: 'festival', sick: 'health', queue: 'grain', stores: 'grain', hail: 'farm', locusts: 'farm', harvest: 'farm', wolves: 'pasture', flood: 'warning', quake: 'warning', flight: 'warning', camp: 'tower', billet: 'tower', muster: 'tower', wreck: 'landing', ships: 'landing', caravan: 'cart', sacrifice: 'temple', shrine: 'temple', poll: 'council', assembly: 'council', roadworks: 'tools', survey: 'tools' };
/** How far a mark may step aside from what stands in its place already, in pixels. */
const ASIDE = [0, 40, -40];
/** A council answer is headed by its own business, or every ruling in the record would carry the same name. */
export function headline(ev) {
  const said = answerOf(ev); return said ? { ...ev, title: said.title, text: `${said.by}: ${said.choice}` } : ev;
}

// Keep only observations for the current campaign. Site locations never enter save data.
export class StreetNews {
  constructor(layer, button) {
    this.layer = layer;
    this.button = button;
    this.pins = new Map();
    /** The room of the marks that stay where they are, which the names of the country leave them. */
    this.boxes = [];
  }

  reset(w) {
    this.layer.replaceChildren();
    this.pins.clear();
    this.sites = activeSites(w);
    this.anchors = new Map();
    this.flashes = new Map();
    this.trips = [];
    this.delivery = null;
    this.last = null;
    this.button.hidden = true;
    this.button.textContent = '';
    this.button.removeAttribute('data-summary');
  }

  flash(tile, label, icon, urgent = false) {
    if (!Number.isInteger(tile)) return;
    this.flashes.set(tile, { label, icon, urgent, until: performance.now() + 7600 });
  }

  observe(w, defs, batch, moves = []) {
    const current = activeSites(w), completed = siteChanges(this.sites, current, w, defs);
    const locations = new Map();
    const locate = (title, id) => {
      if (!locations.has(title)) locations.set(title, []);
      locations.get(title).push(id);
    };
    for (const [id, type] of current) if (this.sites.get(id) !== type) {
      locate(defs[type].name + ' commissioned', id);
      this.flashes.delete(id);
    }
    for (const change of completed) {
      locate(change.title, change.id);
      this.flash(change.id, change.title, 'check');
    }
    this.sites = current;
    this.trips = travellers(w);
    const oldest = w.events.at(-1)?.id ?? Infinity;
    for (const id of this.anchors.keys()) if (id < oldest) this.anchors.delete(id);
    const places = new Map();
    const institution = role => {
      if (!places.has(role)) places.set(role, w.map.tiles.find(t => t.building?.progress === 100 && defs[t.building.type]?.role === role)?.id);
      return places.get(role);
    };
    for (let i = batch.length - 1; i >= 0; i--) {
      const ev = batch[i];
      if (ev.title === 'Grain reaches households') {
        const route = distributionRoute(w, defs);
        if (route) {
          this.delivery = { ...route, text:ev.text, elapsed:0, when:performance.now() };
          this.anchors.set(ev.id, route.source);
          continue;
        }
      }
      const tile = locations.get(ev.title)?.pop() ?? eventPlace(w, defs, ev);
      if (tile === null) continue;
      this.anchors.set(ev.id, tile);
      if (ev.severity !== 'info' || answerOf(ev)) this.flash(tile, headline(ev).title, ALIAS[ev.category] ?? ev.category, ev.severity === 'urgent');
    }
    for (const move of moves) {
      const tile = move.tile ?? institution(move.role);
      if (move.icon === 'grain' && this.delivery) this.delivery.label = move.label;
      if (tile !== undefined) this.flash(tile, move.label, move.icon);
    }
  }

  summary(w, event) {
    if (event && (event.severity === 'urgent' || !this.last || this.last.severity !== 'urgent' || w.day - this.last.day > 5)) this.last = event;
    // Waiting petitions are counted on the top bar and on the Council: this button speaks of alarms and journeys only.
    const first = this.trips[0], alarm = this.last?.severity === 'urgent' && w.day - this.last.day <= 5;
    const text = alarm ? this.last.title : first ? first.label + ' · ' + eta(first) : 'Town reports', icon = alarm ? 'warning' : first ? iconFor(first) : 'chronicle', key = icon + text;
    this.button.classList.toggle('alarm', alarm);
    if (this.button.dataset.summary === key) return;
    this.button.dataset.summary = key;
    this.button.innerHTML = badge(icon, text);
    this.button.setAttribute('aria-label', text === 'Town reports' ? text : 'Town reports · ' + text);
    this.button.dataset.tip = text === 'Town reports' ? 'Reports, journeys and works' : text + ' · View reports and journeys';
  }

  panel(w, defs, date) {
    const lines = [];
    if (this.delivery) lines.push(`<button class="news-row" data-tile="${this.delivery.source}">${badge('grain',this.delivery.text)}<b>Distribution</b></button>`);
    for (const trip of this.trips) lines.push(`<button class="news-row" data-trip="${e(String(trip.id))}">${badge(iconFor(trip), trip.label)}<b>${trip.out ? 'Outbound' : 'Inbound'} · ${eta(trip)}</b></button>`);
    for (const [id, type] of this.sites) lines.push(`<button class="news-row" data-tile="${id}">${badge('construction', defs[type].name)}<b>${w.map.tiles[id].building.progress}% · Locate</b></button>`);
    // The latest few: the Chronicle keeps the whole record, and this page is for what is on the road or being built.
    const rows = w.events.slice(0, 10).map(headline).map(ev => {
      const tile = this.anchors.get(ev.id), petition = !ev.text.startsWith('The council answered: ') && w.decisions.some(d => d.title === ev.title);
      const action = petition ? 'data-panel="council"' : tile !== undefined ? 'data-tile="' + tile + '"' : 'data-panel="chronicle"';
      return `<button class="news-row ${ev.severity}" ${action}>${ico(ev.severity === 'urgent' ? 'warning' : ALIAS[ev.category] ?? ev.category, 24)}<span><strong>${e(ev.title)}</strong><small>${e(date(ev.day))} · ${e(prose(bare(ev.text).text))}</small></span>${petition ? '<b>Answer</b>' : tile !== undefined ? '<b>Locate</b>' : ''}</button>`;
    });
    return (lines.length ? '<h3>Journeys and works</h3>' + lines.join('') : '') +
      '<h3>Latest reports</h3>' + (rows.join('') || '<p>No reports yet.</p>') + (w.events.length > 10 ? '<p class="ledger-link"><button class="secondary" data-panel="chronicle">All reports in the Chronicle →</button></p>' : '');
  }

  // Pin a single label to the lead figure of each party. Reuse nodes while the camera moves. Beside what is `taken` a mark
  // steps to the right or the left; only a fire or a loss is shown whatever stands there.
  draw(w, renderer, defs, time, placing, stopped, reduced, taken = []) {
    const seen = new Set(), occupied = [], boxes = [], narrow = matchMedia(PHONE).matches;
    // Beside the rail of buttons and at the edge a label has no room for its words: its mark alone stands there.
    const rail = narrow ? 22 : 92, words = 120;
    const pin = (key, spot, text, icon, action, tone = '') => {
      const urgent = tone === 'lost' || tone === 'danger', aside = !spot || urgent ? 0 : ASIDE.find(dx => { const box = footed(spot.x + dx, spot.y - 12, 34, 36); return !taken.some(b => overlaps(b, box)); });
      const p = spot && aside !== undefined ? { x: spot.x + aside, y: spot.y } : null;
      if (!p || !Number.isFinite(p.x + p.y) || p.x < rail || p.x > innerWidth - 22 || p.y < 105 || p.y > innerHeight - 45) return;
      if (seen.has(key) || occupied.length >= 14) return;
      const compact = tone === 'lost' || tone === 'scene' || narrow || p.x < rail + words || p.x > innerWidth - words || occupied.some(q => Math.abs(q.x - p.x) < 150 && Math.abs(q.y - p.y) < 40) || taken.some(b => overlaps(b, footed(p.x, p.y - 12, 2 * words, 36)));
      if (tone !== 'lost' && occupied.some(q => Math.abs(q.x - p.x) < 31 && Math.abs(q.y - p.y) < 31)) return;
      occupied.push(p); seen.add(key); if (tone !== 'in-transit') boxes.push(footed(p.x, p.y - 12, 36, 38));
      let node = this.pins.get(key);
      if (!node) {
        node = document.createElement(action ? 'button' : 'span');
        if (action) Object.assign(node.dataset, action);
        this.layer.append(node); this.pins.set(key, node);
      }
      const style = 'town-pin ' + tone + (compact ? ' compact' : '');
      if (node.className !== style) node.className = style;
      if (node.dataset.tip !== text || node.dataset.icon !== icon) {
        node.dataset.tip = text; node.dataset.icon = icon;
        node.setAttribute('aria-label', text);
        node.innerHTML = badge(icon, text);
      }
      node.style.transform = 'translate(' + Math.round(p.x) + 'px,' + Math.round(p.y - 12) + 'px) translate(-50%,-100%)';
    };
    const delivery = this.delivery;
    let cart = null;
    if (delivery) {
      if (!stopped) delivery.elapsed += Math.min(150, Math.max(0, time - delivery.when));
      delivery.when = time;
      if (delivery.elapsed >= 5400) this.delivery = null;
      else {
        const fraction = reduced ? .5 : delivery.elapsed / 5400;
        cart = { ...pathPosition(delivery.points, fraction), fraction, source:delivery.source, text:delivery.text };
        if (!placing) pin('distribution', renderer.screenForPoint(cart.x,cart.z), delivery.label ?? 'Grain distributed', 'grain', {tile:delivery.source}, 'in-transit');
      }
    }
    if (cart?.text !== renderer.distribution?.text || cart?.fraction !== renderer.distribution?.fraction || cart?.source !== renderer.distribution?.source ||
        (renderer.activity && renderer.activity.distribution.order !== renderer.distribution)) {
      renderer.distribution = cart;
      if (renderer.activity) renderer.activity.distribution.order = cart;
      renderer.touch();
    }
    for (const fire of w.fires ?? []) if (!placing) pin('fire'+fire.tile, renderer.screenForTile(fire.tile), 'Fire', 'warning', {tile:fire.tile}, 'danger');
    for (const [id, f] of this.flashes) {
      if (time >= f.until) { this.flashes.delete(id); continue; }
      if (!placing && !this.sites.has(id)) pin('flash'+id, renderer.screenForTile(id), f.label, f.icon, null, f.urgent ? 'danger' : 'done');
    }
    if (!placing) {
      // What is going on, by its mark alone: the words are in the tip, and a petition's leads to the council.
      for (const h of happenings(w, defs).filter(h => h.weight > 1 && h.scene !== 'meeting').slice(0, 6)) pin('scene' + h.scene, renderer.screenForPoint(h.x, h.z), h.title, h.petition ? 'council' : MARK[h.scene] ?? 'people', h.petition ? { panel: 'council' } : { tile: h.tile }, 'scene');
      for (const a of renderer.activity?.trafficActors ?? []) {
        if (!a.matrix || a.visible === false) continue;
        const v = a.matrix.elements, trip = a.trav;
        const p = renderer.screenFor(v[12], v[13] + .38, v[14]);
        if (trip) pin('trip'+trip.id, p, trip.label + ' · ' + eta(trip), iconFor(trip), {trip:trip.id}, 'in-transit');
        else if (a.traffic === 'cargo') pin('ship'+a.tripId, p, a.facts.quantity + ' ' + a.facts.commodity + ' · ' + a.facts.days + ' d', 'landing', {ship:a.tripId}, 'in-transit');
        else if (a.kind === 'builder' && this.sites.has(a.to.id)) pin('crew'+a.to.id, p, 'Crew · ' + defs[this.sites.get(a.to.id)].name, 'tools', {tile:a.to.id}, 'in-transit');
      }
      for (const {trip, point} of renderer.travelPins ?? []) {
        const c = renderer.camera;
        pin('trip'+trip.id, {x:c.x+point.x*c.zoom,y:c.y+point.y*c.zoom}, trip.label + ' · ' + eta(trip), iconFor(trip), {trip:trip.id}, 'in-transit');
      }
      for (const [id,type] of this.sites) {
        if (occupied.length >= 14) break;
        const b = w.map.tiles[id].building;
        if (b) pin('site'+id, renderer.screenForTile(id), defs[type].name + ' · ' + b.progress + '%' + (this.flashes.has(id) ? ' · ' + this.flashes.get(id).label : ''), 'construction', {tile:id});
      }
    }
    for (const [key, node] of this.pins) if (!seen.has(key)) { node.remove(); this.pins.delete(key); }
    this.boxes = unchanged(this.boxes, boxes);
  }
}
