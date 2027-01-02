# Ager Romanus · 6.9.0

**A small town of the Roman Republic, and your life in it.** [Play it in the browser.](https://clavum-figendi.github.io/ager-romanus/)

## Under the stone pines

![Two people watching the boats at Ostia](Ager-Romanus/assets/landscape/ostia.webp)

For the finest detail, choose **Full** under **Detail** in Settings and reopen the game. Press **F** to walk in town and **P** to take a picture. Try walking from the market to the water, or stepping inside a house in the rain.

Choose **By year** and search for **329** to settle at Tarracina or **328** to settle at Fregellae, the two earliest openings. [The field notes](Ager-Romanus/docs/FOURTH-CENTURY.md) give the evidence and its limits.

To rebuild the standalone edition, run `npm ci` and `npm run build` in `Ager-Romanus` with Node 22 or later. Open `dist/Ager Romanus.html` there.

![Sinope on its isthmus, between the harbour and the open sea](previews/sinope.jpg)

You are one person in a town, not the town. You are quaestor at Cosa, an officer at Tarraco, a man without any office at Ostia. Public money moves when somebody has voted for it. People want things from you, remember what you said, and die. Twenty-four real towns, a village and seven kinds of imagined ones, between 303 and 41 BCE, each with its own government.

## What it is after

* **A real place.** The country round each town is measured, out to the horizon. One view leads from a doorstep to the whole province.
* **People, not scores.** Whoever wants something comes to you with a face, a name and a reason, and answers when you have decided.
* **Seen before you press.** Under every answer stands what it asks of you. Rest on it, or press the mark beside it on a phone, and you see what it moves, whom it pleases and whom it angers. Names, figures and underlined words explain themselves in the same way.
* **Honest history.** One small mark tells whether a thing is attested, inferred or invented, and its source is one press away. What we do not know is not hidden.
* **No two towns alike.** Names, feasts, plays, disputes and the talk of the street belong to the place, the people and the year. Every campaign is drawn anew, and the day is written as a Roman wrote it, with ours beside it.
* **Your own feet.** Walk the streets, sit in the atrium, stand on the wall, plead for yourself. Those who go and look see what nobody reports.
* **Light.** The town stands before you in seconds, runs without a graphics card, and the offline file needs no network at all.

## What you do

| | |
|---|---|
| ![A petitioner in the atrium](previews/face-to-face.jpg) | ![A street in Puteoli on market day](previews/street.jpg) |
| **Hear people out,** look closer, answer, and see how it is taken. Make the rounds of the town, judge between two households, act on your own word and answer for it. | **Walk the town** by day and by night. Stalls, workshops, houses and rooms are there to be entered; whoever you know greets you. |
| ![Corinth between its two gulfs](previews/country.jpg) | ![A day and what waits in it](previews/desk.jpg) |
| **Mind the land.** Your fields, the harvest, the roads to the neighbours, ships and prices. Bread runs short in a town long before the granary is empty. | **Govern with others.** Bring a proposal, win votes, let contracts, write to Rome, or stand for office and shake hands in the forum. |
| ![Little soldiers on a table in the court](previews/board.jpg) | ![The garrison meets brigands on a farm by Puteoli](previews/battle.jpg) |
| **Take your ease.** Board games, knucklebones and flashing fingers against somebody who thinks, a chariot race, gladiators in the forum, an afternoon with Plautus or Ennius, a speech to the crowd. | **Stand your ground.** Raids, levies, sieges and civil wars come on their dates, and you have a part in them by what you are. |

![Evening at Corinth, among the walls of the city that Mummius burnt](previews/evening.jpg)

On a phone it is the same game, upright or on its side.

<p align="center"><img src="previews/phone-town.jpg" width="30%" alt="The town on a phone"> <img src="previews/phone-talk.jpg" width="30%" alt="A caller on a phone"> <img src="previews/phone-desk.jpg" width="30%" alt="The desk on a phone"></p>

## Play

**[In the browser](https://clavum-figendi.github.io/ager-romanus/),** or offline: open [`Ager-Romanus/Ager Romanus.html`](Ager-Romanus/Ager%20Romanus.html) in a current Chrome, Edge, Firefox or Safari, with the `Ager Romanus data` folder beside it. Keep `Ager Romanus sounds.js` in the same folder for the full soundscape.

1. New here? **The first days** is a short story at Cosa that shows, press by press, how one governs. Otherwise choose a town and press **Begin**. The first days are quiet, and nobody has business with you yet.
2. Open **The day** each morning. A day has four parts, and going somewhere uses them up.
3. Then let the days pass. Time stops when somebody needs you. What you have done is found again on the map, in the street and in the annals.

**On a phone,** press **Install** at the foot of the title page, or take *Add to Home screen* from the browser’s menu. The installed game fetches the rest of itself once, about 120 MB, and from then on it opens and plays without a network. In a tab, **Settings → Play without a network** does the same. The Back button closes what is open, one thing at a time.

| Key | |
|---|---|
| Space · 1–5 | Pause · speed |
| D · C · H · M · J | The day · the desk · people · trade · books |
| F | Walk the streets (W A S D, drag to look, Shift to hurry, Enter for a door) |
| R · X · / | The region · whatever needs you next · find anything |
| B · V · P | Works · map lenses · picture mode |
| ? | All keys. They can be changed |

**Languages:** English, French, Spanish, Italian, German, Latin and Modern Greek, in Settings. The translations are complete. They began as machine drafts and are still being read over.

**Saves** stay in your browser. **Settings → Download** gives you a file to keep.

## How it is made

Whatever is counted, searched, fought or shaped many times over runs in Rust, compiled to WebAssembly. JavaScript draws the pages, keeps the records and tells the stories; three.js talks to the graphics chip. There is no server, no account and no tracking.

* [Working on the game](Ager-Romanus/docs/DEVELOPING.md) · [The engines in Rust](Ager-Romanus/docs/RUST.md) · [How the town is drawn](Ager-Romanus/docs/RENDERING.md)
* [What is attested, inferred and invented](Ager-Romanus/PERIOD-AUDIT.md)
* [Content packs](Ager-Romanus/docs/CONTENT-PACKS.md) · [Lenses](Ager-Romanus/docs/EXTENSIONS.md) · [Several towns on one network](Ager-Romanus/docs/NETWORK.md)
* [What changed](Ager-Romanus/CHANGELOG.md)

```sh
cd Ager-Romanus
npm ci
npm start          # http://127.0.0.1:4173, from the sources
npm test
npm run build      # the single offline page
```

## Credits

The program, its text and its own art are under the [MIT licence](LICENSE); illustrations made for it are AI generated. Buildings, animals, music and sounds from [0 A.D.](https://play0ad.com/) by Wildfire Games are CC BY-SA 3.0. Roads come from Itiner-e, places from Pleiades, rivers from OpenStreetMap, relief from Copernicus, USGS and NOAA. Ancient authors are quoted in public-domain translations. The full list is in [CREDITS.md](CREDITS.md) and in the game.
