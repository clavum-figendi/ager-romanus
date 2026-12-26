// Career, goals, people and story arcs (settlement-v3) for the Res gestae panel.
import { ico } from './icons.js';
import { ROLES, AGENDAS, ARCS, PETITIONS, GOALS, RANKS, nameOf, goalProgress, careerScore } from './settlement-story.js';

import { personHTML, escapeHTML as esc, supplyBar as bar } from './view.js';
import { personPortrait } from './city-sprites.js';
const ROLE_ICON = { patron: 'council', rival: 'warning', priest: 'temple', trader: 'amphora' };
const mood = f => f < 25 ? 'Hostile' : f < 45 ? 'Cool' : f < 60 ? 'Indifferent' : f < 75 ? 'Friendly' : 'Devoted';

function arcLine(w, a) {
  const def = ARCS.find(x => x.id === a.id), picks = a.picks.map((p, i) => PETITIONS[def.stages.filter(s => s.kind)[i].kind].choices.find(c => c.id === p).label.replace(/ · .*$/, '')).join(' → ');
  const s = def.stages[a.stage];
  const state = a.pending ? `${ico('petition', 16)}${w.constitution ? 'It lies on the desk now' : 'Awaiting your answer at the council'}`
    : !s ? `${ico('check', 16)}Concluded`
    : `${ico('chronicle', 16)}${s.kind ? `Next: ${esc(PETITIONS[s.kind].title(w))}` : 'Next: the outcome'}${s.yearBCE ? `, ${s.yearBCE} BCE` : ''}`;
  return `<li><strong>${esc(def.title)}</strong><span>${state}</span>${picks ? `<small>Your choices: ${esc(picks)}</small>` : ''}</li>`;
}

/** The magistrate's career, this year's goals, the four people and the town's story arcs. */
export function storyPanel(w) {
  const st = w.settlement?.story; if (!st) return '';
  if (w.constitution) return st.arcs.length ? `<h3>Recorded history still to come</h3><ul class="story-arcs">${st.arcs.map(a => arcLine(w, a)).join('')}</ul>` : '';
  const score = careerScore(w), rank = st.career.rank, next = RANKS[rank + 1];
  const goals = st.goals.map(g => `<li>${ico(g.done ? 'check' : 'laurel', 18)}<span>${esc(GOALS[g.id].text(g.target))}</span>${bar(goalProgress(w, g))}</li>`).join('');
  const people = st.people.map(p => `<article class="story-person"><h4>${personPortrait(p.role) || ico(ROLE_ICON[p.role], 20)}${personHTML(nameOf(w, p.role))}</h4><small>${esc(ROLES[p.role].title)} · ${mood(p.favour)}</small>${bar(p.favour)}<p>${esc(AGENDAS[p.agenda].replace(/^./, c => c.toUpperCase()))}.</p></article>`).join('');
  return `<section class="story"><h3>${ico('laurel', 22)}${esc(RANKS[rank][1])}</h3>
   <p class="intro">Career ${score}${next ? ` · ${next[0] - score} more to become ${esc(next[1].replace(/^./, c => c.toLowerCase()))}` : ''}. Points come from honours, goals met at each year’s review, your patron’s letters and the choices you make in the town’s stories.</p>
   ${next ? bar(Math.min(100, Math.max(0, Math.floor((score - RANKS[rank][0]) * 100 / (next[0] - RANKS[rank][0]))))) : ''}
   <h4>This year’s goals</h4><ul class="story-goals">${goals || '<li>No open goals this year.</li>'}</ul>
   <h4>People</h4><div class="story-people">${people}</div>
   <p class="fine-print">Each person wants one thing at a time. Give it and their favour rises; ignore it for a year and it falls. Favour drifts back toward indifference every season. The rival and the priest are the town’s own candidates.</p>
   ${st.arcs.length ? `<h4>The town’s story</h4><ul class="story-arcs">${st.arcs.map(a => arcLine(w, a)).join('')}</ul>` : ''}
  </section>`;
}
