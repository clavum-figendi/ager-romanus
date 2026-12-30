// The card of the first-year guide, which stays on the map, the guide on the Goals page, and the settlers' conditions on the
// People page. HTML only.
import { firstLines } from './polity-ui.js';
import { link } from './about.js';
import { basis } from './surety.js';
import { tracesHTML } from './traces-ui.js';
import { faceHTML } from './face-picture.js';
import { entry } from './polity/entries.js';
import { ico } from './icons.js';
import { escapeHTML as e } from './view.js';
import { CHAPTERS, learnt } from './first-year.js';
import { settlerConditions, daysToSettlers } from './town-feedback.js';

/** The entries behind a chapter: the guide points to them and does not say them again. A town that is being founded has no council to tell of yet. */
const asks = (w, chapter) => `<div class="tags">${chapter.refs.map(ref => [ref, entry(w, ref)]).filter(([, x]) => x).map(([ref, x]) => link(ref, `<span>${e(x.title)}</span>`)).join('')}</div>`;
const days = n => `${n} day${n === 1 ? '' : 's'}`;
/** One chapter as a row of pictures: what comes from where, and what it does. */
export const flowHTML = flow => `<ol class="fy-flow">${flow.map(([icon, label]) => `<li>${ico(icon, 28)}<span>${e(label)}</span></li>`).join('')}</ol>`;
/** The one button of a step. `sleep`: what it asks for waits for tomorrow; `idle`: there is nothing to answer yet. */
function button(step, { paused, sleep, idle }) {
  if (sleep) return `<button class="fy-go" data-clock="next">${ico('dawn', 22)}Sleep until tomorrow</button>`;
  if (step.kind === 'time' || idle) return paused ? `<button class="fy-go" data-action="quiet-days">${ico('play', 20)}Let the days pass</button>` : `<p class="fy-wait">${ico('clepsydra', 18)}Time is running</p>`;
  return step.kind === 'see' ? `<button class="fy-go" data-action="guide-seen">${ico('check', 20)}Go on</button>` : `<button class="fy-go" data-action="guide-go">${ico(step.tool ? 'target' : 'forward', 20)}${e(step.label)}</button>`;
}

/**
 * The guide's card: who speaks, one thing to do, why, and folded away how it hangs together. `now` is the open step (first-year.js
 * currentStep), `ground` what it marks on the map, `speaker` your steward, `paused` whether the calendar rests; `compact`
 * leaves the step alone while a tool or a tray needs the room.
 */
export function guideCard(w, now, { ground, speaker, paused, sleep, idle, compact, folded, all }) {
  const { chapter, index, step } = now, small = compact || folded;
  return `<header class="fy-head"><span class="fy-ico">${ico(chapter.icon, 30)}</span><span><small>${index + 1} of ${CHAPTERS.length}</small><strong>${e(chapter.title)}</strong></span><button class="fy-fold" data-action="guide-fold" aria-expanded="${!folded}" aria-label="${folded ? 'Open' : 'Fold'} the guide">${ico('chevron', 18)}</button></header>
   <div class="fy-say">${speaker && !small ? faceHTML(speaker.id, speaker.name, 'small') : ''}<p aria-live="polite">${e(step.text(w, ground))}</p></div>${button(step, { paused, sleep, idle })}
   ${small ? '' : `<p class="fy-lesson">${e(chapter.lesson)} ${basis(chapter.source, 'inferred')}</p><details class="fy-why"><summary>More about it</summary>${flowHTML(chapter.flow)}${chapter.more ? `<p>${e(chapter.more)}</p>` : ''}${asks(w, chapter)}</details>
   <footer><button data-action="guide-skip">Skip this step</button>${all ? '' : '<button data-action="guide-all">Show the whole page</button>'}<button data-action="guide-end">End the guide</button></footer>`}
   <span class="guide-track" aria-label="Chapter ${index + 1} of ${CHAPTERS.length}">${CHAPTERS.map((c, i) => `<i class="${i < index ? 'done' : i === index ? 'now' : ''}" title="${e(c.title)}"></i>`).join('')}</span>`;
}

/** The step in one line, at the head of an open page: the card on the map would lie behind it. `here`: it is done on this page. */
export function guideStrip(world, { step, chapter }, { ground = null, here, paused, sleep, idle }) { return `<span class="fy-ico">${ico(chapter.icon, 26)}</span><p aria-live="polite">${e(here && step.here || step.text(world, ground))}</p>${here && step.kind === 'page' ? button({ ...step, kind: 'see' }, {}) : here && !sleep && !idle && step.kind === 'order' ? '' : button(step, { paused, sleep, idle })}<button type="button" class="fy-skip" data-action="guide-skip">Skip</button>`; }

/** The course as a list: what is done, what is open, and what can be practised by itself on a prepared morning. `practised`: the mornings done already. */
export function courseHTML(guide, now, practised = {}) {
  const offered = new Set();
  return `<ol class="fy-course">${CHAPTERS.map(c => { const state = c === now?.chapter ? 'now' : learnt(guide, c) ? 'done' : '', practice = c.practice && !offered.has(c.practice) ? (offered.add(c.practice), c.practice) : null; return `<li class="${state}"><span class="fy-ico">${ico(c.icon, 32)}${state === 'done' ? `<i class="fy-check">${ico('check', 16)}</i>` : ''}</span><div><strong>${e(c.title)}</strong><small>${e(c.lesson)}</small></div>${practice ? `<button type="button" class="fy-practise${practised[practice] ? ' done' : ''}" data-action="lesson" data-lesson="${practice}">${ico(practised[practice] ? 'check' : 'target', 18)}Practise</button>` : ''}</li>`; }).join('')}</ol>`;
}

/** Who you are and what is yours to decide, for the briefing before the first day. Plain text lines. */
export const stakesLines = w => w.constitution ? firstLines(w) : [];

/** The guide on the Goals page: what each chapter was about, and what is still to come. */
export const yearPanel = (guide, now, practised) => `<section class="fy-panel"><h3>Learning the game</h3>${courseHTML(guide, now, practised)}</section>`;
/** The end of the guided year, above what one might aim at. */
export const yearVerdict = w => `<section class="verdict-card fy-verdict kept">${ico('laurel', 34)}<div><strong>Your first year is over</strong><p>${w.constitution.polls.length ? 'The town has voted.' : 'Whoever gave you the post has looked at what you did with it.'} The guide ends here.</p></div></section><section class="pl-block"><h3>What you have left behind</h3>${tracesHTML(w, 6)}</section>`;

/** Why the town grows or does not: the five conditions as they stand today, and what decides the size of a party. */
export function settlersHTML(w) {
  const list = settlerConditions(w), open = list.filter(c => !c.met).length;
  return `<section class="settlers"><h3>What brings settlers</h3><p>Families come in one party a season, on the quarter day, and only if all five of these hold. The next is in ${days(daysToSettlers(w))}: <strong>${open ? `${open} of 5 still missing` : 'all five hold'}</strong>.</p>
   <ul>${list.map(c => `<li class="${c.met ? 'met' : 'open'}">${ico(c.met ? 'check' : c.icon, 22)}<div><strong>${e(c.title)}</strong><span>${e(c.now)}</span>${c.met ? '' : `<small>${e(c.help)}</small>`}</div></li>`).join('')}</ul>
   <p>${w.constitution ? 'What is said of the town decides how many come: to a place of bad name almost nobody.' : 'Goodwill decides how many come: the better the three groups speak of you, the larger the party.'} You cannot place houses.${list[0].met ? ` ${e(list[0].help)}` : ''}</p></section>`;
}
