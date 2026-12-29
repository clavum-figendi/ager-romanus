// Within doors. Presentation only: it reads the world and changes nothing.
//
// The street view (scene-walk.js) stops at every threshold. This module says what lies behind one: for a house, a
// granary, a sanctuary or a tavern it returns a plan in metres (rooms, openings, furniture) that scene-interior.js
// builds and the player walks through. Nothing here is stored. The plan is worked out afresh from the parcel, the
// year and the state of the town, so the same door always opens on the same rooms, and what stands in them follows
// the campaign: the grain in the public bins, the jars in a larder, a hearth without fire in a hungry month.
//
// What is history and what is the program's choosing:
//  - The plans are types, not excavated houses. The atrium house follows Vitruvius 6.3 (the Tuscan atrium, roofed
//    on beams with no columns) and Republican houses such as those of Fregellae and Cosa; the lesser houses follow
//    the one- and two-room dwellings and shop-houses found beside them.
//  - Wall plaster keeps to its period: plain limewash with a dark base before about 200 BCE, the moulded stucco
//    "masonry" of the First Style until about 80 BCE, painted architecture after it. Greek and Punic towns had
//    the masonry manner earlier, so they start with it.
//  - Wine jars change shape about 140 BCE (the Greco-Italic amphora gives way to the taller Dressel 1), and the
//    turning hand-mill replaces the saddle quern and the mortar about 200 BCE.
//  - Which household lives behind which door is not in the simulation, which counts people by group. A parcel is
//    given a group in proportion to the groups' numbers, and keeps it while the groups last.
//  - Who is at home follows the Roman hour: clients on the bench at first light, the loom worked through the day,
//    the men in the fields, the tavern full after the seventh hour, everyone asleep in the watches of the night.
//    The petitions that wait for the player's answer (`petitions`) wait as people in his own atrium, as
//    those with business did at a great man's morning greeting. That greeting (the salutatio) is best known from
//    Cicero's time; the tie of patron and client it served is far older. Answering one there is the same command
//    as answering it at the council (main.js), so this module still changes nothing itself.
import { signsOfUse } from './interior-use.js';
import { keyedRandom, clamp } from './kernel.js';
import { housingStanding } from './scene-model.js';
import { localCulture } from './place-look.js';

/** Kinds of interior, by the visual of the work that holds them. */
const KIND = Object.freeze({ housing: 'house', granary: 'horreum', warehouse: 'horreum', temple: 'templum', capitolium: 'templum', tavern: 'caupona' });
const visualOf = (type, definitions) => definitions?.[type]?.visual || type;
/** The year of the campaign, BCE. */
export const yearOf = world => (world?.startYearBCE ?? 240) - Math.floor((world?.day ?? 0) / 360);

/** The manner of a town's interiors in a year: plaster, jars and mills by their dates. */
export function eraOf(world) {
  const year = yearOf(world), culture = localCulture(world?.geography ?? {});
  const early = culture === 'hellenic' || culture === 'punic';
  return {
    year, culture,
    walls: year <= 80 ? 'second' : year <= 200 || early ? 'first' : 'plain',
    amphora: year <= 140 ? 'dressel' : 'grecoitalic',
    mill: year <= 200 ? 'rotary' : 'saddle',
    // Cooking moved from the atrium to a kitchen at the back as houses grew; the old hearth stayed as the Lar's place.
    hearthInAtrium: year > 180
  };
}

/** The kind of interior behind a parcel's door, or null when there is nothing to enter. */
export function interiorKind(world, definitions, tileId) {
  const t = world?.map?.tiles[tileId], b = t?.building; if (!b || (b.progress ?? 100) < 100 || b.condition === 0) return null;
  return KIND[visualOf(b.type, definitions)] ?? null;
}

/**
 * The door a walker stands before: the nearest enterable work within `reach` parcels whose centre lies in front of
 * the walker (heading 0 looks towards +z). Returns { tile, kind, distance } or null.
 */
export function doorBefore(world, definitions, x, z, heading = null, reach = 1.15) {
  const map = world?.map; if (!map || !(x >= 0 && z >= 0 && x < map.width && z < map.height)) return null;
  let best = null;
  for (let v = Math.max(0, Math.floor(z - reach - 1)); v <= Math.min(map.height - 1, Math.floor(z + reach + 1)); v++)for (let u = Math.max(0, Math.floor(x - reach - 1)); u <= Math.min(map.width - 1, Math.floor(x + reach + 1)); u++) {
    const t = map.tiles[v * map.width + u], kind = interiorKind(world, definitions, t.id); if (!kind) continue;
    const large = definitions?.[t.building.type]?.footprint === 2, cx = t.x + (large ? 1 : .5), cz = t.y + (large ? 1 : .5), dx = cx - x, dz = cz - z, d = Math.hypot(dx, dz) - (large ? .5 : 0);
    if (d > reach) continue;
    // In front means within a quarter turn of the gaze; right at the wall anything counts.
    if (heading !== null && d > .62 && (Math.sin(heading) * dx + Math.cos(heading) * dz) / Math.hypot(dx, dz) < .35) continue;
    if (!best || d < best.distance) best = { tile: t.id, kind, distance: d, x: cx, z: cz };
  }
  return best;
}

const PRAENOMINA = ['Lucius', 'Gaius', 'Marcus', 'Publius', 'Quintus', 'Titus', 'Aulus', 'Gnaeus', 'Sextus', 'Manius', 'Numerius', 'Decimus'];
// Plebeian and Italic gentile names of the middle Republic, as inscriptions and the annals give them.
const NOMINA = ['Sextilius', 'Ovius', 'Pomponius', 'Titinius', 'Vibius', 'Statius', 'Caesius', 'Herennius', 'Oppius', 'Plautius', 'Rabirius', 'Salvius', 'Tettius', 'Veturius', 'Albius', 'Novius', 'Papius', 'Cluvius', 'Egnatius', 'Mamilius'];
// Freed people kept the name they had borne as slaves, most often Greek, as a third name after the patron's two.
const FREED = ['Philemo', 'Eros', 'Antiochus', 'Dama', 'Nicephorus', 'Stabilio', 'Philargurus', 'Pilotimus', 'Salvius', 'Chilo'];
const pickOf = (list, world, tile, salt) => list[keyedRandom(world.seed ?? 0, 'interior', salt, tile) % list.length];

/** The nearest water point (well or cistern) to a parcel, in parcels, or Infinity. */
function waterDistance(world, definitions, t) {
  let best = Infinity;
  for (const o of world.map.tiles) { const r = o.building && (o.building.progress ?? 100) >= 100 ? definitions?.[o.building.type]?.role : null; if (r === 'well' || r === 'cistern' || r === 'fountain' || r === 'aqueduct') best = Math.min(best, Math.max(Math.abs(o.x - t.x), Math.abs(o.y - t.y))); }
  return best;
}

/**
 * Who lives behind a house door. The player's house and the leading houses stand where the renderer draws them
 * (scene-model.js housingStanding); every other house is given a social group in proportion to the groups' numbers.
 */
export function householdOf(world, definitions, tileId) {
  const t = world?.map?.tiles[tileId]; if (!t?.building || visualOf(t.building.type, definitions) !== 'housing') return null;
  const groups = world.society?.groups ?? [], realm = world.settlement?.realm, standing = housingStanding(world.map, definitions).get(tileId) ?? null;
  const base = { tile: tileId, standing, water: waterDistance(world, definitions, t) };
  const landed = groups.find(g => g.cohort === 3 && g.legalCondition === 'freeborn') ?? groups.find(g => g.cohort === 3) ?? null;
  if (standing === 'family') {
    const house = realm?.house, head = house?.members.find(m => m.id === house.head), player = world.society?.actors.find(a => a.id === world.society.player);
    const group = groups.find(g => g.id === player?.group) ?? landed;
    return { ...base, tier: 'domus', own: true, name: head?.name ?? player?.name ?? 'Your house', group, members: house?.members ?? [], served: !!head?.served, record: realm?.houses.find(h => h.actor === player?.id) ?? null };
  }
  if (standing === 'stately') {
    const stately = [...housingStanding(world.map, definitions)].filter(([, s]) => s === 'stately').map(([id]) => id).sort((a, b) => a - b), others = (realm?.houses ?? []).filter(h => h.actor !== world.society?.player);
    const record = others.length ? others[stately.indexOf(tileId) % others.length] : null;
    return { ...base, tier: 'domus', own: false, name: record?.name ?? `${pickOf(PRAENOMINA, world, tileId, 'p')} ${pickOf(NOMINA, world, tileId, 'n')}`, group: landed, record, served: true };
  }
  // Enslaved people lived in the households that held them; they are counted there and have no door of their own.
  const pool = groups.filter(g => g.count > 0 && g.cohort !== 3 && g.legalCondition !== 'enslaved'), total = pool.reduce((n, g) => n + g.count, 0);
  if (!total) return { ...base, tier: standing === 'hut' ? 'hut' : 'casa', own: false, name: 'A household', group: null };
  let roll = keyedRandom(world.seed ?? 0, 'interior', 'group', tileId) % total, group = pool[0];
  for (const g of pool) { if (roll < g.count) { group = g; break; } roll -= g.count; }
  const freed = group.legalCondition === 'freed', foreign = group.citizenship === 'peregrine', named = /family|household of|’s? household/i.test(group.name);
  const praenomen = pickOf(PRAENOMINA, world, tileId, 'p'), nomen = pickOf(NOMINA, world, tileId, 'n');
  const name = named ? group.name : foreign ? 'A household of resident foreigners' : freed ? `${praenomen} ${nomen} ${pickOf(FREED, world, tileId, 'f')}` : `${praenomen} ${nomen}`;
  // Artisans and wage-workers keep a shop-house on the street; farmers a house with a yard; the poorest a hut at the edge.
  const tier = standing === 'hut' ? 'hut' : group.cohort === 2 || (freed && group.wealth / Math.max(1, group.count) < 6) ? 'taberna' : 'casa';
  return { ...base, tier, own: false, name, group, freed, foreign, named };
}

const STATUS = { freeborn: 'freeborn', freed: 'freed', enslaved: 'enslaved' }, CITIZEN = { roman: 'Roman citizens', latin: 'of Latin right', peregrine: 'resident foreigners (incolae)', none: '' };
const share = (n, of) => of > 0 ? n / of : 0;

/** What a householder says at the door: one line in the first person on the thing that weighs most, from the town's state. */
export function voiceOf(world, household) {
  const g = household?.group, lines = [];
  const say = (weight, latin, text) => lines.push({ weight, latin, text });
  if (g) {
    if (g.food < 60) say(100 - g.food + 60, 'Esurimus.', 'We are hungry. The jar is scraped and the children ask for bread I do not have.');
    else if (g.food < 90) say(70 - (g.food - 60), 'Parce vivimus.', 'We eat, but thin: porridge with more water in it every week.');
    if ((g.hungryMonths ?? 0) >= 2) say(95, 'Fames diuturna.', 'This is the third month of short commons. People talk of leaving for kin elsewhere.');
    if (g.debt > 0 && g.debt * 4 > g.wealth) say(75, 'Aes alienum premit.', 'The debt eats us. What the harvest brings in goes straight out again to the lender.');
    else if (g.debt > 0) say(40, 'Aes alienum habemus.', 'We owe a little. It is carried, so long as the year is kind.');
    if (g.health < 70) say(85 - g.health / 2, 'Morbus in domo est.', 'There is sickness in the house. We keep the shutters closed and burn what herbs we have.');
    if (g.tenure === 'tenant') say(30, 'Alienum agrum colimus.', 'We work another man’s land. The rent comes due whether the ears fill or not.');
  }
  if (household && household.water > 4 && household.tier !== 'domus') say(58, 'Aqua longe petenda est.', 'The water is a long carry from here. A well nearer this street would spare the women half the morning.');
  if (world.activeLevy) say(66, 'Filius meus militat.', 'My son went with the levy. His share of the field stands waiting for him.');
  if ((world.taxRate ?? 0) >= 12) say(50 + (world.taxRate - 12) * 3, 'Tributum grave est.', 'The tribute is heavy this year. Coin leaves this house faster than it comes.');
  if (world.weather === 'drought' || world.weather === 'dry') say(45, 'Caelum siccum.', 'No rain. The cistern rings hollow when the bucket goes down.');
  if (world.weather === 'storm') say(42, 'Tempestas.', 'Hear that on the tiles. Pray the roof holds and the grain keeps dry.');
  if ((world.festivalUntil ?? 0) > (world.day ?? 0)) say(48, 'Feriae sunt.', 'It is a feast day. No one works who can help it, and there is meat for once.');
  if (world.settlement?.world?.epidemic) say(90, 'Pestilentia.', 'The sickness is in the town. We do not go to the market unless we must.');
  if (world.population > (world.housing ?? Infinity) * .95) say(38, 'Anguste habitamus.', 'Two families under this roof now. There is land enough, if only streets were laid to it.');
  const support = world.factions?.find(f => f.id === (g?.cohort === 3 ? 'landowners' : 'people'))?.support;
  if (Number.isFinite(support)) {
    if (support >= 70) say(34, 'Bene geris rem publicam.', 'People here speak well of the magistrates this year. You will have this house’s vote.');
    else if (support < 45) say(56, 'Male audis.', 'I will say it plainly: this street does not think much of the magistrates. Votes are earned.');
  }
  if (!lines.length) say(1, 'Salve.', 'Nothing to complain of. The jar is full, the roof is sound and the Lar has his garland.');
  lines.sort((a, b) => b.weight - a.weight);
  return { latin: lines[0].latin, text: lines[0].text, also: lines.slice(1, 3).map(l => l.text) };
}

// ---- plans ----------------------------------------------------------------------------------------------------

/** A room: an upright box in metres. `roof`: flat, compluvium, open, pitched or thatch. */
const room = (id, name, latin, x0, x1, z0, z1, height, more = {}) => ({ id, name, latin, x0, x1, z0, z1, height, floor: 'earth', roof: 'flat', walls: 'plain', ...more });
/** A doorway between two rooms (or the street) at a point of their shared wall; `axis` is the wall's direction. */
const opening = (a, b, x, z, axis, width, height = 2.1, more = {}) => ({ a, b, x, z, axis, width, height, ...more });
const prop = (type, x, z, turn = 0, label = '', text = '', more = {}) => ({ type, x, z, turn, label, text, ...more });

function jarsFor(fraction, most) { return Math.max(0, Math.min(most, Math.round(fraction * most))); }

function domusPlan(world, era, household) {
  const g = household.group, larder = clamp((g?.food ?? 100) / 100, 0, 1), rich = clamp(share(g?.wealth ?? 0, g?.count ?? 1) / 600, .35, 1);
  const wallStyle = era.walls, rooms = [
    room('fauces', 'the entrance passage', 'fauces', -1, 1, 0, 3.6, 3.4, { floor: 'signinum', walls: wallStyle }),
    room('atrium', 'the atrium', 'atrium', -4.6, 4.6, 3.6, 14.6, 5.6, { floor: 'signinum', walls: wallStyle, roof: 'compluvium', hole: { x: 0, z: 8.6, w: 2.6, d: 3.4 } }),
    room('ala-w', 'the left wing', 'ala', -7, -4.6, 11, 14.6, 4.2, { floor: 'signinum', walls: wallStyle }),
    room('ala-e', 'the right wing', 'ala', 4.6, 7, 11, 14.6, 4.2, { floor: 'signinum', walls: wallStyle }),
    room('tablinum', 'the tablinum', 'tablinum', -2.3, 2.3, 14.6, 18.8, 4, { floor: 'signinum', walls: wallStyle }),
    room('hortus', 'the garden', 'hortus', -7, 7, 18.8, 27, 2.6, { floor: 'garden', walls: 'garden', roof: 'open', tall: { z0: 6.4 } })
  ];
  const openings = [
    opening('street', 'fauces', 0, 0, 'x', 1.5, 2.6, { door: 'leaves' }),
    opening('fauces', 'atrium', 0, 3.6, 'x', 2, 3.2),
    opening('atrium', 'ala-w', -4.6, 12.8, 'z', 3.4, 3.8),
    opening('atrium', 'ala-e', 4.6, 12.8, 'z', 3.4, 3.8),
    opening('atrium', 'tablinum', 0, 14.6, 'x', 4.2, 3.7),
    opening('tablinum', 'hortus', 0, 18.8, 'x', 2.6, 2.6)
  ];
  const props = [
    prop('impluvium', 0, 8.6, 0, 'Impluvium', 'The basin under the opening of the roof. Rain from the four inward slopes falls here and runs down to a cistern cut under the floor: this is the house’s water.', { w: 2.6, d: 3.4 }),
    prop('puteal', 1.9, 10.6, 0, 'Puteal', 'The mouth of the cistern, with the grooves the rope has worn in its lip.'),
    prop('cartibulum', 0, 11.3, 0, 'Cartibulum', 'A stone table at the head of the basin with the bronze vessels set out on it. Varro remembered one in many houses when he was a boy (De lingua Latina 5.125).'),
    prop('arca', -4.05, 6.2, Math.PI / 2, 'Arca', 'The strongbox, iron-bound and fixed to the floor: the house’s coin, its bonds and its seal.', { rich }),
    prop('loom', 3.9, 6.4, -Math.PI / 2, 'Tela', 'The upright loom, the warp hung with clay weights. Cloth for the household was made in the atrium under the eye of the mistress of the house; Lucretia was found spinning late among her maids (Livy 1.57).'),
    prop('woolbasket', 3.5, 7.6, 0, 'Quasillum', 'A basket of washed wool and a distaff.'),
    prop('lectus', -2.9, 13.9, 0, 'Lectus genialis', 'The marriage bed, kept made up in the atrium facing the door. No one sleeps in it: it stands for the marriage on which the house rests.'),
    prop('bench', -2.7, 4.0, 0, 'Subsellium', 'A bench for those who wait. Clients came to greet their patron in the first hours of the day.'),
    prop('table', 0, 16.9, 0, 'Mensa', 'The master’s table: wax tablets, a stylus, and the accounts of the estate.', { tablets: true }),
    prop('chair', 0, 17.7, Math.PI, 'Sella', 'A folding seat.'),
    prop('scrolls', 1.95, 17.6, -Math.PI / 2, 'Tabulae', 'The house’s records: leases, receipts, letters. The tablinum takes its name from them (tabulae).'),
    prop('lampstand', -1.9, 15.2, 0, 'Lychnuchus', 'A bronze stand with oil lamps.', { light: true }),
    prop('figtree', -4.6, 23.6, 0, 'Ficus', 'A fig tree.'),
    prop('beds', 2.6, 23, 0, 'Hortus', 'Cabbage, leeks, onions, garlic, herbs. Farmers called the garden their second flitch of bacon (Cicero, De senectute 56), and Cato held cabbage the best of all vegetables (De agri cultura 156).', { w: 6.5, d: 5 }),
    prop('dolium', -5.9, 20.2, 0, 'Dolium', 'A great storage jar, sunk a little into the ground to keep its contents cool.'),
    prop('door', -4.6, 5.4, Math.PI / 2, 'Cubiculum', 'A bedroom: a narrow room with a bed and a chest, closed off by a door or a curtain.'),
    prop('door', -4.6, 8.9, Math.PI / 2, 'Cubiculum', 'A bedroom.'),
    prop('door', 4.6, 8.9, -Math.PI / 2, 'Cubiculum', 'A bedroom.'),
    prop('curtain', 4.6, 5.0, -Math.PI / 2, 'Cella', 'A storeroom behind a curtain.')
  ];
  // Stores stand in the wings: what the household has laid by shows in how many jars are there.
  const jars = jarsFor(larder * (.5 + .5 * rich), 8);
  for (let i = 0; i < jars; i++) props.push(prop('amphora', -6.6 + (i % 4) * .52, 14.25 - Math.floor(i / 4) * .5, 0, i ? '' : 'Amphorae', i ? '' : `Wine and oil in ${era.amphora === 'dressel' ? 'the tall jars potters now make for export' : 'jars of the Greco-Italic shape'}, stoppered with cork and pitch.`, { lean: true }));
  props.push(prop(era.mill === 'rotary' ? 'quern' : 'saddlequern', 6.2, 14, 0, era.mill === 'rotary' ? 'Mola manuaria' : 'Pila et mola', era.mill === 'rotary' ? 'A turning hand-mill of lava stone, a new thing in Italy in these generations.' : 'A mortar and a grinding slab. Emmer is pounded to free the grain, then crushed: Pliny says the Romans lived long on porridge, not bread (Natural History 18.83).'));
  props.push(prop('sacks', 5.6, 11.8, 0, 'Far', `Emmer in sacks. ${larder < .6 ? 'There are fewer than there should be.' : 'Enough to see the house to harvest.'}`, { n: jarsFor(larder, 5) }));
  if (era.hearthInAtrium) props.push(prop('hearth', -3.7, 11.2, 0, 'Focus', 'The hearth, and the seat of the Lar who guards the household. On the Kalends, Nones and Ides it is hung with a garland and the Lar is prayed to (Cato, De agri cultura 143).', { lit: larder > .25, garland: true }));
  else props.push(prop('shrine', -4.45, 11.2, Math.PI / 2, 'Lararium', 'The shrine of the Lar and the Penates. The cooking fire has moved to a kitchen at the back, and the gods of the hearth are kept here with a lamp and a garland.', { garland: true }));
  if (household.served) props.push(prop('arms', -.86, 2.9, Math.PI / 2, 'Arma', 'The shield and spear of a man who has served. A citizen kept the arms he was enrolled with; spoils taken from an enemy were fixed to the house and stayed there even when it was sold (Pliny, Natural History 35.7).'));
  return { rooms, openings, props, start: { x: 0, z: .8, heading: 0 } };
}

function casaPlan(world, era, household) {
  const g = household.group, larder = clamp((g?.food ?? 100) / 100, 0, 1);
  const rooms = [
    room('room', 'the living room', 'casa', -3.4, 3.4, 0, 6.2, 3.1, { floor: 'earth', walls: 'rough', roof: 'pitched' }),
    room('yard', 'the yard', 'area', -3.4, 3.4, 6.2, 11, 2.2, { floor: 'yard', walls: 'garden', roof: 'open', tall: { z0: 4.7 } })
  ];
  const openings = [opening('street', 'room', -1.2, 0, 'x', 1.1, 2, { door: 'leaves' }), opening('room', 'yard', 1.4, 6.2, 'x', 1.1, 1.95)];
  const props = [
    prop('hearth', 1.6, 2.6, 0, 'Focus', 'The hearth in the middle of the room. The smoke finds its own way out through the tiles; the rafters above are black with it.', { lit: larder > .2, garland: true, low: true }),
    prop('cauldron', 1.6, 2.6, 0, 'Aenum', larder > .5 ? 'Puls: emmer porridge with beans, the daily food.' : larder > .2 ? 'A thin porridge.' : 'The pot is empty.'),
    prop('table', -1.6, 3.9, Math.PI / 2, 'Mensa', 'A table with bowls of the black-glazed ware every house has, a jug and a salt cellar.', { bowls: true }),
    prop('stool', -.8, 3.4, 0, 'Scamnum', 'A stool.'), prop('stool', -.8, 4.5, 0, '', ''),
    prop('bed', -2.6, 1.3, 0, 'Lectus', 'A bed of boards and webbing with a straw mattress, shared by the family.'),
    prop('chest', 2.9, 5.5, -Math.PI / 2, 'Arca', 'A chest for the good cloak, the citizen’s papers and what coin there is.'),
    prop('loom', 2.95, .9, -Math.PI / 2, 'Tela', 'A loom. The household’s cloth is made at home.', { small: true }),
    prop(era.mill === 'rotary' ? 'quern' : 'saddlequern', .1, 5.5, 0, era.mill === 'rotary' ? 'Mola manuaria' : 'Pila et mola', era.mill === 'rotary' ? 'A turning hand-mill.' : 'A mortar for pounding emmer and a slab for grinding it.'),
    prop('lamp', -1.6, 3.9, 0, '', '', { light: true, high: .82 }),
    prop('testum', -2.2, 8.4, 0, 'Testum', 'A clay baking cover. The loaf is set on the hot hearthstone, the cover put over it and embers heaped round: Cato gives the recipe (De agri cultura 74).'),
    prop('figtree', 2.2, 9.4, 0, 'Ficus', 'A fig tree.'),
    prop('waterjar', -2.7, 6.9, 0, 'Urna', household.water > 4 ? 'Water carried from a well some streets away.' : 'Water from the public well.'),
    prop('beds', -.4, 9.6, 0, 'Hortus', 'A few rows of cabbage, onions and beans.', { w: 3.2, d: 2 })
  ];
  const jars = jarsFor(larder, 4);
  for (let i = 0; i < jars; i++) props.push(prop('dolium', -2.9 + i * .78, 5.6, 0, i ? '' : 'Dolia', i ? '' : 'Storage jars for grain, beans and oil. A household lives from one harvest to the next out of these.', { small: true }));
  if (!jars) props.push(prop('dolium', -2.9, 5.6, 0, 'Dolium', 'An empty storage jar, turned on its side.', { small: true, fallen: true }));
  return { rooms, openings, props, start: { x: -1.2, z: .7, heading: 0 } };
}

function hutPlan(world, era, household) {
  const larder = clamp((household.group?.food ?? 100) / 100, 0, 1);
  return {
    rooms: [room('room', 'the hut', 'casa', -2.6, 2.6, 0, 5.6, 2.1, { floor: 'earth', walls: 'wattle', roof: 'thatch' })],
    openings: [opening('street', 'room', 0, 0, 'x', 1, 1.8, { door: 'hurdle' })],
    props: [
      prop('hearth', 0, 3, 0, 'Focus', 'A hearth of stones on the earth floor. Huts of posts, wattle and thatch like this one were still the homes of the poor; the Romans kept one on the Palatine and called it the house of Romulus.', { lit: larder > .2, low: true }),
      prop('cauldron', 0, 3, 0, 'Olla', larder > .4 ? 'Porridge.' : 'Little in the pot.'),
      prop('bed', -1.8, 4.4, 0, 'Lectus', 'A bed of straw on a frame of poles.'),
      prop('dolium', 2, 4.9, 0, 'Dolium', 'The household’s grain.', { small: true, fallen: larder < .2 }),
      prop('saddlequern', 1.7, 1.2, 0, 'Pila', 'A mortar and pestle for pounding emmer.'),
      prop('stool', -.9, 2.4, 0, '', ''), prop('waterjar', -2.1, .7, 0, 'Urna', 'Water.')
    ],
    start: { x: 0, z: .6, heading: 0 }
  };
}

const TRADES = [
  ['a potter', 'figulus', 'A kick-wheel, wet clay under a cloth, and bowls drying on the boards before they go to the kiln.'],
  ['a smith', 'faber ferrarius', 'An anvil on its block, tongs, hammers, and hoes and sickles waiting for new edges.'],
  ['a cobbler', 'sutor', 'Lasts, an awl, waxed thread and a hide cut into soles.'],
  ['a carpenter', 'faber tignarius', 'An adze, a bow-drill, a saw in its frame and a door half made.'],
  ['a fuller', 'fullo', 'Vats, fuller’s earth, and cloth hung to bleach over a frame.']
];
function tabernaPlan(world, era, household) {
  const larder = clamp((household.group?.food ?? 100) / 100, 0, 1), trade = TRADES[keyedRandom(world.seed ?? 0, 'interior', 'trade', household.tile) % TRADES.length];
  return {
    trade,
    rooms: [room('shop', 'the shop', 'taberna', -2.5, 2.5, 0, 7.6, 3.9, { floor: 'earth', walls: 'rough', roof: 'flat', loft: { z0: 4.2, height: 2.25 } })],
    openings: [opening('street', 'shop', 0, 0, 'x', 3.2, 2.7, { door: 'shutters' })],
    props: [
      prop('workbench', -1.75, 2.3, Math.PI / 2, trade[1][0].toUpperCase() + trade[1].slice(1), `The shop of ${trade[0]}. ${trade[2]}`, { trade: trade[1] }),
      prop('counter', 1.5, .75, 0, 'Mensa', 'The counter on the street. The whole front of a taberna opens by day; at night grooved boards slide across it and are barred.'),
      prop('ladder', 2.1, 4, 0, 'Pergula', 'The loft over the back of the shop, where the family sleeps. To be “born in a pergula” was to be born poor.'),
      prop('hearth', -1.6, 6.6, 0, 'Focus', 'A small hearth and a pot.', { lit: larder > .2, low: true }),
      prop('dolium', 1.8, 6.9, 0, 'Dolium', 'Grain for the household.', { small: true, fallen: larder < .2 }),
      prop('stool', -.2, 5.6, 0, '', ''), prop('lamp', 1.5, .75, 0, '', '', { light: true, high: 1 }),
      prop('amphora', 2.2, 5.9, 0, 'Amphora', 'Oil for the lamps and the pot.', { lean: true })
    ],
    start: { x: 0, z: .7, heading: 0 }
  };
}

function horreumPlan(world, era) {
  const need = Math.max(1, world.population ?? 1) * 10, fill = clamp((world.grain ?? 0) / need, 0, 1), bins = 8, full = fill * bins;
  const props = [
    prop('scales', 0, 2.2, 0, 'Trutina et modius', 'The beam balance and the modius, the measure by which grain is taken in and given out. A modius holds sixteen sextarii, about 8.7 litres. The weight depends on the grain and how dry it is.'),
    prop('table', -2.3, 1.4, Math.PI / 2, 'Tabulae', 'The keeper’s tally: what came in at harvest, what has gone to rations, what remains.', { tablets: true }),
    prop('lamp', -2.3, 1.4, 0, '', '', { light: true, high: .82 }),
    prop('sacks', 2.4, 1.5, 0, 'Sacci', 'Sacks ready for the carts.', { n: jarsFor(fill, 6) })
  ];
  for (let i = 0; i < bins; i++) {
    const side = i % 2 ? 1 : -1, row = Math.floor(i / 2), level = clamp(full - i, 0, 1);
    props.push(prop('bin', side * 2.45, 4.6 + row * 3.1, side > 0 ? Math.PI : 0, i ? '' : 'Granarium', i ? '' : 'Grain lies in bins on a raised floor, away from the damp. Varro wants a granary open to the north and east winds, and Cato has its walls washed with olive lees against weevils and mice (Varro, Res rusticae 1.57; Cato, De agri cultura 92).', { level, w: 2.5, d: 2.7 }));
  }
  return {
    fill, rooms: [room('hall', 'the granary', 'horreum', -3.8, 3.8, 0, 17, 4.6, { floor: 'planks', walls: 'lees', roof: 'pitched', posts: true, slits: true })],
    openings: [opening('street', 'hall', 0, 0, 'x', 1.9, 2.5, { door: 'leaves' })], props, start: { x: 0, z: .8, heading: 0 }
  };
}

function templumPlan(world, era) {
  const votives = era.year > 100;
  const props = [
    prop('statue', 0, 8.3, Math.PI, 'Signum', 'The god’s image, of painted terracotta as the old temples of Latium and Etruria had them. Marble came later: the elder Cato complained of those who laughed at the clay gods of Rome (Livy 34.4).'),
    prop('offeringtable', 0, 6.1, 0, 'Mensa', 'The table for offerings: cakes, first fruits, a bowl for wine. The altar where animals are killed stands outside, before the steps.'),
    prop('thymiaterion', -1.3, 6.3, 0, 'Turibulum', 'An incense burner.', { light: true }),
    prop('thymiaterion', 1.3, 6.3, 0, '', '', { light: true }),
    prop('lampstand', -2.2, 3.2, 0, 'Lychnuchus', 'Lamps.', { light: true }),
    prop('chest', 2.35, 2.2, -Math.PI / 2, 'Thesaurus', 'The offering chest, with a slot in its lid for coins.')
  ];
  if (votives) props.push(prop('votives', -2.45, 5.2, Math.PI / 2, 'Donaria', 'Gifts of clay left with a prayer or in thanks: heads, hands, feet, swaddled infants. Sanctuaries across central Italy are full of them in these centuries.'), prop('votives', 2.45, 5.2, -Math.PI / 2, '', ''));
  else props.push(prop('shelf', -2.45, 5.2, Math.PI / 2, 'Donaria', 'Bronze and silver vessels given by the town’s families. The clay heads and limbs of earlier generations are no longer offered.'));
  return {
    rooms: [room('cella', 'the cella', 'cella', -2.9, 2.9, 0, 9.4, 5.4, { floor: 'slabs', walls: era.walls === 'plain' ? 'plain' : era.walls, roof: 'pitched', dark: true })],
    openings: [opening('street', 'cella', 0, 0, 'x', 2.2, 3.9, { door: 'leaves' })], props, start: { x: 0, z: .9, heading: 0 }
  };
}

function cauponaPlan(world, era) {
  const wine = clamp(((world.inventory?.wine ?? 0) + 20) / 60, .25, 1);
  const props = [
    prop('counter', -1.9, 1.2, Math.PI / 2, 'Mensa', 'The counter, with cups of the black-glazed ware and a mixing bowl. Wine is drunk with water, hot in winter.', { long: true, cups: true }),
    prop('hearth', 2.6, 6.6, 0, 'Focus', 'The cook-fire. A popina sells what a poor man’s room has no hearth to cook: boiled beans, sausage, hot porridge.', { lit: true, low: true }),
    prop('cauldron', 2.6, 6.6, 0, 'Aenum', 'Beans and bacon.'),
    prop('table', -1.3, 4.5, 0, 'Tabula lusoria', 'A table with a board scratched into it and a scatter of knucklebones. The comedies of Plautus are full of men dicing in such places.', { game: true }),
    prop('stool', -2.1, 4.5, 0, '', ''), prop('stool', -.5, 4.5, 0, '', ''), prop('stool', -1.3, 5.3, 0, '', ''),
    prop('table', 1.2, 3.1, 0, 'Mensa', 'A table and benches. Men sat to drink; reclining was for dinners at home.', { bowls: true }),
    prop('bench', 1.2, 2.3, 0, '', ''), prop('bench', 1.2, 3.9, 0, '', ''),
    prop('lamp', 1.2, 3.1, 0, '', '', { light: true, high: .82 }), prop('lamp', -1.9, 1.2, 0, '', '', { light: true, high: 1.05 })
  ];
  const jars = jarsFor(wine, 7);
  for (let i = 0; i < jars; i++) props.push(prop('amphora', -2.9 + i * .5, 7.25, 0, i ? '' : 'Vinum', i ? '' : `Wine in ${era.amphora === 'dressel' ? 'Dressel 1 jars' : 'Greco-Italic jars'}, pitched inside. ${wine < .5 ? 'The row is short: wine is scarce in the town.' : ''}`, { lean: true }));
  return {
    rooms: [room('room', 'the tavern', 'caupona', -3.3, 3.3, 0, 7.8, 3.3, { floor: 'earth', walls: 'rough', roof: 'flat' })],
    openings: [opening('street', 'room', .6, 0, 'x', 2.6, 2.5, { door: 'shutters' })], props, start: { x: .6, z: .7, heading: 0 }
  };
}

// ---- who is at home ---------------------------------------------------------------------------------------------

/** The hour as one number: 1 to 12 by day, 13 to 16 for the four watches of the night. With no hour given, mid-morning. */
export const hourNumber = hour => !hour ? 4 : hour.night ? 12 + (hour.index ?? 1) : hour.index ?? 4;
const person = (id, role, x, z, turn, label, text, more = {}) => ({ id, role, x, z, turn, label, text, pose: 'stand', act: 'wait', dress: 'tunic', ...more });
// Petitions that come from Rome, the council or the priests are brought by men in the toga; the rest by townsmen in tunics.
const TOGATE = new Set(['festival', 'prodigy', 'omen', 'tributum', 'requisition', 'levy', 'contingent', 'colonists', 'benefaction', 'games-abroad', 'marriage', 'players', 'debt']);
/** Where petitioners stand in the atrium, between the stone table and the tablinum. */
const AUDIENCE = [[.3, 13.2], [1.5, 13.2], [-.9, 13.2], [2.7, 13.2]];

/** The people in a building at an hour (see the head of this file). Each stands or sits at a point of the plan. */
function peopleOf(world, era, type, household, body, hour, visitors = [], pleas = world.decisions ?? []) {
  const h = hourNumber(hour), day = h <= 12, out = [], has = t => body.props.some(p => p.type === t);
  if (type === 'domus') {
    if (!day) return out;
    // Those known by name who have come to the master of the house stand first, and have the faces they have elsewhere. However many they are, one petitioner has his place.
    const petitions = household.own ? pleas.slice(0, Math.max(1, AUDIENCE.length - visitors.length)) : [], callers = household.own ? visitors.slice(0, AUDIENCE.length - petitions.length) : [];
    callers.forEach((v, i) => out.push(person(v.id, v.role, ...AUDIENCE[i], Math.PI, v.name, v.text, { ...v, seed: world.seed })));
    out.push(person('ianitor', 'slave', 1.7, 4.5, Math.PI * .86, 'Ianitor', 'The doorkeeper, one of the household’s slaves. He knows every client by name, and who is to be let in.', { dress: 'work' }));
    if (h >= 2 && h <= 11) out.push(person('lanifica', 'woman', 3.12, 6.4, Math.PI / 2, 'Lanifica', 'A woman of the house at the loom. “She kept the house; she worked wool” is the praise cut on a Roman wife’s tomb (the epitaph of Claudia, CIL I² 1211).', { dress: 'palla', act: 'weave' }));
    if (has('hearth') && (h <= 2 || h >= 9)) out.push(person('ancilla', 'slave', -2.85, 11.2, -Math.PI / 2, 'Ancilla', 'A slave woman of the house tends the fire. Households did not yet keep a cook: for a feast one was hired in the market (Pliny, Natural History 18.108).', { dress: 'workwoman', act: 'stir' }));
    if (h <= 2) {
      const n = clamp(Math.round((household.record?.clients ?? 12) / 10), 1, 3), seats = [[-3.1, 4.0, 0, 'sit'], [-2.3, 4.0, 0, 'sit'], [-1.2, 5.1, .5, 'stand']];
      for (let i = 0; i < n; i++) out.push(person('cliens-' + i, 'client', seats[i][0], seats[i][1], seats[i][2], 'Cliens', 'A client, come in his toga to greet his patron at first light. If he is asked he will walk down to the forum at his side.', { dress: 'toga', pose: seats[i][3] }));
    }
    if (household.own) petitions.forEach((d, i) => out.push(person('petition/' + d.id, 'petitioner', ...AUDIENCE[i + callers.length], Math.PI, d.title, 'Waits for your answer. Walk up to him to hear it.', { dress: TOGATE.has(d.kind) ? 'toga' : 'tunic', petition: d.id })));
    else if (h <= 6) out.push(person('dominus', 'householder', 0, 17.7, Math.PI, 'Paterfamilias', 'The head of the house at his accounts.', { dress: 'toga', pose: 'sit', act: 'write', speaks: true }));
    else out.push(person('domina', 'woman', -1.3, 15.6, Math.PI * .9, 'Materfamilias', 'The mistress of the house. Her husband is at the forum.', { dress: 'palla', speaks: true }));
  } else if (type === 'casa') {
    if (!day) return out;
    const cooking = h <= 2 || h >= 10;
    out.push(cooking ? person('mater', 'woman', .82, 2.6, Math.PI / 2, 'Materfamilias', 'The woman of the house at the pot.', { dress: 'palla', act: 'stir', speaks: true }) : person('mater', 'woman', 2.2, .95, Math.PI / 2, 'Materfamilias', 'The woman of the house at her loom.', { dress: 'palla', act: 'weave', speaks: true }));
    if (h <= 1 || h >= 11) out.push(person('pater', 'man', -.8, 3.4, -Math.PI / 2, 'Paterfamilias', 'The man of the house, in from the fields.', { pose: 'sit' }));
  } else if (type === 'hut') {
    if (day) out.push(person('pater', 'man', -.9, 2.4, .98, 'Paterfamilias', 'He hires out his arms at harvest and vintage and keeps a few rows of beans.', { pose: 'sit', dress: 'work', speaks: true }));
  } else if (type === 'taberna') {
    if (day && h <= 11) out.push(person('faber', 'man', -.92, 2.3, -Math.PI / 2, body.trade[1][0].toUpperCase() + body.trade[1].slice(1), `${body.trade[0][0].toUpperCase()}${body.trade[0].slice(1)} at his bench.`, { act: 'work', dress: 'work', speaks: true }));
  } else if (type === 'horreum') {
    if (day && h <= 11) out.push(person('horrearius', 'man', -1.5, 1.4, -Math.PI / 2, 'Horrearius', 'The keeper of the granary, a public slave, at his tally.', { act: 'write', dress: 'work' }));
  } else if (type === 'templum') {
    if (day) out.push(person('aedituus', 'man', 2.1, 3.6, -2.3, 'Aedituus', 'The keeper of the temple. He opens the doors at dawn, trims the lamps and looks after what has been given to the god.'));
    if (h >= 2 && h <= 5) out.push(person('supplex', 'woman', 0, 4.7, 0, 'Supplex', 'She prays standing, her hands raised with the palms turned up to the god.', { dress: 'palla', act: 'pray' }));
  } else if (type === 'caupona') {
    if (h <= 13) out.push(person('caupo', 'man', -2.78, 1.3, Math.PI / 2, 'Caupo', 'The innkeeper.', { dress: 'work' }));
    if (h >= 6 && h <= 13) out.push(person('aleator-0', 'man', -2.1, 4.5, Math.PI / 2, 'Aleator', 'A man at dice.', { pose: 'sit', act: 'dice' }), person('aleator-1', 'man', -.5, 4.5, -Math.PI / 2, '', '', { pose: 'sit', act: 'dice', dress: 'work' }));
  }
  return out;
}

/** The parcel of the player's own house, or null where the town has none standing. */
export function ownHouse(world, definitions) {
  if (!world?.settlement?.realm?.house) return null;
  for (const [id, s] of housingStanding(world.map, definitions)) if (s === 'family' && interiorKind(world, definitions, id) === 'house') return id;
  return null;
}

const TITLES = {
  domus: ['Domus', 'an atrium house'], casa: ['Casa', 'a townsman’s house'], hut: ['Casa', 'a hut of wattle and thatch'], taberna: ['Taberna', 'a shop with a loft'],
  horreum: ['Horreum', 'the public granary'], templum: ['Cella', 'the room of the god'], caupona: ['Caupona', 'a tavern']
};
const SOURCES = {
  domus: 'Vitruvius 6.3 on the Tuscan atrium; Republican houses at Fregellae, Cosa and Pompeii. The plan is a type, not an excavated house.',
  casa: 'Small houses of one room and a yard, as at Cosa and in the early streets of Pompeii. A type, not an excavated house.',
  hut: 'Wattle-and-daub huts with thatch, known from post-holes across Italy and from the hut the Romans preserved on the Palatine.',
  taberna: 'Shop-houses with a wide street front and a sleeping loft, as beside the fora of Republican towns.',
  horreum: 'Varro, Res rusticae 1.57; Cato, De agri cultura 92; Vitruvius 6.6.4. Its size and bins are the game’s.',
  templum: 'Italic temples with terracotta images and revetments; votive deposits of central Italy, fourth to second century BCE.',
  caupona: 'Plautus’ taverns and gaming; cook-shops of Republican towns. The furnishing is a reconstruction.'
};

/**
 * The interior behind a parcel's door, or null. `title`/`latin` head the strip, `facts` are short pairs for the card,
 * `voice` is what the householder says, `rooms`/`openings`/`props` are the plan in metres with the street door at
 * the origin and the house running towards +z.
 */
export function interiorPlan(world, definitions, tileId, at = {}) {
  const kind = interiorKind(world, definitions, tileId); if (!kind) return null;
  const era = eraOf(world), household = kind === 'house' ? householdOf(world, definitions, tileId) : null;
  const type = kind === 'house' ? household.tier : kind;
  const body = type === 'domus' ? domusPlan(world, era, household) : type === 'casa' ? casaPlan(world, era, household) : type === 'hut' ? hutPlan(world, era, household)
    : type === 'taberna' ? tabernaPlan(world, era, household) : type === 'horreum' ? horreumPlan(world, era) : type === 'templum' ? templumPlan(world, era) : cauponaPlan(world, era);
  const [latin, plain] = TITLES[type], facts = [];
  let title = plain[0].toUpperCase() + plain.slice(1), lead = '', voice = null;
  if (household) {
    const g = household.group;
    title = household.own ? 'Your own house' : household.tier === 'domus' ? `The house of ${household.name}` : household.named || household.foreign ? household.name : `The house of ${household.name}`;
    lead = household.own ? 'The house of your family, by the forum.' : household.tier === 'domus' ? 'One of the leading houses of the town.' : household.tier === 'taberna' ? `${body.trade[0][0].toUpperCase()}${body.trade[0].slice(1)}’s shop, with the family’s loft above.` : household.tier === 'hut' ? 'A hut at the edge of the town.' : 'A household of the town.';
    if (g) {
      facts.push(['Standing', `${STATUS[g.legalCondition] ?? g.legalCondition}${CITIZEN[g.citizenship] ? ', ' + CITIZEN[g.citizenship] : ''}`]);
      facts.push(['Holds its land', g.tenure === 'tenant' ? 'as a tenant' : 'as owner']);
      facts.push(['Fed', `${Math.round(g.food)}%`], ['Health', `${Math.round(g.health)}`]);
      if (g.debt > 0) facts.push(['Debt', `${Math.round(g.debt)} coins across the group`]);
    }
    const r = household.record;
    if (r) { if (r.clients) facts.push(['Clients', String(r.clients)]); if (r.priest) facts.push(['Priesthood', r.priest]); if (r.patron) facts.push(['Patron at Rome', `the ${r.patron} family`.replace(/ius family$/, 'ii')]); if (r.trade) facts.push(['Trade', r.trade]); }
    if (household.own && household.members?.length) facts.push(['Household', `${household.members.length} of the family`]);
    if (household.tier === 'domus') { const held = (world.society?.groups ?? []).filter(x => x.legalCondition === 'enslaved').reduce((n, x) => n + x.count, 0); if (held) facts.push(['Enslaved in the leading houses', `${held} people in all`]); }
    if (Number.isFinite(household.water)) facts.push(['Water', household.water <= 4 ? 'a well or cistern close by' : 'none within four parcels']);
    if (!household.own) voice = voiceOf(world, household);
  } else if (type === 'horreum') {
    lead = 'The town’s grain, under the magistrates’ seal.';
    facts.push(['Grain in store', `${Math.round(world.grain ?? 0).toLocaleString('en-US')} measures`], ['The bins stand', body.fill >= .95 ? 'full' : body.fill >= .6 ? 'well filled' : body.fill >= .3 ? 'half empty' : body.fill > .05 ? 'low' : 'empty']);
  } else if (type === 'templum') lead = 'A single room behind the porch, lit from the door, with the god’s image at the back.';
  else lead = 'Wine, hot food and dice.';
  const h = hourNumber(at.hour), people = peopleOf(world, era, type, household ?? {}, body, at.hour, at.visitors, at.petitions);
  if (household) {
    const areas = walkable(body), taken = people.map(p => [p.x, p.z]), free = (x, z) => standable(body, x, z, areas) && taken.every(([u, v]) => (u - x) ** 2 + (v - z) ** 2 > .36), use = signsOfUse(world, type, household, h, free);
    // By night the bed has people in it. In the great houses they sleep in the closed rooms.
    if (h > 12) for (const p of body.props) if (p.type === 'bed') Object.assign(p, { asleep: 2, text: 'They are asleep.' });
    body.props.push(...use.props); people.push(...use.people);
  }
  const quiet = people.length ? '' : h > 12 ? (kind === 'house' ? 'The household is asleep.' : 'No one is here at this hour of the night.') : type === 'taberna' ? 'The shop is shut for the day.' : '';
  return { kind, type, tile: tileId, latin, title, lead, era, household, facts, voice, quiet, source: SOURCES[type], rooms: body.rooms, openings: body.openings, props: body.props, people, wayOut: type === 'domus' ? [[2.6, 12.3], [2.6, 5.2], [0, 4.2], [0, .2]] : [[body.start.x, body.start.z + .6], [body.start.x, .2]], start: body.start };
}

/** The rectangles a body can stand in, shrunk from the walls: rooms, and the thresholds between them. */
export function walkable(plan, margin = .28) {
  const out = plan.rooms.map(r => ({ x0: r.x0 + margin, x1: r.x1 - margin, z0: r.z0 + margin, z1: r.z1 - margin, room: r.id }));
  for (const o of plan.openings) {
    const half = Math.max(.12, o.width / 2 - margin * .6), deep = margin + .08;
    out.push(o.axis === 'x' ? { x0: o.x - half, x1: o.x + half, z0: o.z - deep - (o.a === 'street' ? .5 : 0), z1: o.z + deep, room: null, street: o.a === 'street' } : { x0: o.x - deep, x1: o.x + deep, z0: o.z - half, z1: o.z + half, room: null });
  }
  return out;
}
/** Radius a piece of furniture keeps a walker off, by type; 0 can be walked through. */
export const BULK = Object.freeze({ impluvium: 0, puteal: .42, cartibulum: .6, arca: .5, loom: .55, woolbasket: .25, lectus: 1, bench: .5, table: .62, chair: .3, scrolls: .3, lampstand: .22, figtree: .35, beds: 0, dolium: .48, door: 0, curtain: 0, amphora: .2, quern: .4, saddlequern: .4, sacks: .55, hearth: .5, shrine: .2, arms: 0, cauldron: 0, stool: .24, bed: .95, chest: .45, lamp: 0, testum: .3, waterjar: .3, pallet: 0, pegs: 0, tools: .12, washing: 0, cradle: .34, toys: 0, workbench: .75, counter: .7, ladder: .3, scales: .5, bin: 1.25, statue: .7, offeringtable: .55, thymiaterion: .2, votives: .3, shelf: .3 });

/** The room a point lies in, or null on a threshold. */
export const roomAt = (plan, x, z) => plan.rooms.find(r => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) ?? null;

/** Whether a body can stand at a point of the plan. */
export function standable(plan, x, z, areas = walkable(plan)) {
  if (!areas.some(a => x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1)) return false;
  for (const p of plan.props) {
    const r = p.small ? (BULK[p.type] ?? 0) * .75 : BULK[p.type] ?? 0; if (!r) { if (p.type === 'impluvium' && Math.abs(x - p.x) < p.w / 2 + .12 && Math.abs(z - p.z) < p.d / 2 + .12) return false; continue; }
    if (p.type === 'scales' && Math.abs(x-p.x-.72)<.33 && Math.abs(z-p.z-.22)<.33) return false;
    if ((x - p.x) ** 2 + (z - p.z) ** 2 < r * r) return false;
  }
  // People are walked round, not through.
  for (const p of plan.people ?? []) if ((x - p.x) ** 2 + (z - p.z) ** 2 < .34 * .34) return false;
  return true;
}
