# Merging 5.0.0 into main

Branch `feature/coram`, begun from `main` at `e962097` (4.9.0). For whoever carries on.

## What touches what

| Files | Kind of change |
| --- | --- |
| `src/coram.js`, `src/coram-ui.js`, `src/stage/coram-scene.js`, `src/iudicium-ui.js`, `src/polity/boldness.js`, `src/polity/iudicium.js`, `tests/coram*.mjs`, `tests/coram.test.js` | new; no conflicts |
| `src/main.js`, `src/polity-ui.js`, `src/polity/index.js`, `src/polity/desk.js`, `src/polity/matters.js`, `src/polity/entries.js` | a few lines each; take both sides |
| `styles.css` | one block at the end |
| `src/interior-figures.js`, `src/stage/creatures.js`, `src/stage/layer.js`, `src/scene-lighting.js` | gestures, fingers, quality on phones, the grade of the town |
| `play/`, `Ager Romanus.html`, `Ager-Romanus-server/`, versions, `CREDITS.md` | **built. Never merge these by hand** |

## Steps

```sh
git fetch --unshallow origin 2>/dev/null; git fetch origin
git switch -c merge/coram origin/main && git merge origin/feature/coram
# If main has moved, resolve the sources by hand. For anything built take either side; it is made again below.
cd Ager-Romanus && npm ci --no-audit --no-fund
npm run validate
export CHROME_PATH=/path/to/chrome
node --import ./tools/playwright-system-chrome.mjs --test tests/*.test.js
npm run stage -- 5.0.0        # or the next free version; writes play/, the single file and the server
npm start &                   # port 4173
node --import ./tools/playwright-system-chrome.mjs tests/coram.browser.mjs
node --import ./tools/playwright-system-chrome.mjs tests/guided-year.browser.mjs
NODE_OPTIONS="--import $PWD/tools/playwright-system-chrome.mjs" node tools/browser-suite.mjs --keep-going
```

Then open a pull request. Pushing to `main` publishes the game on GitHub Pages at once, so merge only when the browser suite has been read.

## Before you merge

* **Older browser checks** that play a governed town and expect the page of the desk will meet a scene instead. Give them `coram: false` in their settings, as `governed-town`, `answers-and-pages` and `every-answer` have, or close `.coram` with Escape, as `guided-year` does. Only a part of the suite was run on this branch: expect a few of these.
* **Try it on a phone and on a real graphics card.** Phones that kept up with the town draw the scenes at quality 1. If that is too much, change the `1` in `stageQuality(settings, 1)` in `coram-ui.js` to `0`.
* **If something is wrong with the scenes,** `settings.coram !== false` in `inPerson()` in `main.js` is the one switch. Turned round, the game plays as 4.9 did, with the new rules.
* Saves of 4.9 load. The state gains `constitution.bold` only when somebody acts without a vote. A campaign in which that has happened does not open in 4.9.
