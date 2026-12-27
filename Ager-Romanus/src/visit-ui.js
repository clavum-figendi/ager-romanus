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
export const company = (w, named) => [...named.map(p => guise(w, p)), 'man', 'woman', 'man'].slice(0, Math.min(MOST, Math.max(3, named.length + 1)));
export const meetingPlace = (c, v) => c.kind === 'petition' ? ABOUT[c.data.kind] ?? 'forum' : placeOf(v.place ?? c.place);

/** The view of a spot with room left for the card: beside it on a wide screen, below it on a narrow one. */
function framed(x, z, yaw) {
  const beside = innerWidth >= WIDE ? .17 * NEAR * innerWidth / innerHeight : 0, below = (innerWidth >= WIDE ? .02 : .13) * NEAR / Math.sin(LOW);
  return { x: x + Math.cos(yaw) * beside + Math.sin(yaw) * below, z: z - Math.sin(yaw) * beside + Math.cos(yaw) * below, span: NEAR, yaw, pitch: LOW };
}
/** Your own house where there is room before its door, and otherwise the first house of the town that has some. */
export function houseWithRoom(w, definitions, own) {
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
    const step = t => { const k = Math.min(1, (t - start) / GLIDE), s = k * k * (3 - 2 * k); r.setView({ x: at(from.x, to.x, s), z: at(from.z, to.z, s), span: from.span * (to.span / from.span) ** s, yaw: from.yaw + turn * s, pitch: at(from.pitch, to.pitch, s) }); if (k < 1) gliding = requestAnimationFrame(step); };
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
    const named = people(w, c), where = meetingPlace(c, v), own = where === 'own' ? ownHouse(w, tools.definitions()) : null, r = tools.renderer;
    now = { id: c.id, step: c.step, back, was: r.view?.() ?? null, inside: false };
    if (own !== null && !tools.still() && tools.enter(own, (named.length ? named : [{ id: 'caller', name: v.title, sex: 'm', roles: [] }]).map(p => ({ id: p.id, name: p.name, text: v.title, woman: p.sex === 'f', dress: p.roles.includes('council') ? 'toga' : 'tunic' })))) now.inside = true;
    else {
      const tile = where === 'own' ? houseWithRoom(w, tools.definitions(), own) : null; meetAt({ id: `${c.id}/${c.step}`, where: where === 'own' ? 'home' : where, tile, title: v.title, people: company(w, named) }); tools.refresh();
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
