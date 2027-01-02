import { knows } from './played-as.js';

// The circumstances of the dispute belong to the opening, even if the player leaves
// it for a later year. A citation supports the setting only. The dispute, witnesses,
// evidence and terms of settlement are fiction. Keys are stable constitution IDs.
const openings = {
  'tarracina-329': ['boundary', 'Each of the three hundred settlers at Anxur receives two iugera. How much of a narrow lot is left once the neighbours have dragged a boat across it?', 'Livy 8.21 on the number of settlers and the size of each allotment. The route to the beach is imagined.'],
  'fregellae-328': ['cart', 'The road down to the Liris ends in an argument over whose ground the wheels cut. Who helped free the cart when it sank to the axle?', 'Livy 8.22–23 reports successive claims to the land at Fregellae. The crossing and incident are reconstructed.'],
  'ostia-240': ['cart', 'At the Tiber mouth cargo can pass from ship to river boat to cart. Who remembers the state of the cart before the loading began?', 'Strabo 5.3.5 describes the offshore transfer of cargo in a later period.'],
  'ostia-240-harbour': ['measure', 'A deep ship may have to unload offshore. How many times was the grain measured before it reached the buyer?', 'Strabo 5.3.5, a later account of the roadstead and its light craft.'],
  'ostia-218': ['cart', 'Scipio has sixty warships to supply. A carrier who loses the use of his cart can miss the whole sailing.', 'Livy 21.26 on the fleet bound for Massilia. The cartage is imagined.'],
  'cosa-218': ['cart', 'The road from the shore climbs to the colony. A heavy load on that slope tests an axle and a driver alike.', 'Cosa Excavations, topography of the colony.'],
  'cosa-197': ['boundary', 'Rome authorised a thousand new colonists for Cosa. An old path across a fresh allotment might be the only way to reach a neighbour’s field.', 'Livy 33.24 on the supplement and its admission rule.'],
  'fregellae-209': ['measure', 'Marcus Sextilius of Fregellae spoke for eighteen colonies that promised Rome soldiers. A sack for the levy comes out of somebody’s winter store.', 'Livy 27.9–10 on the two answers to the levy.'],
  'fregellae-177': ['boundary', 'The Samnites and Paelignians complained that four thousand families had moved to Fregellae. Ask who worked the ground before the newcomers arrived.', 'Livy 41.8 reports the complaint and the number.'],
  'alba-303': ['boundary', 'Six thousand colonists were sent to Alba among the Aequi. A settler can point to his allotment. Who can remember the older paths?', 'Livy 10.1 on the foundation.'],
  'alba-209': ['measure', 'Alba was among the twelve colonies that pleaded exhaustion. At an empty bin even the sweepings count.', 'Livy 27.9 on the refusal of men and money.'],
  'alba-167': ['cart', 'The senate ordered King Perseus and his son Alexander sent to Alba under guard. Even the common loads have to climb that last steep stretch.', 'Livy 45.42 on the prisoners sent to Alba.'],
  'alba-91': ['cart', 'Alba stands high above Lake Fucinus, on the edge of Marsian land. A laden cart is a costly thing to strand on the climb.', 'Strabo 5.3.13 on the hill, the lake and the Marsi.'],
  'paestum-273': ['boundary', 'The Latin settlers came to a city with Greek sanctuaries and long memories. An old track can outlast more than one change of owners.', 'Velleius Paterculus 1.14 on the colony. Archaeological Park of Paestum, the Greek temples.'],
  'paestum-216': ['surety', 'Paestum offered golden bowls to Rome. Rome thanked the envoys and declined the gold. Can a household turn down a neighbour’s help as easily?', 'Livy 22.36 places the offer before the battle of Cannae.'],
  'placentia-218': ['boundary', 'At Placentia allotting land was dangerous work. The Boii rose as the Romans were settling the Po plain.', 'Polybius 3.40 and Livy 21.25 on settlement and revolt.'],
  'placentia-190': ['boundary', 'Rome enrolled new settlers for Placentia and Cremona to replace wartime losses. A field could have a new holder and an old claimant.', 'Livy 37.46–47 on the six thousand families authorised for the two colonies together.'],
  'brundisium-244': ['surety', 'A ship leaving Brundisium can carry both a debtor and his goods across the Adriatic. His surety stays behind.', 'Strabo 6.3.7, a later account of the crossing.'],
  'brundisium-200': ['cart', 'Troops for the Macedonian war embarked at Brundisium. A contractor with a ship to catch has little patience for a broken cart.', 'Livy 31.14 on the crossing to Macedonia.'],
  'aquileia-181': ['boundary', 'At Aquileia a foot soldier received fifty iugera of land, a centurion a hundred and a horseman a hundred and forty. Even the largest holding needs a way in.', 'Livy 40.34 gives the three scales of allotment.'],
  'aquileia-169': ['boundary', 'Fifteen hundred more families were voted for Aquileia. Ask the older settlers where the path ran when the first lots were cut.', 'Livy 43.17 on the supplement.'],
  'carteia-171': ['boundary', 'People of Carteia who chose to stay could become colonists alongside the sons of Roman soldiers and women of Hispania. There is more than one memory of this ground.', 'Livy 43.3 on the petition and the terms of settlement.'],
  'puteoli-194': ['measure', 'Three hundred Roman citizens came to settle at the old Greek port. A buyer and a seller can agree on the number of measures and still quarrel over the vessel.', 'Livy 34.45 on colonisation and Strabo 5.4.6 on Dicaearchia’s Greek past.'],
  'puteoli-105': ['surety', 'A contract for a wall at Puteoli requires sureties. A private lender may have far less to show.', 'CIL X 1781, the building contract of 105 BCE. Its public terms do not govern this loan.'],
  'narbo-118': ['cart', 'The inland road from Narbo leads to Tolosa. Work for a carrier runs as far as his wheels will take him.', 'Cicero, For Fonteius 19, reports later allegations of tolls on wine along the route.'],
  'narbo-45': ['boundary', 'Narbo was already a colony when veterans of the Tenth came to settle. How much does an old path count against a new allotment?', 'Suetonius, Tiberius 4, and Pliny, Natural History 3.32. The precise settlement date is uncertain.'],
  'carthage-122': ['boundary', 'At Junonia even the boundary markers acquired a story. People said that wolves had torn them up.', 'Plutarch, Gaius Gracchus 11, reports the omen as a tale.'],
  'carthage-44': ['boundary', 'The Roman scheme for rebuilding Carthage followed an earlier, disputed attempt at settlement. Old lines on the ground can be hard to date.', 'Appian, Punic Wars 136, on the projects of Gracchus and Caesar. The chronology is debated.'],
  'corinth-44': ['surety', 'Many of the new colonists came from families of freedmen. A trader beginning again at Corinth may have little security beyond a friend’s word.', 'Strabo 8.6.23 on the origins of the colonists.'],
  'sinope-45': ['boundary', 'At Sinope the Roman colonists held only part of the city and its territory. Ask who crossed this ground before it was divided.', 'Strabo 12.3.11 on the division with the colonists.'],
  'lugdunum-43': ['cart', 'People driven from Vienna in Gaul took refuge where the Rhône and Saône meet. A sound cart could be a family’s livelihood.', 'Cassius Dio 46.50 on the displaced settlers and the foundation.'],
  'luna-177': ['boundary', 'Three commissioners cut the lots at Luna on land taken from the Ligurians. The Pisans remember an older line, and somebody on each side can walk it.', 'Livy 41.13 on the settlement and 45.13 on the quarrel of 168.'],
  'copia-193': ['boundary', 'A third of the land at Thurii was kept back for settlers who might come later. Somebody’s cattle are on it already.', 'Livy 35.9 on the land held in reserve.'],
  'copia-72': ['surety', 'At Thurii the army of Spartacus let merchants come and go. A man who sold them iron may want a friend to answer for him afterwards.', 'Appian, Civil Wars 1.117 on the dealings at Thurii.'],
  'turris-41': ['surety', 'Freed people are prominent in the inscriptions of Turris. A freedman’s word is good, and better with his old master’s beside it.', 'The inscriptions are later than the founding. Pliny, Natural History 3.85, on the colony.'],
  'buthrotum-43': ['boundary', 'The land of Buthrotum was measured for settlers, and then its people were promised that no settlers would come. The lines and the promise are both still there.', 'Cicero, Letters to Atticus 16.16A.'],
  'aleria-81': ['boundary', 'Among the Corsi a honeycomb in a tree belongs to whoever found it first, and nobody disputes it. The surveyors have drawn a line past the tree.', 'Diodorus 5.14 on the customs of the island.'],
  'equestris-45': ['boundary', 'The people here burnt their villages in 58, and Caesar sent them home to build them again. They built on the same spots. A path across a new lot may be older than the fire.', 'Caesar, Gallic War 1.5 and 1.28, on the burning and the order to rebuild.'],
  'muranum-132': ['boundary', 'The builder of the road says on his stone that he was the first to make shepherds give way to ploughmen on the public land. He does not say which way they are to go instead.', 'The stone of Polla, CIL I² 638.'],
  'palma-123': ['measure', 'Strabo tells of settlers brought across from Iberia. A familiar grain measure on one shore need not be familiar on the other.', 'Strabo 3.5.1. The early settlement chronology remains uncertain.'],
  'tarraco-218': ['cart', 'Gnaeus Scipio landed at Emporion and wintered at Tarraco. After the army comes ashore the supplies still have to move inland.', 'Livy 21.60–61 on the opening campaign and winter quarters.'],
  'tarraco-197': ['measure', 'Rome divided the Spanish commands between two praetors. At a supply base, small shortages can grow with every handover.', 'Livy 32.28 on the commands in Spain.'],
  'agyrium-73': ['measure', 'Growers at Agyrium faced heavy demands from the tithe collectors. What a household has left to sell depends on who filled the measure.', 'Cicero, Against Verres 2.3.67–74, the prosecution’s account.'],
  'generated-citizen': ['boundary', 'A citizen settler here receives a small lot. Losing a strip beside a path could take a row of vines.', 'Imagined colony. Livy 39.44 describes allotments of six iugera.'],
  'generated-latin': ['boundary', 'The surveyors gave some families larger holdings than others. Both sides of a boundary need access to the road.', 'Imagined colony. In Livy 35.9 horsemen receive twice as much land as foot soldiers.'],
  'generated-guard': ['cart', 'Families settled to watch the coast also have to earn a living. A broken cart can cut the link between the fields and the beach.', 'Imagined coastal colony. Livy 27.38 describes the duties of maritime colonies.'],
  'generated-mature': ['surety', 'Here three generations may trade on the strength of the same family name. A loan can be remembered long after its terms are forgotten.', 'Imagined town. The public contract at Puteoli requires sureties, CIL X 1781.'],
  'generated-caesarian': ['boundary', 'A veteran measures his land from the survey. An older neighbour measures it from the path he took as a boy.', 'Imagined veterans’ colony. Appian, Civil Wars 5.2.12, describes a later dispute over veterans’ allotments.'],
  'generated-post': ['cart', 'The post depends on local carriers. The man who hired them must answer to a commander for late supplies.', 'Imagined Spanish post. Livy 23.48–49 describes supply contracts for the armies in Spain.'],
  'generated-greek': ['measure', 'The tithe is due before a Sicilian grower can count his profit. A little grain lost at every sale soon adds up.', 'Imagined Greek city. Cicero, Against Verres 2.3, is a partisan source on the grain tithe.'],
};

// Historical parallels, never a claim that Roman private law bound every community.
const parallels = {
  wine: ['A fair tasting needs both an open cellar and someone the two men trust.', 'This private bargain follows a model from an Italian farm.'],
  flock: ['A single live lamb can change the price of a whole season’s yield. A milking tally may tell you when it was born.', 'This is a private agreement about the produce of a flock.'],
  tiles: ['A roof can be priced by the tile. The number of corners on the ground tells you little about the amount of work overhead.', 'The parties have borrowed a rule from an Italian building contract.'],
  water: ['A rope can leave as clear a mark as bad mortar. Who was allowed to draw from the tank?', 'The construction method is inferred.'],
  cargo: ['Only the goods sacrificed for the common safety come under the bargain these two men made.', 'This is a private agreement. Local practice at the time is uncertain.'],
  cloaks: ['A soldier can draw clothing from the army and also buy it privately. One charge does not necessarily explain the other.', 'The soldier in the story is a Roman citizen.'],
  tithe: ['Sicilian growers must reckon with the men who bought the right to collect the tenth. Only the private bargain is yours to settle.', 'The clerk and his receipt are imagined.'],
  offering: ['The family decides how to honour its vow. The two of them only ask who should pay for the second casting.', 'Local dedications and customs varied.'],
  boundary: ['A footpath and a cart road are different claims. Ask how wide a passage the witnesses actually remember.', 'The reconstructed Twelve Tables, table VII, give widths for a road.'],
  measure: ['A vessel can be filled level or heaped. Ask who saw the grain struck level at the sale.', 'Cato, On Agriculture 146, specifies whose weights and measures to use in an olive sale.'],
  cart: ['The oxen, wagon and driver can all come from different farms. Who took the risk on this journey?', 'Cato, On Agriculture 10–11, lists teams and carts among the equipment of a farm.'],
  rain: ['Water that has always come that way is nobody’s fault. Look for the mark of a spade.', 'The Twelve Tables already spoke of rainwater that does harm (Digest 40.7.21 pr.).'],
  oxen: ['A beast cannot break the law. Its owner can still be asked to pay for what it did.', 'Digest 9.1.1 traces the rule to the Twelve Tables.'],
  lantern: ['It was dark, and nobody saw it begin. Look for what a whip leaves and a hand does not.', 'This is a private settlement. No court has a part in it.'],
  letters: ['A boy learns his letters from a line that is set for him to copy. The tablets say how often he was there.', 'Quintilian, Education of the Orator 1.1.27, on following letters cut in a board, is later.'],
  trunk: ['The sea is common to everybody. A chest with a mark on it is not.', 'By the later law goods thrown over to lighten a ship still belong to their owner (Digest 14.2.2.8 and 41.1.9.8).'],
  snakes: ['Snakes are fed in many houses, and thought to bring luck. Ask what was said before the money changed hands.', 'Pliny, Natural History 29.72, on snakes kept in houses. Marcus Cato judged that a seller who knew of a fault and kept silent must make it good (Cicero, On Duties 3.66).'],
  surety: ['A friend may answer for a debt. The very words spoken when he agreed to do so could matter.', 'For a later Roman account of verbal guarantees see Gaius, Institutes 3.115–116.'],
};

export const firstHearing = w => openings[w.constitution?.id]?.[0] ?? 'measure';

export function localTestimony(w, kind) {
  const opening = openings[w.constitution?.id];
  const [text, source] = opening?.[0] === kind ? opening.slice(1) : parallels[kind];
  return { text: w.historyMode === 'counterfactual' && opening?.[0] === kind ? 'Historical background · ' + text : text, source };
}

// A second matter grows out of the local occupation or pressure of the opening.
// Later the same people can be involved in other sorts of private business.
const second = {
  'tarracina-329': 'water', 'fregellae-328': 'flock',
  'cosa-197': 'water', 'cosa-218': 'cloaks',
  'fregellae-209': 'cloaks', 'fregellae-177': 'offering',
  'alba-303': 'flock', 'alba-209': 'cloaks', 'alba-167': 'tiles', 'alba-91': 'flock',
  'paestum-273': 'offering', 'paestum-216': 'cloaks',
  'brundisium-244': 'cargo', 'brundisium-200': 'cloaks',
  'placentia-218': 'cloaks', 'placentia-190': 'tiles',
  'aquileia-181': 'tiles', 'aquileia-169': 'cargo',
  'carteia-171': 'cargo', 'ostia-240': 'cargo', 'ostia-240-harbour': 'cargo', 'ostia-218': 'cloaks',
  'puteoli-194': 'cargo', 'puteoli-105': 'tiles', 'narbo-118': 'wine', 'narbo-45': 'tiles',
  'carthage-122': 'water', 'carthage-44': 'tiles', 'corinth-44': 'cargo', 'sinope-45': 'cargo',
  'lugdunum-43': 'tiles', 'luna-177': 'flock', 'copia-193': 'offering', 'copia-72': 'tiles', 'turris-41': 'cargo', 'buthrotum-43': 'water', 'aleria-81': 'flock', 'equestris-45': 'flock', 'muranum-132': 'flock', 'tarraco-218': 'cloaks', 'tarraco-197': 'cargo',
  'palma-123': 'cargo', 'agyrium-73': 'tithe',
  'generated-greek': 'tithe', 'generated-post': 'cloaks', 'generated-guard': 'cargo',
  'generated-caesarian': 'tiles', 'generated-mature': 'wine',
  'generated-citizen': 'water', 'generated-latin': 'flock',
};
const shipping = /^(tarracina|luna|turris|buthrotum|aleria|brundisium|aquileia|carteia|ostia|puteoli|narbo|carthage|corinth|sinope|tarraco|palma|generated-guard)-/;
const votives = /^(luna|copia|buthrotum|aleria|cosa|fregellae|paestum|alba|puteoli|ostia|generated-(citizen|latin|mature))-/;
export const ORIGINAL_HEARINGS = ['boundary', 'measure', 'cart', 'surety'];

/** What came with release 6.1, and where each can arise. A school that asks for a fee is not older than the 230s. */
const LATER = { rain: () => true, oxen: () => true, lantern: () => true, letters: (id, year) => year <= 230, trunk: id => shipping.test(id + '-'), snakes: () => true };

/** Use opening data only. Leaving a matter unanswered through a new year or
 * a change of government must never give it a different answer. The order is that of the older journals; when each is brought to
 * your door is the business of private-matters.js. */
export function hearingList(w) {
  const id = w.constitution.id, year = w.startYearBCE;
  const rural = year > 200 ? ['flock', 'water', 'wine', 'tiles'] : ['tiles', 'wine', 'water', 'flock'];
  const first = firstHearing(w);
  const local = [first, second[id] ?? rural[0]];
  // Anxur has net fishing and beached boats. The cargo hearing assumes a quay with dues.
  if (id !== 'tarracina-329' && shipping.test(id + '-')) local.push('cargo');
  if (id !== 'fregellae-328' && votives.test(id + '-')) local.push('offering');
  if (year <= 218 && year >= 190 && !id.startsWith('generated-greek')) local.push('cloaks');
  if (id === 'generated-greek' || id === 'agyrium-73') local.push('tithe');
  // Interleave rural trades with old creditors, neighbours and carriers.
  const shift = (ORIGINAL_HEARINGS.indexOf(first) + 1) % ORIGINAL_HEARINGS.length;
  for (let i = 0; i < rural.length; i++) {
    local.push(ORIGINAL_HEARINGS[(shift + i) % ORIGINAL_HEARINGS.length], rural[i]);
  }
  return [...new Set(local), ...knows(w, 6.1) ? Object.keys(LATER).filter(k => LATER[k](id, year)) : []];
}
