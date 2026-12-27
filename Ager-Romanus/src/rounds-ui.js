// A round has three views: the day's itinerary, the way to a meeting, and the
// people there. The calendar waits, but the walker and the street are live.
import { escapeHTML as e } from './view.js';
import { ico } from './icons.js';
import { inDays, order } from './polity-ui-kit.js';
import { you } from './polity/state.js';
import { freeParts, firstFree, orders } from './polity/desk.js';
import { faceHTML, paintFaces } from './face-picture.js';
import { standing } from './answer-ui.js';
import { meetAt } from './happenings.js';
import { roundStops, arrangeMeeting } from './street-rounds.js';
import { installRoundsStyles } from './rounds-styles.js';

const action = (act, label, attrs = '') => `<button type="button" data-round="${act}" ${attrs}>${label}</button>`;
const timing = (w, stop) => stop.due === undefined ? stop.kind : `${stop.kind} · due ${inDays(w, stop.due)}`;
function timeLeft(w) {
  if (!w.constitution) return '';
  const count = freeParts(w);
  return `<span class="round-hours"><span aria-hidden="true">${[1, 2, 3, 4].map(i => `<i class="${i <= count ? 'free' : ''}"></i>`).join('')}</span>${count === 1 ? 'One part' : count + ' parts'} free</span>`;
}

function itinerary(w, stops) {
  return `<h2>Make the rounds</h2><p>Choose a meeting. Only giving an order or hearing someone takes time.</p>
    <div class="round-stops">${stops.map((s, i) => action('choose', `
      ${s.named[0] ? faceHTML(s.named[0].id, s.named[0].name, 'small') : ico(s.debate ? 'council' : 'forum', 32)}
      <span><small>${e(timing(w, s))}</small><b>${e(s.title)}</b><span>${e(s.place)}</span></span>${ico('walk', 24)}`, `data-index="${i}"`)).join('') || '<p>Nobody is waiting for you in town today.</p>'}</div>`;
}

function hearing(w, stop, against) {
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
    <details><summary>What is known</summary><p>${e(stop.source || 'The conversation is imagined.')} The meeting place and the speakers’ positions in the street are a reconstruction.</p></details>`;
}

const compass = `<svg width="48" height="48" viewBox="-25 -25 50 50" fill="none" stroke="currentColor" aria-hidden="true">
  <circle r="23"/><circle r="19" stroke-dasharray="1 4.969"/><path d="M0 -21 0 -25M0 21 0 25M-21 0H-25M21 0H25"/>
  <g data-bearing><path d="M0 -16 7 11 0 6 -7 11Z" fill="#edce90"/><path d="M0 -16 0 6 -7 11Z" fill="#9e6124"/></g>
</svg>`;
function enRoute(stop, guiding) {
  return `<div class="round-road">${compass}<div><small>${e(stop.place)} · <span data-distance></span></small><b>${e(stop.title)}</b></div></div>
    <div class="round-side">${guiding ? action('stop', 'Stop walking') : action('walk', 'Walk there')}${action('arrive', 'Meet now')}</div>`;
}

export function createRounds({ renderer, world, definitions, reduced, notify, cue }) {
  let card, stops, stop, target, showing, against, guided, revision, frameWidth, frameHeight;
  const repaint = () => renderer.setWorld(world());
  function clearMeeting() {
    renderer.walker?.stopGuide();
    if (stop) { stop = null; meetAt(null); repaint(); }
    target = null; guided = false; against = false;
  }
  function close() {
    if (!card) return;
    card.remove(); card = null; showing = ''; clearMeeting();
    document.body.classList.remove('on-rounds');
    renderer.canvas.focus({ preventScroll: true });
  }
  function render(screen) {
    showing = card.dataset.screen = screen;
    const w = world();
    card.innerHTML = `<header>${stop ? action('list', '‹ All stops') : '<b>In the streets</b>'}
      ${timeLeft(w)}${action('close', '×', 'aria-label="End the rounds"')}</header>
      <section>${screen === 'list' ? itinerary(w, stops) : screen === 'road' ? enRoute(stop, guided) : hearing(w, stop, against)}</section>`;
    if (screen !== 'road') paintFaces(card, w);
    card.scrollTop = 0;
  }
  function list() {
    clearMeeting(); stops = roundStops(world()); render('list');
  }
  // Keep the speaker in the open part of the frame. Only turn the head at arrival
  // or when the screen rotates. The player can look around throughout a hearing.
  function faceGuests(at) {
    frameWidth = innerWidth; frameHeight = innerHeight;
    const narrow = frameWidth <= 760 && frameHeight >= frameWidth;
    const short = frameHeight <= 520;
    const offset = narrow ? 0 : short ? .41 : .21;
    renderer.walkPose({
      heading: Math.atan2(target.faceX - at.x, target.faceZ - at.z) - offset,
      pitch: narrow ? .17 : short ? -.23 : -.17
    });
  }
  function arrive() {
    guided = false;
    renderer.selectUnit(null);
    const at = renderer.walkPose({ x: target.x, z: target.z, height: 0 });
    if (!at) return;
    faceGuests(at);
    render('hearing'); cue();
  }
  function walk() {
    renderer.selectUnit(null);
    renderer.walkPose({ height: 0, pitch: -.06 });
    guided = renderer.walk.routeTo(target.x, target.z, true);
    render('road'); updateRoad(renderer.walkInfo());
    if (!guided) notify('That way is blocked. Choose Meet now to join them.');
  }
  function choose(s) {
    if (!s) return;
    clearMeeting();
    stop = s;
    target = arrangeMeeting(world(), definitions(), s, renderer.walk.ground);
    if (!target) { list(); notify('There is no room in the square today.'); return; }
    repaint();
    if (reduced()) arrive(); else walk();
  }
  function updateRoad(at) {
    const dx = target.x - at.x, dz = target.z - at.z, distance = Math.hypot(dx, dz);
    if (guided && !renderer.walk.guided) {
      if (distance < .12) { arrive(); return; }
      guided = false; render('road');
    }
    if (!guided && !at.raised && distance < .22) { frameWidth = innerWidth; frameHeight = innerHeight; render('hearing'); return; }
    const paces = Math.max(1, Math.round(distance * 10 / 1.48)), range = card.querySelector('[data-distance]');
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
      case 'walk': walk(); break;
      case 'stop': renderer.walk.stopGuide(); break;
      case 'arrive': arrive(); break;
      case 'for': case 'against': {
        const top = card.scrollTop;
        against = b.dataset.round === 'against'; render('hearing'); card.scrollTop = top;
        card.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
        break;
      }
    }
  }
  function begin(id, current) {
    close(); installRoundsStyles();
    revision = current;
    document.body.classList.add('on-rounds');
    card = document.createElement('aside'); card.id = 'rounds'; card.setAttribute('aria-label', 'Make the rounds');
    card.addEventListener('click', click); document.body.append(card);
    list(); if (id) choose(stops.find(s => s.id === id));
  }
  function track(at, current) {
    if (!card) return;
    if (!at || at.indoors) { close(); return; }
    if (revision !== current) {
      revision = current;
      if (!stop) { list(); return; }
      const updated = roundStops(world()).find(s => s.id === stop.id && s.step === stop.step);
      if (!updated) { list(); return; }
      stop = updated;
      if (showing === 'hearing') render('hearing');
    }
    if (showing === 'hearing' && (at.raised || Math.hypot(target.x - at.x, target.z - at.z) > .85)) render('road');
    if (showing === 'hearing' && (frameWidth !== innerWidth || frameHeight !== innerHeight)) faceGuests(at);
    if (showing === 'road') updateRoad(at);
  }
  return { begin, close, track, get active() { return !!card; }, get hearing() { return stop?.id; } };
}
