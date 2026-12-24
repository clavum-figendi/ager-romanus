// Commanding on the wall: before it, during it and after it.
import { WALL_ORDER, HELD, WORTH, atTheWall } from './battle.js';
import { createSiege, step, order, orderIssue, score, unseen, laneOf, breaches, STEP, REST, LANES } from './siege-model.js';
import { responseStrength, THREAT_NAMES } from './settlement-world.js';
import { militaryPicture } from './military-picture.js';
import { openLayer, stageQuality, cannotStage } from './stage/layer.js';
import { StageSound } from './stage/stage-sound.js';
import { landscapeOf } from './stage/landscape.js';
import { townSeen } from './stage/town-seen.js';
import { getBuildings } from './content.js';
import { keyedRandom } from './kernel.js';
import { ico } from './icons.js';
import { escapeHTML as e } from './view.js';

const ORDERS = [['volley', 'Javelins', 'Space', 'space'], ['stones', 'Stones', '▼', 'down'], ['shove', 'Ladder off', '▲', 'up'], ['reserve', 'Reserve', 'Enter', 'enter']];
const PLACE = ['The left ladder', 'The gate', 'The right ladder'];
const HELP = `<dl class="stage-keys"><dt><kbd>◀</kbd><kbd>▶</kbd></dt><dd>Run along the wall. Where you stand, the men stand.</dd><dt><kbd>Space</kbd></dt><dd>A volley of javelins at those coming on. Again after four seconds.</dd><dt><kbd>▼</kbd></dt><dd>Stones on those under the wall. There are seven heaps.</dd><dt><kbd>▲</kbd></dt><dd>Throw a ladder down once it is up; at the gate, shore up the leaves.</dd><dt><kbd>Enter</kbd></dt><dd>Send in the reserve. There are two.</dd></dl>`;

/** The line on the goals card while they stand before the town. */
export const wallLink = w => { const t = atTheWall(w); return t ? `<button class="story-link alarm" data-action="wall">${ico('military', 20)}They are before the walls <b>${t.arrives - w.day} d</b></button>` : ''; };

export async function runWall(w, { issue, settings, sound, onDone }) {
  const t = atTheWall(w); if (!t) return;
  const options = { seed: keyedRandom(w.seed, 'wall', t.id), strength: t.strength, defence: responseStrength(w, t) }, layer = openLayer('siege', 'On the wall'), { ui, held } = layer, noise = new StageSound(sound), siege = createSiege(options);
  ui.innerHTML = '<p class="stage-wait">On the wall<small>Stones are being carried up</small></p>'; await new Promise(done => requestAnimationFrame(() => setTimeout(done, 30)));
  let scene; const enter = points => { const r = issue({ type: WALL_ORDER, threat: t.id, score: points }); onDone?.(); return r; };
  try { scene = (await import('./stage/siege-scene.js')).createSiegeScene(layer.canvas, siege, { quality: stageQuality(settings.graphicsQuality), place: landscapeOf(w), town: townSeen(w, getBuildings(w)), foe: militaryPicture(w).band?.culture ?? 'brigand', reduced: settings.reducedMotion }); }
  catch (err) { console.warn(cannotStage, err); layer.close(); enter(unseen(options)); return; }
  ui.innerHTML = `<header class="siege-top"><p class="stage-kicker">${e(THREAT_NAMES[t.kind])} · about ${t.strength}</p><div class="siege-lanes">${PLACE.map((p, i) => `<span data-lane="${i}"><small>${p}</small><i class="gauge hold"><b></b></i><i class="gauge up"><b></b></i></span>`).join('')}</div></header>
   <p class="race-shout" role="status"></p>
   <div class="race-pad"><button class="pad turn-left" aria-label="Run left">${ico('chevron', 34)}</button><button class="pad turn-right" aria-label="Run right">${ico('chevron', 34)}</button></div>
   <div class="siege-orders">${ORDERS.map(([id, name, key]) => `<button data-order="${id}"><b>${name}</b><small></small><kbd>${key}</kbd><i></i></button>`).join('')}</div>
   <div class="race-tools"><button data-do="pause">Pause</button></div>
   <div class="stage-card"><p class="stage-kicker">Before the attack</p><h2>Hold the wall</h2><p>They will try two ladders and the gate, in four waves. More than half of them down, and the rest will run.</p>${HELP}<div class="stage-choices"><button class="cta" data-do="begin">${ico('military', 22)} To the wall</button><button data-do="officers">Leave it to the officers</button></div></div>`;
  const $ = s => ui.querySelector(s), shout = $('.race-shout'), card = $('.stage-card'), lanes = [...ui.querySelectorAll('[data-lane]')], buttons = [...ui.querySelectorAll('[data-order]')];
  let rest = 0, quiet = 0, paused = true, ended = false, finish;
  const say = (text, seconds = 2) => { shout.textContent = text; shout.classList.remove('on'); void shout.offsetWidth; shout.classList.add('on'); quiet = seconds; };
  const call = what => { if (paused || ended) return; const why = orderIssue(siege, what); if (order(siege, what)) return; if (why === 'where') say('Stand at the gate or by a ladder', 1.2); else if (why === 'nothing') say('No ladder is up here', 1.2); else if (why === 'none') say(what === 'stones' ? 'No stones left' : 'No reserve left', 1.4); };
  for (const [id, , , key] of ORDERS) layer.onKey(key, () => call(id)); layer.hold($('.turn-left'), 'left'); layer.hold($('.turn-right'), 'right');
  const pause = on => { if (ended) return; paused = on; card.hidden = !on; if (on) { card.innerHTML = `<h2>A moment’s quiet</h2>${HELP}<div class="stage-choices"><button class="cta" data-do="begin">Go on</button><button data-do="officers">Go down from the wall</button></div>`; card.querySelector('button').focus(); } else layer.root.focus({ preventScroll: true }); };
  layer.onKey('escape', () => pause(!paused));
  layer.listen(ui, 'click', ev => { const b = ev.target.closest('[data-do],[data-order]'); if (!b) return; if (b.dataset.order) return call(b.dataset.order); if (b.dataset.do === 'pause') pause(true); if (b.dataset.do === 'begin') pause(false); if (b.dataset.do === 'officers') finish(null); if (b.dataset.do === 'done') finish(score(siege)); });
  layer.listen(document, 'visibilitychange', () => { if (document.hidden && !paused) pause(true); }); layer.onSize(scene.size); layer.onSlow(scene.ease);
  const heard = { breach: () => { say('They are over the wall! The reserve closes the gap.', 3); noise.nodes && noise.crash(); }, top: ev => { if (quiet < .5) say(`They are up at ${PLACE[ev.lane].toLowerCase()}`, 1.6); }, ram: () => noise.nodes && noise.thud(.6, 90, .3), volley: () => noise.nodes && noise.thud(.2, 700, .12), stones: () => noise.nodes && noise.thud(.5, 160, .2), down: () => { say('Down it goes!', 1.2); noise.nodes && noise.thud(.4, 240, .2); }, reserve: () => say('The reserve comes at a run'), flee: () => { say('They break and run!', 4); sound?.cue?.('feast'); } };
  function show() {
    const own = laneOf(siege);
    siege.lanes.forEach((l, i) => { const [hold, up] = lanes[i].querySelectorAll('b'); hold.style.width = l.hold + '%'; hold.parentNode.classList.toggle('low', l.hold < 35); up.style.width = l.ladder * 100 + '%'; lanes[i].classList.toggle('own', own === i); });
    ORDERS.forEach(([id], i) => { const why = orderIssue(siege, id), left = siege.rest[id] ?? 0; buttons[i].classList.toggle('off', !!why); buttons[i].querySelector('i').style.transform = `scaleX(${left ? left / REST[id] : 0})`; buttons[i].querySelector('small').textContent = id === 'stones' ? siege.stones : id === 'reserve' ? siege.reserve : id === 'shove' && own === 1 ? 'shore the gate' : ''; });
  }
  noise.open(); card.querySelector('.cta').focus();
  const points = await new Promise(done => {
    finish = done; window.__AGER_WALL__ = { siege, scene, held, finish, pause };
    layer.run(dt => {
      if (paused) { scene.update(0); scene.draw(); return; }
      if (!ended) for (rest += dt; rest >= STEP; rest -= STEP) step(siege, (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0));
      for (const ev of siege.events.splice(0)) { scene.show(ev); heard[ev.kind]?.(ev); }
      if ((quiet -= dt) <= 0) shout.classList.remove('on');
      const near = siege.foes.filter(f => f.state === 'foot' || f.state === 'top' || f.state === 'climb').length; noise.crowd(Math.min(1, .25 + near * .04), Math.min(1, near * .06));
      scene.update(dt); scene.draw(); show();
      if (siege.over && !ended) {
        ended = true; const p = score(siege), more = WORTH[p]; card.hidden = false;
        card.innerHTML = `<p class="stage-kicker">${siege.dead} of them lie under the wall</p><h2>${HELD[p]}</h2><p>${breaches(siege) ? `They were inside ${breaches(siege) === 1 ? 'once' : breaches(siege) + ' times'}.` : 'Not one of them got past the walk.'} ${more > 0 ? `What is still to come will meet a wall worth ${more} more.` : more < 0 ? `What is still to come will meet a wall worth ${-more} less.` : 'The rest is still to come.'}</p><div class="stage-choices"><button class="cta" data-do="done">${ico('laurel', 22)} Go down to the gate</button></div>`; card.querySelector('.cta').focus();
      }
    });
  });
  delete window.__AGER_WALL__; noise.close(); scene.close(); layer.close(); if (points !== null) enter(points);
}
