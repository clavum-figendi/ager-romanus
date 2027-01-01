import test from 'node:test';
import assert from 'node:assert/strict';
import { openingList, scenarios, startCampaign } from '../tools/start-campaign.mjs';
import { openingPicture } from '../src/openings-ui.js';
import { RECORDS, recordFor } from '../src/polity/state.js';
import { summons } from '../src/polity/hearing.js';
import { hearingList } from '../src/polity/local-testimony.js';
import { sealView } from '../src/polity/seal.js';
import { bundledContent } from '../src/bundled-content.js';
import { TOWNS } from '../src/towns.js';
import { CHARTERS, yearsOf } from '../src/founding.js';

test('the chronology leads to every government and founding date, with its own office, place, plate and first business', () => {
  const rows = openingList(), found = [];
  assert.deepEqual(new Set(rows.map(r => r.id)), new Set(RECORDS.map(r => r.id)));
  assert.equal(rows.filter(r => !r.founding).length, 43);
  assert.equal(new Set(rows.filter(r => !r.founding).map(r => r.place)).size, 26);
  for (const [i, row] of rows.entries()) {
    const { id, scenario, era, year, founding } = row, record = recordFor(row, year);
    assert.ok(row.town && row.role && row.region && row.title && row.text && openingPicture(row), id);
    assert.ok(!i || rows[i - 1].year >= year);
    assert.equal(row.role, record.player.role);
    assert.equal(row.text, record.summary);
    if (era) assert.equal(TOWNS[scenario].eras[era - 1].start, year);
    if (founding) { assert.equal(year, founding.year); found.push(`${founding.charter}-${year}`); }
    const w = startCampaign(scenario, { era, ...founding });
    assert.equal(w.constitution.id, id);
    assert.equal(w.startYearBCE, year);
    assert.ok(summons(w, hearingList(w)[0]).parties.every(Boolean), id);
    assert.ok(sealView(w)?.title, id);
  }
  assert.deepEqual(found.sort(), Object.keys(CHARTERS).flatMap(key => yearsOf(key).map(year => `${key}-${year}`)).sort());
});

test('the chronology keeps to the towns on offer, the later openings and the older rules', () => {
  assert.deepEqual(openingList(['alba-fucens-303', 'tarraco-218'], { later: false }).map(r => r.id), ['alba-303', 'tarraco-218']);
  assert.deepEqual(openingList(['alba-fucens-303']).map(r => r.year), [303, 209, 167, 91]);
  assert.deepEqual(openingList([]), []);
  const enabled = scenarios.filter(s => s !== 'generated-colony'), rows = openingList(enabled, { later: false, governed: false }), db = bundledContent();
  assert.deepEqual(rows.map(r => r.scenario).sort(), enabled);
  for (const row of rows) { assert.equal(row.era, 0); if (db.scenarios[row.scenario]) assert.equal(row.role, db.offices[db.scenarios[row.scenario].office].name); }
});
