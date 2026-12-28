// The groups of the town on one page: who they are, how they feel towards you, whom they listen to, what they would like and
// what not, and in a ring who sides with whom. It reads the same figures as the cards (about.js).
import { escapeHTML as e } from './view.js';
import { ico } from './icons.js';
import { tally } from './number-words.js';
import { agreement, groupsOf, groupTag, link, personTag, purposeTag, wishes } from './about.js';
import { GROUPS } from './signs.js';
import { feeling } from './polity/people.js';

/** The ring: its size and the radii on which the groups stand, and from which agreement on a line is drawn. */
const WIDE = 640, TALL = 400, RX = 262, RY = 150, CLOSE = 25;
const spot = (i, all) => { const a = i / all * Math.PI * 2 - Math.PI / 2; return [WIDE / 2 + RX * Math.cos(a), TALL / 2 + RY * Math.sin(a)]; };
function ring(list) {
  const at = new Map(list.map((g, i) => [g.id, spot(i, list.length)])), lines = [];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const n = agreement(list[i].id, list[j].id); if (Math.abs(n) < CLOSE) continue; const [a, b] = [at.get(list[i].id), at.get(list[j].id)];
    lines.push(`<path class="${n > 0 ? 'near' : 'far'}" data-a="${list[i].id}" data-b="${list[j].id}" d="M${a.map(Math.round)}Q${WIDE / 2 + (a[0] + b[0] - WIDE) * .18 | 0},${TALL / 2 + (a[1] + b[1] - TALL) * .18 | 0} ${b.map(Math.round)}" stroke-width="${(1 + Math.abs(n) / 22).toFixed(1)}"/>`);
  }
  return `<div class="group-ring" role="group" aria-label="Who sides with whom"><svg viewBox="0 0 ${WIDE} ${TALL}" aria-hidden="true">${lines.join('')}</svg>${list.map(g => { const [x, y] = at.get(g.id); return `<button type="button" class="group-node ${g.feeling >= 8 ? 'good' : g.feeling <= -8 ? 'bad' : ''}" data-about="group:${g.id}" data-group="${g.id}" style="left:${(x / WIDE * 100).toFixed(1)}%;top:${(y / TALL * 100).toFixed(1)}%">${ico(GROUPS[g.id].icon, 30)}<span>${GROUPS[g.id].short}</span></button>`; }).join('')}</div>
    <p class="group-key"><span><i class="near"></i> want the same</span><span><i class="far"></i> want the opposite</span></p>`;
}
const card = (w, g) => `<li class="group-card"><header>${link(`group:${g.id}`, `${ico(GROUPS[g.id].icon, 34)}<strong>${GROUPS[g.id].short}</strong>`, 'bare')}<span class="group-weight">${g.council ? `${ico('curia', 18)}<b>${g.council}</b>` : ''}${g.brokers ? `${ico('uti', 18)}<b>${g.brokers}</b>` : ''}</span></header>
  <div class="about-scale" role="img" aria-label="${e(feeling(g.feeling))}"><i style="--at:${Math.round((g.feeling + 60) * 100 / 120)}%" class="${g.feeling >= 20 ? 'good' : g.feeling <= -20 ? 'bad' : ''}"></i></div>
  <div class="tags">${g.speak.slice(0, 2).map(p => personTag(w, p.id)).join('')}</div>
  <div class="group-wants"><div>${ico('uti', 20)}<div class="tags">${wishes(g.id, 1, 3).map(p => purposeTag(p, 'up')).join('')}</div></div>${(no => no.length ? `<div>${ico('antiquo', 20)}<div class="tags">${no.map(p => purposeTag(p, 'down')).join('')}</div></div>` : '')(wishes(g.id, -1, 3))}</div></li>`;
export function groupsPanel(w) {
  const list = groupsOf(w), round = [...list].sort((a, b) => Object.keys(GROUPS).indexOf(a.id) - Object.keys(GROUPS).indexOf(b.id));
  return `<div class="pl pl-groups">${ring(round)}<p class="group-key"><span>${ico('curia', 18)} seats in the council</span><span>${ico('uti', 18)} people who bring others to the vote</span><span>${tally(list.length, 'groups')}</span></p><ul class="group-cards">${list.map(g => card(w, g)).join('')}</ul></div>`;
}
