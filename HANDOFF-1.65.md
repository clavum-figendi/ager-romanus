# Ager Romanus — handoff after 1.65

## Done in 1.65.0 · On foot

- **The street view:** `src/scene-walk.js` (camera, controls, sky and its own lighting composite) and `src/walk-path.js` (pure: collision, routes, where to set the walker down, the line that says where one stands). `Renderer.enterWalk`, `leaveWalk`, `walkKey`, `walkPose`, `walkInfo` and the `eye` getter in `src/scene-renderer.js`; `toggleWalk`, `updateWalk` and `WALK_KEYS` in `src/main.js`; the strip is `#walk-bar` in `index.html`. It must stay read-only: `tests/walk.browser.mjs` and `tests/walk-path.test.js` check the state hash.
- **Inscriptions and company:** standing before an inscribed work shows its stone (`workBefore` in `src/walk-path.js`, `dedicationAt` in `src/town-fates.js`, `#walk-stone`). A click on a selectable figure sets `renderer.unit` and the walker keeps behind it (`host.unit` in `scene-walk.js`); the ring under a selected figure is not drawn on foot.
- **Sharing the lighting:** `createLighting` now returns `castShadows`, `frame`, `sunMap`, `sunView` and `size`. The map view's `draw` calls `castShadows` itself; its picture is unchanged.
- **The moon:** `src/moon.js` (pure). `skyAt(latitude, day, phase, moon)` in `src/roman-day.js` takes the moon of the date as an optional fourth argument; without it the night is the full-moon night of 1.64, which `tests/roman-day.test.js` still pins. `Renderer.applyLight` passes `moonOf(world)`.
- **The stars:** `src/night-sky.js` (pure): the catalogue, precession, the sky matrix and the farmer's star signs. Positions were entered from memory of the standard catalogue values to about a tenth of a degree and are checked only by the tests' landmarks (pole distances, Spica, Acrux, the seasons of the four signs); a pass against a published catalogue would be worth doing before anything finer is built on them.
- **Almanac:** `skyCard` in `src/panel-visuals.js`.
- Tests: `tests/moon.test.js`, `tests/night-sky.test.js`, `tests/walk-path.test.js`, `tests/scene-walk.test.js`, `tests/walk.browser.mjs` (added to `tools/browser-suite.mjs`).

Checked for 1.65.0: `npm run validate`; the Node suite (944 pass, 1 skipped, run with `--import ./tools/playwright-system-chrome.mjs` because two of its tests launch a browser); `npm run build` on Node 22.23; and `tests/walk.browser.mjs` against both the dev server and the built file, with a system Chrome on a software rasteriser. Reference SHA-256: client `e00f9f6c157c987b9a989eb206f32fecbae0b86036849072defcb15f6d636da5`, server `cb82c8e0ff4a69e4231aca3c752e844bb64ce472013e32b47f6a71eaeddb63c0`. The street view was looked at in Ostia, Alba Fucens and Carthage by day, dusk, night and rain.

Still open after 1.65.0:
- **Browser suites that already failed on the 1.64.0 build** and still fail the same way: `browser.mjs` (no public lot is found in the surveyed Ostia), `city-picture.browser.mjs`, `map-ui.browser.mjs`, `mobile-hud.browser.mjs` (the stone chip is not hit-testable at phone width) and one case of `keyboard-and-legend.browser.mjs` (speed label). They were compared build against build; 1.65 adds no new failure among the suites run (those five, plus `scene-renderer`, `lessons`, `layout`, `ui-smoke`, `presentation-details`, `walk`). The full `npm run test:browser:all` was not run.
- The Rust core and the WebAssembly module were not rebuilt: 1.65 changes no rule and no world state.
- The street view has no footsteps or other sound of its own; the street ambience follows the walker through `getViewContext`.
- On foot the walker cannot enter buildings, and every building is a box to walk round. Porticoes and the forum's colonnades are therefore walked round, not through.
- Figures are the map's figures seen close: fine at a few paces, plain at arm's length. The ground textures are also the map's; a fine grain is laid over them near the walker.
- Where only part of a map side is sea, the country beyond that whole side is drawn as land past the sea apron.
- A touch layout for walking (an on-screen stick) is not built: on a phone, drag looks and a tap walks to the place.
- The street view was tuned on a software rasteriser only. Check frame time, shadow acne and star size on real GPUs at High and Ultra.

## Start from 1.63.0 · Town and country

The project root is `Ager-Romanus/` inside [clavum-figendi/ager-romanus](https://github.com/clavum-figendi/ager-romanus). **1.64 is the next milestone, not the package version.** Do not use `dddfc6d` as your baseline: it still declared 1.62.1 and imported a module that had not been committed. The previous 864-test pass was from a local working directory, not that GitHub commit.

From a **fresh** clone (or a clean checkout updated with `git pull --ff-only origin main`), run:

```sh
cd Ager-Romanus
node -p 'require("./package.json").version'   # 1.63.0 at this baseline
git ls-files --error-unmatch src/field-recordings.js assets/field-sounds/intake.json tools/build-field-sounds.py src/works-impact.js
npm ci --no-audit --no-fund
npm run validate
npm run build
node --test tests/field-sounds.test.js tests/audio-pack.test.js tests/soundscape-immersion.test.js tests/works-impact.test.js tests/house-succession.test.js
cmp 'dist/Ager Romanus.html' 'Ager Romanus.html'
cmp 'dist/Ager Romanus.html' ../index.html
cmp 'dist/Ager Romanus.html' ../Ager-Romanus-1.63.0.html
cmp 'dist/Ager Romanus.html' ../Ager-Romanus-server/client/index.html
cmp dist/Ager-Romanus-server.mjs Ager-Romanus-server.mjs
cmp dist/Ager-Romanus-server.mjs ../Ager-Romanus-server/server.mjs
```

Use Node ≥22 (release build: v26.8.2), the lockfile and the lean media toolchain. `npm ci --offline` works with a populated npm cache. Media encoder versions can affect output bytes. Reference SHA-256 digests:

- Client: `6d0c2d50dd69b2bf4707cd1ac6349e0125f4662b4eb6ca73f6961cdafc1c728b`
- Server: `4a4453ae2ad320875a1afcb75ef0d98faf2705fc1eeabb241286a925bcdb9c1e`
- Original all-in-one ZIP (not GitHub’s automatically generated source ZIP): `183a33b6c6faa9d1b8c5fee8e6bc87a209e0975500a3e27f3730dcb7f0df87f7`

### Where things live

- **Audio:** `src/field-recordings.js` embeds 36 Ogg excerpts. `assets/field-sounds/intake.json` records nine CC0 sources, hashes, licences and cuts. The operator copy of the intake is under `../Ager-Romanus-server/assets/field-sounds/`. The large original downloads are not build inputs. Regeneration is optional; see `python3 tools/build-field-sounds.py --help` and its dependency notes. Keep the 0 A.D. assets and their separate licence notices intact.
- **Construction:** `src/works-impact.js` provides coverage, overlap and access estimates. `src/main.js` handles tap-to-preview and confirmation; retain direct mouse placement. `tests/works-impact.browser.mjs` exercises the offline build.
- **Household:** `src/house.js` and `src/realm-ui.js` show succession in the household register. Succession is not appointment to public office at Tarraco. See `tests/house-succession.test.js` and `tests/house-calendar.browser.mjs`.
- **Packaging:** `tools/package.py` includes the intake in the source and operator distributions. Run `npm test` for the full Node suite. Run browser checks separately with Playwright Chromium installed. Before publishing, verify a clean export of the actual commit, not a working folder with untracked inputs.

The synthetic crow and experimental landscape strip were withdrawn. Use a licensed recording in the field bank if adding a bird call. A landscape strip needs art composed for that aspect ratio, not a crop through figures.

## What remains on the list

These are follow-ups, not a claim that the underlying features are absent. Check the existing UI and tests before extending them.

### Clarity and visible decisions
- Add resource forecasts that predict exhaustion, harvest, migration and political outlook without forcing extra panels open.
- Extend the service coverage preview to other work types where the simulation supports a reliable estimate.
- Improve the first-year tutorial so the player can see which houses are still disconnected and why an objective is not yet done.
- Introduce clearer notification priorities: critical, decision required, opportunity, and routine information.

### Politics and the magistrate
- Put the political situation somewhere visible on the main screen: current office, election countdown, leading rival, and the three issues that matter most.
- Build on the succession links: show marriages and alliances more clearly in the household register.
- Make out-of-office consequences more meaningful, so losing an election changes the game in ways players feel.

### Campaign identity
- Give each major town its own central dilemma, not just the same thresholds in different clothing.
- Build more memorable narrative moments out of the existing machinery: grain embargoes, rival patronage, public-vs-private tension, and Roman demands arriving at awkward times.
- Differentiate campaign endings so a rich but unhappy town ends differently from a modest, stable one.

### Historical trust
- Resolve the remaining historic date problems in the building catalogue, especially earlier baths at documented sites.
- Separate imported CC BY-SA assets more cleanly from the CC0 sound bank and the original code and artwork.
- Keep the existing save/replay/continuation guarantees intact while changing anything that touches world state, saving, or restoration.

### Aesthetics and terrain
- Extend regional and seasonal variety beyond settlement geography: ground detail, horizon mood, tree mixes, roof and plaster tints, and house character.
- Keep refining building pictures and UI so they feel like one idiom rather than several pasted together.
- Make visible prosperity and decay more concrete in the town’s appearance.

### Sound
- **A crow, done properly.** Source a CC0 crow recording into `assets/field-sounds/` (the bank and its intake hashes are
  already wired) rather than synthesising one; every cue must be a shipped Ogg, and birdsong is the worst case for
  synthesis. Then schedule it from the country ambience in `src/audio.js` near the street-ambience timer, with a long
  minimum gap and only over open country, so it stays a rare texture.
- Continue replacing synthetic cues with recorded or seriously modelled sound where it improves the atmosphere without overwhelming the player.
- Keep any countryside layer restrained and treat it as ambient texture, not an event overload.

### Mobile
- Finish the mobile interaction improvements so narrow phones stay readable, tappable, and predictable without crowding the map.
- Decide whether mobile deserves its own layout mode or a constrained desktop fallback.

### Packaging, quality and release discipline
- Keep every release traceable from source, with independent rebuilds and whatever regressions are worth automating.
- Treat audio provenance and licensing as part of the release artifact, not an afterthought.
- Include the regression fixtures with the source. Keep caches, local checks and verification logs outside the release.


## Done in 1.64.0 · The Roman day

- **Light:** `src/roman-day.js` (pure: solar path, Roman hours, the light of each hour), `src/scene-lamps.js` (lamp sites and the lamp pass), and the hour grade, cloud shadows and lamp pass in `src/scene-lighting.js`. `Renderer.setLivingLight`, `setHour` and `hourInfo` in `src/scene-renderer.js`. The classic afternoon is the path with `hourLight === null` and must keep rendering as before.
- **Fields:** the `yearDay` uniform and the cereal-year tones in the terrain shader of `src/scene-art.js`.
- **Election day:** `src/election-day.js` (pure) and `src/election-day-ui.js`; the panel is `comitia` in `src/main.js`. It reads `w.society.elections` and must never write to the world.
- **Closing account:** `src/town-fates.js` (afterwords, remembrance, inscription) and `finale()` in `src/lessons-ui.js`.
- Tests: `tests/roman-day.test.js`, `tests/scene-lamps.test.js`, `tests/election-day.test.js`, `tests/town-fates.test.js`.

- **Streets:** `src/town-streets.js` (pure, imports nothing): `streetPlan(map)` fits straight streets to staircases and `frontage(map, tile)` gives the turn and set-back of a building beside one. `roadSegments`, the ground mask in `city-art.js`, `town-journeys.js` and the building loop in `scene-architecture.js` (through `Batches.framed`) all read it. It must stay read-only: `tests/town-streets.test.js` checks the state hash.
- **Walls:** `townWalls` and `wallPieces` in `src/town-circuit.js` were rewritten; `townMask` and `insideCircuit`, which the rules use, were not touched. Pieces now carry `turn` and include `gate`.
- **Night:** `activity.night` hides sleepers in `scene-activity.js`; `hourly()` in `src/audio.js` filters the street ambience.

- **Surveyed plans:** `src/survey-sheet.js` is the drawing board (coast, river, blob, band, fields, town, road, allot, settle) and `src/surveyed-towns.js` holds one short function per town with the reasons in its comment. `surveyedContent(content, candidateWorld)` is called from campaign creation in `src/main.js`; it writes `initial.parcels` and never runs again. To change a town, edit its function and look at the result with the dev server; `tests/surveyed-towns.test.js` checks each site's geography (which side the sea is on, and so on), that the buildings are preserved, and that the world validates, saves and replays.
- **Rules:** the only change is the optional `estate` on an initial parcel (`src/content.js`, `src/sim.js`, `rust/ager-core/src/content.rs`, `rust/ager-core/src/sim.rs`). `tools/conformance.mjs` has five `surveyed-*` vectors; `npm run conformance:rust` passes with the native build.

- **WebAssembly without rustup's target:** where `rustup target add wasm32-unknown-unknown` is not possible, `tools/build-wasm.mjs` falls back to `-Zbuild-std`. That needs the standard library source at `$(rustc --print sysroot)/lib/rustlib/src/rust/library`: a sparse checkout of `library/` from rust-lang/rust at the tag of the installed compiler, plus its `library/backtrace` submodule, is enough.
- **Interface:** the four map scales are `.scales` buttons; World is `data-action="scale-world"` and `markScale()` in `src/main.js` keeps the pressed state, since the atlas serves both Region and World. Lens names and notes are `data-label`/`data-note` on the `#lens-list` buttons in `index.html`. Campaign setup keeps every control id and the `.welcome-options > summary`, `.start-options` and `.compat` hooks the browser suites use. The sun on the play button reads `--sun` set in `updateHour()`.

Still open:
- The Playwright browser suites (`npm run test:browser:all`) were not run for 1.64.0 in the environment it was built in; the Node suite, both conformance runs and manual browser passes at desktop and phone size were.
- Town grids are squared to the sheet. Laying them at their true bearings (Ostia about 28 degrees) would need parcels that are not square to the map, or a rotated sheet with a compass rose.
- Roads on a surveyed sheet stop at rivers: initial parcels cannot place the Bridge work on a water parcel (the player can build one). Fregellae's bridge over the Liris and the crossing at Narbo are therefore fords.
- Later eras of a town (Cosa 197, Alba 91 and so on) use the same sheet as its first.
