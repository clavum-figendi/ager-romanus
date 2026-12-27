// Pleading for yourself, in the scene where you are charged (coram-ui.js lends the page, iudicium.js the rules). Eleven faces;
// strike out two. Speak three times, and see in each face how it was taken. Then the tablets fall, one after another.
import { ROUNDS, STRIKES, count, free, panel, weighed } from './polity/iudicium.js';
import { validateCommand } from './sim.js';
import { faceHTML } from './face-picture.js';
import { ico } from './icons.js';
import { escapeHTML as e } from './view.js';

const MIND = at => at >= 9 ? ['won', 'with you'] : at > 0 ? ['leans', 'leans to you'] : at === 0 ? ['still', 'undecided'] : at > -9 ? ['doubts', 'doubts you'] : ['lost', 'against you'];
/** `stage` = { page, shoot, act, cue, still }; `done(result)` hears how it ended, or null when the order was refused. */
export function plead({ world, c, patron, issue, stage, done }) {
  const w = world(), names = panel(w, c), need = Math.min(STRIKES, Math.max(0, names.length - 1)), strike = [], strict = w.options.information === 'strict'; let pleas = '', open = true, timer = 0;
  const seat = (p, more = '') => { const [mood, word] = MIND(p.at); return `${faceHTML(p.id, p.name)}<b>${e(p.name.split(' ').slice(-1)[0])}</b><small>${e(strict ? p.trait : `${p.trait} · ${word}`)}</small>${more}<i class="mind ${strict ? 'still' : mood}"></i>`; };
  const bench = (list, tag = 'span') => `<div class="jury">${list.map(p => `<${tag} class="juror ${strict ? 'still' : MIND(p.at)[0]}" ${tag === 'button' ? `data-strike="${e(p.id)}" aria-pressed="${strike.includes(p.id)}"` : ''}>${seat(p)}</${tag}>`).join('')}</div>`;
  function choose() { stage.shoot('wide'); stage.page(`<div class="iudicium"><p class="stage-kicker">Reiectio iudicum</p><h2>${names.length === 11 ? 'Eleven' : names.length} names are drawn. Strike out ${need === 2 ? 'two' : need}.</h2><p>Your accuser has struck out his already, and they were your friends. Those who are left will hear you.</p>${bench(names, 'button')}<div class="coram-next"><button class="cta" data-sit ${strike.length === need ? '' : 'disabled'}>${ico('council', 22)} Let the others sit</button></div></div>`); }
  function round() {
    const n = pleas.length, r = ROUNDS[n], now = weighed(w, c, { strike, pleas, patron }); stage.shoot(n === 2 ? 'you' : 'speaker'); stage.act(n ? 'sour' : 'press');
    stage.page(`<div class="iudicium"><p class="stage-kicker">${e(r.gloss)} · ${n + 1} of 3</p><h2>${e(r.name)}</h2>${bench(now)}<div class="pleas">${r.lines.map((l, i) => `<button data-plea="${i}"><b>${e(l.title)}</b><span>“${e(l.say)}”</span></button>`).join('')}</div></div>`);
  }
  function verdict() {
    const order = { type: 'polity.trial', case: c.id, strike: [...strike], pleas, patron }, check = validateCommand(w, order); if (!check.ok) { open = false; done({ refused: check.message }); return; }
    const last = weighed(w, c, { strike, pleas, patron }), tally = count(last); let shown = 0; stage.shoot('room');
    const draw = () => { stage.page(`<div class="iudicium"><p class="stage-kicker">The tablets</p><h2>${shown < last.length ? 'They come forward one by one.' : free(tally) ? 'Absolvo' : 'Condemno'}</h2><div class="jury">${last.map((p, i) => `<span class="juror">${faceHTML(p.id, p.name)}<b>${e(p.name.split(' ').slice(-1)[0])}</b><i class="tablet ${i < shown ? 'fallen' : ''} ${p.at > 0 ? 'a' : p.at < 0 ? 'c' : 'nl'}">${i < shown ? p.at > 0 ? 'A' : p.at < 0 ? 'C' : 'NL' : ''}</i></span>`).join('')}</div>${shown < last.length ? '<button class="coram-on" data-hurry>All at once</button>' : `<div class="coram-next"><button class="cta" data-close>${ico('council', 22)} ${free(tally) ? 'You are free to go' : 'You have heard it'}</button></div>`}</div>`); };
    const next = () => { if (!open) return; shown++; stage.cue('time'); draw(); if (shown < last.length) timer = setTimeout(next, stage.still() ? 0 : 620); }; draw(); timer = setTimeout(next, stage.still() ? 0 : 900);
    return { hurry() { clearTimeout(timer); shown = last.length; draw(); }, close() { open = false; done({ free: free(tally), result: issue(order) }); } };
  }
  let end = null; choose();
  return { click(b) {
    if (b.dataset.strike) { const i = strike.indexOf(b.dataset.strike); if (i >= 0) strike.splice(i, 1); else { strike.push(b.dataset.strike); if (strike.length > need) strike.shift(); } choose(); }
    else if ('sit' in b.dataset) round(); else if (b.dataset.plea) { pleas += b.dataset.plea; stage.cue('order'); if (pleas.length < ROUNDS.length) round(); else end = verdict(); } else if ('hurry' in b.dataset) end?.hurry(); else if ('close' in b.dataset) end?.close(); else return false; return true;
  }, stop() { open = false; clearTimeout(timer); } };
}
