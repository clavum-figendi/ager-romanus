// The stalls on the square are illustrative. Their four samples, lot sizes,
// prices, routes and date of delivery all come from the public market book.
import {canFair, commission, district, nextFair, offers, quote} from './market-day.js';
import {NUNDINAE} from './civil-calendar.js';
import {dayLabel} from './view.js';
import {CLOTHS, mannersOf} from './local-life.js';
import {functioning} from './built.js';
import {forumFront} from './town-fabric.js';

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
  const {culture} = mannersOf(world);
  const stripes = CLOTHS[culture];
  const [fx, fz] = forumFront(world.map, forum);
  const before = ([dx, dz]) => dx * fx + dz * fz > 0;
  const courts = [[forum, AROUND.filter(lot => !before(lot))], [market, AROUND], [forum, AROUND.filter(before)]];
  for (const [center, lots] of courts) {
    if (!center) continue;
    for (const [dx, dz] of lots) {
      const t = tiles[center.id + dx + width * dz];
      if (!t || t.x !== center.x + dx || t.terrain !== 'grass' || t.ground === 'marsh' ||
          t.road || t.building || t.owner === 'sacred' || t.estateId !== undefined || sites.has(t.id)) continue;
      const slot = sites.size, turn = dx ? -dx * Math.PI / 2 : dz > 0 ? Math.PI : 0;
      const x = t.x + .5 - .13 * Math.sin(turn), z = t.y + .5 - .13 * Math.cos(turn);
      sites.set(t.id, {slot, x, z, turn, hx: .335, hz: .145, cloth: stripes[slot % stripes.length], culture});
      if (sites.size === capacity) return sites;
    }
  }
  return sites;
}

const DYES = {italic: 'red', punic: 'purple', hellenic: 'tunicBlue', iberian: 'red', gallic: 'sage'};
/** A pair of trestles, folded cloth, four stakes, transverse rails and
 * overlapping strips of linen. Made once with the architecture. */
export function raiseCounter(batches, site, y, economy) {
  const {x, z, turn, slot, cloth, culture} = site;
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
    add('box', 'wood', 0, .099, .067, .584, .014, .147);
    const dye = DYES[culture];
    add('box', dye, -.05, .081, .142, .35, .052, .006);
    add('box', 'linen', -.05, .064, .146, .35, .006, .002);
    for (let i = 0; i < 8; i++) {
      const stripe = economy ? (i + slot) % 2 ? 'linen' : slot === 2 ? 'sage' : dye : 'linen';
      add('awning', stripe, (i - 3.5) * .092, .307, 0, .093, .39, .393, economy ? null : cloth[i % cloth.length]);
    }
    for (const u of [-.365, .365]) {
      add('amphora', 'pot', u, .005, .092, 1.15, 1.15, 1.15);
      for (const side of [0, Math.PI]) batches.add('handle', 'pot', x + u, y + .005, z + .092, 1.15, 1.15, 1.15, 0, side);
    }
    add('box', 'wood', .23, .052, -.095, .125, .1, .116);
  });
}

/** Reserve the small set of possible samples once. The existing instanced
 * activity pass submits only the samples for this eight-day period. */
export function stockExchange(sites, world, actor, person, part) {
  const stalls = [];
  for (const {x, z, slot, turn} of sites.values()) {
    const post = (kind, u, v) => actor(kind, x + u * Math.cos(turn) + v * Math.sin(turn),
      z + v * Math.cos(turn) - u * Math.sin(turn), {turn, moving: false, fairSlot: slot});
    const stall = post('merchant', 0, 0);
    const put = (goods, shape, mat, u, h, v, w, d, l, angle = 0) => {
      part(stall, shape, mat, u, .119 + h, v, w, d, l, 0, angle).goods = goods;
    };
    for (let i = 0; i < 5; i++) {
      const u = (i - 2) * .095, tilt = i % 2 ? .14 : -.19;
      put('tiles', 'box', 'pot', u, .006 + i * .003, .064, .095, .012, .135, tilt);
      put('wine oil amphorae', 'amphora', 'pot', u, 0, .066, 1.05, 1.05, 1.05);
      put('salt', 'sphere', 'wool', u, .017, .054, .05, .032, .063);
      put('fish', 'sphere', 'iron', u, .01, .063, .023, .013, .066, tilt);
      put('cloth', 'box', ['red', 'sage', 'linen', 'tunicBlue', 'wool'][i], u, .012, .062, .08, .023, .113);
      put('tools', 'box', 'wood', u, .006, .068, .011, .012, .142, tilt);
      put('tools', 'box', 'iron', u - .008, .015, .019, .064, .019, .026, tilt);
    }
    const seller = post('seller', -.045, -.074);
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
