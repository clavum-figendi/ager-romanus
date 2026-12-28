// Title-screen lesson ladder, the on-map goals card and the Goals panel. HTML only; progress is
// a client preference store, never campaign state.
import { tally } from './number-words.js';
import {remembrance,titulus,titulusMeaning,fateOf} from './town-fates.js';
import {appointed,hearing} from './civic-year.js';
import {streetCase} from './street-business.js';
import {hearingPanel} from './civic-ui.js';
import { mandates, pledgePanel, pledgeStatus } from './mandates.js';
import { ico } from './icons.js';
import { foodSummary, escapeHTML as e, outOfOffice, passedOver } from './view.js';
import { LESSONS, lessonOf, nextLesson, goalStatus, campaignGoals, standing } from './lessons.js';
import { sceneArtURL } from './city-sprites.js';
import { AIMS } from './signs.js';
import { aimBar, helpTag } from './about.js';
import { aimsFor } from './polity/aims.js';
import { CHAPTERS, readGuide } from './first-year.js';

export const PROGRESS_KEY = 'ager-romanus.progress.v1';
/** Parses the stored progress, tolerating absence or damage. */
export function readProgress(raw) {
  const record = v => v && typeof v === 'object' ? v : {};
  try {
    const p = JSON.parse(raw ?? '{}'), guides = Object.entries(record(p.guides)).map(([k, g]) => [k, readGuide(g)]).filter(([, g]) => g);
    return { lessons: record(p.lessons), campaigns: record(p.campaigns), guides: Object.fromEntries(guides) };
  }
  catch { return { lessons: {}, campaigns: {}, guides: {} }; }
}
export const campaignKey = w => `${w.seed}:${w.options.scenario}` + (w.options.era ? ':' + w.options.era : '')+(w.civic?':civic:'+w.contentHash:'');

/** The lessons as a numbered sequence, the next one highlighted. */
export function ladderHTML(progress) {
  const next = LESSONS.find(l => !progress.lessons[l.id]);
  // The ladder opens over the campaign painting.
  return `<details class="lesson-ladder"><summary>Learn to govern</summary><div class="ladder-body"><button class="cta" data-action="learn">${ico('laurel', 24)}Your first year at Cosa, step by step</button><p>Or practise one thing on a prepared morning:</p>
   <ol>${LESSONS.map((l, i) => `<li><button class="lesson-step ${progress.lessons[l.id] ? 'done' : ''} ${l === next ? 'next' : ''}" data-action="lesson" data-lesson="${l.id}" aria-label="Lesson ${i + 1}: ${e(l.title)}${progress.lessons[l.id] ? ', completed' : ''}" data-tip="${e(l.teaches)}"><b>${ico(progress.lessons[l.id] ? 'check' : CHAPTERS.findLast(c => c.practice === l.id)?.icon ?? 'target', 30)}</b><span>${e(l.title)}</span></button></li>`).join('')}</ol></div></details>`;
}

const checklist = goals => `<ul class="goal-list">${goals.map(g => `<li class="${g.state}">${ico(g.state === 'done' || g.state === 'met' || g.state === 'holding' ? 'check' : g.state === 'missed' ? 'cross' : 'target', 18)}<span>${e(g.text)}${g.hint && g.state === 'open' ? `<small>${e(g.hint)}</small>` : ''}</span></li>`).join('')}</ul>`;

const closing = id => ['fed','reserve','coin'].includes(id);

// A portable save opened after the boundary cannot tell us what was in the
// granary on that day. Never invent a closing balance from later play.
export function closeTerm(w, record) {
  const plan = campaignGoals(w);
  if (!plan || w.day !== plan.years * 360 || record.closing) return false;
  const fed = foodSummary(w), coins = w.treasury, score = standing(w).score;
  const verdict = w.promise ? pledgeStatus(w, w.promise.pledge) : null;
  const title = coins <= 0 ? 'Empty coffers' : fed < 80 ? 'Hungry streets' :
    verdict && !verdict.kept ? 'A broken word' : outOfOffice(w) ? 'A town in other hands' :
    score >= 70 && verdict?.kept ? 'A house remembered' : 'The town endures';
  const held = plan.goals.filter(g => closing(g.id) && g.done(w)).map(g => g.id);
  record.closing = {held, title, fed, coins, score, population:w.population};
  return true;
}

/** The aims of a governed town: each with its sign, how far one has come, and what brings one nearer. */
const aimCards = (w, set) => `<ul class="aims">${aimsFor(w).goals.map(g => { const x = AIMS[g.id], state = set.goals.find(q => q.id === g.id)?.state; return `<li class="aim ${state === 'done' || state === 'met' ? 'done' : state === 'missed' ? 'missed' : ''}"><span class="aim-ico">${ico(x.icon, 36)}</span><div><strong>${e(x.title)}</strong><small>${e(g.text)}</small>${aimBar(w, g)}<div class="tags">${x.helps.map(r => helpTag(w, r)).join('')}</div></div></li>`; }).join('')}</ul>`;
/** The same on the map, as small rings that fill. */
const aimRings = w => `<span class="aim-rings">${aimsFor(w).goals.map(g => { const now = g.today(w); return `<i style="--p:${Math.min(100, Math.round(now * 100 / g.goal))}%" class="${w.day < g.from ? 'later' : now >= g.goal ? 'full' : ''}">${ico(AIMS[g.id].icon, 20)}</i>`; }).join('')}</span>`;
function accounts(w,set,record) {
  const final = w.day >= set.deadline && record.closing;
  // The hearing's own card above already gives the day's residents, bread and coin: the seal adds the standing.
  const seal = final ? `<div class="verdict-card">${ico('laurel',34)}<div><strong>${e(final.title)}</strong><p>Closing day · ${w.civic?.legacy ? '' : `${tally(final.population.toLocaleString('en'), 'residents')} · ${final.fed}% fed · ${tally(final.coins.toLocaleString('en'), 'coins')} · `}Standing ${final.score}/100</p></div></div>` : '';
  const last = set.goals.filter(g=>closing(g.id)); if (w.constitution) return `${seal}<h3>What you might aim at</h3>${aimCards(w, set)}`;
  return `${seal}<h3>${last.length ? 'Milestones' : 'What you might aim at'}</h3>${checklist(set.goals.filter(g=>!closing(g.id)))}${last.length ? `<h3>Hold on closing day</h3>${checklist(last)}` : ''}`;
}

/** Goals with their state: done (recorded), met (true now), missed (term over) or open. */
export function goalsFor(w, ui, progress) {
  const lesson = lessonOf(w);
  if (lesson) return { kind: 'lesson', lesson, goals: goalStatus(w, lesson.goals, ui).map(g => ({ ...g, state: g.met ? 'done' : 'open' })) };
  const plan = campaignGoals(w);
  if (!plan) return null;
  const record = progress.campaigns[campaignKey(w)] ?? {}, deadline = plan.years * 360;
  const goals = goalStatus(w, plan.goals, ui).map(goal => {
    const now = goal.met ? null : goal.now?.(w), g = now == null ? goal : { ...goal, text: `${goal.text} · now ${now.toLocaleString('en')}${goal.goal ? ` of ${goal.goal.toLocaleString('en')}` : ''}` };
    if (!closing(g.id)) return {...g, state:record[g.id] !== undefined ? 'done' : g.met && w.day <= deadline ? 'met' : w.day > deadline ? 'missed' : 'open'};
    if (w.day < deadline) return {...g, state:g.met ? 'holding' : 'open'};
    if (record.closing) return {...g, state:record.closing.held.includes(g.id) ? 'done' : 'missed'};
    if (w.day === deadline) return {...g, state:g.met ? 'done' : 'missed'};
    return {...g, state:'unknown', text:g.text + ' · Closing balance not recorded'};
  });
  return {kind:'campaign', deadline, goals};
}

/** Compact card on the map: the lesson checklist, or the term's goals and standing. */
export function goalsCard(w, ui, progress) {
  const set = goalsFor(w, ui, progress), s = standing(w);
  if (set?.kind === 'lesson') {
    const n = set.goals.filter(g => g.state === 'done').length, current = set.goals.find(g => g.state === 'open');
    return `<button class="goals-head" data-panel="goals"><span>Lesson ${LESSONS.indexOf(set.lesson) + 1} · ${e(set.lesson.title)}</span><b>${n}/${set.goals.length}</b></button>${checklist(set.goals.map(g => ({ ...g, hint: g === current ? g.hint : '' })))}`;
  }
  const done = set ? set.goals.filter(g => g.state === 'done' || g.state === 'met' || g.state === 'holding').length : 0;
  if (set && w.day >= set.deadline) return `<button class="goals-head compact" data-panel="goals">${ico('laurel',22)}<span>Closing account · ${done}/${set.goals.length}</span></button>`;
  const pledge = w.promise ? pledgeStatus(w,w.promise.pledge) : null;
  const dispute=w.authority.spend&&!w.constitution?hearing(w)??streetCase(w):null;
  const label = pledge ? (pledge.kept ? '✓ ' : '') + pledge.name : 'Choose a promise';
  const link = set && !w.constitution && mandates[w.options.scenario] && w.settlement && w.options.information !== 'strict' && (pledge || w.day < set.deadline) ? `<button class="promise" data-panel="goals">${ico('laurel',16)}${e(label)}</button>` : '';
  return `<button class="goals-head compact" data-panel="goals">${ico('milestone', 22)}<span>${set && !w.constitution ? `Goals ${done}/${set.goals.length} · ` : ''}${e(s.rank)} <b>${s.score}</b></span>${w.constitution && set ? aimRings(w) : ''}</button>${link}${dispute && !dispute.wait ? `<button class="story-link" data-panel="council">${ico('council', 20)}${e(dispute.title)} <b>${dispute.due - w.day} d</b></button>` : ''}`;
}

/** The close of a campaign: how the town remembers the house, its inscription, and what history did with the real town. */
export function finale(w) {
  const r = remembrance(w), stone = titulus(w), fate = fateOf(w);
  const memory = `<section class="finale-memory"><p class="finale-latin">${e(r.latin)}</p><h3>${e(r.title)}</h3><p>${e(r.text)}</p><p class="fine-print">${e(r.facts)}</p></section>`;
  const cut = stone ? `<figure class="finale-stone"><div class="titulus" role="img" aria-label="An inscription: ${e(titulusMeaning(w))}">${stone.map((l, i) => `<span class="${i ? '' : 'first'}">${e(l)}</span>`).join('')}</div><figcaption>${e(titulusMeaning(w))} <span class="fine-print">The wording follows the building inscriptions of Republican towns (Aletrium, CIL I² 1529; Pompeii, CIL I² 1627–1636).</span></figcaption></figure>` : '';
  const after = fate ? `<section class="finale-after"><h3>What became of ${e(fate.town)}</h3>${fate.text.map(p => `<p>${e(p)}</p>`).join('')}<p class="fine-print">This is the history of the real town, whatever happened in your years. ${e(fate.sources)}</p></section>`
    : `<section class="finale-after"><h3>What became of the colony</h3><p>This site is invented, so history has no afterword for it. Of the real colonies Rome founded, some became cities that still stand, some were destroyed by Rome itself, and some emptied quietly within a few generations.</p></section>`;
  return `<div class="finale">${memory}${cut}${after}</div>`;
}

/** The Goals panel: briefing or term goals, with the standing broken down. */
export function goalsPanel(w, ui, progress) {
  const set = goalsFor(w, ui, progress), s = standing(w);
  let head = '';
  if (set?.kind === 'lesson') {
    const next = nextLesson(set.lesson);
    const painting = sceneArtURL(set.lesson.art);
    head = `<div class="lesson-brief">${painting ? `<img class="lesson-painting" src="${painting}" alt="">` : ''}${set.lesson.briefing.map(p => `<p>${e(p)}</p>`).join('')}</div><h3>Goals</h3>${checklist(set.goals)}
     ${set.goals.every(g => g.state === 'done') ? `<p class="lesson-done">${ico('laurel', 22)}${e(set.lesson.success)}</p><div class="button-row">${next ? `<button class="cta" data-action="lesson" data-lesson="${next.id}">Lesson ${LESSONS.indexOf(next) + 1}: ${e(next.title)}</button>` : `<button class="cta" data-action="menu">Choose a real town</button>`}</div>` : ''}`;
  } else if (set) {
    const year = Math.floor(w.day / 360), years = set.deadline / 360;
    const introduction = w.day >= set.deadline
      ? `<p class="intro">The ${years}-year campaign is complete. You can keep governing after closing day. Your closing balance stays fixed as the town changes.</p>
         ${ui.shared ? '' : `<div class="button-row"><button class="primary" data-action="continue-town">Continue playing</button>
         <button class="secondary" data-action="menu">Save and return to title</button></div>`} `
      : `<p class="intro">Year ${year + 1} of ${years} · ${w.constitution?'What you aim at is yours to choose':appointed(w)?'Command review':'Election every year'}. ${w.constitution ? 'What is once reached stays written down.' : 'Milestones stay earned. Food and reserves can slip before the accounts close.'}</p>`;
    head = introduction + (hearing(w) || w.constitution ? '' : hearingPanel(w)) + `${!w.constitution && passedOver(w) ? `<div class="verdict-card">${ico('laurel', 34)}<div><strong>Passed over</strong><p>Three votes running the town has chosen another household. Your friends at Rome write that the family should look to its estates. The record below is what your years in office amount to; you may campaign on, watch the town under other hands, or begin again elsewhere.</p><div class="button-row"><button class="secondary" data-panel="society">Campaign on</button><button class="secondary" data-action="menu">Begin again</button></div></div></div>` : ''}${w.constitution?(outOfOffice(w)?`<p class="small">${ico('laurel', 18)} You hold no office now. Your seat in the council, your land and your friends are what they were. <button class="text-button" data-panel="government">Who decides ↗</button></p>`:''):appointed(w)&&outOfOffice(w)?'<p>Recalled. The next review can restore your commission.</p>':outOfOffice(w) && !passedOver(w) ? `<p class="small">${ico('laurel', 18)} You are out of office. Until you win the next vote you cannot spend public money or set taxes. <button class="text-button" data-panel="society">Campaign ↗</button></p>` : ''}${accounts(w,set,progress.campaigns[campaignKey(w)] ?? {})}${pledgePanel(w, set.deadline)}`;
  }
  // A lesson teaches one thing: the town's standing and its honours wait for a real campaign.
  if (set?.kind === 'lesson') return head;
  if (set && w.day >= set.deadline) head += finale(w);
  if (w.constitution) return `${head}<p>Your name in the town: <strong>${e(s.rank.toLowerCase())}</strong>, ${s.score} in the hundred. It moves with what you do, what you promise and what you leave undone.</p>`;
  return `${head}<details class="standing-book"><summary>Standing · ${e(s.rank)} ${s.score}/100</summary><div class="standing">${s.parts.map(p => `<div><span>${e(p.label)}</span><i style="--share:${(p.points / p.weight * 100).toFixed(0)}%"></i><b>${p.points}/${p.weight}</b></div>`).join('')}</div>
   <p class="fine-print">Standing weighs food access, a year’s growth, health, months of upkeep in the treasury, the condition of public works and faction support. It is a judgement for you; the town keeps its own rules.</p></details>`;
}