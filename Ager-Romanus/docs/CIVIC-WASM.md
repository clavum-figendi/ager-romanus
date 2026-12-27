# Civic v7 in WebAssembly

Local civic campaigns start the Rust clock by default. Settings → Advanced → Rust core changes engines during play and persists an explicit choice. If compilation fails, the JavaScript simulation stays active. Shared towns still advance on the server.

## What runs where

The civic module is a hybrid engine. Rust runs the day loop and civic calendar, including hearings, recalls, debts, games deadlines and morale. It computes election turnout and ballot rankings, council support, delegation, scheduling, appraisal, speech and pledge effects, district migration, grain trades, upkeep, harvest, unrest and street distances. See `rust/ager-wasm/src/civic.rs` for the exports.

JavaScript owns the town and supplies the host callbacks. It handles event dispatch, the command interface, case scripts and other government rules, applies effects and builds reports. Inspection, persistence, validation and hashing use the shared JavaScript code. The native CLI does not simulate civic v7 independently.

The browser loads a 28,741-byte module embedded in the script. It avoids fetching or instantiating the 2,305,275-byte combined core for current campaigns. The offline HTML still includes that core for other campaigns. No second town or per-day JSON exchange is needed in local civic play. Rust reuses a numeric ledger and street search buffers. Each cached distance field takes one byte per parcel, with 255 for unreachable. Views into the ledger last only until its next use or memory growth. A host runs one synchronous operation at a time and releases its reference to the town even on error.

## Build and verify

Run from the Ager-Romanus directory with Node 24, dependencies installed and a Rust toolchain supporting edition 2024.

```sh
rustup target add wasm32-unknown-unknown
npm run build:rust -- --wasm-only
node --test tests/civic-wasm.test.js
npm run check:civic -- /path/to/old/Ager-Romanus
npm run bench:civic -- /path/to/old/Ager-Romanus
npm run build
node tests/governed-town.browser.mjs
```

Use `npm run build:civic` for just the small module during development. Rebuild both before release. The comparison path is optional and should point to a separate checkout with its dependencies installed. The audit compares state hashes at days 1, 30, 180 and 360 in all historical and generated openings at seed 240. The tests also exercise commands, campaign recovery, saves and replay across engines. These cover specific campaigns and orders, not every possible playthrough.

## Benchmark

The baseline is e2ee267. Each engine starts from a clone of the same campaign at seed 240 and advances one day per call for 360 days. Cosa uses era 1, Tarraco and Fregellae use era 0. The script rotates the order, warms each engine for one year and takes the median of five further years. It checks final hashes outside the timed section. Measurements are main-thread CPU milliseconds on Node 24.22.3 and exclude loading, cloning, rendering and hashing.

For a fresh Cosa campaign the dedicated module's linear memory grew from 128 KiB to 192 KiB in one year. The combined module started and finished at 1,664 KiB using the same civic code. These are WebAssembly memory buffer sizes. They exclude JavaScript, the browser, code, graphics and native allocations. See [renderer measurements](RENDERING-PERFORMANCE.md) for geometry sizes and picking times.

### Measurements

Each entry is the median of three separate benchmark runs, each reporting its own five-year median. Lower is better.

| Town | Release JS (ms) | Updated JS (ms) | Updated Wasm + JS (ms) | Change from release |
| --- | ---: | ---: | ---: | ---: |
| Cosa | 759.11 | 569.36 | 624.39 | −17.7% |
| Tarraco | 727.65 | 730.28 | 742.29 | +2.0% |
| Fregellae | 633.45 | 518.73 | 475.58 | −24.9% |

The sum of the three median times fell from 2,120.21 ms to 1,842.26 ms (13.1%). The updated JavaScript path took 1,818.37 ms. Most of the gain comes from shared work such as filtering eligible building plots, avoiding unnecessary route plans, and skipping event copies outside inspection. Wasm adds about 10% to the updated JavaScript time in Cosa and saves about 8% in Fregellae. Tarraco varied considerably between runs, with Wasm medians from 565 to 763 ms. A 2% difference there is inconclusive. These measurements do not predict frame rates.

The three runs ended with identical hashes across all engines. The separate campaign audit matched all four checkpoints in 40 of 40 openings. The governed town browser test exercised the engine switch, proposals and votes in both the hosted game and an offline document fixture.
