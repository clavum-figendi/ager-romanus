# Working on Ager Romanus

For whoever changes the game next. What the player sees is in the [README](../README.md); [RUST.md](RUST.md) and [RENDERING.md](RENDERING.md) go deeper into their halves. What is attested, inferred and invented is kept in the [period audit](../PERIOD-AUDIT.md): read it before you extend what people say.

## Where things are

| | |
|---|---|
| `src/sim.js` | The rules’ front door: `createWorld`, `command`, `advance`, `saveWorld`, `stateHash` |
| `src/polity/` | Government and people. `matters*.js` what comes before you, `desk.js` how it is answered, `government.js` and `decrees.js` who decides, `boldness.js` and `iudicium.js` acting alone and answering for it, `hearing*.js` private disputes, `seal*.js` bargains, `walkabout.js` the forum before a vote |
| `src/polity/shops.js`, `src/private-trade.js` | Shops of the townspeople: who opens one, where and why, and what the traders buy, make and sell with their own purse (`TRADE`) beside the town’s (`TOWN`) |
| `src/boards/`, `src/pastimes/` | Three board games; knucklebones, flashing fingers and gladiators: rules and opponents, without a page. `table-ui.js` is the table they are played at, `play…` in `*-ui.js` runs a game and says how it ended |
| `src/coram.js`, `src/stage/` | Scenes face to face: sets, people, bodies, light |
| `src/scene-*.js`, `src/land*.js` | The town and its country |
| `src/*-ui.js`, `src/main.js` | Pages, map cards, input |
| `rust/src/` | The engines |
| `content/constitutions/` | One record for each town: offices, bodies, who may do what, and when that changed. The schema is compiled by `tools/build-schema.mjs` |
| `src/locales/` | Six dictionaries |
| `tools/`, `tests/` | Builds and measurements, unit tests (`*.test.js`) and browser checks (`*.browser.mjs`) |

## Rules

**The simulation**

* Same seed, same orders, same history. No clocks, no `Math.random`, no page (`tests/core-purity.test.js`). A draw is named by what it is for, so looking at something never changes what follows.
* One record for each fact. Pages, map, people and reports read it; none keeps its own.
* An order is charged to a decree: the one voted for it, then another of its affair, then the running costs (`payers` in `polity/decrees.js`). Only what the player orders on the spot looks further than the first, so that older games replay as they were played.
* A new order needs an entry in `src/polity/entries.js`, which is what every “?” and “Why?” opens. `npm run validate` asks for it.
* Nothing here may read `landform.js` or anything that draws.
* The gladiators’ fight (`pastimes/duel.js`) is a model in steps of a sixtieth: the same seed and the same hands give the same fight. After a change to its numbers run `tests/pastimes.test.js`, which holds the balance.

**The pages**

* A button that cannot be pressed says why and whom to ask: `order` in `polity-ui-kit.js`, or `${shut(w, command)}` from `ask-instead.js`. Never a bare `disabled`.
* A page asks the rules what somebody may do (`refusal`, `othersToGive`), never the six powers in `w.authority`: in a governed town they say something else. Several ways to do one job are drawn by `ways` in `ask-instead.js`, which says once what shuts them all, who pays and whom to ask.
* A matter is answered in one way, wherever you meet it: on the map, face to face, at the desk or on foot, the same order goes to the rules (`tools.hear`, `polity.case`). `petitionWay` in `petition-ui.js` gives a button the way to a petition, whether it is yours to answer or only to speak to.
* Everything can be read and pressed on a phone, upright or on its side: 44 pixels to press, no page wider than the screen.
* Keep a sentence in one piece of text. Dictionaries are looked up by whole sentences, with `{0}` for what changes, at the moment of display (`localization.js`).
* A page has one name and one sign, whoever opens it: `TOWN_HUBS`, `CIVIC_HUBS` and `LOOSE_PAGES` in `main.js` are read by the tabs, the title and the finder. A thing on the map has one name and one sign too: `parcel-name.js`, `workIcon`.
* A link to a page is a button with `data-panel` and the name that `pageTitle` gives it. The style sheet adds the arrow; none is written.
* A card beside the map has the same parts at every scale: `.portrait`, `.ins-head`, `.facts`, `.ins-actions`, and `.more` for what is folded (`updateInspector` and `showAtlasPlace` in `main.js`, `hinterland-ui.js`).
* Every heading of a page carries a sign, given by its words in `heading-signs.js` after the page is drawn. A new heading gets a line there.
* What looks alike does alike, in the town, in the street and in a scene. The colours and shapes are named at the head of `styles.css`: `--do` is an order (`.cta`, `.primary`), `--chosen` whatever has been picked, `--plate-bg` with `--plate-edge` whatever floats over a picture, `--frame` and `--head` a page laid over the game, `--r` the corner of whatever is pressed. `planHead` in `stage-plan.js` makes the head of a plan for a scene. `sceneTool` makes a tool at the edge of one, and the way out of it says “Back to the town”, with the sign `city`.
* A reason that holds for a whole group is given once, over the group, not under each button.
* Nothing disappears without a word. What somebody may not do stays in its place, shut, with the reason; a slider or a list goes together with its button. `tests/nothing-vanishes.test.js` compares the pages with `tests/fixtures/controls.json`: write that list anew when something is added or taken away on purpose, and read the diff.

**The picture**

* `renderer.dirty` only when the town itself has changed; `renderer.touch()` for everything else. The other rules are in [RENDERING.md](RENDERING.md).
* Clothes, tools and vessels belong to the Republic: plain wool with a narrow stripe at most (`stage/sculpt.js`), clay jars rather than casks, hearths rather than chimneys. A painting that shows a later age is set aside in `SCENE_INSTEAD` (`city-sprites.js`) or painted over.

**Texts**

* Say plainly what is known, what is guessed and what is invented. Sources are ancient authors in public-domain translations or works named in the audit.
* Plain sentences, no scores in people’s mouths, dates that a traveller could have carried.

## Checks

```sh
npm ci --no-audit --no-fund
npm run validate              # content, constitutions, texts
npm test                      # rules, builders, builds
npm run test:rust             # the engines, natively
npx playwright install chromium
npm run test:browser:report   # every page and scene, to the end, failures listed
```

* `tests/every-opening.browser.mjs` begins all openings and compares each with the rules, `tests/every-town-drawn.browser.mjs` draws them all, from above, on foot and within doors. Both must pass before a release.
* `AGER_BROWSER_JOBS=2` runs independent browser checks together. `AGER_OFFLINE_FIXTURE=1` lets Playwright hand over the packaged page where a browser may not open files from disk.
* `node tools/check-constitutions.mjs` goes through the towns rule by rule, `node tools/first-year-audit.mjs` plays years without a player, and `--manage`, `--answers`, `--term normal` make it play better or longer.

## A release

```sh
npm run build:rust                    # only after a change in rust/
npm run stage -- major.minor.patch    # numbers, credits, offline page, server, hosted page; every copy checked byte for byte
npm run package                       # source, server and web archives in dist/
```

The hosted page is made of modules: what the sources load with `import()` is a file of its own and is fetched when it is needed. What the page needs at once counts towards the 7 MB in `tests/speed.test.js`.

`stage` writes the hosted page to the repository’s root (`index.html`, `play/`), which GitHub Pages serves: a push to `main` publishes it. Built files are never merged by hand; build them again. `docs/old-builds.sha256` has the hashes of the 1.x downloads in the root.
