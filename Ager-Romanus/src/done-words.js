// What is said when an order has been accepted and nothing else speaks of it: no report, no answer, no figure that moved.
// An order may never pass in silence; whoever gives one must see that it was heard.
import { tally } from './number-words.js';

const buildingAt = (w, tile) => { const t = w.map.tiles[tile]?.building; return (t && w.content.buildings[t.type]?.name) || 'work'; };
const estateName = (w, id) => w.estates?.[id]?.name ?? 'the estate';
const WORDS = {
  tax: c => `The tax stands at ${c.rate} in the hundred.`,
  ration: c => c.enabled ? 'From today the grain is rationed.' : 'The ration is lifted.',
  conserve: c => c.enabled ? 'The stores are kept back.' : 'The stores are open again.',
  release: c => `${tally(c.quantity, 'measures')} of grain handed out.`,
  import: c => `${tally(c.quantity, 'measures')} of grain ordered.`,
  convoy: () => 'The carriers are hired.',
  festival: () => 'The festival is proclaimed.',
  purchase: () => 'The land is bought.',
  promise: () => 'You have given your word.',
  demolish: () => 'The site is cleared.',
  relocate: () => 'Rebuilding has been ordered.',
  build: (c, w) => `${w.content.buildings[c.building]?.name ?? 'The work'}: work begins.`,
  road: () => 'The street is ordered.',
  signal: () => 'The lookouts are posted.',
  water: () => 'The water carriers have their round.',
  quarter: () => 'The night crew is posted.',
  fair: () => 'The order is sealed for the next market.',
  furrow: (c, w) => `${estateName(w, c.estate)}: the work is set.`,
  field: (c, w) => `${estateName(w, c.estate)}: the work is set.`,
  retainer: () => 'The carrier is kept for thirty days.',
  'construction.set': (c, w) => `${buildingAt(w, c.tile)}: priority ${c.priority}, ${c.crew ? `a crew of up to ${c.crew}` : 'and nobody works on it'}.`,
  'construction.cancel': () => 'The project is given up.',
  'fire.fight': () => 'Men with buckets are on the way.',
  'civic.watch': c => `The watch has its order: ${c.formation}.`,
  'civic.gates': c => c.barred ? 'The gates are watched twice over.' : 'The gates stand as usual.',
  'civic.patrol': () => 'The patrol walks between the two streets.',
  'realm.garrison': c => c.size ? `A garrison of ${tally(c.size, 'men')}.` : 'The garrison is sent home.',
  'realm.voyage': () => 'It is on its way.',
  'settlement.exports': c => c.enabled ? 'Merchants may carry the surplus away.' : 'The surplus stays in the town.',
  'settlement.transhumance': c => c.enabled ? 'The sheep go up to the summer pastures.' : 'The sheep stay on the home pasture.',
  'settlement.mules': c => `${tally(c.count, 'mules')} bought.`,
  'settlement.drain': () => 'The draining of the marsh has begun.',
  'society.landSale': (c, w) => `${estateName(w, c.estate)} belongs to your family.`,
  'society.lease': (c, w) => `${estateName(w, c.estate)} is let to a tenant.`,
  'logistics.crop': (c, w) => `${estateName(w, c.estate)}: the new crop goes into the ground.`,
  'logistics.purchaseProduct': (c, w) => `Bought. Carts bring it from ${estateName(w, c.estate)}.`,
  'logistics.haul': () => 'The carts are on their way.',
  'logistics.extract': (c, w) => `${buildingAt(w, c.tile)}: ${tally(c.workers, 'workers')} from today.`,
};
/** One short sentence for an accepted order; `label` is what stood on the button, for an order without words of its own. */
export function doneWords(w, c, label = '') {
  const own = WORDS[c.type]?.(c, w);
  return own ?? (label ? `Done: ${label[0].toLowerCase()}${label.slice(1)}.` : 'Done.');
}
