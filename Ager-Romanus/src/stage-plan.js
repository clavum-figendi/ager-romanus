// The dark page on which something for the stage is planned: games, plays, a board and who sits at it, a bargain, a town to be founded.
import { ico } from './icons.js';
import { escapeHTML as e } from './view.js';

/** An empty dialog that clears itself away when it is closed. */
export function stagePlan(name) {
  const d = document.createElement('dialog');
  d.className = 'stage-plan ' + name; document.body.append(d);
  d.addEventListener('close', () => d.remove());
  return d;
}
/** The red head of such a page: its sign, what it is about, its name and the way out. `latin` marks the line above the name as Latin. */
export const planHead = (icon, kicker, title, latin = false) => `<header><span class="emblem">${ico(icon, 34)}</span><div><p class="stage-kicker"${latin ? ' lang="la"' : ''}>${e(kicker)}</p><h2>${e(title)}</h2></div><button type="button" class="stage-close" data-x aria-label="Close">${ico('close', 24)}</button></header>`;
/** A tool at the edge of a scene: its sign and its word, which `reword` changes. */
export const sceneTool = (act, icon, word, more = '') => `<button data-do="${act}" ${more}>${ico(icon, 20)}<span>${e(word)}</span></button>`;
export const reword = (button, word) => { button.lastChild.textContent = word; };
