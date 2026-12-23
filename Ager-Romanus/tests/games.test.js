// The magistrate's games: what the charter asks, what they cost, what a neglected year costs, and that a save and a
// replay of the orders give the same town.
import assert from 'node:assert/strict';
import test from 'node:test';
import { startCampaign } from '../tools/start-campaign.mjs';
import { advance, command, saveWorld, loadWorld, stateHash, validateCommand, playReplay, exportReplay, validateWorld } from '../src/sim.js';
import { GAMES_ORDER, PALM_ORDER, SHOWS, GRANT, LEAST, gamesDuty, pendingRace, palms, gamesQuote } from '../src/games.js';

const open = (w, extra = {}) => command(w, { type: GAMES_ORDER, show: 'circus', purse: 0, grant: true, bread: true, ...extra });
const purse = w => w.society.groups.find(g => g.id === w.society.actors.find(a => a.id === w.society.player).group).wealth;

test('the charter: his own money at least equals the most the town may add', () => {
  assert.ok(GRANT <= LEAST);
  for (const show of Object.values(SHOWS)) assert.ok(show.purses.every(p => p >= LEAST), show.name);
});

test('games are paid for once, a race is run once, and the finish is worth votes', () => {
  const w = startCampaign('colony'), coins = w.treasury, own = purse(w), timber = w.timber, grain = w.grain, people = w.factions[0].support;
  const q = gamesQuote(w, { show: 'circus', purse: 0, grant: true, bread: true });
  assert.equal(command(w, { type: PALM_ORDER, place: 1 }).ok, false, 'no palm without a race');
  assert.equal(open(w).ok, true);
  assert.deepEqual([w.treasury, purse(w), w.timber, w.grain], [coins - q.grant, own - q.own, timber - q.timber, grain - q.grain]);
  assert.equal(w.factions[0].support, Math.min(100, people + q.people));
  assert.ok(pendingRace(w));
  assert.equal(open(w).ok, false, 'not twice in a season');
  const before = w.factions[0].support;
  assert.equal(command(w, { type: PALM_ORDER, place: 1 }).ok, true);
  assert.equal(w.factions[0].support, Math.min(100, before + 4));
  assert.equal(palms(w), 1);
  assert.equal(command(w, { type: PALM_ORDER, place: 1 }).ok, false, 'the race is over');
});

test('malformed orders are refused', () => {
  const w = startCampaign('colony');
  for (const c of [{ show: 'toString', purse: 0, grant: true, bread: true }, { show: 'circus', purse: 3, grant: true, bread: true }, { show: 'circus', purse: 0, grant: 1, bread: true }, { show: 'circus', purse: 0, grant: true }])
    assert.equal(validateCommand(w, { type: GAMES_ORDER, ...c }).ok, false);
  for (const place of [-1, 5, 1.5, '1']) assert.equal(command(w, { type: PALM_ORDER, place }).ok, false);
});

test('a term without games costs votes and a fine; a term with them does not', () => {
  const idle = startCampaign('colony'), given = startCampaign('colony');
  const { due } = gamesDuty(idle);
  assert.equal(due, 345);
  open(given); command(given, { type: PALM_ORDER, place: 3 });
  assert.equal(gamesDuty(given).given, true);
  for (const w of [idle, given]) advance(w, due);
  assert.ok(idle.events.some(e => e.title === 'A year without games'));
  assert.ok(!given.events.some(e => e.title === 'A year without games'));
});

test('save, continue and replay agree', () => {
  const w = startCampaign('cosa-218');
  advance(w, 20); open(w); command(w, { type: PALM_ORDER, place: 2 }); advance(w, 60);
  const back = loadWorld(saveWorld(w));
  assert.equal(stateHash(back), stateHash(w));
  assert.equal(stateHash(playReplay(exportReplay(w))), stateHash(w));
  for (const x of [w, back]) advance(x, 300);
  validateWorld(back);
  assert.equal(stateHash(back), stateHash(w));
});

test('no play in Latin before 240 BCE', () => {
  const early = startCampaign('paestum-273'), late = startCampaign('colony'), play = { type: GAMES_ORDER, show: 'comedy', purse: 0, grant: false, bread: false };
  assert.match(command(early, play).message, /240 BCE/);
  assert.equal(command(late, play).ok, true);
});
