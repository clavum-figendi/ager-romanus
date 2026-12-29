// An evening with the bones: you and two others, each with a purse, and what lies in the middle. The rules are in pastimes/tali.js, the
// table in stage/tali-scene.js.
import { PASTIMES } from './pastimes/lore.js';
import * as T from './pastimes/tali.js';
import { sitDown, showPlan, chips, pause, PARTNERS } from './table-ui.js';
import { LEVELS } from './boards/lore.js';
import { guise } from './guise.js';
import { anyField } from './stage/landscape.js';
import { tally } from './number-words.js';
import { ico } from './icons.js';

const LORE = PASTIMES.tali, PURSE = 30, THIRD = Object.freeze({ id: 'cousin', name: 'Aulus Pontius', sex: 'm', age: 58 });
/** What the others say. Never more than a few words, and not every time. */
const TALK = Object.freeze({
  greet: ['Sit down. Coins on the table.', 'You begin. Good luck to you.', 'Four bones, and no loaded ones.'], paid: ['Dogs again.', 'That is my supper gone.', 'Into the middle with it.'], clean: ['Nothing. I can live with that.', 'It costs me nothing.'], again: ['Once more.', 'Give me the cup.', 'She must come some time.'], pass: ['Your turn.', 'I know when to stop.'],
  venus: ['Venus! Look at that.', 'She has always been good to me.'], hers: ['I saw it coming.', 'All of it? All of it.', 'May they buy you a cough.'], knock: ['Hush.', 'Who is that?'], won: ['Another time you will have me.'], lost: ['The wine is on you, then.']
});
const inMiddle = n => n ? `${tally(n, 'coins')} in the middle` : 'Nothing in the middle';

export async function playTali({ level = 'normal', room = 'home', place, seed = 240, settings = {}, sound }) {
  const people = [PARTNERS[level], THIRD], rivals = people.map(p => ({ ...p, looks: guise(p) })), how = LORE.levels[level], short = people.map(p => p.name.split(' ')[0]);
  const sit = await sitDown({
    lore: LORE, rivals, settings, sound, held: 'The bones are left lying', wait: 'The cup is passed round', keys: KEYS,
    build: async (canvas, quality, reduced) => (await import('./stage/tali-scene.js')).createTaliScene(canvas, { quality, place, seed, looks: rivals.map(r => r.looks), faces: 0, world: null, purse: PURSE, reduced }),
    strike: (noise, what, strength) => { if (what === 'coin') noise.knock(.06, 5200, .09); else if (what === 'cup') noise.knock(.1, 1300, .05); else noise.knock(.05 + .09 * strength, 2100, .04); }
  }); if (!sit) return 'unseen';
  const { scene, say, buttons, reduced, $ } = sit; let s = T.begin({ purse: PURSE, risky: room === 'back' }), choose = null;
  const tell = () => { s.purse.forEach((n, i) => sit.tell(i, n ? tally(n, 'coins') : 'Nothing left')); const n = T.pot(s); $('.board-dice').innerHTML = `<span class="pot"><b>${n}</b><small>in the middle</small></span>`; };
  /** Buttons that wait for one of a few answers. The first is the likeliest and takes the Enter key. */
  const ask = list => new Promise(done => { choose = v => { choose = null; buttons(''); done(v); }; buttons(list.map(([v, text], i) => `<button ${i ? '' : 'class="cta" '}data-do="say" data-say="${v}">${text}</button>`).join('')); $('.board-do button').focus({ preventScroll: true }); });
  sit.go.say = b => choose?.(b.dataset.say); sit.onLeave = () => choose?.('left');
  sit.layer.onKey('escape', () => { if (sit.card.hidden) sit.help('pause'); else if (!sit.over) sit.help(false); });
  for (const k of ['enter', 'space']) sit.layer.onKey(k, () => sit.card.hidden && $('.board-do .cta')?.click());

  /** One throw of whoever has the bones, and what comes of it. */
  async function cast() {
    const who = s.turn, bones = T.roll(Math.random); say(who ? `${short[who - 1]} throws.` : '…'); await scene.throw(bones, who); if (sit.left) return;
    const r = T.cast(s, bones), called = T.nameOf(bones), mine = !who; s = r.state;
    if (r.won || called === 'Venus') {
      say(mine ? 'Venus! It is all yours.' : `Venus. ${short[who - 1]} takes it all.`, r.won ? `${tally(r.won, 'coins')} from the middle.` : 'And there is nothing in the middle.'); if (mine) sound?.cue?.('feast'); else scene.act(who, 'rejoice'); sit.talk(TALK[mine ? 'hers' : 'venus'], true, who || 1); await scene.take(who); tell(); await pause(reduced ? 200 : 900); if (who) scene.act(who, 'idle');
    } else {
      say(`${called && `${called}. `}${mine ? r.paid ? `You pay ${tally(r.paid, 'coins')}.` : 'It costs you nothing.' : r.paid ? `${short[who - 1]} pays ${tally(r.paid, 'coins')}.` : `It costs ${short[who - 1]} nothing.`}`, ''); if (!mine) sit.talk(TALK[r.paid ? 'paid' : 'clean'], false, who); if (r.paid) await scene.pay(who, r.paid); tell();
    }
    if (sit.left || T.outcome(s) || Math.random() >= T.knocks(s)) return;
    // Somebody is at the door.
    for (const wait of [260, 0]) { if (sit.noise.nodes) sit.noise.thud(.5, 160, .12); await pause(reduced ? 20 : wait); } scene.leave(); sit.talk(TALK.knock, true, 1 + Math.floor(Math.random() * 2)); say('A knock at the door.', 'Sweep up the bones, and everybody has back what he put in. Or play on: one in three is the aedile’s man.');
    const answer = await ask([['sweep', 'Sweep up the bones'], ['on', 'Play on']]); if (sit.left) return;
    if (answer === 'sweep') { const put = s.put; s = T.sweep(s); await scene.hide(); for (const [i, n] of put.entries()) if (n) await scene.give(i, n); tell(); say('It was the boy with the wine.', 'The coins are back in the purses, and the game goes on.'); await pause(reduced ? 200 : 1500); return; }
    const raid = Math.random() < T.RAID, staked = Math.max(1, s.put[0]); s = T.playOn(s, raid); if (raid) { scene.set(s.purse, 0); tell(); say('It is the aedile’s man.', `You had ${tally(staked, 'coins')} on the table. Four times that is the fine.`); await pause(reduced ? 200 : 1800); } else { say('Nobody. A neighbour, perhaps.', inMiddle(T.pot(s))); await pause(reduced ? 200 : 1100); }
  }
  async function turn() {
    const mine = !s.turn; if (mine) { scene.leave(); say('Your throw.', T.pot(s) ? `${inMiddle(T.pot(s))}. Venus comes about once in twenty throws.` : 'A dog or a six costs a coin each. Venus takes whatever lies in the middle.'); if (await ask([['throw', 'Throw the bones']]) === 'left') return; } else await scene.wait(.25);
    for (;;) {
      await cast(); if (sit.left || T.outcome(s)) return; if (!T.mayThrow(s)) break; const n = T.pot(s);
      if (mine) { $('.board-hint').textContent = `${inMiddle(n)}. You may throw ${s.thrown === 1 ? 'twice more' : 'once more'}, or hand the bones on.`; const said = await ask([['again', 'Throw again'], ['pass', 'Hand them on']]); if (said === 'left') return; if (said === 'pass') break; }
      else { await pause(reduced ? 200 : 750); if (sit.left) return; if (!T.think(s, how)) { if (s.thrown < T.THROWS) sit.talk(TALK.pass, false, s.turn); break; } sit.talk(TALK.again, false, s.turn); }
    }
    if (!mine) await pause(reduced ? 150 : 550);
  }
  async function evening() {
    while (!sit.left && !T.outcome(s)) { await turn(); if (sit.left || T.outcome(s)) break; s = T.pass(s); }
    if (sit.left) return; const o = T.outcome(s), mine = o.purse[0], end = o.why === 'raid' || !mine ? 'lost' : o.winner < 0 ? mine === Math.max(...o.purse) ? 'drawn' : 'lost' : o.winner ? 'lost' : 'won'; sit.over = true; s = { ...s, purse: o.purse, put: s.put.map(() => 0) }; scene.leave(); tell(); await pause(reduced ? 200 : 700); if (sit.left) return; if (end !== 'lost') sound?.cue?.('feast'); scene.lookAt('rival'); sit.talk(TALK[end === 'lost' ? 'lost' : 'won'], true); await pause(reduced ? 200 : 900); if (sit.left) return;
    const gone = mine - PURSE, money = !mine ? 'You go home without a coin.' : `You came with ${PURSE} coins and go home with ${mine}.`, why = { raid: 'The bones, the cup and what lay on the table are gone with the aedile’s man.', venus: 'Venus has come three times, and the cup goes back on its shelf.', broke: mine ? 'The others have nothing left to lose.' : 'Your purse is empty.' }[o.why];
    sit.close_({ title: o.why === 'raid' ? 'The law came in' : { won: 'The fullest purse is yours', lost: mine > 0 && gone > 0 ? 'Ahead, but not the furthest' : 'Not your evening', drawn: 'Nobody has won' }[end], text: `${why} ${money}`, end, more: '<button data-do="again">Another evening</button>' });
  }
  const begin = () => { s = T.begin({ purse: PURSE, risky: room === 'back' }); sit.clear(); scene.set(s.purse, 0); scene.lookAt('board'); tell(); return evening(); };
  sit.go.again = begin; window.__AGER_TALI__ = { scene, get state() { return s; }, finish: sit.finish, sit };
  scene.set(s.purse, 0); tell(); say(''); sit.talk(TALK.greet, true); await Promise.race([scene.enter(), sit.ended]); if (!sit.left) evening();
  const end = await sit.leaveTable(); delete window.__AGER_TALI__; return end;
}
const KEYS = '<dl class="stage-keys"><dt><kbd>Enter</kbd></dt><dd>The first of the two buttons: throw, or throw again.</dd><dt><kbd>Tab</kbd></dt><dd>The other button.</dd><dt><kbd>C</kbd></dt><dd>Look up at the others.</dd></dl>';

/** From the title page. */
export const showTali = ({ settings, sound, back }) => showPlan({
  lore: LORE, poster: 'tali', icon: 'dice', choice: { level: 'normal', room: 'home' }, back, cta: () => `${ico('tabula', 24)} Sit down`,
  fields: c => `<fieldset><legend>Who has the cup</legend>${chips('level', LEVELS.map(l => [l, PARTNERS[l].name, { easy: 'Throws as he feels', normal: 'Counts what lies there', hard: 'Reckons with everybody' }[l]]), c.level)}</fieldset><fieldset><legend>Where</legend>${chips('room', [['home', 'At home, at the Saturnalia', 'Nobody minds'], ['back', 'In a back room, any other day', 'There may be a knock']], c.room)}</fieldset>`,
  play: c => playTali({ ...c, place: anyField(), settings, sound, seed: Math.floor(Math.random() * 1e6) })
});
