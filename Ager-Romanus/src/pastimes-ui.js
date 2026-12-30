// What there is to do on the title page without governing anybody, behind one button: three shows before a crowd, and five games at a table.
import { BOARD_GAMES } from './boards/lore.js';
import { PASTIMES } from './pastimes/lore.js';
import { showBoard } from './board-ui.js';
import { showTali } from './tali-ui.js';
import { showMicare } from './micare-ui.js';
import { showMunus } from './munus-ui.js';
import { showFreePlay, showFreeRace } from './games-ui.js';
import { stagePlan } from './stage-plan.js';
import { POSTERS } from './stage-plates.js';
import { ico } from './icons.js';
import { escapeHTML as e } from './view.js';

const RACE = { name: 'A day at the races', latin: 'Ludi circenses', kind: 'Reins and nerve', text: 'Four teams, a bank of earth and three posts at either end. You hold the reins.' };
const PLAY = { name: 'An afternoon at the play', latin: 'Ludi scaenici', kind: 'A seat on the benches', text: 'Plautus, Terence, Ennius and their rivals, with lines from the plays themselves.' };
/** What each card opens, given { settings, sound, back }. */
const OPENS = { race: showFreeRace, play: showFreePlay, munus: showMunus, tali: showTali, micare: showMicare, ...Object.fromEntries(Object.keys(BOARD_GAMES).map(id => [id, tools => showBoard(id, tools)])) };
const GROUPS = [['Before a crowd', 'wide', { race: RACE, play: PLAY, munus: PASTIMES.munus }], ['At a table', '', { ...BOARD_GAMES, tali: PASTIMES.tali, micare: PASTIMES.micare }]];
const card = (id, { name, latin, kind, text }) => `<button class="pastime" data-pastime="${id}"><img src="${POSTERS[{ race: 'circus', play: 'comedy' }[id] ?? id]}" alt=""><span><b>${e(name)}</b><i lang="la">${e(latin)}</i><small>${e(text)}</small><em>${e(kind)}</em></span></button>`;
/** `said` is a word about why the last one could not be opened. */
export function showPastimes({ settings, sound }, said = '') {
  const d = stagePlan('pastimes'), back = why => showPastimes({ settings, sound }, why);
  d.innerHTML = `<header><div><p class="stage-kicker" lang="la">Otium</p><h2>Games and pastimes</h2></div><button class="stage-close" data-x aria-label="Close">${ico('close', 24)}</button></header><p class="lead">Play any of these here at any time. In a campaign you give the races yourself, and play the board games against your friends.</p>${said ? `<p class="refusal" role="alert">${e(said)}</p>` : ''}
    ${GROUPS.map(([title, shape, games]) => `<h3>${title}</h3><div class="pastime-list ${shape}">${Object.entries(games).map(([id, g]) => card(id, g)).join('')}</div>`).join('')}`;
  d.addEventListener('click', ev => {
    if (ev.target.closest('[data-x]')) return d.close(); const id = ev.target.closest('[data-pastime]')?.dataset.pastime; if (!id) return;
    d.close(); OPENS[id]({ settings, sound, back });
  });
  d.showModal(); d.querySelector('.pastime').focus({ preventScroll: true });
}
