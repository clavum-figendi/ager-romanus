// Ground around the meeting place. Directions are relative to the squared
// survey, never surveyed azimuths. See PERIOD-AUDIT.md for uncertainties.
// Each row gives the approach and preferred sides for market, stores and
// sanctuary respectively. A named site always takes precedence over a side.
const EDGES = {
  colony: 'neww', harbor: 'neww', 'wartime-218': 'neww', // Tiber, road to Rome
  'tarracina-329': 'swen', 'fregellae-328': 'eswn',
  'cosa-218': 'sese', 'fregellae-209': 'nwws', 'alba-fucens-303': 'wees',
  'paestum-273': 'swne', 'sicily-agyrium': 'wsen', 'copia-193': 'nees',
  'placentia-218': 'nene', 'aquileia-181': 'eese', 'brundisium-244': 'eenn',
  'tarraco-218': 'wsws', 'puteoli-194': 'swse', 'carteia-171': 'sswn',
  'narbo-118': 'eewn', 'corinth-44': 'neen', // South Stoa looks across the terrace towards Temple Hill
  'carthage-122': 'sews', 'palma-123': 'wswe', 'sinope-45': 'nsne',
  'lugdunum-43': 'eess', 'luna-177': 'ssww', 'turris-41': 'nwws',
  'buthrotum-43': 'ssee', 'aleria-81': 'enes', 'equestris-45': 'sewn'
};
const SIDES = { s: [0, 1], e: [1, 0], n: [0, -1], w: [-1, 0] };
export function civicSide(scenario, type) {
  const key = EDGES[scenario]?.[{forum: 0, market: 1, granary: 2, temple: 3}[type]];
  return SIDES[key];
}

/** Look out across as much unobstructed ground as possible. On an equal
 * score use the street meeting the threshold, including on older saves.
 * The public address, fair, hall, collision mask and camera use one front. */
export function forumFront(map, forum) {
  const at = (x, y) => x >= 0 && y >= 0 && x < map.width && y < map.height ? map.tiles[y * map.width + x] : null;
  let best = -1, front;
  for (const side of Object.values(SIDES)) {
    const [x, y] = side, step = at(forum.x + x, forum.y + y);
    let score = step?.road ? .5 : 0;
    for (const depth of [1, 2]) for (let i = -1; i <= 1; i++) {
      const t = at(forum.x + x * depth - y * i, forum.y + y * depth + x * i);
      if (t && (!t.building || t.building.type === 'road') && t.terrain !== 'water') score += 3 - depth;
    }
    if (score > best) { best = score; front = side; }
  }
  return front;
}

// A foundation commission is a civil body. Only an actual military command
// gets a standards court. Older buildings may survive a change of government.
export function forumPlan(place, {camp = false, years = 0, phase, startYearBCE, separateCouncil = false} = {}) {
  const year = startYearBCE - years;
  const newTown = years < 10 && (!phase || ['founding','post','headless','station','board'].includes(phase));
  if (separateCouncil) return 'tribunal';
  switch (place) {
    case 'corinth': case 'sinope': case 'agyrium': case 'buthrotum': return 'stoa';
    case 'paestum': return year > 260 ? 'agora' : 'comitium';
    case 'cosa': return 'comitium';
    case 'alba-fucens': return year > 250 ? 'benches' : 'comitium';
    // Practical shelters on the fourth-century lots. The excavated assembly
    // complex at Fregellae belongs to the reconstruction of the later town.
    case 'tarracina': return 'balance';
    case 'fregellae': return startYearBCE === 328 ? 'timber' : 'comitium';
    case 'muranum': return 'roadside';
    case 'carthage': return camp ? 'survey' : 'port';
    case 'carteia': return 'port';
    case 'tarraco': return year > 200 || ['scipios','leaderless','commanders'].includes(phase) ? 'camp' : 'landing';
    case 'ostia': return 'balance';
    case 'placentia': return year > 200 && newTown ? 'pegs' : 'timber';
    case 'equestris': case 'lugdunum': return 'timber';
    case 'aquileia': return year > 170 && newTown ? 'pegs' : 'landing';
    case 'brundisium': return year > 220 ? 'balance' : 'landing';
    case 'puteoli': return year > 150 ? 'landing' : 'shops';
    case 'copia': return year > 150 ? 'agora' : 'shops';
    case 'narbo': return year > 80 ? 'survey' : 'shops';
    case 'luna': case 'aleria': return newTown ? 'pegs' : 'shops';
    case 'turris': case 'palma': return newTown ? 'survey' : 'landing';
    default: return camp ? 'camp' : 'shops';
  }
}
export function squareOf(world) {
  const {startYearBCE, geography, map} = world, place = geography?.placeId, years = Math.floor((world.day ?? 0) / 360);
  const separateCouncil = ['paestum','fregellae','cosa','alba-fucens'].includes(place) && map.tiles.some(t => t.building?.type === 'comitium');
  return forumPlan(place, {startYearBCE, years, separateCouncil, phase: world.constitution?.phase, camp: place === 'carthage' && years < 10});
}

/** Side bays can occupy the free edges of Corinth's broad terrace. Only
 * use a side while both the bay and the stall pitch beyond are open. */
export function southStoa(world, forum) {
  const {map} = world;
  if (!forum || world.geography?.placeId !== 'corinth' || forum.building.condition === 0 || forumFront(map, forum)[1] !== -1) return [];
  return [-1, 1].filter(side => [1, 2].every(d => {
    const t = map.tiles[forum.id + d * side];
    return t && t.y === forum.y && t.terrain === 'grass' && !t.road && !t.building &&
      t.ground !== 'marsh' && t.owner !== 'sacred' && t.estateId === undefined;
  }));
}

/** The open axis beside a great sanctuary. Only the reserved court, never
 * an adjoining property or a player work, receives a detached altar. */
export function templeCourt(map, place, t) {
  if (t.owner !== 'sacred' || t.building || t.road || map.width !== 96 || t.terrain !== 'grass') return null;
  const dx = place === 'paestum' ? 1 : place === 'corinth' ? -1 : 0;
  if (!dx || Math.abs(t.x - 48) > 2) return null;
  const temple = map.tiles[t.y * map.width + 48];
  const altar = t.x === 48 + dx && temple?.building?.type === 'temple' && temple.building.condition !== 0;
  return {altar, dx};
}
