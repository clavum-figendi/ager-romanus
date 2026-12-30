// The groups of the town on one page: who they are, how they feel towards you, whom they listen to, what they would like and
// what not, and in a ring who sides with whom. It reads the same figures as the cards (about.js).
import { escapeHTML as e } from './view.js';
import { ico } from './icons.js';
import { tally } from './number-words.js';
import { agreement, groupsOf, link, wishes } from './about.js';
import { GROUPS } from './signs.js';
import { feeling } from './polity/people.js';
import { PURPOSES } from './polity/purposes.js';
import { notables } from './polity/state.js';

/** Where the groups stand: in a ring on a wide page, in two columns on a narrow one, with the size of each picture; and from which agreement on a line is drawn. */
const RING = { name: 'wide', w: 640, h: 400, at: (i, all) => { const a = i / all * Math.PI * 2 - Math.PI / 2; return [320 + 262 * Math.cos(a), 200 + 150 * Math.sin(a)]; } }, CLOSE = 25;
const COLUMNS = { name: 'tall', w: 330, h: 430, at: (i, all) => { const rows = Math.ceil(all / 2), right = i < rows; return [right ? 272 : 58, 38 + (right ? i : all - 1 - i) * 354 / (rows - 1)]; } };
/** The lines between those who want the same or the opposite, each bent towards the middle. */
function web(list, { name, w, h, at }) {
  const spots = list.map((_, i) => at(i, list.length)), lines = [];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const n = agreement(list[i].id, list[j].id); if (Math.abs(n) < CLOSE) continue; const [a, b] = [spots[i], spots[j]];
    lines.push(`<path class="${n > 0 ? 'near' : 'far'}" data-a="${list[i].id}" data-b="${list[j].id}" d="M${a.map(Math.round)}Q${w / 2 + (a[0] + b[0] - w) * .18 | 0},${h / 2 + (a[1] + b[1] - h) * .18 | 0} ${b.map(Math.round)}" stroke-width="${(1 + Math.abs(n) / 22).toFixed(1)}"/>`);
  }
  return `<svg class="${name}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${lines.join('')}</svg>`;
}
const placed = (i, all) => [RING, COLUMNS].map(({ name, w, h, at }) => { const [x, y] = at(i, all); return `--${name}-x:${(x / w * 100).toFixed(1)}%;--${name}-y:${(y / h * 100).toFixed(1)}%`; }).join(';');
const ring = list => `<div class="group-ring" role="group" aria-label="Who sides with whom">${web(list, RING)}${web(list, COLUMNS)}${list.map((g, i) => `<button type="button" class="group-node ${g.feeling >= 8 ? 'good' : g.feeling <= -8 ? 'bad' : ''}" data-about="group:${g.id}" data-group="${g.id}" style="${placed(i, list.length)}">${ico(GROUPS[g.id].icon, 30)}<span>${GROUPS[g.id].short}</span></button>`).join('')}</div>
    <p class="group-key"><span><i class="near"></i> want the same</span><span><i class="far"></i> want the opposite</span></p>`;
const row = (words, list) => list.length ? `<p><span>${words}</span> ${list.join(', ')}</p>` : '', wish = id => link(`decree:${id}`, `<span>${e(PURPOSES[id].name)}</span>`, 'bare');
/** One group in words: how it feels, how many of the council and of those who sway votes belong to it, whom it listens to and what it wants. */
const card = (w, g) => `<li class="group-card"><header>${link(`group:${g.id}`, `${ico(GROUPS[g.id].icon, 34)}<strong>${GROUPS[g.id].short}</strong>`, 'bare')}<small>${feeling(g.feeling)}</small></header>
  <div class="about-scale" aria-hidden="true"><i style="--at:${Math.round((g.feeling + 60) * 100 / 120)}%" class="${g.feeling >= 20 ? 'good' : g.feeling <= -20 ? 'bad' : ''}"></i></div>
  <p>${tally(g.council, notables(w)[1])} · ${tally(g.brokers, 'people')} who bring others to the vote</p>${row('They listen to', g.speak.slice(0, 2).map(p => link(`person:${p.id}`, `<span translate="no">${e(p.name)}</span>`, 'bare')))}${row('They would like', wishes(g.id, 1, 3).map(wish))}${row('They are against', wishes(g.id, -1, 3).map(wish))}</li>`;
export function groupsPanel(w) {
  const list = groupsOf(w), round = [...list].sort((a, b) => Object.keys(GROUPS).indexOf(a.id) - Object.keys(GROUPS).indexOf(b.id));
  return `<div class="pl pl-groups">${ring(round)}<ul class="group-cards">${list.map(g => card(w, g)).join('')}</ul></div>`;
}
