// The tests of the whole: what a town, a route or a policy must change if the rules are what they say they are.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../tools/start-campaign.mjs';
import { advance, command, validateCommand, validateWorld } from '../src/sim.js';
import { affairs, recordOf, rights, you, yourOffices } from '../src/polity/state.js';
import { FACTS, transitionDue } from '../src/polity/government.js';
import { isYours, openCases, view } from '../src/polity/desk.js';
import { regionalPlan } from '../src/logistics.js';
import { placesToGo } from '../src/visit.js';

const YEAR = 360, idle = (w, days) => { for (let left = days; left > 0 && !w.fate.town && !w.fate.house; left -= 30) advance(w, Math.min(30, left)); return w; };
/** What the player may do in each affair, as one line that can be compared between towns. */
const powers = w => Object.fromEntries(Object.keys(affairs(w)).map(a => { const r = rights(w, you(w), a); return [a, `${r.decides ? 'decides' : ''}${r.carry ? ' carries out' : ''}${r.propose ? ' proposes' : ''}`.trim() || 'nothing']; }));

test('the first month at Cosa, Tarraco, Ostia and Agyrium asks for different decisions, by somebody with different powers', () => {
  const towns = ['cosa-218', 'tarraco-218', 'colony', 'sicily-agyrium'].map(id => { const w = startCampaign(id); advance(w, 30); return { id, w, asked: new Set(w.desk.cases.map(c => view(w, c)?.title ?? c.kind)), powers: JSON.stringify(powers(w)), offices: yourOffices(w).join() }; });
  assert.equal(new Set(towns.map(t => t.powers)).size, towns.length, 'no two of them hold the same powers');
  for (const a of towns) for (const b of towns) if (a.id < b.id) {
    const same = [...a.asked].filter(x => b.asked.has(x)).length, all = new Set([...a.asked, ...b.asked]).size;
    assert.ok(same * 2 <= all, `${a.id} and ${b.id} are asked much the same: ${[...a.asked].join('; ')} / ${[...b.asked].join('; ')}`);
  }
});

test('Palma ends as a chartered town when it is settled and has a friend at Rome, and as a forgotten station when nobody comes', () => {
  const settled = startCampaign('palma-123'), left = startCampaign('palma-123'), reach = (w, phase, days) => { for (let i = 0; i < days && w.constitution.phase !== phase; i += 30) advance(w, 30); return w.constitution.phase; };
  assert.equal(reach(settled, 'gap', 4 * YEAR), 'gap', 'the general sails home');
  // Settlers with land, a market and a common chest: what the sources ask for, and nothing else.
  const farms = settled.country.reduce((n, d) => n + d.households.settlers + d.households.voters, 0);
  settled.country[0].households.settlers += Math.max(0, 320 - farms); settled.treasury = Math.max(settled.treasury, 900);
  if (!FACTS['market-founded'](settled)) { const t = settled.map.tiles.find(x => x.owner === 'public' && !x.building && !x.road && x.terrain === 'grass'); t.building = { type: 'market', progress: 100, level: 1, condition: 100 }; }
  assert.equal(transitionDue(settled)?.to, 'association');
  advance(settled, 1); assert.equal(settled.constitution.phase, 'association'); assert.equal(transitionDue(settled), null, 'a charter needs more than settlers');
  const rome = settled.settlement.realm.rome, act = () => { settled.constitution.grants['roman-senate'] = settled.day; };
  settled.country[0].households.settlers += Math.max(0, 320 - FACTS['settler-households'](settled)); rome.friends.forEach(f => { f.favour = 0; }); act();
  assert.equal(transitionDue(settled), null, 'without a friend at Rome nothing is granted');
  rome.friends[0].favour = 80;
  assert.equal(transitionDue(settled)?.to, 'town'); advance(settled, 1); assert.equal(settled.constitution.phase, 'town'); validateWorld(settled);
  // Nobody comes: thirty years of old orders.
  assert.equal(reach(left, 'gap', 4 * YEAR), 'gap'); left.constitution.since -= 30 * YEAR; assert.equal(transitionDue(left)?.to, 'station'); advance(left, 1);
  assert.equal(left.constitution.phase, 'station'); assert.equal(recordOf(left).transitions.some(t => t.from === 'station'), false, 'and that is the end of it');
});

test('a closed harbour and a closed ford turn goods and travellers another way, or keep them at home', () => {
  const w = startCampaign('tarraco-218'), sea = w.routes.find(r => r.type === 'sea'), from = sea.from, days = p => p.edges.reduce((n, e) => n + (/^r(\d+)/.test(e) ? w.routes[+e.slice(1).split(':')[0]].travelDays / 2 : 5), 0);
  advance(w, 30 - w.day > 0 ? 30 - w.day : 0); const open = regionalPlan(w, from, 60); assert.ok(open?.edges.every(e => e.startsWith(`r${sea.id}:`)), 'the sea is the ordinary way');
  for (const r of w.routes) if (r.type === 'sea') r.closedUntil = w.day + 60;
  const round = regionalPlan(w, from, 60); assert.ok(!round || !round.edges.some(e => e.startsWith(`r${sea.id}:`)), 'nothing leaves by a shut harbour'); if (round) assert.ok(days(round) > days(open), 'the road takes longer');
  for (const r of w.routes) if (r.from === from) r.closedUntil = w.day + 60;
  assert.equal(regionalPlan(w, from, 60), null, 'with ford and harbour both shut nothing comes at all'); assert.equal(placesToGo(w).find(p => p.to === from)?.way ?? null, null, 'and nobody can ride there');
});

test('two ways of governing Cosa for four years leave different fields, another council and another town', () => {
  const settle = startCampaign('cosa-218', { seed: 412, era: 1 }), leave = startCampaign('cosa-218', { seed: 412, era: 1 });
  const works = ['yards', 'plots', 'store', 'water'];
  for (let i = 0; i < 4 * YEAR / 10; i++) {
    for (const c of openCases(settle).filter(c => isYours(settle, c))) { const best = view(settle, c).options.filter(o => !o.present || c.seen).sort((a, b) => (b.fair ?? 0) - (a.fair ?? 0) || a.id.localeCompare(b.id)); for (const o of best) { const order = { type: 'polity.case', case: c.id, way: 'decide', option: o.id, person: '' }; if (validateCommand(settle, order).ok && command(settle, order).ok) break; } }
    const order = { type: 'polity.propose', purpose: works[i % works.length], budget: 80, limit: 300, fund: 'public' }; if (validateCommand(settle, order).ok) command(settle, order);
    advance(settle, 10); advance(leave, 10);
  }
  const land = w => JSON.stringify(w.country.map(d => [d.households, d.fields.map(f => f.tenure)])), sitting = w => w.people.filter(p => p.roles.includes('council')).map(p => p.id).sort().join(), built = w => w.map.tiles.filter(t => t.building).map(t => `${t.id}${t.building.type}`).join();
  assert.notEqual(land(settle), land(leave), 'the land lies in other hands'); assert.notEqual(sitting(settle), sitting(leave), 'other men sit in the council'); assert.notEqual(built(settle), built(leave), 'other houses stand');
});
