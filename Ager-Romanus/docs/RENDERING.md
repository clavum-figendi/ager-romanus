# How the town is drawn

The town, its country and the street are one scene, in parcels, seen through one perspective camera. Drawing never changes the simulation or its random draws. The countryside sheet (**Plan**), the regional map and rooms have scenes of their own.

## Details at walking distance

* The source page loads the landscape sheets from disk. Both distribution builds resolve the same WebP files through `lean-media.mjs`. The hosted build extracts the images and audio into its hashed asset cache.
* Near the camera, `grove.js` batches branches by species. In a street view the distant forest shader omits the same trees by world position. In a close map view, visible patches supply the branches. Seasonal colour comes from the local palette. Landscape changes never advance the simulation clock or the random sequence.
* The sky, water and ground share the hour of day. Relief shading on the small map interpolates the corners of each parcel from the terrain height grid.
* The Full setting can draw up to 9.6 million pixels. Saving a picture requests a fresh frame at the screen aspect ratio, capped by texture size, pixel count and a 4096 pixel long edge. Compact devices request at most 2160 pixels along the long edge. The next frame restores the normal playing buffer.
* The street, room and battle views share the materials for eyes, clothes and equipment. The patterns on shields and walls are interpretations. The sound mixer selects one local ambience at a time, with separate steps for grass, wood, dirt and stone.

## The land

* `landform.js` lays the measured relief of each real town (`content/geography/landforms.js`, made by `tools/build-landforms.mjs`) round the 96 × 96 parcels of the rules, and gives one height for every point out to the horizon. Bearings are true. Distances are drawn together: near the town a parcel stands for 26 to 110 metres, at `r` parcels for `1 + (r/330)²` times as much. Heights are 1.75 times natural.
* `country-land.js` cuts it into rings that grow coarser with distance, with water, rivers, roads, woods, farms and neighbouring towns. `land-names.js` names what is seen, and `hamlet-plan.js` settles which hamlet bears which name of the books. `country-life.js` puts ships and carts on it.
* **Nothing in the simulation may read `landform.js`.** Its shape may not depend on houses or roads, or the ground would move under them.

## A picture

1. `camera-rig.js` holds what is looked at: a point of the ground, a span (parcels from the top of the picture to the bottom), a bearing and a tilt. Move it only with `renderer.fly({x, z, span, yaw, pitch, sx, sy}, seconds)`; `sx`, `sy` push the picture aside for a card.
2. `scene-air.js` draws everything into the air of the hour, for the map and on foot alike: the shadow map, the town, then one last pass that reads depth and lays on shade, haze, mist, reflections, clouds, stars, lamps, rain and snow.
3. **The town that stands still is kept.** It is drawn once, in shares of a few milliseconds, into a picture somewhat larger than the view. A moving view is laid out from it dot for dot; only what moves is drawn anew. `UNTOUCHED` in its alpha tells the last pass which dots still hold.
4. `pace.js` measures each picture until the chip has finished it and chooses the level of detail. A level found too heavy is not tried again in the session.

`renderer.dirty = true` says that the town has changed. For figures, marks and labels call `renderer.touch()`, for light and season `touch(1)`. One wrong `dirty` in each picture undoes the whole gain.

## A town that changes

`scene-renderer.js` builds a changed town in turns of 8 ms beside the one that is shown and puts it in its place when it is ready. Bodies and animals are made in a worker (`stage/shape-worker.js`), trees and corn in Rust (`scene-flora.js`), pictures are decoded off the page (`texture-image.js`). Retired parts are disposed of after their successors have been drawn, or their shaders would go with them.

## The country beyond the map

`country-land.js` lays the land in rings that grow coarser outwards, with flat faces between their corners. On a hillside these lie up to half a parcel above or below the measured land, so whatever stands or lies on it asks `drawnGround` for its height and not `land.at`. `border-villages.js` says where the border peoples live, for this picture and for the plan of the farms; `country-villages.js` builds their houses, `country-life.js` puts them on the road when they come to market.

## People

`guise.js` says how a person looks, `stage/heads.js` what that means for hair, skin and dress. Street, rooms, scenes and portraits all ask there, so that a man at your door is the man on the street. `stage/sculpt.js`, `stage/tailor.js` and `stage/face-mesh.js` give the shapes, in Rust; `stage/street-shapes.js` keeps them for all who draw them. What is small, a hand or a knucklebone, gives `sculpt` a shorter `reach` for its shading; `carve` takes off forms that are no waves. `stage/fighters.js` moves two armed men by where hands, feet and blade have to be, not joint by joint. Figures on the street share instanced draws (`scene-figures.js`).

`world-matters.js` puts whoever waits for an answer where the matter is. `coram.js` and `stage/coram-scene.js` turn a matter into a scene: a set, a speaker, beats of text, answers with their price.

## Trees

`greenery.js` has the trees of the wide country and of the scenes. A wood far off is made of plain cards. On a tree that one stands beside each card shows a spray of leaves from one small sheet that is drawn at the start; its smaller pictures keep as much leaf as the first, so that a crown does not thin out with distance. The trees inside the town are models from 0 A.D. (`scene-flora.js`).

## Streets, walls and rooms

* `town-streets.js` finds straight streets in the staircases of parcels, `town-circuit.js` draws walls with gates and towers along them. Both read the map and change nothing. `stances` there is the one answer to where a work stands on its parcel and which way it looks: ask it whether you draw, walk or put somebody before a door.
* Open ground in the town has one plan too: gardens (`gardensOf` in `town-fabric.js`), the traders’ stalls (`exchangePlan` in `scene-exchange.js`) and the front of the forum, kept free for what the whole town comes to. `happenings.js` puts scenes on what is left.
* `walk-path.js` is where a walker can go: turned boxes for buildings, walls with open gates, bridges over water, and A* between them.
* `interior-plan.js` gives the plan behind a door in metres, `scene-interior.js` draws it at full scale: sun through the roof opening, the grey of the sky, fires and lamps. Plans are types from Vitruvius 6.3 and from houses at Fregellae, Cosa and Pompeii.

## The sky

The sun follows latitude and date. With **The Roman day** on, dawn, noon and dusk follow the parts of your day. The moon has the phase of the season and year (`moon.js`); about 180 stars are carried back to the year of the campaign by precession (`night-sky.js`). Faint stars, clouds and the moon’s markings are generated; the moon is drawn four times its true size, so that its phase can be read.

**A picture is always shown under the light of its hour.** On a slow chip half a minute may pass before the town is drawn anew, and a day may last five seconds. The kept town therefore remembers the light that it was drawn under (`lightFor` in `scene-air.js`, `underLight` in `scene-renderer.js`), and `relit` gives it the present one. What is painted and not lit has to be told its share of the light: paving, leaves and water by `hourTint`, and in the economy budget, where most is painted, the finished picture as a whole by `share`. A new painted material needs `underHour`, or it shines at night.

**These numbers are shared, and a town visited on foot has a renderer of its own** (`visit-street.js`). `hourTint`, `sunDirection` and the rock of the ground describe the town that was lit last. Whoever draws and is not that town takes them back first (`reclaim` in `scene-renderer.js`), or home keeps the sun of the place just left. The visitor’s renderer gets the hour, the brightness and the detail of home. `tests/visit-light.browser.mjs` goes to Copia at night and comes back.

An eye grows used to a weak light (`opening` in `roman-day.js`): dawn, rain and night are shown brighter than they are, and so is the country from high up, which is a map to be read at any hour. Never lighten one hour or one surface by itself. `tests/steady-light.test.js` holds the whole day for both budgets, and `tests/steady-light.browser.mjs` a town that is seldom drawn.

Snow has one rule for the ground of the map and for the land beyond it (`snowed` in `scene-art.js`, `snowLine` in `scene-model.js`): the height of the real mountain, the latitude and the day. Give them two, and the map lies as a green square in a white country.

## Rules for the page over the map

* An endless animation may change only `opacity` and `transform`, in `steps()` where it can. Never `box-shadow`, `filter`, `background` or a size (`tests/quiet-page.test.js`).
* No sheet as large as the window over the map: tints and weather belong to the last pass.
* What follows the map has a layer of its own and is placed with `translate`, on `renderer.onPicture`.
* Never read or copy a WebGL canvas in a loop: the browser waits for the chip.
* What the loop does at every turn must not search the page or ask for its measure. `innerWidth` and `getBoundingClientRect`, asked after something has moved, have the whole page laid out at once: the renderer knows its size. Whatever moves with the town moves with its pictures (`renderer.frames`, `onPicture`), 20 to 30 times a second, and no oftener: Firefox paints the page anew for each step.
* Give every render target its storage at once, and bound the exponents in the haze: an overflow blanks the far view on some chips.
* `smoothstep` with its edges the wrong way round is undefined, and a texture of 32-bit floats cannot be smoothed on most phones: it then reads as nought (`tests/shaders.test.js`).

## The chip can go and come back

A phone takes the graphics chip from a page that lies behind another. What came from the program three.js uploads again by itself, but whatever was painted on the chip is lost: surfaces, shade maps, kept pictures. Each of these has a `restore()`, which the renderer calls on `webglcontextrestored`. If you paint something once and keep it, give it one. After six seconds without a chip the page offers to load itself again (`tests/lost-chip.browser.mjs`).

The kept picture is drawn smoothed, and its depth is that of one sample of each dot, not of the middle. `centred` in `scene-air.js` shifts the picture by that fraction, so that the water, which is drawn anew over it, meets the shore where the land has it.

## What browsers lack

* Firefox builds the programs of a picture one after the other. On a phone it begins with the economy budget (`renderBudget`) and a lean level; whoever chooses “Full” under Detail gets everything. In any browser each program costs a phone a good part of a second, so what differs only in measure belongs in a uniform and not in a `define`: the forged surfaces share theirs (`wearSurface`).
* With `resistFingerprinting` it allows eight varyings and eight textures where WebGL 2 promises fifteen and sixteen, too few for the rich surfaces, and hands out stripes instead of what a page reads from its own canvas. Ask `candid()` before you show such a picture.
* On 32-bit phones its WebAssembly has no vectors. The engines are built a second time without them (`npm run build:rust -- --plain`), and the hosted page and its workers fetch those only there. Build both whenever an engine changes.

## Measuring

`node tools/bench-opening.mjs` times the way from the title page to the first picture in a browser, `tools/bench-street.mjs` the street, `tools/bench-town.mjs` the building of a town. `npm run measure` compares what a day, a save and the title page cost with the figures in `tests/fixtures/speed.json`. In a build from the sources the page has `window.__RENDERER__` and `window.__PLAY__`; releases do not.

Measured with a software renderer on two cores, Cosa 218, against 4.10:

| | 4.10 | now |
|---|---:|---:|
| Press **Begin** until the first picture of the town | 9.2 s | 1.7 s |
| Longest the page was blocked at the start, summed | 6.2 s | 1.2 s |
| Days gone by after 12 s at top speed | 31 | 98 |
| Page blocked in those 12 s | 3.6 s | 2.0 s |
