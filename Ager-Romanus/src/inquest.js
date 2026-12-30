// The short measure: eight sacks were sold and seven were counted. The evidence is looked at in the store or on this page, then
// one says what happened, how much is missing and what is to be done, and whom it concerns remembers it. Every measure on the
// page is drawn beside its name, and under every ruling stands whom it pleases and whom it angers.
import { escapeHTML as e } from './view.js';
import { effects, inquestView } from './polity/inquest.js';
import { listed } from './kernel.js';
import { nameOf } from './polity/state.js';
import painting from './inspection-art.js';
import { findings, grainCase, rulings, speaks, stations, verdictPoints } from './grain-case.js';
import { changedHTML, foretold } from './outcome-ui.js';
import { faceHTML } from './face-picture.js';
import { ico } from './icons.js';

const button = (cmd, name, extra = '') => `<button type="button" data-inquest="${cmd}" ${extra}>${name}</button>`;
const serial = ['I', 'II', 'III', 'IV'];
/** What speaks for a finding or against it, in the order of the stations. */
const WITNESSES = ['the measure', 'the tablet', 'the porter', 'the bin'];
export const inquestBanner = `<button class="grain-banner" data-action="inquest"><small>Horreum</small><strong>The short measure</strong><span>One sack of grain is missing →</span></button>`;
/** What a ruling would do if the finding holds, in the shape of `outcome`. */
const foreseen = (w, x, standing) => ({ ok: true, locked: false, parts: 1, day: w.day, moves: [...x.ties.map(([id, n]) => [`p:${id}`, n]), ['name', x.name + standing], ['justice', x.justice], ['purse', -x.pays]].filter(([, n]) => n).map(([key, n]) => ({ key, n, lo: n, hi: n, odds: 100 })), events: x.owes ? [{ turn: 'owed', who: x.owes, what: 'support', odds: 100 }] : [] });
const laurels = n => `<span class="gm-laurels" role="img" aria-label="${n} of 3 laurels">${[0, 1, 2].map(i => `<i class="${i < n ? 'won' : ''}">${ico('laurel', 16)}</i>`).join('')}</span>`;

// A cutaway shows the rise of the grain, never the hidden floor beneath it.
function vessel(file, poured) {
  const capacity = file.capacity;
  const level = Math.min(1, poured / capacity);
  const y = 138 - level * 100;
  const overflow = Math.max(0, poured - capacity);
  const result = level === 1 ? file.clues[0] : 'Fill it to the rim. A true modius takes sixteen.';
  return `<article class="grain-test">
    <svg viewBox="0 0 200 170" aria-hidden="true">
      <defs>
        <linearGradient id="oak"><stop stop-color="#542b13"/><stop offset=".35" stop-color="#ac6c36"/><stop offset=".55" stop-color="#d79855"/><stop offset="1" stop-color="#46200e"/></linearGradient>
        <linearGradient id="hoop"><stop stop-color="#31251b"/><stop offset=".42" stop-color="#c1a477"/><stop offset=".72" stop-color="#72614a"/><stop offset="1" stop-color="#2b221e"/></linearGradient>
        <pattern id="corn" width="13" height="9" patternUnits="userSpaceOnUse"><rect width="13" height="9" fill="#b1722e"/><g fill="#f3bd50" stroke="#925327" stroke-width=".5"><ellipse rx="4" ry="2" cx="4" cy="3" transform="rotate(-24 4 3)"/><ellipse rx="4" ry="2" cx="10" cy="7" transform="rotate(32 10 7)"/></g></pattern>
      </defs>
      <ellipse cx="100" cy="144" rx="93" ry="24" fill="#41190633"/>
      <path d="M22 38v100a78 23 0 0 0 156 0V38" fill="url(#oak)"/>
      <ellipse cx="100" cy="38" rx="78" ry="23" fill="#4a2614" stroke="#d09c64" stroke-width="5"/>
      ${[38,131].map(h => `<path d="M22 ${h}a78 23 0 0 0 156 0v9a78 23 0 0 1-156 0Z" fill="url(#hoop)"/>`).join('')}
      <path d="M55 57v100q45 10 90 0V57q-45 10-90 0" fill="#361d11"/>
      ${level ? `<path d="M55 ${y+17}v${100*level}q45 10 90 0v-${100*level}Z" fill="url(#corn)"/>
      <ellipse cx="100" cy="${y+17}" rx="45" ry="6" fill="#ffda75"/>` : ''}
      ${level === 1 ? '<ellipse cx="100" cy="38" rx="75" ry="20" fill="url(#corn)"/>' : ''}
    </svg>
    <div><small>${poured} of 16 sextarii poured</small>
    <p aria-live="polite">${overflow ? overflow + ' sextarii spilled. ' : ''}${result}</p>
    <div class="grain-row">${level < 1 ? [1,4,8].map(n => button('pour-' + n, `${ico('sextarius', 20)} +${n}`, poured+n > 16 ? 'disabled' : '')).join('') : button('pour-0','Empty it')}</div></div>
  </article>`;
}

export function createInquest({ visit, cue, clock, world, issue, paint }) {
  const dialog = document.createElement('dialog');
  dialog.id = 'inquest';
  dialog.setAttribute('aria-labelledby', 'grain-title');
  document.documentElement.style.setProperty('--art', 'url(' + painting + ')');
  document.body.append(dialog);
  const trail = document.createElement('button');
  trail.id = 'grain-trail';
  trail.hidden = true;
  trail.dataset.action = 'inquest';
  document.body.append(trail);
  let poured, quantitiesOrder, file, clues, verdict, amount, finding, ruling, total, round, order, field, previous;

  let campaign, selected, current;

  // Progress belongs to the campaign. Pouring, an unsigned estimate and the
  // open page are working notes and can be changed without another booking.
  function sync() {
    const w = world?.();
    const page = inquestView(w, w === campaign ? selected : undefined);
    if (!page) { if (campaign) reset(); return null; }
    if (w !== campaign || current !== page.round) {
      amount = finding = ruling = null;
      poured = 0;
      quantitiesOrder = [14, 16, 18];
      field = false;
      trail.hidden = true;
      previous = '';
    }
    campaign = w;
    current = selected = round = page.round;
    ({ file, clues, verdict, total } = page);
    if (verdict !== null) ({ amount, ruling } = page);
    return page;
  }
  function submit(act, index) {
    if (!campaign) return true;
    const cmd = { type: 'polity.inquest', file: round, act, index };
    if (act === 'judge') Object.assign(cmd, { amount, ruling });
    if (issue(cmd).ok) return true;
    show();
    return false;
  }

  function drawCase() {
    file = grainCase(order[round], 2 + Math.floor(Math.random() * 8));
    poured = 0;
    quantitiesOrder = [[16,14,18],[14,16,18],[14,18,16]][Math.floor(Math.random()*3)];
    clues = new Set();
    verdict = amount = finding = ruling = null;
    field = false;
    previous = '';
    trail.hidden = true;
  }
  function reset() {
    campaign = selected = current = undefined;
    order = [0, 1, 2, 3];
    for (let i = 3; i; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    round = total = 0;
    drawCase();
  }
  reset();

  /** A ruling with whom it pleases and whom it angers, if the finding and the figure are right; all of it stands on its card. */
  function verdictOption(w, k, [label, text], blocked) {
    const told = w && foreseen(w, effects(w, round, file, finding, k, true), verdictPoints(file, file.cause, file.size * 16, clues.size)), of = s => listed(told.moves.filter(m => m.key.startsWith('p:') && m.n * s > 0).map(m => nameOf(w, m.key.slice(2)))), glad = told && of(1), cross = told && of(-1);
    return `<span class="pl-do opt"><button type="button" class="cta plain" data-inquest="judge-${k}" ${told ? 'data-foretold' : ''} ${blocked ? 'disabled' : ''}>${label}</button><small>${text}</small>${told ? `<small class="pl-terms"><span>${e([glad && `pleases ${glad}`, cross && `angers ${cross}`].filter(Boolean).join(' · '))}</span><button type="button" class="pl-tell" data-about="here" aria-label="All that comes of it">${ico('info', 16)}</button></small>${foretold(w, told, label)}` : ''}</span>`;
  }
  /** What the evidence that has been seen says of each finding. */
  const marks = j => [['for', 'For it', 1], ['against', 'Against it', -1]].map(([kind, word, side]) => { const list = WITNESSES.filter((_, i) => clues.has(i) && (i || poured >= file.capacity) && speaks(file, i, j) * side > 0); return list.length ? `<span class="${kind}"><span>${word}</span>: ${list.map(x => `<span>${x}</span>`).join(', ')}</span>` : ''; }).join('');
  function show() {
    const page = sync(), blocked = !!page?.reason, w = campaign, done = verdict !== null, correct = verdict === file.cause, points = done ? verdictPoints(file, verdict, amount, clues.size) : 0;
    const party = (part, word) => { const id = page?.parties[part]; return id ? `<button type="button" class="gm-party" data-about="person:${e(id)}">${faceHTML(id, nameOf(w, id), 'small')}<span><b translate="no">${e(nameOf(w, id))}</b><small>${word}</small></span></button>` : `<span class="gm-party"><span><b>${word}</b></span></span>`; };
    const evidence = stations.map(([latin, action, , icon], i) => {
      const read = clues.has(i) || done, text = i === 0 && read && !done && poured < file.capacity ? 'Fill it below, and see how much it takes.' : file.clues[i];
      return button('read-' + i, `${ico(icon, 34)}<span><small lang="la">${latin}</small>${read ? text : `<b>${action}</b>${page ? '<em>One part of the day</em>' : ''}`}</span>`, `class="gm-clue${read ? ' read' : ''}" ${read || blocked ? 'disabled' : ''}`);
    }).join('');
    const sacks = `<div class="gm-sacks" role="img" aria-label="Eight sacks were sold and seven were counted">${Array.from({ length: 8 }, (_, i) => `<i class="${i === 7 ? 'gone' : ''}">${ico('sack', 38)}</i>`).join('')}</div>`;
    const units = `<div class="gm-units"><button type="button" data-about="unit:modius">${ico('modius', 34)}<span><b>1 modius</b><small>a bucket of grain</small></span></button><span aria-hidden="true">=</span><button type="button" data-about="unit:sextarius">${ico('sextarius', 34)}<span><b>16 sextarii</b><small>large cups</small></span></button></div>`;
    const settle = () => `<h3>What happened to the sack?</h3><div class="gm-findings">${findings.map(([icon, name], i) => button('find-' + i, `${ico(icon, 30)}<span><b>${name}</b><span class="gm-marks">${marks(i)}</span></span>`, `aria-pressed="${finding === i}"`)).join('')}</div>
        <h3>How much is missing?</h3><div class="gm-amounts">${quantitiesOrder.map(n => button('amount-' + n, `<b>${n * file.size}</b> sextarii`, `aria-pressed="${amount === n * file.size}"`)).join('')}<p>${file.full} modii were sold, and ${file.sound} were counted.</p></div>
        <h3>What do you rule?</h3>${finding === null || !amount || !clues.size ? `<p class="gm-wait">${!clues.size ? 'Look at one piece of evidence first.' : finding === null ? 'First say what happened.' : 'First say how much is missing.'}</p>` : `<div class="pl-choices">${Object.entries(rulings[finding]).map(([k, ruling]) => verdictOption(page && w, k, ruling, blocked)).join('')}</div>`}`;
    const contrary = done && !correct ? stations.map((s, i) => [s, i]).filter(([, i]) => speaks(file, i, verdict) < 0) : [];
    const result = () => `<article class="gm-result ${correct ? 'held' : 'fell'}"><small>${correct ? 'Your finding holds' : 'Your finding is overturned'}</small>${laurels(points)}<h3>${findings[file.cause][1]}</h3><p>${findings[file.cause][2]}</p>
        ${correct ? '' : `<p><span>You had found: “${findings[verdict][1]}”.</span> <span>Against it stood:</span></p><ul>${contrary.map(([[, , , icon], i]) => `<li>${ico(icon, 24)}<span>${file.clues[i]}${clues.has(i) ? '' : ' <small>You had not looked.</small>'}</span></li>`).join('')}</ul>`}
        <p>${file.full} − ${file.sound} = ${file.size} modii. ${file.size} × 16 = <b>${file.size * 16} sextarii</b>.${amount === file.size * 16 ? '' : ` You had written ${amount}.`}</p>
        ${ruling ? `<p><b>${rulings[verdict][ruling][0]}.</b></p>` : ''}${page && ruling ? `<p>${changedHTML(w, { ...foreseen(w, effects(w, round, file, verdict, ruling, correct), page.standing), parts: 0 })}</p>` : ''}
        ${page && round === 3 ? button('close', 'Close the accounts', 'class="seal"') : button('next', round === 3 ? 'New series' : 'The next sale →', 'class="seal"')}</article>`;
    dialog.innerHTML = `<header><small lang="la">Horreum</small><h2 id="grain-title">The short measure</h2><nav class="gm-files" aria-label="The four sales">${serial.map((n, i) => page ? button('file-' + i, `<b>${n}</b>${laurels(page.scores[i])}`, `aria-pressed="${i === round}" ${i > page.next ? 'disabled' : ''}`) : `<span class="${i === round ? 'on' : ''}"><b>${n}</b></span>`).join('')}</nav>${button('close', ico('close', 24), 'aria-label="Close casebook" class="gm-close"')}</header>
      <section><div data-business-clock></div>
      <div class="gm-claim">${party('seller', 'The seller')}<p><span>Sold eight sacks, with ${file.size} modii in each.</span></p>${sacks}<p><span>Seven were counted by</span></p>${party('buyer', 'The buyer')}</div>${units}
      ${blocked && !done ? `<p role="status" class="gm-wait">${page.reason}</p>` : ''}${done ? result() : ''}
      <div class="gm-head"><h3>The evidence</h3><button type="button" class="gm-key" data-about="case:laurels" aria-label="How the laurels are won">${laurels(3)}</button>${done ? '' : button('visit', `${ico('walk', 22)}${field ? 'Go back to the search' : 'Look for it in the store'}`, 'class="gm-visit"')}</div><p id="grain-help" role="status"></p><div class="gm-clues">${evidence}</div>
      ${!done && clues.has(0) ? vessel(file, poured) : ''}${done ? '' : settle()}
      <footer><button type="button" class="sure partly" data-about="case:measure" aria-label="What this rests on"><i class="pl-dot partly" aria-hidden="true"></i></button></footer></section>`;
    clock?.(); paint?.(dialog);
    if (!dialog.open) { dialog.showModal(); dialog.scrollTop = 0; }
  }
  /** Opens the page: at the sale that somebody has come about, if there is one, else where you left off. */
  function open(sale) { if (sale !== undefined) { campaign = world?.(); selected = sale; } show(); }
  dialog.addEventListener('civic-time', () => {
    if (!dialog.open || !campaign) return;
    const top = dialog.scrollTop, focus = document.activeElement?.dataset;
    show();
    dialog.scrollTop = top;
    const key = focus?.clock ? 'clock' : 'inquest';
    if (focus?.[key]) dialog.querySelector(`[data-${key}="${focus[key]}"]`)?.focus({ preventScroll: true });
  });
  dialog.addEventListener('click', event => {
    event.stopPropagation();
    const cmd = event.target.closest('button')?.dataset.inquest;
    if (!cmd) return;
    if (cmd === 'close') return dialog.close();
    if (cmd === 'visit') {
      if (!visit()) {
        dialog.querySelector('#grain-help').textContent = 'There is no finished store to walk into. All the evidence is here.';
        return;
      }
      field = true; previous = ''; dialog.close(); return;
    }
    const [action, n] = cmd.split('-');
    if (action === 'read') {
      if (!submit('read', +n)) return;
      clues.add(+n);
    }
    if (action === 'file') selected = +n;
    if (action === 'pour') poured = +n ? Math.min(16, poured + Number(n)) : 0;
    if (action === 'amount') amount = +n * file.size;
    if (action === 'find') { finding = +n; ruling = null; }
    if (action === 'judge') {
      ruling = n;
      if (!submit('judge', finding)) return;
      verdict = finding;
      total += verdictPoints(file, verdict, amount, clues.size);
      field = false; trail.hidden = true;
    }
    if (cmd === 'next') {
      if (campaign) selected = round + 1;
      else if (++round === 4) reset(); else drawCase();
    }
    cue(action, +n);
    const scroll = dialog.scrollTop;
    show();
    const jump = action === 'judge' || action === 'file' || cmd === 'next';
    dialog.scrollTop = jump ? 0 : scroll;
    if (action === 'pour' || cmd === 'read-0') {
      dialog.querySelector('.grain-test').scrollIntoView({block:'nearest'});
      const buttons = dialog.querySelector('.grain-test');
      (buttons.querySelector('[data-inquest="' + cmd + '"]:enabled') || buttons.querySelector('button:enabled')).focus({preventScroll:true});
      return;
    }
    const focus = jump ? 'button' : action === 'read' ? '.gm-clues button:enabled, [data-inquest^="find-"]' : `[data-inquest="${cmd}"]`;
    dialog.querySelector(focus)?.focus({ preventScroll: true });
  });

  function inspect(title) {
    if (!field || trail.hidden) return false;
    const index = stations.findIndex(([label]) => label === title);
    if (index < 0) return false;
    if (!clues.has(index) && !submit('read', index)) return true;
    clues.add(index);
    cue();
    show();
    if (index === 0) dialog.querySelector('.grain-test').scrollIntoView({block:'nearest'});
    return true;
  }

  function track(at) {
    const away = !field || at?.indoors?.type !== 'horreum'; if (trail.hidden !== away) trail.hidden = away; if (away) return;
    const target = stations.findIndex(([title]) => title === at.seen?.title);
    const key = target + '/' + clues.size;
    if (previous === key) return;
    previous = key;
    const next = stations.findIndex((_, i) => !clues.has(i));
    const hint = target >= 0 ? (clues.has(target) ? 'Look again' : stations[target][1] + (campaign ? ' · 1 part of the day' : ''))
      : next < 0 ? 'You have seen everything' : stations[next][2];
    trail.innerHTML = `<small>The short measure · ${clues.size} of 4</small>${hint}`;
  }
  return { open, reset, track, inspect };
}
