# Ager Romanus handoff

## 5.0.0 · One country (branch `one-country`, not yet in `main`)

Written for whoever takes this branch over. It begins at `main` as it stood on 27 December 2026 (`e962097`, 4.9.0). The rules of the simulation are the old ones but for one new order, so 4.x campaigns load.

### What is new

| | Where |
| --- | --- |
| The measured country round each town, one surface with the town's own ground | `src/landform.js` (shape), `src/country-land.js` (meshes), `content/geography/landforms.js` (data), `tools/build-landforms.mjs` (makes it) |
| One perspective camera for map, country and scenes | `src/camera-rig.js`, `src/scene-renderer.js` |
| One compositor for map and street: sky, clouds, haze, mist, shadows, reflections, lamps, and the kept town of 4.9 | `src/scene-air.js` (takes the place of `scene-lighting.js`, `scene-horizon.js` and the drawing half of `scene-walk.js`) |
| Names on the land | `src/land-names.js` |
| Ships, fishing boats, carts and people beyond the map | `src/country-life.js`; the season is `openSea` of the rules |
| Matters that stand in the world as people, with a talk card | `src/world-matters.js`, `talkBody` in `src/polity-ui.js`, `stage` and `spotOf` in `src/visit-ui.js` |
| The round of the forum before a vote | rule `src/polity/walkabout.js` (order `polity.walk`), play `src/walkabout-ui.js` |
| The hour follows the parts of the day used | `sunOfTheDay` in `src/main.js` |

"Country" at the top now flies the same camera higher (`goScale`, `overCountry`). The old countryside sheet is still there, whole, under **Plan** (`data-action="farm-plan"`).

### How the land works

* One unit is one parcel. The rules still know only their 96×96 map. **Nothing in the simulation may read `landform.js`.**
* `shapeLand(world)` gives heights for the corners of the map and `at(x, z)` for everywhere. It is kept until terrain or forum change, takes 16 to 80 ms, and must not depend on houses or roads, or the ground would move under them.
* Inside the map, slopes are limited (`STEEP`): .012 in the forum, .12 in the town, .26 in fields, .45 in the wild. Outside, `raw` passes over 14 parcels from the map's edge to the measured sheet. Rivers go on from their mouths by the lowest way.
* Near the town a parcel stands for `k` metres (26 to 110, chosen so that the real sea covers the map's sea); at a distance `r` for `k·(1+(r/330)²)`. Heights are 1.75 times natural. `project(lon, lat)` gives the place of anything on earth; use it for whatever is to be put on the horizon.
* The woods, fields and meadows outside begin with what the map has along its edge (`coverOf`) and pass into the country within some 50 parcels. If you see a square, look there.
* Ground colour is one shader (`terrainGLSL` in `scene-art.js`); the country adds `landGLSL`. The first number of the `edges` attribute of the meadow carries marsh (2 none, 3 all).
* After a change to `tools/colony-relief.py`, a map or a coast: `node tools/build-landforms.mjs --preview /tmp/x` and look at the pictures.

### Rules for new code

* The rules of 4.9 for `renderer.dirty`, `touch()` and layer `STILL` hold unchanged; see below.
* Move the view only through `renderer.fly({x, z, span, yaw, pitch, sx, sy}, seconds)` or `rig.set`. `span` is the parcels from the top of the screen to the bottom; `sx`, `sy` push the middle of the picture aside, as a part of the screen, for cards. Never move the target to make room for a card.
* A point of the ground under the pointer is `landHit(p)`; there is no raycast against meshes any more.
* The mist and haze integrals in `scene-air.js` need bounded exponents: an overflow blanks the far view on some chips.
* New orders need an entry in `src/polity/entries.js`; `npm run validate` says so.
* For checks in the page a source build has `window.__RENDERER__` and `window.__PLAY__`. Releases do not.

### Checks

* **Unit:** the full suite ran on the code before the last three small changes (stripes on the move, miles, texts): 1,477 pass, 1 skipped (the native Rust build). Two need Playwright's own Chromium, which is not installed here, and pass with `NODE_OPTIONS="--import $PWD/tools/playwright-system-chrome.mjs"`.
* **Rules unchanged:** `cosa-218` and `colony` played 60 days in 4.9.0 and in 5.0 give the same world but for `constitution.walked`. Campaigns of 4.9.0 load and go on the same. A 5.0 campaign loads in 4.9.0 until the forum has been walked in it.
* **Browser:** all 103 checks ran on an early state of the branch, 85 passed. Of the 18 others:
  * Real faults, repaired: the race on the title page threw an error behind its scene; the Plan button did not appear after the Country button and lay under another on phones; Country did not leave the street; Town did not lead back.
  * Checks written for the old camera or the old Country button, brought up to date (`farmPlan` in `tests/helpers/free-page.mjs` opens the sheet of the farms). Two limits were raised: triangles of a whole picture from 150,000 to 200,000 and draw calls from 170 to 200, for the country.
  * `all-campaigns-offline` failed once in the long run (another hash after loading) and passed when repeated. The cause was not found.
  * **`water-service` and `imported-art.offline` fail, and fail on 4.9.0 as well.** Not looked into.
* New: `tests/one-country.browser.mjs` plays everything new at 1366×768 and 390×844; `landform`, `camera-rig`, `country-life` and `walkabout` are unit tests.
* On the final code, before any merge, 12 browser checks were repeated and pass: `one-country`, `stage`, `contracts-keyboard`, `country-clock`, `field-office`, `scene-fallback-motion`, `office-navigation`, `mobile-hud`, `situation-sounds`, `encounter`, `house-calendar`, `walk`. A longer list was cut short because the merge was to begin. **Run the whole browser suite after merging**, and of it above all `build-planner`, `works-impact`, `shared-ui`, `kept-town` and `layout`, which have not run since the panel of a building moved to the side.
* `npm run measure`: a day, the journal and a save cost what they did.

### Not done, not known

* **No real graphics card and no real phone has drawn this.** Everything was seen with Chrome's software drawing on two processors. The five levels of `pace.js` were set for 4.9; the ground shader is the dearest part of a whole picture. First thing to do: open it on a weak laptop and on a phone, and read `__AGER__.graphics()`.
* Firefox and Safari have not been tried. `scene-air.js` uses `textureLod`, depth textures and half-float targets, all WebGL 2.
* Thin lines can show in marsh along the shore where finely and coarsely cut parcels meet.
* Neighbouring towns in the country are little groups of houses, the same for all.
* The canvas drawing for machines without WebGL (`renderer.js`) is as it was in 4.9: no country, no names, no faces on the map.
* Ideas, in the order I would take them: cargoes of the trade of the day on the ships and carts of `country-life.js`, which now carry nothing that is counted; fires and smoke of neighbours at war on the horizon; the round of the forum for the other candidates, seen by you; walking out through the gate into the country.

### How to bring this into `main`

**`main` has moved since this branch was cut: it is at 4.10.0 (`8b2900a`), which rewrote the same compositor.** A dry run (`git merge-tree`, 28 December, 03:20) shows what follows. No merge has been made or tested.

Built files are in the repository (`index.html`, `play/`, `Ager-Romanus/Ager Romanus.html`, `Ager Romanus sounds.js`, `Ager-Romanus-server/`). **Never merge them by hand: take either side and build them again** (step 5).

**The one decision.** 4.10 makes dragging quick by laying the picture that is already there under the moved view, scaled and shifted (`layShader`, `still`, `wide`, `keptAt` in `scene-lighting.js`). That is exact only for the flat (orthographic) camera of 4.x. This branch has a perspective camera, for which near and far move differently. So the 4.10 compositor cannot be carried over as it is. My advice: keep `scene-air.js`, and take from 4.10 what does not depend on the camera, listed below. The price: a view that is dragged or zoomed is drawn afresh at the share `glide`, as in 4.9, and 4.10's gain in dragging is lost until somebody reprojects the kept picture by its depth (`stillDepth` and `toWorld` are at hand). Weigh that against weak chips before `main` goes public.

1. `git fetch origin && git switch one-country && git merge origin/main`
2. Conflicts in source, six files:
   * **`src/scene-lighting.js`** (deleted here, changed there): keep it deleted.
   * **`src/scene-renderer.js`** (nine places): this branch's side, with these from 4.10: `chipName`, `available()` with `unaided` and `this.software`; `farGeometries` and the argument `near` of `createActivity`; `this.onPicture?.()` in `draw` after `this.frames++`. Leave out `lighting.tag`, `prepareView`, `busy`, `paced`, `sliced`, `handAt`: they belong to the other compositor. `draw` here also returns early without a world; keep that.
   * **`src/pace.js`**: keep this branch's `Pace` (`done(ms, town)`, `rest(moving, hand)`) and add `chipName`. 4.10's `Pace` counts the town in shares through `sliced`. Under this renderer nobody calls that, and whole towns would be judged as single pictures, so every chip would fall to the sparest level. From its `LEVELS` the smaller `bodies` and `figures` may be taken, and `frame` if `rest` is made to use it. Of `tests/pace.test.js` keep what fits.
   * **`src/scene-activity.js`**: this branch's line for `a.culled` (it knows perspective), with `a.room` of 4.10 in place of the `3`.
   * **`src/main.js`** (two places): badges by `translate`, as in 4.10, with this branch's `far` in the condition for `b.hidden`; in `frame` both sides one after the other.
   * `tests/scene-renderer.browser.mjs`: this branch's side.
3. **What breaks without a conflict.** 4.10 takes rain, snow, the tint of the weather and the dark rim off the page and paints them in `scene-lighting.js`, which is gone. `main.js` then removes `.vignette` and passes `!mapped` to `weatherVeil`, so **no rain would fall on the map.** Bring `rim`, `veil`, `fall` and the function `weather()` into the last lines of the shader in `scene-air.js`, for the map only (`afoot` 0), and set them from `renderer.weatherSeen` as 4.10 does. Or, for the time being, put `mapped = false` and leave the vignette in the page; `tests/quiet-page.test.js` then fails on its second check.
   * `tests/kept-town.browser.mjs` was changed there for the shares of the town; hold it against `scene-air.js` by hand.
   * 4.10's rule for the page holds here too: nothing without end may change shadows or sizes. This branch adds one endless animation, `matter-beat`: it changes only `transform`, but runs smoothly; give it `steps(5)` and a count, as 4.10 did with its own.
4. Texts: in `CHANGELOG.md`, `HANDOFF.md` and both `README.md` keep both sides, 5.0.0 above 4.10.0. `package.json`, `package-lock.json`, `src/credits.js`: this branch's (5.0.0).
5. `cd Ager-Romanus && npm ci && npm run validate && npm test && npm run stage` (needs `ffmpeg`; `stage -- x.y.z` sets a new version everywhere). Commit what it changes.
6. `npm run test:browser:report`. With an installed Chrome: `CHROME_PATH=/usr/bin/google-chrome NODE_OPTIONS="--import $PWD/tools/playwright-system-chrome.mjs"`.
7. Look at the built game yourself (`node tools/serve.mjs ..`): Cosa, Corinth, Alba Fucens, one imagined colony; town, country, street, night, a rainy day; at 1366×768 and 390×844. Then drag the map on a weak chip and compare with 4.10.0.
8. Merge the branch into `main` with a merge commit. GitHub Pages serves `main`, so it is public from that moment.

To go back, revert the merge commit. No save made in 5.0 fails to load in 4.9 except one in which the forum has been walked (`constitution.walked`).
## 4.10.0 · Chromium and Brave

* **A glow round the clock's button kept the graphics chip busy without a pause.** In Chromium one pulsing shadow has the whole window drawn, blended and shown again sixty times a second, even while the game is paused. The glows now cost next to nothing.
* **Nothing the size of the window lies over the map any more.** The dark rim, rain, snow and the tint of the weather are part of the town's own picture.
* Labels move with the picture and no longer have the page painted again.
* **Dragging and zooming move the picture that is already there.** Until now the whole town was drawn again for every one. A blurred view of the whole town fills the edge until the sharp one is ready, and the town is drawn in many small shares between pictures.
* With time running, only what moves is lit and shaded again.
* People seen from high up have a fifth of the faces, and those outside the picture are left out. Before, a man thirty dots tall could be made of ten thousand triangles.
* The game settles on the right level of detail within a few pictures.
* The country and world maps open sooner: their little figures share one set of shaders.
* If a browser draws without the graphics chip, the game says so once, and under Settings, with what to do about it.
* Ships in the country view keep to the water.
* A right click puts the tool away on its card too, which can come to lie under the pointer.

### Why Chromium was slower than Firefox

Chromium puts the page together on the same chip, in the same queue as the game. Whatever changes anywhere on the page costs a picture of the whole window: every layer over the map is blended again. With 4.9.0 paused, its graphics process was busy 99% of the time; without the glow, 3%.

### Rules

* An animation without end may change only `opacity`, `transform` and the like, in `steps()` where it can. Never `box-shadow`, `filter`, `background` or a size (`tests/quiet-page.test.js`).
* No sheet of the page as large as the window over the 3D map. Tints and weather go into the last pass (`rim`, `veil`, `fall` in `scene-lighting.js`; the day's weather comes from `weatherOver`).
* What moves over the map has a layer of its own (`will-change`) and is placed with `translate`, when the picture changes (`renderer.onPicture`), not at every turn of the page.

### How it works

* `scene-lighting.js`. `begin()` cuts the still town into steps: its shadow map, shares of the meshes (each on a layer of its own from `SHARES` on), strips of the ground, strips of the corner shade. One step goes with each picture, or takes turns with it while a hand is on the map. `finish()` copies the result into `still`, which reaches `MARGIN` beyond the view.
* A view that was moved or scaled is laid out of `still` (dot for dot where the scale is the same), and from `wide`, the whole town in little, where `still` ends. Only a turned view must be drawn afresh; it goes to `coarse`.
* `still` has the alpha `UNTOUCHED` (2). Whatever is drawn over it changes that, smoke and flames too, so one look tells the last pass whether the finished picture of the town (`shownMap`, no older than `FRESH`) still holds for a dot.
* `pace.js`: `done(ms)` for a picture, `sliced(ms, last)` for shares of the town. Four pictures in a row at more than twice the limit cost two levels at once. The first town of a level is not counted, for its shaders are being made. Brave invents a chip's name at every visit; such names share one entry (`chipName`).
* `map-studio.js`: one stage with its paints for all little pictures, drawn in a corner of the maps' canvas. Another size for a WebGL canvas makes Chromium wait for the chip.
* `lighting.draw()` answers with `kind`, `shown`, `taken` and `owed`. Without `paced` everything is drawn at once, as the tests and saved pictures need.

### Measured

Two processors, Mesa's software drawing (no graphics chip), Tarraco at 1366×680, the page posing as an Intel chip. Pictures of the town per second, and turns of the page per second:

| | 4.9.0 | 4.10.0 |
| --- | --- | --- |
| Chrome 159: dragging | 0.1 · 13 | 7.9 · 22 |
| Chrome 159: zooming | 0.2 · 24 | 7.2 · 21 |
| Chrome 159: time running, close | 5.8 · 29 | 7.8 · 31 |
| Chrome 159: paused | – · 38 | – · 60 |
| Firefox 162: dragging | 0.5 · 42 | 7.7 · 45 |
| Firefox 162: zooming | 1.9 · 12 | 10.4 · 44 |
| Firefox 162: time running, close | 13.6 · 51 | 13.7 · 53 |

Two runs of the same build differ by a tenth to a fifth. **Not measured: a real Intel chip, or Brave itself.** The first opening of the country view still stops Chromium for as long as its shaders take to make (6 s in software drawing); the browser keeps them for later visits.

### Checks

* Unit: the full suite passes on the release (`credits` needs the built `CREDITS.md`).
* Browser: kept-town, every-answer, ui-smoke, mobile-hud, walk, interior, geography, country-clock, city-picture, scene-renderer, scene-performance, scene-static-batches, scene-fallback-motion, situation-scenes, encounter, raid-days, stage, journeys, presentation-details, presentation-regressions, client-journey, regional, map-ui, first-year, answers-and-pages, newest-version, lessons, immersion-atlas, territory-region-integration, editor, quiet-town, hinterland, hinterland-rich, title-effects.
## 4.10.0 · Under your seal

**Branch** `codex/living-republic` · **base** `e962097` on `main`. This is a staged candidate. No release, tag, deployment or merge is part of this branch. Older notes below describe their own releases.

### Play a five-minute round

Open `Ager-Romanus/Ager Romanus.html` with `Ager Romanus sounds.js` beside it. To play the hosted build locally, serve the repository root over HTTP and open `/`. The GitHub Pages site can still be on an earlier version.

1. Choose **By year** and search for Tarraco in 197 BCE. Compare the role with the same port in 218. Choose the later opening and press **Begin**. Take [the tile offer](previews/under-your-seal.jpg) before going into town. You can also find it in **The day**, on the map or through Find.
2. [Try the balance](previews/at-the-balance.jpg). To measure seven with weights of one, four, six and twelve, put one and four beside the bronze and twelve opposite. Only the confirmed arrangement goes into the replay.
3. Inspect the lot or ask about debts. Check the daylight left. Trust the seller for the full return or negotiate one guarantee for a smaller return. If both findings are bad, consider walking away or paying the deposit in exchange for a favour. Only a profitable sale pays the weighing fee.
4. Sign and **Wait for dawn** when available. Other business can still interrupt. Check the purse, speak to the other party and find the result again in **The day**. Public commissions at the striped stalls use separate funds. Try a stall on foot as well as from above.
5. [Choose a Greek city of Sicily](previews/lives-of-the-republic.jpg) in 60 BCE. Compare a headland with a ridge, then try the same seed at a post in Spain. Watch the climate note and see which commodity leads at the fair. For a different office try the two starts at Ostia in 240. Use **Draw lots** to sample other voices.

### Where to work

Paths here are relative to `Ager-Romanus/`.

* `src/openings-ui.js` enumerates the enabled scenarios, later years and founding choices. `recordFor` supplies roles. Count unique starts by scenario, era, charter and year. Eighteen named towns have 33 starts. Seven charters give 20 more. Keep the title, founding ceremony, `src/new-campaign.js` and browser journey in agreement.
* `src/polity/seal-lots.js` holds 53 individual openings and the twelve recurring goods. `src/polity/seal.js` owns the command, partner, deterministic findings, weights, purse, relationship and settlement. `constitution.seals` is absent until an action and capped at 12 records. Keep lot order, identifiers, weights and draws stable or version them. The book derives outcomes from the original seed. Moving a weight, reading an offer or opening a stall must leave the world hash alone.
* `src/seal-ui.js`, `src/balance-ui.js`, `src/campaign-briefing.js`, `src/polity-ui.js`, `src/main.js` and `styles.css` share the entry points. Dawn uses the regular clock. If a raid, hearing or other modal wins, the bargain stays in the book. Private deals belong to normal governed single-player campaigns. Lessons, legacy rule variants and remote administrations keep their own controls.
* `src/survey-economy.js` combines three regions with five sites, including the older survey. Only new governed imaginary towns set `options.founding.local` to `land-v1`. Preserve the unmarked path. Old commissions store just the slot, so changing the stock table would silently change deliveries. The river cache now keys on the climate profile. Named towns keep their own climates, trades and latitudes.
* `src/scene-exchange.js` uses the public market book for goods, prices and permission. Counters occupy clear space. Before a market opens there can be one sample stall. In tight layouts the player can still reach the private offer from the day page. `src/scene-weather.js` drives precipitation and cloud movement. Check the WebGL map and walk, the simpler canvas view, paused play, small screens and reduced motion.
* `src/trial-world.js` copies plain simulation data and shares only the deep-frozen catalogue for previews. Preview hashes must still be checked when a plan is committed. `tools/offline-media.mjs`, `tools/lean-media.mjs` and `tools/offline-loader.mjs` defer illustration decoding. `tools/package.py` carries the source audio and hashes. The local server bundle now stages from the same output as the operator kit.
* Read [the period audit](Ager-Romanus/PERIOD-AUDIT.md) before extending the scripts. Cato, Cicero and Gaius come from different contexts. No surviving source records these conversations or establishes the same law, weights or market rhythm in all these places. Prices, profit and loss, the puzzle, the eight-day cadence outside Italy and the precise climate of a fictional town are game assumptions.


### Integrate with main

Work from a clean checkout in a new integration branch. Keep any intervening changes on main.

```sh
git fetch origin
git switch -c integrate/living-republic origin/main
git merge --no-ff --no-commit origin/codex/living-republic
```

If main advanced, resolve the source, content, credits and documentation first. Pay particular attention to `src/main.js`, `src/polity/index.js`, weather, the renderer and the build tools. Keep the release number in the two README headings, package files and `src/credits.js` consistent. Regenerate the hosted files, offline documents, sound sidecars and both compiled server copies together. Never line-merge a bundle or hand-edit a hashed file. The root `Ager-Romanus-1.*.html` archives are historical and stay untouched.
## 4.11.0 · A day in town

Continue on `codex/first-light`. The source and tests are in `fbd4c32`. The branch tip also contains the staged game and these notes. This round follows `0ed66d8f66cc4879c040c96d5b0504083a181085`. The branch started at `e962097d71d0aae300a179e17d1ba184a8c51619` on main. The instructions below supersede the 4.10 notes on how long cases take, walking, timing and integration. No release or deployment is required.

### A short playthrough

1. In a checkout, open `Ager-Romanus/Ager Romanus.html` with its sound file beside it. Pick **By year → Tarraco 197**. Go straight from the briefing to the hearing. Listen to a witness, then leave. The first of the four working parts is gone. Press **C** for the desk and open **The short measure**. Inspect evidence. Go back to the private hearing from **The day**. Both files keep their evidence and draw on the same afternoon.
2. Start the calendar inside a case. While you read or make the rounds a game day takes two real minutes. **Tomorrow** goes through normal day advancement. Spending time on business advances the hour even when the real-time clock is paused. Choosing **Play until they return** is an explicit request to stop at the return, with an earlier interruption for urgent business. An ordinary return during play updates the open page or leaves word at the desk.
3. Try **Walk to meet them** or **Make the rounds** in WebGL. Speed up, stop midway, take the controls and continue. A desk instruction to inspect a place today starts a route. A future appointment, a guide report or a Canvas inspection brings news to the current view. An answer at a visit already paid for uses the same case ID. Leave the street for the map and return to it. Your feet should be where you left them.
4. See a second matter after thirty days. Try jettisoned cargo at Sinope, army clothing at Tarraco in 218, sour wine at Narbo in 118, a sanctuary offering at Paestum in 273 and a tithe at Agyrium or under the imagined Sicilian charter. Look at the sources in the hearing and in `Ager-Romanus/PERIOD-AUDIT.md`. Agreements, evidence and the rules for fees and dates are reconstructions for play.

### Integration from a clean clone

Fetch both refs explicitly, including on a single-branch clone. Compare main with the branch point before merging.

```sh
git fetch origin refs/heads/main:refs/remotes/origin/main refs/heads/codex/first-light:refs/remotes/origin/codex/first-light
git log --oneline --left-right origin/main...origin/codex/first-light
git switch -c integrate/day-in-town origin/main
git merge --no-ff --no-commit origin/codex/first-light
```

Resolve source first. Pay special attention to `src/main.js` (creation, time advancement, panel changes, order dispatch), `src/polity/index.js` and `entries.js`, the shared renderer and `styles.css`. Check the suite list too. Keep newer release notes. The two README titles, package metadata, lockfile root and `src/credits.js` need the same starting version. If main has already used 4.11.0, substitute an unused version throughout the following instructions.

```sh
cd Ager-Romanus
npm ci
npm run stage
npm test
node tests/lives.browser.mjs
node tests/answers-and-pages.browser.mjs
node tests/every-opening.browser.mjs
npm run stage -- 4.11.0
node --test --test-concurrency=2 tests/*.test.js
node tools/check-hearings.mjs 240
node tools/check-hearings.mjs 241
npm run test:browser:report
node tests/server-bundle.mjs
cmp 'dist/Ager Romanus.html' 'Ager Romanus.html'
cmp 'dist/Ager Romanus.html' ../Ager-Romanus-server/client/index.html
cmp dist/Ager-Romanus-server.mjs ../Ager-Romanus-server/server.mjs
(cd dist && sha256sum --check SHA256SUMS.txt)
cd ..
git status --short
git diff --check -- Ager-Romanus/src Ager-Romanus/tests Ager-Romanus/tools
```

Use Node 22+ and Playwright Chromium. The browser suite builds again and needs port 4173. Review the generated root page, hashed client **and worker** under `play/`, credits, offline page and operator package. Regenerate these from the merged source, including removal of obsolete hashes. Leave historical downloads and the old unmaintained `Ager-Romanus/Ager-Romanus-server.mjs` alone. Stage resolved files, review `git diff --cached --stat`, commit on the integration branch, and go through the normal review process for main. Rerun staging after any source edit.

### Where to work next

* **One clock.** `src/business-clock.js` maps four working parts into the daylight in `roman-day.js`. `markElapsed` journals completed parts through `polity.elapsed`. `honourAgenda` enforces the lower bound on the hour after a booking. Keep `passDays` as the sole local calendar advance path. A reload picks up the last booked part, so a partially elapsed part can be repeated. The optional fixed light, photo dial and fast-forward light affect the picture. Household schedules use the underlying calendar. The tutorial, explicit menus, crises, elections and changes of government retain stops. Shared play follows the server.
* **One journey.** `street-rounds.js` makes the stops and checks presence. `rounds-ui.js` tracks walking, the doorway and any pending callback. `walk-path.js` checks the same obstacles for both speeds. The agenda, desk, atrium, street, field reports and petition choices all go through the same simulation gate. Preserve revalidation of the address, case step, deadline and free time on arrival. Position persists across view changes in the current session. A save is a simulation snapshot, without the camera or walker.
* **Write another case.** Start with `src/polity/hearing-trades.js`, then `local-testimony.js` for geographical eligibility and second choices. Keep the distinction between local archaeological evidence, comparative sources and fictional agreements. There are twelve cases, eight to eleven per opening. The eight additions each have a fourth outcome unlocked by evidence. Returns take three to twelve days. Keep the selection order stable or introduce a new revision. Unversioned 4.10 commands have their earlier sequence and costs. `polity/inquest.js` recovers the four grain files from successful orders. Older rules without a constitution and lessons retain the practice investigation. Keep a backup for older versions as they cannot read the new commands.
* **Opening a town.** `opening-world.js` is used by the worker and the foreground fallback. Only a matching catalogue, seed, scenario, era and settings can reuse a survey. Foundations wait for the ceremony. `scene-preparation.js` yields during geometry and upload work. `scene-renderer.js` owns the detached scene and cancellation. Starts from the title are playable before the model pack has arrived. A failed transfer leaves the simulation live and offers a retry in the city view. If the date advances during preparation, keep matching landscapes and renew the activity on the street. `opening-vista.js` draws a north-up chart only if the player leaves the briefing before the frame arrives. The chart uses the actual lots and the current position once geometry is ready. It disappears on first submission. A walk requested during the initial preparation waits for the streets and can be superseded by a new destination. Keep the real scene behind the chart and the calibration, shadows, day lighting and resolution intact. Avoid a blocking GL query between link and the fence. Check the Three program warm-up when upgrading Three.

### Checks on this branch

* The 4.11 staging command validates the content, asset provenance, constitutions, schemas and initial world. The release script compares the generated copies. The three checksums in `dist/SHA256SUMS.txt` passed. The bundled operator server launched on loopback from a clean directory and advertised protocol 3. The offline game is in `Ager-Romanus/Ager Romanus.html`.
* Two targeted Node runs passed 187 and 50 tests with some overlap (218 distinct names). Coverage included the shared clock, both Wasm builds, walking, contract rules, model delivery, the portrait texture fix, operator options and the network client. A hearing sweep at seed 197 covered 491 settlements and all eight new agreements in 53 openings with 40 distinct government records. The household inquiry tests also cover 53 openings. The older 152-day hearing replay still produced `bb8b85417c5c8ccf`.
* Chromium with software WebGL opened all 53 campaigns consecutively in the hosted build. The separate offline check opened all 40 government records. The walking tests covered reaching a door, going inside, the casebook, movement controls, an inspection and giving an answer on foot. Other focused runs covered the renderer, tutorial, callers and mobile hearings. In Narbo in 118, I settled the first case, waited 30 days, examined the cellar seal and chose the fourth option to keep a marked sample.
* After the changes to model delivery, I reran the complete hosted WebGL sweep on build `034db96dc3918f14`. All 53 openings matched the previous 4.11 run in triangle and texture counts. The renderer harness and delayed GPU check also passed from source. The offline matrix used the first 4.11 build. The final offline build passed the delayed GPU and shared day tests. A separate hosted test withholds the real model download while you hear a witness and advance the day, then drops the request and verifies recovery with an identical state hash. The hearing test at 390 and 1280 pixels also plays through the next Sicilian case and checks the record of both outcomes. It passed in the offline fixture and the final hosted build. Playwright served the exact single-file HTML through the repository’s offline fixture with external networking disabled. Check a double-click on a real desktop, mobile GPUs, and a live shared server separately. The complete Node and browser suites remain part of the merge check.

Reproduce the three browser checks below from the project directory. Start `PORT=4271 node tools/serve.mjs ..` in another shell for the hosted checks. Use Playwright's own browser by omitting the Chrome override and the import when available.

```sh
CHROME_PATH=/usr/bin/chromium SWIFTSHADER=1 GAME_URL=http://127.0.0.1:4271 node --import ./tools/playwright-system-chrome.mjs tools/check-town-openings.mjs
CHROME_PATH=/usr/bin/chromium SWIFTSHADER=1 GAME_URL=http://127.0.0.1:4271 node --import ./tools/playwright-system-chrome.mjs tools/check-town-delivery.mjs
CHROME_PATH=/usr/bin/chromium AGER_OFFLINE_FIXTURE=1 node --import ./tools/playwright-system-chrome.mjs tests/live-opening.browser.mjs
```

The last test deliberately keeps the WebGL fence pending through a change of campaign, a witness statement and a turn in the street. It checks the calendar, location and heading after the first frame arrives.

### Cold WebGL measurements

One paired run on loopback, seed 240, 1366 × 768, fresh Chromium with SwiftShader, the default high graphics setting and automatic economy budget. These are milliseconds after **Begin**, with 1.5 seconds on the selected town in both versions. The left numbers are `0ed66d8`. The right numbers are the 4.11 candidate before the last model-download and street activity fixes.

| Start | First UI timer in play | Longest timer gap | First frame finished | Triangles | Draw calls |
| --- | ---: | ---: | ---: | ---: | ---: |
| Agyrium 73 | 1719 → 135 | 3474 → 505 | 8448 → 9637 | 397,078 | 125 |
| Sinope 45 | 1403 → 100 | 5276 → 464 | 9737 → 8620 | 422,772 | 135 |
| Tarraco 218 | 1751 → 198 | 4967 → 468 | 9703 → 9281 | 430,449 | 134 |

The timer samples the event loop every 16 ms. It includes scheduling delay and cannot tell how long a physical input takes to reach the screen. The finished column waits for the GPU fence. In each pair the render buffer, triangle count and draw calls matched. The first 3D frame still takes seconds in software, and Agyrium took longer in this run. The gain is getting control early and avoiding multi-second blocks during rendering. Actual hardware, network latency, cold browser caches and time spent on the town selection all matter.

For a harder start I set `LEAD_MS=0` on the final source, with no deliberate delay between choosing the location and pressing **Begin**. This includes any remaining work to prepare the simulation. The same geometry, buffer size and draw counts held. The results put an important limit on the speed claim. A player who chooses instantly can still wait about a second to start giving orders.

| Start | Briefing in DOM | First UI timer in play | Longest timer gap | First frame finished |
| --- | ---: | ---: | ---: | ---: |
| Agyrium 73 | 714 | 806 | 482 | 11339 |
| Sinope 45 | 653 | 787 | 475 | 10498 |
| Tarraco 218 | 1077 | 1171 | 368 | 11954 |

To compare new changes, run the source servers in separate worktrees, on 4269 for the reference and 4267 for the candidate. Keep builds and other browsers idle during this test.

```sh
BASE_URL=http://127.0.0.1:4269 GAME_URL=http://127.0.0.1:4267 SWIFTSHADER=1 CHROME_PATH=/usr/bin/chromium node --import ./tools/playwright-system-chrome.mjs tools/bench-opening.mjs agyrium sinope tarraco
```

Also try `LEAD_MS=0` and repeat on physical phones, integrated and dedicated GPUs without `SWIFTSHADER`. Profile long tasks around buffer upload and driver compilation before further changes. Network delivery of the game itself, the selected town's geographical data and the campaign simulation can still contribute delay before the briefing. An immediate jump to another view or construction that changes the scene signature can require fresh work.

## 4.10.0 · First Light

Branch `codex/first-light` starts at `e962097d71d0aae300a179e17d1ba184a8c51619` on `main`. Source changes are in `f47d87d` and `0a92a50`. Use the latest copies at the branch tip when testing. This is a candidate build. The branch includes playable copies. No release, tag or Pages deployment is needed for review.

### Pick up the game

* In a checkout, open `Ager-Romanus/Ager Romanus.html`, with the existing sounds file beside it. To test the hosted build locally, run `node Ager-Romanus/tools/serve.mjs` **at repository root** and open the loopback address it prints.
* Start with **By year**. Try Agyrium 73 for the dispute over grain, Alba Fucens 303 for contested access to land, Brundisium 244 for a guarantee, and Lugdunum 43 for cartage. Search for **Sicily 60** to take an imagined charter through the founding page. The 33 historical choices cover 18 towns, including separate offices in the same year at Ostia. Seven additional governments yield 20 imagined charter and date combinations. The complete year list has 53 rows.
* Give a witness time, inspect something, and make a judgement. The parties return eight game days later. The town keeps living and urgent matters can stop the clock. Resume from **The day** or **The desk**. Try another world seed before relying on the same witness twice. Read past judgements after settling the matter. The next dispute comes thirty days later, up to four.
* In a 3D campaign, **Make the rounds** from the arrival page, the street, The day or The desk. Walk or skip to a stop. Hear a caller, make a proposal, then try persuading someone on either side of the vote. Who can put a proposal and who votes depend on the government. Compare a garrison in Spain with a colony in Italy. Use the guided first year separately. Putting it away restores the new free-play actions.

### Integration for the next agent

Keep the source and generated copies together on integration. Work from a clean checkout. Review the diff, fetch current branches, and make a disposable integration branch.

```sh
git fetch origin refs/heads/main:refs/remotes/origin/main refs/heads/codex/first-light:refs/remotes/origin/codex/first-light
git switch -c integrate/first-light origin/main
git merge --no-ff --no-commit origin/codex/first-light
```

If `main` has advanced, resolve the source first. The main overlap points are `src/main.js` (new game, scene visibility, keys, day advancement), `src/polity/index.js` (orders and day events), `styles.css`, and the browser suite list. Preserve newer entries in both READMEs and this handoff. Keep the same starting version in both README headings, package metadata, lockfile root and `src/credits.js`, then pass the intended candidate version to the staging script. If 4.10.0 has already been used, agree the next version before packaging.

Treat root `index.html`, `play/`, the offline HTML, operator client and bundled server as build outputs. Resolve conflicts in those files by regenerating from the integrated source. Do not hand-merge compressed data or publish the branch over Pages. Leave previous versioned downloads alone.

```sh
cd Ager-Romanus
npm ci
npm run stage -- 4.10.0
node --test --test-concurrency=2 tests/*.test.js
npm run test:browser:report
cmp 'dist/Ager Romanus.html' 'Ager Romanus.html'
cmp 'dist/Ager Romanus.html' ../Ager-Romanus-server/client/index.html
cmp dist/Ager-Romanus-server.mjs ../Ager-Romanus-server/server.mjs
cmp dist/Ager-Romanus-server.mjs Ager-Romanus-server.mjs
cd ..
```

Use a current Node with JSON import attributes and install Playwright Chromium if necessary. Stage runs content validation and rewrites `play/`, so keep personal files outside it. If 4.10.0 has already shipped, use `npm run stage -- <next-version>` with the next free version. For a managed browser that blocks direct file navigation, the project’s offline fixture works with system Chromium.

```sh
cd Ager-Romanus
CHROME_PATH=/usr/bin/chromium AGER_OFFLINE_FIXTURE=1 node --import ./tools/playwright-system-chrome.mjs tests/lives.browser.mjs
cd ..
```

Review the staged paths and add resolved files, including deleted and new hashed scripts in `play/`. Then check `git diff --cached --check` and `git ls-files -u` (must be empty), commit the merge on the integration branch and use the repository’s normal review process to land it on main. Keep publication separate from integration. The full browser run is a recommended pre-merge check.

### Evidence and next playtests

* In a like-for-like comparison with `e962097`, the initial compressed `ager-js` block fell from 8,658,780 to 2,587,327 bytes. The entire offline HTML is still about 64 MB. A two-parcel road preview on one 96 × 96 map took about 98 ms before, 31 ms initially now and 6 ms for subsequent drag previews (local Node medians over 13 runs). Profile other map sizes and devices before extrapolating.
* The simulation tests exercise a purchase and settlement in all 53 openings, all 35 charter and site combinations, saves, replay and the civic Wasm bridge. The packaged browser check launched all 33 historical starts and the seven default charter years. Playwright drove the full transaction in Tarraco in 197 BCE at 1366 × 800 and a Greek town in 60 BCE at 390 × 844. Direct file navigation was restricted here, so the packaged runs used the offline fixture. The map and street were exercised in software WebGL. A public commission opened from the map, and a seller and live quote were selected on foot. Retest the final on-foot commission button, integrated GPUs, direct file launch and mobile Safari before release. The native CLI conformance test skipped here because Cargo was unavailable. The checked-in WebAssembly conformance vectors passed.
* Test coverage came from multiple runs. Of the original 262 test files, 248 passed in the sandbox. The 14 files needing browser, server or subprocess access passed on rerun together with the three new files added while the suite ran (58 checks). For the browser-backed Node tests, set `CHROMIUM_PATH=/usr/bin/chromium` if Playwright's own Chromium is unavailable. The project preload for browser journeys uses `CHROME_PATH` instead.
* Reproduce the first year with `node tools/compare-bargains.mjs 240`. The table below reports the net coins from the bargains alone over 45 markets. Four policies use the ordinary commands, without the weighing bonus or interventions in public business. Each run validates every market and checks the year-end save against the live state.

| Opening | Trust every seller | Inspect goods, protect against debts or pass | Check both risks, protect the one found or pass | As with one inspection, cover a bad lot’s deposit when possible |
| --- | ---: | ---: | ---: | ---: |
| Alba Fucens, 303 BCE | −1,258 | +142 | +343 | −138 |
| Fregellae, 177 BCE | −1,666 | +169 | +320 | −131 |
| Agyrium, 73 BCE | −1,196 | +184 | +368 | +4 |
| Corinth, 44 BCE | −1,220 | +144 | +336 | −116 |
| Imagined Spanish post, 180 BCE | −1,492 | +163 | +315 | −117 |

The cost of checking both risks fell quickly as the houses gained a merchant’s reputation. A year of two inquiries took only 48 or 49 parts of a day in total, against 45 for the single check. Buying support earned 9 to 15 promises per town, with no attempt to call them in. These figures come from one seed. Vary that seed and play against actual civic deadlines before tuning the value of a free inquiry or the cost of a favour.

* Audit return visits of the same neighbour, including death and succession. Future lots could respond to a closed route or a local shortage. Freeze terms when offered so a later change in the weather cannot rewrite an old receipt.

cd ..
git status --short
git diff --check -- Ager-Romanus/src Ager-Romanus/tests Ager-Romanus/tools
```

Use Node 22+ and the project’s Playwright Chromium. The browser suite builds again and starts its own server on port 4173. Keep the port free. Only stage reviewed changes, including the new hash-named client and background scripts and removal of the old client under `play/`. Commit the integration, compare it against `origin/main`, and use the repository's normal review and merge process. A change to source after staging requires another stage run. The older standalone file `Ager-Romanus/Ager-Romanus-server.mjs` is outside the staging script. The operator package uses `Ager-Romanus-server/server.mjs`.

### Quick checks on this branch

Run in `Ager-Romanus/` after staging. With Playwright's own Chromium, run each script directly. On a managed Linux host that blocks local file navigation, the existing fixture intercepts the requested document with networking offline. For example, with system Chromium and a development server in another terminal running `PORT=4267 node tools/serve.mjs`, use the following.

```sh
node --test tests/campaign-years.test.js tests/private-hearings.test.js tests/street-rounds.test.js tests/pace.test.js
node tools/check-hearings.mjs 240
node tools/check-hearings.mjs 241
export CHROME_PATH=/usr/bin/chromium AGER_OFFLINE_FIXTURE=1
node --import ./tools/playwright-system-chrome.mjs tests/first-light.browser.mjs
node --import ./tools/playwright-system-chrome.mjs tests/every-opening.browser.mjs
export GAME_URL=http://127.0.0.1:4267
node --import ./tools/playwright-system-chrome.mjs tests/street-rounds.browser.mjs
node --import ./tools/playwright-system-chrome.mjs tests/walk.browser.mjs
node --import ./tools/playwright-system-chrome.mjs tests/guided-year.browser.mjs
```

### Checks on the candidate

* All 263 Node test files passed across the full run and targeted reruns. This includes the JavaScript and checked-in WebAssembly simulation checks. The native Rust executable was absent. The initial sandbox run blocked child processes and loopback access. The affected files passed with those available and system Chromium selected.
* A Chromium journey started each of the 40 government records through the offline UI and compared historical starts with simulation hashes. A separate browser check used an imagined non-default year, then played a hearing from the first witness through the household record on desktop and phone layouts. The offline checks used the managed-browser fixture. Double-click launch still needs a local desktop check.
* The hearing audit played all four cases for all 53 date and charter choices at two seeds. All 424 settlements upheld the rulings made from the evidence. The unit tests also cover mistakes, compromise, an empty purse, a full day, absence, conflicting orders, loading and replay.
* The hosted build passed the WebGL caller, proposal and lobbying journey. Targeted browser checks also covered the guided year, town gallery, tour, embassies, interiors, walking and touch controls. Run the full browser report on integration.

### Opening measurements

Seconds after pressing Begin, one paired run per town, seed 240, default graphics and a fresh Chromium 156 at 1366 × 768 with SwiftShader. The baseline was `e962097`, the candidate `0a92a50`. Both ran from source on loopback. A build was running on the same machine and this benchmark is sensitive to competing CPU work. These are observations on a software renderer. Repeat on idle hardware before setting a performance budget.

| Town | First timer in play, main | First Light | First completed frame, main | First Light |
| --- | ---: | ---: | ---: | ---: |
| Agyrium 73 | 16.24 | 3.96 | 21.85 | 16.59 |
| Sinope 45 | 10.46 | 5.57 | 14.76 | 12.67 |
| Tarraco 218 | 10.95 | 2.43 | 15.00 | 9.92 |

The first timer is the first 16 ms polling callback that sees the playing state. The second measure waits for a rendered frame and no outstanding graphics fence. The first figure can hide a later long stall. To repeat, serve the baseline and candidate project directories separately, then run the following in the candidate project. Omit `SWIFTSHADER` for the default renderer and adapt the browser path to the host.

```sh
BASE_URL=http://127.0.0.1:4269 GAME_URL=http://127.0.0.1:4267 SWIFTSHADER=1 CHROME_PATH=/usr/bin/chromium node --import ./tools/playwright-system-chrome.mjs tools/bench-opening.mjs
```

### How to extend it

* `src/campaign-years.js` derives the timeline from the records already used by the game. `src/founding-ui.js` accepts a suggested charter and year. `src/campaign-briefing.js` builds the arrival screen. Campaign art uses the existing credited collection. The illustrated scenes and street staging are reconstructions.
* `src/polity/local-testimony.js` selects the first matter and gives its local context and citations for each constitution. The other three use comparative sources. See `PERIOD-AUDIT.md`. A private settlement by consent gives a character with no public office a meaningful choice. It spends family resources and never grants public powers.
* `src/polity/hearing.js` owns the command, evidence, costs, state validation, return and record. `hearing-stories.js` provides paired testimony and findings. One side is right for this seed. `src/hearing-ui.js` renders only what the player knows. The simulation resolves the return even if the player is away. There is no save field until a choice is made. Keep an older backup for use with earlier versions, which cannot replay `polity.hearing`.
* Treat the order of the four case keys and the per-opening first case as persisted data. If adding another story, version the sequence and update validation, intervals, artwork and numbering together. A good next step is a second set of **local evidence** for each case, keyed to the actual district and year. Keep reconstructed actions and attested claims separate.
* `src/street-rounds.js` reads cases, available proposals and votes. `rounds-ui.js` handles encounters, and `scene-walk.js` shares paths with manual walking. The same desk commands handle costs, schedules and outcomes. Named people use their own portrait model. Check the frontage of every new venue for clearance, including fences. Test sides of a motion, an absent voter and a day already booked.
* The 3D encounters need WebGL. Canvas players can hear private cases and use the desk. Lessons, remote viewing and the active guided year keep their existing controls. The private cases need a government. Deliberately older rule sets without one retain their own powers and street options.
* Keep the opening responsive. Keep 3D catalogue previews off the title page. Recheck hidden maps and render cost with the same viewport and seed. Prioritise a physical phone and an integrated GPU. Software-rendered Chromium can still stall while the first 3D scene finishes.
## 5.0.0 · Face to face (branch `feature/coram`)

**To merge, read [MERGE-5.0.md](MERGE-5.0.md).** What the player gets is in the changelog.

### Where things are

* `src/coram.js`: a matter as a scene (`sceneOf`): set, speaker, beats of text, answers with their price. Pure; it never writes to the world. A new place needs a line in `PLACES` only if the last resort, the fields, is wrong for it.
* `src/stage/coram-scene.js`: the seven sets (`SETS`), their light (`LIGHT`), the shots of the camera (`SHOTS`) and where people stand (`ABOUT`, `BENCH`, `WITH`). You are at the origin and look along +z.
* `src/coram-ui.js`: the course of a scene. It gives the same `polity.case` orders as the desk. While it runs, `coramLive()` keeps `answer()` in `main.js` from opening its card.
* `faceToFace` in `main.js` opens a scene and decides what follows; `paintKnock` draws the caller on the map. `settings.coram === false` restores the page. **The older `visit-ui.js` stays as the way without scenes.**
* `src/interior-figures.js`: gestures of talk (`speak`, `plead`, `press`, `count`, `fold`, `thank`, `sour`) beside the crafts in `ACTS`.
* `src/polity/boldness.js` (`polity.overstep`) and `src/polity/iudicium.js` (`polity.trial`), with `iudicium-ui.js`. `constitution.bold` exists only once somebody has done it, so older saves and pinned hashes are unchanged.

### Balance of the trial

Over 102 benches (34 openings, three seeds) for each kind of case, after striking the two worst judges: with useful money spent, 44 of 100 random pleas win; with useless money or a private charge, 17 to 18. Every case could be won by some choice. The one number that sets this is the `- 10` in `opening()`.

### Checks

* Unit: 1,471 pass. Two more need a browser and pass with `node --import ./tools/playwright-system-chrome.mjs --test`. After that run the rule of who can be summoned was corrected; `coram.test.js` ran again, the whole suite did not.
* Browser: the new `coram.browser.mjs` (sixty days in three towns), `guided-year` and `answers-and-pages` pass. `governed-town` fails here at “for, n against”, **and fails in the same way on untouched 4.9.0**: it reads a card that was already open. The other browser checks were **not** run.
* Everything was looked at with a software renderer, at 1280 × 800 and 390 × 844. **Not measured: a real phone, a real graphics card.** Nobody has listened to the scenes.

* Saves of 4.9.0 from three towns load with the same hash and run on for 200 days. A save in which somebody has acted unasked is refused by 4.9. The built game in `play/` was played for forty days.

### What I would do next

1. **Let them walk in.** The next caller appears in his place. `figures.set` can already walk people out; walking in needs the same path turned round.
2. **Second set pieces on the same stage:** the dinner party, the funeral, the auction of contracts (`letting`), the hearing in the senate. Each is a set, a cast and an `-ui` file as small as `iudicium-ui.js`.
3. **Voices of your household.** The steward could whisper one line about a caller, from `reasonsFor` in `polity/reasons.js`.
4. **Rivals who overstep.** The rules ask whether it is you; `boldness.js` could serve everybody, and you could be the accuser or a judge.
5. **The town is still sparse at its opening** and the country page is still made of repeated tiles without WebGL.
## 4.10.0 · Three board games

Little soldiers (*latrunculi*), twelve points (*duodecim scripta*) and three pebbles (*terni lapilli*), on the title page beside the chariot race and at a friend's table in a campaign. On the branch `board-games`.

### Where things are

* `src/boards/`: one file of rules and one opponent for each game, pure and without a page. All three have `begin`, `moves`, `play`, `outcome`, `think`. `lore.js` has the words, the evidence for every rule, and the settings of the three strengths; it is all of this that the simulation may import (`tests/core-purity.test.js`). `opponents.js` brings rules and settings together.
* `src/board-ui.js`: `playBoard` keeps a game (turns, marks, talk, keys, dragging); `showBoard` is the title page's plan, `showChallenge` the campaign's, `boardButton` the button on somebody's page. `KEEPERS` says for each game which stone lies where.
* `src/stage/board-scene.js`: court, table, boards, stones, opponent. `stage/dice.js`: two cubes with mass; what they show is decided before, and the marks are turned to fit.
* `src/board-games.js`: the orders `board.open` and `board.close`, in `ventures.js` with the others that are given in person. No state of their own: rest and pending games are read from the journal, as for the public games.
* `src/pastimes-ui.js`: the submenu. `stage-plan.js`: the dialog that games, plays and boards share.
* The opponent thinks in the background worker (`JOBS.board`). From the unbundled sources there is none, and he thinks in the page for up to 0.8 s.

### Decisions

* Which three: one like chess, one with dice, one short. Ulrich Schädler's reconstructions for the first two. The mirror from Praeneste is **not** cited for the twelve points: the British Museum now follows those who see the game of five lines.
* Three pebbles was worked out to the end (3,870 positions): whoever begins in the middle wins. The first stone may therefore not go there, and two perfect players draw.
* The weights of the two larger opponents were found by letting them play themselves. The scripts are not kept.
* "Friend" means well disposed or better (a tie of 15), or nobody could be visited in the first year.

### Rules for changes

* `scene.show(list)` moves whatever lies elsewhere than before. Never move a stone behind its back.
* Shadows of small things need a narrow box of light (`start`). `stage.cover` alone gives none.
* `stage.ease` resets the camera; use the scene's own `ease`.

### Checks

* Unit tests: 1486, of which 1483 pass and 1 is skipped. The other 2 (`packs-offline`, `spatial-ambience-pcm`) want Playwright's own Chromium, which was not installed; both pass with system Chrome (`CHROME_PATH=… node --import ./tools/playwright-system-chrome.mjs --test …`), and failed the same way before this work.
* Browser checks, all with system Chrome and all passing: `board-games`, `stage`, `journeys`, `title-effects`, `situation-sounds`, `situation-scenes`, `layout`, `typography`, `ui-smoke`, `shared-ui`, `every-answer`, `answers-and-pages`, `content-security`, `offline`, `newest-version`, `society`, `interior`, `embassies`, `evidence-ui`, `mobile-hud`, `keyboard-only`, `presentation-regressions`. The other 83 of the 105 were not run for this version.
* Both packaged builds were opened and the opponent thinks in the background thread in each.
* **Not tried:** a real phone, a real graphics chip, Firefox or Safari. Everything was drawn in software, so nothing is known yet about frames per second at the table.

## 4.9.0 · Weak graphics chips, and Firefox

* **The town that stands still is drawn once and kept.** Only people, carts, boats and water are drawn into each picture. Until now every picture drew the whole town, about 2.5 million triangles at twice the dots of the screen, on every device.
* **"Adaptive" now adapts.** The game measures how long the graphics chip needs for a picture, picks one of five levels, remembers it, and always leaves the chip time for the page and the browser. Settings show the level in use.
* While the map is dragged or zoomed it is drawn more coarsely, and finely again when it rests.
* **The country view held up the whole page in Firefox** by copying its ground from one canvas to another in every picture. The ground now lies under the drawing.
* On foot, people far off or behind you are no longer drawn, and shadows of houses are kept.
* In fast play the town is rebuilt less often on slow chips, and shaders are no longer compiled again at each rebuild.
* The small map is painted again only when a parcel changes. Labels in the town no longer hide behind the buttons at the edge.

### How it works

* `pace.js` holds the levels and decides between them by the time from sending a picture to its fence. A level found too heavy is not tried again in the session. `firstLevel` only guesses where to begin.
* `scene-lighting.js`: everything of `landscape.group` except the water is on layer `STILL`. `frame` keeps the still town, `lit` its corner shade and shadow, `live` a copy with what moves drawn into it. A dot whose depth is still that of `frame` uses `lit`; all others are measured afresh.
* `renderer.dirty = true` means **the town has changed** and draws all of it again. For figures, marks and labels call `renderer.touch()`; for light and season `touch(1)`. One wrong `dirty` a frame undoes the whole gain.
* Never read or copy a WebGL canvas in a loop (`drawImage`, `readPixels`): Firefox stops the page until the chip is done.
* Give every render target its storage at once (`sized`). Otherwise the town vanished after a change of level; `tests/kept-town.browser.mjs` guards this.
* Retired parts of the scene are disposed of after their successors are drawn (`retire`), or their shaders go with them.

### Measured

Firefox 162 on two processors with Mesa's software drawing (no graphics chip), Tarraco at 1366×680, the page posing as "Intel(R) HD Graphics". Turns of the page per second, which is what a hand on a button feels:

| | 4.8.1 | 4.9.0 |
| --- | --- | --- |
| Town, time running | 0.5 | 37 |
| Dragging the map | 0.3 | 20 to 33 |
| Country | 0.2 | 50 to 58 |
| Street | 0.3 | 33 to 52 |
| Ten days a second (a town without government) | 0.3 | 8 to 28 |

Pictures of the town itself: 0.2 a second before, 5 to 10 now. **Not measured: a real Intel chip.** The five levels were set by reasoning and by these figures. If one is wrong for a chip, `__AGER__.graphics()` in the console gives `level` and `latency` (last picture and last whole town, in ms).

### Checks

* Unit: the full suite ran on the pushed release. Two tests failed and were brought up to date: `building-index` (whoever changes a house within a tick calls `touchHousing`; checked in four towns over two years, no use of a stale figure) and `package` (two new technical notes in `docs`).
* Browser: 32 pass. `lessons` and `quiet-town` ran out of time once in the long run and passed in five repeats; the cause of the slow moment was not found. `scene-static-batches` swapped the town by hand and now asks for a whole picture.

## 4.8.1 · Scrollbars

* **On a computer every page had a white scrollbar of the browser's own.** They are now thin and bronze, on light pages and dark plates alike. The rule stands once, for everything that scrolls.
* The tabs of "Trade & neighbours" fit a window 1024 pixels wide.
* The mouse wheel moves the tabs, the accounts and the building menu where they run on sideways.

The faults were missed because Playwright starts Chrome with `--hide-scrollbars`. `tools/playwright-system-chrome.mjs` no longer lets it: checks now see what a desktop shows.

Checks on 4.8.1: 16 browser checks and the 37 unit tests that read styles, versions or the hosted build, all pass. The full suites ran on 4.8.0.

## 4.8.0 · Every press is answered

The owner had found that some actions seemed to do nothing. Every control on every page was pressed by a script in six towns (Cosa 197, Ostia’s harbour office, Tarraco, Corinth, an imagined colony, and a town without a government), at 1280 and 390 pixels, and what could be seen afterwards was compared with what had been there. Every page, map, menu and scene was then looked at, at both sizes.

### Why it was silent

* CSS hid `#toasts` in four states: an open sheet on a phone, a page, a visit, a fight. **Do not hide it again.** News of the town waits in those states; whatever answers the player carries the class `over`. `raiseToasts` makes the box a popover, so that it lies over the browser’s own dialogs too.
* `notify` wrote on the page, and the page closed in the same breath: `closePanel` now hands a fresh message on.
* An order without report and without a figure said nothing: `issue` asks after all others have spoken whether anybody did (`spoken`), and if not says `doneWords` (`done-words.js`). A new order needs an entry there only if “Done: ” and the words on its button will not do.

### Rules for new pages

* A button for an order: `order` in `polity-ui-kit.js`, or on the older pages `${shut(w, command)}` from `ask-instead.js`. Never a bare `disabled`: give it a `title`. `whyShut` in `main.js` reads it out when it is pressed.
* Forms with `data-society-command` or `data-logistics-command` are weighed by `weighForm` as they are filled in.
* `sayOnce` removes a second identical offer or refusal from a page.
* `tests/every-answer.browser.mjs` fails on a button shut without a word and on a page that runs over the side, on 38 pages at both sizes.

### Speed

* `saveNow` saves in the worker. `brokerPanel` draws the roads up once (`graphPass`). The watch map and the countryside were drawn two and three times over at each opening.
* Still slow the first time, without a graphics card: faces (up to 0.8 s for the first), the editor (about 1 s), weather (0.6 s).

### Checks

* Unit: 1,428 pass, 0 fail, 1 skipped (the native Rust build). They ran before the MP3 sounds of another session were merged; the files that merge touches were run again after it.
* Browser: 33 of 102 on the merged release, all pass. Layout measured on every page at 320, 390, 820 and 1366 pixels, in four towns.
* The crawl (`every control of every page, before and after`) is not kept as a test: it takes ten minutes a town. Two towns of the last round were cut short. **Not measured: a real phone, a real graphics card.**

## 4.7.1 · Regression check from 1.54 on, pauses, one town that would not start

### The fault that mattered

`harbor` (Ostia 240, the harbour office) could not be begun from the title page since 4.0: `beginPolity` threw, and the page showed the engine’s message. `main.js` kept its own list of scenarios with legal households and had left this one out; `startCampaign` had not, so every unit test, audit and random game passed. The browser check of all campaigns starts them with `ungoverned` and passed as well. **`magistrates(scenario, content)` in `mandates.js` is now the one rule for both.** `tests/every-opening.browser.mjs` begins all 40 openings as a player does and compares the hash of each real town with the world of `startCampaign`. Run it before every release.

### What was compared

Orders, pages, settings and data attributes of every release from 1.54.0 to 4.6.0 against 4.7.0, and a walk through seven of them in a browser. Gone, and on purpose: `guide-time`, `hide-guide`, `outer-atlas`, the wall siege of 2.4 (battles replaced it in 2.5), the setting “Expanded evidence”, and in governed towns the council, civic stories, accounts and provisions pages (matters, the day, the desk and the books replaced them). `contact-sound.js` went in 3.0; why was not looked into. Saves of 3.5, 4.0 and 4.4 load and run on; older ones are refused with a clear message.

`npm run measure` had lost its line in `package.json` when 4.7.0 was joined. It is back.

### Speed

Software drawing, two processors; “before” is 4.7.0 on the same machine.

| | 4.7.0 | 4.7.1 |
| --- | --- | --- |
| Drawing the town anew, 40 s of fast play at Cosa | 17.1 s | 7.0 s |
| The panels round the map, same run | 20.4 s | 10.5 s |
| Sixteen bodies modelled | 2,115 ms | 492 ms |
| Relief of the Mediterranean | 1,683 ms | 130 ms |
| 400,000 questions where the ancient sea lay | 375 ms | 24 ms |
| Searching a site for every work, all openings | 15.2 s | 1.7 s |
| Plain picture: longest pause while playing | 1.5 to 2 s after each change | about 0.7 s, seldom |

* **Resting:** `setWorld` in `scene-renderer.js` (`stale`, `restUntil`) and `repaint` in `renderer.js`. Paused, or with another world, nothing waits.
* **Slices:** `scenery` in `renderer.js` is a generator; `paintOverview(budget)` paints it on a second canvas and exchanges the two.
* **Modelled once:** `person` in `creatures.js`, `tress` in `heads.js`. Whoever draws one takes a copy; do not change what they return.
* **Before the first deed:** `LocalRecovery.ready`. The snapshot is made in the worker and stored only with the first deed.
* **`publish` in `extensions.js`** reads the world only when somebody has subscribed.
* **`firstSite` in `works-impact.js`** stops at a refusal that holds for the whole town (`TOWNWIDE`). A new refusal of that kind belongs in the set.

### Hunting

All 40 openings were played for 900 days by a random player, two towns for 15 and 18 years, and about 5,000 random clicks went through eleven towns in the browser, in 3D, in the plain picture and at phone size. Memory stays flat over eight campaigns, and over the 18 years. No crash is left that these found.

### Checks

* Unit: 1,425 pass, 0 fail, 1 skipped (the native Rust build).
* Browser: 27 of 101 were run on this release and pass. Eight of them had to be repaired first, none for a fault of the game: six harnesses of the 3D view lacked the path to `fflate` since 4.7.0 and could not load; `walk` held a key for half a second and passed by luck where a frame takes longer; `quiet-town` could switch time on again in place of off; `scene-static-batches` still expected a model for the granary, which is drawn in code.

**Not measured: a phone, an ordinary laptop, a real graphics card.** In the plain picture the start of a campaign still stands still for about 1.5 s here.

## 4.7.0 · Speed, and the faults found in 4.3.1

Two briefs were built whole: “speed and memory” (P1 to P14) and “faults to fix” (B, H, U, G, and of section 5 only “Also to settle”). No page was merged or removed. The work was begun on 4.4.0 and joined with 4.6.0, which another session had published meanwhile.

### Before and after

A container with two processors and no graphics card; the browser draws in software. “Before” is 4.4.0 on the same machine.

| | 4.4.0 | 4.7.0 |
| --- | --- | --- |
| A day through the journal (Cosa, Fregellae, Tarraco) | 57 / 68 / 55 ms | 3.0 / 2.6 / 2.8 ms (the day alone: 1.3 to 3.1) |
| 720 days at the same three | 3.0 / 4.9 / 2.7 s | 2.0 / 2.6 / 2.3 s, same state hash |
| Autosave: how long the page stands still | 200 to 340 ms | 10 to 20 ms to hand over, 3 to 8 ms to store |
| Pictures fetched before the title stands | 43, 8.2 MB | 2, 0.63 MB |
| Script of the hosted game | 13.8 MB | 6.0 MB |
| “Begin”, two runs | 5.4 / 7.1 s | 3.5 to 3.9 / 5.6 to 6.1 s |
| The day of a raid | 89 to 286 ms | 24 to 41 ms when rehearsed; 103 ms the first time |
| Ground texture (calculated) | 89 MB | 22 MB |
| Single file | 80.7 MB | 63.0 MB, and 19.4 MB of sounds beside it |

`npm run measure` prints the figures and fails when one has grown by more than a quarter over `tests/fixtures/speed.json`; `tests/speed.test.js` checks the sizes with the unit tests, not the times. `--write` sets new ones.

**Not measured: a phone, an ordinary laptop, a real graphics card.** Step 5 of the brief asks for them and there is none here. P14 was to be measured on a card first; it was built without that. Shaders are compiled side by side, and errors are not asked for in a release build (`AGER_RELEASE`). If a town stays black on some machine, look there first.

### Where things are

* **Journal** (`local-recovery.js`): written first, done once, sealed with a hash every 30 days or entries. The checkpoint is made in a worker (`background.js`, `background-client.js`; the page does it where there is no worker). A journal carries the release that wrote it. One of another release is proved by its own chain of hashes and played on under today’s rules.
* **Saves** (`save-shelf.js`): content is stored once, under its hash, **beside the saves and not taken from the running game** as the brief had it. A later release has other content, and old saves would have had none.
* **Raids:** `rehearse` and `fought` in `combat.js`. A rehearsed fight counts only if ground, plan and orders are the same to the last figure.
* **Loose files:** `loose-data.js`, `art-models.js`, `colony-relief.js`; `tools/lean-media.mjs` takes models, relief and the extra recordings out of the script.
* **Stones** `stones.js`, `inscriptions.js`; **water** `water-measure.js`, the only place that says how many homes have it; **aims** `aims.js`.
* **Buttons of the older pages:** `ask-instead.js` (`refusal`, `askInstead`, `paidFrom`).
* **Numbers and nouns:** `number-words.js`. New text uses `tally(n, 'coins')`, or `counted` in `kernel.js` where the verb changes too; `agree` puts right what older rules and saves say. `tests/plain-pages.test.js` reads every page of five towns for a year.
* **Lines that explain themselves:** `line(ref, html)` in `polity-ui-kit.js`; `why` draws the “?” and belongs once in a section.
* **Type:** `--least` in `styles.css` is the smallest size. **Names on maps:** `map-chrome.js` gives the boxes of the controls.
* **`Ager Romanus sounds.js`** belongs beside the single file and into `client/` of the server. `npm run stage` and `npm run package` put it there.

### What the brief had otherwise

* **G1:** `estateLane` was not the cause. No lane of any town crosses water. The “road” over the sea at Cosa was the town wall, drawn larger than its ground.
* **`society.purchaseLand`** has no button and stays: old journals, saves and the conformance runs hold it. The reason stands in `society.js`.
* **Dead functions:** ten deleted, six no longer exported. Kept are those that a tool or a test needs to check the game’s own data.
* **`network.js` and `server.js`** are the shared server (`npm run server`). The game never loads them.

### Found on the way

* The table of 4.4, run again (`node tools/measure-stakes.mjs 24 2520`): doing nothing 1 of 24 chief magistrates (target 1 at most), first answer **9** (target 4 to 8), steward and canvassing 16 (14 to 18), bread when doing nothing **88** of 100 months (75 to 85, as in 4.4). The second is over by one. I have not tuned it away.
* On the region map the Via Aurelia still runs over the water south-east of Cosa: the road is surveyed, the coast simplified. Not touched.

### Sources

Dates and names of the H list were checked by web search. **Livy himself was not opened.** The praetors after 194 come from secondary lists, Numidia in 46 and Syracuse in 212 from general knowledge. Whoever has Livy at hand should compare `content/constitutions/holders.json`. The friends at Rome are invented men and are marked so.

### Checks

* Unit: 1416 pass, 0 fail, 1 skipped (the native Rust build), on the joined release build.
* Browser: 25 of 100 were run on the joined release and pass, in Chrome on a software renderer; `lessons` failed once while other work ran beside it and passes by itself. Another 11 passed before the join, `client-flows` and `situation-scenes` among them, and were not run again.
* Layout: at 320 × 568, 390 × 844, 820 × 1180, 844 × 390 and 1366 × 768 no control lies under another on the title page or in the town (1366 was looked at before the join). At 320 the open guide, a sheet that closes, covers four. On 24 pages at 390 no type is under 13 pixels, no evidence mark under 4.5 to 1, and no target under 32 pixels but one play button, two short links of 27 and 29 pixels, and check boxes, which their labels enlarge.
* Saves and journals of 4.4.0 and of 4.6.0 from eight openings were opened, and the saves run on for 300 days. Worlds of the older rules give the same hash as in 4.6.0 after 900 days.
* The figures of the table were taken before the join. The script has since grown to 6.2 MB with the new matters, and the single file is 63.1 MB.

## 4.6.0 · Step 6 of the 4.2 brief

All six steps of the brief are built now.

* **Matters:** `matters-elsewhere.js` (Fregellae, Alba, Paestum, Brundisium, Placentia) and `matters-provinces.js` (Aquileia and beyond, Puteoli, imagined towns) are joined in `TOWN_MATTERS`. `tale-kit.js` holds what they share. A new one is one entry; `every other town has matters of its own` fails if it has no source or is told in the wrong town.
* **Coverage:** `OPENINGS` (33 real ones) and `IMAGINED` (7) in `tools/check-position.mjs`. The brief counts 34 because it takes the imagined colony of 194 with the real towns. `npm run validate` enters every phase of all forty, in about four minutes.
* **Labels:** `evidence.attests` says what the sources do say; `mark` shows a disc three quarters full (`dot` in `polity-ui-kit.js`). The rule `guess-attested` in `check.js` refuses a note with “guess”, “assumed” or “invented” under an attested label without it.
* **Language:** `counted` and `listed` in `kernel.js` (one and many; a, b and c), `nameIn` and `affairIn` in `state.js` (inside a sentence), `deedsIn` in `polity/index.js` (what an officeholder has done). Use these.

**Checks:** 1,380 unit tests pass (the native core is skipped), one of them only after a repair that was tested by itself; after the last changes the 31 files nearest to them were run again. 26 of 100 browser checks were run and pass; `quiet-town` and `walk` failed once while other work ran beside them, and passed when run alone. Every opening and every imagined town was played for five years by an automatic player. The random player went through twenty openings. Campaigns saved in 4.1, 4.4.0 and 4.5.0 load and go on. `measure-stakes` with eight seeds gives Cosa the figures of 4.4.0: 0, 4 and 5 of 8 at the first vote, 88, 88 and 95 of 100 months with bread.

**Not done**

* About half of the passages behind the new matters are from general knowledge and were not opened: see the table in `PERIOD-AUDIT.md`.
* Only some of the new matters have a second scene.
* Nobody but automatic players has played a town beyond the first three to its end since 4.3.
* Overstepping one’s powers stays unbuilt, as the brief says.

## 4.5.0 · Steps 4 and 5 of the 4.2 brief

The owner said go on after 4.4.0. He has written down nothing about his year at Cosa yet.

* **Whose table it is:** `filledBy: 'notables'` in the constitutions is a council of leading men in which your house sits (the three records of Ostia). `own-custom` stays closed: Kese, Sinope’s Greek council, Agyrium. `table(w, affair, fund)` in `state.js` gives everybody whose yes is needed, in order.
* **Petitions:** `polity/petitions.js`. `hear` weighs, `plead` and `named` move a motion past a Roman (`motion.plea`), `tableMonth` brings what the town needs without you, `PATRON_ORDER` is the friend at Rome. Works that Rome lets are carried by the proxy `OUTSIDE` (`decrees.js`).
* **Contracts:** `contracts.js` lets, `jobs.js` is the contractor’s side (`mayBid`, `BID_ORDER`, `JOB_MATTERS`, `contractInHand`). A contract has `offer` (your sealed bid) and `job` (your building site). `supplies.js` is the army contract of 218 (`constitution.supply`).
* **Private trade:** `ventures.js`: `share: true` on a stake, `constitution.carrier`. `mixing` says when an office and your goods meet.
* **Alone:** `alone.js`. A new act is one entry in `ACTS`. `tests/alone-and-trade.test.js` fails if a position settles nothing in its first days.
* **Map:** `asking.js`: `role` is `build`, `ask` or empty. `siteCheck` in `works-impact.js` follows it. A proposal may carry `place: { tile, building }`.
* **Pages:** `business-ui.js`. A matter whose option texts are told after the answer has `afterwards: true`.

**Older faults found on the way:** answers may not touch `w.stone` or `w.timber` by themselves; `stock` in `kit.js` books them, and a test answers every caller in every way. `makePerson` copies what it is given: before, it wrote into a shared table, so that one campaign changed the next in the same page. The random player found three more: `f.deputy` outlived its man, `monthlyLines` knew no word for `blocked`, and `ctx.act` carried out what the gate had allowed only as a contract.

**Checks:** 1,379 unit tests pass, those of the native core skipped. 26 of 100 browser checks were run, those that touch the pages, the map and the lessons; all pass. A random player gave every new order in fifteen openings for two years and a half, and campaigns saved in 4.1 and 4.4.0 load and go on.

**Not done:** contracts for supply exist only at Ostia in 218. The sums are small beside a family’s purse in small towns: a well leaves about twenty coins.

## 4.4.0 · Feedback and stakes: Release 2 up to the gate

**Here is the gate.** The owner plays a year at Cosa. Contracts, private trade and the other towns wait until he says go on. Write down here where he skipped, where he was lost and what he remembered.

* **Answers:** `polity/said.js` holds the words, keyed `kind[/step]/option`; `voices.js` those of votes, favours and canvassing; `answers.js` puts them together (`record`, `reckoned` for cost and name, `constitution.answers`, at most 24). A new option needs a line in `said.js`: `tests/answers-and-visits.test.js` fails without one. `answer-ui.js` and `face-picture.js` draw them.
* **Visits:** `polity/sights.js` holds what is seen, by kind and step. `desk.js` (`toSee`, `worthGoing`) refuses a visit that would show nothing. `visit-ui.js` chooses the place; people stand before a door, in the atrium where the machine can draw it, or where the matter lies.
* **Raids:** `polity/raids.js` (`partOf`, `mayLead`, `raidsDay`, `raidOver`), page in `raid-ui.js`. `raidStage` gives the three stops, `seeRaid` in `main.js` opens the page. Each part carries its label and source. `watched` in `settlement-world.js` keeps raids on a governed town nine months apart in a war or beside a hostile people, eighteen otherwise: twelve in five years, as before, were too many for a coast in 197, and each now stops the clock.
* **Stakes:** `rivals.js` (the round of the candidates), `absence.js` (`suffers`, `thanked`, `fades`, `closeYear`), `standBy` in `people.js` (a promise is asked for before it can be broken), `paysFor` in `desk.js` (every gain has a payer). `appeal` in `government.js` knows no bonus for the player’s house.
* **Pages:** `fold` and `foldRest` in `polity-ui-kit.js`; `OPEN` in `polity-ui.js` says what a page opens with.
* **Entries:** the new things are `thing:…` in `polity/entries.js`.

**Placentia:** the threshold of 200 (`NEEDED` in `fates.js`) is 105 on Standard, no longer 90, because fewer raids leave a neglected town stronger. It holds by itself in one seed of twelve, and buys itself free in three.

### The table of the brief

`node tools/measure-stakes.mjs 24 2520`: Cosa 197, Standard, seeds 1 to 24, seven years.

| | Target | Reached |
| --- | --- | --- |
| Does nothing: chief magistrate at the first vote | 1 of 24 at most | 0 of 24 |
| Always takes the first answer, never canvasses | 4 to 8 of 24 | 7 of 24 |
| Follows the steward and canvasses | 14 to 18 of 24 | 14 of 24 |
| Months with bread for the poorer half, doing nothing | 75 to 85 of 100 | **88** (worst run 83) |
| The same, following the steward | 92 or more | 95 (worst run 88) |

The fourth figure is missed by three. Whoever does nothing is quaestor for one year of the seven, and after that other men hold the chest and buy grain. To press it lower the council would have to stay blind to an empty store, which makes no sense in a town of farmers, and the brief itself asks not to make the town helpless.

### Checks

* Unit: 1363 pass, 0 fail, 1 skipped (the native Rust build) on the release build, the pinned vectors of the older worlds among them.
* Browser: 38 of 100 were run one after another and pass, `answers-and-pages`, `raid-days`, `position`, `governed-town`, `first-year`, `guided-year`, `lessons`, `journeys` and `multiplayer` among them. The others were not run on 4.4.0. Six older ones were changed, because an answer card and folded sections now stand where they clicked.
* `journeys` found a fault of this version before release: in a fight “stand here” was refused. It is repaired.
* Campaigns saved by 4.1 and 4.3.1 in six towns were loaded and run on for 300 days.

### Not done, or guessed

* Nobody has played it. How often candidates go round, what a dinner is worth and how fast a name fades are set by the table, not by a source.
* On a slow machine a caller is met in the street before a house, not in the atrium.
* Matters that belong to one town exist for Cosa, Tarraco and Ostia only, as in 4.3. The general matters and petitions are answered everywhere.
* Not asked for and not begun: contracts, private trade, the other towns.

## 4.3.1 · The freeze

* **Cause:** `cityEncounter` counts a raid as near from eight days before, `militaryPicture` draws a band from four, and `updateHUD` read `field.aftermath.outcome` in between, where both were empty. The error was caught as “Simulation paused”, and every later repaint met it again.
* **Repair:** `alarmText` in `military-picture.js` is the only place that words the alarm; it has something to say whenever there is a threat. `drawn` in `main.js` runs whatever only shows the town: `updateHUD`, `renderPanel`, the frame and each step of `startGame`. Only a fault in `advance` itself pauses time.
* **Tests:** `tests/raid-days.test.js` (every day of every raid, all openings, three years; the save of day 113 in `tests/fixtures`), `tests/raid-days.browser.mjs` (seed 240 to day 130 with a save, a reload and a fault made on purpose).

## 4.3.0 · Where you stand: steps 1 to 3 of the 4.2 brief

**Here is the gate.** The brief wants the owner to play a year at Cosa before steps 4 to 6 are begun. Do not pass it without his word. Write down here where he skipped, where he was lost and what he remembered.

* **Your position:** `polity/position.js` is the model (`who`, `standing`, `mandate`, `own`, `paths`, `steps`, `dangers`, `falling`, `town`, `changed`), `position-ui.js` the page. `kindOf` chooses sentences, never rules. A new next step is one `add(weight, …)` in `steps`.
* **Entries:** `polity/entries.js`. A reference is `kind:key`; `why(ref, name)` in `polity-ui-kit.js` draws the “?”, `explain` in `main.js` opens it in place. A new order, purpose, figure, refusal code, defeat or Latin word needs an entry: `tools/check-position.mjs`, run by `npm run validate`, fails without one. It enters every phase of the openings in `TOWNS`; step 6 adds the other towns there.
* **Causes:** `because(w, cause, run)` in `polity/reasons.js` measures name, ties, Rome, patron and service before and after, and writes the difference down with its cause. Wrap whatever moves them. `placeDay` compares your rights with yesterday’s.
* **Callers and town matters:** `tale({ scenes, who, when, … })` in `polity/tales.js`; the data are in `callers.js` and `matters-town.js`. A later scene has `after` and `wait` and may answer the last choice with `text: { choice: '…' }`. `tell` is the only thing that opens them. `turn(w, kind, list)` gives yearly business other words; a matter without `yearly` rests for `FRESH` days. Petitions of the older engine: `AGAIN`, `RECURS` and `between` in `voice.js`.
* **Bread:** `climate.js` (what a country usually gives), `foresight.js` (the reckoning, monthly, `constitution.gap`), `bread.js` (answers, opponents, the explanation afterwards), `dealers.js` (`dealers` decree, grain ships `constitution.afar`).
* **Repairs:** F1 `tools/compare-policies.mjs` takes `town@year`; F3 `wanting` in `desk.js`; F5 `atHome`; F6 `NEEDED` in `fates.js`; F7 to F9 `eligible`, `yourCandidate`, `FREED`, `choose` in `government.js`. Tests: `tests/position-and-callers.test.js`, `tests/position.browser.mjs`.

### Bread at Cosa and the balance

Standard, seven years, seeds 11, 240, 412, 1, 2, 3 (`node tools/compare-policies.mjs 2520 11,240,412,1,2,3 ""`). “Fed” is the share of months in which the poorer half had 60% of its bread or more: mean of the runs, and the worst run.

#### cosa-218@197

| Policy | Fed, mean | Fed, worst run | Hungriest month | People, % of start | Said of the town | Chest | Lowest chest | Purse | Name | Votes won | Worst anger | Ended |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| no decisions | 93 | 82 | 24 | 771 | 46 | 412 | 3 | 3153 | 1 | 2 of 22 | 5 | 0 |
| follows the steward | 95 | 89 | 33 | 832 | 52 | 1238 | 0 | 2027 | 64 | 36 of 36 | 4 | 0 |
| cautious delegation | 93 | 78 | 26 | 798 | 48 | 276 | 1 | 3239 | 51 | 38 of 41 | 5 | 0 |
| active building | 92 | 79 | 18 | 826 | 55 | 348 | 9 | 2532 | 82 | 36 of 36 | 4 | 0 |
| estate first | 95 | 90 | 31 | 720 | 41 | 291 | 4 | 3107 | 26 | 28 of 49 | 5 | 0 |
| constant travel | 94 | 79 | 19 | 764 | 49 | 282 | 36 | 1205 | 13 | 24 of 50 | 5 | 0 |

#### tarraco-218@218

| Policy | Fed, mean | Fed, worst run | Hungriest month | People, % of start | Said of the town | Chest | Lowest chest | Purse | Name | Votes won | Worst anger | Ended |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| no decisions | 98 | 96 | 52 | 64 | 62 | 5516 | 2218 | 2867 | 1 | 0 of 0 | 5 | 0 |
| follows the steward | 100 | 100 | 62 | 73 | 61 | 404 | 0 | 2865 | 98 | 0 of 0 | 5 | 0 |
| cautious delegation | 99 | 97 | 54 | 60 | 58 | 7091 | 2218 | 2998 | 43 | 0 of 0 | 5 | 0 |
| active building | 98 | 95 | 49 | 74 | 71 | 6290 | 396 | 2876 | 99 | 0 of 0 | 5 | 0 |
| estate first | 99 | 98 | 58 | 43 | 45 | 6125 | 2218 | 3026 | 19 | 0 of 0 | 5 | 0 |
| constant travel | 99 | 96 | 52 | 63 | 61 | 6422 | 2218 | 2842 | 1 | 0 of 0 | 5 | 0 |

#### colony@240

| Policy | Fed, mean | Fed, worst run | Hungriest month | People, % of start | Said of the town | Chest | Lowest chest | Purse | Name | Votes won | Worst anger | Ended |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| no decisions | 100 | 100 | 100 | 131 | 67 | 1233 | 545 | 3246 | 1 | 0 of 0 | 0 | 0 |
| follows the steward | 100 | 100 | 100 | 132 | 67 | 1262 | 623 | 3211 | 82 | 0 of 0 | 0 | 0 |
| cautious delegation | 100 | 100 | 100 | 133 | 67 | 1234 | 529 | 3245 | 51 | 0 of 0 | 0 | 0 |
| active building | 100 | 100 | 100 | 133 | 66 | 1021 | 305 | 3229 | 95 | 0 of 0 | 0 | 0 |
| estate first | 100 | 100 | 100 | 132 | 67 | 1146 | 547 | 3309 | 43 | 0 of 0 | 0 | 0 |
| constant travel | 100 | 100 | 100 | 132 | 67 | 1294 | 507 | 612 | 21 | 0 of 0 | 0 | 0 |

Whoever follows the steward has bread in 95 months of 100. One seed has three droughts running and stays at 89: that is left as it is, because no council of that size could have bought its way out of it. Left alone, Cosa also does better than in 4.1 (93, where the poorest used to fall to 14%), since its council now buys; it still has months at 24%, and nobody votes for a man who has let everything lie.

### Checks

* Unit: 1345 pass, 0 fail on the release build, the pinned vectors of the older worlds among them.
* Browser: 35 of 98 were run one after another on the release build and passed, `position`, `governed-town`, `first-year`, `guided-year`, `keyboard-only`, `newest-version`, `all-campaigns-offline` and `multiplayer` among them. The others were not run on 4.3.0. `quiet-town` and `client-flows` fail when another heavy program runs beside them, because a card or a click waits only five seconds.
* `tools/check-position.mjs` over all openings, 199 states without pressing the buttons: nothing without an entry.
* A day at Ostia takes 1.5 ms (1.8 in 4.2), at Cosa 7.5 (8.2).
* Campaigns saved by 4.2 in six towns were loaded and run on.

### Departures from the brief

* Freed men at Carthage may be aedile or prefect, not duovir: Phileros was duovir at Clupea.
* The mice of Cosa, a joke of the fifth century CE, are told as an invention with their source.
* A crowd that has been sent away comes back after ninety days, not every month.
* The figure for a neglected Placentia is a threshold (90 on Standard), set between what neglected and active towns reached (62–77 and 123–141).

### Not done

* Steps 4 to 6: Ostia’s petitions, contracts, the map that fits the role, solo acts, private trade, the helper and town matters for the other towns, F10 and F11.
* Nobody has played it. The rhythm of callers (a matter of yours every 16 to 41 days, slower in winter) is a guess.
* Entries exist for all towns, but only Cosa, Tarraco and Ostia are tested phase by phase.
* **Read for this version:** Livy 21.61, 22.19, 22.22, 23.48, 27.9–10, 28.45, 33.36; Polybius 1.83 and 1.88; the entries for Vibius (AE 1981, 573) and Phileros (CIL X 6104). **Not read:** Livy 1.33, 29.37, 39.23, 42.32, 43.3; Orosius 4.11; Cicero, Brutus 72; Varro, On the Latin Language 6.20; Festus on the Sardinians and on the fish; Strabo 5.3.5; Rutilius 1.285–290. They are cited from general knowledge.

## Situational sound (4.2.0)

* **Tune here:** `src/sound-routing.js`. `TOWN` (bed level, crossfade, night, rain, storm, scene), `SCORE` (level, fades, silence afterwards, order of precedence, and for each piece `dwell`, `fresh`, `rest`), `DETAIL` (thresholds, dwell, spacing, `trim` per recording), `SELECT` (level, lock, which touch for which trade).
* **Who plays what:** `src/town-bed.js` the bed; `src/situation-score.js` the one piece of music and its silence, holding `RecordedScore` through `hold()` and `release()`; `Soundscape.lookClosely` and `select` in `src/audio.js` the close-ups and touches. `src/situations.js` reads fire, feast, crossing, pestilence, harvest and night from the record; the wall, the race, the play, the senate and a bargain call `sound.enterScene(name)` and the function it returns.
* **Files:** `assets/situations` (59 Ogg, hashes in `intake.json`), embedded by `node tools/build-situation-sounds.mjs`. The build moves them out of the script and re-encodes them; `tests/situation-sounds.browser.mjs` checks that every bed is still whole to the frame.
* **Not known:** nobody has listened to the mix. The levels are the pack's, evened out by measured loudness for eight close-ups. A speech in the forum has no piece of its own, because its timing is followed by ear.

## GitHub Pages

Pages builds `main` with Jekyll on every push; nothing else is needed. `_config.yml` lists what is **not** published, `404.html` sends old addresses to the game. `play/version.json` names the published build; the script in `tools/hosted-page.js` compares it with the page's own. Test: `tests/newest-version.browser.mjs`.

## 4.1.0 · What people say

* **Wording:** `polity/voice.js` puts the older engine's reports (`told`) and petitions (`asked`) into the words of a governed town; `report()` and `addDecision()` in `sim.js` call it. A new report may still speak in scores (`Trust +5`): `plain` turns them into words. Renamed titles must keep their picture and sound: extend the tables in `happenings.js`, `city-sounds.js` and `main.js`.
* **Dates:** `SUN` and `chronicleTiming` in `living.js`, `KNOWN` in `chronology.js`, `IN_SEASON` in `realm.js`. Days are counted from 1 March by the sun. The chronicle runs daily in governed worlds, monthly in older ones.
* **Imagined towns:** `CHARTERS` in `founding.js` (years, land, names, citizens), records `generated-*` in the constitutions (one for each kind, whatever the year), `STATES` in `polity/ground.js` for what stands there. `geography.like` borrows the houses and trees of a real place.
* **Works:** `polity/plans.js` (sites, mending, missing streets), shown by `plans-ui.js`. Orders: `build`, `polity.carry`, `polity.mend`; a decree keeps `mend` while the mason is at work.
* **Time:** `slot`, `book` and `firstFree` in `desk.js` take acts of more than four parts as whole days in a row.
* **Raids:** `byNight` in `battle.js`; `foe.ladders` in `combat.js`.
* **Answers in the street:** `answerOf` in `happenings.js` reads who settled a petition and how, in the old words and the new. A new way of reporting an answer belongs there.

### Checks

* Unit: 1299 pass, 0 fail, the pinned vectors of the older worlds among them; one is skipped, as no native Rust program is built here. New: `imagined-towns`, `works-plan`, `town-at-work`, `older-saves`.
* Browser: all 95 checks were run on one build, on a software renderer. One failed, `walk`: the long opening report was cried in the forum and pushed a button under the test's click. It is no longer cried there, and `walk` passes. Six more, `newest-version`, `governed-town`, `street-news`, `guided-year`, `keyboard-only` and `geography`, were run again on 4.1.0.
* All 34 openings and the six other kinds of imagined town ran two to three years with random orders. Every report, petition and refusal that came up was read (`told`, `asked`), and wrong names, doubled offices and raw order names were corrected.
* Five ways of governing, 90 runs of three years (`tools/compare-policies.mjs`): left alone, a town grows by 12% and wins 5 of 27 votes; careful delegation wins 24 of 34, building 29 of 33, constant travel 14 of 33. No run ended the town or the house.
* **Saves:** `constitution.version` is 2. `renew` in `sim.js` brings campaigns of 3.3 to 4.0 up to date (`redateNews`, `redateWar`) and leaves everything else alone; 15 campaigns saved by 4.0.0 were loaded and run on. Agyrium of 3.3 and saves of 3.0 are refused.

### Not done

* Nobody has yet played a full year to judge pace, and nothing was measured on a real phone or graphics card.
* The 25 single-file builds of 1.58 to 1.78 are still in the root. The specification wants verified Releases first, and the owner has not decided.
* The code for older, ungoverned worlds stays: their hashes are tested.
* Imagined towns have the map and the first houses of a new colony; an old one has a few public works more.

## 4.0.0 · Lives and land

* **New rules** under `src/polity/`: `kit.js` (what every matter is written with), `estate.js`, `renown.js`, `custom.js`, `neighbours.js`, `muster.js`, `matters-house.js`, `matters-world.js`. State in `w.constitution`: `estate`, `renown`, `leaders`, `muster`, `tokens`; in `w.desk`: `rules`. `completePolity` in `polity/index.js` gives them to older campaigns.
* **Pages:** `polity-ui-kit.js` and `estate-ui.js` beside `polity-ui.js`. Every page is in `TOWN_HUBS`; the phone's list `#hub-pick` is made from it.
* **Campaign starts:** `new-campaign.js`, used by the game, the tools and the tests alike. `lesson-worlds.js` makes the eight lesson worlds from it.
* **Help:** `first-year.js` (nine chapters; `holds` says when the calendar waits, `setDown` lets it run when an order is for tomorrow), `lessons.js`, `history.js` (Compendium: `PARTS`, `panel` of each article), `knowledge.js` (claims and sources), the how-to in `panels.js`, `RAIL_TIPS` and `KEY_COMMANDS` in `main.js`.
* **Words for governed towns:** `governed-wording.js` for buildings, `latin-names.js` for ranks, `nameFarms` in `polity/people.js`. Titles in tables shared with the older rules must not change (the Rust core has them too); put the new one in `RETITLED`.
* **Older story:** `monthlyStory` in `settlement-story.js` stops after the patron's succession when there is a constitution.
* **Causes, not symptoms:** `severedStreets` in `city-ui.js` groups what one gap in the street cuts off.
* **Sailing season:** `openSea` and `atSea` in `logistics.js`, the same table as `seaways.js`.
* Dates in texts: say the season, not the month. The civil calendar runs up to 119 days from the sun.

### Checks

* Unit: 1276 pass, 0 fail on 4.0.0; new ones in `tests/lives-and-land.test.js`, `tests/whole-game.test.js` (section 17 of the specification) and `tests/lessons.test.js`.
* Browser: all 95 checks were run on the last build before the version number changed, on a software renderer. Six failed at first: four named old wording and one left the guide on, and were corrected; `title-effects` passed when run again alone. `governed-town`, `newest-version`, `guided-year` and `keyboard-only` were run again on 4.0.0.
* All 34 openings ran a year, valid every five days. Runs of 900 days with random orders passed in eighteen openings.
* Five ways of governing, 40 runs of three years (`tools/compare-policies.mjs`): left alone, a town keeps its people and wins 5 of 17 votes; active building wins 10 of 14; no way leads in everything.
* Campaigns saved in 3.3 and 3.5 load and run on. Agyrium in 3.3 could spoil its own save, and such a campaign cannot be saved there. Saves of 3.0 are refused.

### Not done

* Nobody has yet played a full year to judge pace, and nothing was measured on a real phone or graphics card.
* The 25 single-file builds of 1.58 to 1.78 are still in the root. The specification wants verified Releases first, and the owner has not decided.
* The code for older, ungoverned worlds stays: their hashes are tested.

## 3.5.0 · The registers reopened

* **Registers:** `society-ui.js` serves both kinds of town. `ledgers` lists the pages by name; `data-goto-ledger` takes a name. `barred` gives the reason when an order is somebody else's.
* **Own decrees:** `polity.carry` in `polity/index.js` runs `execute` with `ctx.now`. `waitsForYou` in `government.js` says which decrees wait. A new purpose must act in `execute` or be listed in `STANDING`.
* **Comitia:** `countryCitizens` and `comitiaFavour` in `republican-governance.js`. The group `country` in `comitia.members` is only for governed towns.
* **Street disputes:** the matter `street` in `matters.js`; texts in `docket.js` and `street-business.js` (`dispute`, `disputeToday`).
* **Election day:** a poll keeps `read`: one row for each group in the order of the lot. Older saves lack it.
* **Whose order:** `affairOf` in `decrees.js` (`NEIGHBOURLY`, `ownBargain`).
* **Homes:** `syncHomes` runs again after `polityDay` in `closeDay`. Anything that moves people later in the day needs the same.

To look for lost features, compare the controls on every page of an old-rules town and a governed one (`oldTown` in `tests/helpers/free-page.mjs` starts the first). To look for bad saves, call `validateWorld` after every order and every day, not only at the end.

### Checks

* Unit: 1258 pass, 0 fail; new ones in `tests/nothing-lost.test.js`.
* All 34 openings, three years each, valid every five days. Ten openings, 900 days with random orders, valid after every order and every day.
* Browser: 43 checks run on 3.5.0 pass, on a software renderer. The rest last passed on earlier versions.
* Campaigns saved in 3.4.0 load and run on.

### Not done

* Provisions (the town kitchen, its plots, flocks and boats) has no page in governed towns; the specification folds it into the estates and the family villa.
* Contingents are drawn from the town only, not from the farms.

## 3.4.0 · In its place

* **Tabs:** `TOWN_HUBS` lists every page; `TAB_GROUPS` in `main.js` folds some into one tab with a second row (`#farm-switch`). A new page needs a hub entry, or it has no way back.
* **Joined houses:** `joined(w)` in `polity/people.js` reads the older alliances and loans; `candidates` and `appeal` in `government.js` use it. `house.js` `warm` changes the tie of the house's head (`r<id>`).
* **Promises:** `wordKept` in `polity/index.js`, called by `judgePromise` in `sim.js`.
* **Dates in reports:** `dayText` in `civil-calendar.js`. Older worlds keep "day N", because their hashes are fixed.
* **Notes:** `townNotes` in `advisor-notes.js` for governed towns.

### Checks

* Unit: 1249 pass, 0 fail (`npm test`), new ones in `tests/joined-pages.test.js`. After that run only the trend strip's CSS, and which guide the title screen shows, were changed; the tests for the guide were run again.
* Browser: 52 checks run on 3.4.0 pass, on a software renderer. `office-navigation` and `ui-smoke` found a strip too wide at 320 px and a harvest date on the title screen; both are fixed. The rest last passed on 3.3.0.
* Every page was opened at 390 and 1366 px in a town of 700 days and one of 430: no fault, no page wider than its sheet. Campaigns saved in 3.3.0 load.

### Not done

* Nobody has yet played a full year at Cosa to judge pace, and nothing was measured on a real phone.
* Cosa in 197 uses the street plan of 218.
* The code for older, ungoverned worlds stays: their hashes are tested.

## 3.3.0 · What is said of the town

* **`src/polity/regard.js`** holds the eight things said (`TALK`), the figure (`regardOf`), who sees to an affair (`overseer`, `yieldOf`), memory of judgements (`judged`), the yards (`yardsMonth`) and the monthly and yearly steps. State: `w.constitution.regard {now, was, went, people}`, `justice`, `springs`. `living.js` asks `drawn(w)` how many newcomers come; `sim.js` asks `watered` for health and `lotsOpen` for private houses. All of it is skipped without `w.constitution`.
* **Materials:** `supplied` in `contracts.js` lets a tender pass the older check as if the contractor's loads lay in the yard; `award` puts them there. `brings` is their number.
* **Watch:** `quarter` takes an optional `to` in governed towns; `civic.patrol` is refused there. `patrol(w)` reads whichever applies.
* **Fabric:** `src/town-fabric.js` decides, `infill, pentice, bounds, plot` in `domus.js` draw, `scene-architecture.js` places. `landscape.lots` tells the walker where the fences are.
* **Heads:** `src/stage/heads.js`; `headFor` in `local-life.js` chooses. Near by the painted face is used with only the hair that stands out.
* **Rooms:** `src/interior-use.js` adds to a plan; nothing is stored.
* **Openings:** `STATES` in `src/polity/ground.js`. It applies only to the second of the two worlds a campaign start makes.

Policies over five years, six towns, three paired seeds (`node tools/compare-policies.mjs 1800`):

| Policy | People, % of start | Said of the town | Chest | Purse | Name | Votes won | Worst food | Lowest chest | Worst anger | Ended |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| no decisions | 128 | 68 | 1821 | 3131 | 34 | 21 of 55 | 72 | 15 | 4 | 0 |
| cautious delegation | 129 | 68 | 1781 | 3109 | 49 | 46 of 64 | 72 | 109 | 4 | 0 |
| active building | 165 | 79 | 1159 | 3192 | 59 | 59 of 66 | 58 | 28 | 2 | 0 |
| estate first | 128 | 68 | 1904 | 3413 | 2 | 10 of 57 | 72 | 15 | 4 | 0 |
| constant travel | 128 | 68 | 1818 | 1763 | 42 | 38 of 62 | 72 | 15 | 4 | 0 |

### Checks

* Unit: all 1,243 tests pass, the Rust comparison included. All 34 openings ran two years on seed 240 without an error or an empty chest.
* Browser: the 73 checks run on 3.3.0 pass, on a software renderer. The others (chiefly `client-flows`, editor, extensions, multiplayer content) last passed on 3.2.0.

### Not done

* No human has played the year at Cosa. Nothing was measured on a real graphics card or phone.
* The 25 old builds are still in the repository root (not on the site). `Ager-Romanus/docs/old-builds.sha256` has their hashes for a move to GitHub Releases.
* The older provisions plots are still in the code for worlds without a constitution.

## 3.2.0 · On the way to market

* **Loads:** `burdenFor` in `local-life.js` gives a walker a load; the bodies and their gaits are `FOLK` and `CLIPS` in `stage/creatures.js`, the pairing is `GAIT` in `street-company.js`. Used only for people on foot who are doing nothing else.
* **Hosted build:** `tools/hosted.mjs` writes `../index.html` and `../play/`. Files are named by content. `npm run stage` calls it, and `tools/package.py` puts it in `Ager-Romanus-web.zip`. The root page no longer works from `file://`; `Ager Romanus.html` does.
* **Browser checks of older parts** call `oldTown` or `ungoverned` from `tests/helpers/free-page.mjs`. They set a mark on the civic-year box that `main.js` reads at Begin; no control sets it.

### Checks

* Unit: all 1,226 tests pass, the Rust comparison included, with the installed Chrome for the two that need a browser.
* Browser: all 98 checks pass, over several runs on a software renderer. `client-flows` needs up to 15 minutes there.


## 3.1.0 · Contracts, fields and crowds

Everything below exists only where `w.constitution` does. State lives in `w.constitution` (`contracts, unrest, billet, receipts, audience, referred, reapers, merchants, cargoes, stakes`) and in `w.country[].fields`. Each module validates its own part.

* **Rules:** in `src/polity/`: `contracts` (tender, bids, award, settle), `fields` (`bearing` is the one formula; panel and harvest both read it), `merchants` (voyages, `polity.stake`, `consignments`), `unrest`, `billets`, `audience`, `registers` (posts, feasts, annals: views that store nothing). Their matters are in `matters.js`. A matter's `options` may now be a function of the matter.
* **`build` under a decree** opens a tender when the work costs 60 coins or more; `contractable` says when. Command posts build with their own hands.
* **Streets:** `src/streets.js` runs one bounded search from all markets (`paths` in `water-service.js`) and keeps it until a day passes or an order is given.
* **Places:** `src/places.js`. `located` turns `place:…` into the older number before any check; the journal keeps the name.
* **Packs:** `content.government` in a pack, checked by `governmentFault` in `content.js`. See `docs/CONTENT-PACKS.md`.
* **Pictures:** `forumPlan` in `scene-civic.js`; `src/hour-tint.js` puts painted (unlit) materials under the light of the hour.
* **Tests:** `town-systems.test.js`, `government-packs.test.js`.

### Checks

* Unit: all 1,224 tests passed, the Rust comparison included, before the last changes to votes and succession; the six files those touch pass again after them.
* All 34 openings ran 1,080 or 1,800 days on seeds 11 and 240 without an error or an empty chest.
* Five policies over five years, six towns, three paired seeds (`node tools/compare-policies.mjs 1800`):

| Policy | People, % of start | Chest | Purse | Name | Votes won | Worst food | Lowest chest | Worst anger | Ended |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| no decisions | 131 | 3475 | 3144 | 34 | 21 of 55 | 58 | 51 | 4 | 0 |
| cautious delegation | 130 | 3304 | 3089 | 50 | 43 of 61 | 71 | 8 | 4 | 0 |
| active building | 132 | 3029 | 3078 | 61 | 55 of 64 | 65 | 139 | 5 | 0 |
| estate first | 132 | 3376 | 3364 | 2 | 9 of 60 | 58 | 130 | 4 | 0 |
| constant travel | 133 | 3375 | 1861 | 42 | 39 of 62 | 58 | 51 | 4 | 0 |

  Effort pays at the poll and is no guarantee. An idle holder wins 38% of his votes. **The size of the town and its chest hardly differ between policies:** the others govern well enough without you. That is the largest open question of balance.

### Not done

* **The gate:** no human has played the year at Cosa.
* **Still two engines behind one page:** night crews and the street patrol are separate orders; the older provisions plots remain in the code, unused by governed towns.
* **Rendering (15.2):** no new heads. Town fabric (shared walls, lean-tos) and rooms in use are as in 2.5. Nothing was measured on a real graphics card or phone.
* **Old builds:** the 25 HTML files are still in the root; this session could not create releases (HTTP 403). `Ager-Romanus/docs/old-builds.sha256` has their hashes. Upload each, compare, then remove all in one commit.

## 3.0.0 · Who decides

New campaigns carry `civicRevision: 'civic-v7'` and `constitutionRevision: 'constitution-v1'`. `civic-v1` to `v6` are gone: the owner dropped the old saves, so the specification's reference hashes and replays (5.1, Q3) do not apply. `governed(w)` is `!!w.constitution`. `startCampaign(id, {constitution: false})` gives the older modules by themselves, for their tests; no player gets it.

### Where things are

* **Records:** `content/constitutions/`. `constitutions.json` (35), the schema, and `holders.json` for attested names. `src/polity/check.js` holds the rules a schema cannot express; `src/polity/schema.js` is generated by `tools/build-schema.mjs`. `npm run validate` fails when either is wrong or stale.
* **Rules:** `src/polity/`. `state` (who holds what, `rights`), `decrees` (propose, vote, `gate`, `carry`), `government` (offices, polls, phases, programmes), `desk` (day parts, matters, mandates), `matters` (51 matters as data), `people`, `familia`, `country`, `dealers`, `revenue`, `fates`, `aims`. `index.js` is the only door: `beginPolity`, `polityDay`, `check`, `perform`, `validatePolity`. No rule asks whether an actor is the player.
* **Older orders:** `affairOf` in `decrees.js` gives each an affair. `gate` checks right, presence, decree and purse, then runs the order's own check with only that money in sight.
* **Sea and roads:** `seaways.js` (waters, risk, mishaps), `neighbourhood.js` (neighbours, links, the way to Rome), `river.js` (water and roofs today), `measures.js` (money).
* **Screens:** `polity-ui.js`, hooked in `main.js` by `ruled()`, `hubs()`, `REPLACED`, `renderPolity` and `watchPolity`.
* **Tests:** `constitutions`, `polity`, `repairs` (one for each repair) and `polity-ui`. `tests/helpers/free-town.mjs` serves the older ones.

### Checks

* Unit, including the Rust comparison: 1,201 tests, none failing once the two that need a browser run with the installed Chrome (`node --import ./tools/playwright-system-chrome.mjs --test …`).
* Browser: `tests/governed-town.browser.mjs` passes. **The 97 older browser checks are not adapted.** A run stopped after 28 of them, on a slow software renderer, had 11 failures: some timeouts, and some that build without a decree or look for registers that governed towns no longer show. The other 69 were not run.

## 2.5.0 · Man against man

New campaigns carry `civic-v6`; v5 is gone. `w.battles = {gates, camp, captives, last}` sits beside `w.peers`. Worlds without `w.peers` (older rules, Rust conformance vectors) still use `strike()` and `encounter.js`.

- **The fight:** `combat.js` is pure and integer (0.1 m, half-second steps, half-parcel grid, distance fields, one seeded stream). `createFight` → `step`/`command` → `outcome`; `resolve(fight, orders)` runs it to the end. Any change to it changes the outcome of replays.
- **Rules round it:** `battle.js` builds a fight from the town (`fightOf`, `pursuitOf`), settles it (`settle`) and holds the four orders `battle.fight`, `.pursue`, `.mend`, `.ransom`. Orders are `[tick, group, kind, x?, y?]`.
- **Seen:** `scene-battle.js` draws live fights and what is left, once for both the map and the walker (`renderer.battlefield`). `battle-ui.js` is the panel; `window.__AGER_BATTLE__` is the running session.
- **Recorded events:** add to `sieges.js`; `siegeOn` starts them by day.
- **Cities:** `cities.js` (plans, terrain in `heightOf`, `PEOPLE`), `stage/monuments.js` (drawings), `stage/abroad-scene.js`. A theatre cuts its own hollow. Tests check that every sight can be reached.
- **Finish of the stages:** `finisher` in `stage/set.js` (ambient shade, spill, haze); needs quality 1 or more.
- **Tests:** `tests/the-wider-world.test.js`, `tests/journeys.browser.mjs`.

## 2.4.0 · The world at the gate

New campaigns carry `civicRevision: 'civic-v5'`; everything below is absent under v1–v4 and in the Rust core, which never sees these campaigns' extra record.

- **Rules:** `peers.js` (state `w.peers`, monthly step, petitions, validation), `wars.js` (armies by year), `callers.js` (dealers and envoys; derived, only orders are stored), `battle.js` (the wall's worth), `visit.js` (journeys and acts), `ventures.js` (one table of the new orders; who is away may not give them). `dice()` in `kernel.js` mixes the scenario into the roll.
- **Scenes:** `gate-scenes.js` feeds `happenings.js`; the drawings are in `scene-happenings.js`. Smoke in the walker's sky is a uniform of `scene-walk.js` (`host.smokes`); from above it is a set of `plume` puffs.
- **The wall:** removed in 2.5.
- **Abroad:** `abroad.js` (plans, collisions and sights; tested for reachability), `stage/abroad-scene.js`, `abroad-ui.js`. A new place needs only a plan.
- **Tests:** `tests/the-wider-world.test.js`, `tests/journeys.browser.mjs`.
- **Open:** neighbours have the same rules in every period; raids still settle by one comparison of strength; the ports share one plan.

## 2.3.0 · What is going on

Reports, petitions, answers and states of the town are drawn at a place for a number of days. No rule, order or save format changed: everything is worked out from the record each time it is drawn.

### Where things are

* **What and where**: `src/happenings.js`. `RULES` gives each title a scene, a place, its days, and what a yes turns it into; `REFUSED` recognises a no by the words of the choice; `gather` adds what comes from the journal (games, speeches) and from levels (food, favour, epidemic, polling day). `stand` finds the ground: `room` searches free rectangles with a table of sums. A new petition needs one line in `RULES`, or it gets a crier in the forum for three days.
* **How it looks**: `src/scene-happenings.js`. `THINGS` are drawn with the builder's tools, `SCENES` place them and their people in metres about a spot whose -z looks at the house concerned. `scene-activity.js` turns the people into ordinary actors, so the bodies of the street, picking and night all apply. `art.thing` caches shapes; `plainWork` is the material for the economy budget.
* **When it is redrawn**: `happeningsKey` is part of `activityKey` in `scene-renderer.js`. It changes about once in seven days, and a rebuild takes some 50 ms on a software rasteriser.
* **The forum as a stage**: `src/stage/real-forum.js` offers the same tools as `set.js` but stands in the renderer's scene; `walker.film` lends it the walker's camera. `contio-scene.js` uses it when it is given a `host` with a finished forum, and otherwise the painted square. `assembly(w)` in `contio-ui.js` gives turnout and temper.
* **The town behind the course**: `src/stage/town-seen.js`. The town is turned and moved up behind the stand of honour, so its distance and compass bearing are not those of the map.

### Checks

Unit: 1,128 of 1,129 pass and one is skipped. Browser: 95 of 97 passed in one run; `extension-import-race` and `frontiers-integrated` ran out of time under load and pass alone. New: `tests/happenings.test.js`. Saves and replays of 1.88 in all twenty-one campaigns go on to the same state hash. The built file runs a race and a speech without errors.

### Known and left alone

* Which house has mourners or rubble is picked by number: the rules do not say whose it is.
* One scene of a kind is shown at a time, and twelve at most.
* District health and unrest that act on the rules (item 4 of the plan) are not begun; they would be for new campaigns only.

## 2.2.0 · Many countries

Places, peoples, means, age and upkeep now change what is drawn; the rooms, the circus and the forum were remade. No rule, order or save format changed. As in 2.1 the town, country and rooms use all this only for the `high` budget.

### Where things are

* **How a place builds**: `src/building-ways.js`. `BUILDING_WAYS` has one entry a town, with a note on what it rests on; `dwelling`, `premises`, `temple` and `lesser` deal a design for a parcel, always the same for the same number. To change a town, change its entry.
* **The builders**: `src/domus.js` (`houseOf(kind, style, seed)`, `madeOf(draw)`) and `src/works.js`. A town is given at most nine forms of poor, middling and rich houses together with their types, so shapes stay few enough to draw.
* **Wear**: `life(id, stage, condition, means)` fills an instance's *colour* with wear, paints and a number of its own. For these meshes the instance colour is not a colour: `edificeSurface` in `src/forge.js` decodes it. The attribute `skin` is the surface and, in its second part, the grain (1) and the field (2) or dado (4) of a painted wall.
* **The country**: `src/wayside.js` draws and strews; `place-look.js` has rock and roof tints (`QUARRIES`) and the soil in the rivers (`silt`). `bedrock` in `forge.js` is one for the page, set by `setBedrock` when a town is drawn.
* **People and goods**: `src/local-life.js`, read by `src/street-company.js`, the stages and `src/interior-figures.js`.
* **The stages**: `src/stage/set.js` gives a scene `raise`, `make`, `houses` and `plant`; `src/stage/furnishings.js` draws what stands there. They have one path for every quality: quality 0 (phones, software) uses the plain twins and 256 px surfaces. `landscapeOf` passes the town's geography and customs.
* **Rooms**: `createKit` in `src/scene-interior.js` takes the town's forged surfaces when it has them; `src/interior-figures.js` uses the bodies of the street.

### Checks

Unit: 1,119 of 1,122 pass and one is skipped; the other two only need a browser on the path and pass with one. Browser: 96 of 97 checks passed in one run; `extension-import-race` timed out under load and passes alone. New: `tests/variety.test.js`. Saves and replays of 1.88 in all twenty-one campaigns load and go on to the same state hash.

### Known and left alone

* Everything was again drawn on a software rasteriser. No frame rate has been measured on a real graphics card or phone. At Ultra the forum draws up to 7.5 million triangles with its shadows; `ease` lowers the resolution when a machine falls behind.
* The evidence notes were written from general knowledge of the sources and not checked passage by passage.
* Fields laid over steep ground can still show a corner of rock.
* The miniatures of the region and world maps are the same for every people.

## 2.1.0 · A closer look

The pictures at every scale were remade. No rule, order or save format changed.

### Where things are

* **When it applies**: `renderBudget` in `src/scene-model.js` gives `high` or `economy`. Everything below is drawn only for `high`; `economy` (Low, or a software renderer on Auto) keeps the 0 A.D. houses and the old shaders. The setting takes effect when the page is loaded again.
* **Surfaces**: `src/forge.js` bakes seventeen seamless squares into one array texture at start (1,024 px, 512 on touch screens). `wearSurface` gives one to a plain material, `edificeSurface` to a mesh whose vertices name their own (attribute `skin`), `forgeGround` to the terrain. Relief is in metres; keep it true to size.
* **Houses and works**: `src/domus.js` (`Builder`, `houseShape`) and `src/works.js` (`workShape`). Metres divided by ten. Each has a low twin in `userData.plain`, and `src/tiers.js` shows one or the other by distance.
* **Growth**: `src/turf.js` grass and corn round the eye; `src/greenery.js` trees for the country.
* **People and beasts**: `src/street-company.js`, `src/stage/creatures.js`. Now also used from above when the view is close.
* **The country**: `src/country-scene.js` builds it; `src/country-relief.js` places the camera and keeps the town dry; `src/hinterland-view.js` writes the names and moves the traffic.
* **Region and world**: `src/map-painter.js` paints the sheet; `src/map-studio.js` owns the one WebGL renderer the maps share, and photographs the miniatures. `content/geography/world-relief.js` holds the data; its sources are in `assets/geography/world-relief-sources.md`.

### Checks

Unit: all 1,058 tests pass, without `rust-core.test.js`; the Rust core did not change. Browser: 93 of 97 checks passed in one run. The other four needed new expectations (house designs are now dealt by a scatter of the parcel's number, so all four appear) or, for `regional`, an import map entry, and pass alone. New: `tests/finer-graphics.test.js`. Saves and replays of 1.88 in all twenty-one campaigns load and go on to the same state hash.

### Known and left alone

* Everything was drawn on a software rasteriser. Nobody has seen it on a real graphics card or a real phone, or measured a frame rate there. A town draws 1.2 to 2.4 million triangles near the ground.
* The rooms you walk into keep their models of 2.0, and so do the circus and the forum stage, apart from what they share with the street.
* The town's own boats are the old ones; `works.js` has finer ships.

## 2.0.0 · The magistrate in person

Three playable scenes (a chariot race, a play, a speech), the rules that make them matter, and modelled people in the street.

### Where things are

* **Rules**: `src/games.js` (orders `games.open`, `games.close`) and `src/contio.js` (`civic.speech`). Both need `civicRevision: 'civic-v4'`, which new campaigns get. **Neither adds world state**: the duty, the race waiting to be run, the palms and the promise are all read from the journal. `gamesDay` and `contioDay` run in `civicDay`. JavaScript only, like the rest of the civic year.
* **What an order carries**: a speech carries the choices and how many words were heard (`lines`, `voices`, `heard`, five digits each) and the simulation works out the worth in `weighSpeech`. A race carries only the place. `linesFor` and the effect tables are therefore rules: changing them for a released choice changes replays.
* **The race**: `src/race-model.js` is pure, seeded and stepped at 1/60 s. `drive` is the hired driver, `step` the physics. Tuned on scripted drivers: whipping all the way comes last, reining in at the posts wins about a third of the time against `normal` rivals. `pace` is the difficulty.
* **The scenes**: `src/stage/`. `sculpt.js` turns a list of masses into a skinned mesh (surface nets) and draws instances whose poses come from a texture; `creatures.js` holds the horse, the people and their movements; `set.js` sky, light, trees, houses, dust; `race-scene.js` and `contio-scene.js` the two places (a play is the second with `play` set); `layer.js` the window, keys, touch and the frame clock; `stage-sound.js` crowd and hooves. They use their own WebGL renderer, made on entry and released on leaving. `body.staged` stops the town's renderer and the calendar.
* **Screens**: `src/race-ui.js`, `src/contio-ui.js`, `src/play-ui.js`, `src/games-ui.js`; `openStage` in `src/main.js`; the last section of `styles.css`.
* **The street**: `src/street-company.js` draws the bodies within nine parcels of the walker; `figure` in `src/scene-activity.js` marks the parts they replace (`p.body`, `a.near`). Ground detail is in the composite shader of `src/scene-walk.js` (`footingHeight`).
* **Pictures**: `src/stage-plates.js` holds four pictures taken from the scenes.
* **For tests and tours**: `window.__AGER_RACE__`, `__AGER_CONTIO__`, `__AGER_PLAY__` while a scene is open.

### Checks

Unit: 1,053 tests pass, without `rust-core.test.js`; the Rust core did not change. Browser: 95 of the 97 checks passed in one run and the other two, `lessons` and `forced-recovery`, pass when run alone; both had failed under load. New: `tests/games.test.js`, `contio.test.js`, `race-model.test.js`, `stage.browser.mjs`, and a chapter in `guided-year`. Saves and replays made on day 240 with 1.88.0 in all 21 campaigns give the same hashes here, and still match 200 days later. The staged single file was opened once more: the race and the speech are drawn, with no page error.

Where Playwright's own Chromium is missing, the suite's children need the preload too: `NODE_OPTIONS="--import $PWD/tools/playwright-system-chrome.mjs" node tools/browser-suite.mjs --keep-going`.

### Known and left alone

* Nobody has raced with a thumb or a real GPU, and nobody has listened to the crowd or the hooves. Everything was drawn on a software rasteriser. The scene lowers its resolution, then drops its shadows, when frames take longer than 34 ms.
* The town behind both scenes is a type, not the player's own.
* Balance rests on scripted drivers and on a search of all speeches. No person has played a term with these rules.
* A finished race is taken at the client's word, as every order is in a single-player game.
* Where the software renderer draws the town, stalls and jars keep their simplest shapes.

## 1.88.0 · In plain sight

A sixth interface pass. Panels, trays, lenses, map scales and parcel cards were opened in Ostia at 1280 by 800 and 390 by 844, from day 0 into the third year, with the guided year, a lesson, a story, the tour, a street and a house. No simulation rule changed.

* **Colours**: the custom properties `--do`, `--do-h`, `--do-edge` (orders), `--chosen`, `--chosen-ink` (what is selected), `--link` and `--focus` at the top of `styles.css`. `--blue` is left to water and to data.
* **Layout**: the last section of `styles.css`. `--goals-h` is the height of the goals card, kept by a `ResizeObserver` in `src/main.js`; advice and phone messages are placed by it. `.modal-backdrop.office` is set by `renderHubTabs` and pins pages with tabs to the top.
* **Pictures**: `paintingURL` and `catalogueArt` in `src/main.js` serve trays, inspector and placement. `UNIT_PLATES` gives street figures a scene.
* **Country map**: `upright` and `FORESHORTENED` in `src/rural-life.js`. In `src/hinterland-view.js` write names with `lettering`, never with `fillText`, and wrap standing things in `standing`. `titles` holds the chosen holding's name until the roofs are drawn.
* **Hearings and disputes** are printed only by the council page. `goalsPanel` keeps the epilogue.
* **Icons**: `sella`, `door`, and `wreath` for `laurel` in `src/icons.js`.

### Checks

Unit: 1,038 tests pass, without `rust-core.test.js`; the Rust core and the simulation did not change. Browser: all 96 checks pass, over two runs, since the machine restarted halfway. Three failed in the first run and pass now: the accounts overflowed at 320 pixels, the treasury popover hid what was spent the same day (both mended), and `lessons` expected the map switch with one position that lessons no longer show. After the first run only those repairs, two wordings and the reports button's place were changed, so the checks that had already passed were not run again. Run them with `--import ./tools/playwright-system-chrome.mjs` where Playwright's own Chromium is missing.

Known and left alone: the care house itself is a game rule, not a Republican institution. The year’s career goals stay folded under Goals, Honours and deeds, though the yearly report counts them. Both roads to a neighbour are alike. Other towns were seen only through the checks. No real phone or GPU was tried, and nobody has listened to the sound.

## 1.87.0 · Who speaks for the house

* **civic-v3** (`src/civic-year.js`, `reformed` in `src/residents.js`) is what new campaigns get. It changes who stands for a house, how often a quarterly dispute is recalled (`recalls`), and three stored phrases about bakers. civic-v2 keeps its phrases: `before` in `src/docket.js`, `seller` in `src/embassies.js`. Option names, results and titles enter the state hash; scene texts do not, and can be edited freely.
* **Announcements**: `announceDispute` in `src/main.js`; the line on the goals card is in `goalsCard`. `notify` is silent while a story is open.
* **Paintings**: stories name their scenes in `src/embassies.js`, disputes in `DISPUTE_ART` (`src/civic-ui.js`).

### Checks

Unit: 1,036 tests pass, without `rust-core.test.js`; the Rust core did not change. Browser: 93 of the 96 checks passed in the full run and the other three pass now. `client-flows` had timed out under load. `evidence-ui` expected the setup drawer to stay open, which it no longer does since 1.86. `presentation-regressions` had caught the world map one frame before `hold` moved it: `hold` now runs with every change of level, zoom and position. Saves made with 1.85.0 and 1.86.0 on day 400, with stories, disputes and petitions answered, replay to the same hash in all 21 campaigns and still match on day 900.

Known and left alone: left alone, the first three harvests hold bread for 21, 20 and 16 months in the middle town of the 21, and never for less than 12. Shortage comes from exports, sales, lean years, fires and cut roads. Nobody has yet played a full term by hand, listened to the sound or used a real phone.

## 1.86.0 · A voice in the forum

* **Campaign selection** lives in `src/town-gallery.js` and `syncScenarioCards` in `src/main.js`. The gallery, map and office picker use the same scenario select. Keep `tests/helpers/welcome.mjs` in step with them. The builder embeds the new Ostia painting in the offline stylesheet.
* **Stories** live in `src/embassies.js`. They require the civic register, republican governance and town supply. Like other civic hearings they use the JavaScript simulation. The journal records only the stage and choice of a signed `civic.story` order. The simulation calculates costs, weather, transport and labour again on replay. Changing those rules for a released choice will affect saved replays.
* **The clock** in `src/main.js` caps a batch of days at the next delegation. Closing the hearing lets the player run past that day to gather resources. The deadline is exclusive. `src/embassy-ui.js` rebuilds the story and past decisions from the world each time.
* **The tour** in `src/town-tour.js` uses picture mode and the renderer’s hour override. The speaking household comes from the same register as the hearing. A stop must have a functioning site. The camera returns to its previous position at the end of the tour.
* **Checks** include `tests/embassies.test.js` for the simulation and `tests/embassies.browser.mjs` for the offline player journey. Saves and replays made on day 30 with 1.85.0 at seed 240 matched in all 21 campaigns. Continued saves still matched on day 100. See `PERIOD-AUDIT.md` for evidence and reconstruction choices.

## 1.85.0 · From field to table

* **The rule** is `src/town-supply.js` and its twin `rust/ager-core/src/town_supply.rs`. `townSupply(w)` returns null unless the content sets `initial.townSupply`. It is read once a month by `householdFoodMarket` (food and health), by `month` (spoilage) and by `harvest` (`larderNote`). The thresholds at the top of the file are balance choices: every town opens at 100%, which `tests/town-supply.test.js` holds.
* **Content**: `openGround` writes `townSupply` and `purses` (percent of the usual opening wealth, by class). Both validators know them. `hasTownSupply` also gathers marsh into hollows in `prepareGround`.
* **What the player sees**: `src/town-supply-ui.js` (the panel, and `removalWarning` before a demolition), the parcel cards, `cityDiagnostics`.
* **Hearings**: `src/docket.js`, offered by `streetCase` after the older cases, so journals already written replay as before. JavaScript only, like the rest of the civic year.
* **Maps**: `townsOf` in `src/dispatch.js` gives each neighbour the painted corner nearest its bearing. `UNWALLED` in `src/town-circuit.js`. `hold` in `src/hinterland-view.js` keeps the sheet over a tall screen.
* **World map**: `hold` in `src/regional-view.js` keeps the camera inside the surveyed bounds. `headline` in `src/street-news.js` names council answers in the lists only; the stored reports are unchanged.
* **Scene**: the material `hewn`, the geometry `jar`, and `counter` in `src/scene-architecture.js`. The cloth is two-sided: awnings could not be seen from beneath.
* **WebAssembly** rebuilt with Ubuntu's rustc 1.97.1. Ten conformance vectors, those on surveyed plans, have new pins; the other 45 are what they were.

### Checks

Unit: 1,087 tests, all passing, with `rust-core.test.js` run to its end. Browser: all 95 checks pass, including the three that 1.84.0 left failing. `imported-art.offline` did not know that some low houses are drawn without an imported model; `hinterland-browser` lacked `three` in its import map; `regional.browser` had found a real fault, the sea over Gaul. `lessons.browser` timed out once in the full run and passed alone. Saves and replays made with 1.84.0 in all 21 campaigns give the same state hashes here, 200 days further on as well.

Balance, 21 towns, seed 240, one scripted player: razing every public work and street now leaves 45% of the usual bread and about 430 people after two years; before, 95% and more. The script is a poor player: wartime Ostia ran it out of money and to 55% fed. No person has played a full term on the new rules, no real phone was used, and nobody has listened to the sound.

The scene at the software budget has one draw call to spare (159 of 160). Goods on the stalls and the round `jar` are kept simpler there.

## 1.84.0 · One hand

A fifth interface pass. Every panel, tab, tray, lens, parcel card and map scale was opened in Ostia and Cosa at 1280 by 800 and at 390 by 844, with the guided year, a lesson and the founding of a colony. No simulation rule changed. The changelog lists what the player sees; this is where things are.

* **Typefaces**: `assets/fonts` (EB Garamond, Cabin; Latin subsets, SIL OFL). `styles.css` names them `Ager Serif` and `Ager Sans`; `embedFonts` in `tools/build.mjs` writes them into the single file. Canvas maps use `Ager Serif` by name, and `src/main.js` redraws them once the faces are in. `size-adjust` in the `@font-face` rules keeps the measures of the older layout.
* **Icons**: `src/icons.js` is the only set. `src/illustrations.js` is deleted.
* **Panels**: `worldPanel`, `healthPanel` and `animalsPanel` in `src/settlement-world-ui.js`; `householdPanel` and `rollPanel` in `src/roll-ui.js`; the canvass bars in `src/society-ui.js`; `howto` and `land` in `src/panels.js`.
* **Announcements**: an event of middling weight that has a pin on the map gets no toast (`updateHUD`). `StreetNews.summary` no longer counts petitions.
* **Founding**: `openingContent` failed when a colony chose the older survey, because the scenario is not in the catalogue until a survey puts it there. The campaign did not start, and the message lay under the title screen. Both are mended; `tests/founding-geography.test.js` covers it.
* **Map badges**: `updateLandmarks` raises a badge by the parcel's own height on screen (`rise`), not by a fixed 70 pixels. From far off the harbour's badge hung over the granary and took its clicks; that was the old `map-ui` failure.

### Checks

Unit: all 1,022 pass, without `rust-core.test.js`, which was not run to its end; neither engine changed. Browser: the 95 checks were run once midway and 80 passed. Of the 15 that failed, 12 now pass. Three still fail, as they do on 1.83.0, and were not repaired: `imported-art.offline` (expects `roman_house_a`), `hinterland-browser` (its fixture page never reports) and `regional.browser` (samples the colour of one pixel at the top of the world map). The checks that passed midway were rerun only in part after the last edits. No real phone or GPU was tried.


## 1.80.0 · The first year

A new player's notes, and the two faults of the opening ground they brought to light. Staged with `npm run stage -- 1.80.0`, which refreshed `index.html`, `Ager-Romanus/Ager Romanus.html` and the server.

### Where things are

* **Logic**: `src/first-year.js`. `CHAPTERS` holds the text, the steps, what each chapter opens and its source. A step is an `order`, a `look` or `time`; `done` reads the world and its journal. `currentStep`, `recordSteps`, `holds`, `markedGround`, `isOpen`, `overspend` and `stakes` are pure and are tested in Node.
* **Card, briefing lines, verdict, settlers**: `src/first-year-ui.js`.
* **Wiring**: `guided`, `guideNow`, `advanceGuide`, `paintGuide`, `followGuide`, `unlocked` in `src/main.js`. The record is `progress.guides[campaignKey]`, beside the lessons' progress and never in the save. A save opened in another browser therefore has no guide.
* **Streets**: `siteCheck` in `src/works-impact.js` is the one test for placing a work, used by the tray, the pointer, the inspector, the commission and blueprints. `buildIssue` in `sim.js` and `sim.rs` still accepts a building on a finished street. To refuse it there, both engines need a new revision.
* **Settlers**: `settlerConditions` in `src/town-feedback.js` states the conditions of `living.migration` once, for the outlook, the popover, the page and the guide.
* **Campaigns without a browser**: `tools/start-campaign.mjs`, taken out of `first-year-audit.mjs` and used by the tests too.

### The opening ground

* **Two new fields of `scenario.initial`**, read by both engines and accepted by both validators: `deposits` (`stone`, `iron`, `timber`; the totals spread over the parcels) and `settling` (days, a multiple of 30 up to 360). Without them nothing changes, so there is no new revision: saves and replays carry their own content.
* **Written by** `openGround` in `src/surveyed-towns.js`, through `openingContent` in `src/opening-content.js`, which the title screen and `tools/start-campaign.mjs` share. A content pack that sets its own `deposits` or `settling` keeps them.
* **Lots**: the end of `settle()` in `src/survey-sheet.js`. Two on a street, up to four behind an open front, the balance on fronts (Paestum's blocks have no backs).
* **Building**: `settlingDue` in `sim.js`, `settling_due` in `sim.rs`, one house a review on the days that `settling` divides. The 85% rule still holds in between.
* **What is claimed**: that a colony's lots were not all built on at once. The number of lots, one house a season and 240 stone to a parcel are balance choices, not measurements.
* **WebAssembly**: `src/wasm/ager_core.wasm` was rebuilt with Ubuntu's rustc 1.97.1 (`rustc-1.97`, `libstd-rust-1.97-dev-wasm32`).
* **Conformance**: the ten vectors on surveyed plans have new pins, because their opening state is new. The other 45 are what they were.

### Checks

`npm run validate` clean. Node suite: 1,115 tests pass (1,057 in one run, and the 58 of `tests/rust-core.test.js` in a run of their own). That file plays all 55 vectors on both engines and then on the native build, which takes over ten minutes here. The guided year plays through in all 21 campaigns. Four saves and replays made by the previous commit (Cosa, Carthage, Agyrium, a founded colony) replay and continue to the same hashes. `tests/opening-ground.test.js` covers the lots, the five promises with and without lanes, the quarry and the validators.

Browser, for the first year: 29 of the 95 checks were run and 28 pass; `map-ui` fails at the granary's card on this machine with 1.79.0 as well. After the opening ground changed, `guided-year`, `first-year`, `rust-core`, `walk`, `works-impact` and `build-planner` were run again and pass. `guided-year` had its waits lengthened, for software rendering. The other checks, a real phone and a real GPU were not tried.

### Found and left

* Woodland is as thin as the hills were: 1 to 13 timber a parcel in most towns, so a woodcutters' lodge soon works out the parcels round it. Raising the total would also silence the petition over the commons, which is asked when the town's timber falls below 1,000, so the two want settling together.
* Colony-size towns (Ostia, Palma) have one or two back lots that are shut in by houses on some sides; every town still has enough that can be reached.

## 1.79.0 · In good order

1.79.0 numbers the work that had been collecting on main under "Unreleased" since 1.78.1 (the fiscal and food revisions, the closing account, Find, the Farming tab, the movement stick, picture export; all described in the sections that follow) and adds a fourth interface pass. `npm run stage -- 1.79.0` bumped the version, built, and refreshed `index.html`, `Ager-Romanus/Ager Romanus.html` and the server's client. The versioned download is `Ager-Romanus/dist/Ager-Romanus-1.79.0.html`; `dist` is ignored by Git, so it belongs in a GitHub release, not in the checkout root. The root `CREDITS.md` is not copied by the stage script: copy `Ager-Romanus/CREDITS.md` over it by hand.

### The fourth pass

What was inspected: the five commits after 1.78.1 (read in diff), the 1.78.1 save from an earlier profile continued in the new source (it loads, keeps its old rules, and shows the closing account), then every hub tab, tray, lens, the inspector on twenty kinds of parcel, placement, the four map scales, the street, picture mode, Find, lesson 1 and Settings at 1280 pixels in a fresh Ostia run to day 194, and twenty-seven screens at 390 by 844 with touch. The pushed work held up: no page error in any tour, and the Node suite was green before any change of mine (1,049 pass, 1 skipped).

Where things went:

* **Flow popover.** `updateFlows` in `src/main.js` trimmed its daily snapshots to those under 30 days old. When the calendar ran faster than the page refreshed, only today's survived and the popover compared today with today. It now keeps the newest snapshot that is at least 30 days old as its base. `renderFlow` caps the runway text at a year.
* **Shortcuts.** `nativeControl` in the `keydown` handler of `src/main.js` treated a focused button like a text field. Fields still keep every key; a focused button, link or summary keeps Space, Enter, the arrows, Home, End and Tab only.
* **Rural inspector.** `short(id)` in `inspectorHTML` (`src/hinterland-ui.js`) gives a holding's name without "Fundus". Table rules live in `src/hinterland.css` under `.rural-inspector .rural-comparison` (the plain `.rural-comparison` selector loses to a later `.rural-inspector td` rule). `src/hinterland-styles.js` is generated from the CSS by the build: the dev server shows a CSS edit only after `node -e "import('./tools/hinterland-styles.mjs').then(m=>m.syncHinterlandStyles())"` or a build.
* **Wind plate.** `compassRose` in `src/cartography.js` keeps its name and signature; it draws the wind plate. Winds other than Septentrio are lettered from a radius of 56.
* **Extension lens key.** `selectOverlay` in `src/extension-controller.js` builds the key from DOM nodes (extension labels are untrusted text; a colour is applied only if it is a hex value).
* **Words.** Promise targets in `src/mandates.js`; the workshop line in `src/parcel-info.js`; the shared plot reason in `src/frontier-economy-ui.js` (`whys`, `shared`); the closing seal in `accounts` (`src/lessons-ui.js`) and the hearing's card in `src/civic-ui.js`; fish in `src/realm-ui.js`.
* **Phone.** `.log-entry` is one column at 760 pixels and under (`styles.css`); `furniture` in `src/regional-view.js` skips the cartouche under 560 pixels of canvas width.

* **Find.** `togglePalette(false)` blurs `#palette-input`. Chrome leaves the focus on a hidden field until the next layout, and Ctrl+K is not taken from a field; `tests/office-navigation.browser.mjs` caught it against the unbundled source while the machine was busy.

Checks at 1.79.0: `npm run validate` clean. Node suite, run with `--import ./tools/playwright-system-chrome.mjs`: 1,049 pass, 0 fail, 1 skipped, before the pass and after it. Browser suite (`AGER_BROWSER_JOBS=2 node tools/browser-suite.mjs --keep-going --reuse`, software WebGL, about 100 minutes): 92 of 94 passed, among them all twelve that had failed from 1.67 to 1.78. The two that failed were mine and are fixed: `office-navigation` (the Find focus above) and `territory-integration-browser` (the estate name in the comparison had lost its 44-pixel touch target). Both pass when run again, with `hinterland-browser` and `hinterland-rich-browser`; the other 90 were not run a second time after those two fixes and the last style edits. The staged file was opened once more: it shows 1.79.0, the Treasury popover reads "Last 32 days", the comparison fits, and no page error is raised. Client SHA-256 `4b56ddfdf399b3e22a0ce6251d5e5cd4a71f84f4f6dccc11d19b6f22f5ff5599`. Still unchecked by anyone: a real GPU, a real phone, and the sound heard by a person.

Found and left: each neighbour still has two identical road routes (Road I, Road II); the five office maps are still drawn in four manners; the Goals page is 870 words long once honours, career and people are added to the campaign goals; the street walker passes through the posts of the well house; the weather and field offices still number estates (their map markers are numbered too); the paintings listed under 1.78.1 still want repainting.

### Food relief and provincial finance

New Towns & trades campaigns use `upkeep-v2`. Games without a fiscal revision and saves with `upkeep-v1` keep their previous rules. Two additional conformance cases cover 40 months in wartime and Agyrium respectively, bringing the suite to 55 vectors with 1,267 checkpoints.

**Food.** The previous standing ration could transfer two units per resident every month into the inventories of a small subset of households. It did this even if that group had enough grain. In wartime, the monthly answer policy had given away 3,329 units by day 900 and held none in reserve. The new ration settles after private purchases and borrowing. A household’s weight is the number of meals it still lacks. The existing allocation method breaks equal remainders in market order. The total is capped by unmet demand, public stock and twice the population. This is a town-wide cap. The separate Distribute command can still send grain in advance.

**Agyrium.** At seed 240, unattended on Standard for five years, the town collected 15,258 in cash against Ostia’s 7,423. The fixed 10% rate was credited entirely to the town. The new game rule assigns half the cash to provincial administration. Each monthly debit is the difference between the rounded-down cumulative shares. The extra coin from an odd receipt stays with the town until the next odd receipt. The grain tithe, freight and annual deliveries to Syracuse keep their existing rules. The cash split is an authored balance assumption, not a reconstruction of Sicilian tax law. The office still has no authority to alter the rate.

#### Five-year results under upkeep-v2

[Campaign table](Ager-Romanus/docs/relief-comparison.csv). Each row below covers 21 starts at seed 240. A deficit means the closing treasury was below the opening balance. Empty means a monthly balance of zero at least once. The monthly answer policy chooses the greatest immediate treasury balance among legal options. The tax variant also attempts a 6% rate where authorised.

| Difficulty and policy | Deficit after year 1 | Deficit after year 5 | Empty | Median five-year change | Spending authority at year 5 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Gentle, idle | 8 | 7 | 0 | +1,136 | 1 |
| Standard, idle | 15 | 11 | 2 | −100 | 1 |
| Harsh, idle | 15 | 15 | 2 | −671 | 1 |
| Standard, monthly answers | 8 | 0 | 0 | +2,570 | 13 |
| Standard, answers and tax attempt | 2 | 0 | 0 | +4,105 | 13 |

In Agyrium the same opening 3,200 became 2,189 unattended or 4,198 with monthly answers. At seeds 11 and 731 unattended balances were 3,190 and 3,492. Monthly food access stayed at 100% in those Agyrium runs.

The lowest monthly food reading with answers on Standard changed from 44% to 72% in wartime, 73% to 92% at Paestum and 67% to 82% at Puteoli. It fell from 100% to 94% in Brundisium and Cosa. Monthly lows in the unattended comparisons stayed the same. These are readings of the game’s smoothed household food index. They can miss brief shortages. A cash-focused monthly policy is only a comparison and can still leave people hungry.

To reproduce the table, run from `Ager-Romanus`. To compare with the earlier rules, add `--upkeep-v1` to each audit command.

```sh
(
  set -e
  node tools/first-year-audit.mjs --term
  node tools/first-year-audit.mjs --term --answers normal
  node tools/first-year-audit.mjs --term --manage normal
  node tools/first-year-audit.mjs --term --seed=11 normal
  node tools/first-year-audit.mjs --term --seed=731 normal
) | node tools/fiscal-table.mjs
```

### Public upkeep and unanswered petitions

The first fiscal revision used `fiscalRevision: 'upkeep-v1'`. A missing revision preserves the prior rules, save layout and hash. Monthly upkeep gains one coin per full group of 32 residents on Gentle, 16 on Standard and 12 on Harsh. The existing base bill, roads and completed public structures still count. If the town cannot meet the whole bill, its roads and works deteriorate. The number of residents stands in for wear on public facilities.

The council, adviser and accounts preview deadline costs. [Civic costs](Ager-Romanus/src/civic-costs.js) defines the faction, support loss and maximum emergency expenditure for each special case. Urgent work spends at most the available treasury. Unlisted cases retain the two-point household loss. Roman exemptions retain their existing payment and sanctions. Unanswered contingents still accrue arrears. The tax preview shows the maximum assessment before household cash limits. It excludes trade, fees, special levies and purchases.

The fiscal rules are balance choices. The numeric amounts do not claim historical precision. Both engines use the table exported by `tools/export-rust-data.mjs`. The counters for maintenance and emergency spending are separate. The latter is required only in the new revision. Both enter state hashes. The 36 earlier conformance vectors retained their hashes. Three fiscal vectors exercise 24 months each, including two without orders.

The earlier native exporter enlarged 14 town maps to 96 tiles while the matching JS and WebAssembly tests started at 64 tiles. Both were valid maps and the two sets of hashes differed from day zero. Each larger map now has a separate `-96` vector. The native test checks the exported monthly checkpoints against the same pins as the JS and WebAssembly tests before invoking the Rust CLI. This brings the total to 53 vectors and 1,185 checkpoints.

#### Five-year comparisons

[Full results for 147 runs](Ager-Romanus/docs/fiscal-comparison.csv). Each row here covers 20 historical scenarios plus the generated citizen colony at seed 240. A deficit means the treasury closed below its opening balance. “Empty” means at least one monthly reading of zero.

| Difficulty and policy | Deficit after year 1 | Deficit after year 5 | Empty | Median five-year change | Spending authority at year 5 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Gentle, idle | 7 | 6 | 0 | +1,136 | 1 |
| Standard, idle | 14 | 10 | 2 | +385 | 1 |
| Harsh, idle | 14 | 14 | 2 | −504 | 1 |
| Standard, monthly answers | 7 | 0 | 0 | +2,570 | 11 |
| Standard, answers and tax attempt | 1 | 0 | 0 | +4,105 | 11 |

Include `--upkeep-v1` on all of the following earlier comparisons. Use `--term normal --answers` to choose the legal response that leaves most public coin each month. Ties use the first option. Short deadlines can pass between visits. Use `--term normal --manage` to also try a 6% assessment when authorised. All runs validate and round-trip their final save.

In Ostia on Standard, an opening 2,600 became 1,582 when idle, 3,047 with monthly answers and 4,576 with the tax attempt too. Emergency spending accounted for 460 of idle Ostia’s outgoings. Other differences include changes in levies, office, support and event outcomes. Standard idle runs with `--seed=11` and `--seed=731` also lost money in Ostia, with 5 and 6 towns respectively below their opening treasury after five years.

The policy has tradeoffs. The wartime campaign reached zero when left unattended. Choosing answers for cash alone preserved its treasury but monthly food access dipped to 44% under both active policies, versus 97% when idle. Paestum’s idle low stayed at 38%. Agyrium still gained 6,618 coins while unattended. See the following revision’s results above. These automated runs do not measure enjoyment.

### Earlier baseline without the fiscal revision

### Unattended first year

Run `node tools/first-year-audit.mjs --legacy` from the source directory. The script starts the 20 scenarios and one generated citizen colony on each difficulty, using seed 240, grounded history, the initial era and no player orders. It checks every 30 days through day 360 and compares each closing state hash with a save and reload. The same seed makes it easy to compare changes to the rules.

| Difficulty | Runs | Lowest monthly food access | Lowest monthly treasury | Change in coin at year end | End population |
| --- | ---: | ---: | ---: | ---: | ---: |
| Gentle | 21 | 100% | 1,991 | +65 to +1,205 | 482–505 |
| Standard | 21 | 100% | 991 | +65 to +1,205 | 482–505 |
| Harsh | 21 | 100% | 591 | +65 to +1,205 | 482–505 |

Every town opened with 480 people. All retained spending authority at the final check. The model can dip below the starting balance during the year. A monthly reading can miss a shorter crisis, and spending authority alone does not establish a vote margin. Test more seeds and compare active players against these baselines before changing the rules. The Placentia scenario begins in 218 BCE.

### Five years without player orders

Run `node tools/first-year-audit.mjs --term --legacy` to extend the comparison to day 1,800. The [annual results](Ager-Romanus/docs/campaign-baseline.csv) include a flag for spending authority (1 means available). The last two columns repeat the lowest monthly values across the entire term. Every closing save reloaded to its original hash.

| Difficulty | Spending authority at years 1, 2, 3, 4 and 5, out of 21 | Treasury gain at year 5 | No timber left at year 5 | Lowest monthly food access |
| --- | --- | ---: | ---: | ---: |
| Gentle | 21, 18, 18, 12, 2 | 925 to 9,291 | 10 | 41% |
| Standard | 21, 18, 17, 12, 2 | 1,114 to 9,301 | 10 | 38% |
| Harsh | 21, 16, 14, 12, 2 | 1,095 to 9,252 | 9 | 40% |

On Standard, Ostia at 240 BCE reached 525 residents and 3,934 in the treasury. It used its last timber by the third annual check and lost spending authority by the fifth. Four scenarios dipped below full food access on all three difficulties. Standard monthly lows were 38% at Paestum, 83% at Puteoli, 84% at Brundisium and 97% in the wartime scenario. The annual readings alone miss most of the decline. Paestum closed at 98%.

For the next balance pass, compare early decisions and late treasury growth separately. Check Paestum before applying a general food penalty. Preserve the existing simulation revision for older campaigns.

### Compatibility and play

- `AGER_PACKAGED_SERVER=1 node tests/multiplayer.browser.mjs` passed with two independent Chromium clients, a grain offer, delivery, a shared clock, reload and reconnection.
- `node tests/previous-save.browser.mjs` exported a day 24 save from the 1.76.0 HTML, loaded it with the same hash in the new build and resumed play. The test accepts an older HTML path as its argument.
- On software WebGL the 64 by 64 performance fixture submitted 147,065 triangles against the existing 150,000 limit. High detail retained all 160 triangles per pot. The city picture test records its cold start separately and checks the 95th percentile after at least 21 frames.
- In the opening Ostia art check, seven of the 36 homes were huts. The 29 imported houses were all assigned to variants B, C or D by parcel number. Check the actual parcels before assuming a missing variant means an asset failed to load.
- The packaged sound check measured a nonzero WebAudio output and verified suspension. A person still needs to listen to the mix.
- After the fiscal update a compatible v6 campaign ran 52 days in WebAssembly and replayed to the same hash in JavaScript. Civic years, promises and new survey landscapes still use JavaScript. Check the actual engine in Advanced.
- Campaign closing was exercised from a day 1,799 save. The final review takes precedence over the annual census, dismissal leaves the calendar stopped and Continue playing resumes it.
- A local file restriction prevented direct file launches here. The optional offline Playwright fixture tests the contents of the package. Run the normal browser suite on a machine that allows direct file launch before certifying a download.
- Touch emulation and software WebGL leave hardware performance, physical touch controls and listening tests open. The unattended runs do not establish whether an evening of play is enjoyable.

## 1.78.1 · Loose ends

The same walk carried on: lesson 1, the year's reckoning, picture mode, an estate's card, the trays and lenses again, a campaign run on to day 1,946 with a fight at the coast. Every embedded painting (221 of them) was laid out on sheets and looked at for things of a later age. No rule changed.

* **Trend lines.** `keepSeries` and `keptSeries` in `src/main.js` store `series` in `localStorage` (`ager-romanus.trends.v1`) under `campaignKey(world)`, written when a monthly point is added and only while a campaign is running (the title screen's own world has the default campaign's key and would overwrite it). On Continue, points later than the save are dropped.
* **Paintings.** `SCENE_INSTEAD` in `src/city-sprites.js` redirects four scene keys: `levy` to the drill-ground scene, `orchard` to the olive grove, `armoury` and `annex` to nothing, so that their square plates show. The four images are still embedded. Still of a later age and still shown: the three Alba Fucens openings, Brundisium, Placentia and lesson 6 (crested Imperial helmets, a vexillum), and the two volcanoes of the Signal fires banner. They need repainting, not redirecting.
* **Picture mode.** `#photo-back` in `index.html`, action `photo-back`. `body.photo` hides `#toasts`, so the old hint was never seen.
* **Routes.** `wayName(w, r)` in `src/dispatch.js`.
* **HUD.** One rule in `styles.css` hides `.purse` at 901 to 1400 px while `#fire-alert` or `#war-alert` shows.

Checks at 1.78.1: `npm run validate` clean. Node suite: 994 tests, 993 pass, 1 skipped. Browser checks: 36 of the 90 were run on the built file (the smoke, walk, interior, country, convoy, lesson, layout, typography, placement, title, world, civic-year, story, market and journey checks among them); 35 pass. The one that does not, `living-offline`, waits 60 s for the ninetieth day at "10 days a second": on this machine, timed four times, the new file takes 66 s and the 1.77.0 file 68 s. The other 54 were last run at 1.78.0. Client SHA-256 `907167daf4d3eb28483178574a608d2ec275d6a130657b7375e0df6087985e88`; the server bundle is unchanged.

Found and left: the collapsed report chips beside the lens button are an icon and an "i" with no words; the three painted tray pictures (clay pit, cistern, salting works) among the rendered miniatures; the warehouse and emporium miniatures are cropped to a roof; "(compressed)" in the note on young vines; picture mode cannot save a picture.

## 1.78.0 · Plain sight

A third pass over the interface, with the question turned round: not whether each screen looks right, but whether what it says is so. Every hub tab, the settings, the game menu, the eight build trays, the eleven lenses, the inspector on twenty kinds of parcel, the placement card, the four map scales and the street view were opened at 1280×800 after 546 days of unattended play in Ostia; the title, the briefing, the town, the inspector and five panels at 390×844. Every icon was drawn on one sheet again. No rule changed: the state hash of a campaign, its saves and its replays are what they were.

### The one that mattered

`parcelFacts` (the inspector) told every public work that did not stand beside a reached street "No street to the forum: it cannot serve the town until one is built", and `cityDiagnostics` (At a glance) listed it under Needs attention. In a new Ostia that was five works on the first day: the well in its courtyard, the shipyard, the salt pans and two pastures. None of it was true. `hasRoadAccess` is read by `logistics.js` for the haul from a worksite's store, by the estates, by private workshops and by `privateInvestment`; no service radius asks for a street (`works-impact.js` has said so on the placement card since 1.63). `needsStreet` in `src/parcel-info.js` names the three roles that do depend on one (quarry, mine, forester), and both the fact sheet and the diagnostics now keep to them.

### Where things went

* **Disabled buttons.** One listener in `src/main.js` (`pointerup`, capture) shows the `title` or `data-tip` of a pressed `button:disabled` through `notify`. It relies on browsers dispatching pointer events on disabled controls, which current Chrome, Firefox and Safari do; where one does not, nothing happens and the tooltip is still there.
* **Places in words.** `whereabouts(map, tile)` and `forumOf(map)` in `src/view.js`: bearing and distance from the forum, with the sheet's north at the top. Used by the water, watch and signal offices, the gods, works in progress, the land register, the lessons and the placement card. The inspector's Details no longer lists a position.
* **Report prose.** `prose(text)` in `src/view.js` capitalises the first letter and groups thousands at display; the saved text is untouched. `respell` treated any sentence with a semicolon as code and skipped it; it now asks for a semicolon with no space after it.
* **Months.** `MONTH_NAMES` in `src/view.js` says Quinctilis and Sextilis; `monthShort()` gives the chart heads (Quin, Sext).
* **Defence.** `defenceWatch(w)` in `src/settlement-world-ui.js` (news of the roads and the watch's standing orders) is appended to the Defence tab in `renderPanelBody`. `worldPanel` keeps both only for a campaign with no realm, which has no Defence tab.
* **Trays.** `whyBlocked(def, own)` in `src/main.js`; a long tray is a wrapping grid that scrolls down (`.build-tray.many`), with `more-down` set by the same observer that sets `more-right`.
* **Field cards.** `plain()` in `src/frontier-economy-ui.js` turns the rules' "seasonal window" answer into the date the window opens. The rule's own message was left alone.
* **Icons.** `music`, `sound`, `mute`, `world`, `advisors`, `economy`, `diadem`, `cheese`, `milk` redrawn; `milestone` added; pennants taken off `tower` and `emporium`; `harbor` carries a sail.

### Checks at 1.78.0

`npm run validate` clean. Node suite (`node --import ./tools/playwright-system-chrome.mjs --test tests/*.test.js`): 994 tests, 993 pass, 1 skipped, as at 1.77.0. Browser checks, all 90 run to the end with a system Chrome on a software rasteriser (`npm run test:browser:report`): 78 pass, 12 fail, the same twelve as at 1.77.0, 1.76.2 and 1.76.1. An unattended play of Ostia for 546 days and a second of 200 days on a phone-sized screen raised no script error.

Three checks failed on the first run and were looked into. `works-impact` was a real fault of this release's own making: with the shorter inspector, the card of a newly commissioned work put its Cancel project button where the placement card's Confirm had been, so the second tap of a double tap cancelled the work. `cancel-project` is now ignored for 800 ms after a confirmation (`confirmedAt` in `src/main.js`). `first-year` asserted that some report in the Chronicle carries a priority label; on the first day all are routine and routine no longer has one, so the check now asserts the entries and the absence of a routine label. `living-offline` waits 60 s for the ninetieth day at "10 days a second"; this machine gives about 1.7, the same for the 1.77.0 file, and the check passes when nothing else is running.

Tests changed with the interface: `civic-year.test.js` and `civic-year.browser.mjs` (the watch's orders are read from the Defence page), `world.browser.mjs` (the section is headed Neighbours), `works-impact.test.js` and `works-impact.browser.mjs` (the placement card's sentence; a stub for `whereabouts`), `first-year.browser.mjs`.

Reference SHA-256: client `f2ddc1dbd2057f1389bec9f05d7a179d5f81cd46ec6e3374feb8e3d01cfea96f`, server `68e598d11f97568c4f41448fae7365086235480f9677fe5123333c15ddaa092e` (the server bundle is byte for byte that of 1.77.0).

Not run: the Rust core and the WebAssembly module were not rebuilt (no rule and no world state changed); nothing was looked at on a real GPU or a real phone; no audio was listened to.

### Found and left

* **Paintings out of their time.** Several of the embedded plates show the army of two centuries later (banded armour, crested Imperial helmets, a red vexillum in a town of 240 BCE): the report of a recruitment demand, the Service to Rome tile of the Compendium, the banner of Signal fires, which also has two smoking volcanoes on its horizon. They are images, not drawings in code, and were not repainted. They want replacing with Republican kit: mail or a pectoral, the Montefortino helmet, the oval scutum.
* **The sparklines forget.** `series` in `src/main.js` is sampled while the game runs and is not saved, so after Continue the trend lines of public grain and goodwill are dashes until two months have passed. `world.living.years` seeds the treasury only.
* **Road · 1 and Road · 5** in the grain convoys are route numbers and mean nothing to a player.
* **Three farming tabs** still stand side by side under Overview; the two crop calendars now at least agree on names and colours.
* **Photo mode** keeps its name, though its sign is a painted panel.
* "Its local labour returns after 180 game days" and other sentences the rules write are shown as written.
* The items left at 1.77.0 and 1.76.2 below still stand, except Defence under Trade, the two calendars of months, the inspector's three chips, the Menu effects control and the reasons of disabled buttons, which this release answers.

## 1.77.0 · A second look

A second pass over the whole interface. Every hub tab, the settings, the game menu, the build trays, the eleven lenses, the inspector on fourteen kinds of parcel, the placement card, the four map scales, the street view and photo mode were opened at 1280×800 after 580 days of unattended play in Ostia; the title, the briefing, the town and three hubs at 390×844. Every icon was drawn on one sheet and looked at together. The list of what changed is in the changelog.

### The one that mattered

`connectedRoads` starts from the forum parcel and its four neighbours. `town()` in `src/survey-sheet.js` puts the forum in the middle lot of its block and leaves the lots round it open, so on 19 of the 20 sheets (all but Paestum, whose blocks are two lots wide) no road parcel was beside it and the flood never started. Nothing was reached: the inspector, At a glance, `logistics.js` (hauling from stores and estates, land values, private workshops) and `privateInvestment` in `sim.js` all read the same empty set. It had been so since the surveyed plans became the default in 1.64.

The fix is in the sheet, not in the rule: `town()` lays road on the square from the forum to the street south of it when no street is beside the forum. A plan is written into `initial.parcels` once, at campaign creation, and a save or replay carries its own content, so nothing made earlier changes. `tests/surveyed-towns.test.js` now checks all twenty. Four conformance vectors (`surveyed-ostia`, `-cosa`, `-sinope`, `-lugdunum`) have new pinned hashes from `tools/update-fixtures.mjs`; the other 32 are byte for byte what they were, and the WebAssembly core reproduces all 36.

A campaign begun on 1.64 to 1.76 still has the cut-off forum. `cityDiagnostics` and `parcelFacts` detect it (a forum exists and the reached set is empty) and say so once, at the forum. Changing `connectedRoads` to treat the square as part of the forum would mend those campaigns too, but it changes what every replay computes; it was left alone.

### Checks at 1.77.0

`npm run validate` clean. Node suite: 994 tests, 993 pass, 1 skipped (992 and 1 at 1.76.2; one test added). Browser checks, all 90 run to the end with a system Chrome on a software rasteriser: 78 pass, 12 fail, the same twelve as at 1.76.2 and 1.76.1. A build of the 1.76.2 tree in this environment is byte-identical to the committed 1.76.2 file, so the toolchain here matches the one that made the last release.

Reference SHA-256: client `fb35edce21dc07e65ea7d139cd18362a09a1fe9a301c941cd9f259b68644da0a`, server `68e598d11f97568c4f41448fae7365086235480f9677fe5123333c15ddaa092e` (the server bundle changed only in the wording of three lesson hints).

Two tests pin the sentence "After completion: finished homes, not households or a health forecast." on the placement card (`works-impact.test.js`, `works-impact.browser.mjs`). It reads badly, and it was put back as it was.

### Found and left

* **Two calendars of months.** Dates are given with Quinctilis and Sextilis; the farmer's-year chart and the fields chart say Jul and Aug. `almanac.js` explains why (the chart is the solar year, the date the civil one, which can run ahead), but a player sees two names for one month on one page.
* **Three farming tabs.** Provisions, Weather & soil and Farmer's year sit side by side under Overview and each has a crop calendar or a field map of its own.
* **Defence under Trade.** The town watch's standing orders (line, reserve, withdraw) and the news of the roads are on Trade → Neighbours & supply, not on Council → Defence. `worldPanel` holds them with the livestock and the neighbours; `tests/world.browser.mjs` reads that page.
* **Building pictures in two manners.** Most trays show the rendered miniature on green; the cistern, schoolroom, clay pit and salting works show a painted scene (`PLATE_PORTRAITS`).
* **The inspector's three chips** (road, stock, materials) have no words.
* **Menu effects** has a large control on the title screen for a setting few will want.
* **Disabled buttons** give their reason as a tooltip only, which a phone cannot show.
* The four items left at 1.76.2 below still stand.

## 1.76.2 · UI walk-through

Every hub tab was opened after 420 days of play at 1280×800 and the offices at 390×844; fixes are in the changelog. Found and left for later:

* Long pages: tenants (about 820 words), chronicle (1,220), how to play (760), civic registers (660), your house (630), neighbours and supply (630). They want pictures and folding sections, not more trimming.
* The small maps in At a glance carry labels of 7 to 9 px.
* On a phone, unselected hub tabs show an icon only; many controls in the offices are under 36 px tall.
* The left rail on a phone scrolls with no fade (the tab row and the figures have one).

Checks at 1.76.2: validate clean; Node suite 993 tests, 0 failures, 1 skipped; browser checks 78 pass, 12 fail, the same twelve as at 1.76.1 (all of them already failing at 1.67). Four tests were updated for moved entry points: `society`, `client-flows`, `night-watch`, `works-impact`.

## 1.76.1 · A round of checking

### What was run

- `npm run validate`: clean.
- The Node suite (`node --test tests/*.test.js`, 993 tests): one failure at 1.76.0, fixed here; the rest pass, one skipped.
- Every script named in `tools/browser-suite.mjs` (90), with a system Chrome on a software rasteriser, each run to its end whether or not an earlier one failed. At 1.76.0: 67 passed, 23 failed. The 23 were then run against a checkout of 1.67.0 to tell new breakage from old: 18 already failed there.
- An unattended play of Ostia for 780 days at the fastest speed, closing dialogs as they came: no script error.

### What was wrong and is fixed

- **`tests/core-purity.test.js` failed.** A message in `src/field-work.js` read "in this sowing window." and the test's guard against `window.` in the simulation core matched it. Reworded; no behaviour changed.
- **Larger text did not enlarge most text.** Settings → Text size set `--font`, which only text that inherits the body size follows; 373 declarations in `styles.css` gave sizes in fixed pixels, so notes, tables, captions and the HUD stayed as they were. Every fixed size is now `calc(Npx * var(--ts, 1))` and the setting also sets `--ts` (1, or 17/15). At Standard nothing changes. `tests/typography.browser.mjs`, which had been failing since before 1.67, passes.
- **The date was pushed off the top bar.** At 1280 px, an alarm chip ("Farms are burning") beside the vote chip and the notes chip overflowed the HUD by about 60 px and clipped the date. The date and crest no longer shrink, the ledger closes up while an alarm shows, and under more pressure the ledger is cut, not the date. A trend arrow no longer sits on the last digit of a figure.
- **Indoors, snow fell as rain.** `scene-interior.js` now asks `localDay(world).snow` and draws slow drifting flakes with no rings on the basin.
- **The card of a house covered a third of a phone screen.** It folds to its heading (`.walk-fold`, `house-fold`), folded at first at 560 px and under.
- **Stale browser checks repaired** (the product was right, the test was not): `ui-smoke` (the date chip opens Weather & soil since 1.76; the accounts are reached from the treasury), `hinterland-browser`, `hinterland-rich-browser` and `regional` (their stand-alone pages lacked the import map that `colony-relief.js` has needed since 1.71, and the estate they click had moved under their side panel), `flows-undo`, `browser`, `immersion-city` (the opening camera no longer shows the lot they click; `visiblePublicLot` now looks round the forum and brings a lot into view), `keyboard-and-legend` (a renamed speed label), `decisions` (an ambiguous selector).
- **The browser suite hid its own state.** `tools/browser-suite.mjs` stops at the first failure, and `browser.mjs`, the first script, had been failing, so nothing after it ever ran from `npm run test:browser:all`. `npm run test:browser:report` (`--keep-going`) now runs them all and lists the failures.

### Still failing in the browser suite (all of them already at 1.67)

`renderer.browser` (imports `renderer.js`, which no longer exists), `scene-performance` (frame-time budgets that a software rasteriser cannot meet; needs a real GPU), `street-news`, `mobile-hud` (asserts the whole of the last ledger stat is tappable; the ledger scrolls sideways and clips it by design), `input-preservation` (a build category that is no longer shown), `route-confirm`, `imported-art.offline` (expects `roman_house_a`, which surveyed towns do not use), `city-picture`, `frontiers-integrated`, `rust-core`, `geography`, `map-ui`. None was traced to a fault in the game, but only the ones with a reason given here were read closely. `rust-core` deserves a real look: it times out waiting for the WebAssembly core, which legacy-compatible saves depend on.

`title-effects` failed once under load and passes alone: it reads a button's state straight after a reload.

### What is missing

Ranked by how much it would change the game for a player.

1. **The newer systems are islands.** Since 1.68 nine systems have each arrived with a panel and a map of their own (field case, dispatch, field survey, lookout, night watch, market day, water carriers, signal fires, weather and soil). Each is careful work. Together they make a Town hub with seven tabs and a Council with eight, and a new player is told about none of them: the guide still starts and ends with a well. They need to be brought to the player when they matter (a wet spring should offer the ditches; a raid should offer the signal posts) and the guide needs a second act.
2. **Nothing connects the street to the new systems.** Water carriers, the night watch, market day and the signal fires are exactly what one would want to see on foot, and the walk shows only some of them. The interiors know nothing of them: the granary keeper does not know of the short-measure case, and a house does not show whether the carriers reach it.
3. **The audience hears only petitions.** Field cases, messengers from Rome and visiting neighbours could come to the atrium by the same pattern (see 1.67 below).
4. **The interior figures are still figurines**, though the street's now have portrait meshes (1.68). The two should share a body.
5. **Phones.** The HUD, rail and ledger scroll sideways with no sign that they do; at 320 px Settings is off the edge of the rail. The street and the house have no on-screen stick.
6. **Size.** The single file has grown from 50.7 MB (1.67) to 59.4 MB, and its script from 9.6 MB to 19 MB (relief grids, plates, itinerary art). The repository keeps every release's 50 to 59 MB HTML at its root: 21 files, about 1 GB in a checkout. Moving old releases to GitHub Releases would make cloning practical again.
7. **No handoff since 1.67.** Nine releases have no notes on what was verified and what was not. The changelog says what was added; nothing says what was run.
8. **The Rust core.** Rules added since 1.62 run in JavaScript only; the WebAssembly path is kept for legacy saves and its browser check does not pass (above).
9. Unchanged from earlier lists: no listened-to audio in this workspace (footsteps, all cues); performance never measured on a real GPU for the street or interiors; houses are Italic in every town; regional and seasonal variety of buildings.


## Releases 1.68 through 1.76

These retrospective notes are based on the changelog and current checks. The test names identify where to verify each feature today. They do not claim a historical test run.

| Release | Player action | Regression check under `Ager-Romanus/tests` |
| --- | --- | --- |
| 1.68 | Investigate a mismatch between the grain supplier’s account and the grain received. | `inquest.browser.mjs` |
| 1.69 | Compare roads and waterways. Check delivery after a closed transfer reopens. | `convoy.test.js` |
| 1.70 | Select a holding and weigh seed, manure and hired hands against its needs. | `field-work.test.js`, `field-office.browser.mjs` |
| 1.71 | Face a neighbour from the lookout. Compare its bearing with the route taken by traders. | `lookout.browser.mjs` |
| 1.72 | Inspect a patrol area and assign crews for local hazards. | `night-watch.test.js` |
| 1.73 | Commission a single lot for the next market and check delivery costs. | `market-day.test.js` |
| 1.74 | Compare water sources and stops serving homes beyond well coverage. | `water-service.test.js` |
| 1.75 | Compare sight lines from the forum to exposed holdings before posting a signal. | `signals.test.js` |
| 1.76 | In Farming, open Weather & soil and compare starting days for ditch clearing or straw. | `weather-fields.test.js` |

## Done in 1.67.0 · The morning audience

- **Who is at home:** `peopleOf` in `src/interior-plan.js` (pure). `interiorPlan` takes `{ hour }` (the object `renderer.hourInfo()` returns; `hourNumber` turns it into 1 to 16) and returns `people`, `quiet` and `wayOut`. Petitioners are `world.decisions` mapped onto four fixed places in the player's atrium (`AUDIENCE`); `ownHouse(world, definitions)` finds that parcel.
- **Bodies:** `src/interior-figures.js`. `createFigures(scene, seed)` with `set(people, wayOut)`, `update(t, dt, eye)`, `near(x, z, reach)`, `marks` and `dispose`. `set` diffs by id: a person no longer listed walks the way out and is removed at the door. Figures are a lathe-turned garment, a head with the fewest marks of a face, two jointed arms and, under a short tunic, legs. `REST` holds the arm positions of each activity.
- **In the scene:** `scene-interior.js` owns one `figures` per visit, raycasts them with the furniture for the hover line, walks up to a clicked person, and reports `near` and `people` in `info().indoors`. `Renderer.interiorPeople(list, wayOut)` passes a new list through. Interiors now animate on `performance.now()`, not on the renderer's `animationTime`, which stands still while the calendar is paused.
- **The client:** `planOf`, `updateAudience`, `holdAudience` in `src/main.js`; `#walk-audience` and `#walk-call` in `index.html`. `updateHouse` re-plans when the day, the hour or the list of decisions changes and hands the people to the renderer. The audience buttons are ordinary `.choice` buttons with `data-decision`, so the existing click handler issues `decide` through `issue()`: journal, errands, standing orders and the moves toast behave as from the Council panel.
- Tests: `tests/interior-plan.test.js` (10 cases), `tests/interior.browser.mjs` (ends with a petition answered in the atrium).

Checked for 1.67.0: `npm run validate`; the Node suite; `npm run build`; `interior`, `walk`, `ui-smoke`, `layout` browser suites on the dev server and `interior` on the built file, with a system Chrome on a software rasteriser. Node suite: 955 pass, 1 skipped. Client SHA-256 `f51fb607211ed32eea508b023e1481fc1aa614468716dad80a43366f21d4dae5`; the server bundle is unchanged. Looked at: a petitioner, the weaver and the doorkeeper in the player's house; the head of a leading house at his table; a townsman's house at the first hour. The figures of the shop, granary, sanctuary and tavern, the walk out of the door, and people at night-watch boundaries were exercised by tests but not looked at.

Still open after 1.67.0:
- **The figures are figurines.** No hands, no folds, one body for all ages. Children, the old, and anything carried are absent. The mantle is stiff. They do not walk about the house, only out of it.
- **Only petitions are heard.** The second hearings of local cases (`civic-year.js`), messengers from Rome, and visiting neighbours (`realm.visitors`) could come to the atrium by the same pattern. So could a real morning greeting with consequences: goodwill for receiving clients, a cost for a closed door. That would be a rule and needs the usual care (state hash, replay, the Rust core for compatible games).
- **The street does not show them coming.** Petitioners appear in the atrium; nobody is seen walking to the house.
- **Hours are those of the light.** With "follow the calendar" off the hour is the fixed afternoon, so clients and the evening pot are only seen with the day running or the photograph's hour slider.
- Everything listed under 1.66 below still stands, except "Nobody is home" and "Looking is all one can do", which this release answers in part.

## Done in 1.66.0 · Within doors

- **The plan of an interior:** `src/interior-plan.js` (pure; imports only `kernel.js`, `scene-model.js`, `place-look.js`). `interiorKind`, `doorBefore`, `householdOf`, `voiceOf`, `eraOf`, `interiorPlan`, and the walker's ground indoors (`walkable`, `standable`, `roomAt`, `BULK`). A plan is rooms, openings and props in metres, with the street door at the origin and the house running towards +z. It is worked out afresh on every call and never stored: `tests/interior-plan.test.js` checks the state hash, floods every plan from its threshold to every room and back to the street, and pins the dates.
- **The scene:** `src/scene-interior.js`. `createInterior(host)` answers to the same calls as the street walker of `scene-walk.js` (`camera`, `survey`, `look`, `raise`, `key`, `walkTo`, `update`, `pose`, `info`, `draw`, `resize`, `leave`), plus `hover` and `left`. `Renderer.enterInterior(plan)` sets `this.walk = this.indoor = interior`; `leaveInterior()` puts the street walker back and turns it to face away from the door. Everything else in the renderer that asks `this.walk` therefore serves both; the three places that must tell them apart test `this.indoor` (the click that would pick a cart, `updateHover`, `walkInfo`).
- **How a room is lit:** two shadow-casting directional lights (the sun of the hour turned into the house's frame by the bearing the walker entered on, and the sky falling straight down), a point light at every opening to the street or to an unroofed room (the daylight that spreads in), one in every unroofed room, and warm points at fires and lamps. three's own shadow maps are switched on for the interior's draw and off again after it; the town's materials are never rendered with them on. The frame goes to a multisampled target and through a tone curve with an exposure that follows the room.
- **Painted surfaces** are drawn once per visit on canvases (`WALLS`, `FLOORS` in `scene-interior.js`): a wall sheet is 4 m by 6 m so a decorated wall's zones stand at true height. Furniture is built by `furnish` from boxes, cylinders and lathe profiles; everything made for a visit is released on leaving (`kit.dispose`).
- **The client:** `toggleIndoors`, `updateHouse`, `footsteps` and the indoor branch of `updateWalk` in `src/main.js`; `#walk-door` and `#walk-house` in `index.html`; `body.indoors`. `__AGER__.interior()`, `interiorOf(tile)` and `enterDoor(tile)` are for tests. The card is rebuilt when the day changes, so its figures follow the calendar; the rooms stay as they were found until the player comes in again.
- **Sound:** `Soundscape.footfall(surface, level)` in `src/audio.js` is synthesised (filtered noise, 70 to 130 ms, on the ambience bus). The district's clips are scaled by 0.4 under a roof.
- **Stars:** the catalogue of `night-sky.js` was compared with Hipparcos positions (d3-celestial 0.7.35, `data/stars.6.json`): all 178 within 0.004 degrees; magnitudes agree except for two variables (Navi, Rasalgethi). `tests/night-sky.test.js` pins twelve. The proper motions were not checked: that file does not carry them.
- Tests: `tests/interior-plan.test.js` (8), one more case in `tests/night-sky.test.js`, `tests/interior.browser.mjs` (added to `tools/browser-suite.mjs`).

Checked for 1.66.0: `npm run validate`; the Node suite (953 pass, 1 skipped, run with `--import ./tools/playwright-system-chrome.mjs`); `npm run build` on Node 22.23; `tests/interior.browser.mjs` and `tests/walk.browser.mjs` against the dev server and against the built file, with a system Chrome on a software rasteriser. Each kind of interior was looked at in Ostia by day, the atrium and a house also by night and the atrium in rain, and the atrium house also with the plaster of 150 and of 60 BCE. Also run against the dev server: `walk`, `ui-smoke`, `layout`, `scene-renderer` and `presentation-details`. Reference SHA-256: client `642bc5b04d15d53e4eafad3a3bcd5ed64e2d5135b4e82dce5b4f5abf72c81a89`; the server bundle is byte-identical to 1.65's (`cb82c8e0ff4a69e4231aca3c752e844bb64ce472013e32b47f6a71eaeddb63c0`). What was not run is listed below.

Still open after 1.66.0:
- **Nobody is home.** The rooms have no figures. The street's figures are instanced for an orthographic cull and would need a small rig of their own indoors; a seated weaver, a cook at the hearth and clients on the bench at the first hour would do most of the work.
- **Looking is all one can do.** Indoors is read-only by design, like the walk. The obvious next step is to let the magistrate *act* on foot through the commands that already exist: answer a waiting petition at the petitioner's door, or hold the morning audience in the atrium. Any such action must go through `command()` like the panels do; the tests that pin "walking changes nothing" would then need to distinguish looking from deciding.
- **Rain indoors was seen once.** One wet day in Ostia: the grey sky through the roof opening and the rain falling into the atrium (the screen's `.weather-veil` is hidden indoors, since the scene draws its own rain). The rings on the basin and a storm were not looked at.
- **Footsteps were not heard.** Like the rest of the audio in this workspace, `footfall` was written and not listened to. It is quiet by design; if it is wrong, set its levels in the `tone` table or remove the call in `footsteps()`.
- **Tavern, baths, forum hall.** The tavern's interior exists but no starting town has a tavern, so it was only seen by forcing a granary to open as one. Baths, the basilica, the curia and workshops with their own works (pottery, smithy, bakery) have no interiors.
- **Regional houses.** Every house is Italic. Corinth, Sinope and Carthage get the stucco manner early but not a Greek courtyard house or a Punic one; Lugdunum's and Placentia's Gallic timber houses are entered as Italic huts.
- **Performance on real GPUs was not measured.** Two 2048 shadow maps and up to eleven point lights; `economy` halves the maps and drops lights. Tuned on a software rasteriser only, like the street view.
- **Phones.** Indoors works by drag and tap-to-walk; the card takes the top of a narrow screen. No on-screen stick, as on the street.
- The full `npm run test:browser:all` was not run; the five suites that already failed on 1.64 were not re-examined.
- The Rust core and the WebAssembly module were not rebuilt: 1.66 changes no rule and no world state.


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
