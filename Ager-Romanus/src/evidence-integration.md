# Evidence/calendar v1: integration contract

Scope: `living.js`, `almanac.js`, `crop-calendars.js`, `chronicle-evidence.js` and `tests/evidence-calendar.test.js`. Scenario/content/UI/core wiring belongs to the parent integrator. These modules add no dependencies and need no network at runtime.

## Campaign switch (parent-owned sim/UI wiring required)

```js
createWorld(seed, {
  rules: 'living',
  evidenceProfile: 'mediterranean-v1',
  // content, scenario, historyMode, climate as usual
});
```

- Allow `evidenceProfile` in `createWorld`'s incoming option allowlist; copy it to `w.options` **before** `createLiving(w)`, only when supplied. Validate it with `evidenceProfileOf(w)`.
- Add it as an **optional** field in both `validateWorld`'s options record and `playReplay`'s options record. Replays already export `w.options`; never default missing values to the new version. Reject unknown versions and new profiles with Classic rules.
- `evidenceProfileOf(w)` returns `legacy-v1` for absent values. Explicit `legacy-v1` is also supported, but UI should omit it when retaining released rules. Null is invalid.
- Old campaigns retain the exact options shape and hashes. Do not add a default key during load; do not update content crop dates or content hashes to activate the calendar. Never offer a live mutation of the active world's profile; choose it only at campaign construction. Save/replay it as campaign identity, and include it in regional/network identity checks if exposing this in multiplayer.
- `harvestDayOf(w, definition, optionalCropId)` is the common authority for logistics and observations. Existing two-argument calls resolve a known crop by exact `w.content.crops` definition identity; callers with copied definitions must pass the ID. No guessing from names or shared commodities. New-profile unknown mod crops retain their authored `harvestDay`; old Living keeps the original uniform 120-day shift.
- Frozen v1 registered IDs: `grain`, `barley`, `beans`, `millet`, `grapes`, `olives`. Additional content IDs need an explicitly versioned mapping, not label matching. New dates are grain 120, barley 100, beans 110, millet 180, grapes 215, olives 275. None of these registrations adds crop content by itself.
- The core aggregate `harvest` queue remains Living day 120 for compatibility and annual public/farm accounting. Do **not** reschedule it to every crop. Real estate crop pulses already use `harvestDayOf` in `harvestCrops` and `advance`'s event ordering. Test barley before day 120 and non-cereal outputs after day 120 through actual new campaigns once construction is wired.
- Existing crop mechanics enforce only the old minimum 30-day planting age, NOT these sowing windows, annual cultivar duration or tree establishment. This release exposes advisory sowing windows and specific annual production pulses, not a new agronomy subsystem.

## Structured chronicle report persistence (parent-owned sim wiring)

`monthlyLiving` now emits a fifth `ctx.report` argument **only for mediterranean-v1 chronicle events**:

```js
{
  profile: 'mediterranean-v1', version: 1,
  claimId: 'chronicle:punic-war:v1', eventId: 'punic-war',
  scheduledDay: 75, jitter: 0, reportedDay: 90,
  timing: 'invented-placement-monthly-dispatch'
}
```

`ctx.report`'s existing rest-argument wrapper already forwards it, but core `report(w, category, title, text, severity, provenance)` must retain it as `event.provenance` **only when present**. Do not add null provenance fields to ordinary or legacy reports.

In the event closed schema, make `provenance` optional; call `validateChronicleProvenance(w, e.provenance, CHRONICLE, requireState)` when present, and require `e.day === e.provenance.reportedDay`. The validator checks exact field set, profile/version, event/claim identity, scheduled day, deterministic keyed jitter and monthly report timing. For new-profile reports matching an emitted historical claim, require the provenance rather than accepting a stripped record. Do not match by translated title alone in new UI: resolve the stable event ID. Old reports need not be retroactively annotated.

Metadata is a compact claim reference, not an authenticity signature. Save integrity hashes are not authentication. Claims resolve offline via `chronicleClaim(CHRONICLE.find(e => e.id === provenance.eventId))`; resolve its source keys through `CHRONICLE_SOURCES`. Never freeze or mutate world/event objects to expose evidence; registry objects are immutable and claim consequences are cloned.

## UI API (read-only)

- `almanacForWorld(w)` returns `{date, month, calendar}`. Use it instead of `MONTHS[date.month]` in new campaign almanac and hint panels. It preserves legacy prose for old profiles and derives new sowing/harvest hints from crop windows.
- `calendarForWorld(w)` returns profile, current seasonal day, crop IDs/labels, actual production days, inclusive sowing/harvest windows, currently active windows, citations, source limits and model caveats. It enumerates only actual content crops. Returned view data is detached from authoritative state and registries.
- Existing date presentation remains zero-based (`w.day === 0` is March 1); harvest event numbers use the released 1–360 trigger convention (`(w.day-1)%360+1`). Thus a trigger numbered 120 occurs at `w.day === 120`, displayed as the first day of the following game month. Do not silently fix this inherited one-day convention in old saves; windows are coarse seasonal advice, not exact civil-date reconstructions.
- Keep sources/limitations in optional evidence disclosures; ordinary play needs crop work hints, not walls of scholarship. Escape all labels and source text before HTML interpolation. Claims are observations, never executable effects.

## Research scope and limits

Calendar source passages were read in the public-domain online translations of Varro Book 1, Columella Book 2 and Cato 64–65. Citation records name passages and paraphrase the relevant advice. Numerical window boundaries, output days and local consequences are explicitly modelled. Later elite Italian agronomy is an analogue, **not** contemporary local evidence for third-century Sicily. Columella distinguishes the preferred autumn bean crop from a lower-yield February variety; millet is spring-sown; vintage and olives must not inherit a cereal-wide shift. Cato supports prompt collection/processing of ripe olives, not a numbered harvest month.

All chronicle entries have stable versioned claim records, historical geography, source limits and separate model-consequence fields. Historical passage pointers are editorial references, **not a newly completed independent audit of every ancient passage**. They preserve the released text but disclose qualifications (Janus reference/date, conventional denarius chronology, Magnesia/Apamea compression, citizen tributum versus provincial taxation, literary bias). Chronicle within-year placement is invented, grounded jitter is seeded, monthly dispatch can delay an item, and counterfactual mode emits no documented chronicle. Future corrections that change authoritative timing/effects need a new rules/evidence profile, never edits to frozen v1 behaviour.

## Verification

`node --test tests/evidence-calendar.test.js` checks distinct crop dates/windows, real barley production, stable claim/source closure, exact structured report metadata, read-only view observations, rejected versions and released Classic/Living/immersive hashes plus save/load/replay continuation. The pre-edit seed-77 receipt is `tests/fixtures/calendar-legacy-v1.json` (initial and day-360 hashes). It is a compatibility regression, not a full calibration certificate.

The test's new-profile worlds are deliberately **module harnesses** that attach the option after construction; they are not represented as fully integrated new-profile save/replay tests. Parent acceptance must additionally construct through the public API, advance across crops and chronicle events, validate, save/load, continue, replay to equal hashes, and expose the profile in actual UI. Do not claim that gate from the module tests alone.
