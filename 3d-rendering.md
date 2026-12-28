# Town rendering

The town, its country and the street are one scene, in parcels, seen through one perspective camera. The scene remains a projection of the simulation. Rendering never advances the simulation or its random number generator. The countryside sheet ("Plan") and the regional maps have separate renderers.

## The land

`landform.js` lays the measured relief of each real town (`content/geography/landforms.js`, made by `tools/build-landforms.mjs`) round the 96 by 96 parcels of the rules, and gives one height for every point out to the horizon. `country-land.js` cuts it into rings that grow coarser with distance and adds water, rivers, roads, woods, farms and neighbouring towns. Near the town a parcel stands for 26 to 110 metres of country; at `r` parcels for `1 + (r/330)²` times as much. Bearings are true, distances are drawn together, heights are 1.75 times natural.

## Model studies

See [the opening town in play](previews/town-168.jpg) for the campaign view. These staged renders show the game models under test lighting. The [portrait study](previews/studio-study.jpg) shows three adult faces and the folds of the wool garments. The [guard detail](previews/muster-study.jpg) shows the fittings and both sides of the shields. The [temple view](previews/temple-study.jpg) puts the guards beside the podium for scale.

## Drawing a frame

1. `camera-rig.js` holds what is looked at: a point of the ground, a span (parcels from the top of the picture to the bottom), a bearing and a tilt, with an optional shift of the lens for cards at the side. The renderer updates actor transforms, visibility and nearby vegetation. The animation clock respects pause and reduced motion.
2. `scene-air.js` draws opaque shadow casters into an orthographic depth map aligned with the sun of the hour. The light's coverage follows the view.
3. The color pass draws the landscape, people, water and overlays to a linear render target. Ultra uses multisampling when supported. The town that stands still is on a layer of its own (`STILL`), drawn once and kept until it changes or the view moves.
4. The composite reconstructs each pixel's position from depth with the inverse view-projection, filters the shadow map, takes contact shade from depth taps measured in parcels, lays mist in low ground and haze over distance, and mirrors the shore in water. Pixels at the far plane are sky: zenith to horizon (`skyColours`), the sun, clouds, the Milky Way in full dark. Stars, moon and lamps follow. A point of the ground under the pointer is found on the heights themselves (`landHit`), not on a mesh.

The draw call and triangle counters in `diagnostics()` describe the main color pass. The shadow pass and fullscreen composite also use GPU time. For end-to-end timings, use the synchronized readback in `tests/scene-performance.browser.mjs`.

## The street view

`scene-walk.js` puts the same camera at the height of a person's eyes (0.154 parcels; the wheel raises it to 3.2). It is entered with `Renderer.enterWalk(at)` and left with `leaveWalk()`; `renderer.eye` is whichever camera the picture is drawn through, and picking and screen projection use it. The picture is drawn by `scene-air.js` as on the map, with the shadows over 26 parcels centred a little ahead of the walker and closer ground grain.

The walker's collision and routes are `walk-path.js`, which is pure: turned boxes for buildings as the renderer stands them (`frontage`), the wall pieces of `town-circuit.js` with gates left open, water passable only on a street or bridge, and A* over four nodes to the parcel side with the result pulled straight. On large maps `streamFlora` plants only crops and grasses round the walker and leaves the painted groves standing to the horizon. Figures are culled by `walk.survey`, an orthographic camera looking straight down on the walker, since all round him has to be ready when he turns.

The sky is astronomy, the look is not. `moon.js` gives the phase for the season and year of the campaign and `roman-day.js` places the moon by its elongation; `night-sky.js` carries a catalogue of about 180 stars back to the campaign's year by precession and turns it to the hour. The fainter stars, the Milky Way's texture, the cloud shapes and the moon's markings are generated. The moon is drawn about four times its true size, so that its phase can be read. The civil calendar of the Republic often stood weeks or months from the seasons; the moon is reckoned from the sun's year, like the fields, so the phase is right for the season and not for the pontiffs' date.

[The Tiber from the walls of Ostia](previews/street-ostia.jpg) · [Carthage at the twelfth hour](previews/street-carthage.jpg) · [A temple by starlight](previews/street-night.jpg)

## Within doors

`interior-plan.js` gives the plan behind a door (rooms, openings and furniture in metres) and `scene-interior.js` draws it as a scene of its own, entered from the street view with **Enter**. It is not the town's scene seen from inside: the town's houses are closed models at a tenth of true scale to their parcels, so an interior is built at full scale beside it and the walker is moved between the two. While indoors the interior object stands in for the street walker (`renderer.walk`), so input, the strip and the sound's view context need no second path.

1. Two directional lights cast shadows through three's shadow maps, which are enabled for this draw only: the sun of the hour, turned from the town's frame into the house's by the bearing the walker entered on, and the sky, straight down. Roof planes and walls are single surfaces that cast from both sides, so the sun reaches the floor only through the roof opening, the doors and whatever is unroofed.
2. Light that would arrive by bouncing is stood in for by point lights: one inside each opening to the street or to an unroofed room, one in each unroofed room, with the colour of the day. Fires and lamps are warm points; lamps come up as the light fails.
3. Under a compluvium the sun's beam is drawn as the four lit faces of the prism from the opening to the floor, with dust drifting down it. Rain is line segments falling inside the opening and over unroofed rooms.
4. The frame is drawn to a multisampled target and copied to the canvas through the renderer's tone curve, with an exposure that eases towards the room's (higher indoors and at night, lower in the garden).

Wall and floor textures are painted on canvases at entry, from a seed taken from the parcel, and released on leaving. Plaster follows the year (`eraOf`): limewash, First Style, Second Style. The plans are types drawn from Vitruvius 6.3 and from Republican houses at Fregellae, Cosa and Pompeii; none is a survey of a particular building. The furniture's forms are simplified, and the household behind each door is assigned, not simulated.

The people of a room (`interior-figures.js`) are built the same way as its furniture, from turned profiles and cylinders, one small group per person with joints at the shoulders, elbows, hips and neck. They are posed every frame from a table of resting positions per activity plus a few sine terms, and the head eases towards the walker when he is near and in front. A person who is no longer in the plan's list walks the plan's way out and is removed at the door. Indoors runs on its own clock, so this goes on while the calendar is paused.

The close figures and the adult street figures share a six-person portrait sheet. `portrait-mesh.js` builds a head by sections, adding the sockets, brow, cheek and nose in the front hemisphere. The indoor head uses 80 segments by 64 rings and the instanced street head uses 24 by 18. The denser mesh can shift its eyelid texture coordinates. Children keep their smaller stylised models. The lowest graphics setting and distant views use the original simplified street figures.

The surface sheet holds wool, leather, bronze, plaster, oak and masonry. The last three add texture to the town buildings. Shields have a separate painted sheet fitted to the convex outer face. These sheets were generated for the game. The six portraits are fictional people. Specific motifs on the shields are conjectural.

In a storehouse, the beam, pans and their cords share the collision point of the balance. The grain measure rests on a separate stand beside it. Its nominal interior is a cylinder of radius 12 cm and depth 19.2 cm (8.69 litres). The test in the casebook models grain by volume, with a possible reduction for a hidden floor. The exercise only reads the labels of objects picked by the walker. `src/grain-case.js` owns the arithmetic and `src/inquest.js` owns the casebook, its drawings and the current score. None of these become part of the world or its random stream.

[Inside the granary](previews/horreum.jpg) · [The short measure](previews/short-measure.jpg) · [A petitioner in the atrium](previews/interior-audience.jpg) · [A townsman's house at the first hour](previews/interior-first-hour.jpg) · [The atrium of the player's house](previews/interior-atrium.jpg) · [A hut by firelight](previews/interior-hut.jpg) · [The atrium at the third watch](previews/interior-night.jpg)

## Streets and walls

`town-streets.js` recovers straight streets from the staircases of parcels the survey stores, and `town-circuit.js` traces the walls as long straight faces with gates and sparse towers. Both read the map and change nothing. Buildings beside an oblique street are drawn inside a frame (`Batches.framed`) that turns them square to it. Picking and placement still work on the square parcels, so a straightened street can lie up to three quarters of a parcel from the centre of a parcel it belongs to.

## Detail and ownership

- `scene-civic.js` builds the forum and wall towers through the same batching and scaling system as other buildings. Imported regional houses and workshops still use the project's licensed atlases and ambient occlusion maps.
- `scene-flora.js` groups deterministic trees, reeds, grasses and grain into eight-parcel patches. Large maps allocate nearby patches as the camera moves. Low detail and distant views of large maps use the painted tree atlas.
- `scene-figures.js` adds garment shaders and articulated animals. Detailed actors share colored instance buffers. The renderer switches detail at a vertical span of 22 parcels and retains selection across the switch.
- The lighting pass owns both render targets and the composite quad. The landscape owns generated patch buffers. The art resource set owns the shared flora material. Each releases its resources on disposal.

## Local checks

Run `node --test tests/scene-*.test.js tests/moon.test.js tests/night-sky.test.js tests/walk-path.test.js tests/interior-plan.test.js` from the source directory. With `npm start` running on port 4173, run `node tests/scene-renderer.browser.mjs`, `node tests/scene-performance.browser.mjs`, `node tests/walk.browser.mjs` and `node tests/interior.browser.mjs` with Playwright Chromium installed. Run `npm run build` for the standalone HTML. The four released HTML copies in this repository use the same bytes.

## Scale, geography and historical interpretation

The simulation grid compresses different plots to a common size. In the town view, adults stand 0.166 parcels tall to fit the residential doorways. Livestock, carts and street furniture use these figures as a visual reference. Large public buildings still fit their allotted plots. The campaign map scale cannot be used to measure individual buildings.

The sun follows the atlas latitude and the date. With **The Roman day** on (the default), `roman-day.js` turns it through the whole day on the animation clock, from sunrise to sunset and through a shortened night lit by the moon of the date (`moon.js`: its true phase, standing where its elongation from the sun puts it, and no moonlight once it has set or at the dark of the moon); `scene-air.js` grades the picture for the hour, adds cloud shadows and draws the lamp pass of `scene-lamps.js` after the composite. With it off, or under Calm motion, the sun holds the fixed afternoon hour of earlier releases and the picture is unchanged. The seasonal cycle starts in March, lasts 360 game days and uses a modern approximation of solar declination. The turning of the light is a presentation: it does not follow the calendar clock, which can run many days a second. A town without coordinates uses the latitude of Ostia. The ground shader samples the simulation height field, blends stone according to local slope and elevation, and carries street wear across the terrain. The geology and vegetation are interpretive. No new archaeological surveys or elevation datasets are included.

The civic renderer uses the existing scenario locations for the three Doric temples at Paestum and the temple of Apollo at Corinth. The column counts and fluting distinguish the monuments. The paint, roof finishes, proportions and completed state are artistic choices. Town walls follow the game's masonry classifications. The 174 BCE transition between earlier and later street and forum treatments uses the game's shared paving date. It is a visual convention across towns with different local chronologies.

## Resolution

The town, countryside and atlas sample above CSS resolution when the pixel budget allows. Software rendering has a 2.5 megapixel town budget. High and Ultra on hardware allow 6 and 9.6 megapixels respectively. Low is capped at 1.25 megapixels. Procedural textures and street masks gain detail independently of screen resolution. Imported artwork retains its original source resolution.

## Water and markets

Near the camera, water uses the color buffer's alpha channel to carry ripple displacement into the lighting pass. The reflected ray samples visible banks and buildings in screen space. Objects outside the frame cannot appear in these reflections. The front edges of the striped awnings hang below their cloth roofs. Small markets have individually modelled produce, pottery and timber racks. Large towns with many markets use fewer objects when rendering in software.

[Market close-up](previews/market.png) · [Town view](previews/town.png)

## Sound

[Listen to a one-minute selection](previews/town-audition.mp3). The last four excerpts are *Salt and Laurel*, *The Potter’s Garden*, *Night Ferries* and *Travertine Steps*, in that order. These are new compositions inspired by Mediterranean instruments. The catalogue keeps the former track identifiers so existing choices continue to work. The two herald clips include existing Latin speech. Historical arrangements and separately licensed recordings retain their credits in the game.

The normal build uses the checked-in bank. To recreate it from the Ager-Romanus source directory, run `python3 tools/render-town.py` with NumPy, SciPy and FFmpeg with libvorbis and MP3 support. The script writes the Ogg data to `src/town-recordings.js` and the audition to `dist/town-audition.mp3`. The offline bundler excludes superseded recordings from the original catalogue.
