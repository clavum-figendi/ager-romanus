// How the game is learnt, on its pages: the choice of how much is to be explained, the invitation to a hint, the list of what there
// is to know under “How to play”, the page at the end of the first days, and the settlers’ conditions on the People page. HTML only.
import { firstLines } from './polity-ui.js';
import { link } from './about.js';
import { basis } from './surety.js';
import { tracesHTML } from './traces-ui.js';
import { entry } from './polity/entries.js';
import { nameOf, personOf } from './polity/state.js';
import { toldOf } from './polity/tales.js';
import { ico } from './icons.js';
import { escapeHTML as e } from './view.js';
import { CHAPTERS } from './hints.js';
import { settlerConditions, daysToSettlers } from './town-feedback.js';

/** How much is explained: every step and why, only where to press, or no more than what is wanted. */
export const LEVELS = Object.freeze({
  full: { icon: 'howto', name: 'Every step', text: 'What to press next, and why. For a first time.' },
  short: { icon: 'target', name: 'Where to press', text: 'The light and the hand, and few words.' },
  goal: { icon: 'milestone', name: 'Only what is wanted', text: 'You are told the aim. The way is yours to find.' }
});
export const levelOf = settings => Object.hasOwn(LEVELS, settings.hints) ? settings.hints : 'goal';

/** The question before the first campaign of all: how much is to be explained. `town`: the one that was chosen, for whoever wants to go there at once. */
export function levelsHTML(town) {
  return `<header><span class="lv-mark">${ico('laurel', 40)}</span><h2 id="levels-title">How much shall we explain?</h2><p>The first days are a short story at Cosa: ten minutes, and you have done everything once.</p></header>
   <div class="lv-cards">${Object.entries(LEVELS).map(([id, l], i) => `<button type="button" class="lv-card" data-level="${id}">${ico(l.icon, 44)}<span><b>${l.name}</b><small>${l.text}</small></span>${i ? '' : '<i>Recommended</i>'}</button>`).join('')}</div>
   <footer>${town ? `<button type="button" class="text-button" data-level="none">Go to ${e(town)} at once</button>` : '<button type="button" class="text-button" data-level="close">Not now</button>'}<small>You can change this at any time in Settings.</small></footer>`;
}

/** The entries behind a chapter: the list points to them and does not say them again. */
const asks = (w, chapter) => w ? `<div class="tags">${chapter.refs.map(ref => [ref, entry(w, ref)]).filter(([, x]) => x).map(([ref, x]) => link(ref, `<span>${e(x.title)}</span>`)).join('')}</div>` : '';
const days = n => `${n} day${n === 1 ? '' : 's'}`;
/** One chapter as a row of pictures: what comes from where, and what it does. */
export const flowHTML = flow => `<ol class="fy-flow">${flow.map(([icon, label]) => `<li>${ico(icon, 28)}<span>${e(label)}</span></li>`).join('')}</ol>`;

/**
 * What there is to know, as a list: what has been learnt, how each of it hangs together, and the two ways to try it. `learnt`: the
 * chapters known; `practised`: the mornings done; `shown`: what could be shown in this campaign now; `w`: a governed town, or null.
 */
export function courseHTML(w, { learnt = [], practised = {}, shown = [] } = {}) {
  const offered = new Set();
  return `<ol class="fy-course">${CHAPTERS.map(c => {
    const known = learnt.includes(c.id), practice = c.practice && !offered.has(c.practice) ? (offered.add(c.practice), c.practice) : null;
    return `<li class="${known ? 'done' : ''}"><span class="fy-ico">${ico(c.icon, 32)}${known ? `<i class="fy-check">${ico('check', 16)}</i>` : ''}</span><div><strong>${e(c.title)}</strong><small>${e(c.lesson)} ${basis(c.source, 'inferred')}</small>
     <details class="fy-why"><summary>More about it</summary>${flowHTML(c.flow)}${c.more ? `<p>${e(c.more)}</p>` : ''}${asks(w, c)}</details></div>
     <span class="fy-ways">${shown.includes(c.id) ? `<button type="button" class="fy-practise" data-action="hint-show" data-hint="${c.id}">${ico('eye', 18)}Show me</button>` : ''}${practice ? `<button type="button" class="fy-practise${practised[practice] ? ' done' : ''}" data-action="lesson" data-lesson="${practice}">${ico(practised[practice] ? 'check' : 'target', 18)}Practise</button>` : ''}</span></li>`;
  }).join('')}</ol>`;
}

/** Who you are and what is yours to decide, for the briefing before the first day. Plain text lines. */
export const stakesLines = w => w.constitution ? firstLines(w) : [];

/** The end of the first days: what has come of them, and where to go now. `town`: the one that was chosen before, if it is another. */
export function endingHTML(w, town = '') {
  const man = personOf(w, toldOf(w, 'newcomer-water')?.who), vote = w.constitution.votes.findLast(v => v.purpose === 'water' && v.passed), against = vote?.names.find(n => n.side < 0 && personOf(w, n.person));
  return `<header><span class="lv-mark">${ico('laurel', 40)}</span><h2 id="levels-title">That is how it goes</h2><p>Somebody asks, the council votes, a builder digs, and a street has water. Everything else here is a variation on it, with worse people.</p>
    ${man ? `<p>${e(man.name)} will remember it.${against ? ` So will ${e(nameOf(w, against.person))}, who spoke against it.` : ''}</p>` : ''}</header>
   <section class="lv-left"><h3>What you have left behind</h3>${tracesHTML(w, 3)}</section>
   <div class="lv-ways">${town ? `<button type="button" class="cta" data-level="on">${ico('forward', 22)}On to ${e(town)}</button>` : ''}<button type="button" class="cta${town ? ' plain' : ''}" data-level="stay">${ico('laurel', 22)}Stay at Cosa</button></div>
   <footer><button type="button" class="text-button" data-level="menu">Back to the title page</button><small>From now on I shall say a word when something new comes up, and only once.</small></footer>`;
}

/** Why the town grows or does not: the five conditions as they stand today, and what decides the size of a party. */
export function settlersHTML(w) {
  const list = settlerConditions(w), open = list.filter(c => !c.met).length;
  return `<section class="settlers"><h3>What brings settlers</h3><p>Families come in one party a season, on the quarter day, and only if all five of these hold. The next is in ${days(daysToSettlers(w))}: <strong>${open ? `${open} of 5 still missing` : 'all five hold'}</strong>.</p>
   <ul>${list.map(c => `<li class="${c.met ? 'met' : 'open'}">${ico(c.met ? 'check' : c.icon, 22)}<div><strong>${e(c.title)}</strong><span>${e(c.now)}</span>${c.met ? '' : `<small>${e(c.help)}</small>`}</div></li>`).join('')}</ul>
   <p>${w.constitution ? 'What is said of the town decides how many come: to a place of bad name almost nobody.' : 'Goodwill decides how many come: the better the three groups speak of you, the larger the party.'} You cannot place houses.${list[0].met ? ` ${e(list[0].help)}` : ''}</p></section>`;
}
