// A sale of eight sacks of which one is missing. Four things can have become of it, and each of four pieces of evidence settles
// one of them. The figures and the texts stand here; a campaign adds the people (polity/inquest.js).
export const stations = [
  ['Trutina et modius', 'Fill the seller’s measure', 'Balance straight ahead', 'modius'],
  ['Tabulae', 'Read the clerk’s tablet', 'Desk by the door, beside the lamp', 'petition'],
  ['Sacci', 'Ask the porter', 'Sacks opposite the desk', 'sack'],
  ['Granarium', 'Look into the bin', 'First bin beyond the desk', 'granary'],
];
/** What can have happened, in the order of the evidence that settles it: the sign, the finding, and what it means when it is true. */
export const findings = [
  ['modius', 'The seller’s measure is too small', 'His vessel has a second floor. It holds fourteen sextarii, not sixteen, so that eight fills make only seven true modii.'],
  ['petition', 'The clerk wrote one sack down twice', 'The last two lines of the tablet are the same sack. Seven were bought, and seven came.'],
  ['wagon', 'The last sack has not arrived', 'A wheel broke on the road. Seven sacks came through the gate, and the eighth is still out there.'],
  ['rain', 'One sack rotted in the store', 'All eight came in dry. The damp floor of the bin has spoiled one of them.'],
];
/**
 * What can be ruled on each finding. `seller`, `buyer` and `clerk`: how each takes it; `name` and `justice`: how the town does; `pays`:
 * you make it good yourself; `owes`: who is in your debt for it afterwards.
 */
export const rulings = [
  { deliver: ['The seller delivers what is missing', 'He measures it again with a true modius.', { seller: -8, buyer: 10, justice: 2 }], smash: ['He delivers it, and his measure is broken in the forum', 'The whole market sees it.', { seller: -20, buyer: 10, justice: 4, name: 2 }], hush: ['He makes it good, and you say nothing', 'He will remember who kept quiet.', { seller: 6, buyer: 2, justice: -3, owes: 'seller' }] },
  { strike: ['The false line is struck out before witnesses', 'Nobody owes anything.', { seller: 8, buyer: 2, justice: 2 }], fine: ['The clerk pays for the count', 'He should have read it over.', { seller: 6, buyer: 3, clerk: -10, justice: 1 }] },
  { fetch: ['Your people bring the sack in', 'They ride out this evening.', { seller: 6, buyer: 8, owes: 'seller' }], hold: ['The buyer pays for seven until the eighth comes', 'The seller bears the wait.', { seller: -6, buyer: 9, justice: 1 }] },
  { bear: ['The buyer bears it', 'The grain was his from the day it lay in his bin.', { seller: 8, buyer: -8, justice: 2 }], halve: ['Each bears half', 'Neither is content, and neither goes to law.', { seller: -3, buyer: 3, name: 1 }] },
].map(list => Object.freeze({ ...list, pay: ['You pay for it yourself', 'It comes out of your family’s purse.', { buyer: 12, pays: true, owes: 'buyer' }] }));
/** What the missing grain costs, in coins of ten sesterces: about four sesterces a modius. */
export const priceOf = file => Math.max(1, Math.round(file.size * 4 / 10));

export function grainCase(cause, size) {
  const full = 8 * size, sound = 7 * size;
  return { cause, full, sound, size, capacity: cause === 0 ? 14 : 16, clues: [
    cause === 0 ? 'It is full at fourteen sextarii. A thin second floor is wedged above its base.' : 'It takes sixteen sextarii, to the rim. The base is sound.',
    cause === 1 ? 'Eight lines. The last two have the same driver, the same hour, and the same nick in the seal.' : 'Eight lines, under eight different seals.',
    cause === 2 ? '“I cut seven seals. I waited at the gate until dark for the eighth. They told me a wheel had split.”' : cause === 1 ? '“Seven sacks at the yard. I went with the last one. All seven came through this door.”' : '“I cut eight different seals myself. Every sack was dry when we unloaded it.”',
    cause === 3 ? `The boards at the bottom are black with damp. By the wall lie ${size} modii of sour, sprouting grain.` : 'Pale, dry grain down to the boards. No sour smell.',
  ] };
}
/** What the evidence `i` says about the finding `j`: 1 speaks for it, −1 rules it out, 0 leaves it open. */
export const speaks = (file, i, j) => i === j ? file.cause === j ? 1 : -1 : i === 2 ? file.cause === 1 ? j === 1 ? 1 : -1 : file.cause === 2 ? j === 2 ? 1 : -1 : j === 1 || j === 2 ? -1 : 0 : 0;

export function verdictPoints(file, verdict, quantity, examined) {
  if (file.cause !== verdict) return 0;
  return 1 + Number(quantity === file.size * 16) + Number(examined <= 2);
}
