# Civic v7 in WebAssembly

Local play, background rehearsal, the shared server and replay use the Rust civic clock by default. Settings → Advanced → Rust clock lets a local player select the JavaScript clock. Combat, household accounting, routing, field work, construction allocation and checkpoint compression require WebAssembly even with that switch off.

## What runs where

| Module | Rust responsibilities | Host boundary |
| --- | --- | --- |
| Civic | Day loop, calendar, hearings, recalls, debts, games deadlines, morale, elections, council support, delegation, scheduling, appraisal, speech and pledge effects, districts, grain trade, upkeep, harvest, unrest and service distances | The host supplies records and applies effects in order. |
| Combat | Deployment, pathfinding, movement, combat, ladders, breaches, looting, flight and scoring | The host provides ground, sites, orders and equipment. Watched fights publish a frame per step. Automatic fights cross the boundary at orders and at the end. |
| Households | Census balancing, births, deaths, family splits, wages, taxes, food bids, loans, relief, estate payments, health, migration, spending and per-household distribution | The host supplies society data, handles rents and secured installments between income and bidding, records reports and displays names. |
| Routing | Urban connectivity, paving, patrols, watch coverage, uphill delivery paths and freight prices, capacity, seasons and route selection | The host supplies terrain parcels as visited, validates graph inputs and builds the winning itinerary. |
| Labor | Crew priority, tie breaking, festival reservations, sowing calendar, physical seed use, field work, forecasts and harvest quantities | The host supplies projects and estate records, tracks crop changes and books produce and taxes. |
| Checkpoint | Streaming 15-bit LZW compression and decompression, including dictionary resets | The host escapes non-Latin characters, transfers text in blocks and manages storage and journal recovery. |

Rust also controls the civic day sequence. It drains due events, places harvest relative to those events, then calls the appropriate daily systems in order. The host still implements individual event handlers and several of the systems.

| Additional module | Rust responsibilities | Host boundary |
| --- | --- | --- |
| Economy | Republican and Julian civil dates, local weather and moisture, river levels, market, maintenance and voyage calculations | Selects inputs, mutates world records and formats reports |
| Landscape and picking | Terrain heights, ground colors and patches, regional pathfinding, label placement, overlay classification, Canvas camera math and terrain ray bounds | Supplies map data and regional masks, builds scenes and materials, performs exact triangle tests and draws via Three or Canvas |
| Panel and client | Multiplayer panel HTML, handshake decisions, connection state, cancellation, heartbeat eligibility and region header checks | Escapes text, stores credentials, performs fetch and validates detailed records |
| Region | Request routing, regional clock and shipment scheduling | Handles HTTP, authentication, commands and persistent state |

The migration remains partial. JavaScript owns the world, generation and content, command handlers, case scripts, parts of government, logistics and society, validation, persistence, hashing, audio, most UI and browser input. The native CLI cannot run civic v7 independently.

The new simulations are in `rust/ager-core/src`. The standalone modules are compiled from the same Rust sources that native tests exercise. The original civic clock lives in `rust/ager-wasm/src/civic.rs`. The page and its worker bundle the modules for offline play. Each realm compiles them on demand. A running fight owns its own linear memory. A weak reference allows reuse between fights until collection. The routing graph caches only the latest index. Its urban search uses generation stamps, so a five-step delivery does not require clearing an entire town. Costs and predecessors use the original directional tie ordering.

## Reproduce the checks

Run in the Ager-Romanus directory with Node 24, dependencies installed and Rust edition 2024 available. The comparison paths below refer to separate project directories with dependencies installed. For the 4.8 measurements use f9c4aad for the release and eb3b50b for the previous port. For the earlier measurements use e2ee267 and fcf5a71 respectively.

```sh
rustup target add wasm32-unknown-unknown
npm run build:rust -- --wasm-only
(cd rust && cargo test --locked -p ager-core --lib)
node --test tests/civic-wasm.test.js tests/transport-graph.test.js tests/agriculture-work.test.js tests/pack-text.test.js tests/local-recovery.test.js
node tools/check-labor.mjs /path/to/release/Ager-Romanus
node tools/bench-checkpoint.mjs /path/to/release/Ager-Romanus
node tools/check-combat.mjs /path/to/previous/Ager-Romanus
node tools/check-combat.mjs /path/to/previous/Ager-Romanus --bench
node tools/check-routing.mjs /path/to/previous/Ager-Romanus
npm run check:civic -- /path/to/release/Ager-Romanus
npm run bench:civic -- /path/to/release/Ager-Romanus /path/to/previous/Ager-Romanus
node --expose-gc tools/measure-simulation.mjs
npm run build
node tests/governed-town.browser.mjs
```

Use `npm run build:simulation` to rebuild the eleven standalone modules. Use `npm run build:civic` for the small clock. Run the full build before release.

## 4.8.0 calendar, weather and regional pass

The following measurements refer to d569665. Use the release at f9c4aad and the prior port at de53dcd, each in a separate directory.

```sh
node tools/check-almanac.mjs /path/to/prior/Ager-Romanus
node tools/check-panel.mjs /path/to/prior/Ager-Romanus
node tools/bench-civic.mjs /path/to/release/Ager-Romanus /path/to/prior/Ager-Romanus
node tools/bench-region.mjs /path/to/prior/Ager-Romanus
node --expose-gc tools/measure-simulation.mjs
```

The campaign audit matched all 40 openings at days 1, 30, 180 and 360 against the release. Separate comparisons matched 52,702 civil dates, 54,796 daily weather, river and moisture records and 25 multiplayer panel variants against the prior port.

The table gives the last run with browser tests stopped, on Node 24.22.3. Each cell is median main-thread CPU milliseconds for 360 single-day advances across five timed samples after warm-up. The benchmark rotates engine order, excludes setup and hashing and checks the final hash every time.

| Town | Release | Prior port | d569665 |
| --- | ---: | ---: | ---: |
| Cosa | 913.63 | 739.93 | 677.16 |
| Tarraco | 690.78 | 536.94 | 559.75 |
| Fregellae | 857.48 | 578.58 | 712.33 |
| Sum of medians | 2461.89 | 1855.45 | 1949.24 |

The sum fell 20.8% against the release and rose 5.1% against the prior port. Fregellae accounts for the largest regression. The two-seat shared campaign took 205.89 ms compared with 194.17 ms previously for 90 days with two deliveries and two expirations. All regional hashes matched. Timings varied on the shared host. Earlier regional runs ranged from 2% faster to 6% slower without browser load. Treat small differences cautiously.

At day 360 in Cosa the retained simulation linear memories totaled 1,024 KiB, up from 960 KiB. The economy module accounts for 64 KiB. Routing used 512 KiB, households and the civic clock each used 192 KiB and labor used 64 KiB. Loading the checkpoint codec adds 448 KiB. These measurements exclude JS heap, graphics, browser memory and compiled code. See [renderer measurements](RENDERING-PERFORMANCE.md) for the separate graphics results.

## Earlier 4.8.0 labor and checkpoint measurements

The day opens with one construction allocation. Field work and the construction dispatcher use the same reservation. A differential test compares 10,000 seasonal forecasts and 500 construction queues against 4.8.0. The queue uses inline storage for up to 128 sites and grows on demand.

Cosa at day 360 retained 960 KiB of simulation linear memory, including 64 KiB for the new labor module. The previous build used 896 KiB without that module. Each context that packs or unpacks a snapshot allocates another 448 KiB for the codec. Its dictionary and transfer buffers have fixed capacity regardless of save size. These figures exclude JavaScript strings and objects, compiled code, graphics and browser overhead.

The checkpoint benchmark uses a day-30 Cosa campaign, seed 240, era 1, with a current and a backup snapshot in an in-memory storage adapter. It checks packed text equality and verifies the recovered world hash. A 1,870,878-character Latin-1 snapshot compressed to 119,112 characters with both implementations. A checkpoint still validates its round trip. Recovery considers one candidate at a time and reuses its validated world for journal replay. If replay fails, it reloads the unmodified snapshot.

### Checkpoint CPU time

Results are main-thread CPU milliseconds on Node 24.22.3. Each comparison alternates engine order and takes the median of five timed samples after warm-up. Tables show the median across three runs on a shared machine. Browser storage I/O and rendering are excluded.

| Operation | 4.8.0 | This branch | Time saved |
| --- | ---: | ---: | ---: |
| Pack | 83.93 | 31.99 | 61.9% |
| Unpack | 25.23 | 15.99 | 36.6% |
| Checkpoint | 550.18 | 358.28 | 34.9% |
| Recover | 1,155.53 | 510.45 | 55.8% |

### Campaign CPU time on 4.8.0

Each sample advances a cloned town by 360 one-day calls. The comparison rotates the order of all three engines, warms up for a year, and takes five samples per engine. Times are medians across three runs in main-thread CPU milliseconds. Seed 240, Cosa era 1, the other towns era 0. All engines finished with matching hashes. Timings varied across runs, so small differences are inconclusive. These measurements exclude rendering, initialization, cloning and checksums.

| Campaign | 4.8.0 | eb3b50b | This branch | Change vs 4.8.0 |
| --- | ---: | ---: | ---: | ---: |
| Cosa | 1,078.67 | 966.64 | 774.59 | -28.2% |
| Tarraco | 1,071.93 | 773.30 | 706.99 | -34.0% |
| Fregellae | 847.55 | 800.49 | 796.99 | -6.0% |
| Sum of medians | 2,998.15 | 2,540.43 | 2,278.57 | -24.0% |

## Earlier measurements through eb3b50b

The six combat comparisons check 8,278 ticks including positions, random state, orders, attacks, ladder and gate states, events, loot, casualties and outcomes. Route comparisons cover 250 generated maps and 2,500 freight requests. The campaign audit checks the starting state and days 1, 30, 180 and 360 for 40 openings at seed 240. These are regression samples. They do not exhaust every combination of orders.

For Cosa at seed 240, era 1, day 360 after forced garbage collection, the simulation instances retained 896 KiB of linear memory. Routing accounted for 512 KiB, households 192 KiB and the clock 192 KiB. Before compacting urban search records, reducing stack reservations and allowing battle memory to be reclaimed, the same measurement was 2,752 KiB. This is a comparison within this migration. It excludes the JavaScript heap, compiled code, graphics, workers and browser overhead. Peak usage during a battle is higher. See [renderer measurements](RENDERING-PERFORMANCE.md) for geometry sizes and picking times.

### Campaign CPU time

One sample covers 360 individual days in a fresh clone of the same opening. The benchmark rotates the order, warms each engine for one year and measures five more years. The table gives the median of three separate runs of that benchmark, in main-thread CPU milliseconds on Node 24.22.3. It excludes startup, cloning, rendering and hashing. Seed 240, Cosa era 1, Tarraco and Fregellae era 0. All three engines returned the same final state in every run.

| Town | Release e2ee267 | Previous fcf5a71 | New | Change from previous |
| --- | ---: | ---: | ---: | ---: |
| Cosa | 1,045.97 | 783.06 | 814.62 | +4.0% |
| Tarraco | 874.15 | 738.28 | 557.50 | −24.5% |
| Fregellae | 718.65 | 637.46 | 650.91 | +2.1% |
| Sum of medians | 2,638.77 | 2,158.80 | 2,023.03 | −6.3% |

The total fell by 23.3% against the original release. Tarraco accounted for the improvement against the previous branch. Cosa and Fregellae had higher median times than that branch. Run-to-run variability is appreciable. For example, the new Cosa results ranged from 678 to 886 ms. A small difference here should be treated cautiously. These timings cannot predict frame rate.

### Automatic combat CPU time

The combat benchmark measures setup from a prepared plan and resolution, including crossing the Wasm boundary. It uses one warm-up and the median of nine runs per scenario, alternating the order. The comparison uses the previous branch's JavaScript combat implementation.

| Scenario | Previous ms | New ms | Speedup |
| --- | ---: | ---: | ---: |
| Cosa, defended wall | 491.33 | 179.99 | 2.73× |
| Tarraco, sea raid | 495.32 | 127.99 | 3.87× |
| Fregellae, camp | 267.45 | 56.00 | 4.78× |
| Generated colony, field | 495.81 | 129.43 | 3.83× |
| Cosa, ladders allowed | 291.93 | 127.99 | 2.28× |
| Cosa, gates open | 279.84 | 115.34 | 2.43× |
