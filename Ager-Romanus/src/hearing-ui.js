// A private settlement takes place outside the registers. Only the current page
// lives here. Closing it, saving and returning rebuild the same page from play.
import { hearingView, settledHearings } from './polity/hearing.js';
import { freeParts } from './polity/desk.js';
import { personOf } from './polity/state.js';
import { faceHTML, paintFaces } from './face-picture.js';
import { sceneArtURL } from './city-sprites.js';
import { settingPicture } from './campaign-art.js';
import { ico } from './icons.js';
import { inDays } from './polity-ui-kit.js';
import { escapeHTML as e } from './view.js';

const stages = ['Witness', 'Inquiry', 'Terms', 'Return'];
const pictures = {
  boundary: ['lesson-4', 'farm', 'generated-colony'],
  cart: ['office', 'road', 'market'],
  measure: ['granary', 'threshingfloor', 'market'],
  surety: ['census', 'households', 'patron-heir'],
};
const roman = ['I', 'II', 'III', 'IV'];

function picture(w, page) {
  const subject = pictures[page.kind];
  const art = page.step === 4 ? settingPicture(w) : sceneArtURL(subject[page.step - 1]);
  return art || sceneArtURL(subject[0]);
}

const status = (w, page) => page.stage === 'wait' ? 'Return ' + inDays(w, page.due) :
  page.stage === 'end' ? 'Read past judgements' : page.stage === 'return' ? 'They have returned' :
  page.stage === 'witness' ? 'Hear the dispute' : 'Resume the hearing';

/** The same entrance on the desk and at home, with no simulation work in a frame loop. */
export function hearingLink(w, page = hearingView(w)) {
  if (!page) return '';
  return `<button type="button" class="hearing-link" data-action="private-hearing" aria-haspopup="dialog">
    <img alt="" src="${picture(w, page)}">
    <span><small>Private hearing · ${roman[page.number - 1]} / IV</small>
    <strong>${e(page.title)}</strong><span>${status(w, page)} ${ico('forward', 17)}</span></span></button>`;
}

function choiceHTML(choice, i) {
  return `<button type="button" data-hear="${i}" aria-disabled="${!!choice.reason}">
    <b>${roman[i]}</b><span><strong>${e(choice.label)}</strong><small>${e(choice.hint)}</small>
    ${choice.reason ? `<em>${e(choice.reason)}</em>` : ''}</span>
    ${choice.parts ? `<span class="hearing-cost">${ico('clepsydra', 20)} ${choice.parts} part${choice.parts > 1 ? 's' : ''}</span>` : ico('forward', 18)}
  </button>`;
}

function archive(w) {
  const cases = settledHearings(w);
  return `<section class="hearing-book"><h4>Judgements of your house</h4>${cases.map((c, i) =>
    `<details><summary><span>${roman[i]} · ${e(c.title)}</span><b>${c.finding}</b></summary>
      <small>${e(c.day)} · ${e(c.parties)}</small>
      <p><strong>${e(c.terms)}.</strong> ${e(c.evidence)} ${e(c.outcome)}</p>
      ${c.coins ? `<small>Your family paid ${c.coins} coins.</small>` : ''}</details>`).join('')}</section>`;
}

export function hearingHTML(w, page) {
  const speaker = page.speaker && personOf(w, page.speaker);
  const free = freeParts(w);
  const end = page.stage === 'end', wait = page.stage === 'wait';
  return `<div class="hearing-scene">
    <img alt="" src="${picture(w, page)}">
    <div><small>Private hearing · ${roman[page.number - 1]} of IV</small>
    <h2 id="hearing-title">${e(page.title)}</h2>
    <p>${e(page.place)}</p></div>
  </div>
  <div class="hearing-leaf">
    <header><ol aria-label="Progress">${stages.map((s, i) => `<li ${page.step === i + 1 ? 'aria-current="step"' : ''} class="${i < page.step ? 'reached' : ''}">${s}</li>`).join('')}</ol>
    <button type="button" aria-label="Leave hearing" data-leave>${ico('close', 20)}</button></header>
    <div class="hearing-voice">
      ${speaker ? faceHTML(speaker.id, speaker.name) : ''}
      <div>${speaker ? `<small>${e(speaker.name)}</small>` : ''}
      <h3 tabindex="-1">${e(page.heading)}</h3></div>
    </div>
    <p class="hearing-story">${e(page.text)}</p>
    ${page.context ? `<p class="hearing-note">${e(page.context)}</p>` : ''}
    ${end ? archive(w) : page.clues.length ? `<dl>${page.clues.map(c => `<div><dt>${e(c.label)}</dt><dd>${e(c.text)}</dd></div>`).join('')}</dl>` : ''}
    <div class="hearing-prompt"><span>${end ? 'Matter settled' : wait ? 'The agreement' : 'Your word'}</span>
      <span class="hearing-parts">${free} of 4 parts free ${roman.map((_, i) => `<i class="${i < free ? 'free' : ''}"></i>`).join('')}</span>
    </div>
    <div class="hearing-options">${page.choices.map(choiceHTML).join('')}</div>
    <p role="alert" hidden></p>
    ${wait ? `<button type="button" class="cta" data-wait>${ico('play', 20)} Play until they return · ${page.due - w.day} days</button>
    <p class="hearing-note">Life in town continues. Urgent news may interrupt you.</p>` : ''}
    <footer><details><summary>Historical note</summary>
      <p>${e(page.source)} The people and the dispute are invented.</p></details>
      <button type="button" data-leave>${end || wait ? 'Return to town' : 'Leave for now'}</button>
    </footer>
  </div>`;
}

export function showHearing(w, issue, resume) {
  const dialog = document.createElement('dialog');
  dialog.className = 'hearing';
  dialog.setAttribute('aria-labelledby', 'hearing-title');
  document.body.append(dialog);
  dialog.onclose = () => {
    dialog.remove();
    document.querySelector('#world')?.focus({ preventScroll: true });
  };
  function render() {
    const page = hearingView(w);
    if (!page) { dialog.close(); dialog.remove(); return; }
    dialog.innerHTML = hearingHTML(w, page);
    if (!dialog.open) dialog.showModal();
    paintFaces(dialog, w);
    dialog.scrollTop = 0;
    dialog.querySelector('h3').focus({ preventScroll: true });
    const warn = text => {
      const alert = dialog.querySelector('[role=alert]');
      alert.hidden = false;
      alert.textContent = text;
    };
    dialog.querySelectorAll('[data-leave]').forEach(b => b.onclick = () => dialog.close());
    const wait = dialog.querySelector('[data-wait]');
    if (wait) wait.onclick = () => { dialog.close(); resume(); };
    dialog.querySelectorAll('[data-hear]').forEach(b => b.onclick = () => {
      const choice = page.choices[Number(b.dataset.hear)];
      if (choice.reason) { warn(choice.reason); return; }
      const result = issue(choice.command);
      render();
      if (!result.ok && dialog.open) warn(result.message || 'The terms could not be recorded.');
    });
  }
  render();
}
