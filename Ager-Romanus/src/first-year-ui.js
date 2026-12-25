// The guide of the first year: the card that stays on the map, the stakes in the briefing and on the Goals page, and
// the settlers' conditions on the People page. HTML only.
import { firstLines } from './polity-ui.js';
import { ico } from './icons.js';
import { escapeHTML as e, outOfOffice, seatOf } from './view.js';
import { CHAPTERS, stakes } from './first-year.js';
import { settlerConditions, daysToSettlers } from './town-feedback.js';

const days = n => `${n} day${n === 1 ? '' : 's'}`;
/** One flow of the town as a row of pictures: what comes from where, and what it does. */
const flowHTML = flow => `<ol class="fy-flow">${flow.map(([icon, label]) => `<li>${ico(icon, 24)}<span>${e(label)}</span></li>`).join('')}</ol>`;

/** The days left and the goodwill of the three groups, on one line. */
function stakesLine(w) {
  const s = stakes(w); if (!s) return '';
  return `<p class="fy-stakes" title="${e(s.groups.map(g => `${g.name} ${g.support}%`).join(' · '))}">${ico('laurel', 16)}<span>${s.appointed ? 'Review' : 'Vote'} in ${days(s.days)}</span><span class="fy-good" aria-label="${e(`Goodwill: ${s.groups.map(g => `${g.name} ${g.support}`).join(', ')}`)}">${s.groups.map(g => `${ico(g.icon, 16)}<b>${g.support}</b>`).join('')}</span></p>`;
}

/**
 * The guide's card. `now` is the open step (first-year.js currentStep), `ground` what it marks on the map, `paused`
 * whether the calendar rests; `compact` leaves the step alone while a tool or a tray needs the room.
 */
export function guideCard(w, now, { ground, paused, compact, folded }) {
  const { chapter, index, step, at } = now, small = compact || folded;
  const button = step.kind === 'time' ? paused ? `<button class="fy-go" data-action="guide-time">${ico('play', 20)}Let time run</button>` : `<p class="fy-wait">${ico('clepsydra', 18)}Time is running</p>` : `<button class="fy-go" data-action="guide-go">${ico(step.tool ? 'target' : 'forward', 20)}${e(step.label)}</button>`;
  const steps = chapter.steps.map((s, i) => i === at ? `<li class="now" aria-current="step">${ico('target', 18)}<span>${e(step.text(w, ground))}</span></li>` : i < at ? '' : '<li class="next"><i></i></li>').join('');
  return `<header class="fy-head"><span class="fy-ico">${ico(chapter.icon, 30)}</span><span><small>First year · ${index + 1} of ${CHAPTERS.length}</small><strong>${e(chapter.title)}</strong></span><button class="fy-fold" data-action="guide-fold" aria-expanded="${!folded}" aria-label="${folded ? 'Open' : 'Fold'} the guide">${ico('chevron', 18)}</button></header>
   ${small ? '' : flowHTML(chapter.flow)}<ul class="fy-steps">${steps}</ul>${button}
   ${small ? '' : `<details class="fy-why"><summary>Why it matters</summary><p>${e(chapter.lesson)}</p><p class="fy-source">${e(chapter.source)}</p></details>${stakesLine(w)}
   <footer><button data-action="guide-skip">Skip this step</button><button data-action="guide-end">End the guide, open everything</button></footer>`}
   <span class="guide-track" aria-label="Chapter ${index + 1} of ${CHAPTERS.length}">${CHAPTERS.map((c, i) => `<i class="${i < index ? 'done' : i === index ? 'now' : ''}" title="${e(c.title)}"></i>`).join('')}</span>`;
}

/** What is at stake, for the briefing before the first day. Plain text lines. */
export function stakesLines(w) {
  if (w.constitution) return firstLines(w);
  const s = stakes(w); if (!s) return [];
  const powers = 'public money, works and taxes';
  return [
    `You are ${s.name}, and for ${days(s.days)} you decide over the town’s ${powers}.`,
    s.appointed ? `Then the commander reviews your service. If the people, the landowners and the priests think little of you, he recalls you.`
      : `Then the town votes. Common households, landowners and priests each weigh what you did for them.${s.rival ? ` ${s.rival} is the strongest of those who want your seat.` : ''} Lose, and the winner takes your place.`,
  ];
}

/** The guided year on the Goals page: where one stands, what each chapter opened and what is still to come. */
export function yearPanel(w, now) {
  const s = stakes(w), index = now?.index ?? CHAPTERS.length;
  return `<section class="fy-panel"><h3>Your first year</h3>${s ? `<p>${s.appointed ? 'The commander reviews your service' : 'The town votes'} in ${days(s.days)}. Today: <strong>${e(s.outlook)}</strong>.</p><ul class="fy-groups">${s.groups.map(g => `<li><span>${e(g.name)}</span><i style="--share:${g.support}%"></i><b>${g.support}</b></li>`).join('')}</ul>` : ''}
   <ol class="fy-chapters">${CHAPTERS.map((c, i) => `<li class="${i < index ? 'done' : i === index ? 'now' : ''}">${ico(i < index ? 'check' : c.icon, 24)}<div><strong>${e(c.title)}</strong>${i <= index ? `<small>${e(c.lesson)}</small>` : '<small>Still to come</small>'}</div></li>`).join('')}</ol>
   <p class="fine-print">${e(CHAPTERS.at(-1).source)}</p></section>`;
}

/** The end of the guided year, above the goals of the whole term: how one was judged, and what is open now. */
export function yearVerdict(w) {
  const out = outOfOffice(w), seat = seatOf(w), s = stakes(w), judge = s?.appointed ? 'The commander' : 'The town', poll = w.society.elections.find(p => p.office === seat?.id), own = poll?.ballots.find(b => b.actor === w.society.player);
  return `<section class="verdict-card fy-verdict${out ? '' : ' kept'}">${ico('laurel', 34)}<div><strong>${out ? 'Your first year is over, and another holds your seat' : 'Your first year is over, and you keep your seat'}</strong>
   <p>${out ? `${judge} chose another. You keep your house, your estates and your clients, and you can win the seat back in ${days(s.days)}.` : `${judge} ${s?.appointed ? 'is content with your service' : 'has chosen you again'}${own ? `, with ${own.votes.toLocaleString('en')} votes` : ''}.`}</p>
   <p>Everything is open now: trade by sea, market day, the peoples on your borders, the crafts and the great public buildings. Below are the goals of your whole term.</p></div></section>`;
}

/** Why the town grows or does not: the five conditions as they stand today, and what decides the size of a party. */
export function settlersHTML(w) {
  const list = settlerConditions(w), open = list.filter(c => !c.met).length;
  return `<section class="settlers"><h3>What brings settlers</h3><p>Families come in one party a season, on the quarter day, and only if all five of these hold. The next is in ${days(daysToSettlers(w))}: <strong>${open ? `${open} of 5 still missing` : 'all five hold'}</strong>.</p>
   <ul>${list.map(c => `<li class="${c.met ? 'met' : 'open'}">${ico(c.met ? 'check' : c.icon, 22)}<div><strong>${e(c.title)}</strong><span>${e(c.now)}</span>${c.met ? '' : `<small>${e(c.help)}</small>`}</div></li>`).join('')}</ul>
   <p>Goodwill decides how many come: the better the three groups speak of you, the larger the party. You cannot place houses. ${e(list[0].help)}</p></section>`;
}
