// Title-screen lesson ladder, the on-map goals card and the Goals panel. HTML only; progress is
// a client preference store, never campaign state.
import { mandates, pledgePanel, pledgeStatus } from './mandates.js';
import { ico } from './icons.js';
import { escapeHTML as e, outOfOffice, passedOver } from './view.js';
import { missingLane, LESSONS, lessonOf, nextLesson, goalStatus, campaignGoals, standing } from './lessons.js';
import { sceneArtURL } from './city-sprites.js';

export const PROGRESS_KEY = 'ager-romanus.progress.v1';
/** Parses the stored progress, tolerating absence or damage. */
export function readProgress(raw) {
  try { const p = JSON.parse(raw ?? '{}'); return { lessons: p.lessons && typeof p.lessons === 'object' ? p.lessons : {}, campaigns: p.campaigns && typeof p.campaigns === 'object' ? p.campaigns : {} }; }
  catch { return { lessons: {}, campaigns: {} }; }
}
export const campaignKey = w => `${w.seed}:${w.options.scenario}` + (w.options.era ? ':' + w.options.era : '');
const REAL_ORDER = ['Ostia', 'Cosa', 'Fregellae', 'Agyrium'];

/** The seven lessons as a numbered sequence, the next one highlighted. */
export function ladderHTML(progress) {
  const next = LESSONS.find(l => !progress.lessons[l.id]);
  // Open for a newcomer; folded away once any lesson is done.
  return `<details class="lesson-ladder" ${Object.keys(progress.lessons).length ? '' : 'open'}><summary>Learn to govern <small>Seven short lessons, then a real town: ${REAL_ORDER.join(' → ')}</small></summary>
   <ol>${LESSONS.map((l, i) => `<li><button class="lesson-step ${progress.lessons[l.id] ? 'done' : ''} ${l === next ? 'next' : ''}" data-action="lesson" data-lesson="${l.id}" aria-label="Lesson ${i + 1}: ${e(l.title)}${progress.lessons[l.id] ? ', completed' : ''}" data-tip="${e(l.teaches)}"><b>${progress.lessons[l.id] ? ico('check', 18) : i + 1}</b><span>${e(l.title)}</span></button></li>`).join('')}</ol></details>`;
}

const checklist = goals => `<ul class="goal-list">${goals.map(g => `<li class="${g.state}">${ico(g.state === 'done' || g.state === 'met' ? 'check' : g.state === 'missed' ? 'cross' : 'target', 18)}<span>${e(g.text)}${g.hint && g.state === 'open' ? `<small>${e(g.hint)}</small>` : ''}</span></li>`).join('')}</ul>`;

/** Goals with their state: done (recorded), met (true now), missed (term over) or open. */
export function goalsFor(w, ui, progress) {
  const lesson = lessonOf(w);
  if (lesson) return { kind: 'lesson', lesson, goals: goalStatus(w, lesson.goals, ui).map(g => ({ ...g, text: g.id === 'lane' && !g.met ? g.text + ' · ' + (6 - missingLane(w).length) + ' of 6 connected' : g.text, state: g.met ? 'done' : 'open' })) };
  const plan = campaignGoals(w);
  if (!plan) return null;
  const record = progress.campaigns[campaignKey(w)] ?? {}, deadline = plan.years * 360;
  return { kind: 'campaign', deadline, goals: goalStatus(w, plan.goals, ui).map(g => ({ ...g, state: record[g.id] !== undefined ? 'done' : g.met && w.day <= deadline ? 'met' : w.day > deadline ? 'missed' : 'open' })) };
}

/** Compact card on the map: the lesson checklist, or the term's goals and standing. */
export function goalsCard(w, ui, progress) {
  const set = goalsFor(w, ui, progress), s = standing(w);
  if (set?.kind === 'lesson') {
    const n = set.goals.filter(g => g.state === 'done').length, current = set.goals.find(g => g.state === 'open');
    return `<button class="goals-head" data-panel="goals"><span>Lesson ${LESSONS.indexOf(set.lesson) + 1} · ${e(set.lesson.title)}</span><b>${n}/${set.goals.length}</b></button>${checklist(set.goals.map(g => ({ ...g, hint: g === current ? g.hint : '' })))}`;
  }
  const done = set ? set.goals.filter(g => g.state === 'done' || g.state === 'met').length : 0;
  const record = progress.campaigns[campaignKey(w)] ?? {};
  const pledge = record.verdict ?? (record.pledge && w.settlement ? pledgeStatus(w,record.pledge) : null);
  const label = pledge ? (pledge.kept ? '✓ ' : '') + pledge.name : 'Choose a promise';
  const link = set && mandates[w.options.scenario] && w.settlement && w.options.information !== 'strict' && (pledge || w.day < set.deadline) ? `<button class="promise" data-panel="goals">${ico('laurel',16)}${e(label)}</button>` : '';
  return `<button class="goals-head compact" data-panel="goals">${ico('target', 22)}<span>${set ? `Goals ${done}/${set.goals.length} · ` : ''}${e(s.rank)} <b>${s.score}</b></span></button>${link}`;
}

/** The Goals panel: briefing or term goals, with the standing broken down. */
export function goalsPanel(w, ui, progress) {
  const set = goalsFor(w, ui, progress), s = standing(w);
  let head = '';
  if (set?.kind === 'lesson') {
    const next = nextLesson(set.lesson);
    const painting = sceneArtURL(set.lesson.id);
    head = `<div class="lesson-brief">${painting ? `<img class="lesson-painting" src="${painting}" alt="">` : ''}${set.lesson.briefing.map(p => `<p>${e(p)}</p>`).join('')}</div><h3>Goals</h3>${checklist(set.goals)}
     ${set.goals.every(g => g.state === 'done') ? `<p class="lesson-done">${ico('laurel', 22)}${e(set.lesson.success)}</p><div class="button-row">${next ? `<button class="cta" data-action="lesson" data-lesson="${next.id}">Lesson ${LESSONS.indexOf(next) + 1}: ${e(next.title)}</button>` : `<button class="cta" data-action="menu">Choose a real town</button>`}</div>` : ''}`;
  } else if (set) {
    const year = Math.floor(w.day / 360), years = set.deadline / 360;
    head = `<p class="intro">Your campaign runs ${years} years, with a vote every year. ${w.day > set.deadline ? 'It has ended: these are the results.' : `Year ${year + 1} of ${years}.`} A goal counts once it has been reached within those years.</p>${passedOver(w) ? `<div class="verdict-card">${ico('laurel', 34)}<div><strong>Passed over</strong><p>Three votes running the town has chosen another household. Your friends at Rome write that the family should look to its estates. The record below is what your years in office amount to; you may campaign on, watch the town under other hands, or begin again elsewhere.</p><div class="button-row"><button class="secondary" data-panel="society">Campaign on</button><button class="secondary" data-action="menu">Begin again</button></div></div></div>` : ''}${outOfOffice(w) && !passedOver(w) ? `<p class="small">${ico('laurel', 18)} You are out of office. Until you win the next vote you cannot build, spend or tax. <button class="text-button" data-panel="society">Campaign ↗</button></p>` : ''}${checklist(set.goals)}${pledgePanel(w, progress.campaigns[campaignKey(w)] ?? {}, set.deadline)}`;
  }
  // A lesson teaches one thing: the town's standing and its honours wait for a real campaign.
  if (set?.kind === 'lesson') return head;
  return `${head}<h3>Standing · ${e(s.rank)} ${s.score}/100</h3><div class="standing">${s.parts.map(p => `<div><span>${e(p.label)}</span><i style="--share:${(p.points / p.weight * 100).toFixed(0)}%"></i><b>${p.points}/${p.weight}</b></div>`).join('')}</div>
   <p class="fine-print">Standing weighs food access, a year’s growth, health, months of upkeep in the treasury, the condition of public works and faction support. It is a judgement for you; the town keeps its own rules.</p>`;
}
