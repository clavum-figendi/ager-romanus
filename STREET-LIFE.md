# Street life · merge guide

This branch is based on `main` at `3942a56`. It changes the game sources under `Ager-Romanus/`. The root website, server client, historical downloads and staged HTML still show the last release. Use `npm start` in the project directory to see this change.

![A walker passing the temple beside a painted house in Cosa](previews/street-life-temple.jpg)

The images here are captures of the WebGL renderer at 960 × 540 with the high detail path enabled. The compact town in the market close-up uses the deterministic test world. The temple and evening market use Cosa 218.

## Integrate from a clean checkout

Start at the repository root. Check the commits on both sides before resolving any conflicts.

```sh
git fetch origin main feat/street-life
git switch -c integration/street-life origin/main
git log --oneline --left-right HEAD...origin/feat/street-life
git merge --no-ff origin/feat/street-life
cd Ager-Romanus
npm ci
rustup target add wasm32-unknown-unknown
```

If branches overlap, keep the latest simulation, save and replay rules from main. Preserve its other Rust build targets and register `street` alongside them. Reconcile renderer lifecycle and sound routing in source first. Regenerate the two JS payloads below if their inputs changed. Never merge base64 strings by hand.

```sh
node tools/build-simulation.mjs --street-only
node tools/build-street-media.mjs
node tools/build-credits.mjs
git diff --stat
(cd rust && cargo test --locked -p ager-core)
npm run validate
node --test tests/street-life.test.js tests/scene-geometry-budget.test.js tests/scene-walk.test.js tests/hosted-build.test.js tests/credits.test.js
npm run build
npm run build:hosted -- dist/hosted
```

The full Rust build is `npm run build:rust -- --wasm-only`. It also regenerates unrelated modules. Review any compiler changes before including generated files. The street module was built with Rust 1.101.0, tested with Node 24, and reproduced by that full build.

## Check the experience

Run `npm start` in one terminal. From the same directory in another terminal, with Playwright Chromium installed, run the following.

```sh
node tests/walk.browser.mjs
node tools/bench-street.mjs auto cosa-218
```

For an installed browser, use `CHROME_PATH=/path/to/chromium node --import ./tools/playwright-system-chrome.mjs tests/walk.browser.mjs`. The benchmark reads `CHROME_PATH` directly. It accepts `SOFTWARE=1` to force SwiftShader. It times intervals between submitted frames during a continuous walk and turn, including GPU backpressure and the existing 30 fps cap. It also checks resolution recovery and cleanup. The benchmark isolates the renderer, so test a running game on target hardware as well.

1. Enter Cosa 218, switch to walking by the forum, then turn toward the market and temple. Check painted doors, roof trim, hanging signs, textiles and wares at eye level. Walk past people and look back to check silhouettes, shadows and the transition between near and distant figures.
2. With time running and ambience enabled, listen by a stall or a well. Turn as a cart passes. Nearby sounds should follow the listener, leave gaps and stop indoors, at night or on pause. Other ambient layers have their own rules.
3. Check daylight, rain, evening, photo mode, return to the map and a second walk. Explicit Low skips the new street batch and close company. Automatic software rendering keeps a smaller neighbourhood and lowers resolution while moving.
4. Run `npm test` before landing. The source archive test now checks the new assets and includes two guides already present on main, `CIVIC-WASM.md` and `RENDERING-PERFORMANCE.md`. The existing `tests/building-index.test.js:20` expects housing capacity 504 and gets 476 on both this branch and untouched `3942a56`. Track that simulation discrepancy separately.

Open the integration PR against main after review. If preparing a release, use the project's `npm run stage` only after integration. It updates the tracked offline, server and hosted copies together. For a test build, the explicit `dist/hosted` destination above keeps the published tree intact.

![Painted amphorae, woven stall valances and produce in a market](previews/street-life-market.jpg)

## How the detail is bounded

- `rust/ager-core/src/street.rs` builds nearby goods, signs, vegetation and stones in deterministic parcel frames. `src/street-detail.js` collects the closest sites first, calls the independent Wasm module and uploads one indexed mesh. It reuses buffers and rebuilds on parcel or landscape changes. The limit is 24,000 vertices on economy and 60,000 on high. The economy ground texture is generated once per walk renderer.
- The existing Three.js renderer handles camera, light, animation, distant scenery and the map. Close people draw from two portrait sheets, shaped hair, fitted clothing and instanced poses. The new batch has no save data, collision rules or simulation ticks.
- `assets/street/` contains the five new masters, 642,410 bytes total. The build stores the two WebP sheets and three MP3 effects in the existing lazy media system. The hosted version fetches content-addressed files on demand. The offline build packages its sound companion alongside the HTML. Keep those two files together.
- The 64 × 64 map budget test submitted 149,599 triangles against its 150,000 limit. That test counts map geometry. Street costs vary with view direction and visible people. Hardware frame rates and phone thermals still need measurement.

![A child at the edge of the market in evening light](previews/street-life-stalls.jpg)

## Local performance check

I ran the benchmark above on each source tree with the same seed, 960 × 540 viewport, automatic quality and software-only Chromium. These are single runs on a shared four-core cloud machine. Other build work overlapped, and the camera moved and turned in real time, so individual frames are not paired.

| Cosa 218 on SwiftShader | Main 3942a56 | Street life |
| --- | ---: | ---: |
| Initial triangles | 362,830 | 216,094 |
| Initial draw calls | 124 | 151 |
| Buffer at rest | 1200 × 675 | 960 × 540 |
| Buffer in motion | 1200 × 675 | 739 × 415 |
| Measured intervals | 43 | 102 |
| Median interval | 1,025.5 ms | 426.2 ms |
| 95th percentile | 1,410.1 ms | 547.2 ms |

Software rendering remains slow even with fewer triangles and lower pixel cost. The added materials and details cost some draw calls. Automatic quality recovers its still resolution when motion ends. Ultra and photo mode keep their regular resolution.
