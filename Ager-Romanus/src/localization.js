import { LATIN_NAMES, latinize } from './latin-names.js';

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
const quotes = { fr: ['«\u00a0', '\u00a0»'], de: ['„', '“'] }, word = /[a-zA-Z]+/g;
const sentenceEnd = /[.!?] [A-Z“]/;
const names = new Set(Object.values(LATIN_NAMES));

function indexTemplates(messages) {
  const index = new Map();
  for (const [source, target] of Object.entries(messages)) {
    if (!source.includes('{0}')) continue;
    const anchor = source.match(word)?.sort((a, b) => b.length - a.length)[0];
    if (!anchor) continue;
    const parts = source.split(/\{\d+\}/);

    if (!index.has(anchor)) index.set(anchor, []);
    const numeric = source === '{0} of {1}' || source === '{0} from {1}' || /^\{0\} (?:d|days?|days\/s|s per day|pages|coins?|waiting|grain|BCE|CE|people|points|hands|men|years|votes|fires|months)$/.test(source);
    index.get(anchor).push({ parts, target, numeric, weight: parts.join('').length });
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

export function translator(code, messages, useLatin = false) {
  if (code === 'en') return useLatin ? latinize : s => s;
  const patterns = indexTemplates(messages);
  const number = new Intl.NumberFormat(code === 'la' ? 'fr' : code, { maximumFractionDigits: 4 });
  const cache = new Map();
  const lookup = s => Object.hasOwn(messages, s) ? messages[s] : undefined;

  function interpolate({ target: pattern, parts }, values, inner) {
    return pattern.replace(slot, (_, preposition, i, stop, at) => {
      // “The council” at the head of an English sentence may stand inside the other one: it is read as “the council”, and has its capital only where it opens.
      const headed = values[i].startsWith('The ') && /(?:^|[.!?] )$/.test(parts[i]);
      let value = inner(headed ? 't' + values[i].slice(1) : values[i]);
      if (headed) value = value[0][!preposition && /(?:^|[.!?] )$/.test(pattern.slice(0, at)) ? 'toLocaleUpperCase' : code === 'de' && !/^D(?:er|ie|as) /.test(value) ? 'toString' : 'toLocaleLowerCase'](code) + value.slice(1);
      // Greek sentences have the article of a name in them: “ο {0}” with “ο ταμίας” is “ο ταμίας”.
      if (code === 'el' && /(?:^|[ («])(?:ο|η|το|οι|τα|του|της|των|τον|την|τους|τις|στον|στην|στο|στους|στις|στα) $/i.test(pattern.slice(0, at))) value = value.replace(/^(?:ο|η|το|οι|τα) /i, '');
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

  /** A phrase of the catalog, whether it opens a sentence with a capital or stands inside one. German nouns keep their capital. */
  function known(s) {
    const exact = lookup(s);
    if (exact !== undefined || !/^[A-Za-z][a-z]/.test(s)) return exact;
    const inside = s[0] === s[0].toLowerCase(), first = inside ? 'toUpperCase' : 'toLowerCase', other = lookup(s[0][first]() + s.slice(1));
    return !other || inside && code === 'de' ? other : other[0][inside ? 'toLocaleLowerCase' : 'toLocaleUpperCase'](code) + other.slice(1);
  }

  /** What is put together from known phrases: a label and its figure (“Timber −16”), a list, two joined by “and” or “or”, an office and the name of its holder. */
  function composed(s, depth) {
    const figure = s.match(/^(.*[^\d\s,.;:+±−×-]) ((?:× ?|[+±−-])?[\d.,]+%?)$/), label = figure && known(figure[1]);
    if (label) return `${label} ${phrase(figure[2], depth + 1)}`;
    const list = s.includes(', ') && s.split(', ').map(known);
    if (list && list.every(Boolean)) return list.join(', ');
    const pair = s.match(/^(.+) (and|or) ([^,]+)$/);
    if (pair) {
      const [first, second] = [pair[1], pair[3]].map(x => phrase(x, depth + 1));
      if (first !== pair[1] && second !== pair[3]) return `${first} ${lookup(pair[2]) ?? pair[2]} ${second}`;
    }
    if (!s.startsWith('the ')) return;
    for (let i = s.lastIndexOf(' '); /[A-Z]/.test(s[i + 1]); i = s.lastIndexOf(' ', i - 1)) {
      const office = lookup(s.slice(0, i));
      if (office) return office + s.slice(i);
    }
  }

  function phrase(s, depth) {
    if (!s || depth > 9 || /^https?:\/\//.test(s)) return s;
    // Rendered fragments often include a leading space in their last argument.
    // Keep that space outside the lookup, including in nested messages.
    if (/^\s|\s$/.test(s)) return s.replace(/\S[\s\S]*\S|\S/, part => phrase(part, depth));
    if (useLatin && Object.hasOwn(LATIN_NAMES, s)) return LATIN_NAMES[s];
    if (useLatin && names.has(s)) return s;
    const exact = known(s);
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
    if (!/[a-zA-Z]/.test(s)) return s;
    const inner = x => phrase(x, depth + 1);
    // In a full date, the day and month form one phrase. The year takes
    // the era suffix. Let each use the same forms as the calendar.
    const date = s.match(/^(\d{1,2} [A-Z][a-z]+) (\d+ (?:BCE|CE))$/);
    if (date && lookup('{0} ' + date[1].split(' ')[1]))
      return inner(date[1]) + (code === 'es' ? ' de ' : ' ') + inner(date[2]);
    // Sources can have an attribution ahead of their text.
    const evidence = s.match(/^(From [^:]+? BCE[.:]) (.+)$/);
    if (evidence) return inner(evidence[1]) + ' ' + inner(evidence[2]);
    const note = s.indexOf('. From ');
    if (note >= 0 && s.includes(' BCE', note)) return inner(s.slice(0, note + 1)) + ' ' + inner(s.slice(note + 2));
    if (s.endsWith(':')) {
      const label = inner(s.slice(0, -1));
      if (label !== s.slice(0, -1)) return label + (code === 'fr' ? '\u00a0:' : ':');
    }
    if (/[.!?,:;]$/.test(s)) {
      const label = lookup(s.slice(0, -1));
      if (label) return label + s.at(-1);
    }
    // Inspect only templates indexed by a word present in this message. Prefer the
    // most specific match, e.g. "Enter {0} with everything open" over "Enter {0}".
    let best, args;
    for (const token of new Set(s.match(word))) {
      for (const entry of patterns.get(token) ?? []) {
        if (entry.numeric && !/^[+±−-]?[\d.,]+ /.test(s)) continue;
        if (entry.numeric && entry.parts[1] === ' of ' && !/^[\d,.]+ of [\d,.]+$/.test(s)) continue;
        if (best && entry.weight <= best.weight) continue;
        const match = argumentsOf(s, entry.parts, messages);
        if (match) { best = entry; args = match; }
      }
    }
    // A general prefix such as “Ask {0}” must not consume the first
    // sentence of a longer note or override a more specific standalone message.
    // At a sentence boundary the capital letter may be inside the next
    // argument, as in a farm report ending in "in its barn. {3}".
    if (best && (!sentenceEnd.test(s) || best.parts.some(part => sentenceEnd.test(part) || /[.!?] $/.test(part)) ||
      args.some(arg => sentenceEnd.test(arg)))) {
      const text = interpolate(best, args, inner);
      // An office that now opens the sentence takes its capital.
      return /^[A-Z]/.test(s) && best.target.startsWith('{') ? text[0].toLocaleUpperCase(code) + text.slice(1) : text;
    }
    // A book number can be a translated argument in the title itself.
    // Only strip the citation number if no complete title matched.
    const reference = s.match(/^(\[\d+\] )(.+)$/);
    if (reference) return reference[1] + inner(reference[2]);
    // Quotation marks and parentheses can belong to a template. Only strip
    // punctuation if no complete template, such as “{0}” waits …, matched.
    // A remark standing alone is known without its quotation marks.
    const said = s.match(/^“([^“”]+)”$/)?.[1], heard = said && inner(said);
    if (said && heard !== said) { const [open, close] = quotes[code] ?? ['«', '»']; return open + heard + close; }
    const lead = s.match(/^[,.:;!?()“”•·◆✓✕→+−]+\s*/);
    if (lead && !s.startsWith('(')) return lead[0] + inner(s.slice(lead[0].length));
    // Keep multi-sentence summaries together when embedded in a longer report.
    const sentences = s.split(/(?<=[.!?]) (?=[A-Z“]|\d+ (?:coins?|grain|places?)\b)/);
    if (sentences.length > 1) {
      const blocks = [];
      for (let i = 0; i < sentences.length;) {
        let end = Math.min(i + 6, sentences.length);
        while (end > i + 1 && !lookup(sentences.slice(i, end).join(' '))) end--;
        blocks.push(inner(sentences.slice(i, end).join(' ')));
        i = end;
      }
      return blocks.join(' ');
    }
    // Election tallies use a final conjunction between names or voting groups.
    const last = s.lastIndexOf(' and ');
    if (last > 0 && (s.includes('(they listen to ') || /^[A-Z][a-z]+(?: [A-Z][a-z]+)+(?:, | and )/.test(s))) {
      return inner(s.slice(0, last)) + ' ' + (lookup('and') || 'and') + ' ' + inner(s.slice(last + 5));
    }
    if (s.includes(' (they listen to ') && s.includes('), '))
      return s.split(/(?<=\)), /).map(inner).join(', ');
    const attribution = s.match(/^(.+?) (\(they listen to .+\))$/);
    if (attribution && !attribution[1].includes(' (they listen to ') && !attribution[2].includes('),')) return inner(attribution[1]) + ' ' + inner(attribution[2]);
    const aside = s.match(/^(.+?) (\([\d/]+\))$/);
    if (aside) return inner(aside[1]) + ' ' + aside[2];
    const joined = composed(s, depth);
    if (joined) return joined;
    // Break ledger fields before an initial number can swallow the unit of
    // its quantity. Numbers with grouping commas are still one field.
    const fields = s.split(/([:;] +|\n+| +[–—|/] +)/);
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
