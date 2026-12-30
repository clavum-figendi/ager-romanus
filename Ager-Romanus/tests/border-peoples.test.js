// Who lives beyond the bounds of a town, and what history does to them: towns.js, realm.js and settlement-world.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../tools/start-campaign.mjs';
import { command, createWorld, advance, loadWorld, saveWorld, validateCommand, validateWorld } from '../src/sim.js';
import { bundledContent } from '../src/bundled-content.js';
import { frontierContent } from '../src/frontier-cities.js';
import { expandedContent } from '../src/expansion.js';
import { chronicleEntry } from '../src/living.js';
import { singleNames } from '../src/onomastics.js';
import { peoplesHere } from '../src/realm.js';
import { foeOf, mannerOf, sightingOf, threatName } from '../src/settlement-world.js';
import { TOWN_MATTERS } from '../src/polity/matters-town.js';
import { TOWNS, peoplesOf } from '../src/towns.js';
import { signOf } from '../src/outcome-ui.js';

const content = expandedContent(frontierContent(bundledContent()));
const RULES = { rules: 'living', contractRevision: 'contracts-v1', chronicleRevision: 'local-v1', populationRevision: 'legal-populations-v1', governanceRevision: 'republican-governance-v1', settlementRevision: 'settlement-v6' };
const world = (scenario, more = {}) => createWorld(11, { scenario, content, ...RULES, ...more });
const numberOf = (w, name) => peoplesOf(w.options).findIndex(p => p.name === name);
const act = (people, act) => ({ type: 'realm.people', people, act });
const dateOf = t => { const { yearBCE, at } = t.on ? chronicleEntry(t.on) : { yearBCE: t.year, at: t.at }; return at - yearBCE * 360; };

test('every people is somebody, stands somewhere, and changes in the order of time', () => {
  for (const [scenario, town] of Object.entries(TOWNS)) for (const [era, { start }] of [town, ...(town.eras ?? [])].entries()) {
    const peoples = peoplesOf({ scenario, ...(era ? { era } : {}) }), here = `${scenario} ${start}`;
    assert.equal(new Set(peoples.map(p => p.name)).size, peoples.length, here);
    for (const { name, from, strength, stance, subject, party, look, note, turns = [] } of peoples) {
      const who = `${here}: ${name}`;
      // Pirates belong to no town: the rules send them to every coast in the years when there were most of them.
      assert.doesNotMatch(name, /pirate/i, who);
      assert.ok(from === 'sea' || town.neighbors[from], who);
      assert.ok(!(party && subject), `${who} is an army or a village, and not both`);
      assert.ok([undefined, 'gaul', 'iberian', 'libyan', 'roman', 'rustic'].includes(look), who);
      assert.ok(note === undefined || /[.!?]$/.test(note), who);
      const states = [[stance, strength], ...turns.map(t => t.to)], dates = turns.map(dateOf);
      for (const [mood, men] of states) assert.ok(['hostile', 'truce', 'friendly', 'tributary', 'ally'].includes(mood) && Number.isInteger(men) && men >= 0 && men <= 100, who);
      assert.deepEqual(dates, dates.toSorted((a, b) => a - b), `${who}: the turns are in order`);
      assert.ok(strength || turns.some((t, i) => t.to[1] && dates[i] > -start * 360), `${who} is there, or will come`);
      for (const { title, text } of turns) assert.equal(!!title, !!text, who);
    }
  }
});

test('an army comes into the country on its day, and is gone on its day', () => {
  let w = world('lugdunum-43'); const i = numberOf(w, 'men of Lepidus and Antony'), army = () => w.settlement.realm.peoples[i], told = title => w.events.some(e => e.title === title);
  assert.ok(!peoplesHere(w).includes(army()));
  assert.equal(validateCommand(w, act(i, 'gifts')).code, 'GONE');
  advance(w, 90); assert.equal(army().strength, 0);
  advance(w, 30); assert.deepEqual([army().stance, army().strength], ['hostile', 60]); assert.ok(told('Lepidus has joined Antony'));
  w = loadWorld(saveWorld(w)); assert.ok(peoplesHere(w).includes(army()));
  advance(w, 120); assert.equal(army().strength, 0); assert.ok(told('Plancus makes his choice'));
  assert.equal(validateWorld(w), true);
  // Where history goes its own way nobody marches because he did so then.
  const other = world('lugdunum-43', { historyMode: 'counterfactual' }); advance(other, 120); assert.equal(other.settlement.realm.peoples[i].strength, 0);
});

test('the Boii bide their time until the colony stands', () => {
  const w = startCampaign('placentia-218', { seed: 11 }), boii = w.settlement.realm.peoples[numberOf(w, 'Boii')];
  // Founded on the last day of May, the colony has a month in which to put up its fence.
  assert.equal(boii.stance, 'truce');
  advance(w, 20); assert.equal(boii.stance, 'truce');
  advance(w, 20); assert.equal(boii.stance, 'hostile');
});

test('an army sells nothing and pays no tribute, but it takes money', () => {
  const w = world('turris-41'), i = numberOf(w, 'men of Sextus Pompeius'); w.treasury = 5000;
  for (const no of ['trade', 'alliance', 'demand']) assert.equal(validateCommand(w, act(i, no)).code, 'PARTY', no);
  assert.equal(command(w, act(i, 'gifts')).ok, true);
  assert.equal(w.settlement.realm.peoples[i].stance, 'truce');
});

test('whoever comes over the sea is told by his own name, and a pirate is a pirate', () => {
  const w = world('turris-41'), fleet = { kind: 'raiders', from: 'sea' }, pirates = { kind: 'pirates', from: 'sea' }, colony = { kind: 'raiders', from: 0 };
  assert.deepEqual([threatName(fleet), foeOf(w, fleet), mannerOf(w, fleet), sightingOf(w, fleet)], ['Enemy ships off the coast', 'men of Sextus Pompeius', 'pirates', 'ships of the men of Sextus Pompeius']);
  assert.deepEqual([threatName(pirates), foeOf(w, pirates), sightingOf(w, pirates)], ['Pirate ships off the coast', 'pirates', 'pirate ships']);
  const aleria = world('aleria-81'); aleria.settlement.realm.peoples[numberOf(aleria, 'settlers of Mariana')].stance = 'hostile';
  assert.deepEqual([foeOf(aleria, colony), mannerOf(aleria, colony)], ['settlers of Mariana', 'soldiers']);
});

test('what you answer at home moves the people whom it is about', () => {
  // The matters of each town that touch a people, that people, and the scenes in which they do.
  const about = {
    'cosa-218': [['cosa-spring', 'Etruscans of the Albegna', 0, 1]], 'fregellae-209': [['freg-samnites', 'Samnites', 1]], 'alba-fucens-303': [['alba-aequi', 'Aequi', 0], ['alba-snakes', 'Marsi', 0]],
    'placentia-218': [['plac-gaul', 'Boii', 0]], 'tarraco-218': [['kese-interpreter', 'Cessetani', 0, 1]], 'aquileia-181': [['aqui-gold', 'Carni', 1], ['aqui-amber', 'Carni', 0], ['aqui-gauls', 'Carni', 0]],
    'narbo-118': [['narb-wine', 'Volcae Tectosages', 0]], 'carthage-122': [['karth-ash', 'Libyphoenices', 0]], 'lugdunum-43': [['lugd-crows', 'Segusiavi', 0], ['lugd-vienna', 'Allobroges', 0]],
    'palma-123': [['palm-bread', 'Baliares', 0], ['palm-hides', 'Baliares of the hills', 0], ['palm-caves', 'Baliares of the hills', 0]],
  };
  for (const [scenario, matters] of Object.entries(about)) {
    const w = startCampaign(scenario, { seed: 11 }), { peoples } = w.settlement.realm, names = peoplesOf(w.options).map(p => p.name), man = w.people.find(p => p.where === 'town').id;
    for (const [kind, name, ...scenes] of matters) for (const stage of scenes) {
      const c = { id: 0, data: { stage, man, was: null, good: 0 } }, moved = new Set();
      for (const option of TOWN_MATTERS[kind].options(w, c)) {
        for (const p of peoples) p.temper = 50;
        option.effect?.(w, c, { report() {}, refresh() {} });
        for (const [i, p] of peoples.entries()) if (p.temper !== 50) moved.add(names[i]);
      }
      assert.deepEqual([...moved], [name], `${kind}, scene ${stage}`);
    }
  }
});

test('the card of an answer names the people whose temper it moves', () => {
  const w = world('aleria-81');
  assert.equal(signOf(w, `b:${numberOf(w, 'Syrbi')}`).name, 'Syrbi');
  assert.equal(signOf(w, `b:${numberOf(w, 'settlers of Mariana')}`).name, 'Settlers of Mariana');
});

test('the men who speak for a neighbour bear the names of their own people, as of the year', () => {
  const men = (id, i, more) => { const { leader, rival } = startCampaign(id, more).constitution.leaders[i]; assert.notEqual(leader, rival, id); return [leader, rival]; };
  const bear = (list, names, who) => { for (const n of list) assert.ok(names.includes(n.split(' ')[0]), `${who}: ${n}`); };
  const OSCAN = singleNames('oscan', ''), MESSAPIAN = singleNames('messapic', '');
  for (const i of [1, 2]) bear(men('brundisium-244', i), MESSAPIAN, 'Uria and Lupiae');
  for (const n of men('luna-177', 3)) assert.match(n, /^(?:Moco|Plaucus) (?:Meticanio|Pelianio)$/, `Genua: ${n}`);
  // Cumae spoke Oscan until 180, and Carsioli was a town of the Aequi until the colony of 298.
  bear(men('puteoli-194', 0), OSCAN, 'Cumae in 194'); bear(men('alba-fucens-303', 0), OSCAN, 'Carsioli in 303');
  for (const n of [...men('puteoli-194', 0, { era: 1 }), ...men('alba-fucens-303', 0, { era: 1 })]) assert.match(n, /us [A-Z]/, `${n} is a Latin name`);
  const w = startCampaign('brundisium-244'), local = w.people.filter(p => p.citizenship === 'local');
  assert.ok(local.length); bear(local.map(p => p.name), [...MESSAPIAN, ...singleNames('messapic', '', 'f')], 'Brundisium');
});
