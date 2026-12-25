// Local disputes that come before the council every four months once the first year's cases are heard. They are
// reconstructions of ordinary municipal business, not recorded events. Four households keep coming back with them.
import { keyedRandom } from './kernel.js';
import { reformed } from './residents.js';

// Pliny (Natural History 18.107) knows of no bakers at Rome before 171 BCE: since civic-v3 the light weight is a meal-seller's.
const option = (name, coins, food, people, council, before = name) => ({ name, coins, food, people, council, before });
const CASES = [
  { site: 'channel', title: 'Dirt in the water channel', opening: 'A fuller empties his vats above the place where the street draws its water. He says his father did the same.',
    first: [option('Cut a separate drain at public cost', 90, 0, 6, -1), option('Fine the fuller and leave it there', 0, 0, 2, -4)],
    return: ['The drain runs, but across a neighbour’s garden. He wants to be paid.', 'The fuller has shut his shop. His workers stand idle at your door.'],
    second: [option('Pay for the damage', 60, 0, 4, 1), option('Tell them to settle it between themselves', 0, 0, -4, 2)] },
  { site: 'lane', title: 'A wall across the lane', opening: 'A householder has built out over the public way. Carts now go round by the wall.',
    first: [option('Order the wall pulled down', 0, 0, 5, -5), option('Let it stand for a yearly rent', 0, 0, -4, 3)],
    return: ['He has pulled down half and asks for time before the rains.', 'Two more neighbours have begun walls of their own.'],
    second: [option('Send the public slaves to clear the lane', 50, 0, 5, -2), option('Give him until next year', 0, 0, -3, 3)] },
  { site: 'scales', title: 'Short weight at the market', opening: 'A dealer’s sacks of meal come out light on the public scales. He blames the carter, the carter blames the measure.',
    first: [option('Cut new measures in stone', 80, 0, 6, 0), option('Take the dealer’s word for it', 0, 0, -5, 3, 'Take the baker’s word for it')],
    return: ['The new measures show that four shops were short, not one.', 'The crowd has overturned the dealer’s table.'],
    second: [option('Fine every shop that was short', 0, 0, 5, -4), option('Announce a day of grace', 0, 0, -3, 4)] },
  { site: 'herds', title: 'Goats in the young vines', opening: 'A herdsman drove his flock through a vineyard at night. The owner has kept two goats as surety.',
    first: [option('Send an arbiter to value the damage', 40, 0, 3, 3), option('Uphold the seizure of the goats', 0, 0, -4, 5)],
    return: ['The arbiter finds that the drove road itself has been ploughed up.', 'The herdsman’s brothers have broken the vineyard gate.'],
    second: [option('Mark out the drove road again', 70, 0, 5, -2), option('Bind both sides over to keep the peace', 0, 0, -2, 2)] },
  { site: 'debtor', title: 'A debtor led through the forum', opening: 'A creditor has judgment against a smith and means to take him home to work it off. The crowd is calling your name.',
    first: [option('Advance the first payment', 100, 0, 7, -2), option('Let the judgment run', 0, 0, -6, 5)],
    return: ['The smith is back at his forge, and three others now ask for the same.', 'The smith’s wife brings his tools and lays them on the steps.'],
    second: [option('Open a small public loan', 120, 0, 6, -3), option('Say that the law is the law', 0, 0, -4, 4)] },
  { site: 'porters', title: 'The porters put down their loads', opening: 'The men who carry grain from the gate have not been paid since the last market. The contractor says that you owe him.',
    first: [option('Pay the porters directly', 70, 0, 6, -3), option('Give them bread and call the contractor', 0, 120, 4, 0)],
    return: ['The contractor complains that you have ruined his credit.', 'He has come with his accounts. They do not agree with yours.'],
    second: [option('Let the contract to someone else', 40, 0, 3, -4), option('Renew it on his terms', 0, 0, -3, 4)] },
  { site: 'freedman', title: 'A freedman’s estate', opening: 'A freed potter died without a will. His old master claims the workshop. The woman who ran it with him says that it is hers.',
    first: [option('Seal the shop and hear witnesses', 50, 0, 3, 1), option('Give the workshop to the patron', 0, 0, -5, 5)],
    return: ['Six neighbours swear that she kept the accounts for ten years.', 'The kiln is cold and the patron cannot find a potter.'],
    second: [option('Divide the workshop between them', 0, 0, 4, -3), option('Confirm the patron’s right', 0, 0, -4, 4)] },
  { site: 'ruts', title: 'Ruts on the farm road', opening: 'Carts are breaking axles outside the gate. The road runs along four estates, and each owner says that another should mend it.',
    first: [option('Mend it now and send them the bill', 110, 0, 5, -3), option('Remind the owners of their duty', 0, 0, -3, 1)],
    return: ['Three have paid. The fourth has sent his steward with excuses.', 'It has rained for a week. The carters are throwing brushwood into the holes.'],
    second: [option('Take a pledge from those who will not pay', 0, 0, 4, -4), option('Write off the rest', 60, 0, -1, 4)] },
  { site: 'pyre', title: 'A pyre too near the houses', opening: 'A family burned its dead just beyond the wall, close to a thatched yard. The neighbours quote the old rule of sixty feet and fear for their roofs.',
    first: [option('Set boundary stones for burials', 60, 0, 4, 1), option('Leave the family to its grief', 0, 0, -3, 2)],
    return: ['The stones stand on land that a councillor calls his own.', 'A second family has used the same place.'],
    second: [option('Buy the strip for the dead', 90, 0, 5, 2), option('Move the stones to please him', 0, 0, -4, 4)] },
  { site: 'gleaners', title: 'Gleaners at the barn', opening: 'Widows who follow the reapers were driven off with sticks. The estate says that the gleaning is its own to sell, and that they had sheaves under their cloaks.',
    first: [option('Share out bread from the store', 0, 140, 6, -1), option('Fine the women for the sheaves', 0, 0, -6, 4)],
    return: ['The estate asks whether it may count on the same generosity.', 'The reapers have left the estate and will not go back.'],
    second: [option('Set a day for gleaning each year', 0, 0, 5, -4), option('Leave it to each owner', 0, 0, -3, 3)] },
];
export const DOCKET_SITES = CASES.map(c => c.site);
/** The first sitting opens on this day; then one every `EVERY` days. A case stays open for `OPEN` days. */
const FIRST = 130, EVERY = 120, OPEN = 45, HOUSEHOLDS = 4;

export const DOCKET = Object.freeze(Object.fromEntries(CASES.map(c => [c.site, c])));
const deckOf = w => CASES.map((c, i) => [keyedRandom(w.seed, 'docket', w.options.scenario, i), c]).sort((a, b) => a[0] - b[0] || (a[1].site < b[1].site ? -1 : 1));
/** The dispute of the sitting that opens today: its site, and which of the returning households brings it. */
export function sittingToday(w) {
  if (w.day < FIRST || (w.day - FIRST) % EVERY) return null;
  const sitting = (w.day - FIRST) / EVERY; return { site: deckOf(w)[sitting % CASES.length][1].site, home: sitting % HOUSEHOLDS };
}
/** The dispute before the council today, or null. `orders` are the hearings already answered. */
export function docketCase(w, orders) {
  const sitting = Math.floor((w.day - FIRST) / EVERY), opened = FIRST + sitting * EVERY;
  if (sitting < 0) return null;
  const deck = deckOf(w), story = deck[sitting % deck.length][1];
  const [first, second] = orders.filter(e => e.command.site === story.site && e.day >= opened), kind = 'household-' + sitting % HOUSEHOLDS;
  if (second || w.day >= (first?.day + 60 || opened + OPEN)) return null;
  const offered = options => reformed(w) ? options : options.map(o => ({ ...o, name: o.before }));
  return first
    ? { ...story, kind, stage: 2, due: first.day + 60, wait: Math.max(0, first.day + 12 - w.day), text: story.return[first.command.choice - 1], options: offered(story.second) }
    : { ...story, kind, stage: 1, due: opened + OPEN, wait: 0, text: story.opening, options: offered(story.first) };
}
