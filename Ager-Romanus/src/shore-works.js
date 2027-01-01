// The waterfront is built in one local frame. +Z leads to the water.
// All dimensions are in parcels, like the streets and the landing deck.
export function waterfront(type, x, y, z, cargo, {b, box, post, beam, roof, economy}) {
  const plank = (u, h, v, w, d, l, m = 'wood') => box(m, x + u, y + h, z + v, w, d, l);
  const spar = (from, to, r, m = 'timber') => {
    const here = ([u, h, v]) => [x + u, y + h, z + v];
    beam(m, here(from), here(to), r);
  };
  const jar = (i, u, h, v) => {
    const k = .103 + .007 * (i % 3);
    b.add('trade-' + cargo[i % cargo.length], 'pot', x + u, y + h, z + v, k, k, k, 0, i * .62);
    b.add('solid', 'leather', x + u, y + h + k, z + v, .009, .004, .009);
  };

  if (type === 'fishery') {
    // Six lined basins. The surface of the brine sits inside the curb.
    for (let i = -1; i <= 1; i++) for (const v of [-.18, .12]) {
      const u = i * .28;
      plank(u, .062, v, .24, .12, .24, 'plaster');
      for (const e of [-1, 1]) {
        plank(u + e * .108, .14, v, .024, .038, .24, 'hewn');
        plank(u, .14, v + e * .108, .192, .038, .024, 'hewn');
      }
      plank(u, .126, v, .193, .008, .193, 'water');
      if (!economy) for (let j = 0; j < 3; j++)
        b.add('catch', 'iron', x + u + (j - 1) * .05, y + .131, z + v, .09, .07, .09, 0, j + i);
    }
    for (const u of [-.38, .38]) post(x + u, y, z + .4, .42, .018);
    spar([-.38, .4, .4], [.38, .4, .4], .012);
    for (let i = 0; i < 7; i++) {
      const u = (i - 3) * .1, length = .089 + .011 * (i % 3);
      spar([u, .402, .4], [u, .355, .4], .002, 'linen');
      b.add('catch', 'iron', x + u, y + .355 - length * .32, z + .4, length, length, length, Math.PI / 2, 0, .15 * Math.sin(i));
    }
    for (let i = 0; i < 5; i++) jar(i, -.34 + .082 * i, .026, -.392);
    for (let i = 0; i < 3; i++) b.add('sack', 'linen', x + .15 + .105 * i, y + .026, z - .393, .046, .091, .048);
    return;
  }

  if (type === 'shipyard') {
    for (let i = 0; i < 5; i++) plank(0, .04, -.32 + i * .16, .63, .03, .052);
    // Pairs of strakes rise away from the keel. Ribs are still visible
    // through the open middle of the hull on its stocks.
    const widths = [.021, .114, .161, .17, .166, .142, .096, .012];
    plank(0, .071, 0, .048, .037, .77, 'timber');
    for (const s of [-1, 1]) {
      for (let i = 0; i < widths.length; i++) {
        const u = widths[i] * s, v = (i - 3.5) * .11, rise = .083 * (1 - Math.abs(u) / .17);
        spar([0, .071, v], [u, .22 + rise, v], .012);
        if (i === 0) continue;
        const last = widths[i - 1] * s, up = .083 * (1 - Math.abs(last) / .17);
        for (let j = 1; j <= 5; j++) {
          const k = j / 5;
          spar([last * k, .071 + (.149 + up) * k, v - .11], [u * k, .071 + (.149 + rise) * k, v], .021, 'wood');
        }
      }
      for (const v of [-.35, .05, .42]) {
        // Masonry piers and a tiled roof over the timber hull (Vitr. 5.12.7).
        plank(s * .41, .316, v, .068, .57, .068, 'stone');
        for (const h of [.036, .58]) plank(s * .41, h, v, .088, .042, .088, 'hewn');
        if (s < 0) plank(0, .6, v, .86, .032, .035, 'timber');
      }
      plank(s * .41, .59, .03, .037, .044, .85, 'timber');
      for (const v of [-.18, .18]) spar([s * .293, .025, v], [s * .129, .182, v], .012);
    }
    roof(x, z + .03, y + .61, .9, .85, .22, 'roofDark');
    for (let i = 0; i < 3; i++) spar([-.286, .056 + i * .061, -.452], [.286, .056 + i * .061, -.452], .031, 'trunk');
    return;
  }

  const stone = type === 'harbor', deck = .12;
  if (stone) {
    plank(0, .003, 0, .918, .18, .90, 'stone');
    // Leave the adjoining water parcel clear for the real moored vessel.
    for (let i = 0; i < 6; i++) {
      const u = -.375 + i * .15;
      plank(u, -.015, .468, .149, .232, .125, 'stone');
      plank(u, .109, .453, .149, .022, .15, 'hewn');
    }
    for (let i = 0; i < 9; i++) plank(0, .1065, -.387 + i * .09, .907, .027, .089, 'hewn');
  } else {
    for (let i = 0; i < 12; i++) plank(-.4125 + i * .075, .107, 0, .072, .026, .91);
    for (const v of [-.382, 0, .382]) plank(0, .063, v, .91, .065, .047, 'timber');
    for (const u of [-.396, .396]) for (const v of [-.384, .384]) post(x + u, y - .14, z + v, .31, .03);
  }
  for (const u of [-.335, .335]) {
    post(x + u, y + deck, z + .365, .106, .022);
    plank(u, .206, .365, .112, .017, .023, 'timber');
    if (!economy) for (let i = 0; i < 4; i++)
      b.add('ring', 'linen', x + u, y + .137 + i * .008, z + .365, .092 + .004 * i, .079, .092 + .004 * i);
  }

  // Two converging spars, back stays, a windlass and a purchase. See
  // Vitruvius 10.2.1–3. The slung load is still above the deck.
  const a = -.187, h = stone ? .79 : .655;
  for (const s of [-1, 1]) {
    spar([a + s * .132, deck, -.07], [a + s * .02, h, .34], .015);
    spar([a + s * .175, deck, -.39], [a + s * .017, h, .335], .003, 'linen');
    spar([a + s * .014, h - .024, .35], [a + s * .014, .313, .35], .0027, 'linen');
    plank(a + s * .169, .141, -.208, .032, .042, .39, 'timber');
  }
  const axle = -.07 + .41 * (.26 - deck) / (h - deck);
  spar([a - .18, .26, axle], [a + .18, .26, axle], .019, 'wood');
  for (const s of [-1, 1]) spar([a + .15 * s, .201, axle - .031], [a + .15 * s, .319, axle + .031], .006, 'wood');
  spar([a - .037, h, .34], [a + .037, h, .34], .008, 'iron');
  spar([a, .26, axle], [a, h, .34], .003, 'linen');
  spar([a, h - .037, .35], [a, .329, .35], .0027, 'linen');
  for (const q of [h - .019, .318]) plank(a, q, .35, .031, .044, .029);
  for (const q of [h - .012, h - .03, .318])
    spar([a - .02, q, .35], [a + .02, q, .35], .006, 'iron');
  plank(a, .226, .35, .113, .101, .106, 'hewn');
  for (const s of [-1, 1]) {
    spar([a, .311, .35], [a + s * .055, .285, .35], .0035, 'iron');
    spar([a + s * .055, .285, .35], [a + s * .057, .226, .35], .0035, 'iron');
    spar([a + s * .057, .226, .35], [a + s * .047, .226, .35], .0035, 'iron');
  }
  for (const u of [.125, .345]) plank(u, .146, -.186, .02, .052, .38, 'timber');
  for (let i = 0; i < 5; i++) {
    plank(.235, .144, -.36 + i * .085, .22, .048, .012, 'wood');
    if (i < 4) for (const u of [.18, .29]) jar(i, u, deck, -.3175 + i * .085);
  }
  for (let i = 0; i < 3; i++) {
    const u = .093 + .099 * i;
    b.add('sack', 'linen', x + u, y + deck, z + .147, .044, .093, .048);
    b.add('round', 'crop', x + u, y + deck + .087, z + .147, .032, .016, .035);
  }
}
