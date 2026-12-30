// What the sources say befell the neighbouring towns: sieges, sacks and raids, by the year BCE and the day of the year (the season is the
// historian's; the day within it is only a peg to hang it on). `ends` is how it ended; `lost` is how long the enemy held the town.
// Nothing else ever besieges a neighbour: a town that no source calls besieged is not.
const e = (town, year, day, days, kind, ends, lost, foe, text, source) => Object.freeze({ town, year, day, days, kind, ends, lost, foe, text, source });
export const SIEGES = Object.freeze([
  e('Mutina', 218, 130, 60, 'siege', 'held', 0, 'the Boii', 'The Boii have risen at the news that Hannibal is on the march. The commissioners sent to divide the land have shut themselves up in Mutina.', 'Livy 21.25'),
  e('Clastidium', 218, 320, 6, 'siege', 'taken', 7200, 'Hannibal’s army', 'Hannibal is before Clastidium, where the Roman grain is stored. The commander there is Dasius of Brundisium.', 'Livy 21.48; Polybius 3.69'),
  e('Nuceria', 216, 270, 25, 'siege', 'taken', 720, 'Hannibal’s army', 'Hannibal has shut in Nuceria and means to have it by hunger.', 'Livy 23.15'),
  e('Neapolis', 216, 235, 12, 'raid', 'held', 0, 'Hannibal’s army', 'Hannibal wants a harbour and has ridden up to Neapolis. The sight of the walls has turned him away.', 'Livy 23.1'),
  e('Hibera', 216, 200, 60, 'siege', 'held', 0, 'the army of the two Scipios', 'The Scipios have crossed the Ebro and sat down before Hibera, the richest town of the country and Carthage’s friend.', 'Livy 23.28'),
  e('Cumae', 215, 130, 40, 'siege', 'held', 0, 'Hannibal’s army', 'Hannibal has brought up a tower against Cumae. The consul Gracchus is inside.', 'Livy 23.36–37'),
  e('Apollonia', 214, 210, 25, 'siege', 'held', 0, 'King Philip', 'Philip of Macedon has come up the Aous with light ships and is before Apollonia.', 'Livy 24.40'),
  e('Tarentum', 212, 40, 5, 'siege', 'taken', 1080, 'Hannibal’s army', 'Young men of Tarentum have let Hannibal in by night. The Roman garrison holds the citadel.', 'Livy 25.8–11; Polybius 8.24–34'),
  e('Cremona', 200, 160, 50, 'siege', 'held', 0, 'the Gauls under Hamilcar', 'The Gauls under Hamilcar have sacked and burned Placentia and crossed the Po. Cremona has shut its gates in time.', 'Livy 31.10, 21'),
  e('Clastidium', 197, 200, 15, 'siege', 'taken', 180, 'the consul Minucius', 'The consul Quintus Minucius is burning his way through Liguria. Clastidium is next.', 'Livy 32.29–31'),
  e('Emporiae', 195, 130, 60, 'siege', 'held', 0, 'the Spaniards in arms', 'The tribes round Emporiae are in arms. The consul Cato has landed and camps beside the town.', 'Livy 34.8–16'),
  e('Mutina', 177, 280, 10, 'siege', 'taken', 210, 'the Ligurians', 'The Ligurians have come down on Mutina by surprise.', 'Livy 41.14, 16'),
  e('Tolosa', 106, 200, 15, 'siege', 'taken', 60, 'the consul Caepio', 'Tolosa had gone over to the Cimbri. The consul Quintus Caepio has been let in by night, and the gold of the temples is being carted out.', 'Strabo 4.1.13; Dio fr. 90'),
  e('Grumentum', 90, 110, 40, 'siege', 'taken', 240, 'Marcus Lamponius', 'What is left of Licinius Crassus’ men has fled into Grumentum, and Marcus Lamponius has shut them in.', 'Appian, Civil Wars 1.41; Florus 2.6'),
  e('Carsioli', 90, 140, 10, 'siege', 'taken', 240, 'the allies in arms', 'The allies are before Carsioli with ladders and fire. It has stood by Rome, like you.', 'Florus 2.6'),
  e('Neapolis', 82, 220, 5, 'siege', 'taken', 60, 'Sulla’s soldiers', 'Sulla’s men have been let into Neapolis by night through treachery and are killing whom they find.', 'Appian, Civil Wars 1.89'),
  e('Ebusus', 81, 200, 20, 'siege', 'taken', 40, 'Sertorius and the pirates', 'Sertorius has landed on the island with Cilician pirates and overpowered the garrison.', 'Plutarch, Sertorius 7'),
  e('Tingis', 81, 260, 40, 'siege', 'taken', 60, 'Sertorius', 'Sertorius is besieging Ascalis in Tingis.', 'Plutarch, Sertorius 9'),
  e('Syracuse', 71, 170, 8, 'raid', 'held', 0, 'the pirate Heracleo', 'The pirate Heracleo has burned the governor’s fleet on the beach at Helorus and rowed into the Great Harbour of Syracuse to look about him.', 'Cicero, Verrines 2.5.91–100'),
  e('Tergeste', 52, 170, 6, 'raid', 'held', 0, 'the Iapydes', 'Men from the mountains have raided Tergeste and plundered it.', 'Caesar, Gallic War 8.24'),
  e('Massalia', 49, 110, 150, 'siege', 'taken', 60, 'Caesar’s army under Trebonius', 'Massalia has shut its gates on Caesar. Trebonius is building towers and a ramp before the walls, and Decimus Brutus holds the sea.', 'Caesar, Civil War 1.34–36, 2.1–22'),
  e('Ilerda', 49, 160, 45, 'siege', 'held', 0, 'Caesar’s army', 'Caesar is camped before Ilerda, where Afranius and Petreius hold the bridge.', 'Caesar, Civil War 1.38–87'),
  e('Utica', 49, 220, 12, 'siege', 'held', 0, 'Curio', 'Curio has landed for Caesar and drawn his lines round Utica.', 'Caesar, Civil War 2.36–37'),
  e('Corduba', 45, 70, 10, 'siege', 'taken', 60, 'Caesar’s army', 'Caesar has come from Munda to Corduba, and those inside have set it alight.', 'Spanish War 33–34'),
  e('Apollonia', 43, 14, 16, 'siege', 'taken', 40, 'Marcus Brutus', 'Gaius Antonius has thrown himself into Apollonia. Brutus has walled him in, and the soldiers on both sides are talking to one another.', 'Dio 47.21; Plutarch, Brutus 26'),
  e('Carales', 40, 140, 25, 'siege', 'taken', 60, 'Menodorus', 'Those who got away from the battle have shut themselves up in Carales, and Menodorus is before the walls.', 'Dio 48.30'),
  e('Consentia', 40, 150, 50, 'siege', 'held', 0, 'Sextus Pompeius', 'Sextus Pompeius lies before Consentia, and his horsemen strip the country round it.', 'Appian, Civil Wars 5.56, 5.58'),
  e('Heraclea Pontica', 31, 100, 4, 'raid', 'held', 0, 'Adiatorix the Galatian', 'Adiatorix has attacked the Roman settlers of Heraclea by night and killed them. He says that Antony allowed it.', 'Strabo 12.3.6'),
  e('Patrae', 31, 200, 5, 'siege', 'taken', 60, 'Agrippa', 'Agrippa has beaten Antony’s ships off Patrae and taken the town.', 'Dio 50.13; Velleius 2.84')
]);
const YEAR = 360;
/** What begins at a neighbour on this very day. */
export const siegeOn = (w, name) => { const year = w.startYearBCE - Math.floor(w.day / YEAR); return SIEGES.find(s => s.town === name && s.year === year && (w.constitution && BEFORE_TREBIA === s ? 274 : s.day) === w.day % YEAR); };
/** Clastidium was betrayed before the battle on the Trebia, not after it (Polybius 3.69; Livy 21.48). */
const BEFORE_TREBIA = SIEGES.find(s => s.town === 'Clastidium' && s.year === 218);
