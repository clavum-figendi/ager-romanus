import { LATIN_NAMES, latinize } from './latin-names.js';
import { bare } from './citations.js';

// The simulation, saves and replays use the same source messages in every language.
// Translate only at the point of display. Templates can reorder their arguments.
const slot = /(?:(?<!\p{L})(à|a|de|di) )?\{(\d+)\}(\.(?!\.))?/gu;
const articles = {
  fr: { 'à': { le: 'au', les: 'aux' }, de: { le: 'du', les: 'des' } },
  es: { a: { el: 'al' }, de: { el: 'del' } },
  it: {
    a: { il: 'al', lo: 'allo', la: 'alla', i: 'ai', gli: 'agli', le: 'alle', l: 'all' },
    di: { il: 'del', lo: 'dello', la: 'della', i: 'dei', gli: 'degli', le: 'delle', l: 'dell' }
  }
};
const QUOTES = { fr: '«\u00a0…\u00a0»', es: '«…»', it: '«…»', de: '„…“', la: '«…»', el: '«…»' };
const word = /[a-zA-Z]+/g;
const sentenceEnd = /[.!?] [A-Z“\d]/;
const names = new Set(Object.values(LATIN_NAMES));
// “The council” opens a sentence and “the council” stands inside one. German nouns keep their capital, articles do not.
const turned = s => (/^\p{Lu}/u.test(s) ? s[0].toLowerCase() : s[0].toUpperCase()) + s.slice(1);
const GERMAN_SMALL = /^(?:Der|Die|Das|Den|Dem|Des|Eine?|Eine[mnrs]|Kein|Keine) /;
const cased = (text, like, code) => /^\p{Lu}/u.test(like) ? text[0].toUpperCase() + text.slice(1) : code === 'de' && !GERMAN_SMALL.test(text) ? text : text[0].toLowerCase() + text.slice(1);

/** The fields of a label, such as “Hire guards · 40 coins”, by themselves. */
function fieldsOf(messages) {
  const fields = new Map();
  for (const [source, target] of Object.entries(messages)) {
    if (!source.includes(' · ') || source.includes('{0}')) continue;
    const from = source.split(' · '), to = target.split(' · ');
    if (from.length === to.length) for (const [i, part] of from.entries()) if (!fields.has(part)) fields.set(part, to[i]);
  }
  return fields;
}

/** The dictionary and, for every message that names a passage in brackets, the same without it, as pages show it, and the passage by itself. */
function withPassages(messages) {
  const more = {}, brackets = /\s*\(([^()]*)\)/g;
  for (const [source, target] of Object.entries(messages)) {
    const { text, found } = bare(source);
    // Whatever stands in brackets keeps its order in every language.
    const from = found.length ? [...source.matchAll(brackets)] : [], to = found.length ? [...target.matchAll(brackets)] : [];
    if (!from.length || from.length !== to.length) continue;
    let rest = target;
    for (const [i, [, passage]] of from.entries()) if (found.includes(passage)) { more[passage] ??= to[i][1]; rest = rest.replace(to[i][0], ''); }
    more[text] ??= rest.trimStart();
  }
  return { ...more, ...messages };
}

function indexTemplates(messages) {
  const index = new Map();
  for (const [source, target] of Object.entries(messages)) {
    if (!source.includes('{0}')) continue;
    const anchor = source.match(word)?.sort((a, b) => b.length - a.length)[0];
    if (!anchor) continue;
    const parts = source.split(/\{\d+\}/);

    if (!index.has(anchor)) index.set(anchor, []);
    // Which texts these can stand for: a figure and its unit, never “Wood” for “{0}d”.
    const numeric = source === '{0}d' ? /^[\d.,]+d$/ : (source === '{0} of {1}' || source === '{0} from {1}' || /^\{0\} (?:d|days?|days\/s|s per day|pages|coins?|waiting|grain|BCE|CE|people|points|hands|men|years|votes|fires|months)$/.test(source)) && /^[+±−-]?[\d.,]+ /;
    // “Bread: 3 of 8” counts; “Stay out of it” does not.
    const counts = parts.indexOf(' of ', 1);
    index.get(anchor).push({ parts, target, numeric, counts, weight: parts.join('').length });
  }
  return index;
}

// No backtracking across arbitrary names, imported content or long journal entries.
function argumentsOf(text, parts, messages) {
  if (!text.startsWith(parts[0]) || !text.endsWith(parts.at(-1))) return;
  let start = parts[0].length;
  const values = [];
  for (let i = 1; i < parts.length; i++) {
    const end = i === parts.length - 1 ? text.length - parts[i].length : text.indexOf(parts[i], start + 1);
    if (end <= start) return;
    const value = text.slice(start, end);
    if (sentenceEnd.test(value) && !Object.hasOwn(messages, value.trim())) return;
    values.push(value);
    start = end + parts[i].length;
  }
  return values;
}

export function translator(code, dictionary, useLatin = false) {
  if (code === 'en') return useLatin ? latinize : s => s;
  const messages = withPassages(dictionary);
  const patterns = indexTemplates(messages), labels = fieldsOf(messages);
  const number = new Intl.NumberFormat(code === 'la' ? 'fr' : code, { maximumFractionDigits: 4 });
  const cache = new Map();
  const lookup = s => Object.hasOwn(messages, s) ? messages[s] : undefined;
  const known = s => {
    const exact = lookup(s) ?? labels.get(s);
    if (exact !== undefined || !s) return exact;
    const twin = lookup(turned(s));
    if (twin) return cased(twin, s, code);
    // “You are an aedile”: an office that somebody holds takes no article.
    const held = s.match(/^an? (.+)$/);
    if (held && lookup(`the ${held[1]}`)) return lookup(held[1]);
    // “in the {0}” with “hill slopes”: the dictionary has the name with its article.
    const place = /^\p{Ll}\S* /u.test(s) && lookup(`The ${s}`);
    if (place) return cased(place, s, code);
    // “the quaestor Marcus Orbius”: an office and whoever holds it.
    const bearer = /^the /i.test(s) && s.match(/(?: \p{Lu}[\p{L}’]*)+$/u);
    if (bearer) for (let at = bearer.index; at > 0; at = s.indexOf(' ', at + 1)) {
      const office = known(s.slice(0, at));
      if (office) return office + s.slice(at);
    }
  };

  // “The council and the people”, “gravel road, streets and bridges”: every item has a message of its own.
  const noun = s => {
    const exact = known(s);
    if (exact !== undefined) return exact;
    for (const cut of [/(, (?:and |or )?)/, /(, (?:and |or )?| and | or )/]) {
      const items = s.split(cut);
      if (items.length > 1 && items.every((x, i) => i % 2 || known(x) !== undefined))
        return items.map((x, i) => i % 2 ? x.replace(/and|or/, w => lookup(w) ?? w) : known(x)).join('');
    }
  };

  function interpolate(pattern, values, inner) {
    return pattern.replace(slot, (_, preposition, i, stop) => {
      let value = inner(values[i]);
      // Contract only at a slot boundary. Names or quotes inside an
      // argument must survive verbatim.
      if (preposition) {
        const article = value.match(/^(?:(?:le|les|el|il|lo|la|i|gli)(?= )|l(?=[’']))/)?.[0];
        const contraction = articles[code]?.[preposition]?.[article];
        if (contraction) value = contraction + value.slice(article.length);
        else if (code === 'fr' && preposition === 'de' && /^[aeiouyàâéèêëîïôœùû]/iu.test(value)) value = 'd’' + value;
        else value = preposition + ' ' + value;
      }
      // An era abbreviation can already supply the sentence's full stop.
      return stop && !value.endsWith('.') ? value + stop : value;
    });
  }

  // Inspect only templates indexed by a word present in this message. Prefer the
  // most specific match, e.g. "Enter {0} with everything open" over "Enter {0}".
  function fitting(s) {
    let best, args;
    for (const token of new Set(s.match(word))) {
      for (const entry of patterns.get(token) ?? []) {
        if (entry.numeric && !entry.numeric.test(s)) continue;
        if (entry.numeric && entry.parts[1] === ' of ' && !/^[\d,.]+ of [\d,.]+$/.test(s)) continue;
        if (best && entry.weight <= best.weight) continue;
        const match = argumentsOf(s, entry.parts, messages);
        if (match && (entry.counts < 1 || [match[entry.counts - 1], match[entry.counts]].every(x => /^[+±−-]?\d/.test(x)))) { best = entry; args = match; }
      }
    }
    // A general prefix such as “Ask {0}” must not consume the first
    // sentence of a longer note or override a more specific standalone message.
    // At a sentence boundary the capital letter may be inside the next
    // argument, as in a farm report ending in "in its barn. {3}".
    return { best, args, whole: !!best && (!sentenceEnd.test(s) || best.parts.some(part => sentenceEnd.test(part) || /[.!?] $/.test(part)) || args.some(arg => sentenceEnd.test(arg))) };
  }

  function phrase(s, depth) {
    if (!s || depth > 9 || /^https?:\/\//.test(s)) return s;
    // Rendered fragments often include a leading space in their last argument.
    // Keep that space outside the lookup, including in nested messages.
    if (/^\s|\s$/.test(s)) return s.replace(/\S[\s\S]*\S|\S/, part => phrase(part, depth));
    if (useLatin && Object.hasOwn(LATIN_NAMES, s)) return LATIN_NAMES[s];
    if (useLatin && names.has(s)) return s;
    const exact = noun(s);
    if (exact !== undefined) return exact;
    // A reference alone is a title and section number. Never localize the
    // dots or commas as decimal separators. Full source notes can be translated.
    if (/^Livy, History of Rome [\d., –—;-]+$/.test(s)) return s;
    if (/^(?:Livy|Cicero|Polybius|Pliny|Varro|Cato|Strabo|CIL) [IVXLC\d., –—-]+$/.test(s)) return s;
    // A numbered citation has an author and work followed by a passage.
    // A reference such as 3.10 must keep both its dot and its trailing zero.
    const citation = s.match(/^(\[\d+\] )(.+?) · (.+)$/);
    if (citation) {
      const [, prefix, title, passage] = citation;
      const section = /^[\d., –—;-]+$/.test(passage) ? passage : phrase(passage, depth + 1);
      return prefix + phrase(title, depth + 1) + ' · ' + section;
    }
    // The dot separates independent fields of a ledger, date or tooltip.
    if (s.includes(' · ')) return s.split(' · ').map(part => phrase(part, depth + 1)).join(' · ');
    if (/^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s) || /^\d+\.\d+$/.test(s))
      return number.format(Number(s.replaceAll(',', '')));
    // “2,981 → 2,927” has no words, and its figures are written as the language writes them.
    if (!/[a-zA-Z]/.test(s)) return s.includes(' → ') ? s.split(' → ').map(x => phrase(x, depth + 1)).join(' → ') : s;
    const inner = x => phrase(x, depth + 1);
    // In a full date, the day and month form one phrase. The year takes
    // the era suffix. Let each use the same forms as the calendar.
    const date = s.match(/^(\d{1,2} [A-Z][a-z]+) (\d+ (?:BCE|CE))$/);
    if (date && lookup('{0} ' + date[1].split(' ')[1]))
      return inner(date[1]) + (code === 'es' ? ' de ' : ' ') + inner(date[2]);
    // Sources can have an attribution ahead of their text.
    const evidence = s.match(/^(From [^:]+?, \d+ BCE)(:? )(.+)$/);
    if (evidence) return inner(evidence[1]) + evidence[2] + inner(evidence[3]);
    const note = s.indexOf('. From ');
    if (note >= 0 && s.includes(' BCE', note)) return inner(s.slice(0, note + 1)) + ' ' + inner(s.slice(note + 2));
    if (s.endsWith(':')) {
      const label = inner(s.slice(0, -1));
      if (label !== s.slice(0, -1)) return label + (code === 'fr' ? '\u00a0:' : ':');
    }
    if (/[.!?,:;]$/.test(s)) {
      const label = noun(s.slice(0, -1));
      if (label) return label + s.at(-1);
    }

    // What follows a label begins with its colon: “: House-plots and seed for 10 households cost 40 coins.”
    if (/^[,:;] /.test(s)) return s.slice(0, 2) + inner(s.slice(2));

    const { best, args, whole } = fitting(s);
    // “Ask Titus Hirrius: streets and bridges”: what stands after the colon is a message of its own,
    // unless a template has the words on both sides.
    const answer = s.match(/^([^:]+): (.+?)([.!?]?)$/), said = answer && !(best?.weight > answer[2].length) && noun(answer[2]);
    if (said) {
      const label = inner(answer[1]);
      if (label !== answer[1]) return `${label}${code === 'fr' ? '\u00a0' : ''}: ${said}${answer[3]}`;
    }
    if (whole) return interpolate(best.target, args, inner);
    // “You answered {0} with {1}” at the head of a sentence, “you answered …” inside one. Of a template that is all but a bare
    // preposition only a figure is a safe argument: “by {0}” is meant for days, not for the family By the Gate.
    const inside = /^\p{Lu}\p{Ll}/u.test(s) && fitting(turned(s));
    if (inside?.whole && inside.best.parts[0] && (inside.best.weight > 4 || /\d/.test(inside.args[0]))) return cased(interpolate(inside.best.target, inside.args, inner), s, code);
    if (s.includes(' → ')) return s.split(' → ').map(inner).join(' → ');
    const times = s.match(/^(.+)( ×[\d,]+)$/);
    if (times) return inner(times[1]) + times[2];
    // A book number can be a translated argument in the title itself.
    // Only strip the citation number if no complete title matched.
    const reference = s.match(/^(\[\d+\] )(.+)$/);
    if (reference) return reference[1] + inner(reference[2]);
    // “Pay for our soldiers” by itself: what is quoted is a message of its own, in the quotation marks of the language.
    const quoted = s.match(/^“([^“”]+)”$/);
    if (quoted) return QUOTES[code].replace('…', () => inner(quoted[1]));
    // Quotation marks and parentheses can belong to a template. Only strip
    // punctuation if no complete template, such as “{0}” waits …, matched.
    const lead = s.match(/^[,.:;!?()“”•·✓✕→+−]+\s*/);
    if (lead && !s.startsWith('(')) return lead[0] + inner(s.slice(lead[0].length));
    // Keep multi-sentence summaries together when embedded in a longer report.
    const sentences = s.split(/(?<=[.!?]) (?=[A-Z“\d])/);
    if (sentences.length > 1) {
      const blocks = [];
      for (let i = 0; i < sentences.length;) {
        let end = Math.min(i + 6, sentences.length);
        for (let block; end > i + 1 && !lookup(block = sentences.slice(i, end).join(' ')) && !fitting(block).whole;) end--;
        blocks.push(inner(sentences.slice(i, end).join(' ')));
        i = end;
      }
      return blocks.join(' ');
    }
    // Election tallies use a final conjunction between names or voting groups.
    const last = s.lastIndexOf(' and ');
    if (last > 0 && (s.includes('(they listen to ') || /^[A-Z][a-z]+ [A-Z][a-z]+(?:, | and )/.test(s))) {
      return inner(s.slice(0, last)) + ' ' + (lookup('and') || 'and') + ' ' + inner(s.slice(last + 5));
    }
    if (s.includes(' (they listen to ') && s.includes('), '))
      return s.split(/(?<=\)), /).map(inner).join(', ');
    const attribution = s.match(/^(.+?) (\(they listen to .+\))$/);
    if (attribution && !attribution[1].includes(' (they listen to ') && !attribution[2].includes('),')) return inner(attribution[1]) + ' ' + inner(attribution[2]);
    const aside = s.match(/^(.+?) (\([\d/]+\))$/);
    if (aside) return inner(aside[1]) + ' ' + aside[2];
    // Break ledger fields before an initial number can swallow the unit of
    // its quantity. Numbers with grouping commas are still one field.
    const fields = s.split(/([:;] +|\n+| +[—|/] +)/);
    if (fields.length > 1) return fields.map((x, i) => {
      if (!(i % 2)) return inner(x);
      return code === 'fr' && /^[:;]/.test(x) ? '\u00a0' + x : x;
    }).join('');
    const count = s.match(/^([±+−-]?[\d,.]+%?) (.+)$/);
    if (count) return inner(count[1]) + ' ' + inner(count[2]);
    const edge = s.match(/^([\s,.:;!?()“”•✓✕→+−]*)(.*?)([\s,.:;!?()“”]+)$/);
    if (edge) return edge[1] + inner(edge[2]) + edge[3];
    if (s.includes(', ')) return s.split(', ').map(inner).join(', ');
    return useLatin ? latinize(s) : s;
  }
  return source => {
    if (!source || typeof source !== 'string') return source;
    if (cache.has(source)) return cache.get(source);
    const text = source.replace(/\S[\s\S]*\S|\S/, s => phrase(s, 0));
    if (cache.size >= 4096) cache.clear();
    cache.set(source, text);
    return text;
  };
}

let language = 'en', catalog = {}, latin = false, observer, revision = 0;
export const latinNames = () => latin || language === 'la';
export const currentLanguage = () => language;
export let translate = s => s;

const ATTRS = ['title', 'data-tip', 'data-label', 'aria-label', 'aria-description', 'aria-valuetext', 'placeholder', 'alt'];
const SKIP = 'script,style,textarea,code,pre,kbd,[translate="no"],[lang="la"]:not(html),[contenteditable="true"]';
const originals = new WeakMap();

// Store the last rendering alongside its source. A game update that replaces
// the value while a translation is visible becomes the new source.
function update(node, key, value) {
  const known = originals.get(node);
  const old = known?.get(key);
  const source = old?.rendered === value ? old.source : value;
  if (old?.rendered === value && old.revision === revision) return;
  const rendered = translate(source);
  if (source !== rendered) {
    if (!known) originals.set(node, new Map());
    originals.get(node).set(key, { source, rendered, revision });
  } else known?.delete(key);
  if (rendered === value) return;
  if (key) node.setAttribute(key, rendered);
  else {
    const parent = node.parentElement;
    if (parent.tagName === 'OPTION' && !parent.hasAttribute('value')) parent.setAttribute('value', parent.value);
    node.data = rendered;
  }
}

function visit(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    if (node.parentElement && !node.parentElement.closest(SKIP) && node.data.trim()) update(node, '', node.data);
  } else if (node.nodeType === Node.ELEMENT_NODE && !node.closest(SKIP)) {
    for (const key of ATTRS) if (node.hasAttribute(key)) update(node, key, node.getAttribute(key));
  }
}

function subtree(root) {
  visit(root);
  if (root.nodeType !== Node.ELEMENT_NODE || root.closest(SKIP)) return;
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
    node => node.matches?.(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) visit(n);
}

export function setLanguage(code, messages, latinPreference, root = document.body) {
  observer?.disconnect();
  revision++;
  const restore = language !== 'en' || latin;
  language = code;
  catalog = messages;
  latin = !!latinPreference;
  document.documentElement.lang = language;
  translate = translator(language, catalog, latinNames());
  if (restore || language !== 'en' || latin) subtree(root);
  if (language === 'en' && !latin) return;
  observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'childList') record.addedNodes.forEach(subtree);
      else visit(record.target);
    }
  });
  observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}

export function setLatinNames(value) {
  setLanguage(language, catalog, value);
}
