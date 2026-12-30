import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { english, languages, languageOptions } from '../src/languages.js';
import { CHAPTERS } from '../src/hints.js';
import { STATIONS, tapsOf } from '../src/first-days.js';
import { firstDaysWorld } from '../src/lesson-worlds.js';
import { BUILDINGS as base } from '../src/content.js';
import { BUILDINGS, BUILDINGS_V2, BUILDINGS_V5, BUILDINGS_V6 } from '../src/settlement-catalog.js';
import { LATIN_NAMES } from '../src/latin-names.js';
import { translator } from '../src/translator.js';
import { DAY_SHARE, hourNote, romanHour } from '../src/roman-day.js';
import { HISTORICAL_CLAIMS, SOURCE_RECORDS } from '../src/knowledge.js';
import { windNames } from '../src/local-weather.js';
import { dateHeading, dateText } from '../src/civil-calendar.js';
import { open, openCases, view } from '../src/polity/desk.js';
import { AFTERMATHS } from '../src/polity/aftermath.js';
import { PLAIN, SAID, TOLD } from '../src/polity/said.js';
import { AGAIN, PETITIONS, asked } from '../src/polity/voice.js';
import { DISPUTES } from '../src/polity/hearing-disputes.js';
import { OPENINGS } from '../src/polity/openings.js';
import { FERIA_RITES } from '../src/feasts.js';
import { REPERTOIRE, TURNS } from '../src/repertoire.js';
import { ROADS, roadLines } from '../src/roman-roads.js';
import { everyLine } from '../src/street-talk.js';
import { CONCERNS, SHARED } from '../src/polity/walkabout.js';
import { words } from '../src/polity/tales.js';
import * as voices from '../src/polity/voices.js';
import { REALM_PETITIONS } from '../src/realm.js';
import { HOUSE, you } from '../src/polity/state.js';
import { owe } from '../src/polity/people.js';
import { advance, command } from '../src/sim.js';
import { startCampaign } from '../tools/start-campaign.mjs';
import sicily from '../content/sicily-coverage-v1.json' with { type: 'json' };
import constitutions from '../content/constitutions/constitutions.json' with { type: 'json' };

const OTHERS = Object.keys(languages).filter(code => code !== 'en');
const slots = text => (text.match(/\{\d+\}/g) ?? []).sort();
const core = ['Settings', 'Language', 'Begin', 'Continue', 'Campaign setup', 'Choose a town',
  'Learn to govern', 'How to play', 'Save', 'Load', 'The day', 'The desk', 'Your position',
  'Trade & neighbours', 'People', 'Books', 'Sound & music', 'Play & display', 'Text size',
  'Latin names', 'Find anything', 'Close panel', 'Enter {0}', '{0} BCE', '{0} s per day',
  'Head', 'Head of the house', 'Number of animals'];

test('the language picker keeps native names and stable values', () => {
  const options = languageOptions('el');
  assert.equal((options.match(/ selected/g) || []).length, 1);
  for (const [code, [name]] of Object.entries(languages)) {
    assert.ok(options.includes(`value="${code}" lang="${code}" translate="no"`));
    assert.ok(options.includes(`>${name}</option>`));
  }
});

for (const [code, [name, load]] of Object.entries(languages)) {
  if (code === 'en') continue;
  test(`${name} has the common controls and preserves message arguments`, async () => {
    const { default: messages } = await load();
    for (const key of [...core, ...Object.keys(LATIN_NAMES)]) assert.ok(messages[key], key);
    assert.notEqual(messages.Head, messages['Number of animals']);
    for (const works of [base, BUILDINGS, BUILDINGS_V2, BUILDINGS_V5, BUILDINGS_V6]) {
      for (const { name, description, history } of Object.values(works)) {
        for (const key of [name, description, history]) assert.ok(messages[key], key);
      }
    }
    for (const { title, lesson, more, source, flow } of CHAPTERS) for (const key of [title, lesson, more, source, ...flow.map(([, words]) => words)]) if (key) assert.ok(messages[key], key);
    const t = translator(code, messages);
    // Use distinct numbers for every slot so reordering is visible and
    // quantity-only patterns can be exercised alongside ordinary ones.
    const sample = s => s.replace(/\{(\d+)\}/g, (_, i) => '7' + i + '5');
    for (const [key, value] of Object.entries(messages)) {
      assert.ok(value.trim(), key);
      assert.deepEqual(slots(value), slots(key), key);
      if (key.includes('{0}')) assert.equal(t(sample(key)), sample(value), key);
    }
    assert.equal(t('  Settings '), '  ' + messages.Settings + ' ');
    assert.equal(t('Enter Cosa'), messages['Enter {0}'].replace('{0}', messages.Cosa));
    assert.equal(t('Ostia · 240 BCE'), messages.Ostia + ' · ' + messages['{0} BCE'].replace('{0}', '240'));
    assert.equal(t('2 of 9'), messages['{0} of {1}'].replace('{0}', 2).replace('{1}', 9));
    const election = t('The next vote is for chief magistrate, in 90 days. Say who of your house is to stand, or that nobody is.');
    assert.ok(election.includes('90') && !/chief magistrate|90 days|\{\d\}/.test(election), election);
    const title = messages['{0} has a son'].replace('{0}', 'Quintus Carvilius');
    for (const prompt of [
      '“{0}” waits for your answer.',
      '“{0}” is waiting.',
      '“{0}”. Beneath each answer stands what it asks of you. Point at one, or press the mark beside it, to see whom it pleases and whom it angers. Then choose.'
    ]) {
      assert.equal(t(prompt.replace('{0}', 'Quintus Carvilius has a son')), messages[prompt].replace('{0}', title));
    }
    assert.equal(t('Marcus Aelius Secundus'), 'Marcus Aelius Secundus');
    assert.equal(t('Ager Romanus'), 'Ager Romanus');
    assert.equal(t('Livy 31.49, 32.2'), `${messages.Livy} 31.49, 32.2`);
  });
}

test('nested messages, reordered parameters, and independent Latin terminology', async () => {
  const t = translator('fr', { 'Ask {0} for {1}': '{1} (demander à {0})', 'Water': 'Eau' });
  assert.equal(t('Ask Marcus for Water'), 'Eau (demander à Marcus)');
  assert.equal(t('Unknown mod title'), 'Unknown mod title');
  const { default: fr } = await languages.fr[1]();
  assert.equal(translator('fr', fr)('Public well'), 'Puits public');
  assert.equal(translator('fr', fr, true)('Public well'), 'Puteus publicus');
  assert.equal(english(true)('Public well'), 'Puteus publicus');
  assert.equal(english(false)('Public well'), 'Public well');
});

test('composed lines: a name in either case, a list, an office with its holder, arrows, a count, and what is asked after a colon', async () => {
  const [{ default: fr }, { default: de }] = await Promise.all([languages.fr[1](), languages.de[1]()]);
  const t = translator('fr', fr);
  for (const [said, heard] of [
    ['Smallholders, Traders and Freed people', 'Petits propriétaires, Commerçants et Affranchis'],
    ['smallholders', 'petits propriétaires'],
    ['the quaestor Titus Hirrius', 'le questeur Titus Hirrius'],
    ['Decree → Site → Bids', 'Décret → Emplacement → Offres'],
    ['Public well ×3', 'Puits public ×3'],
    ['Your door · in 12 days', 'Votre porte · dans 12 jours'],
    ['Ask Sextus Ligustius: a public festival', 'Demander à Sextus Ligustius\u00a0: une fête publique']
  ]) assert.equal(t(said), heard);
  assert.equal(translator('de', de)('traders'), 'Händler', 'a German noun keeps its capital');
  // “by {0}” is meant for days: the group By the gate is no “at the latest the gate”.
  for (const [code, words] of [['fr', fr], ['de', de]]) { const t = translator(code, words); assert.equal(t('By the gate (they listen to Gaius Allius)'), `${t('By the gate')} ${t('(they listen to Gaius Allius)')}`); assert.notEqual(t('By the gate'), 'By the gate'); }
});

test('dates inside a sentence, sums of wares, Roman numerals, arrows, an abbreviation at the end, and what somebody says', async () => {
  const t = translator('fr', (await languages.fr[1]()).default);
  assert.equal(t('Welcome back. It is 1 March · 240 BCE.'), 'Bon retour. Nous sommes le 1ᵉʳ mars 240 av. J.-C.');
  assert.equal(t('Each month: 24 clay + 4 timber → 16 amphorae + 8 roof tiles, with 8 workers.'), 'Chaque mois\u00a0: 24 unités d’argile + 4 unités de bois → 16 amphores + 8 tuiles, avec 8 travailleurs.');
  assert.equal(t('Chapter II of IV · 9 March · 240 BCE'), 'Chapitre II sur IV · 9 mars · 240 av. J.-C.');
  assert.equal(t('Country · brigands · 13 d ↗'), 'Campagne · brigands · 13 j ↗');
  assert.equal(t('“Sit down. You take the light ones.”'), '«\u00a0Asseyez-vous. Vous prenez les clairs.\u00a0»');
  assert.equal(t('A yard full of jars · The Pontic shore · settled in 7 days'), 'Une cour pleine de jarres · La côte du Pont · se règle dans 7 jours');
  assert.equal(t('when 200 families have settled (there are 303), and when there is a market place, and when the chest holds 500 coins (it holds 2548).').includes('when'), false);
});

test('a Roman date stays as it was written wherever it stands, and all that is said round it is said in every language', async () => {
  const [near, far, page] = [dateText(90, 218), dateText(400, 218, true), dateHeading(90, 218)], roman = x => x.split(/ \(| \d+ AUC/)[0];
  const texts = [[`Welcome back. It is ${far}.`, far], [`Saved locally at ${far}.`, far], [`Harvest: ${near} to ${dateText(150, 218)}`, near], [`${near} – ${dateText(98, 218)}`, near], [`The honorific statue, for 192 coins, by ${near}. 96 are paid over today.`, near], [`You are quaestor until ${far}.`, far],
    [`Up to 300 coins, until ${far}. It is for the quaestor to carry out. 30 for, 0 against.`, far], [`Common households · ${page} (-1)`, page], [`${far}, in 349 days`, far], [page, page], [near, near]];
  for (const code of OTHERS) { const say = translator(code, (await languages[code][1]()).default); for (const [text, date] of texts) { const said = say(text); assert.ok(said.includes(roman(date)), `${code}: ${said}`); assert.doesNotMatch(said, /BCE|\b(?:May|July|March|Welcome|Saved|Harvest|until|coins|days|[Hh]ouseholds)\b|[\uE000-\uF8FF]|\.\.|undefined/, `${code}: ${said}`); } }
});

test('what stands before a slot joins with what fills it, and a figure keeps the thing it counts', async () => {
  const said = { fr: {
    'In the street, by a public granary': 'Dans la rue, près d’un grenier public', 'Give 4 iron': 'Donner 4 unités de fer', 'Street 2 lots north of the forum': 'Rue, à 2 parcelles au nord du forum',
    'the traders · leans for': 'les commerçants · penche pour', 'Before the vote for chief magistrate, in 30 days': 'Avant l’élection (premier magistrat), dans 30 jours'
  }, it: {
    'It is settled by the censor.': 'Decide il censore.', 'Go into the granary': 'Entra nel granaio', 'Haul 13 timber': 'Trasporta 13 unità di legname'
  }, de: {
    'In the street, by a public granary': 'Auf der Straße, bei einem öffentlichen Kornspeicher', 'Give 4 timber': '4 Bauholz geben', 'You played not long ago. Go again in 30 days.': 'Du hast erst vor Kurzem gespielt. Geh in 30 Tagen wieder hin.',
    'Rules after the citizen colonies of 194, with Puteoli and Urso': 'Regeln nach den Bürgerkolonien von 194, mit Puteoli und Urso', 'Post 12 lots south-east of the forum': 'Posten, 12 Grundstücke südöstlich des Forums'
  }, el: { 'It is settled by the censor.': 'Αποφασίζει ο τιμητής.', 'It is settled by the council.': 'Αποφασίζει το συμβούλιο.' } };
  for (const [code, pairs] of Object.entries(said)) { const t = translator(code, (await languages[code][1]()).default); for (const [source, target] of Object.entries(pairs)) assert.equal(t(source).replaceAll('\u00a0', ' '), target, code); }
});

test('in French no line can begin with one of its double signs', async () => {
  const messages = (await languages.fr[1]()).default;
  assert.deepEqual(Object.values(messages).filter(said => / [;:!?»](?!\p{L})|« /u.test(said)), []);
});

test('a ware is counted in its measure, one of it in the singular', async () => {
  const said = { fr: ['1 mesure de blé', '1 unité d’étain', '32 pièces d’étoffe', '1 outil', '4 têtes de bétail'], es: ['1 medida de trigo', '1 unidad de estaño', '32 piezas de tela', '1 herramienta', '4 cabezas de ganado'], it: ['1 misura di grano', '1 unità di stagno', '32 pezze di tessuto', '1 attrezzo', '4 capi bovini'], de: ['1 Maß Getreide', '1 Zinn', '32 Ballen Tuch', '1 Werkzeug', '4 Stück Vieh'], la: ['1 modius frumenti', '1 pondus plumbi albi', '32 panni', '1 ferramentum', '4 capita pecoris'], el: ['1 μονάδα σιτηρών', '1 μονάδα κασσίτερου', '32 τόπια ύφασμα', '1 εργαλείο', '4 κεφαλές βοοειδών'] };
  for (const [language, want] of Object.entries(said)) { const t = translator(language, (await languages[language][1]()).default); assert.deepEqual(['1 grain', '1 tin', '32 cloth', '1 tool', '4 head of cattle'].map(x => t(x)), want, language); }
  assert.equal(translator('fr', (await languages.fr[1]()).default)('Each month: 1 tool → 18 clay, with 8 workers.'), 'Chaque mois\u00a0: 1 outil → 18 unités d’argile, avec 8 travailleurs.');
});

test('all twelve hours and four night watches use their own ordinal forms', async () => {
  for (const [code, [, load]] of Object.entries(languages)) {
    if (code === 'en') continue;
    const { default: messages } = await load();
    const t = translator(code, messages);
    for (let i = 0; i < 16; i++) {
      const phase = i < 12 ? DAY_SHARE * (i + 0.5) / 12 : DAY_SHARE + (1 - DAY_SHARE) * (i - 11.5) / 4;
      const hour = romanHour(42, 90, phase);
      const description = t(hourNote(42, 90, phase));
      assert.ok(messages[hour.english], code + ' ' + hour.english);
      assert.ok(description.includes(messages[hour.english]), description);
      assert.ok(description.includes(hour.minutes), description);
      assert.doesNotMatch(description, /the (?:night|\w+ (?:watch|hour))|midday|towards sunset|at this season/);
    }
  }
});

test('every catalog has every message, with the same slots and its own quotation marks', async () => {
  const sources = Object.keys((await languages.fr[1]()).default), slots = text => (text.match(/\{\w+\}/g) ?? []).sort().join();
  // A quotation inside a quotation has the marks “ ” outside German, too.
  const foreign = { de: /[«»”]/, other: /[„“”]/ }, own = text => text.replace(/«[^»]*»/g, said => said.replace(/“[^“”]*”/g, ''));
  for (const [code, [, load]] of Object.entries(languages)) {
    if (code === 'en') continue;
    const { default: catalog } = await load();
    assert.deepEqual(Object.keys(catalog), sources, code);
    assert.deepEqual(sources.filter(key => slots(catalog[key]) !== slots(key)), [], code);
    assert.deepEqual(sources.filter(key => (foreign[code] ?? foreign.other).test(own(catalog[key])) || /'(?!$)/.test(catalog[key])), [], code);
  }
});

const PROSE = /\b(?:the|and|of|is|was|are|were|has|his|her|you|they|with)\b/, sentences = text => text.split(/(?<=[.!?][”’)]?) (?=[A-Z“])/);
/** The sentences of these texts that a language leaves as they were. */
const leftIn = async (code, texts) => { const say = translator(code, (await languages[code][1]()).default); return [...new Set([...texts].flatMap(text => { const said = say(text); return sentences(text).filter(s => s.length > 15 && PROSE.test(s) && said.includes(s)); }))]; };

test('what people think of your answers is said in every language, by a man and by a woman', async () => {
  const w = startCampaign('cosa-218', { seed: 7 }), said = [], walk = x => { if (typeof x === 'string') { if (/[a-z]{3}/.test(x)) said.push(x); } else if (x && typeof x === 'object') Object.values(x).forEach(walk); }; [SAID, PLAIN, TOLD, voices].forEach(walk);
  const others = { answer: 'Send grain', kind: 'granary', Kind: 'Granary', title: 'The legions need grain', day: '4 May', building: 'granary', coins: '40', what: 'the grain' };
  const texts = [p => p.sex !== 'f' && p.where === 'town' && p.household !== HOUSE, p => p.sex === 'f' && p.where === 'town'].flatMap(which => { const by = { ...others, ...words(w, w.people.find(which).id) }; return said.map(x => x.replace(/\{(\w+)\}/g, (all, key) => by[key] ?? all)); });
  assert.ok(said.length > 400);
  for (const code of OTHERS) assert.deepEqual(await leftIn(code, texts), [], code);
});

test('every petition is put in every language, at whichever door and however often it comes', async () => {
  const kinds = new Set([PETITIONS, AGAIN, REALM_PETITIONS].flatMap(Object.keys)), texts = new Set(), fill = x => x.replaceAll('{n}', 'Telamon').replaceAll('{p}', 'Ligurians').replaceAll('{g}', 'wine');
  const w = startCampaign('cosa-218', { seed: 7 }); advance(w, 3); w.settlement.world.threats[0] ??= { id: 1, kind: 'brigands', from: 0, target: 'farm', arrives: w.day + 5, strength: 30, known: true, prepared: 'none' };
  for (const kind of kinds) {
    const p = REALM_PETITIONS[kind] ?? { title: 'Telamon asks for help', text: '', choices: ['pay', 'refuse', 'send', 'sell'].map(id => ({ id, label: '', description: '' })) };
    for (let turn = 0; turn < 8; turn++) { w.day += 40; const [title, text, choices] = asked(w, kind, fill(p.title), fill(p.text), p.choices); for (const x of [title, text, ...choices.flatMap(c => [c.label, c.description])]) if (x) texts.add(x); }
  }
  assert.ok(texts.size > 400, `${texts.size}`);
  for (const code of OTHERS) assert.deepEqual(await leftIn(code, texts), [], code);
});

test('what your slave whispers to you in the forum is one question in every language', async () => {
  for (const [code, [, load]] of Object.entries(languages)) if (code !== 'en') { const { default: messages } = await load(); for (const [ask] of Object.values({ ...CONCERNS, ...SHARED })) assert.ok(Object.hasOwn(messages, `Ask ${ask}`), `${code}: Ask ${ask}`); }
});

test('the first days are told in every language, press by press', async () => {
  const w = firstDaysWorld(), texts = new Set(), now = { speaker: { name: 'Sosia' }, walks: true, tab: () => 'The desk', page: () => 'The desk', rail: () => 'The desk', hub: () => '' };
  const hear = x => { for (const s of STATIONS) { texts.add(s.title).add(s.wish); for (const paused of [true, false]) for (const tap of tapsOf(x, s, { ...now, paused })) for (const words of [tap.press, tap.why]) if (words) texts.add(words); } for (const c of openCases(x)) { const v = view(x, c); for (const words of [v.title, v.text, v.fallback, v.source, ...v.options.flatMap(o => [o.label, o.text])]) if (words) texts.add(words); } };
  hear(w); for (let day = 0; day < 3; day++) { advance(w, 1); hear(w); }
  // Titles too, which have no small word that would give them away: nothing comes out as it went in.
  assert.ok(texts.size > 50, `${texts.size}`); for (const code of OTHERS) { const say = translator(code, (await languages[code][1]()).default); assert.deepEqual(await leftIn(code, texts), [], code); assert.deepEqual([...texts].filter(text => say(text) === text), [], code); }
});

test('whoever comes about what became of an old matter is understood, man or woman, however it falls out', async () => {
  const texts = new Set(), base = startCampaign('cosa-218', { era: 1, seed: 5 }); advance(base, 30); const near = sex => base.people.filter(p => p.household !== HOUSE && p.where === 'town' && p.sex === sex && p.roles.includes('broker')).map(p => p.id), [first, other] = near('m'), [woman] = near('f');
  for (const man of [first, woman ?? base.people.find(p => p.household !== HOUSE && p.sex === 'f').id]) { owe(base, man, you(base), 'support'); const debt = base.obligations.at(-1).id;
    // The buyer of what you had let go by is always a man of the market.
    for (const kind of Object.keys(AFTERMATHS)) if (man === first || kind !== 'after-spared') for (const turn of [0, 1, 2, 3]) for (const lot of [1, 2, 3, 4]) {
      const w = structuredClone(base); w.constitution.nextCase += lot; w.desk.cases.length = 0; open(w, kind, { man, other, about: 'Half a roof', turn, coins: 24, debt }, { report() {} }); const [c] = openCases(w), v = view(w, c); texts.add(v.title).add(v.text);
      for (const o of v.options) { texts.add(o.label); const after = structuredClone(w); if (command(after, { type: 'polity.case', case: c.id, way: 'decide', option: o.id, person: '' }).ok) texts.add(view(after, after.desk.cases.find(x => x.id === c.id)).options.find(x => x.id === o.id).after); else texts.add(o.text); }
    }
  }
  assert.ok(texts.size > 120, `${texts.size}`); for (const code of Object.keys(languages)) if (code !== 'en') assert.deepEqual(await leftIn(code, texts), [], code);
});

test('plays, talk in the street, feasts, roads, the later disputes and the second beginnings are said in every language', async () => {
  const w = startCampaign('cosa-218', { seed: 7 }), [man, woman] = ['m', 'f'].map(sex => w.people.find(p => p.sex === sex && p.household !== HOUSE)), names = [man.name, 'Marcus Aemilius Lepidus'], texts = new Set([...everyLine(), ...Object.values(FERIA_RITES)]);
  const add = x => { if (typeof x === 'string') texts.add(x); else if (typeof x === 'function') add(x(...names)); else if (Array.isArray(x)) x.forEach(add); };
  for (const p of REPERTOIRE) add([p.note, p.when, ...p.moments.map(([seen, , , , line]) => [seen, line?.[1]])]); for (const [heading, story] of Object.values(TURNS)) add([heading, story.replace('{who}', man.name)]);
  for (const id of Object.keys(ROADS)) for (const surveyed of [true, false]) add(roadLines({ id, surveyed }).slice(1));
  // `art` and `venue` name pictures and places, `parties` those who can have such a dispute.
  for (const { art, venue, parties, ...told } of Object.values(DISPUTES)) add(Object.values(told));
  for (const { id } of [man, woman]) for (const sign of [0, 1, 2]) for (const what of ['ford', 'wall']) { const c = { data: { sign, what, man: id, a: man.id, b: woman.id, heir: man.id, father: man.id, town: 'Tarentum', soldier: man.name } }; for (const list of Object.values(OPENINGS)) add(list.map(x => typeof x === 'function' ? x(w, c, words(w, id)) : x)); }
  assert.ok(texts.size > 700, `${texts.size}`); for (const code of OTHERS) assert.deepEqual(await leftIn(code, [...texts].map(x => x.replace('{0}', names[0]).replace('{1}', names[1]))), [], code);
});

test('what eleven towns report and ask in a season has words in every language', async () => {
  const texts = new Set();
  for (const town of ['wartime-218', 'sicily-agyrium', 'corinth-44', 'narbo-118', 'luna-177', 'copia-193', 'turris-41', 'buthrotum-43', 'aleria-81', 'equestris-45', 'muranum-132']) {
    const w = startCampaign(town, { seed: 7 }); let last = 0;
    for (let day = 0; day < 90; day++) {
      advance(w, 1);
      for (const e of w.events) { if (e.id <= last) break; texts.add(e.title).add(e.text); }
      last = w.events[0]?.id ?? last;
      if (day % 10 === 0) for (const c of openCases(w)) { const v = view(w, c); for (const text of [v.title, v.text, v.fallback, ...v.options.flatMap(o => [o.label, o.text])]) if (text) texts.add(text); }
    }
  }
  assert.ok(texts.size > 700, `${texts.size}`);
  for (const code of OTHERS) assert.deepEqual(await leftIn(code, texts), [], code);
});

test('historical citations translate the title without rounding section numbers', async () => {
  for (const [code, [, load]] of Object.entries(languages)) {
    if (code === 'en') continue;
    const { default: messages } = await load();
    const t = translator(code, messages);
    for (const { cite, edition } of Object.values(constitutions.sources)) {
      assert.ok(messages[cite], code + ' ' + cite);
      if (edition) assert.ok(messages[edition], code + ' ' + edition);
    }
    for (const { id, passage } of HISTORICAL_CLAIMS.flatMap(c => c.sources)) {
      const { author, work, ledger } = SOURCE_RECORDS[id];
      const title = author + ', ' + work;
      assert.ok(messages[title], code + ' ' + title);
      if (/[a-z]/i.test(passage)) assert.ok(messages[passage], code + ' ' + passage);
      const prefix = '[' + ledger + '] ';
      assert.equal(t(prefix + title + ' · ' + passage),
        prefix + messages[title] + ' · ' + (messages[passage] ?? passage));
    }
  }
});

test('the Sicilian evidence panel translates its notes as complete passages', async () => {
  for (const [code, [, load]] of Object.entries(languages)) {
    if (code === 'en') continue;
    const { default: messages } = await load();
    const t = translator(code, messages);
    assert.ok(messages[sicily.chronology.absence]);
    for (const row of sicily.coverage) {
      for (const key of [row.id, row.classification, ...row.targets.map(target => target.id)])
        assert.ok(messages[key], code + ' ' + key);
      for (const [label, passage] of [['Bias', row.bias], ['Abstraction', row.abstraction], ['Missing evidence', row.gap]]) {
        if (!passage) continue;
        const note = t(label + ': ' + passage);
        assert.ok(messages[passage] && note.includes(messages[passage]), code + ' ' + note);
      }
    }
  }
});

test('campaign panels translate assembled dates, directions, moods and estate reports', async () => {
  for (const [code, [, load]] of Object.entries(languages)) {
    if (code === 'en') continue;
    const { default: messages } = await load();
    const t = translator(code, messages);
    const position = t('You are quaestor until 25 May 196 BCE.');
    assert.ok(position.includes('25') && position.includes('196'), position);
    assert.doesNotMatch(position, /until|May |BCE|\.\./);
    for (const wind of windNames) {
      for (const speed of ['Light', 'Steady', 'Brisk', 'Strong']) {
        const label = speed + ' ' + wind;
        assert.ok(messages[label], code + ' ' + label);
        assert.equal(t(label + ' wind'), messages[label]);
      }
    }
    for (const mood of ['content', 'grumbling', 'bitter']) {
      const report = t('Bread for about 6 months; ' + mood + '.');
      assert.ok(report.includes(messages[mood]), report);
    }
    const farm = t(': 10 iugera, soil 82 of 100, 700 measures in its barn. Worked by your own people.');
    for (const n of ['10', '82', '100', '700']) assert.ok(farm.includes(n), farm);
    assert.doesNotMatch(farm, /soil|measures in its barn|Worked by/);
    const water = t('The worst off fetch their water from 13 parcels’ walk, north-east of the forum.');
    assert.ok(water.includes('13') && water.includes(messages['north-east of the forum']), water);
    assert.equal(t('1 of 5 still missing'), messages['1 of 5 still missing']);
    // Whoever opens an English sentence may stand inside the other one, with his article and without its capital.
    const agree = t('This needs a decree. The chief magistrate Publius Sestius must agree to it first.'), council = t('Public money needs a decree. The council must agree to it first.');
    assert.doesNotMatch(agree + council, /\b(?:The|must|needs) /, code); assert.match(agree, /Publius Sestius/);
    if (code === 'fr') { assert.match(agree, /l’accord du premier magistrat Publius Sestius\.$/); assert.match(council, /l’accord du conseil\.$/); } if (code === 'de') assert.match(council, /muss der Rat zustimmen\.$/);
    const decree = t('The decree has 30 coins left. Ask the chief magistrate Publius Sestius for more.');
    assert.ok(decree.includes('Publius Sestius'), decree);
    if (code === 'fr') assert.match(decree, /au premier magistrat/);
    if (code === 'es') assert.match(decree, /al magistrado supremo/);
    if (code === 'it') assert.match(decree, /al magistrato supremo/);
  }
});

test('composed reports preserve names, numbers and references while translating each clause', async () => {
  for (const [code, [, load]] of Object.entries(languages)) {
    if (code === 'en') continue;
    const { default: catalog } = await load();
    const t = translator(code, catalog);
    const title = 'Highest fire risk score among newly covered buildings';
    assert.equal(t(title + ' · 22 → 12'), catalog[title] + ' · 22 → 12');
    assert.ok(t('Enslaved workers on the estates:').startsWith(catalog['Enslaved workers on the estates']));
    const results = t('Undecided: By the gate (they listen to Gaius Allius), The upper streets (they listen to Gaius Carvilius) and The lower streets (they listen to Gaius Orbius).');
    for (const name of ['Gaius Allius', 'Gaius Carvilius', 'Gaius Orbius']) assert.ok(results.includes(name), results);
    assert.doesNotMatch(results, /listen to|streets|By the gate|Undecided/);
    const decree = t('This is for the chief magistrate; Publius Sestius and the council decide. Ask Publius Sestius to bring it.');
    assert.ok(decree.includes('Publius Sestius'), decree);
    assert.doesNotMatch(decree, /the chief|the council|to bring it/);
    const note = t('Worked out from other towns or later sources. From Venusia, 200 BCE. A consul named three men for Narnia in 199. Livy names none for Cosa. The three-year command is recorded for the colonies of 194.');
    assert.doesNotMatch(note, /three men|From Venusia|BCE|three-year/);
    for (const year of ['200', '199', '194']) assert.ok(note.includes(year), note);
    assert.equal(t('Livy, History of Rome 21.17, 21.63; 22.35; 27.7'), `${catalog.Livy}, ${catalog['History of Rome 21.17, 21.63; 22.35; 27.7']}`);
  }
});

test('reports agree with the speakers and keep the sign of a penalty', async () => {
  for (const [code, [, load]] of Object.entries(languages)) {
    if (code === 'en') continue;
    const { default: messages } = await load();
    const t = translator(code, messages);
    for (const n of [2, 3, 5, 10, 15]) {
      const penalty = t('Trust −' + n + '.');
      assert.ok(penalty.includes('−' + n) || penalty.includes('-' + n), penalty);
    }
    const pair = 'Marcus Allius and Gaius Valerius';
    for (const [subject, clause] of [
      ['Marcus Allius', 'has heard of it and is pleased.'],
      [pair, 'have heard of it, and are displeased.'],
      [pair, 'have heard of it too, and are not.'],
      ['Marcus Allius', 'owes you a good turn.'],
      [pair, 'owe you a good turn.']
    ]) {
      const form = messages['{0} ' + clause];
      assert.ok(form, code + ' ' + clause);
      assert.equal(t(subject + ' ' + clause), form.replace('{0}', subject.replace(' and ', ' ' + messages.and + ' ')));
    }
    for (const subject of ['He has given his', 'She has given her']) {
      const clause = subject + ' word for {0}.';
      assert.equal(t(clause.replace('{0}', 'Gaius Valerius')), messages[clause].replace('{0}', code === 'la' ? 'Gaio Valerio' : 'Gaius Valerius'));
    }
    for (const [name, subject, object] of [['Gaius Valerius', 'He', 'him'], ['Valeria', 'She', 'her']]) {
      const deputy = `A deputy, whom others would have had to buy. ${subject} keeps the second set of keys, and learns what they are for.`;
      assert.equal(t(deputy), messages[deputy]);
      const will = `“Let ${object} be free.” Seven witnesses have pressed their rings into the wax, and by evening the kitchen knows.`;
      assert.equal(t(will), messages[will]);
      assert.equal(t('Reason with ' + object), messages['Reason with ' + object]);
      for (const guest of ['a neighbour’s boy', 'a cousin']) {
        const opening = `{0} has ${guest} with ${object},`;
        const scene = Object.keys(messages).find(key => key.startsWith(opening) && !key.includes('{1}'));
        assert.ok(scene, code + ' ' + opening);
        assert.equal(t(scene.replace('{0}', name)), messages[scene].replace('{0}', name).replace(/^Ο (?=Valeria)/, 'Η '));
      }
    }
    const captives = 'Nobody paid for the {0} people who had been carried off. They have been sold.';
    assert.equal(t(captives.replace('{0}', 7)), messages[captives].replace('{0}', 7));
  }
});
test('rows of names and of decrees are translated whole, whatever stands before them', async () => {
  for (const code of ['fr', 'es', 'it', 'de']) {
    const messages = (await import(`../src/locales/${code}.js`)).default, t = translator(code, messages), and = messages.and, small = s => code === 'de' ? s : s[0].toLowerCase() + s.slice(1);
    for (const row of ['Lyson and Polemarchos', 'Aulus Titinius Labeo and Gaius Macolnius', 'Lucius Valgius, Aulus Manlius Torquatus and Gaius Sempronius Blaesus II']) assert.equal(t(row), row.replace(' and ', ` ${and} `));
    assert.equal(t('Marcus Cluvius, duumvir: public yards and pits, gravel road.').split(/: | : |: /)[1], `${messages['public yards and pits']}, ${small(messages['Gravel road'])}.`);
  }
});

test('a sentence put together from pieces is a sentence in every language', async () => {
  const t = Object.fromEntries(await Promise.all(Object.entries(languages).filter(([code]) => code !== 'en').map(async ([code, [, load]]) => [code, translator(code, (await load()).default)]))), all = text => Object.values(t).map(say => say(text));
  // An era that ends in a stop takes no second one, and a stop at the end stays there, wherever the last slot goes.
  assert.match(t.de('Up to 90 coins, until 8 April 165 BCE.'), /165 v\. Chr\.$/); assert.equal(t.de('Your money is back from Massalia.'), 'Dein Geld aus Massalia ist wieder da.');
  // Prepositions join the article that follows.
  assert.match(t.it('Vulnerable if the men from the far hill farms stay at home.'), / dei poderi lontani in collina /); assert.match(t.fr('You go to the harvest at the hill farms'), / aux fermes des collines /);
  // Two things of which one has an “and” of its own, and fields in their places.
  assert.match(t.fr('Philo did otherwise with the middle field in the hill farms and the terraces in the shore farms: the oxen were lame, or the letter came late.'), /le champ du milieu \(les fermes des collines\) et les terrasses \(les fermes du littoral\)/);
  // What is quoted may have several sentences, and an answer may be something said.
  for (const text of ['It rose when you answered “The boundary” with “Let him go. Nobody is a prisoner here”.', 'Gnaeus Naevius has settled it: “The wet one”.', 'It fell when people spoke of “Half a roof”.', 'Who builds the watch house? Marcus Critonius · 99 coins in all. It is what you asked for.']) for (const said of all(text)) assert.doesNotMatch(said, /\b(?:when|with|settled|people|wet|coins|asked)\b/, said);
});

test('every stretch of country has its name in every language, with and without its article', async () => {
  const { startCampaign, scenarios } = await import('../tools/start-campaign.mjs'), { placeIn } = await import('../src/polity/state.js'), places = new Set(scenarios.flatMap(id => (startCampaign(id, { seed: 1 }).country ?? []).flatMap(d => [d.name, placeIn(d.name)])));
  assert.ok(places.size > 200, String(places.size));
  for (const [code, [, load]] of Object.entries(languages)) if (code !== 'en') { const t = translator(code, (await load()).default); for (const place of places) if (place !== 'Val d’Oro') assert.doesNotMatch(t(place), /\b(?:the|far|farms?|farmsteads|fields|meadows|pastures|road|terraces|gardens|under)\b/i, `${code}: ${place}`); }
});

test('what is put together from known phrases is translated part by part', async () => {
  for (const [code, [, load]] of Object.entries(languages)) {
    if (code === 'en') continue;
    const { default: messages } = await load();
    const t = translator(code, messages), upper = s => s[0].toLocaleUpperCase(code) + s.slice(1);
    // A label and its figure, with or without a sign.
    assert.equal(t('Woollen cloth −16'), messages['Woollen cloth'] + ' −16');
    assert.equal(t('Roof tiles × 16'), messages['Roof tiles'] + ' × 16');
    assert.equal(t('◆ Tavern'), '◆ ' + messages.Tavern);
    // A phrase that opens a sentence, and one that stands inside it.
    assert.equal(t('The smallholders'), upper(messages['the smallholders']));
    assert.equal(t('clay pit').toLowerCase(), messages['Clay pit'].toLowerCase());
    assert.equal(t('the new settlers and the traders'), [messages['the new settlers'], messages.and, messages['the traders']].join(' '));
    // An office before the name of its holder; a district far from any town in the fixtures.
    assert.equal(t('the quaestor Lucius Titius'), messages['the quaestor'] + ' Lucius Titius');
    for (const place of ['The far hill farms', 'the river farms', 'The far Macra farms']) assert.notEqual(t(place), place, code);
    const report = t('It is done by the quaestor, with the yes of the commissioner from Rome.');
    assert.doesNotMatch(report, /quaestor, with|commissioner|\bthe\b/);
    assert.equal(report[0], report[0].toLocaleUpperCase(code), report);
    if (code === 'el') assert.doesNotMatch(t('The praetor can recall you on any day.'), /Ο ο /i);
    const range = t('25 September – 29 June');
    assert.ok(range.includes(' – ') && !/June|25 September/.test(range), range);
  }
});

test('an article that comes inside a sentence is small and runs together with the word before it', async () => {
  const said = Object.fromEntries(await Promise.all(['fr', 'es', 'it', 'de'].map(async code => [code, translator(code, (await languages[code][1]()).default)])));
  const fallen = 'It is in the hands of Hannibal’s army (Livy 23.15).', far = 'The far terrace farms (they listen to Menon)';
  assert.match(said.fr(fallen), /aux mains de l’armée d’Hannibal/); assert.match(said.de('Undecided: The upper streets, The lagoon shore.'), /: Die oberen Straßen, das Lagunenufer\.$/);
  assert.match(said.fr('It is in the hands of Sulla’s soldiers (Appian, Civil Wars 1.89).'), /mains des soldats de Sylla/);
  assert.equal(said.it('Elected by the assembly of colonists for one year.'), 'Eletto per un anno dall’assemblea dei coloni.');
  assert.match(said.it('They cannot agree about the toll at the bridge.'), /accordo sul pedaggio/);
  // A group keeps its own name before whoever speaks for it.
  assert.match(said.it(far), /^I lontani poderi terrazzati \(/); assert.match(said.fr(far), /^Les lointaines cultures en terrasses \(/);
});

test('what an answer does to people is said whole in every language, with a man and with a woman', async () => {
  const { plain } = await import('../src/polity/voice.js'), source = readFileSync(new URL('../src/polity/said.js', import.meta.url), 'utf8');
  const he = { name: 'Lucius Titius', He: 'He', he: 'he', his: 'his', him: 'him' }, she = { name: 'Papiria', He: 'She', he: 'she', his: 'her', him: 'her' }, texts = ['They pay with the temple silver: trust −4.', 'Trust +15, influence +3; the men leave the fields.', 'An honest name travels: influence +2, priests +1.'].map(plain);
  for (const [, text] of source.matchAll(/'((?:[^'\\\n]|\\.)*\{name\}(?:[^'\\\n]|\\.)*)'/g)) for (const who of [he, she]) texts.push(text.replace(/\\'/g, '’').replace(/\{answer\}/g, 'Send the men').replace(/\{(\w+)\}/g, (all, k) => who[k] ?? all));
  assert.ok(texts.length > 50);
  for (const [code, [, load]] of Object.entries(languages)) {
    if (code === 'en') continue; const t = translator(code, (await load()).default);
    for (const text of texts) for (const sentence of text.match(/[^.!?]+[.!?”]*/g)) if (/[a-z]+ [a-z]+ [a-z]+/.test(sentence)) assert.ok(!t(text).includes(sentence.trim()), `${code}: ${sentence}`);
  }
});

test('a Roman date is one piece of its sentence, with or without the years, and the stop stands last', async () => {
  for (const [code, [, load]] of Object.entries(languages)) {
    if (code === 'en') continue;
    const { default: messages } = await load(), t = translator(code, messages), fill = (message, dates, say = x => x) => dates.reduce((s, d, i) => s.replace(`{${i}}`, say(d)), message);
    for (const years of [false, true]) {
      const dates = [28, 48, 53].map(day => dateText(day, 240, years)); assert.match(dates[0], /^a\.d\.\s/); for (const d of dates) assert.notEqual(t(d), d, `${code}: ${d}`);
      for (const message of ['The next comitia is called on {0}; voters leave on {1} and are home {2}, {3} on the road each way.', 'Comitia called. Voters leave on {0}.', 'Voters leave on {0}']) {
        const with3 = messages[message]; if (!with3) continue; const stop = message.endsWith('.') ? '' : '.', road = '1 day';
        assert.equal(t(fill(message, [...dates, road].slice(0, message.match(/\{\d\}/g).length)) + stop), fill(with3, [...dates, road], t) + stop, code);
      }
    }
  }
});
