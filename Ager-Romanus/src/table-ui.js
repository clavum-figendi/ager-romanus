// What every game at a table has about it: whoever sits opposite above, your own words and buttons below, the rules, a pause, and the way out.
// The boards, the bones and the fingers put their own play into it (board-ui.js, tali-ui.js, micare-ui.js).
import { openLayer, stageQuality, cannotStage } from './stage/layer.js';
import { StageSound } from './stage/stage-sound.js';
import { faceHTML, paintFaces, paintStranger } from './face-picture.js';
import { stagePlan } from './stage-plan.js';
import { POSTERS } from './stage-plates.js';
import { PHONE } from './mobile-hud.js';
import { ico } from './icons.js';
import { escapeHTML as e } from './view.js';

const MARKED = { attested: 'Attested', inferred: 'Inferred', invented: 'Invented' };
/** The rules, each with what it rests on. */
const rulesHTML = lore => `<ol class="board-rules">${lore.how.map(r => `<li><p>${e(r.text)}</p><small><b class="${r.mark}">${MARKED[r.mark]}</b> ${e(r.from)}</small></li>`).join('')}</ol><details class="stage-source"><summary>What this rests on</summary><p>${e(lore.source)}</p></details>`;
export const pause = ms => new Promise(done => setTimeout(done, ms));
export const pick = list => list[Math.floor(Math.random() * list.length)];
/** Those who will always play, for a game that belongs to no campaign. */
export const PARTNERS = Object.freeze({ easy: { id: 'pupil', name: 'Titus Orbius', sex: 'm', age: 22, who: 'A young neighbour, still learning' }, normal: { id: 'neighbour', name: 'Lucius Fadius', sex: 'm', age: 43, who: 'Plays every evening' }, hard: { id: 'master', name: 'Manius Hirrius', sex: 'm', age: 64, high: true, who: 'Remembers every game he has lost' } });
export const chips = (name, list, chosen) => `<div class="colours">${list.map(([v, t, more = '']) => `<label class="chip"><input type="radio" name="${name}" value="${v}" ${v === chosen ? 'checked' : ''}><span>${e(t)}${more ? `<small>${e(more)}</small>` : ''}</span></label>`).join('')}</div>`;

/**
 * Sits down at a table. `rivals` are { id, name, looks, known }, `known` being somebody of the world `w`; `build(canvas, quality)` makes the scene, `tools` are
 * the game's own buttons and `keys` its page of hands and keys. Null where nothing can be drawn. What is returned
 * holds the window's parts and the common hands; `go` is where a game puts what its buttons do.
 */
export async function sitDown({ lore, rivals, faces = 0, w = null, settings = {}, sound, tools = '', keys, held = 'Everything stays where it is', wait, build, strike }) {
  const layer = openLayer('tabula', lore.name), { ui, canvas, root } = layer, reduced = !!settings.reducedMotion; let scene;
  try {
    ui.innerHTML = `<p class="stage-wait">${e(lore.name)}<small>${e(wait)}</small></p>`; await new Promise(done => requestAnimationFrame(() => setTimeout(done, 30))); scene = await build(canvas, stageQuality(settings), reduced);
  } catch (err) { console.warn(cannotStage, err); layer.close(); return null; }
  const noise = new StageSound(sound); noise.open(); scene.onStrike = (what, strength) => strike(noise, what, strength);
  ui.innerHTML = `<div class="seats">${rivals.map((r, i) => `<div class="board-side rival" data-seat="${i + 1}">${faceHTML(r.id, r.name)}<div><b>${e(r.name)}</b><small data-count="${i + 1}"></small></div><p class="board-talk" role="status"></p></div>`).join('')}</div>
   <div class="race-tools">${tools}<button data-do="rules">Rules</button><button data-do="view" aria-pressed="false">Look up</button><button data-do="pause">Get up</button></div>
   <div class="board-foot"><div class="board-dice" aria-live="polite"></div><div class="board-line"><p class="board-ask" role="status" aria-live="polite"></p><small class="board-hint"></small></div><div class="board-do"></div><div class="board-side mine"><b>You</b><small data-count="0"></small></div></div>
   <div class="stage-card board-card" hidden></div>`;
  const $ = s => ui.querySelector(s), card = $('.board-card'); rivals.forEach((r, i) => { if (!r.known) paintStranger($(`[data-seat="${i + 1}"] .face`), r.looks, faces, w); }); if (rivals.some(r => r.known)) paintFaces(ui, w);
  let finish, gone = false, over = false, talked = 0; const ended = new Promise(done => { finish = done; });
  const help = on => {
    if (over && on) return; card.hidden = !on; if (!on) return void root.focus({ preventScroll: true }); const rules = on === 'rules';
    card.innerHTML = `<p class="stage-kicker" lang="la">${e(lore.latin)}</p><h2>${rules ? e(lore.name) : e(held)}</h2>${rules ? rulesHTML(lore) : keys}<div class="stage-choices"><button class="cta" data-do="on">Play on</button>${rules ? '' : '<button data-do="leave">Get up and go</button>'}</div>`; card.scrollTop = 0; card.querySelector('.cta').focus({ preventScroll: true });
  };
  const sit = {
    layer, ui, root, canvas, scene, noise, card, reduced, $, help, ended,
    say(text, hint = '') { $('.board-ask').textContent = text; $('.board-hint').textContent = hint; }, buttons(html) { $('.board-do').innerHTML = html; }, tell(side, text) { $(`[data-count="${side}"]`).textContent = text; },
    /** Somebody opposite says one of a few things; not every time, unless he must. */
    talk(list, always = false, seat = 1) { if (!always && (Math.random() < .45 || performance.now() - talked < 2500)) return; talked = performance.now(); const box = $(`[data-seat="${seat}"] .board-talk`); box.textContent = `“${pick(list)}”`; box.classList.remove('on'); void box.offsetWidth; box.classList.add('on'); },
    /** True once the player has got up in the middle of it: whatever was going on stops there. */
    get left() { return gone; }, get over() { return over; }, set over(v) { over = v; }, finish: end => finish(end),
    go: { on: () => help(false), pause: () => help('pause'), rules: () => help('rules'), leave: () => { over = gone = true; sit.onLeave?.(); finish('left'); }, end: b => finish(b.dataset.end), view: b => { const up = scene.view === 'board'; scene.lookAt(up ? 'rival' : 'board'); b.textContent = up ? 'Look down' : 'Look up'; b.setAttribute('aria-pressed', up); } },
    /** The end of a round or a game, on a card low on the page so that the table can still be seen. `more` are further buttons. */
    close_({ kicker = lore.latin, title, text, end, more = '' }) {
      card.classList.add('low'); card.hidden = false; card.innerHTML = `<p class="stage-kicker">${e(kicker)}</p><h2>${e(title)}</h2><p>${e(text)}</p><div class="stage-choices">${end ? `<button class="cta" data-do="end" data-end="${end}">${ico('laurel', 22)} Get up from the table</button>` : ''}${more}</div>`; card.querySelector('.cta').focus();
    },
    /** Clears the card for another round. */
    clear() { card.hidden = true; card.classList.remove('low'); over = false; },
    async leaveTable() { const result = await ended; over = gone = true; noise.close(); scene.close(); layer.close(); return result; }
  };
  layer.listen(ui, 'click', ev => { const b = ev.target.closest('[data-do]'); if (b) sit.go[b.dataset.do]?.(b); });
  layer.onKey('c', () => $('[data-do="view"]').click());
  const fit = () => { const box = root.getBoundingClientRect(), narrow = matchMedia(PHONE).matches, top = $(narrow ? '.race-tools' : '.seats').getBoundingClientRect(), foot = $('.board-foot').getBoundingClientRect(); scene.clear(narrow ? Math.min(.24, (top.bottom + 6) / box.height) : .05, Math.min(.36, (box.height - foot.top + 4) / box.height)); };
  layer.onSize(fit); layer.onSlow(scene.ease); fit(); scene.start(); layer.run(dt => { scene.update(dt); scene.draw(); noise.crowd(.05); }); return sit;
}

/**
 * The page on which such a game is chosen, from the title page. `fields(choice)` gives the fieldsets, `choice` what is chosen before anybody touches anything;
 * `play(choice)` resolves with how it ended. `tap(element, choice)` may answer to a touch of its own fields, and says whether anything has changed. `back` returns to the other pastimes.
 */
export function showPlan({ lore, poster, name = '', choice, fields, cta, play, back, tap = () => false }) {
  const d = stagePlan(`board-plan ${name}`), again = () => showPlan({ lore, poster, name, choice, fields, cta, play, back, tap });
  const paint = () => { d.innerHTML = `<header><div><p class="stage-kicker" lang="la">${e(lore.latin)}</p><h2>${e(lore.name)}</h2></div><button class="stage-close" data-x aria-label="Close">${ico('close', 24)}</button></header><img class="played-art" src="${POSTERS[poster]}" alt=""><p class="lead">${e(lore.text)}</p>
    <div class="terms">${fields(choice)}</div><div class="stage-choices"><button class="cta" data-go>${cta(choice)}</button><button data-back>Other pastimes</button></div><h3>How it is played</h3>${rulesHTML(lore)}`; };
  d.addEventListener('change', ({ target: t }) => { choice[t.name] = typeof choice[t.name] === 'number' ? +t.value : typeof choice[t.name] === 'boolean' ? t.value === 'true' : t.value; const at = d.scrollTop; paint(); d.scrollTop = at; d.querySelector(`[name="${t.name}"][value="${t.value}"]`)?.focus({ preventScroll: true }); });
  d.addEventListener('click', async ev => {
    if (ev.target.closest('[data-x]')) return d.close(); if (ev.target.closest('[data-back]')) { d.close(); return back(); } if (tap(ev.target, choice)) { const at = d.scrollTop; paint(); d.scrollTop = at; return; } if (!ev.target.closest('[data-go]')) return;
    d.close(); const end = await play(choice); if (end === 'unseen') back('This browser cannot draw the scene.'); else again();
  });
  paint(); d.showModal(); d.querySelector('[data-go]').focus({ preventScroll: true }); d.scrollTop = 0; return d;
}
