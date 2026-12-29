// Speaking from the platform. Choose what to say and in which voice; then say it, in the gaps the crowd leaves.
import { SPEECH_ORDER, PARTS, VOICES, linesFor, chargeFor, weighSpeech, mayCall, speechIssue, hasContio, tallies, pledgeRunning } from './contio.js';
import { openLayer, stageQuality, cannotStage } from './stage/layer.js';
import { StageSound } from './stage/stage-sound.js';
import { landscapeOf } from './stage/landscape.js';
import { bustle } from './happenings.js';
import { POSTERS } from './stage-plates.js';
import { ico } from './icons.js';
import { translate } from './localization.js';
import { dateLabel, escapeHTML as e } from './view.js';

const GROUPS = ['Households', 'Council', 'Priests'], signed = v => v > 0 ? '+' + v : v < 0 ? '−' + -v : '0';
/** Words a second, and how long a sentence may take before the crowd stops waiting for its end. */
const RATE = 3.5, PATIENCE = 1.95;

export function contioLink(w) {
  if (!hasContio(w) || speechIssue(w, mayCall(w))) return '';
  const office = w.society.offices.find(o => o.id === w.society.primaryOffice);
  return office.nextElection - w.day <= 75 ? `<button class="story-link" data-action="contio">${ico('rostra', 20)}Speak before the vote <b>${office.nextElection - w.day} d</b></button>` : '';
}
export function contioCard(w) {
  if (!hasContio(w)) return '';
  const why = speechIssue(w, mayCall(w)), word = pledgeRunning(w);
  return `<section class="stage-invite"><img src="${POSTERS.forum}" alt=""><div><h3>Speak in the forum</h3><p>Call the people together and give them your account of the year. What you can truthfully say depends on the town.</p>
   ${word ? `<p class="fine">You have promised ${e(word.promise)}. Held to it until ${e(dateLabel(word.due, w.startYearBCE))}${word.holds ? '; so far it holds' : ''}.</p>` : ''}
   ${why ? `<p class="fine">${e(why)}</p>` : `<button class="act primary" data-action="contio">${ico('rostra', 24)}<span>Call a contio</span></button>`}</div></section>`;
}

/** The murmur of a crowd: swells and lulls, more of them when it is out of temper. */
function murmur(random, temper, length) {
  const swells = [];
  for (let t = .9 + random() * .5; t < length; t += .95 + random() * 1.25) swells.push([t, .24 + random() * .42 + temper * .16, .24 + random() * .3]);
  return t => { let n = .2 + temper * .1 + .035 * Math.sin(t * 5.1); for (const [at, high, wide] of swells) n += high * Math.exp(-(((t - at) / wide) ** 2)); return Math.min(1, n); };
}

/** Who comes to the forum, and in what temper: a bigger town fills it, hunger and sickness thin it; each group's favour shows from the first word. */
export function assembly(w) {
  const lean = v => Math.max(-1, Math.min(1, (v - 50) / 38)), hungry = Math.max(0, 92 - tallies(w).fed) / 60;
  return { turnout: Math.max(.35, Math.min(1.3, bustle(w) / 10)), mood: w.factions.slice(0, 3).map((f, i) => Math.max(-1, lean(f.support) - (i ? 0 : hungry))) };
}

export async function runContio(w, { issue, settings, sound, onDone, host = null }) {
  if (speechIssue(w, mayCall(w))) return;
  const layer = openLayer('contio', 'Speaking in the forum'), { ui, held } = layer, noise = new StageSound(sound);
  ui.innerHTML = '<p class="stage-wait">The herald calls the people together<small>They come by the streets, and stand</small></p>';
  await new Promise(done => requestAnimationFrame(() => setTimeout(done, 30)));
  let scene = null;
  try { scene = (await import('./stage/contio-scene.js')).createContioScene(layer.canvas, { seed: w.seed + w.day, quality: stageQuality(settings), place: landscapeOf(w), reduced: settings.reducedMotion, host, ...assembly(w) }); layer.root.classList.toggle('live', scene.real); layer.onSize(scene.size); layer.onSlow(scene.ease); scene.lift(innerWidth < 700 ? .24 : .2); }
  catch (err) { console.warn(cannotStage, err); layer.root.style.backgroundImage = `url(${POSTERS.forum})`; }
  noise.open();
  const said = { lines: '', voices: '', heard: '' }, facts = tallies(w), strict = w.options.information === 'strict';
  let part = 0, line = 0, stage = 'choose', temper = .35, random = Math.random, open = true, act = null, plain = !!settings.plainSpeech;
  const mood = () => weighSpeech(w, said), shoot = name => scene?.shoot(name);
  const strip = () => { const { parts, throat } = mood(), sums = [0, 1, 2].map(i => parts.reduce((s, p) => s + p.moved[i], 0));
    return `<header class="contio-top"><ol>${PARTS.map((p, i) => `<li class="${i < part ? 'done' : i === part ? 'now' : ''}">${e(p.name)}</li>`).join('')}</ol>
     <div class="moods">${GROUPS.map((g, i) => `<span class="${sums[i] > 0 ? 'up' : sums[i] < 0 ? 'down' : ''}">${g}<b>${signed(sums[i])}</b></span>`).join('')}<label>Throat<i class="gauge ${throat < 25 ? 'low' : ''}"><b style="width:${Math.max(0, throat)}%"></b></i></label></div></header>`; };
  const page = html => { ui.innerHTML = strip() + `<div class="contio-page">${html}</div>`; };

  function choose() {
    stage = 'choose'; shoot('speaker');
    if (scene) scene.state.voice = null;
    const p = PARTS[part], charge = part === 3 ? chargeFor(w, said.lines) : null, throat = mood().throat, lines = linesFor(w, part, said.lines);
    if (charge) { shoot('rival'); scene?.charge(7); noise.crowd(.7, .4); }
    page(`<div class="contio-head"><p class="stage-kicker">${e(p.name)}</p><h2>${e(p.gloss)}</h2><p>${e(p.rule)}</p></div>
     ${charge ? `<blockquote class="charge"><b>${e(facts.rival)}</b>“${e(charge.text)}”</blockquote>` : ''}
     <div class="contio-lines" role="radiogroup" aria-label="What to say">${lines.map((l, i) => `<button role="radio" aria-checked="${i === line}" data-line="${i}"><b>${e(l.title)}</b><span>${e(l.say)}</span><small>${GROUPS.map((g, k) => l.effect[k] ? `${g} ${signed(l.effect[k])}` : '').filter(Boolean).join(' · ')}${l.boast ? strict ? ' · <em>Your clerk would not swear to it</em>' : ' · <em>The tallies do not bear this out</em>' : ''}${l.pledge ? ' · a promise for 180 days' : ''}</small></button>`).join('')}</div>
     <div class="contio-voices">${VOICES.map((v, i) => `<button data-voice="${i}" ${throat - v.cost < -30 ? 'disabled title="Your voice will not carry that any more today."' : ''}><b>${e(v.name)}</b><span>${e(v.gloss)}</span><small>${e(v.text)}</small></button>`).join('')}</div>
     ${part ? '' : `<label class="check"><input type="checkbox" data-plain ${plain ? 'checked' : ''}> Speak without timing the pauses</label><button class="contio-leave" data-leave>Send them home</button>`}`);
  }
  function speak(voice) {
    const chosen = linesFor(w, part, said.lines)[line], words = translate(chosen.say).split(/\s+/), force = VOICES[voice].force, limit = words.length / RATE * PATIENCE, sound_ = murmur(random, temper, limit + 4);
    stage = 'speak'; shoot(part === 4 ? 'face' : part % 2 ? 'crowd' : 'speaker');
    if (plain) return heard(voice, 6, chosen);
    page(`<div class="contio-say"><p class="spoken" translate="no">${words.map(t => `<span>${e(t)}</span>`).join(' ')}</p>
      <canvas class="murmur" width="900" height="150" aria-hidden="true"></canvas><p class="hint">Hold to speak while the crowd is below your voice. Let go when it swells.</p>
      <button class="cta contio-hold">${ico('rostra', 24)} Hold to speak <kbd>Space</kbd></button></div>`);
    const spans = [...ui.querySelectorAll('.spoken span')], canvas = ui.querySelector('.murmur'), pen = canvas.getContext('2d'), button = ui.querySelector('.contio-hold');
    layer.hold(button, 'space'); layer.root.focus({ preventScroll: true });
    let t = -.7, at = 0, clear = 0, credit = 0;
    act = dt => {
      t += dt;
      const now = sound_(t), speaking = held.has('space') && t > 0;
      if (scene) scene.state.voice = speaking ? VOICES[voice].id : null;
      noise.crowd(now, now * .5);
      if (speaking) {
        credit += dt * RATE;
        while (credit >= 1 && at < words.length) { const ok = force > now; spans[at].className = ok ? 'ok' : 'lost'; clear += ok ? 1 : 0; at++; credit--; }
      }
      spans.forEach((s, i) => s.classList.toggle('next', i === at));
      draw(pen, sound_, t, force, speaking);
      if (at >= words.length || t > limit) { act = null; for (const s of spans.slice(at)) s.className = 'lost'; heard(voice, Math.round(clear / words.length * 9), chosen); }
    };
  }
  function draw(pen, wave, t, force, on) {
    const W = 900, H = 150, span = 4.2, y = v => H - 8 - v * (H - 20), x = s => (s + .9) / span * W;
    pen.clearRect(0, 0, W, H);
    const ink = pen.createLinearGradient(0, 0, 0, H); ink.addColorStop(0, '#d0644acc'); ink.addColorStop(1, '#6e221955');
    pen.fillStyle = ink; pen.beginPath(); pen.moveTo(0, H);
    for (let s = -.9; s <= span; s += .04) pen.lineTo(x(s), y(wave(Math.max(-.7, t + s))));
    pen.lineTo(W, H); pen.fill();
    pen.strokeStyle = on ? '#f3d58a' : '#c9a45a88'; pen.lineWidth = on ? 5 : 3; pen.beginPath(); pen.moveTo(0, y(force)); pen.lineTo(W, y(force)); pen.stroke();
    const clear = force > wave(t); pen.fillStyle = clear ? '#f6e7b8' : '#d0644a'; pen.beginPath(); pen.arc(x(0), y(clear ? force : wave(t)), on ? 13 : 9, 0, 7); pen.fill();
    pen.strokeStyle = '#ffffff33'; pen.lineWidth = 2; pen.beginPath(); pen.moveTo(x(0), 0); pen.lineTo(x(0), H); pen.stroke();
  }
  function heard(voice, score, chosen) {
    said.lines += line; said.voices += voice; said.heard += score;
    const now = mood().parts.at(-1), total = now.moved.reduce((a, b) => a + b), best = Math.max(...now.moved.map(Math.abs), 1);
    stage = 'heard'; shoot('crowd');
    if (scene) { scene.state.voice = null; scene.state.mood = now.moved.map(v => v / best * Math.min(1, .35 + Math.abs(total) / 6)); scene.state.heat = Math.min(1, part / 5 + .2); scene.sway(5); }
    noise.crowd(Math.min(1, .5 + Math.abs(total) * .08), total > 0 ? Math.min(1, .3 + total * .11) : .55);
    temper = Math.max(.05, Math.min(1, temper - total * .05 + (now.hoarse ? .15 : 0)));
    const words = now.hoarse ? 'Your voice cracks. The back rows ask each other what you said.' : total >= 6 ? 'The forum answers with one voice.' : total >= 2 ? 'Heads nod. Somebody shouts “Bene!”' : total >= 0 ? 'They hear you out.' : 'A growl goes round the square.';
    part++;
    const last = part === PARTS.length;
    page(`<div class="contio-say"><p class="stage-kicker">${score >= 8 ? 'Every word was heard' : score >= 5 ? 'Most of it was heard' : 'Half of it was lost'}</p><h2>${e(words)}</h2><p>${e(VOICES[voice].hand)} “${e(chosen.title)}”: ${GROUPS.map((g, i) => now.moved[i] ? g.toLowerCase() + ' ' + signed(now.moved[i]) : '').filter(Boolean).join(', ') || 'nobody was moved'}.</p>
      <button class="cta" data-next>${last ? 'Step down' : part === 3 ? `${e(facts.rival)} calls out` : 'Go on'}</button></div>`);
    line = 0;
    ui.querySelector('[data-next]').focus();
  }
  function ending() {
    const { total } = mood(), sum = total.reduce((a, b) => a + b);
    stage = 'end'; shoot('face'); part = PARTS.length;
    const done = issue({ type: SPEECH_ORDER, ...said });
    page(`<div class="contio-say"><p class="stage-kicker">Contio dimissa est</p><h2>${sum >= 12 ? 'They will tell their children' : sum >= 6 ? 'A good day in the forum' : sum >= 0 ? 'They have heard worse' : 'You should have stayed at home'}</h2>
      <p>${done.ok ? GROUPS.map((g, i) => `${g} ${signed(total[i])}`).join(' · ') : e(done.message ?? 'The speech could not be entered in the record.')}</p>
      <details class="stage-source"><summary>What this rests on</summary><p>The parts of a speech, and the three voices with their gestures, are those of the <i>Rhetorica ad Herennium</i> (1.4 and 3.19–27), written in the 80s BCE. A contio was called by a magistrate, heard standing, and decided nothing. How much a colony’s forum copied Rome’s is not recorded; the words, the numbers and the duel with the crowd are the game’s.</p></details>
      <button class="cta" data-end>${ico('city', 22)} Back to the town</button></div>`);
    ui.querySelector('[data-end]').focus();
  }
  const leave = () => { if (!open) return; open = false; noise.close(); scene?.close(); layer.close(); delete window.__AGER_CONTIO__; onDone?.(); };
  layer.listen(ui, 'click', ev => {
    const b = ev.target.closest('button');
    if (ev.target.matches('[data-plain]')) { plain = ev.target.checked; return; }
    if (!b) return;
    if (b.dataset.line) { line = +b.dataset.line; ui.querySelectorAll('[data-line]').forEach((n, i) => n.setAttribute('aria-checked', String(i === line))); }
    else if (b.dataset.voice) speak(+b.dataset.voice);
    else if ('next' in b.dataset) part === PARTS.length ? ending() : choose();
    else if ('end' in b.dataset || 'leave' in b.dataset) leave();
  });
  layer.onKey('escape', () => { if (stage === 'end' || stage === 'choose' && !part) leave(); });
  window.__AGER_CONTIO__ = { scene, said, get stage() { return stage; }, held };
  choose();
  layer.run(dt => { act?.(dt); if (stage !== 'speak') noise.crowd(stage === 'heard' ? .55 : .3, stage === 'heard' ? .25 : 0); if (scene) { scene.update(dt); scene.draw(); } });
}
