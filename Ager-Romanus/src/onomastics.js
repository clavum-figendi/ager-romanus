// What people are called: by the tongue they speak, the place, the year, and whether they are free. Every list is of names that somebody
// bore, in an inscription, on a coin or in an ancient book; who bears them in the game is invented. The lists by place say so where a
// family is known at the town itself or in its district. Nothing here depends on the state of a world: whoever wants a name hands over
// his own dice, `draw(key, n)`, a whole number below n.
//
// Where the names come from. Roman first names and how common they were: O. Salomies, Die römischen Vornamen (1987); women's second
// names: M. Kajava, Roman Female Praenomina (1994); families of the Republic: CIL I², with its lists of the magistri of Capua (672–691),
// the tombs of Praeneste (64–357) and the wall contract of Puteoli (CIL X 1781). Iberians: the bronze of Ascoli of 89 BCE (CIL I² 709)
// and Livy 28, 33–35. Oscans: Livy 9–10, 23–26 and 39. Gauls: Livy 21–22 and 33–34, Caesar, and the Gallo-Greek stones. Greeks of
// Sicily: Cicero's Verrines; of Tarentum, Neapolis and Syracuse: Livy 8, 24–26; of Buthrotum: the manumissions of its theatre; of
// Sinope: the stamps on its jars. Etruscans, Veneti and Carthaginians: the tombs and votives of each. Slaves: H. Solin's collections,
// and Quintilian 1.4.26 for the old names made of the master's.
const words = text => Object.freeze(text.split(' '));
/** A list in which some names stand more than once, for how common they were. */
const weighted = text => Object.freeze(text.split(' ').flatMap(entry => { const [name, times = 1] = entry.split('*'); return Array(Number(times)).fill(name); }));

const PRAENOMINA = weighted('Lucius*5 Gaius*5 Marcus*4 Quintus*3 Publius*3 Titus*2 Gnaeus*2 Aulus Sextus Spurius Manius Servius Tiberius Numerius Decimus');
/** First names that Latins and Oscans kept beside the Roman ones. */
const ITALIC_FIRST = words('Vibius Novius Salvius Statius Trebius Pacius Ovius Minatus Herius Stenius Marius Opiter');
const COMMON = words('Aelius Albius Allienus Allius Annius Antistius Apuleius Arrius Atilius Attius Aufidius Autronius Avillius Caesius Caninius Carvilius Cestius Cincius Cispius Coelius Cominius Considius Cornificius Critonius Curtius Decius Duronius Egnatius Fadius Fannius Flavius Fundanius Gabinius Geminius Herennius Hirrius Hordeonius Laberius Ligustius Lollius Maecius Mallius Mamilius Memmius Messius Minicius Munatius Mussidius Naevius Nautius Novius Numisius Numitorius Ofillius Ogulnius Oppius Orbius Papinius Petillius Petronius Plaetorius Popillius Pupius Rabirius Roscius Rubellius Rupilius Satrius Seius Septimius Sertorius Sextilius Sicinius Statilius Tampius Tarquitius Tillius Titinius Titius Trebellius Trebius Tremellius Tullius Turpilius Valgius Varius Vedius Velleius Vettius Veturius Vibius Villius Voconius Volumnius Volusius');
const CAMPANIAN = words('Minatius Pomponius Minucius Servilius Laetorius Pettius Tattius Granius Decumius Munius Latrius Dindius Orcevius Tettienius Safinius Babrinius Baebius Catius Taurius Papius Matrius Blossius Magius Calavius Vibellius Virrius Alfius');
const PRAENESTINE = words('Anicius Aptronius Camelius Cordius Dindius Fabricius Macolnius Magulnius Metilius Mutilius Orcevius Plautius Samiarius Saufeius Selicius Tappurius Terentius Tondius Tutius Vatronius Vehilius Vergilius');
/** Families known at a town or in its district, and the wider lists its settlers are likely to have come from. */
const FAMILIES = Object.freeze({
  ostia: [words('Lucilius Cartilius Acilius Egrilius Nasennius Paetinius Cuperius Livius Caesius'), PRAENESTINE], cosa: [words('Sestius Fulvius Titinius Tongilius Tuccius Domitius Lucretius'), PRAENESTINE],
  tarracina: [[], PRAENESTINE],
  fregellae: [words('Papirius Sextilius Numitorius Coponius'), PRAENESTINE], 'alba-fucens': [words('Staiedius Salviedius Anaiedius Poppaedius Attiedius Cantovius Vettius Herennius Novius'), PRAENESTINE],
  paestum: [words('Digitius Numonius Megonius Egnatius Mineius Cocceius Sextilius Ceppius'), CAMPANIAN], placentia: [words('Tinca Calventius Mommeius Virtius Attielius Betutius Vibullius Coelius'), []],
  brundisium: [words('Pacuvius Rammius Laenius Tuccius Blattius'), CAMPANIAN], aquileia: [words('Barbius Caesernius Aratrius Cantius Dindius Gavillius Lusius Statius Tullius'), PRAENESTINE],
  tarraco: [words('Vibius Saufeius Fulvius Cornelius Baebius'), CAMPANIAN], puteoli: [words('Fufidius Pullius Blossius Fuficius Tetteius Granius Crassicius Cluvius Vestorius Avianius Annius'), CAMPANIAN],
  carteia: [words('Minius Raius Agrius Opsilius Ninius Curvius Septumius Falcidius Marcius Pedecaius'), []], narbo: [words('Usulenus Fadius Aponius Votienus Domitius Valerius Baebius Cominius'), CAMPANIAN],
  corinth: [words('Aeficius Tadius Novius Heius Pinnius Aebutius Insteius Babbius Antonius Iulius'), CAMPANIAN], buthrotum: [words('Dastidius Hirtuleius Pomponius Naevius Cornelius Iulius Silius'), CAMPANIAN],
  carthage: [words('Sempronius Rubrius Fulvius Marcius Annius'), CAMPANIAN], palma: [words('Caecilius Cornelius Aemilius Manlius Baebius Clodius'), CAMPANIAN], lugdunum: [words('Munatius Cornelius Iulius Licinius Antonius'), CAMPANIAN],
  // Who comes out from Rome on public business: houses that had sat in the senate, few of them great.
  roma: [words('Aelius Atilius Aurelius Calpurnius Cassius Domitius Fannius Hostilius Iuventius Laelius Licinius Lutatius Maenius Mummius Octavius Otacilius Plautius Pomponius Porcius Quinctius Scribonius Sempronius Sicinius Terentius Tuccius Villius'), []],
  luna: [words('Aemilius Titinius Folius Claudius'), PRAENESTINE], copia: [words('Statilius Stallius Octavius Vibius'), CAMPANIAN], turris: [words('Iulius Cornelius Domitius Antonius'), CAMPANIAN], sinope: [words('Iulius Licinius Claudius Rutilius'), CAMPANIAN], aleria: [words('Cornelius Iulius Marius'), CAMPANIAN],
  // Magistrates of the colony on its stones, among them the prefect against brigands C. Lucconius Tetricus (CIL XIII 5010). Of Muranum no family is known.
  equestris: [words('Iulius Lucconius Plinius Severius'), CAMPANIAN], muranum: [[], CAMPANIAN]
});
export const COGNOMINA = words('Rufus Niger Flaccus Bassus Varus Paetus Balbus Strabo Naso Capito Silo Macer Longus Crispus Celer Gallus Sura Pansa Barba Blaesus Bucco Calvus Dento Fronto Florus Tappo Scaeva Labeo Scapula Pilus Rebilus Cerco');
/** Second names of women, most of them the order of birth or a colour. */
const HERS = weighted('Secunda*2 Tertia*3 Quarta Quinta Maior*2 Minor*2 Polla*2 Paulla Rufa Posilla Maxima');

/** Slaves called after a master’s first name, down to about the war with Hannibal. */
const BOYS = words('Marcipor Lucipor Quintipor Publipor Gaipor Olipor');
const SLAVES = Object.freeze({
  m: words('Antiochus Artemo Artemidorus Chilo Dama Davus Diodorus Diphilus Dorotheus Eros Gemellus Geta Heliodorus Hilarus Lydus Nicephorus Nicepor Nicomachus Pamphilus Pausa Philargyrus Philemo Philo Philocomus Philotimus Protus Sosia Stephanus Stichus Surus Syrus Theophilus'),
  f: words('Chia Chreste Cypare Dionysia Eutychis Fausta Helena Hilara Ionis Lais Melissa Nice Optata Philematium Phrygia Posilla Salvia Thallusa')
});

/** `[men, women]`; where a people had first names and family names, each side is `[first names, family names]`. */
const TONGUES = Object.freeze({
  greek: [words('Agathon Andron Antiphilos Apollodoros Apollonios Archias Aristeas Aristippos Damon Dion Diokles Eubulos Glaukon Herakleides Hermon Kallias Kleon Leon Lysis Menon Nikias Nikon Nikostratos Philinos Philon Sosias Sosikles Sostratos Theodoros Timon Xenokles Zenon Zopyros'), words('Aristokleia Aristo Damo Eirene Eutychis Kallisto Kleio Kleopatra Lysis Myrto Nikarete Nike Philinna Philista Sosistrata Theano Timareta Timo Xenokleia')],
  etruscan: [[words('Larth Arnth Vel Avle Laris Sethre'), words('Vipina Velcha Tite Ane Camna Spurinna Tute Tetnie Saties Tarna Vipinana Alethna Hulchnie Pumpu Tlesna Tutna Cutu Velimna Cacni Ceicna Curuna')], [words('Thana Ramtha Larthi Thanchvil Fasti Hasti Velia Ravnthu'), words('Vipinei Velchai Seianti Titi Tarnai Tetnei Spurinai Alethnei Ceicnei Velimnei')]],
  oscan: [[words('Ovius Statius Trebius Marius Pacius Minatus Vibius Gavius Herius Novius Stenius Minius Numerius Salvius Seppius'), words('Paccius Trebius Alfius Loesius Magius Blossius Vibellius Calavius Virrius Cerrinius Pontius Papius Egnatius Staius Gellius Herennius Betitius Castricius Epidius Popidius Siuttius Adirius')], words('Vibia Statia Ovia Trebia Pacia Minia Novia Salvia Paculla Vestia Faucula Busa')],
  iberian: [words('Sanibelser Illurtibas Estopeles Torsinno Cacususin Turtumelis Sosinadem Sosimilus Urgidar Gurtarno Elandus Agirnes Nalbeaden Arranes Umargibas Beles Turinnus Ordumeles Bastugitas Umarillun Belennes Atullo Adingibas Bilustibas Ordennas Austinco Atanscer Luspanar Biurno Enneges Arbiscar Luspangibas Umarbeles Adimels Burdo Suisetarten Edeco Bilistages Attenes Budar Baesadines Luxinius Allucius'), words('Galduriaunin Socedeiaunin Bileseton Bastogaunin')],
  gallic: [words('Togirix Litugenos Segomaros Bituitos Andecamulos Cingetorix Dannotalos Lugurix Matugenos Vindillos Ducarios Dorulatus Boiorix Corolamus Magalus Koisis Akisios Tanotalos'), words('Litugena Banona Vlatucia Adiega Divogena Suadugena Camma Chiomara')],
  punic: [words('Hanno Bodmelqart Himilco Abdeshmun Gisco Mago Bomilcar Azrubaal Abdmelqart Bostar Adherbal Carthalo Maharbal Muttines Baalshillek Baalyaton Yatonbaal Bodashtart Gersakkun Arish'), words('Arishat Batbaal Shafat Muttunbaal Saphanbaal Elishat Arishatbaal Hannat')],
  venetic: [words('Voltiomnos Kants Enno Lessa Vants Moldo Fougon Ostios Voltigenes Lemetor Egestos Fremaistos Katus Akutos Iants Hostihavos'), words('Frema Fougonta Nerka Fremaistna Vhugia Ebfa Hostiala')],
  messapic: [words('Dazos Dazimas Blatthos Plator Artas Morkos Taotor Theotor'), words('Etthis Theotorida Damatria')],
  // The two envoys of Genua in the boundary dispute of 117 (CIL V 7749): no other Ligurians are known by both their names.
  ligurian: [[words('Moco Plaucus'), words('Meticanio Pelianio')], []]
});
/** The names of one Greek city twice, and beside them those that were common everywhere. */
const city = (men, women) => [[men, men, TONGUES.greek[0]], [women, women, TONGUES.greek[1]]].map(lists => Object.freeze(lists.flat()));
/** Peoples of a tongue whose names at one place are known better than the rest. */
const LOCAL = Object.freeze({
  'greek agyrium': city(words('Apollodoros Pyragros Sthenios Herakleios Epikrates Sopatros Nymphodoros Diokles Philinos Polemarchos Eubulidas Sositheos Artemon Dexon Kleomenes Leonidas Lyson Zosippos Pamphilos Archonidas Eupolemos Phylarchos Archagathos Andron Sosippos Artemidoros Philon Nympho Theomnastos'), words('Nike Pipa Agonis Megallis Nymphodora Damarete Philista Aristoboule Archippe Zopyra Artemisia Timo')),
  'greek buthrotum': city(words('Boiskos Kephalos Nikanor Andronikos Alexandros Lykiskos Lysanias Nikostratos Philippos Pyrrhos Simakos Sosandros Antipatros Phormiskos Aristion Kassandros Myrtilos Philotas'), words('Boiska Nikaia Phila Kleopatra Lamiska Philista Lysidika')),
  'greek sinope': city(words('Histiaios Hikesios Borys Posideios Hekataios Manes Phemios Mantitheos Theopeithes Zenis Apollodoros Kallisthenes Aischines Leomedon Protagoras Zeuxis Bakchios'), words('Nana Maa Kleopatra Aristo Eirene Theano')),
  'greek paestum': city(words('Assteas Python Nymphios Charilaos Nikon Philemenos Tragiskos Herakleides Philistion Dion Leon Aristomachos Theodoros Apollonios Nikomachos'), words('Philista Nossis Theano Damatria Myrto Nike Aristokleia')),
  'greek copia': city(words('Kleandridas Dorieus Tharsytas Nikon Philemenos Herakleides Leon Dion Theodoros Apollonios Alexis Nikostratos'), words('Philista Nossis Theano Damatria Myrto Nike')),
  'gallic narbo': [words('Kassitalos Nertomaros Segomaros Aletinos Vebrumaros Litumaros Elouskonios Kabiros Bituitos Contoniatus Matugenos'), words('Litugena Divogena Banona Vlatucia Adiega')],
  'gallic lugdunum': [words('Litaviccus Convictolitavis Epasnactus Atectorix Eporedorix Viridomarus Cotus Surus Catugnatus Adbucillus Roucillus Egus Togirix'), words('Banona Vlatucia Adiega Litugena Suadugena')],
  'punic turris': [words('Hampsicora Hostus Bodashtart Himilco Abdeshmun Arish Mago Baalyaton Yatonbaal'), words('Arishat Batbaal Shafat Elishat')]
});
/** Merchants and captains by the port they sail from; the rest of the Greeks and Carthaginians have their people’s names. */
const PORTS = Object.freeze({
  Rhodes: words('Theaidetos Philophron Astymedes Hagesilochos Timagoras Agesandros Athanodoros Zenon'), Alexandria: words('Ptolemaios Ammonios Serapion Dioskourides Harpokras Dionysios Demetrios Herodes'), Athens: words('Nikeratos Demophon Philokles Kallias Lysis Theopompos Euboulos Menandros'),
  Syracuse: words('Sosis Theodotos Hermokrates Epikydes Hippokrates Dinomenes Sopatros Moiriskos'), Tarentum: words('Nikon Philemenos Tragiskos Demokrates Herakleides Archytas Leonidas Zeuxis'), Delos: words('Simalos Philostratos Protarchos Midas Dioskourides Diodoros Zenon Aristoboulos'),
  Ephesus: words('Artemidoros Menodoros Apollodoros Metrodoros Pythion Artemon Hermias Dionysios'), Massalia: words('Pytheas Euthymenes Zenothemis Hegestratos Protis Charmolaos Apollonides Pythokritos')
});

/** Whose names the earlier inhabitants of each place bear. */
export const NATIVE = Object.freeze({ cosa: 'etruscan', ostia: 'oscan', fregellae: 'oscan', tarracina: 'oscan', 'alba-fucens': 'oscan', paestum: 'greek', brundisium: 'messapic', placentia: 'gallic', aquileia: 'venetic', tarraco: 'iberian', carteia: 'punic', puteoli: 'oscan', narbo: 'gallic', carthage: 'punic', corinth: 'greek', sinope: 'greek', lugdunum: 'gallic', palma: 'iberian', agyrium: 'greek', luna: 'etruscan', copia: 'greek', turris: 'punic', buthrotum: 'greek', aleria: 'etruscan', equestris: 'gallic', muranum: 'oscan' });

/** What is spoken at the towns round about. A place without an entry is Latin or Roman. */
const SPOKEN = Object.freeze({ greek: ['Massalia', 'Emporiae', 'Velia', 'Neapolis', 'Tarentum', 'Apollonia', 'Sicyon', 'Argos', 'Athens', 'Patrae', 'Amisus', 'Amastris', 'Heraclea Pontica', 'Amaseia', 'Herbita', 'Henna', 'Catina', 'Syracuse', 'Heraclea', 'Phoenice', 'Corcyra', 'Ambracia'], etruscan: ['Rusellae', 'Vulci', 'Graviscae', 'Tarquinii', 'Telamon', 'Populonium', 'Pisae'], oscan: ['Carsioli', 'Cumae', 'Aquinum', 'Fabrateria', 'Fabrateria Vetus', 'Frusino', 'Marruvium', 'Amiternum', 'Volcei', 'Nuceria', 'Capua', 'Consentia', 'Petelia', 'Nerulum', 'Grumentum'], messapic: ['Uria', 'Lupiae'], ligurian: ['Genua'], gallic: ['Clastidium', 'Mutina', 'Tolosa', 'Baeterrae', 'Ruscino', 'Vienna', 'Matisco', 'Genava', 'Bibracte', 'Eburodunum', 'Vesontio', 'Octodurus'], venetic: ['Patavium', 'Opitergium', 'Ateste', 'Tergeste', 'Altinum'], iberian: ['Ilerda', 'Hibera', 'Bocchoris', 'Corduba', 'Tarraco'], punic: ['Gades', 'Malaca', 'Tingis', 'Ebusus', 'Utica', 'Tunes', 'Hippo Diarrhytus', 'Clupea', 'Carales', 'Olbia', 'Bosa'] });
const TONGUE = new Map(Object.entries(SPOKEN).flatMap(([tongue, towns]) => towns.map(town => [town, tongue])));
/** The year from which a town is Latin: Carsioli and Mutina as colonies (Livy 10.13, 39.55), Cumae when it had leave to do its public business in Latin (Livy 40.42). */
const LATIN_SINCE = Object.freeze({ Carsioli: 298, Mutina: 183, Cumae: 180 });
export const tongueOf = (town, year) => year <= LATIN_SINCE[town] ? null : TONGUE.get(town) ?? null;

const pools = new Map();
/** The families of a place: its own thrice, then the wider lists. */
function families(place) {
  if (!pools.has(place)) { const [own, wide] = FAMILIES[place] ?? [[], PRAENESTINE]; pools.set(place, Object.freeze([...own, ...own, ...own, ...own, ...wide, ...COMMON])); }
  return pools.get(place);
}
const one = (list, draw, key) => list[draw(key, list.length)];
/** The feminine of a family name: Vibius, Vibia; Usulenus, Usulena; Tinca stays. */
export const hers = nomen => nomen.replace(/us$/, 'a');
/** How many in a hundred free men went by a third name: few before the Gracchi, most under Caesar. */
const thirds = year => year > 150 ? 10 : year > 90 ? 28 : 55;

/** A Roman or Latin family name of the place. */
export const familyName = (place, draw, key = 'family') => one(families(place), draw, key);
/** What a farm of the place is called, after the family that had it first: fundus Vibianus. */
export const farmName = (place, draw) => `Fundus ${familyName(place, draw).replace(/(?:i?us|a)$/, 'ianus')}`;
/** A name such as a slave bears. */
export const slaveName = (year, draw, sex = 'm') => sex === 'm' && year >= 190 && draw('boy', 5) < 2 ? one(BOYS, draw, 'boy-name') : one(SLAVES[sex], draw, 'slave');
/** A settler of a Roman or Latin town: free-born, or `freed` and so with a master’s names before his own. */
export function latinName(place, year, draw, { sex = 'm', freed = false, family = familyName(place, draw) } = {}) {
  if (sex === 'f') return `${hers(family)}${freed ? ` ${one(SLAVES.f, draw, 'slave')}` : draw('hers', 5) < 2 ? ` ${one(HERS, draw, 'second')}` : ''}`;
  const first = draw('italic', 12) === 0 && !freed ? one(ITALIC_FIRST, draw, 'first') : one(PRAENOMINA, draw, 'first');
  return `${first} ${family}${freed ? ` ${one(SLAVES.m, draw, 'slave')}` : draw('third', 100) < thirds(year) ? ` ${one(COGNOMINA, draw, 'cognomen')}` : ''}`;
}
/** What somebody is called at home: a man by his first name, a woman by her father’s family or by the order of her birth. */
export const homeName = (place, draw, sex) => sex === 'm' ? one(draw('italic', 12) ? PRAENOMINA : ITALIC_FIRST, draw, 'first') : draw('hers', 2) ? one(HERS, draw, 'second') : hers(familyName(place, draw));
/** The same person to strangers, with the family name of the house. */
export const inPublic = (name, family, sex) => sex === 'm' ? `${name} ${family}` : HERS.includes(name) ? `${hers(family)} ${name}` : name;
/** Somebody of another tongue, at a place where one is given. */
export function tongueName(tongue, place, draw, sex = 'm') {
  const side = (LOCAL[`${tongue} ${place}`] ?? TONGUES[tongue])[sex === 'm' ? 0 : 1];
  return Array.isArray(side[0]) ? `${one(side[0], draw, 'first')} ${one(side[1], draw, 'family')}` : one(side, draw, 'name');
}
/** The single names of a people at a place: what their farms are called after, and what a Greek family can choose from. */
export const singleNames = (tongue, place, sex = 'm') => { const side = (LOCAL[`${tongue} ${place}`] ?? TONGUES[tongue])[sex === 'm' ? 0 : 1]; return Array.isArray(side[0]) ? side[0] : side; };
/** A stranger with goods, by the port or the tongue he comes with. */
export const strangerFrom = (home, tongue, draw) => PORTS[home] ? one(PORTS[home], draw, 'name') : tongueName(tongue, '', draw);
/** The names that women bear by themselves, and the men’s that end like them: Dama, Geta. */
const WOMEN = new Set([HERS, SLAVES.f, ...Object.values(TONGUES).map(sides => sides[1]), ...Object.values(LOCAL).map(sides => sides[1])].flat(2));
const MEN = new Set([SLAVES.m, ...Object.values(PORTS), ...Object.values(TONGUES).map(sides => sides[0]), ...Object.values(LOCAL).map(sides => sides[0])].flat(2));
/** Whether a name is a woman’s: one of these, or a family name in the feminine, such as Vibia. A man’s begins with a first name of his own. */
export const isWoman = name => { const [first] = name.split(' '); return WOMEN.has(first) || first.endsWith('a') && !MEN.has(first); };
/** Whether a word is the name that somebody bears by himself, such as Lysis or Vibia. */
export const isGiven = name => MEN.has(name) || WOMEN.has(name);
/** The praenomina a family can give its sons. */
export const SONS = Object.freeze([...new Set(PRAENOMINA)]);
/** Every name in the lists, for the checks. */
export const allNames = () => [...new Set([PRAENOMINA, ITALIC_FIRST, COGNOMINA, HERS, BOYS, SLAVES.m, SLAVES.f, ...Object.keys(FAMILIES).map(families), ...Object.values(PORTS), ...Object.values(TONGUES).flat(2), ...Object.values(LOCAL).flat()].flat())];
