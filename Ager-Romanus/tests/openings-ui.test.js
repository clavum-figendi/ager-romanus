import test from 'node:test';
import assert from 'node:assert/strict';
import { scenarios } from '../tools/start-campaign.mjs';
import { openings, openingPicture } from '../src/openings-ui.js';
import { RECORDS, recordFor } from '../src/polity/state.js';
import { bundledContent } from '../src/bundled-content.js';
import { frontierContent } from '../src/frontier-cities.js';
import { expandedContent } from '../src/expansion.js';
import { CHARTERS, yearsOf } from '../src/founding.js';

const db = expandedContent(frontierContent(bundledContent()));
test('Browse by year covers each government and founding date with its own office and plate', () => {
  const rows = openings(db, scenarios);
  const seen = new Set(), found = [];
  let previous = Infinity;
  for (const row of rows) {
    assert.ok(row.year <= previous);
    previous = row.year;
    const record = recordFor(row, row.year, db);
    assert.ok(row.town && row.role && row.region && row.title && row.text && openingPicture(row));
    assert.equal(row.role,record.player.role);
    assert.equal(row.text,record.summary);
    if (row.founding) {
      assert.equal(row.year,row.founding.year);
      found.push(row.founding.charter + '-' + row.year);
    } else assert.ok(!seen.has(record.id),record.id);
    seen.add(record.id);
  }
  assert.deepEqual(seen, new Set(RECORDS.map(r => r.id)));
  assert.deepEqual(found.sort(), Object.keys(CHARTERS).flatMap(key => yearsOf(key).map(year => key + '-' + year)).sort());
});

test('the browser respects enabled scenarios and the earlier rules', () => {
  const enabled = scenarios.filter(s => s !== 'generated-colony');
  const rows = openings(db,enabled,{later:false,governed:false});
  assert.equal(rows.length,enabled.length);
  assert.deepEqual(rows.map(r => r.scenario).sort(),enabled);
  for (const row of rows) {
    assert.equal(row.era,0);
    assert.equal(row.role,db.offices[db.scenarios[row.scenario].office].name);
  }
});
