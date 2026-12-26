// An afternoon at the play: the players on the magistrate's own platform, a few moments of the plot, and the town's laughter or silence.
import { openLayer, stageQuality, cannotStage } from './stage/layer.js';
import { StageSound } from './stage/stage-sound.js';
import { landscapeOf } from './stage/landscape.js';
import { assembly } from './contio-ui.js';
import { escapeHTML as e } from './view.js';

/** Each moment: what is seen, who does what, where the eye is, and how the benches take it: [households, council, priests]. */
const PLOTS = {
  comedy: [
    ['Two doors and an alley. An old man counts his money and suspects the audience.', ['stand', 'contentio', 'stand'], 'stage', [.3, .1, 0]],
    ['His slave has promised the young master a girl by nightfall. He has no money, no plan, and tells everybody so.', ['amplificatio', 'listen', 'stand'], 'players', [.8, .2, .1]],
    ['The girl at the next door turns out to have a father, and he has just landed.', ['fist', 'scorn', 'sermo'], 'crowd', [.9, .5, .3]],
    ['A ring, a recognition, a wedding. The slave is let off his beating and invited to dinner. “Plaudite!”', ['cheer', 'acclaim', 'clap'], 'crowd', [1, .7, .6]]
  ],
  tragedy: [
    ['The double pipe. A king comes out alone and asks the city what it has heard in the night.', ['sermo', 'stand', 'stand'], 'stage', [.05, .2, .2]],
    ['A messenger. He cannot begin.', ['listen', 'stand', 'contentio'], 'players', [.1, .4, .3]],
    ['“I saw the horse stand open.” Nobody in the square moves.', ['amplificatio', 'listen', 'sermo'], 'crowd', [0, .2, .2]],
    ['He kneels at the altar where his son was killed. Then the pipe stops, and for a moment so does the town.', ['acclaim', 'listen', 'listen'], 'crowd', [.6, 1, .8]]
  ]
};
export async function runPlay(w, show, { settings, sound, host = null }) {
  const layer = openLayer('contio', 'The play'), { ui } = layer, noise = new StageSound(sound), moments = PLOTS[show];
  ui.innerHTML = '<p class="stage-wait">The pipe is tuning<small>Carpenters are still on the stage</small></p>';
  await new Promise(done => requestAnimationFrame(() => setTimeout(done, 30)));
  let scene;
  try { scene = (await import('./stage/contio-scene.js')).createContioScene(layer.canvas, { seed: w.seed + w.day, quality: stageQuality(settings.graphicsQuality), place: landscapeOf(w), reduced: settings.reducedMotion, play: show, host, ...assembly(w) }); layer.root.classList.toggle('live', scene.real); }
  catch (err) { console.warn(cannotStage, err); layer.close(); return; }
  layer.onSize(scene.size); layer.onSlow(scene.ease); scene.lift(.09); noise.open(); const music = sound?.enterScene?.('festival');
  await new Promise(done => {
    let i = -1;
    const next = () => {
      if (++i === moments.length) return done();
      const [text, acts, shot, mood] = moments[i], warm = mood[0] + mood[1] > .7;
      scene.state.acts = acts; scene.state.mood = mood; scene.shoot(shot); scene.sway(warm ? 7 : 0);
      noise.crowd(warm ? .8 : .12, warm ? .35 : 0);
      ui.innerHTML = `<div class="contio-page"><div class="contio-say"><p class="spoken"><span class="ok">${e(text)}</span></p><button class="cta" data-next>${i === moments.length - 1 ? 'Applaud' : 'Watch on'}</button></div></div>`;
      ui.querySelector('button').focus();
    };
    layer.listen(ui, 'click', ev => { if (ev.target.closest('[data-next]')) next(); });
    layer.onKey('escape', done);
    window.__AGER_PLAY__ = { scene, next };
    next();
    layer.run(dt => { scene.update(dt); scene.draw(); });
  });
  delete window.__AGER_PLAY__;
  music?.(); noise.close(); scene.close(); layer.close();
}
