// The town registry: one entry per authored frontier campaign. Both cores read it (the Rust core
// through core-data.json), so a town's legal status, geography, map, chronicle hooks and
// presentation live in one place. Dates and figures cite the sources in `sources`; maps follow each
// site's known form, while street grids, houses and estates are gameplay layouts.
//
// Sim fields: hazards (dangers the country is known for: quake, flood, tempest, locusts), eras (later openings), harbour ({ at: [lon, lat], via: sea-lane waypoints }, for days at sea to the distant markets), office, profile (institutional profile), italy, coastal, navigation, romeDays, fever
// (0–2 malaria exposure), herds [pigs, goats, poultry], neighbors, start, climate, initial, routes
// ([type, capacity, travelDays] for routes 4–7), map (an atlas id whose maker is hand-written, or a
// declarative spec read by siteMap in frontier-maps.js and frontier_maps.rs).
// Only import leaf modules: the map, content and rules modules all read this registry, so it must load first.
import { anxurMap } from './tarracina.js';
import { lirisMap } from './liris-foundation.js';
import { charterOf } from './founding.js';
const deepFreeze = v => { if (v && typeof v === 'object') { Object.values(v).forEach(deepFreeze); Object.freeze(v); } return v; };

const latin = 'Latin colonial magistracy';
/** Where a turn leaves a people that is no longer there. */
const GONE = ['friendly', 0];
/**
 * `peoples`: who lives beyond the town's bounds, or under it (`subject`). The name is written as it follows “the” in a
 * sentence. `from` is the neighbour they live behind, or 'sea'; `where` says it in words, and `at` gives [longitude, latitude],
 * when no neighbour lies that way. `party` marks an army or a band, with no elders, villages or cattle. `look` is how they are
 * armed: 'gaul', 'iberian', 'libyan', 'roman' or 'rustic', and Italic if nothing is said. `turns` are what history does to them,
 * in order: `on` an entry of the chronicle, or in a `year` BCE and `at` so many days from 1 March, `to` a stance and a strength.
 * A people whose strength is 0 is not there, or not there yet. A truce lasts for a year.
 */
export const TOWNS = deepFreeze({
  'cosa-218': {
    hazards: ['tempest'],
    eras: [{ start: 197, name: 'The colony reinforced', blurb: 'The war with Hannibal is won, and Cosa is short of men. Two years ago the senate would not hear of new colonists. This year it will send a thousand.', peoples: [{ name: 'slaves of the great estates', from: 1, where: 'on the estates towards Vulci', strength: 25, stance: 'truce', party: true, look: 'rustic', turns: [{ on: 'etruria-slaves', to: GONE }], note: 'The war has filled the farms with prisoners. In 198 slaves plotted to seize Setia and Praeneste (Livy 32.26), and in 196 they rise in Etruria (33.36).' }, ['tributary', 15]] }],
    harbour: { at: [11.29, 42.41], via: ['corsica', 'tyrrhenian'] },
    peoples: [{ name: 'Carthaginians', from: 'sea', strength: 0, stance: 'friendly', look: 'libyan', turns: [{ on: 'punic-war', to: ['hostile', 30] }, { on: 'peace-201', to: GONE }], note: 'In the first summer of the war their ships plundered the coast about Vibo, and in 217 they took a convoy off Cosa’s own harbour (Livy 21.51, 22.11).' },
      { name: 'Etruscans of the Albegna', from: 0, strength: 15, stance: 'tributary', subject: true }],
    town: 'Cosa', place: 'cosa', atlas: 'cosa-arx', founded: 273, start: 218,
    innerWater: 'Lagoon',
    // The rival houses: the Sestii, whose amphorae stamped SES carried Cosa's wine (Manacorda); the others are invented.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    houses: [['Publius Sestius', 'wine', 'colonist'], ['Gaius Volusius', 'grain', 'colonist'], ['Lucius Titius', 'wool', 'colonist'], ['Gnaeus Fulcinius', 'fish', 'colonist'], ['Aulus Caesius', 'amphorae', 'colonist'], ['Titus Sulpicius', 'oil', 'colonist']],
    name: 'Cosa · Tyrrhenian headland', geography: 'Cosa and Portus Cosanus · Etruria',
    office: 'cosa-magistracy', officeName: latin, profile: 'latin-colony', italy: true, coastal: true, navigation: 'coastal', romeDays: 5, fever: 1,
    herds: [60, 20, 180], neighbors: ['Rusellae', 'Vulci', 'Tarquinii', 'Portus Cosanus'], climate: 'dry',
    initial: { treasury: 3800, grain: 3500 }, routes: [['road', 620, 6], ['road', 680, 8], ['road', 740, 10], ['sea', 1250, 7]],
    source: 'https://www.cosaexcavations.org/welcome', authority: 'Cosa Excavations',
    interpretation: 'A Latin colony on the Tyrrhenian coast, with a hilltop town and coastal approach.',
  },
  'fregellae-209': {
    hazards: ['quake', 'flood'],
    eras: [{ start: 177, name: 'Four thousand families', blurb: 'Samnites and Paelignians have moved to Fregellae in their thousands, and their own towns complain at Rome that they cannot fill their levies.', peoples: [['friendly', 30], ['ally', 15], ['friendly', 20]] }],
    peoples: [{ name: 'Samnites', from: 0, strength: 40, stance: 'friendly', note: 'The nearest of them are the Pentri, the only Samnites who stayed with Rome after Cannae (Livy 22.61).' },
      { name: 'Volsci', from: 1, strength: 15, stance: 'ally', subject: true },
      { name: 'Hernici', from: 2, strength: 20, stance: 'friendly' }],
    town: 'Fregellae', place: 'fregellae', atlas: 'fregellae-plateau', founded: 328, start: 209,
    // The rival houses: Marcus Sextilius spoke for the eighteen loyal colonies in 209 (Livy 27.10.3); Lucius Papirius of Fregellae was an orator (Cicero, Brutus 170); Q. Numitorius Pullus opened the gates in 125.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    houses: [['Marcus Sextilius', 'grain', 'colonist'], ['Lucius Papirius', 'wool', 'colonist'], ['Quintus Numitorius', 'wine', 'colonist'], ['Gaius Vettius', 'cloth', 'colonist'], ['Publius Ovius', 'iron', 'native'], ['Titus Pontius', 'wool', 'native']],
    name: 'Fregellae · The Liris crossing', geography: 'Fregellae and the Liris–Sacco confluence · Latium',
    office: 'fregellae-magistracy', officeName: latin, profile: 'latin-colony', italy: true, coastal: false, navigation: 'inland', romeDays: 4, fever: 0,
    herds: [40, 30, 160], neighbors: ['Aquinum', 'Fabrateria', 'Frusino', 'Sora'], climate: 'normal',
    initial: { treasury: 2850, grain: 4200 }, routes: [['road', 620, 6], ['road', 680, 8], ['road', 740, 10], ['road', 800, 12]],
    source: 'https://www.sifcultura.it/museo-archeologico-a-maiuri-di-ceprano/', authority: 'Museo Archeologico A. Maiuri',
    interpretation: 'A Latin colony established in 328 BCE on a plateau near the Liris–Sacco confluence.',
  },
  'alba-fucens-303': {
    hazards: ['quake'],
    eras: [{ start: 209, name: 'The twelve colonies', blurb: 'Ten years into the war with Hannibal, Alba is one of twelve Latin colonies that tell the consuls they have no more men or money to give.', peoples: [['friendly', 20], ['ally', 30], ['friendly', 25]] }, { start: 167, name: 'A king in custody', blurb: 'Macedon has fallen at Pydna. The senate sends King Perseus and his son to be held at Alba.', peoples: [['friendly', 15], ['ally', 30], ['ally', 25]] }, { start: 91, name: 'The Italian war', blurb: 'The allies of Rome want its citizenship, and the tribune Drusus has promised it to them. His friends among the Marsi live all round the lake. If he fails, Alba is a Latin colony in the middle of their country (Livy, Periochae 71–72).', peoples: [['friendly', 15], ['friendly', 70], ['friendly', 40], { name: 'Paeligni', from: 1, where: 'beyond the mountains to the east', at: [13.84, 42.11], strength: 50, stance: 'friendly', turns: [{ on: 'social-war', to: ['hostile', 50] }, { year: 88, at: 30, to: ['friendly', 40] }], note: 'Corfinium is their chief town. The allies make it their capital, and call it Italica (Strabo 5.4.2).' }] }],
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
    peoples: [{ name: 'Aequi', from: 0, strength: 45, stance: 'hostile', turns: [{ on: 'carsioli', to: ['friendly', 20] }], note: 'The colony stands on their land. In 304 the consuls took thirty-one of their towns within fifty days (Livy 9.45).' },
      { name: 'Marsi', from: 1, where: 'round the lake, about Marruvium', strength: 35, stance: 'truce', turns: [{ year: 301, at: 120, to: ['friendly', 30], title: 'The Marsi have their treaty again', text: 'The Marsi have fought for land that was given to settlers. The dictator Marcus Valerius Maximus beat them in one battle and took Milionia, Plestina and Fresilia. Now they have their treaty again, and less land (Livy 10.3).' }, { on: 'social-war', to: ['hostile', 70] }, { year: 88, at: 30, to: ['friendly', 45], title: 'Quiet round the lake', text: 'Gnaeus Pompeius has brought the Marsi, the Marrucini and the Vestini back under Rome (Appian, Civil Wars 1.52).' }], note: 'They asked Rome for a treaty in 304, when they had seen what became of the Aequi (Livy 9.45).' },
      { name: 'Vestini', from: 1, where: 'beyond the mountains to the north-east', at: [13.6, 42.3], strength: 25, stance: 'friendly', turns: [{ on: 'social-war', to: ['hostile', 40] }, { year: 88, at: 30, to: ['friendly', 30] }], note: 'In 302 they ask Rome for its friendship and are given a treaty (Livy 10.3).' }],
  },
  'paestum-273': {
    hazards: ['quake', 'flood', 'locusts'],
    eras: [{ start: 216, name: 'The year of Cannae', blurb: 'Hannibal has wintered in Apulia, and Rome is raising the largest army it has ever had. Paestum has golden bowls in its temple and thinks of offering them to the senate. By autumn half the south will have gone over to Hannibal (Livy 22.36, 22.61).', peoples: [['friendly', 45], ['tributary', 15], ['friendly', 20]] }],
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
    region: { bounds: [14.45, 40.05, 15.75, 40.95], rivers: [[[15.32, 40.68], [15.18, 40.6], [15.06, 40.51], [14.98, 40.47]], [[15.055, 40.435], [15.03, 40.425], [15.0, 40.413], [14.985, 40.408]]], riverNames: [['Silarus', 15.14, 40.57], ['Capodifiume', 15.085, 40.403]], seas: [['Sinus Paestanus', 14.75, 40.4]], peaks: [['Mons Alburnus', 15.3, 40.52, 2], ['Mons Calpazio', 15.075, 40.44, 1]] },
    lessons: { years: 4, goals: [['residents', 650], ['fed', 85], ['works', ['harbor', 'clinic']], ['reserve', 3000]] },
    patron: 'Gnaeus Fulvius', icon: 'temple', folk: 'Greeks and Lucanians',
    peoples: [{ name: 'Lucanians', from: 1, strength: 40, stance: 'hostile', turns: [{ on: 'tarentum-falls', to: ['friendly', 30] }, { on: 'cannae', to: ['hostile', 45] }, { year: 209, at: 150, to: ['friendly', 25], title: 'The Lucanians come back', text: 'The Hirpini and the Lucanians have handed Hannibal’s garrisons over to the consul Quintus Fulvius. He has let them off with some hard words (Livy 27.15).' }], note: 'The city was theirs for more than a hundred years before the colony came. In 273 and 272 Roman generals triumph over them (the triumphal lists).' },
      { name: 'Greeks of Poseidonia', from: 0, strength: 15, stance: 'tributary', subject: true, note: 'Once a year they come together, call one another by the old names, and weep (Aristoxenus, in Athenaeus 14.632).' },
      { name: 'Picentini', from: 2, where: 'across the Silarus', strength: 0, stance: 'friendly', turns: [{ year: 268, at: 200, to: ['friendly', 15], title: 'New neighbours across the Silarus', text: 'Rome has beaten the Picentes on the other sea and moved many of them here, to the coast between the Silarus and Surrentum (Strabo 5.4.13).' }, { on: 'cannae', to: ['hostile', 20] }, { on: 'peace-201', to: ['friendly', 10] }], note: 'Picentes from the Adriatic, whom Rome settled on this gulf in 268. They took Hannibal’s side (Strabo 5.4.13).' }],
  },
  'placentia-218': {
    hazards: ['flood'],
    eras: [{ start: 190, name: 'Six thousand families', blurb: 'War and plague have emptied Placentia and Cremona. The senate enrols six thousand families to refill them, a year after the Boii surrendered.', peoples: [['friendly', 25], ['friendly', 35], ['friendly', 15], ['ally', 40], { name: 'Ligurians', from: 1, strength: 40, stance: 'hostile', look: 'gaul', note: 'In 193 fifteen thousand of them came as far as the walls of Placentia, killing and burning (Livy 34.56).' }] }],
    // The annalists whom Asconius had read gave the day (on Cicero, Against Piso, p. 3 Clark). The manuscripts have the last of December;
    // Madvig’s “prid. Kal. Iun.”, the last of May, is what the events of the year require.
    town: 'Placentia', place: 'placentia', atlas: 'placentia-padus', founded: 218, start: 218, opens: 90,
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
      blurb: 'Six thousand colonists on the Po, months before Hannibal comes over the Alps. The Boii are waiting for their chance.' },
    briefing: [['military', 'Survive the first year', 'The Boii mean to rise as soon as Hannibal is on his way. Before the winter is over the consuls’ armies will have fought beside the town.'], ['landing', 'Hold the river', 'The Padus brings grain upstream when the roads are closed. Keep the landing working.'], ['grain', 'Clear the plain', 'The plain is rich but wet and wooded. Every field cleared feeds the garrison.']],
    landscape: { scenery: ['camp'], name: 'Placentia · Po plain', landform: 'River plain · Trebia confluence', waterLabel: 'Padus and Trebia', sanctuary: 'Riverside shrine', clusters: ['Riverside farms', 'Plain grainlands', 'Woodland clearings', 'Trebia meadows'], palette: { land: '#93a274', roof: '#a6644a', water: '#6d9aa6' }, caption: 'Placentia on the Po plain where the Trebia comes in: a new grid of streets in cleared woodland.' },
    region: { bounds: [9.0, 44.6, 10.5, 45.45], rivers: [[[9.0, 45.13], [9.4, 45.12], [9.7, 45.07], [10.0, 45.11], [10.5, 45.0], [10.9, 45.05], [11.13, 45.06], [11.43, 44.94], [11.62, 44.83], [12.1, 44.72], [12.28, 44.68]], [[9.45, 44.75], [9.55, 44.9], [9.6, 45.03], [9.62, 45.083]]], riverNames: [['Padus', 10.1, 45.1], ['Trebia', 9.52, 44.84]], seas: [], peaks: [['Appenninus', 9.55, 44.68, 2]] },
    lessons: { years: 3, goals: [['residents', 600], ['fed', 80], ['works', ['barracks', 'clinic']], ['reserve', 2000]] },
    patron: 'Gaius Lutatius', icon: 'military', folk: 'Boii and Insubres',
    peoples: [{ name: 'Boii', from: 2, where: 'on the plain towards Mutina', strength: 60, stance: 'truce', look: 'gaul', turns: [{ on: 'boii-rise', to: ['hostile', 60] }, { year: 191, at: 200, to: ['friendly', 25], title: 'The Boii give themselves up', text: 'Publius Scipio Nasica has beaten the Boii, and the whole people has surrendered. He has taken hostages and nearly half of their land (Livy 36.38–39).' }], note: 'Rome has hostages of theirs. They have long been waiting for a chance to throw it off, and rise as soon as the colony is there (Polybius 3.40).' },
      { name: 'Insubres', from: 1, where: 'across the Padus, about Mediolanum', strength: 55, stance: 'truce', look: 'gaul', turns: [{ on: 'boii-rise', to: ['hostile', 55] }, { year: 194, at: 120, to: ['friendly', 35], title: 'The Insubres beaten again', text: 'Lucius Valerius Flaccus has beaten the Insubres, and the Boii who had come to rouse them, in a hard battle near Mediolanum (Livy 34.46).' }] },
      { name: 'Anares', from: 1, strength: 15, stance: 'friendly', subject: true, look: 'gaul' },
      { name: 'Cenomani', from: 0, strength: 40, stance: 'ally', look: 'gaul', turns: [{ on: 'placentia-sacked', to: ['hostile', 40] }, { year: 197, at: 130, to: ['ally', 40], title: 'The Cenomani stand aside', text: 'Gaius Cornelius has beaten the Insubres on the Mincius. The elders of the Cenomani had promised him that their young men would not fight (Livy 32.30).' }] }],
  },
  'brundisium-244': {
    hazards: ['tempest', 'locusts'],
    eras: [{ start: 200, name: 'The gate to the East', blurb: 'Rome declares war on Philip of Macedon. The consul’s army and fleet cross from Brundisium.', peoples: [['friendly', 20], { name: 'Illyrians', from: 'sea', strength: 25, stance: 'friendly', note: 'Their king Pleuratus comes to the consul’s camp this winter and offers his help against Philip (Livy 31.28).' }, ['tributary', 15]] }],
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
    peoples: [{ name: 'Messapians', from: 1, strength: 25, stance: 'friendly' },
      { name: 'Illyrians', from: 'sea', strength: 35, stance: 'friendly', turns: [{ on: 'illyria', to: ['hostile', 45] }, { on: 'illyria-peace', to: ['friendly', 20] }], note: 'The kingdom across the strait is not at war with Rome. Its people have long robbed ships from Italy, and its rulers say that they cannot forbid a private man to do so (Polybius 2.8).' },
      { name: 'Sallentini', from: 2, strength: 15, stance: 'tributary', subject: true }],
  },
  'aquileia-181': {
    hazards: ['quake', 'flood'],
    eras: [{ start: 169, name: 'Fifteen hundred families', blurb: 'The envoys have told the senate that the colony needs stronger defences against Istrians and Illyrians. Fifteen hundred families are enrolled to strengthen it.', peoples: [['tributary', 25], ['friendly', 30], ['friendly', 20], ['truce', 40]] }],
    harbour: { at: [13.371, 45.77], via: ['histria'] },
    town: 'Aquileia', place: 'aquileia', atlas: 'aquileia-lagoon', founded: 181, start: 181,
    innerWater: 'Lagoon',
    // The rival houses: the Barbii are the commonest family on Aquileia's inscriptions; the others are invented.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    // The Caesernii, like the Barbii, are among the leading families on Aquileia's inscriptions.
    houses: [['Gaius Barbius', 'wine', 'colonist'], ['Lucius Statius', 'iron', 'colonist'], ['Quintus Etuvius', 'salt', 'colonist'], ['Publius Caesernius', 'iron', 'colonist'], ['Gaius Vibius', 'wool', 'colonist'], ['Titus Annius', 'grain', 'colonist']],
    name: 'Aquileia · The northern march', geography: 'Aquileia on the Natiso by the lagoon · Venetia',
    office: 'aquileia-magistracy', officeName: latin, profile: 'latin-colony', italy: true, coastal: true, navigation: 'fluvial', romeDays: 22, fever: 2,
    herds: [60, 25, 170], neighbors: ['Patavium', 'Opitergium', 'Tergeste', 'Altinum'], climate: 'wet',
    initial: { treasury: 2200, grain: 3200, timber: 600 }, routes: [['road', 520, 9], ['road', 480, 11], ['road', 420, 4], ['river', 1200, 6]],
    source: 'https://www.perseus.tufts.edu/hopper/text?doc=Liv.+40.34', authority: 'Livy 40.34',
    interpretation: 'In 181 BCE three thousand infantrymen, as well as centurions and cavalry, received land at the head of the Adriatic (Livy 40.34).',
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
      blurb: 'Three thousand foot soldiers at the far edge of Italy. A river port above the lagoon, with Istrians and Alpine Gauls beyond.' },
    briefing: [['tower', 'Guard the march', 'Gauls tried to settle here only two years ago, and the Istrians raid from the east. Towers and a drill ground keep the colony safe.'], ['landing', 'Use the river and lagoon', 'The Natiso links the town to the lagoon and the sea. Grain comes by water.'], ['people', 'Grow or wither', 'The colony is far from Rome and short of men. In 169 BCE it will ask for more settlers.']],
    landscape: { scenery: ['snow', 'camp'], name: 'Aquileia · lagoon plain', landform: 'Alluvial plain · lagoon shore', waterLabel: 'Natiso and the lagoon', sanctuary: 'River shrine', clusters: ['Lagoon farms', 'Natiso meadows', 'Plain grainlands', 'Foothill farmsteads'], palette: { land: '#8fa476', roof: '#a3644b', water: '#6a9aa0' }, caption: 'Aquileia on its river above the lagoon, with the Alpine foothills to the north.' },
    region: { bounds: [12.7, 45.3, 14.1, 46.2], rivers: [[[13.42, 46.15], [13.4, 45.95], [13.37, 45.77], [13.4, 45.66]], [[13.55, 46.1], [13.52, 45.9], [13.55, 45.72]]], riverNames: [['Natiso', 13.35, 45.9], ['Sontius', 13.6, 45.95]], seas: [['Mare Hadriaticum', 13.2, 45.5]], peaks: [['Alpes Iuliae', 13.6, 46.15, 2]] },
    lessons: { years: 4, goals: [['residents', 600], ['fed', 80], ['works', ['barracks', 'clinic']], ['reserve', 2000]] },
    patron: 'Lucius Manlius', icon: 'tower', folk: 'Istrians and Carni',
    peoples: [{ name: 'Istri', from: 2, strength: 45, stance: 'hostile', turns: [{ on: 'istria-subdued', to: ['tributary', 25] }], note: 'They tried to stop the colony from being founded, and a Roman army was sent against them (Livy 40.26).' },
      { name: 'Carni', from: 1, where: 'in the mountains to the north', at: [13.0, 46.45], strength: 30, stance: 'friendly', look: 'gaul' },
      { name: 'Veneti of the lagoons', from: 3, strength: 20, stance: 'friendly', subject: true, note: 'The Veneti as a people are old allies of Rome. These are their fishing and salt villages inside the colony’s bounds.' },
      { name: 'Iapydes', from: 2, strength: 40, stance: 'friendly', turns: [{ year: 171, at: 150, to: ['truce', 40], title: 'The consul came by', text: 'Gaius Cassius set out for Macedonia by land without asking the senate, and has been called back. On his way he burnt and plundered among the Carni, the Istrians and the Iapydes, who thought that he was a friend (Livy 43.1, 43.5).' }], note: 'In 170 their envoys complain at Rome that a consul plundered them in time of peace (Livy 43.5).' }],
  },
  'tarraco-218': {
    hazards: ['tempest'],
    eras: [{ start: 197, name: 'Hither Spain', blurb: 'Rome makes two provinces of Spain and sends a praetor to each. The tribes rise almost at once.', peoples: [['friendly', 30], ['friendly', 35], ['hostile', 35], ['ally', 20], { name: 'Bergistani', from: 1, where: 'in the mountains to the north', at: [1.85, 42.1], strength: 30, stance: 'hostile', look: 'iberian', turns: [{ year: 195, at: 230, to: GONE, title: 'The Bergistani are sold', text: 'The Bergistani have risen twice in one year. Cato has taken their seven forts a second time and sold them all as slaves (Livy 34.16).' }], note: 'Seven small forts in the hills, and a name for robbery (Livy 34.16, 34.21).' }] }],
    harbour: { at: [1.258, 41.117], via: ['iberus'] },
    // Gnaeus Scipio left the Rhône in September at the earliest (Polybius 3.49, 3.76), and wintered here. The month is inferred.
    town: 'Tarraco', place: 'tarraco', atlas: 'tarraco-base', founded: 218, start: 218, opens: 210,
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
    treaty: true, peoples: [{ name: 'Cessetani', from: 2, strength: 30, stance: 'friendly', subject: true, look: 'iberian', note: 'The people of Kese, the Iberian town beside which the Scipios made their base.' },
      { name: 'Ilergetes', from: 1, where: 'about Ilerda', strength: 50, stance: 'hostile', look: 'iberian', turns: [{ year: 208, at: 90, to: ['friendly', 50], title: 'Indibilis changes sides', text: 'Indibilis and Mandonius have left Hasdrubal with all their people and come over to Scipio (Livy 27.17).' }, { year: 206, at: 210, to: ['hostile', 45], title: 'They say that Scipio is dead', text: 'Scipio has been ill, and Spain has heard that he is dead. Mandonius and Indibilis have called out their people and are plundering Rome’s allies (Livy 28.24).' }, { year: 205, at: 120, to: ['friendly', 30], title: 'Indibilis is dead', text: 'The Ilergetes rose again as soon as Scipio had gone. Indibilis has fallen, and his people have to give up Mandonius and their arms (Livy 29.1–3).' }] },
      { name: 'Lacetani', from: 1, where: 'in the wooded hills inland', strength: 35, stance: 'hostile', look: 'iberian' },
      { name: 'Greeks of Emporion', from: 0, where: 'at Emporiae', city: true, strength: 20, stance: 'ally' },
      { name: 'Carthaginians', from: 2, where: 'beyond the Ebro', strength: 60, stance: 'hostile', look: 'libyan', turns: [{ year: 206, at: 180, to: GONE, title: 'The Carthaginians leave Spain', text: 'Scipio has beaten their last great army. Mago has sailed away, and Gades has opened its gates to Rome (Livy 28.12–16, 28.36–37).' }], note: 'In the autumn of 218 Hasdrubal crosses the river and kills the men of the fleet who are scattered in the fields near Tarraco (Livy 21.61).' }],
  },
  'puteoli-194': {
    hazards: ['quake', 'tempest', 'locusts'],
    eras: [{ start: 105, name: 'Little Delos', blurb: 'Puteoli has become the great harbour of Italy. The duumvirs let a contract for a wall before the temple of Serapis; the Cimbri are loose in Gaul.', peoples: [['ally', 30], ['friendly', 25], { name: 'slaves of Titus Vettius', from: 2, where: 'on the estates about Capua', strength: 0, stance: 'friendly', party: true, look: 'rustic', turns: [{ year: 104, at: 70, to: ['hostile', 40], title: 'A debtor arms his slaves', text: 'Titus Vettius, a young knight, has bought a girl for more than he can ever pay. He has put weapons into the hands of his slaves, killed the men who came for the money, and calls himself a king (Diodorus 36.2).' }, { year: 104, at: 160, to: GONE, title: 'Vettius is betrayed', text: 'The praetor Lucius Lucullus has won over Apollonius, who commanded for Vettius. Vettius has killed himself, and his people have died with him (Diodorus 36.2).' }], note: 'The praetor who is sent against them has to raise four thousand men (Diodorus 36.2).' },
        { name: 'Samnites of Gaius Papius', from: 2, where: 'about Nola and Nuceria', strength: 0, stance: 'friendly', party: true, turns: [{ year: 90, at: 90, to: ['hostile', 60], title: 'Samnites on the plain', text: 'Gaius Papius has Nola, Stabiae and Salernum, has stripped the country about Nuceria, and lies before Acerrae (Appian, Civil Wars 1.42).' }, { year: 89, at: 110, to: GONE, title: 'Beaten under the walls of Nola', text: 'Lucius Sulla has beaten Lucius Cluentius near Pompeii and chased him to Nola, where only one gate was opened (Appian, Civil Wars 1.50).' }], note: 'The Italian allies, who have risen for the citizenship.' },
        { name: 'men of Gaius Norbanus', from: 2, where: 'at Capua', strength: 0, stance: 'friendly', party: true, look: 'roman', turns: [{ year: 83, at: 90, to: ['hostile', 45], title: 'Two Roman armies in Campania', text: 'Sulla is back from Asia, and the consul Gaius Norbanus holds Capua against him. Each lays waste whatever is not on his side (Appian, Civil Wars 1.84, 1.86).' }, { on: 'colline-gate', to: GONE }], note: 'The party of Marius and Cinna. Which side Puteoli took is not recorded.' }] }],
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
    interpretation: 'A colony of three hundred Roman citizens founded in 194 BCE at the old Greek port of Dikaiarcheia.',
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
      blurb: 'Three hundred Roman citizens at an old Greek port on the bay. Their votes count at Rome, and so does their trade.' },
    briefing: [['amphora', 'Make the port pay', 'Ships from Greece, Africa and the East already call here. A quay and warehouses turn passing trade into revenue.'], ['people', 'Vote at Rome', 'The colonists are Roman citizens. Each year the propertied travel to Rome for the elections.'], ['grain', 'Buy your bread', 'The volcanic hills grow vines and little grain. Most food comes by sea.']],
    landscape: { scenery: ['harbour'], name: 'Puteoli · Phlegraean shore', landform: 'Volcanic headland · bay', waterLabel: 'Bay of Puteoli', sanctuary: 'Harbour temple', clusters: ['Crater farms', 'Shore farms', 'Lake-side farms', 'Hill farmsteads'], palette: { land: '#a3a072', roof: '#b4704e', water: '#4d8ea6' }, caption: 'Puteoli on its headland over the bay, with crater hills and vineyards behind.' },
    region: { bounds: [13.75, 40.6, 14.65, 41.15], rivers: [[[14.25, 41.1], [14.12, 41.02], [14.03, 40.98]]], riverNames: [['Clanis', 14.15, 41.04]], seas: [['Sinus Cumanus', 14.15, 40.72]], lakes: [['Lacus Avernus', 14.075, 40.839, .012, .008]], peaks: [['Vesuvius', 14.426, 40.821, 3], ['Gaurus', 14.09, 40.86, 1]] },
    lessons: { years: 4, goals: [['residents', 600], ['fed', 85], ['works', ['harbor', 'warehouse']], ['reserve', 4000]] },
    patron: 'Quintus Minucius Thermus', icon: 'amphora', folk: 'Campanians and Greeks',
    peoples: [{ name: 'Greeks of Neapolis', from: 1, where: 'at Neapolis', city: true, strength: 30, stance: 'ally' },
      { name: 'Campanians', from: 2, where: 'about Capua', strength: 25, stance: 'friendly', note: 'In 211 Rome took their land, their council and their magistrates for having gone over to Hannibal (Livy 26.16). The colony’s fields were theirs (34.45).' }],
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
    interpretation: 'In 171 BCE over four thousand sons of Roman soldiers and Spanish women asked the senate for a town. At Carteia those who wished to stay could join the new Latin colony and receive land.',
    map: { town: [30, 26], ops: [['sea', 's', 44, 2.5, 7, .06], ['river', 'y', 12, .03, 1.5, 9, 2, 0, 46], ['blob', 'hill', 58, 44, 5, 9, 1], ['blob', 'hill', 50, 8, 9, 6, 1], ['blob', 'forest', 52, 10, 7, 5, 1], ['rect', 'forest', 0, 0, 63, 2, .5], ['rect', 'field', 18, 5, 44, 14, .9], ['rect', 'field', 0, 20, 8, 40, .8], ['rect', 'field', 42, 30, 54, 40, .8],
      ['hilltown', 7, 2, [[19, 26], [41, 26], [30, 37]], [4, 2, 3, 3], 1.3], ['core', [1, 0], [-1, -4], [-1, 0], [1, 4], [3, 2]], ['lane', 19, 26, 15, 26], ['lane', 41, 26, 63, 22], ['lane', 30, 37, 30, 42], ['put', 30, 42, 'landing'], ['put', 33, 42, 'fishery'], ['put', 36, 42, 'housing', 'private'], ['put', 26, 42, 'housing', 'private'], ['put', 24, 22, 'tower'],
      ['farms', 20, 6, 8, 4], ['estates', 0, 4, 62, 40]] },
    title: { region: 'Hispania Ulterior · Strait of Gades', at: [-5.41, 36.18], icon: 'fishery', label: 'right', tags: [['people', 'Sons of soldiers'], ['fishery', 'Tunny and fish sauce'], ['military', 'Lusitanian raids']], blurb: 'Four thousand sons of Roman soldiers and Spanish mothers, given a town of their own on the strait. The first Latin colony beyond Italy.' },
    briefing: [['people', 'A town for the soldiers’ sons', 'Your colonists have Roman fathers and Spanish mothers. The people of Carteia who wish to stay may take land alongside them.'], ['fishery', 'Live off the strait', 'Tunny run past the bay every spring. Boats, salt and vats turn them into the fish sauce the whole sea buys.'], ['military', 'Watch the north', 'Lusitanian bands raid down into the valley of the Baetis. Rome’s one praetor for both Spains is far away.']],
    landscape: { scenery: ['harbour'], name: 'Carteia · Bay of Calpe', landform: 'Bay shore · river mouth · the Rock', waterLabel: 'Fretum Gaditanum', sanctuary: 'Shrine of Hercules-Melqart', clusters: ['Bay farms', 'River farms', 'Marsh-edge farms', 'Hill pastures'], palette: { land: '#b3a56f', roof: '#b06c48', water: '#4a8cab' }, caption: 'Carteia on its low hill by the river mouth, the Rock of Calpe across the bay and Africa beyond the strait.' },
    region: { bounds: [-6.4, 35.7, -4.3, 36.9], rivers: [[[-5.45, 36.5], [-5.44, 36.3], [-5.43, 36.18]], [[-5.9, 36.85], [-6.0, 36.7], [-6.2, 36.6]]], riverNames: [['Palmones', -5.5, 36.32]], seas: [['Fretum Gaditanum', -5.5, 35.95], ['Oceanus', -6.25, 36.2]], peaks: [['Calpe', -5.345, 36.14, 1], ['Abila', -5.3, 35.89, 1]] },
    lessons: { years: 4, goals: [['residents', 520], ['fed', 85], ['works', ['fishery', 'garum']], ['reserve', 2500]] },
    patron: 'Lucius Canuleius', icon: 'fishery', folk: 'Turdetani and Punic townsfolk',
    peoples: [{ name: 'Turdetani', from: 2, where: 'in the valley of the Baetis', strength: 25, stance: 'friendly', look: 'iberian' },
      { name: 'Lusitani', from: 0, where: 'in the hills to the north-west', at: [-7.6, 38.4], strength: 35, stance: 'hostile', look: 'iberian', note: 'No war with them is recorded this year. The poorest of their young men gather in the hills and live by plunder, and no general has ever put a stop to it (Diodorus 5.34).' },
      { name: 'Bastuli', from: 1, strength: 20, stance: 'tributary', subject: true, look: 'iberian', note: 'The coast about Calpe belongs to the Bastetani, whom some call Bastuli (Strabo 3.1.7).' },
      { name: 'Mauri', from: 'sea', strength: 35, stance: 'friendly', look: 'libyan', note: 'The Moors across the strait have kings of their own, and no quarrel with Rome is recorded at this time.' }],
  },
  'narbo-118': {
    hazards: ['flood', 'tempest'],
    eras: [{ start: 45, name: 'Veterans of the Tenth', blurb: 'Caesar refounds the colony with the veterans of his Tenth legion. It is the chief town of Roman Gaul.', peoples: [['ally', 30], ['ally', 40], ['ally', 20], ['friendly', 30], { name: 'men of Sextus Pompeius', from: 3, where: 'in the Pyrenees', at: [1.6, 42.3], strength: 0, stance: 'friendly', party: true, look: 'roman', turns: [{ on: 'munda-peace', to: ['hostile', 30], title: 'Pompey’s other son', text: 'Sextus Pompeius got away from Corduba and is hiding among the Lacetani, in the Pyrenees. His father’s old soldiers are finding their way to him (Cassius Dio 45.10; Appian, Civil Wars 4.83).' }, { year: 44, at: 210, to: GONE, title: 'Sextus Pompeius comes to terms', text: 'Sextus Pompeius may come home. Antony has proposed it, and he is to have money for his father’s house and lands (Appian, Civil Wars 3.4).' }], note: 'From here Pompey’s younger son fought Caesar’s generals (Strabo 3.4.10).' }] }],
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
    peoples: [{ name: 'Volcae Arecomici', from: 2, strength: 35, stance: 'friendly', look: 'gaul' },
      { name: 'Volcae Tectosages', from: 1, where: 'about Tolosa', strength: 55, stance: 'friendly', look: 'gaul', turns: [{ year: 107, at: 200, to: ['hostile', 55], title: 'Tolosa changes sides', text: 'Tolosa had a treaty with Rome. Now it hopes for the Cimbri, and has put the Roman garrison in chains (Cassius Dio 27, fr. 90).' }, { on: 'tolosa-gold', to: ['friendly', 35] }] },
      { name: 'Atacini', from: 1, strength: 20, stance: 'friendly', subject: true, look: 'gaul', note: 'The people of the Atax, in whose country the colony stands (Pomponius Mela 2.75).' },
      { name: 'Ruteni', from: 1, where: 'in the hills to the north', at: [2.57, 44.35], strength: 40, stance: 'friendly', look: 'gaul', note: 'Rome beat them in 121 together with the Arverni, and left them their land and their laws (Caesar, Gallic War 1.45).' },
      { name: 'Cimbri', from: 2, where: 'this side of the Rhodanus', strength: 0, stance: 'friendly', party: true, look: 'gaul', turns: [{ on: 'arausio', to: ['hostile', 90] }, { year: 104, at: 90, to: GONE, title: 'The Cimbri go over the mountains', text: 'The Cimbri have laid waste everything between the Rhodanus and the Pyrenees, and have gone over a pass into Spain (Livy, Periochae 67).' }], note: 'A whole people on the march, with its wagons and children. Nobody knows where it means to stop.' }],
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
    peoples: [{ name: 'Sicyonians', from: 0, where: 'at Sicyon', city: true, strength: 20, stance: 'friendly' },
      { name: 'Greeks of the Corinthia', from: 1, strength: 10, stance: 'tributary', subject: true },
      { name: 'men of Marcus Brutus', from: 2, where: 'at Athens', strength: 0, stance: 'friendly', party: true, look: 'roman', turns: [{ year: 44, at: 215, to: ['truce', 35], title: 'Brutus is at Athens', text: 'Marcus Brutus has come to Athens and goes to hear the philosophers. He is also writing to the commanders in Macedonia, and collecting the young Romans who study there (Plutarch, Brutus 24).' }, { on: 'philippi', to: GONE }], note: 'He killed Caesar, and this is Caesar’s colony.' },
      { name: 'men of the young Caesar', from: 3, where: 'in the gulf', strength: 0, stance: 'friendly', party: true, look: 'roman', turns: [{ year: 31, at: 130, to: ['hostile', 50], title: 'Agrippa in the gulf', text: 'Marcus Agrippa has surprised Leucas and taken Patrae from Antony’s admiral. You are on Antony’s side of the world, and next up the gulf (Cassius Dio 50.13).' }, { on: 'actium', to: GONE }], note: 'Before the battle of Actium Agrippa takes Corinth as well (Cassius Dio 50.13).' }],
  },
  'carthage-122': {
    hazards: ['locusts', 'tempest'],
    eras: [{ start: 44, name: 'Caesar’s Carthage', blurb: 'A century after the destruction and eighty years after Gracchus’ colony was disowned, Caesar orders Carthage founded again. The settlers of the Rubrian law have farmed here all the while.', peoples: [{ name: 'Numidians', from: 1, where: 'in the west, about Cirta', at: [6.61, 36.36], strength: 35, stance: 'friendly', look: 'libyan', turns: [{ year: 43, at: 290, to: ['hostile', 35] }, { year: 42, at: 150, to: ['friendly', 35] }], note: 'Caesar gave the west of their kingdom to Publius Sittius and to Bocchus. After his death the prince Arabio comes home from Spain, kills Sittius and drives Bocchus out (Appian, Civil Wars 4.54).' }, ['tributary', 20], ['friendly', 30], { name: 'men of Titus Sextius', from: 1, where: 'in the new province, beyond Tunes', strength: 45, stance: 'friendly', party: true, look: 'roman', turns: [{ year: 43, at: 290, to: ['hostile', 45], title: 'Two governors, one Africa', text: 'The three men at Rome have given all Africa to the young Caesar, and Titus Sextius, who governs the new province, wants the old one for him. Quintus Cornificius says that he has it from the senate. You live in it (Appian, Civil Wars 4.53).' }, { year: 42, at: 150, to: GONE, title: 'One governor for Africa', text: 'Cornificius has been killed outside Utica by Arabio’s horsemen. Sextius has both provinces, and has pardoned everybody (Appian, Civil Wars 4.55–56).' }], note: 'The governor of Africa Nova, which was Numidia until 46.' }] }],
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
    peoples: [{ name: 'Numidae', from: 1, where: 'in their kingdom to the west', strength: 55, stance: 'ally', look: 'libyan', turns: [{ on: 'cirta', to: ['hostile', 55] }, { on: 'jugurtha-taken', to: ['ally', 40] }] },
      { name: 'Libyphoenices', from: 2, strength: 20, stance: 'tributary', subject: true, look: 'libyan', note: 'The Punic-speaking farmers of the old territory, left on their land as payers of tribute when Carthage fell (Appian, Punica 135).' },
      { name: 'Gaetuli', from: 1, where: 'in the steppe to the south', at: [8.6, 34.6], strength: 35, stance: 'friendly', look: 'libyan', note: 'Herdsmen beyond Numidia. In Jugurtha’s day most of them had not yet heard the name of Rome (Sallust, Jugurtha 80).' }],
  },
  'palma-123': {
    hazards: ['tempest'],
    harbour: { at: [2.65, 39.55], via: ['iberus', 'palos', 'sardinia'] },
    // The towns were founded when the islands had been taken, and a consul of 123 campaigned in the summer. The month is inferred.
    town: 'Palma', place: 'palma', atlas: 'palma-bay', founded: 123, start: 123, opens: 210,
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
    title: { region: 'Insulae Baliares · bay of Palma', at: [2.65, 39.57], icon: 'landing', label: 'right', tags: [['military', 'Slingers'], ['landing', 'An island harbour'], ['people', 'Romans from Iberia']], blurb: 'Metellus has brought three thousand Romans from Spain to the islands. The slingers here can break a shield or a helmet (Strabo 3.5.1, Diodorus 5.18).' },
    briefing: [['landing', 'Make the bay a port', 'Everything the town needs and everything it sells crosses the sea. A harbour first; ships to Tarraco and to Italy after.'], ['military', 'Win the slingers', 'The islanders fought Metellus from rafts with three slings apiece. Rome will pay well for such men, if they will serve.'], ['people', 'Plant an Iberian Rome', 'Your settlers were born in Spain to Roman fathers. The island has wine to plant, salt to rake and no Roman town but yours and Pollentia.']],
    landscape: { scenery: ['harbour'], name: 'Palma · the great bay', landform: 'Bay shore · plain under a mountain wall', waterLabel: 'Mare Balearicum', sanctuary: 'Shrine on the shore', clusters: ['Farms of the plain', 'Bayside farms', 'Foothill farms', 'Mountain pastures'], palette: { land: '#b8a870', roof: '#b46e48', water: '#3f93a6' }, caption: 'Palma on its low rise above the bay, pine hills behind and the plain running east.' },
    region: { bounds: [1.9, 39.1, 3.6, 40.1], rivers: [], riverNames: [], seas: [['Mare Balearicum', 2.45, 39.28]], peaks: [] },
    lessons: { years: 4, goals: [['residents', 560], ['fed', 85], ['works', ['harbor', 'winepress']], ['reserve', 3000]] },
    patron: 'Quintus Caecilius Metellus', icon: 'landing', folk: 'Baliares and Romans from Iberia',
    peoples: [{ name: 'Baliares', from: 3, strength: 30, stance: 'tributary', subject: true, look: 'iberian', note: 'The islanders, the best slingers known, who went all but naked and were called Gymnesians for it (Strabo 3.5.1; Diodorus 5.17–18).' },
      { name: 'Ebusitani', from: 1, where: 'at Ebusus', city: true, strength: 15, stance: 'friendly', look: 'libyan' },
      { name: 'Baliares of the hills', from: 0, where: 'in the mountains along the north coast', at: [2.78, 39.8], strength: 25, stance: 'hostile', look: 'iberian', turns: [{ on: 'balearic-triumph', to: GONE }], note: 'When Metellus had landed the islanders ran for the nearest hills, and had to be hunted there before they were beaten (Florus 1.43).' }],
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
    peoples: [{ name: 'Sinopeis', from: 2, strength: 20, stance: 'tributary', subject: true, note: 'The Greek citizens, colonists of Miletus long ago, who keep part of the city and its territory beside the Romans (Strabo 12.3.11).' },
      { name: 'Paphlagones', from: 1, where: 'in the mountains inland', strength: 35, stance: 'friendly' },
      { name: 'Galatae', from: 3, where: 'beyond the Halys, about Ancyra', at: [32.86, 39.94], strength: 45, stance: 'ally', look: 'gaul' },
      { name: 'Bosporans', from: 'sea', strength: 30, stance: 'truce', note: 'Caesar told Mithridates of Pergamon to take their kingdom from Asander. Asander has killed him, and nobody has called him to account (Strabo 13.4.3; Cassius Dio 42.48).' }],
  },
  'lugdunum-43': {
    hazards: ['flood'],
    // The senate gave its order after the news from Mutina, and before it knew that Lepidus had joined Antony (Cassius Dio 46.50): in May.
    town: 'Lugdunum', place: 'lugdunum', atlas: 'lugdunum-confluence', founded: 43, start: 43, opens: 90,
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
    region: { bounds: [4.0, 45.2, 5.7, 46.3], rivers: [[[4.86, 46.3], [4.83, 46.05], [4.8, 45.85], [4.83, 45.73]], [[5.7, 45.82], [5.3, 45.84], [4.95, 45.79], [4.83, 45.73], [4.8, 45.64], [4.775, 45.585], [4.82, 45.555], [4.866, 45.525], [4.85, 45.49], [4.77, 45.46], [4.75, 45.35], [4.8, 45.2]]], riverNames: [['Arar', 4.72, 46.1], ['Rhodanus', 5.3, 45.9]], seas: [], peaks: [['Iura', 5.6, 46.2, 2]] },
    lessons: { years: 4, goals: [['residents', 620], ['fed', 85], ['works', ['warehouse', 'emporium']], ['reserve', 3500]] },
    patron: 'Lucius Munatius Plancus', icon: 'route', folk: 'Segusiavi and Romans from Vienna',
    peoples: [{ name: 'Allobroges', from: 0, where: 'about Vienna', strength: 45, stance: 'friendly', look: 'gaul', note: 'Vienna is their city, and they drove the Romans out of it (Cassius Dio 46.50). In June 43 their horsemen hold the crossings of the Isara for Plancus (Cicero, Letters to Friends 11.13a).' },
      { name: 'Segusiavi', from: 3, strength: 20, stance: 'tributary', subject: true, look: 'gaul', note: 'The people in whose country the colony stands (Strabo 4.3.2).' },
      { name: 'Aedui', from: 3, where: 'about Bibracte', strength: 50, stance: 'ally', look: 'gaul' },
      { name: 'Helvetii', from: 2, strength: 30, stance: 'friendly', look: 'gaul' },
      { name: 'men of Lepidus and Antony', from: 0, where: 'beyond Vienna, south of the Isara', strength: 0, stance: 'friendly', party: true, look: 'roman', turns: [{ year: 43, at: 97, to: ['hostile', 60], title: 'Lepidus has joined Antony', text: 'Marcus Lepidus and Antony have made one army of their two. Plancus has come back over the Isara and broken the bridge behind him (Cicero, Letters to Friends 10.23).' }, { year: 43, at: 205, to: GONE, title: 'Plancus makes his choice', text: 'Asinius Pollio has reconciled Plancus with Antony, and Plancus has gone over to him with three legions (Appian, Civil Wars 3.97).' }], note: 'Plancus holds Gaul for the senate until the autumn of 43. These two do not.' }],
  },
  'luna-177': {
    hazards: ['flood', 'tempest'],
    harbour: { at: [10.0, 44.05], via: ['ligurian', 'corsica'] },
    town: 'Luna', place: 'luna', atlas: 'luna-harbour', founded: 177, start: 177,
    innerWater: 'Harbour basin',
    // The rival houses: the Titinii are a leading family of Luna under Nero (CIL XI 1331); the others are invented.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    // No native house: the Apuans had been deported to Samnium three years before (Livy 40.38, 40.41).
    houses: [['Lucius Titinius', 'wine', 'colonist'], ['Gaius Marcilius', 'wool', 'colonist'], ['Quintus Avillius', 'grain', 'colonist'], ['Publius Turpilius', 'salt', 'colonist'], ['Marcus Saufeius', 'iron', 'colonist'], ['Sextus Tettius', 'fish', 'colonist']],
    name: 'Luna · Two thousand citizens on the Macra', geography: 'Luna at the mouth of the Macra · the Ligurian march',
    office: 'duumvir', officeName: null, profile: 'citizen-colony', italy: true, coastal: true, navigation: 'coastal', romeDays: 14, fever: 1,
    herds: [60, 45, 160], neighbors: ['Pisae', 'Luca', 'Mutina', 'Genua'], climate: 'wet',
    initial: { treasury: 2800, grain: 3200, timber: 500, stone: 240 }, routes: [['road', 600, 3], ['road', 460, 3], ['road', 380, 6], ['sea', 1100, 2]],
    source: 'https://www.perseus.tufts.edu/hopper/text?doc=Liv.+41.13', authority: 'Livy 41.13.4–5',
    interpretation: 'Two thousand Roman citizens were settled at Luna in 177 BCE, on land taken from the Ligurians that had been Etruscan before them. The harbour had served Rome’s fleets for a generation. Three years earlier some forty-seven thousand Apuans had been moved from here to Samnium, by Livy’s count. Others were still in the hills.',
    map: { town: [32, 28], ops: [
      ['sea', 's', 47, 1.5, 9, .1], ['river', 'y', 14, .02, 1.5, 9, 2], ['rect', 'hill', 0, 8, 8, 52, .5], ['blob', 'water', 22, 43, 4, 3, 0], ['blob', 'water', 51, 45, 6, 2, 0],
      ['blob', 'hill', 58, 8, 11, 9, 1], ['blob', 'hill', 62, 24, 5, 9, 1], ['blob', 'forest', 47, 4, 8, 4, 1], ['blob', 'forest', 60, 34, 4, 5, 1], ['blob', 'forest', 4, 12, 4, 6, 1],
      ['rect', 'field', 18, 3, 40, 15, .9], ['rect', 'field', 46, 17, 55, 40, .9], ['rect', 'field', 18, 18, 20, 36, .8],
      ['grid', [[20, 28], [44, 28], [32, 17], [32, 38]], [5, 3, 4, 4]], ['core', [1, 0], [-1, -4], [-1, 0], [1, 4], [3, 0]],
      ['lane', 44, 28, 63, 34], ['lane', 32, 17, 26, 0], ['lane', 20, 28, 17, 28], ['lane', 24, 34, 24, 39], ['put', 24, 40, 'landing'], ['put', 45, 20, 'tower'], ['put', 19, 20, 'tower'],
      ['farms', 22, 5, 6, 5], ['estates', 16, 2, 56, 42]] },
    title: { region: 'Liguria · mouth of the Macra', at: [10.017, 44.064], icon: 'mountain', label: 'above', tags: [['shield', 'Ligurian march'], ['landing', 'A harbour for fleets'], ['people', 'Roman citizens']],
      blurb: 'Two thousand Roman citizens on the edge of Liguria. Behind them stand pale mountains full of raiders; before them lies a harbour big enough for a war fleet.' },
    briefing: [['shield', 'Hold the march', 'Rome has moved the Apuans to Samnium, all but the ones it did not find. They are up there still, and they remember whose land this was. Towers and a drill ground come before temples.'], ['landing', 'Use the great harbour', 'Cato’s warships gathered here for Spain eighteen years ago. In a year of war the consuls billet their allies on you; in a quiet one the quays can earn.'], ['groma', 'Keep the boundary stones', 'Three commissioners drew the lots, and the Pisans already say the lots are theirs. Keep the survey safe: one day the senate will ask to see it.']],
    landscape: { scenery: ['harbour', 'camp'], name: 'Luna · below the pale mountains', landform: 'Coastal plain · river mouth', waterLabel: 'Portus Lunae', sanctuary: 'Temple of Luna', clusters: ['Macra farms', 'Coast-road farms', 'Lagoon farms', 'Foothill pastures'], palette: { land: '#93a673', roof: '#ac684a', water: '#4f8a9c' }, caption: 'Luna on its low shelf between the mouth of the Macra and the lagoon, the Apuan mountains rising straight from the plain behind.' },
    region: { bounds: [8.8, 43.5, 11.1, 44.85], rivers: [[[9.88, 44.38], [9.93, 44.27], [9.95, 44.17], [9.98, 44.08], [9.985, 44.045]], [[9.62, 44.32], [9.75, 44.24], [9.86, 44.19], [9.94, 44.16]], [[10.4, 44.1], [10.5, 43.95], [10.45, 43.86], [10.38, 43.73]], [[11.1, 43.72], [10.7, 43.68], [10.4, 43.71], [10.28, 43.69]]], riverNames: [['Macra', 9.84, 44.33], ['Auser', 10.52, 43.98], ['Arnus', 10.8, 43.66]], seas: [['Mare Ligusticum', 9.55, 43.85]], peaks: [['Anidus', 10.2, 44.1, 2], ['Ballista', 10.55, 44.42, 2]] },
    lessons: { years: 4, goals: [['residents', 640], ['fed', 85], ['works', ['tower', 'harbor']], ['reserve', 2600]] },
    patron: 'Marcus Aemilius Lepidus', icon: 'mountain', folk: 'Ligurians and Etruscans',
    peoples: [{ name: 'Apuan Ligurians', from: 2, where: 'in the mountains behind the town', strength: 45, stance: 'hostile', look: 'gaul', turns: [{ on: 'luna-ravaged', to: ['friendly', 25] }], note: 'Those who were left. Two Roman armies moved some forty-seven thousand of their people to Samnium in 180 (Livy 40.38, 40.41).' },
      { name: 'Friniate Ligurians', from: 2, where: 'in the Apennine, this side of Mutina', strength: 35, stance: 'hostile', look: 'gaul', turns: [{ on: 'luna-ravaged', to: ['friendly', 25] }], note: 'Ligurians took the citizen colony of Mutina in the year Luna was founded; Livy does not say which (41.14).' },
      { name: 'Pisans', from: 0, where: 'at Pisae', city: true, strength: 25, stance: 'friendly', note: 'Allies of Rome, and claimants to part of the colony’s land (Livy 45.13).' }],
  },
  'copia-193': {
    hazards: ['flood', 'quake'],
    eras: [{ start: 72, name: 'The gladiator’s winter', blurb: 'Spartacus has wintered in this country with an army of the enslaved, and is setting out for the north with two consuls after him. No city has joined him. In autumn he will be back, and Thurii lies on his way (Florus 2.8; Appian, Civil Wars 1.117).', peoples: [['friendly', 20], ['friendly', 20], ['ally', 10], { name: 'men of Spartacus', from: 0, strength: 80, stance: 'hostile', party: true, look: 'rustic', turns: [{ on: 'spartacus-crushed', to: GONE }], note: 'Gladiators, herdsmen and field hands. They have plundered Thurii and Metapontum once already (Florus 2.8).' }, { name: 'men of Sextus Pompeius', from: 0, where: 'before your walls', strength: 0, stance: 'friendly', party: true, look: 'roman', turns: [{ on: 'sextus-thurii', to: ['hostile', 40] }, { on: 'brundisium-pact', to: GONE }], note: 'He besieges Thurii and Consentia in 40 (Appian, Civil Wars 5.56, 5.58).' }] }],
    harbour: { at: [16.52, 39.71], via: ['tarentine'] },
    town: 'Copia', place: 'copia', atlas: 'copia-plain', founded: 193, start: 193,
    // The rival houses: invented, with Latin and Oscan names. The Greeks of Thurii stand among the peoples below.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    houses: [['Gaius Marcius', 'grain', 'colonist'], ['Lucius Apronius', 'wine', 'colonist'], ['Publius Gavius', 'amphorae', 'colonist'], ['Titus Decius', 'cloth', 'colonist'], ['Minatus Paccius', 'wool', 'native'], ['Numerius Trebius', 'oil', 'native']],
    name: 'Copia · Latins in the streets of Thurii', geography: 'Copia between the Crathis and the Sybaris · the gulf of Tarentum',
    office: 'copia-magistracy', officeName: latin, profile: 'latin-colony', italy: true, coastal: true, navigation: 'coastal', romeDays: 17, fever: 1,
    herds: [45, 40, 170], neighbors: ['Heraclea', 'Consentia', 'Petelia', 'Tarentum'], climate: 'dry',
    initial: { treasury: 2900, grain: 4300, timber: 250, stone: 420 }, routes: [['road', 560, 4], ['road', 500, 3], ['road', 480, 5], ['sea', 1200, 2]],
    source: 'https://www.perseus.tufts.edu/hopper/text?doc=Liv.+35.9', authority: 'Livy 34.53.1–2, 35.9.7–8',
    interpretation: 'Three thousand foot and three hundred horse were settled in the territory of Thurii in 193 BCE. The colony used part of the old Greek city, the third to stand there after Sybaris and Thurii, and its coins give it a new name: Copia, plenty.',
    map: { town: [32, 31], ops: [
      ['sea', 'e', 56, 1.5, 9, 0], ['river', 'x', 47, .06, 2, 10, 2, 0, 58], ['river', 'x', 13, .03, 1.5, 9, 2, 0, 58],
      ['blob', 'hill', 6, 4, 10, 6, 1], ['blob', 'hill', 2, 34, 4, 8, 1], ['rect', 'hill', 18, 61, 42, 63, .4], ['blob', 'forest', 18, 3, 8, 3, 1], ['blob', 'forest', 6, 56, 7, 4, 1],
      ['rect', 'field', 8, 18, 20, 44, .9], ['rect', 'field', 44, 18, 53, 44, .8], ['rect', 'field', 22, 3, 50, 11, .8], ['rect', 'field', 14, 53, 50, 59, .8],
      ['grid', [[20, 31], [44, 31], [32, 20], [32, 42]], [6, 3, 3, 5]], ['core', [1, 0], [-1, -4], [-1, 0], [1, 5], [4, 0]],
      ['lane', 20, 31, 0, 40], ['lane', 32, 20, 32, 0], ['lane', 32, 42, 34, 63], ['lane', 44, 31, 54, 31], ['put', 54, 32, 'landing'],
      ['farms', 10, 24, 5, 8], ['estates', 6, 3, 53, 59]] },
    title: { region: 'Bruttium · the gulf of Tarentum', at: [16.494, 39.717], icon: 'grain', label: 'below', tags: [['forum', 'Greek streets'], ['grain', 'Hundredfold wheat'], ['people', 'Latins and Thurians']],
      blurb: 'Latin colonists in the broad streets of a Greek city that Hannibal emptied. The land bears more than any in Italy, and a third of it is still waiting for owners.' },
    briefing: [['forum', 'Fill a city too big for you', 'Thurii was laid out with four great avenues one way and three the other. The colony needs a quarter of it. Choose what to keep, and what to quarry for stone.'], ['grain', 'Work the famous plain', 'Two rivers made this ground and two rivers flood it. Keep the ditches open and the wheat will pay for everything else.'], ['people', 'Settle the empty third', 'The commissioners held back a third of the land for settlers who may come later. Until they do, the neighbours will graze it.']],
    landscape: { scenery: ['harbour'], name: 'Copia · the plain of the Crathis', landform: 'River plain · gulf shore', waterLabel: 'Sinus Tarentinus', sanctuary: 'Temple on the old agora', clusters: ['Crathis farms', 'Sybaris farms', 'Shore farms', 'Reserved lots'], palette: { land: '#b3a86c', roof: '#b3704c', water: '#4a90a8' }, caption: 'Copia inside the old street plan of Thurii, on the flat ground between its two rivers, with the mountains of Lucania to the north.' },
    region: { bounds: [15.9, 39.1, 17.45, 40.6], rivers: [[[16.28, 39.2], [16.25, 39.4], [16.27, 39.58], [16.4, 39.69], [16.5, 39.708], [16.54, 39.712]], [[16.1, 39.86], [16.2, 39.79], [16.33, 39.73], [16.45, 39.735], [16.53, 39.735]], [[16.2, 40.1], [16.45, 40.14], [16.69, 40.15]], [[16.1, 40.33], [16.45, 40.24], [16.73, 40.22]]], riverNames: [['Crathis', 16.18, 39.5], ['Sybaris', 16.2, 39.84], ['Siris', 16.42, 40.1], ['Aciris', 16.4, 40.29]], seas: [['Sinus Tarentinus', 17.0, 39.85]], peaks: [['Apenninus', 16.19, 39.91, 3], ['Sila', 16.55, 39.4, 2]] },
    lessons: { years: 4, goals: [['residents', 640], ['fed', 90], ['works', ['harbor', 'granary']], ['reserve', 3000]] },
    patron: 'Lucius Apustius Fullo', icon: 'grain', folk: 'Greeks of Thurii, Bruttians and Lucanians',
    peoples: [{ name: 'Lucanians', from: 0, where: 'in the mountains to the north-west', strength: 30, stance: 'friendly', note: 'They held Thurii before the war, and went over to Hannibal with it.' },
      { name: 'Bruttians', from: 1, where: 'about Consentia', strength: 35, stance: 'friendly', note: 'Hannibal’s last allies in Italy. Rome disarmed them and used them as couriers and attendants (Gellius 10.3.19).' },
      { name: 'Greeks of Thurii', from: 2, strength: 15, stance: 'tributary', subject: true, note: 'The old citizens who stayed; Strabo says the colonists were sent to make up their numbers (6.1.13).' }],
  },
  'turris-41': {
    hazards: ['tempest', 'locusts'],
    harbour: { at: [8.39, 40.85], via: ['taphros', 'lion', 'sardoum'] },
    town: 'Turris Libisonis', place: 'turris', atlas: 'turris-gulf', founded: 41, start: 41,
    innerWater: 'Lagoon',
    // The rival houses: a Gaius Cuspius Felix is priest of Bubastis here in 35 CE and an Allius is augur later; the Egrilii are
    // an Ostian family of freedman stock, and the colony had close ties with Ostia. The others are invented.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    houses: [['Quintus Allius', 'grain', 'colonist'], ['Gaius Cuspius', 'oil', 'freedman'], ['Aulus Egrilius', 'amphorae', 'freedman'], ['Sextus Pontilius', 'fish', 'freedman'], ['Marcus Rutilius', 'iron', 'colonist'], ['Publius Vergilius', 'salt', 'freedman']],
    name: 'Turris Libisonis · Settlers among the towers', geography: 'Colonia Iulia Turris Libisonis · the gulf of north-west Sardinia',
    office: 'duumvir', officeName: null, profile: 'citizen-colony', italy: false, coastal: true, navigation: 'coastal', romeDays: 9, fever: 2,
    herds: [35, 70, 140], neighbors: ['Carales', 'Olbia', 'Bosa', 'Tibula'], climate: 'dry',
    initial: { treasury: 2600, grain: 3000, timber: 250, stone: 300 }, routes: [['road', 340, 8], ['road', 380, 5], ['sea', 700, 2], ['sea', 640, 2]],
    source: 'https://www.perseus.tufts.edu/hopper/text?doc=Plin.+Nat.+3.85', authority: 'Pliny, Natural History 3.85',
    interpretation: 'Pliny knew one Roman colony in Sardinia, “the one called At the Tower of Libiso”. Its other name, Iulia, dates it to Caesar or his heir. The game follows the view that settlers came after Philippi, under Octavian’s governor Marcus Lurius; others prefer Caesar in 46. No ancient text gives the year.',
    map: { town: [30, 26], ops: [
      ['sea', 'n', 12, 1.5, 10, 0], ['river', 'y', 20, .06, 1.5, 9, 2, 10, 63], ['blob', 'water', 52, 15, 8, 1, 0],
      ['blob', 'hill', 56, 56, 10, 8, 1], ['blob', 'hill', 4, 50, 5, 12, 1], ['blob', 'hill', 40, 38, 3, 2, 1], ['blob', 'hill', 10, 30, 3, 2, 1], ['blob', 'forest', 42, 58, 7, 5, 1], ['blob', 'forest', 12, 56, 5, 6, 1],
      ['rect', 'field', 26, 36, 38, 52, .8], ['rect', 'field', 44, 20, 60, 34, .7], ['rect', 'field', 4, 18, 16, 28, .7], ['rect', 'field', 44, 40, 60, 46, .6],
      ['grid', [[22, 26], [38, 26], [30, 16], [30, 34]], [3, 2, 4, 4]], ['core', [1, -1], [-1, -2], [-1, 1], [3, 1], [3, -1]],
      ['lane', 30, 34, 42, 63], ['lane', 38, 26, 63, 22], ['lane', 19, 26, 0, 30], ['lane', 24, 20, 24, 17], ['put', 24, 16, 'landing'], ['put', 36, 20, 'tower'],
      ['farms', 28, 40, 4, 7], ['estates', 2, 17, 61, 54]] },
    title: { region: 'Sardinia · the north-west gulf', at: [8.396, 40.837], icon: 'tower', label: 'left', tags: [['tower', 'Land of towers'], ['people', 'Freedmen settlers'], ['trireme', 'A sea in dispute']],
      blurb: 'Five hundred settlers, many of them freedmen, on a coast crowded with stone towers older than Rome. Sardinia’s grain feeds Octavian, and Sextus Pompeius wants it.' },
    briefing: [['tower', 'Build beside the old towers', 'Nobody can tell you who raised them. Shepherds fold their goats in them, and your masons want the stone.'], ['health', 'Outlast the summer', 'The river is slow and the lagoon stands. Everyone who can leaves the low ground when the fevers come.'], ['trireme', 'Watch the sea', 'Pompeius’ captains hold Sicily and look this way. Whoever holds the island will want its grain, and will ask you for it by a different name.']],
    landscape: { scenery: ['harbour'], name: 'Turris Libisonis · the gulf shore', landform: 'Low limestone coast · river mouth', waterLabel: 'The gulf', sanctuary: 'Temple above the landing', clusters: ['River farms', 'Tower farms', 'Lagoon farms', 'Inland pastures'], palette: { land: '#b0a672', roof: '#b06c4a', water: '#3f93ab' }, caption: 'The new colony on its low shelf at the river mouth, nuraghi standing in the fields round it and the island of Hercules across the gulf.' },
    region: { bounds: [7.9, 39.0, 9.9, 41.5], rivers: [[[8.55, 40.62], [8.46, 40.71], [8.42, 40.78], [8.385, 40.84]], [[8.75, 40.33], [8.6, 40.29], [8.48, 40.28]], [[8.98, 40.62], [8.92, 40.78], [8.83, 40.94]], [[9.0, 39.95], [8.75, 39.95], [8.53, 39.88]]], riverNames: [['Temus', 8.72, 40.38], ['Thyrsus', 8.85, 40.0]], seas: [['Mare Sardoum', 8.1, 40.35], ['Taphros', 9.3, 41.36]], peaks: [['Gorditanum', 8.2, 40.965, 1]] },
    lessons: { years: 4, goals: [['residents', 600], ['fed', 85], ['works', ['harbor', 'clinic']], ['reserve', 2400]] },
    patron: 'Gaius Julius Caesar Octavianus', icon: 'tower', folk: 'Sardinians and Corsi',
    peoples: [{ name: 'Balari', from: 1, where: 'in the hills towards Olbia', strength: 30, stance: 'hostile', look: 'rustic', note: 'Hill people who live by plunder and dress in hides (Strabo 5.2.7); with the Ilienses and Corsi the best known in the island (Pliny 3.85).' },
      { name: 'Corsi', from: 3, strength: 20, stance: 'truce', look: 'rustic' },
      { name: 'men of Sextus Pompeius', from: 'sea', strength: 40, stance: 'hostile', party: true, look: 'roman', turns: [{ on: 'menodorus-lands', to: ['friendly', 40] }, { on: 'menodorus-turns', to: ['hostile', 40] }, { on: 'sextus-defeated', to: GONE }], note: 'His freedman Menodorus took the island in 40 and gave it up in 38 (Appian, Civil Wars 5.56, 66, 78–80).' }],
  },
  'buthrotum-43': {
    hazards: ['quake', 'flood'],
    harbour: { at: [20.0, 39.74], via: ['otranto', 'iapygia', 'ionian'] },
    town: 'Buthrotum', place: 'buthrotum', atlas: 'buthrotum-lake', founded: 44, start: 43,
    innerWater: 'Lake Pelodes',
    // The rival houses: Dastidius and Cornelius are the first pair of duoviri named on the colony’s coins, Naevius, Hirtuleius and
    // Pullienus later ones. The Pomponii are Greeks to whom Atticus’ name had passed with the citizenship; this house is invented.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    houses: [['Publius Dastidius', 'fish', 'colonist'], ['Lucius Cornelius', 'cloth', 'colonist'], ['Quintus Naevius', 'oil', 'colonist'], ['Aulus Hirtuleius', 'amphorae', 'colonist'], ['Marcus Pullienus', 'grain', 'colonist'], ['Titus Pomponius', 'wool', 'native']],
    name: 'Buthrotum · A colony nobody wanted', geography: 'Colonia Iulia Buthrotum · Chaonia in Epirus',
    office: 'duumvir', officeName: null, profile: 'citizen-colony', italy: false, coastal: true, navigation: 'coastal', romeDays: 20, fever: 1,
    herds: [40, 60, 150], neighbors: ['Phoenice', 'Corcyra', 'Ambracia', 'Apollonia'], climate: 'wet',
    initial: { treasury: 3400, grain: 2400, timber: 300, stone: 360 }, routes: [['road', 520, 1], ['sea', 1200, 1], ['road', 460, 4], ['sea', 900, 3]],
    source: 'https://www.perseus.tufts.edu/hopper/text?doc=Cic.+Att.+16.16A', authority: 'Cicero, Letters to Atticus 16.16A–F; Strabo 7.7.5',
    interpretation: 'Caesar declared the land of Buthrotum forfeit for unpaid money and enrolled settlers for it. Cicero’s friend Atticus, who had estates there, paid the debt, and Caesar promised in secret to send the settlers elsewhere once they had crossed. He was killed first. In the summer of 44 Lucius Plancus landed with them all the same, and the two consuls’ ruling for the townspeople was never carried out.',
    map: { town: [26, 30], ops: [
      ['sea', 'w', 6, 1.5, 9, 0], ['blob', 'water', 42, 14, 12, 17, .4], ['river', 'x', 40, .02, 1.2, 9, 2, 0, 42], ['blob', 'water', 40, 34, 4, 8, 0],
      ['rect', 'hill', 12, 0, 16, 18, .5], ['blob', 'hill', 60, 12, 5, 12, 1], ['blob', 'hill', 60, 40, 5, 9, 1], ['rect', 'hill', 8, 61, 34, 63, .5], ['blob', 'forest', 22, 6, 4, 6, 1], ['blob', 'forest', 58, 26, 5, 5, 1],
      ['rect', 'field', 8, 45, 30, 57, .9], ['rect', 'field', 34, 45, 54, 60, .9], ['rect', 'field', 18, 8, 24, 18, .7],
      ['hilltown', 7, 2, [[15, 29], [26, 38]], [3, 3, 3, 3], 1.15], ['core', [1, 2], [-1, -3], [-1, 2], [2, 2], [1, -1]],
      ['lane', 15, 29, 11, 24], ['lane', 11, 24, 11, 0], ['lane', 26, 38, 26, 40], ['lane', 26, 43, 34, 63], ['put', 27, 40, 'landing'], ['put', 12, 40, 'fishery'], ['put', 26, 22, 'tower'],
      ['farms', 12, 47, 7, 6], ['estates', 7, 6, 55, 60]] },
    title: { region: 'Epirus · opposite Corcyra', at: [20.021, 39.746], icon: 'fish', label: 'below', tags: [['council', 'A disputed charter'], ['fish', 'Lake and channel'], ['theatre', 'A living Greek city']],
      blurb: 'Caesar’s settlers have wintered in a Greek city that paid to be rid of them. Two consuls ruled for the townspeople, and Cicero and Atticus still mean to see it done.' },
    briefing: [['council', 'Prove you belong', 'Two consuls have ruled for the townspeople and nobody has carried it out. Until somebody does, every deed, lot and lease is open to challenge.'], ['fish', 'Live from the channel', 'The tide turns in the strait below the walls and the lake fish run with it. The weirs were somebody’s before you came.'], ['people', 'Share a city', 'The Greeks have a theatre, a healing god and a good memory. You have a charter. The town will need both.']],
    landscape: { scenery: ['harbour', 'temples'], name: 'Buthrotum · hill, lake and channel', landform: 'Wooded hill in a lake · tidal channel', waterLabel: 'Pelodes', sanctuary: 'Sanctuary of Asclepius', clusters: ['Farms across the channel', 'Peninsula terraces', 'Lakeside meadows', 'Hill pastures'], palette: { land: '#94a46e', roof: '#ad6a4a', water: '#4a8c98' }, caption: 'Buthrotum on its wooded hill, water on three sides, with Corcyra lying along the western sky.' },
    region: { bounds: [19.2, 38.9, 21.2, 40.85], rivers: [[[20.55, 39.75], [20.4, 39.61], [20.25, 39.57], [20.16, 39.55]], [[20.75, 39.35], [20.6, 39.28], [20.48, 39.24]], [[20.2, 40.1], [19.95, 40.3], [19.65, 40.5], [19.35, 40.62]]], riverNames: [['Thyamis', 20.45, 39.68], ['Acheron', 20.68, 39.36], ['Aous', 19.8, 40.44]], seas: [['Mare Ionium', 19.5, 39.35]], lakes: [['Pelodes', 20.03, 39.785, .02, .045]], peaks: [['Montes Cerauni', 19.8, 40.1, 3], ['Istone', 19.87, 39.75, 2]] },
    lessons: { years: 4, goals: [['residents', 620], ['fed', 85], ['works', ['fishery', 'harbor']], ['reserve', 3200]] },
    patron: 'Lucius Plotius Plancus', icon: 'fish', folk: 'Greeks of Buthrotum and Chaonians',
    peoples: [{ name: 'Greeks of Buthrotum', from: 0, strength: 25, stance: 'truce', subject: true, note: 'The citizens whose land was forfeit. In July 44 it was rumoured at Rome that they had driven Plancus and the settlers out (Cicero, Att. 15.29, 16.1, 16.4).' },
      { name: 'Chaonians', from: 0, where: 'about Phoenice', strength: 25, stance: 'friendly' },
      { name: 'Thesprotians', from: 2, where: 'beyond the Thyamis, to the south', strength: 20, stance: 'friendly' },
      { name: 'Corcyraeans', from: 1, where: 'on Corcyra, across the channel', strength: 25, stance: 'friendly' },
      { name: 'men of Marcus Brutus', from: 3, where: 'about Apollonia', strength: 55, stance: 'truce', party: true, look: 'roman', turns: [{ on: 'philippi', to: GONE }], note: 'Apollonia is on his side. Gaius Antonius, who marched from there for Buthrotum, lost three cohorts and then the rest of his army (Plutarch, Brutus 26).' },
      { name: 'men of the young Caesar', from: 1, where: 'on Corcyra and under the mountains to the north', strength: 0, stance: 'friendly', party: true, look: 'roman', turns: [{ year: 31, at: 40, to: ['truce', 60], title: 'An army goes by', text: 'The young Caesar has put his infantry ashore under the Ceraunian mountains and taken Corcyra, which Antony’s garrison had left. Both are marching or sailing past you to Actium (Cassius Dio 50.12).' }, { on: 'actium', to: GONE }], note: 'Your land is on Antony’s side of the line drawn at Scodra.' }],
  },
  'aleria-81': {
    hazards: ['flood', 'tempest'],
    harbour: { at: [9.56, 42.1], via: ['corsica', 'tyrrhenian'] },
    town: 'Aleria', place: 'aleria', atlas: 'aleria-plateau', founded: 81, start: 81,
    innerWater: 'Portus Dianae',
    // The rival houses: all invented. Sulla gave his own name to ten thousand people he had freed (Appian, Civil Wars 1.100), and one of
    // these Cornelii has come here. The Spurinnae have an Etruscan name and stand for the townspeople who were here before.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    houses: [['Marcus Satrius', 'grain', 'colonist'], ['Gaius Mescinius', 'iron', 'colonist'], ['Publius Cusinius', 'wine', 'colonist'], ['Lucius Cornelius', 'fish', 'freedman'], ['Quintus Tillius', 'salt', 'colonist'], ['Aulus Spurinna', 'wool', 'native']],
    name: 'Aleria · Sulla’s soldiers in Corsica', geography: 'Aleria on the Rhotanus · the eastern plain of Corsica',
    office: 'duumvir', officeName: null, profile: 'citizen-colony', italy: false, coastal: true, navigation: 'fluvial', romeDays: 6, fever: 2,
    herds: [60, 110, 120], neighbors: ['Mariana', 'Venicium', 'Populonium', 'Olbia'], climate: 'dry',
    initial: { treasury: 3000, grain: 2800, timber: 480, stone: 260 }, routes: [['road', 420, 2], ['road', 240, 2], ['sea', 900, 2], ['sea', 640, 3]],
    source: 'https://www.perseus.tufts.edu/hopper/text?doc=Plin.+Nat.+3.80', authority: 'Pliny, Natural History 3.80',
    interpretation: 'Pliny gives Corsica two Roman colonies: Mariana, settled by Gaius Marius, and Aleria, settled by Sulla as dictator. That puts Aleria between the end of 82 and 79 BCE. The game takes 81, the year most handbooks give. How many settlers came is nowhere recorded; that they were old soldiers is inferred from Sulla’s other colonies.',
    map: { town: [28, 32], ops: [
      ['sea', 'e', 57, 1.2, 9, 0], ['blob', 'water', 50, 10, 4, 7, 1], ['river', 'x', 15, .12, 1.6, 10, 2, 0, 58], ['river', 'x', 62, -.22, 1.5, 9, 2, 10, 58], ['blob', 'water', 51, 43, 3, 3, 1],
      ['rect', 'hill', 0, 0, 4, 63, 1], ['blob', 'hill', 24, 47, 5, 4, 1], ['blob', 'hill', 15, 34, 3, 7, 1], ['blob', 'forest', 11, 7, 5, 5, 1], ['blob', 'forest', 9, 50, 4, 6, 1], ['blob', 'forest', 54, 34, 2, 7, 1],
      ['rect', 'field', 39, 25, 51, 39, .9], ['rect', 'field', 20, 3, 44, 13, .8], ['rect', 'field', 31, 46, 48, 52, .8], ['rect', 'field', 6, 22, 14, 28, .7],
      ['grid', [[20, 32], [36, 32], [28, 21], [28, 42]], [4, 3, 4, 4]], ['core', [1, -1], [-1, -3], [-1, 1], [3, 1], [3, -1]],
      ['lane', 28, 21, 26, 0], ['lane', 28, 42, 34, 63], ['lane', 20, 32, 0, 24], ['lane', 36, 32, 40, 21], ['put', 41, 21, 'landing'], ['put', 52, 25, 'tower'],
      ['farms', 40, 28, 5, 7], ['estates', 6, 3, 52, 53]] },
    title: { region: 'Corsica · the eastern plain', at: [9.51, 42.102], icon: 'shield', label: 'left', tags: [['military', 'Sulla’s old soldiers'], ['sheep', 'Wax, wool and honey'], ['landing', 'A port in a river bend']],
      blurb: 'Sulla has settled his soldiers on a hill that Greeks and Etruscans held before Rome took it. Marius’ own colony is two days up the road.' },
    briefing: [['military', 'Turn soldiers into farmers', 'They can dig a ditch round a camp in an afternoon. A ditch that drains a wheat field takes a winter, and nobody pays them for it.'], ['road', 'Live beside Marius’ colony', 'His old soldiers have farmed at Mariana for about twenty years. Yours fought his side only last year, and there is one road.'], ['sheep', 'Learn whose herds are whose', 'The Corsi call their flocks by the horn, and each flock knows its own. They winter on the plain that your surveyors are measuring.']],
    landscape: { scenery: ['harbour', 'snow'], name: 'Aleria · plateau, river and lagoon', landform: 'Low plateau in a river bend · coastal plain', waterLabel: 'Rhotanus', sanctuary: 'Temple on the plateau', clusters: ['Riverside farms', 'Lagoon farms', 'Farms on the plain', 'Foothill pastures'], palette: { land: '#a2a36c', roof: '#b0694a', water: '#48889a' }, caption: 'Aleria on its low plateau in the bend of the Rhotanus, the lagoon and the sea before it and the high mountains of Corsica behind.' },
    region: { bounds: [8.4, 40.75, 10.95, 43.15], rivers: [[[8.94, 42.26], [9.05, 42.29], [9.15, 42.305], [9.21, 42.25], [9.3, 42.2], [9.4, 42.15], [9.5, 42.112], [9.556, 42.104]], [[8.9, 42.35], [9.02, 42.34], [9.2, 42.46], [9.3, 42.5], [9.42, 42.52], [9.54, 42.53]], [[9.2, 42.09], [9.3, 42.06], [9.38, 42.03], [9.48, 42.02]]], riverNames: [['Rhotanus', 9.27, 42.17], ['Guola', 9.12, 42.45], ['Hieros', 9.32, 41.99]], seas: [['Mare Tyrrhenum', 10.25, 41.7], ['Taphros', 9.2, 41.32]], lakes: [['Portus Dianae', 9.535, 42.132, .016, .022]], peaks: [['Mons Aureus', 8.945, 42.38, 3], ['Ilva', 10.2, 42.78, 2]] },
    lessons: { years: 4, goals: [['residents', 620], ['fed', 85], ['works', ['warehouse', 'clinic']], ['reserve', 2800]] },
    patron: 'Lucius Cornelius Sulla', icon: 'shield', folk: 'Corsi and old Alerians',
    peoples: [{ name: 'Old Alerians', from: 1, strength: 15, stance: 'tributary', subject: true, note: 'The townspeople whom the settlers found here. No ancient text mentions them; the digs show that the town was lived in without a break.' },
      { name: 'Syrbi', from: 1, strength: 35, stance: 'hostile', look: 'rustic', note: 'One of the peoples whom Ptolemy later lists in the interior (3.2). Strabo says that the mountain people lived by plunder (5.2.7).' },
      { name: 'Macrini', from: 0, where: 'on the road to Mariana', strength: 20, stance: 'truce', look: 'rustic', note: 'A people between Aleria and Mariana in Ptolemy’s list (3.2).' },
      { name: 'settlers of Mariana', from: 0, where: 'at Mariana', strength: 25, stance: 'truce', party: true, look: 'roman', turns: [{ on: 'sulla-lays-down', to: ['friendly', 25], title: 'The road to Mariana', text: 'Sulla is a private man again, and nobody at either end of the road wants to fight his war a second time.' }, { on: 'lepidus-sardinia', to: ['hostile', 25], title: 'They are asking whose land it was', text: 'Lepidus promised that Sulla’s settlers should give their land back, and his army is across the strait. At Mariana they talk of nothing else.' }, { year: 76, at: 90, to: ['friendly', 25] }], note: 'Gaius Marius gave his old soldiers land there, and now Sulla has given his own men land here (Pliny 3.80). How the two colonies got on is not recorded.' },
      { name: 'men of Marcus Lepidus', from: 3, where: 'in Sardinia', strength: 0, stance: 'friendly', party: true, look: 'roman', turns: [{ on: 'lepidus-sardinia', to: ['truce', 40] }, { year: 76, at: 60, to: GONE, title: 'They sail for Spain', text: 'Marcus Perperna has taken most of Lepidus’ men to Sertorius in Spain, and the rest have run off one by one (Appian, Civil Wars 1.107).' }], note: 'He promised to give back the land that Sulla had taken, and yours is such land. Nothing says that any of them crossed the strait.' }],
  },
  'equestris-45': {
    hazards: ['flood', 'tempest'],
    town: 'Equestris', place: 'equestris', atlas: 'equestris-terrace', founded: 45, start: 45,
    // The broad water is Lake Geneva. Caesar calls it Lacus Lemannus and knows that the Rhône runs through it (Gallic War 1.8, 3.1).
    openWater: 'Lacus Lemannus',
    // The rival houses: Lucconii, Severii and Cusseii are names on the town’s later stones and bronzes. Gaius Julius is one of the Gallic
    // horsemen who had the citizenship from Caesar, and took his name with it. Attius and Vibius are invented.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    houses: [['Gaius Lucconius', 'grain', 'colonist'], ['Quintus Severius', 'wine', 'colonist'], ['Publius Attius', 'fish', 'colonist'], ['Lucius Cusseius', 'iron', 'colonist'], ['Titus Vibius', 'cloth', 'colonist'], ['Gaius Julius', 'wool', 'native']],
    name: 'Equestris · Caesar’s horsemen on Lake Lemannus', geography: 'Colonia Iulia Equestris · between the Jura and Lake Lemannus',
    office: 'duumvir', officeName: null, profile: 'citizen-colony', italy: false, coastal: false, navigation: 'fluvial', romeDays: 21, fever: 0,
    herds: [90, 30, 140], neighbors: ['Genava', 'Eburodunum', 'Vesontio', 'Octodurus'], climate: 'wet',
    initial: { treasury: 3300, grain: 2800, timber: 580, stone: 240 }, routes: [['river', 850, 2], ['road', 420, 3], ['road', 360, 5], ['road', 300, 5]],
    source: 'https://www.perseus.tufts.edu/hopper/text?doc=Plin.+Nat.+4.106', authority: 'Pliny, Natural History 4.106',
    interpretation: 'Pliny lists two Roman colonies in this part of Gaul, Equestris and Raurica, and gives no dates. The full name, Colonia Iulia Equestris, points to Caesar, and the land between the Jura and the lake had been taken from the Helvetii. Modern accounts put the founding between 50 and 44 BCE, most of them at 46 to 44. The game takes 45. Equestris means “of the horsemen”, so the first settlers are thought to have been cavalry veterans; where they came from and how many there were is nowhere recorded. The town is Nyon in Switzerland. Its Celtic name, Noviodunum, is first written down about 400 CE.',
    map: { town: [29, 30], ops: [
      ['sea', 's', 39, 1.2, 9, -1.1], ['blob', 'hill', 3, 2, 15, 10, 1], ['blob', 'hill', 1, 16, 5, 8, 1], ['blob', 'forest', 13, 9, 12, 5, 1], ['blob', 'forest', 5, 24, 5, 6, 1], ['blob', 'forest', 38, 5, 6, 3, 1],
      ['river', 'x', 14, .3, 1, 9, 2, 0, 46], ['river', 'x', 31, .72, .8, 9, 2, 0, 24],
      ['rect', 'field', 20, 10, 34, 17, .9], ['rect', 'field', 38, 9, 50, 15, .8], ['rect', 'field', 3, 48, 11, 56, .8], ['rect', 'field', 12, 27, 18, 34, .8], ['rect', 'field', 18, 43, 24, 47, .7],
      ['hilltown', 7, 3, [[18, 31], [29, 19], [27, 41], [39, 27]], [3, 2, 3, 3], 1.2], ['core', [1, 0], [-1, -4], [-1, 0], [1, 4], [3, -1]],
      ['lane', 18, 31, 0, 19], ['lane', 29, 19, 24, 0], ['lane', 27, 41, 8, 60], ['lane', 39, 27, 61, 2], ['lane', 35, 31, 36, 32], ['put', 36, 33, 'landing'],
      ['farms', 21, 11, 5, 6], ['estates', 2, 9, 52, 57]] },
    title: { region: 'Lake Lemannus · below the Jura', at: [6.239, 46.382], icon: 'shield', label: 'right', tags: [['military', 'Caesar’s old horsemen'], ['water', 'A lake like a sea'], ['mountain', 'Between the Jura and the Alps']],
      blurb: 'Caesar has given his horsemen land that the Helvetii burnt, rebuilt at his order, and have now lost. The lake is at the door, and there is snow on both sides of it.' },
    briefing: [['military', 'Make farmers of horsemen', 'Each man has a lot, a deed and a horse that has never pulled a plough. Somebody has to show both of them how it is done.'], ['people', 'Live on Helvetian land', 'The people who farmed here burnt their villages in 58 and were sent home by Caesar to build them again. They are your neighbours now, and your ploughmen.'], ['road', 'Hold the door to Gaul', 'One road runs between the mountain and the lake. Whoever goes from the Province to the Rhine passes under your wall, or would if you had one.']],
    landscape: { scenery: ['lake', 'snow'], name: 'Equestris · terrace, lake and mountain', landform: 'Terrace above a lake · foot of the Jura', waterLabel: 'Lacus Lemannus', sanctuary: 'Temple on the terrace', clusters: ['Lakeside meadows', 'Farms on the road to Genava', 'Farms under the mountain', 'Forest pastures'], palette: { land: '#8fa76a', roof: '#a5694a', water: '#5a8fa6' }, caption: 'Equestris on its terrace above Lake Lemannus, the long wall of the Jura behind it and the Alps across the water.' },
    region: { bounds: [5.3, 45.8, 7.5, 47.35], rivers: [[[7.5, 46.285], [7.36, 46.23], [7.2, 46.17], [7.07, 46.11], [7.0, 46.21], [6.95, 46.28], [6.88, 46.39]], [[6.15, 46.205], [6.05, 46.17], [5.9, 46.11], [5.82, 46.06], [5.8, 45.95], [5.78, 45.87], [5.62, 45.8]], [[6.2, 46.71], [6.34, 46.9], [6.6, 47.05], [6.84, 47.15], [6.97, 47.3], [6.85, 47.35]], [[6.5, 47.35], [6.3, 47.32], [6.02, 47.24], [5.6, 47.1], [5.33, 46.96]]], riverNames: [['Rhodanus', 7.2, 46.25], ['Dubis', 6.5, 47.08]], seas: [['Lacus Lemannus', 6.5, 46.44]], peaks: [['Iura', 6.05, 46.43, 2], ['Alpes Poeninae', 7.17, 45.87, 3]] },
    lessons: { years: 4, goals: [['residents', 620], ['fed', 85], ['works', ['warehouse', 'fishery']], ['reserve', 2800]] },
    patron: 'Gaius Julius Caesar', icon: 'shield', folk: 'Helvetii',
    peoples: [{ name: 'Helvetii', from: 1, where: 'from Eburodunum to the Rhenus', strength: 40, stance: 'friendly', look: 'gaul', note: 'In 58 BCE they burnt their towns and villages and set out for the ocean. Caesar beat them and sent home the third that was left, to build again (Caesar, Gallic War 1.5, 1.28–29). They have a treaty with Rome (Cicero, For Balbus 32).' },
      { name: 'Allobroges', from: 0, strength: 45, stance: 'friendly', look: 'gaul', note: 'Genava at the end of the lake is their last town (Caesar, Gallic War 1.6).' },
      { name: 'Sequani', from: 2, where: 'beyond the Jura, about Vesontio', strength: 40, stance: 'friendly', look: 'gaul', note: 'The people beyond the Jura. The best salt pork in Rome comes from them (Strabo 4.3.2).' },
      { name: 'Veragri', from: 3, where: 'about Octodurus, under the pass', strength: 30, stance: 'hostile', look: 'gaul', note: 'They hold the road over the Poenine Alps, and merchants pay heavily to use it. In 57 they attacked one of Caesar’s legions in its winter quarters at Octodurus. It beat them off, and left the next day (Caesar, Gallic War 3.1–6).' },
      { name: 'Raeti', from: 1, where: 'in the mountains beyond the Helvetii', at: [9.0, 46.9], strength: 30, stance: 'hostile', look: 'gaul', turns: [{ on: 'raurica-founded', to: ['friendly', 20] }], note: 'They raid the Helvetii and the Sequani (Strabo 4.6.8). Plancus, who governs Gaul from 44, triumphs over them (CIL X 6087).' }],
  },
  'muranum-132': {
    hazards: ['quake'],
    town: 'Muranum', place: 'muranum', atlas: 'muranum-pass', start: 132,
    // Nobody founded it. The village is first named on the stone of Polla, and nobody knows how old it was then.
    named: 132,
    // The rival houses: Gnaeus Acerronius owned land in the country of Thurii two generations later (Cicero, For Tullius 16), and Lamponius
    // is the name of the Lucanian commander of 90 (Appian, Civil Wars 1.41). Gaius Octavius is the freedman and rope-maker of the country of
    // Thurii whom Antony made out to be the great-grandfather of Augustus (Suetonius, Augustus 2). The others are invented.
    // The six leading houses: the first three stand for office, the rest wait their turn.
    houses: [['Gnaeus Acerronius', 'grain', 'colonist'], ['Lucius Atinius', 'iron', 'colonist'], ['Marcus Lamponius', 'wool', 'native'], ['Gaius Octavius', 'cloth', 'freedman'], ['Quintus Fuficius', 'wine', 'colonist'], ['Vibius Stennius', 'wool', 'native']],
    name: 'Muranum · a village on the new road', geography: 'Muranum above the springs of the Sybaris · the inland road through Lucania',
    office: 'muranum-masters', officeName: 'Masters of the village', profile: 'citizen-colony', italy: true, coastal: false, navigation: 'inland', romeDays: 15, fever: 0,
    herds: [110, 90, 110], neighbors: ['Nerulum', 'Copia', 'Consentia', 'Grumentum'], climate: 'normal',
    initial: { treasury: 1900, grain: 2600, timber: 620, stone: 340 }, routes: [['road', 420, 3], ['road', 480, 4], ['road', 460, 6], ['road', 320, 6]],
    source: 'https://it.wikipedia.org/wiki/Muranum', authority: 'The stone of Polla (CIL I² 638)',
    interpretation: 'Muranum was no colony, and who founded it is not recorded. Attested: a stone at Polla gives the miles on the road from Capua to Rhegium, 74 to Muranum and 49 more to Consentia. Its author, most likely Publius Popillius, consul in 132 BCE, says that he built all the bridges, and that he was the first to make shepherds give way to ploughmen on the public land. Inferred: the village stood on the cone of rock, since a later road book calls the stop Summuranum, “below Muranum”. People had farmed by the stream long before, for graves with pottery in them and coins of Thurii have been found there. Plausible: the name comes from the estate of a man called Murrus, and the land commission of the Gracchi settled people below the rock, where traces of old survey lines have been read. How it was governed is not known: the game gives it the two yearly masters that villages in Roman Italy had. Today it is Morano Calabro.',
    map: { town: [28, 30], ops: [
      ['rect', 'hill', 0, 14, 9, 63, 1], ['blob', 'hill', 11, 20, 6, 9, 1], ['blob', 'hill', 14, 54, 13, 12, 1], ['blob', 'hill', 24, 60, 9, 8, 1], ['rect', 'hill', 0, 0, 14, 3, 1], ['blob', 'hill', 52, 4, 13, 7, 1], ['blob', 'hill', 54, 25, 6, 5, 1],
      ['blob', 'forest', 5, 26, 5, 10, 1], ['blob', 'forest', 9, 47, 6, 8, 1], ['blob', 'forest', 44, 3, 6, 3, 1], ['blob', 'forest', 58, 9, 5, 4, 1], ['blob', 'forest', 20, 58, 5, 4, 1],
      ['river', 'y', 33, .32, 1.4, 9, 2, 7, 63],
      ['rect', 'field', 21, 7, 32, 16, .8], ['rect', 'field', 38, 9, 47, 15, .8], ['rect', 'field', 46, 31, 57, 43, .8], ['rect', 'field', 32, 43, 44, 55, .8], ['rect', 'field', 54, 48, 62, 58, .7],
      ['hilltown', 6, 3, [[18, 30], [28, 20], [29, 40], [38, 29]], [3, 3, 3, 3], 1.1], ['core', [1, 0], [-1, -3], [-1, 1], [2, 3], [2, -1]],
      ['lane', 20, 0, 22, 9], ['lane', 22, 9, 28, 18], ['lane', 28, 20, 28, 18], ['lane', 28, 18, 50, 19], ['lane', 50, 19, 48, 32], ['lane', 48, 32, 63, 45], ['lane', 38, 29, 47, 30], ['lane', 18, 30, 12, 34], ['lane', 29, 40, 38, 63],
      ['farms', 23, 9, 5, 5], ['estates', 20, 6, 60, 58]] },
    title: { region: 'Lucania · the road to Rhegium', at: [16.137, 39.843], icon: 'road', label: 'left', tags: [['road', 'On the new road'], ['sheep', 'Summer pastures'], ['people', 'No town, and no colony']],
      blurb: 'A consul has built a road over the mountains to Rhegium, and your village lies on it. He says on a stone that he made the shepherds give way to the ploughmen. Nobody has told the shepherds.' },
    briefing: [['road', 'Live off the road', 'Carts, letters and officials come over the pass. They want hay, a smith and a bed, and most of them say that Rome is paying.'], ['sheep', 'Plough where the flocks walk', 'The commissioners have given out public land below the village. The flocks have crossed it every spring and autumn for longer than anybody can say.'], ['council', 'Govern without a charter', 'There is no council house and no court. Two masters are chosen every year. Whatever needs a judge goes to Rome, or to whoever is passing.']],
    landscape: { scenery: ['snow'], name: 'Muranum · the rock below the pass', landform: 'Cone of rock in a mountain basin · foot of a pass', waterLabel: 'Sybaris', sanctuary: 'Shrine at the crossroads', clusters: ['Farms by the springs', 'Farms on the road', 'New lots', 'Mountain pastures'], palette: { land: '#9aa46e', roof: '#a4674a', water: '#5f97a6' }, caption: 'Muranum on its rock above the springs of the Sybaris, with the new road coming down from the pass and snow on the mountains behind.' },
    region: { bounds: [15.35, 39.2, 16.95, 40.45], rivers: [[[16.1, 39.86], [16.15, 39.84], [16.2, 39.79], [16.33, 39.73], [16.45, 39.735], [16.53, 39.735]], [[16.28, 39.2], [16.25, 39.4], [16.27, 39.58], [16.4, 39.69], [16.5, 39.708], [16.54, 39.712]], [[16.12, 39.99], [16.0, 39.95], [15.92, 39.93], [15.84, 39.84], [15.79, 39.77]], [[15.95, 40.02], [16.2, 40.1], [16.45, 40.14], [16.69, 40.15]], [[15.83, 40.2], [16.1, 40.33], [16.45, 40.24], [16.73, 40.22]]], riverNames: [['Sybaris', 16.33, 39.77], ['Crathis', 16.18, 39.45], ['Laus', 15.88, 39.88], ['Siris', 16.42, 40.1], ['Aciris', 16.4, 40.29]], seas: [['Mare Tyrrhenum', 15.55, 39.6], ['Sinus Tarentinus', 16.82, 39.85]], peaks: [['Apenninus', 16.19, 39.91, 3]] },
    lessons: { years: 4, goals: [['residents', 560], ['fed', 85], ['works', ['stabulum', 'pasture']], ['reserve', 2400]] },
    patron: 'Publius Popillius Laenas', icon: 'road', folk: 'Lucanians and herdsmen',
    peoples: [{ name: 'herdsmen of the pass', from: 0, where: 'on the pass towards Nerulum', strength: 30, stance: 'truce', party: true, look: 'rustic', note: 'Most of them are enslaved, most carry arms, and their owners seldom see them. In 185 a praetor condemned seven thousand herdsmen in Apulia for robbery on the roads (Livy 39.29).' },
      { name: 'Lucanians', from: 3, where: 'in the hills about Grumentum', strength: 25, stance: 'friendly', turns: [{ on: 'lamponius-grumentum', to: ['hostile', 45] }, { on: 'colline-gate', to: ['friendly', 20] }], note: 'The old people of these hills, allies of Rome who lost much of their land after they had gone over to Hannibal.' },
      { name: 'Bruttians', from: 2, where: 'about Consentia', strength: 20, stance: 'friendly', note: 'Lucanians say that the name means runaways, and that these people once kept sheep for them (Strabo 6.1.4).' },
      { name: 'men of Spartacus', from: 1, where: 'in the hills of Thurii', strength: 0, stance: 'friendly', party: true, look: 'rustic', turns: [{ on: 'spartacus-below', to: ['hostile', 80] }, { on: 'spartacus-crushed', to: GONE }], note: 'Herdsmen from every hill between here and Vesuvius are with him.' },
      { name: 'men of Sextus Pompeius', from: 1, where: 'before Thurii and Consentia', strength: 0, stance: 'friendly', party: true, look: 'roman', turns: [{ on: 'sextus-road', to: ['hostile', 40] }, { on: 'brundisium-pact', to: GONE }], note: 'He besieges both towns in 40 (Appian, Civil Wars 5.56, 5.58).' }],
  },
  'tarracina-329': {
    town: 'Tarracina', place: 'tarracina', atlas: 'tarracina-spur', founded: 329, start: 329,
    map: anxurMap, hazards: ['tempest', 'flood'], harbour: { at: [13.25, 41.28], via: ['tyrrhenian'] },
    name: 'Tarracina · Two iugera apiece', geography: 'Tarracina, the Volscian Anxur · between the Ausonian heights and the Pontine marshes',
    office: 'tarracina-magistracy', officeName: 'Colonial magistracy', profile: 'citizen-colony', italy: true, coastal: true, navigation: 'coastal', romeDays: 4, fever: 2,
    houses: [['Aulus Publilius', 'grain', 'colonist'], ['Lucius Atilius', 'fish', 'colonist'], ['Gaius Plautius', 'wool', 'colonist'], ['Titus Veturius', 'oil', 'colonist'], ['Numerius Statius', 'fish', 'native'], ['Vibius Paccius', 'cloth', 'native']],
    herds: [36, 55, 130], neighbors: ['Antium', 'Formiae', 'Fundi', 'Privernum'], climate: 'normal',
    initial: { treasury: 2450, grain: 3200, timber: 420, stone: 300 }, routes: [['road', 360, 3], ['sea', 560, 2], ['road', 380, 2], ['road', 340, 2]],
    source: 'https://www.treccani.it/enciclopedia/terracina_(Enciclopedia-dell%27-Arte-Antica)/', authority: 'B. Conticello · Enciclopedia dell’Arte Antica',
    interpretation: 'Livy (8.21) gives the year, three hundred settlers and two iugera of land each, about half a hectare. His Anxur slopes down towards the marshes (4.59). The colony occupies a much older town. The walls draw on surviving polygonal masonry of uncertain date. The lots, paths, beach landing and division of offices are conjectural.',
    title: { region: 'Latium · Pontine coast', at: [13.24885, 41.29117], icon: 'mountain', label: 'left', tags: [['grain', 'Small lots'], ['fish', 'Beach fishery'], ['mountain', 'Volscian hill town']],
      blurb: 'Three hundred Roman settlers on the slopes of Anxur. Two iugera of land each, a long climb from the beach and fever in the low fields.' },
    briefing: [['grain', 'Measure out the lots', 'A yoke of oxen can plough a man’s share in a couple of days. Where will a growing household find the rest of its bread?'], ['fish', 'Keep a path to the beach', 'Families who knew this hill as Anxur still carry nets down to the boats. A boundary stake can close a path.'], ['water', 'Watch the low ground', 'The richest soil lies towards the marshes. In the hot months fever follows the men back up the hill.']],
    landscape: { scenery: [], name: 'Tarracina · Pontine shore', landform: 'Limestone spur · coastal marsh', waterLabel: 'Tyrrhenian Sea', sanctuary: 'Wayside shrine', clusters: ['Marsh-edge holdings', 'Olive terraces', 'Beach huts', 'Hillside farms'], palette: { land: '#a2a16b', roof: '#a7614a', water: '#418f9b' }, caption: 'The houses of Anxur climb the limestone above the strand. Beyond the reed beds rises the headland of Circeii.' },
    region: { bounds: [12.55, 41.04, 13.94, 41.78], rivers: [[[13.35, 41.48], [13.19, 41.46], [13.12, 41.4], [13.16, 41.32]], [[13.03, 41.5], [13.09, 41.42], [13.15, 41.34], [13.17, 41.3]]], riverNames: [['Amasenus', 13.16, 41.43], ['Ufens', 13.05, 41.45]], seas: [['Mare Tyrrhenum', 13.21, 41.13]], lakes: [['Lacus Fundanus', 13.34, 41.32, .035, .013]], peaks: [['Circeii', 13.06, 41.23, 1], ['Montes Ausoni', 13.38, 41.38, 2]] },
    lessons: { years: 4, goals: [['residents', 510], ['fed', 85], ['works', ['fishery', 'pasture', 'firewatch']], ['reserve', 1900]] },
    patron: 'Lucius Aemilius Mamercinus', icon: 'fish', folk: 'Volsci of Anxur',
    peoples: [{ name: 'Privernates', from: 3, where: 'in the valley of the Amasenus', strength: 22, stance: 'friendly', note: 'Rome has just settled the fate of Privernum. Livy makes the defeated envoys speak up for a peace they can live with (8.21).' },
      { name: 'Fundani', from: 2, strength: 18, stance: 'friendly', note: 'The road east climbs into their country. Livy places the grant of citizenship without the vote after the Latin war (8.14).' },
      { name: 'Antiates', from: 0, strength: 18, stance: 'friendly', note: 'After the Latin war Rome seized the warships of Antium and barred the Antiates from the sea. Some ships’ beaks went to the speakers’ platform at Rome (Livy 8.14).' }],
  },
  'fregellae-328': {
    town: 'Fregellae', place: 'fregellae', atlas: 'liris-bank', founded: 328, start: 328, map: lirisMap,
    hazards: ['quake', 'flood'], name: 'Fregellae · Whose land?', geography: 'The left bank of the Liris above the Sacco confluence · frontier of Latium',
    office: 'liris-magistracy', officeName: latin, profile: 'latin-colony', italy: true, coastal: false, navigation: 'inland', romeDays: 5, fever: 1,
    houses: [['Gaius Sestius', 'grain', 'colonist'], ['Numerius Fabius', 'wool', 'colonist'], ['Lucius Genucius', 'iron', 'colonist'], ['Marcus Plautius', 'cloth', 'colonist'], ['Titus Ovius', 'wool', 'native'], ['Statius Vettius', 'grain', 'native']],
    herds: [52, 45, 150], neighbors: ['Aquinum', 'Fabrateria', 'Frusino', 'Sora'], climate: 'normal',
    initial: { treasury: 2500, grain: 3500, timber: 470, stone: 290 }, routes: [['road', 420, 2], ['road', 380, 1], ['road', 460, 2], ['road', 360, 3]],
    source: 'https://www.sifcultura.it/museo-archeologico-a-maiuri-di-ceprano/', authority: 'Museo Archeologico A. Maiuri · Ceprano',
    interpretation: 'Livy gives rival accounts of the land (8.22–23). The Latin colony stands above the Liris, upstream of its meeting with the Sacco. Early domestic remains inform the clay walls and tile footings. We borrow the axes of the excavated town. Neither the first lots nor the location of the older Volscian settlement is secure.',
    briefing: [['road', 'Hold the crossing', 'The Liris runs below the steep bank. Secure the approach before you send grain across.'], ['grain', 'Ask who sowed here', 'The surveyors have a line to follow. The people of the valley remember other boundaries.'], ['shield', 'Set a watch', 'The Samnites say they took this ground by conquest. Rome has sent a Latin colony to hold it.']],
    landscape: { scenery: [], name: 'Fregellae · Left bank of the Liris', landform: 'River terrace · alluvial plain', waterLabel: 'Liris', sanctuary: 'Field shrine', clusters: ['Farms on the terrace', 'Lower meadow', 'Valley flocks', 'Crossing huts'], palette: { land: '#959e65', roof: '#ab6946', water: '#567f77' }, caption: 'Above the meeting of two rivers, survey lines cut the high ground and new roofs rise east of the track.' },
    lessons: { years: 4, goals: [['residents', 570], ['fed', 85], ['works', ['market', 'tower']], ['reserve', 2000]] },
    patron: 'Publius Plautius Proculus', icon: 'road', folk: 'Volsci and Samnites',
    peoples: [{ name: 'Samnites', from: 0, where: 'beyond Aquinum towards the mountains', strength: 58, stance: 'friendly', note: 'In Livy the envoys say they took and razed Volscian Fregellae. They count the land as theirs by right of conquest (8.23).',
      turns: [{ year: 326, at: 90, to: ['hostile', 68], title: 'War with the Samnites', text: 'The quarrel has spread from the Liris to Campania. Rome and the Samnites are at war again (Livy 8.23–25).' }, { year: 304, at: 120, to: ['friendly', 32], title: 'A treaty renewed', text: 'After the defeats of the last campaigns Samnite envoys have secured peace at Rome (Livy 9.45).' }] },
      { name: 'Volsci', from: 1, where: 'at Fabrateria', strength: 24, stance: 'friendly', note: 'Only two years ago men of Fabrateria appealed to Rome for protection against the Samnites (Livy 8.19).' },
      { name: 'Hernici', from: 2, where: 'towards Frusino', strength: 26, stance: 'friendly', note: 'The Hernican towns have their own interests along the valley.' }],
  },
});
/**
 * The later opening a campaign was started in (`options.era`, an index into the town's `eras`), or null for the
 * town's first date. An era is { start, name, blurb } with optional `peoples`, by index: [stance, strength] for a people of
 * the first date, or a whole entry for one that has taken its place or come since.
 */
export const eraOf = options => (options.era && townOf(options.scenario)?.eras?.[options.era - 1]) || null;
/** The registry entry for a scenario, or null. */
export const townOf = id => Object.hasOwn(TOWNS, id) ? TOWNS[id] : null;
/**
 * The options that place an opening of a governed town in its year. `opens` in the registry is the day, counted from 1 March as every
 * day is; a town without one opens on the first, as every campaign did before 6.4.
 */
export const openingTerms = (scenario, era = 0) => { const town = townOf(scenario), opens = (era ? town?.eras?.[era - 1] : town)?.opens; return opens ? { opens } : {}; };
/** The day a campaign opened on. */
export const openingDay = w => w.options?.opens ?? 0;
/** The days a campaign has run. */
export const daysPlayed = w => w.day - openingDay(w);
const peopleLists = new Map();
/** The peoples on a campaign's borders, as its opening finds them. */
export function peoplesOf(options) {
  const key = `${options.scenario}/${options.era ?? 0}`; let list = peopleLists.get(key);
  if (!list) {
    const first = townOf(options.scenario)?.peoples ?? [], later = eraOf(options)?.peoples ?? [];
    list = Object.freeze(Array.from({ length: Math.max(first.length, later.length) }, (_, i) => Array.isArray(later[i]) ? Object.freeze({ ...first[i], stance: later[i][0], strength: later[i][1] }) : later[i] ?? first[i]));
    peopleLists.set(key, list);
  }
  return list;
}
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
