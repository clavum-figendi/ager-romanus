# Declarative content, mods and portable worlds

All numerical costs, recipes, office capabilities, term lengths and scenario starting conditions below are **gameplay assumptions**. The example packs' maps and localities are invented.

## Public API and isolation

```js
import {resolveContent, getContent, getBuildings} from './src/content.js';
import {readContentPack, writeContentPack} from './src/packs.js';
import {createWorld, command, advance, saveWorld, loadWorld,
        exportReplay, playReplay} from './src/sim.js';
const pack = readContentPack(new Uint8Array(await file.arrayBuffer()));
const db = resolveContent([pack]);
const world = createWorld(240, {scenario:'clay-colony', content:db});
```

`resolveContent(packs=[])` is pure. It returns a deeply frozen database with these exact root fields: `schemaVersion:1`, `buildings`, `commodities`, `crops`, `offices`, `scenarios`, `history`, `assets`, `packs`, `hash`. The seven tables are identifier-keyed records. Identifier syntax is `[a-z][a-z0-9_.-]{0,79}`. Definitions, not compiled scripts, supply construction costs and role behavior. `getContent(world)` and `getBuildings(world)` read that world's definitions. `BUILDINGS` remains the immutable **default** compatibility export; clients must not use it for a modded world's build menu. `getBuildings` and `getContent` are also exported by `sim.js`.

`createWorld(seed, {historyMode, climate, scenario, content})` copies and freezes the supplied validated DB. `world.options` contains exactly `{historyMode,climate,scenario}`; it never contains a duplicate DB. `world.contentHash` equals `world.content.hash`. `world.startYearBCE` is the selected scenario's calendar origin. `historyMode` is `grounded`, `chronology`, or `counterfactual`; climate is `normal`, `dry`, or `wet`. The scenario supplies climate unless explicitly overridden. Seed is an unsigned 32-bit integer. Unknown options fail.

The default `colony` starts in 240 BCE. `harbor` has a functioning landing, sea routes, larger stores, wet climate and a restricted works/trade office that cannot tax or recruit. `wartime-218` starts in 218 BCE with a temporary 48-worker levy, an initially restricted road, dry climate, lower reserves and an office without tax or civic ritual powers. These are operational differences, not merely labels. Historical interpretation and researched claim presentation are separate from these assumptions.

## `.rmod`: real ZIP, not renamed JSON

A pack object is exactly:

```json
{
  "manifest":{"id":"example.clayworks","version":"1.0.0","dependencies":{}},
  "content":{"commodities":{},"buildings":{},"patches":[]}
}
```

`writeContentPack(pack)` returns a ZIP `Uint8Array`. `readContentPack(bytes)` reads ZIP bytes. The ZIP contains **exactly** `manifest.json` and `content.json`, at archive root. Assets are embedded base64 values in `content.json`, not arbitrary executable files. Store and DEFLATE methods are supported, including checked data descriptors. Limits: 8 MiB compressed archive, 4 MiB declared and actual aggregate uncompressed data, two entries. The reader preflights central and local headers, checks CRCs and lengths, and incrementally inflates with actual output bounds even if an attacker falsifies both size headers. Duplicate entries, hidden local data, traversal, directories, symlinks, encrypted/multi-volume/ZIP64 files and unexpected files fail. No file is extracted to the filesystem.

The manifest fields above are all required and no others are accepted. Versions are numeric `major.minor.patch`; dependencies map pack IDs to **exact** versions or caret ranges. Caret semantics include the pre-1.0 rules: `^1.2.0` allows later 1.x, `^0.2.0` only 0.2.x, and `^0.0.3` only 0.0.3. No registry, fetching, scripts or wildcard ranges exist. All dependencies must be supplied locally.

Content may contain any subset of the seven tables plus `patches`; omitted tables are empty. JSON only: unsafe prototype keys, noninteger/unsafe numbers, unknown fields, excessive depth and large collections fail. Resolution does full cross-reference and semantic validation after dependencies are applied. The reader validates pack structure; resolving it is mandatory before campaign use.

### Deterministic dependencies and conflicts

Resolution uses dependency-first depth-first traversal with sorted pack IDs and sorted dependency IDs. Input array order cannot change the result. Duplicate pack IDs, dependency cycles, missing or incompatible dependencies fail. Table additions cannot replace an existing identifier.

A field patch is exactly:

```json
{"table":"buildings","id":"well","field":"cost","expect":90,"value":70}
```

`table` must name a supported table; `id` must already exist; `field` must already be a direct field on the record. Nested dotted paths, deletes and arbitrary merges are unsupported: replace the entire `production`, `initial` or other structured field with a guarded patch. `expect` is mandatory and canonically compared to the old value. A second writer to a field must transitively depend on its earlier writer. Patching another pack's added record also requires that dependency. Unrelated writers fail explicitly instead of winning by load order. Patching the same field twice in one pack fails; write the desired final value once.

`packs` in a resolved DB is the ordered list `{id,version,dependencies,contentHash}`. Each `contentHash` fingerprints the pack's raw content. The DB's `hash` fingerprints all other DB fields, including final definitions and this ordered manifest. It uses the project's canonical two-lane integer hash, **not a cryptographic signature or authentication**. It detects accidental changes and incompatible content; it does not establish author identity or prove a claim true. Save/world loading revalidates both definitions and hash, not just the hash string.

## Complete table schemas

No unknown fields are accepted. All numbers are safe integers. Table size is at most 2,000 records. Required strings are nonempty. Names are at most 100 characters unless stated otherwise.

### Buildings

Required:

```json
{"name":"Clay yard","cost":85,"timber":10,"stone":8,"days":6,
 "description":"Gameplay description","history":"Historical context or explicit abstraction",
 "placeable":true,"role":"producer","visual":"quarry"}
```

- `cost`, `timber`, `stone`: 0–1,000,000, paid at commissioning. `days`: 1–1,000 for placeable works and private housing; nonplaceable static farm/forum definitions may use zero. A six-person crew does six units of work per ordinary day, modified by the normal levy/festival rules.
- `description`, `history`: up to 4,000 characters each.
- `role`: `road`, `well`, `granary`, `market`, `temple`, `quarry`, `forester`, `mine`, `smithy`, `pasture`, `landing`, `clinic`, `firewatch`, `housing`, `farm`, `forum`, or `producer`. New IDs with supported roles receive the real existing semantic behavior: for example a new `well` role counts toward water/health/fire protection and a `quarry` role uses finite stone extraction. Ruined or unfinished structures do not count. Base building IDs cannot change semantic role or public placeability.
- `visual`: one original base building primitive key. It does not grant behavior and cannot name a URL or script.
- Optional `asset`: identifier of an existing asset. The primitive visual remains the fallback; asset decoding/presentation belongs to the client.
- Optional `terrain`: exact `grass`, `forest`, `hill`, or `field` required at construction; optional `adjacentTerrain` also allows `water`. Role restrictions still apply: mine/quarry need hills, foresters need woodland, landings need adjacent water, roads cannot duplicate roads. An added restriction cannot bypass ownership or role restrictions.
- Optional `materials`: commodity-to-positive-quantity map, **additional** to the root timber/stone costs. The command validator checks the combined quantity if timber/stone also appear here. No blueprint can supply its own cost.
- Optional `production`: allowed and required **only for `producer`**:

```json
{"inputs":{"clay":4,"timber":2},"outputs":{"pottery":3},"labor":6}
```

Inputs/outputs reference defined commodities; quantities are 1–1,000,000; outputs must be nonempty; labor is 1–1,000. Each functioning producer executes one recipe at the monthly resource phase if all inputs and the remaining monthly crew budget are available. Inputs are physically removed before outputs are added. Tile-ID order deterministically arbitrates scarce materials and labor. Unsupported roles and executable effect formulas fail. Existing semantic extraction roles retain their original yield formulas; use `producer` for custom recipes.

`grain` is reserved for the reconciled food ledger and cannot appear in generic recipes or building materials. All other root commodities and arbitrary new commodities work in recipes. This is an intentional restriction, not a claim that generic recipes update the food ledger.

### Commodities

Exactly `{name,unit,initial}`. `unit` is a nonempty string up to 80 characters; initial stock is 0–1,000,000. New commodity stocks live in `world.inventory[id]`. Original `grain/timber/stone/iron/ore/tools` remain at the original root fields, never duplicated in inventory; their commodity definition's `initial` must be zero and scenario root initial values control them. Production counters are `world.stats.commodityProduced[id]`; original extraction counters remain in `resourceProduced`.

### Crops

Exactly `{name,commodity,harvestDay,yield}`. Commodity must exist; harvest day is 1–360; yield is 1–10,000. A catalogue entry alone does **not** plant anything. Canonical `logistics.crop` commands assign a defined crop to an actually owned estate, consume real private seed and service money, and schedule its actual harvest on the declared date after at least 30 growing days. Grain harvests reconcile the existing food ledger; other crops enter the owner's private commodity inventory, never the public warehouse. Default estates retain assigned grain. See docs/LOGISTICS.md for exact commands and ownership.

### Offices

Exactly `{name,capabilities,termDays}`. Capabilities are a unique list drawn from `construct`, `spend`, `tax`, `trade`, `ritual`, `levy`. Term length is 1–3,600 days. The scenario's selected office directly sets initial public command authority. Institutions/elections use the society module through the documented hooks, not arbitrary mod code.

### Scenarios

Exactly `{id,name,startYearBCE,geography,office,history,initial,climate}`. `id` equals its table key. `startYearBCE` is an integer between -500 and 1,000 (the shipped examples use positive BCE years); `geography` is up to 200 characters; office must exist; history is a unique list of existing claim IDs. Climate uses the three values above.

`initial` is a closed record with any subset of:

- `treasury`, `grain`, `timber`, `stone`, `iron`, `ore`, `tools` (0–1,000,000), `taxRate` (0–20).
- `inventory`: new-commodity quantities 0–1,000,000; no original root commodity duplicates.
- `parcels`: up to 128 unique `{tile,terrain,owner,road,building}` records. A record may also carry `estate` (0–19) to say that an estate stands there; such a parcel must be private field with no road or building, and if any parcel names an estate, all twenty must be named. Tile is 0–783; terrain is `grass/forest/hill/field/water`; owner is `public/private/sacred`; road is boolean; building is `null` or an existing building ID. Starting buildings are complete, level 1 and condition 100. Water cannot contain works/roads. Private buildings must have housing/farm role, sacred buildings temple role, and starting roads use the road boolean rather than a road building.
- `routes`: up to eight unique `{id,type,capacity,travelDays,closedUntil}` records replacing those fields of the default regional edges. ID is 0–7; type `road/river/sea`; capacity 1–1,000,000; travel days 1–360; closure day 0–360.
- `levy`: `{workers,days}` with 1–264 workers and 1–180 days. Workers are removed from available labor; an exact scheduled return restores them.

All initial overrides run once at campaign creation. The public grain ledger initial entry is adjusted to the actual scenario reserve. A DB must retain `colony` and original core building/commodity records so default-map references remain meaningful.

### History

Exactly `{title,text,classification,sources}`, optional `{yearBCE,geography}`. Title up to 200 characters, text up to 10,000. Classification is `attested`, `inferred`, `disputed`, `abstraction`, or `fictional`. Sources is an array of at most 20 nonempty citations/URLs, each up to 2,000 characters. `attested` requires at least one source. Year range is -500 to 1,000 and geography at most 200 characters. Validation cannot prove a citation supports a claim; historical source review is still required.

### Assets

Exactly `{name,mediaType,data,license}`. Media type is `image/png`, `image/webp`, `audio/ogg`, or `audio/wav`; data is strict base64 up to 500,000 characters; license is a nonempty statement up to 500 characters. The full pack still obeys its 4 MiB uncompressed limit. No SVG, HTML, JS, external fetch or executable plugin exists in this declarative format. Trusted UI extension code is a separate capability, not a sandboxed pack.

## Saves, migration and replay

Simulation saves are version **3** and embed immutable definitions, active manifests, custom inventory, authored origins, queued events, clock and all normal state. Envelope: `{format:'ager-romanus-save',version:3,checksum,state}`. Saves reject unknown fields, invalid references and nonreconciling ledgers even with a recomputed checksum. Content is frozen again after load.

Saves and replays of simulation version 2 are refused as an unsupported version. Version-3 replays embed content and any authored origin, apply only journaled commands after that origin, and verify the actual final state hash. Replay work is bounded at 100 game years / 10,000 commands.

## `.rworld` authored worlds and `.robject` authority

Both JSON envelopes are portable format version **2**: `{format,version,contentHash,hash,data}` with a 16,000,000-character ceiling. Envelope hash covers `data`; all underlying world/content validation still runs.

`exportWorld(world,title)` exports `{title,seed,options,description,state}`. This is **not seed-only**: `state` includes edited terrain, fertility, ownership, roads, starting buildings, regional communities/routes, people, inventories and the exact starting clock/queue. The export removes the old origin and clears its journal. Import revalidates the entire state and installs a nonrecursive `world.origin.state` baseline. Metadata seed/options must exactly match the state. Subsequent saves/replays preserve that baseline. A running world can therefore be reused as an authored start without silently resetting pending projects or creating goods.

`exportObject(world,tileIds,title)` exports 1–32 unique public works as relative `{dx,dy,type}` items; title/origin plus exact building/asset dependency fingerprints are retained. No inventory, progress, completion, cost, funds or authority are imported. `loadObject(text,world)` checks the target world's content; omit world only for default content. `placeObject(world,object,tileId)` validates all items and executes normal build commands against an atomic candidate. It pays the target definitions' full costs and labor schedules, respects current office/land/terrain/resources, journals commands normally, and applies nothing if any item fails. Content and dependency mismatch returns failure rather than replacing definitions.

## Shipped examples and reproducible checks

- `content/examples/clayworks.json` and `.rmod`: new clay/pottery, clay yard and kiln recipes, fictional historical annotation, workshop office/scenario, embedded original CC0 PNG.
- `content/examples/efficient-clayworks.json` and `.rmod`: depends on `example.clayworks:^1.0.0`, adds roof tiles/roof kiln/cistern and guards field patches that halve clay-yard construction time, reduce cost and increase actual clay output.

```sh
node --test tests/packs*.test.js
```

The example tests read actual archives, construct both original and patched yards, observe different completion times/costs/commodity output, consume those commodities in a further production chain, and save/replay both campaigns. ZIP hostility tests include a valid-CRC forged-size inflation attack, not only renamed JSON. Portable tests exercise real authored state and atomic mod-aware placement. `tests/packs-offline.test.js` uses an esbuild browser bundle with local fflate, launches Chromium with all network requests blocked, reads both ZIP mods and verifies construction, commodity output, save and replay. UI/build ownership remains separate: the offline application entry must import `packs.js` so fflate is bundled locally, never fetched from a runtime CDN.

### Canonical society and logistics integration

Canonical worlds now initialize, advance, validate, save and replay both `society` and `logistics`. Society runs after each day's economic/logistics events, with an exact-deadline no-op fast path that avoids cloning unchanged groups. Its dedicated validator and core authority/labor cross-checks reject forged institutional state. Root authority remains exactly six fields: legal lease/adjudication uses the society module's documented compound fallback. `society.*` and `logistics.*` commands pass their dedicated validators and enter the core journal exactly once. Root cohorts and society groups represent the same people and household grain, not additive stocks. New resource buffers, private non-grain inventories and finite external stock are separate physical stores with reconciled ledgers. See docs/SOCIETY.md and docs/LOGISTICS.md.

## A town with its own government

A pack may hold `government` beside its tables. It has the format of `content/constitutions/constitutions.json`: `format`, `sources` and up to 64 `constitutions`, checked against `constitutions.schema.json` and the rules in `src/polity/check.js`.

- `scenario` names a scenario of the same pack or of one it depends on. `startBCE` must equal that scenario's `startYearBCE`.
- An id, or a scenario and year, that the game already describes is refused. So are sources that nothing cites.
- The whole pack is refused with the first fault, for example `my-town: absent-holder: settled/spend/decide names praetor`.
- Test a file by itself with `node tools/check-constitutions.mjs my-file.json`.

A town without a described road lies three days from Rome by land.
