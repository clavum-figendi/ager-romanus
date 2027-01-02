# Ager Romanus · 6.9.0

**A small town of the Roman Republic, and your life in it.** These are the sources. Pictures, controls and the aims of the game are on [its page](https://github.com/clavum-figendi/ager-romanus#readme); you can [play it in the browser](https://clavum-figendi.github.io/ager-romanus/).

## Fourth-century foundations

To try these campaigns from a source branch, install the dependencies and use `npm start`, or run `npm run build` and open **`dist/Ager Romanus.html`**. The files beside this README are updated when a release is staged.

Choose **By year** and search for **329** to settle at Tarracina or **328** to settle at Fregellae. The first gives you a small Roman citizen allotment above the Pontine shore. The second puts you on a Latin roll in a disputed river valley. [Read the field notes](docs/FOURTH-CENTURY.md) for the evidence, limits of the reconstruction and a guide to the first year.

## Play offline

Open **`Ager Romanus.html`** in a current Chrome, Edge, Firefox or Safari. In a Git checkout, keep the **`Ager Romanus data`** folder beside it. The standalone download includes these files inside the page. Keep **`Ager Romanus sounds.js`** beside either edition for the full soundscape. The game needs no network.

Campaigns are saved in the browser. **Settings → Download** writes a `.rsave` file that **Load** reads back anywhere. Campaigns begun in 3.3 or later open here.

## Work on it

Node 22 or later builds the game, Python 3 packages it. Rust is only needed after a change in `rust/`.

```sh
npm ci --no-audit --no-fund
npm start                 # the game from its sources, http://127.0.0.1:4173
npm run validate          # content, constitutions, texts
npm test
npm run test:browser:report
npm run build             # dist/Ager Romanus.html, the single page
npm run stage -- x.y.z    # a release: numbers, credits, every build, checked byte for byte
npm run package           # source, server and web archives in dist/
```

* [docs/DEVELOPING.md](docs/DEVELOPING.md): where things are, the rules for changes, what still makes towns alike, checks, releases
* [docs/RUST.md](docs/RUST.md): the engines · [docs/RENDERING.md](docs/RENDERING.md): how the town is drawn
* [docs/CONTENT-PACKS.md](docs/CONTENT-PACKS.md) and [docs/EXTENSIONS.md](docs/EXTENSIONS.md): `.rmod` packs, `.rpanel` lenses and the map editor, under Settings → Advanced
* [docs/NETWORK.md](docs/NETWORK.md): several towns sharing one region on a trusted network. The server has no accounts and no encryption: keep it off the public Internet
* [PERIOD-AUDIT.md](PERIOD-AUDIT.md): what is attested, inferred and invented
* [CHANGELOG.md](CHANGELOG.md): what changed

## Credits and licences

[MIT](LICENSE) for the program, its text and its own art. Some material keeps its own licence: 0 A.D. art, music and sound (CC BY-SA 3.0), field recordings (CC0), Itiner-e roads (CC BY 4.0), Pleiades places (CC BY 3.0), OpenStreetMap rivers (ODbL 1.0). [CREDITS.md](CREDITS.md) has the full list and what was changed, `docs/licenses/` the texts, `ASSET-MANIFEST.json` every file.
