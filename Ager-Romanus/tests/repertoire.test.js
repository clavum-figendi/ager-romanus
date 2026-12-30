// The players' repertoire (src/repertoire.js): real plays, none before its year, each with lines of its own; and what choosing one does.
import test from 'node:test';
import assert from 'node:assert/strict';
import { REPERTOIRE, TURNS, playOf, playable, turnOf } from '../src/repertoire.js';
import { GAMES_ORDER, aimedAt, gamesIssue, gamesSyntax, lastPlay, playsFor } from '../src/games.js';
import { command, stateHash } from '../src/sim.js';
import { startCampaign } from '../tools/start-campaign.mjs';
import { startCampaign as freeTown } from './helpers/free-town.mjs';

const order = (play, show = playOf(play)?.kind ?? 'comedy') => ({ type: GAMES_ORDER, show, purse: 0, grant: false, bread: false, play });

test('every play has three moments, a line in its own tongue with a place in an ancient author, and words for the stage', () => {
  assert.equal(new Set(REPERTOIRE.map(p => p.id)).size, REPERTOIRE.length);
  for (const p of REPERTOIRE) {
    assert.ok(['comedy', 'tragedy'].includes(p.kind) && p.cast.length === 3 && p.cast.every(Boolean), p.id);
    assert.ok(p.moments.length === 3 && p.moments.some(m => m[4]), `${p.id} is quoted`);
    for (const [text, acts, shot, mood, say] of p.moments) {
      assert.ok(text && acts.length === 3 && ['stage', 'players', 'crowd', 'face', 'rival'].includes(shot) && mood.length === 3, p.id);
      if (say) { assert.equal(say.length, 3); assert.match(say[0], p.greek ? /^[\u0370-\u03ff\u1f00-\u1fff\s’.,;·—-]+$/u : /^[A-Za-z“”’.,;:?!…— ]+$/); assert.ok(say[0].split(' ').length <= 26, 'a line or two, no more'); assert.ok(say[2].length > 8); }
    }
    for (const [turn, odds] of Object.entries(p.turns)) assert.ok(TURNS[turn] && odds > 0, turn);
  }
});
test('nothing is played before it was written, and Greek cities are given Greek plays', () => {
  assert.deepEqual(playable('comedy', 241), []); assert.deepEqual(playable('comedy', 240).map(p => p.id), ['gladiolus']);
  for (const [year, id, on] of [[200, 'stichus', true], [201, 'stichus', false], [166, 'andria', true], [167, 'andria', false], [138, 'atreus', true], [139, 'atreus', false]]) assert.equal(playable(playOf(id).kind, year).some(p => p.id === id), on, `${id} in ${year}`);
  const agyrium = startCampaign('sicily-agyrium'), narbo = startCampaign('narbo-118');
  assert.ok(playsFor(agyrium, 'comedy').every(p => p.greek) && playsFor(agyrium, 'tragedy').length > 1);
  assert.ok(playsFor(narbo, 'comedy').every(p => !p.greek && p.since >= 118));
});
test('an order may name its play; it must be one that the players have, and of the kind asked for', () => {
  assert.ok(gamesSyntax(order('miles'))); assert.ok(!gamesSyntax(order('miles', 'tragedy'))); assert.ok(!gamesSyntax(order('miles', 'circus'))); assert.ok(!gamesSyntax({ ...order('miles'), play: 'hamlet' })); assert.ok(!gamesSyntax({ ...order('miles'), more: 1 }));
  const w = freeTown('corinth-44', { seed: 3 }); w.timber = 200;
  assert.equal(gamesIssue(w, order('disexapaton')), 'The players do not have that play.');
  const plain = structuredClone(w), named = structuredClone(w), { play, ...bare } = order('phormio');
  assert.ok(command(plain, bare).ok); assert.ok(command(named, order('phormio')).ok);
  assert.equal(lastPlay(plain), null); assert.doesNotMatch(plain.events[0].text + plain.events.at(-1).text, /The players gave/);
  const last = lastPlay(named); assert.equal(last.play.id, 'phormio'); assert.ok(TURNS[last.turn]);
  assert.ok(named.events.some(e => e.text.includes('The players gave Phormio, by Terence.')));
  const [people, council] = TURNS[last.turn][2]; assert.ok(Math.abs(named.factions[0].support - plain.factions[0].support - people) < 1e-9); assert.ok(Math.abs(named.factions[1].support - plain.factions[1].support - council) < 1e-9);
  const again = structuredClone(w); command(again, order('phormio')); assert.equal(stateHash(again), stateHash(named));
});
test('afternoons go in more than one way, and each trouble can befall somebody', () => {
  const seen = new Map(); for (const p of REPERTOIRE) for (let day = 0; day < 500; day++) { const t = turnOf(7, day, p.id); seen.set(t, (seen.get(t) ?? 0) + 1); }
  assert.deepEqual([...seen.keys()].sort(), Object.keys(TURNS).sort());
  assert.ok(Math.max(...seen.values()) < REPERTOIRE.length * 500 * .3, 'none of them is the rule');
  const w = startCampaign('cosa-218'); assert.ok(aimedAt(w, 5)); assert.equal(aimedAt(w, 5), aimedAt(w, 5));
});
