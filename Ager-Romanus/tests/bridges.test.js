// Where a road goes over the water on the surveyed sheets (surveyed-towns.js), and where it stops at the bank.
import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, command, createWorld, loadWorld, saveWorld, stateHash } from '../src/sim.js';
import { bundledContent } from '../src/bundled-content.js';
import { frontierContent } from '../src/frontier-cities.js';
import { expandedContent } from '../src/expansion.js';
import { enlargedContent } from '../src/enlarged-content.js';
import { surveyedContent } from '../src/surveyed-towns.js';
import { changePublic, produceCommodity } from '../src/logistics.js';
import { openings } from './helpers/openings.mjs';

const wet = t => t?.terrain === 'water';
/** The bridges of a map: each the parcels that it covers, from bank to bank, with the step from one to the next. */
function bridgesOf({ tiles, width }) {
  const over = t => wet(t) && t.road, out = [];
  for (const t of tiles) for (const step of [1, width]) {
    if (!over(t) || over(tiles[t.id - step]) || !tiles[t.id - step]?.road) continue;
    const span = [t]; while (over(tiles[span.at(-1).id + step])) span.push(tiles[span.at(-1).id + step]);
    out.push({ span, step });
  }
  return out;
}

test('a road crosses the water where a bridge is known or likely in that year, and nowhere else', () => {
  const found = {};
  for (const w of openings()) {
    const { tiles, width } = w.map, bridges = bridgesOf(w.map), here = `${w.options.scenario} ${w.startYearBCE}`;
    if (bridges.length) found[here] = bridges.length;
    for (const { span, step } of bridges) {
      const ends = [tiles[span[0].id - step], tiles[span.at(-1).id + step]], side = step === 1 ? width : 1;
      assert.ok(span.length <= 3, `${here}: ${span.length} parcels at ${span[0].x},${span[0].y}`);
      for (const end of ends) assert.ok(end.road && !wet(end) && ![end.id - side, end.id + side].some(i => wet(tiles[i])), `${here}: the bank at ${end.x},${end.y} is dry`);
    }
    assert.equal(bridges.reduce((n, b) => n + b.span.length, 0), tiles.filter(t => wet(t) && t.road).length, `${here}: no road ends in the water`);
  }
  // PERIOD-AUDIT.md says of each how it is known. The colonies at the Liris and the Natiso have theirs only later.
  assert.deepEqual(found, {
    'fregellae-209 177': 1, 'paestum-273 273': 1, 'paestum-273 216': 1, 'aquileia-181 169': 1, 'narbo-118 45': 1, 'palma-123 123': 1, 'luna-177 177': 1, 'copia-193 193': 1, 'copia-193 72': 1,
    'buthrotum-43 43': 1, 'aleria-81 81': 1, 'equestris-45 45': 7, 'muranum-132 132': 3,
  });
});

test('what the council rebuilds over the Liris stands on the map', () => {
  const catalog = enlargedContent(expandedContent(frontierContent(bundledContent())));
  const options = { rules: 'living', chronicleRevision: 'local-v1', hazardRevision: 'spatial-v1', contractRevision: 'contracts-v1', populationRevision: 'legal-populations-v1', governanceRevision: 'republican-governance-v1', settlementRevision: 'settlement-v6', scenario: 'fregellae-209', content: catalog };
  const w = createWorld(3, { ...options, content: surveyedContent(catalog, createWorld(3, options)) });
  const asked = () => w.decisions.find(d => d.kind === 'liris-bridge');
  while (!asked()) { assert.ok(w.day < 360); advance(w, 30); }
  assert.equal(bridgesOf(w.map).length, 0, 'the townspeople broke it down two years before');
  w.authority.spend = true; w.treasury = Math.max(w.treasury, 1000); for (const good of ['timber', 'stone']) { changePublic(w, good, 60); produceCommodity(w, good, 60); }
  assert.equal(command(w, { type: 'decide', id: asked().id, choice: 'rebuild' }).ok, true);
  assert.deepEqual(bridgesOf(w.map).map(b => b.span.length), [3]);
  const kept = loadWorld(saveWorld(w));
  for (const x of [w, kept]) advance(x, 30);
  assert.equal(stateHash(kept), stateHash(w));
});
