// Walking about a town one has travelled to, and doing there what one came for.
import { tally } from './number-words.js';
import { ACTS, actIssue, actWords, arrived, cargoPrice } from './visit.js';
import { abroadPlan, landOf, sightAt, visitStride } from './abroad.js';
import { PEOPLE } from './cities.js';
import { openLayer, stageQuality, cannotStage } from './stage/layer.js';
import { StageSound } from './stage/stage-sound.js';
import { mannersOf } from './local-life.js';
import { showChallenge } from './board-ui.js';
import { HOST, boardIssue } from './board-games.js';
import { ico } from './icons.js';
import { reword, sceneTool } from './stage-plan.js';
import { tuckPassages } from './surety.js';
import { escapeHTML as e } from './view.js';

const COMING = { rome: 'The Sacred Way comes in under the Palatine', town: 'They have opened the gate for you', port: 'The ship is tied up. Go ashore' };
export async function runAbroad(w, { issue, settings, sound, onDone }) {
  const v = arrived(w); if (!v) return;
  const plan = abroadPlan(w, v.to), geography = landOf(w, v.to), layer = openLayer('abroad', plan.name), { ui, held } = layer, noise = new StageSound(sound, 'world'), people = plan.great && PEOPLE[plan.name], acts = [...Object.entries(ACTS).filter(([, a]) => a.in === plan.kind).map(([id, a]) => [id, { ...a, ...actWords(w, id) }]), ['board', { at: plan.kind === 'port' ? 'market' : 'forum', name: 'Play a game with your host', text: 'He has a board, and nobody to sit down with.' }]];
  ui.innerHTML = `<p class="stage-wait">${e(plan.name)}<small>${COMING[plan.kind]}</small></p>`; await new Promise(done => requestAnimationFrame(() => setTimeout(done, 30)));
  let scene = null, music = null; const leave = () => { music?.(); noise.close(); scene?.close(); delete window.__AGER_ABROAD__; layer.close(); onDone?.(); };
  const label = (id, a) => `${e(a.name)}<small>${id === 'cargo' ? cargoPrice(w, v.to) + ' coins' : a.coins ? a.coins + ' coins' : ''}</small>`;
  const button = ([id, a]) => { const done = v.done.includes(id), why = done ? 'Done' : id === 'board' ? boardIssue(w, HOST) : actIssue(w, id); return `<div class="deed"><button class="${done ? '' : 'cta'}" data-act="${id}" ${why ? `disabled title="${e(done ? 'That is done.' : why)}"` : ''}>${label(id, a)}</button><p>${e(done ? 'That is done.' : why || a.text)}</p></div>`; };
  /** While a board is on the table nobody walks about. */
  let seated = false; const sit = (then = () => {}) => { seated = true; held.clear(); showChallenge(w, HOST, { issue, settings, sound, onClose: () => { seated = false; then(); } }); };
  const deed = id => { const r = issue({ type: 'visit.act', act: id }); if (r.ok && id === 'senate' && !w.constitution) music ??= sound?.enterScene?.('senate'); return r.ok ? w.events[0].text : r.message ?? 'That cannot be done.'; };
  try { scene = (await import('./stage/abroad-scene.js')).createAbroadScene(layer.canvas, plan, { quality: stageQuality(settings), seed: w.seed + v.to * 101 + v.arrive, crowd: plan.great ? plan.crowd : plan.kind === 'town' ? Math.max(.4, Math.min(1.3, w.neighbors[v.to].population / 1100)) : 1, reduced: settings.reducedMotion, place: { plain: !!plan.plain, relief: plan.plain ? .03 : plan.kind === 'port' ? .3 : .45, sea: false, geography, manner: mannersOf({ geography, startYearBCE: w.startYearBCE, day: w.day }) } }); }
  catch (err) { console.warn(cannotStage, err); }
  // Without a picture the business can still be done, from a list.
  if (!scene) {
    const paint = (said = '') => { ui.innerHTML = `<div class="stage-card"><p class="stage-kicker">You are at</p><h2>${e(plan.name)}</h2>${said ? `<p>${e(said)}</p>` : ''}${acts.map(button).join('')}<div class="stage-choices"><button data-do="leave">Back to your lodging</button></div></div>`; }; paint();
    layer.listen(ui, 'click', ev => { const b = ev.target.closest('button'); if (b?.dataset.act === 'board') sit(paint); else if (b?.dataset.act) paint(deed(b.dataset.act)); else if (b?.dataset.do) leave(); }); return;
  }
  ui.innerHTML = `<header class="abroad-top"><p class="stage-kicker">${plan.kind === 'rome' ? 'Roma' : e(plan.name)}</p><h2>${plan.kind === 'rome' ? 'The Roman Forum' : plan.quay !== undefined ? 'The harbour' : 'The square'}</h2>${people ? `<p class="abroad-people">About ${tally(people[0].toLocaleString('en-US'), 'people')} <small>${e(people[1])}</small></p>` : ''}</header>
   <ul class="abroad-list${people ? ' lower' : ''}">${acts.map(([id, a]) => `<li data-aim="${id}">${e(a.name)}</li>`).join('')}</ul>
   <section class="abroad-sight" hidden aria-live="polite"></section>
   <div class="race-pad"><button class="pad turn-left" aria-label="Turn left">${ico('chevron', 34)}</button><button class="pad go" aria-label="Walk on">${ico('chevron', 34)}</button><button class="pad turn-right" aria-label="Turn right">${ico('chevron', 34)}</button></div>
   <div class="race-tools">${plan.great ? sceneTool('height', 'mountain', 'See it from above', 'aria-pressed="false"') : ''}${sceneTool('leave', 'housing', 'To your lodging')}${sceneTool('home', 'road', 'Set out for home')}</div><p class="hint abroad-hint">Arrows or W A S D to walk, drag to look about.</p>`;
  const $ = s => ui.querySelector(s), box = $('.abroad-sight'); let shown = '', said = '', beat = 0;
  for (const [s, k] of [['.turn-left', 'left'], ['.turn-right', 'right'], ['.go', 'up']]) layer.hold($(s), k);
  let grip = null; layer.listen(layer.canvas, 'pointerdown', ev => { grip = [ev.clientX, ev.clientY]; layer.canvas.setPointerCapture?.(ev.pointerId); }); layer.listen(layer.canvas, 'pointermove', ev => { if (!grip) return; scene.look(ev.clientX - grip[0], ev.clientY - grip[1]); grip = [ev.clientX, ev.clientY]; }); for (const t of ['pointerup', 'pointercancel']) layer.listen(layer.canvas, t, () => { grip = null; });
  layer.onKey('escape', () => seated || leave()); layer.onSize(scene.size); layer.onSlow(scene.ease);
  layer.listen(ui, 'click', ev => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.act === 'board') sit(() => { shown = ''; }); else if (b.dataset.act) { said = deed(b.dataset.act); sound?.cue?.('order'); shown = ''; } else if (b.dataset.do === 'height') { const up = !scene.me.high; scene.me.high = up ? 34 : 0; scene.me.pitch = up ? -.2 : .02; reword(b, up ? 'Down to the street' : 'See it from above'); b.setAttribute('aria-pressed', up); } else if (b.dataset.do === 'leave') leave(); else if (b.dataset.do === 'home') { issue({ type: 'visit.home' }); leave(); } });
  function show() {
    const here = sightAt(plan, scene.me.x, scene.me.z); if (music && ![here?.id].flat().includes('curia')) { music(); music = null; } const key = (here?.latin ?? '') + '/' + v.done.length + said; if (key === shown) return; if (here?.latin !== shown.split('/')[0]) said = shown ? '' : said; shown = (here?.latin ?? '') + '/' + v.done.length + said;
    box.hidden = !here; if (here) { box.innerHTML = `<h3>${e(here.name)}</h3><p class="latin" lang="la">${e(here.latin)}</p><p>${e(said || here.text)}</p>${here.id ? acts.filter(([, a]) => [here.id].flat().includes(a.at)).map(button).join('') : ''}`; tuckPassages(box); }
    for (const li of ui.querySelectorAll('[data-aim]')) { const [id, a] = acts.find(([k]) => k === li.dataset.aim); li.classList.toggle('done', v.done.includes(id) || id === 'board' && !!boardIssue(w, HOST)); li.classList.toggle('near', [here?.id].flat().includes(a.at)); }
  }
  noise.open(); window.__AGER_ABROAD__ = { scene, plan, held, leave };
  const advanceWalk = visitStride(held, (dt, ahead, turn) => {
    if (seated) return;
    scene.walk(dt, ahead, turn);
    if (ahead) {
      $('.abroad-hint')?.remove();
      if ((beat += dt) > .52) { beat = 0; noise.nodes && noise.thud(.07, 260, .05); }
    }
  }, performance.now());
  layer.onHeldChange(advanceWalk);
  layer.run(dt => { advanceWalk(performance.now()); if (seated) return; scene.update(dt); scene.draw(); show(); noise.crowd(plan.kind === 'rome' ? .42 : .24); });
}
