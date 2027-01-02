import { tarracina } from './tarracina.js';
import { lirisFoundation } from './liris-foundation.js';
// Surveyed plans (1.64): each campaign town redrawn on its real ground. The earlier maps set a generic block grid in
// country filled in by chance: hills in the Tiber delta, square woods, a third of a sheet of empty sea. Here every
// sheet is drawn from the site: which way the coast runs, where the river passes the walls, what stands on the
// horizon, how the colony was laid out, where its harbour, its roads and its ploughland lay.
//
// What is and is not claimed. Position and form are the site's: the sea is on the side it is on, rivers pass the
// town on the side they pass it, harbours, lagoons, headlands and heights are where they are. Scale is not: a sheet
// is 96 parcels square and compresses the territory round the town, so distances outside the walls are schematic.
// Town plans are squared to the sheet; the real grids lie some degrees off the compass (Ostia about 28). The number
// of blocks follows the number of households the campaign begins with, not the excavated count. Centuriation is
// drawn where it is attested or probable, as a grid of baulks, not to its true module and bearing.
//
// How it reaches the game. A campaign's content already carries `initial.parcels`, applied to the generated map by
// both cores when a world is created. surveyedContent() writes the new plan there, so no rule changes: old saves and
// replays keep the plans they were made with, and the Rust core reads the new ones as ordinary data. A parcel may
// carry `estate` (0–19) to say where an estate stands; that is one addition to the rules, made in both cores;
// the others are `deposits`, `settling`, `purses` and `townSupply` (see openGround).
// The colony keeps exactly the buildings it had: only where they stand, and the ground they stand on, is redrawn.
//
// Bridges. One is drawn where a text or remains speak for it, where a road built by Rome or used by its armies had to cross
// (from the years when it was so used), or where beams would reach across a small stream on the way out of the town. Any
// other road stops at the bank and goes on beyond: people waded there or were taken over, and the town may build a bridge
// of its own. PERIOD-AUDIT.md says of each crossing which it is.
import {sheet, SIZE} from './survey-sheet.js';
import {SURVEYED_GREEK_TEMPLES} from './surveyed-temples.js';
import {canonicalHash} from './kernel.js';
import {deepFreeze} from './content.js';
import {TOWNS} from './towns.js';

const exp = Math.exp, bump = (v, at, width) => exp(-(((v - at) / width) ** 2));
const all = () => true;

// ---------------------------------------------------------------------------------------------------------------
// Ostia. The Tiber mouth about 240 BCE: flat alluvium without a hill in sight. The river comes down from Rome in
// great loops and passed directly north of the fort; the sea was close on the west, far nearer than today. East of
// the town lay the Stagnum Ostiense, the lagoon whose shore held the salt pans that were the reason for the place;
// north of the river the Campus Salinarum. Pine and scrub on the dunes toward Laurentum. The fort is a rectangle
// half as long again as it is wide, with a gate in each side: the Via Ostiensis enters from Rome on the east, the
// road to Laurentum leaves on the south, the road to the river mouth on the west, and the north gate opens on the
// river bank, where the ships were drawn up. The only rising ground is the edge of the tufa plateau far to the east,
// toward Rome, where the town's building stone came from.
function ostia(s, works) {
  s.water((x, y) => x < 13 + 7 * bump(y, 27, 10) + s.n(x, y, 11, 2.4))
    .river([[95, 15], [86, 19], [79, 13], [71, 11], [65, 16], [64, 24], [56, 28], [46, 27], [34, 26], [18, 27]], 3.2)
    .blob('water', 80, 53, 11, 9, .35).blob('water', 32, 10, 9, 4, .4).blob('hill', 94, 40, 4, 8, .4);
  const t = s.town({ x: 40, y: 32, cols: 3, rows: 2 });
  s.road(t.gate('e'), [66, 35], [80, 29], [95, 25]).road(t.gate('s'), [47, 58], [52, 78], [58, 95]).road(t.gate('w'), [30, 35], [22, 30])
    .road(t.gate('n'), [46, 29]).road([66, 35], [69, 46]).road([47, 58], [66, 62]);
  // Two work fronts outside the castrum. A path on the river bank serves the ships, one on the
  // lagoon shore serves the pans. Neither the later enlarged enclosure nor Portus belongs here.
  s.road([41, 30], [47, 30], [49, 31], [52, 31]).road([69, 46], [68, 48], [68, 50]);
  s.band('forest', [[21, 38], [24, 56], [29, 74], [36, 95]], 9, .35, [0]).band('forest', [[19, 0], [20, 18]], 6, .4, [0])
    .fields((x, y) => x > 34 && x < 72 && y > 43 && y < 84, { pitch: 7, ox: 5, oy: 2 }).fields((x, y) => x > 54 && y < 9, { fallow: .3 })
    .woods((x, y) => y > 62 || x > 70, .14);
  s.allot().settle(works, { landing: [[46, 29]], shipyard: [[41, 29]], harbor: [[52, 29]], fishery: [[21, 33]], saltworks: [[69, 49]], emporium: [[48, 30]] });
}

// Agyrium. A Sicel and Greek city on an isolated mountain in the middle of Sicily, looking south over the valley of
// the Chrysas (Dittaino); the Cyamosorus (Salso) passes to the north-east. No sea, no plain: rolling wheat country on
// every side, which is what Verres' tithe-farmers came for. Diodorus 16.83.3 gives the public
// buildings. The lanes following the brow of the summit and the short climbs between are inferred.
function agyrium(s, works) {
  s.river([[0, 80], [18, 76], [36, 82], [56, 77], [76, 82], [95, 77]], 2.2).river([[66, 0], [76, 16], [88, 28], [95, 32]], 2)
    .blob('hill', 48, 40.5, 14.5, 11.5, .22).blob('hill', 14, 22, 10, 8, .5).blob('hill', 84, 58, 8, 6, .5).blob('hill', 18, 58, 7, 5, .5).blob('hill', 78, 8, 7, 5, .5)
    .band('hill', [[0, 5], [50, 2], [95, 6]], 9, .5);
  const t = s.town({ x: 40, y: 34, cols: 4, rows: 3, shape: (x, y) => ((x - 48) / 10.2) ** 2 + ((y - 40) / 8) ** 2 <= 1.12,
    lanes: [[[40, 42], [40, 38], [43, 35], [47, 34], [51, 34], [55, 36], [56, 38], [56, 42], [54, 45], [49, 46], [44, 46], [41, 45], [40, 42]],
      [[40, 42], [56, 42]], [[40, 38], [44, 39], [48, 38], [52, 38], [56, 39]], [[44, 35], [44, 42], [45, 46]], [[48, 34], [48, 46]], [[52, 35], [52, 45]]] });
  s.road(t.gate('w'), [24, 42], [10, 46], [0, 48]).road(t.gate('e'), [70, 42], [84, 46], [95, 50]).road(t.gate('s'), [48, 62], [50, 74]).road([0, 70], [30, 70], [50, 72], [95, 70]);
  s.woods((x, y) => y < 16, .5).fields(all, { fallow: .2 }).woods(all, .06);
  s.allot().settle(works, {}, { share: .82 });
}

// Cosa. A limestone promontory rising straight from the Tyrrhenian sea. The town fills the top inside its polygonal
// wall, the arx with its temple on the highest point at the southern corner. At the eastern foot lies the port, with
// an outlet from the lagoon behind the sand bar. The narrow water stroke does not date the engineering of the
// Tagliata. North-west a spit of dunes leads toward Monte Argentario, with the lagoon of Orbetello behind it.
// The Via Aurelia passes inland of the hill, and the ager Cosanus, centuriated for the colonists, lies beyond it.
function cosa(s, works, year) {
  const renewed = year === 197;
  s.water((x, y) => y > 63 + s.n(x, y, 12, 1.6) - 2 * bump(x, 40, 12)).blob('grass', 40, 60, 13, 6.5, .2)
    .blob('water', 71, 56, 15, 3.6, .25).river([[56, 57], [55, 66]], 1.6, .1).blob('water', 6, 42, 12, 9, .3)
    .blob('hill', 40, 53, 15, 11.5, .22);
  const t = s.town({ x: 32, y: 46, cols: 4, rows: 3, shape: (x, y) => (x - 31) + (y - 45) > 3 && (49 - x) + (y - 45) > 2 });
  s.road([0, 26], [15, 29], [28, 33], [60, 37], [95, 33]).road(t.gate('n'), [40, 34]).road(t.gate('e'), [52, 54], [54, 60]).road(t.gate('w', .3), [22, 50], [14, 56], [0, 57]);
  s.road([54, 60], [53, 60], [53, 62]); // skirt the landing to reach the watch above it
  // Livy 32.2.7 and 33.24.8–9 record the request and the thousand approved in 197. Show new
  // access to lots inland and leave building plots empty. The rock, arx, forum and anchorage stay put.
  if (renewed) s.road([40, 34], [45, 22], [44, 0]).road([45, 22], [70, 20], [95, 16]);
  s.band('forest', [[0, 58], [22, 58]], 4, .3, [0]).band('hill', [[0, 5], [48, 2], [95, 7]], 10, .5).woods((x, y) => y < (renewed ? 12 : 18), renewed ? .5 : .55)
    .fields((x, y) => y > (renewed ? 8 : 12) && y < 44 && x > (renewed ? 12 : 16), { pitch: 7, ox: 3, oy: 5, ...(renewed && { fallow: .2, waste: .22 }) }).woods(all, .07);
  s.allot().settle(works, { temple: [[34, 57, 'hill']], landing: [[53, 60]], fishery: [[58, 61]], garum: [[52, 61]], tower: [[55, 62]] }, renewed ? { share: .62, vacant: 24 } : {});
}

// Fregellae. A long plateau on the left bank of the Liris, just below the point where the Trerus (Sacco) joins it
// from the north-west. The Via Latina was the town's main street: it came down the Sacco valley, crossed the Liris
// and ran the length of the plateau toward Casinum. The Apennines rise to the north-east, the Aurunci to the south-west.
// The townspeople broke the bridge down in 211 to hold Hannibal up (Livy 26.9). Restoration by 177 is inferred.
function fregellae(s, works, year) {
  s.river([[30, 0], [28, 16], [33, 30], [30, 46], [37, 60], [50, 72], [62, 82], [70, 95]], 2.6).river([[0, 20], [14, 25], [29, 22]], 2)
    .blob('hill', 51, 38, 14, 16, .2).band('hill', [[66, 0], [95, 26]], 26, .35).blob('hill', 8, 82, 15, 13, .4);
  const t = s.town({ x: 43, y: 27, cols: 4, rows: 5, forum: [2, 2] });
  s.road([0, 8], [18, 13], [27, 17])[year > 200 ? 'road' : 'bridge']([27, 17], [32, 17]).road([32, 17], [44, 22], t.gate('n')).road(t.gate('s'), [56, 62], [72, 80], [95, 88]).road(t.gate('e'), [78, 40], [95, 44]).road(t.gate('w'), [36, 38]);
  s.road([36, 38], [34, 38]); // the landing on this bank remains usable without the bridge
  s.woods((x, y) => x - y > 46 || (x < 26 && y > 66), .6).fields(all, { pitch: 7, ox: 2, oy: 4 }).woods(all, .08);
  s.allot().settle(works, { landing: [[35, 38]] });
}

// Alba Fucens. A hill of three summits at a thousand metres, the town in the saddle between them inside nearly
// three kilometres of polygonal wall. Monte Velino stands over it to the north. The Via Valeria, the road from Rome
// to the Adriatic, was its main street. To the south-east lay the Fucine Lake, the largest in central Italy, which
// had no outlet and rose and fell with the seasons.
function albaFucens(s, works, year) {
  s.water((x, y) => ((x - 100) / 40) ** 2 + ((y - 99) / 33) ** 2 + s.n(x, y, 10, .12) < 1)
    .cover('hill', (x, y) => y < 22 + s.n(x, y, 14, 7) - 6 * bump(x, 50, 30), [0]).blob('hill', 46, 46, 18, 12.5, .2).blob('hill', 14, 52, 8, 6, .5);
  // Leave the south-west and north-east spurs above the street grid on the saddle.
  const t = s.town({ x: 36, y: 40, cols: 5, rows: 3, shape: (x, y) => x - y <= 13 && y - x <= 12 });
  s.road([0, 44], [20, 45], t.gate('w')).road(t.gate('e'), [68, 50], [80, 56], [95, 50]).road(t.gate('s'), [46, 66], [40, 95]).road([68, 50], [72, 64], [74, 72]);
  // A fourth entrance. The approach from the north-west follows the
  // orientation of the valley, with only a short stretch beyond the gate.
  // The position and the extent of the road are schematic.
  s.road(t.gate('n', .2), [40, 36], [35, 31], [30, 29]);
  // The temple on Colle S. Pietro belongs to the third century BCE (MiC, Area archeologica di Alba Fucens).
  // The approach paths, including the delivery lane below the late Republican civic quarter, are inferred.
  if (year < 303) s.road([40, 52], [39, 54], [37, 54]);
  if (year === 91) s.road([44, 52], [44, 55], [48, 55]);
  s.woods((x, y) => y < 34, .5).fields((x, y) => y > 56 || x < 26, { pitch: 7, ox: 1, oy: 2 }).woods(all, .1);
  s.allot().settle(works, { temple: [[37, 53, 'hill']], landing: [[73, 66]] });
}

// Paestum. Greek Poseidonia on a low travertine shelf in a flat coastal plain, the sea a short walk to the west. The
// Salso (Capodifiume) runs under the south wall; the Sele, with Hera's sanctuary at its mouth, bounds the plain to
// the north; the mountains rise abruptly behind. The town's blocks are long and narrow and run north to south; down
// its middle runs a band of public ground, with Athena's temple at the north end and the two great temples of Hera
// at the south, and the Roman forum laid between them. A bridge older than the colony crosses the Salso before the south gate.
function paestum(s, works, year) {
  s.water((x, y) => x < 13 + s.n(x, y, 12, 1.8)).river([[95, 62], [72, 59], [57, 58], [42, 59], [26, 62], [12, 60]], 2).river([[95, 4], [62, 9], [32, 7], [12, 11]], 3)
    .band('hill', [[92, 0], [86, 44], [94, 95]], 15, .35);
  const t = s.town({ x: 38, y: 36, cols: 6, rows: 3, bw: 2, bh: 5, forum: [3, 1] });
  s.road(t.gate('n'), [47, 14], [47, 0]).road(t.gate('s'), [47, 56]).bridge([47, 56], [47, 62]).road([47, 62], [46, 95]).road(t.gate('e'), [76, 46], [95, 44]).road(t.gate('w'), [15, 45]);
  // A route to the Heraion at the Sele mouth stays on this bank, west of the inland highway.
  // The later colony uses the coastal approach for loading ships as well (cf. Livy 26.39.5).
  s.road([47, 14], [29, 17], [17, 13]).road([15, 45], [15, 46]);
  if (year === 216) s.road([15, 45], [18, 36], [20, 24]);
  s.band('forest', [[17, 14], [18, 56], [17, 95]], 4, .4, [0]).woods((x, y) => x > 76, .5)
    .fields(all, { pitch: 6, ox: 2, oy: 0 }).woods(all, .05);
  // Reserve the approaches in both sanctuaries. The street on x=47 already guards the west.
  s.precinct([48, 37], [48, 39], [49, 37], [49, 38], [49, 39], [49, 50], [49, 51], [49, 52], [49, 53], [48, 50], [48, 52]);
  s.allot().settle(works, { temple: [[48, 38], [48, 51], [48, 53], [16, 13]], landing: [[15, 46]] });
}

// Placentia. The new colony on the south bank of the Po in 218 (Polybius 3.40) and the burnt and
// depleted town enrolled for reinforcement in 190 (Livy 31.10.2–3, 37.46.9–10). Show a smaller
// first enclosure within the later street lines. Both predate the Via Aemilia (Livy 39.2.10).
function placentia(s, works, year) {
  s.river([[0, 18], [16, 23], [32, 16], [50, 20], [68, 14], [82, 19], [95, 16]], 4.4).river([[13, 95], [16, 72], [11, 52], [16, 34], [17, 23]], 2.2).blob('water', 74, 22, 6, 1.6, .3)
    .band('hill', [[0, 94], [95, 92]], 7, .5);
  const t = s.town(year === 190 ? { x: 38, y: 28, cols: 6, rows: 5, forum: [3, 2] } : { x: 42, y: 32, cols: 4, rows: 4, forum: [2, 1] });
  s.road(t.gate('n'), [50, 23]).road(t.gate('e'), [80, 36], [95, 34]).road(t.gate('e', .8), [78, 60], [95, 72]).road(t.gate('w'), [20, 40]).road([12, 41], [0, 44]).road(t.gate('s'), [50, 70], [52, 95]);
  s.woods((x, y) => y < 12, .6).woods((x, y) => y < 30 || x < 28 || x > 72, .36).fields((x, y) => y > 26 && (year === 190 || x > 18 && x < 80 && y < 75), { pitch: 7, ox: 3, oy: 0 }).woods(all, .1);
  s.allot().settle(works, { landing: [[50, 23]] });
}

// Brundisium. The best harbour on the Adriatic coast of Italy, shaped, the ancients said, like a stag's head: a
// narrow channel leads in from the outer roads and divides into two long arms that embrace the town on its low
// promontory. Flat red-earth country of olive and vine behind, with the first low limestone rises of the Murge to
// the north-west. The Via Appia ends here.
function brundisium(s, works, year) {
  s.water((x, y) => x > 80 + s.n(x, y, 12, 1.8) - 5 * bump(y, 46, 12)).band('water', [[78, 46], [63, 46]], 3.4, .05)
    .band('water', [[63, 46], [55, 37], [44, 31], [36, 29]], 4.2, .12).band('water', [[63, 46], [60, 58], [62, 70], [58, 78]], 4.2, .12)
    .blob('grass', 90, 40, 2.4, 1.5, .1, [4]).blob('grass', 92, 52, 1.8, 1.4, .1, [4]).blob('hill', 4, 14, 7, 9, .4);
  const t = s.town({ x: 43, y: 42, cols: 3, rows: 3 });
  s.road([0, 64], [24, 56], t.gate('w')).road(t.gate('w', .2), [34, 40], [22, 22], [12, 0]).road(t.gate('s'), [48, 76], [52, 95]).road(t.gate('e'), [58, 48]);
  // Both arms of the inner harbour are in use. Extend the working waterfront for the Macedonian
  // campaign (Livy 31.14.1–2) without adding a later monumental terminus to the road from Rome.
  s.road(t.gate('n', 2 / 3), [51, 39]).road([58, 48], [58, 52]);
  if (year === 200) s.road([51, 40], [53, 40]).road([58, 48], [59, 48]).road([58, 52], [57, 55]);
  s.woods((x, y) => x < 26 && y < 34, .45).fields((x, y) => x < 74, { pitch: 7, ox: 2, oy: 3, fallow: .16 }).woods(all, .12);
  s.allot().settle(works, { harbor: [[59, 48]], landing: [[57, 52], [50, 39]], shipyard: [[55, 40]], emporium: [[57, 48]], dyeworks: [[58, 55]] });
}

// Aquileia. Low, wet, wooded ground at the head of the Adriatic, a few miles in from the lagoons. The Natiso ran
// down the east side of the town, deep enough for sea-going ships, and the quays lay along it. The plain to the north
// and west was divided among the colonists; roads ran west into Italy, north to the Alpine passes and east toward
// the Save, past the edge of the Karst. Livy 41.1–2 describes the expedition in 178. A bridge is inferred.
function aquileia(s, works, year) {
  s.river([[63, 0], [61, 18], [64, 36], [61, 56], [65, 74], [62, 86]], 2.8).water((x, y) => y > 86 + s.n(x, y, 9, 2.6) - 3 * bump(x, 62, 8))
    .blob('grass', 30, 92, 6, 2, .3, [4]).blob('grass', 80, 93, 5, 1.6, .3, [4]).band('hill', [[95, 2], [92, 22]], 9, .4);
  const t = s.town({ x: 41, y: 30, cols: 4, rows: 5, forum: [2, 2] });
  s.road(t.gate('n'), [48, 12], [50, 0]).road([0, 38], [22, 40], t.gate('w')).road(t.gate('w', .8), [26, 62], [8, 76], [0, 80]).road(t.gate('e', .2), [60, 34])[year > 178 ? 'road' : 'bridge']([60, 34], [67, 34]).road([67, 34], [82, 36], [95, 30]);
  // Two paths to the right bank, linked along the waterfront after reinforcement (Livy 43.17.1).
  // The excavated quays, warehouse and three ramps owe their form to much later rebuilding.
  s.road(t.gate('e', .4), [61, 38]).road(t.gate('e', .8), [59, 46]);
  if (year === 169) s.road([61, 38], [60, 42], [59, 46]);
  s.woods((x, y) => x > 66 || y > 74, .4).fields((x, y) => y < 80, { pitch: 7, ox: 5, oy: 2 }).woods(all, .12);
  s.allot().settle(works, { landing: [[59, 38], [59, 46]] });
}

// Tarraco. The Museu d’Història de Tarragona proposes two centres: the hilltop garrison and
// a residential area by the Iberian settlement and port, close to the Tulcis (Francolí).
// The lower lanes wind round the foot of the hill. Their courses and the allocation of houses
// are conjectural. Do not project later centuriation onto the Scipios’ winter quarters.
function tarraco(s, works, year) {
  s.water((x, y) => y > 71 - (x - 20) * .27 + s.n(x, y, 11, 1.8)).river([[28, 0], [31, 24], [36, 46], [38, 68]], 2.2)
    .blob('hill', 59, 46, 14.5, 10, .2).band('hill', [[76, 6], [95, 28]], 18, .4).band('hill', [[0, 4], [30, 0]], 8, .5);
  const t = s.town({ x: 51, y: 40, cols: 4, rows: 3 });
  s.road([0, 62], [28, 58], [34, 58]).road([40, 56], t.gate('w')).road(t.gate('e'), [80, 44], [95, 39]).road(t.gate('n'), [56, 20], [50, 0]).road([40, 56], [41, 64]);
  s.road([40, 57], [46, 57], [49, 59], [54, 59]).road([41, 62], [46, 61]).road([46, 57], [46, 55]);
  s.road([56, 20], [48, 24], [41, 33], [40, 42]); // tracks inland along the eastern side of the Tulcis
  const lower = [[42, 56], [43, 56], [45, 56], [45, 55], [47, 55], [42, 58], [44, 58], [46, 58], [48, 59], [44, 60], [45, 62], [47, 61], [50, 58], [51, 60]];
  if (year === 197) {
    s.road([54, 59], [57, 57], [58, 55]);
    lower.push([53, 58], [54, 60], [56, 57], [57, 58], [58, 54]);
  }
  s.woods((x, y) => x > 70 && y < 40, .5).fields((x, y) => x < 39 || x < 47 && y < 49 || y < 30, { fallow: .17 }).woods(all, .08);
  s.allot().settle(works, { landing: [[41, 65]], housing: lower, smithy: [[52, 58]] }, { share: .74 });
}

// Puteoli. The north shore of its gulf, in the burnt country the Greeks called the Phlegraean Fields. The colony of
// 194 BCE held the small tufa headland that juts into the bay; behind it the ground is all craters: the Solfatara
// still steaming to the north-east, Monte Gauro to the north-west, and westward along the shore Lake Avernus in its
// own crater with the Lucrine lagoon in front of it. (Monte Nuovo is not here: it rose in 1538.)
function puteoli(s, works, year) {
  s.water((x, y) => y > 62 + s.n(x, y, 12, 1.6)).blob('grass', 48, 63, 11, 7.5, .12, [4])
    .blob('hill', 48, 61, 10.5, 8, .12).blob('hill', 18, 49, 9.5, 8.5, .15).blob('water', 18, 49, 5, 4.4, .1, [3]).blob('water', 21, 60.5, 6, 1.5, .1, [0])
    .blob('hill', 67, 43, 7, 6, .25).blob('hill', 35, 27, 11, 9, .3).blob('hill', 84, 32, 9, 8, .3).blob('hill', 60, 12, 8, 5, .4);
  const t = s.town({ x: 42, y: 56, cols: 3, rows: 2 });
  s.road(t.gate('n'), [50, 40], [53, 20], [56, 0]).road(t.gate('e'), [70, 57], [95, 53]).road(t.gate('w'), [30, 57], [12, 58], [0, 56]);
  // Take the track down to the little landing. By 105 the waterfront also has a western
  // approach, beside the headland, without borrowing the imperial mole or Portus Iulius.
  s.road(t.gate('s'), [51, 69]);
  if (year === 105) s.road(t.gate('s', 1 / 3), [46, 67], [45, 68], [44, 68], [41, 67]).road([46, 67], [48, 67]);
  const inland = (x, y) => y < 62 || x < 37 || x > 55;
  s.woods((x, y) => s.is(x, y, 'grass') && (Math.hypot(x - 35, y - 27) < 14 || Math.hypot(x - 84, y - 32) < 12), .5).fields(inland, { fallow: .22 }).woods(inland, .08);
  s.allot().settle(works, { landing: [[51, 70]], shipyard: [[44, 70]], emporium: [[48, 68]] });
}

// Carteia. The head of the Bay of Gibraltar. The town stood on a low rise on the north shore beside the mouth of the
// Guadarranque, the old Punic harbour; the Palmones enters the bay a little to the west. Across the water to the
// south-east the Rock of Calpe closes the view. Cork-oak hills behind.
function carteia(s, works) {
  const shore = x => 57 + .5 * ((x - 44) / 9) ** 2;
  s.water((x, y) => y > Math.min(shore(x), 70) + s.n(x, y, 11, 1.4) && !(x > 82 + s.n(x, y, 9, 1.5) && y < 74))
    .blob('grass', 88, 75, 4.5, 3, .1, [4]).blob('hill', 89, 85, 4.2, 9.5, .1, [4, 0])
    .river([[27, 0], [29, 28], [33, 46], [34, 61]], 2.6).river([[8, 16], [11, 42], [15, 62]], 2.2)
    .blob('hill', 48, 49, 12.5, 8.2, .18).band('hill', [[68, 6], [92, 40]], 17, .4).band('hill', [[0, 4], [58, 2]], 9, .5);
  const t = s.town({ x: 40, y: 43, cols: 4, rows: 3 });
  s.road(t.gate('w'), [37, 50]).road([30, 51], [18, 54]).road([10, 55], [0, 56]).road(t.gate('n'), [48, 20], [46, 0]).road(t.gate('e'), [72, 52], [84, 58], [88, 73]);
  // A path down the rise follows the northern shore towards the old river port.
  s.road(t.gate('s'), [48, 56], [42, 56], [37, 54]);
  s.woods((x, y) => y < 20 || (x > 62 && y < 46), .55).fields(all, { fallow: .2 }).woods(all, .1);
  s.allot().settle(works, { landing: [[48, 57]], fishery: [[42, 57]] });
}

// Narbo Martius. A plain of vines and wheat where the Via Domitia, the road from Italy to Spain, crosses the Atax
// (Aude). The river ran past the town into the Lacus Rubresus, the wide lagoon that was its harbour; beyond the
// lagoon the limestone mass of La Clape stood almost as an island between it and the open sea. The road to Tolosa
// and the Ocean leaves here for the west. When the colony was founded the road was only being built; by Caesar's time it had
// carried armies for seventy years, and is given its bridge.
function narbo(s, works, year) {
  s.river([[18, 0], [34, 14], [49, 22.5], [53, 26], [53.6, 29.5], [59.4, 35.5], [61, 40], [60, 56], [58, 74]], 3).water((x, y) => y > 75 + s.n(x, y, 10, 2.6) - 4 * bump(x, 58, 10))
    .blob('grass', 28, 88, 5, 2, .3, [4]).blob('hill', 85, 58, 11, 17, .3).blob('hill', 5, 58, 6, 9, .4).water((x, y) => x > 93 + s.n(x, y, 9, 1.5) && y > 20);
  const t = s.town({ x: 32, y: 35, cols: 6, rows: 4, forum: [3, 2] });
  s.road([95, 6], [72, 20], [57, 28])[year > 117 ? 'road' : 'bridge']([57, 28], [49, 28]).road([49, 28], [48, 31], t.gate('n', .66)).road(t.gate('s', .5), [36, 62], [22, 68], [0, 72]).road(t.gate('w'), [0, 40]).road(t.gate('e'), [58, 44]);
  s.road([58, 44], [58, 45]);
  if (year === 45) s.road([58, 45], [58, 52], [55, 59]); // bank path towards the lagoon
  s.woods((x, y) => x > 72 && y > 38, .45).fields((x, y) => y < 72, { pitch: 7, ox: 4, oy: 6 }).woods(all, .06);
  s.allot().settle(works, { landing: [[58, 45]] });
}

// Corinth. Caesar's colony on the ruins of the Greek city, on a broad terrace a short way in from the Gulf. The rock
// of Acrocorinth stands over it to the south. The Lechaion road runs straight down to the harbour on the Gulf;
// another leads east to Cenchreae on the Saronic Gulf, so that the town commands both seas across the Isthmus. On the
// low hill beside the forum stand the columns of the old temple of Apollo. The plain along the Gulf was the richest
// land in the Peloponnese.
function corinth(s, works) {
  s.water((x, y) => y < 13 + s.n(x, y, 12, 1.6)).blob('water', 48, 16.5, 4.6, 2.4, .1).water((x, y) => x > 87 + s.n(x, y, 10, 1.8) + 5 * bump(y, 28, 6) && y > 26)
    .blob('hill', 46, 68, 13, 9.5, .25).band('hill', [[0, 90], [50, 86], [95, 78]], 16, .4).blob('hill', 80, 30, 7, 4, .4);
  // The long east–west terrace follows the surviving South Stoa. Apollo and the water
  // supply at Peirene flank the Lechaion road (ASCSA, History of Corinth). The well is
  // a token for the water source, not the later Roman façade. Keep both harbours open.
  s.river([[48, 16], [48, 10]], 1.8, 0);
  const t = s.town({ x: 39, y: 40, cols: 3, rows: 3, bw: 5, forum: [1, 1] });
  s.road(t.gate('n'), [48, 20]).road(t.gate('e'), [70, 47], [86, 50]).road([70, 47], [84, 36], [92, 22]).road(t.gate('w'), [20, 44], [0, 42]).road(t.gate('s', .3), [38, 60], [32, 76], [30, 95]).road(t.gate('s'), [48, 60]);
  // Ascend Acrocorinth on the western side. This is a path, without the later gateworks.
  s.road([36, 65], [39, 66], [41, 68], [43, 68], [45, 67]);
  s.woods((x, y) => y > 76, .45).fields((x, y) => y > 16 && y < 38, { pitch: 7, ox: 6, oy: 3 }).fields(all, { fallow: .3 }).woods(all, .06);
  s.precinct([46, 43], [47, 43], [49, 43], [50, 43], [46, 42], [47, 42], [48, 42], [49, 42], [50, 42]);
  s.allot().settle(works, { temple: [[48, 43], [46, 67, 'hill']], well: [[52, 43]], landing: [[48, 20], [87, 50]] });
}

// Carthage. The attempted Junonia of 122 and the Caesarian project in 44, both near the ruins.
// A peninsula: the Gulf of Tunis on the east, the Lake of Tunis on the south-west, a salt lagoon on the north. The
// hill of Byrsa stands a little back from the shore, and below it lie the two artificial harbours of the Punic city,
// the round naval basin with its island and the oblong merchant basin beside the sea. Keep a strip
// of land east of both. Appian, Punic Wars 96, 121–22 describes the linked harbours and a second
// outlet cut during the siege. Which channels remained navigable at these later dates is uncertain.
function carthage(s, works, year) {
  s.water((x, y) => x > Math.max(69, 71 + s.n(x, y, 12, 1.6) + 7 * bump(y, 16, 11) - 3 * bump(y, 64, 8))).blob('water', 22, 82, 25, 13, .2).blob('water', 30, 7, 19, 6, .3)
    .blob('water', 65, 60, 3.1, 3.1, 0).blob('grass', 65, 60, 1.3, 1.3, 0, [4]).cover('water', (x, y) => x >= 63 && x <= 67 && y >= 64 && y <= 70, [0, 1, 2, 3])
    .river([[66, 70], [66, 72], [73, 72]], 1.4, 0).blob('hill', 60, 46, 9.5, 7.5, .15).blob('hill', 80, 14, 5, 4, .3);
  // Appian, Civil Wars 1.24 and Punic Wars 136 do not locate the street lines. Put the
  // survey camp to the west, the later plots against the slope. Leave the crown of Byrsa
  // intact. The Caesarian project precedes the great levelling and the imperial forum.
  const t = s.town(year === 44 ? { x: 44, y: 42, cols: 4, rows: 3, shape: (x, y) => x <= 56 || y >= 49 } : { x: 44, y: 42, cols: 3, rows: 2 });
  s.road(t.gate('w'), [30, 44], [12, 28], [0, 22]).road(t.gate('s'), [54, 58], [52, 72], [50, 95]).road([54, 58], [60, 63], [61, 66]).road(t.gate('n'), [56, 26], [70, 14]);
  s.woods((x, y) => Math.hypot(x - 80, y - 14) < 9, .5).fields((x, y) => x < 56 || y < 36, { pitch: 7, ox: 0, oy: 4, fallow: .14 }).woods(all, .1);
  s.allot().settle(works, { landing: [[62, 66]] });
}

// Palma. Founded by Metellus in 123 BCE at the head of the great bay on the south-west of the larger Balearic island,
// on a low rise by the mouth of a torrent. The Serra de Tramuntana walls off the north-west; eastward the island is a
// flat red plain, with marsh behind the beach.
function palma(s, works) {
  s.water((x, y) => ((x - 30) / 56) ** 2 + ((y - 112) / 54) ** 2 + s.n(x, y, 11, .05) < 1)
    .cover('hill', (x, y) => x + 1.35 * y < 58 + s.n(x, y, 13, 8), [0]).river([[45, 0], [47, 28], [48, 48], [47, 64]], 1.6);
  const t = s.town({ x: 51, y: 52, cols: 3, rows: 2 });
  s.road(t.gate('n'), [62, 34], [80, 18], [95, 8]).road(t.gate('e'), [78, 58], [95, 62]).road(t.gate('w'), [50, 56]).bridge([50, 56], [44, 56]).road([44, 56], [30, 56], [14, 50], [0, 50]);
  s.road(t.gate('s', 1 / 3), [54, 62]);
  s.woods((x, y) => x + 1.35 * y < 74, .5).fields((x, y) => x > 50, { fallow: .22 }).woods(all, .1);
  s.allot().settle(works, { landing: [[55, 63]] });
}

// Sinope. The town sits on the neck of a peninsula that runs out north-east into the Euxine, so that it has a harbour
// on each side and a wall from sea to sea. The headland beyond rises to a broad flat-topped hill. The mainland behind
// is steep and thickly wooded: ship-timber, and the tunny that passed the point, made the place rich.
function sinope(s, works) {
  const land = (x, y) => x < (y > 48 ? 37 + .58 * (y - 48) : 37 - .95 * (48 - y)) + s.n(x, y, 13, 4.5) + s.n(x, y, 5, 1.2, 2) || (Math.abs(y - 48) < 5.2 && x > 30 && x < 66) || ((x - 77) / 14) ** 2 + ((y - 45) / 12.5) ** 2 + s.n(x, y, 9, .12) < 1;
  s.water((x, y) => !land(x, y)).blob('hill', 79, 44, 9.5, 8.5, .2).cover('hill', (x, y) => x < 22 + s.n(x, y, 12, 6) + (y > 48 ? .5 * (y - 48) : -.6 * (48 - y)), [0]);
  const t = s.town({ x: 42, y: 44, cols: 4, rows: 2 });
  s.road(t.gate('w'), [24, 50], [10, 54], [0, 58]).road([34, 50], [40, 70], [52, 95]).road(t.gate('e'), [68, 47]);
  s.woods((x, y) => x < 40 + (y > 48 ? .55 * (y - 48) : 0), .6).fields(all, { fallow: .3 }).woods(all, .1);
  s.allot().settle(works, { landing: [[50, 54]], fishery: [[48, 42]] });
}

// Lugdunum. Plancus led the colony up onto the height of Fourvière, above the right bank of the Arar (Saône) where it
// bends round the hill just before joining the Rhodanus (Rhône). Between the rivers a second hill and a low tongue of
// land run down to the confluence. West are wooded hills; east of the Rhône a wide wet plain.
function lugdunum(s, works) {
  s.river([[41, 0], [45, 18], [52, 32], [50, 48], [54, 62], [58, 76]], 2.8).river([[95, 8], [82, 20], [72, 38], [67, 56], [61, 70], [58, 76], [56, 95]], 4)
    .blob('hill', 36, 46, 12.5, 11, .18).blob('hill', 58, 22, 6, 7, .25).band('hill', [[0, 16], [9, 56], [0, 95]], 18, .4);
  const t = s.town({ x: 30, y: 40, cols: 3, rows: 3 });
  s.road(t.gate('w'), [14, 46], [0, 44]).road(t.gate('n'), [38, 20], [36, 0]).road(t.gate('s'), [42, 70], [48, 95]).road(t.gate('e'), [49, 46]);
  s.woods((x, y) => x < 26, .55).fields((x, y) => x > 66 || y > 58 || y < 30, { fallow: .2 }).woods(all, .1);
  s.allot().settle(works, { landing: [[49, 47]] });
}

// Luna. A low shelf of ground on the left bank of the Macra, close behind a shore that has since moved two kilometres
// out. West of the river a wooded ridge runs down to its mouth, with the wide gulf beyond that the Greeks called the
// harbour of Selene; the colony's own port was a basin at the river's mouth, a short walk from the south-west corner
// of the wall. To the south-east lay a salt lagoon behind its bar, and behind everything stood the Apuan mountains,
// straight up from the plain. The coast road was the main street, east to west; the cross street fell in terraces to
// a gate on the sea. Nothing was cut for marble yet: the quarries at Carrara belong to the first century.
function luna(s, works) {
  s.water((x, y) => y > 60 + .17 * (x - 20) + s.n(x, y, 12, 1.6)).band('hill', [[8, 0], [11, 40], [12, 76]], 13, .3).water((x, y) => x < 4 + s.n(x, y, 9, 1.4) && y > 22)
    .river([[30, 0], [26, 14], [30, 28], [25, 42], [24, 54], [23, 66]], 3.6).blob('water', 33, 59, 4.6, 3.6, .12).river([[33, 60], [31, 68]], 2.6, .1)
    .blob('water', 74, 63, 9, 2.6, .25).river([[86, 26], [79, 38], [76, 50], [74, 62]], 2.1)
    .band('hill', [[58, 0], [80, 14], [95, 42]], 24, .3).blob('hill', 47, 3, 8, 5, .4);
  const t = s.town({ x: 39, y: 38, cols: 5, rows: 4, forum: [2, 2] });
  s.road(t.gate('e'), [68, 47], [72, 50]).bridge([72, 50], [79, 50]).road([79, 50], [84, 57], [95, 62]).road(t.gate('w'), [28, 46]).road(t.gate('n'), [45, 24], [36, 12], [34, 0]).road(t.gate('s'), [51, 62]).road(t.gate('w', 1), [37, 57]);
  s.road([38, 56], [38, 57]);
  s.woods((x, y) => x < 22 + s.n(x, y, 10, 3) || (x > 56 && y < .9 * (x - 48)), .62).band('forest', [[56, 65], [70, 68], [90, 72]], 2.6, .3, [0])
    .fields((x, y) => x > 31 && y > 9 && y < 60, { pitch: 7, ox: 4, oy: 5 }).woods(all, .1);
  s.allot().settle(works, { landing: [[37, 58]], tower: [[34, 30], [64, 34]] });
}

// Copia. The flat ground between two rivers at the head of the gulf of Tarentum: the Crathis four hundred metres south of
// the town, the Sybaris to the north, both running east to the sea. The Greeks had planned Thurii with four avenues one
// way and three the other, and long narrow blocks between them; the colony kept a part of that plan inside a wall of its
// own, and the avenues of the rest ran on through wheat. The shore lay close on the east. Mountains stand off to the
// north and west; the foothills of the Sila close the south. A third of the land was held back from the allotment.
function copia(s, works, year) {
  s.water((x, y) => x > 81 + s.n(x, y, 12, 1.5) + 4 * bump(y, 64, 7) + 2.4 * bump(y, 23, 6))
    .river([[0, 90], [14, 80], [32, 70], [50, 63], [68, 65], [88, 64]], 3.2).river([[0, 15], [18, 22], [40, 26], [62, 23], [86, 23]], 2.2)
    .band('hill', [[0, 3], [40, 0]], 15, .4).blob('hill', 5, 50, 8, 10, .4).band('hill', [[26, 95], [64, 93]], 9, .4).blob('water', 74, 72, 4, 1.4, .2);
  const t = s.town({ x: 47, y: 36, cols: 6, rows: 3, bw: 2, bh: 5, forum: [3, 1] });
  s.road(t.gate('n'), [56, 28]).bridge([56, 28], [56, 19]).road([56, 19], [60, 10], [66, 0]).road(t.gate('s'), [56, 63], [62, 78], [70, 95]).road(t.gate('w'), [30, 48], [14, 62], [0, 72]).road(t.gate('e'), [80, 48])
    .road([43, 36], [28, 36]).road([43, 42], [34, 42]).road([38, 26], [38, 45]).road([38, 51], [38, 60]);
  // Diodorus 12.10.7 gives the four and three main axes of Greek Thurii, not the
  // limits of Roman Copia. Model reuse of a westward lane and its field crossings
  // by the late Republic, leaving the Crathis crossing itself unbridged.
  if (year === 72) s.road([43, 42], [47, 42]).road([38, 45], [38, 51]);
  s.band('forest', [[24, 76], [50, 67], [66, 69]], 3, .5, [0]).woods((x, y) => y < 14 + s.n(x, y, 12, 5) || x < 16 + s.n(x, y, 11, 5) || y > 86, .5)
    .fields(all, { pitch: 7, ox: 5, oy: 4, fallow: .2, waste: .43 }).woods(all, .05);
  s.allot().settle(works, { landing: [[79, 48]] });
}

// Turris Libisonis. The inner shore of the wide gulf in the north-west of Sardinia, facing north. The colony lay on low
// limestone east of the mouth of its river, with the landing under it; a thin lagoon ran along behind the beach to the
// east, and the island of Hercules closed the gulf on the north-west. Open country behind, dotted with low rises that
// carry stone towers a thousand years older than the town; the tableland climbs to the south-east. No wall and no
// bridge: both came centuries later. The cross street ran on south to Carales. No survey of squares has been proved here.
function turris(s, works) {
  s.water((x, y) => y < 25 - 10 * ((x - 44) / 50) ** 2 + s.n(x, y, 11, 1.5)).blob('hill', 5, 4, 6, 3, .3, [4])
    .river([[33, 95], [36, 78], [31, 62], [37, 46], [38, 34], [40, 20]], 2.4).blob('water', 77, 24, 10, 1.3, .12)
    .band('hill', [[58, 95], [78, 76], [95, 60]], 19, .35).band('hill', [[0, 50], [5, 95]], 9, .4)
    .blob('hill', 63, 47, 3.2, 2.4, .3).blob('hill', 21, 46, 3, 2.2, .3).blob('hill', 48, 66, 3, 2.2, .3).blob('hill', 24, 70, 3.4, 2.4, .3);
  const t = s.town({ x: 43, y: 27, cols: 3, rows: 3, forum: [1, 1] });
  s.road(t.gate('s'), [50, 48], [55, 70], [62, 95]).road(t.gate('e'), [72, 32], [95, 25]).road(t.gate('w'), [41, 31]).road([35, 32], [18, 36], [0, 38]).road(t.gate('n'), [47, 25]);
  s.band('forest', [[58, 24], [78, 21], [95, 17]], 2.2, .3, [0]).woods((x, y) => y > 62 + s.n(x, y, 13, 7) || x < 14 + s.n(x, y, 10, 6), .45)
    .fields((x, y) => y > 29, { fallow: .32, waste: .36 }).woods(all, .1);
  s.allot().settle(works, { landing: [[43, 25]] });
}

// Buthrotum. A wooded hill at the end of a long peninsula, with Lake Pelodes behind it on the north and east and the
// channel that drains the lake to the sea curling round its foot on the south. The channel is tidal and runs both ways.
// The theatre, the healing sanctuary and the old market lie under the south side of the hill; the citadel is on top.
// Across the water is the only wide ground the town has, a wet plain with mountains behind it. A long bridge led over to it from
// the gate below the forum: its piers lie in the channel, the coins of Augustus’ time seem to show it, and it is put in the first
// decades of the colony (Leppard in Butrint 4, 2013; Hodges, Groma 2019). Here a bridge of timber stands from the first day. Beyond it
// one road goes east along the foot of the hills and up the far side of the lake to Phoenice, and one south over the Pavllas, whose
// ancient name is not known, to the Thyamis and Ambracia. Westward the bay opens on the strait, and Corcyra shuts the horizon.
function buthrotum(s, works) {
  s.water((x, y) => x < 13 + s.n(x, y, 11, 1.6) + 9 * bump(y, 64, 6)).blob('hill', 0, 20, 4.5, 15, .3, [4])
    .blob('water', 58, 20, 18, 27, .1).river([[54, 44], [51, 52], [42, 57], [31, 60], [18, 64]], 3.4, .3).blob('hill', 70, 36, 5, 4.4, .2)
    .band('hill', [[29, 0], [30, 20], [31, 30]], 8, .3).band('hill', [[91, 0], [94, 44], [87, 95]], 13, .35).blob('hill', 28, 93, 13, 5, .4)
    .river([[95, 62], [76, 66], [58, 74], [38, 70], [20, 68]], 2.2).blob('hill', 39, 44, 10, 5.4, .12);
  const t = s.town({ x: 31, y: 42, cols: 4, rows: 3, forum: [1, 2], shape: (x, y) => ((x - 39) / 9.6) ** 2 + ((y - 47.5) / 7.2) ** 2 <= 1.1 });
  s.road(t.gate('w', .3), [25, 40], [19, 30], [19, 0]).road([39, 53], [40, 55]).bridge([39, 54], [39, 61], [43, 65]).road([43, 65], [58, 67], [72, 62], [78, 56], [80, 40], [79, 0]).road([43, 65], [44, 67]).bridge([44, 67], [44, 76]).road([44, 76], [58, 85], [66, 95]);
  s.road(t.gate('w', .3), [28, 49], [26, 54], [25, 59]); // fishers on the near bank of the channel
  s.woods((x, y) => (x > 20 && x < 37 + s.n(x, y, 9, 4) && y < 40) || x > 82, .55).fields((x, y) => y > 60 && x > 22, { fallow: .24 }).fields((x, y) => x > 74 && x < 86, { fallow: .3 }).fields((x, y) => x > 15 && x < 25 && y < 40, { fallow: .3 }).woods(all, .12);
  s.allot(undefined, 46).hold([33, 47], [32, 48], [33, 48]).settle(works, { temple: [[34, 51]], theatre: [[32, 47]], landing: [[41, 55]], fishery: [[25, 61]], farm: [[20, 10], [18, 22], [23, 37]] });
}

// Aleria. The north end of a long low plateau that stands by itself in the eastern plain of Corsica. The Rhotanus comes down
// out of the mountains, bends round the foot of the hill on the north and east, and reaches the sea an hour's walk away; the
// landing lay inside that bend. North-east is the harbour of Diana, a deep salt lagoon shut in by its bar, and to the south a
// second river and a marsh. The wall round the hill was old when the settlers came. The main street ran from the forum to
// both ends of the town; the cross street went down to the river and the road to Mariana, and south along the plateau past
// the old burial grounds. How that road crossed the river is not known. The lots are squared to the lines that have been
// traced in the plain, two degrees off north; the survey they belong to may be a generation later than this.
function aleria(s, works) {
  s.band('hill', [[0, 0], [5, 40], [0, 95]], 15, .35).cover('hill', (x, y) => ((x - 48.5) / 15) ** 4 + ((y - 40.5) / 11) ** 4 + s.n(x, y, 7, .16) < 1).band('hill', [[48, 44], [43, 57], [38, 66]], 17, .16)
    .water((x, y) => x > 87 + s.n(x, y, 12, 1.3)).blob('water', 77, 16.5, 6.4, 11.5, .14).river([[80, 9], [89, 5]], 1.6, .1)
    .river([[0, 13], [12, 19], [25, 20], [37, 24], [51, 24], [63, 28], [70, 38], [77, 47], [92, 49]], 2.8)
    .river([[0, 92], [22, 86], [38, 83], [55, 76], [69, 64], [78, 49]], 1.8).blob('water', 81.4, 70, 3.4, 6.5, .4);
  const t = s.town({ x: 38, y: 34, cols: 5, rows: 3, forum: [2, 1], shape: (x, y) => !(x < 42 && y < 38) && !(x > 54 && y > 42) });
  s.road(t.gate('n', .4), [47, 15], [53, 0]).road(t.gate('s', .4), [45, 58], [51, 70], [53, 73]).bridge([53, 73], [53, 82]).road([53, 82], [50, 95]).road(t.gate('e', .7), [61, 42], [69, 40]).road(t.gate('w', .7), [28, 40], [14, 30], [0, 26]).road([47, 15], [69, 17]);
  s.band('forest', [[85, 54], [85, 92]], 3, .4, [0]).band('forest', [[4, 9], [26, 16], [42, 21]], 2.4, .4, [0]).woods((x, y) => x < 21 + s.n(x, y, 11, 6), .55)
    .fields((x, y) => x > 13 && x < 85, { pitch: 7, ox: 3, oy: 2, fallow: .2, waste: .3 }).woods(all, .1);
  s.allot().settle(works, { landing: [[70, 40]], tower: [[84, 45]] });
}

// Equestris. A flat-topped hill on the north shore of Lake Lemannus, some thirty metres above the water and three hundred
// paces from it. A stream runs in a ravine on either side: the Asse to the north and east, the Cossy to the south-west. The
// shore runs from south-west to north-east, and across the lake stand the hills of the Allobroges with the Alps behind them.
// To the north-west the plain climbs for two hours' walk to the foot of the Jura, which is wooded from end to end. One road
// runs along the shore from Genava, another under the mountain, and a third goes up to the pass. The streets and the forum
// lie where the later town had them, for of the first settlement hardly anything has been found; no town wall is known. The
// lots are squared to a survey traced in the country towards Genava, whose date is not certain.
const LEMANNUS = [[12, 95], [18, 93], [24, 90], [30, 87], [36, 80], [42, 67], [48, 57], [54, 48.5], [60, 41], [66, 35], [72, 31], [78, 27], [84, 25], [90, 23], [95, 21]];
function equestris(s, works) {
  const shore = x => { const i = Math.max(1, LEMANNUS.findIndex(([u]) => u >= x)), [[a, b], [c, d]] = [LEMANNUS[i - 1], LEMANNUS[i]]; return x < a ? 99 : b + (d - b) * (x - a) / (c - a); }, across = (x, y) => (x - 78) / 17 + (y - 94) / 20 > .15;
  s.water((x, y) => y > shore(x) + s.n(x, y, 9, 1.1) && !across(x, y)).cover('hill', across, [0]).cover('forest', (x, y) => across(x, y) && s.n(x, y, 6, 1) > -.2, ['hill'])
    .cover('hill', (x, y) => ((x - 43) / 10.4) ** 4 + ((y - 41.8) / 9.8) ** 4 < 1 && y < shore(x) - 1.5, [0]).cover('hill', (x, y) => x * .8 + y < 22 + s.n(x, y, 13, 5), [0])
    .river([[0, 20], [14, 24], [26, 27], [38, 30], [50, 33], [60, 38], [66, 42]], 2.1, .3).river([[16, 41], [25, 46], [32, 53.5], [40, 55.5], [44, 62], [47, 63]], 2.1, .2).river([[0, 52], [12, 60], [21, 71.8], [31, 73.2], [36, 84]], 2.1, .3).river([[42, 0], [45, 2.6], [51, 4], [58, 10], [70, 16], [82, 21], [91, 25]], 2.1, .3);
  const t = s.town({ x: 36, y: 36, cols: 4, rows: 3, forum: [2, 1], shape: (x, y) => ((x - 42.5) / 8.6) ** 4 + ((y - 42) / 7.4) ** 4 <= 1.1 && y < shore(x) - 3 });
  s.road(t.gate('s', .3), [36, 51]).bridge([36, 51], [36, 59]).road([36, 59], [26, 68]).bridge([26, 68], [26, 77]).road([26, 77], [18, 84], [8, 95])
    .road(t.gate('e', .3), [58, 40]).bridge([58, 40], [58, 32]).road([58, 32], [70, 27], [80, 23]).bridge([80, 23], [80, 15]).road([80, 15], [95, 9])
    .road(t.gate('n', .4), [43, 34]).bridge([43, 34], [43, 27]).road([43, 27], [40, 23], [30, 13], [21, 0]).road([0, 30], [10, 26]).bridge([10, 26], [10, 18]).road([10, 18], [30, 13], [47, 7]).bridge([47, 7], [47, 0]).road(t.gate('w', .5), [27, 43], [10, 34], [4, 28]).road(t.gate('e', .7), [54, 47]);
  s.band('forest', [[0, 24], [10, 14], [26, 0]], 9, .5, [0]).woods((x, y) => x * .8 + y < 34, .6).fields((x, y) => !across(x, y) && x * .8 + y > 30, { pitch: 7, ox: 3, oy: 4, fallow: .22, waste: .34 }).woods((x, y) => !across(x, y), .34);
  s.allot((x, y) => !across(x, y)).settle(works, { landing: [[54, 48]], fishery: [[64, 36]] });
}

// Muranum. A cone of rock in the uppermost basin of the Sybaris, with wooded mountains close behind it to the west and south.
// The springs rise in the basin to the north; the river runs past the foot of the rock on the east and away south-east to the
// plain of Thurii. North-west is the high plain of the pass, and north-east the first slopes of the Apennine that keeps its snow
// longest. The road from Capua comes down from the pass along the side of the basin, goes by the village a quarter of an hour
// off, and leaves under the ridge that shuts the basin to the east. Where on the rock the village lay is not known;
// Roman walls have been noted under the castle at the top. No surveyor laid it out: two lanes go round the rock, one above the
// other, with steep ways between them, and that is only an arrangement. Traces of survey lines have been read in the country
// round about, and the lots there are squared to the sheet.
function muranum(s, works) {
  const high = (x, y) => x < 25 + s.n(x, y, 12, 5) + (y > 48 ? .78 * (y - 48) : 0) || x < 34 && y < 9 + s.n(x, y, 13, 4) || x > 58 && y < 17 + s.n(x, y, 12, 5) + .12 * (x - 58);
  // Mountains, their woods, and the open pastures among them that the flocks come up to in summer.
  s.cover('hill', high).cover('forest', (x, y) => s.n(x, y, 11, 1, 2) > .08, ['hill']).cover('grass', (x, y) => s.n(x, y, 13, 1, 5) > .2, ['hill', 'forest'])
    .blob('hill', 77, 35, 11, 7.5, .3).blob('hill', 43, 45, 8.6, 8.3, .1)
    .river([[31, 20], [40, 23], [49, 27], [57, 34], [61, 45], [66, 58], [75, 71], [85, 82], [95, 89]], 2, .4).river([[53, 11], [52, 20], [49, 27]], 2.1, .3);
  s.town({ x: 36, y: 38, cols: 5, rows: 5, bw: 2, bh: 2, forum: [2, 2], shape: (x, y) => ((x - 43) / 7.2) ** 2 + ((y - 45) / 7) ** 2 <= 1,
    lanes: [[[42, 44], [45, 44], [45, 47], [42, 47], [42, 44]], [[43, 40], [46, 41], [47, 43], [47, 47], [45, 50], [41, 50], [39, 47], [39, 43], [40, 41], [43, 40]], [[43, 44], [43, 40]], [[45, 45], [47, 45]], [[43, 47], [43, 50]], [[42, 45], [39, 45]]] });
  s.road([30, 0], [31, 8], [34, 14], [40, 16], [49, 17]).bridge([49, 17], [55, 17]).road([55, 17], [61, 27], [65, 38], [70, 47], [78, 54], [95, 66])
    .road([47, 45], [53, 42], [56, 40]).bridge([56, 40], [62, 40]).road([62, 40], [65, 38]).road([44, 40], [44, 33], [40, 27]).bridge([40, 27], [40, 19]).road([40, 19], [40, 16]).road([43, 50], [47, 57], [52, 64], [60, 76], [72, 95]).road([39, 45], [32, 46], [20, 38]);
  s.woods((x, y) => x > 22 && x < 34 || x > 62 && y < 20, .4).fields((x, y) => !high(x, y) && !(x > 66 && y < 30), { pitch: 7, ox: 2, oy: 5, fallow: .24, waste: .3 }).woods(all, .2);
  s.allot().settle(works);
}

const PLANS = Object.freeze({
  colony: ostia, harbor: ostia, 'wartime-218': ostia, 'sicily-agyrium': agyrium, 'cosa-218': cosa, 'fregellae-209': fregellae, 'alba-fucens-303': albaFucens,
  'paestum-273': paestum, 'placentia-218': placentia, 'brundisium-244': brundisium, 'aquileia-181': aquileia, 'tarraco-218': tarraco, 'puteoli-194': puteoli,
  'carteia-171': carteia, 'narbo-118': narbo, 'corinth-44': corinth, 'carthage-122': carthage, 'palma-123': palma, 'sinope-45': sinope, 'lugdunum-43': lugdunum,
  'luna-177': luna, 'copia-193': copia, 'turris-41': turris, 'buthrotum-43': buthrotum, 'aleria-81': aleria, 'equestris-45': equestris, 'muranum-132': muranum,
  'tarracina-329': tarracina, 'fregellae-328': lirisFoundation
});
/** The scenarios that have a surveyed plan. */
export const SURVEYED = Object.freeze(Object.keys(PLANS));
/** Where the Greek temples stand on a surveyed sheet, for the renderer: Paestum's three, and Apollo's at Corinth. */
export {SURVEYED_GREEK_TEMPLES};

// Every hill parcel holds a face of stone that a full crew of eight works for ten months, at 24 a month. The same total
// spread over any number of hills left one or two loads to a quarry in the hill towns, the very places that built in
// their own rock. Each wood holds six months of cutting before regrowth. Ore keeps its total.
const STONE_PER_HILL = 240, IRON = 1200, TIMBER_PER_WOOD = 144;
// Once a season a family with the means may build on a lot allotted to it (privateInvestment in both engines).
const SETTLING_DAYS = 90;
// What labourers, tenants, craftsmen and the landed bring with them, in percent of the usual purse. Who settled is on
// record for some: freedmen at Corinth (Strabo 8.6.23), soldiers' sons at Carteia (Livy 43.3), large lots at Aquileia
// (Livy 40.34), three hundred colonists at Puteoli (Livy 34.45). The figures themselves are balance choices.
const PURSES = {
  'alba-fucens-303': [80, 90, 70, 90], 'aquileia-181': [110, 110, 80, 120], 'brundisium-244': [100, 90, 130, 100], 'carteia-171': [75, 80, 140, 70],
  'carthage-122': [90, 90, 60, 110], colony: [100, 100, 100, 100], 'corinth-44': [70, 80, 150, 80], 'cosa-218': [85, 95, 90, 90],
  'fregellae-209': [90, 110, 120, 110], harbor: [110, 100, 120, 100], 'lugdunum-43': [105, 90, 110, 130], 'narbo-118': [95, 100, 130, 110],
  'paestum-273': [90, 105, 115, 100], 'palma-123': [85, 85, 100, 80], 'placentia-218': [65, 70, 60, 80], 'puteoli-194': [120, 100, 150, 90],
  'sicily-agyrium': [80, 65, 100, 130], 'sinope-45': [85, 90, 140, 90], 'tarraco-218': [80, 90, 130, 95], 'wartime-218': [60, 75, 80, 90],
  'luna-177': [105, 110, 75, 95], 'copia-193': [95, 110, 85, 115], 'turris-41': [75, 80, 125, 75], 'buthrotum-43': [85, 90, 125, 100], 'aleria-81': [90, 100, 110, 95], 'equestris-45': [95, 105, 85, 105], 'muranum-132': [75, 90, 125, 105],
  'tarracina-329': [80, 95, 70, 90], 'fregellae-328': [85, 100, 75, 95],
};
/** Writes a town's stone, building season, purses and supply rule into a scenario's initial state, unless it sets its own. */
export function openGround(initial, parcels, id) {
  if (PURSES[id]) initial.purses ??= PURSES[id];
  initial.townSupply ??= 1;
  initial.deposits ??= { stone: STONE_PER_HILL * parcels.reduce((n, p) => n + (p.terrain === 'hill'), 0), iron: IRON, timber: TIMBER_PER_WOOD * parcels.filter(p => p.terrain === 'forest').length };
  // Scale the 480-person sample to the surveyed blocks, leaving room for about one fifth more.
  const homes = parcels.filter(p => (p.building?.type ?? p.building) === 'housing').length;
  if (homes) initial.districtHouse ??= Math.min(28, Math.ceil(570 / homes));
  initial.settling ??= SETTLING_DAYS;
}

/** Draws the plan of a town on a sheet: the finished parcels and any warnings. `works` is what the town owns (type → count). */
export function surveyOf(scenario, works, year = null) {
  const plan = PLANS[scenario]; if (!plan) return null;
  const s = sheet(SURVEYED.indexOf(scenario) + 1, scenario);
  plan(s, works, year ?? TOWNS[scenario]?.start);
  return { parcels: s.parcels(), warnings: s.warnings };
}
/**
 * The content of a new campaign with the surveyed plan of its town written in as initial parcels. `w` is the world
 * the unchanged content makes: its buildings are the ones set out again.
 * Returns `base` untouched when the scenario has no surveyed plan or the map is not the full sheet.
 */
export function surveyedContent(base, w) {
  const id = w?.options?.scenario, initial = base.scenarios[id]?.initial;
  if (!PLANS[id] || !initial || w.map.width !== SIZE || w.map.height !== SIZE) return base;
  const works = {};
  for (const t of w.map.tiles) if (t.building && t.building.type !== 'annex') works[t.building.type] = (works[t.building.type] ?? 0) + 1;
  const survey = surveyOf(id, works, w.options.constitutionRevision ? w.startYearBCE : null), changes = new Map((initial.parcels ?? []).map(p => [p.tile, p]));
  if (survey.parcels.filter(p => p.estate !== undefined).length !== 20) return base;
  survey.parcels.forEach((p, i) => {
    const t = w.map.tiles[i];
    // What the map says already need not be said again; but a road of `w` may be one that its own works were given, which the surveyed town will not have.
    // The first pass can clear surplus generated houses. Even if they look empty now, explicitly
    // reserve the surveyed plots or the second pass may retain the old houses there (e.g. Luna).
    const vacant = p.owner === 'private' && p.terrain === 'grass' && !p.building;
    if (!vacant && !p.road && p.estate === undefined && t.estateId === undefined && t.terrain === p.terrain && t.owner === p.owner && !t.road && (t.building?.type ?? null) === p.building) return;
    changes.set(i, { tile: i, terrain: p.terrain, owner: p.owner, road: p.road, building: p.building, ...(p.estate === undefined ? {} : { estate: p.estate }) });
  });
  const { hash: _hash, ...content } = structuredClone(base);
  content.scenarios[id].initial.parcels = [...changes.values()].sort((a, b) => a.tile - b.tile);
  openGround(content.scenarios[id].initial, survey.parcels, id);
  content.hash = canonicalHash(content);
  // Not validated here: `base` is the catalogue before the settlement rules add their works to it, and the plan
  // names those works. createWorld validates the finished catalogue, plan and all.
  return deepFreeze(content);
}
