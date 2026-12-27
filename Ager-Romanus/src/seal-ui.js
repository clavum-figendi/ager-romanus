import { lessonOf } from './lessons.js';
// A bargain belongs to the family, even if its head happens to hold office.
// The painted table is a view of one offer. The sim alone knows what the lot hides.
import { weigh } from './balance-ui.js';
import { sealView, sealPhase } from './polity/seal.js';
import { freeParts } from './polity/desk.js';
import { faceHTML, paintFaces } from './face-picture.js';
import { sceneArtURL } from './city-sprites.js';
import { CITY_MEDIA } from './city-media.js';
import { escapeHTML as e, number as n, dateLabel } from './view.js';
import { inDays } from './polity-ui-kit.js';
import { ico } from './icons.js';

const pictures = {
  fish: ['fishery','dolphin'], salt: ['saltworks','dolphin'], oil: ['oilpress','amphorae'],
  wine: ['winepress','amphorae'], grain: ['threshingfloor','wheat'], timber: ['forester','horse'],
  wool: ['pasture','bull'], cloth: ['weaver','wreath'], honey: ['market','bee'],
  tools: ['smithy','horse'], amphorae: ['pottery','amphorae'], tiles: ['claypit','star']
};
const seal = good => `<img class="signet" alt="" src="${CITY_MEDIA['seal-' + pictures[good][1]]}">`;
const phaseLabel = { offer: 'A private offer', waiting: 'Under your seal', settled: 'The reckoning' };
const deadline = (w, v) => (v.phase === 'offer' ? 'Offer ends ' : v.phase === 'waiting' ? 'Reckoning ' : 'Next offer ') + inDays(w, v.due);

/** No plate or portrait to unpack on a clock tick. */
export function marketLink(w) {
  const v = sealPhase(w);
  if (!v || v.phase === 'settled' && w.constitution.seals[0].day + 1 < w.day) return '';
  return `<button class="market-call" data-action="under-seal">${ico('amphora',22)}${phaseLabel[v.phase]} <span>›</span></button>`;
}

/** The Day and the opening page share a way in. */
export function invitation(w, brief = false) {
  if (lessonOf(w)) return '';
  const v = sealView(w);
  if (!v) return '';
  return `<button type="button" class="seal-invite" ${brief ? 'data-invite' : 'data-action="under-seal"'}>
    ${seal(v.good)}<span><small>${phaseLabel[v.phase]} · ${e(v.name)}</small>
    <strong>${e(v.title)}</strong></span><i aria-hidden="true">›</i></button>`;
}

function line(item, clue) {
  const act = item.order.act;
  if (item.text) return `<p class="finding" tabindex="-1" data-found-out="${act}"><b>${e(item.label)}</b> ${e(item.text)}</p>`;
  const icon = { inspect:'eye', ask:'people', trust:'coin', test:'amphora', clear:'petition', help:'domus', pass:'walk' }[act];
  return `<button class="${clue ? 'probe' : 'deal'}" data-seal="${act}" ${item.issue ? 'disabled' : ''}>
    ${ico(icon,28)}<span><b>${e(item.label)}</b><small>${e(item.issue ?? item.hint)}</small></span></button>`;
}
const history = (w, records) => records.length ? `
  <details class="seal-book"><summary>Past dealings · ${records.length}</summary>
    ${records.map(r => `<article><b>${e(r.title)} · ${e(r.name)}</b>
    <small>${e(dateLabel(r.day, w.startYearBCE))} · ${r.net > 0 ? '+' : ''}${n(r.net)} coins</small>
    <p>${e(r.decision)} ${e(r.text)}</p></article>`).join('')}</details>` : '';

function table(w, v, canWait) {
  const free = freeParts(w), offer = v.phase === 'offer', settled = v.phase === 'settled';
  const last = v.record[0];
  const checks = v.clues.map(clue => line(clue, true)).join('');
  return `<div class="seal-left">
    <div class="seal-art">
      <img src="${sceneArtURL(pictures[v.good][0])}" alt="">
      <div><small>${e(v.place)} · ${e(dateLabel(w.day,w.startYearBCE))}</small>
      <h2 tabindex="-1" id="seal-title">${e(v.title)}</h2></div>
    </div>
    <div class="seal-pitch">
      <div class="seal-name">${faceHTML(e(v.person), v.name)}<span><b>${e(v.name)}</b><small>${e(v.role)}</small></span></div>
      <p>${e(v.story)}</p>
      ${offer ? `<div class="seal-time"><span>Look into it</span><small>${free} of 4 parts free today</small></div>` : ''}
      <div class="probes">${checks}</div>
      ${offer && v.scale ? v.scale.solved ? `<p class="balanced" tabindex="-1" data-found-out="weigh">Balanced · ${v.scale.bonus} extra coins included if you profit</p>`
        : `<button class="use-scale" data-weigh ${v.scale.issue?'disabled':''}>${ico('council',28)}
          <span><b>Try the balance</b><small>${e(v.scale.issue || 'Earn '+v.scale.bonus+' more coins on a profitable sale')}</small></span><i>›</i></button>` : ''}
    </div>
    </div>
    <div class="seal-right">
      <div class="seal-tools"><span>Under your seal</span><button aria-label="Close bargain" data-back>${ico('close',26)}</button></div>
      <div class="seal-purse">${ico('coin',26)} Family purse <b>${n(v.purse)}</b></div>
      <div class="seal-terms">
        ${offer ? '' : seal(v.good)}
        <h3>${offer ? 'Name your terms' : settled ? 'The reckoning' : 'Sealed until dawn'}</h3>
        <p>${settled ? e(last.decision) + ' ' : ''}${e(v.terms)}</p>
      </div>
      ${offer && last?.day === w.day ? `<div class="prior-deal"><b>${e(last.title)} · ${last.net > 0 ? '+' : ''}${n(last.net)} coins</b> ${e(last.text)}</div>` : ''}
      <div class="seal-options">${v.choices.map(c => line(c, false)).join('')}</div>
      <div class="seal-foot">
        <small>${e(deadline(w,v))}</small>
        ${v.phase === 'waiting' && canWait ? '<button data-next>Wait for dawn · 1 day →</button>' : ''}
        ${!offer && v.person ? `<button data-meet>Speak to ${e(v.name)} →</button>` : ''}
        ${!offer ? '<button data-back>Back to town</button>' : ''}
        ${history(w, v.record.slice(settled ? 1 : 0))}
        <details><summary>Historical note</summary>${e(v.source)}</details>
      </div>
    </div>`;
}

export function hearOffer(w, { issue, canWait, done, sound }) {
  const dialog = document.createElement('dialog');
  dialog.className = 'seal-scene';
  dialog.setAttribute('aria-labelledby', 'seal-title');
  let view;
  function paint(act) {
    view = sealView(w);
    if (!view) return;
    dialog.dataset.phase = view.phase;
    dialog.innerHTML = table(w, view, canWait());
    paintFaces(dialog, w);
    const target = dialog.querySelector(`[data-found-out="${act}"]`) ?? dialog.querySelector('#seal-title');
    target.focus({preventScroll:true});
    if (act) {
      if (view.phase === 'offer') target.scrollIntoView({ block:'nearest' });
      else dialog.scrollTop = 0;
    }
  }
  dialog.onclick = event => {
    const b = event.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-meet')) dialog.close('meet');
    if (b.hasAttribute('data-weigh')) {
      weigh(dialog, view, {
        sound,
        certify(order) { if (issue(order).ok) paint('weigh'); },
        back() { paint(); dialog.querySelector('[data-weigh]').focus(); }
      });
      return;
    }
    if (b.hasAttribute('data-back')) dialog.close();
    if (b.hasAttribute('data-next')) dialog.close('wait');
    const act = b.dataset.seal;
    if (!act || b.disabled) return;
    const item = [...view.clues, ...view.choices].find(x => x.order.act === act);
    if (item && !item.text && !item.issue && issue(item.order).ok) paint(act);
  };
  dialog.onclose = () => {
    dialog.remove();
    document.body.classList.remove('staged');
    done(dialog.returnValue === 'wait', dialog.returnValue === 'meet' && view.person);
  };
  document.body.append(dialog);
  paint();
  if (!view) { dialog.remove(); done(false); return; }
  document.body.classList.add('staged');
  dialog.showModal();
  dialog.querySelector('#seal-title').focus({preventScroll:true});
}
