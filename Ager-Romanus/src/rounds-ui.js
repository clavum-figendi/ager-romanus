// A round has three views: the day's itinerary, the way to a meeting, and the
// people there. Walking and the calendar continue independently.
import { escapeHTML as e } from './view.js';
import { ico } from './icons.js';
import { inDays, order } from './polity-ui-kit.js';
import { you } from './polity/state.js';
import { freeParts, firstFree, orders } from './polity/desk.js';
import { faceHTML, paintFaces } from './face-picture.js';
import { standing } from './answer-ui.js';
import { meetAt } from './happenings.js';
import { roundStops, arrangeMeeting, parcelApproach, atVenue } from './street-rounds.js';
import { installRoundsStyles } from './rounds-styles.js';
import { basis, disc } from './surety.js';

const action = (act, label, attrs = '') => `<button type="button" data-round="${act}" ${attrs}>${label}</button>`;
const timing = (w, stop) => stop.due === undefined ? stop.kind : `${stop.kind} · due ${inDays(w, stop.due)}`;
function timeLeft(w) {
  if (!w.constitution) return '';
  const count = freeParts(w);
  return `<span class="round-hours"><span aria-hidden="true">${[1, 2, 3, 4].map(i => `<i class="${i <= count ? 'free' : ''}"></i>`).join('')}</span>${count === 1 ? 'One part' : count + ' parts'} free</span>`;
}

function itinerary(w, stops) {
  return `<h2>Make the rounds</h2><p>Choose a stop to walk there. You can stop or take over at any bend.</p>
    <div class="round-stops">${stops.map((s, i) => action('choose', `
      ${s.named[0] ? faceHTML(s.named[0].id, s.named[0].name, 'small') : ico(s.debate ? 'council' : 'forum', 32)}
      <span><small>${e(timing(w, s))}</small><b>${e(s.title)}</b><span>${e(s.place)}</span></span>${ico('walk', 24)}`, `data-index="${i}" data-stop="${e(s.id)}"`)).join('') || '<p>Nobody is waiting for you in town today.</p>'}</div>`;
}

function hearing(w, stop, against) {
  if (stop.private) return `<h2>${e(stop.title)}</h2><small>${e(stop.place)}</small><div class="round-side">${action('hear', 'Hear both sides')}</div>`;
  const who = stop.named.map(p => `<div class="round-who">${faceHTML(p.id, p.name, 'small')}<span>${e(p.name)}<small>${e(standing(w, p.id))}</small></span></div>`).join('');
  const debate = stop.debate ? `<div class="round-side" role="group" aria-label="Which way will you argue?">${[false, true].map(side => action(side ? 'against' : 'for', side ? 'Argue against' : 'Argue for', `aria-pressed="${side === against}"`)).join('')}</div><small>Each appeal takes one part of your day.</small>` : '';
  return `<h2>${e(stop.title)}</h2><small>${e(stop.place)} · ${e(timing(w, stop))}</small>
    ${who}<p>${e(stop.text)}</p>
    ${stop.notes?.length ? `<p class="round-find" role="status"><b>What you see</b> ${e(stop.notes.join(' '))}</p>` : ''}
    ${stop.voices?.map(v => `<blockquote>${e(v)}</blockquote>`).join('') ?? ''}
    ${debate}<div class="round-choices">${stop.choices.map(({ command, label, hint }) => {
      const cmd = stop.debate ? { ...command, against } : command;
      // The desk can schedule a full day’s overflow for later. Make this explicit
      // before a player commits, and never book the same encounter twice.
      if (w.constitution) {
        const parts = cmd.type === 'polity.case' ? orders[cmd.type].parts(w, cmd) : 1;
        const day = parts ? firstFree(w, you(w), parts) : w.day;
        if (day > w.day) label += ' · ' + inDays(w, day);
        if (day > w.day && stop.due !== undefined && day >= stop.due) hint = 'This may be settled before you can act.';
      }
      return order(w, cmd, e(label), { hint: e(hint || '') });
    }).join('')}</div>
    ${stop.fallback ? `<p class="round-warning"><b>If you do nothing</b><br>${e(stop.fallback)}</p>` : ''}
    ${stop.warning ? `<p class="round-warning">${e(stop.warning)}</p>` : ''}
    <footer class="round-basis">${basis(stop.source, stop.sure) || disc('invented')}</footer>`;
}

const compass = `<svg width="48" height="48" viewBox="-25 -25 50 50" fill="none" stroke="currentColor" aria-hidden="true">
  <circle r="23"/><circle r="19" stroke-dasharray="1 4.969"/><path d="M0 -21 0 -25M0 21 0 25M-21 0H-25M21 0H25"/>
  <g data-bearing><path d="M0 -16 7 11 0 6 -7 11Z" fill="#edce90"/><path d="M0 -16 0 6 -7 11Z" fill="#9e6124"/></g>
</svg>`;
function enRoute(stop, guiding, hurry) {
  return `<div class="round-road">${compass}<div><small>${e(stop.place)} · <span data-distance></span></small><b>${e(stop.title)}</b></div></div>
    <div class="round-side">${guiding ? action('stop', 'Stop walking') + action('pace', hurry ? 'Normal pace' : 'Walk faster') : action('walk', 'Walk there')}</div>`;
}

const distance = (at, to) => Math.hypot(to.x - at.x, to.z - at.z);

export function createRounds({ renderer, world, definitions, reduced, notify, cue, privateHearing, clock }) {
  let card, stops, stop, target, showing, against, guided, hurry, revision, day, frameWidth, frameHeight, onArrival;
  const places = new WeakMap();
  const repaint = () => renderer.setWorld(world());
  // An open card is never proof of presence. Remember the rendezvous across
  // closing a panel, then measure from the current position when an order is made.
  function here(id) {
    return atVenue(world(), definitions(), id, renderer.walkInfo?.(), places.get(world()));
  }
  function meetingPlace(id) {
    if (!here(id)) return null;
    const at = renderer.walkInfo();
    return at.indoors ? at.place : places.get(world()).place;
  }
  // The door and the desk open the same case. Show only meetings that
  // belong to this house or public building and are still actionable.
  // Whoever stands in the room speaks for himself.
  function interiorLinks(indoors, present = []) {
    const w = world();
    if (!w.constitution) return '';
    return roundStops(w).filter(s => (s.private || s.id.startsWith('case-')) && !present.includes(s.id) &&
      atVenue(w, definitions(), s.id, { indoors })).map(s =>
      `<p class="walk-quiet"><button type="button" class="secondary" data-action="${s.private ? 'private-hearing' : 'on-site'}" data-case="${e(s.id)}">${s.private ? 'Private hearing' : 'Open case'} · ${e(s.title)}</button></p>`).join('');
  }
  function clearMeeting() {
    renderer.walker?.stopGuide();
    const staged = stop && !stop.parcel;
    stop = target = onArrival = null; guided = hurry = against = false;
    if (staged) { meetAt(null); repaint(); }
  }
  function close() {
    if (!card) return;
    card.remove(); card = null; showing = ''; clearMeeting();
    document.body.classList.remove('on-rounds');
    renderer.canvas.focus({ preventScroll: true });
  }
  function render(screen, keep = false) {
    showing = card.dataset.screen = screen;
    const w = world();
    const top = keep ? card.scrollTop : 0;
    const focus = card.contains(document.activeElement) && document.activeElement.dataset;
    const details = keep && card.querySelector('details')?.open;
    card.innerHTML = `<header>${stop && !stop.parcel ? action('list', '‹ All stops') : `<b>${stop ? 'On foot' : 'In the streets'}</b>`}
      ${timeLeft(w)}${action('close', ico('close', 22), 'aria-label="End the rounds"')}</header>
      <div data-business-clock data-beside></div>
      <section>${screen === 'list' ? itinerary(w, stops) : screen === 'road' ? enRoute(stop, guided, hurry) : hearing(w, stop, against)}</section>`;
    clock();
    if (details) card.querySelector('details')?.setAttribute('open', '');
    if (focus && document.activeElement === document.body) {
      const previous = [...card.querySelectorAll('button')].find(({ dataset: d }) =>
        focus.clock && d.clock === focus.clock ||
        keep && (focus.stop ? d.stop === focus.stop : focus.round && d.round === focus.round || focus.order && d.order === focus.order));
      previous?.focus({ preventScroll: true });
    }
    if (screen !== 'road') paintFaces(card, w);
    card.scrollTop = top;
  }
  function list() {
    clearMeeting(); stops = roundStops(world()); render('list');
  }
  function faceGuests(at) {
    frameWidth = innerWidth; frameHeight = innerHeight;
    if (reduced()) return;
    const narrow = frameWidth <= 760 && frameHeight >= frameWidth;
    const short = frameHeight <= 520;
    const offset = narrow || stop.parcel ? 0 : short ? .41 : .21;
    renderer.walkPose({
      heading: Math.atan2(target.faceX - at.x, target.faceZ - at.z) - offset,
      pitch: stop.parcel ? .03 : narrow ? .17 : short ? -.23 : -.17
    });
  }
  // The walker is already there. Only turn the head, never set the feet.
  function receive(at) {
    guided = false;
    const callback = onArrival ?? (stop.private ? privateHearing : null);
    onArrival = null;
    faceGuests(at);
    if (stop.parcel) {
      close(); callback?.(); return;
    }
    places.set(world(), { id: stop.id, step: stop.step, where: stop.where, place: stop.place, target });
    render('hearing'); cue(); callback?.();
  }
  function walk() {
    renderer.selectUnit(null);
    const at = renderer.walkInfo();
    if (!at.raised && distance(at, target) < .09) { receive(at); return true; }
    guided = renderer.walk.routeTo(target.x, target.z, true);
    if (!guided) return false;
    hurry = false;
    render('road'); updateRoad(at); return true;
  }
  function choose(s, after) {
    if (!s) return false;
    clearMeeting();
    stop = s; onArrival = after;
    const w = world(), defs = definitions(), g = renderer.walk.ground;
    target = s.parcel ? parcelApproach(w, defs, s.tile, g, renderer.walkInfo()) : arrangeMeeting(w, defs, s, g, renderer.walkInfo());
    if (target?.place) stop = { ...s, place: target.place };
    if (target && walk()) { if (!s.parcel && stop) repaint(); return true; }
    if (s.parcel) close(); else list();
    notify('No clear path. Use the records or try a different approach.');
    return false;
  }
  function updateRoad(at) {
    const dx = target.x - at.x, dz = target.z - at.z, d = Math.hypot(dx, dz);
    if (guided && !renderer.walk.guided) {
      guided = false;
      if (!at.raised && d < .09) { receive(at); return; }
      render('road');
    }
    if (!guided && !at.raised && d < .12) { receive(at); return; }
    const paces = Math.max(1, Math.round((guided ? renderer.walk.remaining : d) * 10 / 1.48)), range = card.querySelector('[data-distance]');
    const words = paces === 1 ? 'One pace' : `About ${paces} paces`;
    if (range.textContent !== words) range.textContent = words;
    const arrow = card.querySelector('[data-bearing]'), rotation = `rotate(${Math.round((at.heading - Math.atan2(dx, dz)) * 180 / Math.PI)})`;
    if (arrow.getAttribute('transform') !== rotation) arrow.setAttribute('transform', rotation);
  }
  function click(ev) {
    const b = ev.target.closest('[data-round]'); if (!b) return;
    switch (b.dataset.round) {
      case 'close': close(); break;
      case 'list': list(); break;
      case 'choose': choose(stops[+b.dataset.index]); break;
      case 'hear': if (here(stop.id)) privateHearing(); break;
      case 'walk': if (!walk()) notify('The route is blocked. Try another approach.'); break;
      case 'stop': renderer.walk.stopGuide(); updateRoad(renderer.walkInfo()); break;
      case 'pace':
        hurry = !hurry; renderer.walk.hurry(hurry);
        b.textContent = hurry ? 'Normal pace' : 'Walk faster'; break;
      case 'for': case 'against': {
        const top = card.scrollTop;
        against = b.dataset.round === 'against'; render('hearing'); card.scrollTop = top;
        card.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
        break;
      }
    }
  }
  function begin(id, current, after) {
    close(); installRoundsStyles();
    revision = current; day = world().day;
    document.body.classList.add('on-rounds');
    card = document.createElement('aside'); card.id = 'rounds'; card.setAttribute('aria-label', 'On foot');
    card.addEventListener('click', click); document.body.append(card);
    if (!id) { list(); return true; }
    const s = id.parcel ? id : roundStops(world()).find(s => s.id === id);
    if (s && choose(s, after)) return true;
    close(); return false;
  }
  function track(at, current) {
    if (!card) return;
    if (!at || at.indoors) { close(); return; }
    if (!stop?.parcel && (revision !== current || day !== world().day)) {
      const wasDay = day;
      revision = current; day = world().day;
      if (!stop) { stops = roundStops(world()); render('list', true); return; }
      const updated = roundStops(world()).find(s => s.id === stop.id && s.step === stop.step);
      if (!updated || updated.where !== stop.where) {
        if (day !== wasDay) notify('The business has changed. Check who is still waiting.');
        list(); return;
      }
      stop = target.place ? { ...updated, place: target.place } : updated;
      render(showing, true);
    }
    if (showing === 'hearing' && (at.raised || distance(at, target) > .45)) render('road');
    if (showing === 'hearing' && (frameWidth !== innerWidth || frameHeight !== innerHeight)) faceGuests(at);
    if (showing === 'road') updateRoad(at);
  }
  /** Those whom you have met go on to a private hearing: you stand where they are already. */
  function passOn(from, scene, page) {
    const last = places.get(world());
    if (last?.id === from && scene === 'private-hearing' && page?.venue === last.where) places.set(world(), { ...last, id: scene, step: page.kind });
    close();
  }
  return { begin, close, passOn, track, here, meetingPlace, interiorLinks, get active() { return !!card; }, get hearing() { return showing === 'hearing' ? stop.id : null; } };
}
