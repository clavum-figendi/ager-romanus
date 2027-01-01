// An afternoon at the play: the players on the magistrate's own platform, a few moments of a real piece with a line or two in its own
// words (repertoire.js), and the town's laughter or silence.
import { openLayer, stageQuality, cannotStage } from './stage/layer.js';
import { stageFrames } from './stage/frames.js';
import { StageSound } from './stage/stage-sound.js';
import { anyField, landscapeOf } from './stage/landscape.js';
import { assembly } from './contio-ui.js';
import { TURNS } from './repertoire.js';
import { escapeHTML as e } from './view.js';

/** What the players do while the afternoon ends as it did, and how many of the benches are still there. */
const CLOSE = Object.freeze({ drunk: [['fallen', 'amplificatio', 'scorn'], 'players', 1], ropewalker: [['stand', 'scorn', 'stand'], 'crowd', .3], rain: [['run', 'run', 'walk'], 'crowd', .5], syllable: [['listen', 'contentio', 'stand'], 'crowd', 1], seats: [['listen', 'stand', 'listen'], 'crowd', 1] });
const BOW = [['acclaim', 'clap', 'cheer'], 'crowd', 1];
/** A line in its own language, in English, and where it is found. */
const lineHTML = (say, greek) => say ? `<blockquote class="play-line"><p lang="${greek ? 'grc' : 'la'}" translate="no">${e(say[0])}</p><p>${e(say[1])}</p><cite translate="no">${e(say[2])}</cite></blockquote>` : '';

/** `turn` is a key of TURNS; `aimed` the man a line was aimed at. Without a world (`w` null) it is played on a square anywhere. */
export async function runPlay(w, { play, turn, aimed = '' }, { settings, sound, host = null }) {
  const layer = openLayer('contio', 'The play'), { ui } = layer, noise = new StageSound(sound), [heading, story, , temper] = TURNS[turn], [acts, shot, stay] = CLOSE[turn] ?? BOW;
  const moments = [...play.moments, [`${heading}. ${story.replace('{who}', aimed)}`, acts, shot, temper]];
  ui.innerHTML = '<p class="stage-wait">The pipe is tuning<small>Carpenters are still on the stage</small></p>';
  await new Promise(done => requestAnimationFrame(() => setTimeout(done, 30)));
  let scene, frames;
  const redraw = () => frames?.redraw();
  try { scene = (await import('./stage/contio-scene.js')).createContioScene(layer.canvas, { seed: w ? w.seed + w.day : Math.floor(Math.random() * 1e6), quality: stageQuality(settings), place: w ? landscapeOf(w) : anyField(), reduced: settings.reducedMotion, play, host, onPortrait: redraw, ...w ? assembly(w) : {} }); layer.root.classList.toggle('live', scene.real); }
  catch (err) { console.warn(cannotStage, err); layer.close(); return; }
  // A standalone play with motion off needs one still per line. The town's own forum
  // uses its live renderer and continues to run normally.
  if (settings.reducedMotion && !scene.real) frames = stageFrames(layer.canvas, () => { scene.update(0); scene.draw(); });
  layer.onSize(() => { scene.size(); redraw(); });
  if (!frames) layer.onSlow(scene.ease);
  scene.lift(.09); noise.open(); const music = sound?.enterScene?.(play.kind);
  await new Promise(done => {
    let i = -1;
    const next = () => {
      if (++i === moments.length) return done();
      const [text, does, where, mood, say] = moments[i], last = i === moments.length - 1, warm = mood[0] + mood[1] > .7;
      scene.state.acts = does; scene.state.mood = mood; scene.shoot(where); scene.sway(warm ? 7 : 0); if (last) scene.thin(stay); redraw();
      noise.crowd(warm ? .8 : .12, warm ? .35 : 0);
      ui.innerHTML = `<div class="contio-page"><div class="contio-say">${i ? '' : `<p class="stage-kicker"><span translate="no">${e(play.genre)}</span> · <span>${e(play.author)}</span></p><h2>${e(play.english)}</h2>`}<p class="spoken"><span class="ok">${e(text)}</span></p>${lineHTML(say, play.greek)}<button class="cta" data-next>${last ? 'Applaud' : 'Keep watching'}</button></div></div>`;
      ui.querySelector('button').focus();
    };
    layer.listen(ui, 'click', ev => { if (ev.target.closest('[data-next]')) next(); });
    layer.onKey('escape', done);
    window.__AGER_PLAY__ = { scene, next };
    next();
    layer.run(dt => { if (frames) frames.paint(false); else { scene.update(dt); scene.draw(); } });
  });
  delete window.__AGER_PLAY__;
  music?.(); noise.close(); frames?.close(); scene.close(); layer.close();
}
