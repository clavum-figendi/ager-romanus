# Parent integration receipt — frontier economy v1 READY

Owned files only: `src/frontier-economy.js`, `src/frontier-economy-ui.js`, `tests/frontier-economy.test.js`, this receipt. No sim.js/main.js/logistics/content/manifests/released artifacts edited. **Core/UI hookup remains parent-owned; module tests do not claim native save/replay integration before those hooks.**

## Exact sim hooks

Exports from `./frontier-economy.js`:

```js
ECONOMY_REVISION // 'frontier-economy-v1'
validateEconomyOptions(options)
initializeEconomy(w)
validateEconomyCommand(w,c) // {ok:true} or {ok:false,code,message}
executeEconomyCommand(w,c)  // no journal write: parent owns journal
advanceEconomy(w)          // once/day, AFTER w.day is incremented
validateEconomy(w)         // throws on invalid closed schema or stock/cash mismatch
```

1. Import these. Add `economyRevision` to `createWorld` option whitelist and call `validateEconomyOptions(options)`.
2. Near final new-world initialization, before return, persist the option only when present and initialize:
   ```js
   if(Object.hasOwn(options,'economyRevision')) w.options.economyRevision=options.economyRevision;
   initializeEconomy(w);
   ```
   Initialization requires day zero and at least 600 treasury coins. It transfers those coins into the pilot operating purse, not fresh money. Pilot seed/feed, established perennials, livestock, vessels and remote market capital are explicitly authored opening endowments, not copied existing stocks.
3. In `validate`, BEFORE generic `syntax`, delegate:
   ```js
   if(type.startsWith('economy.')) {
     const r=validateEconomyCommand(w,c); return r.ok?null:r;
   }
   ```
4. In `command`, after normal validation and cloning, before generic switch:
   ```js
   if(c.type.startsWith('economy.')) {
     const r=executeEconomyCommand(w,c);
     if(r.ok) w.journal.push({day:w.day,command:c});
     return r;
   }
   ```
5. In shared `closeDay`, immediately AFTER `w.day=c.day`, call `advanceEconomy(w)`. It accepts exactly one-day increments; event inspection and regular advance must share this path. Do not run on construction or load.
6. `validateSchema`: add `economy` to root OPTIONAL fields. Add `economyRevision` to options OPTIONAL fields in BOTH world schema and replay schema; call `validateEconomyOptions` on both. Call `validateEconomy(w)` from `validateWorld` (absent revision forbids an economy field, otherwise validates all nested authority).
7. Never initialize during Continue/load/replay import; imported state is already authoritative. Replay reconstruction passes the persisted option through `createWorld`. No content hash/version changes required.

## Exact UI hookup

From `./frontier-economy-ui.js` import `economyPanel` and `bindEconomyForms`.

- New campaign checkbox **unchecked by default**, labelled “Supplementary food & navigation pilot (new campaign only)”. Only when checked pass `rules.economyRevision=ECONOMY_REVISION` to createWorld. Old rule defaults, Continue and imported worlds remain untouched.
- Append `economyPanel(w)` to the ordinary resource panel or expose it as its own dedicated panel. It returns empty HTML when absent. All actions are real `economy.*` forms, not just catalogue descriptions.
- Bind ONCE: `bindEconomyForms(issue,notify)` using the same command issue and notification callbacks as logistics. The returned command goes through normal sim journaling, not direct UI mutation. It includes explicit parser types so `riverboat` and `coaster` remain string IDs.
- If multiplayer options are closed elsewhere, either propagate and persist this option end-to-end or reject it explicitly. Do not silently strip this profile. No multiplayer claim is made by these standalone modules.

## Geography coordination

The profile is **Cosa `cosa-218` = coastal only**, **actual `w.geography.atlasId === 'ostia-castrum'` = river only**, all others including **Fregellae = inland, no pilot navigation**. Navigation also requires a REAL completed, positive-condition landing and existing route **7**, positive condition, open/not closedUntil, matching **sea for Cosa / river for Ostia**. The parent's Cosa landing at 24,22 and sea route 7 therefore satisfy the gate. Navigation is not inferred from a settlement label. Incomplete landing, route closure, wrong route type, drought, storm and seasonal changes are causal gates, rechecked before arrival/subsequent legs.

Route stages are explicitly schematic, not newly invented geographic ports: river town/towpath junction/home; coast roadstead/intermediate coastal call/home. Upstream legs take four days, downstream two; coaster legs three. Sale cargo physically leaves home immediately; imported goods leave the finite remote seller immediately; neither credits the receiving store before arrival. Buyer cash is escrowed until arrival, freight is transferred into the carrier purse, and boats remain occupied through real return stages. A closure holds cargo, retaining stock and escrow; it never teleports or duplicates it.

## Actual playable chains

- Cereals/beans: finite seed → growing plot → finite manure tending → mature harvest → home stock. Emmer then thresh/dehusk → cleaned emmer → mill → flour → bake → bread → consumption. Barley flour and beans consumption are separate paths.
- Established vines/olives: annual tending → grapes/olives harvest → finite-input fermentation/pressing jobs → wine/oil → consume or sell.
- Calendar matches the existing idealised **March year**, not an invented second autumn year: cereals sow 211–270 and harvest next summer (barley day100/emmer120); beans 241–270 or331–359 and harvest110; perennial tending begins0–60, grapes215/olives275. No fabricated previous-year cereal work at day zero.
- Finite sheep/goats/pigs/cattle: actual hay/barley → ten-day feeding job → milk/manure → milk+salt cheese; annual shearing in days120–210 → wool. Slaughter permanently debits surviving animals into meat; slaughter is blocked while a committed feeding cycle exists. No free replacement animals or unexplained births.
- Fishing: finite 180-unit ground → reserved vessel/catch → offshore cargo → landing after two navigable days → fresh fish or salt+fish preservation → consume/sell. Ground does not magically refill.
- Immediate food service and standing daily ration debit actual pilot stores and increment a dedicated consumed-food ledger; no double-credit to released grain rations. Empty stores cannot feed anyone.

All goods have initial/produced/used/eaten/current/transit conservation assertions; cash includes reserved trade escrow, finite markets, freight, seller proceeds. Closed schemas, immutable commodity/recipe references, bounded work/mission arrays, unique cross-referenced IDs, crop timers and animal/fish conservation are validated.

## Evidence and scope

Accessible primary sources retrieved and inspected: Cato *On Agriculture* 1.3 (estate access near sea/navigable stream/road), 30–37 (fodder, manure, seasonal work; grinding and buying salt fish), Varro I.28–34 (seasonal divisions and agricultural work), II (species and milk/cheese/wool). Public-domain English pages are linked in the panel with chronology and prescriptive/elite-source limitations.

Accessible French Ministry of Culture archaeological account retrieved and inspected: Arles-Rhône 3 inland cargo barge, 31m×3m, limestone cargo; supports river freight qualitatively but is Imperial Gaul, not Republican Ostian vessel specifications. Cosa harbor/fishery excavation report (1979) publicly searchable abstract supports fish-product/wine exchange and Sestius amphorae; **later Republican evidence is explicitly NOT presented as proof of mature installations already present in 218 BCE**. An initially attempted Ostia webpage returned HTTP465 and was replaced by the accessible Ministry source. No paid services used.

This is a **supplementary municipal pilot**, not a rewrite of existing estates' grain, shared crop calendar, existing herds or aggregate population diet. Dedicated pilot plots/vessels/stores are represented in this panel, not retroactively placed on pre-existing parcel/title inventories. No spoilage, fuel/water/work-hour accounting, detailed nutrition, animal fertility/age/sex, historical fishing quotas or measured ancient yield/capacity claims. Numerical parameters, finite opening endowments and stages are disclosed as balancing abstractions. Exact old content remains unchanged.

## Verification

Headless only; no browser concurrency or browser claim. `node --test tests/frontier-economy.test.js` exercises 12 tests. Final combined run was **28 passed, zero failed**:

```
node --test tests/frontier-economy.test.js tests/sim-persistence.test.js tests/legal-population.test.js
```

Module tests cover actual multi-stage lifecycles, finite seed/feed/fish/stock/cash, mature-season gating, delayed arrivals, held intermediate legs, boat return, no duplicate arrival, real landing/open route dependencies, denied inland navigation, schema/cross-reference tampering, JSON pending-state restoration and deterministic command/day replay. They also prove rendering is read-only. Existing native persistence and released contracts-v1 exact initial/day90 hash tests passed unchanged.

**Parent final acceptance still needed after hooks:** native `saveWorld/loadWorld` and `exportReplay/playReplay` for opted-in Cosa and Ostia, explicit opt-in UI, real forms/browser run and packaged artifact. Native released save/replay tests were exercised, but module JSON tests are not mislabeled as native opted-in save verification.
