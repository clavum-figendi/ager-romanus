import {economy} from './economy-engine.js';
import { sicilian } from './founding.js';
import {districtSize, harvestNeeded} from './district.js';
// "Living" rules profile (simulation 3 + rules:'living').
//
// Opt-in per campaign through createWorld(seed, {rules:'living'}). Worlds created
// without it (Classic saves, replays and the calibration baseline) never touch
// this module, so their state hashes are unchanged.
//
// Adds, deterministically and with integer arithmetic only:
//  * demography: births, deaths (seasonal, hunger- and health-sensitive), an
//    aggregate age structure (children / adults / elders) that sets the labour pool;
//  * migration: settlers arrive when housing, food and health allow;
//  * a dated strategic chronicle 240–167 BCE (wars, laws, colonies, religion) that
//    changes boundary conditions — war state, route security, morale, petitions;
//  * wartime petitions: grain requisitions, the tributum, colonial reinforcements;
//  * honours (dignitas) earned from the state of the town, and yearly census records.
//
// Rates are prototype balancing values informed by model life tables for Roman
// Italy (life expectancy at birth c. 20–30; crude birth and death rates around
// 35–45 per thousand) and the late-summer mortality peak seen in epitaphs. They are
// engineering assumptions, not measurements.
import { roll, clamp } from './kernel.js';
import { daysPlayed, openingDay } from './towns.js';
import { legalPopulations } from './legal-population.js';
import { getBuildings } from './content.js';
import { worksCount, closureDays } from './maritime.js';
import { provincialDuty } from './provincial-scenario.js';
import { calendarHarvestDay, evidenceProfileOf } from './crop-calendars.js';
import { chronicleReportProvenance } from './chronicle-evidence.js';

export const LIVING_RULES = 'living';
// Released Living v1 compatibility rule: deliberately frozen, including its
// non-cereal inaccuracies. New campaigns may opt into mediterranean-v1 instead.
const CALENDAR_SHIFT = 120;
const isLiving = w => w?.options?.rules === LIVING_RULES;
export function harvestDayOf(w, crop, cropId) {
  const day = calendarHarvestDay(w, crop, cropId);
  return day ?? (isLiving(w) ? ((crop.harvestDay - 1 - CALENDAR_SHIFT + 360) % 360) + 1 : crop.harvestDay);
}
const YEAR = 360;
const B = 120000; // accumulator unit: per-person annual basis points × 12 months

// Monthly mortality multipliers in basis points, March … February.
const DEATH_SEASON = [9500, 9000, 9500, 10500, 12000, 13500, 14000, 12500, 10500, 9500, 9500, 9500];

/**
 * Dated chronicle. `war` sets or clears the war state; `effects` change ordinary
 * state; `petition` offers a council decision. Year offsets are counted in the
 * game's 30-day-month calendar from 1 March.
 */
export const CHRONICLE = Object.freeze([
  { id: 'sardinia', yearBCE: 238, at: 60, kind: 'politics', title: 'Sardinia taken from Carthage', text: 'Invited by mutinous mercenaries, Rome takes Sardinia; Carthage, worn out by its own war, gives up the island and pays twelve hundred talents more (Polybius 1.88).' },
  { id: 'janus', yearBCE: 235, at: 120, kind: 'religion', title: 'The gates of Janus are closed', text: 'For a rare moment Rome is at peace with all; the shrine of Janus is shut (Livy 1.19).', effects: { support: [3, 1, 4] } },
  { id: 'flaminius-land', yearBCE: 232, at: 150, kind: 'politics', title: 'The ager Gallicus is divided', text: 'On the motion of C. Flaminius the Gallic land in Picenum is divided among Roman citizens (Polybius 2.21).', petition: 'colonists' },
  { id: 'illyria', yearBCE: 229, at: 30, kind: 'war', war: 'First Illyrian War', title: 'War with the Illyrians', text: 'Raids on Adriatic shipping bring a Roman fleet and army across the sea (Polybius 2.8–12).' },
  { id: 'illyria-peace', yearBCE: 228, at: 60, kind: 'peace', war: null, title: 'Peace in Illyria', text: 'Queen Teuta accepts terms; the Adriatic is quieter.' },
  { id: 'praetors', yearBCE: 227, at: 0, kind: 'politics', title: 'Praetors for Sicily and Sardinia', text: 'Two new praetors are elected to govern the overseas provinces.' },
  { id: 'gauls', yearBCE: 225, at: 60, kind: 'war', war: 'Gallic invasion', title: 'Gauls cross the Apennines', text: 'A great Gallic army moves south; Rome and its allies count their men of military age (Polybius 2.23–24).', effects: { closeRoutes: 60 }, petition: 'requisition' },
  { id: 'telamon', yearBCE: 225, at: 180, kind: 'peace', war: null, title: 'Victory at Telamon', text: 'The Gallic army is destroyed on the Etruscan coast (Polybius 2.27–31).', effects: { support: [4, 4, 2] } },
  { id: 'via-flaminia', yearBCE: 220, at: 90, kind: 'politics', title: 'The censor builds a road north', text: 'C. Flaminius lays out the Via Flaminia and the Circus Flaminius in Rome.', effects: { roads: true } },
  { id: 'saguntum', yearBCE: 219, at: 60, kind: 'politics', title: 'Saguntum besieged', text: 'Hannibal attacks Rome’s friend in Spain; envoys go to Carthage (Livy 21.6–15).' },
  { id: 'lex-claudia', yearBCE: 218, at: 30, kind: 'politics', title: 'The lex Claudia', text: 'Senators may no longer own large sea-going ships; trade passes to other hands (Livy 21.63).' },
  { id: 'punic-war', yearBCE: 218, at: 75, kind: 'war', war: 'Second Punic War', title: 'War is declared on Carthage', text: 'Fabius offers peace or war in the Carthaginian senate; war is accepted (Livy 21.18).', petition: 'tributum' },
  { id: 'trebia', yearBCE: 218, at: 280, kind: 'war', title: 'Defeat at the Trebia', text: 'A consular army is routed in the winter cold of the Po valley (Polybius 3.71–74).', effects: { support: [-3, -2, -2] }, petition: 'requisition' },
  { id: 'fabius', yearBCE: 217, at: 120, kind: 'war', title: 'A dictator, Q. Fabius Maximus', text: 'After Trasimene, with the surviving consul out of reach, the people themselves name a dictator, who avoids battle and wears the enemy down (Livy 22.8).', effects: { closeRoutes: 45 } },
  { id: 'cannae', yearBCE: 216, at: 150, kind: 'war', title: 'Catastrophe at Cannae', text: 'Tens of thousands fall in a single day; mourning fills Rome and its allies (Livy 22.47–56).', effects: { support: [-6, -4, -5], closeRoutes: 60 }, petition: 'requisition' },
  { id: 'volones', yearBCE: 216, at: 210, kind: 'war', title: 'Slaves enlisted as volunteers', text: 'With citizen manpower exhausted, the state buys and arms eight thousand slaves (Livy 22.57).', petition: 'tributum' },
  { id: 'lex-oppia', yearBCE: 215, at: 60, kind: 'politics', title: 'The lex Oppia', text: 'No woman may own more than half an ounce of gold, wear a dress of many colours or ride in a carriage in town. The law will stand for twenty years (Livy 34.1).' },
  { id: 'double-tributum', yearBCE: 215, at: 180, kind: 'war', title: 'A double tributum', text: 'The senate doubles the war tax on citizens to pay the legions (Livy 23.31).', petition: 'tributum' },
  { id: 'fleet-gifts', yearBCE: 214, at: 90, kind: 'war', title: 'Citizens fund oarsmen', text: 'Private households supply and pay rowers for the fleet according to their census (Livy 24.11).', petition: 'requisition' },
  { id: 'syracuse', yearBCE: 212, at: 200, kind: 'war', title: 'Syracuse falls to Marcellus', text: 'After a long siege Syracuse is taken; its works of art travel to Rome (Livy 25.31).', effects: { support: [2, 2, 1] } },
  { id: 'hannibal-rome', yearBCE: 211, at: 120, kind: 'war', title: 'Hannibal at the gates', text: 'Hannibal marches on Rome to draw the besiegers off Capua; roads in Latium fill with soldiers and refugees (Livy 26.10).', effects: { closeRoutes: 40 } },
  { id: 'denarius', yearBCE: 211, at: 240, kind: 'politics', title: 'A new silver coin', text: 'The denarius is introduced in the reformed coinage of the war years (dated by archaeology at Morgantina).' },
  { id: 'dear-grain', yearBCE: 210, at: 60, kind: 'war', title: 'Grain is dear in Italy', text: 'War has emptied fields; Rome sends to Egypt for grain (Polybius 9.11a).', petition: 'requisition' },
  { id: 'twelve-colonies', yearBCE: 209, at: 90, kind: 'politics', title: 'Twelve Latin colonies refuse', text: 'Twelve of thirty Latin colonies declare they have neither men nor money left for the dilectus (Livy 27.9).', effects: { support: [2, -3, 0] } },
  { id: 'metaurus', yearBCE: 207, at: 120, kind: 'war', title: 'Hasdrubal falls at the Metaurus', text: 'Hannibal’s brother is defeated before the armies can join (Livy 27.46–51).', effects: { support: [5, 4, 3] } },
  { id: 'magna-mater', yearBCE: 204, at: 30, kind: 'religion', title: 'The Great Mother comes to Rome', text: 'On the advice of the Sibylline books the sacred stone of Cybele is received at Ostia by Publius Scipio Nasica, and the matrons carry it hand to hand to Rome (Livy 29.14).', effects: { support: [1, 1, 6] } },
  { id: 'zama', yearBCE: 202, at: 210, kind: 'war', title: 'Scipio wins at Zama', text: 'Hannibal is defeated in Africa (Polybius 15.9–16).', effects: { support: [5, 5, 4] } },
  { id: 'peace-201', yearBCE: 201, at: 60, kind: 'peace', war: null, title: 'Peace with Carthage', text: 'Carthage gives up its fleet and pays indemnity over fifty years. Veterans look for land.', petition: 'colonists' },
  { id: 'macedon-2', yearBCE: 200, at: 60, kind: 'war', war: 'Second Macedonian War', title: 'War with Philip of Macedon', text: 'The comitia centuriata at first refuse, then vote for war in the East (Livy 31.6–8).', petition: 'tributum' },
  { id: 'cynoscephalae', yearBCE: 197, at: 120, kind: 'peace', war: null, title: 'Victory at Cynoscephalae', text: 'Flamininus defeats Philip; the Greeks are declared free the next year (Polybius 18.20–27).', effects: { support: [3, 3, 2] } },
  { id: 'maritime-colonies', yearBCE: 194, at: 90, kind: 'politics', title: 'New citizen colonies on the coast', text: 'Eight small maritime colonies are founded, among them Puteoli and Salernum (Livy 34.45).', petition: 'colonists' },
  { id: 'antiochus', yearBCE: 191, at: 60, kind: 'war', war: 'War with Antiochus', title: 'War with King Antiochus', text: 'Antiochus III lands in Greece and is beaten at Thermopylae (Livy 36.15–19).', petition: 'requisition' },
  { id: 'magnesia', yearBCE: 190, at: 270, kind: 'peace', war: null, title: 'Victory at Magnesia', text: 'Antiochus is defeated in Asia and gives up his lands west of the Taurus.' },
  { id: 'bacchanalia', yearBCE: 186, at: 120, kind: 'religion', title: 'The senate suppresses the Bacchanalia', text: 'A decree regulates the worship of Bacchus across Italy; the bronze copy survives (Livy 39.8–19; CIL I² 581).', effects: { support: [-2, 2, -4] } },
  { id: 'cato-censor', yearBCE: 184, at: 60, kind: 'politics', title: 'Cato is censor', text: 'M. Porcius Cato taxes luxury and rebuilds sewers; his farming handbook will follow (Livy 39.42–44).' },
  { id: 'macedon-3', yearBCE: 171, at: 60, kind: 'war', war: 'Third Macedonian War', title: 'War with Perseus', text: 'Rome goes to war with the last king of Macedon (Livy 42.30–36).', petition: 'tributum' },
  { id: 'pydna', yearBCE: 168, at: 150, kind: 'peace', war: null, title: 'Victory at Pydna', text: 'Aemilius Paullus defeats Perseus; the spoils are immense (Plutarch, Aemilius 16–22).', effects: { support: [4, 4, 3] } },
  { id: 'no-tributum', yearBCE: 167, at: 90, kind: 'politics', title: 'The tributum is no longer levied', text: 'Macedonian treasure lets Rome stop taxing citizens directly (Plutarch, Aemilius 38; Pliny NH 33.56).', effects: { endTributum: true, support: [4, 3, 1] } },
]);

// ── Local chronicle (opt-in: options.chronicleRevision === 'local-v1') ─────
// Town-specific events, appended for new Living campaigns only. Each entry names
// the scenarios it applies to; effects and petitions are game consequences.
export const CHRONICLE_REVISION = 'local-v1';
const OSTIA = ['colony', 'harbor', 'wartime-218'];
// The campaign towns among the eighteen Latin colonies that kept faith in 209 (Livy 27.10.7–8).
const LOYAL_EIGHTEEN = ['cosa-218', 'fregellae-209', 'paestum-273', 'brundisium-244', 'placentia-218'];
// The general chronicle above runs 238–167 BCE. Rome's wider story before and after it is told to every town through
// the local list, so that a campaign opening in 303 or 44 BCE has a world around it.
const FOUNDATIONS = ['tarracina-329', 'fregellae-328'];
const TOWNS = [...FOUNDATIONS, 'cosa-218', 'fregellae-209', 'alba-fucens-303', 'paestum-273', 'placentia-218', 'brundisium-244', 'aquileia-181', 'tarraco-218', 'puteoli-194', 'carteia-171', 'narbo-118', 'corinth-44', 'carthage-122', 'palma-123', 'sinope-45', 'lugdunum-43', 'luna-177', 'copia-193', 'turris-41', 'buthrotum-43', 'aleria-81', 'equestris-45', 'muranum-132'];
const era = (id, yearBCE, at, kind, title, text, extra = {}) => ({ id, places: TOWNS, yearBCE, at, kind, title, text, ...extra });
const ERA = [
  era('lex-ogulnia', 300, 90, 'politics', 'Plebeians enter the priesthoods', 'The Ogulnian law adds plebeian seats to the colleges of pontifices and augurs (Livy 10.6–9).'),
  era('samnite-war-3', 298, 60, 'war', 'War with the Samnites', 'The Lucanians ask for protection and Rome goes to war with the Samnites for the third time (Livy 10.11–12).', { war: 'Third Samnite War', petition: 'requisition' }),
  era('lex-hortensia', 287, 90, 'politics', 'The plebs withdraw to the Janiculum', 'After a secession over debt the dictator Hortensius makes the decisions of the plebs binding on the whole people (Livy, Periochae 11).', { effects: { support: [2, -2, 0] } }),
  era('pyrrhus', 280, 90, 'war', 'King Pyrrhus lands in Italy', 'Called in by Tarentum, Pyrrhus of Epirus brings elephants to Italy and beats a consular army at Heraclea (Plutarch, Pyrrhus 13–17).', { war: 'War with Pyrrhus', effects: { support: [-3, -2, -2], closeRoutes: 40 }, petition: 'requisition' }),
  era('beneventum', 275, 150, 'peace', 'Pyrrhus leaves Italy', 'Curius Dentatus checks the king near Beneventum; Pyrrhus sails home to Epirus (Plutarch, Pyrrhus 25–26).', { war: null, effects: { support: [4, 3, 2] } }),
  era('silver-269', 269, 90, 'politics', 'Rome strikes silver', 'Pliny dates the striking of silver to this consulship, five years before the First Punic War. The dating of the first Roman silver coins is disputed (Natural History 33.44).'),
  era('regulus', 255, 120, 'war', 'Regulus taken in Africa', 'The consul who carried the war to Carthage is beaten and captured; the fleet that rescues the survivors is wrecked off Camarina (Polybius 1.33–37).', { effects: { support: [-3, -2, -2] } }),
  era('drepana', 249, 150, 'war', 'A fleet lost at Drepana', 'Claudius Pulcher attacks the Carthaginian harbour and loses most of his ships (Polybius 1.49–51).', { effects: { support: [-2, -2, -3] } }),
  era('delos', 166, 90, 'politics', 'Delos a free port', 'Rome hands Delos to Athens and frees it of harbour dues; Italian traders make the island the market of the Aegean (Polybius 30.20, 30.31).'),
  era('carthage-war', 149, 90, 'war', 'War on Carthage', 'The consuls cross to Africa with a great fleet to make an end of Carthage (Livy, Periochae 49).', { war: 'Third Punic War', petition: 'requisition' }),
  era('carthage-corinth', 146, 150, 'peace', 'Carthage and Corinth destroyed', 'Scipio Aemilianus razes Carthage; in the same year Mummius sacks Corinth and sends its statues to Italy (Polybius 38.19–22; 39.2).', { war: null, effects: { support: [3, 4, 2] } }),
  era('gracchus-land', 133, 90, 'politics', 'A tribune’s land law', 'Tiberius Gracchus proposes to give out the ager publicus in small lots and is killed in a riot before the year is out (Plutarch, Tiberius Gracchus 8–19).', { effects: { support: [3, -4, 0] } }),
  era('numantia', 133, 200, 'politics', 'Numantia falls', 'After years of defeats Scipio Aemilianus starves the Celtiberian town of Numantia into surrender (Livy, Periochae 59).'),
  era('fregellae-razed', 125, 120, 'politics', 'Fregellae destroyed', 'In the year a proposal to give the allies the citizenship fails, the Latin colony of Fregellae revolts; the praetor Opimius takes its surrender and razes it (Livy, Periochae 60).', { effects: { support: [-2, -1, 0] } }),
  era('gaius-gracchus', 123, 90, 'politics', 'Cheap grain at Rome', 'Gaius Gracchus carries a law to sell grain to citizens at a fixed price and plans colonies, one of them on the soil of Carthage (Plutarch, Gaius Gracchus 5–6, 10–11; Livy, Periochae 60).', { effects: { support: [2, -2, 0] } }),
  era('jugurtha', 111, 90, 'war', 'War with Jugurtha', 'War is declared on the king of Numidia amid charges that he has bought the nobles (Livy, Periochae 64).', { war: 'Jugurthine War' }),
  era('jugurtha-taken', 105, 60, 'peace', 'Jugurtha in chains', 'The king is betrayed to Sulla, quaestor of Marius, and the war in Numidia ends (Plutarch, Marius 10).', { war: null }),
  era('arausio', 105, 200, 'war', 'Disaster at Arausio', 'The Cimbri take both camps of the consul Mallius and the proconsul Caepio at Arausio on the Rhône; eighty thousand soldiers are said to have died (Livy, Periochae 67). Italy lies open.', { war: 'Cimbric War', effects: { support: [-5, -4, -4], closeRoutes: 40 }, petition: 'requisition' }),
  era('vercellae', 101, 150, 'peace', 'Marius destroys the Cimbri', 'After Aquae Sextiae the year before, Marius and Catulus destroy the Cimbri at Vercellae (Plutarch, Marius 25–27).', { war: null, effects: { support: [5, 4, 3] } }),
  era('social-war', 91, 240, 'war', 'The allies take up arms', 'After the murder of the tribune Drusus, the Marsi, the Samnites and others revolt for the citizenship (Appian, Civil Wars 1.38–39).', { war: 'Social War', effects: { support: [-4, -3, -2], closeRoutes: 60 }, petition: 'requisition' }),
  era('lex-julia', 90, 240, 'politics', 'Citizenship for loyal Italy', 'The lex Iulia gives the citizenship to Latins and allies who have not taken up arms (Appian, Civil Wars 1.49).', { effects: { support: [4, 2, 1] } }),
  era('sulla-march', 88, 150, 'war', 'Sulla marches on Rome', 'For the first time a consul leads his legions into the city (Appian, Civil Wars 1.57–60).', { effects: { support: [-2, -1, -1] } }),
  era('colline-gate', 82, 240, 'peace', 'Sulla master of Rome', 'Sulla wins at the Colline Gate; lists of the proscribed are posted in the forum (Appian, Civil Wars 1.93–95).', { war: null, effects: { support: [-2, 2, -1] } }),
  era('sulla-veterans', 81, 90, 'politics', 'Land for Sulla’s soldiers', 'Towns across Italy lose land to the dictator’s veterans (Appian, Civil Wars 1.96, 1.100).', { effects: { support: [-3, -2, 0] } }),
  era('spartacus-rising', 73, 120, 'war', 'Gladiators break out at Capua', 'Spartacus and his companions escape the school at Capua; an army of the enslaved defeats the praetors sent against it (Plutarch, Crassus 8–9).', { war: 'War of Spartacus', effects: { closeRoutes: 40 } }),
  era('spartacus-crushed', 71, 120, 'peace', 'Crassus ends the rising', 'Crassus destroys the army of Spartacus; six thousand prisoners are crucified along the road from Capua to Rome (Appian, Civil Wars 1.120).', { war: null }),
  era('gabinian', 67, 120, 'politics', 'Pompey clears the seas', 'Under the Gabinian law Pompey sweeps the pirates from the whole Mediterranean in three months (Plutarch, Pompey 25–28).', { effects: { seas: true, support: [3, 3, 1] } }),
  era('catiline', 63, 270, 'politics', 'The conspiracy of Catiline', 'The consul Cicero exposes a plot of ruined nobles and debtors; the conspirators in the city are put to death without trial (Cicero, In Catilinam 1–4).'),
  era('caesar-gaul', 58, 90, 'politics', 'Caesar in Gaul', 'The proconsul turns back the Helvetii and begins the conquest of Gaul (Plutarch, Caesar 18–19).'),
  era('rubicon', 49, 30, 'war', 'Caesar crosses the Rubicon', 'Refused a second consulship in absence, Caesar leads a legion into Italy; Pompey and the consuls abandon Rome (Caesar, Civil War 1.8–14).', { war: 'Civil war', effects: { closeRoutes: 40 }, petition: 'requisition' }),
  era('pharsalus', 48, 170, 'war', 'Pharsalus', 'Caesar defeats Pompey in Thessaly; Pompey flees to Egypt and is murdered on the beach (Caesar, Civil War 3.88–104).'),
  era('munda-peace', 45, 60, 'peace', 'The last Pompeian army', 'Caesar wins at Munda in Spain and returns to Rome as dictator (Appian, Civil Wars 2.103–105).', { war: null }),
  era('ides', 44, 15, 'politics', 'Caesar is murdered', 'On the Ides of March the dictator is stabbed at a meeting of the senate (Plutarch, Caesar 66).', { effects: { support: [-3, -3, -2] } }),
  era('mutina', 43, 60, 'war', 'War at Mutina', 'Antony besieges Decimus Brutus in Mutina; both consuls die of the fighting, and by autumn three men rule by proscription (Appian, Civil Wars 3.49–71).', { war: 'Civil war', petition: 'requisition' }),
  era('philippi', 42, 240, 'war', 'Philippi', 'Antony and Octavian defeat Brutus and Cassius in Macedonia (Appian, Civil Wars 4.105–131).'),
  era('confiscations', 41, 90, 'politics', 'Land for the veterans', 'Eighteen towns of Italy lose their land to the triumvirs’ soldiers; Perusia rises and is starved out (Appian, Civil Wars 4.3; 5.12–13, 5.32–49).', { effects: { support: [-4, -4, 0] } }),
  era('brundisium-pact', 40, 210, 'peace', 'Peace at Brundisium', 'Antony and Octavian divide the Roman world between them, and Antony marries Octavia (Appian, Civil Wars 5.64–65).', { war: null, effects: { support: [3, 3, 2] } }),
  era('sextus-defeated', 36, 210, 'politics', 'The grain ships sail again', 'Agrippa destroys the fleet of Sextus Pompeius off Sicily and the blockade of Italy ends (Appian, Civil Wars 5.118–122).', { effects: { seas: true, support: [3, 2, 1] } }),
  era('actium', 31, 200, 'politics', 'Actium', 'Octavian and Agrippa defeat Antony and Cleopatra at sea off Actium (Plutarch, Antony 65–68).'),
  era('egypt', 30, 150, 'peace', 'Egypt a Roman province', 'Alexandria falls, Antony and Cleopatra die, and the grain of Egypt goes to Rome (Plutarch, Antony 74–86).', { effects: { support: [3, 3, 2] } }),
  { id: 'carteia-founded', places: ['carteia-171'], yearBCE: 171, at: 30, kind: 'politics', title: 'A colony for soldiers’ sons', text: 'Over four thousand sons of Roman soldiers and Spanish women petition the senate. At Carteia the inhabitants who wish to stay may join them in the new Latin colony and receive land (Livy 43.3).', effects: { support: [2, 2, 1] } },
  { id: 'spain-envoys', places: ['carteia-171'], yearBCE: 171, at: 150, kind: 'politics', title: 'Spain accuses its governors', text: 'Envoys of both Spanish provinces kneel in the senate and charge former governors with extortion; Cato is among the advocates named for them (Livy 43.2).', effects: { support: [1, 0, 0] } },
  { id: 'viriathus', places: ['carteia-171'], yearBCE: 147, at: 90, kind: 'war', title: 'Viriathus', text: 'A Lusitanian who escaped Galba’s treachery, once a shepherd and a bandit, traps and takes the praetor Vetilius in the south (Livy, Periochae 52; Appian, Iberica 61–63).', effects: { closeRoutes: 40, support: [-2, -2, 0] } },
  { id: 'viriathus-killed', places: ['carteia-171'], yearBCE: 139, at: 120, kind: 'peace', title: 'Viriathus murdered', text: 'Three of his own friends, sent to treat with Servilius Caepio and bribed by him, kill Viriathus asleep in his tent (Appian, Iberica 74; Livy, Periochae 54).', effects: { support: [1, 2, 0] } },
  { id: 'narbo-founded', places: ['narbo-118'], yearBCE: 118, at: 30, kind: 'politics', title: 'A colony beyond the Alps', text: 'Against the wish of the senate a citizen colony, Narbo Martius, is founded in Gaul on the road to Spain; the young L. Crassus speaks for it (Cicero, Brutus 160).', effects: { support: [2, 2, 1] } },
  { id: 'via-domitia', places: ['narbo-118'], yearBCE: 118, at: 150, kind: 'politics', title: 'The Via Domitia', text: 'Cn. Domitius, conqueror of the Allobroges, builds the road to Spain. The stretch from Narbo to the crossing of the Rhône is measured and marked with a milestone every eight stades (Polybius 3.39.8, a later note in the text).', effects: { roads: true } },
  { id: 'tolosa-gold', places: ['narbo-118'], yearBCE: 106, at: 150, kind: 'politics', title: 'The gold of Tolosa', text: 'The consul Caepio takes Tolosa and the treasure of its sacred lakes, fifteen thousand talents by Posidonius’ count. He will end his days in disgrace, cast out as a temple robber (Strabo 4.1.13).', effects: { support: [0, -1, -2] } },
  { id: 'junonia-founded', places: ['carthage-122'], yearBCE: 122, at: 30, kind: 'politics', title: 'A colony at Carthage', text: 'Under the Rubrian law Gaius Gracchus and Fulvius Flaccus lead out a colony to the site of Carthage and name it Junonia. They enrol six thousand settlers from all Italy, more than the law allowed (Appian, Civil Wars 1.24; Plutarch, Gaius Gracchus 10).', effects: { support: [2, 2, 1] } },
  { id: 'junonia-omens', places: ['carthage-122'], yearBCE: 122, at: 100, kind: 'religion', title: 'Wolves at the boundary stones', text: 'The wind tears the first standard from its bearer and scatters the sacrifice from the altars, and wolves carry off the boundary marks. Gracchus settles everything in seventy days and sails for Rome (Plutarch, Gaius Gracchus 11).', effects: { support: [-1, -2, -2] } },
  { id: 'gracchus-killed', places: ['carthage-122', 'palma-123'], yearBCE: 121, at: 120, kind: 'politics', title: 'Gaius Gracchus is killed', text: 'On the day the repeal of his laws is put to the vote a consul’s attendant is killed. The senate bids the consul Opimius see that the state takes no harm; Gracchus, Fulvius Flaccus and three thousand of their followers die (Plutarch, Gaius Gracchus 13–17).', effects: { support: [-2, 1, 0] } },
  { id: 'rubria-repealed', places: ['carthage-122'], yearBCE: 121, at: 200, kind: 'politics', title: 'The colony is disowned', text: 'The law that founded Junonia is repealed, and the senate forbids a city on the cursed ground. Those already settled keep their land, but not their colony (Appian, Punica 136; Civil Wars 1.24).', effects: { support: [-3, -2, -1] } },
  { id: 'cirta', places: ['carthage-122'], yearBCE: 112, at: 150, kind: 'war', title: 'Italians killed at Cirta', text: 'Jugurtha starves Cirta into surrender, tortures Adherbal to death and kills the Italian traders who had held the walls (Sallust, Jugurtha 26).', effects: { closeRoutes: 30, support: [-2, -2, 0] } },
  { id: 'african-lots', places: ['carthage-122'], yearBCE: 111, at: 200, kind: 'politics', title: 'The lots made private', text: 'One law after another undoes the Gracchan settlement until the holders own their land outright and may sell it (Appian, Civil Wars 1.27). The agrarian law of this year secures the lots in Africa to the colonists and their heirs.', effects: { support: [1, 2, 1] } },
  { id: 'palma-founded', places: ['palma-123'], yearBCE: 123, at: 30, kind: 'war', title: 'Metellus takes the islands', text: 'The consul Quintus Metellus sails against the Gymnesian islands with hides stretched over his decks against the slingers. He founds Palma and Pollentia and brings three thousand Romans over from Iberia (Strabo 3.5.1).', effects: { support: [2, 2, 1] } },
  { id: 'balearic-triumph', places: ['palma-123'], yearBCE: 121, at: 30, kind: 'peace', title: 'A triumph over the Baliares', text: 'Metellus triumphs over the islanders and is called Balearicus from that day (Livy, Periochae 60; the triumphal lists).', effects: { support: [1, 1, 1] } },
  { id: 'balearic-slingers', places: ['palma-123'], yearBCE: 105, at: 120, kind: 'war', title: 'Slingers for Numidia', text: 'Balearic slingers march with the Roman army in Africa; a company of them goes with Sulla to fetch Jugurtha from King Bocchus (Sallust, Jugurtha 105).', effects: { support: [1, 0, 1] } },
  { id: 'sinope-colony', places: ['sinope-45'], yearBCE: 45, at: 30, kind: 'politics', title: 'Colonia Iulia Felix', text: 'Caesar’s colonists take up their part of Sinope and its land; the Greek city keeps the rest (Strabo 12.3.11). The colony counts its years from this one.', effects: { support: [2, 2, 1] } },
  { id: 'labienus', places: ['sinope-45'], yearBCE: 40, at: 60, kind: 'war', title: 'Parthians in Asia', text: 'Quintus Labienus, a Roman in the Parthian king’s service, leads an army through Syria and Cilicia into Asia as far as Ionia and Caria (Cassius Dio 48.24–26).', effects: { closeRoutes: 60, support: [-2, -2, 0] } },
  { id: 'darius-pontus', places: ['sinope-45'], yearBCE: 39, at: 150, kind: 'politics', title: 'A king for Pontus', text: 'Antony, setting up kings in the East, gives Pontus to Darius, son of Pharnaces and grandson of Mithridates (Appian, Civil Wars 5.75).', effects: { support: [0, -1, 1] } },
  { id: 'lugdunum-founded', places: ['lugdunum-43'], yearBCE: 43, at: 30, kind: 'politics', title: 'A town for the exiles', text: 'The senate bids Lepidus and Plancus found a town for the Romans whom the Allobroges drove out of Vienna, and who have camped where the Arar meets the Rhodanus (Cassius Dio 46.50). Plancus leads the colony out.', effects: { support: [2, 2, 1] } },
  { id: 'plancus-triumph', places: ['lugdunum-43'], yearBCE: 43, at: 300, kind: 'peace', title: 'Plancus triumphs from Gaul', text: 'Lucius Plancus, consul designate, triumphs from Gaul on 29 December (the triumphal lists). His own brother is on the lists of the proscribed, and the soldiers sing that the consuls triumph over Germans, not Gauls (Velleius 2.67).', effects: { support: [1, -1, 0] } },
  { id: 'calenus-dies', places: ['lugdunum-43', 'equestris-45'], yearBCE: 40, at: 150, kind: 'politics', title: 'Gaul changes hands', text: 'Fufius Calenus, who held Gaul for Antony with eleven legions, dies. The young Caesar takes over the army and the province (Cassius Dio 48.20; Appian, Civil Wars 5.51).', effects: { support: [-1, 1, 0] } },
  { id: 'agrippa-rhine', places: ['lugdunum-43', 'equestris-45'], yearBCE: 38, at: 120, kind: 'war', title: 'Agrippa crosses the Rhine', text: 'Marcus Agrippa, governing Gaul, puts down a rising in Aquitania and crosses the Rhine, the second Roman commander to do so (Cassius Dio 48.49).', effects: { support: [1, 1, 0] } },
  { id: 'corinth-refounded', places: ['corinth-44'], yearBCE: 44, at: 30, kind: 'politics', title: 'A colony on the ruins', text: 'Caesar refounds Corinth, a century after Mummius destroyed it, and settles freedmen from Rome on the site (Strabo 8.6.23; Plutarch, Caesar 57).', effects: { support: [2, 2, 1] } },
  { id: 'corinth-graves', places: ['corinth-44'], yearBCE: 44, at: 200, kind: 'politics', title: 'Bronzes from the graves', text: 'Clearing the ruins, the colonists open the old graves and find bronzes and painted pots, which fetch high prices at Rome as “Necrocorinthia” (Strabo 8.6.23).', effects: { support: [1, 2, -2] } },
];
export const LOCAL_CHRONICLE = Object.freeze([
  { id: 'anxur-lots', places: ['tarracina-329'], yearBCE: 329, at: 9, kind: 'politics', title: 'Two iugera by the shore', text: 'The list at Anxur has three hundred names. Each settler is to receive two iugera of land. The marsh, the beach and the broken limestone leave little room for the plough.' },
  { id: 'liris-lines', places: FOUNDATIONS, yearBCE: 328, at: 21, kind: 'politics', title: 'A colony on the Liris', text: 'Rome has sent out a colony to Fregellae. The men of Signia once held the land, so the story goes. After them came the Volsci.' },
  { id: 'liris-protest', places: FOUNDATIONS, yearBCE: 327, at: 134, kind: 'politics', title: 'A demand from the Samnites', text: 'The Roman envoys have their answer. The Samnites say they took Fregellae from the Volsci and pulled it down. They want the new colony off their land.', effects: { support: [-2, -1, 0] } },
  { id: 'war-for-campania', places: FOUNDATIONS, yearBCE: 326, at: 74, kind: 'war', war: 'Second Samnite War', title: 'War in Campania', text: 'The quarrel over Fregellae and the fighting round Palaepolis have brought Rome and the Samnites to war. The roads south are full of men going to join their units.' },
  { id: 'poetelian-law', places: FOUNDATIONS, yearBCE: 326, at: 214, kind: 'politics', title: 'A debtor’s person', text: 'News comes from Rome of a law against holding men in bonds for a loan. A creditor is to look to the debtor’s goods. How far the change goes is already a matter for argument.' },
  { id: 'caudine-pass', places: FOUNDATIONS, yearBCE: 321, at: 104, kind: 'war', title: 'The army under the yoke', text: 'Both consuls have brought their men out of the Caudine passes without their arms. The Samnites made them file beneath a yoke of spears.', effects: { support: [-3, -4, -2] } },
  { id: 'anxur-fregellae', places: ['tarracina-329'], yearBCE: 320, at: 100, kind: 'war', title: 'News from the Liris', text: 'Fregellae has fallen. They say men of Satricum showed the Samnites the way in, and that at daylight whole households fought from the rooftops.' },
  { id: 'lautulae-pass', places: FOUNDATIONS, yearBCE: 315, at: 113, kind: 'war', title: 'Battle at Lautulae', text: 'The armies met near the pass above Tarracina. Some say darkness separated the lines, others that the Romans gave way. Even in the towns of Campania men are asking who now holds the road.', effects: { support: [-1, -3, 0] } },
  { id: 'anxur-return', places: ['tarracina-329'], yearBCE: 313, at: 127, kind: 'war', title: 'A garrison on the Liris', text: 'The Samnites slipped out of Fregellae in the night. A Roman force has entered it and left a strong guard behind.' },
  { id: 'appia-begun', places: FOUNDATIONS, yearBCE: 312, at: 159, kind: 'politics', title: 'A road towards Capua', text: 'Appius Claudius, the censor, has undertaken a road from Rome to Campania. Men are already giving the road his name.' },
  { id: 'ufentine-tribe', places: ['tarracina-329'], yearBCE: 318, at: 150, kind: 'politics', title: 'Two new tribes', text: 'The censors at Rome have added two tribes, the Ufentina and the Falerna. The first takes its name from the river that crosses the plain below Privernum. Roman citizens settled there will vote in it.', effects: { support: [1, 1, 0] } },
  { id: 'ausones-betrayed', places: FOUNDATIONS, yearBCE: 314, at: 96, kind: 'war', title: 'Three towns in one hour', text: 'Twelve young nobles have betrayed Ausona, Minturnae and Vescia to the consuls. Soldiers with swords under their cloaks walked in as the gates opened at dawn, and all three towns fell in the same hour. Few of the Ausones were spared.', effects: { support: [-1, 1, 0] } },
  { id: 'pontiae-colony', places: ['tarracina-329'], yearBCE: 313, at: 170, kind: 'politics', title: 'Colonists for the islands', text: 'Rome has sent colonies to Suessa and to Pontiae. The Volsci held those islands, and on a clear day they can be seen from this shore.', effects: { support: [1, 0, 1] } },
  { id: 'interamna-colony', places: ['fregellae-328'], yearBCE: 312, at: 60, kind: 'politics', title: 'Four thousand for Interamna', text: 'Three commissioners have led four thousand colonists to Interamna, a day’s walk down the valley, where another river joins the Liris. Fregellae is no longer the last Latin town on the river.', effects: { support: [2, 1, 0] } },
  { id: 'duoviri-navales', places: ['tarracina-329'], yearBCE: 311, at: 110, kind: 'politics', title: 'Two men for the fleet', text: 'The people at Rome will now elect two officers to fit out and repair a fleet. Along this coast men wonder whose boats and whose sons they will ask for.', effects: { support: [0, 0, 1] } },
  { id: 'hernici-war', places: ['fregellae-328'], yearBCE: 306, at: 90, kind: 'war', title: 'The Hernici in arms', text: 'Anagnia has drawn most of the Hernican towns into war with Rome. Aletrium, Ferentinum and Verulae have stayed out. Our road to Rome runs through their valley.', effects: { closeRoutes: 25, support: [-2, -1, 0] } },
  { id: 'second-samnite-peace', places: FOUNDATIONS, yearBCE: 304, at: 120, kind: 'peace', war: null, title: 'Peace with Samnium', text: 'Envoys have returned from Rome with the old treaty renewed. The Samnites are at peace with Rome again.' },
  { id: 'sora-colony', places: ['fregellae-328'], yearBCE: 303, at: 100, kind: 'politics', title: 'A colony upriver at Sora', text: 'Four thousand colonists have gone to Sora, where the Liris leaves the mountains. Arpinum has been given citizenship, and Frusino has lost a third of its land for stirring up the Hernici.', effects: { support: [2, 1, 0] } },
  { id: 'coast-colonies', places: ['tarracina-329'], yearBCE: 296, at: 200, kind: 'politics', title: 'Two colonies down the coast', text: 'The senate wants colonies at Minturnae, where the Liris meets the sea, and at Sinuessa beyond it, to guard the coast against Samnite raids. Few men give in their names. They say they are being sent to a standing guard post and not to farms.', effects: { support: [0, 1, 0] } },
  { id: 'pyrrhus-liris', places: ['fregellae-328'], yearBCE: 280, at: 240, kind: 'war', title: 'Pyrrhus on the Liris', text: 'After his victory at Heraclea the king of Epirus has marched on Rome by the inland road. His army has laid waste the banks of the Liris and the fields of Fregellae, and his scouts have been seen near Praeneste.', effects: { closeRoutes: 40, support: [-3, -2, -1] } },
  { id: 'anxur-service', places: ['tarracina-329'], yearBCE: 207, at: 84, kind: 'politics', title: 'The exemption refused', text: 'The maritime colonies have laid their claims to exemption before the senate. With an enemy in Italy the senators will allow only Ostia and Antium to keep their young men at home.' },
  { id: 'cosa-ships', places: ['cosa-218', ...OSTIA], yearBCE: 217, at: 90, kind: 'war', title: 'Supply ships taken off Cosa', text: 'A Carthaginian fleet captures transports carrying supplies from Ostia to the army in Spain near the harbour of Cosa (Livy 22.11).', effects: { closeRoutes: 40, support: [-2, -1, 0] } },
  { id: 'ostia-exempt', places: OSTIA, yearBCE: 207, at: 60, kind: 'politics', title: 'Ostia keeps its young men at home', text: 'The maritime colonies ask to be spared the dilectus; only Ostia and Antium are excused, on oath that their men of military age stay within the walls (Livy 27.38).', effects: { support: [3, 2, 1] } },
  { id: 'loyal-eighteen', places: LOYAL_EIGHTEEN, yearBCE: 209, at: 95, kind: 'politics', title: 'Among the eighteen loyal colonies', text: 'While twelve Latin colonies refuse, eighteen — Cosa and Fregellae among them — promise men and money; the senate thanks them publicly (Livy 27.10).', effects: { support: [5, 5, 3] } },
  { id: 'fregellae-sextilius', places: ['fregellae-209'], yearBCE: 209, at: 96, kind: 'politics', title: 'M. Sextilius of Fregellae speaks', text: 'A Fregellan, Marcus Sextilius, answers for the loyal colonies: their soldiers are ready, and more will come if Rome asks (Livy 27.10).', effects: { support: [2, 3, 2] } },
  { id: 'twelve-punished', places: LOYAL_EIGHTEEN, yearBCE: 204, at: 60, kind: 'politics', title: 'The twelve colonies pay double', text: 'The colonies that refused in 209 must now give twice their largest contingent and pay a tax by census (Livy 29.15).', effects: { support: [1, 2, 0] } },
  { id: 'ostia-navy', places: OSTIA, yearBCE: 191, at: 30, kind: 'war', title: 'Maritime colonies called to the fleet', text: 'Ostia and seven other coastal colonies claim exemption from naval service; the senate refuses (Livy 36.3).', effects: { support: [-3, 0, 0] }, petition: 'requisition' },
  { id: 'cosa-refused', places: ['cosa-218'], yearBCE: 199, at: 120, kind: 'politics', title: 'Cosa asks for more colonists', text: 'The Cosans ask Rome to enlarge their colony. The request is refused for now (Livy 32.2).' },
  { id: 'cosa-reinforced', places: ['cosa-218'], yearBCE: 197, at: 120, kind: 'politics', title: 'A thousand new settlers for Cosa', text: 'Rome enrols a thousand colonists for Cosa, excluding anyone who had been an enemy since 218 (Livy 33.24).', effects: { support: [3, 3, 1] }, petition: 'colonists' },
  { id: 'etruria-slaves', places: ['cosa-218'], yearBCE: 196, at: 150, kind: 'war', title: 'Slave conspiracy in Etruria', text: 'A rising of enslaved people in Etruria is crushed by a praetor’s legion; leaders are crucified (Livy 33.36).', effects: { support: [-2, -1, 0], closeRoutes: 20 } },
  { id: 'fregellae-migrants', places: ['fregellae-209'], yearBCE: 177, at: 60, kind: 'politics', title: 'Four thousand families move to Fregellae', text: 'Samnite and Paelignian envoys complain that four thousand of their families have migrated to Fregellae (Livy 41.8).', petition: 'colonists' },
  { id: 'latins-home', places: ['fregellae-209'], yearBCE: 177, at: 120, kind: 'politics', title: 'Latins ordered home', text: 'A law orders Latin migrants back to their own communities before the Kalends of November (Livy 41.9).', effects: { support: [-3, 1, 0] } },
  { id: 'aequi-rise', places: ['alba-fucens-303'], yearBCE: 302, at: 60, kind: 'war', title: 'The Aequi take up arms', text: 'The Aequi rise against the new colony on their land; a dictator, C. Junius Bubulcus, defeats them in a single battle (Livy 10.1).', effects: { closeRoutes: 30, support: [-2, -1, 0] } },
  { id: 'carsioli', places: ['alba-fucens-303'], yearBCE: 298, at: 90, kind: 'politics', title: 'A sister colony at Carsioli', text: 'A colony is planted at Carsioli on the road between Alba and Rome. The four thousand enrolled for it four years ago were kept off the land by force (Livy 10.3; 10.13).', effects: { roads: true, support: [1, 1, 0] } },
  { id: 'sentinum', places: [...FOUNDATIONS, 'alba-fucens-303'], yearBCE: 295, at: 150, kind: 'war', title: 'Victory at Sentinum', text: 'Samnites and Gauls are beaten in the greatest battle yet fought in Italy (Livy 10.27–29).', effects: { support: [2, 2, 1] } },
  { id: 'samnite-peace', places: [...FOUNDATIONS, 'alba-fucens-303'], yearBCE: 290, at: 120, kind: 'peace', war: null, title: 'Peace with the Samnites', text: 'Curius Dentatus ends the long Samnite war; the Sabines are conquered (Livy, Periochae 11).', effects: { support: [3, 2, 1] } },
  { id: 'alba-refuses', places: ['alba-fucens-303'], yearBCE: 209, at: 95, kind: 'politics', title: 'Alba among the twelve', text: 'Exhausted by the war, Alba is one of twelve Latin colonies that tell the consuls they have no more men or money (Livy 27.9).', effects: { support: [-3, -2, 0] } },
  { id: 'alba-punished', places: ['alba-fucens-303'], yearBCE: 204, at: 60, kind: 'politics', title: 'Alba must give double', text: 'The senate turns to the twelve colonies that refused. Each is to send twice the most foot it has given since Hannibal came, and a hundred and twenty horse; to pay one as in a thousand every year; and to be counted by the Roman censors’ rule (Livy 29.15).', effects: { support: [-4, -3, 0] } },
  { id: 'alba-besieged', places: ['alba-fucens-303'], yearBCE: 91, at: 300, kind: 'war', title: 'The Italians besiege Alba', text: 'The Marsi and their allies are in arms all round the lake. Alba and Aesernia, Latin colonies in the midst of the rising, are besieged (Livy, Periochae 72).', effects: { closeRoutes: 90, support: [-4, -3, -2] } },
  { id: 'tolenus', places: ['alba-fucens-303'], yearBCE: 90, at: 100, kind: 'war', title: 'A consul falls on the Tolenus', text: 'On the river of Carsioli the consul Rutilius crosses against the Marsi. Vettius Scato, hidden in the ravines, falls on him, and he dies of a missile in the head. Marius, further down, sees the bodies in the current, crosses and takes the Marsic camp (Appian, Civil Wars 1.43; Ovid, Fasti 6, under 11 June, names the river).', effects: { closeRoutes: 30, support: [-3, -2, -2] } },
  { id: 'tarentum-falls', places: ['paestum-273'], yearBCE: 272, at: 120, kind: 'peace', title: 'Tarentum surrenders', text: 'With Pyrrhus gone the Tarentines are beaten and granted peace and their freedom. Southern Italy is Roman (Livy, Periochae 15).', effects: { seas: true, support: [2, 2, 1] } },
  { id: 'messana', places: [...FOUNDATIONS, 'alba-fucens-303', 'paestum-273'], yearBCE: 264, at: 90, kind: 'war', war: 'First Punic War', title: 'War with Carthage over Messana', text: 'Rome crosses to Sicily to help the Mamertines, and war with Carthage begins (Polybius 1.10–11).', petition: 'requisition' },
  { id: 'fleet-loan', places: [...FOUNDATIONS, 'alba-fucens-303', 'paestum-273', 'brundisium-244'], yearBCE: 243, at: 120, kind: 'war', war: 'First Punic War', title: 'A fleet built on loans', text: 'With the treasury empty, wealthy citizens pay for two hundred warships to be repaid after victory (Polybius 1.59).', petition: 'requisition' },
  { id: 'aegates', places: [...FOUNDATIONS, 'alba-fucens-303', 'paestum-273', 'brundisium-244'], yearBCE: 241, at: 70, kind: 'peace', war: null, title: 'Victory off the Aegates Islands', text: 'Lutatius Catulus destroys the Carthaginian relief fleet; Carthage gives up Sicily and pays an indemnity (Polybius 1.60–63).', effects: { seas: true, support: [4, 3, 2] } },
  { id: 'paestum-paterae', places: ['paestum-273'], yearBCE: 216, at: 60, kind: 'politics', title: 'Golden bowls from Paestum', text: 'In the year of Cannae, before the battle, envoys from Paestum bring golden bowls to the senate. They are thanked, as the Neapolitans were; the gold is not taken (Livy 22.36).', effects: { support: [2, 3, 2] } },
  { id: 'tarentum-betrayed', places: ['brundisium-244'], yearBCE: 212, at: 30, kind: 'war', title: 'Tarentum betrayed to Hannibal', text: 'Young Tarentines open the gates to Hannibal; the Roman garrison holds only the citadel (Livy 25.8–11).', effects: { closeRoutes: 30, support: [-2, -1, 0] } },
  { id: 'paestum-ships', places: ['paestum-273'], yearBCE: 210, at: 120, kind: 'war', title: 'Ships for the relief of Tarentum', text: 'Paestum, Velia and Rhegium send ships to escort supplies from Sicily to the Roman garrison in the citadel of Tarentum (Livy 26.39).', petition: 'requisition' },
  { id: 'boii-rise', places: ['placentia-218'], yearBCE: 218, at: 60, kind: 'war', title: 'The Boii attack the commissioners', text: 'Angered by the new colonies, the Boii call in the Insubres, overrun the allotted land and shut the three land commissioners up in Mutina (Polybius 3.40; Livy 21.25).', effects: { closeRoutes: 40, support: [-3, -2, -1] } },
  { id: 'hasdrubal-siege', places: ['placentia-218'], yearBCE: 207, at: 120, kind: 'war', title: 'Hasdrubal before Placentia', text: 'Hannibal’s brother comes over the Alps and lays siege to Placentia, then moves on south (Livy 27.39).', effects: { closeRoutes: 40, support: [-2, -1, 0] } },
  { id: 'placentia-sacked', places: ['placentia-218'], yearBCE: 200, at: 90, kind: 'war', title: 'Gauls sack Placentia', text: 'Insubres, Cenomani and Boii led by the Carthaginian Hamilcar sack and burn Placentia; barely two thousand escape (Livy 31.10).', effects: { closeRoutes: 60, support: [-5, -4, -2] } },
  { id: 'placentia-colonists', places: ['placentia-218'], yearBCE: 190, at: 120, kind: 'politics', title: 'New settlers for Placentia', text: 'The senate enrols new colonists for Placentia and Cremona, emptied by war and disease (Livy 37.46–47).', petition: 'colonists' },
  { id: 'brundisium-crossing', places: ['brundisium-244'], yearBCE: 200, at: 200, kind: 'war', title: 'The army crosses to Macedonia', text: 'Sulpicius Galba sails from Brundisium with his legions for the war against Philip (Livy 31.14).', petition: 'requisition' },
  { id: 'istrian-war', places: ['aquileia-181'], yearBCE: 178, at: 90, kind: 'war', war: 'Istrian War', title: 'The Istrians surprise the camp', text: 'The consul marches on from the Timavus. At dawn the Istrians seize his new camp five miles inland. The soldiers rally and retake it (Livy 41.1–4).', effects: { closeRoutes: 40, support: [-2, -2, 0] } },
  { id: 'istria-subdued', places: ['aquileia-181'], yearBCE: 177, at: 150, kind: 'peace', war: null, title: 'Istria subdued', text: 'Nesactium falls and the Istrian king takes his own life; the march is quiet (Livy 41.11).', effects: { support: [3, 2, 1] } },
  { id: 'aquileia-envoys', places: ['aquileia-181'], yearBCE: 171, at: 60, kind: 'politics', title: 'Aquileia asks for help', text: 'The envoys tell the senate that the young colony is weak and poorly fortified among hostile Istrians and Illyrians (Livy 43.1).', effects: { support: [-2, 0, 0] } },
  { id: 'aquileia-families', places: ['aquileia-181'], yearBCE: 169, at: 120, kind: 'politics', title: 'Fifteen hundred families more', text: 'At Aquileia’s request the senate enrols fifteen hundred more families for the colony (Livy 43.17).', petition: 'colonists' },
  { id: 'ebro-victory', places: ['tarraco-218'], yearBCE: 217, at: 120, kind: 'war', title: 'Victory at the mouth of the Ebro', text: 'Gnaeus Scipio’s fleet surprises the Carthaginian squadron and takes twenty-five ships (Polybius 3.95–96; Livy 22.19–20).', effects: { seas: true, support: [3, 2, 1] } },
  { id: 'publius-arrives', places: ['tarraco-218'], yearBCE: 217, at: 210, kind: 'war', title: 'Publius Scipio arrives', text: 'The consul of 218 joins his brother with thirty warships and eight thousand men; the base must feed them (Livy 22.22).', petition: 'requisition' },
  { id: 'scipios-fall', places: ['tarraco-218'], yearBCE: 211, at: 150, kind: 'war', title: 'Both Scipios killed', text: 'Deserted by their Celtiberian allies, Publius and Gnaeus Scipio are defeated and killed within a month (Livy 25.32–36).', effects: { closeRoutes: 40, support: [-5, -4, -3] } },
  { id: 'africanus-lands', places: ['tarraco-218'], yearBCE: 210, at: 270, kind: 'politics', title: 'The young Scipio lands', text: 'Publius Scipio, son of the fallen consul, lands at Emporiae and winters at Tarraco, gathering the allies (Livy 26.19–20).', effects: { support: [4, 3, 2] } },
  { id: 'new-carthage', places: ['tarraco-218'], yearBCE: 209, at: 90, kind: 'peace', title: 'New Carthage taken', text: 'Scipio storms Carthage’s capital in Spain with its arsenal, hostages and silver (Livy 26.42–46).', effects: { support: [3, 3, 2] } },
  { id: 'puteoli-founded', places: ['puteoli-194'], yearBCE: 194, at: 30, kind: 'politics', title: 'Three hundred colonists settle', text: 'Rome sends three hundred men each to Puteoli, Volturnum and Liternum. Citizen colonies also go to Salernum and Buxentum (Livy 34.45).', effects: { support: [2, 2, 1] } },
  { id: 'verres', places: ['sicily-agyrium'], yearBCE: 73, at: 30, kind: 'politics', title: 'C. Verres governs Sicily', text: 'A new praetor arrives at Syracuse. His three years will become a byword for extortion (Cicero, Verrines).', petition: 'frumentum' },
  { id: 'spartacus', places: ['sicily-agyrium'], yearBCE: 73, at: 120, kind: 'war', war: 'Slave war of Spartacus', title: 'Spartacus in Italy', text: 'Gladiators break out at Capua and an army of the enslaved grows; Sicily watches its own estates (Cicero, Verrines 2.5.5–7).', effects: { support: [-2, -2, 0] } },
  { id: 'apronius', places: ['sicily-agyrium'], yearBCE: 72, at: 120, kind: 'politics', title: 'Apronius at Agyrium', text: 'Verres’ tithe collector Apronius demands far more than the legal tenth from Agyrium’s farmers (Cicero, Verrines 2.3.67–74).', effects: { support: [-5, -3, 0] }, petition: 'frumentum' },
  { id: 'crassus', places: ['sicily-agyrium'], yearBCE: 71, at: 120, kind: 'peace', war: null, title: 'Crassus crushes Spartacus', text: 'The slave army is destroyed in southern Italy (Plutarch, Crassus 11).', effects: { support: [2, 3, 0] } },
  { id: 'verres-trial', places: ['sicily-agyrium'], yearBCE: 70, at: 210, kind: 'politics', title: 'Cicero prosecutes Verres', text: 'Sicilian towns, Agyrium among them, send witnesses to Rome. Verres goes into exile after the first hearing (Cicero, Verrines).', effects: { support: [5, 2, 3] } },
  { id: 'pirates', places: ['sicily-agyrium'], yearBCE: 67, at: 90, kind: 'politics', title: 'Pompey sweeps the pirates', text: 'Under the lex Gabinia Pompey clears the seas in a single summer; grain ships sail freely again (Plutarch, Pompey 25–28).', effects: { seas: true, support: [3, 3, 1] } },
  { id: 'diodorus', places: ['sicily-agyrium'], yearBCE: 60, at: 60, kind: 'politics', title: 'Diodorus of Agyrium at work', text: 'A citizen of Agyrium is writing a history of the whole world; he will praise his town’s theatre and temples (Diodorus 1.4; 16.83).', effects: { support: [1, 1, 3] } },
  { id: 'clodius-grain', places: ['sicily-agyrium'], yearBCE: 58, at: 60, kind: 'politics', title: 'Free grain at Rome', text: 'A law of Clodius gives citizens in Rome grain for free; Sicily must feed the city (Cicero, Pro Sestio 55).', petition: 'frumentum' },
  { id: 'civil-war', places: ['sicily-agyrium'], yearBCE: 49, at: 120, kind: 'war', war: 'Civil war', title: 'Curio takes Sicily for Caesar', text: 'Cato abandons the island without a fight as Caesar’s legate lands (Caesar, Civil War 1.30).', effects: { closeRoutes: 40 } },
  { id: 'munda', places: ['sicily-agyrium'], yearBCE: 45, at: 90, kind: 'peace', war: null, title: 'Caesar wins at Munda', text: 'The last Pompeian army falls in Spain.', effects: { support: [2, 2, 1] } },
  { id: 'latin-rights', places: ['sicily-agyrium'], yearBCE: 44, at: 120, kind: 'politics', title: 'Latin rights for the Sicilians', text: 'Caesar had granted Sicilians Latin rights; after his murder Antony claims he promised full citizenship (Cicero, Letters to Atticus 14.12).', effects: { support: [3, 2, 2] } },
  { id: 'sextus', places: ['sicily-agyrium'], yearBCE: 42, at: 120, kind: 'war', war: 'War with Sextus Pompeius', title: 'Sextus Pompeius holds Sicily', text: 'Pompey’s son seizes the island, gathers ships and men and beats Octavian’s admiral off Scyllaeum (Appian, Civil Wars 4.84–85). In the years that follow his fleet brings famine on Italy (5.143).', effects: { closeRoutes: 90, support: [-2, -3, 0] } },
  { id: 'naulochus', places: ['sicily-agyrium'], yearBCE: 36, at: 210, kind: 'peace', war: null, title: 'Agrippa wins at Naulochus', text: 'Octavian’s admiral destroys Sextus’ fleet off the Sicilian coast (Appian, Civil Wars 5.118–122).' },
  { id: 'sicily-fined', places: ['sicily-agyrium'], yearBCE: 36, at: 240, kind: 'politics', title: 'Sicily pays for its loyalty', text: 'Octavian imposes a heavy indemnity on the island’s towns (Appian, Civil Wars 5.129).', effects: { support: [-4, -4, -1] }, petition: 'frumentum' },
  { id: 'luna-founded', places: ['luna-177'], yearBCE: 177, at: 30, kind: 'politics', title: 'Two thousand citizens for Luna', text: 'Publius Aelius, Marcus Aemilius Lepidus and Gnaeus Sicinius settle two thousand Roman citizens at Luna, on land taken from the Ligurians and Etruscan before them (Livy 41.13).', effects: { support: [2, 2, 1] } },
  { id: 'mutina-taken', places: ['luna-177'], yearBCE: 177, at: 270, kind: 'war', title: 'Ligurians take Mutina', text: 'With the consul’s army gone home, the Ligurians come down and storm Mutina, a colony of citizens like yours and six years old (Livy 41.14, 41.16).', effects: { closeRoutes: 40, support: [-4, -3, -2] } },
  { id: 'mutina-retaken', places: ['luna-177'], yearBCE: 176, at: 100, kind: 'war', title: 'Mutina won back', text: 'Gaius Claudius retakes Mutina after three days and gives it back to its colonists. Eight thousand Ligurians are said to have died inside the walls (Livy 41.16).', effects: { support: [3, 2, 1] } },
  { id: 'petilius-letum', places: ['luna-177'], yearBCE: 176, at: 150, kind: 'war', title: 'The consul takes Letum', text: 'The consul Quintus Petilius promises his men that he will take Letum that day. Letum is a mountain; it is also a word for death. He is killed on its slope (Livy 41.18).', effects: { support: [-2, -2, -2] } },
  { id: 'luna-ravaged', places: ['luna-177'], yearBCE: 175, at: 60, kind: 'war', title: 'Raiders in the fields', text: 'Ligurian tribes from both sides of the Apennines ravage the land of Luna and Pisae. The consul Publius Mucius beats them and takes away their arms (Livy 41.19).', effects: { closeRoutes: 40, support: [-3, -2, 0] } },
  { id: 'luna-billets', places: ['luna-177'], yearBCE: 170, at: 90, kind: 'politics', title: 'An army with nothing to do', text: 'Liguria is quiet, and the consul sends his Latin allies into winter quarters early, at Luna and Pisae (Livy 43.9). They will be here till spring, and they eat.', petition: 'requisition' },
  { id: 'luna-pisans', places: ['luna-177'], yearBCE: 168, at: 280, kind: 'politics', title: 'Five men to look at the boundary', text: 'Envoys from Pisae tell the senate that the settlers of Luna have driven them off their land. Yours answer that the three commissioners gave it to them. Five men are sent to find the truth and fix the line (Livy 45.13).', effects: { support: [-1, -2, 0] } },
  { id: 'via-scauri', places: ['luna-177'], yearBCE: 109, at: 120, kind: 'politics', title: 'Scaurus’ road', text: 'The censor Marcus Aemilius Scaurus carries a road through Pisae and Luna as far as Sabatia, and from there over the hills to Dertona (Strabo 5.1.11).', effects: { roads: true } },
  { id: 'copia-founded', places: ['copia-193'], yearBCE: 193, at: 30, kind: 'politics', title: 'A Latin colony at Thurii', text: 'Three thousand foot and three hundred horse are settled at Thurii, twenty iugera to a foot soldier and forty to a horseman. On Lucius Apustius’ advice a third of the land is kept back for settlers still to come (Livy 35.9).', effects: { support: [2, 2, 1] } },
  { id: 'copia-herdsmen', places: ['copia-193'], yearBCE: 185, at: 120, kind: 'war', title: 'Herdsmen on the roads', text: 'Enslaved herdsmen make the roads and public pastures unsafe all through the country behind Tarentum. The praetor Lucius Postumius condemns some seven thousand of them (Livy 39.29).', effects: { closeRoutes: 30, support: [-2, -1, 0] } },
  { id: 'copia-bacchus', places: ['copia-193'], yearBCE: 184, at: 90, kind: 'religion', title: 'The hunt comes south', text: 'Lucius Postumius looks into what is left of the affair of the Bacchanalia, and seizes people hiding in this part of Italy (Livy 39.41). The one bronze copy of the senate’s decree that survives was found at Tiriolo, a few days’ walk from here (CIL I² 581).', effects: { support: [-2, 1, -2] } },
  { id: 'spartacus-thurii', places: ['copia-193'], yearBCE: 72, at: 210, kind: 'war', title: 'Spartacus takes the town', text: 'He has beaten both consuls and turned back from the road to Rome. His people hold the hills round Thurii, and then the town itself (Appian, Civil Wars 1.117).', effects: { closeRoutes: 60, support: [-4, -6, -2] } },
  { id: 'spartacus-iron', places: ['copia-193', 'muranum-132'], yearBCE: 72, at: 240, kind: 'politics', title: 'No gold and no silver', text: 'Spartacus forbids merchants to bring in gold or silver, and his own people to own any. For iron and bronze he pays well, and lets the dealers come and go (Appian, Civil Wars 1.117).', effects: { support: [1, -2, 0] } },
  { id: 'crassus-ditch', places: ['copia-193', 'muranum-132'], yearBCE: 72, at: 300, kind: 'war', title: 'A ditch from sea to sea', text: 'Crassus shuts the army of the enslaved in the toe of Italy behind a ditch and a wall three hundred stades long. On a night of snow a third of them get across (Plutarch, Crassus 10).', effects: { closeRoutes: 40, support: [-1, 1, 0] } },
  { id: 'thurinus', places: ['copia-193', 'muranum-132'], yearBCE: 60, at: 60, kind: 'politics', title: 'The last men of Spartacus', text: 'On his way to govern Macedonia Gaius Octavius destroys a band in the hills of Thurii, the last of those who followed Spartacus and Catiline. His small son is called Thurinus for it (Suetonius, Augustus 3, 7).', effects: { support: [1, 2, 0] } },
  { id: 'caelius-killed', places: ['copia-193'], yearBCE: 48, at: 10, kind: 'politics', title: 'Marcus Caelius is killed here', text: 'Marcus Caelius, who tried to raise the debtors of Italy, comes to Thurii and offers money to Caesar’s Gallic and Spanish horsemen in the garrison. They kill him (Caesar, Civil War 3.21–22).', effects: { support: [-1, 1, 0] } },
  { id: 'sextus-thurii', places: ['copia-193'], yearBCE: 40, at: 150, kind: 'war', title: 'Sextus Pompeius before the walls', text: 'Sextus Pompeius, called in by Antony, besieges Thurii and Consentia. He is beaten off from Thurii (Appian, Civil Wars 5.56, 5.58).', effects: { closeRoutes: 40, support: [-2, -2, -1] } },
  { id: 'turris-founded', places: ['turris-41'], yearBCE: 41, at: 30, kind: 'politics', title: 'Settlers under the old towers', text: 'Settlers land at the river’s mouth, among towers that were old before Rome was. Who sent them, and in which year, no ancient writer says; the colony’s name is Iulia (Pliny, Natural History 3.85).', effects: { support: [2, 1, 1] } },
  { id: 'sardinia-spared', places: ['turris-41'], yearBCE: 41, at: 200, kind: 'politics', title: 'The one quiet province', text: 'War runs through every province the young Caesar holds except Sardinia, and he is borrowing from the temples of Italy to pay for it (Appian, Civil Wars 5.24). He will want the island’s grain.', petition: 'requisition' },
  { id: 'menodorus-lands', places: ['turris-41'], yearBCE: 40, at: 130, kind: 'war', war: 'War with Sextus Pompeius', title: 'Menodorus takes the island', text: 'Sextus Pompeius’ freedman Menodorus lands with a fleet and four legions. The governor Marcus Lurius routs him, follows too fast, and is beaten in his turn (Appian, Civil Wars 5.56; Cassius Dio 48.30).', effects: { closeRoutes: 60, support: [-3, -3, -1] } },
  { id: 'helenus-returns', places: ['turris-41'], yearBCE: 40, at: 230, kind: 'war', title: 'Taken back, and taken again', text: 'Helenus, the young Caesar’s man, wins the island back by a sudden landing, and Menodorus drives him out of it (Appian, Civil Wars 5.66).', effects: { support: [-2, -2, 0] } },
  { id: 'misenum', places: ['turris-41', 'aleria-81'], yearBCE: 39, at: 150, kind: 'peace', war: null, title: 'The islands signed away', text: 'The three men make peace with Sextus Pompeius on the bay of Puteoli. He is to keep Sardinia, Sicily and Corsica, and to send Rome the grain they owe (Appian, Civil Wars 5.72).', effects: { seas: true, support: [2, 2, 1] } },
  { id: 'menodorus-turns', places: ['turris-41', 'aleria-81'], yearBCE: 38, at: 30, kind: 'politics', title: 'Menodorus changes sides', text: 'Distrusted by his master, Menodorus hands Sardinia, Corsica and three legions to the young Caesar, who gives the freedman a gold ring and a knight’s place (Appian, Civil Wars 5.78–80; Cassius Dio 48.45).', effects: { support: [1, 1, 0] } },
  { id: 'three-cohorts', places: ['buthrotum-43'], yearBCE: 43, at: 5, kind: 'war', title: 'Three cohorts cut to pieces', text: 'Gaius Antonius, Mark Antony’s brother, gives up Apollonia and marches for Buthrotum. Marcus Brutus destroys three of his cohorts on the road, and before long the rest hand him their general (Plutarch, Brutus 26).', effects: { closeRoutes: 40, support: [-2, -1, -1] } },
  { id: 'cicero-killed', places: ['buthrotum-43'], yearBCE: 43, at: 276, kind: 'politics', title: 'Cicero is dead', text: 'The three have posted their lists, and Cicero is killed on 7 December. The townspeople have lost the man who won their case. Atticus, who has a friend on every side, is let alone (Plutarch, Cicero 47–48; Nepos, Atticus 10).', effects: { support: [1, 1, -1] } },
  { id: 'plotius-betrayed', places: ['buthrotum-43'], yearBCE: 43, at: 290, kind: 'politics', title: 'The founder on the list', text: 'Lucius Plotius Plancus, who led you out, is among the proscribed, though his brother is to be consul. He hides near Salernum, and the scent of his ointment gives him away (Pliny, Natural History 13.25).', effects: { support: [-1, -1, -1] } },
  { id: 'scodra-line', places: ['buthrotum-43'], yearBCE: 40, at: 215, kind: 'politics', title: 'On Antony’s side of the line', text: 'The world is divided at Scodra. Everything east of it is Antony’s, and that includes you (Appian, Civil Wars 5.65).', effects: { support: [0, 0, 0] } },
  { id: 'attica-agrippa', places: ['buthrotum-43'], yearBCE: 37, at: 90, kind: 'politics', title: 'Atticus’ daughter marries', text: 'Marcus Agrippa, who might have had any match in Rome, marries the daughter of Titus Pomponius Atticus, a knight (Nepos, Atticus 12). The family that fought the colony is now kin to the man who commands the fleets.', effects: { support: [1, 1, 0] } },
  { id: 'atticus-dies', places: ['buthrotum-43'], yearBCE: 32, at: 30, kind: 'politics', title: 'Atticus is dead', text: 'Titus Pomponius Atticus dies at Rome on the last day of March, after more than fifty years of being everybody’s friend (Nepos, Atticus 22). The estates across the water pass to his daughter and Marcus Agrippa.', effects: { support: [0, 1, 0] } },
  { id: 'aleria-founded', places: ['aleria-81'], yearBCE: 81, at: 30, kind: 'politics', title: 'Sulla’s settlers at Aleria', text: 'Settlers sent by the dictator Sulla take over Aleria, a town that was Greek nearly five hundred years ago. About twenty years earlier Gaius Marius put a colony of his own up the coast, at Mariana (Pliny, Natural History 3.80; Herodotus 1.165).', effects: { support: [2, 2, 1] } },
  { id: 'populonium-siege', places: ['aleria-81'], yearBCE: 81, at: 170, kind: 'war', title: 'No iron from Populonium', text: 'Men on Sulla’s lists have shut themselves up in Volaterrae, and Populonium is besieged as well. That is the port across from you, where the iron of Ilva is worked (Strabo 5.2.6).', effects: { closeRoutes: 40, support: [-1, -1, 0] } },
  { id: 'sulla-lays-down', places: ['aleria-81'], yearBCE: 79, at: 60, kind: 'politics', title: 'The dictator goes home', text: 'Sulla lays down his power and walks back from the forum like anybody else. A hundred and twenty thousand old soldiers have land and money from him, and would not like to see it questioned (Appian, Civil Wars 1.103–104).', effects: { support: [0, 1, 0] } },
  { id: 'lepidus-sardinia', places: ['aleria-81'], yearBCE: 77, at: 200, kind: 'war', title: 'A beaten army on the next island', text: 'Marcus Lepidus promised to give back the land that Sulla had taken. Driven from Rome, he has sailed to Sardinia with what is left of his army, and died there. Perperna is taking most of the men to Sertorius in Spain (Appian, Civil Wars 1.107).', effects: { closeRoutes: 30, support: [-3, -2, -1] } },
  { id: 'atilius-squadron', places: ['aleria-81'], yearBCE: 67, at: 100, kind: 'politics', title: 'The sea is shared out', text: 'Pompey cuts the sea into thirteen parts and gives each its ships and its commander. Publius Atilius and Lentulus Marcellinus have Sardinia, Corsica and the African shore (Plutarch, Pompey 26; Appian, Mithridatic Wars 95).', effects: { support: [1, 1, 0] } },
  { id: 'cotta-expelled', places: ['aleria-81'], yearBCE: 49, at: 70, kind: 'politics', title: 'The governor is thrown out', text: 'Caesar sends his legate Valerius to Sardinia with one legion. The people of Carales hear of it and throw the senate’s governor, Marcus Cotta, out of the town before Valerius has left Italy (Caesar, Civil War 1.30).', effects: { support: [1, -1, 0] } },
  { id: 'corsica-held', places: ['aleria-81'], yearBCE: 40, at: 260, kind: 'war', war: 'War with Sextus Pompeius', title: 'His captains hold the island', text: 'Sextus Pompeius’ captains hold Corsica as well as Sardinia, and merchants from the west no longer dare to sail past. At Rome there is hardly any bread (Appian, Civil Wars 5.67).', effects: { closeRoutes: 60, support: [-3, -2, -1] } },
  { id: 'equestris-founded', places: ['equestris-45'], yearBCE: 45, at: 30, kind: 'politics', title: 'Land for Caesar’s horsemen', text: 'Old horsemen of Caesar’s are given lots between the Jura and Lake Lemannus, on ground that was the Helvetii’s. The colony has his name and theirs: Colonia Iulia Equestris (Pliny, Natural History 4.106, and the town’s inscriptions).', effects: { support: [2, 2, 1] } },
  { id: 'gaul-stays-quiet', places: ['equestris-45'], yearBCE: 44, at: 26, kind: 'politics', title: 'Quiet on the Rhine', text: 'Caesar’s death is known on the Rhine. The Germans and their neighbours have sent to Aurelius, who commands there for Hirtius, to say that they will do as they are told. A friend of Caesar’s at Rome had given it twenty days before all Gaul rose (Cicero, Letters to Atticus 14.1, 14.9).', effects: { support: [1, 1, 0] } },
  { id: 'raurica-founded', places: ['equestris-45'], yearBCE: 44, at: 170, kind: 'politics', title: 'A colony on the Rhine', text: 'Lucius Munatius Plancus, who governs Gaul, founds a colony among the Raurici, where the Rhine turns north. That makes two in this country, with the Helvetii in between (CIL X 6087; Pliny, Natural History 4.106).', effects: { support: [1, 1, 0] } },
  { id: 'plancus-marches', places: ['equestris-45'], yearBCE: 43, at: 56, kind: 'war', title: 'Plancus crosses the Rhodanus', text: 'Plancus has taken his army over the Rhodanus and sent a thousand horse ahead from Vienna by the shorter road. He writes to Cicero that he marches for the senate, against Antony (Cicero, Letters to Friends 10.9).', effects: { closeRoutes: 30, support: [-1, -1, 0] } },
  { id: 'brutus-drachma', places: ['equestris-45'], yearBCE: 43, at: 95, kind: 'war', title: 'A drachma a man', text: 'Decimus Brutus has brought his army over the Alps from Mutina. The Salassi let him pass at a drachma a man. The road that comes down to your lake begins in the same valley (Strabo 4.6.7).', effects: { closeRoutes: 20, support: [-1, 0, 0] } },
  { id: 'lugdunum-below', places: ['equestris-45'], yearBCE: 43, at: 130, kind: 'politics', title: 'Another colony down the river', text: 'On the senate’s order Lepidus and Plancus found a town for the Romans whom the Allobroges drove out of Vienna. It stands where the Arar runs into the Rhodanus, four or five days below the lake (Cassius Dio 46.50).', effects: { support: [0, 1, 0] } },
  { id: 'brutus-killed', places: ['equestris-45'], yearBCE: 43, at: 195, kind: 'politics', title: 'The commander of the horse', text: 'Decimus Brutus has been killed beyond the Jura. He once commanded Caesar’s cavalry, and then helped to kill him. He was making for the Rhine in Gallic clothes when he was taken to a chief who owed him many kindnesses. The chief received him warmly, and wrote to Antony to ask what he should do (Appian, Civil Wars 3.97–98).', effects: { support: [1, 0, -1] } },
  { id: 'messalla-firewood', places: ['equestris-45'], yearBCE: 34, at: 290, kind: 'war', title: 'Firewood for Messalla', text: 'Valerius Messalla has been sent to put down the Salassi and is wintering beside them. They sell him his firewood (Strabo 4.6.7; Cassius Dio 49.38).', effects: { closeRoutes: 30 } },
  { id: 'popilian-road', places: ['muranum-132'], yearBCE: 132, at: 20, kind: 'politics', title: 'Seventy-four miles', text: 'The consul’s road has come over the pass. Seventy-four miles back he has put up a stone that counts the way from there: to Muranum, and on to Consentia, Vibo, the strait and Rhegium. It says that he made all the bridges, and that he was the first to make shepherds give way to ploughmen (CIL I² 638).', effects: { roads: true, support: [3, -2, 0] } },
  { id: 'eunus-taken', places: ['muranum-132'], yearBCE: 132, at: 170, kind: 'peace', title: 'The king and his cook', text: 'The war in Sicily is over. The other consul, Publius Rupilius, has taken Tauromenium and Henna, which the enslaved had held for years. Their king Eunus was found in a cave with four men: his cook, his baker, the man who rubbed him down in the bath, and the one who made him laugh at dinner (Diodorus 34/35.2.20–23).', effects: { support: [1, 2, 0] } },
  { id: 'land-board-stones', places: ['muranum-132'], yearBCE: 131, at: 120, kind: 'politics', title: 'Three names on a stone', text: 'The board of three is giving out public land in Lucania. Its boundary stones stand along the upper road, with the names of Gaius Gracchus, Appius Claudius and Publius Licinius on them. The surveyors who set them are two days away, or three (ILLRP 467 ff.; Plutarch, Tiberius Gracchus 21).', effects: { support: [3, -3, 0] } },
  { id: 'judge-gone', places: ['muranum-132'], yearBCE: 129, at: 90, kind: 'politics', title: 'The judge has gone to war', text: 'The allies have complained, and the quarrels over public land have been taken from the board of three and given to the consul Tuditanus. He has looked at them, and has marched against the Illyrians. Nobody brings the board a case any more, and it sits idle (Appian, Civil Wars 1.19).', effects: { support: [-3, 3, 0] } },
  { id: 'mounting-stones', places: ['muranum-132'], yearBCE: 123, at: 150, kind: 'politics', title: 'A step for riders', text: 'Gaius Gracchus is mending the roads. There is to be a pillar at every mile with the number on it, and at shorter distances a stone on either side, so that a rider can mount without anybody’s help. The children have found out what else they are good for (Plutarch, Gaius Gracchus 7).', effects: { roads: true, support: [2, 0, 0] } },
  { id: 'popillius-flees', places: ['muranum-132'], yearBCE: 123, at: 230, kind: 'politics', title: 'The builder of the road is gone', text: 'Publius Popillius has left Italy without waiting for his trial. As consul he had judged the friends of Tiberius Gracchus, and Gaius Gracchus has carried a law against anybody who banished citizens unheard (Plutarch, Gaius Gracchus 4; Cicero, On his House 82).', effects: { support: [2, -2, 0] } },
  { id: 'popillius-returns', places: ['muranum-132'], yearBCE: 120, at: 20, kind: 'politics', title: 'Popillius comes home', text: 'Gaius Gracchus is dead. The tribune Bestia has carried a law to bring Publius Popillius back from exile. His sons, who are hardly grown, had gone round Rome begging for it (Cicero, Brutus 128; To the Senate on his Return 37).', effects: { support: [-1, 2, 0] } },
  { id: 'roadside-villagers', places: ['muranum-132'], yearBCE: 111, at: 160, kind: 'politics', title: 'The villagers by the road', text: 'A law at Rome settles what is left of the public land, and most of it becomes the property of whoever has it. One clause is about villagers beside the roads of Italy to whom the board of three gave land. Nobody is to keep them from having the use of it (CIL I² 585, lines 11–13).', effects: { support: [3, 1, 0] } },
  { id: 'lamponius-grumentum', places: ['muranum-132'], yearBCE: 90, at: 110, kind: 'war', title: 'A Roman army shut up in Grumentum', text: 'Lucania is in arms with the other allies. Marcus Lamponius has killed eight hundred men of Licinius Crassus and driven the rest into Grumentum, three days from here (Appian, Civil Wars 1.41).', effects: { closeRoutes: 60, support: [-3, -2, 0] } },
  { id: 'forum-annii', places: ['muranum-132'], yearBCE: 73, at: 215, kind: 'war', title: 'At first light', text: 'The gladiators found a guide who knew the hills, and came by the Nares Lucanae to Forum Annii at first light, before the farmers had heard of them. It lies up this road, in the valley where the consul’s stone stands. Spartacus could not hold his people back that day or the night after it (Sallust, Histories 3.98).', effects: { closeRoutes: 40, support: [-4, -3, -1] } },
  { id: 'spartacus-below', places: ['muranum-132'], yearBCE: 72, at: 210, kind: 'war', title: 'Fires in the hills of Thurii', text: 'He has beaten both consuls and come south again. His people hold the hills round Thurii, a day’s walk below you, and then the town itself (Appian, Civil Wars 1.117). Herdsmen leave at night. Some of them take the sheep.', effects: { closeRoutes: 60, support: [-3, -5, -2] } },
  { id: 'tullius-farm', places: ['muranum-132'], yearBCE: 71, at: 60, kind: 'politics', title: 'Two neighbours in the plain', text: 'Marcus Tullius and Publius Fabius have been quarrelling over a square of land near Thurii. Towards dawn Fabius’ slaves came with arms, killed the people who were in the house on it, and pulled down the roof. Tullius has gone to law, and Marcus Cicero speaks for him (Cicero, For Tullius 14–22).', effects: { support: [-1, -2, 0] } },
  { id: 'cicero-passes', places: ['muranum-132'], yearBCE: 58, at: 30, kind: 'politics', title: 'A consular on the road', text: 'Marcus Cicero has gone by on his way south. A law has been carried against him, and nobody for hundreds of miles round Rome may take him in. He has written to a friend from the Nares Lucanae, a few days up the road, that he is too beaten down to write more (Cicero, Letters to Atticus 3.2, 3.4).', effects: { support: [0, -1, 0] } },
  { id: 'milo-herdsmen', places: ['muranum-132'], yearBCE: 48, at: 5, kind: 'war', title: 'Somebody is asking for herdsmen', text: 'Milo has come back from exile with what is left of his gladiators, and means to raise the herdsmen in the country of Thurii. He has opened the slave barracks on the farms. He is killed under a wall by a stone. His friend Caelius gets as far as Thurii, and is killed there (Caesar, Civil War 3.21–22).', effects: { closeRoutes: 20, support: [-1, -2, 0] } },
  { id: 'sextus-road', places: ['muranum-132'], yearBCE: 40, at: 150, kind: 'war', title: 'Shut at both ends', text: 'Sextus Pompeius has landed and lies before Thurii and Consentia, and his horsemen strip the country round them. The road is closed below you and ahead of you (Appian, Civil Wars 5.56, 5.58).', effects: { closeRoutes: 40, support: [-2, -2, -1] } },
  ...ERA,
  // Each town reads its entries in order of date; a later entry must not stand in front of an earlier one.
].sort((a, b) => b.yearBCE - a.yearBCE || a.at - b.at));
const ENTRIES = new Map([...CHRONICLE, ...LOCAL_CHRONICLE].map(e => [e.id, e]));
/** An entry of either chronicle by its id, or undefined. */
export const chronicleEntry = id => ENTRIES.get(id);
/**
 * Where the sources fix the season more closely than the older list does, a governed campaign follows them. Days run from
 * 1 March by the sun, so a battle of the years when the calendar was adrift stands where the sun had it: Pydna by the
 * eclipse of 21 June 168 (Livy 44.37), Pharsalus early in June 48, the Rubicon in the last weeks of 50.
 */
const SUN = Object.freeze({
  trebia: { at: 292 }, fabius: { at: 124 }, 'hasdrubal-siege': { at: 50 }, metaurus: { at: 112 }, pydna: { at: 112 }, aegates: { at: 12 }, arausio: { at: 216 }, rubicon: { yearBCE: 50, at: 265 }, pharsalus: { at: 98 }, actium: { at: 182 }, 'sextus-defeated': { at: 183 }, naulochus: { at: 183 },
  'colline-gate': { at: 241 }, 'boii-rise': { at: 104 }, 'junonia-omens': { at: 104 }, 'rubria-repealed': { at: 136 }, philippi: { at: 234 },
  // Crassus took half a year over it, from the autumn of 72 (Appian, Civil Wars 1.121).
  'spartacus-crushed': { at: 40 }, crassus: { at: 40 },
  // The colony was still Caesar’s own work: the news of it comes before that of his death, a fortnight into the campaign.
  'corinth-refounded': { at: 1 },
});
/** The day of the founding of the two towns that open on it (`opens` in towns.js): the news of it comes in the first week. In a campaign that opened in March, as those of earlier releases did, it stands where the older list has it. */
const FOUNDED = Object.freeze({ 'lugdunum-founded': 90, 'palma-founded': 210 });
/** What a town now settles for itself, and may settle otherwise than the record, is not also told as news. */
const OWN_STORY = Object.freeze({ 'placentia-218': ['placentia-sacked'], 'fregellae-209': ['fregellae-razed'], 'paestum-273': ['paestum-paterae', 'paestum-ships'], 'alba-fucens-303': ['alba-refuses', 'alba-punished'], 'sicily-agyrium': ['verres-trial'] });
/** Entries that earlier releases told on the day of the entry itself, and that their saves still date so. */
const FORMERLY = new Set(['corinth-refounded', 'hasdrubal-siege', 'metaurus', 'spartacus-crushed', 'crassus']);
const when = (e, late) => ({ yearBCE: e.yearBCE, at: late && FOUNDED[e.id] || e.at, ...SUN[e.id] }), byDate = late => (a, b) => when(b, late).yearBCE - when(a, late).yearBCE || when(a, late).at - when(b, late).at;
const localLists = new Map();
/** The dated entries of a campaign's own town, in the order in which it hears them. */
export function localChronicle(w) {
  const { scenario, constitutionRevision } = w.options, late = !!openingDay(w), key = `${scenario}/${constitutionRevision ?? ''}/${late}`; let list = localLists.get(key);
  if (!list) { list = LOCAL_CHRONICLE.filter(e => e.places.includes(scenario) && !(constitutionRevision && OWN_STORY[scenario]?.includes(e.id))); if (constitutionRevision) list.sort(byDate(late)); localLists.set(key, list); }
  return list;
}
/** When an entry happened, in days of this campaign, and how many days later or earlier the town hears of it. A governed town hears of everything as fast as a letter: from two to eight days. */
export function chronicleTiming(w, e, former = false) {
  const { yearBCE, at } = w.options.constitutionRevision && !(former && FORMERLY.has(e.id)) ? when(e, !!openingDay(w) !== former) : e, scheduledDay = (w.startYearBCE - yearBCE) * YEAR + at;
  if (w.options.constitutionRevision) return { scheduledDay, jitter: 2 + roll(w, 'news-travels', yearBCE * YEAR + at, 7) };
  return { scheduledDay, jitter: w.historyMode !== 'grounded' ? 0 : e.places ? roll(w, 'living-local-news', localChronicle(w).indexOf(e), 41) - 20 : roll(w, 'living-news', CHRONICLE.indexOf(e), 41) - 20 };
}
const hasLocal = w => w.options.chronicleRevision === CHRONICLE_REVISION;

export const HONOURS = Object.freeze([
  { id: 'benefactor', title: 'Public benefactor', text: 'Complete a public work you commissioned.', points: 1 },
  { id: 'harvest', title: 'Harvest home', text: 'Bring in the first harvest.', points: 1 },
  { id: 'year', title: 'A year in office', text: 'Govern for a full year.', points: 1 },
  { id: 'water', title: 'Fresh water', text: 'Keep two wells working.', points: 2 },
  { id: 'trade', title: 'Grain from afar', text: 'Import grain from a neighbour.', points: 1 },
  { id: 'plenty', title: 'A year without hunger', text: 'Every household eats through a whole year.', points: 3 },
  { id: 'growing', title: 'A growing town', text: 'Reach 600 residents.', points: 2 },
  { id: 'builders', title: 'Builders’ boom', text: 'Five private buildings completed.', points: 2 },
  { id: 'feast', title: 'Pietas', text: 'Hold a civic feast.', points: 1 },
  { id: 'loyal', title: 'Faithful ally', text: 'Supply the legions in time of war.', points: 2 },
  { id: 'concord', title: 'Concordia', text: 'Every faction’s support at 70 or more.', points: 3 },
  { id: 'treasury', title: 'A full chest', text: 'Hold 10,000 coins in the treasury.', points: 2 },
  { id: 'survivor', title: 'Through the storm', text: 'See a war through to peace.', points: 3 },
  { id: 'thriving', title: 'A thriving town', text: 'Reach 1,000 residents.', points: 4 },
  { id: 'decade', title: 'Ten years of office', text: 'Govern for ten years.', points: 4 },
]);
// Town deeds: three local honours per frontier campaign, scored only with the
// local chronicle. Each is tied to that town's recorded history.
export const DEEDS = Object.freeze([
  { id: 'cosa-eighteen', place: 'cosa-218', icon: 'military', title: 'Among the eighteen', text: 'Send grain to the legions twice. In 209 BCE Cosa was one of the eighteen colonies that kept faith (Livy 27.10).', points: 3, test: { served: 2 } },
  { id: 'cosa-portus', place: 'cosa-218', icon: 'amphora', title: 'Portus Cosanus', text: 'Bring 600 grain in by water and keep the landing in repair.', points: 3, test: { imported: 600, working: ['landing', 1] } },
  { id: 'cosa-refounded', place: 'cosa-218', icon: 'people', title: 'Refounded', text: 'Grow Cosa to 750 residents, as Rome’s thousand new settlers did in 197 BCE (Livy 33.24).', points: 4, test: { population: 750 } },
  { id: 'anxur-catch', place: 'tarracina-329', icon: 'fish', title: 'Both crews at work', text: 'Keep two fisheries working on the open shore.', points: 3, test: { working: ['fishery', 2] } },
  { id: 'anxur-boats', place: 'tarracina-329', icon: 'landing', title: 'Cargo over the sand', text: 'Bring in 500 grain and keep the landing working.', points: 3, test: { imported: 500, working: ['landing', 1] } },
  { id: 'anxur-households', place: 'tarracina-329', icon: 'people', title: 'A living from the lots', text: 'Keep household support at 70 or more at the end of three years.', points: 4, test: { day: 1080, support: [0, 70] } },
  { id: 'liris-lookout', place: 'fregellae-328', icon: 'tower', title: 'Both approaches watched', text: 'Keep two watchtowers working above the crossing.', points: 3, test: { working: ['tower', 2] } },
  { id: 'liris-seed', place: 'fregellae-328', icon: 'grain', title: 'Grain behind the lines', text: 'Gather 6,000 grain into the public stores.', points: 3, test: { grain: 6000 } },
  { id: 'liris-settlers', place: 'fregellae-328', icon: 'people', title: 'A foothold in the valley', text: 'Reach 650 residents and keep a market open.', points: 4, test: { population: 650, working: ['market', 1] } },
  { id: 'freg-sextilius', place: 'fregellae-209', icon: 'military', title: 'Sextilius’ promise', text: 'Send grain to the legions twice, as M. Sextilius pledged for the loyal colonies (Livy 27.10).', points: 3, test: { served: 2 } },
  { id: 'freg-granary', place: 'fregellae-209', icon: 'granary', title: 'Granary of the Liris', text: 'Hold 8,000 grain in the public granary.', points: 3, test: { grain: 8000 } },
  { id: 'freg-magnet', place: 'fregellae-209', icon: 'people', title: 'A magnet for migrants', text: 'Reach 900 residents. By 177 BCE four thousand Samnite and Paelignian families had moved to Fregellae (Livy 41.8).', points: 4, test: { population: 900 } },
  { id: 'alba-walls', place: 'alba-fucens-303', icon: 'tower', title: 'The polygonal circuit', text: 'Keep two watchtowers working. Alba’s walls of fitted polygonal blocks still run for some three kilometres.', points: 3, test: { working: ['tower', 2] } },
  { id: 'alba-flocks', place: 'alba-fucens-303', icon: 'sheep', title: 'Summer pastures', text: 'Keep two managed pastures working on the uplands above the lake.', points: 3, test: { working: ['pasture', 2] } },
  { id: 'alba-six-thousand', place: 'alba-fucens-303', icon: 'people', title: 'Six thousand colonists', text: 'Reach 800 residents. Rome enrolled six thousand settlers for Alba in 303 BCE (Livy 10.1).', points: 4, test: { population: 800 } },
  { id: 'paestum-temples', place: 'paestum-273', icon: 'temple', title: 'The old gods kept', text: 'Keep three temples working and the priests’ support at 75 for three years. The Greek temples of Poseidonia stayed in use under the colony.', points: 3, test: { day: 1080, working: ['temple', 3], support: [2, 75] } },
  { id: 'paestum-paterae', place: 'paestum-273', icon: 'coins', title: 'Golden bowls for Rome', text: 'Hold 6,000 coins. In 216 the Paestans sent golden bowls to the senate (Livy 22.36).', points: 3, test: { treasury: 6000 } },
  { id: 'paestum-ships', place: 'paestum-273', icon: 'harbor', title: 'Ships for the fleet', text: 'Send grain to the legions twice. In 210 BCE Paestum sent ships to escort supplies to Tarentum (Livy 26.39).', points: 3, test: { served: 2 } },
  { id: 'placentia-holds', place: 'placentia-218', icon: 'shield', title: 'The colony holds', text: 'Keep 500 residents through three years of war. Placentia held out against Hasdrubal in 207 BCE (Livy 27.39).', points: 4, test: { day: 1080, population: 500 } },
  { id: 'placentia-river', place: 'placentia-218', icon: 'landing', title: 'Grain up the Po', text: 'Bring 600 grain in by river and keep the landing in repair.', points: 3, test: { imported: 600, working: ['landing', 1] } },
  { id: 'placentia-refounded', place: 'placentia-218', icon: 'people', title: 'Colonists again', text: 'Reach 800 residents. New settlers were sent to Placentia and Cremona in 190 BCE (Livy 37.46–47).', points: 3, test: { population: 800 } },
  { id: 'brund-harbour', place: 'brundisium-244', icon: 'harbor', title: 'A harbour for fleets', text: 'Build a stone quay and bring in 800 grain by sea.', points: 3, test: { imported: 800, working: ['harbor', 1] } },
  { id: 'brund-eighteen', place: 'brundisium-244', icon: 'military', title: 'Among the eighteen', text: 'Send grain to the legions twice. Brundisium was one of the eighteen colonies that kept faith in 209 BCE (Livy 27.10).', points: 3, test: { served: 2 } },
  { id: 'brund-crossing', place: 'brundisium-244', icon: 'granary', title: 'Stores for the crossing', text: 'Hold 6,000 grain. In 200 BCE the consul’s army crossed to Macedonia from Brundisium (Livy 31.14).', points: 3, test: { grain: 6000 } },
  { id: 'aquileia-towers', place: 'aquileia-181', icon: 'tower', title: 'Watch on the Alps', text: 'Keep two watchtowers and a drill ground working on the northern march.', points: 3, test: { working: ['tower', 2], drill: ['barracks', 1] } },
  { id: 'aquileia-families', place: 'aquileia-181', icon: 'people', title: 'Fifteen hundred families', text: 'Reach 800 residents. In 169 BCE Rome added fifteen hundred families to Aquileia (Livy 43.17).', points: 4, test: { population: 800 } },
  { id: 'aquileia-river', place: 'aquileia-181', icon: 'landing', title: 'Port of the north', text: 'Bring 600 grain in by water and keep the landing in repair.', points: 3, test: { imported: 600, working: ['landing', 1] } },
  { id: 'tarraco-depot', place: 'tarraco-218', icon: 'granary', title: 'The army’s granary', text: 'Hold 8,000 grain for the legions in Spain.', points: 3, test: { grain: 8000 } },
  { id: 'tarraco-legions', place: 'tarraco-218', icon: 'military', title: 'Feed the Scipios', text: 'Send grain to the legions twice.', points: 3, test: { served: 2 } },
  { id: 'tarraco-trade', place: 'tarraco-218', icon: 'amphora', title: 'Iberian grain', text: 'Buy 800 grain from the neighbouring peoples and from overseas.', points: 3, test: { imported: 800 } },
  { id: 'puteoli-quay', place: 'puteoli-194', icon: 'harbor', title: 'A port of trade', text: 'Keep a stone quay and a warehouse working.', points: 3, test: { working: ['harbor', 1], store: ['warehouse', 1] } },
  { id: 'puteoli-wealth', place: 'puteoli-194', icon: 'coins', title: 'Little Delos', text: 'Hold 12,000 coins. Puteoli grew into Italy’s great port for the eastern trade.', points: 4, test: { treasury: 12000 } },
  { id: 'puteoli-growth', place: 'puteoli-194', icon: 'people', title: 'Beyond three hundred', text: 'Grow the settlement of three hundred colonists to 700 residents (Livy 34.45).', points: 3, test: { population: 700 } },
  { id: 'agy-ploughmen', place: 'sicily-agyrium', icon: 'farm', title: 'The ploughmen stay', text: 'Keep 150 tenant cultivators through Verres’s governorship, to 70 BCE. Cicero says Agyrium’s 250 farmers fell to 80 (Verrines 2.3.120).', points: 4 },
  { id: 'agy-heracles', place: 'sicily-agyrium', icon: 'temple', title: 'Heracles and Iolaus', text: 'Keep a temple standing and the priests’ support at 75. Diodorus describes Agyrium’s cults of Heracles and Iolaus (4.24).', points: 3 },
  { id: 'agy-frumentum', place: 'sicily-agyrium', icon: 'landing', title: 'The tithe to Syracuse', text: 'Deliver the full year’s grain remittance to Syracuse; it needs reserves, freight and an open route.', points: 3 },
]);
export const deedsFor = w => hasLocal(w) ? DEEDS.filter(d => d.place === w.options.scenario) : [];
const pct = (v, goal) => Math.max(0, Math.min(100, Math.floor(v * 100 / goal)));
const DEED_TESTS = Object.fromEntries(DEEDS.filter(d => d.test).map(d => [d.id, d.test]));
const workingCount = (w, type) => w.map.tiles.filter(t => t.building?.type === type && t.building.progress === 100 && (t.building.condition ?? 100) >= 25).length;
/** A deed's measures as [value, goal] pairs: residents, grain, coins, days, deliveries, imports, works and faction support. */
function deedMeasures(w, test) {
  const out = [];
  for (const [k, v] of Object.entries(test)) {
    if (Array.isArray(v)) out.push(typeof v[0] === 'string' ? [workingCount(w, v[0]), v[1]] : [w.factions[v[0]].support, v[1]]);
    else out.push([k === 'served' ? w.living?.served ?? 0 : k === 'imported' ? w.stats.imported : k === 'population' ? w.population : k === 'grain' ? w.grain : k === 'treasury' ? w.treasury : daysPlayed(w), v]);
  }
  return out;
}
/** Presentation-only progress toward a town deed, 0–100. */
export function deedProgress(w, id) {
  const L = w.living;
  if (L?.honours.some(h => h.id === id)) return 100;
  if (Object.hasOwn(DEED_TESTS, id)) return Math.min(...deedMeasures(w, DEED_TESTS[id]).map(([v, goal]) => pct(v, goal)));
  switch (id) {
    case 'agy-ploughmen': return w.cohorts[1].count >= 150 ? pct(daysPlayed(w), YEAR * 3) : 0;
    case 'agy-heracles': return pct(w.factions[2].support, 75);
    case 'agy-frumentum': { const d = provincialDuty(w); return pct(d.delivered, d.required); }
    default: return 0;
  }
}
/** What the annals of a town may set down: its own history and, where one man governs, the milestones of his rule. */
const honoursFor = w => w.constitution ? deedsFor(w) : [...HONOURS, ...deedsFor(w)];
const HONOUR_IDS = [...HONOURS, ...DEEDS].map(h => h.id);

const int = (n, min = 0, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(n) && n >= min && n <= max;
const dayOf = (w, e) => chronicleTiming(w, e).scheduledDay;

export function createLiving(w) {
  evidenceProfileOf(w);
  const p = w.population;
  const children = Math.floor(p * 35 / 100), elders = Math.floor(p * 7 / 100);
  return {
    ages: [children, p - children - elders, elders],
    acc: { birth: [0, 0, 0, 0], death: [0, 0, 0, 0], age: [0, 0] },
    tally: { births: 0, deaths: 0, arrivals: 0, departures: 0, minFood: 100, startPopulation: p, startTreasury: w.treasury },
    years: [],
    war: warAt(w),
    warStart: w.day,
    wars: 0,
    served: 0,
    tributum: true,
    news: past(w, CHRONICLE),
    honours: [],
    ...(hasLocal(w) ? { local: past(w, localChronicle(w)) } : {}),
  };
}
/** How many entries of a list are dated before the campaign opens: they are history by then, and no news. */
function past(w, list) { const i = list.findIndex(e => dayOf(w, e) >= w.day); return i < 0 ? list.length : i; }
/** Brundisium was founded in the twentieth year of the war for Sicily, and its own annals begin after that. */
const BEGUN_BEFORE = Object.freeze({ 'brundisium-244': 'First Punic War' });
/** The war that is on when a campaign opens: the last that history had begun, unless that has ended. */
function warAt(w) {
  if (w.historyMode === 'counterfactual') return null; if (!w.options.era && Object.hasOwn(BEGUN_BEFORE, w.options.scenario)) return BEGUN_BEFORE[w.options.scenario];
  const told = [CHRONICLE, ...(hasLocal(w) ? [localChronicle(w)] : [])].flatMap(list => list.slice(0, past(w, list))).filter(e => e.war !== undefined);
  return told.reduce((last, e) => last && dayOf(w, e) < dayOf(w, last) ? last : e, null)?.war ?? null;
}

/** Labour pool from the age structure: adults plus a share of older children. */
export function livingLabor(w) {
  const [children, adults] = w.living.ages;
  // Farm hands walk in from the near districts.
  let nearby=0;
  if(w.country)for(const d of w.country)if(d.daysFromTown<2)nearby+=d.men;
  return economy.workforce(children,adults,nearby);
}

let reconciled;
function reconcileAges(L, population) {
  const ages=L.ages, ptr=economy.reconcile_ages(population,ages[0],ages[1],ages[2]);
  if(!ptr)return;
  reconciled ??= new Float64Array(economy.memory.buffer,ptr,3);
  ages[0]=reconciled[0];ages[1]=reconciled[1];ages[2]=reconciled[2];
}

import {familyChanges} from './residents.js';
import { drawn } from './polity/regard.js';
import { recordOf } from './polity/state.js';
function demography(w, ctx) {
  const L = w.living, month = Math.floor((w.day % YEAR) / 30), season = DEATH_SEASON[month];
  let births = 0, deaths = 0;
  for (const c of w.cohorts) {
    if (c.count <= 0) continue;
    let birthBp = 400;
    if (c.food < 85) birthBp = Math.floor(birthBp * Math.max(20, c.food) / 85);
    if (c.health < 60) birthBp = Math.floor(birthBp * 8 / 10);
    if (w.activeLevy > 0) birthBp = Math.floor(birthBp * 93 / 100);
    let deathBp = c.id === 3 ? 280 : 325;
    deathBp = Math.floor(deathBp * season / 10000);
    if (c.food < 85) deathBp = Math.floor(deathBp * (60 + 85 - c.food) / 60);
    if (c.health < 70) deathBp = Math.floor(deathBp * (70 + 70 - c.health) / 70);
    L.acc.birth[c.id] += c.count * birthBp;
    L.acc.death[c.id] += c.count * deathBp;
    const b = Math.floor(L.acc.birth[c.id] / B), d = Math.min(c.count - 1, Math.floor(L.acc.death[c.id] / B));
    L.acc.birth[c.id] -= b * B;
    L.acc.death[c.id] = Math.max(0, L.acc.death[c.id] - Math.floor(L.acc.death[c.id] / B) * B);
    familyChanges(w,c.id,b,Math.max(0,d));
    c.count += b - Math.max(0, d);
    births += b; deaths += Math.max(0, d);
  }
  // Births join the children; deaths are shared by size and relative risk
  // (infants and the old die most often).
  L.ages[0] += births;
  const risk = [14, 7, 30].map((r, i) => L.ages[i] * r), total = risk[0] + risk[1] + risk[2];
  let remaining = deaths;
  for (const i of [2, 0]) {
    const n = Math.min(L.ages[i], remaining, total ? Math.round(deaths * risk[i] / total) : 0);
    L.ages[i] -= n; remaining -= n;
  }
  for (const i of [1, 0, 2]) { const n = Math.min(L.ages[i], remaining); L.ages[i] -= n; remaining -= n; }
  // Ageing: about 15 years of childhood, 45 of adulthood.
  L.acc.age[0] += L.ages[0];
  L.acc.age[1] += L.ages[1];
  const grow = Math.min(L.ages[0], Math.floor(L.acc.age[0] / 180)), old = Math.min(L.ages[1], Math.floor(L.acc.age[1] / 540));
  L.acc.age[0] -= Math.floor(L.acc.age[0] / 180) * 180;
  L.acc.age[1] -= Math.floor(L.acc.age[1] / 540) * 540;
  L.ages[0] -= grow; L.ages[1] += grow - old; L.ages[2] += old;
  L.tally.births += births; L.tally.deaths += deaths;
  ctx.refresh();
}

/** Coins a newcomer brings, by cohort. */
const BROUGHT = [30, 60, 90];
function migration(w, ctx) {
  const L = w.living, food = Math.min(...w.cohorts.map(c => c.food));
  const room = w.housing - w.population;
  // Newcomers follow bread: they come while the granaries and farms hold half a year's grain for the town and the last
  // harvest and carryover can cover a year of meals. Legacy games require a surplus harvest.
  const stored = w.grain + w.estates.reduce((n, e) => n + e.grain, 0);
  // They come in parties, once a season.
  if (Math.floor(w.day / 30) % 3 === 0 && room > 4 && food >= 80 && w.health >= 60 && stored >= w.population * 18 && (w.stats.lastHarvest ?? 0) >= harvestNeeded(w, stored)) {
    // Word of a well-run town travels: every ten points of goodwill above or below the middle moves the rate a point.
    const repute = Math.floor((w.factions.reduce((n, f) => n + f.support, 0) / w.factions.length - 50) / 10);
    const rate = Math.max(0, 1 + roll(w, 'living-migration', w.day, 3) + (L.war ? 2 : 0) + repute);
    const arrivals = Math.min(room - 2, Math.max(w.constitution ? 0 : 1, Math.floor(w.population * rate * (districtSize(w) ? 8 : 3) * drawn(w) / 100000)));
    if (!arrivals) return;
    const shares = [Math.ceil(arrivals * 60 / 100), Math.floor(arrivals * 20 / 100)];
    shares.push(arrivals - shares[0] - shares[1]);
    for (const [i, n] of shares.entries()) {
      // Half the working and trading newcomers are outsiders who settle as resident foreigners (incolae), not citizens.
      const incolae = legalPopulations(w) && i !== 1 ? w.society.groups.find(g => g.cohort === i && g.citizenship === 'peregrine') : null, foreign = incolae ? Math.floor(n / 2) : 0;
      if (foreign) for (const x of [incolae, w.society.aggregate.find(a => a.id === i)]) { x.count += foreign; x.wealth += foreign * BROUGHT[i]; }
      w.cohorts[i].count += n;
      w.cohorts[i].wealth += n * BROUGHT[i];
    }
    L.ages[1] += arrivals - Math.floor(arrivals / 4);
    L.ages[0] += Math.floor(arrivals / 4);
    L.tally.arrivals += arrivals;
    ctx.refresh();
  }
}

function applyEffects(w, ctx, effects = {}) {
  if (effects.support) for (const [i, d] of effects.support.entries()) if (w.factions[i]) w.factions[i].support = clamp(w.factions[i].support + d, 0, 100);
  if (effects.closeRoutes) {
    const defs = getBuildings(w), works = worksCount(w, k => defs[k]?.role), days = works.tower ? closureDays(effects.closeRoutes, works) : effects.closeRoutes;
    for (const r of w.routes) if (r.type === 'road' && roll(w, 'living-route', w.day * 8 + r.id, 3) === 0) r.closedUntil = Math.max(r.closedUntil, w.day + days);
  }
  if (effects.roads) for (const r of w.routes) if (r.type === 'road') r.capacity += 60;
  if (effects.endTributum) w.living.tributum = false;
  if (effects.seas) for (const r of w.routes) if (r.type === 'sea' || r.type === 'river') r.capacity += 100;
}

/** A campaign saved before the news had its days by the sun: reports that carry another day than the one now known are dropped, and what is past by now counts as told. */
export function redateNews(w, valid) {
  if (!w.living || w.historyMode === 'counterfactual') return; const L = w.living;
  w.events = w.events.filter(e => !Object.hasOwn(e, 'provenance') || valid(e));
  for (const [list, mark] of [[CHRONICLE, 'news'], ...(hasLocal(w) ? [[localChronicle(w), 'local']] : [])]) for (; L[mark] < list.length; L[mark]++) {
    const e = list[L[mark]], { scheduledDay, jitter } = chronicleTiming(w, e); if (scheduledDay + jitter > w.day) break;
    if (e.war && !L.war) { L.war = e.war; L.warStart = w.day; } else if (e.war === null && L.war) { L.war = null; L.wars++; }
  }
}
/** Tells what has happened by today, first of the world and then of the town. */
export function chronicle(w, ctx) {
  if (w.historyMode === 'counterfactual') return;
  tell(w, ctx, CHRONICLE, 'news'); if (hasLocal(w)) tell(w, ctx, localChronicle(w), 'local');
}
function tell(w, ctx, list, mark) {
  const L = w.living;
  while (L[mark] < list.length) {
    const e = list[L[mark]], { scheduledDay, jitter } = chronicleTiming(w, e); if (scheduledDay + jitter > w.day) return;
    L[mark]++;
    if (e.war && !L.war) { L.war = e.war; L.warStart = w.day; } else if (e.war === null && L.war) { L.war = null; L.wars++; }
    applyEffects(w, ctx, e.effects);
    // Only the evidence profile adds a fifth argument, which the report keeps.
    const provenance = chronicleReportProvenance(w, e, scheduledDay, jitter);
    ctx.report('politics', e.title, e.text, e.kind === 'war' ? 'significant' : 'info', ...(provenance ? [provenance] : []));
    if (e.petition) offer(w, ctx, e.petition);
  }
}

/** The tributum was a tax on Roman citizens, not raised between 167 and 43 (Cicero, On Duties 2.76; Plutarch, Aemilius 38). A Latin colony or an ally pays its own soldiers, and a garrison is fed, not taxed. */
const taxed = w => { if (!w.constitution) return true; const year = w.startYearBCE - Math.floor(w.day / YEAR); return recordOf(w).status === 'roman-colony' && (year > 167 || year <= 43); };
function offer(w, ctx, kind) {
  const { choice } = ctx;
  if (kind === 'requisition') ctx.addDecision('requisition', 'The legions need grain', `Commissaries ask the town for grain${w.living.war ? ` for the ${w.living.war}` : ''}. Supply is not compulsory, but loyalty is remembered in Rome.`, [
    choice('supply', 'Send grain · 300', 'The public reserve ships 300 grain to the army. Landed families and Rome approve.'),
    choice('plead', 'Plead poverty', 'Keep the grain. Landed families think the town shirks its duty.'),
  ], 60);
  else if (kind === 'tributum' && w.living.tributum && taxed(w)) ctx.addDecision('tributum', 'The tributum is due', 'Rome levies its war tax on citizens according to their census rating.', [
    choice('collect', 'Collect from households', 'Each household group pays a twentieth of its wealth. Common households resent it.'),
    choice('treasury', 'Pay from the treasury · 250', 'The town pays on its citizens’ behalf. Popular, but expensive.'),
  ], 60);
  else if (kind === 'frumentum') ctx.addDecision('frumentum', 'The governor orders grain', 'The praetor buys grain from the town at the official price, below what the market pays.', [
    choice('deliver', 'Deliver 250 grain', 'The reserve ships 250 grain to Syracuse and the town receives 150 coins. Landholders and Rome approve.'),
    choice('appeal', 'Appeal to patrons in Rome', 'Keep the grain and seek protection. Landholders fear the governor; common households approve.'),
  ], 60);
  else if (kind === 'colonists') ctx.addDecision('colonists', 'Settlers ask for a place', 'Families with a land grant and a little money ask to join the town.', [
    choice('welcome', 'Welcome forty settlers', 'Needs room for them in the town’s housing. More hands, more mouths.'),
    choice('decline', 'Send them on', 'No change.'),
  ], 60);
}

/** Validation of a living petition choice; null when allowed. */
export function livingDecisionIssue(w, d, c) {
  if (d.kind === 'requisition' && c === 'supply' && w.grain < 300) return { ok: false, code: 'GRAIN', message: 'Sending grain requires 300 in the public reserve.' };
  if (d.kind === 'tributum' && c === 'treasury' && (!w.authority.spend || w.treasury < 250)) return { ok: false, code: 'FUNDS', message: 'Paying the tributum requires 250 coins and spending authority.' };
  if (d.kind === 'frumentum' && c === 'deliver' && w.grain < 250) return { ok: false, code: 'GRAIN', message: 'Delivering grain requires 250 in the public reserve.' };
  if (d.kind === 'colonists' && c === 'welcome' && w.population + 40 > w.housing + 10) return { ok: false, code: 'HOUSING', message: 'There is no room for forty more residents. Build roads so owners can add housing.' };
  return null;
}

export function resolveLivingDecision(w, d, c, ctx) {
  const L = w.living;
  if (d.kind === 'requisition') {
    if (c === 'supply') {
      w.grain -= 300; w.stats.grainLedger.aid += 300; w.stats.grainExported += 300;
      w.factions[1].support = clamp(w.factions[1].support + 4, 0, 100);
      if (L) L.served++;
    } else w.factions[1].support = clamp(w.factions[1].support - 6, 0, 100);
  } else if (d.kind === 'tributum') {
    if (c === 'collect') {
      for (const g of w.cohorts) g.wealth -= Math.floor(g.wealth / 20);
      w.factions[0].support = clamp(w.factions[0].support - 6, 0, 100);
    } else {
      w.treasury -= 250;
      w.factions[0].support = clamp(w.factions[0].support + 2, 0, 100);
    }
  } else if (d.kind === 'frumentum') {
    // Grain bought by the governor at the official price (Cicero, Verrines 2.3.163): paid, but below market.
    if (c === 'deliver') {
      w.grain -= 250; w.stats.grainLedger.aid += 250; w.stats.grainExported += 250; w.treasury += 150;
      w.factions[1].support = clamp(w.factions[1].support + 3, 0, 100);
    } else {
      w.factions[1].support = clamp(w.factions[1].support - 3, 0, 100);
      w.factions[0].support = clamp(w.factions[0].support + 2, 0, 100);
    }
  } else if (d.kind === 'colonists' && c === 'welcome') {
    w.cohorts[1].count += 25; w.cohorts[1].wealth += 25 * 80;
    w.cohorts[0].count += 15; w.cohorts[0].wealth += 15 * 30;
    if (L) { L.ages[1] += 30; L.ages[0] += 10; L.tally.arrivals += 40; }
    ctx.refresh();
  }
}

function earned(w, id) {
  const L = w.living;
  if (Object.hasOwn(DEED_TESTS, id)) return deedMeasures(w, DEED_TESTS[id]).every(([v, goal]) => v >= goal);
  switch (id) {
    case 'benefactor': return w.journal.some(j => j.command?.type === 'build' && w.map.tiles[j.command.tile]?.building?.progress === 100);
    case 'harvest': return w.stats.harvestHistory.length > 0;
    case 'year': return daysPlayed(w) >= YEAR && termsHeld(w) >= 1;
    case 'water': return w.map.tiles.filter(t => t.building?.type === 'well' && t.building.progress === 100 && (t.building.condition ?? 100) >= 25).length >= 2;
    case 'trade': return w.stats.imported > 0;
    case 'plenty': return L.years.some(y => y.minFood >= 85);
    case 'growing': return w.population >= 600;
    case 'builders': return w.stats.privateBuildings >= 5;
    case 'feast': return w.lastFestival > 0;
    case 'loyal': return L.served > 0;
    case 'concord': return w.factions.every(f => f.support >= 70);
    case 'treasury': return w.treasury >= 10000;
    case 'survivor': return L.wars > 0;
    case 'thriving': return w.population >= 1000;
    case 'decade': return daysPlayed(w) >= YEAR * 10 && termsHeld(w) >= 5;
    case 'agy-ploughmen': return daysPlayed(w) >= YEAR * 3 && w.cohorts[1].count >= 150;
    case 'agy-heracles': return w.factions[2].support >= 75 && w.map.tiles.some(t => t.building?.type === 'temple' && t.building.progress === 100 && (t.building.condition ?? 100) >= 25);
    case 'agy-frumentum': { const d = provincialDuty(w); return d.delivered >= d.required; }
    default: return false;
  }
}

function honours(w, ctx) {
  const L = w.living;
  for (const h of honoursFor(w)) if (!L.honours.some(x => x.id === h.id) && earned(w, h.id)) {
    L.honours.push({ id: h.id, day: w.day });
    ctx.report('administration', `${h.place ? 'Deed' : 'Honour'}: ${h.title}`, h.text, 'significant');
  }
}

function census(w, ctx) {
  const L = w.living, t = L.tally;
  t.minFood = Math.min(t.minFood, ...w.cohorts.map(c => c.food));
  if (w.day % YEAR !== 0 || w.day === 0) return;
  const harvest = w.stats.harvestHistory.at(-1);
  L.years.push({
    year: w.day / YEAR, births: t.births, deaths: t.deaths, arrivals: t.arrivals, departures: Math.max(0, t.startPopulation + t.births + t.arrivals - t.deaths - w.population),
    population: w.population, startPopulation: t.startPopulation,
    treasury: w.treasury, startTreasury: t.startTreasury,
    harvest: harvest && harvest.day > w.day - YEAR ? harvest.quantity : 0,
    minFood: t.minFood, war: L.war,
  });
  if (L.years.length > 60) L.years.shift();
  ctx.report('population', 'The year’s reckoning', `${t.births} born, ${t.deaths} died, ${t.arrivals} settled. ${w.population} residents.`);
  L.tally = { births: 0, deaths: 0, arrivals: 0, departures: 0, minFood: 100, startPopulation: w.population, startTreasury: w.treasury };
}

function wartime(w, ctx) {
  if (!w.living.war) return;
  // A war rarely leaves a town alone for long; one petition at a time is gated by addDecision.
  // Sicilians were not Roman citizens and paid no tributum: with the local chronicle,
  // a Sicilian town is asked for purchased grain (frumentum) instead.
  if (roll(w, 'living-war', w.day, 8)) return;
  const spare = hasLocal(w) && sicilian(w) ? 'frumentum' : 'tributum';
  offer(w, ctx, roll(w, 'living-war-kind', w.day, 2) || spare === 'tributum' && !taxed(w) ? 'requisition' : spare);
}

/** Monthly step. ctx: {report, refresh, addDecision, choice}. */
export function monthlyLiving(w, ctx) {
  demography(w, ctx);
  migration(w, ctx);
  reconcileAges(w.living, w.population);
  if (!w.options.constitutionRevision) chronicle(w, ctx);    // a governed town hears of things on the day (closeDay)
  wartime(w, ctx);
  census(w, ctx);
  honours(w, ctx);
  reconcileAges(w.living, w.population);
}

/** Keep the age structure consistent when other systems change cohort counts. */
export function syncLiving(w) { if (w.living) reconcileAges(w.living, w.population); }

export const LIVING_PETITIONS = { requisition: ['supply', 'plead'], tributum: ['collect', 'treasury'], colonists: ['welcome', 'decline'], frumentum: ['deliver', 'appeal'] };

export function validateLiving(w, requireState) {
  evidenceProfileOf(w);
  const L = w.living;
  if (w.options.rules !== LIVING_RULES) { requireState(L === undefined, 'living state without living rules'); return; }
  const keys = 'ages acc tally years war warStart wars served tributum news honours' + (hasLocal(w) ? ' local' : '');
  requireState(L && typeof L === 'object' && Object.keys(L).sort().join(' ') === keys.split(' ').sort().join(' '), 'living record');
  requireState(Array.isArray(L.ages) && L.ages.length === 3 && L.ages.every(n => int(n)) && L.ages[0] + L.ages[1] + L.ages[2] === w.population, 'living age structure');
  requireState(L.acc && Array.isArray(L.acc.birth) && L.acc.birth.length === 4 && L.acc.birth.every(n => int(n, 0, B * 1000)) && Array.isArray(L.acc.death) && L.acc.death.length === 4 && L.acc.death.every(n => int(n, 0, B * 1000)) && Array.isArray(L.acc.age) && L.acc.age.length === 2 && L.acc.age.every(n => int(n)), 'living accumulators');
  requireState(L.tally && ['births', 'deaths', 'arrivals', 'departures', 'minFood', 'startPopulation', 'startTreasury'].every(k => int(L.tally[k])) && Object.keys(L.tally).length === 7, 'living tally');
  requireState(Array.isArray(L.years) && L.years.length <= 60 && L.years.every(y => y && int(y.year, 1) && int(y.population) && int(y.births) && int(y.deaths)), 'living census years');
  requireState((L.war === null || typeof L.war === 'string') && int(L.warStart) && int(L.wars) && int(L.served) && typeof L.tributum === 'boolean' && int(L.news, 0, CHRONICLE.length), 'living war state');
  if (hasLocal(w)) requireState(int(L.local, 0, localChronicle(w).length), 'living local chronicle');
  requireState(Array.isArray(L.honours) && L.honours.every(h => HONOUR_IDS.includes(h.id) && (!DEEDS.some(d => d.id === h.id) || deedsFor(w).some(d => d.id === h.id)) && int(h.day, 0, w.day)) && new Set(L.honours.map(h => h.id)).size === L.honours.length, 'living honours');
}

export const honourOf = id => HONOURS.find(x => x.id === id) || DEEDS.find(x => x.id === id);
// The two honours for office keep their old wording (a chronicle entry quotes it, and older rules are frozen with it);
// to govern is to hold the magistracy, so where it is elected a year in office is one won and ten years are five.
/** Magistracies the men of your house have won (and decorations counted with them); where no house is kept the office is yours throughout. */
const termsHeld = w => w.settlement?.realm?.house?.members.reduce((sum, m) => sum + m.terms, 0) ?? Infinity;
export const dignitas = w => (w.living?.honours || []).reduce((s, h) => s + (honourOf(h.id)?.points || 0), 0);
