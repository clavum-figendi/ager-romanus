// The town registry: one entry per authored frontier campaign. Both cores read it (the Rust core
// through core-data.json), so a town's legal status, geography, map, chronicle hooks and
// presentation live in one place. Dates and figures cite the sources in `sources`; maps follow each
// site's known form, while street grids, houses and estates are gameplay layouts.
//
// Sim fields: hazards (dangers the country is known for: quake, flood, tempest, locusts), eras (later openings), harbour ({ at: [lon, lat], via: sea-lane waypoints }, for days at sea to the distant markets), office, profile (institutional profile), italy, coastal, navigation, romeDays, fever
// (0–2 malaria exposure), herds [pigs, goats, poultry], neighbors, start, climate, initial, routes
// ([type, capacity, travelDays] for routes 4–7), map (an atlas id whose maker is hand-written, or a
// declarative spec read by siteMap in frontier-maps.js and frontier_maps.rs).
// No imports: the map, content and rules modules all read this registry, so it must load first.
import { charterOf } from './founding.js';
const deepFreeze = v => { if (v && typeof v === 'object') { Object.values(v).forEach(deepFreeze); Object.freeze(v); } return v; };

const latin = 'Latin colonial magistracy';
export const TOWNS = deepFreeze({
  'cosa-218': {
    hazards: ['tempest'],
    eras: [{ start: 197, name: 'The colony reinforced', blurb: 'The war with Hannibal is won and Cosa is short of men. The senate has granted a thousand new colonists.', peoples: [['hostile', 25], ['tributary', 15]] }],
    harbour: { at: [11.29, 42.41], via: ['corsica', 'tyrrhenian'] },
    peoples: [{ name: 'Ligurians', from: 'sea', strength: 30, stance: 'hostile' }, { name: 'Etruscans of the Albegna', from: 0, strength: 15, stance: 'tributary', subject: true }],
    town: 'Cosa', place: 'cosa', atlas: 'cosa-arx', founded: 273, start: 218,
    innerWater: 'Lagoon',
    // The rival houses: the Sestii, whose amphorae stamped SES carried Cosa's wine (Manacorda); the others are invented.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    houses: [['Publius Sestius', 'wine', 'colonist'], ['Gaius Volusius', 'grain', 'colonist'], ['Lucius Titius', 'wool', 'colonist'], ['Gnaeus Fulcinius', 'fish', 'colonist'], ['Aulus Caesius', 'amphorae', 'colonist'], ['Titus Sulpicius', 'oil', 'colonist']],
    name: 'Cosa · Tyrrhenian headland', geography: 'Cosa and Portus Cosanus · Etruria',
    office: 'cosa-magistracy', officeName: latin, profile: 'latin-colony', italy: true, coastal: true, navigation: 'coastal', romeDays: 5, fever: 1,
    herds: [60, 20, 180], neighbors: ['Rusellae', 'Vulci', 'Graviscae', 'Portus Cosanus'], climate: 'dry',
    initial: { treasury: 3800, grain: 3500 }, routes: [['road', 620, 6], ['road', 680, 8], ['road', 740, 10], ['sea', 1250, 7]],
    source: 'https://www.cosaexcavations.org/welcome', authority: 'Cosa Excavations',
    interpretation: 'A Latin colony on the Tyrrhenian coast, with a hilltop town and coastal approach.',
  },
  'fregellae-209': {
    hazards: ['quake', 'flood'],
    eras: [{ start: 177, name: 'Four thousand families', blurb: 'Samnites and Paelignians have moved to Fregellae in their thousands, and their own towns complain at Rome that they cannot fill their levies.', peoples: [['friendly', 30], ['ally', 15], ['friendly', 20]] }],
    peoples: [{ name: 'Samnites', from: 0, strength: 40, stance: 'truce' }, { name: 'Volsci', from: 1, strength: 15, stance: 'ally', subject: true }, { name: 'Hernici', from: 2, strength: 20, stance: 'friendly' }],
    town: 'Fregellae', place: 'fregellae', atlas: 'fregellae-plateau', founded: 328, start: 209,
    // The rival houses: Marcus Sextilius spoke for the eighteen loyal colonies in 209 (Livy 27.10.3); Lucius Papirius of Fregellae was an orator (Cicero, Brutus 170); Q. Numitorius Pullus opened the gates in 125.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    houses: [['Marcus Sextilius', 'grain', 'colonist'], ['Lucius Papirius', 'wool', 'colonist'], ['Quintus Numitorius', 'wine', 'colonist'], ['Gaius Vettius', 'cloth', 'colonist'], ['Publius Ovius', 'iron', 'native'], ['Titus Pontius', 'wool', 'native']],
    name: 'Fregellae · The Liris crossing', geography: 'Fregellae and the Liris–Sacco confluence · Latium',
    office: 'fregellae-magistracy', officeName: latin, profile: 'latin-colony', italy: true, coastal: false, navigation: 'inland', romeDays: 4, fever: 0,
    herds: [40, 30, 160], neighbors: ['Aquinum', 'Fabrateria Vetus', 'Frusino', 'Sora'], climate: 'normal',
    initial: { treasury: 2850, grain: 4200 }, routes: [['road', 620, 6], ['road', 680, 8], ['road', 740, 10], ['road', 800, 12]],
    source: 'https://www.sifcultura.it/museo-archeologico-a-maiuri-di-ceprano/', authority: 'Museo Archeologico A. Maiuri',
    interpretation: 'A Latin colony established in 328 BCE on a plateau near the Liris–Sacco confluence.',
  },
  'alba-fucens-303': {
    hazards: ['quake'],
    eras: [{ start: 209, name: 'The twelve colonies', blurb: 'Ten years into the war with Hannibal, Alba is one of twelve Latin colonies that tell the consuls they have no more men or money to give.', peoples: [['friendly', 20], ['ally', 30], ['friendly', 25]] }, { start: 167, name: 'A king in custody', blurb: 'Macedon has fallen at Pydna. The senate sends King Perseus and his son to be held at Alba.', peoples: [['friendly', 15], ['ally', 30], ['ally', 25]] }, { start: 91, name: 'The Italian war', blurb: 'The allies have risen for the citizenship Rome refused them. The Marsi are in arms all round the lake, and Alba, a Latin colony in their midst, is about to be besieged (Livy, Periochae 72).', peoples: [['friendly', 15], ['hostile', 70], ['hostile', 40]] }],
    town: 'Alba Fucens', place: 'alba-fucens', atlas: 'alba-heights', founded: 303, start: 303,
    // The broad water is the Fucine lake, drained only under Claudius (Suetonius, Claud. 20).
    openWater: 'Lake Fucinus',
    // The rival houses: invented, with names of the central Apennines.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    // Poppaedius is the family of the Marsian leader in the Social War.
    houses: [['Gaius Vettius', 'wool', 'colonist'], ['Numerius Obellius', 'grain', 'colonist'], ['Titus Aufidius', 'iron', 'colonist'], ['Lucius Pacuvius', 'fish', 'colonist'], ['Sextus Herius', 'wool', 'native'], ['Quintus Poppaedius', 'grain', 'native']],
    name: 'Alba Fucens · Among the Aequi', geography: 'Alba Fucens above the Fucine Lake · the Marsic frontier',
    office: 'alba-magistracy', officeName: latin, profile: 'latin-colony', italy: true, coastal: false, navigation: 'inland', romeDays: 4, fever: 0,
    herds: [30, 70, 140], neighbors: ['Carsioli', 'Marruvium', 'Sora', 'Roma'], climate: 'wet',
    initial: { treasury: 2600, grain: 3800, timber: 600, stone: 300 }, routes: [['road', 480, 8], ['road', 520, 7], ['road', 500, 9], ['road', 560, 6]],
    source: 'https://www.perseus.tufts.edu/hopper/text?doc=Liv.+10.1', authority: 'Livy 10.1',
    interpretation: 'Six thousand colonists sent to a height among the Aequi in 303 BCE, beside the Fucine Lake.',
    map: { town: [27, 24], ops: [
      ['blob', 'water', 50, 53, 19, 11, 0], ['blob', 'water', 59, 42, 6, 5, 0],
      ['blob', 'hill', 8, 6, 12, 8, 1], ['blob', 'hill', 44, 8, 9, 6, 1], ['blob', 'hill', 4, 40, 6, 14, 1],
      ['blob', 'forest', 8, 4, 11, 6, 1], ['blob', 'forest', 46, 6, 8, 4, 1], ['rect', 'forest', 0, 0, 63, 2, 0],
      ['rect', 'field', 30, 33, 46, 44, .9], ['rect', 'field', 8, 30, 20, 38, .9], ['rect', 'field', 50, 18, 62, 32, .8],
      ['hilltown', 9, 4, [[15, 18], [40, 20], [25, 37]], [6, 2, 3, 4], 1.4],
      // The town lies on a saddle between its three hills: San Pietro to the west, Pettorino to the north-east, San Nicola to the south.
      ['blob', 'hill', 19, 19, 3.2, 2.6, .6], ['blob', 'hill', 35, 16, 3.2, 2.6, .6], ['blob', 'hill', 30, 32, 3, 2.2, .6],
      ['blob', 'hill', 20, 18, 2.5, 2, 0], ['blob', 'hill', 34, 17, 2.5, 2, 0],
      ['core', [-1, 0], [-7, -6, 'hill'], [1, 0], [-1, 4], [3, 0]], ['put', 34, 17, 'temple', 'sacred', 'hill'],
      ['lane', 0, 17, 15, 18], ['lane', 40, 20, 63, 26], ['lane', 25, 37, 31, 47], ['lane', 31, 47, 14, 50], ['lane', 31, 46, 35, 46], ['put', 35, 47, 'landing'],
      ['farms', 32, 35, 5, 5], ['estates', 0, 18, 63, 50],
    ] },
    title: { region: 'Marsic frontier · central Apennines', at: [13.411, 42.080], icon: 'mountain', label: 'right',  tags: [['shield', 'Hill colony'], ['sheep', 'Upland flocks'], ['water', 'Fucine Lake']],
      blurb: 'Six thousand settlers on a height among the Aequi, a thousand metres up. Long winters, flocks and a hostile frontier.' },
    briefing: [['shield', 'Hold the heights', 'Alba stands among the Aequi, whom Rome has just defeated. Walls and a watch keep the frontier.'], ['sheep', 'Live off the uplands', 'Flocks on the mountain pastures and grain round the lake shore feed the town through long winters.'], ['road', 'Keep the road open', 'One road leads west to Rome over the passes. Snow and raiders can close it.']],
    landscape: { scenery: ['lake', 'snow'], name: 'Alba Fucens · Fucine basin', landform: 'Apennine height · lake basin', waterLabel: 'Fucine Lake', sanctuary: 'Hilltop sanctuary', clusters: ['Hill farms', 'Lake-shore fields', 'Mountain pastures', 'Pass farmsteads'], palette: { land: '#93a07a', roof: '#9c6145', water: '#6f98a3' }, caption: 'Alba Fucens on its three hills above the Fucine Lake, with mountain pastures behind.' },
    region: { bounds: [12.75, 41.65, 14.15, 42.5], rivers: [[[13.15, 42.17], [13.07, 42.11], [13.0, 42.05]]], riverNames: [['Tolenus', 13.06, 42.13]], seas: [], lakes: [['Lacus Fucinus', 13.535, 41.995, .08, .049]], peaks: [['Mons Velinus', 13.39, 42.15, 2], ['Mons Sirente', 13.57, 42.13, 1]] },
    lessons: { years: 4, goals: [['residents', 650], ['fed', 85], ['works', ['tower', 'pasture']], ['reserve', 2500]] },
    patron: 'Gaius Junius', icon: 'mountain', folk: 'Aequi',
    peoples: [{ name: 'Aequi', from: 0, strength: 45, stance: 'hostile' }, { name: 'Marsi', from: 1, strength: 35, stance: 'friendly' }, { name: 'Vestini', from: 2, strength: 25, stance: 'friendly' }],
  },
  'paestum-273': {
    hazards: ['quake', 'flood', 'locusts'],
    eras: [{ start: 216, name: 'After Cannae', blurb: 'Hannibal has destroyed the army at Cannae and half the south has gone over to him. Paestum holds; before the battle it had sent the senate its golden bowls.', peoples: [['hostile', 45], ['tributary', 15]] }],
    harbour: { at: [15.005, 40.421], via: ['campania'] },
    town: 'Paestum', place: 'paestum', atlas: 'paestum-plain', founded: 273, start: 273,
    // The rival houses: invented, with Oscan and Latin names.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    houses: [['Lucius Statius', 'oil', 'native'], ['Gaius Herennius', 'wine', 'native'], ['Marcus Calpurnius', 'grain', 'colonist'], ['Gnaeus Cocceius', 'amphorae', 'colonist'], ['Decimus Licinius', 'oil', 'colonist'], ['Sextus Flavius', 'wine', 'colonist']],
    name: 'Paestum · Poseidonia made Latin', geography: 'Paestum on the Silarus plain · Lucania',
    office: 'paestum-magistracy', officeName: latin, profile: 'latin-colony', italy: true, coastal: true, navigation: 'coastal', romeDays: 10, fever: 1,
    herds: [45, 30, 170], neighbors: ['Velia', 'Volcei', 'Nuceria', 'Neapolis'], climate: 'dry',
    initial: { treasury: 3600, grain: 4200, stone: 260 }, routes: [['road', 600, 8], ['road', 560, 9], ['road', 640, 7], ['sea', 1300, 6]],
    source: 'https://pleiades.stoa.org/places/442733', authority: 'Pleiades · Poseidonia/Paestum',
    interpretation: 'A Latin colony founded in 273 BCE in the Greek city of Poseidonia, whose Doric temples still stand.',
    map: { town: [30, 30], ops: [
      ['sea', 'w', 7, 1.5, 9, 0], ['blob', 'water', 12, 46, 5, 3, 0], ['river', 'x', 47, -.12, 1.5, 8, 2],
      ['blob', 'forest', 58, 8, 8, 9, 1], ['rect', 'forest', 56, 0, 63, 63, 0], ['blob', 'hill', 59, 22, 4, 6, 1],
      ['rect', 'field', 14, 4, 50, 18, .8], ['rect', 'field', 40, 22, 54, 42, .8], ['rect', 'field', 14, 50, 50, 60, .9],
      ['grid', [[16, 30], [44, 32], [30, 18], [30, 42]], [6, 2, 3, 7]],
      ['core', [0, 0], [2, -4], [-2, 0], [0, 4], [2, 2]],
      ['put', 28, 37, 'temple', 'sacred'], ['put', 28, 39, 'temple', 'sacred'], ['put', 31, 23, 'temple', 'sacred'],
      ['lane', 16, 30, 9, 31], ['lane', 44, 32, 63, 34], ['lane', 30, 18, 30, 0], ['lane', 30, 42, 26, 46],
      ['put', 8, 31, 'landing'], ['farms', 18, 8, 9, 5], ['estates', 12, 0, 56, 63],
    ] },
    title: { region: 'Lucania · Gulf of Poseidonia', at: [15.005, 40.421], icon: 'temple', label: 'left',  tags: [['temple', 'Greek temples'], ['people', 'Greeks & Latins'], ['landing', 'Coastal trade']],
      blurb: 'A Latin colony planted in an old Greek city. Doric temples, Greek neighbours and a marshy coastal plain.' },
    briefing: [['temple', 'Inherit a Greek city', 'Poseidonia’s great Doric temples still stand. Latin colonists now share the town with its Greek and Lucanian families.'], ['landing', 'Trade by sea', 'The gulf links Paestum to Velia and Neapolis. Ships carry grain, oil and wine along the coast.'], ['grain', 'Drain and farm the plain', 'The Silarus plain is fertile, but standing water near the shore breeds fever.']],
    landscape: { scenery: ['temples'], name: 'Paestum · Silarus plain', landform: 'Coastal plain · travertine shelf', waterLabel: 'Gulf of Poseidonia', sanctuary: 'Temple of Hera', clusters: ['Plain farms', 'Shore pastures', 'Terrace farms', 'River farmsteads'], palette: { land: '#a9a575', roof: '#b06a4c', water: '#5e95a1' }, caption: 'Paestum on its plain by the sea: the old Greek temples, a new Latin forum and farms to the hills.' },
    region: { bounds: [14.45, 40.05, 15.75, 40.95], rivers: [[[15.32, 40.68], [15.18, 40.6], [15.06, 40.51], [14.98, 40.47]], [[15.25, 40.45], [15.12, 40.43], [15.0, 40.42]]], riverNames: [['Silarus', 15.14, 40.57], ['Capodifiume', 15.12, 40.42]], seas: [['Sinus Paestanus', 14.75, 40.4]], peaks: [['Mons Alburnus', 15.3, 40.52, 2], ['Mons Calpazio', 15.1, 40.37, 1]] },
    lessons: { years: 4, goals: [['residents', 650], ['fed', 85], ['works', ['harbor', 'clinic']], ['reserve', 3000]] },
    patron: 'Gnaeus Fulvius', icon: 'temple', folk: 'Greeks and Lucanians',
    peoples: [{ name: 'Lucanians', from: 1, strength: 40, stance: 'truce' }, { name: 'Picentini', from: 2, strength: 15, stance: 'tributary', subject: true }],
  },
  'placentia-218': {
    hazards: ['flood'],
    eras: [{ start: 190, name: 'Six thousand families', blurb: 'War and plague have emptied Placentia and Cremona. The senate enrols six thousand families to refill them, a year after the Boii surrendered.', peoples: [['truce', 25], ['truce', 35], ['friendly', 15], ['ally', 40]] }],
    town: 'Placentia', place: 'placentia', atlas: 'placentia-padus', founded: 218, start: 218,
    // The broad water is the Po (Padus), on whose bank the colony stood (Polybius 3.40).
    openWater: 'The Padus',
    // The rival houses: invented.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    houses: [['Marcus Atilius', 'grain', 'colonist'], ['Gaius Sempronius', 'wool', 'colonist'], ['Lucius Valerius', 'grain', 'colonist'], ['Publius Mucius', 'cloth', 'colonist'], ['Gnaeus Terentius', 'wool', 'colonist'], ['Aulus Plautius', 'grain', 'colonist']],
    name: 'Placentia · The Po frontier, 218 BCE', geography: 'Placentia on the Padus by the Trebia · Cisalpine Gaul',
    office: 'placentia-magistracy', officeName: latin, profile: 'latin-colony', italy: true, coastal: false, navigation: 'fluvial', romeDays: 17, fever: 1,
    herds: [70, 15, 160], neighbors: ['Cremona', 'Clastidium', 'Mutina', 'Ariminum'], climate: 'wet',
    initial: { treasury: 2400, grain: 3000, timber: 500 }, routes: [['road', 520, 4], ['road', 480, 5], ['road', 460, 9], ['river', 1400, 6]],
    source: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Polybius/3*.html', authority: 'Polybius 3.40',
    interpretation: 'Founded on the Po in 218 BCE with six thousand settlers, months before Hannibal crossed the Alps.',
    map: { town: [30, 30], ops: [
      ['river', 'x', 7, .04, 2, 11, 3], ['river', 'y', 9, .05, 2.5, 7, 2, 10],
      ['rect', 'forest', 0, 10, 63, 13, .4], ['blob', 'forest', 10, 50, 7, 6, 1], ['blob', 'forest', 54, 52, 8, 6, 1],
      ['rect', 'field', 14, 16, 62, 24, .9], ['rect', 'field', 40, 36, 62, 50, .9], ['rect', 'field', 14, 40, 34, 58, .9],
      ['blob', 'hill', 40, 61, 14, 4, 1],
      ['grid', [[16, 30], [44, 28], [30, 14], [30, 42]], [4, 4, 4, 4]],
      ['core', [-1, 0], [1, -4], [1, 0], [-1, 4], [3, 2]], ['put', 21, 21, 'tower'], ['put', 39, 21, 'tower'],
      ['lane', 16, 30, 12, 30], ['lane', 44, 28, 63, 30], ['lane', 30, 42, 30, 63], ['lane', 30, 14, 30, 12],
      ['put', 31, 12, 'landing'], ['farms', 18, 18, 8, 4], ['estates', 12, 14, 63, 60],
    ] },
    title: { region: 'Cisalpine Gaul · river Padus', at: [9.698, 45.053], icon: 'military', label: 'right',  tags: [['military', 'Frontier at war'], ['landing', 'River port'], ['grain', 'Po plain']],
      blurb: 'Six thousand colonists on the Po, months before Hannibal comes over the Alps. The Boii are already in arms.' },
    briefing: [['military', 'Survive the first year', 'The Boii have attacked the land commissioners. Hannibal is crossing the Alps, and the consul’s army will fight beside the town.'], ['landing', 'Hold the river', 'The Padus brings grain upstream when the roads are closed. Keep the landing working.'], ['grain', 'Clear the plain', 'The plain is rich but wet and wooded. Every field cleared feeds the garrison.']],
    landscape: { scenery: ['camp'], name: 'Placentia · Po plain', landform: 'River plain · Trebia confluence', waterLabel: 'Padus and Trebia', sanctuary: 'Riverside shrine', clusters: ['Riverside farms', 'Plain grainlands', 'Woodland clearings', 'Trebia meadows'], palette: { land: '#93a274', roof: '#a6644a', water: '#6d9aa6' }, caption: 'Placentia on the Po plain where the Trebia comes in: a new grid of streets in cleared woodland.' },
    region: { bounds: [9.0, 44.6, 10.5, 45.45], rivers: [[[9.0, 45.13], [9.4, 45.12], [9.7, 45.07], [10.0, 45.11], [10.5, 45.0]], [[9.45, 44.75], [9.55, 44.9], [9.63, 45.05]]], riverNames: [['Padus', 10.1, 45.1], ['Trebia', 9.52, 44.84]], seas: [], peaks: [['Appenninus', 9.55, 44.68, 2]] },
    lessons: { years: 3, goals: [['residents', 600], ['fed', 80], ['works', ['barracks', 'clinic']], ['reserve', 2000]] },
    patron: 'Gaius Lutatius', icon: 'military', folk: 'Boii and Insubres',
    peoples: [{ name: 'Boii', from: 2, strength: 60, stance: 'hostile' }, { name: 'Insubres', from: 1, strength: 55, stance: 'hostile' }, { name: 'Anares', from: 1, strength: 15, stance: 'friendly', subject: true }, { name: 'Cenomani', from: 0, strength: 40, stance: 'ally' }],
  },
  'brundisium-244': {
    hazards: ['tempest', 'locusts'],
    eras: [{ start: 200, name: 'The gate to the East', blurb: 'Rome declares war on Philip of Macedon. The consul’s army and fleet cross from Brundisium.', peoples: [['friendly', 20], ['truce', 25], ['tributary', 15]] }],
    harbour: { at: [17.943, 40.639], via: ['otranto'] },
    town: 'Brundisium', place: 'brundisium', atlas: 'brundisium-harbour', founded: 244, start: 244,
    innerWater: 'Harbour',
    // The rival houses: the Laenii of Brundisium were Cicero's hosts (Pro Plancio 97); the others are invented.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    houses: [['Marcus Laenius', 'wine', 'colonist'], ['Gaius Annaeus', 'oil', 'colonist'], ['Lucius Ennius', 'amphorae', 'native'], ['Publius Rufrius', 'fish', 'colonist'], ['Quintus Blattius', 'salt', 'native'], ['Gnaeus Plotius', 'wine', 'colonist']],
    name: 'Brundisium · Gateway to Greece', geography: 'Brundisium and its double harbour · Calabria',
    office: 'brundisium-magistracy', officeName: latin, profile: 'latin-colony', italy: true, coastal: true, navigation: 'coastal', romeDays: 18, fever: 0,
    herds: [40, 35, 190], neighbors: ['Tarentum', 'Uria', 'Lupiae', 'Apollonia'], climate: 'dry',
    initial: { treasury: 3400, grain: 3600, timber: 300 }, routes: [['road', 640, 6], ['road', 560, 3], ['sea', 1000, 4], ['sea', 1500, 5]],
    source: 'https://pleiades.stoa.org/places/442509', authority: 'Pleiades · Brundisium/Brentesion',
    interpretation: 'A Latin colony founded in 244 BCE at the Adriatic harbour, the crossing to Greece and Illyria.',
    map: { town: [30, 30], ops: [
      ['sea', 'e', 54, 1.5, 8, 0], ['blob', 'water', 34, 18, 22, 2.6, 0], ['blob', 'water', 34, 42, 22, 2.6, 0], ['blob', 'water', 54, 30, 4, 10, 0],
      ['rect', 'forest', 0, 0, 10, 63, .5], ['blob', 'hill', 4, 56, 6, 5, 1],
      ['rect', 'field', 10, 2, 50, 13, .8], ['rect', 'field', 10, 48, 50, 61, .8], ['rect', 'field', 10, 22, 18, 38, .9],
      ['grid', [[20, 30], [42, 30], [30, 24], [30, 36]], [5, 2, 3, 3]],
      ['core', [-1, 0], [1, -4], [1, 0], [-1, 4], [3, 2]],
      ['lane', 20, 30, 0, 30], ['lane', 6, 30, 6, 4], ['lane', 6, 30, 6, 58], ['lane', 42, 30, 42, 22], ['lane', 42, 30, 42, 38],
      ['put', 42, 21, 'landing'], ['put', 42, 39, 'landing'], ['farms', 14, 4, 10, 5], ['estates', 10, 0, 52, 63],
    ] },
    title: { region: 'Calabria · Adriatic', at: [17.943, 40.639], icon: 'harbor', label: 'below-left',  tags: [['harbor', 'Double harbour'], ['amphora', 'Greek trade'], ['military', 'Fleet base']],
      blurb: 'The finest harbour of the Adriatic, Rome’s crossing to Greece. Fleets, merchants and the end of the First Punic War.' },
    briefing: [['harbor', 'Run the harbour', 'Two arms of the sea shelter ships on both sides of the town. Merchants come from Greece and Illyria.'], ['military', 'Serve the fleet', 'Rome is finishing its long war with Carthage at sea. Ships put in for timber, grain and crews.'], ['grain', 'Farm a dry land', 'Calabria is flat and dry. Keep a reserve when the rains fail.']],
    landscape: { scenery: ['harbour'], name: 'Brundisium · Calabrian shore', landform: 'Harbour peninsula · coastal plain', waterLabel: 'Adriatic and the inner harbour', sanctuary: 'Harbour shrine', clusters: ['Harbour farms', 'Plain farms', 'Coastal grainlands', 'Inland farmsteads'], palette: { land: '#b0a777', roof: '#b36d4c', water: '#4f8fa4' }, caption: 'Brundisium between the two arms of its harbour, looking out to the Adriatic.' },
    region: { bounds: [17.2, 40.2, 18.6, 41.0], rivers: [], riverNames: [], seas: [['Mare Hadriaticum', 18.25, 40.8]], peaks: [] },
    lessons: { years: 4, goals: [['residents', 650], ['fed', 85], ['works', ['harbor', 'shipyard']], ['reserve', 3000]] },
    patron: 'Aulus Atilius', icon: 'harbor', folk: 'Messapians',
    peoples: [{ name: 'Messapians', from: 1, strength: 25, stance: 'friendly' }, { name: 'Illyrians', from: 'sea', strength: 35, stance: 'hostile' }, { name: 'Sallentini', from: 2, strength: 15, stance: 'tributary', subject: true }],
  },
  'aquileia-181': {
    hazards: ['quake', 'flood'],
    eras: [{ start: 169, name: 'Fifteen hundred families', blurb: 'The colony’s envoys have told the senate that it is weak and unwalled among Istrians and Illyrians. Fifteen hundred families are enrolled to strengthen it.', peoples: [['tributary', 25], ['friendly', 30], ['friendly', 20], ['hostile', 40]] }],
    harbour: { at: [13.371, 45.77], via: ['histria'] },
    town: 'Aquileia', place: 'aquileia', atlas: 'aquileia-lagoon', founded: 181, start: 181,
    innerWater: 'Lagoon',
    // The rival houses: the Barbii are the commonest family on Aquileia's inscriptions; the others are invented.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    // The Caesernii, like the Barbii, are among the leading families on Aquileia's inscriptions.
    houses: [['Gaius Barbius', 'wine', 'colonist'], ['Lucius Statius', 'iron', 'colonist'], ['Quintus Etuvius', 'salt', 'colonist'], ['Publius Caesernius', 'iron', 'colonist'], ['Gaius Vibius', 'wool', 'colonist'], ['Titus Annius', 'grain', 'colonist']],
    name: 'Aquileia · The northern march', geography: 'Aquileia on the Natiso by the lagoon · Venetia',
    office: 'aquileia-magistracy', officeName: latin, profile: 'latin-colony', italy: true, coastal: true, navigation: 'fluvial', romeDays: 22, fever: 2,
    herds: [60, 25, 170], neighbors: ['Patavium', 'Ateste', 'Tergeste', 'Altinum'], climate: 'wet',
    initial: { treasury: 2200, grain: 3200, timber: 600 }, routes: [['road', 520, 9], ['road', 480, 11], ['road', 420, 4], ['river', 1200, 6]],
    source: 'https://www.perseus.tufts.edu/hopper/text?doc=Liv.+40.34', authority: 'Livy 40.34',
    interpretation: 'Three thousand Latin colonists sent in 181 BCE to the head of the Adriatic, against Gauls and Istrians.',
    map: { town: [28, 26], ops: [
      ['sea', 's', 55, 1.5, 7, 0], ['rect', 'water', 0, 48, 63, 50, 0], ['river', 'y', 42, .03, 1.5, 9, 2],
      ['blob', 'water', 14, 51, 6, 2, 0], ['blob', 'water', 50, 51, 8, 2, 0],
      ['blob', 'hill', 20, 2, 18, 5, 1], ['blob', 'hill', 54, 4, 12, 6, 1], ['blob', 'forest', 6, 10, 7, 8, 1], ['blob', 'forest', 56, 18, 7, 9, 1],
      ['rect', 'field', 6, 22, 16, 44, .9], ['rect', 'field', 46, 10, 62, 44, .8], ['rect', 'field', 16, 38, 40, 46, .9],
      ['grid', [[14, 26], [41, 24], [28, 12], [28, 38]], [3, 4, 4, 3]],
      ['core', [1, 0], [-1, -4], [-1, 0], [1, 4], [3, 2]], ['put', 21, 19, 'tower'], ['put', 35, 33, 'tower'],
      ['lane', 14, 26, 0, 24], ['lane', 28, 12, 26, 0], ['lane', 28, 38, 28, 47], ['lane', 44, 24, 63, 22], ['lane', 41, 24, 41, 30],
      ['put', 42, 30, 'landing'], ['farms', 18, 39, 7, 4], ['estates', 0, 20, 63, 47],
    ] },
    title: { region: 'Venetia · head of the Adriatic', at: [13.371, 45.770], icon: 'tower', label: 'right',  tags: [['tower', 'Frontier colony'], ['water', 'Lagoon & river'], ['shield', 'Gauls & Istrians']],
      blurb: 'Three thousand settlers at the far edge of Italy. A river port in the lagoon, and Istrians and Alpine Gauls beyond.' },
    briefing: [['tower', 'Guard the march', 'Gauls tried to settle here only two years ago, and the Istrians raid from the east. Towers and a drill ground keep the colony safe.'], ['landing', 'Use the river and lagoon', 'The Natiso links the town to the lagoon and the sea. Grain comes by water.'], ['people', 'Grow or wither', 'The colony is far from Rome and short of men. In 169 BCE it will ask for more settlers.']],
    landscape: { scenery: ['snow', 'camp'], name: 'Aquileia · lagoon plain', landform: 'Alluvial plain · lagoon shore', waterLabel: 'Natiso and the lagoon', sanctuary: 'River shrine', clusters: ['Lagoon farms', 'Natiso meadows', 'Plain grainlands', 'Foothill farmsteads'], palette: { land: '#8fa476', roof: '#a3644b', water: '#6a9aa0' }, caption: 'Aquileia on its river above the lagoon, with the Alpine foothills to the north.' },
    region: { bounds: [12.7, 45.3, 14.1, 46.2], rivers: [[[13.42, 46.15], [13.4, 45.95], [13.37, 45.77], [13.4, 45.66]], [[13.55, 46.1], [13.52, 45.9], [13.55, 45.72]]], riverNames: [['Natiso', 13.35, 45.9], ['Sontius', 13.6, 45.95]], seas: [['Mare Hadriaticum', 13.2, 45.5]], peaks: [['Alpes Iuliae', 13.6, 46.15, 2]] },
    lessons: { years: 4, goals: [['residents', 600], ['fed', 80], ['works', ['barracks', 'clinic']], ['reserve', 2000]] },
    patron: 'Lucius Manlius', icon: 'tower', folk: 'Istrians and Carni',
    peoples: [{ name: 'Istri', from: 2, strength: 45, stance: 'hostile' }, { name: 'Carni', from: 0, strength: 30, stance: 'friendly' }, { name: 'Veneti of the lagoons', from: 1, strength: 20, stance: 'friendly', subject: true, note: 'The Veneti as a people are old allies of Rome. These are their fishing and salt villages inside the colony’s bounds.' }, { name: 'Iapydes', from: 2, strength: 40, stance: 'hostile' }],
  },
  'tarraco-218': {
    hazards: ['tempest'],
    eras: [{ start: 197, name: 'Hither Spain', blurb: 'Rome makes two provinces of Spain and sends a praetor to each. The tribes rise almost at once.', peoples: [['friendly', 30], ['hostile', 45], ['hostile', 35], ['ally', 20]] }],
    harbour: { at: [1.258, 41.117], via: ['iberus'] },
    town: 'Tarraco', place: 'tarraco', atlas: 'tarraco-base', founded: 218, start: 218,
    // The rival houses: invented.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    houses: [['Lucius Cornelius', 'wine', 'colonist'], ['Gnaeus Fulvius', 'oil', 'colonist'], ['Marcus Porcius', 'cloth', 'colonist'], ['Quintus Fabius', 'wine', 'colonist'], ['Gaius Valerius', 'grain', 'colonist'], ['Publius Licinius', 'iron', 'colonist']],
    name: 'Tarraco · The Scipios’ base', geography: 'Tarraco above its anchorage · Hispania Citerior',
    office: 'tarraco-prefecture', officeName: 'Prefect of the garrison', profile: 'appointed-commission', italy: false, coastal: true, navigation: 'coastal', romeDays: 30, fever: 0,
    herds: [50, 50, 160], neighbors: ['Emporiae', 'Ilerda', 'Hibera', 'Massalia'], climate: 'dry',
    initial: { treasury: 3000, grain: 4000, timber: 400, stone: 200 }, routes: [['sea', 1100, 5], ['road', 460, 6], ['road', 520, 5], ['sea', 1300, 9]],
    source: 'https://www.perseus.tufts.edu/hopper/text?doc=Liv.+21.61', authority: 'Livy 21.60–61',
    interpretation: 'The army base of the Scipios from 218 BCE on an Iberian height above the sea, later Pliny’s “work of the Scipios”.',
    map: { town: [32, 26], ops: [
      ['sea', 's', 46, 2, 8, .1], ['river', 'y', 9, .02, 1.5, 8, 2],
      ['blob', 'hill', 56, 10, 9, 12, 1], ['blob', 'forest', 56, 8, 7, 9, 1], ['blob', 'hill', 4, 6, 6, 6, 1], ['rect', 'forest', 14, 0, 50, 3, .5],
      ['rect', 'field', 14, 6, 46, 14, .9], ['rect', 'field', 14, 36, 50, 44, .9], ['rect', 'field', 0, 20, 7, 44, .8],
      ['hilltown', 8, 3, [[18, 20], [46, 22], [34, 37]], [4, 2, 3, 4], 1.2],
      ['core', [1, 0], [-1, -4], [-1, 0], [1, 4], [3, 2]], ['put', 25, 20, 'barracks'], ['put', 40, 32, 'tower'], ['put', 24, 31, 'tower'],
      ['lane', 18, 20, 9, 22], ['lane', 46, 22, 63, 24], ['lane', 34, 37, 37, 43],
      ['put', 37, 44, 'landing'], ['put', 40, 44, 'housing', 'private'], ['put', 42, 44, 'housing', 'private'], ['put', 44, 43, 'housing', 'private'],
      ['farms', 18, 37, 9, 4], ['estates', 0, 4, 63, 45],
    ] },
    title: { region: 'Hispania · Cessetanian coast', at: [1.258, 41.117], icon: 'military', label: 'right',  tags: [['military', 'Army base'], ['amphora', 'Supply by sea'], ['people', 'Iberian neighbours']],
      blurb: 'The Scipios’ base on an Iberian height above the sea. Feed the legions in Spain while Hannibal ravages Italy.' },
    briefing: [['military', 'Supply the legions', 'Gnaeus and Publius Scipio fight Carthage in Spain. Their winter quarters, arsenal and grain depot are yours to run.'], ['amphora', 'Live by the sea', 'Supplies come from Italy and Massalia by sea, and Carthaginian fleets are about.'], ['people', 'Keep the Iberians friendly', 'The Cessetani and their neighbours can be allies or enemies. Pay fairly and they bring grain.']],
    landscape: { scenery: ['camp', 'harbour'], name: 'Tarraco · Cessetanian coast', landform: 'Coastal height · river mouth', waterLabel: 'Mare Balearicum', sanctuary: 'Garrison altar', clusters: ['Iberian farmsteads', 'Coastal grainlands', 'Slope farms', 'River farms'], palette: { land: '#b4a678', roof: '#ae6a47', water: '#4f8ea8' }, caption: 'Tarraco on its height above the anchorage: an Iberian town, a Roman camp and the road along the coast.' },
    region: { bounds: [0.5, 40.7, 2.0, 41.6], rivers: [[[1.13, 41.45], [1.2, 41.3], [1.23, 41.12]], [[0.52, 41.2], [0.6, 41.0], [0.75, 40.8]]], riverNames: [['Tulcis', 1.18, 41.3], ['Iberus', 0.6, 40.95]], seas: [['Mare Balearicum', 1.4, 40.9]], peaks: [['Mons Pratensis', 1.02, 41.37, 1]] },
    lessons: { years: 3, goals: [['residents', 550], ['fed', 85], ['works', ['harbor', 'clinic']], ['reserve', 3000]] },
    patron: 'Gnaeus Cornelius Scipio', icon: 'military', folk: 'Cessetani',
    treaty: true, peoples: [{ name: 'Cessetani', from: 2, strength: 30, stance: 'friendly', subject: true, note: 'The people of Kese, the Iberian town beside which the Scipios made their base.' }, { name: 'Ilergetes', from: 1, strength: 50, stance: 'hostile' }, { name: 'Lacetani', from: 1, strength: 35, stance: 'hostile' }, { name: 'Greeks of Emporion', from: 0, strength: 20, stance: 'ally' }],
  },
  'puteoli-194': {
    hazards: ['quake', 'tempest', 'locusts'],
    eras: [{ start: 105, name: 'Little Delos', blurb: 'Puteoli has become the great harbour of Italy. The duumvirs let a contract for a wall before the temple of Serapis; the Cimbri are loose in Gaul.' }],
    harbour: { at: [14.122, 40.826], via: ['campania'] },
    town: 'Puteoli', place: 'puteoli', atlas: 'puteoli-bay', founded: 194, start: 194,
    // The rival houses: the Granii, merchants of Puteoli (Plutarch, Sulla 37), and the banker Vestorius (Cicero, Att. 4.6); Calpurnius is invented.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    // Marcus Cluvius of Puteoli was a banker whose estate Cicero inherited (Fam. 13.56; Att. 13.46).
    houses: [['Gaius Granius', 'wine', 'colonist'], ['Gaius Vestorius', 'cloth', 'colonist'], ['Marcus Calpurnius', 'oil', 'colonist'], ['Marcus Cluvius', 'amphorae', 'colonist'], ['Lucius Lollius', 'iron', 'colonist'], ['Titus Annius', 'salt', 'colonist']],
    name: 'Puteoli · A citizen port on the bay', geography: 'Puteoli on the Phlegraean shore · Campania',
    office: 'duumvir', officeName: null, profile: 'citizen-colony', italy: true, coastal: true, navigation: 'coastal', romeDays: 7, fever: 0,
    herds: [30, 25, 200], neighbors: ['Cumae', 'Neapolis', 'Capua', 'Liternum'], climate: 'dry',
    initial: { treasury: 4200, grain: 2600, stone: 300 }, routes: [['road', 520, 2], ['sea', 1200, 2], ['road', 600, 3], ['road', 440, 2]],
    source: 'https://www.perseus.tufts.edu/hopper/text?doc=Liv.+34.45', authority: 'Livy 34.45',
    interpretation: 'A citizen colony of three hundred families founded in 194 BCE at the old Greek port of Dikaiarcheia.',
    map: { town: [30, 30], ops: [
      ['sea', 's', 42, 2.5, 9, -.08], ['blob', 'water', 6, 30, 4, 3, 0], ['blob', 'water', 12, 40, 4, 2, 0],
      ['blob', 'hill', 46, 14, 7, 6, 1], ['blob', 'hill', 14, 12, 6, 5, 1], ['blob', 'hill', 58, 34, 6, 8, 1], ['blob', 'forest', 14, 10, 5, 4, 1], ['rect', 'forest', 0, 0, 63, 2, .4],
      ['rect', 'field', 22, 4, 40, 14, .8], ['rect', 'field', 0, 16, 10, 26, .9], ['rect', 'field', 50, 20, 62, 28, .9],
      ['hilltown', 7, 2, [[18, 27], [43, 29], [30, 16]], [3, 2, 3, 3]],
      ['core', [-1, 0], [1, -4], [1, 0], [-1, 4], [3, 2]],
      ['lane', 18, 27, 0, 28], ['lane', 43, 29, 63, 26], ['lane', 30, 16, 30, 0], ['lane', 32, 36, 32, 40],
      ['put', 33, 40, 'landing'], ['farms', 24, 5, 6, 5], ['estates', 0, 3, 63, 40],
    ] },
    title: { region: 'Campania · Bay of Naples', at: [14.122, 40.826], icon: 'amphora', label: 'left',  tags: [['amphora', 'Port of trade'], ['people', 'Roman citizens'], ['mountain', 'Volcanic fields']],
      blurb: 'Three hundred Roman families at an old Greek port on the bay. Their votes count at Rome, and so does their trade.' },
    briefing: [['amphora', 'Make the port pay', 'Ships from Greece, Africa and the East already call here. A quay and warehouses turn passing trade into revenue.'], ['people', 'Vote at Rome', 'The colonists are Roman citizens. Each year the propertied travel to Rome for the elections.'], ['grain', 'Buy your bread', 'The volcanic hills grow vines and little grain. Most food comes by sea.']],
    landscape: { scenery: ['harbour'], name: 'Puteoli · Phlegraean shore', landform: 'Volcanic headland · bay', waterLabel: 'Bay of Puteoli', sanctuary: 'Harbour temple', clusters: ['Crater farms', 'Shore farms', 'Lake-side farms', 'Hill farmsteads'], palette: { land: '#a3a072', roof: '#b4704e', water: '#4d8ea6' }, caption: 'Puteoli on its headland over the bay, with crater hills and vineyards behind.' },
    region: { bounds: [13.75, 40.6, 14.65, 41.15], rivers: [[[14.25, 41.1], [14.12, 41.02], [14.03, 40.98]]], riverNames: [['Clanis', 14.15, 41.04]], seas: [['Sinus Cumanus', 14.15, 40.72]], lakes: [['Lacus Avernus', 14.075, 40.839, .012, .008]], peaks: [['Vesuvius', 14.426, 40.821, 3], ['Gaurus', 14.09, 40.86, 1]] },
    lessons: { years: 4, goals: [['residents', 600], ['fed', 85], ['works', ['harbor', 'warehouse']], ['reserve', 4000]] },
    patron: 'Quintus Minucius Thermus', icon: 'amphora', folk: 'Campanians and Greeks',
    peoples: [{ name: 'Greeks of Neapolis', from: 1, strength: 30, stance: 'ally' }],
  },
  'carteia-171': {
    hazards: ['tempest', 'locusts'],
    harbour: { at: [-5.41, 36.18], via: ['pillars'] },
    town: 'Carteia', place: 'carteia', atlas: 'carteia-bay', founded: 171, start: 171,
    // The rival houses: invented.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    houses: [['Lucius Marcius', 'fish', 'colonist'], ['Gaius Antonius', 'salt', 'colonist'], ['Marcus Fabius', 'wine', 'colonist'], ['Quintus Curvius', 'oil', 'colonist'], ['Publius Mummius', 'fish', 'colonist'], ['Gaius Minius', 'wool', 'native']],
    name: 'Carteia · The soldiers’ sons', geography: 'Carteia on the bay under Calpe · Hispania Ulterior',
    office: 'carteia-magistracy', officeName: 'Latin colonial magistracy', profile: 'latin-colony', italy: false, coastal: true, navigation: 'coastal', romeDays: 40, fever: 0,
    herds: [45, 40, 170], neighbors: ['Gades', 'Malaca', 'Corduba', 'Tingis'], climate: 'dry',
    initial: { treasury: 2600, grain: 3000, timber: 300 }, routes: [['sea', 900, 4], ['road', 700, 5], ['road', 1100, 8], ['sea', 500, 2]],
    source: 'https://www.perseus.tufts.edu/hopper/text?doc=Liv.+43.3', authority: 'Livy 43.3',
    interpretation: 'In 171 BCE over four thousand sons of Roman soldiers and Spanish women asked the senate for a town; it settled them at Carteia as a Latin colony, the first outside Italy, with the old inhabitants enrolled beside them.',
    map: { town: [30, 26], ops: [['sea', 's', 44, 2.5, 7, .06], ['river', 'y', 12, .03, 1.5, 9, 2, 0, 46], ['blob', 'hill', 58, 44, 5, 9, 1], ['blob', 'hill', 50, 8, 9, 6, 1], ['blob', 'forest', 52, 10, 7, 5, 1], ['rect', 'forest', 0, 0, 63, 2, .5], ['rect', 'field', 18, 5, 44, 14, .9], ['rect', 'field', 0, 20, 8, 40, .8], ['rect', 'field', 42, 30, 54, 40, .8],
      ['hilltown', 7, 2, [[19, 26], [41, 26], [30, 37]], [4, 2, 3, 3], 1.3], ['core', [1, 0], [-1, -4], [-1, 0], [1, 4], [3, 2]], ['lane', 19, 26, 15, 26], ['lane', 41, 26, 63, 22], ['lane', 30, 37, 30, 42], ['put', 30, 42, 'landing'], ['put', 33, 42, 'fishery'], ['put', 36, 42, 'housing', 'private'], ['put', 26, 42, 'housing', 'private'], ['put', 24, 22, 'tower'],
      ['farms', 20, 6, 8, 4], ['estates', 0, 4, 62, 40]] },
    title: { region: 'Hispania Ulterior · Strait of Gades', at: [-5.41, 36.18], icon: 'fishery', label: 'right', tags: [['people', 'Sons of soldiers'], ['fishery', 'Tunny and fish sauce'], ['military', 'Lusitanian raids']], blurb: 'Four thousand sons of Roman soldiers and Spanish mothers, given a town of their own on the strait. The first Latin colony beyond Italy.' },
    briefing: [['people', 'A town for the soldiers’ sons', 'Your colonists have Roman fathers and Spanish mothers and, until now, no city. The Punic-speaking townsfolk already here are enrolled beside them.'], ['fishery', 'Live off the strait', 'Tunny run past the bay every spring. Boats, salt and vats turn them into the fish sauce the whole sea buys.'], ['military', 'Watch the north', 'Lusitanian bands raid down into the valley of the Baetis. Rome’s one praetor for both Spains is far away.']],
    landscape: { scenery: ['harbour'], name: 'Carteia · Bay of Calpe', landform: 'Bay shore · river mouth · the Rock', waterLabel: 'Fretum Gaditanum', sanctuary: 'Shrine of Hercules-Melqart', clusters: ['Bay farms', 'River farms', 'Marsh-edge farms', 'Hill pastures'], palette: { land: '#b3a56f', roof: '#b06c48', water: '#4a8cab' }, caption: 'Carteia on its low hill by the river mouth, the Rock of Calpe across the bay and Africa beyond the strait.' },
    region: { bounds: [-6.4, 35.7, -4.3, 36.9], rivers: [[[-5.45, 36.5], [-5.44, 36.3], [-5.43, 36.18]], [[-5.9, 36.85], [-6.0, 36.7], [-6.2, 36.6]]], riverNames: [['Palmones', -5.5, 36.32]], seas: [['Fretum Gaditanum', -5.5, 35.95], ['Oceanus', -6.25, 36.2]], peaks: [['Calpe', -5.345, 36.14, 1], ['Abila', -5.3, 35.89, 1]] },
    lessons: { years: 4, goals: [['residents', 520], ['fed', 85], ['works', ['fishery', 'garum']], ['reserve', 2500]] },
    patron: 'Lucius Canuleius', icon: 'fishery', folk: 'Turdetani and Punic townsfolk',
    peoples: [{ name: 'Turdetani', from: 2, strength: 25, stance: 'friendly' }, { name: 'Lusitani', from: 1, strength: 50, stance: 'hostile' }, { name: 'Bastuli', from: 1, strength: 20, stance: 'tributary', subject: true, note: 'The coast about Calpe belongs to the Bastetani, whom some call Bastuli (Strabo 3.1.7).' }, { name: 'Mauri', from: 'sea', strength: 35, stance: 'truce' }],
  },
  'narbo-118': {
    hazards: ['flood', 'tempest'],
    eras: [{ start: 45, name: 'Veterans of the Tenth', blurb: 'Caesar refounds the colony with the veterans of his Tenth legion. It is the chief town of Roman Gaul.', peoples: [['ally', 30], ['ally', 40], ['ally', 20], ['truce', 30]] }],
    harbour: { at: [3.0, 43.18], via: ['lion'] },
    town: 'Narbo Martius', place: 'narbo', atlas: 'narbo-lagoon', founded: 118, start: 118,
    innerWater: 'Lagoon',
    // The rival houses: invented.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    houses: [['Gaius Licinius', 'wine', 'colonist'], ['Lucius Aponius', 'salt', 'colonist'], ['Quintus Pompeius', 'wool', 'colonist'], ['Marcus Fonteius', 'wine', 'colonist'], ['Publius Usulenus', 'cloth', 'colonist'], ['Sextus Pomponius', 'grain', 'colonist']],
    name: 'Narbo Martius · Rome’s watchtower in Gaul', geography: 'Narbo on the Atax and the Domitian road · Gallia Transalpina',
    office: 'duumvir', officeName: null, profile: 'citizen-colony', italy: false, coastal: true, navigation: 'fluvial', romeDays: 30, fever: 1,
    herds: [60, 30, 180], neighbors: ['Massalia', 'Tolosa', 'Baeterrae', 'Ruscino'], climate: 'dry',
    initial: { treasury: 3800, grain: 3200, timber: 300, stone: 200 }, routes: [['sea', 1200, 4], ['river', 800, 6], ['road', 500, 2], ['road', 520, 3]],
    source: 'https://www.perseus.tufts.edu/hopper/text?doc=Cic.+Font.+13', authority: 'Cicero, Pro Fonteio 13; Velleius 1.15.5',
    interpretation: 'A colony of Roman citizens founded about 118 BCE beside a native town on the Atax, on the road Domitius had just built from Italy to Spain. Cicero calls it a watchtower and bulwark of the Roman people.',
    map: { town: [30, 30], ops: [['river', 'y', 44, -.04, 2, 8, 3], ['sea', 's', 56, 2, 9, 0], ['blob', 'water', 52, 48, 8, 5, 1], ['blob', 'water', 14, 54, 9, 4, 1], ['blob', 'hill', 6, 8, 7, 6, 1], ['blob', 'forest', 8, 10, 5, 4, 1], ['blob', 'hill', 58, 10, 6, 6, 1], ['rect', 'field', 12, 4, 36, 14, .9], ['rect', 'field', 4, 22, 14, 44, .9], ['rect', 'field', 14, 42, 36, 50, .8], ['rect', 'field', 50, 18, 62, 40, .8],
      ['grid', [[18, 30], [41, 30], [30, 18], [30, 41]], [4, 3, 4, 4]], ['core', [-1, 0], [1, -4], [1, 0], [-1, 4], [3, 2]], ['lane', 18, 30, 0, 32], ['lane', 41, 30, 44, 30], ['lane', 47, 30, 63, 28], ['lane', 30, 18, 30, 0], ['lane', 30, 41, 30, 46], ['put', 41, 31, 'landing'], ['put', 46, 27, 'housing', 'private'], ['put', 21, 23, 'tower'],
      ['farms', 14, 6, 8, 4], ['estates', 0, 2, 62, 50]] },
    title: { region: 'Gallia Transalpina · Atax mouth', at: [3.0, 43.18], icon: 'amphora', label: 'right', tags: [['amphora', 'Wine for Gaul'], ['route', 'Road to Spain'], ['people', 'Volcae neighbours']], blurb: 'Roman citizens planted on the new road from Italy to Spain, where the tin route from the Ocean meets the sea. Gaul is thirsty for Italian wine.' },
    briefing: [['route', 'Hold the road', 'The Domitian road is being measured out as the colony is founded. Everything that goes by land between Italy and Spain passes your gate.'], ['amphora', 'Sell wine, buy tin', 'Gallic chiefs pay extravagantly for wine. Tin from the Ocean comes down from Tolosa by the Atax and the portage.'], ['people', 'Mind the Volcae', 'The Volcae Arecomici keep their own town beside yours and their truce with Rome. The Arverni were beaten only three years ago.']],
    landscape: { scenery: ['harbour'], name: 'Narbo · Atax lagoons', landform: 'River plain · lagoons behind the shore', waterLabel: 'Lacus Rubresus', sanctuary: 'Altar of Mars', clusters: ['Farms of the plain', 'River meadows', 'Lagoon-side farms', 'Garrigue pastures'], palette: { land: '#a9a26e', roof: '#b4704a', water: '#5490a4' }, caption: 'Narbo on the Atax, lagoons between the town and the open sea, the road to Spain running west.' },
    region: { bounds: [2.2, 42.6, 4.0, 43.7], rivers: [[[2.3, 43.2], [2.7, 43.22], [3.0, 43.18], [3.1, 43.05]], [[3.0, 43.6], [3.2, 43.35], [3.3, 43.28]]], riverNames: [['Atax', 2.6, 43.24], ['Orbis', 3.15, 43.45]], seas: [['Sinus Gallicus', 3.5, 42.95]], lakes: [['Lacus Rubresus', 3.03, 43.08, .05, .04]], peaks: [['Mons Cebenna', 2.9, 43.62, 2]] },
    lessons: { years: 4, goals: [['residents', 620], ['fed', 85], ['works', ['warehouse', 'winepress']], ['reserve', 4000]] },
    patron: 'Lucius Licinius Crassus', icon: 'amphora', folk: 'Volcae and Italian traders',
    peoples: [{ name: 'Volcae Arecomici', from: 2, strength: 35, stance: 'truce' }, { name: 'Volcae Tectosages', from: 1, strength: 55, stance: 'friendly' }, { name: 'Atacini', from: 3, strength: 20, stance: 'friendly', subject: true, note: 'The people of the Atax, in whose country the colony stands (Pomponius Mela 2.75).' }, { name: 'Ruteni', from: 1, strength: 40, stance: 'hostile' }],
  },
  'corinth-44': {
    hazards: ['quake', 'tempest'],
    harbour: { at: [22.88, 37.91], via: ['gulf', 'saronic'] },
    town: 'Corinth', place: 'corinth', atlas: 'corinth-isthmus', founded: 44, start: 44,
    // The rival houses bear names of the first magistrates on the colony's coins: L. Aeficius Certus in 44–43, C. Heius Pamphilus soon after, and Antony's freedman Hipparchus (Plutarch, Antony 67). Cn. Babbius Philinus, whose monument stands in the forum, belongs some forty years later.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    // Strabo says Caesar settled Corinth mostly with freedmen (8.6.23).
    houses: [['Gnaeus Babbius', 'oil', 'freedman'], ['Marcus Antonius', 'cloth', 'freedman'], ['Gaius Heius', 'wine', 'freedman'], ['Lucius Castricius', 'amphorae', 'freedman'], ['Publius Caninius', 'oil', 'colonist'], ['Gaius Iulius', 'cloth', 'freedman']],
    name: 'Corinth · Caesar’s colony on the Isthmus', geography: 'Colonia Laus Iulia Corinthiensis · Achaia',
    office: 'duumvir', officeName: null, profile: 'citizen-colony', italy: false, coastal: true, navigation: 'coastal', romeDays: 25, fever: 0,
    herds: [25, 45, 150], neighbors: ['Sicyon', 'Argos', 'Athens', 'Patrae'], climate: 'dry',
    initial: { treasury: 4500, grain: 2400, stone: 500 }, routes: [['road', 300, 2], ['road', 620, 4], ['sea', 700, 3], ['sea', 1100, 5]],
    source: 'https://www.perseus.tufts.edu/hopper/text?doc=Strab.+8.6.23', authority: 'Strabo 8.6.23; Plutarch, Caesar 57',
    interpretation: 'Corinth lay ruined for a century after Mummius sacked it in 146 BCE. Caesar refounded it in 44 as a Roman colony, settled largely with freedmen, between its two harbours on the Isthmus.',
    map: { town: [30, 28], ops: [['sea', 'n', 8, 2, 8, .05], ['blob', 'water', 62, 34, 5, 12, 1], ['blob', 'hill', 30, 52, 13, 8, 1], ['blob', 'hill', 8, 40, 6, 7, 1], ['blob', 'forest', 10, 44, 4, 4, 1], ['rect', 'field', 6, 12, 22, 22, .9], ['rect', 'field', 38, 12, 54, 24, .9], ['rect', 'field', 42, 30, 54, 42, .8], ['rect', 'field', 4, 26, 14, 34, .8],
      ['grid', [[18, 28], [41, 28], [30, 17], [30, 39]], [5, 3, 3, 5]], ['core', [1, 0], [-1, -4], [-1, 0], [1, 4], [3, 2]], ['lane', 30, 17, 30, 9], ['lane', 41, 28, 57, 30], ['lane', 18, 28, 0, 26], ['lane', 30, 39, 30, 45], ['put', 30, 8, 'landing'], ['put', 33, 10, 'housing', 'private'], ['put', 57, 30, 'landing'], ['put', 30, 46, 'temple', 'sacred'], ['put', 27, 12, 'housing', 'private'],
      ['farms', 8, 13, 6, 4], ['estates', 2, 10, 56, 44]] },
    title: { region: 'Achaia · the Isthmus', at: [22.88, 37.91], icon: 'temple', label: 'right', tags: [['people', 'Freedmen colonists'], ['amphora', 'Two harbours'], ['temple', 'Ruins of a great city']], blurb: 'A hundred years after Rome destroyed it, Caesar refounds Corinth with freedmen and veterans. Two seas meet at your door.' },
    briefing: [['temple', 'Build among ruins', 'The old temple still stands over a field of rubble. The settlers dig the graves for bronzes to sell at Rome.'], ['amphora', 'Join two seas', 'Lechaeum faces Italy and Cenchreae faces Asia. Cargoes cross the Isthmus rather than round the capes.'], ['people', 'Freedmen in the council', 'Caesar let freedmen hold office here. Your colonists are ambitious, and the Greek cities around you remember who they are.']],
    landscape: { scenery: ['harbour', 'temples'], name: 'Corinth · the Isthmus', landform: 'Coastal terrace · Acrocorinth behind', waterLabel: 'Sinus Corinthiacus', sanctuary: 'Temple of Apollo', clusters: ['Coastal plain farms', 'Terrace farms', 'Isthmus farms', 'Mountain pastures'], palette: { land: '#b6a878', roof: '#b06a46', water: '#4b8fb0' }, caption: 'Corinth on its terrace between the gulf and the rock of Acrocorinth, the Isthmus running east.' },
    region: { bounds: [22.2, 37.5, 23.6, 38.3], rivers: [[[22.6, 37.75], [22.72, 37.9], [22.8, 37.97]]], riverNames: [['Asopus', 22.66, 37.86]], seas: [['Sinus Corinthiacus', 22.7, 38.12], ['Sinus Saronicus', 23.3, 37.75]], peaks: [['Acrocorinthus', 22.87, 37.89, 2], ['Geraneia', 23.1, 38.03, 2]] },
    lessons: { years: 4, goals: [['residents', 650], ['fed', 85], ['works', ['harbor', 'emporium']], ['reserve', 5000]] },
    patron: 'Gaius Julius Caesar', icon: 'temple', folk: 'Freedmen, veterans and Greeks',
    // Sicyon had held most of the Corinthian land and the Isthmian games since 146 (Strabo 8.6.23; Pausanias 2.2.2) and
    // loses both to the colony; Greeks who stayed on in the ruined territory farm it in hamlets (Cicero, Tusc. 3.53).
    peoples: [{ name: 'Sicyonians', from: 0, strength: 20, stance: 'friendly' }, { name: 'Greeks of the Corinthia', from: 1, strength: 10, stance: 'tributary', subject: true }],
  },
  'carthage-122': {
    hazards: ['locusts', 'tempest'],
    eras: [{ start: 44, name: 'Caesar’s Carthage', blurb: 'A century after the destruction and eighty years after Gracchus’ colony was disowned, Caesar orders Carthage founded again. The settlers of the Rubrian law have farmed here all the while.', peoples: [['ally', 35], ['tributary', 20], ['truce', 30]] }],
    harbour: { at: [10.33, 36.85], via: ['africa'] },
    town: 'Carthage', place: 'carthage', atlas: 'carthage-byrsa', founded: 122, start: 122,
    innerWater: 'Lagoon',
    // The rival houses: invented. The settlers of the Rubrian law were drawn from all Italy (Appian, Civil Wars 1.24).
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    houses: [['Lucius Aufidius', 'grain', 'colonist'], ['Gaius Titinius', 'oil', 'colonist'], ['Marcus Herennius', 'amphorae', 'colonist'], ['Quintus Numisius', 'grain', 'colonist'], ['Publius Vettius', 'wool', 'colonist'], ['Aulus Granius', 'fish', 'colonist']],
    name: 'Carthage · Gracchus’ colony on cursed ground', geography: 'Colonia Iunonia on the site of Carthage · Africa',
    office: 'duumvir', officeName: null, profile: 'citizen-colony', italy: false, coastal: true, navigation: 'coastal', romeDays: 6, fever: 1,
    herds: [40, 70, 160], neighbors: ['Utica', 'Tunes', 'Hippo Diarrhytus', 'Clupea'], climate: 'dry',
    initial: { treasury: 3600, grain: 2600, stone: 600 }, routes: [['sea', 1200, 3], ['road', 500, 2], ['road', 420, 3], ['sea', 800, 5]],
    source: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Plutarch/Lives/Caius_Gracchus*.html', authority: 'Plutarch, Gaius Gracchus 10–11; Appian, Civil Wars 1.24; Velleius 1.15.4',
    interpretation: 'Under the Rubrian law of 123 BCE Gaius Gracchus and Fulvius Flaccus led out a colony, Junonia, to the site of Carthage, destroyed and cursed twenty-four years before. Velleius calls it the first colony founded outside Italy. The law was repealed in 121, but the settlers kept their lots.',
    map: { town: [34, 28], ops: [['sea', 'e', 52, 2, 9, .05], ['sea', 'n', 3, 2, 8, 0], ['blob', 'water', 16, 57, 17, 7, 1], ['blob', 'water', 8, 6, 9, 4, 1], ['blob', 'hill', 42, 9, 6, 4, 1], ['blob', 'forest', 28, 8, 5, 3, 1], ['blob', 'hill', 6, 34, 4, 6, 1],
      ['rect', 'field', 8, 14, 22, 24, .9], ['rect', 'field', 10, 30, 22, 44, .9], ['rect', 'field', 28, 40, 46, 48, .8], ['rect', 'field', 22, 14, 32, 18, .8],
      ['hilltown', 6, 2, [[24, 28], [34, 18], [34, 38], [45, 30]], [3, 2, 3, 3], 1.2], ['core', [1, 0], [-1, -4], [-1, 0], [1, 4], [3, 2]], ['lane', 24, 28, 0, 28], ['lane', 34, 18, 34, 6], ['lane', 34, 38, 34, 50], ['lane', 45, 30, 49, 34], ['put', 50, 34, 'landing'], ['put', 48, 37, 'housing', 'private'], ['put', 47, 31, 'housing', 'private'], ['put', 30, 22, 'tower'],
      ['farms', 10, 16, 5, 5], ['estates', 0, 10, 48, 50]] },
    title: { region: 'Africa · Gulf of Carthage', at: [10.33, 36.85], icon: 'grain', label: 'right', tags: [['people', 'Six thousand settlers'], ['temple', 'Cursed ground'], ['grain', 'African wheat']], blurb: 'Gaius Gracchus plants six thousand Italians on the ruins of Carthage. The omens are bad, the senate is hostile, and no province grows more wheat.' },
    briefing: [['people', 'Settle the six thousand', 'More colonists came than the law allowed, each promised up to two hundred iugera. The lots must be marked out and the first harvest brought in.'], ['temple', 'Build on cursed ground', 'Scipio cursed the site when he destroyed the city. The wind breaks the standards and wolves pull up the boundary marks, and Gracchus’ enemies make the most of it.'], ['grain', 'Hold on when Rome lets go', 'Within two years the law that founded you may be repealed. A colony can lose its name and still keep its land.']],
    landscape: { scenery: ['harbour'], name: 'Carthage · the Byrsa and the lake', landform: 'Headland between gulf and lagoon · wheat plain', waterLabel: 'Mare Africum', sanctuary: 'Precinct of Juno Caelestis', clusters: ['Farms of the isthmus', 'Lakeside farms', 'Farms on the Utica road', 'Hill pastures'], palette: { land: '#bfa66a', roof: '#b46e48', water: '#4a94a8' }, caption: 'The Byrsa hill above the old harbours, the lake of Tunes behind and the wheat plain running west toward Utica.' },
    region: { bounds: [9.5, 36.4, 11.2, 37.4], rivers: [[[9.55, 36.62], [9.85, 36.74], [10.02, 36.92], [10.1, 37.04]]], riverNames: [['Bagradas', 9.82, 36.7]], seas: [['Mare Africum', 10.65, 37.15]], lakes: [['Lake of Tunes', 10.25, 36.8, .07, .04]], peaks: [['Byrsa', 10.323, 36.853, 1], ['Promunturium Mercurii', 11.03, 37.07, 1]] },
    lessons: { years: 4, goals: [['residents', 600], ['fed', 85], ['works', ['harbor', 'warehouse']], ['reserve', 3500]] },
    // Patron: the tribune Rubrius carried the law that founded the colony (Plutarch, Gaius Gracchus 10); his care for it afterwards is invented.
    patron: 'Gaius Rubrius', icon: 'grain', folk: 'Italian settlers and Punic farmers',
    peoples: [{ name: 'Numidae', from: 1, strength: 55, stance: 'ally' }, { name: 'Libyphoenices', from: 2, strength: 20, stance: 'tributary', subject: true, note: 'The Punic-speaking farmers of the old territory, left on their land as payers of tribute when Carthage fell (Appian, Punica 135).' }, { name: 'Gaetuli', from: 1, strength: 35, stance: 'hostile' }],
  },
  'palma-123': {
    hazards: ['tempest'],
    harbour: { at: [2.65, 39.55], via: ['iberus', 'palos', 'sardinia'] },
    town: 'Palma', place: 'palma', atlas: 'palma-bay', founded: 123, start: 123,
    // The rival houses: invented. Caecilii are common on the island's later stones, after the founder.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    houses: [['Quintus Caecilius', 'wine', 'colonist'], ['Lucius Manlius', 'oil', 'colonist'], ['Gaius Octavius', 'fish', 'colonist'], ['Marcus Aemilius', 'wool', 'colonist'], ['Publius Cornelius', 'salt', 'colonist'], ['Gnaeus Pompeius', 'grain', 'colonist']],
    name: 'Palma · The slingers’ island', geography: 'Palma on the greater of the Gymnesian islands · Hispania Citerior',
    office: 'duumvir', officeName: null, profile: 'citizen-colony', italy: false, coastal: true, navigation: 'coastal', romeDays: 12, fever: 1,
    herds: [50, 90, 140], neighbors: ['Pollentia', 'Ebusus', 'Tarraco', 'Bocchoris'], climate: 'dry',
    initial: { treasury: 3400, grain: 2800, timber: 300 }, routes: [['sea', 900, 3], ['road', 300, 2], ['sea', 700, 4], ['road', 240, 1]],
    source: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Strabo/3E*.html', authority: 'Strabo 3.5.1; Livy, Periochae 60; Pliny, Natural History 3.77',
    interpretation: 'In 123 BCE the consul Quintus Caecilius Metellus took the Balearic islands, on the charge that they sheltered pirates, and founded Palma and Pollentia with three thousand Romans brought over from Iberia. Pliny lists both as towns of Roman citizens.',
    map: { town: [26, 32], ops: [['sea', 's', 44, 2.5, 10, -.05], ['blob', 'water', 52, 41, 6, 2, 0], ['blob', 'hill', 10, 5, 11, 6, 1], ['blob', 'hill', 32, 2, 12, 4, 1], ['blob', 'hill', 58, 8, 5, 7, 1], ['blob', 'forest', 12, 9, 8, 5, 1], ['blob', 'forest', 36, 6, 9, 3, 1], ['blob', 'forest', 4, 22, 3, 6, 1],
      ['rect', 'field', 38, 14, 58, 34, .9], ['rect', 'field', 8, 18, 16, 28, .9], ['rect', 'field', 22, 12, 32, 18, .8], ['rect', 'field', 8, 36, 18, 40, .8],
      ['hilltown', 6, 2, [[16, 32], [36, 31], [26, 23]], [3, 2, 3, 3], 1.2], ['core', [-1, 0], [1, -4], [1, 0], [-1, 4], [3, 2]], ['lane', 16, 32, 0, 30], ['lane', 36, 31, 63, 26], ['lane', 26, 23, 26, 0], ['lane', 27, 39, 27, 43], ['put', 27, 44, 'landing'], ['put', 30, 43, 'housing', 'private'], ['put', 24, 43, 'housing', 'private'], ['put', 21, 26, 'tower'],
      ['farms', 40, 16, 6, 6], ['estates', 0, 10, 62, 40]] },
    title: { region: 'Insulae Baliares · bay of Palma', at: [2.65, 39.57], icon: 'landing', label: 'right', tags: [['military', 'Slingers'], ['landing', 'An island harbour'], ['people', 'Romans from Iberia']], blurb: 'Metellus has cleared the pirates’ islands and left three thousand settlers from Spain on the great bay. The islanders’ sling-stones break shields and helmets (Diodorus 5.18).' },
    briefing: [['landing', 'Make the bay a port', 'Everything the town needs and everything it sells crosses the sea. A harbour first; ships to Tarraco and to Italy after.'], ['military', 'Win the slingers', 'The islanders fought Metellus from rafts with three slings apiece. Rome will pay well for such men, if they will serve.'], ['people', 'Plant an Iberian Rome', 'Your settlers were born in Spain to Roman fathers. The island has wine to plant, salt to rake and no town but yours and Pollentia.']],
    landscape: { scenery: ['harbour'], name: 'Palma · the great bay', landform: 'Bay shore · plain under a mountain wall', waterLabel: 'Mare Balearicum', sanctuary: 'Shrine on the shore', clusters: ['Farms of the plain', 'Bayside farms', 'Foothill farms', 'Mountain pastures'], palette: { land: '#b8a870', roof: '#b46e48', water: '#3f93a6' }, caption: 'Palma on its low rise above the bay, pine hills behind and the plain running east.' },
    region: { bounds: [1.9, 39.1, 3.6, 40.1], rivers: [], riverNames: [], seas: [['Mare Balearicum', 2.45, 39.28]], peaks: [] },
    lessons: { years: 4, goals: [['residents', 560], ['fed', 85], ['works', ['harbor', 'winepress']], ['reserve', 3000]] },
    patron: 'Quintus Caecilius Metellus', icon: 'landing', folk: 'Baliares and Romans from Iberia',
    peoples: [{ name: 'Baliares', from: 1, strength: 30, stance: 'tributary', subject: true, note: 'The islanders, the best slingers known, who went all but naked and were called Gymnesians for it (Strabo 3.5.1; Diodorus 5.17–18).' }, { name: 'Ebusitani', from: 2, strength: 15, stance: 'friendly' }, { name: 'Sardi', from: 'sea', strength: 30, stance: 'hostile', note: 'Sardinian raiders: the island was at war with Rome again in 126–122 BCE, when Lucius Aurelius Orestes triumphed over it.' }],
  },
  'sinope-45': {
    hazards: ['tempest', 'quake'],
    harbour: { at: [35.15, 42.03], via: ['euxine'] },
    town: 'Sinope', place: 'sinope', atlas: 'sinope-isthmus', founded: 45, start: 45,
    innerWater: 'Harbour',
    // The rival houses: invented.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    houses: [['Gaius Iulius', 'fish', 'colonist'], ['Lucius Licinius', 'oil', 'colonist'], ['Marcus Sestius', 'amphorae', 'colonist'], ['Titus Veturius', 'iron', 'colonist'], ['Publius Cassius', 'wine', 'freedman'], ['Quintus Caecilius', 'cloth', 'colonist']],
    name: 'Sinope · Caesar’s colony on the Euxine', geography: 'Colonia Iulia Felix Sinope · Pontus',
    office: 'duumvir', officeName: null, profile: 'citizen-colony', italy: false, coastal: true, navigation: 'coastal', romeDays: 40, fever: 0,
    herds: [50, 60, 150], neighbors: ['Amisus', 'Amastris', 'Heraclea Pontica', 'Amaseia'], climate: 'wet',
    initial: { treasury: 4000, grain: 2400, timber: 600 }, routes: [['sea', 1000, 3], ['sea', 800, 4], ['road', 300, 5], ['road', 260, 3]],
    source: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Strabo/12C*.html', authority: 'Strabo 12.3.11; Pliny, Natural History 6.6',
    interpretation: 'Mithridates’ birthplace and capital, taken by Lucullus in 70 BCE and by Pharnaces in 48. Caesar freed it after Zela and sent a colony about 45 BCE; Strabo says the colonists hold part of the city and its land beside the Greek citizens.',
    map: { town: [32, 24], ops: [['sea', 'n', 14, 12, 6.79, 0], ['blob', 'water', 20, 16, 4, 5, 0], ['blob', 'water', 44, 16, 4, 5, 0], ['blob', 'hill', 32, 8, 6, 3, 1], ['blob', 'forest', 32, 10, 4, 2, 1], ['rect', 'forest', 0, 52, 63, 63, .5], ['blob', 'hill', 12, 56, 9, 5, 1], ['blob', 'hill', 50, 57, 10, 5, 1], ['blob', 'forest', 30, 48, 8, 4, 1],
      ['rect', 'field', 8, 34, 26, 44, .9], ['rect', 'field', 38, 34, 58, 44, .9], ['rect', 'field', 26, 13, 38, 16, .6],
      ['grid', [[22, 24], [42, 24], [32, 34]], [4, 2, 3, 3]], ['core', [1, 0], [-1, -3], [-1, 0], [1, 3], [3, 1]], ['lane', 22, 24, 0, 34], ['lane', 42, 24, 63, 34], ['lane', 32, 34, 32, 63], ['lane', 26, 19, 25, 17], ['lane', 38, 19, 39, 17], ['put', 25, 16, 'landing'], ['put', 39, 16, 'fishery'], ['put', 26, 17, 'housing', 'private'], ['put', 38, 17, 'housing', 'private'], ['put', 32, 18, 'tower'],
      ['farms', 10, 36, 6, 4], ['estates', 0, 30, 62, 48]] },
    title: { region: 'Pontus · the Euxine shore', at: [35.15, 42.03], icon: 'fishery', label: 'right', tags: [['fishery', 'Tunny shoals'], ['harbor', 'Two harbours'], ['people', 'A Greek city beside you']], blurb: 'Mithridates’ old capital on its isthmus, with a harbour on either side. Caesar’s colonists share the walls with a proud Greek city.' },
    briefing: [['people', 'Share the city', 'The Greeks of Sinope keep their own council, part of the town and part of the land. Your colonists hold the rest.'], ['fishery', 'Fish the Euxine', 'The young tunny come along this coast every year, and Sinope takes them before Byzantium does. Salt them, jar them and ship them south.'], ['harbor', 'Trade the whole sea', 'Olives and timber grow behind the town, and red earth comes down from Cappadocia to be shipped under your name.']],
    landscape: { scenery: ['harbour'], name: 'Sinope · the isthmus', landform: 'Headland and isthmus · wooded hills behind', waterLabel: 'Pontus Euxinus', sanctuary: 'Temple of Sarapis', clusters: ['Isthmus gardens', 'Olive farms', 'Farms on the Amisus road', 'Forest pastures'], palette: { land: '#8fa468', roof: '#b06a46', water: '#3d7692' }, caption: 'Sinope on the neck of its headland, harbours east and west, the Pontic forest climbing behind.' },
    region: { bounds: [34.2, 41.3, 36.1, 42.35], rivers: [[[35.45, 41.3], [35.7, 41.45], [35.9, 41.6], [35.96, 41.72]]], riverNames: [['Halys', 35.62, 41.42]], seas: [['Pontus Euxinus', 35.0, 42.22]], peaks: [] },
    lessons: { years: 4, goals: [['residents', 620], ['fed', 85], ['works', ['fishery', 'garum']], ['reserve', 4000]] },
    // Patron: Cn. Domitius Calvinus commanded for Caesar in Pontus in 48–47 BCE (Bellum Alexandrinum 34–40) and lived into the thirties; his patronage of the colony is invented.
    patron: 'Gnaeus Domitius Calvinus', icon: 'fishery', folk: 'Greeks of Sinope and Roman colonists',
    peoples: [{ name: 'Sinopeis', from: 2, strength: 20, stance: 'tributary', subject: true, note: 'The Greek citizens, colonists of Miletus long ago, who keep part of the city and its territory beside the Romans (Strabo 12.3.11).' }, { name: 'Paphlagones', from: 3, strength: 35, stance: 'friendly' }, { name: 'Galatae', from: 2, strength: 45, stance: 'ally' }, { name: 'Heniochi', from: 'sea', strength: 30, stance: 'hostile' }],
  },
  'lugdunum-43': {
    hazards: ['flood'],
    town: 'Lugdunum', place: 'lugdunum', atlas: 'lugdunum-confluence', founded: 43, start: 43,
    // The rival houses: invented. The first settlers were Romans driven out of Vienna and Plancus' veterans.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    houses: [['Gaius Munatius', 'wine', 'freedman'], ['Lucius Valerius', 'grain', 'colonist'], ['Marcus Licinius', 'cloth', 'colonist'], ['Quintus Sollius', 'amphorae', 'colonist'], ['Titus Cassius', 'wool', 'colonist'], ['Sextus Attius', 'iron', 'colonist']],
    name: 'Lugdunum · Plancus’ colony at the confluence', geography: 'Colonia Copia Felix Munatia · Gallia Comata',
    office: 'duumvir', officeName: null, profile: 'citizen-colony', italy: false, coastal: false, navigation: 'fluvial', romeDays: 20, fever: 0,
    herds: [80, 20, 160], neighbors: ['Vienna', 'Matisco', 'Genava', 'Bibracte'], climate: 'wet',
    initial: { treasury: 3600, grain: 3000, timber: 500 }, routes: [['river', 900, 4], ['road', 520, 2], ['river', 600, 3], ['road', 480, 5]],
    source: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Cassius_Dio/46*.html', authority: 'Cassius Dio 46.50; CIL X 6087 (the epitaph of Plancus at Caieta)',
    interpretation: 'In 43 BCE, with the armies of Gaul wavering between the senate and Antony, the senate ordered Lepidus and Plancus to found a town for the Romans whom the Allobroges had driven out of Vienna. Plancus led it out to the hill above the meeting of the Arar and the Rhodanus; his epitaph names it beside Raurica.',
    map: { town: [22, 28], ops: [['river', 'y', 36, 0, 1.5, 9, 2], ['river', 'y', 58, -.32, 1.2, 11, 3], ['blob', 'hill', 8, 8, 8, 6, 1], ['blob', 'forest', 10, 10, 7, 5, 1], ['rect', 'forest', 0, 0, 30, 2, .5], ['blob', 'forest', 4, 50, 5, 8, 1], ['blob', 'hill', 3, 52, 4, 6, 1], ['blob', 'forest', 58, 30, 6, 10, 1],
      ['rect', 'field', 2, 36, 18, 46, .9], ['rect', 'field', 18, 8, 30, 14, .9], ['rect', 'field', 40, 6, 46, 26, .8], ['rect', 'field', 22, 42, 32, 52, .8], ['rect', 'field', 50, 44, 62, 58, .8],
      ['hilltown', 7, 3, [[11, 28], [22, 17], [22, 39], [32, 30]], [3, 2, 3, 3], 1.2], ['core', [-1, 0], [1, -4], [1, 0], [-1, 4], [3, 2]], ['lane', 11, 28, 0, 26], ['lane', 22, 17, 22, 0], ['lane', 22, 39, 22, 63], ['lane', 32, 30, 35, 30], ['put', 35, 31, 'landing'], ['put', 34, 28, 'housing', 'private'], ['put', 34, 33, 'housing', 'private'], ['put', 17, 23, 'tower'],
      ['farms', 4, 38, 5, 4], ['estates', 0, 6, 46, 54]] },
    title: { region: 'Gallia Comata · Arar and Rhodanus', at: [4.82, 45.76], icon: 'route', label: 'right', tags: [['people', 'Exiles from Vienna'], ['route', 'Where the rivers meet'], ['military', 'Armies in the balance']], blurb: 'Romans driven out of Vienna by the Allobroges, given a hill above two rivers by a senate that wants its generals kept busy. All Gaul’s traffic passes below.' },
    briefing: [['people', 'House the exiles', 'Your first citizens lost their homes at Vienna and camped at the confluence. Plancus’ veterans join them on the hill.'], ['route', 'Take the rivers’ trade', 'The Arar comes down from the north and the Rhodanus from the lake; below you they run to the sea. Wine goes up, tin, hides and corn come down.'], ['military', 'Outlast the generals', 'Plancus, Lepidus and Antony command the armies of the West, and the senate commands none of them. Whoever wins will want the colony’s loyalty proved.']],
    landscape: { scenery: [], name: 'Lugdunum · the confluence', landform: 'Hill above two rivers · green plateau', waterLabel: 'Arar', sanctuary: 'Sanctuary on the hill', clusters: ['Plateau farms', 'Arar-side farms', 'Farms between the rivers', 'Hill pastures'], palette: { land: '#8fa666', roof: '#a86a4c', water: '#5c8f9e' }, caption: 'The colony on its hill above the Arar, the Rhodanus coming in from the east and the two rivers running south together.' },
    region: { bounds: [4.0, 45.2, 5.7, 46.3], rivers: [[[4.86, 46.3], [4.83, 46.05], [4.8, 45.85], [4.83, 45.73]], [[5.7, 45.82], [5.3, 45.84], [4.95, 45.79], [4.83, 45.73], [4.78, 45.5], [4.8, 45.2]]], riverNames: [['Arar', 4.72, 46.1], ['Rhodanus', 5.3, 45.9]], seas: [], peaks: [['Iura', 5.6, 46.2, 2]] },
    lessons: { years: 4, goals: [['residents', 620], ['fed', 85], ['works', ['warehouse', 'emporium']], ['reserve', 3500]] },
    patron: 'Lucius Munatius Plancus', icon: 'route', folk: 'Segusiavi and Romans from Vienna',
    peoples: [{ name: 'Allobroges', from: 1, strength: 45, stance: 'truce' }, { name: 'Segusiavi', from: 3, strength: 20, stance: 'tributary', subject: true, note: 'The people in whose country the colony stands (Strabo 4.3.2).' }, { name: 'Aedui', from: 0, strength: 50, stance: 'ally' }, { name: 'Helvetii', from: 2, strength: 30, stance: 'friendly' }],
  },
});
/**
 * The later opening a campaign was started in (`options.era`, an index into the town's `eras`), or null for the
 * town's first date. An era is { start, name, blurb } with optional `peoples`: [stance, strength] by index.
 */
export const eraOf = options => (options.era && townOf(options.scenario)?.eras?.[options.era - 1]) || null;
/** The registry entry for a scenario, or null. */
export const townOf = id => Object.hasOwn(TOWNS, id) ? TOWNS[id] : null;
// Ostia's first named magistrates are of the first century BCE: P. Lucilius Gamala (CIL XIV 375) and C. Cartilius
// Poplicola, eight times duovir (his tomb stands outside the Porta Marina). Their family names are lent to the
// council of the early colony; the other four houses are invented, as are all six of a colony on unmapped ground.
const OSTIA_HOUSES = Object.freeze([['Publius Lucilius', 'grain', 'colonist'], ['Gaius Cartilius', 'salt', 'colonist'], ['Lucius Naevius', 'fish', 'colonist'], ['Aulus Caninius', 'amphorae', 'colonist'], ['Titus Maecius', 'wine', 'colonist'], ['Quintus Voconius', 'grain', 'colonist']]);
/** The six leading houses of the campaigns that have no registry entry: [name, trade, origin], the first three standing for office. */
export const SCENARIO_HOUSES = Object.freeze({ colony: OSTIA_HOUSES, harbor: OSTIA_HOUSES, 'wartime-218': OSTIA_HOUSES,
  'generated-colony': Object.freeze([['Quintus Fabius', 'grain', 'colonist'], ['Lucius Junius', 'wool', 'colonist'], ['Publius Terentius', 'wine', 'colonist'], ['Gaius Arrius', 'oil', 'colonist'], ['Titus Rubrius', 'iron', 'colonist'], ['Aulus Furius', 'cloth', 'colonist']]) });
/** A campaign's six leading houses besides the player's own, or an empty list. */
/** Names that do not belong to a town at its date, and who stands there instead. The older rules, which the Rust core shares, keep the first list. */
const RENAMED = Object.freeze({ 'aquileia-181': { 'Titus Annius': 'Lucius Carminius' }, 'puteoli-194': { 'Titus Annius': 'Publius Avianius' }, 'corinth-44': { 'Gnaeus Babbius': 'Lucius Aeficius' } });
/** The leading houses of a campaign’s town. */
export const leadingHouses = w => { const own = charterOf(w.options)?.houses; if (own) return own; const swap = w.options.constitutionRevision ? RENAMED[w.options.scenario] : null, list = housesFor(w.options.scenario); return swap ? list.map(([name, ...rest]) => [swap[name] ?? name, ...rest]) : list; };
const housesFor = id => townOf(id)?.houses ?? (Object.hasOwn(SCENARIO_HOUSES, id) ? SCENARIO_HOUSES[id] : []);
/** Towns whose maps are read from a declarative spec (the others have hand-written makers). */
export const SITE_ATLASES = Object.freeze(Object.fromEntries(Object.values(TOWNS).filter(t => t.map).map(t => [t.atlas, t.place])));
