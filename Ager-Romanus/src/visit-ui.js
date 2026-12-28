// Going to see for yourself. The page closes, the view goes to the place the matter is about, and the people of the matter
// stand there: in the street, in the fields, or before you in your own atrium. A short card says what you saw that nobody had
// told you, and holds the answers. One may leave at any moment, and then the page is there again where it was.
import { escapeHTML as e } from './view.js';
import { doorOf, happenings, meetAt, stands } from './happenings.js';
import { ownHouse } from './interior-plan.js';
import { faceHTML } from './face-picture.js';
import { standing } from './answer-ui.js';
import { order } from './polity-ui-kit.js';
import { personOf, you } from './polity/state.js';
import { isYours, seenByYou, view } from './polity/desk.js';
import { visualFor } from './scene-model.js';
import { ageOf } from './polity/people.js';
import { distanceFor } from './camera-rig.js';

/** Where on the map a place lies that a matter names. The first line that fits counts. */
const PLACES = [
  [/^Your (door|hall|kitchen|desk|house|quarters)/, 'own'], [/temple|altar|shrine/i, 'temple'], [/lagoon|river|bank|bar$|Natiso|mouth/i, 'bank'], [/landing|harbour|quay|channel|ferry/i, 'quay'], [/store$|warehouse|treasury/i, 'granary'], [/kiln|mint/i, 'workshop'], [/market/i, 'market'],
  [/farm|field|floor|allotments|plots/i, 'field'], [/streets|damage|crossroads|fountain|site|guarded/i, 'home'], [/spring|pine|hill|stream|boundary|hauling|heights|salt/i, 'country'], [/gate|road|ditch|rampart|wall|fort|post|camp|pass|tower|Kese/i, 'gate'],
];
const placeOf = name => PLACES.find(([re]) => re.test(name))?.[1] ?? 'forum';
/** The petitions of the older books are heard at the council house; what they are about lies elsewhere. */
const ABOUT = Object.freeze({ harvest: 'field', woodland: 'country', crowding: 'home', 'boundary-stones': 'country', 'foreign-ship': 'quay', 'caravan-arrives': 'market', 'grain-dealers': 'market', washout: 'gate', wolves: 'country', 'grain-fleet': 'quay', wreck: 'quay', omen: 'temple', portent: 'temple', players: 'gate', earthquake: 'home', flood: 'bank', tempest: 'quay', locusts: 'field', threat: 'gate', pestilence: 'home', murrain: 'field', 'peer-refugees': 'gate', 'army-winter': 'gate', 'army-march': 'gate', 'crop-damage': 'field', 'store-damage': 'granary', sanctuary: 'country', colonists: 'gate', captives: 'market', 'open-cosa': 'gate', 'liris-bridge': 'gate', survey: 'field' });
const NEAR = 1.05, LOW = .47, WIDE = 900, GLIDE = 900, MOST = 5;
export const people = (w, c) => [...new Set([c.data.man, c.petitioner, ...c.witnesses])].map(id => personOf(w, id)).filter(p => p && p.id !== you(w) && p.where === 'town').slice(0, 3);
const guise = (w, p) => ageOf(w, p) < 14 ? 'child' : p.sex === 'f' ? 'woman' : p.roles.includes('council') ? 'citizen' : 'man';
/** The figures on the spot: those whose matter it is, and somebody who has stopped to listen. */
const company = (w, c, named) => [...named.map(p => guise(w, p)), 'man', 'woman', 'man'].slice(0, Math.min(MOST, Math.max(3, named.length + 1)));

/** Turns a view until no roof stands between the eye and the people in it: the first of the ways round that is open, else the one least shut. */
function inSight(w, at, to) {
  const { map } = w, far = distanceFor(to.span), tall = (x, z) => { const t = map.tiles[Math.floor(z) * map.width + Math.floor(x)]; return t && Math.floor(x) >= 0 && Math.floor(x) < map.width && t.building && t.building.type !== 'road' && t.building.type !== 'forum' ? t.building.type === 'temple' ? 1.4 : .95 : 0; };
  // The card pushes what is looked at to one side: the line that counts runs from where the eye really is.
  const shut = yaw => { const v = framed(at.x, at.z, yaw, to.span, to.pitch), eye = { x: v.x + Math.sin(yaw) * Math.cos(to.pitch) * far, y: Math.sin(to.pitch) * far, z: v.z + Math.cos(yaw) * Math.cos(to.pitch) * far }; let n = 0; for (let k = 0; k <= 30; k++) { const t = k / 30, x = at.x + (eye.x - at.x) * t, z = at.z + (eye.z - at.z) * t; for (const [i, j] of [[0, 0], [.12, 0], [-.12, 0], [0, .12], [0, -.12]]) if (t * Math.hypot(eye.x - at.x, eye.z - at.z) > .22 && tall(x + i, z + j) > .1 + eye.y * t) { n += 1 + 3 * t; break; } } return n; };
  let best = to.yaw, least = shut(best); for (const off of [.35, -.35, .7, -.7, 1.1, -1.1, 1.5, -1.5, 2.1, -2.1, 2.7, -2.7]) { if (!least) break; const n = shut(to.yaw + off); if (n < least) { least = n; best = to.yaw + off; } }
  return framed(at.x, at.z, best, to.span, to.pitch);
}
/** Has the people of a matter stand where it is, and answers with a view of them that leaves room for a card; `clearStage` sends them home. */
export function stage(w, definitions, c, span = 2.3, pitch = .27) {
  const { where, own } = whereOf(w, definitions, c), v = view(w, c); meetAt({ id: `${c.id}/${c.step}`, where: where === 'own' ? 'home' : where, tile: where === 'own' ? houseWithRoom(w, definitions, own) : null, title: v?.title ?? '', people: company(w, c, people(w, c)) });
  const at = happenings(w, definitions).find(h => h.scene === 'meeting'), front = where === 'own' || where === 'home' ? .69 : .12; if (!at) return null;
  const spot = { x: at.x + Math.sin(at.turn) * front, z: at.z + Math.cos(at.turn) * front }; return inSight(w, spot, { yaw: at.turn + .4, span, pitch });
}
export const clearStage = () => meetAt(null);
/** The forum of a morning with you in your toga and those about you who want a word, and a view into it. */
export function stageForum(w, definitions, around) {
  meetAt({ id: `forum/${w.day}`, where: 'forum', tile: null, title: 'The forum', people: ['citizen', ...around.map(p => guise(w, p))].slice(0, MOST) });
  const at = happenings(w, definitions).find(h => h.scene === 'meeting'); return at ? inSight(w, { x: at.x + Math.sin(at.turn) * .12, z: at.z + Math.cos(at.turn) * .12 }, { yaw: at.turn + .4, span: 1.15, pitch: .15 }) : null;
}
/** The kind of place a matter is about, and your own house where it comes to your door. */
const whereOf = (w, definitions, c) => { const where = c.kind === 'petition' ? ABOUT[c.data.kind] ?? 'forum' : placeOf(view(w, c)?.place ?? c.place); return { where, own: where === 'own' ? ownHouse(w, definitions) : null }; };
/** Where on the ground a matter is to be found: {x, z, turn}, the same spot at which a visit to it takes place. */
export function spotOf(w, definitions, c) {
  const { where, own } = whereOf(w, definitions, c), tile = where === 'own' ? houseWithRoom(w, definitions, own) : null;
  meetAt({ id: `${c.id}/${c.step}`, where: where === 'own' ? 'home' : where, tile, title: '', people: [] });
  try { const at = happenings(w, definitions).find(h => h.scene === 'meeting'); return at ? { x: at.x, z: at.z, turn: at.turn, tile: at.tile } : null; } finally { meetAt(null); }
}

/** The view of a spot with room left for the card: beside it on a wide screen, below it on a narrow one. */
function framed(x, z, yaw, span = NEAR, pitch = LOW) {
  // The card lies beside the people on a wide screen and below them on a narrow one: the lens is shifted, not turned.
  return { x, z, span, yaw, pitch, ...(innerWidth >= WIDE ? { sx: .17, sy: -.02 } : { sx: 0, sy: .27 }) };
}
/** Your own house where there is room before its door, and otherwise the first house of the town that has some. */
function houseWithRoom(w, definitions, own) {
  const { map } = w, homes = map.tiles.filter(t => stands(t) && visualFor(t.building.type, definitions) === 'housing'), open = t => { const { turn } = doorOf(map, t), at = map.tiles[(t.y + Math.round(Math.cos(turn))) * map.width + t.x + Math.round(Math.sin(turn))]; return !!at && !at.building && at.terrain !== 'water'; };
  return own !== null && open(map.tiles[own]) ? own : (homes.find(open) ?? homes[0])?.id ?? null;
}
/** One visit at a time. `tools` lends the renderer, the way in and out of the atrium, and what is to happen when one leaves. */
export function createVisit(tools) {
  let now = null, gliding = 0;
  const card = () => document.getElementById('visit-card');
  /** Moves the eye from one view to another, or sets it there at once where motion is not wanted. */
  function glide(to) {
    const r = tools.renderer; cancelAnimationFrame(gliding); if (!r.setView) return; if (tools.still()) { r.setView(to); return; }
    const from = r.view(), start = performance.now(), turn = Math.atan2(Math.sin(to.yaw - from.yaw), Math.cos(to.yaw - from.yaw)), at = (a, b, k) => a + (b - a) * k;
    const step = t => { const k = Math.min(1, (t - start) / GLIDE), s = k * k * (3 - 2 * k); r.setView({ x: at(from.x, to.x, s), z: at(from.z, to.z, s), span: from.span * (to.span / from.span) ** s, yaw: from.yaw + turn * s, pitch: at(from.pitch, to.pitch, s), sx: at(from.sx ?? 0, to.sx ?? 0, s), sy: at(from.sy ?? 0, to.sy ?? 0, s) }); if (k < 1) gliding = requestAnimationFrame(step); };
    gliding = requestAnimationFrame(step);
  }
  function show() {
    const w = tools.world(), c = w.desk.cases.find(x => x.id === now?.id), v = c && c.state !== 'settled' ? view(w, c) : null; if (!v || c.step !== now.step) { leave(); return; }
    const mine = isYours(w, c), named = people(w, c), saw = seenByYou(w, c), box = card() ?? document.body.appendChild(document.createElement('div'));
    box.id = 'visit-card'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', v.title);
    box.innerHTML = `<header><small>${e(v.place ?? c.place)}</small><h3>${e(v.title)}</h3>${named.length ? `<div class="visit-people">${named.map(p => `<span>${faceHTML(p.id, p.name, 'small')}<b>${e(p.name)}</b><small>${e(standing(w, p.id))}</small></span>`).join('')}</div>` : ''}</header>
      <p class="visit-saw"><b>You saw it:</b> ${e(saw.map(f => f.claim).join(' '))}</p>
      <div class="pl-choices">${v.options.map(o => order(w, { type: 'polity.case', case: c.id, way: mine ? 'decide' : 'write', option: o.id, person: '' }, `${e(o.label)}${o.present ? ' <i class="only-here">only here</i>' : ''}`, { kind: mine ? 'cta plain' : 'secondary', hint: e(o.text) })).join('')}</div>
      <button type="button" class="secondary" data-action="visit-leave">Answer later, and go back</button>`;
    tools.paint(box); box.querySelector('[data-order]:not([aria-disabled])')?.focus({ preventScroll: true });
  }
  /** Goes to a matter that you have just been to see. */
  function go(c, back) {
    const w = tools.world(), v = view(w, c); if (!v) return; if (now) leave(true);
    const named = people(w, c), { where, own } = whereOf(w, tools.definitions(), c), r = tools.renderer;
    now = { id: c.id, step: c.step, back, was: r.view?.() ?? null, inside: false };
    if (own !== null && !tools.still() && tools.enter(own, (named.length ? named : [{ id: 'caller', name: v.title, sex: 'm', roles: [] }]).map(p => ({ id: p.id, name: p.name, text: v.title, woman: p.sex === 'f', dress: p.roles.includes('council') ? 'toga' : 'tunic' })))) now.inside = true;
    else {
      const tile = where === 'own' ? houseWithRoom(w, tools.definitions(), own) : null; meetAt({ id: `${c.id}/${c.step}`, where: where === 'own' ? 'home' : where, tile, title: v.title, people: company(w, c, named) }); tools.refresh();
      const at = happenings(w, tools.definitions()).find(h => h.scene === 'meeting'); if (at) { const front = where === 'own' || where === 'home' ? .69 : .12; if (r.setView) glide(framed(at.x + Math.sin(at.turn) * front, at.z + Math.cos(at.turn) * front, at.turn + .4)); else r.focusTile?.(at.tile); }
    }
    document.body.classList.add('visiting'); show();
  }
  /** Back to where one was. `silent` when another visit follows at once. */
  function leave(silent = false) {
    if (!now) return; const { was, back, inside } = now; now = null; cancelAnimationFrame(gliding); card()?.remove(); document.body.classList.remove('visiting');
    if (inside) tools.exit(); else { meetAt(null); tools.refresh(); } if (was) tools.renderer.setView?.(was); if (!silent) back?.();
  }
  return { go, leave, show, get at() { return now?.id ?? null; } };
}
