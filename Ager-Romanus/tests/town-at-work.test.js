// What a governed town says and when it hears of things: people's own words instead of scores, news when a traveller could
// have brought it, one yearly office at a time, two whole days at a harvest, an officer who may not leave his post, and
// bandits who come in the dark and carry no ladders.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../tools/start-campaign.mjs';
import { advance, command, loadWorld, saveWorld, stateHash, validateCommand } from '../src/sim.js';
import { asked, plain, sources, told } from '../src/polity/voice.js';
import { CHRONICLE, chronicleTiming } from '../src/living.js';
import { harvestDay } from '../src/polity/fields.js';
import { holdersOf, you, yourOffices, placeIn } from '../src/polity/state.js';
import { byNight, defenders, fightOf } from '../src/battle.js';
import { MATTERS } from '../src/polity/matters.js';

const SCORE = /[+−]\d+\b(?!\s*(?:coins|grain))|\b(?:trust|influence|support|repute) [+−]?\d/i;

test('scores are said in words, amounts stay amounts, and citations go to the margin', () => {
  assert.equal(plain('Trust +15, influence +3; the men leave the fields.'), 'They will trust you more, and it will be liked at Rome; the men leave the fields.');
  assert.equal(plain('Levy a toll · +20 coins'), 'Levy a toll · +20 coins');
  assert.deepEqual(sources('The senate thanked them (Livy 27.10).'), ['The senate thanked them.', 'Livy 27.10']);
});

test('what is asked and reported again is put in other words, and no two campaigns begin with the same', async () => {
  const N = 'Arpinum', PLAIN = 'debt harvest murrain levy portent festival grain-dealers peer-refugees grain-fleet schoolmaster wreck wolves tempest flood earthquake rival-feast rival-suit players'.split(' ');
  const ABOUT = { 'peer-hunger': [`Hunger at ${N}`, `Three men of ${N} have come on foot. The harvest failed them, the old are dying first, and they have brought their silver cups to pawn.`], 'neighbour-festival': [`A festival at ${N}`, `${N} invites your magistrates to its festival.`], 'games-abroad': [`Games at ${N}`, `${N} holds games for its founder’s day and invites the colony’s young men to run and wrestle.`], marriage: [`A match with ${N}`, `A leading family of ${N} proposes a marriage with one of the colony’s houses and looks to the town for a gift worthy of it.`], 'boundary-stones': ['Boundary stones moved', `Farmers from ${N} have moved the boundary stones of the colony’s fields.`], 'foreign-ship': ['A foreign ship in port', 'A merchant from overseas offers 60 salt at a good price.'], 'caravan-arrives': [`A caravan from ${N}`, `Traders from ${N} arrive at the market with 50 oil.`], 'neighbour-help': [`${N} asks for help`, `Raiders threaten ${N}; its magistrates ask for men.`], washout: [`The road to ${N} is cut`, `Winter rain has washed out a stretch of the road to ${N}. Carts are turning back.`] };
  const { translator } = await import('../src/translator.js'), t = translator('fr', (await import('../src/locales/fr.js')).default), firsts = {};
  for (const [id, seeds] of [['cosa-218', 9], ['sicily-agyrium', 2]]) for (let seed = 1; seed <= seeds; seed++) for (const [kind, said] of [...PLAIN.map(k => [k, ['A petition', 'The town is asked.']]), ...Object.entries(ABOUT)]) {
    const w = startCampaign(id, { seed }), list = Array.from({ length: 6 }, () => asked(w, kind, ...said, [])[1]), n = new Set(list).size;
    assert.ok(n > 1 && new Set(list.slice(0, n)).size === n, `${kind} comes back in the same words`); (firsts[kind] ??= new Set()).add(list[0]);
    for (const text of new Set(list)) { assert.doesNotMatch(text, /undefined|NaN/); if (said[1].includes(N)) assert.ok(text.includes(N), text); if (/ (salt|oil)\b/.test(said[1])) assert.match(text, /salt|oil/); if (text !== 'The town is asked.') assert.notEqual(t(text), text, text); }
  }
  for (const [kind, set] of Object.entries(firsts)) assert.ok(set.size > 1, `${kind} always begins alike`);
  const w = startCampaign('cosa-218', { seed: 5 });
  for (const [title, text, least] of [['Fire!', 'Flames.', 4], ['The fire spreads', 'Flames leap to 1 more building.', 3], ['The fire spreads', 'Flames leap to 3 more buildings.', 3], ['Fire out', 'The flames are out.', 3], ['A building burned down', 'Only charred beams remain.', 5], ['No burial ground', 'Families.', 4], ['Fever among households', 'Fever.', 3], ['Fever and funerals', '3 people have died this month. Cypress stands at the doors of the houses that lost them.', 3], ['Families from Arpinum pass the gate', '40 people with carts.', 3], ['A bad harvest at Arpinum', 'Rust.', 3]]) {
    const seen = new Set(); for (let i = 0; i < 80; i++) { w.nextEvent++; const said = told(w, title, text); assert.equal(said[0], title === 'Fever among households' ? 'Fever in some houses' : title); assert.doesNotMatch(said[1], /undefined|NaN/); seen.add(said[1]); } assert.equal(seen.size, least, title);
  }
});

test('two years of reports and petitions in four towns speak of people, not of scores', () => {
  for (const [id, era] of [['cosa-218', 0], ['sicily-agyrium', 0], ['tarraco-218', 0], ['puteoli-194', 1]]) {
    const w = startCampaign(id, { seed: 404, era }), seen = new Set();
    for (let d = 0; d < 720; d++) {
      advance(w, 1);
      for (const x of w.events) if (!seen.has(x.id)) { seen.add(x.id); assert.doesNotMatch(`${x.title} ${x.text}`, SCORE, `${id}: ${x.title}: ${x.text}`); assert.doesNotMatch(`${x.title} ${x.text}`, /undefined|NaN|\bp\d+\b| {2}|authority|\bhas decided: .* have\b/, `${id}: ${x.title}: ${x.text}`); }
      for (const q of w.decisions) for (const c of q.choices) assert.doesNotMatch(`${c.label} ${c.description}`, SCORE, `${id}: ${q.title}: ${c.label}: ${c.description}`);
    }
  }
  const w = startCampaign('cosa-218', { seed: 1 });
  assert.equal(told(w, 'The council answers', 'x'), null, 'the desk says who decided');
  assert.equal(asked(w, 'debt', 'Debt petition', 'x', [{ id: 'relief', label: 'a', description: 'b' }])[2].length, 1);
});

test('no battle is heard of before it is fought, and a war is not told years ahead', () => {
  const w = startCampaign('cosa-218', { seed: 9 }), day = title => CHRONICLE.filter(e => e.title.includes(title)).map(e => { const t = chronicleTiming(w, e); return t.scheduledDay + t.jitter; })[0];
  // By the sun: the Trebia about the winter solstice of 218, Trasimene in late June 217, Cannae early in August 216.
  const trebia = day('Trebia'), cannae = day('Cannae');
  assert.ok(trebia >= 290 && trebia <= 305, `the Trebia is heard of on day ${trebia}`); assert.ok(cannae >= 720 + 152 && cannae <= 720 + 165, `Cannae is heard of on day ${cannae}`);
  let heard = null; for (let d = 0; d < 520 && heard === null; d++) { advance(w, 1); if (w.events.some(x => x.title === 'The army at Lake Trasimene is gone')) heard = w.day; }
  assert.ok(heard >= 360 + 108 && heard <= 360 + 122, `Trasimene is heard of on day ${heard}`);
});

test('nobody holds two yearly offices at once', () => {
  for (const [id, era, seed] of [['cosa-218', 0, 3], ['corinth-44', 0, 5], ['puteoli-194', 1, 7]]) {
    const w = startCampaign(id, { seed, era });
    for (let m = 0; m < 36; m++) { advance(w, 30); const held = new Map(); for (const office of Object.keys(w.constitution.offices)) if (office !== 'priest') for (const h of holdersOf(w, office)) held.set(h.holder, [...held.get(h.holder) ?? [], office]); for (const [who, list] of held) assert.ok(list.length === 1, `${id}, day ${w.day}: ${who} is ${list.join(' and ')}`); }
  }
});

test('a harvest takes two whole days and brings more in where you stand by', () => {
  const at = visit => { const w = startCampaign('cosa-218', { seed: 21 }); advance(w, harvestDay(w) - 4); w.agenda = []; const d = w.country[0], before = d.grain; if (visit) assert.ok(command(w, { type: 'polity.inspect', district: 0 }).ok); return [w, d, before]; };
  const [w, d] = at(true), mine = w.agenda.filter(a => a.act === 'polity.inspect');
  assert.deepEqual(mine.map(a => [a.day - w.day, a.parts]), [[0, 4], [1, 4]]);
  assert.equal(validateCommand(w, { type: 'civic.speech', topic: '', audience: '' }).ok, false);
  assert.equal(stateHash(loadWorld(saveWorld(w))), stateHash(w));
  const [other, e] = at(false); advance(w, 6); advance(other, 6);
  assert.ok(d.grain > e.grain, 'one threshing floor, and nobody quarrelled about the turns');
  assert.ok(w.events.some(x => x.title === `The floor is swept at ${placeIn(d.name)}`)); assert.ok(d.mood > e.mood);
});

test('an officer does not leave his post for Rome without orders', () => {
  const w = startCampaign('tarraco-218', { seed: 5 }); assert.ok(yourOffices(w).length); w.treasury = 5000;
  assert.match(validateCommand(w, { type: 'visit.go', to: 90 }).message, /orders/);
  const cosa = startCampaign('cosa-218', { seed: 5 }); cosa.treasury = 5000; assert.ok(validateCommand(cosa, { type: 'visit.go', to: 90 }).ok);
});

test('bandits and pirates come before first light and bring no ladders; hill men and foragers come by day', () => {
  const w = startCampaign('cosa-218', { seed: 8 }), t = (kind, id) => ({ id, kind, from: 0, target: 'town', site: 0, strength: 30, arrives: 1, prepared: 'none', sally: 0 });
  const nights = Array.from({ length: 30 }, (_, i) => byNight(w, t('brigands', i))); assert.ok(nights.includes(true) && nights.includes(false));
  assert.equal(byNight(w, t('raiders', 1)), false); const dark = nights.indexOf(true), light = nights.indexOf(false);
  assert.ok(defenders(w, t('brigands', dark)).militia < defenders(w, t('brigands', light)).militia, 'fewer come running in the dark');
  assert.equal(fightOf(w, t('brigands', dark)).foe.ladders, false);
});

test('a man taken on the road can be bought back, fetched or left', () => {
  const m = MATTERS.taken; assert.deepEqual(m.options.map(o => o.id), ['pay', 'wait', 'friend', 'none']); assert.match(m.source, /Livy 39\.29/);
});

test('you are the only one the campaign speaks to as you', () => {
  const w = startCampaign('placentia-218', { seed: 2 }); assert.match(w.events.at(-1).title, /^Placentia, 218 BCE$/); assert.match(w.events.at(-1).text, /You are .*, and hold no office\. On public money and on lawsuits the commissioner from Rome Gaius Lutatius decides, and on soldiers for Rome a Roman consul decides\./); assert.ok(you(w).startsWith('h'));
  // Money and lawsuits in two hands are told one after the other.
  assert.match(startCampaign('cosa-218', { seed: 2 }).events.at(-1).text, /You are a quaestor\. On public money the council decides, on lawsuits the chief magistrate .* decides, and on soldiers for Rome a Roman consul decides\./);
});
