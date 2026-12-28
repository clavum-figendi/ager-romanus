import test from 'node:test';
import assert from 'node:assert/strict';
import { languages, languageOptions } from '../src/languages.js';
import { CHAPTERS } from '../src/first-year.js';
import { BUILDINGS as base } from '../src/content.js';
import { BUILDINGS, BUILDINGS_V2, BUILDINGS_V5, BUILDINGS_V6 } from '../src/settlement-catalog.js';
import { LATIN_NAMES } from '../src/latin-names.js';
import { translator } from '../src/localization.js';

const slots = text => (text.match(/\{\d+\}/g) ?? []).sort();
const core = ['Settings', 'Language', 'Begin', 'Continue', 'Campaign setup', 'Choose a town',
  'Learn to govern', 'How to play', 'Save', 'Load', 'The day', 'The desk', 'Your position',
  'Trade & neighbours', 'People', 'Books', 'Sound & music', 'Play & display', 'Text size',
  'Latin names', 'Find anything', 'Close panel', 'Enter {0}', '{0} BCE', '{0} s per day'];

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
    for (const works of [base, BUILDINGS, BUILDINGS_V2, BUILDINGS_V5, BUILDINGS_V6]) {
      for (const { name, description, history } of Object.values(works)) {
        for (const key of [name, description, history]) assert.ok(messages[key], key);
      }
    }
    for (const { lesson, source } of CHAPTERS) {
      assert.ok(messages[lesson], lesson);
      assert.ok(messages[source], source);
    }
    for (const [key, value] of Object.entries(messages)) {
      assert.ok(value.trim(), key);
      assert.deepEqual(slots(value), slots(key), key);
    }
    const t = translator(code, messages);
    assert.equal(t('  Settings '), '  ' + messages.Settings + ' ');
    assert.equal(t('Enter Cosa'), messages['Enter {0}'].replace('{0}', 'Cosa'));
    assert.equal(t('Ostia · 240 BCE'), 'Ostia · ' + messages['{0} BCE'].replace('{0}', '240'));
    assert.equal(t('2 of 9'), messages['{0} of {1}'].replace('{0}', 2).replace('{1}', 9));
    const election = t('The next vote is for chief magistrate, in 90 days. Say who of your house is to stand, or that nobody is.');
    assert.ok(election.includes('90') && !/chief magistrate|90 days|\{\d\}/.test(election), election);
    const title = messages['{0} has a son'].replace('{0}', 'Quintus Carvilius');
    for (const prompt of [
      '“{0}” waits for your answer.',
      '“{0}” is waiting. Look at it yourself before you answer.',
      '“{0}” is for you. Choose an answer, or go and look first.'
    ]) {
      assert.equal(t(prompt.replace('{0}', 'Quintus Carvilius has a son')), messages[prompt].replace('{0}', title));
    }
    assert.equal(t('Marcus Aelius Secundus'), 'Marcus Aelius Secundus');
    assert.equal(t('Ager Romanus'), 'Ager Romanus');
    assert.equal(t('Livy 31.49, 32.2'), 'Livy 31.49, 32.2');
  });
}

test('nested messages, reordered parameters, and independent Latin terminology', async () => {
  const t = translator('fr', { 'Ask {0} for {1}': '{1} (demander à {0})', 'Water': 'Eau' });
  assert.equal(t('Ask Marcus for Water'), 'Eau (demander à Marcus)');
  assert.equal(t('Unknown mod title'), 'Unknown mod title');
  const { default: fr } = await languages.fr[1]();
  assert.equal(translator('fr', fr)('Public well'), 'Puits public');
  assert.equal(translator('fr', fr, true)('Public well'), 'Puteus publicus');
  assert.equal(translator('en', {}, true)('Public well'), 'Puteus publicus');
  assert.equal(translator('en', {})('Public well'), 'Public well');
});

test('the catalogs support the same source messages; Greek and Latin may still leave long prose in English', async () => {
  const { default: reference } = await languages.fr[1]();
  const sources = Object.keys(reference).sort();
  for (const [code, [, load]] of Object.entries(languages)) {
    if (code === 'en') continue;
    const { default: catalog } = await load();
    const missing = sources.filter(key => !Object.hasOwn(catalog, key));
    assert.deepEqual(Object.keys(catalog).filter(key => !Object.hasOwn(reference, key)), [], code);
    if (code === 'el' || code === 'la') assert.ok(missing.length < sources.length / 20, `${code} lacks ${missing.length}`);
    else assert.deepEqual(missing, [], code);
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
    const decree = t('This is for the chief magistrate; the chief magistrate Publius Sestius and the council decide. Ask Publius Sestius to bring it.');
    assert.ok(decree.includes('Publius Sestius'), decree);
    assert.doesNotMatch(decree, /the chief|the council|to bring it/);
    const note = t('Worked out from other towns or later sources. From Venusia, 200 BCE A consul named three men for Narnia in 199. Livy names none for Cosa. The three-year command is recorded for the colonies of 194.');
    assert.doesNotMatch(note, /three men|From Venusia|BCE|three-year/);
    for (const year of ['200', '199', '194']) assert.ok(note.includes(year), note);
    assert.equal(t('Livy, History of Rome 21.17, 21.63; 22.35; 27.7'), 'Livy, History of Rome 21.17, 21.63; 22.35; 27.7');
  }
});
