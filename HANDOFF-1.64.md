# Ager Romanus 1.64.0 — work-in-progress handoff

This is a working list for the next session. It picks up from the 1.63.0 release and the small update I pushed to the local `main` branch while the release verification was being finalized.

## What is finished here

- Closed out the 1.63.0 verification I was asked to complete.
  - 206/206 focused Node test runners passed.
  - 10/10 selected offline browser checks passed, including the corrected construction placement test.
  - 12/12 legacy save, replay and continuation comparisons passed.
  - 5/5 multiplayer configurations passed.
  - 36/36 recorded sound excerpts verified against their CC0 sources.
  - Clean offline rebuild was byte-identical.
- Verified downloads are available:
  - `Ager-Romanus-1.63.0-verified/Ager-Romanus-1.63.0.html`
  - `Ager-Romanus-1.63.0-verified/Ager-Romanus-1.63.0.zip`
  - `Ager-Romanus-1.63.0-verified/Ager-Romanus-1.63.0-field-sampler.mp3`
  - `Ager-Romanus-1.63.0-verified/Ager-Romanus-1.63.0-verification.json`
  - `Ager-Romanus-1.63.0-verified/SHA256SUMS.txt`
- These were open in the preview pane during the session.

## What I just committed locally

- Added a synthetic crow call cue to the town ambience.
- Added a lightweight town-landscape SVG for the realm panel cards.
- Updated the realm panel CSS and properties so the card backgrounds can use that asset.
- The commits are on the local `main` branch and have **not** been pushed to GitHub yet.

Files added or changed in that work:
- `src/ambient-crow.js`
- `src/city-sounds.js`
- `src/town-landscape.js`
- `src/realm-ui.js`
- `src/main.js`
- `styles.css`

Current repo state:
- Branch: `main`
- Ahead of `origin/main` by the crow/ambience commit and the realm UI/landscape commit.
- Do **not** publish the pooled uncommitted 1.63.0 verification artifacts from `~/Ager-Romanus-1.63.0-verified` through the source package. Those downloads are already in the release folder and should stay there as release deliverables only.

Interesting note for the next agent:
- The HTML in the release folder and the newly built local HTML may differ until the next clean build. If someone wants the staged UI changes, rebuild from source first and treat `Ager Romanus.html` as the authoritative built artifact from that build, not as a persisted download from the earlier verification run.

No new bugs or failures came out of the crow/ambience/landscape changes themselves during this session; the only test work this session fixed was the browser test for the obscured construction category.

## What remains on the list

This continues from the design review roadmap. The deeper items are still outstanding.

### Clarity and visible decisions
- Add resource forecasts that predict exhaustion, harvest, migration and political outlook without forcing extra panels open.
- Give construction placement previews their expected benefits, not just cost and duration.
- Improve the first-year tutorial so the player can see which houses are still disconnected and why an objective is not yet done.
- Introduce clearer notification priorities: critical, decision required, opportunity, and routine information.

### Politics and the magistrate
- Put the political situation somewhere visible on the main screen: current office, election countdown, leading rival, and the three issues that matter most.
- Make portraits, family ties, marriages, alliances and succession easier to read at a glance.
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
- Continue replacing synthetic cues with recorded or seriously modelled sound where it improves the atmosphere without overwhelming the player.
- Keep the crow/countryside layer restrained and treat it as ambient texture, not an event overload.

### Mobile
- Finish the mobile interaction improvements so narrow phones stay readable, tappable, and predictable without crowding the map.
- Decide whether mobile deserves its own layout mode or a constrained desktop fallback.

### Packaging, quality and release discipline
- Keep every release traceable from source, with independent rebuilds and whatever regressions are worth automating.
- Treat audio provenance and licensing as part of the release artifact, not an afterthought.
- Do not ship test-only fixes, temporary caches, or pooled verification artifacts as if they were release deliverables.

## Notes about the current branch

- Push before adding more bundled artifacts against it.
- After the push, decide whether the 1.64.0 work should stay on `main` or move to its own integration branch.
- If the next round includes more audio, terrain or UI work, rebuild early and run the focused suite first instead of waiting for a late failure.

## Where to resume first

If I were continuing tomorrow, I would start with:
1. Rebuild from the current source tree.
2. Run the focused Node test runners hardest hit by this session’s changes.
3. Run the corrected browser placement test and the affected audio/ambience regression, if any.
4. Then pick the highest-impact unfinished item from the list above and finish that with its own verification before touching another large area.