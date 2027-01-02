// The great ports beyond the neighbours: what they sell and seek, and the years in which no Roman ship may put in.
import { OSTIA } from './seaways.js';
import { sailingDays } from './sea-lanes.js';
import { TOWNS } from './towns.js';

// The foundation campaigns open before the later wars, provincial
// governments and royal trade networks described in the port gazetteer.
export const earlyPortNotes = Object.freeze({
  Massalia: 'The Phocaean port lies east of the Rhône mouths. Tin changes hands on the long journey south through Gaul.',
  Carthage: 'Rome’s treaty allows a Roman to trade in the city itself. Different terms hold along the African coast (Polybius 3.24).',
  Syracuse: 'Grain comes down from the Sicilian interior to the Great Harbour. Shipwrights need timber and iron.',
  Tarentum: 'The Greek city of Taras lies between two seas. Dyers along the sheltered shore work with wool and purple shellfish.',
});

const emporium = (name, at, via, offers, seeks, closed, note) => ({ name, at, via, offers, seeks, closed, note,
  days: Object.freeze({ default: sailingDays(OSTIA, { at, via }), ...Object.fromEntries(Object.entries(TOWNS).filter(([, t]) => t.harbour).map(([id, t]) => [id, sailingDays(t.harbour, { at, via })])) }) });
/**
 * Distant markets reached only by sea. `closed` lists spans of years BCE when no Roman ship may put in: a war with the
 * city or its masters, a siege, a sack. `days` is the passage one way from each town's harbour by the sea lanes.
 */
export const EMPORIA = Object.freeze([
  emporium('Massalia', [5.37, 43.3], ['lion'], ['tin', 'wine'], ['oil', 'arms', 'finecloth'], [[49, 49]], 'Rome’s old Greek ally near the mouth of the Rhône. Tin from the Atlantic comes down the river to its quays. Caesar’s legates besieged it in 49 BCE.'),
  emporium('Carthage', [10.32, 36.85], ['africa'], ['dye', 'cloth'], ['wine', 'timber', 'iron'], [[264, 241], [218, 201], [149, 45]], 'By the treaties a Roman may do and sell at Carthage whatever a citizen may (Polybius 3.24). Punic purple and textiles; no trade in wartime. Destroyed in 146 BCE. Gracchus’ colony of 122 was disowned within two years, and the city rose again only with Caesar’s colony of 44.'),
  emporium('Rhodes', [28.22, 36.44], ['carpathian'], ['copper', 'wine'], ['oil', 'garum', 'bronze'], [[42, 42]], 'The great carrying port of the Aegean: Cypriot copper and Rhodian wine in stamped amphorae. Cassius took and plundered the city in 42 BCE.'),
  emporium('Head of the Adriatic', [12.9, 45.45], ['histria'], ['amber'], ['wine', 'bronze', 'finecloth'], [], 'Venetic markets where Baltic amber reaches the sea after its long road south.'),
  emporium('Syracuse', [15.29, 37.06], ['pachynus'], ['wine', 'cloth'], ['timber', 'iron', 'bronze'], [[264, 263], [214, 212]], 'Hiero’s kingdom was Rome’s friend from 263 BCE to his death; the city went over to Carthage in 214 and fell to Marcellus in 212. Afterwards it is the seat of the governor of Sicily.'),
  emporium('Tarentum', [17.23, 40.47], ['tarentine'], ['cloth', 'dye'], ['iron', 'timber', 'arms'], [[282, 272], [212, 209]], 'Fine wool and purple from the shellfish of its inner sea. Hannibal held the town from 212 BCE until Fabius retook it in 209.'),
  emporium('Gades', [-6.29, 36.53], ['gades'], ['tin', 'salt'], ['wine', 'oil', 'finecloth'], [[264, 241], [218, 206]], 'The Phoenician city beyond the Pillars: salt fish, and tin from the Atlantic coasts. A Carthaginian base until it came over to Rome in 206 BCE.'),
  emporium('Athens', [23.64, 37.94], ['saronic'], ['oil'], ['wine', 'garum', 'timber'], [[87, 86]], 'Attic oil and the trade of the Piraeus. Sulla besieged the city and burned the port in 87–86 BCE.'),
  emporium('Delos', [25.27, 37.4], ['cyclades'], ['dye', 'copper', 'cloth'], ['oil', 'wine', 'arms'], [[88, 87], [69, 30]], 'Apollo’s island, where the traders of the Aegean and of Italy meet; a free port under Athens from 166 BCE. Mithridates’ forces sacked it in 88 and pirates again in 69, and it did not recover.'),
  emporium('Ephesus', [27.34, 37.94], ['icaria'], ['cloth', 'dye'], ['wine', 'oil', 'bronze'], [[88, 85]], 'The chief port of Asia, at the end of the road from the interior. In 88 BCE Mithridates had the Italians of the province killed; no Roman traded here until Sulla’s peace.'),
  emporium('Alexandria', [29.9, 31.2], ['pharos'], ['cloth', 'dye'], ['wine', 'oil', 'timber', 'tin'], [[48, 47]], 'The Ptolemies’ capital, in friendship with Rome since 273 BCE: linen and the goods of the Red Sea. Caesar fought through its streets in 48–47.'),
  emporium('Tyre', [35.2, 33.27], ['phoenicia'], ['dye', 'cloth'], ['wine', 'tin', 'iron'], [[192, 188]], 'Purple of the true Tyrian dye and Sidonian glass.'),
]);
