// What there is to do on the title page without governing anybody: a chariot race and three board games, behind one button.
import { BOARD_GAMES } from './boards/lore.js';
import { showBoard } from './board-ui.js';
import { showFreeRace } from './games-ui.js';
import { stagePlan } from './stage-plan.js';
import { POSTERS } from './stage-plates.js';
import { ico } from './icons.js';
import { escapeHTML as e } from './view.js';

const RACE = { name: 'A day at the races', latin: 'Ludi circenses', kind: 'Reins and nerve', text: 'Four teams, a bank of earth and three posts at either end. You hold the reins.' };
const card = (id, poster, { name, latin, kind, text }) => `<button class="pastime" data-pastime="${id}"><img src="${POSTERS[poster]}" alt=""><span><b>${e(name)}</b><i lang="la">${e(latin)}</i><small>${e(text)}</small><em>${e(kind)}</em></span></button>`;
/** `said` is a word about why the last one could not be opened. */
export function showPastimes({ settings, sound }, said = '') {
  const d = stagePlan('pastimes'), back = why => showPastimes({ settings, sound }, why);
  d.innerHTML = `<header><div><p class="stage-kicker" lang="la">Otium</p><h2>Games and pastimes</h2></div><button class="stage-close" data-x aria-label="Close">${ico('close', 24)}</button></header><p class="lead">Play the races and the board games here at any time. In a campaign you give the races yourself, and play against your friends.</p>${said ? `<p class="refusal" role="alert">${e(said)}</p>` : ''}
    <div class="pastime-list">${card('race', 'circus', RACE)}${Object.entries(BOARD_GAMES).map(([id, g]) => card(id, id, g)).join('')}</div>`;
  d.addEventListener('click', ev => {
    if (ev.target.closest('[data-x]')) return d.close(); const id = ev.target.closest('[data-pastime]')?.dataset.pastime; if (!id) return;
    d.close(); if (id === 'race') showFreeRace({ settings, sound, back }); else showBoard(id, { settings, sound, back });
  });
  d.showModal(); d.querySelector('.pastime').focus({ preventScroll: true });
}
