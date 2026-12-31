# The engines in Rust

Whatever counts, searches, fights or builds shapes many times over is Rust, compiled to WebAssembly with SIMD. There is one crate, [`rust`](../rust), and one implementation of each rule: no JavaScript twin, no switch, no fallback.

```sh
npm run build:rust              # every engine into src/wasm, or name some: npm run build:rust -- civic street
npm run build:rust -- --plain   # the same engines without SIMD, together in src/wasm/plain.js
npm run test:rust               # native tests
```

Building needs `rustup target add wasm32-unknown-unknown`. The compiled engines are checked in, so playing and building the game need no Rust.

Firefox on 32-bit phones runs WebAssembly without SIMD, and refuses an engine that uses it. The hosted page and its workers fetch `plain.js` there, and only there, before the game’s script. Build both sets whenever an engine changes: `tests/plain-engines.test.js` lets three towns run through a hundred days with either and compares them.

## What each engine does

| Engine | Work | Loaded by |
|---|---|---|
| `civic` | The clock of a governed town: which events fall due, taxes, upkeep, elections, courts, public life | `civic-engine.js` |
| `economy` | Weather, prices, upkeep, courses at sea, the regional exchange, the timeline of events | `economy-engine.js` |
| `households` | Census, budgets, rations, rents and debts of every family | `residents.js` |
| `labor` | Crews, harvests and the threshing floor, day by day | `labor-engine.js` |
| `routing` | Paths through the streets, access, shipping between towns | `routing.js` |
| `combat` | Raids and battles, man by man | `combat.js` |
| `landscape` | Heights, water and shore, the ground’s mesh, trees and corn, picking | `landscape-engine.js` |
| `street` | Houses, stalls, clothes, bodies, heads and animals as meshes | `street-core.js` |
| `relief` | The painted regional map | `relief-kernel.js` |
| `checkpoint` | Compression of saves | `pack-text.js` |
| `region`, `client`, `panel` | Several towns sharing a region: accounts, sessions, the remote view | `region-engine.js`, `client-engine.js`, `panel-engine.js` |

JavaScript keeps what the browser only gives to JavaScript, or what is told rather than counted: the page, WebGL and sound, saving, the records of people and decrees, and the texts and choices of the affairs that come before you.

## How they are put together

* **Each engine is a module of its own,** 1 to 48 KB deflated, carried as text in `src/wasm/*.js`. The page, its workers and the server open them with `src/engine.js`. Nothing is fetched and nothing waits.
* **No copies of the world.** `civic` and `routing` ask the host for the one number they need and hand each effect back in order. The others work on typed arrays in their own memory. A year of play at Cosa, its landscape included, leaves the engines with 2.7 MB in all.
* **Ask for the place first, then make the view.** An engine that grows its memory detaches every view made before: call `…_input(n)`, then `new Float32Array(memory.buffer, at, n)`.
* **The same answer everywhere.** Saves and replays pin hashes of the whole state. Numbers are doubles; rounding happens at the same points and in the same order as the rules were written. Draws come from `random_key.rs`, by name and never by turn, so that looking at something cannot change what follows.
* **An engine imports only its own host functions.** `tools/build-rust.mjs` lists them and refuses anything else.

## What it saves

Milliseconds of one thread, before and after, on the same machine.

| | JavaScript | Rust |
|---|---:|---:|
| Natural ground of Cosa | 53.1 | 8.9 |
| Which parcels a road serves | 91.1 | 0.4 |
| A horse, modelled | 74 | 5.9 |
| A sheep | 39 | 2.4 |
