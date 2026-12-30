// Coram: before you. Whoever has come to you is heard in the room, not read about on a page: he says his piece, you look
// closer if it is worth part of your day, you answer, and you see how he takes it. Then the next one is called. Every
// answer is the same order the page of the desk gives, with the same checks and the same price.
import { bench, bystanders, moodOf, sceneOf, waiting } from './coram.js';
import { guiseOf } from './guise.js';
import { openLayer, stageQuality, cannotStage } from './stage/layer.js';
import { StageSound } from './stage/stage-sound.js';
import { landscapeOf } from './stage/landscape.js';
import { faceHTML, paintFaces } from './face-picture.js';
import { validateCommand } from './sim.js';
import { personOf, you, yourOffices } from './polity/state.js';
import { tie } from './polity/people.js';
import { HOUSE } from './polity/state.js';
import { plead } from './iudicium-ui.js';
import { tally } from './number-words.js';
import { ico } from './icons.js';
import { sceneArtURL } from './city-sprites.js';
import { PHONE } from './mobile-hud.js';
import { translate } from './localization.js';
import { dateLabel, escapeHTML as e } from './view.js';
import { changedHTML, fillTerms, stockHTML } from './outcome-ui.js';
import { outcome, since, snapshot } from './outcome.js';
import { linkWords, partsOf } from './about-words.js';
import { basis } from './surety.js';
import { sceneAfter } from './polity/private-matters.js';

/** Where nothing can be drawn in the round, a painting of the place stands behind the words. */
const PAINTING = { atrium: 'housing', curia: 'curia', forum: 'forum', temple: 'temple', shore: 'landing', gate: 'tower', field: 'farm' };
/** The kind of place each setting is, for the music (music-plan.js). */
const SET_MUSIC = Object.freeze({ atrium: 'house', curia: 'forum', forum: 'forum', temple: 'temple', shore: 'sea', gate: 'street', field: 'country' });
const OPEN_AIR = new Set(['forum', 'temple', 'shore', 'gate', 'field']), PACE = 32, FADE = 420;
let live = null;
/** Whether somebody stands before you now: what is said to you then is said there, and on no card. */
export const coramLive = () => !!live;
/** The words as they come, one after another; a screen reader gets them whole. They are in the player’s language already: a word by itself could not be put into it. */
function spoken(w, text) {
  let i = 0; const late = () => `animation-delay:${i++ * PACE}ms`, words = s => s.replace(/\S+/g, word => `<span style="${late()}">${e(word)}</span>`);
  return `<span translate="no">${partsOf(w, text).map(x => typeof x === 'string' ? words(x) : `<button type="button" class="word" data-about="${e(x[1])}" style="${late()}">${e(x[0])}</button>`).join('')}</span>`;
}
const inTime = (w, day) => { const n = day - w.day; return n <= 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${tally(n, 'days')}`; };
const caseOf = (w, id) => w.desk.cases.find(c => c.id === id && c.state !== 'settled') ?? null;

/**
 * Plays the matters that wait for you, beginning with `first`. `world` gives the world as it is after each order, `issue`
 * gives an order, and `onDone(reason)` hears when you have had enough.
 */
export async function runCoram({ world, first, issue, settings, sound, onDone }) {
  if (live) return false; let c = caseOf(world(), first), s = c && sceneOf(world(), c, translate); if (!s) return false;
  const layer = openLayer('coram', 'Somebody is before you'), { ui } = layer, noise = new StageSound(sound, SET_MUSIC[s.set]), drawn = settings.graphicsQuality !== 'canvas'; live = layer;
  let scene = null, beat = 0, stage = 'enter', open = true, building = 0, wait = null, trial = null;
  const heardToday = { count: 0 }, still = () => !!settings.reducedMotion || !drawn;

  const castOf = () => { const w = world(), about = OPEN_AIR.has(s.set) || s.set === 'curia' ? bystanders(w, c, s.set === 'curia' ? 10 : 7, s.set === 'curia' ? 'council' : null) : []; return { you: guiseOf(w, personOf(w, you(w))), speaker: s.speaker, others: s.others, bench: s.set === 'atrium' ? bench(w, c.id) : [], about }; };
  const veil = on => layer.root.classList.toggle('veiled', on);
  const paint = () => { layer.root.classList.add('plain'); layer.root.style.setProperty('--painting', `url(${sceneArtURL(PAINTING[s.set])})`); };
  /** Puts up the place where it is heard. The veil is down while it is built, for that takes a moment. */
  async function build() {
    noise.at(SET_MUSIC[s.set]);
    const mine = ++building; veil(true); if (!drawn) { paint(); veil(false); return; }
    await new Promise(done => setTimeout(done, scene ? FADE : 40)); if (mine !== building || !open) return;
    try {
      const { createCoramScene } = await import('./stage/coram-scene.js'); if (mine !== building || !open) return; scene?.close(); scene = null; const w = world();
      // A canvas keeps the context it was first given: each place gets a fresh one.
      const fresh = layer.canvas.cloneNode(false); (layer.root.querySelector('canvas') ?? layer.canvas).replaceWith(fresh);
      scene = createCoramScene(fresh, { world: w, seed: w.seed, set: s.set, cast: castOf(), quality: stageQuality(settings, 1), place: landscapeOf(w), season: Math.floor(w.day % 360 / 90), office: yourOffices(w).length > 0, reduced: settings.reducedMotion });
      layer.onSize(scene.size); layer.onSlow(scene.ease); raise(); scene.update(.01);
    } catch (err) { console.warn(cannotStage, err); paint(); }
    veil(false);
  }
  /** Leaves room for the words below the picture. */
  const raise = () => scene?.lift(matchMedia(PHONE).matches ? .23 : innerHeight < 560 ? .1 : .13);
  const shoot = (name, cut) => scene?.shoot(name, cut), act = name => scene?.act(name), later = (ms, fn) => { clearTimeout(wait); wait = setTimeout(() => { if (open) fn(); }, still() ? 0 : ms); };

  /** The bar above a visit. Nobody walks out of his own trial. */
  const crown = kind => { const w = world(), rest = waiting(w).filter(x => x.id !== s.id).length; return `<header class="coram-top"><p><b>${e(s.place)}</b><span>${e(dateLabel(w.day, w.startYearBCE))}</span></p><div class="stocks">${stockHTML(w)}</div>${rest ? `<p class="coram-rest">${ico('petition', 18)}${tally(rest, 'others')} waiting</p>`.replace('1 others', 'One other') : ''}${kind === 'trial' ? '' : `<button type="button" class="coram-out" data-later aria-label="Not now">${ico('close', 22)}</button>`}</header>`; };
  const plate = () => `<button type="button" class="coram-who" data-about="person:${e(s.speaker.id)}">${faceHTML(s.speaker.id, s.plate.name)}<div><b>${e(s.plate.name)}</b><small>${e([s.plate.role, s.teller ? 'who brings you word of it' : s.plate.feeling].filter(Boolean).join(' · '))}</small></div></button>`;
  function page(html, kind) { stage = kind; ui.innerHTML = `${crown(kind)}<div class="coram-page ${kind}">${html}</div>`; paintFaces(ui, world()); fillTerms(ui, world, line => queueMicrotask(() => linkWords(line, world()))); }

  function tell() {
    const b = s.beats[beat], last = beat === s.beats.length - 1, w = world();
    act(b.seen ? 'fold' : b.voice ? s.grave ? 'press' : 'speak' : ['speak', 'plead', 'count'][(beat + s.beats.length) % 3]); shoot(b.voice || b.seen ? 'close' : beat % 2 ? 'look' : 'speaker');
    page(`${plate()}<div class="coram-words">${beat ? '' : `<h2>${e(s.title)}</h2>`}<p class="coram-beat ${b.voice ? 'voice' : ''} ${b.seen ? 'seen' : ''}" aria-live="polite">${b.seen ? `<i>${ico('eye', 20)}You notice</i> ` : ''}${spoken(w, b.text)}</p></div>${last ? choices(w) : `<button class="coram-on" data-on>Go on <kbd>Space</kbd></button>`}`, 'tell');
    if (last) later(0, () => { stage = 'choose'; }); (ui.querySelector('[data-on]') ?? layer.root).focus({ preventScroll: true });
  }
  const orderFor = option => ({ type: 'polity.case', case: s.id, way: s.mine ? 'decide' : 'write', option, person: '' });
  function choices(w) {
    const go = s.look && { type: 'polity.case', case: s.id, way: 'go', option: '', person: '' }, may = go && validateCommand(w, go), row = (o, i) => {
      const r = validateCommand(w, orderFor(o.id)), shut = o.closed || !r.ok, why = o.here && !c.seen ? 'Only for somebody who has gone to see' : o.closed ? o.hint : r.message;
      return `<div class="coram-option${shut ? ' shut' : ''}"><button class="coram-answer" data-answer="${e(o.id)}" data-command="${e(JSON.stringify(orderFor(o.id)))}" ${shut ? 'aria-disabled="true"' : ''}><kbd>${i + 1}</kbd><span><b>${s.mine ? '' : 'Speak for it: '}${e(o.label)}</b>${o.here && !shut ? ' <i class="only-here">because you went to see</i>' : ''}${shut ? `<small class="shut">${e(why ?? 'Not now')}</small>` : o.hint ? `<small>${e(o.hint)}</small>` : ''}</span></button><small class="pl-terms"></small></div>`; };
    return `<div class="coram-answers" role="group" aria-label="Your answer">${s.options.map(row).join('')}${go ? `<div class="coram-option look${may.ok ? '' : ' shut'}"><button class="coram-answer" data-look data-command="${e(JSON.stringify(go))}" ${may.ok ? '' : 'aria-disabled="true"'}><kbd>${s.options.length + 1}</kbd><span><b>${e(s.look.label)}</b><small ${may.ok ? '' : 'class="shut"'}>${may.ok ? 'You may see what nobody tells you.' : e(may.message ?? '')}</small></span></button><small class="pl-terms"></small></div>` : ''}
      <footer><button class="coram-later" data-later>${s.mine ? 'Not now' : 'Leave it to them'}</button><span>${s.decides ? `<span>${e(s.decides)}</span> ` : ''}${s.mine ? 'If you do nothing' : 'If you say nothing'}: ${e(s.fallback)} <b>${upperFirst(inTime(w, s.due))}.</b></span></footer></div>`;
  }
  const upperFirst = t => t.replace(/^./, x => x.toUpperCase());

  /** A charge is not answered with a word: one stands before the judges and pleads. */
  function defend(id) {
    trial = plead({ world, c, patron: id === 'patron', issue, stage: { page: html => page(html, 'trial'), shoot, act, cue: name => sound.cue?.(name), still }, done(end) { trial = null; const a = world().constitution.answers.at(-1); if (end.refused || !end.result?.ok) { tell(); shake(id, end.refused ?? end.result?.message); return; } heardToday.count++; scene?.mood(end.free ? 'sour' : 'glad'); shoot('close'); close(a?.did ?? '', a?.said ?? '', 'The verdict', a, end.free ? 'calm' : 'bitter'); } });
  }
  function decide(id) {
    if (c.kind === 'charge' && ['plead', 'patron'].includes(id)) { const r = validateCommand(world(), orderFor(id)); if (r.ok) defend(id); else shake(id, r.message); return; }
    const before = tie(personOf(world(), s.speaker.id) ?? { ties: {} }, HOUSE), mark = world().constitution.nextAnswer, was = snapshot(world()), r = issue(orderFor(id)); if (!r.ok) { shake(id, r.message); return; }
    // What is heard next is heard elsewhere: he goes ahead.
    if (sceneAfter(world(), orderFor(id))) { leave('scene'); return; }
    const w = world(), man = personOf(w, s.speaker.id), moved = man && !s.teller ? tie(man, HOUSE) - before : 0, list = w.constitution.answers.filter(a => a.id >= mark), a = list.find(x => x.mine) ?? list.at(-1) ?? null, option = s.options.find(o => o.id === id);
    heardToday.count++; if (r.day > w.day || !a) { close('It is set down', w.events[0]?.text ?? '', option.label); return; }
    const mood = s.teller ? moodOf(0) : moodOf(moved); scene?.mood(mood); shoot('close'); sound.cue?.(moved > 2 ? 'order' : 'open'); if (OPEN_AIR.has(s.set) || s.set === 'curia') noise.crowd(.5, .1);
    close(a.did || option.label, a.said, '', a, mood, changedHTML(w, since(w, was)));
  }
  /** What came of it, and who is next. */
  function close(did, said, kicker = '', a = null, mood = 'calm', changed = '') {
    const w = world(), next = waiting(w).find(x => x.id !== s.id) ?? null, again = caseOf(w, s.id), then = next && sceneOf(w, next), who = a?.name && a.who !== s.speaker.id ? a.name : '';
    page(`${plate()}<div class="coram-words after ${mood}"><p class="stage-kicker">${e(kicker || 'Your answer')}</p><h2>${e(did)}</h2>${said ? `<p class="coram-beat">${who ? `<i>${e(who)}</i> ` : ''}${spoken(w, translate(said))}</p>` : ''}${a?.vote && kicker !== 'The verdict' && a.vote.for + a.vote.against ? `<p class="coram-vote"><b>${a.vote.for}</b> for · <b>${a.vote.against}</b> against</p>` : ''}${a?.heard ? `<p class="coram-heard">${e(a.heard)}</p>` : ''}${a?.price ? `<p class="coram-price">${e(a.price)}</p>` : ''}${changed ? `<p class="coram-changed">${changed}</p>` : ''}${again && again.step !== s.step ? '<p class="coram-heard">It is not over. You will hear more of it.</p>' : ''}</div>
      <div class="coram-next">${then ? `<button class="cta" data-next="${e(next.id)}">${ico('petition', 22)} Next: ${e(then.plate.name)}</button>` : ''}<button class="${then ? '' : 'cta'}" data-end>${ico('city', 22)} ${then ? 'Enough for now' : 'Back to the town'}</button>${basis(s.source, s.sure)}</div>`, 'after');
    ui.querySelector('.cta')?.focus({ preventScroll: true });
  }
  const shake = (id, text) => { const b = ui.querySelector(`[data-answer="${CSS.escape(id)}"]`); if (!b) return; let small = b.querySelector('small'); if (!small) { small = document.createElement('small'); b.querySelector('span').append(small); } small.className = 'shut'; small.textContent = text ?? 'Not now'; b.setAttribute('aria-disabled', 'true'); };
  async function look() {
    const r = issue({ type: 'polity.case', case: s.id, way: 'go', option: '', person: '' }); if (!r.ok) return; const w = world(); c = caseOf(w, s.id);
    if (!c?.seen) { heardToday.count++; close('You will go there yourself', w.events[0]?.text ?? '', 'Set down for another day'); return; }
    const was = s.set, fresh = sceneOf(w, c, translate); if (!fresh) { leave(); return; } const from = fresh.beats.findIndex(b => b.seen); s = fresh; beat = from < 0 ? s.beats.length - 1 : from;
    if (s.set !== was) { ui.innerHTML = ''; await build(); if (!open) return; shoot('room', true); later(1500, tell); } else tell();
  }
  async function call(id) {
    const w = world(); c = caseOf(w, id); const was = s, fresh = c && sceneOf(w, c, translate); if (!fresh) { leave(); return; } s = fresh; beat = 0; ui.innerHTML = '';
    if (scene && s.set === was.set) scene.next(castOf(), () => {}); else await build(); if (!open) return; enter(scene && s.set === was.set ? 2400 : 1500);
  }
  /** What each answer would do is worked out while he comes in, one after the other, so that it is known when it is wanted. */
  function weigh() { const w = world(), of = s, list = s.options.map(o => orderFor(o.id)), one = () => { const c = list.shift(); if (!open || of !== s || !c) return; outcome(w, c); setTimeout(one, 30); }; setTimeout(one, 60); }
  function enter(ms) { weigh(); stage = 'enter'; ui.innerHTML = `${crown()}<div class="coram-title"><p>${e(s.place)}</p></div>`; shoot('room'); later(ms, tell); }
  function leave(reason = 'done') { if (!open) return; open = false; building++; clearTimeout(wait); trial?.stop(); noise.close(); scene?.close(); layer.close(); live = null; delete window.__AGER_CORAM__; onDone?.({ reason, heard: heardToday.count }); }
  /** One press shows the rest of a sentence, the next goes on. */
  function on() {
    if (stage === 'enter') { later(0, tell); return; } const p = ui.querySelector('.coram-beat:not(.whole)'); if (p && !still() && p.getAnimations({ subtree: true }).some(a => a.playState === 'running')) { p.classList.add('whole'); return; }
    if (stage === 'tell' && beat < s.beats.length - 1) { beat++; tell(); }
  }
  layer.listen(ui, 'click', ev => {
    const b = ev.target.closest('button'); if (!b) { if (!ev.target.closest('summary,details,a')) on(); return; } if (b.getAttribute('aria-disabled') === 'true' || trial?.click(b)) return;
    if ('on' in b.dataset) on(); else if ('answer' in b.dataset) decide(b.dataset.answer); else if ('look' in b.dataset) look(); else if ('later' in b.dataset) leave('later'); else if ('next' in b.dataset) call(b.dataset.next); else if ('end' in b.dataset) leave();
  });
  layer.listen(layer.root, 'click', ev => { if (ev.target.matches('canvas,.stage-shade')) on(); });
  layer.listen(window, 'keydown', ev => { if (ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey || !/^[1-9]$/.test(ev.key)) return; ui.querySelectorAll('.coram-answer')[+ev.key - 1]?.click(); }, true);
  layer.onKey('space', on); layer.onKey('enter', on); layer.onKey('escape', () => { if (!trial) leave('later'); }); layer.listen(window, 'resize', raise);
  window.__AGER_CORAM__ = { get scene() { return scene; }, get stage() { return stage; }, get about() { return s; }, on, decide, leave };
  layer.root.classList.add('veiled'); layer.run(dt => { if (scene) { scene.update(dt); scene.draw(); } });
  await build(); if (!open) return true; if (OPEN_AIR.has(s.set) || s.set === 'curia') noise.open().then?.(() => noise.crowd(.16, 0)); enter(1700); return true;
}
