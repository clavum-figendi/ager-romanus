// The fight as it is played: over the live map or in the street, with three bodies of men to command. Every order is noted with the
// step it was given at; when it is over the orders are entered in the journal and the rules fight the same fight again from them.
import { tally } from './number-words.js';
import { BATTLE_ORDER, byNight, CAMP_DAYS, GATE, MEND_ORDER, PURSUE_ORDER, RANSOM_ORDER, atTheWall, fightOf, fromTheLine, priceOf, pursuers, pursuitOf } from './battle.js';
import { GROUPS, ORDERS, STEP_SECONDS, command, outcome, resolve, standing, step } from './combat.js';
import { foeOf, targetOf, threatName } from './settlement-world.js';
import { StageSound } from './stage/stage-sound.js';
import { ico } from './icons.js';
import { escapeHTML as e } from './view.js';

const NAMES = { garrison: 'Garrison', militia: 'Militia', sally: 'Men sent out' }, SPEEDS = [1, 3, 8], SIGNS = { wall: 'wall', stand: 'milestone', charge: 'arms', forum: 'forum' };
const TOOLS = `<div class="battle-tools"><button data-do="speed" aria-label="Speed">×1</button><button data-do="find">${ico('search', 20)}Find the fight</button><button data-do="finish">${ico('forward', 20)}To the end</button></div>`;
let session = null;
export const battleLive = () => session;

/** The lines on the goals card: an enemy in sight, his camp, a broken gate, people held for ransom. */
export function battleLinks(w) {
  if (!w.battles) return ''; const t = atTheWall(w), { camp, gates, captives } = w.battles, link = (action, icon, text, call, more = '') => `<button class="story-link${more}" data-action="${action}">${ico(icon, 20)}${text} <b>${call}</b></button>`;
  return (t ? link('battle', 'military', `${t.strength} ${foeOf(w, t)} are in sight`, 'Take command', ' alarm') : '') + (camp ? link('pursue', 'military', `${camp.men} raiders camped with their plunder`, `${camp.until - w.day} d`, ' alarm') : '') + (captives ? link('ransom', 'peoples', `${captives.heads} of our people held for ransom`, `${tally(priceOf(w), 'coins')}`) : '') + gates.map(g => `<button class="story-link" data-action="mend-gate" data-gate="${g.gate}">${ico('wall', 20)}A gate lies broken <b>Mend: ${GATE.timber} timber, ${tally(GATE.coins, 'coins')}</b></button>`).join('');
}
/** Orders given at a press. */
export const battleOrder = (action, el, issue) => issue(action === 'mend-gate' ? { type: MEND_ORDER, gate: Number(el.dataset.gate) } : { type: RANSOM_ORDER });

/** `kind` is 'defend', 'pursue', or 'stand': from the line one sees the fight and commands nobody. */
export function runBattle(w, kind, { renderer, issue, settings, sound, walking, onDone }) {
  if (session) return; const t = kind === 'defend' ? atTheWall(w) : kind === 'stand' ? fromTheLine(w) : null, camp = kind === 'pursue' ? w.battles?.camp : null; if (!t && !camp) return;
  const root = document.createElement('section'); root.className = 'battle'; root.setAttribute('aria-label', 'The fight'); document.body.append(root); document.body.classList.add('fighting');
  const noise = new StageSound(sound), orders = []; let fight = null, chosen = 'garrison', placing = false, speed = 0, last = 0, spare = 0, raf = 0, dark = !camp && byNight(w, t), men = camp ? Math.max(5, pursuers(w)) : 0, shoutUntil = 0, ended = false, music = null;
  const send = list => issue(camp ? { type: PURSUE_ORDER, men, orders: list } : { type: BATTLE_ORDER, threat: t.id, orders: list });
  const close = () => { cancelAnimationFrame(raf); noise.close(); music?.(); if (dark) renderer.setHour?.(null); renderer.battlefield?.play(null); root.remove(); document.body.classList.remove('fighting', 'placing'); session = null; onDone?.(); };
  const follow = (span, man, approach=false) => {
    if (walking()) return;
    const p=renderer.battlefield?.focus?.(fight,man,approach) ??
      {x:(man?.x ?? fight.foe.from[0])/100,z:(man?.y ?? fight.foe.from[1])/100};
    renderer.focusPoint?.(p.x,p.z,span);
  };
  const make = () => camp ? pursuitOf(w, men) : fightOf(w, t);
  const counts = f => GROUPS.map(g => [g, f.men.filter(m => m.side === 'town' && m.group === g && !['dead', 'hurt', 'gone'].includes(m.state)).length]).filter(([, n]) => n);
  if (dark) renderer.setHour?.(.004);
  function before() {
    fight = make(); chosen = counts(fight)[0]?.[0] ?? 'garrison'; const own = counts(fight), can = !!renderer.battlefield;
    root.innerHTML = `<div class="battle-card"><p class="stage-kicker">${camp ? 'The camp in the fields' : threatName(t)}</p><h2>${camp ? `${camp.men} raiders, asleep round their fires` : `${tally(t.strength, 'men')}, making for ${e(targetOf(w, t))}`}</h2>
     <p>${camp ? `They have ${[camp.coins && `${tally(camp.coins, 'coins')}`, camp.grain && `${camp.grain} grain`, camp.cattle && `${camp.cattle} cattle`, camp.captives && `${camp.captives} of our people`].filter(Boolean).join(', ')} with them, and will be gone in ${tally(camp.until - w.day, 'days')}.` : `${dark ? 'They come before first light, when the town is asleep. ' : ''}${w.constitution && t.target === 'town' ? 'They have no ladders: they will make for a gate. ' : ''}Against them: ${own.map(([g, n]) => `${NAMES[g].toLowerCase()} ${n}`).join(', ') || 'nobody'}. Every man on the map is a man of the town, and the fight decides who comes home.`}</p>
     ${camp ? `<label>Men to take <b>${men}</b><input type="range" min="5" max="${Math.max(5, pursuers(w))}" value="${men}"></label>` : ''}
     <div class="stage-choices">${can ? `<button class="cta" data-do="lead">${ico('military', 22)} Lead them yourself</button>` : ''}<button data-do="captains">Leave it to the captains</button><button data-do="wait">${camp ? 'Let them go' : 'Not yet'}</button></div></div>`;
    const range = root.querySelector('input'); range?.addEventListener('input', () => { men = Number(range.value); root.querySelector('label b').textContent = men; });
    renderer.battlefield?.setWorld(w); follow(13,null,true); root.querySelector('button').focus({ preventScroll: true });
  }
  function lead() {
    fight = make(); speed = 1; session.fight = fight; renderer.battlefield.play(session); noise.open(['wreck']); sound.cue('alarm'); music = sound.enterScene?.('raid');
    root.innerHTML = `<header><span class="foe"><b></b> ${camp ? 'raiders' : e(foeOf(w, t))}</span><i><b></b></i><span class="own"><b></b> of ours</span></header><p class="battle-shout" role="status"></p>
     ${kind === 'stand' ? `<div class="battle-panel"><p class="battle-line">You stand in the line. The orders are not yours.</p>${TOOLS}</div>` : `<div class="battle-panel"><div class="battle-groups" role="group" aria-label="Whom to command"></div><div class="battle-orders">${Object.entries(ORDERS).filter(([id]) => !camp || id !== 'wall').map(([id, name]) => `<button data-order="${id}">${ico(SIGNS[id], 20)}${id === 'forum' && camp ? 'Fall back' : name}</button>`).join('')}</div>
     ${TOOLS}</div>`}`;
    follow(10); show(); last = performance.now(); raf = requestAnimationFrame(tick);
  }
  const say = text => { const p = root.querySelector('.battle-shout'); if (p) { p.textContent = text; p.classList.add('on'); shoutUntil = performance.now() + 2600; } };
  function show() {
    const foe = standing(fight, 'foe'), own = standing(fight, 'town'), q = s => root.querySelector(s), box = q('.battle-groups'); if (!q('.foe b')) return;
    q('.foe b').textContent = foe; q('.own b').textContent = own; q('header i b').style.width = `${100 * foe / Math.max(1, foe + own)}%`;
    const html = counts(fight).map(([g, n]) => `<button data-group="${g}" aria-pressed="${g === chosen}"><b>${NAMES[g]}</b><small>${n} · ${ORDERS[fight.orders[g][0]].toLowerCase()}</small></button>`).join(''); if (box && box.dataset.html !== html) { box.dataset.html = html; box.innerHTML = html; }
  }
  function give(what, x, y) {
    if (kind === 'stand' || !fight || fight.over || orders.length >= 80) return;
    if (what === 'stand') [x,y]=renderer.battlefield?.stand?.(fight,x,y)??[x,y];
    const order = what === 'stand' ? [fight.tick, chosen, what, x, y] : [fight.tick, chosen, what];
    if (command(fight, ...order.slice(1))) { orders.push(order); sound.cue('tick'); say(`${NAMES[chosen]}: ${ORDERS[what].toLowerCase()}`); show(); }
  }
  const place = on => { placing = on; document.body.classList.toggle('placing', on); if (on) say('Tap the ground where they are to stand'); };
  const heard = { gate: () => { say('The gate is down!'); noise.nodes && noise.crash?.(); }, ladder: () => say('Ladders against the wall!'), top: () => noise.nodes && noise.thud(.4, 200, .2), thrown: () => { say('A ladder thrown down'); noise.nodes && noise.thud(.6, 140, .3); }, hack: () => noise.nodes && noise.thud(.5, 95, .25), fire: () => say('They have set fire to a house!'), loot: ev => ev.what === 'captives' && say('They are carrying people off!'), rout: ev => say(ev.side === 'foe' ? 'They break and run!' : 'Our men give way!'), throw: () => noise.nodes && Math.random() < .2 && noise.thud(.12, 700, .1) };
  function tick(now) {
    raf = requestAnimationFrame(tick); const dt = Math.min(.1, (now - last) / 1000); last = now; if (document.hidden) return;
    spare += dt * speed; let n = 0; while (spare >= STEP_SECONDS && n++ < 12 && !fight.over) { step(fight); spare -= STEP_SECONDS; if (fight.events.length > 200) fight.events.length = 200; }
    session.between = Math.min(1, spare / STEP_SECONDS); if (now > shoutUntil) root.querySelector('.battle-shout')?.classList.remove('on');
    const struck = fight.men.reduce((k, m) => k + (m.hit ? 1 : 0), 0); noise.crowd(Math.min(1, .15 + struck * .06), Math.min(1, struck * .08)); if (fight.tick % 2 === 0) show(); renderer.touch();
    if (fight.over && !ended) after();
  }
  function after() {
    ended = true; music?.(); place(false); const r = outcome(fight), good = r.won, q = r.taken, what = [q.coins && `${tally(q.coins, 'coins')}`, q.grain && `${q.grain} sacks`, q.cattle && `${q.cattle} cattle`, q.captives && `${tally(q.captives, 'people')}`].filter(Boolean); sound.cue(good ? 'feast' : 'alarm');
    root.innerHTML = `<div class="battle-card"><p class="stage-kicker">${r.foeDead} of theirs down · ${r.dead} of ours dead</p><h2>${camp ? good ? 'The camp is ours' : 'We are thrown back' : good ? 'They are driven off' : 'They got away with it'}</h2><p>${camp ? '' : what.length ? `They carried off ${what.join(', ')}. ` : 'They took nothing. '}${r.gates.length ? 'A gate is broken. ' : ''}${r.burnt.length ? `${r.burnt.length} on fire. ` : ''}${!good && !camp && r.foeLeft >= 5 && what.length && t.kind !== 'pirates' ? `They will camp in sight for ${tally(CAMP_DAYS, 'days')}: there is time to go after them.` : ''}</p><div class="stage-choices"><button class="cta" data-do="done">${ico('laurel', 22)} Go on</button></div></div>`; root.querySelector('button').focus({ preventScroll: true });
  }
  root.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return; const { order, group, do: act } = b.dataset;
    // These orders belong to the fight. The campaign handler expects JSON in data-order.
    if (order) ev.stopPropagation();
    if (group) { chosen = group; place(false); show(); } else if (order === 'stand') { const at = walking() ? renderer.walkInfo?.() : null; if (at) give('stand', Math.round(at.x * 100), Math.round(at.z * 100)); else place(!placing); } else if (order) { place(false); give(order); }
    else if (act === 'lead') lead(); else if (act === 'captains') { close(); send([]); onDone?.(); } else if (act === 'wait') close();
    else if (act === 'speed') { speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]; b.textContent = `×${speed}`; }
    else if (act === 'find') { const m = fight.men.find(m => m.hit) ?? fight.men.find(m => m.side === 'foe' && !['dead', 'hurt', 'gone'].includes(m.state)); if (m) follow(6,m); }
    else if (act === 'finish') { fight.events.length = 0; resolve(fight); after(); } else if (act === 'done') { close(); send(orders); onDone?.(); }
  });
  session = { fight: null, between: 1, hear: ev => heard[ev.kind]?.(ev), root, orders, get ended() { return ended; }, get placing() { return placing; },
    /** A press on the map: true when it was an order. */
    press(x, y) { if (!placing) return false; place(false); give('stand', x, y); return true; },
    key(key) { const i = ['1', '2', '3'].indexOf(key); if (i < 0 || !fight || ended) return false; const g = counts(fight)[i]?.[0]; if (g) { chosen = g; show(); } return !!g; } };
  window.__AGER_BATTLE__ = session; if (kind !== 'stand') before(); else if (renderer.battlefield) { renderer.battlefield.setWorld(w); lead(); } else { fight = make(); resolve(fight); after(); }
}
