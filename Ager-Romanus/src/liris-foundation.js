// Fregellae, 328 BCE. The colony occupies the high left bank of the Liris
// upstream of the Sacco. Both map sizes leave the crossing open. See
// docs/LIRIS.md for the chronology of the excavated town.

// Initial inventory for the small atlas. The campaign's foundation rules
// clear the market, shrine and smithy before the full survey is drawn.
export const lirisMap = { town: [35, 24], ops: [
  ['river', 'y', 16, .12, 2, 7, 2], ['river', 'x', 46, 0, 1.7, 5, 2, 0, 22],
  ['blob', 'hill', 24, 23, 2, 12, .4], ['blob', 'hill', 31, 36, 7, 3, .5],
  ['blob', 'hill', 57, 5, 13, 9, .6], ['blob', 'hill', 4, 59, 10, 8, .6],
  ['blob', 'forest', 8, 11, 7, 12, .7], ['blob', 'forest', 49, 12, 8, 6, .8],
  ['blob', 'forest', 33, 55, 10, 6, .6],
  ['rect', 'field', 46, 21, 61, 38, .8], ['rect', 'field', 40, 39, 55, 48, .9],
  ['rect', 'field', 27, 5, 38, 11, .9],
  ['grid', [[25, 24], [35, 14], [45, 24], [35, 34]], [4, 4, 4, 4]],
  ['core', [-2, -2], [-5, -3], [-5, -1], [-2, 1], [1, -1]],
  ['lane', 0, 14, 19, 24], ['lane', 20, 24, 25, 24], ['lane', 35, 14, 31, 0],
  ['lane', 45, 24, 63, 27], ['lane', 35, 34, 44, 46], ['lane', 44, 46, 59, 63],
  ['farms', 49, 22, 4, 8], ['estates', 26, 4, 61, 49],
] };

export function lirisFoundation(s, works) {
  const liris = [[25, 0], [23, 12], [29, 23], [30, 35], [28, 48], [33, 57], [46, 68], [60, 79], [68, 95]];
  const sacco = [[0, 53], [13, 56], [20, 62], [30, 61], [41, 64]];
  s.river(liris, 2.8).river(sacco, 2.1)
    // The brow of the terrace wraps round the western and southern margins.
    .band('hill', [[41, 17], [38, 28], [37, 43], [43, 51], [57, 52]], 4, .35, [0])
    .band('hill', [[69, 0], [83, 10], [95, 31]], 15, .45, [0])
    .blob('hill', 6, 83, 12, 14, .5, [0]);

  // Project the excavated N–S spine back as a simple track. The eastern
  // house plots have access lanes. Stop them short of a full perimeter
  // and leave most of the western side open for the player to set out.
  const t = s.town({ x: 42, y: 26, cols: 4, rows: 5, bw: 4, bh: 3, forum: [1, 2], lanes: [
    [[52, 26], [52, 46]], [[42, 38], [62, 38]], [[44, 34], [62, 34]],
    [[47, 42], [47, 30], [61, 30]], [[47, 42], [60, 42]],
    [[52, 26], [57, 26], [57, 42]],
  ] });
  // An oblique path skirts the NE corner where the later plan changes azimuth.
  s.road(t.gate('n'), [52, 18], [44, 11], [42, 0])
    .road([57, 26], [62, 31], [62, 34]).road([60, 29], [68, 23], [76, 18])
    .road(t.gate('e'), [73, 38], [86, 44], [95, 44])
    .road(t.gate('s'), [52, 51], [59, 58], [68, 73], [84, 85], [95, 93]);

  // Opposite approaches end at the water. Leave a dry parcel beside the
  // track for a landing if one is built.
  s.road(t.gate('w'), [39, 38], [36, 40], [33, 38], [25, 38], [17, 29], [10, 19], [0, 16]);
  const bank = s.nearest(32, 37, (x, y) => x >= 30 && s.beside(x, y, 'water') && s.byRoad(x, y));

  // Breaks of pasture and scrub in the low ground. Keep the allotments
  // together on this bank, above the wet ground at the river junction.
  s.woods((x, y) => x < 20 || x - y > 44 || y > 76, .58)
    .band('forest', sacco, 6, .5, [0]).band('forest', liris, 5, .4, [0])
    .fields((x, y) => x > 35 + Math.max(0, y - 50) && y < 79, { fallow: .18, waste: .26 })
    .woods(() => true, .09)
    .cover('grass', (x, y) => x === bank[0] && y === bank[1], ['forest']);
  s.allot((x, y) => y < 68).settle(works, {
    // The eastern plots echo the early domestic remains east of the forum.
    housing: [[53, 35], [55, 37], [56, 33], [58, 36], [54, 39], [56, 41]],
    granary: [[46, 37]], well: [[51, 33]], landing: [bank],
  }, { share: 1 });
}
