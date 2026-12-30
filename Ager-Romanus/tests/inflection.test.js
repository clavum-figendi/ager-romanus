// What fills a message takes the case that the message asks for, in every language; each office has its article; and every fixed text of a matter has words of its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { joined } from '../src/inflection.js';
import { languages } from '../src/languages.js';
import { translator } from '../src/translator.js';
import { isWoman, singleNames, SONS } from '../src/onomastics.js';
import { affairs, isOffice, theTitle } from '../src/polity/state.js';
import { TOWNS } from '../src/towns.js';
import { scenarios, startCampaign } from '../tools/start-campaign.mjs';

const others = Object.keys(languages).filter(code => code !== 'en'), messages = Object.fromEntries(await Promise.all(others.map(async code => [code, (await languages[code][1]()).default])));
const say = Object.fromEntries(others.map(code => [code, translator(code, messages[code])]));
const each = (code, rows) => { for (const [lead, value, source, whole] of rows) assert.equal(joined(code, lead, value, source), whole); };

test('German puts article, adjectives and noun in the dative or the accusative', () => each('de', [
  ['von', 'der Rat', 'the council', 'vom Rat'], ['bei', 'der oberste Magistrat', 'the chief magistrate', 'beim obersten Magistrat'], ['zu', 'die Stadt', 'the town', 'zur Stadt'],
  ['von', 'die Dekurionen', 'the decurions', 'von den Dekurionen'], ['von', 'die Magistrate in Rom', 'the magistrates at Rome', 'von den Magistraten in Rom'], ['von', 'die Siedlerversammlung', 'the colonists', 'von der Siedlerversammlung'],
  ['bei', 'der Beauftragte aus Rom', 'the commissioner from Rome', 'beim Beauftragten aus Rom'], ['von', 'der Präfekt aus Rom', 'the prefect from Rome', 'vom Präfekten aus Rom'], ['mit', 'das Volk', 'the people', 'mit dem Volk'],
  ['von', 'ein römischer Konsul', 'a Roman consul', 'von einem römischen Konsul'], ['von', 'eine Mühlenbäckerei', 'a mill-bakery', 'von einer Mühlenbäckerei'], ['für', 'ein Weinladen', 'a wine shop', 'für einen Weinladen'], ['für', 'ein Schiff', 'a ship', 'für ein Schiff'],
  ['für', 'der Krieg mit Perseus', 'the war with Perseus', 'für den Krieg mit Perseus'], ['vor', 'das Iapygische Kap', 'the Iapygian cape', 'vor dem Iapygischen Kap'], ['über', 'der Brückenzoll', 'the toll at the bridge', 'über den Brückenzoll'], ['hinter', 'die Mauer', 'the wall', 'hinter der Mauer'], ['für', 'die Flotte', 'the fleet', 'für die Flotte'], ['von', 'die Stände und Häuser', 'the stalls and houses', 'von den Ständen und Häusern'],
  ['von', 'der Rat und die Versammlung der Kolonisten', 'the council and the assembly of colonists', 'vom Rat und der Versammlung der Kolonisten'], ['aus', 'deine eigenen Felder', 'your own fields', 'aus deinen eigenen Feldern'],
  ['mit den', 'Marser', 'Marsi', 'mit den Marsern'], ['mit den', 'Paeligni', 'Paeligni', 'mit den Paeligni'], ['unter den', 'Alte Alerier', 'Old Alerians', 'unter den Alten Aleriern'], ['von', 'Titus Vettius', 'Titus Vettius', 'von Titus Vettius'], ['in', 'der Rat', 'the council', 'in der Rat']
]));
test('Greek keeps one article, in its case and gender', () => each('el', [
  ['του', 'ο ταμίας', '', 'του ταμία'], ['του', 'το συμβούλιο', '', 'του συμβουλίου'], ['του', 'η ρωμαϊκή Σύγκλητος', '', 'της ρωμαϊκής Συγκλήτου'], ['του', 'οι δεκουρίωνες', '', 'των δεκουριώνων'], ['του', 'ο κυβερνήτης της Σαρδηνίας', '', 'του κυβερνήτη της Σαρδηνίας'],
  ['στον', 'ο ανώτατος άρχοντας Aulus', '', 'στον ανώτατο άρχοντα Aulus'], ['σε', 'οι άποικοι', '', 'στους αποίκους'], ['από', 'οι άρχοντες στη Ρώμη', '', 'από τους άρχοντες στη Ρώμη'], ['από', 'ο ταμίας και το συμβούλιο', '', 'από τον ταμία και το συμβούλιο'],
  ['στις', 'το μεσαίο χωράφι', '', 'στο μεσαίο χωράφι'], ['στις', 'οι πεζούλες', '', 'στις πεζούλες'], ['προς', 'η πόλη', '', 'προς την πόλη'], ['Ο', 'το συμβούλιο', '', 'Το συμβούλιο'], ['ο', 'οι δεκουρίωνες', '', 'οι δεκουρίωνες'], ['των', 'ο στρατός του Αννίβα', '', 'του στρατού του Αννίβα'],
  ['τους', 'Μάρσοι', '', 'τους Μάρσους'], ['των', 'Λιβυφοίνικες', '', 'των Λιβυφοινίκων'], ['των', 'Έλληνες του Βουθρωτού', '', 'των Ελλήνων του Βουθρωτού'], ['του', 'Ναίβιος', '', 'του Ναιβίου'],
  ['Ο', 'Vestia', '', 'Η Vestia'], ['τον', 'Fannia Tertia', '', 'την Fannia Tertia'], ['στον', 'Geta', '', 'στον Geta'], ['του', 'Publius Cornelius Sura.', '', 'του Publius Cornelius Sura.'], ['στις', '5 Μαΐου', '', 'στις 5 Μαΐου']
]));
test('Latin declines the names of persons, towns and peoples', () => each('la', [
  ['ex', 'Marruvium', 'Marruvium', 'ex Marruvio'], ['a', 'Uria', 'Uria', 'ab Uria'], ['ab', 'Mariana', 'Mariana', 'a Mariana'], ['ad', 'Neapolis', 'Neapolis', 'ad Neapolim'], ['ex', 'Carthago', 'Carthage', 'ex Carthagine'], ['ex', 'Athenae', 'Athens', 'ex Athenis'],
  ['contra', 'Titus Cincius Macer', 'Titus Cincius Macer', 'contra Titum Cincium Macrum'], ['cum', 'Lucius Naevius Naso', 'Lucius Naevius Naso', 'cum Lucio Naevio Nasone'], ['ad', 'Vibia Maior', 'Vibia Maior', 'ad Vibiam Maiorem'], ['cum', 'Kallisto', 'Kallisto', 'cum Kallisto'],
  ['cum', 'Marsi', 'Marsi', 'cum Marsis'], ['a', 'Samnites', 'Samnites', 'a Samnitibus'], ['cum', 'milites M. Bruti', 'men of Marcus Brutus', 'cum militibus M. Bruti'], ['cum', 'Veteres Alerienses', 'Old Alerians', 'cum Veteribus Aleriensibus'], ['a', 'Graeci Neapolitani', 'Greeks of Neapolis', 'a Graecis Neapolitanis'], ['apud', 'Veneti stagnorum maritimorum', 'Veneti of the lagoons', 'apud Venetos stagnorum maritimorum'], ['coram', 'Marcus Baebius', 'Marcus Baebius', 'coram Marco Baebio'], ['ad', 'pretium sex nummorum', 'a price of six coins', 'ad pretium sex nummorum']
]));
test('French, Spanish and Italian take the article into the preposition', () => {
  each('fr', [['de', 'le conseil', '', 'du conseil'], ['à', 'les décurions', '', 'aux décurions'], ['de', 'Aulus', '', 'd’Aulus'], ['de', 'Herennius', '', 'd’Herennius'], ['de', 'huit jours', '', 'de huit jours'], ['À', 'le conseil', '', 'Au conseil']]);
  each('es', [['a', 'el consejo', '', 'al consejo'], ['de', 'los decuriones', '', 'de los decuriones']]); each('it', [['a', 'i commercianti', '', 'ai commercianti'], ['su', 'l’argine', '', 'sull’argine'], ['Da', 'il consiglio', '', 'Dal consiglio']]);
});

test('each member of a row takes the preposition, and a pair inside one thing stays as it is', () => {
  const two = 'the council and the assembly of colonists', three = 'the veterans, the traders and the freed people', war = 'the war with the Samnites and the Marsi';
  each('fr', [['de', 'le conseil et l’assemblée des colons', two, 'du conseil et de l’assemblée des colons'], ['de', 'les vétérans, les commerçants et les affranchis', three, 'des vétérans, des commerçants et des affranchis'], ['de', 'la guerre contre les Samnites et les Marses', war, 'de la guerre contre les Samnites et les Marses']]);
  each('es', [['a', 'el consejo y la asamblea de colonos', two, 'al consejo y a la asamblea de colonos']]); each('it', [['da', 'il consiglio e l’assemblea dei coloni', two, 'dal consiglio e dall’assemblea dei coloni'], ['di', 'la guerra con i Sanniti e i Marsi', war, 'della guerra con i Sanniti e i Marsi']]);
  each('de', [['von', 'die Veteranen, die Händler und die Freigelassenen', three, 'von den Veteranen, den Händlern und den Freigelassenen'], ['von', 'der Krieg gegen die Samniten und die Marser', war, 'vom Krieg gegen die Samniten und die Marser']]);
  each('el', [['με', 'το συμβούλιο και η συνέλευση των αποίκων', two, 'με το συμβούλιο και τη συνέλευση των αποίκων'], ['σε', 'το συμβούλιο και η συνέλευση των αποίκων', two, 'στο συμβούλιο και στη συνέλευση των αποίκων'], ['του', 'το συμβούλιο και η συνέλευση των αποίκων', two, 'του συμβουλίου και της συνέλευσης των αποίκων']]);
  // An “and” or a comma that the English does not have belongs to a clause.
  each('el', [['για', 'μια πηγή που χρησιμοποιούσαν κι οι δύο', 'a spring that both have used', 'για μια πηγή που χρησιμοποιούσαν κι οι δύο']]); each('de', [['von', 'die Männer, die herbeieilen', 'the men who come running', 'von den Männern, die herbeieilen']]);
  // By themselves the names of groups have a capital, and in a row only the first.
  assert.equal(say.de('Undecided: The upper streets (they listen to Aufidia) and The lower streets (they listen to Lemetor).'), 'Noch unentschlossen: Die oberen Straßen (sie hören auf Aufidia) und die unteren Straßen (sie hören auf Lemetor).');
});
test('a phrase from the head of the English sentence loses its capital inside another, and a sentence begins with one', () => {
  assert.equal(say.it('The traders do not like it.'), 'I mercanti non gradiscono.'); assert.equal(say.it('The council does not like it.'), 'Non piace al consiglio.'); assert.equal(say.fr('The council must agree to it first.'), 'Obtenez d’abord l’accord du conseil.');
  assert.equal(say.fr('It is done by the quaestor, with the yes of the council.'), 'Le questeur s’en charge avec l’accord du conseil.'); assert.equal(say.de('It is done by the quaestor, with the yes of the council.'), 'Die Ausführung liegt beim Quästor, die Zustimmung beim Rat.');
  assert.equal(say.el('The assembly of colonists has decided'), 'Η συνέλευση των αποίκων αποφάσισε'); assert.equal(say.de('80 raiders, making for the town.'), '80 Angreifer, auf dem Weg zur Stadt.');
});
test('a day after “by” is a term, a count belongs to its noun, and a title keeps its words beside its year', () => {
  assert.equal(say.fr('The watch house, for 119 coins, by a.d. V Kal. Sext. 536 AUC (28 July 218 BCE).'), 'Poste de garde pour 119 pièces, d’ici au a.d. V Kal. Sext. 536 AUC (28 juillet 218 av. J.-C.).');
  assert.equal(say.fr('Porticus, 9 lots south of the forum'), 'Portique, à 9 parcelles au sud du forum'); assert.equal(say.de('Next: Envoys to ask for colonists, 199 BCE'), 'Als Nächstes: Gesandte sollen um Siedler bitten, 199 v. Chr.'); assert.equal(say.de('Lake of Biel'), 'Bielersee');
});

test('a woman is known by her name, of whatever people she is', () => {
  const tongues = ['greek', 'etruscan', 'oscan', 'iberian', 'gallic', 'punic', 'venetic', 'messapic'], men = new Set(tongues.flatMap(t => singleNames(t, '')).concat(SONS)), women = new Set(tongues.flatMap(t => singleNames(t, '', 'f')));
  assert.deepEqual([...women].filter(name => !men.has(name) && !isWoman(name)), []); assert.deepEqual([...men].filter(name => !women.has(name) && isWoman(name)), []);
  for (const name of ['Vibia', 'Numisia Minor', 'Papia Tertia', 'Philematium']) assert.ok(isWoman(name), name); for (const name of ['Geta', 'Dama', 'Publius Scipio Nasica', 'Larth Spurinna']) assert.ok(!isWoman(name), name);
});

test('every office and body of every opening has its article, alone and with a holder', () => {
  const ARTICLE = { de: /^(?:der|die|das|eine?) /, fr: /^(?:(?:le|la|les|une?) |l’)/, es: /^(?:el|la|los|las|una?) /, it: /^(?:(?:il|lo|la|i|gli|le|uno?|una) |l’)/, el: /^(?:ο|η|το|οι|τα|ένας|μία|ένα) / }, titles = new Map();
  for (const id of scenarios) for (let era = 0; era <= (TOWNS[id]?.eras?.length ?? 0); era++) { const w = startCampaign(id, { seed: 1, era }); for (const x of new Set(Object.values(affairs(w)).flatMap(a => [...a.propose, ...a.decide, ...a.carryOut, ...a.block]))) titles.set(theTitle(w, x), isOffice(w, x)); }
  assert.ok(titles.size > 40);
  // “Ρωμαίος ύπατος”: Greek needs no article for any one of several.
  for (const [code, article] of Object.entries(ARTICLE)) for (const [title, office] of titles) if (!(code === 'el' && /^an? /.test(title))) for (const s of office ? [title, `${title} Marcus Lurius`] : [title]) assert.match(say[code](s), article, `${code}: ${s}`);
});

test('every fixed text of a matter, a caller or a petition has words of its own in every language', () => {
  const files = readdirSync(new URL('../src/polity/', import.meta.url)).filter(f => /^(?:matters|callers|petitions|private-matters|sights|said)/.test(f)), turned = s => (/^\p{Lu}/u.test(s) ? s[0].toLowerCase() : s[0].toUpperCase()) + s.slice(1);
  const texts = new Set(files.flatMap(f => [...readFileSync(new URL(`../src/polity/${f}`, import.meta.url), 'utf8').matchAll(/'((?:[^'\\\n]|\\.)+)'/g)].map(m => m[1].replaceAll("\\'", "'"))).filter(s => /^[“A-Z].* [a-z]/.test(s) && !/[{}$<>=]|\s$/.test(s)));
  assert.ok(texts.size > 3000);
  for (const code of others) {
    const own = s => [s, turned(s), `${s}.`].some(x => Object.hasOwn(messages[code], x)), lacking = [...texts].filter(s => !own(s) && !s.split(' · ').every(part => own(part) || /^[+−-]?\d+/.test(part)) && say[code](s) === s);
    const composed = [...texts].filter(s => !/ · /.test(s) && !own(s) && s.length > 12 && !/^[A-Z][a-z]+(?:, [A-Z]| \d|, [a-z]+\.)/.test(s) && say[code](s) !== s && !/\(|\d\.\d/.test(s));
    assert.deepEqual(lacking.filter(s => !/^(?:Livy|Cicero|Plutarch|Appian|Strabo|CIL|Dio|Varro|Cato|Pliny|Polybius|Ovid)\b/.test(s)), [], `${code} leaves these in English`); assert.deepEqual(composed, [], `${code} puts these together`);
  }
});
