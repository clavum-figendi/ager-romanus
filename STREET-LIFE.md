# Street life · merge guide

`feat/street-life` includes `main` through `e962097` (4.9.0). Merge commit `62d8bd0` reconciles the original street work with the newer map cache, visibility layers, picking and adaptive graphics. It changes the game sources under `Ager-Romanus/`. The root website, server client, historical downloads and staged HTML still show the last release. Use `npm start` in the project directory to see this change.

![A walker passing the temple beside a painted house in Cosa](previews/street-life-temple.jpg)

The three original town views use the WebGL renderer at 960 × 540 on the high detail path. The compact town in the market close-up uses the deterministic test world. The temple and evening market use Cosa 218.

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
node --test tests/street-figures.test.js tests/street-performance.test.js tests/pace.test.js tests/street-life.test.js tests/scene-geometry-budget.test.js tests/scene-walk.test.js tests/hosted-build.test.js tests/credits.test.js
npm run build
npm run build:hosted -- dist/hosted
```

The full Rust build is `npm run build:rust -- --wasm-only`. It also regenerates unrelated modules. Review any compiler changes before including generated files. The street module was built with Rust 1.101.0 and Node 24. Two consecutive street-only builds gave identical output. The street payload uses raw DEFLATE before base64 encoding. Keep the matching loader in `src/street-core.js` and the existing fflate dependency in both the page and the sculpting worker.

## Check the experience

Run `npm start` in one terminal. From the same directory in another terminal, with Playwright Chromium installed, run the following.

```sh
node tests/walk.browser.mjs
ANIMATE=1 node tools/bench-street.mjs auto cosa-218
```

For an installed browser, use `CHROME_PATH=/path/to/chromium node --import ./tools/playwright-system-chrome.mjs tests/walk.browser.mjs`. The benchmark reads `CHROME_PATH` directly. It counts renderer submissions with one frame in flight, including the GPU fence and the display refresh. It reports mean fps, median and 95th-percentile frame times, CPU submission time, graphics level, backing resolution, GPU name and character shapes prepared before first use. Animation is optional. The simulation does not advance in this test.

### Hardware check before claiming 30 fps

Run with a hardware-accelerated browser and a visible foreground tab on the target machine. Record the adapter, driver, level changes, start and moving dimensions, average fps and 95th percentile. Check a second town and a busy save in the game as well. A 33.4 ms 95th percentile allows one 30 Hz refresh interval plus rounding.

```sh
HEADED=1 REQUIRE_GPU=1 ANIMATE=1 WIDTH=1920 HEIGHT=1080 SAMPLES=600 MIN_FPS=30 MAX_P95_MS=33.4 node tools/bench-street.mjs auto cosa-218
HEADED=1 REQUIRE_GPU=1 ANIMATE=1 WIDTH=1920 HEIGHT=1080 SAMPLES=600 MIN_FPS=30 MAX_P95_MS=33.4 node tools/bench-street.mjs ultra tarraco-218
```

`REQUIRE_GPU=1` rejects missing or known software renderer names. Verify the adapter in the log. `SOFTWARE=1` forces SwiftShader for comparison. Automatic quality uses the existing adaptive levels. Ultra fixes the highest level throughout the run.

1. Enter Cosa 218, switch to walking by the forum, then turn toward the market and temple. Check painted doors, roof trim, hanging signs, textiles and wares at eye level. Walk past people and look back to check silhouettes, shadows and the transition between near and distant figures.
2. With time running and ambience enabled, listen by a stall or a well. Turn as a cart passes. Nearby sounds should follow the listener, leave gaps and stop indoors, at night or on pause. Other ambient layers have their own rules.
3. Check daylight, rain, evening, photo mode, return to the map and a second walk. Explicit Low skips the new street batch and close company. Automatic software rendering keeps a smaller neighbourhood and lowers resolution while moving.
4. Run `npm test` before landing. The character update passed 180 focused checks, including renderer, archive, speed and offline tests. The native suite passed all 35 Rust tests. Chromium completed the walk in both the offline and hosted builds without changing campaign state. The ZIP mod test reads `CHROMIUM_PATH` when using a system Chromium. Repeat the walk on the integration result.

Open the integration PR against main after review. If preparing a release, use the project's `npm run stage` only after integration. It updates the tracked offline, server and hosted copies together. For a test build, the explicit `dist/hosted` destination above keeps the published tree intact.

![Painted amphorae, woven stall valances and produce in a market](previews/street-life-market.jpg)

## People up close

![A passerby in a woven tunic by the walls of Cosa](previews/street-life-neighbour.jpg)

The passerby above uses Ultra. The market customer below uses the economy renderer. Both are 960 × 540 captures from Cosa 218, seed 240, with the in-game camera placed close to the actor.

The six street portraits use the full 512 × 512 pixels per face from the original artwork. The close head mesh puts more vertices around the eyes, nose, cheeks and lips. Both portrait sheets use a tint mask beneath the chin and at the temples. The ears share the head draw, and the throat blends the chest and head bones as the person turns.

`rust/ager-core/src/street/atelier.rs` generates the near bodies for 24 garment cuts. The table in `src/stage/tailor.js` sets their hems, sleeves and equipment. Keep the flags in those files in sync. The geometry includes finger joints, a separate thumb, toes in open footwear, layered soles, crossed straps, sleeves, belts and pleats. The shader adds woven borders, hair strands and iron links. It filters the patterns as they recede. Armour and weapons share the body mesh. The distant figures still use the existing sculptor.

![Market customer gesturing beside the dolphin sign](previews/street-life-customer.jpg)

### Geometry budget

![The five figures in the triangle budget test](previews/street-life-wardrobe.jpg)

This 1250 × 840 inspection render isolates the five characters against a plain background. The fixture in `tests/street-figures.test.js` uses five people in a tunic, toga, chiton, straw hat and palla. Counts include their portraits, hair and accessories. The tests check every garment on both paths, the portrait UVs, the posed spear and shield, and the upload ranges for active instances.

| Five nearby people | Previous `b735c20` | Updated |
| --- | ---: | ---: |
| Fine triangles | 111,252 | 98,584 |
| Economy triangles | 36,540 | 34,934 |
| Colour draws on either path | 13 | 13 |

In the game, check a customer gesturing by a stall, look back as a robed figure walks past and turn to a guard from the side. Check hand placement, ankle straps, collar coverage, the backs of heads and long hems in motion. Clothing is skinned to the existing poses. It has no collision simulation.

## How the detail is bounded

- Walking can draw at the next browser refresh once the GPU fence clears. The map and idle camera retain their pacing. The change leaves the graphics levels, resolution, materials, anti-aliasing and view distances intact.
- `src/street-visibility.js` tests instances and runs of indexed triangles separately against the viewer and the sun. Rendering restores the full buffers, draw ranges and ordering for picking and map use. Opaque buildings write depth before expensive ground shading. Cut stone shares identical vertices and keeps split UV seams.
- The Rust `meadow_select` export filters empty, distant and off-camera grass and corn slots. The GPU still computes the original seed placement, furrows and wind from the surviving world coordinates.
- A single worker anticipates nearby bodies, heads and hair, with up to 16 unused shapes ready. It shares the synchronous sculptor and falls back to it if a shape is needed immediately. Keep the worker in `tools/hosted.mjs`, `tools/build.mjs`, `tools/offline-loader.mjs` and the local development server when resolving future conflicts. Keep the simulation worker separate.

- `rust/ager-core/src/street.rs` builds nearby goods, signs, vegetation and stones in deterministic parcel frames. `src/street-detail.js` collects the closest sites first, calls the independent Wasm module and uploads one indexed mesh. It reuses buffers and rebuilds on parcel or landscape changes. The limit is 24,000 vertices on economy and 60,000 on high. The economy ground texture is generated once per walk renderer.
- The existing Three.js renderer handles camera, light, animation, distant scenery and the map. Close people draw from two portrait sheets, shaped hair, fitted clothing and instanced poses. The new batch has no save data, collision rules or simulation ticks.
- `assets/street/` contains the five new masters, 802,298 bytes total. The build stores the two WebP sheets and three MP3 effects in the existing lazy media system. The hosted version fetches content-addressed files on demand. The offline build packages its sound companion alongside the HTML. Keep those two files together.
- The 64 × 64 map budget test submitted 149,599 triangles against its 150,000 limit. That test counts map geometry. Street costs vary with view direction and visible people. Hardware frame rates and phone thermals still need measurement.

![A child at the edge of the market in evening light](previews/street-life-stalls.jpg)

## Local performance check

The cloud machine exposed no hardware GPU. Chromium reported ANGLE SwiftShader on four shared CPU cores. **30 fps remains unverified on hardware.** These single runs used Cosa 218, seed 240, automatic quality and `ANIMATE=1` at 960 × 540. The first table records the earlier renderer work, before the character changes. The reference is the merged 4.9.0 feature before optimization, served from a separate checkout. The camera moves in real time, so individual timings cover different moments. The 45-second measurement limit stopped the slower run before 120 intervals.

| Metric | Merged reference `62d8bd0` | Optimized `b735c20` |
| --- | ---: | ---: |
| Initial colour triangles | 212,131 | 160,241 |
| Initial colour draw calls | 138 | 138 |
| Automatic level, start → end | 1 → 4 | 1 → 4 |
| Buffer at rest and after stopping | 960 × 540 | 960 × 540 |
| Buffer in motion | 739 × 415 | 739 × 415 |
| Measured intervals | 108 | 120 |
| Average frames per second | 2.64 | 3.91 |
| Median frame interval | 368.0 ms | 247.1 ms |
| 95th percentile interval | 460.1 ms | 357.9 ms |
| 95th percentile CPU submission | 22.0 ms | 14.0 ms |

A separate fixed-camera comparison kept the starting graphics level and paused animation. Three of five 960 × 540 views were pixel-identical. The other two differed at 4 and 43 pixels. At Ultra the opening view went from 2,132,812 to 1,163,947 colour triangles with 2 differing display pixels, using the same 1728 × 972 render buffer. These comparisons cover the sampled views only. Check moving silhouettes, model transitions and shadow edges on hardware before release.

### Character update

A fresh comparison ran the previous commit and updated game consecutively in the same cloud environment. Both completed 120 moving intervals at the same automatic levels, resolutions, opening triangle count and draw count as the optimized column above. The initial view does not isolate characters. Use the five-person test for that geometry comparison.

| Cosa 218 on SwiftShader | Previous `b735c20` | Updated |
| --- | ---: | ---: |
| Average frames per second | 3.06 | 3.10 |
| Median frame interval | 322.5 ms | 321.4 ms |
| 95th percentile interval | 427.8 ms | 407.8 ms |
| 95th percentile CPU submission | 13.1 ms | 14.9 ms |

An earlier run of the updated game averaged 3.08 fps with a 445.8 ms 95th percentile. The small differences in these software runs do not establish a hardware speedup. Run the hardware checks above before release.
