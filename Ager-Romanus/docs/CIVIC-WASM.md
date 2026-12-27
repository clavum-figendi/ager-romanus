# Civic v7 in WebAssembly

Local play, background rehearsal, the shared server and replay use the Rust civic clock by default. Settings → Advanced → Rust clock lets a local player select the JavaScript clock. Combat, household accounting and routing require WebAssembly even with that switch off.

## What runs where

| Module | Rust responsibilities | Host boundary |
| --- | --- | --- |
| Civic | Day loop, calendar, hearings, recalls, debts, games deadlines, morale, elections, council support, delegation, scheduling, appraisal, speech and pledge effects, districts, grain trade, upkeep, harvest, unrest and service distances | The host supplies records and applies effects in order. |
| Combat | Deployment, pathfinding, movement, combat, ladders, breaches, looting, flight and scoring | The host provides ground, sites, orders and equipment. Watched fights publish a frame per step. Automatic fights cross the boundary at orders and at the end. |
| Households | Census balancing, births, deaths, family splits, wages, taxes, food bids, loans, relief, estate payments, health, migration, spending and per-household distribution | The host supplies society data, handles rents and secured installments between income and bidding, records reports and displays names. |
| Routing | Urban connectivity, paving, patrols, watch coverage, uphill delivery paths and freight prices, capacity, seasons and route selection | The host supplies terrain parcels as visited, validates graph inputs and builds the winning itinerary. |

This is a partial migration. JavaScript still owns the town, creation and content, event dispatch, command handling, case scripts, parts of government, logistics and society, validation, persistence, hashing, rendering, sound, user interface and networking. The native CLI does not run civic v7 independently.

The new simulations are in `rust/ager-core/src`. The standalone modules are compiled from the same Rust sources that native tests exercise. The original civic clock lives in `rust/ager-wasm/src/civic.rs`. The page and its worker bundle the modules for offline play. Each realm compiles them on demand. A running fight owns its own linear memory. A weak reference allows reuse between fights until collection. The routing graph caches only the latest index. Its urban search uses generation stamps, so a five-step delivery does not require clearing an entire town. Costs and predecessors use the original directional tie ordering.

## Reproduce the checks

Run in the Ager-Romanus directory with Node 24, dependencies installed and Rust edition 2024 available. The comparison paths below refer to separate project directories with dependencies installed. Use e2ee267 for the release and fcf5a71 for the previous civic port.

```sh
rustup target add wasm32-unknown-unknown
npm run build:rust -- --wasm-only
(cd rust && cargo test --locked -p ager-core --lib)
node --test tests/civic-wasm.test.js tests/transport-graph.test.js
node tools/check-combat.mjs /path/to/previous/Ager-Romanus
node tools/check-combat.mjs /path/to/previous/Ager-Romanus --bench
node tools/check-routing.mjs /path/to/previous/Ager-Romanus
npm run check:civic -- /path/to/release/Ager-Romanus
npm run bench:civic -- /path/to/release/Ager-Romanus /path/to/previous/Ager-Romanus
node --expose-gc tools/measure-simulation.mjs
npm run build
node tests/governed-town.browser.mjs
```

Use `npm run build:simulation` to rebuild just combat, households and routing. Use `npm run build:civic` for the small clock. Run the full build before release.

## Measurements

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
