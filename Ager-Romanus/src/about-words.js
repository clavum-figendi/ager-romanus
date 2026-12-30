// The names of people and the words of the trade, where they stand in the running text of a page: each opens its card
// (about-ui.js). The page is already in the player's language when this runs, so a sentence is never cut before it has been
// translated; what is made of it is marked as finished.
import { currentLanguage, translate } from './localization.js';
import { entry } from './polity/entries.js';
import { INTERESTS } from './polity/people.js';

/** Words of the time that a reader may not know. What everybody knows is left alone. */
const WORDS = ['aedile', 'augur', 'censor', 'centurion', 'comitia', 'contio', 'decurion', 'dilectus', 'duovir', 'incolae', 'iugera', 'kalends', 'ides', 'nones', 'legate', 'lictor', 'modii', 'nundinae', 'pontiff', 'praetor', 'prefect', 'quaestor', 'quattuorvir', 'tribune', 'tributum', 'triumvir', 'vexillum'].map(k => `latin:${k}`);
/** What every sentence about people turns on: the groups of the town, and good turns. */
const TALK = [...Object.entries(INTERESTS).map(([id, name]) => [name, `group:${id}`]), ['a good turn', 'turn:owe']];
/** Measures have cards with a picture of their own, and are the same word in every language. */
const UNITS = [['unit:modius', 'modi(?:us|i|os|o)'], ['unit:sextarius', 'sextari(?:us|i|os|o)'], ['unit:iugerum', 'iuger(?:um|a|i|o)']];
const SKIP = 'button,a,summary,select,textarea,label,svg,.fine-print,.about-card header,[lang="la"]', plain = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** What stays on the line of the word before it. */
const CLINGS = /^[,.;:!?)»”“’]+/;
let made = null;
/** Bare names that a neighbour’s leading man, the holder of a farm or a household of tenants bears too: in running text nobody can tell who is meant. */
const shared = w => [...w.constitution.leaders.flatMap(l => [l.leader, l.rival]), ...[...w.estates, ...w.society.groups].flatMap(x => /^(?:The (?:family|household) of )?(\S+?)(?:['’]s? \S.*)?$/.exec(x.name ?? '')?.[1] ?? [])];
/** One expression for everybody who is known and every word, with the card behind each. It is made anew when somebody comes or the language changes. */
function lexicon(w) {
  const others = shared(w), key = `${currentLanguage()}/${w.people.length}/${w.people.at(-1)?.id}/${others}`; if (made?.key === key && made.w === w.people) return made;
  const people = w.people.filter(p => !others.includes(p.name)), refs = new Map(people.map(p => [p.name.toLowerCase(), `person:${p.id}`])), words = [...WORDS.map(ref => [entry(w, ref)?.title, ref]), ...TALK].flatMap(([title, ref]) => { const word = title && translate(title); if (!word || refs.has(word.toLowerCase())) return []; refs.set(word.toLowerCase(), ref); return [word]; });
  const names = people.map(p => plain(p.name)).sort((a, b) => b.length - a.length).join('|'), list = words.map(plain).sort((a, b) => b.length - a.length).join('|');
  return made = { key, w: w.people, refs, find: new RegExp(`(?<![\\p{L}\\d])(?:(${names})|(${list})(?:s|en|n|x|i)?|${UNITS.map(([, re]) => `(${re})`).join('|')})(?![\\p{L}\\d])`, 'giu') };
}
/** What a word that was found refers to. */
const refOf = (lex, m) => m[1] || m[2] ? lex.refs.get((m[1] ?? m[2]).toLowerCase()) : UNITS[m.findIndex((x, i) => i > 2 && x) - 3]?.[0];
/** The parts of a text: what is only text, and `[words, ref]` where something can be opened. `seen`: the people whom the paragraph has named; `told`: the words that have been explained. */
export function partsOf(w, text, seen = new Set(), told = seen) {
  const lex = lexicon(w), out = []; let from = 0; lex.find.lastIndex = 0;
  for (const m of text.matchAll(lex.find)) { const ref = refOf(lex, m), once = m[1] ? seen : told; if (!ref || once.has(ref)) continue; once.add(ref); if (m.index > from) out.push(text.slice(from, m.index)); out.push([m[0], ref]); from = m.index + m[0].length; }
  if (from < text.length) out.push(text.slice(from)); return out;
}
/** Makes the first mention of each person in every paragraph under `root`, and of each word in every paragraph, list or table, a way to its card. */
export function linkWords(root, w) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, node => node.data.trim().length > 3 && !node.parentElement.closest(SKIP) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT), found = [], words = new Map(); let block = null, seen = null, told = null;
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    const at = node.parentElement.closest('p,li,td,article,div'); if (at !== block) { block = at; seen = new Set(); const whole = at?.closest('table,ul,ol') ?? at; told = words.get(whole); if (!told) words.set(whole, told = new Set()); } const parts = partsOf(w, node.data, seen, told); if (parts.some(Array.isArray)) found.push([node, parts]);
  }
  for (const [node, parts] of found) {
    const span = document.createElement('span'); span.translate = false;
    for (const [i, x] of parts.entries()) {
      if (typeof x === 'string') { span.append(Array.isArray(parts[i - 1]) ? x.replace(CLINGS, '') : x); continue; }
      const b = document.createElement('button'), stop = parts[i + 1]?.match?.(CLINGS)?.[0]; b.type = 'button'; b.className = x[1].startsWith('person:') ? 'pl-name' : 'word'; b.dataset.about = x[1]; b.textContent = x[0];
      if (!stop) { span.append(b); continue; } const held = document.createElement('span'); held.className = 'clings'; held.append(b, stop); span.append(held);
    }
    node.replaceWith(span);
  }
}
