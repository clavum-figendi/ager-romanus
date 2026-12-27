# Measuring the town renderer

Run `node tools/bench-town.mjs` after `npm ci`. The benchmark opens Cosa and Tarraco at seed 240, with software batching and texture loading disabled. It times nine landscape builds per town (median including terrain heights), 500 scene signatures and 250 pointer rays after 20 warm-up rays. On Node 24.22.3 it uses main-thread CPU time. Older Node versions without threadCpuUsage report wall time instead.

The following measurements compare the same script on e2ee267 and the updated renderer. For the original checkout, copy the new benchmark into its tools directory.

| Measurement | Cosa before | Cosa after | Tarraco before | Tarraco after |
| --- | ---: | ---: | ---: | ---: |
| Terrain pick, ms | 2.179 | 0.084 | 1.836 | 0.050 |
| Scene signature, ms | 3.113 | 1.035 | 3.457 | 1.219 |
| Landscape build, ms | 324.4 | 271.7 | 257.4 | 207.1 |
| Terrain buffers, bytes | 4,400,304 | 2,089,626 | 4,041,600 | 1,986,228 |
| Landscape buffers, bytes | 13,719,164 | 10,773,104 | 17,460,024 | 14,440,872 |

Buffers count geometry attributes and indices, counting shared UV attributes once per mesh. They exclude textures, temporary allocations, picking bounds and browser overhead. These timings isolate CPU operations and do not predict frame rates.

The hash expands indexed faces into draw order and includes all terrain attributes. Both versions produced the same hashes.

- Cosa `0602713f1a87c9e4d58b9f95faf930ffe675b7a767a1641680ffb6448e96e65d`
- Tarraco `84bc91821e006eaba23563370db6c17d57b84d991a6962ab8de8ac1a07fbd381`

The terrain index assumes a quarter-parcel sampling grid at its finest and immutable positions after construction. If finer beach subdivisions are introduced, adjust the grid key in scene-architecture.js. Rebuild the spatial bounds if terrain ever becomes deformable in place.

## 4.8 Rust landscape and picking pass

The reference here is de53dcd. Run the following from the new checkout with separate dependencies installed in each project directory.

```sh
node tools/bench-landscape.mjs /path/to/de53dcd/Ager-Romanus
node tools/bench-overlay.mjs
node tools/bench-town.mjs
node /path/to/de53dcd/Ager-Romanus/tools/bench-town.mjs
```

Main-thread CPU milliseconds on Node 24.22.3, shared machine. These operations overlap, so do not sum the rows.

| Operation | Previous | Rust pass |
| --- | ---: | ---: |
| Cosa height grid | 7.80 | 3.04 |
| Cosa full natural ground | 53.10 | 8.88 |
| Cosa compact natural ground | 29.34 | 3.13 |
| Cosa road access classification | 91.10 | 0.38 |
| Tarraco road access classification | 85.77 | 0.28 |
| Cosa landscape build | 245.78 | 253.13 |
| Tarraco landscape build | 292.14 | 178.23 |
| Cosa terrain pick | 0.080 | 0.075 |
| Tarraco terrain pick | 0.056 | 0.042 |

The ground benchmark alternates execution order and takes 11 timed samples after three warm-ups. Heights across 19 profiles and all positions and colors for 137,628 full and 23,364 compact vertices matched exactly. The two terrain hashes and geometry buffer sizes above also stayed unchanged. Whole landscape time increased about 3% in Cosa in this run. Browser GPU time is outside this measurement.

The access benchmark checks every tile against the prior exhaustive Manhattan scan, including the cost of reading road flags from the host. It measures seven batches per implementation after two warm-ups. Both maps have 9,216 tiles, with 269 roads in Cosa and 265 in Tarraco. Two sweeps calculate the distances up to the last color threshold. Painting and uploading the overlay are excluded.

The picking hierarchy stores six floats per 32 triangles plus one parent per eight boxes. It streams positions through an 18 KiB scratch buffer. Only intersecting draw ranges go to Three for exact tests. Disposal releases the tree for reuse. The Wasm memory can retain its peak capacity after disposal.
