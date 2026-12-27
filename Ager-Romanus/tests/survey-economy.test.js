import test from 'node:test';
import assert from 'node:assert/strict';
import { CHARTERS } from '../src/founding.js';
import { startCampaign } from '../src/new-campaign.js';
import { surveyEconomy } from '../src/survey-economy.js';
import { district, offers, quote } from '../src/market-day.js';
import { waterState } from '../src/river.js';
import { localDay, profile, riverSky } from '../src/local-weather.js';
import { latitudeOf, solarDirection } from '../src/scene-scale.js';
import { loadCivicCore, rustAdvance } from '../src/wasm-core.js';
import { advanceCivic, createWorld, exportReplay, loadWorld, playReplay, saveWorld, stateHash } from '../src/sim.js';

const scenario = 'generated-colony';
const sites = ['ridge', 'vale', 'headland', 'plain', 'classic'];
const trades = {
  italy: ['tools', 'wine', 'fish', 'cloth', 'tiles'],
  spain: ['tools', 'amphorae', 'salt', 'cloth', 'wine'],
  sicily: ['cloth', 'tiles', 'amphorae', 'oil', 'tools']
};
const local = w => ({ district: district(w), climate: profile(w), latitude: latitudeOf(w) });

test('all seven charters use the chosen ground for the fair, weather and sun', () => {
  for (const [charter, { land }] of Object.entries(CHARTERS)) {
    const w = { seed: 4, day: 0, geography: {}, options: { scenario, founding: { charter, local: 'land-v1' } } };
    for (const [i, site] of sites.entries()) {
      w.geography.atlasId = site === 'classic' ? 'generated' : 'survey-' + site;
      const expected = surveyEconomy(charter, site);
      assert.deepEqual(local(w), expected, charter + ' ' + site);
      const [good, region, text] = district(w);
      assert.equal(good, trades[land][i]);
      assert.equal(offers(w)[0], good);
      assert.equal(new Set(offers(w)).size, 4);
      assert.equal(region, profile(w).region);
      assert.ok(text && profile(w).land);
      assert.equal(profile(w).wet.length, 4);
      assert.ok(profile(w).wet.every(p => Number.isInteger(p) && p >= 0 && p <= 100));
    }
    const climate = site => surveyEconomy(charter, site).climate;
    assert.ok(climate('vale').wet[1] > climate('plain').wet[1]);
    assert.ok(climate('ridge').heat < climate('plain').heat);
  }
});

test('the same ridge seed in Sicily and Spain keeps two markets and skies, even across a reload', async () => {
  const core = await loadCivicCore();
  const seed = 4;
  const greek = startCampaign(scenario, { charter: 'greek', seed });
  const post = startCampaign(scenario, { charter: 'post', seed });
  const year = w => Array.from({ length: 360 }, (_, day) => localDay(w, day).sky);
  assert.notDeepEqual(year(greek), year(post));
  assert.ok(latitudeOf(greek) < latitudeOf(post));
  assert.notDeepEqual(solarDirection(greek), solarDirection(post));
  // Alternate which town is read first. Neither a shared seed nor a shared
  // atlas identifies the trading district on its own.
  const openings = [[greek, 'greek', 'cloth'], [post, 'post', 'tools']];
  for (const [w, charter, good] of [...openings, ...openings]) {
    assert.equal(w.geography.atlasId, 'survey-ridge');
    assert.equal(w.options.founding.local, 'land-v1');
    assert.deepEqual(local(w), surveyEconomy(charter, 'ridge'));
    assert.equal(quote(w, 0, false).good, good);
  }
  // Two towns can have the same atlas, seed, day and outlook, but different
  // rainfall upstream. A single-entry river cache must distinguish them.
  let found = false;
  for (let day = 0; day < 360; day++) {
    const a = { ...greek, day, weather:'fair' }, b = { ...post, day, weather:'fair' };
    if (riverSky(a) === riverSky(b)) continue;
    assert.equal(waterState(a), riverSky(a));
    assert.equal(waterState(b), riverSky(b));
    found = true;
    break;
  }
  assert.equal(found,true);
  for (const [w] of openings) {
    const js = structuredClone(w);
    advanceCivic(js, 9);
    rustAdvance(core, w, 9);
    assert.equal(stateHash(w), stateHash(js), 'Wasm and JS cross the same market day');
    for (const copy of [loadWorld(saveWorld(w)), playReplay(exportReplay(w))]) {
      assert.equal(stateHash(copy), stateHash(w));
      assert.deepEqual(local(copy), local(w));
      assert.deepEqual(offers(copy), offers(w));
      assert.deepEqual(localDay(copy), localDay(w));
    }
  }
});

test('unmarked saves and campaigns without government keep the original market slots and sky', () => {
  const options = { charter: 'greek', seed: 4 };
  const plain = startCampaign(scenario, { ...options, constitution: false });
  const current = startCampaign(scenario, options);
  const founding = { ...current.options.founding };
  delete founding.local;
  const old = createWorld(current.seed, { ...current.options, content: current.content, founding });
  assert.ok(old.constitution);
  assert.equal(offers(current)[0], 'cloth');
  for (const w of [plain, old, loadWorld(saveWorld(old)), playReplay(exportReplay(old))]) {
    assert.equal(w.options.founding.local, undefined);
    assert.equal(offers(w)[0], 'tiles');
    assert.equal(district(w)[1], 'Local exchange');
    assert.equal(profile(w).region, 'Local countryside');
    assert.equal(latitudeOf(w), 41.76);
  }
});
