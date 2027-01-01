// Towns & trades catalogue (settlementRevision). Pure data: content.js validates against these
// lists and settlement.js layers the definitions onto a new campaign's catalogue. Costs, yields,
// radii and dates are gameplay abstractions; the historical notes say what they rest on.

/** Service roles the settlement rules understand (beyond the base roles and `producer`). */
export const SETTLEMENT_ROLES = Object.freeze(['cistern', 'baths', 'theatre', 'tavern', 'warehouse', 'bakery', 'monument', 'necropolis', 'annex', 'shrine', 'comitium', 'basilica', 'macellum', 'curia', 'wall', 'emporium', 'bridge']);
/** Visuals drawn by the renderers for the new works. */
export const SETTLEMENT_VISUALS = Object.freeze([...SETTLEMENT_ROLES, 'claypit', 'pottery', 'winepress', 'oilpress', 'weaver', 'saltworks', 'tannery', 'armoury', 'garum', 'amphitheatre', 'fountain', 'arch', 'aqueduct', 'porticus', 'school', 'stabulum']);
/** Trade goods: stocks above the warehouse limit spoil. Grapes and olives come from estates. */
export const TRADE_GOODS = Object.freeze(['clay', 'tiles', 'amphorae', 'grapes', 'olives', 'wine', 'oil', 'cloth', 'salt']);
export const COMMODITIES = Object.freeze({
  clay: ['Clay', 'basket'], tiles: ['Roof tiles', 'stack'], amphorae: ['Amphorae', 'jar'],
  grapes: ['Grapes', 'basket'], olives: ['Olives', 'basket'], wine: ['Wine', 'amphora'],
  oil: ['Olive oil', 'amphora'], cloth: ['Woollen cloth', 'bolt'], salt: ['Salt', 'sack'],
});
export const PRICES = Object.freeze({ clay: 1, tiles: 3, amphorae: 3, grapes: 2, olives: 2, wine: 6, oil: 6, cloth: 6, salt: 3 });
/** Perennial crops bear only after establishment (game-compressed years). */
export const PERENNIAL = Object.freeze({ grapes: 720, olives: 1440 });
export const CROPS = Object.freeze({
  grapes: { name: 'Vineyard', commodity: 'grapes', harvestDay: 215, yield: 34 },
  olives: { name: 'Olive grove', commodity: 'olives', harvestDay: 275, yield: 30 },
});

const work = (name, role, visual, cost, timber, stone, days, description, history, extra = {}) =>
  ({ name, cost, timber, stone, days, description, history, placeable: true, role, visual, ...extra });
const producer = (name, visual, cost, timber, stone, days, inputs, outputs, labor, description, history, extra = {}) =>
  work(name, 'producer', visual, cost, timber, stone, days, description, history, { production: { inputs, outputs, labor }, ...extra });

export const BUILDINGS = Object.freeze({
  claypit: producer('Clay pit', 'claypit', 60, 6, 0, 8, {}, { clay: 30 }, 6,
    'Digs 30 clay a month from the river or shore bank. Must stand next to water.',
    'Potters dug clay from alluvial beds; the Tiber valley and coastal lagoons supplied many workshops.', { adjacentTerrain: 'water' }),
  pottery: producer('Potter’s kiln', 'pottery', 140, 20, 25, 18, { clay: 24, timber: 4 }, { amphorae: 16, tiles: 8 }, 8,
    'Fires clay into 16 amphorae and 8 roof tiles a month, burning timber.',
    'Amphorae carried Italian wine and oil across the Mediterranean; kiln sites are among the best-dated Roman remains.'),
  winepress: producer('Wine press', 'winepress', 150, 30, 20, 18, { grapes: 40, amphorae: 12 }, { wine: 36 }, 10,
    'Treads and presses the vintage: 40 grapes and 12 amphorae make 36 measures of wine.',
    'Cato describes press rooms, vats and jars on second-century estates (De agri cultura 18–26).'),
  oilpress: producer('Olive press', 'oilpress', 160, 30, 30, 20, { olives: 40, amphorae: 12 }, { oil: 30 }, 10,
    'Crushes olives in a trapetum and presses the paste: 40 olives and 12 amphorae make 30 measures of oil.',
    'Cato lists the trapetum, lever presses and settling jars of an olive yard (De agri cultura 3, 18–22, 64–69).'),
  weaver: producer('Weavers and fullers', 'weaver', 120, 20, 15, 16, { wool: 20 }, { cloth: 14 }, 8,
    'Spins, weaves and fulls 20 wool into 14 bolts of cloth a month.',
    'Spinning and weaving were household work; urban fullers finished cloth, as the fulleries of Pompeii show.'),
  saltworks: producer('Salt pans', 'saltworks', 90, 10, 10, 12, {}, { salt: 20 }, 6,
    'Evaporates seawater into 20 sacks of salt a month. Coastal towns only, beside the water.',
    'The salt beds at the Tiber mouth were old and valuable; the Via Salaria carried salt inland.', { adjacentTerrain: 'water' }),
  cistern: work('Cistern', 'cistern', 'cistern', 110, 6, 30, 14,
    'Stores rainwater: water for houses within 4 parcels, like a well.',
    'Cosa, on its waterless hill, relied on large rain-fed cisterns.'),
  bakery: work('Mill-bakery', 'bakery', 'bakery', 120, 20, 25, 16,
    'Donkey mills and an oven: bread for houses within 6 parcels; elegant houses insist on it. Available from 171 BCE.',
    'Pliny says Rome had no professional bakers until the war with Perseus (171 BCE); before that bread was baked at home.', { fromYearBCE: 171 }),
  tavern: work('Tavern', 'tavern', 'tavern', 90, 16, 10, 12,
    'Serves wine and hot food to houses within 6 parcels. Uses 2 wine a month.',
    'Cauponae and popinae with counters and jars lined the streets of Roman towns.'),
  baths: work('Public baths', 'baths', 'baths', 420, 60, 90, 45,
    'Bathing for houses within 6 parcels; everyone’s health improves. Burns 3 timber a month. Available from 150 BCE.',
    'Bath suites with heated rooms appear in Italian towns in the second century BCE; Fregellae’s are among the earliest known.',
    { fromYearBCE: 150, materials: { tiles: 30 } }),
  theatre: work('Theatre', 'theatre', 'theatre', 600, 90, 160, 60,
    'Plays at festivals for houses within 10 parcels; common households’ support rises. Available from 120 BCE.',
    'Stone theatres spread through Campania and Latium in the late second century BCE; Rome’s first came only in 55 BCE.',
    { fromYearBCE: 120, materials: { tiles: 40 } }),
  warehouse: work('Warehouse', 'warehouse', 'warehouse', 200, 40, 40, 24,
    'Each warehouse lets the town hold 600 more of every trade good before the surplus spoils.',
    'Horrea stored goods behind thick walls; Ostia’s later warehouses are the best preserved.', { materials: { tiles: 20 } }),
  monument: work('Honorific statue', 'monument', 'monument', 160, 0, 40, 15,
    'A statue for a benefactor: civic pride for houses within 8 parcels; the landed council warms to you.',
    'Towns honoured patrons and magistrates with statues on inscribed bases in the forum.'),
});

/** Geography (settlement-v2): burial ground, the covered parcels of large works, and a generated map. */
export const BUILDINGS_V2 = Object.freeze({
  necropolis: work('Burial ground', 'necropolis', 'necropolis', 80, 4, 20, 10,
    'Tombs along a road outside the town. Without one the priests grow uneasy; with one they are content. Must lie beyond the walls.',
    'The Twelve Tables forbade burial or cremation inside the city; tombs lined the roads out of Roman towns.'),
  annex: { name: 'Part of a large work', cost: 0, timber: 0, stone: 0, days: 0, placeable: false, role: 'annex', visual: 'annex',
    description: 'Covered by the large work next to it.', history: 'Baths, theatres and warehouses filled whole blocks of a town plan.' },
});
/** Civic works (settlement-v5): a crossroads shrine, the assembly steps, the basilica and the provisions market. */
export const BUILDINGS_V5 = Object.freeze({
  compitum: work('Crossroads shrine', 'shrine', 'shrine', 45, 4, 12, 6,
    'A small altar of the Lares where streets meet: a sanctuary for houses within 4 parcels.',
    'Each Roman neighbourhood kept a shrine to the Lares of its crossroads, honoured at the Compitalia every winter.'),
  comitium: work('Comitium', 'comitium', 'comitium', 220, 20, 70, 25,
    'Stepped comitium beside the forum. Each month the least contented faction gains support, up to 70.',
    'Cosa, Paestum, Fregellae and Alba Fucens each built a round, stepped comitium beside the forum, on the model of Rome’s.'),
  basilica: work('Basilica', 'basilica', 'basilica', 520, 60, 120, 50,
    'A roofed hall for courts and business: fees bring a coin a month for every 40 residents. Available from 184 BCE.',
    'Cato built Rome’s first basilica, the Porcia, as censor in 184 BCE (Livy 39.44); Cosa had one by the mid-second century.', { fromYearBCE: 184, materials: { tiles: 30 } }),
  macellum: work('Provisions market', 'macellum', 'macellum', 240, 30, 50, 24,
    'Meat and fish stalls: serves houses within 6 like a market; stall rents bring 3 coins a month for each working pasture or fishery. Available from 179 BCE.',
    'The censors of 179 BCE built Rome a fish market ringed with shops, the beginning of its macellum (Livy 40.51).', { fromYearBCE: 179 }),
});
/** The realm's goods (settlement-v6): the catch, the sauce made from it, hides worked into leather, and arms. */
export const REALM_COMMODITIES = Object.freeze({ fish: ['Fish', 'basket'], garum: ['Fish sauce', 'amphora'], leather: ['Leather', 'bundle'], arms: ['Arms and armour', 'bundle'], copper: ['Copper', 'ingot'], tin: ['Tin', 'ingot'], dye: ['Dyestuffs', 'sack'], amber: ['Amber', 'piece'], bronze: ['Bronze ware', 'piece'], finecloth: ['Dyed cloth', 'bolt'] });
export const REALM_PRICES = Object.freeze({ fish: 2, garum: 8, leather: 4, arms: 9, copper: 10, tin: 14, dye: 9, amber: 20, bronze: 24, finecloth: 20 });
/** What a ware is called: “Roof tiles”, “Fish sauce”; timber, iron and whatever else has no name of its own by its word. */
export const goodName = g => (REALM_COMMODITIES[g] ?? COMMODITIES[g])?.[0] ?? g[0].toUpperCase() + g.slice(1);
/** Industry and civic works of the realm (settlement-v6). */
export const BUILDINGS_V6 = Object.freeze({
  tannery: producer('Tannery', 'tannery', 110, 15, 10, 14, {}, { leather: 12 }, 6,
    'Works the hides of the town’s cattle and sheep into 12 bundles of leather a month. Must stand by water.',
    'Tanneries stank and stood at the edge of town by running water; leather went into shoes, harness, tents and shields.', { adjacentTerrain: 'water' }),
  armoury: producer('Armourer’s workshop', 'armoury', 220, 30, 40, 24, { iron: 4, timber: 2, leather: 4 }, { arms: 6 }, 8,
    'Smiths and leatherworkers make 6 bundles of helmets, shields and spears a month. Each ten bundles in store adds 1 to defence (up to 20).',
    'Scipio set two thousand artisans of New Carthage to making arms for his army (Livy 26.47; Polybius 10.17, 10.20).'),
  garum: producer('Garum vats', 'garum', 130, 15, 30, 16, { fish: 20, salt: 4 }, { garum: 10 }, 6,
    'Salts 20 fish into 10 amphorae of fish sauce a month, a dear export. Must stand by water.',
    'Fish-salting vats lined the shores of the western Mediterranean; garum travelled in amphorae as far as Britain.', { adjacentTerrain: 'water' }),
  foundry: producer('Bronze foundry', 'armoury', 240, 30, 40, 24, { copper: 6, tin: 2, timber: 2 }, { bronze: 8 }, 8,
    'Casts 6 copper and 2 tin, both brought in by trade, into 8 pieces of bronze ware a month: vessels, fittings and votives that sell dear abroad.',
    'Italy had copper but almost no tin, which came by sea through Massalia and Gades. Capua and the Etruscan towns were known for their bronzes (Cato, Agr. 135).'),
  dyeworks: producer('Dyers’ yard', 'tannery', 150, 15, 20, 16, { cloth: 6, dye: 2 }, { finecloth: 6 }, 6,
    'Dyes 6 bolts of woollen cloth with 2 sacks of imported dyestuffs into 6 bolts of dyed cloth a month. Must stand by water.',
    'Dyers worked with madder, saffron and shellfish purple. Tarentum was famous for its purple wool; Plautus lists dyers among the tradesmen who dun a husband (Aulularia 508–522).', { adjacentTerrain: 'water' }),
  capitolium: work('Capitolium', 'temple', 'temple', 760, 90, 240, 80,
    'The great temple of Jupiter, Juno and Minerva on its high podium, a sanctuary like any temple but the mark of a Roman town. Covers four parcels. Available from 200 BCE.',
    'Colonies copied Rome’s Capitoline temple: Minturnae’s temple of Jupiter is recorded in 191 BCE (Livy 36.37) and Cosa’s three-cella Capitolium was built about 150 BCE.', { fromYearBCE: 200, materials: { tiles: 40 } }),
  amphitheatre: work('Amphitheatre', 'theatre', 'amphitheatre', 900, 120, 260, 90,
    'A stone oval for gladiators and beast hunts: serves houses within 10 like a theatre and pleases the people. Covers four parcels. Available from 70 BCE.',
    'Pompeii’s amphitheatre, the oldest in stone, was built about 70 BCE by the colony’s duumvirs; before that, games were held in the forum (Vitruvius 5.1).', { fromYearBCE: 70, materials: { tiles: 20 } }),
  fountain: work('Street fountain', 'cistern', 'fountain', 70, 2, 24, 8,
    'A stone basin at a street corner: water for houses within 4 parcels, like a cistern, on a single small lot. Available from 184 BCE.',
    'Cato as censor in 184 BCE paved the basins of Rome’s public fountains in stone (Livy 39.44); Pompeii’s streets had one every few blocks.', { fromYearBCE: 184 }),
  arch: work('Arch', 'monument', 'arch', 320, 10, 110, 30,
    'A free-standing arch with gilded statues over a street: honours the town like a statue. Available from 196 BCE.',
    'L. Stertinius set up the first recorded arches at Rome in 196 BCE from his Spanish spoils, two in the Forum Boarium and one in the Circus (Livy 33.27).', { fromYearBCE: 196 }),
  ludus: work('Schoolroom', 'monument', 'school', 70, 10, 10, 10,
    'A schoolmaster’s room open to the street, where boys and girls learn letters and sums: civic pride for houses within 8, like a statue.',
    'Livy places a reading school among the shops of the Forum in 449 BCE (3.44.6); Plutarch says Spurius Carvilius first taught for fees, about 230 BCE (Roman Questions 59). A painted frieze from the forum of Pompeii shows a lesson under the colonnade.'),
  stabulum: work('Inn and stable', 'tavern', 'stabulum', 130, 25, 15, 16,
    'Rooms over a stable yard for carters and travellers: serves houses within 6 like a tavern. Uses 2 wine a month.',
    'Inns with stable yards (stabula) stood by the gates of Pompeii, where carts were left outside the town; Horace counts the innkeepers along the Appian Way on his journey to Brundisium (Satires 1.5).'),
  bridge: work('Bridge', 'bridge', 'bridge', 150, 60, 40, 30,
    'A span of timber on stone piers across a river or inlet up to three parcels wide. It carries a road like any other parcel.',
    'Rome’s first bridge, the Sublicius, was of timber without iron. The censors of 179 BCE set stone piers in the Tiber for the Pons Aemilius, and those of 142 added its arches (Livy 40.51).'),
  aqueduct: work('Aqueduct', 'cistern', 'aqueduct', 640, 30, 220, 80,
    'Arches bring a spring to a distribution tower: running water for every house within 12 parcels, three times a cistern’s reach. Available from 130 BCE.',
    'Rome had the Appia from 312 BCE and the Anio Vetus from 272. Among the towns, L. Betilienus Varus gave Aletrium a pressure aqueduct on arches about 130–120 BCE and recorded it on stone (CIL I² 1529).', { fromYearBCE: 130, reach: 12 }),
  porticus: work('Porticus', 'monument', 'porticus', 240, 40, 70, 30,
    'A roofed colonnade along the street: shade, shops and a place to walk. Honours the town like a statue for houses within 8 parcels. Available from 193 BCE.',
    'The aediles of 193 BCE built the Porticus Aemilia and another from the Porta Fontinalis to the altar of Mars (Livy 35.10); colonnades soon framed the fora of the colonies.', { fromYearBCE: 193, materials: { tiles: 20 } }),
  curia: work('Curia', 'curia', 'curia', 260, 40, 70, 30,
    'The curia of the decurions: the landed council gains support (up to 75) and influence at Rome +1 a month.',
    'The colony’s councillors met in a curia beside the forum and comitium, as at Cosa and Paestum.'),
  wall: work('Wall and gate', 'wall', 'wall', 160, 10, 80, 30,
    'A stretch of the town circuit with a gate: defence +8 each, up to five.',
    'Colonies were walled from the start: Cosa’s and Alba Fucens’ polygonal circuits still stand.'),
  emporium: work('Emporium', 'emporium', 'emporium', 300, 40, 60, 30,
    'A trading floor with stores: counts twice for market dues on open routes.',
    'Rome laid out its Emporium on the Tiber below the Aventine in 193 BCE (Livy 35.10).', { materials: { tiles: 20 } }),
});
/** Works that cover 2×2 parcels from settlement-v2 on. */
export const LARGE_WORKS = Object.freeze(['baths', 'theatre', 'warehouse', 'basilica', 'amphitheatre', 'capitolium']);
export const GENERATED_SCENARIO = Object.freeze({ id: 'generated-colony', name: 'A new foundation', startYearBCE: 194,
  geography: 'Generated landscape (fictional; drawn from the world seed)', office: 'duumvir', history: [], climate: 'normal',
  initial: { mapSize: 64, atlasId: 'generated' } });
export const GENERATED_NEIGHBORS = Object.freeze(['Vicus Superior', 'Pagus Silvanus', 'Castellum Novum', 'Forum Vetus']);
/** Approximate coordinates (longitude, latitude) for road and river distances in v2 campaigns. */
export const PLACE_COORDINATES = Object.freeze({
  Ostia: [12.288, 41.756], Roma: [12.483, 41.893], Tibur: [12.798, 41.963], Nomentum: [12.640, 42.033], Ficulea: [12.600, 41.990],
  Laurentum: [12.393, 41.679], Lavinium: [12.481, 41.664], Fregenae: [12.196, 41.855], Ficana: [12.345, 41.787],
  Cosa: [11.285, 42.411], Rusellae: [11.165, 42.828], Vulci: [11.630, 42.419], Tarquinii: [11.791, 42.257], 'Portus Cosanus': [11.290, 42.405], Telamon: [11.155, 42.555],
  // Pleiades representative points via docs/TARRACINA.md. Privernum is
  // an approximate bearing towards its territory after the Roman victory.
  Tarracina: [13.24885, 41.291169], Antium: [12.628995, 41.44795], Fundi: [13.427922, 41.357429],
  Formiae: [13.6035325, 41.2560395], Privernum: [13.1851343, 41.4907686],
  Fregellae: [13.517, 41.553], Aquinum: [13.716, 41.523], Fabrateria: [13.333, 41.567], Frusino: [13.350, 41.640], Sora: [13.613, 41.718],
  Agyrium: [14.522, 37.656], Herbita: [14.390, 37.750], Henna: [14.279, 37.567], Catina: [15.087, 37.502], Syracuse: [15.287, 37.075],
  'Alba Fucens': [13.411, 42.080], Carsioli: [13.050, 42.100], Marruvium: [13.624, 42.004], Amiternum: [13.306, 42.401],
  Paestum: [15.005, 40.421], Velia: [15.155, 40.161], Volcei: [15.330, 40.640], Nuceria: [14.670, 40.745], Neapolis: [14.250, 40.840],
  Placentia: [9.698, 45.053], Cremona: [10.020, 45.135], Clastidium: [9.130, 45.000], Mutina: [10.925, 44.645], Ariminum: [12.568, 44.060],
  Brundisium: [17.943, 40.639], Tarentum: [17.240, 40.470], Uria: [17.660, 40.530], Lupiae: [18.170, 40.350], Apollonia: [19.430, 40.720],
  Aquileia: [13.371, 45.770], Patavium: [11.876, 45.408], Opitergium: [12.494, 45.781], Tergeste: [13.770, 45.650], Altinum: [12.400, 45.550],
  Carteia: [-5.41, 36.18], Gades: [-6.29, 36.53], Malaca: [-4.42, 36.72], Corduba: [-4.78, 37.88], Tingis: [-5.80, 35.78],
  'Narbo Martius': [3.0, 43.18], Tolosa: [1.44, 43.6], Baeterrae: [3.22, 43.34], Ruscino: [2.94, 42.71],
  Corinth: [22.88, 37.91], Sicyon: [22.72, 37.98], Argos: [22.72, 37.63], Athens: [23.73, 37.98], Patrae: [21.73, 38.25],
  Tarraco: [1.258, 41.117], Emporiae: [3.120, 42.135], Ilerda: [0.620, 41.615], Hibera: [0.520, 40.810], Massalia: [5.370, 43.300],
  Puteoli: [14.122, 40.826], Cumae: [14.050, 40.850], Capua: [14.255, 41.085], Liternum: [14.030, 40.920],
  Carthage: [10.323, 36.853], Utica: [10.062, 37.057], Tunes: [10.17, 36.8], 'Hippo Diarrhytus': [9.874, 37.274], Clupea: [11.1, 36.85],
  Palma: [2.65, 39.57], Pollentia: [3.12, 39.85], Ebusus: [1.435, 38.908], Bocchoris: [3.08, 39.9],
  Lugdunum: [4.82, 45.76], Vienna: [4.874, 45.525], Matisco: [4.83, 46.31], Genava: [6.14, 46.2], Bibracte: [4.04, 46.92],
  Luna: [10.017, 44.064], Pisae: [10.4, 43.719], Luca: [10.507, 43.842], Genua: [8.932, 44.406],
  Copia: [16.494, 39.717], Heraclea: [16.67, 40.22], Consentia: [16.254, 39.295], Petelia: [17.051, 39.266],
  'Turris Libisonis': [8.396, 40.837], Carales: [9.11, 39.215], Olbia: [9.5, 40.923], Bosa: [8.498, 40.299], Tibula: [9.189, 41.241],
  Buthrotum: [20.021, 39.746], Phoenice: [20.059, 39.913], Corcyra: [19.907, 39.608], Ambracia: [20.985, 39.161],
  Aleria: [9.51, 42.102], Mariana: [9.496, 42.539], Venicium: [9.175, 42.237], Populonium: [10.49, 42.99],
  Equestris: [6.24, 46.382], Eburodunum: [6.64, 46.783], Vesontio: [6.028, 47.237], Octodurus: [7.074, 46.101],
  Muranum: [16.137, 39.843], Nerulum: [16.04, 39.95], Grumentum: [15.91, 40.285],
  Sinope: [35.15, 42.03], Amisus: [36.33, 41.29], Amastris: [32.38, 41.75], 'Heraclea Pontica': [31.42, 41.28], Amaseia: [35.83, 40.65],
  // Neighbours that a town had in older campaigns: Graviscae was only founded in 181, Fabrateria was called Vetus after 124, and Ateste lies beyond Patavium.
  Graviscae: [11.703, 42.212], 'Fabrateria Vetus': [13.333, 41.567], Ateste: [11.660, 45.227],
});

/** Comfort steps of a courtyard house: capacity and what lifts it to the next step. */
export const HOUSE_LEVELS = Object.freeze([
  null,
  { name: 'Simple house', capacity: 28 },
  { name: 'Comfortable house', capacity: 34, needs: 'water within 4, a market within 6' },
  { name: 'Prosperous house', capacity: 40, needs: 'a sanctuary within 8, salt, bread (a granary within 8 or a mill-bakery within 6), baths or a tavern within 6, olive oil, 4 roof tiles' },
  { name: 'Elegant house', capacity: 48, needs: 'a theatre within 10 or a statue, arch, porticus or schoolroom within 8, a mill-bakery within 6 once bakers exist, wine, cloth, 4 roof tiles' },
]);
/** Monthly goods per house at each level. */
export const HOUSE_GOODS = Object.freeze([null, {}, {}, { salt: 1, oil: 1 }, { salt: 1, oil: 1, wine: 2, cloth: 1 }]);
/** Works that serve the houses round them in the same way: either of a pair will do. */
const SERVICE_GROUPS = Object.freeze([['well', 'cistern'], ['market', 'macellum'], ['temple', 'shrine'], ['granary', 'bakery'], ['baths', 'tavern'], ['theatre', 'monument']]);
/** Works of which a town has one. */
export const ONCE = Object.freeze(['comitium', 'curia', 'capitolium']);
/** Towns whose forum was laid out round a stepped comitium with the council house behind it (excavated at Cosa, Alba Fucens and Fregellae): they have theirs. */
export const COMITIUM_FORUM = Object.freeze(['cosa', 'alba-fucens', 'fregellae']);
/** Whether the town has its one comitium, council house or capitol, built or begun, or laid out with its forum. */
export const hasOne = (w, building) => w.map.tiles.some(t => t.building?.type === building) || ['comitium', 'curia'].includes(building) && w.options?.scenario !== 'fregellae-328' && COMITIUM_FORUM.includes(w.geography?.placeId);
export const serviceGroup = role => SERVICE_GROUPS.find(g => g.includes(role));
/** How far a work serves the houses round it, in parcels. */
export const reachOf = d => d.reach ?? RADIUS[['well', 'cistern'].includes(d.role) ? 'water' : d.role] ?? 0;
export const RADIUS = Object.freeze({ water: 4, market: 6, temple: 8, bakery: 6, granary: 8, baths: 6, tavern: 6, theatre: 10, monument: 8, shrine: 4, macellum: 6 });
