// The end of a campaign: how the town remembers the player's house, the inscription it might have cut,
// and what history did with the real town afterwards. Presentation only: nothing here is world state.
//
// The afterwords are history, not game outcomes: each gives the documented later course of the real place,
// whatever the player did, with the ancient passages it rests on. The remembrance and the inscription are
// drawn from the campaign's own record and are the game's judgement.
import { lower } from './kernel.js';
import {TOWNS} from './towns.js';
import {HOUSE,officeDef,officesOf,personOf,you} from './polity/state.js';
import {inGreek,plainName,stoneName,stoneOf,titleCut,worksCut} from './stones.js';

const OSTIA = {
  town: 'Ostia',
  text: [
    'Ostia stayed what it was founded to be: the mouth through which Rome was fed and its fleets supplied. In 217 BCE stores for the army in Spain were shipped from here, and through the war with Hannibal a squadron lay at the river mouth. In 204 the black stone of the Great Mother, brought from Phrygia, was landed at Ostia and carried to Rome.',
    'The port paid for its importance. Marius took it by treachery and plundered it in 87 BCE. Twenty years later pirates sailed into the harbour and destroyed a consular fleet at its moorings, a humiliation that gave Pompey his command against them. New walls enclosing a far larger town were begun in Cicero’s consulship of 63 and finished by his enemy Clodius.',
    'The river mouth was a poor harbour, and Claudius, then Trajan, built great basins two miles to the north. Ostia became a city of warehouses, guilds and brick apartment blocks with perhaps fifty thousand people, before trade moved to Portus and the Tiber buried the rest in silt. The little fort of the first colonists still lies under its forum.'
  ],
  sources: 'Livy 22.11.6, 29.14; Appian, Civil Wars 1.67; Cicero, On the Command of Pompey 33; CIL XIV 4707 (the walls); Suetonius, Claudius 20.'
};
/** What became of each real town. Keys are atlas place ids. */
export const FATES = Object.freeze({
  ostia: OSTIA,
  agyrium: {
    town: 'Agyrium',
    text: [
      'Agyrium’s farmers are known because of what was done to them. Under the governor Gaius Verres (73–71 BCE) the tithe of the town was sold to his creature Apronius, who took far more than the tenth. When Cicero prosecuted Verres at Rome in 70 he read out the count of those who still ploughed: Agyrium had had two hundred and fifty cultivators and was left with eighty. Verres went into exile before the verdict.',
      'One citizen of the town outlived its troubles in another way. Diodorus of Agyrium, born about this time, spent thirty years writing a universal history in forty books, and in it he remembered his birthplace with affection. Sicily kept paying its tithe until Caesar and Augustus changed its status; the town itself lived on quietly as Agira.'
    ],
    sources: 'Cicero, Against Verres 2.3.67–74, 2.3.120; Diodorus Siculus 1.4, 4.24.'
  },
  cosa: {
    town: 'Cosa',
    text: [
      'Cosa held to Rome through the war with Hannibal, and in 197 BCE the senate granted its request for a thousand new colonists. In the next century the wine of its territory, shipped in amphorae stamped with the name of the Sestii, reached Gaul by the thousand from the little harbour below the hill.',
      'Then the town was sacked, about 70 BCE, perhaps by the pirates who were raiding the Italian coast in those years, and much of it was left in ruins. A small community returned under Augustus, but when the poet Rutilius Namatianus sailed past early in the fifth century CE he saw only deserted walls, and was told that the people had once been driven out by a plague of mice.'
    ],
    sources: 'Livy 33.24.8–9; Rutilius Namatianus, On His Return 1.285–290; the American Academy excavations (F. E. Brown).'
  },
  tarracina: {
    town: 'Tarracina',
    text: [
      'The older Anxur had looked out over the marshes for generations when Rome sent three hundred colonists there. Seventeen years later the censor Appius Claudius began his road to Campania.',
      'In 207 BCE Tarracina joined other maritime colonies in claiming exemption from military service. The senate excused only Ostia and Antium. In 179 the censor Marcus Aemilius Lepidus built a mole at the harbour, and was blamed for spending public money beside his own estates.',
      'In 69 CE the town was stormed in the war between Vitellius and Vespasian. Under Trajan the rock of Pisco Montano was cut away, and the Appian Way ran along the shore instead of climbing over the heights.'
    ],
    sources: 'Livy 4.59, 8.21, 9.29, 27.38, 40.51; Tacitus, Histories 3.76–77; the depth marks cut into the rock of Pisco Montano.'
  },
  fregellae: {
    town: 'Fregellae',
    text: [
      'Rome sent the colony in 328 BCE. Livy tells of fighting in the streets after the disaster at the Caudine Forks. The Samnites took Fregellae, and Rome recovered it and set a strong garrison there in 313.',
      'Fregellae became the first town of the Latin name. Its spokesman answered for the eighteen loyal colonies in 209 BCE, and Samnite and Paelignian families moved there in their thousands. In 125 BCE, when the proposal to give the Latins Roman citizenship failed, it rose alone.',
      'The praetor Lucius Opimius took the town after one of its own citizens, Quintus Numitorius Pullus, betrayed it, and razed it to the ground. A new colony, Fabrateria Nova, was founded nearby the following year, and Fregellae was never rebuilt. Its houses, its sanctuary of Aesculapius and some of the earliest public baths in Italy lay untouched under the fields until they were excavated in the twentieth century.'
    ],
    sources: 'Livy 8.22–23, 9.12, 9.28, 27.10, Periochae 60; Cicero, On Ends 5.62; Velleius Paterculus 1.15.4, 2.6.4; the excavations of F. Coarelli.'
  },
  'alba-fucens': {
    town: 'Alba Fucens',
    text: [
      'In 209 BCE Alba was one of the twelve colonies that told the consuls they had no more men or money to give, and five years later it was made to give twice the levy. Its strength and its distance from the sea made it Rome’s state prison: Syphax of Numidia was held here, Perseus, the last king of Macedon, died here in captivity, and Bituitus, king of the Arverni, was sent here in 121.',
      'In the Social War the town stood by Rome and was besieged by the allies. Under the emperor Claudius thirty thousand men worked for eleven years on a tunnel to drain the Fucine Lake below it. The lake was finally drained in the 1870s; the town’s polygonal walls still stand.'
    ],
    sources: 'Livy 27.9, 29.15, 30.17, 45.42; Livy, Periochae 61, 72; Suetonius, Claudius 20; Tacitus, Annals 12.56–57.'
  },
  paestum: {
    town: 'Paestum',
    text: [
      'In the spring of 216 BCE, before the disaster at Cannae, envoys from Paestum brought golden bowls to Rome; the senate thanked them and would not take the gold. The colony sent ships in 210 and stood among the eighteen loyal colonies in 209. As a mark of favour it kept the right to strike its own bronze coins until the reign of Tiberius, long after every other town in Italy had lost it.',
      'The river silted, the plain turned to marsh and fever, and in late antiquity the people withdrew to the hills. The three Greek temples stood alone in the scrub until travellers found them again in the eighteenth century.'
    ],
    sources: 'Livy 22.36.9, 26.39.5, 27.10; Strabo 5.4.13 on the unhealthy marsh; the town’s coinage.'
  },
  placentia: {
    town: 'Placentia',
    text: [
      'Within months of its founding the colony sheltered the army beaten at the Trebia. It held out when Hasdrubal besieged it in 207 BCE, but in 200 the Gauls, led by a Carthaginian officer left behind in Italy, took and burned it. In 190 its envoys told the senate that the colony was half empty, and six thousand families were sent to Placentia and its twin, Cremona.',
      'In 187 the consul Aemilius Lepidus built the road from Ariminum that ends at its gate, the Via Aemilia. The Po frontier became the middle of a prosperous province, and the town has never been abandoned: it is Piacenza.'
    ],
    sources: 'Livy 21.56, 27.39, 31.10, 37.46–47, 39.2; Polybius 3.40.'
  },
  brundisium: {
    town: 'Brundisium',
    text: [
      'Brundisium became the gate of the East. The Appian Way was carried through to its harbour, and for centuries armies, governors, students and exiles took ship here for Greece. The tragic poet Pacuvius was born in the town in 220 BCE.',
      'Sulla landed here unopposed in 83 and rewarded the town with freedom from harbour dues. In 49 Caesar tried to shut Pompey up in the port and failed; in 40 Antony and Octavian made their peace here; and in 19 BCE Virgil, coming home ill from Greece, died in the town.'
    ],
    sources: 'Appian, Civil Wars 1.79, 5.56–65; Caesar, Civil War 1.25–28; Strabo 6.3.6–7; Donatus, Life of Virgil 35.'
  },
  aquileia: {
    town: 'Aquileia',
    text: [
      'The colony complained that it was weak and exposed, and in 169 BCE fifteen hundred more families were sent. The frontier post grew into the great city of the north-east, the market for Baltic amber and Alpine iron and the base for every campaign on the Danube.',
      'In 238 CE it shut its gates on the emperor Maximinus, who was killed by his own soldiers under its walls. In 452 Attila took and destroyed it. Many of the survivors are said to have fled to the islands of the lagoon, where Venice later rose; Aquileia itself lived on as the seat of a patriarch.'
    ],
    sources: 'Livy 40.34, 43.17; Strabo 5.1.8; Herodian 8.2–5; Jordanes, Getica 42.'
  },
  tarraco: {
    town: 'Tarraco',
    text: [
      'The Scipios’ winter base became the first city of Roman Spain: Pliny calls it their work, as Carthago Nova was the Carthaginians’. Its great lower courses of walling date from those first years. It was the seat of the governors of Nearer Spain, and received the rank of a colony in the time of Caesar or Augustus.',
      'Augustus lay ill here in 26–25 BCE while his generals fought the Cantabrians, and received embassies from as far as India. After his death the town asked leave to build him a temple, and so gave an example to every province.'
    ],
    sources: 'Livy 21.61, 22.22; Pliny, Natural History 3.21; Cassius Dio 53.25; Orosius 6.21; Tacitus, Annals 1.78.'
  },
  puteoli: {
    town: 'Puteoli',
    text: [
      'The three hundred colonists held the best harbour on the bay, and within two generations Puteoli was the chief port of Italy. The satirist Lucilius called it a lesser Delos. An inscription of 105 BCE preserves, clause by clause, the contract its magistrates let for a wall and gateway in front of the temple of Serapis.',
      'Here the grain fleet from Alexandria came in every summer, and here the volcanic sand that sets under water, the pulvis Puteolanus, was dug for the harbours of the empire. The apostle Paul landed at Puteoli on his way to Rome. Only the new harbours at the Tiber mouth, and the slow sinking of the shore, brought its trade to an end.'
    ],
    sources: 'Livy 34.45; Lucilius 123 Marx; CIL X 1781 (lex parieti faciendo); Seneca, Letters 77.1; Vitruvius 2.6; Acts 28.13.'
  },
  carteia: {
    town: 'Carteia',
    text: [
      'The colony of the soldiers’ sons kept its Latin status and the trades of its old Punic harbour, salt fish and fish sauce above all. It struck coins in its own name into the reign of Tiberius.',
      'In 45 BCE the younger Gnaeus Pompeius, beaten by Caesar at Munda and wounded, fled to Carteia, where his fleet lay. The town was divided over whether to hand him over; he escaped by sea and was hunted down along the coast. The site lies beside the bay of Gibraltar.'
    ],
    sources: 'Livy 43.3; The Spanish War 32, 37–39; Strabo 3.1.7, 3.2.7.'
  },
  narbo: {
    town: 'Narbo Martius',
    text: [
      'The colony was founded over the objections of the senate and prospered on the road between Italy and Spain. Cicero called it a watchtower and bulwark of the Roman people, set against those very nations.',
      'In 45 BCE Caesar settled veterans of his Tenth legion here, and the town took their name: Colonia Iulia Paterna Narbo Martius Decumanorum. Under Augustus it gave its name to the whole province of southern Gaul and became one of the great ports of the western Mediterranean. The Visigoths took it in 462 CE.'
    ],
    sources: 'Velleius Paterculus 1.15.5; Cicero, For Fonteius 13, Brutus 160; Suetonius, Tiberius 4; Strabo 4.1.12.'
  },
  corinth: {
    town: 'Corinth',
    text: [
      'Caesar was killed within months of ordering the colony, but it was carried through. Colonia Laus Iulia Corinthiensis, with its freedmen settlers and its two harbours, became within a generation the busiest city of Roman Greece and the seat of the governor of Achaea.',
      'The apostle Paul lived here for eighteen months about 50–52 CE, working as a tentmaker, and was brought before the proconsul Gallio, who refused to hear the case. In 67 Nero came in person to break ground for a canal through the Isthmus; it was abandoned at his death and not cut until 1893.'
    ],
    sources: 'Strabo 8.6.23; Pausanias 2.1.2; Acts 18.1–17 and the Gallio inscription at Delphi; Suetonius, Nero 19; Cassius Dio 63.16.'
  },
  carthage: {
    town: 'Carthage',
    text: [
      'The colony of Gaius Gracchus was undone by his enemies. Word came from Africa that wolves had torn up the boundary stones, the augurs declared the site ill-omened, and in 121 BCE, the year Gracchus was killed, the law that founded Junonia was repealed. The settlers kept their farms but had no city.',
      'Caesar, camped beside the ruins in 46, is said to have resolved to rebuild it. The colony was ordered in 44 and refounded by Augustus in 29 BCE as Colonia Iulia Concordia Carthago. It became the capital of Roman Africa and, after Rome itself, the greatest city of the Latin West, until the Vandals took it in 439 CE.'
    ],
    sources: 'Appian, Civil Wars 1.24, Punic Wars 136; Plutarch, Gaius Gracchus 10–11; Velleius Paterculus 1.15.4, 2.7.8; Cassius Dio 43.50, 52.43.'
  },
  palma: {
    town: 'Palma',
    text: [
      'Metellus celebrated a triumph in 121 BCE and took the name Balearicus. The islands’ slingers, famous since the Carthaginian wars, now served in Roman armies; Caesar had them in Gaul.',
      'Palma and Pollentia remained towns of Roman citizens in a quiet province whose wine, Pliny says, stood comparison with the best of Italy. The Vandals took the islands in the fifth century, the generals of Justinian in 534, and an Arab fleet in 902–903. The town was never abandoned and is the capital of Mallorca.'
    ],
    sources: 'Strabo 3.5.1; Livy, Periochae 60; Florus 1.43; Pliny, Natural History 3.77, 14.71; Caesar, Gallic War 2.7.'
  },
  sinope: {
    town: 'Sinope',
    text: [
      'Colonia Iulia Felix Sinope counted its years from the foundation and went on striking coins with that era for three centuries. Roman colonists and Greek citizens shared the city and its territory, as Strabo, a native of nearby Amasia, describes.',
      'When the younger Pliny governed the province about 110 CE he wrote to Trajan that Sinope was short of water and that a good supply could be brought from sixteen miles away; the emperor told him to survey the ground carefully and build it if the town could bear the cost. The port remained the best on the south shore of the Black Sea.'
    ],
    sources: 'Strabo 12.3.11; Appian, Mithridatic Wars 83, 120; Pliny the Younger, Letters 10.90–91; the colony’s coinage.'
  },
  lugdunum: {
    town: 'Lugdunum',
    text: [
      'The refuge on the hill became the capital of Gaul. Agrippa made it the centre of the road system, Augustus set a mint here, and in 12 BCE Drusus dedicated at the confluence the altar of Rome and Augustus where the sixty peoples of the Three Gauls met each year. The emperor Claudius was born in the town on the day of that dedication two years later.',
      'A fire destroyed much of it in a single night about 64 CE; Seneca wrote a letter on the calamity and Nero sent money. In 197 the armies of Septimius Severus and Clodius Albinus fought for the empire outside its walls, and the victors sacked the city. Plancus’ own epitaph at Gaeta still names the colony he founded.'
    ],
    sources: 'Cassius Dio 46.50; CIL X 6087 (Plancus); Strabo 4.3.2, 4.6.11; Livy, Periochae 139; Suetonius, Claudius 2; Seneca, Letters 91; Tacitus, Annals 16.13; Herodian 3.7.'
  },
  luna: {
    town: 'Luna',
    text: [
      'In 168 BCE the Pisans complained at Rome that the settlers of Luna were driving them off their land. The settlers answered that the three commissioners had given it to them, and the senate sent five men to look at the boundary. The harbour went on serving the fleets, and in 109 the censor Marcus Aemilius Scaurus carried his road through the middle of the town.',
      'Its fortune was in the mountains behind it. Caesar’s engineer Mamurra filled his house at Rome with solid columns of Carystian and Luna marble, and a generation later the quarries were sending whole shafts to the capital. Then the harbour silted, the sea drew off and fever emptied the streets. In 1204 the bishop moved to Sarzana, and Dante names Luni among the cities that have died.'
    ],
    sources: 'Livy 45.13; Strabo 5.1.11, 5.2.5; Pliny, Natural History 36.14, 36.48; Dante, Paradiso 16.73–78.'
  },
  copia: {
    town: 'Copia',
    text: [
      'The coins said Copia; everybody else went on saying Thurii. Spartacus held the town in the winter of 72 BCE. In 60 a governor on his way to Macedonia, Gaius Octavius, destroyed the last bands that had gathered in its hills, and his small son was nicknamed Thurinus for it; the world knows the boy as Augustus. In 48 Marcus Caelius was killed here trying to bribe Caesar’s cavalry, and in 40 the town held out against Sextus Pompeius.',
      'Augustus’ age gave it a theatre and new streets of stone. The rivers never stopped raising the plain, and by the seventh century nobody lived there. Drills and magnetometers found the site again in the 1960s: a Roman town lying on Thurii, and Thurii on Sybaris, metres down in wet silt. In January 2013 the Crathis broke its bank and covered the excavations once more.'
    ],
    sources: 'Appian, Civil Wars 1.117, 5.56–58; Suetonius, Augustus 2–3, 7; Caesar, Civil War 3.21–22; Strabo 6.1.13; the excavations at Parco del Cavallo, Sibari.'
  },
  turris: {
    town: 'Turris Libisonis',
    text: [
      'The colony outlived its masters. Menodorus took Sardinia for Sextus Pompeius in 40 BCE, lost it, took it again, and in 38 handed it over to the young Caesar together with himself. After that the island was quiet, and its grain and the ships that carried it made the town: the shippers of Turris had their own office behind the theatre at Ostia, with their name in the mosaic of the floor.',
      'In 35 CE a priest of Bubastis set up an altar here. A bridge of seven arches, an aqueduct and great baths followed. Under the name of Torres the town gave its title to one of the four kingdoms of medieval Sardinia, and the Romanesque church of San Gavino, the largest on the island, stands over its cemetery.'
    ],
    sources: 'Pliny, Natural History 3.85; Appian, Civil Wars 5.56–80; Cassius Dio 48.30, 48.45; CIL XIV 4549 (the shippers’ offices at Ostia); A. Mastino and C. Vismara, Turris Libisonis (1994).'
  },
  buthrotum: {
    town: 'Buthrotum',
    text: [
      'Cicero was dead within eighteen months of his last letter about it, and the settlers were still there. The colony struck coins with the names of its first magistrates. Atticus, who had paid to be rid of it, lived to see his daughter marry Marcus Agrippa, and it was Agrippa’s friend, after Actium, who founded the colony a second time as Colonia Augusta.',
      'Virgil gave the place another past: in the third book of the Aeneid, Aeneas finds Helenus and Andromache at Buthrotum, living in a little Troy they have built to remember the real one. The town got an aqueduct and a stone bridge, kept its Greek theatre, and lasted through Byzantium and Venice until the water rose round it. An Italian mission began to dig in 1928; it has been a World Heritage site since 1992.'
    ],
    sources: 'Cicero, Letters to Atticus 15.29, 16.1, 16.4, 16.16A–F; Nepos, Atticus 12, 19, 22; Strabo 7.7.5; Virgil, Aeneid 3.291–505; the excavations at Butrint (L. M. Ugolini; the Butrint Foundation).'
  },
  aleria: {
    town: 'Aleria',
    text: [
      'Sextus Pompeius’ captains held the island in 40 BCE, and two years later his freedman Menodorus handed it over with Sardinia. New settlers had come under Caesar and more came under Augustus, who kept a squadron of the Misenum fleet in the lagoon. The forum was given porticoes, and an amphitheatre was built against the old wall by the south gate.',
      'Seneca was sent to Corsica in 41 CE and stayed eight years. He found the rocks bare and the climate bad, and counted the two colonies among the proofs that nobody stays where he was born. The town shrank in the fifth century, and the fever kept the plain empty until the marshes were sprayed in 1944. In March 1736 a baron from Westphalia, Theodor von Neuhoff, came ashore here, and a month later he was king of Corsica. The digs began in 1955; the finds are in the Genoese fort on the hill.'
    ],
    sources: 'Pliny, Natural History 3.80; Appian, Civil Wars 5.67, 5.72, 5.78–80; Seneca, To Helvia 6–7; Princeton Encyclopedia of Classical Sites, “Aleria”; the excavations of J. and L. Jehasse.'
  },
  equestris: {
    town: 'Equestris',
    text: [
      'Under Augustus the forum was laid out in stone, and in the next century a great hall was added to it, with a court over a vaulted cellar. Water came in a channel from the springs at Divonne. Milestones along the lake counted their miles from here, and one of the town’s officers had the task of keeping robbers off the roads. An amphitheatre was dug into the edge of the terrace.',
      'About 300 CE the town was taken to pieces. Its forum went to Geneva and became a town wall there, in which the blocks still come to light with the names of its magistrates on them. A list of the cities of Gaul drawn up about a century later calls it the city of the Equestrians, that is Noviodunum, and from that comes Nyon. In 563 a mountain fell into the Rhône above the lake, and the wave destroyed old villages with their people on both shores and broke the bridge at Geneva. Three columns of the Roman town were set up again over the lake in 1958. The hall was found in 1974 and is now the museum, and the amphitheatre came to light in 1996.'
    ],
    sources: 'Pliny, Natural History 4.106; Notitia Galliarum 9; Marius of Avenches, Chronicle, under 563; Gregory of Tours, Histories 4.31; Historical Dictionary of Switzerland, “Nyon”; the Roman Museum of Nyon.'
  },
  muranum: {
    town: 'Muranum',
    text: [
      'It never became a town, and no ancient writer mentions it. A road book of the empire has a stop called Summuranum, “below Muranum”, fourteen or sixteen miles on from Nerulum. Coins and floors in the valley, near the chapel of the Madonna del Piano, are taken for what is left of it. The Normans built their castle on the top of the rock, on walls of the Roman age, and the houses came down the cone after it, one roof below the other.',
      'The stone that counts the miles still stands beside the road at Polla. It says what its author did, and his name is missing. The village has kept its own name for more than two thousand years. It is Morano, and Calabro was added in the nineteenth century, to tell it from another one on the Po. The motorway to Reggio goes over the same pass.'
    ],
    sources: 'The stone of Polla (CIL I² 638); Antonine Itinerary 105 and 110; surveys of the upper valley of the Coscile.'
  }
});
const OSTIA_SCENARIOS = new Set(['colony', 'harbor', 'wartime-218']);
/** The real town a campaign is set in, or null for an invented site. */
export function fateOf(w) {
  const id = w?.options?.scenario;
  const place = OSTIA_SCENARIOS.has(id) ? 'ostia' : id === 'sicily-agyrium' ? 'agyrium' : TOWNS[id]?.place ?? w?.geography?.placeId;
  return FATES[place] ?? null;
}

/** The family part of a Roman name (everything after the praenomen). */
const family = name => String(name).trim().split(/\s+/).slice(1).join(' ');

/** The record of a campaign the ending is judged on. */
export function careerOf(w) {
  const s = w.society, house = w.settlement?.realm?.house, years = w.living?.years ?? [], me = s?.actors.find(a => a.id === s.player);
  const mine = me ? family(me.name) : '', polls = (s?.elections ?? []).filter(x => x.office === s.primaryOffice);
  const seats = house ? 2 : 1, placings = polls.map(p => [...p.ballots].sort((a, b) => b.votes - a.votes).findIndex(b => b.actor === s.player) + 1);
  // A governed town keeps every man's past offices with him; the elections of the older rules are not held there.
  const kin = w.constitution ? w.people.filter(p => p.household === HOUSE) : [], own = w.constitution && personOf(w, you(w)), offices = own ? [...own.past, ...officesOf(w, own.id)] : [], last = offices.findLast(id => officeDef(w, id)), title = w.constitution ? last ? officeDef(w, last).title.text ?? null : null : house ? 'Duovir' : null;
  const terms = w.constitution ? kin.reduce((n, p) => n + p.past.length + officesOf(w, p.id).length, 0) : house ? house.members.reduce((n, m) => n + (m.terms ?? 0), 0) : placings.filter(p => p === 1).length;
  const built = (w.settlement?.realm?.inscriptions ?? []).filter(x => mine && x.names.some(n => family(n) === mine));
  const startPopulation = years[0]?.startPopulation ?? w.population, startTreasury = years[0]?.startTreasury ?? w.treasury;
  const support = Object.fromEntries((w.factions ?? []).map(f => [f.id, f.support]));
  return {
    name: me?.name ?? '', years: years.length, polls: polls.length, seated: placings.filter(p => p >= 1 && p <= seats).length, first: placings.filter(p => p === 1).length, terms, title, titled: w.constitution ? offices.filter(id => id === last).length : terms,
    works: built.map(x => x.type), population: w.population, startPopulation, treasury: w.treasury, startTreasury,
    worstFood: years.length ? Math.min(...years.map(y => y.minFood ?? 100)) : 100, wars: years.filter(y => y.war).length, support
  };
}
/**
 * How the town remembers the house: one of several distinct endings, chosen from the whole record so that a rich
 * but hungry town ends differently from a modest and steady one. The first that fits is taken.
 */
export function remembrance(w) {
  const c = careerOf(w), grown = c.startPopulation ? c.population / c.startPopulation : 1, purse = c.startTreasury > 0 ? c.treasury / c.startTreasury : 1;
  const hungry = c.worstFood < 70, rich = purse >= 1.6 && c.treasury >= 4000, n = c.works.length;
  const people = c.support.people ?? 60, landed = c.support.landowners ?? 60;
  const facts = `The town counts ${c.population} residents, where it had ${c.startPopulation}; the chest holds ${c.treasury} coins; in the worst year ${c.worstFood}% of households had bread.`;
  const pick = (latin, title, text) => ({ latin, title, text, facts, career: c });
  if (hungry && rich) return pick('Avarus', 'A full chest in a hungry town', 'The accounts were never better kept, and the poor remember what the keeping cost them. Men will say of your house that it counted well.');
  if (hungry) return pick('Fames', 'The hungry years', 'Whatever else was done, there were months when the grain did not reach the table, and that is what the town tells its children about these years.');
  if (c.polls >= 2 && c.seated * 2 < c.polls) return pick('Privatus', 'A private citizen', 'The town chose other men more often than it chose yours. Your house keeps its land, its clients and its name, and waits.');
  if (people < 25) return pick('Invisus plebi', 'A name the commons will not cheer', 'The granaries may be full and the accounts in order, but the common households have turned their backs on your house. In a town this size, that is remembered for a generation.');
  if (n >= 6) return pick('Aedificator', 'The builder', `Your house’s name stands over ${n} of the town’s works. Long after the votes are forgotten, people will draw water and store grain under it.`);
  if (people >= 75 && landed < 58) return pick('Popularis', 'The people’s man', 'The commons would follow your house anywhere, and the landed families have noticed. Both will remember it at the next vote.');
  if (landed >= 75 && people < 58) return pick('Vir ordinis', 'The council’s man', 'The landed families found your house a safe pair of hands. The commons found it a closed door.');
  if (grown >= 1.25) return pick('Patronus coloniae', 'Patron of the colony', 'There are streets where there was grass, and families who came because the town had room and bread for them. They know whose years those were.');
  if (purse >= 1.2 && c.worstFood >= 90) return pick('Frugi', 'The thrifty steward', 'Nothing was wasted and no one went without. It is the plainest praise a Roman could give, and the hardest to earn.');
  return pick('Constans', 'The town endures', 'No great work and no great harm. The harvests came in, the rites were kept, and the town is still here: most magistrates of the Republic left exactly this behind them.');
}
/**
 * The inscription the house might have set up, in the formula of Republican building texts:
 * name, office, the works, "by decree of the senate he saw to the building and approved it".
 * Null when the house never held office. Lines are plain strings for the stone.
 */
export function titulus(w) {
  const c = careerOf(w); if (!c.name || !c.terms) return null; if (inGreek(w)) return ['Ο ΔΑΜΟΣ'];
  const cut = titleCut(c.title, 1, c.titled), lines = [stoneName(c.name), ...(cut ? [cut] : [])], { nouns, faciunda } = worksCut(c.works);
  if (nouns.length) {
    for (let i = 0; i < nouns.length; i += 3) lines.push(nouns.slice(i, i + 3).join(' · '));
    lines.push('DE · SENATVS · SENTENTIA', `${faciunda} · COERAVIT`, 'IDEMQVE · PROBAVIT');
  }
  return lines;
}
/** The plain meaning of the inscription, for the caption under it. */
export function titulusMeaning(w) {
  const c = careerOf(w), cut = titulus(w); if (!cut) return '';
  const { nouns: { length: n } } = worksCut(c.works), times = c.titled > 1 ? ` ${c.titled} times` : '', office = !titleCut(c.title) ? '' : c.title === 'Duovir' ? `, one of the two magistrates${times}` : `, ${lower(c.title)}${times}`;
  if (inGreek(w)) return `“The people.” A short Greek form, invented for ${plainName(c.name)}, who served his city.`;
  return n ? `${plainName(c.name)}${office}, by decree of the council saw to the building of ${n === 1 ? 'this work' : 'these works'} and approved ${n === 1 ? 'it' : 'them'}.` : `${plainName(c.name)}${office}.`;
}

/**
 * The dedication cut on a public work just finished: the magistrates in office, by decree of the council, saw to its
 * building and approved it. The abbreviations are those of Republican building inscriptions: D(e) S(enatus)
 * S(ententia), FAC(iundum) COER(averunt), and EIDEMQ(ue) PROB(averunt) as the duoviri of Pompeii wrote it on their
 * covered theatre (CIL I² 1633). Null when the town keeps no such record or the work is not one it inscribed.
 */
const cutFor = (w, x) => { const { lines, meaning } = stoneOf(w, x, { short: true }); return { latin: lines, meaning }; };
export function dedication(w, type) {
  const x = (w.settlement?.realm?.inscriptions ?? []).findLast(i => i.type === type && w.day - i.day <= 3);
  return x?.names?.length ? cutFor(w, x) : null;
}
/** The inscription on the work that stands on a parcel, if the town recorded one for it and the work still stands. */
export function dedicationAt(w, tile) {
  const b = w?.map?.tiles[tile]?.building; if (!b || (b.progress ?? 100) < 100) return null;
  const x = (w.settlement?.realm?.inscriptions ?? []).findLast(i => i.tile === tile && i.type === b.type);
  return x?.names?.length ? { ...cutFor(w, x), day: x.day } : null;
}
