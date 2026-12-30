// The round of the forum, played: your nomenclator tells you the names at home, once; then they come up to you, and you have
// to know them. The rules are in polity/walkabout.js; this only asks, and hands over what you said.
import { escapeHTML as e } from './view.js';
import { faceHTML } from './face-picture.js';
import { standing } from './answer-ui.js';
import { CONCERNS, SHARED, choicesFor, meeting, mindOf, passersBy } from './polity/walkabout.js';
import { nextPoll } from './polity/government.js';
import { titleIn, HOUSE } from './polity/state.js';
import { words } from './polity/tales.js';
import { inDays } from './polity-ui-kit.js';
import { clearStage, stageForum } from './visit-ui.js';

/** Seconds before a man who has not been spoken to goes on his way; how often you may look at your slave. */
const PATIENCE = 11, GLANCES = 2, ASK = Object.freeze({ ...CONCERNS, ...SHARED });
/** What they call out. The last is said by men only. */
const HAIL = ['Salve! You remember me, I hope.', 'I was told you would be here this morning.', 'So it is true, you are standing.', 'Well? Say something.', 'A white toga. Chalk, is it?', 'We have met. More than once.', 'My wife said you would not know me.'];
const COLD = [({ He }) => `${He} lets go of your hand, and corrects you loudly.`, ({ He }) => `${He} looks at the man beside you, and then at you again.`, ({ he }) => `“That,” ${he} says, “is my ${he === 'he' ? 'brother' : 'sister'}-in-law. We do not speak.”`];
const goneOn = ({ He }) => `${He} waited, and you did not speak. ${He} has gone on to the fountain.`;

export function createWalkabout({ renderer, world, definitions, issue, paint, still, busy }) {
  let now = null, clock = 0;
  const box = () => document.getElementById('walkabout');
  const slave = w => { const own = w.people.filter(p => p.household === HOUSE && p.roles.includes('household')); return (own.find(p => !p.roles.includes('steward') && p.sex === 'm') ?? own[0])?.name ?? 'Your slave'; };
  function open() {
    const w = world(), poll = nextPoll(w); if (now || !poll) return false; const people = passersBy(w); if (!people.length) return false;
    now = { office: poll.office, day: poll.day, people, at: -1, met: [], glances: GLANCES, was: renderer.rig ? { ...renderer.rig.state } : null };
    const to = stageForum(w, definitions(), people); busy(true); if (to) renderer.fly?.({ ...to, sx: 0, sy: innerWidth >= 900 ? .2 : .3 }, 1.6);
    document.body.appendChild(Object.assign(document.createElement('div'), { id: 'walkabout' })).setAttribute('role', 'dialog'); home(); return true;
  }
  /** At home, before light: all the names, for as long as you like. */
  function home() {
    const w = world(), el = box(); el.className = 'at-home'; el.setAttribute('aria-label', 'Your nomenclator tells you the names');
    el.innerHTML = `<header><small>Before light · the vote for ${e(titleIn(w, now.office))} is ${inDays(w, now.day)}</small><h3>“These will come up to you,” says ${e(slave(w))}.</h3><p>He has the names by heart; that is what he is for. A candidate who has to be told in the open is seen to be told.</p></header>
      <ul>${now.people.map(p => `<li>${faceHTML(p.id, p.name, 'large')}<span><b>${e(p.name)}</b><small>${e(standing(w, p.id))}</small><q>Ask ${e(mindOf(w, p).ask)}.</q></span></li>`).join('')}</ul>
      <footer><button type="button" class="secondary" data-walkabout="leave">Not today</button><button type="button" class="cta" data-walkabout="go">Go down to the forum</button></footer>`;
    paint(el); el.querySelector('.cta').focus({ preventScroll: true });
  }
  function next() {
    clearInterval(clock); const w = world(); if (++now.at >= now.people.length) { finish(); return; }
    const p = now.people[now.at], el = box(), { names, words } = choicesFor(w, p); Object.assign(now, { names, words, named: null, whispered: false, left: PATIENCE });
    el.className = 'in-forum'; el.setAttribute('aria-label', 'Somebody comes up to you');
    el.innerHTML = `<header><small>${now.at + 1} of ${now.people.length} in the forum</small><ol class="wa-tally">${now.people.map((_, i) => { const m = now.met.find(m => m.i === i); return `<li class="${i === now.at ? 'now' : m ? m.right ? m.minded ? 'best' : 'good' : 'bad' : i < now.at ? 'gone' : ''}"></li>`; }).join('')}</ol></header>
      <div class="wa-person">${faceHTML(p.id, '', 'huge')}<div><p class="wa-says">“${HAIL[(p.id.charCodeAt(1) + w.day + now.at) % (HAIL.length - (p.sex === 'f'))]}”</p><i class="wa-time"><b></b></i></div></div>
      <div class="wa-choices" aria-live="polite">${names.map(n => `<button type="button" class="cta" data-walkabout="name" data-id="${e(n.id)}">“${e(n.name)}!”</button>`).join('')}</div>
      <footer><button type="button" class="secondary" data-walkabout="glance" ${now.glances ? '' : 'disabled title="He is looking at his feet. Everybody has noticed."'}>Look at ${e(slave(w))}${now.glances ? ` (${now.glances})` : ''}</button></footer>`;
    paint(el); el.querySelector('[data-walkabout="name"]').focus({ preventScroll: true });
    if (!still()) { const start = performance.now(); clock = setInterval(() => { const left = PATIENCE - (performance.now() - start) / 1000; const bar = box()?.querySelector('.wa-time b'); if (bar) bar.style.transform = `scaleX(${Math.max(0, left / PATIENCE)})`; if (left <= 0) { clearInterval(clock); reply(goneOn(words(w, p.id)), 'bad'); } }, 100); } else el.querySelector('.wa-time').hidden = true;
  }
  function name(id) {
    clearInterval(clock); const p = now.people[now.at], el = box(); now.named = id; el.querySelector('.wa-time').hidden = true;
    if (id !== p.id) { say('names', null); return; }
    el.querySelector('.wa-says').textContent = (({ He }) => `${He} is pleased, and tries not to show it. ${He} holds on to your hand.`)(words(world(), p.id));
    el.querySelector('.wa-choices').innerHTML = now.words.map(k => `<button type="button" class="cta" data-walkabout="word" data-id="${k}">Ask ${e(ASK[k][0])}</button>`).join(''); el.querySelector('footer').hidden = true; el.querySelector('[data-walkabout="word"]').focus({ preventScroll: true });
  }
  /** What was said is weighed by the rule itself, so that the forum and the books never disagree. */
  function say(_, word) {
    const w = world(), p = now.people[now.at], mind = mindOf(w, p), he = words(w, p.id), m = { person: p.id, named: now.named, word: word ?? now.words.find(k => ![p.interest, mind.key].includes(k)), whispered: now.whispered }, out = meeting(w, p, m); now.met.push({ ...m, i: now.at, right: out.right, minded: out.minded });
    reply(!out.right ? `${COLD[(p.id.charCodeAt(1) + now.at) % COLD.length](he)} ${he.He} is ${p.name}.` : out.minded ? `“${mind.said}”${out.wins ? ` And then, over ${he.his} shoulder: “I shall bring my people.”` : ''}` : '“That? That is somebody else’s trouble. But you knew my name.”', out.right ? out.minded ? 'best' : 'good' : 'bad');
  }
  function reply(text, how) {
    const el = box(); el.classList.add(`was-${how}`); el.querySelector('.wa-says').textContent = text; el.querySelector('.wa-time').hidden = true; el.querySelector('.wa-choices').innerHTML = `<button type="button" class="cta" data-walkabout="on">${now.at + 1 < now.people.length ? 'The next one' : 'Go home'}</button>`; el.querySelector('footer').hidden = true; el.querySelector('.cta').focus({ preventScroll: true });
    const marks = el.querySelectorAll('.wa-tally li'); marks[now.at].className = how;
  }
  function glance() { if (!now.glances) return; now.glances--; now.whispered = true; const p = now.people[now.at], el = box(); for (const b of el.querySelectorAll('[data-walkabout="name"]')) if (b.dataset.id !== p.id) b.disabled = true; el.querySelector('.wa-says').textContent = `He leans over. “${p.name}.” Two people have seen him do it.`; el.querySelector('footer').hidden = true; }
  function finish() { const { met, office } = now, said = met.map(({ person, named, word, whispered }) => ({ person, named, word, whispered })); close(); if (said.length) issue({ type: 'polity.walk', office, met: said }); }
  function close() { if (!now) return; clearInterval(clock); const { was } = now; now = null; box()?.remove(); clearStage(); busy(false); if (was) renderer.fly?.(was, 1.2); }
  function press(b) { const { walkabout: act, id } = b.dataset; if (act === 'go' || act === 'on') next(); else if (act === 'name') name(id); else if (act === 'word') say('word', id); else if (act === 'glance') glance(); else if (act === 'leave') close(); }
  return { open, close, press, get active() { return !!now; } };
}
