// An appointment may mature while the player is anywhere. Its report opens in place.
// The only operation that moves the walker is following a route (rounds-ui.js).
import { escapeHTML as e } from './view.js';
import { faceHTML } from './face-picture.js';
import { standing } from './answer-ui.js';
import { order } from './polity-ui-kit.js';
import { personOf, you } from './polity/state.js';
import { isYours, seenByYou, view } from './polity/desk.js';
import { ageOf } from './polity/people.js';

/** Where on the map a place lies that a matter names. The first line that fits counts. */
const PLACES = [
  [/^Your (door|hall|kitchen|desk|house|quarters)/, 'own'], [/temple|altar|shrine/i, 'temple'], [/lagoon|river|bank|bar$|Natiso|mouth/i, 'bank'], [/landing|harbour|quay|channel|ferry/i, 'quay'], [/store$|warehouse|treasury/i, 'granary'], [/kiln|mint/i, 'workshop'], [/market/i, 'market'],
  [/farm|field|floor|allotments|plots/i, 'field'], [/streets|damage|crossroads|fountain|site|guarded/i, 'home'], [/spring|pine|hill|stream|boundary|hauling|heights|salt/i, 'country'], [/gate|road|ditch|rampart|wall|fort|post|camp|pass|tower|Kese/i, 'gate'],
];
const placeOf = name => PLACES.find(([re]) => re.test(name))?.[1] ?? 'forum';
/** The petitions of the older books are heard at the council house; what they are about lies elsewhere. */
const ABOUT = Object.freeze({ harvest: 'field', woodland: 'country', crowding: 'home', 'boundary-stones': 'country', 'foreign-ship': 'quay', 'caravan-arrives': 'market', 'grain-dealers': 'market', washout: 'gate', wolves: 'country', 'grain-fleet': 'quay', wreck: 'quay', omen: 'temple', portent: 'temple', players: 'gate', earthquake: 'home', flood: 'bank', tempest: 'quay', locusts: 'field', threat: 'gate', pestilence: 'home', murrain: 'field', 'peer-refugees': 'gate', 'army-winter': 'gate', 'army-march': 'gate', 'crop-damage': 'field', 'store-damage': 'granary', sanctuary: 'country', colonists: 'gate', captives: 'market', 'open-cosa': 'gate', 'liris-bridge': 'gate', survey: 'field' });
const MOST = 5;
export const people = (w, c) => [...new Set([c.data.man, c.petitioner, ...c.witnesses])].map(id => personOf(w, id)).filter(p => p && p.id !== you(w) && p.where === 'town').slice(0, 3);
const guise = (w, p) => ageOf(w, p) < 14 ? 'child' : p.sex === 'f' ? 'woman' : p.roles.includes('council') ? 'citizen' : 'man';
/** The figures on the spot: those whose matter it is, and somebody who has stopped to listen. */
export const company = (w, named) => [...named.map(p => guise(w, p)), 'man', 'woman', 'man'].slice(0, Math.min(MOST, Math.max(3, named.length + 1)));
export const meetingPlace = (c, v) => c.kind === 'petition' ? ABOUT[c.data.kind] ?? 'forum' : placeOf(v.place ?? c.place);

export function createVisit(tools) {
  let now = null;
  const card = () => document.getElementById('visit-card');
  function show() {
    const w = tools.world(), c = w.desk.cases.find(x => x.id === now?.id), v = c && c.state !== 'settled' ? view(w, c) : null; if (!v || c.step !== now.step) { leave(); return; }
    const mine = isYours(w, c), named = people(w, c), saw = seenByYou(w, c), previous = card();
    const box = previous ?? document.body.appendChild(document.createElement('div'));
    const scroll = box.scrollTop, focus = box.contains(document.activeElement) && document.activeElement.dataset;
    box.id = 'visit-card'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', v.title);
    box.innerHTML = `<header><small>${e(v.place ?? c.place)}</small><h3>${e(v.title)}</h3>${named.length ? `<div class="visit-people">${named.map(p => `<span>${faceHTML(p.id, p.name, 'small')}<b>${e(p.name)}</b><small>${e(standing(w, p.id))}</small></span>`).join('')}</div>` : ''}</header>
      <div data-business-clock></div>
      <p class="visit-saw"><b>You saw it:</b> ${e(saw.map(f => f.claim).join(' '))}</p>
      <div class="pl-choices">${v.options.map(o => order(w, { type: 'polity.case', case: c.id, way: mine ? 'decide' : 'write', option: o.id, person: '' }, `${e(o.label)}${o.present ? ' <i class="only-here">only here</i>' : ''}`, { kind: mine ? 'cta plain' : 'secondary', hint: e(o.text) })).join('')}</div>
      <button type="button" class="secondary" data-action="visit-leave">Answer later</button>`;
    tools.paint(box);
    const button = !previous ? box.querySelector('[data-order]:not([aria-disabled])') :
      focus && [...box.querySelectorAll('button')].find(({ dataset: d }) =>
        focus.clock && d.clock === focus.clock || focus.order && d.order === focus.order || focus.action && d.action === focus.action);
    if (button) button.focus({ preventScroll: true });
    box.scrollTop = scroll;
  }
  function go(c, back) {
    if (!view(tools.world(), c)) return;
    if (now) leave(true);
    now = { id: c.id, step: c.step, back };
    document.body.classList.add('visiting'); show();
  }
  function leave(silent = false) {
    if (!now) return;
    const { back } = now; now = null;
    card()?.remove(); document.body.classList.remove('visiting');
    if (!silent) back?.();
  }
  return { go, leave, show, get at() { return now?.id ?? null; } };
}
