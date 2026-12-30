import { ROMAN_DAY } from './civil-calendar.js';
import { LATIN_NAMES, latinize } from './latin-names.js';
import { bare as unbracketed } from './citations.js';

// The simulation, saves and replays use the same source messages in every language.
// Translate only at the point of display. Templates can reorder their arguments.
// The word before a slot may have to join with what fills it: “à” and “le marché”, “bei” and “die Stadt”.
const slot = /(?:(?<!\p{L})(à|de|que|a|di|da|in|su|nach|von|mit|bei|zu|aus|seit|vor|binnen|[οηΟΗ]|[τΤ][οα]|[οΟ]ι) )?\{(\d+)\}(\.(?!\.))?/gu;
const joined = stem => Object.fromEntries(['il', 'lo', 'la', 'i', 'gli', 'le', 'l'].map(article => [article, stem + { il: 'l', lo: 'llo', la: 'lla', i: 'i', gli: 'gli', le: 'lle', l: 'll' }[article]]));
const articles = {
  fr: { 'à': { le: 'au', les: 'aux' }, de: { le: 'du', les: 'des' } },
  es: { a: { el: 'al' }, de: { el: 'del' } },
  it: { a: joined('a'), di: joined('de'), da: joined('da'), in: joined('ne'), su: joined('su') }
};
const VOWEL = /^[aeiouyàâéèêëîïôœùû]/iu;
/** German after a preposition that asks for the dative: “355 Tage”, “die Stadt”, “ein öffentlicher Speicher”. Whether “die” is one or many is told by the English word. */
function dative(value, english) {
  const span = /^(\d[\d.]*) (?:Tage|Monate|Jahre)$/.exec(value) ?? /^(ein) (?:Tag|Monat|Jahr)$/.exec(value); if (span) return span[1] === 'ein' ? `einem ${value.slice(4)}` : `${value}n`;
  const thing = /^(der|die|das|eine?) (?:(\p{Ll}+?)e[rs]? )?(\p{Lu}[\p{L}-]*)(.*)$/u.exec(value); if (!thing) return value;
  const [, article, quality, noun, rest] = thing, many = article === 'die' && /^the (?:[\p{Ll}-]+ )*?[\p{L}-]+[^s]s\b/u.test(english);
  return `${many ? 'den' : { die: 'der', eine: 'einer', ein: 'einem' }[article] ?? 'dem'} ${quality ? `${quality}en ` : ''}${noun}${many && !/[ns]$/.test(noun) ? 'n' : ''}${rest}`;
}
const QUOTES = { fr: '«\u00a0…\u00a0»', es: '«…»', it: '«…»', de: '„…“', la: '«…»', el: '«…»' };
const word = /[a-zA-Z]+/g;
/** Where one sentence ends and the next begins; before a figure only after a word that is no abbreviation. */
const FIGURE_NEXT = '(?<=\\p{Ll}{2}[.!?])(?<!\\b(?:vol|fig|chap|cap|sect|no|pp|ca|cf|ch|nr|bk|ff|ed|col)\\.) (?=\\d)';
const sentenceEnd = new RegExp(`[.!?] [A-Z“(\\uE000-\\uF8FF]|${FIGURE_NEXT}`, 'u'), between = new RegExp(`(?<=[.!?][”’)]?) (?=[A-Z“(\\uE000-\\uF8FF])|${FIGURE_NEXT}|(?<=\\d\\.) (?=\\d+ \\p{Ll}{4})`, 'u');
/** A template of a few letters, or of words that only join, says little by itself: “{0}, and {1}.”, “{0} behind {1}”. “Ask {0}: {1}” says more. */
const JOINING = new Set('a an and at behind between by from in into is of on or the to under with'.split(' '));
const FIGURE = /^[±+−-]?[\d.,]+%?$/;
/** A text with the stop of its sentence, which an abbreviation at its end may have brought along: “171 av. J.-C.” */
const ended = (said, stop) => said.endsWith('.') && stop.startsWith('.') ? said + stop.slice(1) : said + stop;
function isLight(parts) {
  const own = parts.join(' ');
  return own.length < parts.length + 6 && !own.includes(':') || parts.length < 4 && own.length < 20 && !/\d/.test(own) && (own.match(word) ?? []).every(w => JOINING.has(w));
}
const names = new Set(Object.values(LATIN_NAMES));
/** Names in a row: words with a capital each, commas between them and a conjunction. */
const NAMES = /^\p{Lu}[\p{L}’]*(?: \p{Lu}[\p{L}’]*)*(?:(?:, | and )\p{Lu}[\p{L}’]*(?: \p{Lu}[\p{L}’]*)*)+$/u;
/** Every Roman date of a text, with or without the year of the city and the Gregorian date beside it. Its stops end no sentence: while the rest is said, one sign stands for it. */
const ROMAN = new RegExp(`(${ROMAN_DAY})(?: (\\d+ AUC))?(?: \\(([^()]+)\\)|( (?:· )?)(\\d{1,2} \\p{Lu}\\p{Ll}+ \\d+ (?:BCE|CE)))?`, 'gu');
const SIGN = 0xE000, SIGNS = /([\uE000-\uF8FF])(\.?)/g, DATED = /^[\uE000-\uF8FF]$/;
// “The council” opens a sentence and “the council” stands inside one. German nouns keep their capital, articles do not.
const turned = s => (/^\p{Lu}/u.test(s) ? s[0].toLowerCase() : s[0].toUpperCase()) + s.slice(1);
const GERMAN_SMALL = /^(?:Der|Die|Das|Den|Dem|Des|Eine?|Eine[mnrs]|Kein|Keine) /;
/** The article at the head of a name: “L’armée d’Hannibal” by itself, “aux mains de l’armée d’Hannibal” inside a sentence. */
const HEADS = { fr: /^(?:L’|(?:Les?|La|Une?) )/, es: /^(?:El|La|Los|Las|Una?) /, it: /^(?:(?:L|Un)’|(?:Il|Lo|La|I|Gli|Le|Un[ao]?) )/, de: GERMAN_SMALL, el: /^(?:Ο|Η|Το|Οι|Τα|Τον|Την|Ένας|Μια|Ένα) / };
/** What stands before a slot that opens a sentence, and before one where a name may keep the capital it has by itself: “Lost: The upper streets”. */
const OPENS = /(?:^|[.!?·—] |[«„“]\s?)$/, KEEPS = /(?:^|[.!?:·—] |[«„“(]\s?)$/, GREEK_ARTICLE = /^(?:ο|η|το|οι|τα|ένας|μια|ένα|κανείς) /;
const capital = s => s[0].toUpperCase() + s.slice(1);
const cased = (text, like, code) => /^\p{Lu}/u.test(like) ? capital(text) : code === 'de' && !GERMAN_SMALL.test(text) ? text : text[0].toLowerCase() + text.slice(1);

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

/** The dictionary and, for every message that names a passage in brackets, the same without it, as pages show it, and the passage by itself; and what is said, without its quotation marks. */
function withPassages(messages) {
  const more = {}, brackets = /\s*\(([^()]*)\)/g;
  for (const [source, target] of Object.entries(messages)) {
    // An answer that is only something said, “The wet one”, stands without its quotation marks where the sentence has them.
    const said = /^“([^“”]+)”$/.exec(source), so = said && /^[«„]\u00a0?([^«»„“]+?)\u00a0?[»“]$/.exec(target); if (so) more[said[1]] ??= so[1];
    const { text, found } = unbracketed(source);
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
    // Which texts a figure and its unit can stand for: never “Wood” for “{0}d”.
    const numeric = source === '{0}d' ? /^[\d.,]+d$/ : (source === '{0} of {1}' || source === '{0} from {1}' || source === '{0} to {1} BCE' || /^\{0\} (?:d|days?|days\/s|s per day|pages|coins?|waiting|grain|timber|stone|iron|clay|wool|salt|wine|fish|olive oil|woollen cloth|(?:roof )?tiles|amphorae|BCE|CE|people|points|times|hands|men|years|votes|fires|fields|months|January|February|March|April|May|June|July|August|September|October|November|December|Quinctilis|Sextilis)\.?$/.test(source)) && /^(?:[+±−-]?[\d.,]+|[IVXLC]+) /;
    // “Go into {0}” may become “{0} betreten”: then what fills the slot opens the sentence.
    index.get(anchor).push({ parts, target, numeric, opens: target.startsWith('{'), weight: parts.join('').length, light: isLight(parts), goesOn: !parts.at(-1) && !/\{\d+\}$/.test(target), ratio: parts.lastIndexOf(' of ', parts.length - 2) });
  }
  return index;
}

// No backtracking across arbitrary names, imported content or long journal entries. A slot that follows a word or a stop
// without a space holds what is only sometimes said (“… had of your house.{3}”), and may be empty.
function argumentsOf(text, parts, messages) {
  if (!text.startsWith(parts[0]) || !text.endsWith(parts.at(-1))) return;
  let start = parts[0].length;
  const values = [];
  for (let i = 1; i < parts.length; i++) {
    const least = /[\p{L}\d.!?)”]$/u.test(parts[i - 1]) ? 0 : 1, end = i === parts.length - 1 ? text.length - parts[i].length : text.indexOf(parts[i], start + least);
    if (end < start + least) return;
    const value = text.slice(start, end);
    // One sentence at most, but for a message of its own and for what is quoted in it.
    if (sentenceEnd.test(value) && !Object.hasOwn(messages, value.trim()) && sentenceEnd.test(value.replace(/“[^“”]*”/g, '“”'))) return;
    values.push(value);
    start = end + parts[i].length;
  }
  return values;
}

/** What tells an English piece of a sentence from a name, a figure or a word of Latin. */
const ENGLISH = /\b(?:the|of|and|or|an?|to|in|is|are|was|were|has|have|had|for|with|at|on|by|from|its?|his|her|he|she|they|their|you|your|not|no|be|who|that|this|which|will|as|than|more|less|when|if|but|until|before|after|It|He|She|They|You|Your|There|When|If|Nobody|Somebody)\b|\b[a-z]{3,} [a-z]{3,} [a-z]{3,}\b/;
/** The name of a person or a place: every word of it has a capital. */
const NAME = /^\p{Lu}[\p{L}’'.-]*(?: \p{Lu}[\p{L}’'.-]*)*$/u;

export function translator(code, dictionary, useLatin = false) {
  if (code === 'en') return useLatin ? latinize : s => s;
  const messages = withPassages(dictionary), patterns = indexTemplates(messages), labels = fieldsOf(messages);
  const number = new Intl.NumberFormat(code === 'la' ? 'fr' : code, { maximumFractionDigits: 4 });
  const cache = new Map();
  const lookup = s => Object.hasOwn(messages, s) ? messages[s] : undefined;
  /** A message, or the same one at the other end of a sentence: “The traders” there, “the traders” here. */
  function known(s) {
    const exact = lookup(s) ?? labels.get(s); if (exact !== undefined || !/^[a-z]/i.test(s)) return exact;
    const other = lookup(turned(s)); if (other || /[.!?,:;]$/.test(s)) return other && cased(other, s, code);
    if (/^(?:the|an?) /i.test(s)) return bare(s);
    // “in the {0}” with “hill slopes”: the dictionary has the name with its article.
    const place = /^\p{Ll}\S* /u.test(s) ? lookup(`The ${s}`) : undefined; if (place) return cased(place, s, code);
    // “Settle the veterans” in a list of goals, “Settle the veterans.” by itself.
    const sentence = s.includes(' ') ? lookup(`${s}.`) : undefined; return sentence?.endsWith('.') && !/\b\p{L}{1,3}\.$/u.test(sentence) ? sentence.slice(0, -1) : undefined;
  }
  /** “the honorific statue”, “an aedile”: a thing known by its name alone goes without its article. */
  function bare(s) { const thing = s.replace(/^(?:the|an?) /i, ''), name = known(thing) ?? (NAME.test(thing) ? thing : undefined); return name === undefined || /^[a-z]/.test(s) ? name : name[0].toUpperCase() + name.slice(1); }
  /** “the terraces in the river farms”: a thing and its place, each known here. */
  function placed(s) { const m = /^(the .+) in (the .+)$/.exec(s); return m !== null && known(m[1]) !== undefined && known(m[2]) !== undefined; }
  /** “The traders, the veterans and the freed people”, “the duovir or Marcus Allius”: things that each have a name here, or need none; with `figures`, sums of them too. “When there is a market place, and when …”: conditions one after another. “Grain (day 120)”: a thing and its day. */
  function list(s, inner, figures) {
    // “Streets and bridges, wells and cisterns”: at the commas first, since a thing may have an “and” in its name.
    for (const cut of [/(, (?:and |or )?)/, /(, (?:and |or )?| and | or )/]) {
      const parts = s.split(cut); if (parts.length < 3 || parts.length > 19) continue;
      if (parts.every((x, i) => i % 2 || NAME.test(x) || DATED.test(x) || known(x) !== undefined || placed(x) || figures && counted(x) !== undefined || titled(x, inner) !== undefined || (figures && x.startsWith('when ') || known(x.replace(/ \(day \d+\)$/, '')) !== undefined) && sure(() => inner(x)) !== undefined))
        return parts.map((x, i) => i % 2 ? x.replace(/and|or/, word => lookup(word) ?? word) : inner(x)).join('');
    }
    // “Seed on loan and streets and bridges”: two things, and one of them has an “and” of its own.
    for (const { 0: and, index } of s.matchAll(/ (?:and|or) /g)) { const two = [s.slice(0, index), s.slice(index + and.length)]; if (two.every(x => known(x) !== undefined)) return two.map(inner).join(and.replace(/and|or/, word => lookup(word) ?? word)); }
    return undefined;
  }
  /** “480 grain”, “72% of what they need”, “common households +2”: a figure before or after a thing that has a name here. */
  function counted(s) {
    const m = /^[+−-]?(\d[\d,.]*)(%? .+)$/.exec(s); if (m) return lookup(`{0}${m[2]}`) ?? known(m[2].replace(/^%? /, ''));
    const after = /^(.+) [+−-]?\d[\d,.]*%?$/.exec(s); return after && !JOINING.has(after[1].toLowerCase()) ? known(after[1]) : undefined;
  }
  /** “the praetor Lucius Canuleius”: an office that has a name here, and whoever holds it. “Avle Camna of Vulci”: a man and his town. */
  function titled(s, inner) {
    const native = /^(\p{Lu}[\p{L}’'-]+(?: \p{Lu}[\p{L}’'-]+){0,2}) of (\p{Lu}.+)$/u.exec(s);
    if (native && known(native[1]) === undefined && (NAME.test(native[2]) || known(native[2]) !== undefined)) return interpolate(lookup('{0} of the town {1}') ?? '{0} of {1}', native.slice(1), inner);
    if (!/^(?:the|a|an) /i.test(s)) return undefined;
    for (const { index } of s.matchAll(/ (?=\p{Lu})/gu)) if (NAME.test(s.slice(index + 1)) && known(s.slice(0, index)) !== undefined) return `${inner(s.slice(0, index))} ${s.slice(index + 1)}`;
    return undefined;
  }

  /** `parts`: the English around the arguments. “The council” at the head of a sentence there may stand inside the other one, and has its capital only where it opens. */
  function interpolate(pattern, values, inner, parts = []) {
    const said = pattern.replace(slot, (_, preposition, i, stop, at) => {
      const before = pattern.slice(0, at), headed = values[i].startsWith('The ') && /(?:^|[.!?] )$/.test(parts[i] ?? '…');
      let value = inner(headed ? 't' + values[i].slice(1) : values[i]);
      if (headed && !preposition && OPENS.test(before)) value = capital(value);
      if ((preposition || !KEEPS.test(before)) && HEADS[code]?.test(value)) value = value.split(', ').map(x => HEADS[code].test(x) ? x[0].toLowerCase() + x.slice(1) : x).join(', ');
      // Contract only at a slot boundary. Names or quotes inside an
      // argument must survive verbatim.
      if (preposition) {
        const article = value.match(/^(?:(?:le|les|el|il|lo|la|i|gli)(?= )|l(?=[’']))/)?.[0];
        const contraction = articles[code]?.[preposition]?.[article];
        if (contraction) value = contraction + value.slice(article.length);
        else if (code === 'fr' && (preposition === 'de' || preposition === 'que') && VOWEL.test(value)) value = preposition.slice(0, -1) + '’' + value;
        // Greek sentences have the article of a name in them, and an office brings its own: “Ο {0}” with “οι άποικοι” is “Οι άποικοι”.
        else if (code === 'el' && GREEK_ARTICLE.test(value)) value = /^\p{Lu}/u.test(preposition) ? capital(value) : value;
        else value = `${preposition} ${code === 'de' && !(preposition === 'in' && /^d/.test(value)) ? dative(value, values[i]) : value}`;
      }
      // An era abbreviation can already supply the sentence's full stop.
      return stop && !value.endsWith('.') ? value + stop : value;
    });
    return values.includes('') ? said.replace(/ (?=[ .]|$)/g, '') : said;
  }

  /** The templates that can stand for a text, with what each would fill in, the most specific first; those with an empty slot come last. */
  function fitting(s) {
    const found = [], long = sentenceEnd.test(s);
    for (const token of new Set(s.match(word))) for (const entry of patterns.get(token) ?? []) {
      if (entry.numeric && !entry.numeric.test(s)) continue;
      if (entry.numeric && entry.parts[1] === ' of ' && !/^(?:[\d,.]+ of [\d,.]+|[IVXLC]+ of [IVXLC]+)$/.test(s)) continue;
      const args = argumentsOf(s, entry.parts, messages);
      // Of “24 clay + 4 timber” the timber is only four: nothing before a plus belongs to the thing at the end.
      if (args && entry.parts[0] === '' && args[0].includes(' + ')) continue;
      // “An inscription: Marcus Aelius, by decree of the council …”: the label is a message of its own.
      if (args && entry.parts[0] === '') { const at = args[0].indexOf(': '); if (at > 0 && known(args[0].slice(0, at)) !== undefined) continue; }
      // “{0} days” counts something, and so does “{0} of {1}” inside a longer message.
      if (args && (entry.numeric && args.length === 1 && !FIGURE.test(args[0]) || entry.ratio > 0 && !/\d|^[IVXLC]+$/.test(args[entry.ratio - 1]))) continue;
      // “{0} wants to open {1}” is a title, and the answer after its colon stands outside a sentence that goes on after the tavern: “… möchte eine Schenke eröffnen: Ja”.
      if (args && entry.goesOn && /: [A-Z“]/.test(args.at(-1))) continue;
      // “common households {0}” is one entry of a list, and its figure ends at the comma: “−2, the landed council −2, war”.
      if (args && !entry.parts.at(-1) && /^[±+−-]\d+, /.test(args.at(-1))) continue;
      // A general prefix such as “Ask {0}” must not consume the first sentence of a longer note. At a sentence boundary
      // the capital letter may be inside the next argument, as in a farm report ending in "in its barn. {3}".
      if (args && (!long || entry.parts.some(part => sentenceEnd.test(part) || /[.!?] $/.test(part)) || args.some(arg => sentenceEnd.test(arg)))) found.push({ entry, args });
    }
    return found.sort((a, b) => a.args.includes('') - b.args.includes('') || b.entry.weight - a.entry.weight);
  }

  function phrase(s, depth) {
    if (!s || /^https?:\/\//.test(s)) return s;
    if (depth > 9) { if (ENGLISH.test(s)) lost++; return s; }
    const held = cache.get(s); if (held) { lost += held.lost; kept += held.kept; return held.said; }
    const missing = lost, english = kept, said = compose(s, depth);
    if (cache.size >= 8192) cache.clear();
    // At the bottom of a long sentence the pieces below are no longer looked at: that is no answer for another sentence.
    if (depth < 7) cache.set(s, { said, lost: lost - missing, kept: kept - english });
    return said;
  }

  function compose(s, depth) {
    const inner = x => phrase(x, depth + 1);
    // Rendered fragments often include a leading space in their last argument.
    // Keep that space outside the lookup, including in nested messages.
    if (/^\s|\s$/.test(s)) return s.replace(/\S[\s\S]*\S|\S/, part => phrase(part, depth));
    if (useLatin && Object.hasOwn(LATIN_NAMES, s)) return LATIN_NAMES[s];
    if (useLatin && names.has(s)) return s;
    const exact = known(s);
    if (exact !== undefined) return exact;
    // “Sit down. You take the light ones.”: what somebody says is one message, in the quotation marks of the language.
    const speech = /^“([^“”]+)”$/.exec(s), spoken = speech ? known(speech[1]) ?? sure(() => inner(speech[1])) : undefined;
    if (spoken !== undefined) return QUOTES[code].replace('…', () => spoken);
    // The days before the Kalends, Nones and Ides are written in Latin everywhere.
    if (/^(?:a\.d\.|pr(?:id)?\.) ?(?:[IVXL]+ |$)/.test(s)) return s;
    // A reference alone is a title and section number. Never localize the
    // dots or commas as decimal separators. Full source notes can be translated.
    const livy = /^Livy, (History of Rome [\d., –—;-]+)$/.exec(s); if (livy) return `${lookup('Livy') ?? 'Livy'}, ${lookup(livy[1]) ?? livy[1]}`;
    const cited = /^(Livy|Cicero|Polybius|Pliny|Varro|Cato|Strabo|Appian|Diodorus|Theophrastus|CIL) ([IVXLC\d., –—-]+)$/.exec(s); if (cited) return `${lookup(cited[1]) ?? cited[1]} ${cited[2]}`;
    // A numbered citation has an author and work followed by a passage.
    // A reference such as 3.10 must keep both its dot and its trailing zero.
    const citation = s.match(/^(\[\d+\] )(.+?) · (.+)$/);
    if (citation) {
      const [, prefix, title, passage] = citation;
      const section = /^[\d., –—;-]+$/.test(passage) ? passage : phrase(passage, depth + 1);
      return prefix + phrase(title, depth + 1) + ' · ' + section;
    }
    // Each line of a tooltip stands alone.
    if (s.includes('\n')) return s.split('\n').map(line => phrase(line, depth + 1)).join('\n');
    // “Welcome back. It is 1 March · 240 BCE.”: the dot of a date inside a sentence separates nothing.
    const dated = s.replace(/(\p{Ll}[^·]* \d{1,2} \p{Lu}\p{Ll}+) · (\d+ (?:BCE|CE)(?=[.,;:)]|$))/gu, '$1 $2');
    if (dated !== s) return phrase(dated, depth);
    // “Open the accounts →”, “13 d ↗”, “Etruria ·”: the sign belongs to the button or to the field that follows.
    const arrow = /^(.+?)( [→↗·])$/.exec(s); if (arrow && !fitting(s).some(f => f.entry.parts.at(-1).endsWith(arrow[2]))) return inner(arrow[1]) + arrow[2];
    // The dot separates independent fields of a ledger, date or tooltip.
    if (s.includes(' · ')) return s.split(' · ').map(part => whole(part, depth + 1)).join(' · ');
    if (/^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s) || /^\d+\.\d+$/.test(s))
      return number.format(Number(s.replaceAll(',', '')));
    // “2,981 → 2,927” has no words, and its figures are written as the language writes them.
    if (!/[a-zA-Z]/.test(s)) return s.includes(' → ') ? s.split(' → ').map(x => phrase(x, depth + 1)).join(' → ') : s;
    // In a full date, the day and month form one phrase. The year takes
    // the era suffix. Let each use the same forms as the calendar.
    const date = s.match(/^(\d{1,2} [A-Z][a-z]+) (\d+(?: (?:BCE|CE))?)$/);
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
      const label = known(s.slice(0, -1)) ?? list(s.slice(0, -1), inner);
      if (label) return ended(label, s.at(-1));
    }
    // What follows a label begins with its colon: “: House-plots and seed for 10 households cost 40 coins.”
    if (/^[,:;] /.test(s)) return s.slice(0, 2) + inner(s.slice(2));
    // “Street 2 lots north of the forum”: a thing, and where it stands.
    const stands = /^(?!From the )(.+?),? (\d+ lots [a-z-]+ of the forum)$/.exec(s); if (stands) return `${inner(stands[1])}, ${inner(stands[2])}`;
    const all = list(s, inner); if (all !== undefined) return all;
    // A matter with its answer, or a head with what it is about: “A wreck on the shore: Shelter the crew”.
    const pair = /^(.+?)(: | — )(.+)$/.exec(s), both = () => inner(pair[1]) + (code === 'fr' && pair[2] === ': ' ? '\u00a0' : '') + pair[2] + inner(pair[3]);
    if (pair && known(pair[1]) !== undefined && known(pair[3].replace(/[.!?]$/, '')) !== undefined) return both();
    // An answer of several sentences, and what is said of it: “The lagoon stinks: It is a lagoon. They smell. It is what you asked for.”
    if (pair && known(pair[1]) !== undefined) for (const { index } of pair[3].matchAll(/[.!?] /g)) if (sentenceEnd.test(pair[3].slice(0, index)) && known(pair[3].slice(0, index)) !== undefined) return inner(`${pair[1]}${pair[2]}${pair[3].slice(0, index)}`) + inner(pair[3].slice(index));
    // “The hill farms (they listen to Menon)”: a group, and whoever speaks for it.
    const led = s.match(/^([^()]+) (\(they listen to [^()]+\))$/);
    if (led) return inner(led[1]) + ' ' + inner(led[2]);
    // Inspect only templates indexed by a word present in this message, the most specific first: “Enter {0} with
    // everything open” before “Enter {0}”. The first whose arguments can all be said here is the one.
    // “You answered {0} with {1}” at the head of a sentence, “you answered …” inside one: `other` holds the templates of the other case.
    const found = fitting(s), other = /^\p{Lu}(?:\p{Ll}| )/u.test(s) ? fitting(turned(s)).filter(f => f.entry.parts[0]) : [];
    const fill = ({ entry: { parts, target, opens }, args }) => {
      // A stop at the end that the last slot took with it goes back there, where the language says something else after that slot.
      const stop = parts.at(-1) === '' && !target.endsWith(`{${args.length - 1}}`) && /[^.][.!?]$/.test(args.at(-1)) ? s.at(-1) : '';
      const said = stop ? ended(interpolate(target, args.with(-1, args.at(-1).slice(0, -1)), inner, parts), stop) : interpolate(target, args, inner, parts);
      return opens && /^\p{Lu}/u.test(s) ? capital(said) : said; // an office that now opens the sentence takes its capital
    }, either = f => cased(fill(f), s, code);
    /** The first of these templates that says the text whole. */
    const first = (list, say, light) => { for (const f of list) if (f.entry.light === light) { const said = sure(() => say(f)); if (said !== undefined) return said; } return undefined; };
    // A report of many sentences is told sentence by sentence: a template that ends in a slot would swallow the rest of it.
    const sentences = s.split(between), direct = sentences.length > 6 ? undefined : first(found, fill, false) ?? first(other, either, false); if (direct !== undefined) return direct;
    if (s.includes(' → ')) return s.split(' → ').map(x => whole(x, depth + 1)).join(' → ');
    // “24 clay + 4 timber”: each figure with its own thing.
    if (/^\d[\d,.]* [\p{L} ]+(?: \+ \d[\d,.]* [\p{L} ]+)+$/u.test(s)) return s.split(' + ').map(inner).join(' + ');
    const times = s.match(/^(.+)( × ?[\d,]+)$/); if (times) return inner(times[1]) + times[2];
    if (sentences.length > 1) { const said = sure(() => together(sentences).map(inner).join(' ')); if (said !== undefined) return said; }
    // A message that says little itself gives way to a list of known things and to an office with its holder.
    const several = list(s, inner, true) ?? titled(s, inner) ?? (pair && sure(both));
    if (several) return several;
    // Of a template that is all but a bare preposition only a figure is a safe argument: “by {0}” is meant for days, not for the family By the Gate.
    const slight = first(found, fill, true) ?? first(other.filter(f => f.entry.weight > 4 || /\d/.test(f.args[0])), either, true); if (slight !== undefined) return slight;
    // A stop may belong to the message around this one: “Sell him {0} grain”, “Sell him 200 grain.”
    if (/[^.][.!?]$/.test(s)) { const said = sure(() => inner(s.slice(0, -1))); if (said !== undefined) return ended(said, s.at(-1)); }
    // What cannot be said whole is said sentence by sentence.
    if (sentences.length > 1) return together(sentences).map(x => whole(x, depth + 1)).join(' ');
    // A book number can be a translated argument in the title itself.
    // Only strip the citation number if no complete title matched.
    const reference = s.match(/^(\[\d+\] )(.+)$/);
    if (reference) return reference[1] + inner(reference[2]);
    // Quotation marks and parentheses can belong to a template. Only strip
    // punctuation if no complete template, such as “{0}” waits …, matched.
    // “Pay for our soldiers” by itself: what is quoted is a message of its own, in the quotation marks of the language.
    if (speech) return QUOTES[code].replace('…', () => inner(speech[1]));
    const lead = s.match(/^[,.:;!?()“”•✓✕→+−·◆]+\s*/);
    if (lead && !s.startsWith('(')) return lead[0] + inner(s.slice(lead[0].length));
    const tail = s.match(/[)”]+$/);
    if (tail && !/[(“]/.test(s)) return inner(s.slice(0, tail.index)) + tail[0];
    // Election tallies use a final conjunction between names or voting groups.
    const last = s.lastIndexOf(' and ');
    if (last > 0 && (s.includes('(they listen to ') || NAMES.test(s))) {
      return inner(s.slice(0, last)) + ' ' + (lookup('and') || 'and') + ' ' + inner(s.slice(last + 5));
    }
    if (s.includes(' (they listen to ') && s.includes('), '))
      return s.split(/(?<=\)), /).map(inner).join(', ');
    const aside = s.match(/^(.+?) (\([+−-]?[\d/]+\))$/);
    if (aside) return inner(aside[1]) + ' ' + aside[2];
    // Break ledger fields before an initial number can swallow the unit of
    // its quantity. Numbers with grouping commas are still one field.
    const fields = s.split(/([:;] +|\n+| +[–—|/] +)/);
    if (fields.length > 1) return fields.map((x, i) => {
      if (!(i % 2)) return inner(x);
      return code === 'fr' && /^[:;]/.test(x) ? '\u00a0' + x : x;
    }).join('');
    // “0 of 180 coins, 1,110 of 1,110 grain, until Kal. Mai.”: fields with commas between them, each of which can be said.
    const items = s.split(', '), row = () => items.map(inner).join(', ');
    if (items.length > 1 && items.every(x => /\p{L}/u.test(x))) { const said = sure(row); if (said !== undefined) return said; }
    const count = s.match(/^([±+−-]?[\d,.]+%?) (?![A-Z][a-z]+ \d)(.+)$/);
    if (count) return inner(count[1]) + ' ' + inner(count[2]);
    const sum = s.match(/^(.+) ([±+−-]?\d[\d,.]*%?)$/);
    if (sum && known(sum[1]) !== undefined) return inner(sum[1]) + ' ' + inner(sum[2]);
    const edge = s.match(/^([\s,.:;!?()“”•✓✕→+−]*)(.*?)([\s,.:;!?()“”·]+)$/);
    if (edge) return edge[1] + ended(inner(edge[2]), edge[3]);
    if (items.length > 1) return row();
    if (ENGLISH.test(s)) lost++;
    return useLatin ? latinize(s) : s;
  }
  /** Pieces of a sentence without words here, and sentences left in English for it: a sentence is said in one language. */
  let lost = 0, kept = 0;
  /** What is said without anything missing, or nothing. */
  function sure(say) { const missing = lost, english = kept, said = say(); if (lost === missing && kept === english) return said; lost = missing; kept = english; return undefined; }
  /** A sentence in one language, and of several each by itself. */
  function whole(s, depth) { const missing = lost, said = phrase(s, depth); if (lost === missing) return said; lost = missing; kept++; return s; }
  /** Sentences that have one message among them stay together: the longest that is known word for word, else the fewest that one template says. */
  function together(sentences) {
    const blocks = [], block = (from, to) => sentences.slice(from, to).join(' ');
    for (let i = 0, end; i < sentences.length; i = end) {
      const last = Math.min(i + 6, sentences.length); end = last; while (end > i + 1 && !lookup(block(i, end))) end--;
      if (end === i + 1) for (let to = i + 2; to <= last && to - i < sentences.length; to++) if (fitting(block(i, to)).some(f => !f.entry.light)) { end = to; break; }
      blocks.push(block(i, end));
    }
    return blocks;
  }
  /** A Roman date stays as the Romans wrote it; the Gregorian one beside it is told in the reader’s language. */
  const dated = ([, day, city, short, dot, long]) => day + (city ? ` ${phrase(city, 1)}` : '') + (short ? ` (${phrase(short, 1)})` : long ? dot + phrase(long, 1) : '');
  return source => !source || typeof source !== 'string' ? source : source.replace(/\S[\s\S]*\S|\S/, s => {
    const dates = [], text = s.replace(ROMAN, (...found) => String.fromCharCode(SIGN + dates.push(found) - 1)); lost = 0;
    const said = phrase(text, 0); if (lost) return s;
    return dates.length ? said.replace(SIGNS, (_, sign, stop) => ended(dated(dates[sign.charCodeAt() - SIGN]), stop)) : said;
  });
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
