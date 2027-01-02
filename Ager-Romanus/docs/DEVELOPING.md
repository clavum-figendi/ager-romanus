# Working on Ager Romanus

For whoever changes the game next. What the player sees is in the [README](../README.md); [RUST.md](RUST.md) and [RENDERING.md](RENDERING.md) go deeper into their halves. What is attested, inferred and invented is kept in the [period audit](../PERIOD-AUDIT.md): read it before you extend what people say.

## Where things are

| | |
|---|---|
| `src/sim.js` | The rules’ front door: `createWorld`, `command`, `advance`, `saveWorld`, `stateHash` |
| `src/polity/` | Government and people. `matters*.js` what comes before you, `desk.js` how it is answered, `government.js` and `decrees.js` who decides, `boldness.js` and `iudicium.js` acting alone and answering for it, `private-matters.js` when people bring their own disputes, bargains and short sales to your door, `hearing*.js`, `seal*.js` and `inquest.js` how they are settled, `aftermath.js` what becomes of them weeks later, `matters-stories.js` the three long stories (their acts are in `src/story-acts.js`), `walkabout.js` the forum before a vote, `played-as.js` which rules a campaign of an earlier release goes on with |
| `src/polity/shops.js`, `src/private-trade.js` | Shops of the townspeople: who opens one, where and why, and what the traders buy, make and sell with their own purse (`TRADE`) beside the town’s (`TOWN`) |
| `src/outcome.js`, `src/prospect.js` | What an order would do, tried in copies of the town; who would vote how. Nothing is moved, and nothing told that the player cannot know |
| `src/signs.js`, `src/outcome-ui.js`, `src/about.js`, `src/about-ui.js` | One sign for each thing that an answer can move, the words under an answer, and the card behind every answer, name, figure and measure |
| `src/first-days.js`, `src/polity/first-days.js`, `src/lesson-worlds.js`, `src/taps.js`, `src/spotlight.js` | The first days: eight stations of a short story in a prepared town, what is to be pressed next in each, and the light on it |
| `src/hints.js`, `src/hints-ui.js` | What else there is to know: eleven chapters, each told once when it first matters, and how much of it the player wants |
| `src/traces.js`, `src/traces-ui.js` | What the player has left behind: one list for map, street, pages and the end of the year |
| `src/surety.js`, `src/recorded.js` | How firmly a thing is known, as a disc; which people and families are on record |
| `src/citations.js` | Passages named in brackets, “(Livy 27.10)”: pages show the text and put them behind a disc (`tuckPassages`), messages leave them out (`bare`), and the translator knows both forms |
| `src/music-plan.js`, `src/recorded-score.js` | Which pieces belong to which town and kind of place; two players that fade into each other |
| `src/boards/`, `src/pastimes/` | Three board games; knucklebones, flashing fingers and gladiators: rules and opponents, without a page. `table-ui.js` is the table they are played at, `play…` in `*-ui.js` runs a game and says how it ended |
| `src/coram.js`, `src/stage/` | Scenes face to face: sets, people, bodies, light |
| `src/scene-*.js`, `src/land*.js` | The town and its country |
| `src/*-ui.js`, `src/main.js` | Pages, map cards, input |
| `src/kept-game.js`, `src/service-worker.js` | The whole hosted game kept on a device: fetching it, handing it out without a network |
| `rust/src/` | The engines |
| `content/constitutions/` | One record for each town: offices, bodies, who may do what, and when that changed. The schema is compiled by `tools/build-schema.mjs` |
| `src/locales/` | Six dictionaries ([how texts are said](TRANSLATIONS.md)) |
| `tools/`, `tests/` | Builds and measurements, unit tests (`*.test.js`) and browser checks (`*.browser.mjs`) |

## Rules

**The simulation**

* The title page draws a new seed for each campaign. A browser that is driven by a check (`navigator.webdriver`) keeps the 240 of `index.html`, so that the browser tests see the same world.
* Same seed, same orders, same history. No clocks, no `Math.random`, no page (`tests/core-purity.test.js`). A draw is named by what it is for, so looking at something never changes what follows.
* One record for each fact. Pages, map, people and reports read it; none keeps its own.
* An order is charged to a decree: the one voted for it, then another of its affair, then the running costs (`payers` in `polity/decrees.js`). Only what the player orders on the spot looks further than the first, so that older games replay as they were played.
* A new order needs an entry in `src/polity/entries.js`, which is what every “?” and “Why?” opens. `npm run validate` asks for it.
* Nothing here may read `landform.js` or anything that draws.
* The gladiators’ fight (`pastimes/duel.js`) is a model in steps of a sixtieth: the same seed and the same hands give the same fight. After a change to its numbers run `tests/pastimes.test.js`, which holds the balance.

**The pages**

* A button that cannot be pressed says why and whom to ask: `order` in `polity-ui-kit.js`, or `${shut(w, command)}` from `ask-instead.js`. Never a bare `disabled`.
* A page asks the rules what somebody may do (`refusal`, `othersToGive`), never the six powers in `w.authority`: in a governed town they say something else. Several ways to do one job are drawn by `ways` in `ask-instead.js`, which says once what shuts them all, who pays and whom to ask.
* A page speaks in sentences. Under an answer stands only what it asks (`termsOf`): money, goods, the day, a debt, who is against it. How it works, with figures, odds, faces and groups, stands on the card that opens when one points at the answer (`outcomeCard`). `order` does both by itself: a new figure needs a line in `figures` (`outcome.js`) and a sign in `signs.js`, and is then told everywhere. Signs belong on cards, on the map and at the head of a page, not in rows between the words.
* Whatever can be asked about carries `data-about="kind:id"`, and `about.js` answers. A card may open further cards. In running text names, groups and words of the time are linked by themselves (`about-words.js`). A card that is opened in a dialog lies inside that dialog: what the dialog says of all its buttons, headings or small print must stop short of it, by a child selector or `:where(:not(.about-card *))`.
* A step of the first days, and a hint, points at something real (`target`) and is done when the town shows it (`done`), never by a press alone. A target in a folded part is unfolded for it.
* **A beginning is quiet.** Nobody has business with the player in the first days of a campaign, and nothing is offered to be learnt there; what comes first is drawn (`private-matters.js`). `tests/first-days.test.js` holds this for every town.
* A matter is answered in one way, wherever you meet it: on the map, face to face, at the desk or on foot, the same order goes to the rules (`tools.hear`, `polity.case`). `petitionWay` in `petition-ui.js` gives a button the way to a petition, whether it is yours to answer or only to speak to.
* Everything can be read and pressed on a phone, upright or on its side: 44 pixels to press, no page wider than the screen.
* What can be opened can be closed with Escape, and with the Back button of a phone (`back-button.js`). Both ask `stepBack` in `main.js`; a scene that fills the window answers through its key `escape` (`stage/layer.js`), a `<dialog>` is closed by the browser, and what may lie above one, like the cards that explain a word (`about-ui.js`), asks for itself with `onBack`.
* Keep a sentence in one piece of text. Dictionaries are looked up by whole sentences, with `{0}` for what changes, at the moment of display (`translator.js`). An office, a group or a list of names is found in either case and with its holder’s name behind it, so that “the quaestor” needs one message.
* A page has one name and one sign, whoever opens it: `TOWN_HUBS`, `CIVIC_HUBS` and `LOOSE_PAGES` in `pages.js` are read by the tabs, the title and the finder. A thing on the map has one name and one sign too: `parcel-name.js`, `workIcon`.
* A link to a page is a button with `data-panel` and the name that `pageTitle` gives it. The style sheet adds the arrow; none is written.
* A card beside the map has the same parts at every scale: `.portrait`, `.ins-head`, `.facts`, `.ins-actions`, and `.more` for what is folded (`updateInspector` and `showAtlasPlace` in `main.js`, `hinterland-ui.js`).
* Every heading of a page carries a sign, given by its words in `heading-signs.js` after the page is drawn. A new heading gets a line there.
* What looks alike does alike, in the town, in the street and in a scene. The colours and shapes are named at the head of `styles.css`: `--do` is an order (`.cta`, `.primary`), `--chosen` whatever has been picked, `--plate-bg` with `--plate-edge` whatever floats over a picture, `--frame` and `--head` a page laid over the game, `--r` the corner of whatever is pressed. `planHead` in `stage-plan.js` makes the head of a plan for a scene. `sceneTool` makes a tool at the edge of one, and the way out of it says “Back to the town”, with the sign `city`.
* A reason that holds for a whole group is given once, over the group, not under each button.
* Nothing disappears without a word. What somebody may not do stays in its place, shut, with the reason; a slider or a list goes together with its button. `tests/nothing-vanishes.test.js` compares the pages with `tests/fixtures/controls.json`: write that list anew when something is added or taken away on purpose, and read the diff.

**The picture**

* `renderer.dirty` only when the town itself has changed; `renderer.touch()` for everything else. The other rules are in [RENDERING.md](RENDERING.md).
* Check the clothing, tools and vessels against the region and year. See [people](FIGURES-REVIEW.md), [streets](WORLD-REVIEW.md) and [illustrations](MEDIA-REVIEW.md). `city-sprites.js` reads the paintings directly by key. After replacing files, rebuild the media catalogue and review both the wide scenes and the square cards. `tools/paint-town-plates.py` now writes experimental street pictures next to the captures so they cannot overwrite the shipping illustrations.

**Texts**

* A text for the simulation may end with its passage in brackets; nothing more is needed for it to become a disc on every page.
* What is known, guessed or invented is told by the disc (`basis(note)`, `disc(kind)`), never by a sentence on the page. The note stands in the card behind it. Sources are ancient authors in public-domain translations or works named in the audit.
* Plain sentences that can be understood where they stand, no scores in people’s mouths, dates that a traveller could have carried.

**The music**

* A place asks for a kind (`street`, `house`, `forum` …), never for a piece: `sound.setMusic(scene, town)`. A new town needs its people and four pieces of its own in `TOWNS`; a new kind of place a list in `PLACES`. A piece goes on where it was left when the player comes back.

## What still makes towns alike

6.1.0 went through the game for what repeats: the seed of every campaign, names, plays, streets where nobody spoke, feasts without a scene, disputes with one opening, news in one wording. The [changelog](../CHANGELOG.md) says what was done, the [period audit](../PERIOD-AUDIT.md) what it rests on.

`node tools/measure-variety.mjs` plays twelve towns for five years and counts what a town has already had in the same words, names and numbers apart. Of 100 reports that was 30 in 6.0.0 and is 16 now, of 100 stories at the desk 18 and now 4; the sentence that comes back most often does so five times, not ten. A text that is new to the rules should come with two or three wordings: `pick`, `turn` and `OTHERWISE` in `src/polity/voice.js` for reports and petitions, `src/polity/openings.js` for the first words of a story.

What is left, the most worth doing first:

1. **The new sounds want a listener.** The calls and the sounds of work (`src/street-calls.js`) and the music of the plays (`tools/render-stage-music.py`) were measured, and the checks start them, but nobody has listened yet: are they too loud, too frequent, or wrong for the place? The same goes for the recordings of 6.3.0 (`assets/city/audio/foley-*.ogg`): a vote, a market and a courtyard are now 5 to 8 dB louder than the one crowd that stood for all three.
2. **The stories of a single town.** There are 148 of them. Unlike the callers at your door and the common matters, they still begin with the same scene when they come back after two years. `src/polity/openings.js` takes a second beginning for each.
3. **Voices.** What people say in the street is written, and only their calls are heard. A few dozen lines spoken in Latin, Greek and Punic by people who can would do more than another recording of a crowd.
4. **Faces.** Everybody in the streets has one of 14 heads, and there are 26 painted portraits: six for the houses, seven for the kin, nine for envoys, four for the rest.
5. **Behind the counters** of the shop-houses there are only five trades: potter, smith, cobbler, carpenter, fuller.
6. **The ground.** All 25 terrain sheets have sampled heights. Seven use interpolation between gazetteer points (`tools/gazetteer-relief.py`). Improve those at Luna, Copia, Turris, Aleria, Buthrotum, Equestris and Muranum with denser surveyed data. Ancient shorelines still need site-specific checks. See `tests/relief-contracts.test.js`.
7. **Scenes outside the walls** can still stand among hayricks and other wayside things. In town, `forumApron` keeps fixed benches, counters and garden fences out of the assembly court. Check cramped squares for conflicts with commission stalls and player buildings. See [the street and waterfront review](WORLD-REVIEW.md).

## Checks

```sh
npm ci --no-audit --no-fund
npm run validate              # content, constitutions, texts
npm test                      # rules, builders, builds
npm run test:rust             # the engines, natively
npx playwright install chromium
npm run test:browser:report   # every page and scene, to the end, failures listed
```

* A Roman date does not break in the middle: `tests/dates-fit.browser.mjs` opens every page on two phones and a desk and tells where one sticks out.
* What a date and a road tell when they are pointed at or tapped stands in `src/date-lines.js` and `src/roman-roads.js`; `tests/under-the-pointer.browser.mjs` asks both maps and a report with a mouse and with a finger.
* `tests/every-opening.browser.mjs` begins all openings and compares each with the rules, `tests/every-town-drawn.browser.mjs` draws them all, from above, on foot and within doors. Both must pass before a release.
* On software WebGL, the longest browser checks can take considerably longer than a single journey. The process limits in `tools/browser-schedule.mjs` allow 90 minutes for drawing every town and interior twice, 40 for the board games, other pastimes, stage scenes and integrated frontier journeys, and 30 for the opening and offline campaign sweeps. Each script keeps its own action deadlines and performance checks.
* `AGER_BROWSER_JOBS=2` runs independent browser checks together. `AGER_OFFLINE_FIXTURE=1` hands the packaged page and its sounds to the browser from a small server of the checks’ own, where a browser may not open files from disk (`tests/helpers/offline.mjs`).
* `tests/kept-game.browser.mjs` keeps the hosted game on a device, plays it without a network and brings it up to a newer release; `tests/back-button.browser.mjs` presses Back.
* `node tools/check-constitutions.mjs` goes through the towns rule by rule, `node tools/first-year-audit.mjs` plays years without a player, and `--manage`, `--answers`, `--term normal` make it play better or longer.

## A release

```sh
npm run build:rust                    # only after a change in rust/, and once more with -- --plain
npm run stage -- major.minor.patch    # numbers, credits, offline page, server, hosted page; every copy checked byte for byte
npm run package                       # source, server and web archives in dist/
```

The hosted page is made of modules: what the sources load with `import()` is a file of its own and is fetched when it is needed. What the page needs at once counts towards the 7 MB in `tests/speed.test.js`.

`stage` writes the hosted page to the repository’s root (`index.html`, `manifest.webmanifest`, `sw.js`, `play/`), which GitHub Pages serves: a push to `main` publishes it. A list of all files in `play/` is written with it: a device that keeps the game fetches by it what is new in a release and lets go what is no longer used. Built files are never merged by hand; build them again. `docs/old-builds.sha256` has the hashes of the 1.x downloads in the root.
