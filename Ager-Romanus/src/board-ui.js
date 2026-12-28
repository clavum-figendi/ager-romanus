// At the board: the keeper of a game. It knows whose turn it is and which stone is which, shows what may be done, asks the other side
// for its move and says what happened. The rules are in boards/*.js, the table and the stones in stage/board-scene.js.
import { BOARD_GAMES, LEVELS } from './boards/lore.js';
import { RULES, reply } from './boards/opponents.js';
import { BOARD_CLOSE, BOARD_OPEN, HOST, boardIssue, rivalOf, strengthOf } from './board-games.js';
import { OUT, letter } from './boards/scripta.js';
import { openLayer, stageQuality, cannotStage } from './stage/layer.js';
import { StageSound } from './stage/stage-sound.js';
import { landscapeOf, anyField } from './stage/landscape.js';
import { faceHTML, paintFaces, paintStranger } from './face-picture.js';
import { guise, guiseOf } from './guise.js';
import { personOf } from './polity/state.js';
import { inBackground } from './background-client.js';
import { validateCommand } from './sim.js';
import { tally } from './number-words.js';
import { ico } from './icons.js';
import { escapeHTML as e } from './view.js';
import { stagePlan } from './stage-plan.js';
import { POSTERS } from './stage-plates.js';
import { PHONE } from './mobile-hud.js';

const MARKED = { attested: 'Attested', inferred: 'Inferred', invented: 'Invented' };
/** The rules, each with what it rests on. */
export const rulesHTML = game => { const g = BOARD_GAMES[game]; return `<ol class="board-rules">${g.how.map(r => `<li><p>${e(r.text)}</p><small><b class="${r.mark}">${MARKED[r.mark]}</b> ${e(r.from)}</small></li>`).join('')}</ol><details class="stage-source"><summary>What this rests on</summary><p>${e(g.source)}</p></details>`; };
const die = (n, spent) => { const at = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[n]; return `<svg viewBox="0 0 40 40" class="${spent ? 'spent' : ''}" role="img" aria-label="${n}${spent ? ', played' : ''}"><rect x="1.5" y="1.5" width="37" height="37" rx="6"/>${at.map(([x, y]) => `<g transform="translate(${20 + x * 9.5} ${20 + y * 9.5})"><circle r="4.1"/><circle r="1.5" class="dot"/></g>`).join('')}</svg>`; };
const pause = ms => new Promise(done => setTimeout(done, ms));
/** What the other side says. Never more than a few words, and not every time. */
const TALK = Object.freeze({
  greet: ['Sit down. You take the light ones.', 'I have been waiting for somebody to play with.', 'The light ones are yours. You begin.'], tie: ['That one stays where it is.', 'Held.', 'You did not see that.'], tied: ['Ah.', 'I was afraid of that.', 'Well seen.'], take: ['I shall have that.', 'One less.'], taken: ['Take him, then.', 'He was in the way in any case.'],
  hit: ['Back to the beginning with you.', 'You left it alone.'], struck: ['He had come so far.', 'The dice are yours today.'], double: ['Twice the same! Four times, then.'], won: ['Another time you will have me.', 'That was close, for a while.'], lost: ['You have done this before.', 'I shall want my revenge.'], drawn: ['Then nobody pays for the wine.']
});

// ── Each game as the table needs it ──
/** A stone knows its side and where it lies: a place, or [side, i] at the edge. The keepers below move them as the rules say. */
const heap = count => Array.from({ length: count * 2 }, (_, id) => { const side = id < count ? 0 : 1; return { id, side, at: [side, id % count], level: 0, tied: false }; });
const atEdge = p => Array.isArray(p.at), copy = list => list.map(p => ({ ...p }));
/** For each game: what may be touched, how a move is carried out on the stones, and what is said to the player. */
const KEEPERS = {
  latrunculi: rules => ({
    taps: s => { const list = rules.moves(s), put = rules.placing(s), from = new Map(), take = []; for (const m of list) { const [a, b] = rules.unpack(m); if (put) from.set(-1, [...from.get(-1) ?? [], [b, m]]); else if (a === b) take.push([a, m]); else from.set(a, [...from.get(a) ?? [], [b, m]]); } return { from, take }; },
    do(s, stones, m) {
      const [from, to] = rules.unpack(m), side = s.turn, put = rules.placing(s), way = rules.path(s, m), r = rules.play(s, m), via = {}; let moved;
      if (put) { moved = stones.findLast(p => p.side === side && atEdge(p)); moved.at = to; } else if (r.taken >= 0) { moved = stones.find(p => p.at === to); moved.at = [side, stones.filter(p => p.side !== side && atEdge(p)).length]; moved.tied = false; } else { moved = stones.find(p => p.at === from); moved.at = to; via[moved.id] = way.slice(1, -1); }
      for (const p of stones) if (!atEdge(p)) p.tied = Math.abs(r.state.cells[p.at]) === 2; return { ...r, via, moved, last: put || r.taken >= 0 ? [to] : [from, to], news: r.taken >= 0 ? 'take' : r.tied.length ? 'tie' : '' };
    },
    counts: (s, side) => rules.placing({ ...s, turn: side }) ? `${s.hand[side]} to put down` : `${rules.count(s.cells, side)} on the board`,
    ask(s, stones) {
      if (rules.placing(s)) return ['Put down a stone.', `Any free square will do. ${tally(s.hand[0], 'stones')} left.`]; const held = stones.some(p => p.side === 1 && p.tied), mine = stones.filter(p => p.side === 0 && p.tied).length;
      return ['Your move.', held ? 'One of theirs is tied. Take it up now, or move another stone.' : mine ? `${mine === 1 ? 'One of yours is tied.' : `${mine} of yours are tied.`} Tie one of the captors, and it is free.` : 'One step along a row or a column, or a leap over a stone.'];
    },
    astray: () => 'It cannot stop there: between two enemies, or too far.', stuck: 'It is shut in on every side.',
    why: { alone: ['One stone is left to you.', 'One stone is left to them, and one alone can hold nobody.'], shut: ['You cannot move any more.', 'They cannot move any more.'], counted: ['The stones were counted, and theirs are more.', 'The stones were counted, and yours are more.'], even: 'The stones were counted. There are as many of one as of the other.' }
  }),
  scripta: rules => ({
    taps: s => { const from = new Map(); for (const [a, d, b] of rules.moves(s)) { const key = a - 1; from.set(key, [...from.get(key) ?? [], [b === OUT ? 'out' : b - 1, [a, d, b], d]]); } return { from, take: [] }; },
    do(s, stones, m) {
      const [from, , to] = m, side = s.turn, r = rules.play(s, m), at = p => q => q.at === p - 1, edge = who => stones.filter(p => p.side === who && atEdge(p) && !p.out).length;
      const moved = from ? stones.filter(p => p.side === side && at(from)(p)).sort((a, b) => b.level - a.level)[0] : stones.filter(p => p.side === side && atEdge(p) && !p.out).sort((a, b) => b.at[1] - a.at[1])[0];
      if (r.hit) { const p = stones.find(at(r.hit)); p.at = [1 - side, edge(1 - side)]; p.level = 0; }
      if (to === OUT) { moved.at = [side, 14 - s.out[side]]; moved.out = true; moved.level = 0; } else { moved.at = to - 1; moved.level = Math.abs(r.state.at[to]) - 1; }
      return { ...r, via: {}, moved, last: to === OUT ? [] : [to - 1], news: r.hit ? 'hit' : '' };
    },
    counts: (s, side) => { const off = s.hand[side] + s.struck[side]; return s.out[side] ? `${s.out[side]} of ${s.stones} home` : off ? `${off} to bring in` : `${rules.pips(s, side)} points to go`; },
    ask(s) { const off = s.hand[0] + s.struck[0], list = rules.moves(s), enter = list.some(m => !m[0]); return [enter && list.every(m => !m[0]) ? 'Bring a stone in.' : 'Move a stone.', enter ? s.struck[0] ? 'A stone that was struck comes in before anything else moves.' : 'The number of the die is its place in the middle row.' : off ? 'None may leave the middle row until all of yours are in.' : 'Touch a stone to see where the dice would take it.']; },
    astray: () => 'The dice do not lead there.', stuck: 'The dice take this one nowhere.',
    why: { home: ['Their last stone is home.', 'Your last stone is home.'] }
  }),
  lapilli: rules => ({
    taps: s => { const from = new Map(); for (const m of rules.moves(s)) from.set(m[0], [...from.get(m[0]) ?? [], [m[1], m]]); return { from, take: [] }; },
    do(s, stones, m) { const [from, to] = m, moved = from < 0 ? stones.find(p => p.side === s.turn && atEdge(p)) : stones.find(p => p.at === from); moved.at = to; return { ...rules.play(s, m), via: {}, moved, last: from < 0 ? [to] : [from, to], news: '' }; },
    counts: () => '', ask: s => rules.placing(s) ? ['Put down a stone.', s.own[0] | s.own[1] ? 'On any free point.' : 'The first may not go to the middle.'] : ['Push a stone.', 'Along a line, to the next free point.'],
    astray: s => s.own[0] | s.own[1] ? 'No line leads there.' : 'The first may not go to the middle.', stuck: 'It is shut in on every side.',
    why: { line: ['Theirs stand in a line.', 'Yours stand in a line.'], shut: ['You cannot move any more.', 'They cannot move any more.'], even: 'You have been going round in a circle.' }
  })
};

/**
 * One game, from the first stone to the last word. `rival` is { id, name, sex } of a person in the world `w`, or a stranger with `age` and `high` besides;
 * `again` lets the player take moves back and play once more. Resolves with 'won', 'lost', 'drawn' or 'left'.
 */
export async function playBoard({ game, level = 'normal', stones: number, rival, w = null, place, again = false, settings = {}, sound, seed = 240 }) {
  const lore = BOARD_GAMES[game], rules = RULES[game], keep = KEEPERS[game](rules), reduced = !!settings.reducedMotion, layer = openLayer('tabula', lore.name), { ui, canvas, root } = layer, count = number ?? lore.stones[0][0], goal = game === 'lapilli' ? 2 : 1, she = rival.sex === 'f' ? 'She' : 'He', known = w?.people && personOf(w, rival.id), looks = known ? guiseOf(w, known) : guise(rival), faces = w?.options.seed ?? 0, { createBoardScene } = await import('./stage/board-scene.js');
  let scene;
  try {
    ui.innerHTML = `<p class="stage-wait">${e(lore.name)}<small>The board is brought out</small></p>`; await new Promise(done => requestAnimationFrame(() => setTimeout(done, 30)));
    scene = createBoardScene(canvas, { game, stones: count, quality: stageQuality(settings), place, seed, rival: { guise: looks, seed: faces, world: w }, reduced });
  } catch (err) { console.warn(cannotStage, err); layer.close(); return 'unseen'; }
  const noise = new StageSound(sound, 'tavern'); noise.open(); scene.onStrike = (what, strength) => { if (what === 'stone') noise.knock(.1 + .1 * strength, game === 'lapilli' ? 1700 : 2300, .045); else if (what === 'die') noise.knock(.05 + .1 * strength, 3100, .035); else noise.knock(.09, 1500, .05); };
  ui.innerHTML = `<div class="board-side rival">${faceHTML(rival.id, rival.name)}<div><b>${e(rival.name)}</b><small data-count="1"></small></div><p class="board-talk" role="status"></p></div>
   <div class="race-tools">${again && game !== 'scripta' ? '<button data-do="undo" disabled title="Nothing to take back yet">Take back</button>' : ''}${game === 'scripta' ? '<button data-do="way" aria-pressed="false">The way</button>' : ''}<button data-do="rules">Rules</button><button data-do="view" aria-pressed="false">Look up</button><button data-do="pause">Leave</button></div>
   <div class="board-foot"><div class="board-dice" aria-live="polite"></div><div class="board-line"><p class="board-ask" role="status" aria-live="polite"></p><small class="board-hint"></small></div><div class="board-do"></div><div class="board-side mine"><b>You</b><small data-count="0"></small></div></div>
   <div class="stage-card board-card" hidden></div>`;
  if (known) paintFaces(ui, w); else paintStranger(ui.querySelector('.face'), looks, faces, w);
  const $ = s => ui.querySelector(s), card = $('.board-card'), say = (text, hint = '') => { $('.board-ask').textContent = text; $('.board-hint').textContent = hint; }, buttons = html => { $('.board-do').innerHTML = html; };
  let state, stones, past = [], last = [], chosen = null, hover = -1, cursor = null, busy = true, over = false, round = 0, finish, talked = 0, throwNow = null, rest = false, turns = 0, way = false; const score = [0, 0], ended = new Promise(done => { finish = done; });
  const talk = (kind, always = false) => { const list = TALK[kind]; if (!always && Math.random() < .45 || performance.now() - talked < 2500 && !always) return; talked = performance.now(); const box = $('.board-talk'); box.textContent = `“${list[Math.floor(Math.random() * list.length)]}”`; box.classList.remove('on'); void box.offsetWidth; box.classList.add('on'); };
  const tell = () => { for (const side of [0, 1]) $(`[data-count="${side}"]`).textContent = [goal > 1 ? `${tally(score[side], 'rounds')} won` : '', keep.counts(state, side)].filter(Boolean).join(' · '); };
  /** The dice beside the words, those played already faded. */
  let thrown = []; const dots = () => { const left = [...state.dice ?? []]; $('.board-dice').innerHTML = thrown.map(n => { const i = left.indexOf(n); if (i >= 0) left.splice(i, 1); return die(n, i < 0); }).join(''); };

  // ── What is shown as possible ──
  const taps = () => busy || over ? { from: new Map(), take: [] } : keep.taps(state), sourceless = t => t.from.get(-1);
  /** The place a stone is picked up from: a cell, or the edge of the board. */
  const levelAt = q => Math.max(-1, ...stones.filter(p => p.at === q).map(p => p.level)), topAt = q => stones.filter(p => p.at === q).sort((a, b) => b.level - a.level)[0], ready = () => stones.filter(p => p.side === 0 && atEdge(p) && !p.out).sort((a, b) => b.at[1] - a.at[1])[0];
  /** A mark on a place, or round the uppermost stone that lies there; `over` it when something is to be put on top. */
  const on = (q, over = 0) => ({ at: q, level: Array.isArray(q) ? 0 : Math.max(0, levelAt(q) + over) });
  function light() {
    const t = taps(), edge = sourceless(t), from = chosen ?? (edge ? -1 : null), goals = from === null ? [] : t.from.get(from) ?? [], kinds = { last: last.map(q => on(q)) };
    if (!busy && !over) {
      if (chosen === null) kinds.pick = [...t.from.keys()].filter(q => q >= 0).map(q => on(q)); else if (chosen >= 0) kinds.held = [on(chosen)]; const next = edge && from === -1 ? ready() : null; if (next) kinds.held = [on(next.at)]; kinds.take = t.take.map(([q]) => on(q));
      // An empty board needs no light on every square of it.
      kinds.goal = goals.filter(([q]) => q !== 'out' && (goals.length < 24 || q === hover)).map(([q, , die]) => ({ ...on(q, 1), die }));
    }
    if (cursor !== null) kinds.here = [on(cursor)]; scene.mark(kinds);
    const home = goals.find(([q]) => q === 'out'), hold = $('.board-do [data-do="home"]'); if (home && !hold) buttons('<button class="cta" data-do="home">Bear it off</button>'); else if (!home && hold) buttons('');
  }
  const choose = q => { if (chosen !== null && chosen >= 0) scene.drop(topAt(chosen)?.id); chosen = q; if (q !== null && q >= 0) scene.hold(topAt(q).id); light(); };
  /** A place was touched, by finger, mouse or key. */
  function touch(q) {
    if (busy || over) return; const t = taps(), taken = t.take.find(([p]) => p === q); if (taken) { choose(null); return void move(taken[1]); }
    const from = chosen ?? (sourceless(t) ? -1 : null), goal_ = from === null ? null : t.from.get(from)?.find(([p]) => p === q); if (goal_) { if (chosen !== null && chosen >= 0) scene.release(topAt(chosen).id); chosen = null; return void move(goal_[1]); }
    // Touching a chosen stone again plays its only move, or puts it down.
    if (q === chosen) { const only = t.from.get(q); if (only?.length === 1) { scene.release(topAt(q).id); chosen = null; return void move(only[0][1]); } return choose(null); }
    if (t.from.has(q)) return choose(q); const was = chosen; choose(null); refuse(q, was);
  }
  /** Why nothing happens: said once, in a line. */
  function refuse(q, was) {
    if (q < 0) return; const p = topAt(q), [ask] = keep.ask(state, stones);
    say(ask, p?.side === 1 ? p.tied ? 'It is held, but not by two free stones of yours.' : 'That one is theirs.' : p?.tied ? 'It is tied and cannot move.' : p ? keep.stuck : was === null && !sourceless(taps()) ? 'Choose a stone first.' : keep.astray(state));
  }

  // ── Turns ──
  async function carry(m) { const side = state.turn; past.push({ state, stones: copy(stones), last }); const r = keep.do(state, stones, m); state = r.state; last = r.last; if (side) scene.act('reach'); await scene.show(stones, { via: r.via, pace: side ? 1 : 1.35 }); scene.act('ponder'); tell(); if (state.dice) dots(); if (r.news) { if (r.news === 'hit') noise.nodes && noise.thud(.3, 300, .1); talk(side ? r.news : { tie: 'tied', take: 'taken', hit: 'struck' }[r.news]); } return r; }
  async function move(m) {
    busy = true; light(); buttons(''); const undo = $('[data-do="undo"]'); await carry(m); if (left()) return; if (undo) { undo.disabled = false; undo.title = ''; }
    if (await done()) return; if (state.dice?.length) return ask(); await theirs();
  }
  const left = () => over && round < 0;
  /** Asks the player for a move, or passes over him when the dice allow none. */
  async function ask() {
    if (!state.dice || state.dice.length && rules.moves(state).length) { busy = false; chosen = null; say(...keep.ask(state, stones)); buttons(game === 'latrunculi' && rules.placing(state) ? '<button data-do="rest">Set out the rest</button>' : ''); light(); return; }
    if (state.dice.length) { say('Nothing can move.', 'Every place that the dice lead to is held, or not open to you yet.'); await scene.wait(1.5); }
    if (!left()) await theirs();
  }
  async function cast(side) {
    const roll = [0, 1].map(() => 1 + Math.floor(Math.random() * 6)); thrown = []; dots(); if (side === 0) scene.act('ponder'); await scene.throw(roll, side); if (left()) return; state = rules.cast(state, ...roll); thrown = [...state.dice]; dots(); if (roll[0] === roll[1]) talk('double');
  }
  /** With dice a turn is as long as the throw, and has to be handed over. */
  const handTo = side => { if (state.dice && state.turn !== side) state = rules.pass(state); };
  /** The player's turn begins; with dice, he throws first. */
  async function mine() {
    if (!state.dice) return ask(); handTo(0); turns++; scene.way(turns < 3 || way); thrown = []; dots(); last = []; light(); say('Your throw.', ''); buttons('<button class="cta" data-do="throw">Throw the dice</button>'); $('[data-do="throw"]').focus({ preventScroll: true });
    await new Promise(go => { throwNow = go; }); throwNow = null; buttons(''); say('…'); await cast(0); if (!left()) await ask();
  }
  async function theirs() {
    busy = true; light(); buttons(''); say(`${rival.name.split(' ').slice(0, 2).join(' ')} is ${state.dice ? 'throwing' : 'thinking'}.`); if (state.dice) { handTo(1); await scene.wait(.3); await cast(1); if (left()) return; }
    do {
      const began = performance.now(), how = { game, state, level }, m = state.dice && !rules.moves(state).length ? null : await inBackground('board', how).catch(() => reply(how)); if (left()) return;
      if (!m && m !== 0) { say(`${she} cannot move.`); await scene.wait(1.1); break; } const thought = performance.now() - began, least = reduced ? 250 : rest ? 60 : state.dice ? 420 : 650; if (thought < least) await pause(least - thought); if (left()) return;
      await carry(m); if (left() || await done()) return;
    } while (state.dice?.length);
    if (!left()) await mine();
  }
  /** Puts down the rest of the stones on both sides, as the opponent would for himself. */
  async function setOut() { busy = true; choose(null); buttons(''); say('The stones are set out.'); rest = true; while (rules.placing(state) && !left()) await carry(reply({ game, state, level: 'easy' })); rest = false; past = []; if (!left()) await (state.turn ? theirs() : ask()); }
  async function done() {
    const o = rules.outcome(state); if (!o) return false; busy = true; over = true; light(); if (o.row) scene.mark({ held: o.row.map(q => on(q)) }); const { winner } = o; if (winner >= 0) score[winner]++; tell(); talk(winner < 0 ? 'drawn' : winner ? 'won' : 'lost', true); scene.act(winner === 1 ? 'rejoice' : 'ponder'); if (winner === 0) sound?.cue?.('feast');
    const why = winner < 0 ? keep.why.even : keep.why[o.why][winner === 0 ? 1 : 0], final = winner >= 0 && score[winner] >= goal || winner < 0 && goal === 1 || round >= 3; say(why); await pause(reduced ? 300 : 900); if (left()) return true; scene.lookAt('rival'); await pause(reduced ? 200 : 1100); if (left()) return true; card.classList.add('low');
    const end = score[0] > score[1] ? 'won' : score[1] > score[0] ? 'lost' : 'drawn'; card.hidden = false;
    card.innerHTML = `<p class="stage-kicker">${e(lore.latin)}</p><h2>${final ? { won: 'You have won', lost: `${e(rival.name)} has won`, drawn: 'Nobody has won' }[end] : winner < 0 ? 'Nobody’s round' : winner ? 'Their round' : 'Your round'}</h2><p>${e(why)}${goal > 1 ? ` It stands ${score[0]} to ${score[1]}.` : ''}</p>
      <div class="stage-choices">${final ? `<button class="cta" data-do="end" data-end="${end}">${ico('laurel', 22)} Get up from the table</button>${again ? '<button data-do="again">Play again</button>' : ''}` : '<button class="cta" data-do="next">Next round</button>'}</div>`; card.querySelector('.cta').focus(); return true;
  }
  /** Lays the board for a round. The sides begin in turn. */
  async function begin(first) {
    state = rules.begin({ stones: count, first }); stones = heap(count); past = []; last = []; thrown = []; chosen = null; over = false; busy = true; card.hidden = true; card.classList.remove('low'); scene.set(stones); scene.lookAt('board'); tell(); if (state.dice) dots(); light(); const undo = $('[data-do="undo"]'); if (undo) undo.disabled = true;
    await (first ? theirs() : mine());
  }

  // ── Hands and keys ──
  const help = on_ => { if (over && on_) return; card.hidden = !on_; if (on_) { card.innerHTML = `<p class="stage-kicker">${e(lore.latin)}</p><h2>${on_ === 'rules' ? e(lore.name) : 'The stones stay where they are'}</h2>${on_ === 'rules' ? rulesHTML(game) : keysHTML(game)}<div class="stage-choices"><button class="cta" data-do="on">Play on</button>${on_ === 'rules' ? '' : '<button data-do="leave">Get up and go</button>'}</div>`; card.scrollTop = 0; card.querySelector('.cta').focus({ preventScroll: true }); } else root.focus({ preventScroll: true }); };
  const go = { on: () => help(false), pause: () => help('pause'), rules: () => help('rules'), throw: () => throwNow?.(), rest: setOut, leave: () => { over = true; round = -1; throwNow?.(); finish('left'); }, end: b => finish(b.dataset.end), next: () => { round++; begin(round % 2); }, again: () => { score.fill(0); round = 0; begin(0); },
    home: () => { const m = taps().from.get(chosen)?.findLast(([q]) => q === 'out'); if (m) { scene.release(topAt(chosen).id); chosen = null; move(m[1]); } }, view: b => { const up = scene.view === 'board'; scene.lookAt(up ? 'rival' : 'board'); b.textContent = up ? 'Look down' : 'Look up'; b.setAttribute('aria-pressed', up); },
    way: b => { way = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', way); scene.way(way); },
    undo: b => { if (busy || over) return; let to; do to = past.pop(); while (to && to.state.turn); if (!to) return; choose(null); ({ state, last } = to); stones = copy(to.stones); b.disabled = !past.some(p => !p.state.turn); busy = true; scene.show(stones).then(() => { tell(); ask(); }); } };
  layer.listen(ui, 'click', ev => { const b = ev.target.closest('[data-do]'); if (b) go[b.dataset.do]?.(b); });
  let grip = null; const spotUnder = ev => { const q = scene.pick(ev.clientX, ev.clientY); return q < 0 && sourceless(taps()) && scene.atEdge(ev.clientX, ev.clientY, 0) ? -1 : q < 0 ? null : q; };
  layer.listen(canvas, 'pointerdown', ev => { if (ev.button) return; if (scene.view !== 'board') return void $('[data-do="view"]').click(); cursor = null; const q = spotUnder(ev); grip = { q, x: ev.clientX, y: ev.clientY, moved: false, was: chosen }; if (q !== null && q >= 0 && q !== chosen && taps().from.has(q) && !(chosen !== null && taps().from.get(chosen)?.some(([p]) => p === q))) { choose(q); grip.fresh = true; } canvas.setPointerCapture?.(ev.pointerId); });
  layer.listen(canvas, 'pointermove', ev => {
    if (grip) { if (!grip.moved && Math.hypot(ev.clientX - grip.x, ev.clientY - grip.y) > 9) grip.moved = true; if (grip.moved && !busy && chosen !== null && chosen >= 0 && grip.q === chosen) scene.hold(topAt(chosen).id, [ev.clientX, ev.clientY]); }
    const q = scene.pick(ev.clientX, ev.clientY); if (q === hover) return; hover = q; const t = taps(), from = chosen ?? (sourceless(t) ? -1 : null); canvas.style.cursor = q >= 0 && (t.from.has(q) || t.take.some(([p]) => p === q) || from !== null && t.from.get(from)?.some(([p]) => p === q)) ? 'pointer' : ''; if (!busy && !over) light();
  });
  layer.listen(canvas, 'pointerup', ev => {
    const g = grip; grip = null; if (!g || busy || over) return; const q = spotUnder(ev);
    if (g.moved && chosen !== null && chosen >= 0 && g.q === chosen) { if (taps().from.get(chosen)?.some(([p]) => p === q)) touch(q); else { const c = chosen; scene.drop(topAt(c).id); chosen = null; choose(c); } return; }
    if (g.fresh) return; if (q === null) { if (chosen !== null) choose(null); return; } touch(q);
  });
  layer.listen(canvas, 'pointercancel', () => { grip = null; if (chosen !== null) choose(null); });
  /** Arrows walk from place to place as the board lies before the player. */
  const places = Array.from({ length: { latrunculi: 64, scripta: 36, lapilli: 9 }[game] }, (_, i) => i);
  const walk = (dx, dy) => { const seen = q => scene.where(q), at = cursor ?? places.reduce((a, b) => Math.hypot(seen(b)[0], seen(b)[1]) < Math.hypot(seen(a)[0], seen(a)[1]) ? b : a), [x, y] = seen(at); let best = at, near = 1e9; if (cursor !== null) for (const q of places) { const [u, v] = seen(q), along = (u - x) * dx + (v - y) * dy, off = Math.abs((u - x) * dy) + Math.abs((v - y) * dx); if (along > .004 && along + off * 2.5 < near) { near = along + off * 2.5; best = q; } } cursor = best; light(); const p = topAt(best); $('.board-hint').textContent = `${name(best)}: ${p ? `${p.side ? 'theirs' : 'yours'}${p.tied ? ', tied' : p.level ? `, ${p.level + 1}` : ''}` : 'free'}.`; };
  const name = q => game === 'latrunculi' ? `${'ABCDEFGH'[q % 8]}${8 - Math.floor(q / 8)}` : game === 'scripta' ? letter(q + 1) : ['Top left', 'Top', 'Top right', 'Left', 'Middle', 'Right', 'Bottom left', 'Bottom', 'Bottom right'][q];
  for (const [k, d] of [['left', [-1, 0]], ['right', [1, 0]], ['up', [0, -1]], ['down', [0, 1]]]) layer.onKey(k, () => card.hidden && walk(...d)); for (const k of ['enter', 'space']) layer.onKey(k, () => { if (!card.hidden) return; if (throwNow) throwNow(); else if (cursor !== null) touch(cursor); });
  layer.onKey('escape', () => { if (card.hidden) { if (chosen !== null) choose(null); else help('pause'); } else if (!over) help(false); }); layer.onKey('c', () => $('[data-do="view"]').click());
  const fit = () => { const box = root.getBoundingClientRect(), narrow = matchMedia(PHONE).matches, top = $(narrow ? '.race-tools' : '.rival').getBoundingClientRect(), foot = $('.board-foot').getBoundingClientRect(); scene.clear(narrow ? Math.min(.24, (top.bottom + 6) / box.height) : .05, Math.min(.36, (box.height - foot.top + 4) / box.height)); }; layer.onSize(fit); layer.onSlow(scene.ease);
  fit(); scene.start(); window.__AGER_BOARD__ = { scene, get state() { return state; }, get stones() { return stones; }, get busy() { return busy; }, get over() { return over; }, touch, finish, score };
  layer.run(dt => { scene.update(dt); scene.draw(); noise.crowd(.05); });
  scene.set(stones = heap(count)); state = rules.begin({ stones: count }); tell(); say(''); talk('greet', true); await Promise.race([scene.enter(), ended]); if (!left()) begin(0);
  const result = await ended; over = true; round = -1; delete window.__AGER_BOARD__; noise.close(); scene.close(); layer.close(); return result;
}
const keysHTML = game => `<dl class="stage-keys"><dt>Touch or click</dt><dd>${game === 'scripta' ? 'A stone that glows, then the place it should go to. Touch it twice if it has only one way.' : 'A stone that glows, then a place that glows. You may also drag it.'}</dd><dt><kbd>◀</kbd><kbd>▲</kbd><kbd>▼</kbd><kbd>▶</kbd></dt><dd>Go from place to place.</dd><dt><kbd>Enter</kbd></dt><dd>${game === 'scripta' ? 'Throw, choose, put down.' : 'Choose, put down.'}</dd><dt><kbd>C</kbd></dt><dd>Look up at whoever sits opposite.</dd></dl>`;

// ── From the title page ──
/** Three who will always play. */
const PARTNERS = Object.freeze({ easy: { id: 'pupil', name: 'Titus Orbius', sex: 'm', age: 22, who: 'A young neighbour, still learning' }, normal: { id: 'neighbour', name: 'Lucius Fadius', sex: 'm', age: 43, who: 'Plays every evening' }, hard: { id: 'master', name: 'Manius Hirrius', sex: 'm', age: 64, high: true, who: 'Remembers every game he has lost' } });
const chips = (name, list, chosen) => `<div class="colours">${list.map(([v, t, more = '']) => `<label class="chip"><input type="radio" name="${name}" value="${v}" ${v === chosen ? 'checked' : ''}><span>${e(t)}${more ? `<small>${e(more)}</small>` : ''}</span></label>`).join('')}</div>`;
/** A board game for its own sake. `back` returns to where it was chosen. */
export function showBoard(game, { settings, sound, back }) {
  const d = stagePlan('board-plan'), lore = BOARD_GAMES[game], c = { level: 'normal', stones: lore.stones[0][0] };
  d.innerHTML = `<header><div><p class="stage-kicker" lang="la">${e(lore.latin)}</p><h2>${e(lore.name)}</h2></div><button class="stage-close" data-x aria-label="Close">${ico('close', 24)}</button></header><img class="played-art" src="${POSTERS[game]}" alt=""><p class="lead">${e(lore.text)}</p>
    <div class="terms"><fieldset><legend>Who sits opposite</legend>${chips('level', LEVELS.map(l => [l, PARTNERS[l].name, PARTNERS[l].who]), c.level)}</fieldset>${lore.stones.length > 1 ? `<fieldset><legend>The game</legend>${chips('stones', lore.stones, c.stones)}</fieldset>` : ''}</div>
    <div class="stage-choices"><button class="cta" data-go>${ico('tabula', 24)} Sit down</button><button data-back>Other pastimes</button></div><h3>How it is played</h3>${rulesHTML(game)}`;
  d.addEventListener('change', ({ target: t }) => { c[t.name] = t.name === 'stones' ? +t.value : t.value; });
  d.addEventListener('click', async ev => {
    if (ev.target.closest('[data-x]')) return d.close();
    if (ev.target.closest('[data-back]')) { d.close(); return back(); }
    if (!ev.target.closest('[data-go]')) return;
    d.close(); const end = await playBoard({ game, ...c, rival: PARTNERS[c.level], place: anyField(), again: true, settings, sound, seed: Math.floor(Math.random() * 1e6) });
    if (end === 'unseen') back('This browser cannot draw the board.'); else showBoard(game, { settings, sound, back });
  });
  d.showModal(); d.querySelector('[data-go]').focus({ preventScroll: true }); d.scrollTop = 0;
}

// ── In a campaign ──
const SKILL = { easy: 'Plays for company.', normal: 'Plays well enough.', hard: 'Seldom loses.' };
/** You have gone round to a friend, or your host has asked you: which board shall it be? `onDone` when a game has been played, `onClose` in any case. */
export function showChallenge(w, id, { issue, settings, sound, onDone, onClose }) {
  const d = stagePlan('board-plan challenge'), rival = rivalOf(w, id), why = boardIssue(w, id), her = rival.sex === 'f' ? 'her' : 'his'; let playing = false;
  const paint = (refusal = why) => { d.innerHTML = `<header><div><p class="stage-kicker">${id === HOST ? 'After supper' : `At ${her} table`}</p><h2>${e(rival.name)}</h2></div><button class="stage-close" data-x aria-label="Close">${ico('close', 24)}</button></header>
    <div class="board-host">${faceHTML(rival.id, rival.name, 'large')}<p class="lead">${id === HOST ? 'A board has been brought out.' : `You are shown in, and ${her === 'her' ? 'she' : 'he'} clears a place on the table.`} It takes ${id === HOST ? 'an hour or two' : 'one part of the day'}. You will be thought of a little more kindly afterwards, and most of all if you win.</p></div>
    <div class="shows">${Object.entries(BOARD_GAMES).map(([g, x]) => `<button class="show" data-game="${g}" ${refusal ? `disabled title="${e(refusal)}"` : ''}><img src="${POSTERS[g]}" alt=""><span><b>${e(x.name)}</b><i lang="la">${e(x.latin)}</i><small>${e(x.text)}</small><small class="skill">${SKILL[strengthOf(w, id, g)]}</small></span></button>`).join('')}</div>${refusal ? `<p class="refusal" role="alert">${e(refusal)}</p>` : ''}`; if (id === HOST) paintStranger(d.querySelector('.face'), guise(rival), w.seed, w); else paintFaces(d, w); };
  d.addEventListener('click', async ev => {
    if (ev.target.closest('[data-x]')) return d.close(); const game = ev.target.closest('[data-game]')?.dataset.game; if (!game) return;
    const r = issue({ type: BOARD_OPEN, game, person: id }); if (!r.ok) return paint(r.message ?? 'Not today.'); playing = true; d.close();
    const end = await playBoard({ game, level: strengthOf(w, id, game), rival, w, place: landscapeOf(w), settings, sound, seed: w.seed + w.day }); issue({ type: BOARD_CLOSE, end: end === 'unseen' ? 'drawn' : end }); onDone?.(); onClose?.();
  });
  d.addEventListener('close', () => { if (!playing) onClose?.(); }); paint(); d.showModal();
}
/** The button on somebody's page that takes you round to him, or says why not. */
export function boardButton(w, id) {
  const p = rivalOf(w, id); if (!p) return ''; const r = validateCommand(w, { type: BOARD_OPEN, game: 'latrunculi', person: id });
  return `<span class="pl-do"><button type="button" class="secondary" data-action="board-with" data-person="${e(id)}" ${r.ok ? '' : `aria-disabled="true" data-refused="${e(r.message)}"`}>Go round for a game</button><small class="${r.ok ? '' : 'pl-why'}">${r.ok ? 'One part of the day, at a board of your choice' : e(r.message)}</small></span>`;
}
