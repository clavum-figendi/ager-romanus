// Anxur before the Appia. See docs/TARRACINA.md for the separation between
// the recorded colony, measured relief and conjectural paths and house lots.
// The little plan provides the same inventory as the surveyed campaign.
export const anxurMap = { town: [31, 27], ops: [
  ['sea', 's', 42, 2, 11, -.12], ['blob', 'water', 63, 36, 11, 15, .3],
  ['blob', 'water', 5, 18, 6, 3, .6], ['blob', 'water', 12, 13, 5, 2, .5],
  ['blob', 'hill', 46, 15, 12, 21, .5], ['blob', 'hill', 34, 6, 13, 14, .6],
  ['blob', 'forest', 25, 5, 8, 9, .8], ['blob', 'forest', 8, 11, 9, 11, .6],
  ['rect', 'field', 5, 23, 18, 37, .9], ['rect', 'field', 13, 16, 22, 26, .8],
  ['hilltown', 6, 3, [[24, 26], [39, 25], [32, 33]], [3, 2, 3, 3], 1.2],
  ['put', 31, 28, 'forum'], ['put', 29, 25, 'temple', 'sacred', 'hill'],
  ['put', 33, 28, 'granary'], ['put', 30, 28, 'market'], ['put', 31, 26, 'well'],
  ...[[28, 25], [30, 25], [31, 25], [33, 25], [34, 25], [28, 26], [29, 26], [30, 26],
    [33, 26], [34, 26], [28, 28], [29, 28]].map(([x, y]) => ['put', x, y, 'housing', 'private']),
  ['lane', 0, 30, 24, 26], ['lane', 39, 25, 49, 13], ['lane', 49, 13, 63, 17],
  ['lane', 32, 33, 32, 40], ['lane', 28, 40, 32, 40],
  ['lane', 28, 40, 28, 42], ['put', 32, 41, 'landing'], ['put', 28, 43, 'fishery'],
  ['farms', 7, 24, 5, 8], ['estates', 0, 0, 24, 39],
] };

// The Monte Sant'Angelo ridge comes right down to the sea.
// A track to Fundi winds over its shoulder, never round the foot of the rock.
export function tarracina(s, works) {
  const shore = x => x < 60 ? 64 - .1 * x : x < 73 ? 58 - .55 * (x - 60) : x < 80 ? 51 - 3.5 * (x - 73) : 26.5 - .25 * (x - 80);
  s.water((x, y) => y >= (x >= 43 && x <= 53 ? 60 : shore(x) + s.n(x, y, 9, 1.3)))
    .blob('water', 7, 28, 9, 4, .4).blob('water', 14, 22, 4, 3, .45)
    .band('hill', [[54, 0], [59, 17], [66, 39], [67, 44]], 11, .2, [0])
    .band('hill', [[60, 2], [82, 0], [95, 7]], 10, .45, [0])
    .blob('hill', 50, 35, 11, 12, .2, [0]).blob('hill', 72, 39, 8, 10, .15, [0]);
  // Lanes step from bench to bench. Keep them off the small open court
  // at (47,39), and leave a single path down to the boats.
  s.town({ x: 41, y: 33, cols: 3, rows: 3, shape: (x, y) => x + y >= 78 && x + y <= 95 && x - y <= 17 && y - x <= 1,
    lanes: [
      [[41, 39], [44, 39], [45, 37], [50, 37], [53, 36]],
      [[44, 39], [44, 42], [49, 42], [51, 40], [51, 37]],
      [[45, 37], [46, 35], [50, 35], [50, 37]],
      [[47, 42], [47, 45]],
    ],
  });
  s.hold([46, 41], [48, 41]).road([47, 40], [47, 42]);
  s.road([41, 39], [31, 43], [14, 41], [0, 45])
    .road([31, 43], [32, 30], [27, 16], [29, 0])
    .road([53, 36], [55, 29], [63, 22], [70, 18], [82, 16], [95, 19])
    .road([47, 45], [43, 49], [45, 54], [45, 58], [51, 58]);
  // Short farm tracks run off the two dry approaches. Keep them out of
  // the western pools and away from the foot of the cliff.
  s.road([28, 20], [32, 20], [37, 19])
    .road([29, 43], [27, 46], [27, 50], [30, 51], [34, 51])
    .road([27, 50], [26, 52]).road([12, 42], [11, 49], [6, 54]);
  // Leave the marsh edge unploughed. The small grants recorded by Livy
  // do not supply a geometry for a centuriation grid.
  s.woods((x, y) => y < 15 || x > 51 || x < 20 && y < 36, .57)
    .fields((x, y) => x < 39 && y > 9 && y < 55 && (x > 20 || y > 35), { fallow: .16, waste: .24 })
    .woods((x, y) => y < 54, .11);
  const farms = [[26, 16], [31, 24], [31, 34], [8, 44], [17, 40], [25, 43],
    [27, 19], [38, 19], [31, 31], [35, 40], [25, 41], [10, 43], [35, 51], [25, 52], [5, 54]];
  s.allot((x, y) => !farms.some(([a, b]) => a === x && b === y)).settle(works, {
    farm: farms,
    temple: [[47, 34, 'hill']], well: [[43, 41]], market: [[45, 40]], granary: [[50, 39]],
    landing: [[45, 59]], fishery: [[51, 59]],
    housing: [[44, 37], [44, 36], [47, 36], [49, 36], [50, 38], [50, 40], [45, 41], [49, 41], [48, 43], [43, 40]],
  });
}
