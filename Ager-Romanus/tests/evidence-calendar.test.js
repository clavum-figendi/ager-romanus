import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { roll } from '../src/kernel.js';
import { createWorld, advance, stateHash, validateWorld, saveWorld, loadWorld, exportReplay, playReplay } from '../src/sim.js';
import { immersiveContent } from '../src/immersive-campaign.js';
import { harvestCrops } from '../src/logistics.js';
import { chronicleTiming, CHRONICLE, harvestDayOf, monthlyLiving } from '../src/living.js';
import { EVIDENCE_PROFILE, EVIDENCE_PROFILES, MEDITERRANEAN_CALENDAR, CALENDAR_SOURCES, evidenceProfileOf, cropCalendarOf, inCalendarWindow } from '../src/crop-calendars.js';
import { CHRONICLE_SOURCES, chronicleClaim, chronicleReportProvenance, validateChronicleProvenance } from '../src/chronicle-evidence.js';
import { almanacForWorld, calendarForWorld, MONTHS } from '../src/almanac.js';

// A module-level harness, NOT a replacement for parent-owned sim construction.
// The new option still needs sim's strict create/save/replay allowlists wired.
function profileWorld(extra = {}) {
  const w = createWorld(77, { rules: 'living', historyMode: 'chronology', ...extra });
  w.options.evidenceProfile = EVIDENCE_PROFILE;
  return w;
}
const requireState = (ok, message) => assert.ok(ok, message);

test('released Classic and Living initial/year hashes remain unchanged, including immersive Living', () => {
  const receipt = JSON.parse(readFileSync(new URL('./fixtures/calendar-legacy-v1.json', import.meta.url)));
  for (const row of receipt.rows) {
    const options = { historyMode: 'chronology', ...(row.label === 'classic' ? {} : { rules: 'living' }), ...(row.label === 'living-immersive' ? { content: immersiveContent() } : {}) };
    const w = createWorld(77, options);
    assert.equal(stateHash(w), row.initial, row.label);
    assert.equal(Object.hasOwn(w.options, 'evidenceProfile'), false);
    advance(w, 360);
    assert.equal(stateHash(w), row.day360, row.label);
    assert.equal(validateWorld(w), true);
    const loaded = loadWorld(saveWorld(w)), replayed = playReplay(exportReplay(w));
    assert.equal(stateHash(loaded), stateHash(w));
    assert.equal(stateHash(replayed), stateHash(w));
    advance(loaded, 30); advance(replayed, 30); advance(w, 30);
    assert.equal(stateHash(loaded), stateHash(w));
    assert.equal(stateHash(replayed), stateHash(w));
  }
});

test('explicit profile selection is closed and cannot silently promote old or Classic worlds', () => {
  assert.equal(evidenceProfileOf(createWorld(1)), 'legacy-v1');
  assert.equal(evidenceProfileOf(createWorld(1, { rules: 'living' })), 'legacy-v1');
  const w = profileWorld();
  assert.equal(evidenceProfileOf(w), EVIDENCE_PROFILE);
  assert.ok(EVIDENCE_PROFILES.includes(EVIDENCE_PROFILE));
  w.options.evidenceProfile = null;
  assert.throws(() => evidenceProfileOf(w), /Unknown evidence profile/);
  w.options.evidenceProfile = 'mediterranean-v2';
  assert.throws(() => harvestDayOf(w, w.content.crops.grain), /Unknown evidence profile/);
  delete w.options.rules; w.options.evidenceProfile = EVIDENCE_PROFILE;
  assert.throws(() => evidenceProfileOf(w), /requires living/);
});

test('crops have distinct evidence-backed windows rather than a blanket shift', () => {
  const w = profileWorld(), db = MEDITERRANEAN_CALENDAR.crops;
  const expected = { grain: 120, barley: 100, beans: 110, millet: 180, grapes: 215, olives: 275 };
  assert.equal(new Set(Object.values(expected)).size, Object.keys(expected).length);
  for (const [id, day] of Object.entries(expected)) {
    const definition = w.content.crops[id] ?? { name: id, harvestDay: 300 };
    assert.equal(harvestDayOf(w, definition, id), day);
    assert.ok(inCalendarWindow(day, db[id].harvest));
    assert.equal(cropCalendarOf(w, id), db[id]);
    for (const c of db[id].citations) assert.ok(CALENDAR_SOURCES[c.source]?.url && c.passage && c.paraphrase);
    assert.match(db[id].limitations, /gameplay approximations/);
  }
  assert.equal(harvestDayOf(w, w.content.crops.barley), 100, 'old two-argument call resolves exact definition identity');
  assert.equal(harvestDayOf(w, { name: 'Barley', commodity: 'grain', harvestDay: 333 }, 'mod-barley'), 333, 'no guessed mapping from labels/commodity');
  assert.equal(cropCalendarOf(w, 'toString'), null);
  assert.equal(harvestDayOf(createWorld(1), { harvestDay: 210 }), 210);
  assert.equal(harvestDayOf(createWorld(1, { rules: 'living' }), { harvestDay: 210 }), 90);
  assert.ok(inCalendarWindow(355, [340, 20]) && inCalendarWindow(10, [340, 20]));
  assert.equal(inCalendarWindow(100, [340, 20]), false);
  assert.throws(() => inCalendarWindow(0, [1, 10]), /1–360/);
});

test('real crop production uses the selected barley day, not the released blanket shift', () => {
  const w = profileWorld();
  for (const row of w.logistics.crops) { row.crop = 'barley'; row.planted = 0; row.lastHarvest = 0; }
  const quantity = () => w.estates.reduce((sum, estate) => sum + estate.grain, 0);
  const before = quantity();
  const ctx = { report() {} };
  w.day = 90; harvestCrops(w, ctx); assert.equal(quantity(), before);
  w.day = 100; harvestCrops(w, ctx); assert.ok(quantity() > before);
  const after = quantity(); harvestCrops(w, ctx); assert.equal(quantity(), after, 'one pulse only');
  assert.ok(w.logistics.crops.every(row => row.lastHarvest === 100));
});

test('calendar observations follow selected crops and do not mutate authority or shared catalogs', () => {
  const w = profileWorld(), before = stateHash(w);
  const view = calendarForWorld(w);
  assert.equal(view.profile, EVIDENCE_PROFILE);
  assert.equal(view.crops.find(c => c.id === 'barley').harvestDay, 100);
  view.crops[0].evidence.harvest[0] = 999;
  assert.equal(stateHash(w), before);
  assert.equal(MEDITERRANEAN_CALENDAR.crops.grain.harvest[0], 91);
  w.day = 100;
  const june = almanacForWorld(w);
  assert.match(june.month.work, /Harvest window: Barley/);
  assert.notEqual(june.month, MONTHS[june.date.month]);
  const legacy = createWorld(1, { rules: 'living' });
  assert.deepEqual(almanacForWorld(legacy).month, MONTHS[0]);
});

test('every chronicle entry has a stable source-linked claim with explicit model and source limits', () => {
  const claims = CHRONICLE.map(chronicleClaim);
  assert.equal(new Set(claims.map(c => c.id)).size, CHRONICLE.length);
  for (const claim of claims) {
    assert.equal(claim.version, 1);
    assert.equal(claim.chronology.offsetClassification, 'invented-within-year-placement');
    assert.ok(claim.geography && claim.limitations && claim.abstraction.caveat);
    for (const citation of claim.citations) assert.ok(CHRONICLE_SOURCES[citation.source]?.limitations && citation.passage);
  }
  assert.match(claims.find(c => c.eventId === 'janus').limitations, /does not establish/);
  assert.equal(claims.find(c => c.eventId === 'denarius').classification, 'scholarly-reconstruction');
  assert.match(claims.find(c => c.eventId === 'no-tributum').limitations, /provincial taxes went on/);
  assert.throws(() => chronicleClaim({ id: 'missing' }), /Unknown chronicle/);
});

test('new-profile chronicle emits structured provenance; legacy reports retain their four arguments', () => {
  function run(w) {
    const reports = [];
    w.day = 120;
    monthlyLiving(w, { refresh() {}, report: (...args) => reports.push(args), addDecision() {}, choice: (id, label, text) => ({ id, label, text }) });
    return reports;
  }
  const w = profileWorld({ scenario: 'wartime-218' });
  const reports = run(w), war = reports.find(r => r[1] === 'War is declared on Carthage');
  assert.ok(war?.[4]);
  assert.equal(w.living.war, 'Second Punic War', 'evidence annotates actual effects');
  assert.equal(war[4].eventId, 'punic-war');
  assert.equal(war[4].scheduledDay, 75);
  assert.equal(war[4].reportedDay, 120);
  validateChronicleProvenance(w, war[4], CHRONICLE, chronicleTiming, requireState);
  assert.throws(() => validateChronicleProvenance(w, { ...war[4], claimId: 'forged' }, CHRONICLE, chronicleTiming, requireState));
  assert.throws(() => validateChronicleProvenance(w, { ...war[4], extra: true }, CHRONICLE, chronicleTiming, requireState));
  const oldReports = run(createWorld(77, { rules: 'living', historyMode: 'chronology', scenario: 'wartime-218' }));
  assert.ok(oldReports.filter(r => r[0] === 'politics').every(r => r.length === 4));
  const counter = profileWorld({ historyMode: 'counterfactual', scenario: 'wartime-218' });
  assert.equal(run(counter).some(r => r[4]), false);
});

test('grounded provenance labels seeded timing, not an attested exact date', () => {
  const w = profileWorld({ historyMode: 'grounded', scenario: 'wartime-218' });
  w.day = 120;
  const entry = CHRONICLE.find(e => e.id === 'punic-war');
  const provenance = chronicleReportProvenance(w, entry, 75, roll(w, 'living-news', CHRONICLE.indexOf(entry), 41) - 20);
  assert.match(provenance.timing, /seeded-jitter-monthly/);
  validateChronicleProvenance(w, provenance, CHRONICLE, chronicleTiming, requireState);
  assert.throws(() => validateChronicleProvenance(w, { ...provenance, jitter: 21 }, CHRONICLE, chronicleTiming, requireState));
});
