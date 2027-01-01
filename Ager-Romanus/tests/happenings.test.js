import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { startCampaign, scenarios } from './helpers/free-town.mjs';
import { advance, command, stateHash } from '../src/sim.js';
import { getBuildings } from '../src/content.js';
import { answerOf, happenings, meetAt, eventPlace, bustle, ruleOf, squareOf, courseOf } from '../src/happenings.js';
import { SCENES, THING_NAMES, thingShape } from '../src/scene-happenings.js';
import { FEAST_SCENES } from '../src/scene-feasts.js';
import { feastOn } from '../src/feasts.js';
import { createActivity } from '../src/scene-activity.js';
import { heightAt, terrainHeights } from '../src/scene-model.js';
import { insideCircuit } from '../src/town-circuit.js';
import { assembly } from '../src/contio-ui.js';
import { townSeen } from '../src/stage/town-seen.js';
import { CITY_MEDIA } from '../src/city-media.js';

const campaign = (id = 'harbor') => { const w = startCampaign(id); return [w, getBuildings(w)]; };
let serial = 1e6;
const report = (w, title, text = 'x', severity = 'significant') => w.events.unshift({ id: ++serial, day: w.day, category: 'politics', severity, title, text });
/** A town without news and without neighbours: what they bring to the gate has its own tests (the-wider-world.test.js, border-trade.test.js). */
const bare = w => { w.events = []; w.decisions = []; delete w.peers; return w; }, GATE = new Set(['hillfolk', 'pedlars', 'captain', 'drover', 'refuge', 'column', 'watchers', 'ladders', 'horizon']);
const shape = new THREE.BoxGeometry(), skin = new THREE.MeshBasicMaterial(), any = value => new Proxy({}, { get: () => value });
const drawn = (w, defs, quality = 'high', art = null, held = null) => createActivity(w, defs, terrainHeights(w.map, w.geography), any(shape), any(skin), quality, null, false, art, held);

test('every report of two years has a place, and looking for it leaves the campaign untouched', () => {
  const [w, defs] = campaign('cosa-218'); let seen = 0;
  for (let d = 0; d < 720; d += 10) {
    advance(w, 10); const before = stateHash(w);
    happenings(w, defs); for (const ev of w.events) { if (w.day - ev.day > 10) break; const tile = eventPlace(w, defs, ev); assert.ok(w.map.tiles[tile], ev.title); seen++; }
    assert.equal(stateHash(w), before);
    for (const d of [...w.decisions]) command(w, { type: 'decide', id: d.id, choice: d.choices[0].id });
  }
  assert.ok(seen > 40);
});
test('a scene lasts while its petition waits; a refusal ends it and consent changes it', () => {
  const [w, defs] = campaign(); bare(w); const scenes = () => happenings(w, defs).map(h => h.scene).filter(s => !FEAST_SCENES[s]);
  report(w, 'Players at the gate'); w.decisions.push({ id: 'p', kind: 'players', title: 'Players at the gate', text: '', choices: [], expires: w.day + 40 });
  assert.deepEqual(scenes(), ['players']); w.day += 20; assert.deepEqual(scenes(), ['players'], 'still waiting');
  w.decisions = []; report(w, 'The council answers', 'Players at the gate: Hire them for the town · 40 coins'); assert.deepEqual(scenes(), ['play']);
  w.events[0].text = 'Players at the gate: Send them on'; w.day++; assert.deepEqual(scenes(), []);
});
test('an army camps outside the walls, and the people meet before the hall of the forum, in every town', () => {
  for (const id of scenarios) {
    const [w, defs] = campaign(id); bare(w); const forum = squareOf(w, defs), course = courseOf(w, defs);
    if (forum) { const hall = w.map.tiles[forum.tile]; assert.ok(Math.abs(Math.hypot(forum.x - hall.x - .5, forum.z - hall.y - .5) - 1.5) < 1e-6, id); }
    if (course?.wide) { const t = w.map.tiles[Math.floor(course.z) * w.map.width + Math.floor(course.x)]; assert.ok(!insideCircuit(w.map, t) && !t.building, id); }
    report(w, 'An army will winter here'); report(w, 'The council answers', 'An army will winter here: A camp outside the walls, fed from the granary');
    const camp = happenings(w, defs).find(h => h.scene === 'camp'); assert.ok(camp, id); assert.ok(!insideCircuit(w.map, w.map.tiles[Math.floor(camp.z) * w.map.width + Math.floor(camp.x)]), id);
  }
});
test('every scene can be put up, with people on dry land, and fewer of them on a plain machine', () => {
  const titles = { crier: 'New consuls at Rome', camp: null, circus: null, play: null, assembly: null, poll: null, meeting: null }, named = new Set(Object.keys(titles)), pieces = new Set();
  const art = { house: true, materials: { edifice: skin }, thing: name => { pieces.add(name); return shape; } };
  const latin = campaign(), greek = campaign('sicily-agyrium'); bare(latin[0]);
  // Pay even for the rites omitted by a town on its customary budget.
  latin[0].settlement.realm.sacra = 'lavish';
  // The day of the year on which a feast is kept, in a town of its people.
  const dayOf = (town, scene) => { for (let d = 0; d < 380; d++) if (feastOn(town, d)?.scene === scene) return d; return -1; };
  for (const [i, scene] of Object.keys(SCENES).filter(s => !GATE.has(s)).entries()) {
    const abroad = !!FEAST_SCENES[scene] && dayOf(latin[0], scene) < 0, [w, defs] = abroad ? greek : latin;
    const rule = PROBES.find(t => ruleOf(t)?.[1] === scene); if (!rule && !named.has(scene) && !FEAST_SCENES[scene]) assert.fail('no report leads to ' + scene);
    bare(w); w.journal = w.journal.filter(e => !['games.open', 'civic.speech'].includes(e.command.type)); w.day = 5 + i;
    if (FEAST_SCENES[scene]) { w.day = dayOf(w, scene); assert.ok(w.day >= 0, scene + ' has a day'); }
    else if (scene === 'circus' || scene === 'play') w.journal.push({ day: w.day, seq: 1e6, command: { type: 'games.open', show: scene === 'circus' ? 'circus' : 'comedy', purse: 1, grant: true, bread: true } });
    else if (scene === 'assembly') w.journal.push({ day: w.day, seq: 1e6, command: { type: 'civic.speech', lines: '00000', voices: '00000', heard: '99999' } });
    else if (scene === 'meeting') meetAt({ id: 'case-1/0', where: 'forum', tile: null, title: 'A matter', people: ['man', 'woman', 'child'] });
    else if (scene === 'poll') w.day = w.society.offices[0].nextElection;
    else if (scene === 'camp') { report(w, 'An army will winter here'); report(w, 'The council answers', 'An army will winter here: A camp outside the walls'); }
    else report(w, rule ?? titles[scene]);
    const found = happenings(w, defs).find(h => h.scene === scene); assert.ok(found, scene);
    const full = drawn(w, defs, 'high', art), plain = drawn(w, defs, 'low', art), folk = a => a.actors.filter(x => x.happening?.scene === scene);
    for (const a of folk(full)) { assert.ok(Number.isFinite(a.matrix.elements[12] + a.matrix.elements[13] + a.matrix.elements[14]), scene); if (a.kind === 'bystander' || a.kind === 'porter') assert.notEqual(w.map.tiles[Math.floor(a.z) * w.map.width + Math.floor(a.x)].terrain, 'water', scene); }
    assert.ok(folk(full).length > 0, scene + ' has people'); assert.ok(folk(plain).length <= folk(full).length, scene); assert.equal(folk(drawn(w, defs, 'high', art, found.tile)).length, 0, scene + ' makes way for a stage'); meetAt(null);
    assert.match(full.describe(folk(full)[0])?.title ?? '', /./, scene); full.dispose(); plain.dispose();
  }
  const [w, defs] = latin;
  // Written ballots, and the baskets for them, come with the law of 139.
  w.startYearBCE = 120; w.day = w.society.offices[0].nextElection; drawn(w, defs, 'high', art).dispose();
  for (const name of THING_NAMES) if (!pieces.has(name)) assert.fail(name + ' is drawn nowhere');
});
const PROBES = ['Damp and rats in the stores', 'Dealers hold back grain', 'Brigands in the hills', 'The last sheaf', 'A country shrine needs a roof', 'Hail flattens the fields', 'Locusts on the wind', 'Wolves among the flocks', 'A wreck on the shore', 'Storm-bound ships', 'Players at the gate', 'An army will winter here', 'The earth shakes', 'The river is over its banks', 'Pestilence in the town', 'The tributum is due', 'Rome calls for the colony’s contingent', 'Convoy safely arrived', 'Settlers ask for a place', 'Households leave', 'A caravan from Sora', 'A Greek schoolmaster', 'Boundary stones moved', 'Envoys of the Aequi', 'Moneylenders call in their loans', 'Labourers down tools', 'The fullers ask for a collegium', 'Captives for sale', 'A prodigy', 'Harvest gathered', 'No burial ground', 'The road to Sora is cut', 'A son is born to the house', 'Families from Sora are at the gate'];
test('the picture of a report is of a scene that some report calls for, and no two are alike', () => {
  const pictures = Object.entries(CITY_MEDIA).filter(([key]) => key.startsWith('scene-event-')); assert.equal(pictures.length, 26); assert.equal(new Set(pictures.map(([, url]) => url)).size, 26);
  for (const [key] of pictures) assert.ok(PROBES.some(t => 'scene-event-' + ruleOf(t)?.[1] === key), key);
});
test('whoever stands on the landing stands on its boards', () => {
  let landings = 0;
  for (const id of ['puteoli-194', 'tarraco-218', 'brundisium-244']) {
    const [w, defs] = campaign(id); bare(w); report(w, 'Storm-bound ships'); const found = happenings(w, defs).find(h => h.scene === 'ships'), t = w.map.tiles[found.tile]; if (t.building?.type !== 'landing') continue; landings++;
    const heights = terrainHeights(w.map, w.geography), scene = drawn(w, defs), folk = scene.actors.filter(a => a.happening?.scene === 'ships' && (a.kind === 'bystander' || a.kind === 'porter')); assert.ok(folk.length > 3);
    scene.update(0); for (const a of folk) assert.ok(Math.abs(a.matrix.elements[13] - heightAt(a.matrix.elements[12], a.matrix.elements[14], w.map, heights) - .12) < .02, id); scene.dispose();
  }
  assert.ok(landings > 0);
});
test('every thing put up has a shape, and a plainer twin', () => {
  for (const name of THING_NAMES) { const g = thingShape(name, { hues: ['red', 'cream'] }, 2), n = g.attributes.position; assert.ok(n.array.every(Number.isFinite), name); assert.ok(g.userData.plain.attributes.position.count <= n.count, name); }
});
test('hunger, sickness and numbers show in the streets, and in the crowd before a speech', () => {
  const [w] = campaign(), usual = bustle(w), calm = assembly(w);
  w.population *= 3; assert.ok(bustle(w) > usual); w.population /= 3;
  for (const c of w.cohorts) c.food = 30; w.factions[0].support = 20; const sour = assembly(w);
  assert.ok(bustle(w) < usual && sour.turnout < calm.turnout && sour.mood[0] < -.5 && sour.mood[0] < calm.mood[0]);
  w.settlement.world.epidemic = { day: 0 }; assert.ok(bustle(w) < usual / 1.5);
});
test('the town stands behind the racecourse and never on it', () => {
  for (const id of ['cosa-218', 'lugdunum-43', 'harbor']) { const [w, defs] = campaign(id), town = townSeen(w, defs); if (!town) continue; assert.ok(town.pieces.filter(o => o.house !== undefined).length > 5, id); for (const o of town.pieces) assert.ok(Math.abs(o.x) >= 118 - 1e-6 || Math.abs(o.z) >= 84 - 1e-6, id); }
});

test('the street follows an answer in whatever words a governed town reports it', () => {
  const said = (title, text) => answerOf({ title, text });
  assert.deepEqual(said('You have answered', 'Players at the gate: Hire them for the town · 40 coins.'), { title: 'Players at the gate', by: 'You answered', choice: 'Hire them for the town · 40 coins.' });
  assert.deepEqual(said('The decurions have decided', 'Rome calls for men: Send the men · 200 grain.'), { title: 'Rome calls for men', by: 'The decurions have decided', choice: 'Send the men · 200 grain.' });
  assert.equal(said('As before: Families from Vulci at the gate', 'Shut the gate. You have settled this before, and nothing in it has changed.').title, 'Families from Vulci at the gate');
  assert.equal(said('Marcus Aelius has decided', 'Let the lowest bidder have it.'), null, 'a matter of the desk has no petition');
  assert.equal(said('A wreck on the shore', 'Six jars: all broken.'), null);
});
