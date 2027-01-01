// One race, from the rope to the palm: the scene, the reins, and what the driver needs to know.
import { createRace, step, call, result, TRACK, TEAMS } from './race-model.js';
import { openLayer, stageQuality, cannotStage } from './stage/layer.js';
import { raceClock } from './race-clock.js';
import { stageFrames } from './stage/frames.js';
import { StageSound } from './stage/stage-sound.js';
import { ico } from './icons.js';
import { sceneTool } from './stage-plan.js';
import { escapeHTML as e } from './view.js';

const PLACES = ['', 'First', 'Second', 'Third', 'Last'], NUMERALS = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const SHOUTS = {
  pass: ['They are past!', 'Through on the outside!', 'He has him!'], passed: ['You have lost a place.', 'He slipped inside you.'], blown: ['Your horses are blown. Let them breathe.'],
  post: ['You struck the posts!'], bank: ['The wheel is on the bank!'], rope: ['Into the rope!'], wheel: ['Wheel against wheel!'], slide: ['She slides!']
};
/** Running the race out without a picture, where no scene can be drawn. */
function unseen(options) { const race = createRace(options); while (!race.over) step(race, { auto: true }); return result(race); }

/**
 * Runs a race and resolves with the player's place, 1 to 4 (0 for a wreck). `ride` false leaves the team to its driver and
 * puts the player on the tribunal. Leaving early counts as coming in last.
 */
export async function runRace({ seed, laps = 3, team = 'rosea', colour = 1, ride = true, place, eggs = true, pace = 1, settings = {}, reduced = false, sound, title = 'The games' }) {
  const options = { seed, laps, team, pace, player: 0 }, race = createRace(options), { createRaceScene } = await import('./stage/race-scene.js');
  const layer = openLayer('ludi', title), own = race.cars[0], { ui, held } = layer;
  let scene;
  try {
    // One frame for the words, before the field is built.
    ui.innerHTML = `<p class="stage-wait">${e(title)}<small>The field is being harrowed</small></p>`;
    await new Promise(done => requestAnimationFrame(() => setTimeout(done, 30)));
    scene = createRaceScene(layer.canvas, race, { quality: stageQuality(settings), place, eggs, own: colour, reduced });
  } catch (err) { console.warn(cannotStage, err); layer.close(); return { place: unseen(options), unseen: true }; }
  const noise = new StageSound(sound), livery = race.cars.map((_, i) => scene.livery(i));
  const map = onMap();
  ui.innerHTML = `
   <div class="race-top"><div class="race-laps" aria-label="Circuits left">${Array.from({ length: laps }, () => '<i></i>').join('')}</div><strong class="race-place" aria-live="polite"></strong><span class="race-gap"></span></div>
   <ol class="race-order"></ol>
   <svg class="race-map" viewBox="${map.box}" aria-hidden="true"><path d="${map.outer}"/><path class="bank" d="${map.inner}"/>${race.cars.map((_, i) => `<circle r="${i ? 4 : 5.5}" fill="${livery[i].css}"${i ? '' : ' class="own"'}/>`).join('')}</svg>
   <p class="race-shout" role="status"></p>
   ${ride ? `<div class="race-body"><label>Wind<i class="gauge wind"><b></b></i></label><label>Wheels<i class="gauge axle"><b></b></i></label></div>
   <div class="race-pad"><button class="pad turn-left" aria-label="Pull left, towards the bank">${ico('chevron', 34)}</button><button class="pad turn-right" aria-label="Pull right, away from the bank">${ico('chevron', 34)}</button></div>
   <div class="race-pad east"><button class="pad call" aria-label="Call the horses"><b class="calls"></b><small>Call</small></button><button class="pad rein" aria-label="Rein in"><small>Rein in</small></button><button class="pad whip" aria-label="Whip up"><small>Whip</small></button></div>` : ''}
   <div class="race-tools">${ride ? sceneTool('view', 'eye', 'View') : ''}${sceneTool('pause', 'pause', 'Pause')}</div>
   <div class="stage-card" hidden></div>`;
  const $ = s => ui.querySelector(s), shout = $('.race-shout'), order = $('.race-order'), dots = [...ui.querySelectorAll('.race-map circle')], card = $('.stage-card');
  let quiet = 0, paused = false, ended = false, finish, shown = '', leaving = false;
  const clock = raceClock(race, held, ride, performance.now()), frames = stageFrames(layer.canvas, () => scene.draw());
  const drive = now => { if (!paused && !document.hidden) clock.advance(now); };
  layer.onHeldChange(drive);
  const say = (text, seconds = 2.2) => { shout.textContent = text; shout.classList.remove('on'); void shout.offsetWidth; shout.classList.add('on'); quiet = seconds; };
  if (ride) {
    for (const [s, k] of [['.turn-left', 'left'], ['.turn-right', 'right'], ['.rein', 'down'], ['.whip', 'up'], ['.call', 'space']]) layer.hold($(s), k);
    layer.onKey('space', () => { drive(performance.now()); if (race.count <= 0 && !paused && call(own)) { say('You call them by name'); noise.thud?.(.3, 220); } });
    layer.onKey('c', () => scene.turnView());
  }
  const pause = (on = !paused) => {
    if (ended) return;
    if (!on) clock.resume(performance.now());
    paused = on; card.hidden = !on;
    if (on) { card.innerHTML = `<h2>The race is held</h2>${ride ? help() : ''}<div class="stage-choices"><button class="cta" data-do="pause">Drive on</button><button data-do="leave">Give up the race</button></div>`; card.querySelector('button').focus(); } else layer.root.focus();
  };
  layer.onKey('escape', () => pause());
  layer.listen(ui, 'click', ev => { const act = ev.target.closest('[data-do]')?.dataset.do; if (act === 'pause') pause(); if (act === 'view') scene.turnView(); if (act === 'leave') { leaving = true; finish(4); } if (act === 'done') finish(result(race)); });
  layer.listen(document, 'visibilitychange', () => { if (document.hidden) pause(true); else clock.resume(performance.now()); });
  layer.onSize(() => { scene.size(); frames.redraw(); });
  layer.onSlow(() => { if (!paused) scene.ease(); });
  const heard = { finish: 0 };
  function hear(event) {
    const mine = event.car === own.id;
    if (event.kind === 'start') { say('The rope is down!'); scene.cheer(.9); sound?.cue?.('levy'); }
    else if (event.kind === 'wreck') { scene.cheer(1); noise.crash(); say(mine ? 'The car breaks up. You cut yourself out of the reins.' : `${name(event.car)} is down! Mind the wreck.`, 3.4); }
    else if (event.kind === 'finish') { if (!heard.finish++) scene.cheer(1.2); if (mine) say(own.place === 1 ? 'Victory!' : PLACES[own.place] + ' across the line', 4); }
    else if (event.kind === 'lap') { if (event.car === race.order[0]) scene.cheer(.4); if (mine && event.lap === laps - 1) say('The last circuit', 3); }
    else if (mine) {
      if (event.kind === 'pass') scene.cheer(.45);
      if (['wheel', 'post', 'bank'].includes(event.kind)) noise.nodes && noise.thud(.5, 420, .12);
      if (quiet < .8 || event.kind === 'post') { const words = SHOUTS[event.kind]; if (words && ride) say(words[Math.floor(race.time * 7) % words.length]); }
    }
  }
  const name = i => i === own.id ? 'You' : `${livery[i].name} · ${race.cars[i].driver.name}`;
  function show() {
    const text = race.order.map(i => `<li class="${i === own.id ? 'own' : ''}${race.cars[i].wreck ? ' out' : ''}"><i style="background:${livery[i].css}"></i>${e(name(i))}</li>`).join('');
    if (text !== shown) { shown = text; order.innerHTML = text; $('.race-place').textContent = own.wreck ? 'Wrecked' : PLACES[own.place]; }
    ui.querySelectorAll('.race-laps i').forEach((n, i) => n.classList.toggle('gone', i < own.lap));
    const next = race.cars[race.order[own.place === 1 ? 1 : own.place - 2]], gap = Math.round(Math.abs(next.run - own.run) / 2.4), lengths = gap === 1 ? 'one length' : gap + ' lengths';
    $('.race-gap').textContent = race.count > 0 ? NUMERALS[Math.ceil(race.count)] : own.wreck || own.finish !== null ? '' : !gap ? 'Neck and neck' : own.place === 1 ? `${lengths} clear` : `${lengths} behind ${livery[next.id].name}`;
    race.cars.forEach((c, i) => { dots[i].setAttribute('cx', c.x); dots[i].setAttribute('cy', c.z); });
    if (ride) {
      $('.wind b').style.width = own.wind * 100 + '%'; $('.wind').classList.toggle('low', own.blown || own.wind < .2); $('.axle b').style.width = own.axle * 100 + '%'; $('.axle').classList.toggle('low', own.axle < .35);
      $('.calls').textContent = NUMERALS[own.calls] || '–'; ui.classList.toggle('dusty', own.dust > .35);
    }
  }
  if (ride) say('Rein in before the posts. Whip on the straight.', 3);
  noise.open(['wheels', 'hoof', 'wreck']); const music = sound?.enterScene?.('race');
  const placed = await new Promise(done => {
    finish = done;
    window.__AGER_RACE__ = { race, scene, held, finish };
    clock.resume(performance.now());
    layer.run(dt => {
      if (paused) { frames.paint(false); return; }
      drive(performance.now());
      for (const event of race.events.splice(0)) hear(event);
      if ((quiet -= dt) <= 0) shout.classList.remove('on');
      scene.update(dt); frames.paint(true); show();
      noise.crowd(Math.min(1, .3 + scene.roar * .6), Math.min(1, scene.roar)); noise.gallop(own.v, dt, own.slip);
      if (race.over && !ended) {
        ended = true; music?.();
        const place = result(race);
        card.hidden = false;
        card.innerHTML = `<p class="stage-kicker">${e(title)}</p><h2>${['Naufragium', 'The palm is yours', 'Second', 'Third', 'Last'][place]}</h2>
          <p>${['“Shipwreck” is the word they use for it. You walked away.', 'The herald calls your colour. A palm branch, a wreath, and the crowd on its feet.', 'A length behind. They will know your colour next year.', 'You brought four horses home whole.', 'The dust of three teams, and all of it yours.'][place]}</p>
          <ol class="race-order still">${race.order.map(i => `<li class="${i === own.id ? 'own' : ''}"><i style="background:${livery[i].css}"></i>${e(name(i))}<b>${race.cars[i].wreck ? 'wrecked' : race.cars[i].finish ? race.cars[i].finish.toFixed(1) + ' s' : ''}</b></li>`).join('')}</ol>
          <div class="stage-choices"><button class="cta" data-do="done">${ico('walk', 22)} Leave the field</button></div>`;
        card.querySelector('.cta').focus(); if (place === 1) sound?.cue?.('feast');
      }
    });
  });
  delete window.__AGER_RACE__;
  music?.(); noise.close(); frames.close(); scene.close(); layer.close();
  return { place: placed, left: leaving };
}
export const help = () => `<dl class="stage-keys"><dt><kbd>◀</kbd><kbd>▶</kbd></dt><dd>Towards the bank, or away from it. The horses follow the course by themselves.</dd><dt><kbd>▲</kbd></dt><dd>Whip up. It costs wind, and wind comes back only at a hand gallop.</dd><dt><kbd>▼</kbd></dt><dd>Rein in. Take the posts too fast and the car slides wide.</dd><dt><kbd>Space</kbd></dt><dd>Call the horses for a short burst. Passing a team wins you another.</dd><dt><kbd>C</kbd></dt><dd>Stand behind the car, or in it.</dd></dl>`;
export const teamCards = chosen => Object.entries(TEAMS).map(([id, t]) => `<label class="pick"><input type="radio" name="team" value="${id}" ${id === chosen ? 'checked' : ''}><span><b>${e(t.name)}</b><small>${e(t.land)}. ${e(t.text)}</small></span></label>`).join('');
function onMap() {
  const { half, bank, width } = TRACK, ring = r => `M${-half} ${-r}H${half}A${r} ${r} 0 0 1 ${half} ${r}H${-half}A${r} ${r} 0 0 1 ${-half} ${-r}Z`, R = bank + width;
  return { box: `${-half - R - 4} ${-R - 4} ${2 * (half + R + 4)} ${2 * (R + 4)}`, outer: ring(R), inner: ring(bank) };
}
