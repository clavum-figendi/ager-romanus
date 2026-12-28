// The key to the signs: every one that stands beside an answer or at the head of a page, with its name, and its card behind it.
import { ico } from './icons.js';
import { groupTag, link } from './about.js';
import { SURE, disc } from './surety.js';
import { GROUPS, SIGNS } from './signs.js';

const tag = (ref, icon, name) => link(ref, `${ico(icon, 24)}<span>${name}</span>`), of = keys => keys.map(k => tag(SIGNS[k].ref, SIGNS[k].icon, SIGNS[k].name)).join('');
const plain = (picture, name) => `<span class="card-tag plain">${picture}<span>${name}</span></span>`, arrow = (n, up) => `<i class="arrows ${up ? 'up' : 'down'}">${(up ? '▲' : '▼').repeat(n)}</i>`;
/** The signs by what they are about. */
export function signsKey() {
  const parts = [
    ['What you have', of(['chest', 'store', 'purse', 'timber', 'stone', 'labour']) + tag('time:day', 'clepsydra', 'Parts of the day')],
    ['How you and the town stand', of(['name', 'rome', 'patron', 'service', 'justice', 'unrest', 'price', 'bread', 'water', 'roofs'])],
    ['How much', [1, 2, 3].map(n => plain(arrow(n, true), ['a little better', 'better', 'much better'][n - 1])).join('') + [1, 2, 3].map(n => plain(arrow(n, false), ['a little worse', 'worse', 'much worse'][n - 1])).join('') + plain(ico('talus', 24), 'not certain')],
    ['Between people', tag('turn:owed', 'clasp', 'A good turn') + tag('order:polity.vote', 'uti', 'for') + tag('order:polity.vote', 'antiquo', 'against') + tag('thing:visit', 'eye', 'only for somebody who has gone to see')],
    ['Groups', Object.keys(GROUPS).map(id => groupTag(id)).join('')],
    ['How sure is this?', Object.keys(SURE).map(k => `<span class="card-tag plain">${disc(k)}<span>${SURE[k][0]}</span></span>`).join('')],
  ];
  return `<div class="signs-key">${parts.map(([title, html]) => `<section><h4>${title}</h4><div class="tags">${html}</div></section>`).join('')}</div>`;
}
