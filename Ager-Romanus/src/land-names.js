// What a person who knows the country could point to from the walls: the hills, the sea, the rivers, the towns on the
// horizon at their true bearings, and nearer by the farms and hamlets of the town's own land. `namesOf` is pure;
// `LandNames` writes them over the picture and hears of clicks.
import { FRONTIER_REGIONS } from './frontier-region.js';
import { PLACE_COORDINATES } from './settlement-catalog.js';
import { placeForWorld, visiblePlaces } from './atlas-data.js';
import { hamletSpot, hinterlandModel } from './hinterland-model.js';
import { upper } from './kernel.js';
import { atMarket } from './border-trade.js';
import { standingWord } from './border-villages.js';
import { clamp } from './scene-model.js';
import { currentLanguage, translate } from './localization.js';
import { footed, overlaps, within } from './map-chrome.js';

/** Peaks and seas of places without a region of their own. */
const LATIUM = { seas: [['Mare Tyrrhenum', 12.12, 41.68]], peaks: [['Mons Albanus', 12.71, 41.75, 2]], riverNames: [['Tiberis', 12.35, 41.79]] };
const miles = (a, b) => { const k = Math.cos((a.lat + b[1]) / 2 * Math.PI / 180); return Math.hypot((b[0] - a.lon) * 111.32 * k, (b[1] - a.lat) * 111.32) / 1.48; };
const winds = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
const bearing = (land, x, z) => winds[(Math.round(Math.atan2(x - land.centre.x, land.centre.z - z) / (Math.PI / 4)) + 8) % 8];
const away = (place, to, land, x, z) => { const n = Math.round(miles(place, to)); return `${n < 1 ? 'less than a mile' : n === 1 ? 'a mile' : `${n} miles`} to the ${bearing(land, x, z)}`; };

const farmsIn = d => Object.values(d.households).reduce((a, b) => a + b, 0);
/**
 * Every name of a world's country, each `{ key, kind, name, note, x, y, z, near, far, rank }`: `near` and `far` are the
 * heights of view (parcels from top to bottom) between which it is written, `rank` says who gives way.
 */
export function namesOf(world, land) {
  const out = [], place = placeForWorld(world), year = (world.startYearBCE ?? 240) - Math.floor((world.day ?? 0) / 360);
  const add = (kind, name, x, z, lift, near, far, rank, note = '', extra = {}) => out.push({ key: `${kind}/${name}`, kind, name, note, x, y: Math.max(0, land.at(x, z)) + lift, z, near, far, rank, ...extra });
  if (land.own && place) {
    const region = FRONTIER_REGIONS[place.id] ?? LATIUM, taken = new Set([place.name]);
    for (const [name, lon, lat, size = 1] of region.peaks ?? []) {
      // The surveyors' point is moved to the top of the hill it stands on.
      let [x, z] = land.project(lon, lat, place); if (Math.hypot(x - land.centre.x, z - land.centre.z) > 900) continue;
      for (let step = 9, i = 0; i < 40; i++) { let best = land.at(x, z), to = null; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const h = land.at(x + u * step, z + v * step); if (h > best) { best = h; to = [x + u * step, z + v * step]; } } if (to) [x, z] = to; else if ((step /= 2) < 1) break; }
      add('peak', name, x, z, 1 + land.at(x, z) * .06, 6, 400, 5 - size, away(place, [lon, lat], land, x, z));
    }
    for (const [name, lon, lat] of region.seas ?? []) { let [x, z] = land.project(lon, lat, place); const d = Math.hypot(x - land.centre.x, z - land.centre.z), k = Math.min(1, 150 / d); x = land.centre.x + (x - land.centre.x) * k; z = land.centre.z + (z - land.centre.z) * k; if (land.at(x, z) < 0) add('sea', name, x, z, 0, 40, 400, 2); }
    for (const [name, lon, lat] of region.riverNames ?? []) { const [x, z] = land.project(lon, lat, place); if (Math.hypot(x - land.centre.x, z - land.centre.z) < 420) add('stream', name, x, z, .6, 90, 400, 7); }
    for (const p of [...visiblePlaces(year), ...(world.neighbors ?? []).filter(n => PLACE_COORDINATES[n.name]).map(n => ({ id: n.name, name: n.name, lon: PLACE_COORDINATES[n.name][0], lat: PLACE_COORDINATES[n.name][1], neighbour: n.id }))].sort((a, b) => (b.neighbour !== undefined) - (a.neighbour !== undefined))) {
      if (taken.has(p.name) || !Number.isFinite(p.lon)) continue; const [x, z] = land.project(p.lon, p.lat, place), d = Math.hypot(x - land.centre.x, z - land.centre.z); if (d < 62 || d > 620 || land.at(x, z) < -.4) continue; taken.add(p.name);
      add('town', p.name, x, z, 1.4, 12, 400, p.neighbour !== undefined ? 3 : 6, away(place, [p.lon, p.lat], land, x, z), { place: p.id, neighbour: p.neighbour });
    }
  }
  const m = hinterlandModel(world), { width } = world.map, spot = id => [id % width + .5, Math.floor(id / width) + .5];
  // A few farms are drawn for all of them; the number is that of the books, where the town keeps any.
  for (const h of m.hamlets) { const at = hamletSpot(world, m, h), kept = world.country?.[h.district]; if (at) add('hamlet', h.name, at.x, at.z, 1.2, 62, 200, 1, `${kept ? farmsIn(kept) : at.farms} farms`, { select: { kind: 'hamlet', id: h.id } }); }
  for (const e of m.estates) if (Number.isInteger(e.tile)) { const [x, z] = spot(e.tile); add('farm', e.name, x, z, .9, 9, 62, 4, '', { select: { kind: 'estate', id: e.id } }); }
  return out;
}

/** The border peoples by the villages and camps that the country was built with (`seats`): how each stands to the town, or that its people are at the market. */
export function peopleNames(world, land, seats) {
  const here = new Set(atMarket(world).map(g => g.people));
  return seats.flatMap(({ id, def, x, y: z }) => {
    const p = world.settlement?.realm?.peoples[id]; if (!p?.strength) return [];
    return [{ key: `people/${id}`, kind: 'people', name: upper(def.name), note: here.has(id) ? 'at your market today' : p.client ? 'your guest-friends' : standingWord(def, p), x, y: Math.max(0, land.at(x, z)) + 1.4, z, near: 28, far: 400, rank: 0, people: id, stance: p.stance }];
  });
}

/** A hamlet is its farms and not one point: where something stands already, its name goes a little to the side, in its own widths and heights. */
const HERE = [[0, 0]], ABOUT = [...HERE, [0, -1.1], [0, 1.1], [.6, -1.1], [-.6, -1.1], [.6, 1.1], [-.6, 1.1], [1.05, 0], [-1.05, 0], [0, -2.2], [0, 2.2], [.6, -2.2], [-.6, -2.2], [.6, 2.2], [-.6, 2.2]];

/** How far a name at the edge may slide along it, in its own widths or heights. */
const SLIDES = [0, -1.1, 1.1, -2.2, 2.2, -3.3, 3.3];

export class LandNames {
  /** `layer` is the element the names are written into; `onPick` hears of a name that was pressed, and whether it stood at the edge of the picture to point beyond it. */
  constructor(layer, renderer, onPick) {
    this.layer = layer; this.renderer = renderer; this.items = []; this.world = this.stamp = this.key = null; this.seen = ''; this.taken = []; layer.addEventListener('click', e => { const b = e.target.closest('[data-name]'), item = b && this.items.find(i => i.key === b.dataset.name); if (item) onPick(item, item.element.classList.contains('aside')); });
  }
  setWorld(world) {
    // Asked with every picture: nothing can have changed without another day, an order or another language.
    const { land, villages } = this.renderer, stamp = `${world?.day}/${world?.journal?.length}/${currentLanguage()}`; if (world === this.world && land === this.land && stamp === this.stamp) return; this.world = world; this.stamp = stamp;
    const folk = land && world?.map ? peopleNames(world, land, villages?.seats ?? []) : [], key = land && world?.map ? `${currentLanguage()}/${folk.map(f => f.key + f.stance + f.note)}/${world.geography?.placeId}/${world.startYearBCE - Math.floor(world.day / 360)}/${world.estates?.length}/${land.scale}/${world.country?.map(farmsIn)}` : null; if (key === this.key && land === this.land) return;
    this.key = key; this.land = land; this.seen = ''; this.layer.replaceChildren(); this.items = key ? [...folk, ...namesOf(world, land)].sort((a, b) => a.rank - b.rank) : [];
    for (const i of this.items) { const b = document.createElement(i.kind === 'sea' || i.kind === 'stream' ? 'span' : 'button'); if (b.type) b.type = 'button'; b.className = `land-name ${i.kind}${i.stance ? ` ${i.stance}` : ''}`; b.dataset.name = i.key; b.tabIndex = -1; b.append(i.name); if (i.note) { const s = document.createElement('small'); s.append(i.note); b.append(s); } b.hidden = true; i.element = b; this.layer.append(b); }
  }
  /** A place for a name at the edge of the picture that points to what lies beyond it, on the way there from the middle of the view, or a little to the side of it, and as far out as there is room: its box, and the way as an angle on the screen. */
  aside(i, wide, tall, placed) {
    const { width, height, rig } = this.renderer, { x, z, yaw, pitch } = rig.state, u = i.x - x, v = i.z - z, c = Math.cos(yaw), s = Math.sin(yaw), dx = u * c - v * s, dy = (u * s + v * c) * Math.sin(pitch), across = (width / 2 - wide / 2 - 5) / Math.abs(dx || 1e-6), down = (height / 2 - tall / 2 - 5) / Math.abs(dy || 1e-6), reach = Math.min(across, down);
    for (let k = 1; k > .2; k -= .05) for (const slide of SLIDES) { const box = footed(width / 2 + dx * reach * k + (across < down ? 0 : slide * wide), height / 2 + dy * reach * k + tall / 2 + (across < down ? slide * tall : 0), wide, tall); if (within(box, width, height) && !placed.some(q => overlaps(q, box))) return { box, way: Math.atan2(dy, dx) }; }
    return null;
  }
  /** Whether a hill stands between the eye and a point. */
  hidden(eye, i) { for (let k = 1; k < 14; k++) { const t = k / 14, x = eye.x + (i.x - eye.x) * t, z = eye.z + (i.z - eye.z) * t; if (this.land.at(x, z) > eye.y + (i.y - eye.y) * t + .05) return true; } return false; }
  /** Puts every name in its place for the view as it is, clear of the lists of boxes already `taken`; cheap when nothing has moved. */
  place(show, taken = []) {
    const r = this.renderer, eye = r.eye?.position; if (!eye || !this.items.length) return;
    const span = r.walk ? 10 : r.span, seen = show ? `${eye.x.toFixed(2)}/${eye.y.toFixed(2)}/${eye.z.toFixed(2)}/${(r.walk ? r.walk.info().heading : r.yaw).toFixed(3)}/${r.width}/${r.height}` : 'off';
    const still = seen === this.seen;
    if (still && (!show || (taken.length === this.taken.length && taken.every((list, i) => list === this.taken[i])))) return;
    this.seen = seen; this.taken = taken; this.layer.hidden = !show;
    if (!show) return;
    const placed = taken.flat();
    for (const i of this.items) {
      const b = i.element, people = i.kind === 'people', loose = people || i.kind === 'hamlet'; let on = span >= i.near && span <= i.far;
      if (on) {
        const p = r.screenFor(i.x, i.y, i.z), wide = i.wide ??= people ? 42 + Math.max(translate(i.name).length * 8, translate(i.note).length * 6) : 9 + translate(i.name).length * (i.kind === 'sea' ? 13 : 8), tall = loose ? 40 : i.note ? 30 : 18; let box = null, beyond = null;
        // A moving message may uncover the village between the moment a
        // player sees its arrow and the click. Keep that arrow's destination
        // and, where possible, its position until the camera moves.
        if (people && still && i.arrow && !b.hidden) {
          beyond = placed.some(q => overlaps(q, i.arrow.box)) ? this.aside(i, wide, tall, placed) : i.arrow;
        }
        if (!beyond && p.z < 1) for (const [u, v] of loose ? ABOUT : HERE) {
          const at = footed(p.x + u * wide, p.y + v * tall, wide, tall); if (!within(at, r.width, r.height) || placed.some(q => overlaps(q, at))) continue;
          box = at; break;
        }
        if (people) {
          if (!box) beyond ??= this.aside(i, wide, tall, placed);
          i.arrow = beyond;
          box ??= beyond?.box;
          b.classList.toggle('aside', !!beyond);
          if (beyond) b.style.setProperty('--way', `${beyond.way.toFixed(2)}rad`);
        }
        on = !!box && (people || i.kind === 'sea' || !this.hidden(eye, i));
        if (on) { placed.push(box); b.style.transform = `translate(${(box[0] + wide / 2).toFixed(1)}px,${box[3].toFixed(1)}px) translate(-50%,-100%)`; b.style.opacity = String(clamp(Math.min((span / i.near - .9) * 6, (1.08 - span / i.far) * 8), .2, 1)); }
      }
      if (b.hidden === on) b.hidden = !on;
    }
  }
}
