import test from 'node:test';
import assert from 'node:assert/strict';
import { openingsFor } from '../src/campaign-years.js';
import { RECORDS, recordFor } from '../src/polity/state.js';
import { CHARTERS, yearsOf } from '../src/founding.js';
import { TOWNS } from '../src/towns.js';
import { scenarios, startCampaign } from '../tools/start-campaign.mjs';
import { hearingView } from '../src/polity/hearing.js';

test('each year in the browser leads to the advertised government, place and hearing', () => {
  const list = openingsFor(scenarios);
  assert.deepEqual(new Set(list.map(x => x.id)), new Set(RECORDS.map(x => x.id)));
  assert.equal(new Set(list.filter(x => !x.charter).map(x => x.place)).size, 18);
  assert.equal(list.filter(x => !x.charter).length, 33);
  for (const id of Object.keys(CHARTERS))
    assert.deepEqual(new Set(list.filter(x => x.charter === id).map(x => x.year)), new Set(yearsOf(id)));
  for (const [i, x] of list.entries()) {
    assert.ok(x.name && x.role && x.summary && (x.charter || x.place), x.id);
    assert.ok(!i || list[i - 1].year >= x.year);
    if (x.era) assert.equal(TOWNS[x.scenario].eras[x.era - 1].start, x.year);
    const founding = x.charter && { charter:x.charter, year:x.year };
    assert.equal(recordFor({scenario:x.scenario, founding}, x.year).id, x.id);
    const w = startCampaign(x.scenario, {era:x.era, ...(founding || {})});
    assert.equal(w.constitution.id, x.id);
    assert.equal(w.startYearBCE, x.year);
    assert.ok(hearingView(w)?.context, x.id);
  }
});

test('the filtered catalogue respects available towns and later opening settings', () => {
  const first = openingsFor(['alba-fucens-303','tarraco-218'], false);
  assert.deepEqual(first.map(x => x.id), ['alba-303','tarraco-218']);
  assert.deepEqual(openingsFor(['alba-fucens-303']).map(x => x.year), [303,209,167,91]);
  assert.deepEqual(openingsFor([]), []);
});
