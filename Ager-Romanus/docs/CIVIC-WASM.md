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
| Economy | Republican and Julian civil dates, local weather and moisture, river levels, deterministic draws, freight legs, housing, workforce, wildlife, market, maintenance, voyage calculations, cohort reconciliation, ration distribution, levy strength, municipal work prices and refunds, delegated options, decree carriers, scene scheduling and fingerprint accumulation | Selects inputs, mutates world records and formats reports |
| Landscape and picking | Settlement elevation, coast and marsh classification, terrain heights, ground colors and patches, regional pathfinding, label placement, overlay classification, Canvas camera math, shoreline tracing, field crew placement, gate selection, civil month chart markers and terrain ray bounds | Supplies map data and regional masks, builds scenes and materials, performs exact triangle tests and draws via Three or Canvas |
| Panel and client | Trade SVG, cargo, route tables, purchase and diplomacy controls, multiplayer panel HTML, handshake decisions, connection state, cancellation, heartbeat eligibility, region headers and numeric route, contract and regional conditions checks | Escapes text, stores credentials, performs fetch and validates detailed records |
| Region | Request routing, regional clock, purchase and proposal decisions, freight payment checks and shipment scheduling | Handles HTTP, authentication, commands and persistent state |

The migration remains partial. JavaScript owns the world, much of generation and content, command handlers, case scripts, parts of government, logistics and society, validation, persistence, canonical object traversal, audio, most UI and browser input. The native CLI cannot run civic v7 independently.

The new simulations are in `rust/ager-core/src`. The standalone modules are compiled from the same Rust sources that native tests exercise. The original civic clock lives in `rust/ager-wasm/src/civic.rs`. The page and its worker bundle the modules for offline play. Each realm compiles them on demand. A running fight owns its own linear memory. A weak reference allows reuse between fights until collection. The routing graph caches only the latest index. Its urban search uses generation stamps, so a five-step delivery does not require clearing an entire town. Costs and predecessors use the original directional tie ordering.

## Reproduce the checks

Run in the Ager-Romanus directory with Node 24, dependencies installed and Rust edition 2024 available. The comparison paths below refer to separate project directories with dependencies installed. The 4.8.1 comparisons below name their own baselines. For the earlier 4.8 labor measurements use f9c4aad for the release and eb3b50b for the previous port. For the earlier measurements use e2ee267 and fcf5a71 respectively.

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

## Journal encoding after d410847

The host now reuses the quoted UTF-16 field names and separators for the two common parcel layouts. It checks the complete key list, reads values in canonical order and sends the same blocks to the Rust fingerprint function. Imported records with other keys still use the general writer.

In an isolated V8 test of five serializations of 9,216 synthetic parcels, median elapsed time over nine measured batches fell from 392 ms to 236 ms. This measures only the writer with a counting sink. It excludes Wasm fingerprint computation, storage, rendering and simulation. The journal timings below predate this change. A full Node journal benchmark and a new distribution build remain outstanding.

## Parcel indexes and sea lanes at 42a30a8

The recovered Rust engines described below were integrated at c88abea. This update adds Wasm sea-lane distances, course reconstruction, herd ecology and water coverage. Rust stores the 38-waypoint distance matrix and adjacency masks in the economy module's existing memory. JavaScript computes great-circle lengths once per edge. All 1,444 ordered port pairs matched the former voyage lengths in days, course names and map coordinates.

The local game and server own their campaigns and route edits through commands. They can reuse the occupied parcel list and road stamp between days. Site categories and housing capacity are recomputed. Construction, demolition, road changes and failed operations invalidate the index. The editor and ordinary callers of advance can replace arbitrary records, so those calls always start fresh.

### CPU time for a simulated year

Node 24.22.3, seed 240, 360 separate one-day steps. Each version ran in three independent processes in rotating order. Medians use 15 timed samples per town after three warmups per process. Totals sum the three medians. Opening and final hashes matched. These are simulation times excluding rendering, journaling and disk access.

| Version and caller | Cosa (ms) | Tarraco (ms) | Fregellae (ms) | Total (ms) |
| --- | ---: | ---: | ---: | ---: |
| Main 9348867 | 336.81 | 275.91 | 294.95 | 907.67 |
| Previous branch 2db3743 | 304.84 | 247.72 | 258.21 | 810.77 |
| Current public API | 275.36 | 223.91 | 242.86 | 742.13 |
| Current private game loop | 217.65 | 183.67 | 201.98 | 603.30 |

The private loop took 25.6% less CPU time across the three towns than 2db3743, including 28.6% less in Cosa. The public API took 8.5% less across the three towns. Both paths use the same Rust rules.

**Local play with crash recovery had a different result.** A separate benchmark of the Cosa year through LocalRecovery with in-memory storage took 614.48 ms on main, 679.82 ms on 2db3743 and 739.54 ms on 42a30a8. This is 8.8% slower than the previous branch. Each version ran two warmups and five measured years in rotating order in one process. The initial checkpoint and replay were outside the timed interval. All journals recovered to the same final state. The cause of the slowdown is unconfirmed. These measurements do not establish an improvement in interactive frame rates.

### Multiplayer and memory

| Version | Two seats, 90 days (ms) | Private view (ms) | Day 360 JS heap (bytes) | Simulation Wasm (KiB) |
| --- | ---: | ---: | ---: | ---: |
| Main 9348867 | 144.317 | 1.721 | 29,534,616 | 640 |
| Previous branch 2db3743 | 129.474 | 1.750 | 29,498,608 | 640 |
| Current private loop | 130.742 | 0.725 | 29,537,288 | 576 |

The regional clock took 1.0% longer than 2db3743 and 9.4% less than main. Private views took 58.6% less than 2db3743. Multiplayer figures are medians of five runs. The memory columns measure a separate single-player Cosa campaign after GC, median of three fresh processes. Wasm saved 64 KiB while the JS heap grew by about 38 KiB over 2db3743. These figures exclude graphics, native engine allocations and checkpoint encoding. Timings on shared hardware vary between runs.

The 40-opening audit drives one private tick per day against batched reference steps. The continuation test compares annual states for ten years in each benchmark town and checks save and replay bytes. Run from this project directory with MAIN and PREVIOUS set to project directories at 9348867 and 2db3743 respectively.

```sh
node tools/check-civic-wasm.mjs "$PREVIOUS" --owned
node tools/check-continued-play.mjs "$PREVIOUS" --decade
node tools/check-sea.mjs "$PREVIOUS"
node tools/bench-isolated.mjs "$MAIN" "$PREVIOUS" --owned
node tools/bench-region.mjs "$MAIN" "$PREVIOUS"
node tools/bench-journal.mjs "$MAIN" "$PREVIOUS"
node --expose-gc tools/measure-simulation.mjs "$MAIN" --daily
node --expose-gc tools/measure-simulation.mjs "$PREVIOUS" --daily
node --expose-gc tools/measure-simulation.mjs . --owned
```

## Cosa and regional accounts after 9348867

A Cosa opening has 9,216 parcels. During a simulation tick, the host now collects occupied parcels once and computes road totals on demand. Outside the tick, commands and the editor still read the live map. The routing engine backs its search grid with 32-parcel strips as they are visited. The roster index checks a person's ID again before reusing a position.

Rust now apportions pending household balances and publishes the four cohort aggregates. Monetary changes use the previous headcount. Stock losses follow ownership, with stable largest-remainder ordering. Rust also sifts the scheduled event queue, decides decree eligibility and costs, checks cancellation rights, audits regional stock and escrow, and selects the reports visible to each administration. The server detaches the view without a JSON round trip and omits duplicate city content before measuring the region size.

Rust builds road animation plans and projects walkers, and renders the price and wetness charts. The host still owns the live world graph, parts of simulation and command execution, Canvas and Three.js drawing, much of the interface, and transport, session and persistence code. This is a mixed implementation.

### Measurements

Node 24.22.3 on a shared machine. Each version ran in three separate processes in rotating order. Each process discarded three warmups per town and timed five runs of 360 individual days from identical opening saves. The table gives median thread CPU milliseconds over 15 runs per town. The total is the sum of those medians. Opening and final hashes matched in all versions.

| Version | Cosa | Tarraco | Fregellae | Total |
| --- | ---: | ---: | ---: | ---: |
| a6b4128 | 564.52 | 523.53 | 555.18 | 1643.23 |
| 61b94d5 | 346.41 | 247.93 | 290.92 | 885.25 |
| 9348867 | 298.44 | 250.68 | 291.92 | 841.04 |
| This build | 286.31 | 254.90 | 228.68 | 769.89 |

Cosa took 4.1% less time than 9348867 and 17.3% less than 61b94d5. The three-town total fell 8.5% and 13.0% respectively. Tarraco took 1.7% longer than 9348867 and 2.8% longer than 61b94d5. Runs varied considerably, including between warm processes. Compare builds within the same run.

| Version | Two seats, 90 days (ms) | Private view (ms) | Cosa JS heap after GC (bytes) | Retained simulation Wasm (KiB) |
| --- | ---: | ---: | ---: | ---: |
| a6b4128 | 119.817 | 3.749 | 28,839,696 | 0 |
| 61b94d5 | 111.699 | 1.250 | 29,365,784 | 768 |
| 9348867 | 106.192 | 1.251 | 29,453,456 | 640 |
| This build | 108.289 | 0.751 | 29,575,992 | 576 |

The two-seat clock took 2.0% longer than 9348867. The private view took 40.0% less time. These medians cover five runs with two deliveries and two expired offers, checking both cities, contract states and balances. Memory is one snapshot at day 360 before checkpoint encoding. The JS heap increased by about 120 KiB over 9348867 while linear memory decreased by 64 KiB. These figures exclude GPU memory and do not establish lower whole-process memory.

For 90 walkers in Cosa, route selection and projection took 24.80 µs per frame previously and 0.80 µs with a precomputed plan. The test compares coordinate checksums in seven measured batches of 5,000 frames. It excludes scene creation, occlusion and painting. This measures only one stage of a frame.

The differential campaign audit compared 40 openings at days 1, 30, 180 and 360. Save continuation and replay matched byte for byte for the three benchmark towns. Routing comparisons covered 250 maps and 2,500 freight queries.

With RELEASE, EARLIER and LAST pointing to project directories at a6b4128, 61b94d5 and 9348867, run

```sh
node tools/check-civic-wasm.mjs "$LAST"
node tools/check-continued-play.mjs "$LAST"
node tools/check-canvas.mjs "$LAST"
node tools/check-routing.mjs "$RELEASE"
node tools/bench-isolated.mjs "$RELEASE" "$EARLIER" "$LAST"
node tools/bench-region.mjs "$RELEASE" "$EARLIER" "$LAST"
node tools/bench-walkers.mjs
for project in "$RELEASE" "$EARLIER" "$LAST" .; do
  node --expose-gc tools/measure-simulation.mjs "$project"
done
```

## Municipal rules and rendering after 61b94d5

The simulation reuses a housing count only inside an advance. Structural changes clear the parcel index. Completion, damage, repair and level changes clear the housing total. An editor or command between calls still gets a fresh count. Urban cells store flags and signed elevation in one 16-bit word alongside the cost, predecessor and generation. Service searches use signed bytes for packed elevations and 16-bit parcel IDs.

The save fingerprint consumes at most 4,096 UTF-16 units per block. The host checks a bounded cache of key layouts against every key before reusing a sort. Rust updates both lanes over the stream. The format, ordering, escapes and checksums stay compatible with existing journals. This checksum is for consistency and provides no authentication.

Canvas town preparation gathers activity sites in one scan, traces the shore in Rust and keeps the nearest 360 candidate fields. Crew coordinates use a packed array. The drawing context consumes path commands directly. Tests cover every 3×3 water mask, including holes and diagonal contacts. The comparison with 61b94d5 found identical paths and crew coordinates in three towns.

Use separate project directories for a6b4128 (RELEASE), dbbc257 (EARLIER) and 61b94d5 (LAST).

```sh
node tools/check-civic-wasm.mjs "$LAST"
node tools/check-continued-play.mjs "$LAST"
node tools/check-canvas.mjs "$LAST"
node tools/check-routing.mjs "$RELEASE"
node tools/bench-isolated.mjs "$RELEASE" "$EARLIER" "$LAST"
node tools/bench-fingerprint.mjs "$LAST"
node tools/bench-region.mjs "$RELEASE" "$EARLIER" "$LAST"
node --expose-gc tools/measure-simulation.mjs
```

At day 360 in Cosa, simulation Wasm memory fell from 768 KiB to 640 KiB. Households and the civic clock each saved one 64 KiB page. The JS heap after collection was 29.49 MB versus 29.38 MB previously. The optional checkpoint codec uses another 448 KiB. These numbers exclude browser and GPU resources.

### Campaign CPU time at 32709e2

Measured with Node 24.22.3. Each round launched each checkout in its own Node process, rotating the order across three rounds. Each town used three warm-up years and five measured years per round, each starting from a fresh clone. Entries are median main-thread CPU milliseconds over 15 samples of 360 individual day advances. The total sums those three medians. Startup, cloning, rendering and verification are excluded. Each version produced the same opening and closing hashes. Earlier tables below used a different benchmark process and should be compared only within each table.

| Town | 4.8.1 a6b4128 | dbbc257 | 61b94d5 | 32709e2 |
| --- | ---: | ---: | ---: | ---: |
| Cosa | 790.87 | 591.40 | 537.21 | 563.69 |
| Tarraco | 745.31 | 519.41 | 522.82 | 454.30 |
| Fregellae | 654.03 | 552.41 | 515.98 | 483.35 |
| Sum of medians | 2190.21 | 1663.23 | 1576.01 | 1501.34 |

The total fell 31.5% from a6b4128, 9.7% from dbbc257 and 4.7% from 61b94d5. Cosa took 4.9% longer than 61b94d5. Samples varied substantially on the shared machine. These results do not establish a frame rate or a speedup for every campaign.

The two-player results varied with machine load. In one run the 90-day regional clock took 191.56 ms against 223.91 ms at 61b94d5, while a private view took 3.19 ms against 2.50 ms. In a repeat after the test workers exited, the clock took 162.35 ms against 158.73 ms and a view took 2.25 ms against 2.50 ms. Treat the direction of these differences as inconclusive. The fingerprint microbenchmark also reversed direction under heavy load. Three repeats after the tests had finished took 20–28 ms per world versus 28–36 ms previously.

All 40 campaign openings matched 61b94d5 at days 1, 30, 180 and 360. Day-180 saves and replays for the three benchmark towns continued to the same day-360 bytes. The Canvas comparisons checked 2,449 path commands and 216 crew positions. Routing checks matched 250 generated urban maps and 2,500 freight queries against a6b4128.

## 4.8.1 integration and performance at 61b94d5

Run from the merged checkout with Node 24 and separate project directories for a6b4128 (4.8.1), de53dcd (earlier Wasm) and dbbc257 (last Wasm). The 4.8.0 and 4.8.1 release simulation sources are identical. The new upstream code changes presentation, credits and packaging.

```sh
node tools/check-civic-wasm.mjs "$RELEASE"
node tools/check-continued-play.mjs "$RELEASE"
node tools/check-trade.mjs "$LAST"
node tools/bench-ground.mjs "$LAST"
node tools/bench-civic.mjs "$RELEASE" "$EARLIER" "$LAST"
node tools/bench-logistics.mjs "$RELEASE" "$EARLIER" "$LAST"
node tools/bench-region.mjs "$RELEASE" "$EARLIER" "$LAST"
for project in "$RELEASE" "$EARLIER" "$LAST" .; do
  node --expose-gc tools/measure-simulation.mjs "$project"
done
```

The civic benchmark rotates the four engines. Each sample advances a fresh clone 360 times, one day per call. Cloning, startup and final hashing are outside the timer. Each run checks every final hash and takes five samples after a warm-up. The figures below are main-thread CPU milliseconds on Node 24.22.3. The campaign rows use the median per town across three runs on a shared machine. The regional rows use one benchmark run with five timed samples after warm-up. The private view measurement batches 16 alternating host and guest requests. It excludes network I/O.

| Workload | 4.8.1 | de53dcd | dbbc257 | Merged |
| --- | ---: | ---: | ---: | ---: |
| Cosa | 817.24 | 603.25 | 534.28 | 547.81 |
| Tarraco | 888.86 | 522.66 | 527.56 | 425.85 |
| Fregellae | 731.03 | 578.31 | 655.61 | 542.68 |
| Sum of campaign medians | 2437.13 | 1704.22 | 1717.45 | 1516.34 |
| Regional clock, 90 days | 216.703 | 266.430 | 262.804 | 194.387 |
| One private view | 7.286 | 5.816 | 5.620 | 2.493 |

The sum of campaign medians fell 37.8% against 4.8.1, 11.0% against de53dcd and 11.7% against dbbc257. Cosa alone was 2.5% slower than dbbc257. The combined result was faster than both ports in each of the three runs, with merged sums ranging from 1,516 to 1,864 ms. Individual towns were more variable. The runs used Linux CPU affinity 3,4 and shared the machine with other checks. These figures describe simulation CPU time and cannot predict frame rate.

For the same Cosa opening at day 360 after GC, retained Wasm linear memory fell from 1,024 KiB to 768 KiB. The earlier Wasm port used 960 KiB. The release's JavaScript simulation used no Wasm pages for this workload. These figures exclude the host heap, graphics and compiled code. In the same run the JS heap used 28.78, 29.33, 29.41 and 29.38 MB respectively in release, earlier, last and merged order. These are single snapshots after forced GC, including loaded modules, and cannot establish peak or browser memory use. The optional checkpoint codec adds 448 KiB.

The freight graph now excludes one-way haul origins when both endpoints are regional. A route starting at a store or estate still uses the complete graph. The solver stores urban parcel IDs in 16 bits, retains full-width costs, and reserves space for weighted results once. Routing accounted for the entire 256 KiB reduction. Building scans also compute the road signature, which expires when a building or road changes and at the end of advancement. The server clones only one public response before redacting the client's city.

The building index retains candidate houses and work sites during advancement. Each refresh still reads current comfort, condition and completion. A wildlife group can reach at most thirteen parcels, so a radius-two search in row order preserves its original random target. Monthly inventory reconciliation counts all three stored resources in one pass. In Fregellae at day 90, 100 commodity reconciliations took about 4 ms versus 153 ms in dbbc257, and 16 regional plans took about 4 ms versus 81 ms. These are medians of seven timed batches after two warm-ups. On this host the shortest batches approached CPU timer resolution.

All 40 openings matched 4.8.1 at days 1, 30, 180 and 360. For Cosa, Tarraco and Fregellae, the merged code loaded 4.8.1 day-180 saves and replays. After another 180 days the saves and replays matched the release byte for byte. Comparisons against dbbc257 matched 16 full trade panels, graphs and local and regional route selections. On 102 synthetic maps the ground survey matched every parcel. For the 96 and 128 square maps, median CPU time went from 33.21 to 1.33 ms and 67.14 to 2.35 ms respectively. Cloning is excluded and short surveys are measured in batches of 12.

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
