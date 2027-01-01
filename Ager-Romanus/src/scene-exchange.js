import {southStoa} from './civic-place.js';
// The stalls on the square are illustrative. Their four samples, lot sizes,
// prices, routes and date of delivery all come from the public market book.
import {canFair, commission, district, nextFair, offers, quote} from './market-day.js';
import {NUNDINAE} from './civil-calendar.js';
import {dayLabel} from './view.js';
import {CLOTHS, mannersOf} from './local-life.js';
import {functioning} from './built.js';
import {forumFront, forumApron} from './town-fabric.js';

const SUMMARY = {
  tiles: 'Lay two courses together. The raised sides must fit under the curved tile.',
  amphorae: 'Look under the handles. A crack there can cost you the whole load.',
  oil: 'The best oil comes off the press first. Let the lees settle in the jar.',
  wine: 'Smell the stopper before you take the jar. You will know if it has turned.',
  cloth: 'Hold it up to the sun. See how close the threads run?',
  tools: 'Tap the blade. A crack spoils the ring.',
  salt: 'The salt cakes up in the damp. Keep the sacks off the floor.',
  fish: 'We pack the fish in salt. Put the lid back when you have looked.'
};

const AROUND = [[1, 1], [-1, 1], [1, 0], [-1, 0], [1, -1], [-1, -1], [0, -1], [0, 1]];

/** The stalls stand beside and behind the forum's hall: the ground before it is
 * kept for what the whole town comes to. Where a tight grid leaves no open court,
 * they stand round the market. Never on a work site. A single local trader can
 * show samples in a town without a functioning market, where the game allows no
 * public orders yet. */
export function exchangePlan(world, forum) {
  const sites = new Map();
  if (!forum || !canFair(world)) return sites;
  const {tiles, width} = world.map;
  const market = tiles.find(t => t.building?.type === 'market' && functioning(t));
  const capacity = market ? 4 : 1;
  const {culture, jars} = mannersOf(world);
  const cargo = jars.filter(make => make !== 'water' && make !== 'storage');
  const stripes = CLOTHS[culture];
  const [fx, fz] = forumFront(world.map, forum);
  const before = ([dx, dz]) => dx * fx + dz * fz > 0;
  const apron = forumApron(world.map, forum);
  const crowded = ([dx, dz]) => market && apron({x: market.x + dx, y: market.y + dz});
  const wings = southStoa(world, forum);
  const sides = AROUND.map(([x, z]) => !z && wings.includes(x) ? [2 * x, z] : [x, z]);
  // The narrow strips at Copia can be only two lots wide. Use the
  // farther edges before taking a pitch on the speakers' approach.
  const ring = [-2,-1,0,1,2].flatMap(x => [-2,-1,0,1,2].map(z => [x,z]))
    .filter(([x,z]) => Math.max(Math.abs(x),Math.abs(z)) === 2)
    .sort(([x,z],[u,v]) => Math.abs(x)+Math.abs(z)-Math.abs(u)-Math.abs(v));
  const edge = ring.filter(([x,z]) => !apron({x:forum.x+x,y:forum.y+z})), far = market ? ring.filter(lot => !crowded(lot)) : [];
  const courts = [[forum, sides.filter(lot => !before(lot))], [market, AROUND.filter(lot => !crowded(lot))],
    [forum, edge], [market, far], [market, AROUND.filter(crowded)], [forum, AROUND.filter(before)]];
  for (const [center, lots] of courts) {
    if (!center) continue;
    for (const [dx, dz] of lots) {
      const t = tiles[center.id + dx + width * dz];
      if ((lots === edge || lots === far) && t?.owner === 'private') continue;
      if (t && t.y === forum.y && wings.includes(t.x - forum.x)) continue;
      if (!t || t.x !== center.x + dx || t.terrain !== 'grass' || t.ground === 'marsh' ||
          t.road || t.building || t.owner === 'sacred' || t.estateId !== undefined || sites.has(t.id)) continue;
      const slot = sites.size, turn = dx ? -dx * Math.PI / 2 : dz > 0 ? Math.PI : 0;
      const x = t.x + .5 - .13 * Math.sin(turn), z = t.y + .5 - .13 * Math.cos(turn);
      sites.set(t.id, {slot, x, z, turn, hx: .393, hz: .18, cargo, cloth: stripes[slot % stripes.length], culture});
      if (sites.size === capacity) return sites;
    }
  }
  return sites;
}

export const STALL_FLOOR = .012;
const BOARD = .106;
const DYES = {italic: 'red', punic: 'purple', hellenic: 'tunicBlue', iberian: 'red', gallic: 'sage'};
/** A pair of trestles, folded cloth, four stakes, transverse rails and
 * overlapping strips of linen. Made once with the architecture. */
export function raiseCounter(batches, site, y, economy) {
  const {x, z, turn, slot, cloth, culture, cargo} = site;
  const add = (shape, material, u, h, v, w, d, l, tint = null) =>
    batches.add(shape, material, x + u, y + h, z + v, w, d, l, 0, 0, 0, tint);
  batches.framed(x, z, turn, 0, 0, () => {
    for (const end of [-1, 1]) {
      for (const edge of [-1, 1]) {
        const height = edge > 0 ? .297 : .357;
        add('box', 'timber', end * .316, height / 2, edge * .176, .013, height, .013);
      }
      add('box', 'timber', end * .22, .051, .067, .022, .101, .14);
      add('box', 'wood', 0, end > 0 ? .29 : .347, end * .176, .68, .012, .012);
    }
    add('box', 'wood', 0, BOARD - .007, .067, .584, .014, .147);
    add('box', 'timber', 0, .04, .067, .453, .014, .018);
    const dye = DYES[culture];
    add('box', dye, -.05, .081, .142, .35, .052, .006);
    add('box', 'linen', -.05, .064, .146, .35, .006, .002);
    for (let i = 0; i < 8; i++) {
      add('stallCloth', 'linen', (i - 3.5) * .092, .307, 0, .092, .39, .393, cloth[i % cloth.length]);
    }
    for (const end of [-1, 1]) {
      const u = .36 * end, size = .115 + .006 * (slot + end);
      add('trade-' + cargo[(slot + (end > 0 ? 1 : 0)) % cargo.length], 'pot', u, 0, .079, size, size, size);
      // A little wooden cradle keeps the point off the flagstones.
      for (const sign of [-1, 1]) {
        add('box', 'timber', u + sign * .019, .013, .079, .006, .026, .048);
        add('box', 'wood', u, .013, .079 + sign * .021, .035, .026, .006);
        if (!economy) for (const edge of [-1, 1])
          add('box', 'linen', .316 * end, (edge === 1 ? .286 : .344) + sign * .005, edge * .176, .019, .003, .019);
      }
    }
    add('box', 'wood', .23, .052, -.095, .125, .1, .116);
  });
}

/** Reserve the small set of possible samples once. The existing instanced
 * activity pass submits only the samples for this eight-day period. */
export function stockExchange(sites, world, actor, person, part) {
  const stalls = [];
  for (const {x, z, slot, turn, cargo} of sites.values()) {
    const post = (kind, u, v) => actor(kind, x + u * Math.cos(turn) + v * Math.sin(turn),
      z + v * Math.cos(turn) - u * Math.sin(turn), {turn, moving: false, fairSlot: slot});
    const stall = post('merchant', 0, 0);
    const put = (goods, shape, mat, u, h, v, w, d, l, angle = 0) => {
      part(stall, shape, mat, u, STALL_FLOOR + BOARD + h, v, w, d, l, 0, angle).goods = goods;
    };
    // Samples are shown at the street's figure scale (~10 metres per parcel).
    // Butt pairs of flanges together and span them with a cover tile.
    for (let i = 0; i < 6; i++) {
      const u = (i - 2.5) * .065;
      put('tiles', 'tegula', 'pot', u, 0, .066, .064, .012, .102);
      if (i % 2 === 0) put('tiles', 'imbrex', 'pot', u + .0325, .0038, .066, .014, .014, .107);
    }
    for (let i = 0; i < 5; i++) {
      const u = (i - 2) * .098, tilt = i % 2 ? .11 : -.13;
      const size = .101 + .004 * ((i + slot) % 3);
      put('wine oil amphorae', 'trade-' + cargo[(i + slot) % cargo.length], 'pot', u, 0, .066, size, size, size, tilt);
      put('wine oil amphorae', 'solid', 'wood', u, .006, .066, .015, .012, .015);
      put('wine oil', 'solid', 'leather', u, size, .066, .009, .004, .009);
      put('salt', 'sack', 'linen', u, 0, .066, .035, .054, .04);
      put('salt', 'round', 'wool', u, .051, .066, .026, .011, .03);
      // A shallow tray for salted fish. Each fish and its eye turn together.
      put('fish', 'box', 'wood', u, .004, .067, .084, .008, .127);
      for (const side of [-1, 1]) {
        const angle = side > 0 ? Math.PI + tilt : tilt, ox = u + side * .019, size = side > 0 ? .093 : .084;
        put('fish', 'catch', 'iron', ox, .008 + size * .085, .067, size, size, size, angle);
        put('fish', 'round', 'dark', ox + Math.sin(angle) * .33 * size, .008 + .15 * size,
          .067 + Math.cos(angle) * .33 * size, .0027, .0014, .0027);
      }
      const dye = ['red', 'sage', 'linen', 'tunicBlue', 'wool'][(slot + i) % 5];
      for (let j = 0; j < 2 + i % 2; j++) {
        put('cloth', 'box', dye, u, .006 + j * .012, .062 + j * .002, .088, .0118, .113);
        put('cloth', 'box', dye === 'linen' ? 'red' : 'linen', u, .006 + j * .012, .119 + j * .002, .079, .003, .002);
      }
      put('tools', 'box', 'wood', u, .005, .071, .009, .01, .131, tilt);
      put('tools', 'box', 'iron', u - .008 - .046 * Math.sin(tilt), .009, .025, .055, .018, .019, tilt);
    }
    const seller = post('seller', -.143, -.074);
    person(seller, ['linen', 'ochre', 'red', 'sage'][slot], slot % 2 ? 'woman' : 'man');
    const customers = [-.146, .115].map((u, j) => {
      const a = post('customer', u, .216 + j * .05);
      person(a, j ? 'tunicBlue' : 'wool', (j + slot) % 2 ? 'woman' : 'man');
      return a;
    });
    stalls.push({stall, seller, customers, slot});
  }
  function change(w) {
    if (!stalls.length) return;
    const goods = offers(w), market = w.day % NUNDINAE === 0;
    for (const {stall, seller, customers, slot} of stalls) {
      stall.goods = seller.goods = goods[slot];
      customers[0].visible = market || (slot + w.day) % 3 === 0;
      customers[1].visible = market;
      for (const a of customers) a.goods = goods[slot];
    }
  }
  change(world);
  return change;
}

export function merchantInfo(w, slot) {
  const q = quote(w, slot, false), pending = commission(w);
  const when = dayLabel(w, nextFair(w));
  const terms = pending ? (pending.data.slot === slot ? 'Your order is sealed.' : 'The town has placed its order elsewhere.') :
    !q.route.to ? 'I can show you a sample. The town needs a working market before I can take its order.' :
    'For the next market I can promise ' + q.qty + ' for ' + q.fee + ' coins.';
  return {kind: 'seller', title: q.name, icon: q.good, fairSlot: slot, text: SUMMARY[q.good] + ' ' + terms,
    rows: [[slot ? 'Visiting trader' : district(w)[1], q.route.local ? 'Local workshop' : 'Outside supplier', 'market'],
      ['Next market', when, 'clepsydra'], q.route.to ?
        ['Transport', q.route.path.length ? 'By cart' : 'By porter', 'cart'] : ['Public orders', 'Market required', 'market']]};
}
