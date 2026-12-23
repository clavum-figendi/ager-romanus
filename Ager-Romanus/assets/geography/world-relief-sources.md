# Relief and ground of the world map

`content/geography/world-relief.js` covers 14° W to 43° E and 24° to 51° N. It holds three small layers, made once from open data and drawn by `src/map-painter.js`. The country and region maps keep their own finer heights (see [terrain-data-sources.md](terrain-data-sources.md)).

| Layer | Source | Terms | What was done |
|---|---|---|---|
| Heights, 684 × 324 points, one every twelfth of a degree | `Altitude.h5` in [pvlib python](https://github.com/pvlib/pvlib-python) 0.16.2, made by its authors from the [Mapzen terrain tiles](https://registry.opendata.aws/terrain-tiles/) | pvlib: BSD 3-clause. Mapzen tiles: open, provider notices apply (see terrain-attribution.md) | Cropped, sea set to nought, smoothed over .8 of a point, stored as square roots of metres over 4,800 in 256 steps |
| Fine relief, thirty points to a degree | [Natural Earth](https://www.naturalearthdata.com/) shaded relief, from `basemap-data` 2.0.0 | Public domain | Cropped; the broad tones taken out, leaving light and shade about mid grey |
| Colour of the land | [NASA Blue Marble Next Generation](https://visibleearth.nasa.gov/collection/1484/blue-marble), from `basemap-data` 2.0.0 | Public domain | Cropped, halved, and carried a little way out over the sea so that no modern shoreline shows |

The source heights come in steps of 28 m, so they serve the lie of the land and not the height of a hill.

The colours are of the present day. Woods, marshes and shores that differed in the Republic are laid over them by the game from its own records; between those, the ground is the modern ground.
