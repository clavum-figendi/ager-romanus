// What the buildings are called and what is said of them in a town with a government of its own. The first texts were
// written for a magistrate who owned the town’s goodwill in three parts; here nobody does, and a care house run by the
// council never existed. Only words change: costs, effects and dates stay as the catalogue has them.
const WORDS = Object.freeze({
  landing: ['Landing', 'Boats load and unload here, and carts can reach them. Must stand beside the water.', 'Ships were run up on beaches and moored in river mouths. A landing was a bank, a few posts and a road down to it.'],
  clinic: ['Healer’s house', 'Somebody who sets bones, delivers children and knows herbs has a room and a few beds. The sick are nursed, and fewer die.', 'Most sick people were nursed at home, by kin, midwives and herb-wives. The first Greek doctor known at Rome opened a shop at a crossroads in 219 BCE (Pliny, Natural History 29.12). A room paid for by a town is the game’s.'],
  firewatch: ['Watch house', 'A room for the night crew, with buckets, hooks and ladders. Fires near it are found sooner.', 'At Rome minor magistrates and hired men looked after fires. What a small town did is not recorded.'],
  temple: [null, 'Common feasts are kept here: shared food, a day without work, and neighbours who come for it.', null],
  comitium: [null, 'The stepped meeting place where people are called together to listen and to vote.', null],
  curia: ['Council house', 'The council sits here and not in somebody’s hall. It is easier to bring enough of them together.', 'Cosa and Paestum had a council house beside the forum, opening on the stepped meeting place.'],
  theatre: [null, 'Plays at the festivals for houses within 10 parcels. Available from 120 BCE.', null],
  monument: [null, 'A statue for somebody who gave the town something. Houses within 8 parcels are the prouder for it, and so is he.', null],
  necropolis: [null, 'Tombs along a road outside the town. Without one people bury where they should not. Must lie beyond the walls.', null],
  fishery: [null, 'Salted fish and fish sauce, let to a contractor for 24 coins a month.', null],
  amphitheatre: [null, 'A stone oval for gladiators and beast hunts, for houses within 10 parcels. Covers four parcels. Available from 70 BCE.', null],
  farm: [null, 'An estate with its own owner, hands and barn. What it bears depends on soil, labour, tools and rain.', 'One farm here stands for several holdings.'],
  housing: [null, 'Owners build for themselves when there is a street, some money and too little room.', 'Nobody ordered houses from the council. A colony marked out the plots, and families built.'],
  road: [null, 'Carts, buyers and builders follow a street. Drag from one end to the other.', 'Most streets in towns of this age were gravel or beaten earth. Paving came street by street, often at a magistrate’s expense.'],
  granary: [null, 'Keeps the public store dry and the mice out.', 'Towns bought and stored grain against bad years. Where they kept it before the second century is seldom known.'],
  mine: [null, 'Digs ore and smelts it with charcoal. A smithy makes tools of the iron. Must be on hills.', 'Digging, smelting and forging are drawn together here into one short chain.'],
});
/** Rewrites the catalogue of a new governed campaign; `next` is a draft that has no hash yet. */
export function wordGoverned(next) {
  for (const [id, [name, description, history]] of Object.entries(WORDS)) { const b = next.buildings[id]; if (b) Object.assign(b, name && { name }, { description }, history && { history }); }
  return next;
}
