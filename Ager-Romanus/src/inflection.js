// A message and what fills its slots, said as one phrase. The dictionaries have every phrase in the nominative, with its article: “le conseil”, “der Rat”, “ο ταμίας”. After a word that asks for
// another case it changes: “de {0}” becomes “du conseil”, “von {0}” “vom Rat”, “του {0}” “του ταμία”, and in Latin “ex {0}” with Marruvium “ex Marruvio”. Only the head of a phrase is
// inflected: article, adjectives and noun. What follows it, a name, a genitive, a place or a clause, stays, and so does whatever stands in quotation marks.
import { isWoman } from './onomastics.js';

/** What may stand before a slot and join or govern what fills it, in any of the languages. */
export const LEADS = 'à|a|da|de|di|in|que|su|' // French, Spanish, Italian
  + 'mit den|unter den|von den|an|auf|aus|außer|bei|binnen|durch|für|gegen|gegenüber|hinter|mit|nach|neben|ohne|seit|über|um|von|vor|zu|' // German
  + 'ο|η|οι|τον|την|τη|του|της|των|τους|τις|στον|στην|στη|στο|στους|στις|από|για|κατά|με|παρά|προς|σε|χωρίς|' // Greek
  + 'ab|ad|adversus|ante|apud|contra|coram|cum|e|ex|inter|per|post|pro|prope|propter|sine|trans'; // Latin

/** An article that a phrase has from the head of its sentence. */
const CAPITAL = {
  de: /^(?:Der|Die|Das|D[eu]ine?|Ihre?|Eine?) /, fr: /^(?:L[’']|(?:Le|La|Les|Un|Une|Des|Votre|Vos) )/, es: /^(?:El|La|Los|Las|Un|Una|Tu|Tus) /,
  it: /^(?:(?:L|Un)[’']|(?:Il|Lo|La|I|Gli|Le|Uno?|Una) )/, el: /^(?:Ο|Η|Οι|Το|Τα|Τον|Την) /
};
/** “The traders” at the head of the English sentence, “i commercianti” inside the Italian one. A name stays: “La Cabañeta”. */
export const inside = (code, value) => value.replace(CAPITAL[code], article => article[0].toLowerCase() + article.slice(1));

const upper = s => s[0].toUpperCase() + s.slice(1);

/** Between two members of a row, where the second has an article of its own. */
const JOINTS = {
  de: /(, | und | oder )(?=(?:der|die|das|eine?) )/, fr: /(, | et | ou )(?=(?:le|la|les) |l[’'])/, es: /(, | y | o )(?=(?:el|la|los|las) )/, it: /(, | e | o )(?=(?:il|lo|la|i|gli|le) |l[’'])/, el: /(, | και | κι | ή )(?=(?:ο|η|οι|το|τα) )/
};
/** “The council and the assembly of colonists”, member by member: `say` takes each with its English and its place. A pair inside one thing, “the war with the Samnites and the Marsi”, is no row. */
function row(code, value, source, say) {
  const parts = value.split(JOINTS[code]), from = source.split(/, (?:and |or )?| and | or /), same = from.length * 2 === parts.length + 1;
  // Where the English is no row either: “Bürger, die herbeieilen”, “μια πηγή που χρησιμοποιούσαν κι οι δύο”.
  const fits = !source || / (?:and|or) /.test(source) && (same || !parts.includes(', '));
  return parts.length > 1 && fits && !/[:;]/.test(value) && !/ (?:against|between|for|from|on|to|with) /.test(from.slice(0, -1).join(' , ')) ? parts.map((x, i) => i % 2 ? x : say(x, same ? from[i / 2] : '', i)).join('') : undefined;
}

/* French, Spanish and Italian: the preposition takes the article in. */

const TAKEN = {
  fr: { à: { le: 'au', les: 'aux' }, de: { le: 'du', les: 'des' } },
  es: { a: { el: 'al' }, de: { el: 'del' } },
  it: {
    a: { il: 'al', lo: 'allo', la: 'alla', i: 'ai', gli: 'agli', le: 'alle', l: 'all' },
    da: { il: 'dal', lo: 'dallo', la: 'dalla', i: 'dai', gli: 'dagli', le: 'dalle', l: 'dall' },
    di: { il: 'del', lo: 'dello', la: 'della', i: 'dei', gli: 'degli', le: 'delle', l: 'dell' },
    in: { il: 'nel', lo: 'nello', la: 'nella', i: 'nei', gli: 'negli', le: 'nelle', l: 'nell' },
    su: { il: 'sul', lo: 'sullo', la: 'sulla', i: 'sui', gli: 'sugli', le: 'sulle', l: 'sull' }
  }
};
function romance(code, lead, value, source) {
  const said = row(code, value, source, (x, from) => romance(code, lead, x, from)); if (said !== undefined) return said;
  const article = value.match(/^(?:(?:le|les|el|il|lo|la|i|gli)(?= )|l(?=[’']))/)?.[0], one = TAKEN[code][lead]?.[article]; if (one) return one + value.slice(article.length);
  // “d’un consul”, “qu’Aulus”, and “d’Herennius”: the h of a Latin name is silent, that of “huit” is not.
  return code === 'fr' && (lead === 'de' || lead === 'que') && /^(?:[aeiouyàâéèêëîïôœùû]|H(?=[aeiouyéè]))/iu.test(value) && value[0] !== 'h' ? `${lead.slice(0, -1)}’${value}` : `${lead} ${value}`;
}

/* German. */

/** Prepositions with their case. Of those that may take either, “an”, “auf” and “über” stand in messages for whom or what something concerns, “hinter”, “neben” and “vor” for a place; “in” is left to the message. */
const DATIVE = new Set('aus außer bei binnen gegenüber hinter mit nach neben seit von vor zu'.split(' ')), ACCUSATIVE = new Set('an auf durch für gegen ohne über um'.split(' '));
const MERGED = { 'von dem ': 'vom ', 'bei dem ': 'beim ', 'zu dem ': 'zum ', 'zu der ': 'zur ' };
/** Men who take an ending in every case but the first, and adjectives that stand for a man: “ein Verstorbener”, “einem Verstorbenen”. */
const WEAK = /(?:soldat|präfekt|klient|kommandant|architekt|veteran|lieferant|rekrut|advokat|mensch|held)$/i, WEAK_N = /(?:bauer|nachbar|herr|[^e]e)$/i;
const NOMINAL = /(?:beauftragt|verstorben|freigelassen|gefangen|verwundet|verwandt|bekannt|gesandt|angestellt|fremd|krank)er$/i;
/** Masculine nouns that “ein” does not tell from neuter ones. */
const MASCULINE = /(?:laden|name|mann|trupp|speicher|markt|hof|tempel|brunnen|turm|graben|wall|weg|vertrag|kredit|krieg|streit|preis|platz|hafen|tag|monat|sohn|bruder|vater|freund|gast|dieb|hund|esel|schmied|arzt|koch|wirt|rat|senat|konsul|prätor|quästor|ädil|legat|tribun|priester|händler|siedler|bürger|pächter|fischer|töpfer|bäcker|schreiber|lehrer|teil|stein|brief|prozess|beweis|schwur|eid|karren|wagen)$/i;
const PLURAL = /(?:(?<!s)s|men|women|children|people|cattle|sheep)[.!?,;:]?$/i, SINGULAR = /(?:ung|heit|keit|schaft|ion|tät|ei)$/;

/** “30 Tage”, “ein Jahr”: after “in” a time is always in the dative. */
const SPAN = /^(?:(?:\d[\d.]*|\p{Ll}+) (?:Tage|Monate|Jahre)|eine? (?:Tag|Woche|Monat|Jahr))$/u;

/** A noun in the plural after “den”: Marser, Marsern; Kolonisten and Paeligni stay. */
const many = noun => /(?:e|el|er)$/.test(noun) ? `${noun}n` : noun;
/** “der römische Senat”, “dem römischen Senat”. `source`, the English of the phrase, tells a plural. */
function german(phrase, source, dative) {
  const said = row('de', phrase, source, (x, from) => german(x, from, dative)); if (said !== undefined) return said;
  const m = /^(der|die|das|(?:[mds]?ein|kein|ihr|unser|euer)(e?)) ((?:(?:\p{Ll}+|\p{Lu}\p{Ll}*isch)(?:e|e[nrs]) )*)(\p{Lu}[\p{L}-]*)?(.*)$/u.exec(phrase); if (!m) return phrase;
  const [, article, feminine, adjectives, noun = '', rest] = m, own = article === 'der' || article === 'die' || article === 'das';
  const plural = (article === 'die' || feminine) && !SINGULAR.test(noun) && (/en $/.test(adjectives) || PLURAL.test(source.split(/ (?:of|in|at|for|from|on|by|with|who|that) /)[0]));
  const masculine = article === 'der' || !own && !feminine && (adjectives ? /er $/.test(adjectives) : [MASCULINE, WEAK, WEAK_N, NOMINAL].some(x => x.test(noun)));
  if (!dative && !masculine) return phrase;
  const ending = masculine ? dative ? 'em' : 'en' : plural ? 'en' : article === 'die' || feminine ? 'er' : 'em';
  const named = plural ? many(noun) : !masculine ? noun : WEAK.test(noun) ? `${noun}en` : !own && NOMINAL.test(noun) ? `${noun.slice(0, -1)}n` : WEAK_N.test(noun) ? `${noun}n` : noun;
  // “den Ständen und Häusern”: a second noun under the same article.
  const more = plural && /s and \p{Ll}/u.test(source) ? rest.replace(/^( (?:und|oder) )(\p{Lu}\p{Ll}*)/u, (_, and, noun) => and + many(noun)) : rest;
  return `${own ? 'd' : article.replace(/e$/, '').replace(/^euer$/, 'eur')}${ending} ${adjectives.replace(/e[nrs]? /g, 'en ')}${named}${more}`;
}

function governed(lead, value, source) {
  // “mit den {0}” with a people, “die Marser”: only the noun is wanting.
  if (lead.endsWith(' den')) return `${lead} ${value.replace(/^(?:(\p{Lu}\p{Ll}*e) (?=\p{Lu}))?(\p{Lu}[\p{L}-]*)/u, (_, adjective, noun) => (adjective ? `${adjective}n ` : '') + many(noun))}`;
  const span = SPAN.test(value), dative = DATIVE.has(lead) || span && lead === 'in'; if (span && dative && /e$/.test(value)) return `${lead} ${value}n`; return `${lead} ${dative || ACCUSATIVE.has(lead) ? german(value, source, dative) : value}`.replace(/^(?:von|bei|zu) de[mr] /, x => MERGED[x] ?? x);
}

/* Greek. */

const PLAIN = { ά: 'α', έ: 'ε', ή: 'η', ί: 'ι', ό: 'ο', ύ: 'υ', ώ: 'ω', Ά: 'Α', Έ: 'Ε', Ή: 'Η', Ί: 'Ι', Ό: 'Ο', Ύ: 'Υ', Ώ: 'Ω' }, SHARP = Object.fromEntries(Object.entries(PLAIN).map(([a, b]) => [b, a]));
const syllables = word => [...word.matchAll(/(?:[αεο][ιυίύ]|υ[ιί]|[αεηιουωάέήίόύώϊϋΐΰ])/giu)];
/** How many syllables follow the accent. */
const after = word => { const all = syllables(word); return all.length - 1 - all.findLastIndex(m => /[άέήίόύώΐΰ]/iu.test(m[0])); };
/** A word with its accent on the last syllable but `n`. */
function stressed(word, n) {
  const bare = word.replace(/[άέήίόύώΆΈΉΊΌΎΏ]/g, c => PLAIN[c]), at = syllables(bare).at(-1 - n);
  return at ? bare.slice(0, at.index) + at[0].slice(0, -1) + SHARP[at[0].at(-1)] + bare.slice(at.index + at[0].length) : word;
}
/** Another ending. Where the accent stood two syllables from the end it moves one on: άποικοι, αποίκων. */
const ended = (word, cut, ending) => { const next = word.slice(0, -cut) + ending; return after(word) === 2 ? stressed(next, 1) : next; };
/** One word of a phrase in the accusative or the genitive; `kind` is its gender and number: m f n, M F N for more than one. */
function greekWord(full, kind, genitive) {
  // “οι άνθρωποί σου”: the second accent belongs to the word after it.
  const word = (full.match(/[άέήίόύώΆΈΉΊΌΎΏ]/g)?.length ?? 0) > 1 ? stressed(full, 2) : full;
  if (kind === 'M' || kind === 'F') {
    if (/οι$/.test(word)) return ended(word, 2, genitive ? 'ων' : 'ους'); if (/οί$/.test(word)) return word.slice(0, -2) + (genitive ? 'ών' : 'ούς');
    if (!genitive) return word; if (/είς$/.test(word)) return word.slice(0, -3) + 'έων'; if (/εις$/.test(word)) return word.slice(0, -3) + 'εων';
    return /[εέ]ς$/.test(word) ? stressed(word.slice(0, -2) + 'ων', after(word) === 2 ? 1 : 0) : word;
  }
  if (kind === 'N') return !genitive ? word : /ά$/.test(word) ? word.slice(0, -1) + 'ών' : /[^αεηιουωάέήίόύώ]ια$/u.test(word) ? stressed(word.slice(0, -1) + 'ων', 0) : /α$/.test(word) ? ended(word, 1, 'ων') : word;
  if (kind === 'n') return !genitive ? word : /μα$/.test(word) ? stressed(`${word}τος`, 2) : /ος$/.test(word) ? word.slice(0, -2) + 'ους' : /ο$/.test(word) ? ended(word, 1, 'ου') : /ό$/.test(word) ? word.slice(0, -1) + 'ού' : /ι$/.test(word) ? stressed(`${word}ου`, 0) : word;
  if (word === 'ένας') return genitive ? 'ενός' : 'έναν'; if (/^μ[ιί]α$/.test(word)) return genitive ? 'μιας' : word;
  if (/ος$/.test(word)) return genitive ? ended(word, 2, 'ου') : word.slice(0, -1); if (/ός$/.test(word)) return genitive ? word.slice(0, -2) + 'ού' : word.slice(0, -1);
  return kind === 'm' ? word.replace(/([αάηή])ς$/, '$1') : genitive ? word.replace(/([αάηή])$/, '$1ς') : word;
}
const ARTICLES = { m: ['ο', 'τον', 'του'], f: ['η', 'την', 'της'], n: ['το', 'το', 'του'], M: ['οι', 'τους', 'των'], F: ['οι', 'τις', 'των'], N: ['τα', 'τα', 'των'] };
const LEAD_KIND = { ο: 'm', τον: 'm', του: 'm', η: 'f', την: 'f', τη: 'f', της: 'f', το: 'n', οι: 'M', τους: 'M', των: 'M', τις: 'F' };
/** Women, or things of their gender, among the plurals in -ες. */
const HERS = /(?:πεζούλες|γένειες|γυναίκες|δέσποινες|εις|(?<!ταμ)ίες|όρες|ήρες|έρες|(?<!τ)ές)$/;
/** Where the head of a phrase ends: at a genitive, a preposition, a conjunction, a clause, or a name in Latin letters. */
const TAIL = /(?:^| )(?:του|της|των|τον|την|τη|το|τα|τους|τις|στ(?:ον|ην|η|ο|α|ους|ις)|από|με|για|σε|προς|χωρίς|παρά|κατά|πάνω|κάτω|πλάι|δίπλα|κοντά|που|και|κι|ή)(?= )|[^\p{Script=Greek} ]/u;
function greek(lead, value, source) {
  if (/\p{Script=Latin}/u.test(lead)) return `${lead} ${value}`;
  // “με” and “ο ταμίας και το συμβούλιο”: each with an article of its own, and only “σε” twice.
  const both = row('el', value, source, (x, from, i) => greek(i && /^(?:από|για|με|παρά|προς|χωρίς|κατά)$/.test(lead) ? '' : lead, x, from)); if (both !== undefined) return both;
  const at = lead.startsWith('στ') || lead === 'σε', bare = at ? lead.slice(1) : lead, own = /^(ο|η|οι|το|τα) (?=\p{L})/u.exec(value), rest = own ? value.slice(own[0].length) : value, given = LEAD_KIND[bare];
  const governed = given && ARTICLES[given].indexOf(bare === 'τη' ? 'την' : bare), form = given ? at ? 1 : governed : 1;
  const genitive = form === 2, cut = TAIL.exec(rest)?.index ?? rest.length, head = rest.slice(0, cut);
  if (!own && /^\p{Script=Latin}/u.test(value)) {
    const kind = given === 'm' && isWoman(/^\p{L}+/u.exec(value)[0]) ? 'f' : given; return kind === given ? `${lead} ${value}`.trimStart() : `${at ? 'σ' : ''}${ARTICLES[kind][form]} ${value}`;
  }
  if (!head || form === 0 && !own) return `${lead} ${value}`.trimStart();
  const last = head.trimEnd().split(' ').at(-1), kind = own ? { ο: 'm', η: 'f', το: 'n', τα: 'N' }[own[1]] ?? (HERS.test(last) ? 'F' : 'M') : given ?? (/ο[ιί]$|ες$/.test(last) ? 'M' : undefined); if (!kind) return `${lead} ${value}`.trimStart();
  const said = form ? head.split(' ').map(word => word && greekWord(word, kind, genitive)).join(' ') : head, article = ARTICLES[kind][form].replace(/^την$/, /^[αεηιουωάέήίόύώκπτξψ]|^(?:γκ|μπ|ντ|τσ|τζ)/iu.test(said) ? 'την' : 'τη');
  return `${lead && !given && !(at && own) ? `${lead} ` : ''}${own || given ? `${at ? 'σ' : ''}${article} ` : ''}${said}${rest.slice(cut)}`;
}

/* Latin: the names of persons, towns and peoples, which the dictionary does not decline, and whoever comes in numbers, such as “milites M. Bruti”. */

const OBJECT = new Set('ad adversus ante apud contra inter per post prope propter trans'.split(' ')), ABLATIVE = new Set('a ab coram cum de e ex pro sine'.split(' '));
/** Persons and places: every word of them has a capital. */
const NAMES = /^\p{Lu}\p{Ll}+(?: \p{Lu}\p{Ll}+)*(?=[.,;:!?]?$)/u;
/** Endings with their accusative and ablative; the last two, of whole peoples, only for a name of one word. */
const ENDINGS = [[/us$/, 'um', 'o'], [/um$/, 'um', 'o'], [/ae$/, 'as', 'is'], [/a$/, 'am', 'a'], [/(?<=[cg])er$/, 'rum', 'ro'], [/er$/, 'erem', 'ere'], [/or$/, 'orem', 'ore'], [/thago$/, 'thaginem', 'thagine'], [/o$/, 'onem', 'one'], [/polis$/, 'polim', 'poli']],
  PEOPLES = [[/i$/, 'os', 'is'], [/es$/, 'es', 'ibus']];
const inCase = (word, rules, ablative) => { const rule = rules.find(([x]) => x.test(word)); return rule ? word.replace(rule[0], rule[ablative ? 2 : 1]) : word; };
function latin(lead, value, source) {
  const ablative = ABLATIVE.has(lead); if (!ablative && !OBJECT.has(lead)) return `${lead} ${value}`;
  // “The Veneti of the lagoons”, “the Old Alerians”: many, and no man with two names.
  const head = source.split(/ (?:of|in|at|for|from|on|by|with|who|that) /)[0], crowd = source !== value && (PLURAL.test(head) || /[a-z](?:i|ae)$/.test(head));
  const name = NAMES.exec(value)?.[0]; if (!name) return `${lead} ${crowd ? value.replace(/^\p{L}+(?:es|i)(?: \p{Lu}\p{Ll}+enses)?(?!\p{L})/u, people => people.split(' ').map(word => inCase(word, PEOPLES, ablative)).join(' ')) : value}`;
  // A Greek woman, such as Kallisto, keeps her name.
  const words = name.split(' '), rules = words.length > 1 && !crowd ? ENDINGS : [...ENDINGS, ...PEOPLES], greekWoman = !/a$/.test(words[0]) && isWoman(name);
  const said = greekWoman ? name : words.map(word => inCase(word, rules, ablative)).join(' ');
  return `${lead === 'a' || lead === 'ab' ? /^[AEIOUYH]/.test(said) ? 'ab' : 'a' : lead === 'e' ? 'ex' : lead} ${said}${value.slice(name.length)}`;
}

/** A word of a message and the phrase in the slot after it, as one. `source` is the English of the phrase. */
export function joined(code, word, value, source) {
  const lead = word.toLowerCase(), said = code === 'de' ? governed(lead, value, source) : code === 'el' ? greek(lead, value, source) : code === 'la' ? latin(lead, value, source) : romance(code, lead, value, source);
  return word === lead ? said : upper(said);
}
