// What each governed town might set itself in the year in which its campaign opens: a question of that place and time, and
// two aims, each with two measures (public-promise.js). They bind nobody and nothing is forbidden by the other. The
// situations are those of the constitution records; the figures are invented for play.
const aim = (name, ...targets) => Object.freeze([name, ...targets]);
export const AIMS = Object.freeze({
  'ostia-240': ['Whose corn is it at the river mouth?', aim('Store what lands', 'received', 2500, 'grain', 4000), aim('Feed those who carry it', 'distributed', 900, 'fed', 95)],
  'ostia-240-harbour': ['What will the harbour earn?', aim('A quay that pays', 'sold', 250, 'coins', 5000), aim('A sure supply', 'received', 3000, 'fed', 95)],
  'ostia-218': ['A port for a war in Spain', aim('Load the fleet', 'aided', 600, 'grain', 1500), aim('Keep the porters on their feet', 'distributed', 800, 'health', 65)],
  'cosa-218': ['How much can Cosa spare?', aim('Stand by Rome', 'aided', 400, 'population', 600), aim('Keep the farms occupied', 'homes', 3, 'fed', 93)],
  'cosa-197': ['Room for a thousand new colonists', aim('Roofs for the newcomers', 'homes', 4, 'population', 850), aim('Bread for old and new', 'grain', 3000, 'fed', 93)],
  'fregellae-209': ['Whose crossing is the Liris?', aim('Keep the road and the bridge', 'works', 10, 'council', 60), aim('Hold the farms through the war', 'homes', 3, 'fed', 93)],
  'fregellae-177': ['Four thousand families from the hills', aim('Houses for those who stay', 'homes', 5, 'fed', 93), aim('A town worth moving to', 'works', 12, 'people', 65)],
  'alba-303': ['A wall in the country of the Aequi', aim('Live through the winters', 'grain', 3500, 'health', 65), aim('Put up a town', 'works', 12, 'population', 650)],
  'alba-209': ['No more men, no more money', aim('Keep the men at home', 'population', 650, 'fed', 93), aim('Fill the store', 'grain', 4000, 'people', 65)],
  'alba-167': ['A king in the prison', aim('A town that is looked at', 'works', 12, 'council', 65), aim('Guests eat too', 'grain', 4000, 'health', 65)],
  'alba-91': ['With Rome, against the neighbours', aim('Provision a siege', 'grain', 6000, 'health', 65), aim('Hold the town together', 'people', 60, 'council', 60)],
  'paestum-273': ['Among Greeks and Lucanians', aim('Safer ground', 'health', 72, 'fed', 93), aim('Live by the coast', 'sold', 250, 'coins', 4500)],
  'paestum-216': ['Loyal, and alone in the south', aim('Send what was promised', 'aided', 400, 'council', 60), aim('Hold out', 'grain', 4500, 'fed', 90)],
  'brundisium-244': ['The crossing to Greece', aim('Load the merchants', 'sold', 400, 'coins', 5000), aim('Never without a return cargo', 'received', 2000, 'grain', 4000)],
  'brundisium-200': ['An army on the quay', aim('Feed those who sail for Macedon', 'aided', 600, 'grain', 3000), aim('Keep some for the town', 'fed', 93, 'health', 65)],
  'placentia-218': ['A colony that nobody asked for', aim('Bring grain up the river', 'received', 1200, 'grain', 2500), aim('Keep the settlers here', 'population', 600, 'health', 65)],
  'placentia-190': ['The second list of families', aim('Fill the empty houses', 'homes', 5, 'population', 600), aim('Never burn again', 'works', 10, 'grain', 3500)],
  'aquileia-181': ['A town at the edge of the map', aim('Draw families', 'homes', 4, 'population', 625), aim('Begin to trade', 'sold', 200, 'received', 800)],
  'aquileia-169': ['Fifteen hundred more families', aim('Lay out the new lots', 'homes', 5, 'works', 10), aim('Sell to the Alps', 'sold', 300, 'coins', 4500)],
  'tarraco-218': ['The Scipios need supplies', aim('Supply the expedition', 'aided', 500, 'received', 1200), aim('Protect the depot', 'grain', 5000, 'fed', 90)],
  'tarraco-197': ['A new province, and it is rising', aim('Feed the praetor’s army', 'aided', 500, 'received', 1200), aim('A depot that holds', 'grain', 5000, 'health', 65)],
  'puteoli-194': ['Three hundred families and a harbour', aim('Build up the quay', 'works', 12, 'received', 1200), aim('A living for each house', 'homes', 3, 'fed', 93)],
  'puteoli-105': ['Little Delos', aim('Trade with everybody', 'sold', 450, 'coins', 6500), aim('Work let by contract', 'works', 14, 'council', 65)],
  'carteia-171': ['A town for the soldiers’ children', aim('A share for each', 'distributed', 800, 'people', 70), aim('Sell the salted fish', 'sold', 300, 'coins', 4500)],
  'narbo-118': ['A market on the Domitian road', aim('Provision those who pass', 'grain', 4500, 'works', 12), aim('Send wine up the river', 'sold', 350, 'coins', 5500)],
  'narbo-45': ['Veterans of the Tenth', aim('Land and a roof for each', 'homes', 5, 'people', 65), aim('The chief market of Gaul', 'sold', 400, 'received', 1200)],
  'corinth-44': ['A town among ruins', aim('Clear the ruins and build', 'works', 15, 'people', 65), aim('Open both harbours', 'sold', 350, 'population', 650)],
  'carthage-122': ['A colony under a curse', aim('Plant a community', 'homes', 4, 'fed', 93), aim('Be able to stand alone', 'coins', 5500, 'grain', 4000)],
  'carthage-44': ['Carthage, a second time', aim('Fill the streets again', 'homes', 5, 'population', 650), aim('Corn for the ships', 'sold', 350, 'grain', 4500)],
  'palma-123': ['An island that lives by ships', aim('Lay in what the sea brings', 'received', 1800, 'grain', 3500), aim('Pay for the crossings', 'sold', 250, 'coins', 4500)],
  'sinope-45': ['Half of an old city', aim('Live beside the Greeks', 'people', 65, 'council', 65), aim('Fish, timber and red earth', 'sold', 350, 'coins', 5000)],
  'lugdunum-43': ['A city where two rivers meet', aim('Settle the height', 'homes', 4, 'works', 12), aim('Trade on both rivers', 'sold', 300, 'received', 1500)],
  'luna-177': ['A harbour at the edge of a war', aim('Hold the plain', 'homes', 4, 'grain', 4500), aim('A harbour that pays', 'works', 12, 'received', 1200)],
  'copia-193': ['A city too big for its people', aim('Put the old ground to use', 'grain', 5000, 'works', 12), aim('Bring people in', 'population', 640, 'fed', 93)],
  'copia-72': ['A winter with Spartacus', aim('Keep the town fed', 'grain', 4500, 'fed', 93), aim('Keep the town together', 'people', 65, 'council', 65)],
  'turris-41': ['A port between three masters', aim('Corn for whoever comes', 'received', 1200, 'grain', 4000), aim('A town of its own', 'homes', 4, 'works', 12)],
  'buthrotum-43': ['A colony nobody wanted', aim('Live with the townspeople', 'people', 65, 'council', 65), aim('Fish, cattle and the crossing', 'sold', 300, 'coins', 4500)],
  'aleria-81': ['Old soldiers, new farms', aim('Make farmers of them', 'homes', 4, 'grain', 4500), aim('A river port that pays', 'sold', 300, 'works', 12)],
  'equestris-45': ['A horse before every plough', aim('Settle the riders', 'homes', 4, 'grain', 4500), aim('Carry for both ends of the lake', 'sold', 300, 'works', 12)],
  'agyrium-73': ['After the tithe collectors', aim('Keep something back', 'grain', 4500, 'coins', 5000), aim('Let nobody leave his farm', 'distributed', 1000, 'people', 65)],
});
/** A town that nobody planned has the aims of any new colony. */
const ANY_TOWN = Object.freeze(['A town that is still being drawn', aim('Bring in families', 'homes', 4, 'fed', 93), aim('Build what will last', 'works', 10, 'grain', 3000)]);
export const aimsOf = id => AIMS[id] ?? ANY_TOWN;
