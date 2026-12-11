// A provenance register, not additional authoritative historical events.
// Stable IDs and schema version let the UI disclose the claim behind a report.
import { EVIDENCE_PROFILE, evidenceProfileOf } from './crop-calendars.js';
import { roll } from './kernel.js';
const freeze = value => {
  if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
};
const CHRONICLE_EVIDENCE_VERSION = 1;
export const CHRONICLE_SOURCES = freeze({
  polybius: { title: 'Polybius, Histories', date: 'Second century BCE', url: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Polybius/home.html', limitations: 'Elite Greek observer with Roman aristocratic connections, writing after some of the events; portions survive only in excerpts.' },
  livy: { title: 'Livy, Ab urbe condita', date: 'Late first century BCE / early first century CE', url: 'https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.02.0126', limitations: 'Later annalistic narrative with moral and Roman civic framing; speeches are literary constructions, and early books and summaries have uneven evidential value.' },
  plutarch: { title: 'Plutarch, Parallel Lives', date: 'Late first / early second century CE', url: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Plutarch/Lives/home.html', limitations: 'Late moral biography written long after the events; anecdotes and totals require caution.' },
  pliny: { title: 'Pliny, Natural History', date: 'First century CE', url: 'https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.02.0137', limitations: 'Later encyclopedic compilation; monetary totals and dates are retrospective.' },
  cil: { title: 'Senatus consultum de Bacchanalibus (CIL I² 581)', date: '186 BCE', url: 'https://www.attalus.org/docs/cil/i_581.html', limitations: 'Surviving official prescriptive decree, from the Roman authority’s viewpoint; does not establish the truth of Livy’s accusations against worshippers.' },
  cicero: { title: 'Cicero, Speeches and Letters (In Verrem, Pro Sestio, Ad Atticum)', date: '70–44 BCE', url: 'https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.02.0018', limitations: 'Contemporary but partisan: prosecution speeches and private letters argue a case; figures for exactions are the prosecutor’s.' },
  appian: { title: 'Appian, Civil Wars', date: 'Second century CE', url: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Appian/Civil_Wars/home.html', limitations: 'Later Greek narrative drawing on lost sources; sums and timings are approximate.' },
  caesar: { title: 'Caesar, The Civil War', date: 'c. 48–47 BCE', url: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Caesar/Civil_Wars/home.html', limitations: 'Self-justifying account by a combatant.' },
  diodorus: { title: 'Diodorus Siculus, Library of History', date: 'c. 60–30 BCE', url: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Diodorus_Siculus/home.html', limitations: 'Universal history by a native of Agyrium; local pride colours his notices of the town.' },
  strabo: { title: 'Strabo, Geography', date: 'Early first century CE', url: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Strabo/home.html', limitations: 'A geographer writing under Augustus and Tiberius from earlier authors; anecdotes about treasure and trade are colourful and not independently checked.' },
  dio: { title: 'Cassius Dio, Roman History', date: 'Early third century CE', url: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Cassius_Dio/home.html', limitations: 'A senator writing two and a half centuries later from earlier histories; motives and speeches are his own.' },
  sallust: { title: 'Sallust, The War with Jugurtha', date: 'c. 41–40 BCE', url: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Sallust/home.html', limitations: 'A monograph with a moral and political argument, written seventy years after the war; chronology is loose.' },
  velleius: { title: 'Velleius Paterculus, Roman History', date: '30 CE', url: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Velleius_Paterculus/home.html', limitations: 'A brief history by an officer of Tiberius; valuable for its list of colonies, partisan on the civil wars.' },
  rrc: { title: 'M. H. Crawford, Roman Republican Coinage (1974), chronology of the denarius', date: 'Modern numismatic reconstruction', url: 'https://numismatics.org/crro/', limitations: 'The conventional c. 211 BCE introduction relies on archaeological and numismatic interpretation, including Morgantina; exact chronology remains scholarly reconstruction. CRRO is a type catalogue; the excavation report is the primary record.' },
});
// [source, passage, geographic scope, evidential caveat]. Passage pointers are
// editorial research leads, not quotations or a claim that every passage was
// independently collated against its manuscript tradition.
const anchors = {
  sardinia: ['polybius', '1.88', 'Sardinia, Rome and Carthage', 'Polybius describes the coercive acquisition of Sardinia and calls it unjust (3.28); he does not mention Corsica.'],
  janus: ['plutarch', 'Numa 20', 'Rome, shrine of Janus', 'Livy 1.19 explains the shrine but does not establish the closure in 235 BCE. Plutarch recalls the post-First-Punic-War closure; the assigned year is conventional chronology.'],
  'flaminius-land': ['polybius', '2.21', 'Ager Gallicus, Adriatic Italy', 'Polybius is hostile to Flaminius’s popular politics; local settler choices in this game are invented.'],
  illyria: ['polybius', '2.8–12', 'Adriatic and Illyria', 'Roman justification and the portrayal of Teuta reflect a hostile narrative.'],
  'illyria-peace': ['polybius', '2.12', 'Illyria and Rome', 'Peace terms do not establish a quantified improvement in every Adriatic trade route.'],
  praetors: ['livy', 'Periocha 20', 'Rome, Sicily and Sardinia', 'A compressed summary attesting institutional expansion; provincial administration and local tax rates are inferred.'],
  gauls: ['polybius', '2.23–24', 'Italy', 'Manpower figures and coalition totals are debated; no game population derives directly from them.'],
  telamon: ['polybius', '2.27–31', 'Telamon, Etruria', 'Victory is attested; faction support changes are invented.'],
  'via-flaminia': ['livy', 'Periocha 20', 'Rome and road to the Adriatic', 'An attested public work does not prove that all local roads gained the same capacity.'],
  saguntum: ['livy', '21.6–15', 'Saguntum, Iberia; Rome and Carthage', 'Embassies and speeches are narrated retrospectively from a Roman perspective.'],
  'lex-claudia': ['livy', '21.63', 'Roman senators and their sons', 'The restriction concerns ships above a stated capacity; elite commerce by other means went on.'],
  'punic-war': ['livy', '21.18', 'Rome and Carthage', 'The declaration scene is literary narrative; a municipal tax demand at this moment is a game device.'],
  trebia: ['polybius', '3.71–74', 'Trebia, northern Italy', 'The winter battle is attested; the exact game day and local grain demand are not.'],
  fabius: ['livy', '22.8–12', 'Rome and central Italy', 'The response to Trasimene is compressed; quantified route closures are invented.'],
  cannae: ['livy', '22.47–57', 'Cannae, Apulia; Rome', 'Ancient casualty totals vary; the effects on this town are the game’s.'],
  volones: ['livy', '22.57', 'Rome', 'Livy reports the purchase and arming of eight thousand enslaved volunteers; this does not make enslavement voluntary.'],
  'lex-oppia': ['livy', '34.1–8', 'Roman citizens', 'The law is discussed in the later debate about repeal; the game omits exceptions and legal complexity.'],
  'double-tributum': ['livy', '23.31', 'Rome', 'A wartime dilectus is attested; game payment levels and household incidence are invented.'],
  'fleet-gifts': ['livy', '24.11', 'Roman households and fleet', 'Census-based obligations are compressed into a local grain petition.'],
  syracuse: ['livy', '25.23–31', 'Syracuse, Sicily; Rome', 'Conquest and removal of art are told by the conquerors’ tradition; the positive support modifier is a game assumption.'],
  'hannibal-rome': ['livy', '26.7–11', 'Rome and Capua, Italy', 'March and Roman alarm are attested; closure of particular local roads is a counterfactual model consequence.'],
  denarius: ['rrc', 'Introduction of the denarius, conventionally c. 211 BCE; Morgantina finds', 'Rome and Morgantina, Sicily', 'A numismatic reconstruction; the placement within the year is the game’s.'],
  'dear-grain': ['polybius', '9.11a', 'Rome and Ptolemaic Egypt', 'An excerpt on a Roman grain embassy; Italian prices and this town’s shortage are inferred from it.'],
  'twelve-colonies': ['livy', '27.9–10', 'Latin colonies in Italy', 'Colonial refusal is narrated from Rome; faction reactions in the game are invented.'],
  metaurus: ['livy', '27.46–51', 'Metaurus, Italy', 'Battle and Hasdrubal’s death are attested; local morale numbers are not.'],
  'magna-mater': ['livy', '29.10–14', 'Pessinus, Ostia and Rome', 'A Roman religious narrative explains the transfer; the town-wide support change is the game’s.'],
  zama: ['polybius', '15.9–16', 'North Africa', 'Victory is attested; local Italian faction effects are invented.'],
  'peace-201': ['polybius', '15.18', 'Rome and Carthage', 'Treaty terms are distinct from the game’s invented offer of forty settlers.'],
  'macedon-2': ['livy', '31.6–8', 'Rome and Macedonia', 'The voting narrative is retrospective; the exact game dilectus is invented.'],
  cynoscephalae: ['polybius', '18.20–27; 18.46', 'Thessaly and Greece', 'The battle in 197 and proclamation of Greek freedom in 196 are distinct events compressed into one report.'],
  'maritime-colonies': ['livy', '34.45', 'Coasts of Italy', 'Colonial foundations do not establish that settlers applied to this simulated town.'],
  antiochus: ['livy', '36.15–19', 'Greece and Rome', 'The war’s opening and Thermopylae are compressed into one assigned day.'],
  magnesia: ['livy', '37.37–45; 38.38', 'Asia Minor', 'The battle (190/189 in differing modern chronologies) and settlement at Apamea in 188 are compressed.'],
  bacchanalia: ['cil', 'CIL I² 581; compare Livy 39.8–19', 'Italy; surviving copy from Tiriolo', 'The decree regulates assemblies and authorisation; Livy’s sensational allegations are reported as his.'],
  'cato-censor': ['livy', '39.42–44', 'Rome', 'The censorship is attested; dating the farming handbook and applying the measures locally require separate evidence.'],
  'macedon-3': ['livy', '42.30–36', 'Rome and Macedonia', 'Roman narrative of war preparations, told from Rome’s side.'],
  pydna: ['plutarch', 'Aemilius 16–22', 'Pydna, Macedonia', 'Later biography; the game day is set near the reconstructed battle date.'],
  'cosa-ships': ['livy', '22.11.6', 'Portus Cosanus, Tyrrhenian coast', 'The capture is attested; the route closure and support changes are invented consequences.'],
  'ostia-exempt': ['livy', '27.38.3–5', 'Maritime colonies; Ostia and Antium', 'The exemption terms are reported briefly; local reactions are invented.'],
  'loyal-eighteen': ['livy', '27.10.7–10', 'Eighteen Latin colonies including Cosa and Fregellae', 'Livy’s list is attested; local faction changes are invented.'],
  'fregellae-sextilius': ['livy', '27.10.3–6', 'Fregellae and Rome', 'The speech is a literary reconstruction of a reported answer.'],
  'twelve-punished': ['livy', '29.15', 'The twelve defaulting Latin colonies', 'The penalties fall on other colonies; the effect on this town is an invented consequence.'],
  'ostia-navy': ['livy', '36.3.4–6', 'Ostia and seven maritime colonies', 'The refusal is attested; the grain petition stands in for naval service and is a game device.'],
  'cosa-refused': ['livy', '32.2.7', 'Cosa and Rome', 'A one-line notice; the game date within the year is invented.'],
  'cosa-reinforced': ['livy', '33.24.8–9', 'Cosa', 'A thousand colonists are attested; the forty settlers offered in game are a scaled abstraction.'],
  'etruria-slaves': ['livy', '33.36.1–3', 'Etruria', 'The suppression is told from the Roman side; route closure is invented.'],
  'fregellae-migrants': ['livy', '41.8.6–8', 'Fregellae; Samnium and the Paeligni', 'The complaint is attested; the forty settlers offered in game are a scaled abstraction.'],
  'latins-home': ['livy', '41.9.9–12', 'Latin communities and Rome', 'The law’s enforcement at Fregellae is inferred; support changes are invented.'],
  'aequi-rise': ['livy', '10.1.7–9', 'Alba Fucens and the Aequi', 'Livy compresses the campaign; the road closure and support changes are invented consequences.'],
  carsioli: ['livy', '10.3.2; 10.13.1', 'Carsioli, on the road from Alba to Rome', 'Livy gives two dates for the foundation (302 and 298); the game uses the later. The road improvement is invented.'],
  sentinum: ['livy', '10.27–29', 'Sentinum, Umbria', 'Livy’s battle narrative is dramatised and his figures doubtful; the local effect is invented.'],
  'samnite-peace': ['livy', 'Periochae 11', 'Samnium and the Sabine country', 'Known only from the epitome of a lost book; the game date within the year is invented.'],
  'alba-refuses': ['livy', '27.9.7', 'The twelve defaulting Latin colonies, Alba among them', 'The refusal is attested; local reactions are invented.'],
  'alba-punished': ['livy', '29.15', 'The twelve defaulting Latin colonies, Alba among them', 'The penalties are attested; local reactions are invented.'],
  'alba-besieged': ['livy', 'Periochae 72', 'Alba Fucens and Aesernia', 'The epitome records the siege and nothing of its course or end; closed roads and local reactions are invented.'],
  tolenus: ['appian', 'Civil Wars 1.43; Ovid, Fasti 6 (11 June)', 'The Tolenus, by Carsioli', 'Appian calls the river the Liris; Ovid, who gives the day, names the Tolenus. Livy’s epitome (73) has only that the consul fell. Local effects are invented.'],
  'tarentum-falls': ['livy', 'Periochae 15', 'Tarentum and southern Italy', 'Known from the epitome; sea-route improvement is an invented consequence.'],
  messana: ['polybius', '1.10–11', 'Messana and Rome', 'Polybius explains Roman motives from a Roman-friendly viewpoint; the requisition is a game device.'],
  'fleet-loan': ['polybius', '1.59.6–8', 'Rome and the coasts of Italy', 'The private financing of the fleet is attested; this town’s share is a game device.'],
  aegates: ['polybius', '1.60–63', 'Aegates Islands and Sicily', 'The battle and treaty are compressed into one report.'],
  'paestum-paterae': ['livy', '22.36.9', 'Paestum and Rome', 'The gift is attested; the support changes are invented.'],
  'tarentum-betrayed': ['livy', '25.8–11', 'Tarentum', 'The betrayal is attested; effects on Brundisium are invented.'],
  'paestum-ships': ['livy', '26.39.5', 'Paestum, Velia and Rhegium', 'The ships are attested; the grain petition stands in for naval service and is a game device.'],
  'boii-rise': ['polybius', '3.40; compare Livy 21.25', 'Placentia, Cremona and Mutina', 'The attack on the commissioners is attested; the route closure is invented.'],
  'hasdrubal-siege': ['livy', '27.39.11–14', 'Placentia', 'The siege is attested briefly; its local consequences are invented.'],
  'placentia-sacked': ['livy', '31.10.2–3', 'Placentia', 'The sack is attested; Livy’s survivor count is approximate. Route closure and support changes are invented.'],
  'placentia-colonists': ['livy', '37.46.9–47.2', 'Placentia and Cremona', 'New colonists are attested; the forty settlers offered in game are a scaled abstraction.'],
  'brundisium-crossing': ['livy', '31.14.1–3', 'Brundisium and Macedonia', 'The crossing is attested; the requisition is a game device.'],
  'istrian-war': ['livy', '41.1–4', 'Lacus Timavi near Aquileia', 'Livy’s account of the panic is moralising; the route closure is invented.'],
  'istria-subdued': ['livy', '41.11', 'Istria, Nesactium', 'The fall of Nesactium is attested; local support changes are invented.'],
  'aquileia-envoys': ['livy', '43.1.5–6', 'Aquileia and Rome', 'The complaint is attested; the support change is invented.'],
  'aquileia-families': ['livy', '43.17.1', 'Aquileia', 'Fifteen hundred families are attested; the forty settlers offered in game are a scaled abstraction.'],
  'ebro-victory': ['polybius', '3.95–96; compare Livy 22.19–20', 'Mouth of the Ebro, Hispania', 'The victory is attested; the sea-route improvement is invented.'],
  'publius-arrives': ['livy', '22.22.1–2', 'Hispania', 'The reinforcement is attested; the requisition is a game device.'],
  'scipios-fall': ['livy', '25.32–36', 'Upper Baetis, Hispania', 'The defeats are attested; effects on the base are invented.'],
  'africanus-lands': ['livy', '26.19.10–20.6', 'Emporiae and Tarraco', 'The landing and wintering are attested; the support changes are invented.'],
  'new-carthage': ['livy', '26.42–46', 'Carthago Nova', 'Livy’s account of the assault is embellished; the support changes are invented.'],
  'puteoli-founded': ['livy', '34.45.1', 'Puteoli and four other citizen colonies', 'The foundation is attested; the game date within the year is invented.'],
  verres: ['cicero', 'In Verrem 2.1–2.5', 'Sicily', 'The prosecution’s portrait is partisan; the grain petition is a game device.'],
  spartacus: ['cicero', 'In Verrem 2.5.5–7', 'Italy and Sicily', 'Cicero disputes Verres’ claim to have protected Sicily; local effects are invented.'],
  apronius: ['cicero', 'In Verrem 2.3.67–74', 'Agyrium', 'Cicero’s account of Agyrium is a prosecutor’s case; quantities are his.'],
  crassus: ['plutarch', 'Crassus 8–11', 'Southern Italy', 'Later biography; support changes are invented.'],
  'verres-trial': ['cicero', 'In Verrem 1; 2.3.67–74', 'Rome; Sicilian towns', 'Agyrium’s envoys appear in the speeches; local morale effects are invented.'],
  pirates: ['plutarch', 'Pompey 24–28', 'Mediterranean', 'Speed of the campaign is emphasised by later sources; capacity changes are invented.'],
  diodorus: ['diodorus', '1.4.1; 4.24.1; 16.83.3', 'Agyrium', 'The historian names Agyrium as his home and describes its monuments; the dating of his work is approximate.'],
  'clodius-grain': ['cicero', 'Pro Sestio 55', 'Rome', 'A hostile description of Clodius’ law; the Sicilian petition is a game device.'],
  'civil-war': ['caesar', 'Civil War 1.30–31', 'Sicily', 'Caesar’s own account; route closures are invented.'],
  munda: ['appian', 'Civil Wars 2.103–105', 'Munda, Spain', 'Support changes in Sicily are invented.'],
  'latin-rights': ['cicero', 'Ad Atticum 14.12.1', 'Sicily', 'A letter reports Caesar’s grant and Antony’s claim; the extent of the grant is debated.'],
  sextus: ['appian', 'Civil Wars 4.84–85; 5.143', 'Sicily and Rome', 'Grain shortages in Rome are attested; local closures are invented.'],
  naulochus: ['appian', 'Civil Wars 5.118–122', 'Naulochus, Sicily', 'The battle is attested; local morale effects are invented.'],
  'sicily-fined': ['appian', 'Civil Wars 5.129', 'Sicily', 'The indemnity is attested as one total for the whole island.'],
  'lex-ogulnia': ['livy', '10.6–9', 'Rome', 'Livy’s account of the debate is a literary set piece; no local effect is claimed.'],
  'samnite-war-3': ['livy', '10.11–12', 'Samnium, Lucania and Latium', 'Annalistic narrative; the requisition is a game device.'],
  'lex-hortensia': ['livy', 'Periochae 11', 'Rome', 'A summary of a lost book of Livy: the event is secure, the detail thin; local effects are invented.'],
  pyrrhus: ['plutarch', 'Pyrrhus 13–17', 'Tarentum and southern Italy', 'A later biography drawing on Hellenistic historians; closures and support changes are invented.'],
  beneventum: ['plutarch', 'Pyrrhus 25–26', 'Beneventum', 'Roman tradition makes the battle a victory; it may have been indecisive.'],
  'silver-269': ['pliny', 'Natural History 33.44', 'Rome', 'Pliny’s date is debated against the coins themselves; no local effect is claimed.'],
  regulus: ['polybius', '1.33–37', 'Africa and Sicily', 'Polybius draws on Philinus and Fabius Pictor; losses at sea are his figures.'],
  drepana: ['polybius', '1.49–51', 'Drepana, Sicily', 'The story of the sacred chickens comes from later writers; Polybius omits it.'],
  delos: ['polybius', '30.20; 30.31', 'Delos, Athens and Rhodes', 'Polybius reports the grant and Rhodes’ loss of harbour revenue; the Italian community is known from inscriptions.'],
  'carthage-war': ['livy', 'Periochae 49', 'Rome and Carthage', 'A summary of a lost book of Livy: the event is secure, the detail thin; local effects are invented.'],
  'carthage-corinth': ['polybius', '38.19–22; 39.2', 'Carthage and Corinth', 'Polybius was present at Carthage; the surviving text is fragmentary. Support changes are invented.'],
  'gracchus-land': ['plutarch', 'Tiberius Gracchus 8–19', 'Rome and the public land of Italy', 'A later biography sympathetic to the Gracchi; local support changes are invented.'],
  numantia: ['livy', 'Periochae 59', 'Numantia, Spain', 'A summary of a lost book of Livy: the event is secure, the detail thin; local effects are invented.'],
  'fregellae-razed': ['livy', 'Periochae 60', 'Fregellae', 'The epitome gives the revolt and the destruction but no motive; the link to the failed citizenship proposal of 125 is a modern inference.'],
  'gaius-gracchus': ['plutarch', 'Gaius Gracchus 5–6, 10–11; Livy, Periochae 60', 'Rome', 'A later biography; the law’s price and scope are debated.'],
  jugurtha: ['livy', 'Periochae 64', 'Numidia and Rome', 'A summary of a lost book of Livy: the event is secure, the detail thin; local effects are invented.'],
  'jugurtha-taken': ['plutarch', 'Marius 10', 'Numidia', 'Plutarch follows Sulla’s own memoirs for his part in the capture.'],
  arausio: ['livy', 'Periochae 67', 'Arausio, Gaul', 'The figure of eighty thousand is Valerius Antias’, quoted by the epitome, and unverifiable; closures are invented.'],
  vercellae: ['plutarch', 'Marius 25–27', 'Vercellae, northern Italy', 'Plutarch draws on the rival memoirs of Sulla and Catulus.'],
  'social-war': ['appian', 'Civil Wars 1.38–39', 'Central and southern Italy', 'Appian writes two centuries later; local closures and requisitions are invented.'],
  'lex-julia': ['appian', 'Civil Wars 1.49', 'Italy', 'The terms and timing of the citizenship laws are debated.'],
  'sulla-march': ['appian', 'Civil Wars 1.57–60', 'Rome', 'Later narrative; local support changes are invented.'],
  'colline-gate': ['appian', 'Civil Wars 1.93–95', 'Rome', 'Numbers of the proscribed differ between sources.'],
  'sulla-veterans': ['appian', 'Civil Wars 1.96; 1.100', 'Italy', 'Which towns lost land is known only in part; local effects are invented.'],
  'spartacus-rising': ['plutarch', 'Crassus 8–9', 'Capua and Campania', 'Later biography; route closures are invented.'],
  'spartacus-crushed': ['appian', 'Civil Wars 1.120', 'Lucania and the Appian Way', 'The figure of six thousand is Appian’s.'],
  gabinian: ['plutarch', 'Pompey 25–28', 'Mediterranean', 'The speed of the campaign is emphasised by admiring sources; capacity changes are invented.'],
  catiline: ['cicero', 'In Catilinam 1–4', 'Rome and Etruria', 'The consul’s own speeches, revised for publication.'],
  'caesar-gaul': ['plutarch', 'Caesar 18–19', 'Gaul', 'Plutarch follows Caesar’s own commentaries.'],
  rubicon: ['caesar', 'Civil War 1.8–14', 'Ariminum and Rome', 'Caesar’s own account, which does not name the river; closures and requisitions are invented.'],
  pharsalus: ['caesar', 'Civil War 3.88–104', 'Thessaly and Egypt', 'Caesar’s own account of his victory.'],
  'munda-peace': ['appian', 'Civil Wars 2.103–105', 'Munda, Spain', 'Later narrative; no local effect is claimed.'],
  ides: ['plutarch', 'Caesar 66', 'Rome', 'Later biography; local support changes are invented.'],
  mutina: ['appian', 'Civil Wars 3.49–71', 'Mutina and Rome', 'Later narrative compressing a year of war and bargaining; the requisition is a game device.'],
  philippi: ['appian', 'Civil Wars 4.105–131', 'Philippi, Macedonia', 'Later narrative; no local effect is claimed.'],
  confiscations: ['appian', 'Civil Wars 4.3; 5.12–13; 5.32–49', 'Italy; Perusia', 'Appian names seven of the eighteen towns; local support changes are invented.'],
  'brundisium-pact': ['appian', 'Civil Wars 5.64–65', 'Brundisium', 'Later narrative; support changes are invented.'],
  'sextus-defeated': ['appian', 'Civil Wars 5.118–122', 'Naulochus, Sicily', 'The battle is attested; capacity changes are invented.'],
  actium: ['plutarch', 'Antony 65–68', 'Actium, Greece', 'A biography shaped by the victor’s version of the war.'],
  egypt: ['plutarch', 'Antony 74–86', 'Alexandria', 'A biography shaped by the victor’s version; support changes are invented.'],
  'carteia-founded': ['livy', '43.3', 'Carteia, Further Spain', 'Livy gives the petition and the senate’s answer; local support changes are invented.'],
  'spain-envoys': ['livy', '43.2', 'Rome; the Spanish provinces', 'The trials ended in acquittal or voluntary exile; local effects are invented.'],
  viriathus: ['livy', 'Periochae 52; Appian, Iberica 61–63', 'Further Spain', 'The epitome of Livy gives the career, Appian the escape from Galba and the ambush; local effects are invented.'],
  'viriathus-killed': ['livy', 'Periochae 54; Appian, Iberica 74', 'Further Spain', 'The epitome of Livy names Caepio as instigator; the tent and the three friends are Appian’s; local effects are invented.'],
  'narbo-founded': ['cicero', 'Brutus 160', 'Narbo, Gaul', 'Cicero recalls the speech decades later; the foundation date of 118 BCE rests on Velleius and a coin issue.'],
  'via-domitia': ['polybius', '3.39.8', 'Southern Gaul', 'The sentence is generally held to be a later addition to Polybius’ text; a milestone of Domitius survives.'],
  'tolosa-gold': ['strabo', '4.1.13', 'Tolosa, Gaul', 'Strabo reports Posidonius’ doubts about the size of the treasure.'],
  'junonia-founded': ['appian', 'Civil Wars 1.24; Plutarch, Gaius Gracchus 10', 'Carthage, Africa', 'Appian gives the figure of six thousand; the number the Rubrian law itself fixed is not preserved.'],
  'junonia-omens': ['plutarch', 'Gaius Gracchus 11', 'Carthage, Africa', 'The omens are told by a tradition hostile to Gracchus and were used against the colony at Rome; Appian has the wolves only.'],
  'gracchus-killed': ['plutarch', 'Gaius Gracchus 13–17', 'Rome', 'Plutarch’s figure of three thousand dead includes those executed afterwards; the local effect is invented.'],
  'rubria-repealed': ['appian', 'Punica 136; Civil Wars 1.24', 'Carthage, Africa', 'That the settlers kept their land rests on the agrarian law of 111 BCE (CIL I² 585); the legal standing of the settlement afterwards is debated.'],
  cirta: ['sallust', 'Jugurtha 26', 'Cirta, Numidia', 'Sallust writes seventy years later with a moral purpose; the closing of the colony’s routes is invented.'],
  'african-lots': ['appian', 'Civil Wars 1.27', 'Italy and Africa', 'Appian’s three laws are undated and compressed; the African clauses are known from the fragmentary agrarian law of 111 BCE (CIL I² 585).'],
  'palma-founded': ['strabo', '3.5.1', 'Balearic islands', 'Strabo gives the founder, the hides and the three thousand settlers; the legal status of the two towns at their founding is debated.'],
  'balearic-triumph': ['livy', 'Periocha 60; Fasti Triumphales', 'Rome', 'The triumph is recorded for 121 BCE; the local effect is invented.'],
  'balearic-slingers': ['sallust', 'Jugurtha 105', 'Numidia', 'Sallust names Balearic slingers in Sulla’s escort; that they were levied through Palma is invented.'],
  'sinope-colony': ['strabo', '12.3.11', 'Sinope, Pontus', 'The date rests on the colonial era of the city’s coins, usually reckoned from 45 BCE; Strabo attests the sharing of city and land.'],
  labienus: ['dio', '48.24–26', 'Syria and Asia Minor', 'The invasion did not reach Pontus; the closing of routes stands for the fear along the coasts.'],
  'darius-pontus': ['appian', 'Civil Wars 5.75', 'Pontus', 'Appian lists Antony’s kings in a sentence; the extent of Darius’ kingdom and its bearing on Sinope are not stated.'],
  'lugdunum-founded': ['dio', '46.50', 'Lugdunum, Gaul', 'Dio makes the foundation a device to keep Lepidus and Plancus from joining Antony; Plancus’ epitaph (CIL X 6087) claims it for him alone.'],
  'plancus-triumph': ['velleius', '2.67; Fasti Triumphales', 'Rome', 'The soldiers’ verse puns on germanus, brother; the local effect is invented.'],
  'calenus-dies': ['dio', '48.20', 'Gaul', 'Appian (Civil Wars 5.51) gives the eleven legions; the local effect is invented.'],
  'agrippa-rhine': ['dio', '48.49', 'Gaul and the Rhine', 'Dio dates the crossing to 38 BCE; the road system Strabo credits to Agrippa (4.6.11) may belong to this or his later governorship.'],
  'corinth-refounded': ['plutarch', 'Caesar 57', 'Corinth', 'The colony’s first settlers and exact date in 44 BCE are debated; support changes are invented.'],
  'corinth-graves': ['strabo', '8.6.23', 'Corinth', 'Strabo’s anecdote; the trade’s scale is unknown.'],
  'no-tributum': ['plutarch', 'Aemilius 38; compare Pliny NH 33.56', 'Roman citizen tributum', 'The citizen tributum was suspended; provincial taxes went on.'],
};
freeze(anchors);

/** Data-only claim usable from existing chronicle entries without changing them. */
export function chronicleClaim(entry) {
  const anchor = Object.hasOwn(anchors, entry?.id) ? anchors[entry.id] : null;
  if (!anchor) throw new Error('Unknown chronicle claim');
  const [source, passage, geography, limitations] = anchor;
  return freeze({
    id: `chronicle:${entry.id}:v1`, version: CHRONICLE_EVIDENCE_VERSION, eventId: entry.id,
    statement: entry.text,
    classification: entry.id === 'denarius' ? 'scholarly-reconstruction' : 'attested-event-with-modelled-placement',
    chronology: { yearBCE: entry.yearBCE, precision: 'year-level-conventional', gameOffset: entry.at, offsetClassification: 'invented-within-year-placement' },
    geography, citations: [{ source, passage, mode: 'paraphrase-reference', supports: 'Historical anchor; the numbers and the game day are the game’s' }],
    limitations,
    abstraction: { effects: structuredClone(entry.effects ?? {}), petition: entry.petition ?? null, war: entry.war ?? null, classification: 'invented-local-gameplay-consequences', caveat: 'Local support, capacity, closure lengths, taxes and settlers are balancing choices.' },
  });
}

/** Stable report reference. The UI resolves eventId to a full claim on demand. */
export function chronicleReportProvenance(w, entry, scheduledDay, jitter) {
  if (evidenceProfileOf(w) !== EVIDENCE_PROFILE) return null;
  const claim = chronicleClaim(entry);
  return freeze({
    profile: EVIDENCE_PROFILE, version: CHRONICLE_EVIDENCE_VERSION, claimId: claim.id, eventId: entry.id,
    scheduledDay, jitter, reportedDay: w.day,
    timing: w.historyMode === 'grounded' ? 'invented-placement-plus-seeded-jitter-monthly-dispatch' : 'invented-placement-monthly-dispatch',
  });
}

export function validateChronicleProvenance(w, value, entries, requireState) {
  const keys = ['profile', 'version', 'claimId', 'eventId', 'scheduledDay', 'jitter', 'reportedDay', 'timing'];
  requireState(value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === keys.length && keys.every(k => Object.hasOwn(value, k)), 'chronicle provenance record');
  requireState(evidenceProfileOf(w) === EVIDENCE_PROFILE && value.profile === EVIDENCE_PROFILE && value.version === CHRONICLE_EVIDENCE_VERSION, 'chronicle provenance version');
  const entry = entries.find(e => e.id === value.eventId);
  requireState(Boolean(entry), 'chronicle provenance event');
  const scheduledDay = (w.startYearBCE - entry.yearBCE) * 360 + entry.at;
  requireState(value.claimId === chronicleClaim(entry).id && value.scheduledDay === scheduledDay, 'chronicle provenance claim');
  // Town entries (with `places`) draw their jitter from the local chronicle's own sequence.
  const expectedJitter = w.historyMode !== 'grounded' ? 0 : entry.places ? roll(w, 'living-local-news', entries.filter(e => e.places?.includes(w.options.scenario)).indexOf(entry), 41) - 20 : roll(w, 'living-news', entries.indexOf(entry), 41) - 20;
  requireState(value.jitter === expectedJitter, 'chronicle provenance jitter');
  requireState(Number.isSafeInteger(value.reportedDay) && value.reportedDay >= 0 && value.reportedDay <= w.day && value.reportedDay % 30 === 0 && value.reportedDay >= scheduledDay + value.jitter, 'chronicle provenance report day');
  const expected = chronicleReportProvenance(w, entry, scheduledDay, value.jitter);
  requireState(w.historyMode !== 'counterfactual' && value.timing === expected.timing, 'chronicle provenance timing');
}
