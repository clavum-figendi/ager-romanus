import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { startCampaign, scenarios } from './helpers/free-town.mjs';
import { startCampaign as startGoverned } from '../tools/start-campaign.mjs';
import { advance, command, stateHash, validateWorld, playReplay, exportReplay } from '../src/sim.js';
import { getBuildings } from '../src/content.js';
import { armiesOf, miles, named, ARMIES } from '../src/wars.js';
import { armiesNear, PEER_PETITIONS, stateOf } from '../src/peers.js';
import { callers, answerTo, limitOf, envoyOf, received, TRIES } from '../src/callers.js';
import { atTheWall, defenders, fightOf, pursuitOf, pursuers, CAMP_DAYS, GATE, RANSOM } from '../src/battle.js';
import { ARMS, GROUPS, command as bid, createFight, outcome, resolve, standing, step } from '../src/combat.js';
import { SIEGES } from '../src/sieges.js';
import { cityPlan, great, heightOf, PEOPLE } from '../src/cities.js';
import { EMPORIA } from '../src/realm.js';
import { placesToGo, ACTS, actIssue, arrived, away, ROME } from '../src/visit.js';
import { abroadPlan, blocks, freeAt, sightAt } from '../src/abroad.js';
import { gateScenes } from '../src/gate-scenes.js';
import { happenings } from '../src/happenings.js';
import { createActivity } from '../src/scene-activity.js';
import { terrainHeights } from '../src/scene-model.js';
import { travellers, placeName } from '../src/travellers.js';
import { gateButtons, neighboursPanel } from '../src/gate-ui.js';

const raid = (w, days = 1, more = {}) => { w.settlement.world.threats = [{ id: w.settlement.world.nextThreat++, kind: 'brigands', from: 0, strength: 45, arrives: w.day + days, prepared: 'muster', target: 'town', site: 0, sally: 0, ...more }]; return w.settlement.world.threats[0]; };
const wealthy = w => { w.treasury = 9000; const more = Math.max(0, 3000 - w.grain); w.grain += more; w.stats.grainLedger.initial += more; return w; };

test('the enemies of Rome stand where the day puts them, and are named as a sentence needs', () => {
  assert.deepEqual(armiesOf(216).map(a => a.label).sort(), ['Carthaginians in Spain', 'Hannibal’s army']);
  assert.ok(armiesOf(255).some(a => a.label === 'Carthaginian army'), 'the First Punic War has its armies');
  for (const { label, track } of ARMIES) track.slice(1).forEach(([year, day], i) => assert.ok(year < track[i][0] || year === track[i][0] && day > track[i][1], `${label}, ${year}: ${day}`));
  const where = (label, year, day) => { const a = armiesOf(year, day).find(a => a.label === label); return a && [a.lon, a.lat]; };
  // Hannibal is still in Spain in March 218, on the Po at Christmas. The allies rise at the end of 91, and Antony is gone from Mutina by May 43.
  assert.ok(where('Hannibal’s army', 218, 0)[0] < 0); assert.deepEqual(where('Hannibal’s army', 218, 292), [9.6, 45]);
  assert.equal(where('The Italian allies', 91, 0), undefined); assert.ok(where('The Italian allies', 91, 300));
  assert.deepEqual([0, 120, 220].map(d => where('Spartacus', 72, d)[1] > 44), [false, true, false]); assert.equal(where('Spartacus', 71, 60), undefined);
  assert.deepEqual(where('Army of Antony', 43, 0), [10.93, 44.65]); assert.ok(where('Army of Antony', 43, 80)[0] < 8);
  assert.equal(named('The Italian allies'), 'the Italian allies'); assert.equal(named('King Pyrrhus'), 'King Pyrrhus'); assert.equal(named('Gallic army'), 'the Gallic army');
  assert.ok(Math.abs(miles([12.483, 41.893], [14.255, 41.085]) - 116) < 8, 'Rome to Capua');
});
test('neighbours grow, go hungry and quarrel; the record holds and replays to the same state', () => {
  const seen = new Set(); let grew = 0, shrank = 0;
  for (const id of ['cosa-218', 'placentia-218', 'tarraco-218', 'harbor']) {
    const w = startCampaign(id), before = w.neighbors.map(n => n.population);
    for (let d = 0; d < 1080; d += 30) { advance(w, 30); for (let i = 0; i < 4; i++) seen.add(stateOf(w, i)); if (w.peers.quarrel) seen.add('quarrel'); if (w.peers.refugees) seen.add('refugees'); }
    assert.ok(validateWorld(w)); w.neighbors.forEach((n, i) => { if (n.population > before[i]) grew++; if (n.population < before[i]) shrank++; });
    assert.equal(stateHash(playReplay(exportReplay(w))), stateHash(w), id);
  }
  for (const s of ['hungry', 'quarrel', 'refugees']) assert.ok(seen.has(s), s); assert.ok(grew && shrank);
});
test('every petition of the neighbours can be answered in every way', () => {
  for (const [kind, p] of Object.entries(PEER_PETITIONS)) for (const choice of p.choices) {
    const w = wealthy(startCampaign('cosa-218')); w.peers.matter = { kind, i: 0, j: kind === 'peer-quarrel' ? 1 : null, foe: 'Hannibal’s army' };
    if (kind === 'peer-refugees') w.peers.refugees = { from: 0, heads: 30, until: 25, fed: false }; if (kind === 'peer-siege') Object.assign(w.peers.towns[0], { mood: 'siege', until: 90, foe: 'Hannibal’s army' });
    w.decisions.push({ id: 'petition-' + w.nextDecision++, kind, title: 'x', text: 'y', choices: p.choices.map(({ id, label, description }) => ({ id, label, description })), expires: 20 });
    const trust = w.neighbors[0].trust, r = command(w, { type: 'decide', id: w.decisions.at(-1).id, choice: choice.id }); assert.ok(r.ok, `${kind}/${choice.id}: ${r.message}`);
    assert.equal(w.peers.matter, null); if (choice.id === 'gift') assert.ok(w.neighbors[0].trust > trust);
  }
});
test('dealers come round, name a price, give way a little and walk off when offended', () => {
  const w = wealthy(startCampaign('puteoli-194')); let struck = 0, left = 0, foreign = 0, days = 0;
  for (let d = 0; d < 240; d++) {
    advance(w, 1); wealthy(w); const here = callers(w); days += here.length > 0; foreign += here.filter(c => c.from >= 4).length;
    const c = here.find(c => !c.done); if (!c || d % 3) continue;
    const offer = c.sells ? (d % 2 ? 100 : 45) : (d % 2 ? 104 : 158), answer = answerTo(w, c, offer), before = [w.treasury, w.grain];
    assert.equal(command(w, { type: 'caller.deal', caller: c.k, offer, closes: answer === 'no' }).ok, false, 'he answers for himself');
    const r = command(w, { type: 'caller.deal', caller: c.k, offer, closes: answer !== 'no' }); if (!r.ok) continue;
    if (answer === 'deal') { struck++; assert.ok(c.sells ? w.treasury < before[0] : w.treasury > before[0] && w.grain < before[1]); } else { left++; assert.deepEqual([w.treasury, w.grain], before); }
    const now = callers(w).find(x => x.k === c.k); assert.equal(now.tries, c.tries + 1); assert.ok(now.done || now.tries < TRIES); assert.ok(c.sells ? limitOf(w, now) <= limitOf(w, c) : limitOf(w, now) >= limitOf(w, c));
  }
  assert.ok(struck > 5 && left > 5 && foreign > 20 && days > 80, `${struck} ${left} ${foreign} ${days}`); assert.ok(validateWorld(w));
});
test('envoys are received once, and remember how', () => {
  const w = wealthy(startCampaign('cosa-218')); w.peers.matter = { kind: 'peer-hunger', i: 2, j: null, foe: null }; w.decisions.push({ id: 'petition-' + w.nextDecision++, kind: 'peer-hunger', title: 'Hunger', text: 'y', choices: PEER_PETITIONS['peer-hunger'].choices.map(({ id, label, description }) => ({ id, label, description })), expires: 20 });
  const d = w.decisions.at(-1), trust = w.neighbors[2].trust; assert.equal(envoyOf(w, d), 2); assert.match(gateButtons(w, { petition: d.id }), /Receive the envoys/);
  assert.ok(command(w, { type: 'envoy.receive', id: d.id, manner: 0 }).ok); assert.equal(w.neighbors[2].trust, trust + 6); assert.ok(received(w, d)); assert.equal(command(w, { type: 'envoy.receive', id: d.id, manner: 2 }).ok, false);
});
test('only recorded sieges befall a neighbour, on their day, with their source, and end as they ended', () => {
  for (const s of SIEGES) { assert.ok(s.source && s.text && s.day >= 0 && s.day < 360 && ['held', 'taken'].includes(s.ends) && ['siege', 'raid'].includes(s.kind), s.town); assert.equal(s.ends === 'taken', s.lost > 0, s.town); }
  const w = wealthy(startCampaign('placentia-218')), mutina = w.neighbors.findIndex(n => n.name === 'Mutina'), clastidium = w.neighbors.findIndex(n => n.name === 'Clastidium');
  advance(w, 129); assert.equal(stateOf(w, mutina) === 'siege', false); advance(w, 1); assert.equal(stateOf(w, mutina), 'siege'); assert.ok(w.events.concat(w.decisions).some(e => /Livy 21\.25/.test(e.text)));
  advance(w, 60); assert.notEqual(stateOf(w, mutina), 'siege'); assert.ok(w.events.some(e => e.title === 'Mutina has held out')); advance(w, 136); assert.equal(stateOf(w, clastidium), 'taken'); assert.ok(validateWorld(w));
  const calm = startCampaign('colony'); for (let d = 0; d < 1440; d += 30) { advance(calm, 30); for (let i = 0; i < 4; i++) assert.ok(!['siege', 'taken'].includes(stateOf(calm, i)), 'nobody besieged the towns round Ostia then'); }
});
test('a raid is fought man by man on the town’s ground, the same way every time, and nobody stands in a wall or a house', () => {
  for (const id of ['cosa-218', 'puteoli-194', 'generated-colony', 'carthage-122']) {
    const w = wealthy(startCampaign(id)); w.settlement.realm.garrison = 20; const t = raid(w, 1, { kind: 'foragers', strength: 60 }), a = fightOf(w, t), b = fightOf(w, t), who = defenders(w, t);
    assert.equal(standing(a, 'foe'), 60); assert.equal(standing(a, 'town'), who.garrison + who.militia + who.ally + who.sally);
    while (!a.over) { step(a); if (a.tick % 40 === 0) for (const m of a.men) if (!['gone', 'dead', 'hurt'].includes(m.state)) { const c = Math.floor(m.y / 50) * a.ground.W + Math.floor(m.x / 50); assert.notEqual(a.ground.kind[c], 1, `${id} ${a.tick}`); if (m.state !== 'ladder') assert.equal(a.ground.kind[c] === 2, m.up, `${id} ${a.tick} on the wall`); } }
    const r = resolve(b); assert.deepEqual(outcome(a), r, id); assert.ok(r.ticks < 3600, `${id} ends`); assert.ok(r.foeDead + r.foeLeft === 60 && r.dead <= standing(fightOf(w, t), 'town'));
  }
});
test('orders are obeyed and change the day', () => {
  const w = wealthy(startCampaign('generated-colony')); w.settlement.realm.garrison = 30; const t = raid(w, 1, { kind: 'raiders', strength: 50 }), f = fightOf(w, t); assert.equal(bid(f, 'nobody', 'charge'), false); assert.equal(bid(f, 'garrison', 'dance'), false); for (const g of GROUPS) assert.ok(bid(f, g, 'forum'));
  for (let i = 0; i < 120; i++) step(f); assert.ok(f.men.filter(m => m.side === 'town' && !['dead', 'hurt'].includes(m.state) && m.up).length < 5, 'all but those already at blows have come down');
  const ends = new Set([[], [[0, 'garrison', 'charge'], [0, 'militia', 'charge']], [[0, 'garrison', 'forum'], [0, 'militia', 'forum']]].map(o => JSON.stringify(resolve(fightOf(w, t), o)))); assert.equal(ends.size, 3);
});
test('the fight decides everything: the dead, the plunder, the fires and the broken gate; the played and the entered fight are one', () => {
  const w = wealthy(startCampaign('cosa-218')); assert.ok(command(w, { type: 'realm.garrison', size: 10 }).ok); advance(w, 10); const t = raid(w, 1, { kind: 'foragers', strength: 70 }); assert.equal(atTheWall(w), t);
  const orders = [[4, 'militia', 'charge'], [30, 'garrison', 'stand', 3600, 2600]], live = fightOf(w, t); let i = 0; while (!live.over) { while (i < orders.length && orders[i][0] <= live.tick) bid(live, ...orders[i++].slice(1)); step(live); live.events.length = 0; }
  const r = outcome(live), before = [w.cohorts[0].count, w.settlement.realm.garrison]; assert.equal(command(w, { type: 'battle.fight', threat: t.id, orders: [[9, 'militia', 'charge'], [3, 'garrison', 'wall']] }).ok, false, 'orders run forward in time');
  assert.ok(command(w, { type: 'battle.fight', threat: t.id, orders }).ok); assert.equal(w.settlement.world.threats.length, 0); assert.equal(w.battles.last.foe, r.foeDead); assert.equal(w.battles.last.town, r.dead); assert.ok(w.cohorts[0].count + w.settlement.realm.garrison < before[0] + before[1] || r.dead + r.taken.captives === 0); assert.deepEqual(w.battles.gates.map(g => g.gate), r.gates);
  assert.ok(validateWorld(w)); assert.equal(atTheWall(w), null);
  const v = wealthy(startCampaign('cosa-218')); assert.ok(command(v, { type: 'visit.go', to: ROME }).ok); const far = raid(v); assert.match(command(v, { type: 'battle.fight', threat: far.id, orders: [] }).message, /away/); advance(v, 1); assert.equal(v.settlement.world.threats.length, 0, 'the captains fight without him'); assert.ok(v.battles.last);
});
test('a laden band camps in sight; it can be attacked, its captives bought back or lost, and gates mended', () => {
  const w = wealthy(startCampaign('narbo-118')); assert.ok(command(w, { type: 'realm.garrison', size: 60 }).ok); const b = w.battles, camp = { kind: 'brigands', from: 0, men: 12, coins: 40, grain: 20, cattle: 2, captives: 5, day: 0, until: CAMP_DAYS, x: 3400, y: 1600 };
  b.camp = { ...camp }; b.captives = { heads: 5, kind: 'brigands', until: 60 }; b.gates = [{ gate: 0, day: 0 }]; assert.ok(validateWorld(w)); assert.ok(command(w, { type: 'battle.mend', gate: 0 }).ok); assert.equal(b.gates.length, 0); assert.equal(command(w, { type: 'battle.mend', gate: 0 }).ok, false);
  const people = w.cohorts[0].count, men = Math.min(80, pursuers(w)); assert.ok(resolve(pursuitOf(w, men)).won); assert.ok(command(w, { type: 'battle.pursue', men, orders: [] }).ok); assert.equal(b.camp, null); assert.equal(b.captives, null); assert.ok(w.cohorts[0].count >= people - 10); assert.ok(validateWorld(w));
  const v = wealthy(startCampaign('narbo-118')); v.battles.captives = { heads: 5, kind: 'pirates', until: 60 }; const coins = v.treasury, folk = v.cohorts[0].count; assert.ok(command(v, { type: 'battle.ransom' }).ok); assert.equal(v.treasury, coins - 5 * RANSOM); assert.equal(v.cohorts[0].count, folk + 5);
  v.battles.captives = { heads: 5, kind: 'pirates', until: v.day + 3 }; v.battles.camp = { ...camp, until: v.day + 2 }; advance(v, 4); assert.equal(v.battles.captives, null); assert.equal(v.battles.camp, null); assert.ok(v.events.some(e => e.title === 'Sold over the sea')); assert.ok(ARMS.soldier.skill > ARMS.militia.skill && GATE.timber > 0 && createFight);
});
test('he travels, does his business on the spot, each thing once, and comes home', () => {
  const kinds = new Set();
  for (const id of ['colony', 'puteoli-194', 'carthage-122']) for (const { to, kind, way } of placesToGo(startCampaign(id)).filter(p => p.way)) {
    if (kinds.has(kind + (kind === 'port' ? to % 3 : ''))) continue; kinds.add(kind + (kind === 'port' ? to % 3 : ''));
    const w = wealthy(startCampaign(id)); assert.ok(command(w, { type: 'visit.go', to }).ok); assert.ok(away(w)); assert.ok(travellers(w).some(t => t.id === 'visit' && placeName(w, t.to)));
    advance(w, way.days); assert.equal(arrived(w)?.to, to); w.treasury = 9000; for (const n of w.neighbors) n.trust = 80; let done = 0;
    for (const act of Object.keys(ACTS)) { if (actIssue(w, act)) continue; assert.ok(command(w, { type: 'visit.act', act }).ok, act); assert.equal(command(w, { type: 'visit.act', act }).ok, false); done++; }
    assert.ok(done >= 3, `${kind}: ${done}`); assert.ok(command(w, { type: 'visit.home' }).ok); assert.ok(validateWorld(w)); advance(w, way.days + 1); assert.equal(away(w), false); assert.ok(validateWorld(w));
  }
  assert.ok(kinds.size >= 4);
});
test('every place can be walked: the start is free, and every sight can be reached and has its business', () => {
  for (const [id, bce] of [['colony', 240], ['corinth-44', 44], ['alba-fucens-303', 303], ['narbo-118', 118]]) {
    const w = startCampaign(id); assert.equal(w.startYearBCE, bce);
    for (const { to, kind } of placesToGo(w)) {
      const plan = abroadPlan(w, to), walls = blocks(plan), free = (x, z) => freeAt(plan, walls, x, z), at = (x, z) => Math.round(x) + ',' + Math.round(z); assert.ok(free(...plan.start), `${plan.name} start`);
      const queue = [plan.start.map(Math.round)], met = new Set([at(...queue[0])]), sights = new Set();
      for (const [x, z] of queue) { const s = sightAt(plan, x, z); if (s) sights.add(s.latin); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!met.has(at(x + a, z + b)) && free(x + a, z + b)) { met.add(at(x + a, z + b)); queue.push([x + a, z + b]); } }
      for (const s of plan.sights) assert.ok(sights.has(s.latin), `${plan.name} in ${bce}: ${s.name}`); for (const a of Object.values(ACTS)) if (a.in === kind) assert.ok(plan.sights.some(s => [s.id].flat().includes(a.at)), `${plan.name}: ${a.name}`);
      const texts = plan.sights.map(s => s.text).join(); assert.doesNotMatch(texts, /undefined|NaN/); if (to === ROME) assert.equal(plan.sights.some(s => s.latin === 'Basilica Sempronia'), bce <= 169);
    }
  }
});
test('the great cities have plans of their own, full of people, standing on their hills', () => {
  for (const { name } of EMPORIA) for (const year of [240, 118]) { const p = cityPlan(name, 'port', year); if (name === 'Carthage' && year === 118) { assert.equal(p, null); continue; } assert.ok(p && great(name), name); if (name !== 'Head of the Adriatic') { assert.ok(p.pieces.filter(x => ['house', 'tenement'].includes(x.kind)).length > (name === 'Delos' ? 50 : 200), `${name} is a city`); assert.ok(PEOPLE[name][0] > 20000); } assert.equal(heightOf(p.land, ...p.start), 0); for (const s of p.sights) assert.ok(heightOf(p.land, s.x, s.z) < .6, `${name}: ${s.name}`); for (const x of p.pieces) assert.ok([x.x, x.z, x.turn, x.y ?? 0].every(Number.isFinite), `${name} ${x.kind}`); }
  const kinds = new Set(EMPORIA.map(({ name }) => JSON.stringify(cityPlan(name, 'port', 240).pieces.filter(p => !['house', 'tenement', 'ship', 'wares'].includes(p.kind)).map(p => p.kind)))); assert.equal(kinds.size, EMPORIA.length, 'no two alike');
  assert.equal(cityPlan('Rhodes', 'port', 240).pieces.find(p => p.kind === 'colossus').style.stands, true); assert.equal(cityPlan('Rhodes', 'port', 200).pieces.find(p => p.kind === 'colossus').style.stands, false); assert.equal(cityPlan('Athens', 'port', 80).pieces.some(p => p.kind === 'shipsheds'), false);
});
test('a neighbouring city is told as it was in the year of the visit', () => {
  const told = (name, year) => cityPlan(name, 'town', year).sights.map(s => s.text).join(' ');
  for (const [name, year, said, unsaid] of [
    ['Neapolis', 273, /Pyrrhus.*treaty of 326/, /Hannibal|golden bowls/], ['Neapolis', 216, /Pyrrhus.*golden bowls/, /Hannibal/], ['Neapolis', 194, /Hannibal.*golden bowls/, /Pyrrhus/],
    ['Syracuse', 73, /doors are of gold and ivory/, /stripped/], ['Syracuse', 72, /stripped/, /doors are of gold/], ['Massalia', 118, /and engines for siege/, /stand empty/], ['Massalia', 45, /stand empty/, /and engines for siege/],
  ]) { assert.match(told(name, year), said, `${name} ${year}`); assert.doesNotMatch(told(name, year), unsaid, `${name} ${year}`); }
});
test('the world shows at the gate: dealers, a camp, a column, watchers and smoke', () => {
  const shape = new THREE.BoxGeometry(), skin = new THREE.MeshBasicMaterial(), any = value => new Proxy({}, { get: () => value }), art = { house: true, materials: { edifice: skin }, thing: () => shape }, seen = new Set();
  const look = (w, scene) => { const defs = getBuildings(w), before = stateHash(w), h = happenings(w, defs).find(h => h.scene === scene); assert.ok(h, scene); assert.ok(h.title && !/undefined/.test(h.title + h.text), h.text); const a = createActivity(w, defs, terrainHeights(w.map, w.geography), any(shape), any(skin), 'high', null, false, art, null); if (scene !== 'horizon') assert.ok(a.actors.some(x => x.happening?.scene === scene), scene); for (const x of a.actors) assert.ok(Number.isFinite(x.x + x.z)); a.dispose(); assert.equal(stateHash(w), before); seen.add(scene); };
  const w = startCampaign('puteoli-194'); w.events = []; w.decisions = [];
  for (let d = 5; d < 900 && !(seen.has('pedlars') && seen.has('captain') && seen.has('drover')); d++) { w.day = d; w.peers.towns[0].hunger = d % 2; for (const [scene, place] of [['pedlars', 'market'], ['captain', 'quay'], ['drover', 'gate']]) if (!seen.has(scene) && callers(w).some(c => c.place === place)) look(w, scene); }
  w.day = 40; w.peers.refugees = { from: 1, heads: 44, until: 90, fed: true }; look(w, 'refuge'); w.day = 42; Object.assign(w.peers.towns[2], { mood: 'siege', until: 90, foe: 'Hannibal’s army' }); look(w, 'horizon'); w.day = 43; raid(w, 20); look(w, 'watchers');
  const c = startCampaign('placentia-218'); c.day = 271; c.events = []; look(c, 'column'); const p = startCampaign('placentia-218'); assert.equal(armiesNear(p, 1).length, 0); p.day = 270; assert.equal(armiesNear(p, 1)[0].label, 'Hannibal’s army'); assert.equal(seen.size, 7);
});
test('each town round about has one card, with its state, its mood, what is reported of it and what may be done', () => {
  for (const id of ['cosa-218', 'colony']) {
    const w = startCampaign(id), html = neighboursPanel(w), cards = html.match(/<article[\s\S]*?<\/article>/g);
    assert.equal(cards.length, w.neighbors.length);
    cards.forEach((card, i) => { assert.ok(card.includes(`<b>${w.neighbors[i].name}</b>`)); assert.equal(card.split('data-diplomacy').length - 1, 3); assert.match(card, /% sure/); assert.equal(/class="peer-gauges"/.test(card), w.neighbors[i].name !== 'Roma'); });
  }
  // Under a constitution what is not yours to give is said once, beneath the cards, with whom to ask.
  const w = startGoverned('cosa-218', { era: 1 }), html = neighboursPanel(w); assert.doesNotMatch(html, /data-diplomacy="road"/); assert.equal(html.split('class="pl-others"').length - 1, 1); assert.match(html, /ask-instead/);
});
