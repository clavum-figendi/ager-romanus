// Gladiators: you take a sword yourself, or you give the show, match three pairs and say what becomes of the beaten. The fighting is in
// pastimes/duel.js, the forum in stage/munus-scene.js.
import { PASTIMES } from './pastimes/lore.js';
import * as D from './pastimes/duel.js';
import { openLayer, stageQuality, cannotStage } from './stage/layer.js';
import { StageSound } from './stage/stage-sound.js';
import { showPlan, chips, pause, pick } from './table-ui.js';
import { reword, sceneTool } from './stage-plan.js';
import { LEVELS } from './boards/lore.js';
import { anyField } from './stage/landscape.js';
import { tally } from './number-words.js';
import { ico } from './icons.js';
import { escapeHTML as e } from './view.js';

const LORE = PASTIMES.munus, { ARMS, KINDS, STEP } = D, PAIRS = ['The first pair', 'The second pair', 'The last pair'];
/** Those who wait for you on the sand. The last is the best of his age, or so Lucilius says. */
const FOES = Object.freeze({ easy: { name: 'Statius', who: 'New to the sand' }, normal: { name: 'Herius', who: 'Nine fights, seven won' }, hard: { name: 'Pacideianus', who: 'The best since men were men' } });
const LOOKS = { samnis: ['#e9e0cc', ['#8e2a1c', '#3a2c26']], gallus: ['#6d7a58', ['#2f5570', '#4d5a35']], thraex: ['#e2d3ae', ['#3d5a3a', '#a8742a']] }, HEADS = ['crop', 'beard', 'curls', 'heavy', 'lean', 'fringe'], TONES = ['#f3e2d6', '#ffffff', '#e4cdbb'];
/** What a man looks like: the two of a pair never carry the same colours. */
const looks = (arms, i, seed) => ({ cloth: LOOKS[arms][0], shield: LOOKS[arms][1][i % 2], skin: TONES[(seed + i * 2) % 3], head: HEADS[(seed * 5 + i * 3) % 6] });
const SAID = Object.freeze({
  begin: ['Begin!'], parried: ['His blade glides off your shield!', 'He is open!'], parry: ['He throws your blade aside.', 'Your guard is gone. Back!'], shoved: ['You drive him back!'], shove: ['He shoves you off your feet.'], spent: ['The blow breaks your guard.'], bend: ['Your blade is bent. Stand off, and straighten it.'], bent: ['His blade is bent! Close in.'], mend: ['Straight again.'], blown: ['You have no breath left.'], boo: ['The benches whistle. They came to see a fight.', '“Are you dancing?”'],
  watch: { parry: '{0} throws the blade aside.', shove: '{0} drives {1} back.', bend: '{0} has a bent blade.', boo: 'The benches whistle.' }
});
const BY_HAND = ['<kbd>◀</kbd> <kbd>▶</kbd> <span>Step</span>', '<kbd>▲</kbd> <span>Strike</span>', '<kbd>▼</kbd> <span>Shield</span>', '<kbd>C</kbd> <span>Shove</span>'].join(' · '), TIP_SECONDS = 9;
const TIPS = ['Raise the shield just before the blow lands, and his blade glides off.', 'A blade that gleams is about to strike. A red gleam means a heavy blow.', 'Hold the strike for a heavy blow. It takes longer, and it hurts.', 'He hides behind his shield? Shove him.', 'Breath comes back when you stand still with the shield down.', 'A long blade is of little use close in.'];

/** `men` are pairs of { name, arms, skill, tempo }; `own` is 0 where the player fights the first of them, or −1. Resolves with 'won', 'lost', 'drawn' or 'left'. */
export async function playMunus({ pairs, own = -1, place, seed = 240, settings = {}, sound }) {
  const layer = openLayer('munus', LORE.name), { ui, canvas, held } = layer, reduced = !!settings.reducedMotion; let scene;
  try { ui.innerHTML = `<p class="stage-wait">${e(LORE.name)}<small>Sand is strewn on the paving</small></p>`; await new Promise(done => requestAnimationFrame(() => setTimeout(done, 30))); const { createMunusScene } = await import('./stage/munus-scene.js'); scene = createMunusScene(canvas, { seed, quality: stageQuality(settings), place, reduced }); }
  catch (err) { console.warn(cannotStage, err); layer.close(); return 'unseen'; }
  const mine = own === 0, noise = new StageSound(sound), music = sound?.enterScene?.('race'); noise.open(['shield']);
  const side = i => `<div class="duel-side" data-man="${i}"><b></b><small></small><label>Strength<i class="gauge health"><b></b></i></label><label>Breath<i class="gauge breath"><b></b></i></label></div>`;
  ui.innerHTML = `<div class="duel-top">${side(0)}<div class="duel-crowd"><small>The crowd</small><i class="gauge favour" role="img" aria-label="Whose side the crowd is on"><b></b></i><span class="duel-bout"></span></div>${side(1)}</div><p class="race-shout" role="status"></p>
   ${mine ? `<div class="race-pad"><button class="pad turn-left" aria-label="Give ground">${ico('chevron', 34)}</button><button class="pad turn-right" aria-label="Close in">${ico('chevron', 34)}</button></div><div class="race-pad east"><button class="pad shove" aria-label="Shove with the shield"><small>Shove</small></button><button class="pad ward" aria-label="Raise the shield"><small>Shield</small></button><button class="pad whip" aria-label="Strike; hold for a heavy blow"><small>Strike</small></button></div><p class="duel-tip"></p>` : ''}
   <div class="race-tools">${mine ? '' : sceneTool('pace', 'forward', 'Faster', 'aria-pressed="false"')}${sceneTool('pause', 'pause', 'Pause')}</div><div class="stage-card" hidden></div>`;
  const $ = s => ui.querySelector(s), card = $('.stage-card'), shout = $('.race-shout'); let duel = null, bout = 0, rest = 0, quiet = 0, paused = false, busy = true, pace = 1, finish, gone = false, choose = null, tip = 0, read = 0; const ended = new Promise(done => { finish = done; }), tale = [];
  const say = (text, seconds = 2) => { shout.textContent = text; shout.classList.remove('on'); void shout.offsetWidth; shout.classList.add('on'); quiet = seconds; }, wait = async ms => { await pause(reduced ? Math.min(ms, 250) : ms); while (paused && !gone) await pause(120); return !gone; };
  const show = html => { card.hidden = !html; if (html) { card.innerHTML = html; card.querySelector('.cta')?.focus({ preventScroll: true }); } else layer.root.focus({ preventScroll: true }); }, ask = html => new Promise(done => { choose = v => { choose = null; show(''); done(v); }; show(html); });
  const hold = (on = !paused) => { if (choose || busy) return; paused = on; held.clear(); show(on ? `<h2>The fight is held</h2>${mine ? KEYS : ''}<div class="stage-choices"><button class="cta" data-do="pause">Go on</button><button data-do="leave">${mine ? 'Throw down the sword' : 'Send them home'}</button></div>` : ''); };
  const tips = matchMedia('(pointer: fine)').matches ? [BY_HAND, ...TIPS] : TIPS;
  if (mine) {
    for (const [s, k] of [['.turn-left', 'left'], ['.turn-right', 'right'], ['.ward', 'down'], ['.whip', 'up'], ['.shove', 'c']]) layer.hold($(s), k);
    layer.listen(canvas, 'pointerdown', ev => { if (ev.pointerType !== 'mouse') return; canvas.setPointerCapture(ev.pointerId); held.add(ev.button === 2 ? 'down' : 'up'); }); layer.listen(canvas, 'pointerup', () => { held.delete('up'); held.delete('down'); }); layer.listen(canvas, 'contextmenu', ev => ev.preventDefault());
  }
  layer.onKey('escape', () => hold()); layer.listen(document, 'visibilitychange', () => { if (document.hidden) hold(true); }); layer.onSize(scene.size); layer.onSlow(scene.ease);
  layer.listen(ui, 'click', ev => { const b = ev.target.closest('[data-do]'); if (!b) return; const act = b.dataset.do; if (act === 'pause') hold(); if (act === 'leave') { gone = true; paused = false; choose?.('left'); finish('left'); } if (act === 'say') choose?.(b.dataset.say); if (act === 'pace') { pace = pace % 3 + 1; reword(b, ['Faster', 'Faster still', 'Usual speed'][pace - 1]); b.setAttribute('aria-pressed', pace > 1); } });
  const nameOf = i => mine && !i ? 'You' : duel.men[i].name;
  function hear(ev) {
    scene.hear(ev); const { kind, who } = ev, n = noise.nodes;
    if (n) { if (kind === 'block') { noise.knock(.12 + .1 * Math.min(1, ev.power), 1500, .1); noise.thud(.35, 260, .1); } else if (kind === 'parry') { noise.knock(.3, 3300, .22); noise.knock(.16, 2100, .18); } else if (kind === 'blow') noise.thud(ev.heavy ? .8 : .5, 190, .12); else if (kind === 'shove') noise.thud(.6, 140, .14); else if (kind === 'miss') noise.thud(.07, 1100, .09); else if (kind === 'bend') noise.knock(.2, 900, .25); }
    if (kind === 'begin') { say(pick(SAID.begin), 1.2); scene.cheer(.7); sound?.cue?.('levy'); } if (kind === 'stand') say('Enough! Both may go.', 3);
    if (mine) { const line = { parry: who ? 'parry' : 'parried', shove: ev.broke && (who ? 'shove' : 'shoved'), block: !who && ev.spent && 'spent', bend: who ? 'bent' : 'bend', mend: !who && 'mend', blown: !who && 'blown', boo: 'boo' }[kind]; if (line && (quiet < .9 || line === 'bend' || line === 'bent')) say(pick(SAID[line]), line === 'bend' ? 3 : 1.6); }
    else { const line = SAID.watch[kind]; if (line && quiet < .4 && (kind !== 'shove' || ev.broke)) say(line.replace('{0}', duel.men[who]?.name).replace('{1}', duel.men[1 - who]?.name), 1.5); }
  }
  function gauges() {
    duel.men.forEach((f, i) => { const box = $(`[data-man="${i}"]`); box.querySelector('.health b').style.width = `${f.health}%`; box.querySelector('.health').classList.toggle('low', f.health < 30); box.querySelector('.breath b').style.width = `${f.breath}%`; box.querySelector('.breath').classList.toggle('low', f.breath < 20); }); const [a, b] = duel.men; $('.favour b').style.width = `${50 + (a.favour - b.favour) * .7}%`;
  }
  /** Brings a pair out and lets them fight; the promise waits for the end. */
  let done = null;
  function fight(pair, k) {
    duel = D.createDuel({ seed: seed + k * 101 + bout++, men: pair }); scene.bring(duel, pair.map((m, i) => looks(m.arms, i, seed + k)), own); pair.forEach((m, i) => { const box = $(`[data-man="${i}"]`); box.firstChild.textContent = nameOf(i); box.querySelector('small').textContent = `${ARMS[m.arms].name}${m.fights === undefined ? '' : ` · ${m.fights ? tally(m.fights, 'fights') : 'his first fight'}`}`; }); $('.duel-bout').textContent = pairs.length > 1 ? PAIRS[k] : ''; read = 0; rest = 0; busy = false; held.clear(); gauges(); return new Promise(d => { done = d; });
  }
  layer.run(dt => {
    if (!duel) return; if (paused) return void scene.draw(); const span = Math.min(dt, .05) * (duel.over ? 1 : pace);
    if (!busy || duel.over) for (rest += span; rest >= STEP; rest -= STEP) D.step(duel, mine ? [{ step: (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0), strike: held.has('up') || held.has('space'), shield: held.has('down'), shove: held.has('c') || held.has('enter') }, null] : undefined);
    for (const ev of duel.events.splice(0)) hear(ev); if ((quiet -= dt) <= 0) shout.classList.remove('on'); if (mine && !duel.over && (read -= dt) <= 0) { read = TIP_SECONDS; $('.duel-tip').innerHTML = tips[tip++ % tips.length]; } scene.update(span); scene.draw(); gauges(); noise.crowd(Math.min(1, .28 + scene.roar * .6), Math.min(1, scene.roar)); if (duel.over && done) { const d = done; done = null; d(duel.over); }
  });
  /** The beaten man has raised his finger. What the benches want is shown; what is done is the giver's, or yours if you give the show. */
  async function verdict(man) {
    const wants = D.wantsMercy(duel), cry = wants ? ['“Let him go!”', 'The benches wave their cloaks.'] : ['The benches are silent.', '“He never stood!”'];
    if (mine) { const spared = D.released(duel, .3); scene.view = 'giver'; say(pick(cry), 2.4); if (!await wait(2300)) return null; if (spared) scene.cheer(.9); return spared; }
    const said = await ask(`<p class="stage-kicker">${e(man.name)} raises a finger</p><h2>${wants ? 'They want him spared' : 'They have seen better'}</h2><p>${e(cry[wants ? 1 : 0])} ${e(`He is worth ${tally(man.worth, 'coins')} to his trainer, and you would have to pay them if he does not come back.`)}</p><div class="stage-choices"><button class="cta" data-do="say" data-say="go">Let him go</button><button data-do="say" data-say="no">No release</button></div>`); return said === 'left' ? null : said === 'go';
  }
  async function show_() {
    let talk = 0, lost = 0;
    for (const [k, pair] of pairs.entries()) {
      say(mine ? `${ARMS[pair[0].arms].name} against ${ARMS[pair[1].arms].name.replace('The', 'the')}` : `${PAIRS[k]}: ${pair[0].name} and ${pair[1].name}`, 1.5); const over = await Promise.race([fight(pair, k), ended.then(() => null)]); if (gone || !over) return; const beaten = over.loser < 0 ? null : pair[over.loser];
      if (!beaten) { if (!await wait(2600)) return; talk += D.talkOf(duel, null); if (mine) return end('drawn', 'Neither of you gave way, and the giver has sent you both off standing.'); tale.push(`${pair[0].name} and ${pair[1].name} both left the sand standing.`); continue; }
      say(mine ? over.loser ? 'He puts down his shield!' : 'You put down your shield and raise a finger.' : `${beaten.name} puts down his shield!`, 2.6); if (!await wait(1500)) return; scene.view = 'beaten'; if (!await wait(1900)) return; const spared = await verdict(beaten); if (spared === null) return; talk += D.talkOf(duel, spared); if (!spared) lost += beaten.worth ?? 0;
      if (mine) return over.winner ? end('lost', spared ? 'They let you go: you had stood well. A surgeon looks at your shoulder.' : 'There is no release. The trainer’s men come for you through the far gate.') : end('won', spared ? `The palm is yours. ${pair[1].name} walks off on his own feet, and nods to you.` : `The palm is yours. Nobody spoke for ${pair[1].name}.`);
      say(spared ? `${beaten.name} may go.` : 'No release.', 2); scene.view = 'giver'; if (spared) scene.cheer(.8); if (!await wait(2300)) return; tale.push(`${pair[over.winner].name} beat ${beaten.name}, who ${spared ? 'was let go' : 'did not come back'}.`);
    }
    end(D.verdictOf(talk), '', { lost });
  }
  function end(how, text, sum = null) {
    busy = true; if (gone) return; sound?.cue?.(how === 'lost' ? 'levy' : 'feast'); const word = { won: 'They will talk of it for a year', drawn: 'A decent show', lost: 'They went home early' }[how];
    show(sum ? `<p class="stage-kicker" lang="la">${e(LORE.latin)}</p><h2>${word}</h2>${tale.map(t => `<p>${e(t)}</p>`).join('')}<p>${e(sum.lost ? `The trainer wants ${tally(sum.lost, 'coins')} for those who did not come back.` : 'All six went home with their trainer.')}</p><div class="stage-choices"><button class="cta" data-do="done">${ico('walk', 22)} Leave the forum</button></div>`
      : `<p class="stage-kicker" lang="la">${e(LORE.latin)}</p><h2>${{ won: 'You have won', lost: `${e(pairs[0][1].name)} has won`, drawn: 'Both standing' }[how]}</h2><p>${e(text)}</p><p class="fine">${Math.round(duel.time)} seconds on the sand. ${duel.men[0].favour > 60 ? 'The crowd was with you.' : duel.men[0].favour > 40 ? 'The crowd was fair to you.' : 'The crowd has seen better.'}</p><div class="stage-choices"><button class="cta" data-do="done">${ico('walk', 22)} Leave the sand</button><button data-do="again">Fight again</button></div>`);
    const go = ev => { const act = ev.target.closest('[data-do]')?.dataset.do; if (act === 'done') finish(how); if (act === 'again') { ui.removeEventListener('click', go); show(''); show_(); } }; ui.addEventListener('click', go);
  }
  window.__AGER_MUNUS__ = { scene, held, finish, get duel() { return duel; }, get paused() { return paused; } }; show_();
  const result = await ended; gone = true; delete window.__AGER_MUNUS__; music?.(); noise.close(); scene.close(); layer.close(); return result;
}
const KEYS = '<dl class="stage-keys"><dt><kbd>◀</kbd><kbd>▶</kbd></dt><dd>Give ground, or close in.</dd><dt><kbd>▲</kbd> / <kbd>Space</kbd></dt><dd>Strike. Hold it for a heavy blow. With a mouse, the left button.</dd><dt><kbd>▼</kbd></dt><dd>Raise the shield. At the last moment it throws his blade aside. With a mouse, the right button.</dd><dt><kbd>C</kbd></dt><dd>Shove. It opens a man who hides behind his shield.</dd></dl>';

const armsCards = (name, chosen) => KINDS.map(k => `<label class="pick"><input type="radio" name="${name}" value="${k}" ${k === chosen ? 'checked' : ''}><span><b>${e(ARMS[k].name)}</b><small>${e(ARMS[k].text)}</small></span></label>`).join('');
const manCard = (m, i, held_) => `<button type="button" class="man" data-man="${i}" aria-pressed="${held_ === i}"><b>${e(m.name)}</b><small>${e(ARMS[m.arms].name)}</small><small>${m.fights ? tally(m.fights, 'fights') : 'His first fight'} · worth\u00a0${m.worth}</small></button>`;
/** From the title page. */
export function showMunus({ settings, sound, back }) {
  const seed = Math.floor(Math.random() * 1e6), troop = D.troopOf(seed);
  showPlan({
    lore: LORE, poster: 'munus', icon: 'arms', name: 'munus-plan', back, choice: { mode: 'fight', arms: 'samnis', foe: 'gallus', level: 'normal', troop, held: -1 }, cta: c => `${ico('shield', 24)} ${c.mode === 'fight' ? 'Onto the sand' : 'Let them come'}`,
    fields: c => `<fieldset class="wide"><legend>Your part</legend>${chips('mode', [['fight', 'Take a sword', 'One fight, and you are in it'], ['give', 'Give the show', 'Three pairs, and your word at the end']], c.mode)}</fieldset>${c.mode === 'fight' ? `<fieldset><legend>Your arms</legend>${armsCards('arms', c.arms)}</fieldset><fieldset><legend>Against</legend>${armsCards('foe', c.foe)}</fieldset><fieldset class="wide"><legend>Who carries them</legend>${chips('level', LEVELS.map(l => [l, FOES[l].name, FOES[l].who]), c.level)}</fieldset>`
      : `<fieldset class="wide"><legend>The pairs</legend><p class="fine">Touch two men to change their places. People come for a close fight, so match men who have fought about as often.</p><div class="couples">${[0, 1, 2].map(k => `<div class="couple"><span>${PAIRS[k]}</span>${manCard(c.troop[k * 2], k * 2, c.held)}<i>against</i>${manCard(c.troop[k * 2 + 1], k * 2 + 1, c.held)}</div>`).join('')}</div></fieldset>`}`,
    tap(el, c) { const b = el.closest('[data-man]'); if (!b) return false; const i = +b.dataset.man; if (c.held < 0 || c.held === i) c.held = c.held === i ? -1 : i; else { [c.troop[c.held], c.troop[i]] = [c.troop[i], c.troop[c.held]]; c.held = -1; } return true; },
    play: c => { const { skill, tempo } = LORE.levels[c.level]; return playMunus({ pairs: c.mode === 'fight' ? [[{ name: 'You', arms: c.arms }, { name: FOES[c.level].name, arms: c.foe, skill, tempo }]] : [0, 1, 2].map(k => c.troop.slice(k * 2, k * 2 + 2)), own: c.mode === 'fight' ? 0 : -1, place: anyField(), settings, sound, seed: Math.floor(Math.random() * 1e6) }); }
  });
}
