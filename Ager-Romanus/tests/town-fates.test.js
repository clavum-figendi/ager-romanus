import test from 'node:test';
import assert from 'node:assert/strict';
import {FATES,fateOf,remembrance,titulus,titulusMeaning,careerOf} from '../src/town-fates.js';
import {stoneName} from '../src/stones.js';
import {finale} from '../src/lessons-ui.js';
import {TOWNS} from '../src/towns.js';

function town({ treasury = 4000, population = 520, people = 65, landowners = 65, minFood = 100, terms = 3, works = [], polls = [1, 2, 1], scenario = 'cosa-218' } = {}) {
  // The player's house finishes in the given place; the two rivals take the places left.
  const ballots = place => { const rest = [1, 2, 3].filter(p => p !== place); return ['aelia', 'naevia', 'lucilia'].map((actor, i) => ({ actor, votes: 510 - 10 * (i ? rest[i - 1] : place), factions: { people: 0, landowners: 0, priests: 0 } })); };
  return {
    options: { scenario }, day: 1800, population, treasury, startYearBCE: 218,
    factions: [{ id: 'people', support: people }, { id: 'landowners', support: landowners }, { id: 'priests', support: 70 }],
    living: { years: Array.from({ length: 5 }, (_, i) => ({ year: i + 1, startPopulation: 480, startTreasury: 3200, minFood: i === 2 ? minFood : 100, war: null })) },
    society: { player: 'aelia', primaryOffice: 'm', offices: [{ id: 'm', name: 'Latin colonial magistracy' }], actors: [{ id: 'aelia', name: 'Aulus Aelius Secundus' }, { id: 'naevia', name: 'Lucius Naevius' }, { id: 'lucilia', name: 'Publius Lucilius' }], elections: polls.map((place, i) => ({ day: 355 * (i + 1), office: 'm', winner: '', ballots: ballots(place) })) },
    settlement: { realm: { house: { members: [{ id: 0, name: 'Marcus Aelius Secundus', terms }, { id: 1, name: 'Papiria', terms: 0 }] }, inscriptions: works.map((type, i) => ({ day: 100 + i, type, tile: i, names: i % 2 ? ['Lucius Naevius', 'Marcus Aelius Secundus'] : ['Aulus Aelius Secundus'] })).concat([{ day: 900, type: 'temple', tile: 99, names: ['Lucius Naevius', 'Publius Lucilius'] }]) } }
  };
}
test('every campaign town has its afterword, with sources', () => {
  for (const [id, t] of Object.entries(TOWNS)) {
    const fate = fateOf({ options: { scenario: id } });
    assert.ok(fate, `${id} has an afterword`); assert.equal(fate, FATES[t.place]);
    assert.ok(fate.text.length >= 2 && fate.text.every(p => p.length > 120), `${id} says something`);
    assert.ok(fate.sources.length > 20, `${id} cites its sources`);
  }
  for (const id of ['colony', 'harbor', 'wartime-218']) assert.equal(fateOf({ options: { scenario: id } }).town, 'Ostia');
  assert.equal(fateOf({ options: { scenario: 'sicily-agyrium' } }).town, 'Agyrium');
  assert.equal(fateOf({ options: { scenario: 'generated-colony' } }), null, 'an invented site has no history');
  assert.equal(Object.keys(FATES).length, 18);
});
test('the afterwords keep to the record', () => {
  const all = id => FATES[id].text.join(' ');
  assert.match(all('fregellae'), /125 BCE/); assert.match(all('fregellae'), /Opimius/);
  assert.match(all('agyrium'), /two hundred and fifty cultivators and was left with eighty/);
  assert.match(all('ostia'), /87 BCE/); assert.match(all('ostia'), /consulship of 63/);
  assert.match(all('carthage'), /29 BCE/); assert.match(all('carthage'), /439 CE/);
  assert.match(all('narbo'), /Decumanorum/); assert.match(all('aquileia'), /452/); assert.match(all('lugdunum'), /12 BCE/);
});
test('a rich but hungry town ends differently from a modest and steady one', () => {
  const titles = cfg => remembrance(town(cfg)).latin;
  assert.equal(titles({ treasury: 9000, minFood: 55 }), 'Avarus');
  assert.equal(titles({ treasury: 900, minFood: 55 }), 'Fames');
  assert.equal(titles({ polls: [3, 3, 1, 3] }), 'Privatus');
  assert.equal(titles({ people: 10 }), 'Invisus plebi');
  assert.equal(titles({ works: ['well', 'granary', 'market', 'wall', 'cistern', 'baths', 'temple'] }), 'Aedificator');
  assert.equal(titles({ people: 82, landowners: 40 }), 'Popularis');
  assert.equal(titles({ people: 40, landowners: 82 }), 'Vir ordinis');
  assert.equal(titles({ population: 640 }), 'Patronus coloniae');
  assert.equal(titles({ treasury: 4200, population: 500 }), 'Frugi');
  assert.equal(titles({ treasury: 3000, population: 500 }), 'Constans');
  const r = remembrance(town({ treasury: 9000, minFood: 55 }));
  assert.match(r.facts, /520 residents, where it had 480/); assert.match(r.facts, /55% of households/);
});
test('the inscription follows the Republican building formula', () => {
  assert.equal(stoneName('Aulus Aelius Secundus'), 'A · AELIVS · SECVNDVS');
  assert.equal(stoneName('Gnaeus Julius'), 'CN · IVLIVS');
  assert.equal(titulus(town({ terms: 0 })), null, 'a house that never held office cuts no stone');
  assert.deepEqual(titulus(town({ terms: 1 })), ['A · AELIVS · SECVNDVS', 'IIVIR']);
  assert.deepEqual(titulus(town({ terms: 2, works: ['temple'] })), ['A · AELIVS · SECVNDVS', 'IIVIR · II', 'AEDEM', 'DE · SENATVS · SENTENTIA', 'FACIVNDAM · COERAVIT', 'IDEMQVE · PROBAVIT']);
  assert.deepEqual(titulus(town({ works: ['well'] })).slice(2), ['PVTEVM', 'DE · SENATVS · SENTENTIA', 'FACIVNDVM · COERAVIT', 'IDEMQVE · PROBAVIT']);
  const many = titulus(town({ works: ['well', 'granary', 'well', 'market', 'clinic', 'wall'] }));
  assert.deepEqual(many.slice(2), ['PVTEVM · HORREVM · PORTICVM', 'MVRVM', 'DE · SENATVS · SENTENTIA', 'FACIVNDA · COERAVIT', 'IDEMQVE · PROBAVIT'], 'works are named once; a mixed list takes the neuter plural');
  assert.match(titulusMeaning(town({ works: ['well', 'granary'] })), /one of the two magistrates 3 times, by decree of the council saw to the building of these works/);
  // The temple built under two other men is not claimed.
  assert.deepEqual(careerOf(town({ works: ['well'] })).works, ['well']);
});
test('the finale brings the three together', () => {
  const html = finale(town({ works: ['well', 'granary'] }));
  assert.match(html, /finale-memory/); assert.match(html, /class="titulus"/); assert.match(html, /What became of Cosa/); assert.match(html, /Rutilius Namatianus/);
  assert.match(finale(town({ scenario: 'generated-colony', terms: 0 })), /This site is invented/);
  assert.ok(!finale(town({ scenario: 'generated-colony', terms: 0 })).includes('class="titulus"'));
});
