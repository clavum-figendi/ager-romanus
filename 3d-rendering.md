# Town rendering

The WebGL town uses an orthographic camera and parcel coordinates. The scene remains a projection of the simulation. Rendering never advances the simulation or its random number generator. The countryside and regional maps have separate renderers.

## Drawing a frame

1. The town renderer updates actor transforms, camera visibility and nearby vegetation. The animation clock respects pause and reduced motion.
2. `scene-lighting.js` draws opaque shadow casters into an orthographic depth map aligned with the seasonal sun. The light's coverage follows the view.
3. The color pass draws the landscape, people, water and overlays to a linear render target. Ultra uses multisampling when supported.
4. The composite shader uses camera depth to reconstruct the position in the sun's view. It filters the shadow map, estimates contact occlusion with opposing depth taps and applies the final color and tone mapping. The original terrain meshes remain the picking surface.

The draw call and triangle counters in `diagnostics()` describe the main color pass. The shadow pass and fullscreen composite also use GPU time. For end-to-end timings, use the synchronized readback in `tests/scene-performance.browser.mjs`.

## Streets and walls

`town-streets.js` recovers straight streets from the staircases of parcels the survey stores, and `town-circuit.js` traces the walls as long straight faces with gates and sparse towers. Both read the map and change nothing. Buildings beside an oblique street are drawn inside a frame (`Batches.framed`) that turns them square to it. Picking and placement still work on the square parcels, so a straightened street can lie up to three quarters of a parcel from the centre of a parcel it belongs to.

## Detail and ownership

- `scene-civic.js` builds the forum and wall towers through the same batching and scaling system as other buildings. Imported regional houses and workshops still use the project's licensed atlases and ambient occlusion maps.
- `scene-flora.js` groups deterministic trees, reeds, grasses and grain into eight-parcel patches. Large maps allocate nearby patches as the camera moves. Low detail and distant views of large maps use the painted tree atlas.
- `scene-figures.js` adds garment shaders and articulated animals. Detailed actors share colored instance buffers. The renderer switches detail at a vertical span of 22 parcels and retains selection across the switch.
- The lighting pass owns both render targets and the composite quad. The landscape owns generated patch buffers. The art resource set owns the shared flora material. Each releases its resources on disposal.

## Local checks

Run `node --test tests/scene-*.test.js` from the source directory. With `npm start` running on port 4173, run `node tests/scene-renderer.browser.mjs` and `node tests/scene-performance.browser.mjs` with Playwright Chromium installed. Run `npm run build` for the standalone HTML. The four released HTML copies in this repository use the same bytes.

## Scale, geography and historical interpretation

The simulation grid compresses different plots to a common size. In the town view, adults stand 0.166 parcels tall to fit the residential doorways. Livestock, carts and street furniture use these figures as a visual reference. Large public buildings still fit their allotted plots. The campaign map scale cannot be used to measure individual buildings.

The sun follows the atlas latitude and the date. With **The Roman day** on (the default), `roman-day.js` turns it through the whole day on the animation clock, from sunrise to sunset and through a shortened night lit by a moon set opposite the sun; `scene-lighting.js` grades the picture for the hour, adds cloud shadows and draws the lamp pass of `scene-lamps.js` after the composite. With it off, or under Calm motion, the sun holds the fixed afternoon hour of earlier releases and the picture is unchanged. The seasonal cycle starts in March, lasts 360 game days and uses a modern approximation of solar declination. The turning of the light is a presentation: it does not follow the calendar clock, which can run many days a second. A town without coordinates uses the latitude of Ostia. The ground shader samples the simulation height field, blends stone according to local slope and elevation, and carries street wear across the terrain. The geology and vegetation are interpretive. No new archaeological surveys or elevation datasets are included.

The civic renderer uses the existing scenario locations for the three Doric temples at Paestum and the temple of Apollo at Corinth. The column counts and fluting distinguish the monuments. The paint, roof finishes, proportions and completed state are artistic choices. Town walls follow the game's masonry classifications. The 174 BCE transition between earlier and later street and forum treatments uses the game's shared paving date. It is a visual convention across towns with different local chronologies.

## Resolution

The town, countryside and atlas sample above CSS resolution when the pixel budget allows. Software rendering has a 2.5 megapixel town budget. High and Ultra on hardware allow 6 and 9.6 megapixels respectively. Low is capped at 1.25 megapixels. Procedural textures and street masks gain detail independently of screen resolution. Imported artwork retains its original source resolution.

## Water and markets

Near the camera, water uses the color buffer's alpha channel to carry ripple displacement into the lighting pass. The reflected ray samples visible banks and buildings in screen space. Objects outside the frame cannot appear in these reflections. The front edges of the striped awnings hang below their cloth roofs. Small markets have individually modelled produce, pottery and timber racks. Large towns with many markets use fewer objects when rendering in software.

[Market close-up](previews/market.png) · [Town view](previews/town.png)

## Sound

[Listen to a one-minute selection](previews/town-audition.mp3). The last four excerpts are *Salt and Laurel*, *The Potter’s Garden*, *Night Ferries* and *Travertine Steps*, in that order. These are new compositions inspired by Mediterranean instruments. The catalogue keeps the former track identifiers so existing choices continue to work. The two herald clips include existing Latin speech. Historical arrangements and separately licensed recordings retain their credits in the game.

The normal build uses the checked-in bank. To recreate it from the Ager-Romanus source directory, run `python3 tools/render-town.py` with NumPy, SciPy and FFmpeg with libvorbis and MP3 support. The script writes the Ogg data to `src/town-recordings.js` and the audition to `dist/town-audition.mp3`. The offline bundler excludes superseded recordings from the original catalogue.
