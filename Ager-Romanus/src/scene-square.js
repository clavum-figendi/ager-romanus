// Small structures for public business, drawn within the forum parcel.
// Centre fronts +z. The apron beyond it is left clear for crowds and sales.
function writingTable(box, x, z, width = .33) {
  for (const d of [-1, 1]) {
    box('timber', x + d * width * .38, .092, z, .019, .102, .11);
    box('wood', x + d * width * .38, .047, z, .03, .015, .14);
  }
  box('timber', x, .077, z, width * .86, .018, .017);
  box('wood', x, .149, z, width, .017, .14);
  // Open diptych, wax just below the edges, stylus and two rolled sheets.
  for (const u of [-.027, .027]) {
    box('timber', x + u, .161, z, .053, .008, .08);
    box('dark', x + u, .166, z, .043, .003, .07);
  }
  box('bronze', x + .02, .17, z, .004, .004, .074, 0, -.24);
  for (const u of [-.114, -.085]) {
    box('linen', x + u, .169, z, .023, .024, .096);
    box('red', x + u, .169, z, .024, .025, .007);
  }
}

function benches(box, z, rows, width) {
  for (let row = 0; row < rows; row++) {
    const y = .091 + row * .024;
    for (const side of [-1, 1]) {
      const x = side * (width / 2 + .087);
      for (const d of [-1, 1]) box('timber', x + d * width * .38, (y + .04) / 2, z, .024, y - .04, .061);
      for (const d of [-1, 1]) box('wood', x, y, z + d * .015, width, .014, .028);
    }
    z += .103;
  }
}

function pegLines(box, long) {
  // A cross with four plumb lines, and cords marking out an allotment.
  // The offset arm is conjectural. Nothing is marked in modern units.
  box('timber', .245, .198, .174, .014, .317, .014);
  box('bronze', .274, .35, .174, .072, .014, .01);
  for (const d of [1, -1]) {
    box('wood', .307, .366, .174, d < 0 ? .176 : .01, .012, d < 0 ? .01 : .176);
    for (const a of [-1, 1]) {
      const u = .307 + (d < 0 ? a * .083 : 0), v = .174 + (d < 0 ? 0 : a * .083);
      box('linen', u, .27, v, .002, .196, .002);
      box('bronze', u, .163, v, .011, .02, .011);
    }
  }
  for (const i of [-1, 0, 1]) {
    box('timber', i * .396, .089, .398, .012, .105, .012);
    if (long) box('timber', -.396, .089, .085 + i * .156, .012, .105, .012);
  }
  box('linen', 0, .113, .398, .798, .003, .003);
  if (long) box('linen', -.396, .109, .162, .003, .003, .48);
}

function measuringBench(at, box, salt) {
  // A suspended equal-arm balance, a stone weight and two dry measures.
  writingTable(box, 0, -.196, .45);
  box('timber', .124, .242, -.196, .014, .18, .013);
  box('bronze', .124, .318, -.182, .207, .008, .009);
  for (const s of [-1, 1]) {
    const x = .124 + s * .095;
    for (const d of [-1, 1]) at('box', 'linen', x + d * .016, .269, -.182, .002, .102, .003, 0, 0, d * .33);
    at('solid', 'bronze', x, .22, -.182, .036, .007, .036);
  }
  at('solid', 'hewn', .219, .237, -.182, .018, .028, .018);
  for (const x of [-.32, -.2]) {
    at('solid', 'wood', x, .084, .143, .046, .084, .046);
    for (const y of [.054, .112]) at('solid', 'bronze', x, y, .143, .047, .008, .047);
    at('solid', salt ? 'linen' : 'ochre', x, .128, .143, .04, .01, .04);
  }
  // The pointed jars stand in a low slatted rack. Leave room between
  // their shoulders for a pair of side handles and a stopper at the lip.
  for (const x of [.245, .332, .419]) box('wood', x, .085, .116, .012, .023, .257);
  for (const z of [-.008, .24]) box('timber', .332, .061, z, .184, .05, .014);
  for (let i = 0; i < 5; i++) {
    const x = .29 + (i % 2) * .084, z = .035 + Math.floor(i / 2) * .081, h = 1.13 + i * .027;
    at('amphora', 'pot', x, .04, z, 1.1, h, 1.1);
    at('solid', i % 2 ? 'wood' : 'linen', x, .04 + h * .115, z, .012, .008, .012);
    for (const d of [-1, 1]) {
      box('pot', x + d * .024, .04 + h * .095, z, .005, h * .026, .006);
      box('pot', x + d * .018, .04 + h * .107, z, .015, .005, .006);
    }
  }
}

function shelter(at, box, place, plan) {
  const road = plan === 'roadside', steep = ['lugdunum','equestris','muranum'].includes(place);
  const stone = road || plan === 'balance', width = road ? .628 : .888, h = road ? .289 : .337;
  const pitch = steep ? .575 : .31, rise = Math.tan(pitch) * .208, roof = stone && !steep ? 'roof' : 'wood';
  const n = place === 'equestris' ? 3 : road ? 2 : 4;
  if (plan !== 'balance' || place === 'ostia') {
    box(stone ? 'stone' : 'rock', 0, .082, -.412, width, .108, .082);
    box(road ? 'stone' : 'ochre', 0, (h + .13) / 2, -.408, width - .01, h - .13, .05);
    if (plan === 'timber') for (let i = 1; i <= 4; i++) box('wood', 0, .126 + i * .036, -.378, width - .04, .01, .014);
  }
  for (let i = 0; i <= n; i++) {
    const x = (i / n - .5) * (width - .055);
    for (const z of [-.412, -.083]) {
      box(stone ? 'hewn' : 'rock', x, .065, z, .064, .058, .064);
      box('timber', x, (h + .09) / 2, z, .031, h - .09, .031);
      box('wood', x, h - .025, z, .07, .018, .041);
    }
    box('timber', x, h + .006, -.246, .024, .024, .413);
    box('wood', x, h + rise * .5 + .024, -.246, .022, rise, .022);
  }
  for (const s of [-1, 1]) {
    const z = -.246 + s * .104;
    box('wood', 0, h + .028, -.246 + s * .165, width, .029, .04);
    at('box', roof, 0, h + .04 + rise * .5, z, width + .06, .022, .214 / Math.cos(pitch), s * pitch);
    for (let k = -7; k <= 7; k++) {
      const x = k * (width + .02) / 14;
      at('box', roof === 'roof' ? 'roofDark' : 'timber', x, h + .055 + rise * .5, z, .008, .012, .213 / Math.cos(pitch), s * pitch);
    }
  }
  at('solid', roof === 'roof' ? 'roofDark' : 'trunk', 0, h + rise + .048, -.246, .017, width + .07, .017, 0, 0, Math.PI / 2);
  if (plan === 'balance') return measuringBench(at, box, place === 'ostia');
  writingTable(box, 0, -.151);
  benches(box, .108, road ? 1 : 2, road ? .19 : .26);
  if (road) {
    // Tethering rail, worn footstone and watering trough at the stopping place.
    for (const x of [-.42, -.26]) box('timber', x, .108, .33, .024, .142, .024);
    box('wood', -.34, .172, .33, .21, .02, .021);
    box('stone', .301, .074, .333, .27, .072, .119);
    box('water', .301, .111, .333, .236, .005, .084);
    at('amphora', 'pot', .39, .04, -.03, 1, 1.1, 1);
  }
}

export function localCourt(at, box, place, plan) {
  if (['balance','roadside','timber'].includes(plan)) return shelter(at, box, place, plan);
  if (['pegs','survey'].includes(plan)) {
    const dy = place === 'narbo' ? 'red' : place === 'carthage' ? 'purple' : 'ochre';
    for (const x of [-.338, .338]) for (const z of [-.406, -.048]) {
      box('timber', x, .21, z, .019, .354, .019);
      box('bronze', x, .39, z, .023, .014, .023);
    }
    for (const z of [-.406, -.048]) box('wood', 0, z === -.406 ? .373 : .332, z, .714, .016, .018);
    for (let i = -5; i <= 5; i++) at('awning', i % 4 === 0 ? dy : 'linen', i * .067, .348, -.226, .068, .31, .419);
    writingTable(box, 0, -.22, .464);
    pegLines(box, plan === 'pegs');
    // An old foundation line on the ruined site, a stack of split stakes elsewhere.
    if (place === 'carthage') {
      for (let i = 0; i < 5; i++) box('hewn', -.39 + (i % 2) * .014, .078, -.025 + i * .099, .107, .087 + (i % 3) * .036, .094);
    } else for (let i = 0; i < 7; i++) box('wood', -.208, .056 + .018 * (i >> 1), .192 + i % 2 * .026, .27, .017, .022);
    return;
  }
  // A free-standing timber tribunal leaves the actual curia and comitium
  // on their own parcels at Fregellae. The benches are removable.
  box('stone', 0, .074, -.258, .682, .084, .304);
  for (let i = -6; i <= 6; i++) box('wood', i * .052, .126, -.258, .05, .023, .315);
  for (let i = 0; i < 3; i++) box('hewn', 0, .049 + .017 * i, .021 - .047 * i, .242, .028 + .032 * i, .048);
  for (const x of [-.31, .31]) {
    box('timber', x, .201, -.251, .018, .128, .018);
    box('wood', x, .267, -.251, .022, .015, .28);
  }
  const raised = (m, x, y, z, ...size) => box(m, x, y + .097, z, ...size);
  writingTable(raised, 0, -.202);
  benches(box, .146, plan === 'tribunal' ? 2 : 3, .262);
}
