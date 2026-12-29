import { escapeHTML } from './view.js';
import { inquestView } from './polity/inquest.js';
import painting from './inspection-art.js';
import { grainCase, findings, stations, verdictPoints } from './grain-case.js';

const button = (cmd, name, extra = '') => `<button type="button" data-inquest="${cmd}" ${extra}>${name}</button>`;
const serial = ['I', 'II', 'III', 'IV'];
export const inquestBanner = `<button class="grain-banner" data-action="inquest"><small>Field case · Horreum</small><strong>The short measure</strong><span>Investigate a grain shortage →</span></button>`;

// A cutaway shows the rise of the grain, never the hidden floor beneath it.
function vessel(file, poured) {
  const capacity = file.capacity;
  const level = Math.min(1, poured / capacity);
  const y = 138 - level * 100;
  const overflow = Math.max(0, poured - capacity);
  const result = level === 1 ? file.clues[0] : 'Fill to the rim. Count only the grain that stays in the vessel.';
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
    <div><small>Test the supplier’s vessel · ${poured} / 16 poured</small>
    <p aria-live="polite">${overflow ? overflow + ' sextarii spilled. ' : ''}${result}</p>
    <div class="grain-row">${level < 1 ? [1,4,8].map(n => button('pour-' + n, '+' + n, poured+n > 16 ? 'disabled' : '')).join('') + ' sextarii' : button('pour-0','Empty and try again')}</div></div>
  </article>`;
}

export function createInquest({ visit, cue, clock, world, issue }) {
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
  let poured, quantitiesOrder, file, clues, verdict, amount, total, round, order, field, previous;

  let campaign, selected, current;

  // Progress belongs to the campaign. Pouring, an unsigned estimate and the
  // open page are working notes and can be changed without another booking.
  function sync() {
    const w = world?.();
    const page = inquestView(w, w === campaign ? selected : undefined);
    if (!page) { if (campaign) reset(); return null; }
    if (w !== campaign || current !== page.round) {
      amount = null;
      poured = 0;
      quantitiesOrder = [14, 16, 18];
      field = false;
      trail.hidden = true;
      previous = '';
    }
    campaign = w;
    current = selected = round = page.round;
    ({ file, clues, verdict, total } = page);
    if (verdict !== null) amount = page.amount;
    return page;
  }
  function submit(act, index) {
    if (!campaign) return true;
    const cmd = { type: 'polity.inquest', file: round, act, index };
    if (act === 'judge') cmd.amount = amount;
    if (issue(cmd).ok) return true;
    show();
    return false;
  }

  function drawCase() {
    file = grainCase(order[round], 2 + Math.floor(Math.random() * 8));
    poured = 0;
    quantitiesOrder = [[16,14,18],[14,16,18],[14,18,16]][Math.floor(Math.random()*3)];
    clues = new Set();
    verdict = amount = null;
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

  function show() {
    const page = sync(), blocked = !!page?.reason;
    const done = verdict !== null, correct = verdict === file.cause;
    const points = verdictPoints(file, verdict, amount, clues.size);
    const evidence = stations.map(([latin, action], i) => {
      const read = clues.has(i);
      if (i === 0 && read && !done) return button('read-0', '<small>I · Trutina et modius</small>See the vessel below ↓', 'disabled');
      return button('read-' + i, `<small>${serial[i]} · ${latin}</small>${read || done ? file.clues[i] : action + ' →'}`, read || done || blocked ? 'disabled' : '');
    }).join('');
    const quantities = quantitiesOrder.map(n => button('amount-' + n, n * file.size + ' sextarii', 'aria-pressed="' + (amount === n * file.size) + '"')).join('');
    dialog.innerHTML = `<header><small>Horreum · File ${serial[round]} of IV · ${total} / 12 laurels</small>
      <h2 id="grain-title">The short measure</h2>${button('close', '×', 'aria-label="Close casebook"')}</header>
      <section>
      <div data-business-clock></div>
      ${page ? `<p><b>${escapeHTML(page.district ?? 'Household accounts')}</b> · ${page.context}</p>
        <div class="grain-row">${serial.map((n, i) => button('file-' + i, 'File ' + n, i === round ? 'aria-pressed="true" disabled' : i > page.next ? 'disabled' : '')).join('')}</div>
        ${done ? '' : `<p>New evidence and a verdict each take one part of your day. Review and calculation are free.</p>
          ${blocked ? `<p role="status">${page.reason}</p>` : ''}`}` : ''}
      <p class="grain-lead">“Eight loads of <b>${file.size} modii</b> each,” swears the supplier. The clerk claims <b>${file.full}</b>. Your men find only <b>${file.sound}</b> sound modii.</p>
      ${done ? `<article><small>${correct ? 'Case solved' : 'Verdict overturned'} · +${points} / 3 laurels</small>
        <h3>${findings[file.cause][1]}</h3><p>${findings[file.cause][2]}</p>
        <p>You chose “${findings[verdict][0]}” and ${amount} sextarii. The gap was ${file.full} − ${file.sound} = ${file.size} modii, or <b>${file.size * 16} sextarii</b>.</p>
        ${round === 3 ? `<h3>${total >= 10 ? page ? 'Trusted by the grain sellers' : 'Keeper of the public standard' : total >= 6 ? 'Trusted clerk' : 'Apprentice'} · ${total}/12</h3>` : ''}
        ${page ? `<p>Standing ${page.standing > 0 ? '+' : ''}${page.standing} · Filed in your household’s accounts.</p>` : ''}
        ${page && round === 3 ? button('close', 'Close the accounts', 'class="seal"') : button('next', round === 3 ? 'New series' : 'Next file →', 'class="seal"')}</article>` :
      `<div class="grain-row">${button('visit', field ? 'Return to the search' : 'Search the granary yourself', 'class="seal"')}<span>Or inspect records below · ${clues.size}/4 examined</span></div>
        <p id="grain-help">Earn a laurel for the right verdict, another for the right quantity and one for solving with two clues or fewer. ${page ? 'Gain that many points of standing for a correct finding. An overturned finding costs two.' : ''}</p>`}
      <div class="grain-grid">${evidence}</div>
      ${!done && clues.has(0) ? vessel(file, poured) : ''}
      ${done ? '' : `<h3>How much is missing?</h3><div class="grain-row">${quantities}</div>
        <h3>Seal your verdict</h3><div class="grain-grid">${findings.map(([label], i) => button('judge-' + i, label, amount && clues.size && !blocked ? '' : 'disabled')).join('')}</div>
        ${amount && clues.size ? '' : '<p>Inspect at least one clue and select a quantity to rule.</p>'}`}
      <footer>One modius holds 16 sextarii (about 8.7 litres). Weight varies with grain and moisture. <i>Volusius Maecianus, Distributio</i> (later Roman metrology) · <i>Varro, On Agriculture</i> 1.57 on storage. ${page ? 'Fictional private accounts. We use Roman measures for comparison across communities.' : 'Fictional exercises, scored for this session only.'}</footer>
      </section>`;
    clock?.();
    if (!dialog.open) { dialog.showModal(); dialog.scrollTop = 0; }
  }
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
        dialog.querySelector('#grain-help').textContent = 'A visit needs a completed storehouse in a local 3D town. All evidence is available here.';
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
    if (action === 'judge') {
      if (!submit('judge', +n)) return;
      verdict = +n;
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
    const focus = jump ? 'button' : action === 'read' ? '.grain-grid button:enabled, [data-inquest^="amount-"]' : '[aria-pressed="true"]';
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
    const hint = target >= 0 ? 'Click · ' + (clues.has(target) ? 'Review clue' : stations[target][1] + (campaign ? ' · 1 part' : ''))
      : next < 0 ? 'All evidence collected' : 'Find and click · ' + stations[next][2];
    trail.innerHTML = `<small>Casebook · ${clues.size}/4 · Open to rule</small>${hint}`;
  }
  return { show, reset, track, inspect };
}
