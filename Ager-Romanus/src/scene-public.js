// Dimensions in the unit parcel, before the town applies its 2×2 footprint
// and rotation. Vitruvius V.3, V.6–7 and V.10 describe principles. The
// number of wedges and stages of construction here are interpretive.
export function playhouse(put, x, y, z, place, carved = false) {
  const box = (material, u, h, v, w, tall, depth, turn = 0) =>
    put('box', material, x + u, y + h, z + v, w, tall, depth, 0, turn);
  const greek = place === 'buthrotum' || place === 'agyrium';
  const centre = greek ? .089 : .113, spread = greek ? 1.11 : 1;
  if (!carved) {
    // The outside row is highest. Radial paths get two half-risers
    // to each bench. Always keep an unbroken level orchestra inside.
    const sectors = greek ? 5 : 6, blocks = sectors * 4, arc = Math.PI * spread / blocks;
    const depth = .033, rise = .019, radius = .205;
    put('drum','earth',x,y+.018,z+centre,.21,.026,.21);
    for (let i = 0; i < blocks; i++) {
      const a = Math.PI / 2 + arc * (i + .5 - blocks / 2);
      const aisle = i % 4 === 0 && i !== 0;
      const tiers = aisle ? 16 : 8;
      for (let j = 0; j < tiers; j++) {
        const r = radius + depth * (j + .5) * 8 / tiers;
        const h = .032 + (j + 1) * rise * 8 / tiers;
        const colour = aisle ? 'stone' : (j + i * 5) % 7 === 0 ? 'plaster' : 'hewn';
        box(colour, Math.cos(a) * r, h / 2, centre - Math.sin(a) * r,
          2 * r * Math.tan(arc / 2) + .002, h, depth * 8 / tiers + .001, a + Math.PI / 2);
      }
      // Rubble backing of the upper bank.
      box('stone', .475 * Math.cos(a), .078, centre - .475 * Math.sin(a),
        .956 * Math.tan(arc / 2), .156, .018, a + Math.PI / 2);
    }
  }
  // A low wooden platform and single-storey scene house, leaving side
  // passages to the orchestra. No multi-tiered Roman column screen.
  const stage = greek ? .295 : .208;
  for (let i = 0; i < 16; i++) {
    const u = (i - 7.5) * .043;
    box(i % 4 === 0 ? 'timber' : 'wood', u, .059, (stage + .412) / 2, .042, .014, .412 - stage);
    if (i % 3 === 0) box('timber', u, .026, stage + .012, .019, .052, .019);
  }
  box('stone', 0, .035, .412, .722, .07, .109);
  box('ochre', 0, .12, .412, .71, .126, .083);
  for (const u of [-.225, 0, .225]) {
    for (const d of [-1, 1]) box('door', u, .112, .412 + d * .044, .081, .096, .009);
    box('timber', u, .166, .412, .111, .01, .11);
  }
  for (const d of [-1, 1]) {
    const v = z + .413 + d * .035;
    put('box', 'roof', x, y + .194, v, .758, .011, .079, d * .305);
    for (let i = -12; i <= 12; i++) put('box', 'roofDark', x + i * .031, y + .202, v, .005, .006, .078, d * .305);
  }
  box('red', 0, .18, .412, .747, .009, .132);
  box('roofDark', 0, .21, .413, .769, .012, .014);
}

export function balneum(put, x, y, z) {
  // Two tile-roofed ranges, a service yard and a pool open to the sky.
  const box = (m, u, h, v, ...size) => put('box', m, x + u, y + h, z + v, ...size);
  for (const [u, w, d, h] of [[-.227, .412, .732, .224], [.209, .379, .393, .175]]) {
    const v = -.407 + d / 2;
    box('stone',u,.036,v,w+.022,.072,d+.023);
    box('plaster',u,.066+h/2,v,w,h,d);
    box('red',u,.087,v,w+.003,.04,d+.003);
    for (const side of [-1, 1]) {
      const a = side * .302, span = (w / 2 + .032) / Math.cos(a);
      const ridge = .07 + h + (w / 4 + .016) * Math.tan(.302);
      put('box','roof',x+u+side*(w/4+.012),y+ridge,z+v,span,.017,d+.055,0,0,-a);
      for (let k = 0; k <= 11; k++)
        put('box','roofDark',x+u+side*(w/4+.012),y+ridge+.011,z+v+(d+.025)*(k/11-.5),span,.005,.008,0,0,-a);
      for (let k = -1; k <= 1; k++) box('dark',u+k*w*.28,h+.012,v+side*d/2,.044,.032,.011);
    }
    box('roofDark',u,h+.078+w*.159,v,.021,.018,d+.067);
    box('door',u,.096,v+d/2,.087,.13,.012);
    box('timber',u,.168,v+d/2,.113,.014,.026);
  }
  box('hewn',.221,.048,.207,.328,.057,.27);
  box('water',.221,.078,.207,.286,.006,.226);
  for (let i = -1; i <= 1; i++) box('hewn',.221,.065+i*.013,.377-i*.018,.166,.018,.021);
  box('stone',.422,.078,.209,.031,.156,.414);
  for (let i = 0; i < 6; i++) box('timber',-.368,.041+(i>>1)*.019,.394+i%2*.025,.16,.017,.02);
}

// The well parcel east of the Lechaion road stands in for the draw basins
// at Peirene. Keep the later arcaded façade and Roman court out of 44 BCE.
export function drawBasins(put, x, y, z) {
  const box = (m, u, h, v, ...size) => put('box',m,x+u,y+h,z+v,...size);
  for (let k=0;k<3;k++) box('hewn',0,.037+k*.042,-.31+k*.03,.89,.061,.36);
  box('stone',0,.345,-.298,.874,.418,.219);
  box('hewn',0,.569,-.298,.902,.044,.267);
  box('hewn',0,.048,.109,.916,.065,.569);
  for (const u of [-.272,0,.272]) {
    box('dark',u,.268,-.182,.202,.259,.028);
    box('hewn',u,.12,.026,.271,.147,.345);
    box('water',u,.196,.041,.218,.008,.254);
    box('hewn',u,.209,.186,.27,.027,.046);
  }
  for (const u of [-.407,-.136,.136,.407]) {
    box('hewn',u,.336,-.142,.047,.408,.074);
    box('hewn',u,.523,-.142,.068,.043,.086);
  }
  box('hewn',0,.559,-.139,.905,.044,.104);
  for(let i=-6;i<=6;i++)box('tunicBlue',i*.066,.558,-.083,.022,.041,.009);
  box('plaster',0,.595,-.244,.932,.031,.373);
  put('amphora','pot',x+.31,y+.082,z+.324,1.33,1.47,1.33);
}
