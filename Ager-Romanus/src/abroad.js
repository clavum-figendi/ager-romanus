// Where the traveller finds himself: the plan of a neighbour's square, of a foreign quay, and of the Roman Forum in the year of the
// campaign. Pure: metres, the visitor coming in from +z and looking towards -z. Buildings stand on axes, so that walking round them
// needs only rectangles. Which house stood where in a small town is not known; the Forum follows its dated monuments.
import { ROME, kindOf, homeOf } from './visit.js';
import { EMPORIA } from './realm.js';
import { noise } from './scene-model.js';
import { cityPlan, draughtsman, PEOPLE } from './cities.js';

const Q = Math.PI / 2;
/** Whose manner of building and dress a foreign town follows, by the nearest of the places the game knows how to draw. */
const LIKE = { Massalia: 'corinth', Athens: 'corinth', Rhodes: 'corinth', Delos: 'corinth', Ephesus: 'corinth', Alexandria: 'corinth', Argos: 'corinth', Sicyon: 'corinth', Patrae: 'corinth', Emporiae: 'corinth', Syracuse: 'agyrium', Catina: 'agyrium', Tarentum: 'paestum', Neapolis: 'paestum', Velia: 'paestum', Carthage: 'carthage', Tyre: 'carthage', Gades: 'carteia', Malaca: 'carteia', Tingis: 'carteia', Ebusus: 'carthage', 'Head of the Adriatic': 'aquileia', Apollonia: 'corinth', Rome: 'ostia' };
export const landOf = (w, to) => { const like = LIKE[homeOf(w, to)]; return like ? { placeId: like } : w.geography; };
const year = w => w.startYearBCE - Math.floor(w.day / 360);
/** Sights: what one stands before, `[id, name, latin, x, z, reach, text]`; `id` is where an act is done (visit.js). */
const sight = (id, name, latin, x, z, reach, text) => ({ id, name, latin, x, z, reach, text });

function rome(w) {
  const y = year(w), pieces = [], sights = [], before = (n, a, b = null) => y <= n ? a : b, put = (...p) => pieces.push(...p.filter(Boolean));
  // The round steps and ranks of honorary statues follow later Republican models.
  const early = y > 273;
  // The south side, on the left hand: Castor, the shops and what was built behind them, Saturn under the hill.
  put({ kind: 'temple', x: -27, z: 33, turn: Q, size: 1.45, style: { columns: 6, broad: 8.4, wall: 'white', h: 5.4 } }, { kind: 'temple', x: -25, z: -37, turn: Q, size: 1.4, style: { columns: 6, broad: 8, wall: 'cream' } });
  put(before(169, { kind: 'portico', x: -23, z: 0, turn: Q, long: 46, storeys: 2 }, { kind: 'portico', x: -23, z: 0, turn: Q, long: 46, storeys: 1 }), { kind: 'house', x: -39, z: 14, turn: Q, level: 3 }, { kind: 'house', x: -39, z: -4, turn: Q, level: 3 }, { kind: 'house', x: -39, z: -18, turn: Q, level: 2 });
  // The north side, on the right: the money-changers' shops, with Fulvius' basilica behind them after 179; the Comitium and the senate house.
  put({ kind: 'portico', x: 23, z: 10, turn: -Q, long: 40, storeys: y <= 179 ? 2 : 1 }, y <= 179 && { kind: 'hall', x: 37, z: 10, turn: -Q, size: 2 }, y > 52 ? { kind: 'curia', x: 33, z: -29, turn: -Q, size: 1.15 } : { kind: 'column', x: 33, z: -29, turn: -Q }, y <= 184 && { kind: 'hall', x: 33, z: -46, turn: -Q, size: 1.3 }, { kind: 'rostra', x: 17, z: -21, turn: -Q }, !early && { kind: 'comitium', x: 22, z: -29, turn: 0 }, y <= 260 && { kind: 'column', x: 11, z: -16, turn: 0 });
  // Use Flavius’ dedication in the area Volcani (Livy 9.46) for the small shrine of Concord.
  put({ kind: 'hill', x: -34, z: -94, turn: 0 }, { kind: 'hill', x: 28, z: -98, turn: 0 }, y <= 121 && { kind: 'temple', x: 5, z: -57, turn: 0, size: 1.5, style: { columns: 6, broad: 8.4, wall: 'white' } }, y <= 304 && y > 121 && { kind: 'temple', x: 12, z: -54, turn: 0, size: .8, style: { columns: 4 } }, y <= 78 && { kind: 'tabularium', x: 0, z: -75, turn: 0 }, { kind: 'temple', x: -34, z: -86, y: 15.5, turn: 0, size: 2, style: { columns: 6, broad: 8.8, h: 5.4, deck: 1.6 } }, { kind: 'temple', x: 30, z: -90, y: 15.5, turn: 0, size: 1, style: { columns: 4 } });
  // The lower end, where the Sacred Way comes in: Vesta's round house and the Regia.
  put({ kind: 'vesta', x: -15, z: 50, turn: 0 }, { kind: 'house', x: 11, z: 55, turn: Math.PI, level: 2 }, y <= 121 && { kind: 'arch', x: 0, z: 61, turn: 0 }, { kind: 'house', x: -30, z: 53, turn: 0, level: 3 }, { kind: 'house', x: 26, z: 52, turn: -Q, level: 3 }, { kind: 'altar', x: 1, z: 6, turn: 0 }, { kind: 'puteal', x: 7, z: 24, turn: 0 }, { kind: 'puteal', x: -6, z: -8, turn: 0 });
  for (let i = 0; i < (early ? 2 : 6); i++) put({ kind: 'honour', x: i % 2 ? 9 : -10, z: 20 - i * 6.5, turn: i % 2 ? -Q : Q, who: i });
  for (let i = 0; i < 7; i++) put({ kind: 'booth', x: i % 2 ? 19.6 : -19.6, z: 26 - i * 5.8, turn: i % 2 ? -Q : Q, trade: i % 3 });
  // The Palatine with the great men's houses over the Forum, the Quirinal and Viminal across the valley of the Subura and its tenements, the Caelian behind.
  const hills = [[-128, 26, 82, 96, 33, .5], [196, -96, 104, 130, 27, .4], [226, 90, 90, 84, 24, .35], [-60, 236, 120, 80, 26, .4], [-20, -250, 150, 90, 12, .5]], d = draughtsman(29, hills, null), keep = (x, z) => x > -58 && x < 60 && z > -140 && z < 74;
  // Livy 21.62 mentions a third storey in 218. Use low houses for earlier views.
  const quarter = (x0, x1, z0, z1, options) => d.quarter(x0, x1, z0, z1,
    { ...options, keep, ...(y > 218 && { tall: 0, thin: early ? .62 : .82 }) });
  quarter(-240, -52, 150, -140, { pitch: 14, level: 3, tall: 4 });
  quarter(48, 330, 190, -300, { pitch: 12.5, every: 3, lane: 3, tall: 46, floors: [3, 5] });
  quarter(-240, 60, 260, 84, { pitch: 13, tall: 26, floors: [3, 4] });
  quarter(-260, 60, -146, -330, { pitch: 14, tall: 20, floors: [3, 4] });
  // On the heights: the Great Mother's temple on the Palatine (191 BCE), Quirinus on his hill (293, Livy 10.46), Diana across on the Aventine side.
  if (y <= 191) d.raised('temple', -112, 74, 0, { size: 1.7, style: { columns: 6, broad: 8.4 }, far: true });
  if (y <= 293) d.raised('temple', 176, -120, -Q, { size: 1.6, style: { columns: 6, broad: 8.4 }, far: true });
  d.raised('temple', -60, 226, Math.PI, { size: 1.6, style: { columns: 6 }, far: true }); d.wall([[-250, -330], [-20, -344], [230, -310], [336, -120], [330, 180]]);
  if (!early) d.line('honour', 5, 10, 38, 0, -5, -Q);
  pieces.push(...d.pieces);
  sights.push(sight('curia', y > 52 ? 'The senate house' : 'Where the senate house stood', y > 80 ? 'Curia Hostilia' : 'Curia Cornelia', 26, -29, 8, y <= 52 ? `The crowd burned it over the body of Clodius in 52. ${y <= 45 ? 'Caesar has ordered a new one, and there is nothing to see of it yet but a fence.' : 'Sulla’s son was given the rebuilding.'} The senate meets in temples, and in the hall by Pompey’s theatre.` : `${y <= 80 ? 'Sulla has rebuilt it larger for his three hundred new men.' : 'King Tullus Hostilius is said to have built it.'} The doors stand open so that the sons may listen from the step.`),
    sight('forum', 'The speakers’ platform', 'Rostra', 13, -21, 7, 'The bronze beaks of the ships of Antium, taken in 338 BCE, are fixed along its front, and the place is named from them.'),
    sight('temple', 'Below the Capitol', 'Clivus Capitolinus', -12, -46, 9, `The street climbs from Saturn’s temple to Jupiter Best and Greatest. ${y <= 83 && y > 69 ? 'The old temple burned in 83 BCE and the new one is still in its scaffolding.' : 'Its roof can be seen from the whole Forum.'}`),
    sight(null, 'The temple of Saturn', 'Aedes Saturni', -17, -36, 7, early ? 'Here Rome keeps its treasury. The men who carry in the bronze stop at the scales.' : 'The treasury of the Roman people lies in its basement: coin, bronze tablets and the standards of the legions.'), sight(null, 'The temple of Castor', 'Aedes Castoris', -18, 33, 8, 'Vowed by the dictator Postumius at Lake Regillus. The Twins watered their horses at the spring beside it.'),
    y > 309 ? sight(null, 'The stalls beside the square', 'Tabernae', 17, 10, 8, 'A butcher hangs the joints in the shade of his awning. A woman tests the edge of a knife before she buys it.') :
      y > 179 ? sight(null, 'The butchers’ and bankers’ shops', 'Tabernae novae', 17, 10, 8, 'The butchers have been moved out and the money-changers have moved in. Gilded shields taken from the Samnites hang along the front.') :
        sight(null, 'The Aemilian and Fulvian basilica', 'Basilica Aemilia et Fulvia', 17, 10, 8, 'Built by the censors of 179 BCE behind the bankers’ shops. Under its roof a man may do business in the rain.'),
    sight(null, y <= 169 ? 'The Sempronian basilica' : 'The old shops', y <= 169 ? 'Basilica Sempronia' : 'Tabernae veteres', -17, 0, 8, y <= 169 ? 'The censor Tiberius Sempronius Gracchus bought the house of Scipio Africanus and the butchers’ stalls to make room for it (Livy 44.16).' : 'Butchers, and a school among them. Verginius took the knife from one of these stalls (Livy 3.48).'),
    sight(null, 'The house of Vesta', 'Aedes Vestae', -11, 45, 7, 'Round, as the first huts were round. The fire inside is lit again every first of March and must never go out.'), y <= 121 && sight(null, 'The temple of Concord', 'Aedes Concordiae', 5, -46, 8, 'Opimius built it in 121 BCE after he had Gaius Gracchus and three thousand others killed. Someone wrote on it by night: Discord built this.'),
    y <= 260 && sight(null, 'The column of Duilius', 'Columna rostrata', 10, -12, 4, 'Set up for the first Roman victory at sea, off Mylae in 260 BCE, with the beaks of the Punic ships on it.'), sight(null, 'The Lacus Curtius', 'Lacus Curtius', -6, -5, 4, 'A dry well where a young man called Curtius rode into the earth in full armour, and it closed over him. That is one of three stories told about it.'));
  return { pieces, land: d.land, great: true, crowd: 1.5, sights: sights.filter(Boolean), start: [2, 57], bounds: [-20, 20, -50, 60], paved: [0, -4, 20, 50] };
}
function town(w, to) {
  const n = w.neighbors[to], p = w.peers.towns[to], seed = to * 41 + w.seed % 97, r = k => noise(seed, k), big = n.population > 1000, pieces = [], sights = [], put = (...x) => pieces.push(...x.filter(Boolean)), side = r(1) < .5 ? 1 : -1;
  put({ kind: 'shrine', x: 0, z: -27, turn: 0, size: big ? 1.35 : 1.05, seed }, { kind: 'curia', x: -side * 26, z: -6, turn: side * Q, size: big ? 1 : .85 }, { kind: 'store', x: side * 27, z: -8, turn: -side * Q, size: 1.25, seed }, { kind: 'altar', x: 0, z: -13, turn: 0 }, { kind: 'puteal', x: side * 9, z: 5, turn: 0 }, { kind: 'album', x: -side * 15, z: 3, turn: side * .3 });
  if (big) put({ kind: 'portico', x: side * 22.5, z: 15, turn: -side * Q, long: 24, storeys: 1 }); put({ kind: 'gate', x: 0, z: 46, turn: 0 });
  for (let i = 0; i < 3; i++) put({ kind: 'honour', x: (i - 1) * 9, z: -17, turn: 0, who: i + seed });
  for (let i = 0; i < 5; i++) put({ kind: 'booth', x: side * (11 + (i % 2) * 5), z: 21 - i * 4.4, turn: -side * Q, trade: i % 3 });
  // Its streets: poorer houses where they are hungry or few, better ones where they are building.
  const fair = p.grown ? 1 : p.hunger ? -1 : 0; for (let i = 0; i < 44; i++) { const lane = i % 11, row = Math.floor(i / 11), x = (lane - 5) * 11.6 + (r(i + 20) - .5) * 2, z = row === 0 ? 34 + r(i) * 2 : -42 - (row - 1) * 11.8; if (row === 0 && Math.abs(x) < 9 || Math.abs(x) < 7 && row === 1) continue; put({ kind: 'house', x, z, turn: row === 0 ? Math.PI : 0, level: Math.max(1, Math.min(3, 2 + fair + (r(i + 70) < .25 ? 1 : r(i + 70) > .7 ? -1 : 0))), far: row > 1 }); }
  for (let i = 0; i < 10; i++) for (const e of [-1, 1]) put({ kind: 'house', x: e * (40 + (i % 2) * 12), z: 22 - Math.floor(i / 2) * 12.5, turn: -e * Q, level: 1 + Math.floor(r(i * 3 + e) * 3), far: i % 2 === 1 });
  sights.push(sight('curia', 'The council house', 'Curia', -side * 17, -6, 7, `The council of ${n.name} meets here: old men, mostly, and one who does the talking.`), sight('temple', 'The town’s temple', 'Aedes', 0, -17, 6.5, 'Bronze gifts from its neighbours stand along the step. There is room for another.'),
    sight('granary', 'The public store', 'Horreum', side * 17, -8, 7, p.hunger ? 'A clerk unlocks it. Two bays of four are swept bare.' : 'A clerk unlocks it and stands back so that you can smell the wheat.'), sight('forum', 'The altar in the square', 'Ara', 0, -9, 4.5, 'What two towns swear to, they swear here, over a pig.'),
    sight(null, 'The gate', 'Porta', 0, 38, 7, `The road home runs out under it. ${p.men} men can be put on this wall.`));
  return { pieces, sights, start: [0, 34], bounds: [-20, 20, -19, 40], paved: [0, 4, 19, 24] };
}
function port(w, to) {
  const name = homeOf(w, to), e = EMPORIA[to - 4], seed = to * 53, r = k => noise(seed, k), pieces = [], put = (...x) => pieces.push(...x);
  put({ kind: 'shrine', x: 14, z: -31, turn: 0, size: 1.5, seed }, { kind: 'quay', x: -13, z: 0, turn: 0 });
  for (let i = 0; i < 4; i++) put({ kind: 'store', x: 29, z: 22 - i * 13, turn: -Q, size: 1.3, seed: seed + i });
  for (let i = 0; i < 6; i++) put({ kind: 'ship', x: -19.5 - (i % 2) * 1.4, z: 31 - i * 15.5, turn: i % 3 === 1 ? Math.PI : 0, big: i % 3 === 0, sail: i }); for (let i = 0; i < 5; i++) put({ kind: 'ship', x: -58 - r(i) * 60, z: -90 + i * 44, turn: r(i + 9) * 6, big: i % 2 === 0, sail: i + 3, under: true });
  for (let i = 0; i < 9; i++) put({ kind: 'booth', x: 11 + (i % 2) * 6, z: 20 - i * 4.2, turn: i % 2 ? Q : -Q, trade: i % 3 }); for (let i = 0; i < 9; i++) put({ kind: 'wares', x: -8.4 + r(i) * 2, z: 32 - i * 8.6, turn: r(i + 5) * 3, load: i % 3 });
  put({ kind: 'crane', x: -11, z: 6, turn: -Q }, { kind: 'altar', x: 14, z: -18, turn: 0 }, { kind: 'honour', x: 2, z: -21, turn: 0, who: to }, { kind: 'puteal', x: 3, z: 14, turn: 0 });
  for (let i = 0; i < 40; i++) { const row = Math.floor(i / 10), x = row < 2 ? 42 + row * 12 : -6 + (i % 10) * 12, z = row < 2 ? 40 - (i % 10) * 12 : -48 - (row - 2) * 12; if (row >= 2 && x < -8) continue; put({ kind: 'house', x, z, turn: row < 2 ? -Q : 0, level: 1 + Math.floor(r(i + 30) * 3), far: row % 2 === 1 }); }
  const sights = [sight('quay', 'The quay', 'Crepido', -8, 0, 7, `Crews of six nations sit on the bollards. ${e.note}`), sight('market', 'The market by the harbour', 'Emporium', 13, 8, 9, `What ${name} sells best lies open on the cloths: ${e.offers.join(' and ')}. They will ask you twice what they want.`), sight('temple', 'The temple over the harbour', 'Aedes', 14, -21, 7, 'Every captain who came home has hung something up in it. A few have hung up the plank they came home on.'), sight(null, 'The warehouses', 'Horrea', 22, 4, 6, `They look for ${e.seeks.join(', ')}, and pay well for it.`), ...(name === 'Alexandria' ? [sight(null, 'The Pharos', 'Pharus', -9, -30, 7, 'Built for the second Ptolemy by Sostratos of Knidos, over a hundred metres high. The fire at the top is seen a night’s sail away.')] : [])];
  return { pieces, sights, start: [-4, 34], bounds: [-12, 21, -26, 38], paved: [6, 4, 19, 40], quay: -13 };
}
/** The estimates for later cities, such as Hiero’s Syracuse or second-century Rome, cannot describe an early visit. */
export function abroadPlan(w, to) {
  const name = homeOf(w, to), kind = kindOf(to), y = year(w);
  const plan = to === ROME ? rome(w) : cityPlan(name, kind, y) ?? (to < 4 ? town(w, to) : port(w, to));
  return { ...plan, kind, name, to, people: plan.great && y <= 273 ? PEOPLE[name] : null };
}
/** Half the ground a piece takes on each axis, for those one cannot walk through. */
const FOOT = Object.freeze({ temple: [4.6, 6], shrine: [4.6, 6], curia: [6, 5.6], store: [4.8, 3.6], hall: [5, 4.8], house: [5.2, 5.2], portico: [0, 2.6], rostra: [4.4, 2.6], honour: [.9, .9], altar: [1.2, 1], puteal: [1, 1], booth: [1.5, 1.1], vesta: [3.6, 3.6], column: [.9, .9], wares: [1.6, 1.2], crane: [1, 1], council: [6, 5.6], tenement: [5.6, 5.1], giant: [1.6, 1.6], tholos: [3.4, 3.4], vats: [4, 4], pool: [8, 8] });
/** Those whose ground depends on how they are drawn. */
const SPREAD = { peripteral: s => [(s.n - 1) * s.span / 2 + 2.6, (s.m - 1) * s.span / 2 + 2.6], stoa: s => [s.long / 2, (s.deep ?? 9) / 2 + 1], magazine: s => [s.long / 2, (s.deep ?? 12) / 2 + .6], court: s => [s.w / 2 + 3.6, s.d / 2 + 3.6], palace: s => [s.w / 2 + 2, s.d / 2 + 2], shipsheds: s => [s.bays * 3.1 + 1, s.deep / 2 + 3], colossus: () => [16, 12] };
export function blocks(plan) {
  return plan.pieces.filter(p => (FOOT[p.kind] || SPREAD[p.kind]) && !p.y && !p.far).map(p => { const s = p.size ?? 1, [a, b] = p.kind === 'portico' ? [p.long / 2, 2.6] : SPREAD[p.kind]?.(p.style) ?? FOOT[p.kind], across = Math.abs(Math.sin(p.turn)) > .5; return [p.x, p.z, (across ? b : a) * s + .35, (across ? a : b) * s + .35]; });
}
export const freeAt = (plan, walls, x, z) => { const [a, b, c, d] = plan.bounds; return x > a && x < b && z > c && z < d && walls.every(([p, q, u, v]) => Math.abs(x - p) > u || Math.abs(z - q) > v); };
/** The sight one stands before, the nearest first. */
export const sightAt = (plan, x, z) => plan.sights.filter(s => Math.hypot(s.x - x, s.z - z) < s.reach).sort((a, b) => Math.hypot(a.x - x, a.z - z) / a.reach - Math.hypot(b.x - x, b.z - z) / b.reach)[0] ?? null;

/** Use visible time for a held direction, including the end of a press between draws. Limit catch-up to
 * a single stride and check collisions at most every 0.165 metres. The calendar is independent. */
export function visitStride(held, walk, start) {
  let last = start;
  return now => {
    if (!Number.isFinite(now) || now <= last) return;
    const seconds = Math.min(.3, (now - last) / 1000);
    last = now;
    const ahead = Number(held.has('up')) - Number(held.has('down'));
    const turn = Number(held.has('right')) - Number(held.has('left'));
    const parts = Math.ceil(seconds / .05);
    for (let i = 0; i < parts; i++) walk(seconds / parts, ahead, turn);
  };
}
