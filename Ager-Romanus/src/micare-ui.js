// Fingers against fingers. You choose how many to show, then what to call; both hands go out at once. The rules and the other man's wits are
// in pastimes/micare.js, the hands in stage/micare-scene.js.
import { PASTIMES } from './pastimes/lore.js';
import * as M from './pastimes/micare.js';
import { sitDown, showPlan, chips, pause, PARTNERS } from './table-ui.js';
import { LEVELS } from './boards/lore.js';
import { guise } from './face-picture.js';
import { anyField } from './stage/landscape.js';
import { ico } from './icons.js';

const LORE = PASTIMES.micare, NUMERALS = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'], WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], KEYS_ = ['one', 'two', 'three', 'four', 'five'], cap = s => s[0].toUpperCase() + s.slice(1);
const TALK = Object.freeze({
  greet: ['Fist up. On the third.', 'No slow fingers, now.', 'Are you ready?'], point: ['Told you.', 'I read you like a wall.', 'Mine.'], lost: ['Lucky.', 'You have good ears.', 'Again.'], both: ['The same thought.', 'We both had it.'], honest: ['I told you so.', 'You could play with me in the dark.'], liar: ['Well. It was dark.', 'My little finger slipped.'], caught: ['I thought as much.', 'Bring the lamp nearer.'], believe: ['If you say so.', 'I take your word.'], won: ['You have quick eyes.'], beat: ['Practise on your cousins.']
});
/** A hand with so many fingers up, for a button. */
const hand = n => `<svg viewBox="0 0 44 48" aria-hidden="true"><g>${[[14, 20, 5], [20, 18, 2], [26, 19, 5], [32, 22, 10]].map(([x, base, tip], i) => i < n ? `<path d="M${x} 28V${tip}"/>` : `<path d="M${x} 28V${base + 2}"/>`).join('')}<path d="${n > 4 ? 'M13 35L4 23' : 'M13 36L21 31'}"/></g><path class="palm" d="M11 27H35V38Q35 45 27 45H20Q13 45 11 37Z"/></svg>`;

export async function playMicare({ level = 'normal', dark = false, place, seed = 240, settings = {}, sound }) {
  const rival = PARTNERS[level], looks = guise(rival), how = LORE.levels[level], name = rival.name.split(' ')[0];
  const sit = await sitDown({
    lore: LORE, rivals: [{ ...rival, looks }], settings, sound, held: 'The hands go down', wait: dark ? 'The lamp is carried out' : 'Two fists over the table', keys: KEYS,
    build: async (canvas, quality, reduced) => (await import('./stage/micare-scene.js')).createMicareScene(canvas, { quality, place, seed, looks, faces: 0, world: null, dark, reduced }),
    strike: (noise, what, strength) => { if (noise.nodes) noise.thud(.05 + .06 * strength, 900, .07); }
  }); if (!sit) return 'unseen';
  const { scene, say, buttons, reduced, $ } = sit; let s, choose = null, shown = 0, typed = null; sit.root.classList.add('micare');
  let rounds = 0; const begin = () => M.begin({ dark, favourite: 1 + (seed + rounds) % M.HAND }); s = begin();
  const pips = n => `<span class="pips" role="img" aria-label="${n} of ${s.goal}">${Array.from({ length: s.goal }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`, tell = () => { s.score.forEach((n, i) => { $(`[data-count="${i}"]`).innerHTML = pips(n); }); };
  const wait = html => new Promise(done => { choose = v => { choose = null; done(v); }; buttons(html); });
  sit.go.say = b => choose?.(b.dataset.say); sit.onLeave = () => choose?.('left');
  /** What he has shown so far, the last on the right: this is what there is to read. */
  const seen = () => { const list = s.heard.slice(-7).map(h => NUMERALS[h[1]]); return list.length ? `${name} has shown ${list.join(', ')}.` : 'Choose your fingers first, then the sum you expect.'; };
  /** Fingers, then the call: two rows of five. */
  async function hands() {
    const five = [1, 2, 3, 4, 5]; shown = 0;
    for (;;) {
      say(shown ? `You show ${WORDS[shown]}. What do you call?` : 'How many do you show?', seen()); typed = i => choose?.(shown ? `call-${shown + i}` : `show-${i}`);
      const got = await wait(`<div class="fingers" role="group" aria-label="Fingers you show">${five.map(i => `<button data-do="say" data-say="show-${i}" aria-pressed="${i === shown}" aria-label="Show ${WORDS[i]}">${hand(i)}<b>${NUMERALS[i]}</b></button>`).join('')}</div><div class="calls_" role="group" aria-label="What you call">${five.map(i => `<button data-do="say" data-say="call-${shown + i}" ${shown ? '' : 'disabled'} aria-label="${shown ? `Call ${WORDS[shown + i]}` : 'Choose your fingers first'}"><b>${shown ? NUMERALS[shown + i] : '·'}</b><small>${shown ? `with ${NUMERALS[i]}` : ''}</small></button>`).join('')}</div>`);
      if (got === 'left') return null; const [what, n] = got.split('-'); if (what === 'show') { shown = +n; continue; } typed = null; buttons(''); return { fingers: shown, call: +n };
    }
  }
  const calls = (a, b) => `You called ${WORDS[a.call]}, ${name} called ${WORDS[b.call]}.`;
  async function round() {
    scene.lookAt('board'); const a = await hands(); if (!a) return; const b = M.think(s, how); say('…'); await scene.flash(a.fingers, b.fingers); if (sit.left) return; let r;
    if (!dark) {
      r = M.play(s, [a, b]); s = r.state; const sum = a.fingers + b.fingers; say(`${cap(WORDS[a.fingers])} and ${WORDS[b.fingers]} make ${WORDS[sum]}.`, `${calls(a, b)} ${r.won < 0 ? a.call === sum ? 'Both right: nobody has the point.' : 'Nobody has the point.' : r.won ? 'His point.' : 'Your point.'}`); if (r.won >= 0) sit.talk(TALK[r.won ? 'point' : 'lost']); else if (a.call === sum) sit.talk(TALK.both);
    } else if (!M.teller(s)) {
      // He takes your word, or he does not.
      say('It is too dark to see. What do you say you showed?', `You feel his hand: ${WORDS[b.fingers]}. ${calls(a, b)}`); typed = i => choose?.(`${i}`);
      const got = await wait(`<div class="fingers" role="group" aria-label="What you say">${[1, 2, 3, 4, 5].map(i => `<button data-do="say" data-say="${i}" aria-label="Say ${WORDS[i]}${i === a.fingers ? ', which is true' : ''}">${hand(i)}<b>${NUMERALS[i]}</b><small>${i === a.fingers ? 'the truth' : a.call === i + b.fingers ? 'your point' : ''}</small></button>`).join('')}</div>`); typed = null; if (got === 'left') return; buttons('');
      const said = +got, lamp = M.doubt(s, [a, b], said, how); r = M.playDark(s, [a, b], said, lamp); s = r.state; say(`“${cap(WORDS[said])}.”`, ''); await pause(reduced ? 150 : 700); if (sit.left) return;
      if (lamp) { say(`${name} sends for the lamp.`); await scene.lamp(b.fingers); if (sit.left) return; say(r.lied ? 'He holds up your hand and counts.' : 'He counts your fingers, and counts them again.', r.lied ? `You showed ${WORDS[a.fingers]}. The point is his.` : `You showed ${WORDS[said]}, as you said. ${r.won ? '' : 'The point is yours, and one more for the doubt.'}`); sit.talk(TALK[r.lied ? 'caught' : 'lost'], true); }
      else { say(`${name} takes your word.`, `${cap(WORDS[said])} and ${WORDS[b.fingers]} make ${WORDS[said + b.fingers]}. ${r.won < 0 ? 'Nobody has the point.' : r.won ? 'His point.' : 'Your point.'}`); sit.talk(TALK.believe); }
    } else {
      const said = M.claim(s, [a, b], how), would = M.point(a.fingers, said, a.call, b.call); say(`${name} says: “${cap(WORDS[said])}.”`, `${calls(a, b)} ${would < 0 ? 'Then nobody has the point.' : would ? 'Then the point is his.' : 'Then the point is yours.'}`);
      const got = await wait('<button class="cta" data-do="say" data-say="believe">Take his word</button><button data-do="say" data-say="lamp">Send for the lamp</button>'); if (got === 'left') return; buttons(''); const lamp = got === 'lamp'; r = M.playDark(s, [a, b], said, lamp); s = r.state;
      if (lamp) { say('The lamp comes.'); await scene.lamp(b.fingers); if (sit.left) return; say(r.lied ? `He showed ${WORDS[b.fingers]}, not ${WORDS[said]}.` : `${cap(WORDS[said])}, as he said.`, r.lied ? 'The point is yours.' : `${r.won === 1 ? 'The point is his, and one more for the doubt.' : 'One point for him, for the doubt.'}`); sit.talk(TALK[r.lied ? 'liar' : 'honest'], true); }
      else { say('You take his word.', `${cap(WORDS[a.fingers])} and ${WORDS[said]} make ${WORDS[a.fingers + said]}. ${r.won < 0 ? 'Nobody has the point.' : r.won ? 'His point.' : 'Your point.'}`); }
    }
    tell(); if (sit.left) return; await pause(reduced ? 500 : dark ? 1900 : 1500); if (sit.left) return; await scene.rest();
  }
  async function match() {
    while (!sit.left && !M.outcome(s)) await round();
    if (sit.left) return; const { winner } = M.outcome(s), end = winner ? 'lost' : 'won'; sit.over = true; if (!winner) sound?.cue?.('feast'); scene.lookAt('rival'); if (winner) scene.act('rejoice'); sit.talk(TALK[winner ? 'beat' : 'won'], true); await pause(reduced ? 200 : 900); if (sit.left) return;
    const [lies, told] = [s.lies[1], s.told[1]], said = dark ? told ? ` ${lies ? `You caught him in ${lies === 1 ? 'one lie' : `${WORDS[Math.min(10, lies)]} lies`}.` : 'You never caught him in a lie, which proves nothing.'}` : '' : '';
    sit.close_({ title: winner ? `${rival.name} has won` : 'You have won', text: `${s.score[0]} to ${s.score[1]} after ${s.heard.length} throws.${said}`, end, more: '<button data-do="again">Again</button>' });
  }
  sit.go.again = () => { rounds++; s = begin(); sit.clear(); scene.act('idle'); tell(); return match(); };
  sit.layer.onKey('escape', () => { if (sit.card.hidden) sit.help('pause'); else if (!sit.over) sit.help(false); }); KEYS_.forEach((k, i) => sit.layer.onKey(k, () => sit.card.hidden && typed?.(i + 1)));
  window.__AGER_MICARE__ = { scene, get state() { return s; }, finish: sit.finish, sit };
  tell(); say(''); sit.talk(TALK.greet, true); await Promise.race([scene.enter(), sit.ended]); if (!sit.left) match();
  const end = await sit.leaveTable(); delete window.__AGER_MICARE__; return end;
}
const KEYS = '<dl class="stage-keys"><dt><kbd>1</kbd> to <kbd>5</kbd></dt><dd>First your own fingers, then how many you think he will show: the sum is called for you.</dd><dt><kbd>C</kbd></dt><dd>Look him in the face.</dd></dl>';

/** From the title page. */
export const showMicare = ({ settings, sound, back }) => showPlan({
  lore: LORE, poster: 'micare', choice: { level: 'normal', dark: false }, back, cta: () => `${ico('tabula', 24)} Fists up`,
  fields: c => `<fieldset><legend>Who holds up a fist</legend>${chips('level', LEVELS.map(l => [l, PARTNERS[l].name, { easy: 'Has a favourite number', normal: 'Watches your hand', hard: 'Knows what you will show' }[l]]), c.level)}</fieldset><fieldset><legend>When</legend>${chips('dark', [[false, 'By day', 'Fingers and sums'], [true, 'In the dark', 'On your word, or by the lamp']], c.dark)}</fieldset>`,
  play: c => playMicare({ ...c, place: anyField(), settings, sound, seed: Math.floor(Math.random() * 1e6) })
});
