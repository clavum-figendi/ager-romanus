// What people are called: borne by somebody, of their own people, place and time, and different from one campaign to the next.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../tools/start-campaign.mjs';
import { startCampaign as free } from './helpers/free-town.mjs';
import { scenarios } from '../tools/start-campaign.mjs';
import { noise } from '../src/scene-model.js';
import { NATIVE, SONS, allNames, familyName, farmName, hers, homeName, inPublic, latinName, singleNames, slaveName, strangerFrom, tongueName, tongueOf } from '../src/onomastics.js';

/** Dice of one’s own: the same key gives the same number, as in the game. */
const dice = seed => { let at = 0; const keys = new Map(); return (key, n) => { if (!keys.has(key)) keys.set(key, ++at); return Math.floor(noise(seed, keys.get(key) * 31) * n); }; };
const many = (n, make) => Array.from({ length: n }, (_, i) => make(dice(i + 1)));

test('there are hundreds of names, each one word, written as a name', () => {
  const names = allNames(); assert.ok(names.length > 740, String(names.length)); assert.equal(new Set(names).size, names.length);
  for (const n of names) assert.match(n, /^\p{Lu}[\p{Ll}\p{Lu}-]+$/u, n);
});
test('a freed man bears his master’s names before his own, and a woman her father’s family', () => {
  for (const name of many(80, d => latinName('puteoli', 194, d, { freed: true }))) { const [first, family, own] = name.split(' '); assert.ok(SONS.includes(first) && family && own, name); }
  for (const name of many(80, d => latinName('puteoli', 194, d, { sex: 'f' }))) assert.match(name, /^\p{L}+a( \p{L}+)?$/u, name);
  assert.equal(hers('Vibius'), 'Vibia'); assert.equal(hers('Tinca'), 'Tinca'); assert.equal(inPublic('Secunda', 'Granius', 'f'), 'Grania Secunda'); assert.equal(inPublic('Gaius', 'Granius', 'm'), 'Gaius Granius');
});
test('third names are rare before the Gracchi and common under Caesar, and the old slave names go out', () => {
  const thirds = year => many(400, d => latinName('cosa', year, d)).filter(n => n.split(' ').length === 3).length; assert.ok(thirds(218) < 80, String(thirds(218))); assert.ok(thirds(44) > 170, String(thirds(44)));
  const boys = year => many(300, d => slaveName(year, d)).filter(n => n.endsWith('por') && n !== 'Nicepor').length; assert.ok(boys(218) > 60); assert.equal(boys(44), 0);
});
test('the families of a place are met there oftener than elsewhere, and farms are called after them', () => {
  const share = (place, names) => many(400, d => familyName(place, d)).filter(n => names.includes(n)).length, puteoli = ['Fufidius', 'Pullius', 'Blossius', 'Granius', 'Vestorius'];
  assert.ok(share('puteoli', puteoli) > 40); assert.ok(share('aquileia', puteoli) < share('puteoli', puteoli) / 2);
  for (const farm of many(60, d => farmName('narbo', d))) assert.match(farm, /^Fundus \p{Lu}\p{L}*ianus$/u, farm);
});
test('every place has earlier inhabitants with names of their own tongue, and strangers come from somewhere', () => {
  for (const [place, tongue] of Object.entries(NATIVE)) for (const sex of ['m', 'f']) { const got = new Set(many(60, d => tongueName(tongue, place, d, sex))); assert.ok(got.size > (sex === 'm' ? 6 : 1), `${place} ${sex} ${got.size}`); assert.ok(singleNames(tongue, place, sex).length > 0, place); }
  assert.equal(tongueOf('Massalia'), 'greek'); assert.equal(tongueOf('Capua'), 'oscan'); assert.equal(tongueOf('Nowhere'), null); assert.ok(strangerFrom('Nowhere', 'punic', dice(3)));
  assert.ok(homeName('cosa', dice(5), 'm')); assert.ok(homeName('cosa', dice(5), 'f'));
});
test('two campaigns of one town share few people, nobody in a town has his neighbour’s name, and the names of a campaign stay what they are', () => {
  for (const id of scenarios) {
    const w = startCampaign(id, { seed: 240 }), names = w.people.map(p => p.name); assert.equal(new Set(names).size, names.length, id);
    const other = new Set(startCampaign(id, { seed: 241 }).people.map(p => p.name)), shared = names.filter(n => other.has(n)).length; assert.ok(shared < names.length / (id === 'sicily-agyrium' ? 2 : 3), `${id}: ${shared} of ${names.length}`);
    assert.deepEqual(startCampaign(id, { seed: 240 }).people.map(p => p.name), names, id);
  }
  // Towns without a constitution keep the names with which they were released.
  assert.equal(free('cosa-218').constitution, undefined);
});
