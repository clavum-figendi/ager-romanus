// The card of the first-year guide, which stays on the map, the guide on the Goals page, and the settlers' conditions on the
// People page. HTML only.
import { firstLines } from './polity-ui.js';
import { why } from './polity-ui-kit.js';
import { entry } from './polity/entries.js';
import { ico } from './icons.js';
import { escapeHTML as e } from './view.js';
import { CHAPTERS } from './first-year.js';
import { settlerConditions, daysToSettlers } from './town-feedback.js';

/** The entries behind a chapter: the guide points to them and does not say them again. */
const asks = (w, chapter) => `<ul class="fy-asks">${chapter.refs.map(ref => `<li>${why(ref, entry(w, ref).title)} ${e(entry(w, ref).title)}</li>`).join('')}</ul>`;
const days = n => `${n} day${n === 1 ? '' : 's'}`;
/** One chapter as a row of pictures: what comes from where, and what it does. */
const flowHTML = flow => `<ol class="fy-flow">${flow.map(([icon, label]) => `<li>${ico(icon, 24)}<span>${e(label)}</span></li>`).join('')}</ol>`;

/**
 * The guide's card. `now` is the open step (first-year.js currentStep), `ground` what it marks on the map, `paused`
 * whether the calendar rests; `compact` leaves the step alone while a tool or a tray needs the room.
 */
export function guideCard(w, now, { ground, paused, compact, folded }) {
  const { chapter, index, step, at } = now, small = compact || folded;
  const button = step.kind === 'time' ? paused ? `<button class="fy-go" data-action="quiet-days">${ico('play', 20)}Let the days pass</button>` : `<p class="fy-wait">${ico('clepsydra', 18)}Time is running</p>` : `<button class="fy-go" data-action="guide-go">${ico(step.tool ? 'target' : 'forward', 20)}${e(step.label)}</button>`;
  const steps = chapter.steps.map((s, i) => i === at ? `<li class="now" aria-current="step">${ico('target', 18)}<span>${e(step.text(w, ground))}</span></li>` : i < at || s.skip?.(w) ? '' : '<li class="next"><i></i></li>').join('');
  return `<header class="fy-head"><span class="fy-ico">${ico(chapter.icon, 30)}</span><span><small>First year · ${index + 1} of ${CHAPTERS.length}</small><strong>${e(chapter.title)}</strong></span><button class="fy-fold" data-action="guide-fold" aria-expanded="${!folded}" aria-label="${folded ? 'Open' : 'Fold'} the guide">${ico('chevron', 18)}</button></header>
   ${small ? '' : flowHTML(chapter.flow)}<ul class="fy-steps">${steps}</ul>${button}
   ${small ? '' : `<details class="fy-why"><summary>Why it matters</summary><p>${e(chapter.lesson)}</p><p class="fy-source">${e(chapter.source)}</p>${asks(w, chapter)}</details>
   <footer><button data-action="guide-skip">Skip this step</button><button data-action="guide-end">End the guide</button></footer>`}
   <span class="guide-track" aria-label="Chapter ${index + 1} of ${CHAPTERS.length}">${CHAPTERS.map((c, i) => `<i class="${i < index ? 'done' : i === index ? 'now' : ''}" title="${e(c.title)}"></i>`).join('')}</span>`;
}

/** The step in one line, at the head of the page that it speaks of: the card on the map would lie behind the page. */
export function guideStrip(world, { step, chapter }, ground = null) { return `<span class="fy-ico">${ico(chapter.icon, 26)}</span><p><b>${e(chapter.title)}.</b> ${e(step.text(world, ground))}</p><button type="button" data-action="guide-skip">Skip</button>`; }

/** Who you are and what is yours to decide, for the briefing before the first day. Plain text lines. */
export const stakesLines = w => w.constitution ? firstLines(w) : [];

/** The guide on the Goals page: what each chapter was about, and what is still to come. */
export function yearPanel(w, now) {
  const index = now?.index ?? CHAPTERS.length;
  return `<section class="fy-panel"><h3>Your first year</h3><ol class="fy-chapters">${CHAPTERS.map((c, i) => `<li class="${i < index ? 'done' : i === index ? 'now' : ''}">${ico(i < index ? 'check' : c.icon, 24)}<div><strong>${e(c.title)}</strong>${i <= index ? `<small>${e(c.lesson)}</small>` : '<small>Still to come</small>'}</div></li>`).join('')}</ol></section>`;
}
/** The end of the guided year, above what one might aim at. */
export const yearVerdict = w => `<section class="verdict-card fy-verdict kept">${ico('laurel', 34)}<div><strong>Your first year is over</strong><p>${w.constitution.polls.length ? 'The town has voted, and you know now how it is done.' : 'Nobody votes here. The man who gave you the post has looked at what you did with it.'} The guide leaves you here. What follows is yours: below is what a life in this town might aim at.</p></div></section>`;

/** Why the town grows or does not: the five conditions as they stand today, and what decides the size of a party. */
export function settlersHTML(w) {
  const list = settlerConditions(w), open = list.filter(c => !c.met).length;
  return `<section class="settlers"><h3>What brings settlers</h3><p>Families come in one party a season, on the quarter day, and only if all five of these hold. The next is in ${days(daysToSettlers(w))}: <strong>${open ? `${open} of 5 still missing` : 'all five hold'}</strong>.</p>
   <ul>${list.map(c => `<li class="${c.met ? 'met' : 'open'}">${ico(c.met ? 'check' : c.icon, 22)}<div><strong>${e(c.title)}</strong><span>${e(c.now)}</span>${c.met ? '' : `<small>${e(c.help)}</small>`}</div></li>`).join('')}</ul>
   <p>${w.constitution ? 'What is said of the town decides how many come: to a place of bad name almost nobody.' : 'Goodwill decides how many come: the better the three groups speak of you, the larger the party.'} You cannot place houses. ${e(list[0].help)}</p></section>`;
}
