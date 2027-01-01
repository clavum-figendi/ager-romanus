// What is going on in the town, and where. Every report, petition, answer and state of the town is given a place on the map and
// a number of days, so that it can be seen from above, met on foot and found from the news. Read from the record and never
// written to it: the same campaign always shows the same things, and a save knows nothing of them.
import { noise, townYears, visualFor, WILD } from './scene-model.js';
import { functioning } from './built.js';
import { exchangePlan } from './scene-exchange.js';
import { forumFront, forumApron, gardensOf } from './town-fabric.js';
import { defencesOf } from './fortifications.js';
import { stances, townMask, wallPieces } from './town-circuit.js';
import { foodSummary } from './food-summary.js';
import { lastGames, lastPlay } from './games.js';
import { feastNow } from './feasts.js';
import { votingManner } from './election-day.js';
import { lastSpeech } from './contio.js';
import { gateScenes } from './gate-scenes.js';
import { openingDay } from './towns.js';

const ROLES = { granary: ['granary', 'warehouse', 'forum'], temple: ['temple', 'shrine', 'forum'], market: ['market', 'macellum', 'forum'], forum: ['forum', 'basilica', 'curia'], workshop: ['workshop', 'pottery', 'smithy', 'market', 'forum'], pasture: ['pasture', 'farm'], quay: ['landing', 'harbor', 'shipyard', 'fishery'] };
/** Scenes that need more than one parcel of open ground: across and deep. */
const SPREAD = { camp: [4, 3], circus: [18, 8], assembly: [3, 2], poll: [3, 2], play: [3, 2], players: [2, 2], settlers: [2, 2], caravan: [2, 1], pedlars: [2, 1], hillfolk: [3, 1], refuge: [3, 2], column: [12, 2], watchers: [2, 1], saturnalia: [3, 2], bowers: [3, 2], leaping: [3, 2], hides: [3, 2], pipers: [2, 2], tombs: [3, 2], heracles: [3, 2], cakes: [2, 1], craftsmen: [2, 1] };

/**
 * [title, scene, where, days while it is news, days it goes on once the council has said yes].
 * The first line that fits a title is the one that counts. A petition's scene stands for as long as the petition waits.
 */
const RULES = [
  // Under a constitution (polity/): a crowd, a seized store, an army under the roofs, works let and shown, ships that came or did not.
  [/^Grumbling$|^A refusal$|^A crowd$|speaks for them$|^The town has risen/, 'protest', 'forum', 14, 6],
  [/^The store is broken open/, 'queue', 'granary', 6, 6],
  [/men at the gate$|^What is missing$/, 'billet', 'gate', 6, 80, 'camp', 'country'],
  [/^A box of receipts|is not paid in full$|^A creditor at the door/, 'lenders', 'forum', 8, 6],
  [/^What the army left/, 'sick', 'home', 14, 14],
  [/^A contract is announced|^Who builds the |has the contract$|^Rome pays its receipts/, 'table', 'forum', 7, 5],
  [/ is shown$|^The .* is late$|^There was nothing to put right/, 'survey', 'forum', 8, 5],
  [/ has cracked$/, 'quake', 'home', 20, 20],
  [/ has lost a cargo$/, 'wreck', 'shore', 14, 14],
  [/^One berth, two ships|^Your money is back from/, 'porters', 'quay', 6, 5],
  [/^One dry week|^Your own fields/, 'harvest', 'field', 12, 12],
  [/ (?:is|are) raided$/, 'flight', 'gate', 8, 8],
  [/^A party of settlers/, 'settlers', 'gate', 6, 10],
  [/^Hunger at|is under siege$|fall out$|asks to be bought free|^The men of/, 'envoys', 'forum', 6, 4],
  [/^Families from/, 'refuge', 'country', 20, 60],
  [/has fallen$|^They are before the walls|^The gate was forced/, 'flight', 'gate', 8, 8],
  [/^Damp and rats|^Grain (?:spoils|rots)|^Flooded stores|^Water in the store/, 'stores', 'granary', 8, 12],
  [/^Dealers hold back|^Grain is becoming dear|^Bread is getting dear|^Grain is dear|^Farmers ask for a reserve|^A dry spring|^Free grain|^Cheap grain/, 'queue', 'granary', 10, 10],
  [/^Brigands|^War bands on|^(?:Pirate|Enemy) ships (?:off|strike)|^The Boii attack|^The Aequi|village burns|burn the farms|estate is plundered|^Pirates strike|taken off Cosa|^Hannibal at the gates|^Enemy foragers/, 'flight', 'gate', 12, 12],
  [/^A feast|^The last sheaf|^The civic feast|^Three days of holiday|^A rival feasts|grain dole|^Guests at/, 'feast', 'temple', 3, 4],
  [/^A country shrine/, 'shrine', 'country', 4, 40],
  [/^Hail/, 'hail', 'field', 24, 24],
  [/^Locusts/, 'locusts', 'field', 14, 10],
  [/^Wolves/, 'wolves', 'pasture', 12, 20],
  [/^A wreck/, 'wreck', 'shore', 40, 40],
  [/^Storm-bound|^A gale on|^A foreign ship|offers a cargo|needs crews|^The Adriatic|pilots$/, 'ships', 'water', 12, 8],
  [/^Players at/, 'players', 'gate', 3, 5, 'play', 'forum'],
  [/winter here|^Winter quarters|winters at|falls back on|^The consul marches|^The legions for|^A column on|soldiers’? ?$|legions? marches/, 'billet', 'gate', 6, 80, 'camp', 'country'],
  [/earth shakes|arthquakes/, 'quake', 'home', 30, 70],
  [/^The river is|^Low ground floods|swollen water/, 'flood', 'bank', 24, 30],
  [/^Pestilence|ever (?:among|in some)|summer fever/, 'sick', 'home', 20, 30],
  [/tributum|censors|^The census|governor orders|^Apronius|harbour dues|^Tolls|civic roll|admire our silver/, 'table', 'forum', 8, 8],
  [/contingent|^Rome calls for men|recruitment|ervice cohort|^The men (?:leave|are back)|^Men called|^The dilectus|^The army marches|^The men return|volunteers/, 'muster', 'gate', 5, 6],
  [/legions need|^Grain contracted|^Grain is on its way|^A convoy comes in|^Grain waits|^The barges have tied up|^Convoy safely|^Material delivered|^Grain held|convoy delayed|^Grain reaches/, 'porters', 'quay', 4, 6],
  [/new households|^Settlers|^More settlers|^Veterans|^New households|exiles|^Three hundred|^Land for the/, 'settlers', 'gate', 8, 30],
  [/^Households leave|^Hungry people leave|^Runaways/, 'leaving', 'gate', 5, 5],
  [/^The .* at market$/, 'hillfolk', 'market', 2, 2],
  [/caravan from|market day|fair$|Volcae/, 'caravan', 'market', 8, 6],
  [/schoolmaster|^A teacher without/, 'school', 'forum', 4, 90],
  [/^Boundary|^The size of|^Lots on|surveyors/, 'survey', 'field', 10, 25],
  [/^Envoys|asks for help|^A match with|^Games at|^A festival at|^The old |^Twelve colonies|^Two cities|^The islanders|^An agreement|^Aid dispatched|drove you out/, 'envoys', 'forum', 8, 3],
  [/indebted|in debt$|^Moneylenders|brings a charge|^A suit/, 'lenders', 'forum', 8, 6],
  [/^Labourers|stirs the forum|canvasses against|^Commons under|another Henna/, 'protest', 'forum', 6, 3],
  [/fullers/, 'fullers', 'workshop', 6, 40],
  [/^Captives/, 'captives', 'market', 8, 5],
  [/rodigy|pontifices|^The auspices|^Hannibal|^Hasdrubal|Cannae|Trebia|Trasimene|for Jupiter|Great Mother|founder is dead|sacrifice/, 'sacrifice', 'temple', 4, 5],
  [/^Harvest gathered/, 'harvest', 'field', 14, 14],
  [/^No burial/, 'burial', 'country', 5, 5],
  [/^The road to .* cut|bridge lies broken|^The ferry|crossing$/, 'roadworks', 'gate', 8, 30],
  [/is born|comes of age/, 'family', 'home', 3, 3]
];
/** What a refusal sounds like: nothing more is to be seen of the matter. */
const REFUSED = /^(Refuse|Decline|Send (them|him|it) (on|away|home)|Not this year|Later|Ignore|Dismiss|Let it pass|Let them pass$|Let others|Let each|Make do|Pass$|Forbid|They must|Leave|Plead|Discourage|Postpone|Stand firm|Contracts are|Keep existing|It is the|Carry on|Trust to|Wait|The granary cannot|Denounce|Speak against|Resist|Stay silent|Ask your patron|Send excuses|Say that|Shut the gate|Keep (?:the doors|the stores|them at|the old|the ferry|to the number)|Let (?:them see|them shift|it run|the lenders)|Stay out|Look to our own|A contract is|Appeal to|The city has)/;
/** Where a report without a scene of its own is to be looked up, by its category. */
const HOME_OF = { politics: 'forum', administration: 'forum', law: 'forum', region: 'gate', religion: 'temple', economy: 'market', agriculture: 'field', population: 'forum', environment: 'forum', construction: 'forum' };
const MOST = 16;
/** What a report says was settled, by whom and how: `{title, by, choice}`, or null when it is no answer to a petition. */
export function answerOf(ev) {
  if (ev.title.startsWith('As before: ')) return { title: ev.title.slice(11), by: 'As before', choice: ev.text };
  const by = ev.title === 'The council answers' ? 'The council answered' : ev.title === 'You have answered' ? 'You answered' : / (?:has|have) decided$/.test(ev.title) ? ev.title : null, cut = by && /: |(?<=[?!]) /.exec(ev.text);
  return cut?.index ? { title: ev.text.slice(0, cut.index), by, choice: ev.text.slice(cut.index + cut[0].length) } : null;
}
/** Those that are looked at first when there are more than can be shown. */
const WEIGHT = { circus: 5, assembly: 5, poll: 5, play: 4, camp: 4, flood: 4, sick: 4, quake: 4, queue: 3, protest: 3, flight: 3, crier: 0, porters: 0, family: 0, table: 1 };

export const ruleOf = title => RULES.find(([re]) => re.test(title)) ?? null;

// ── Places ──
let known = null;
/** Finished, and not a ruin: nobody lives, meets or keeps anything in a house without a roof. */
export const stands = t => t.building?.progress === 100 && t.building.condition !== 0;
function placesOf(w, defs) {
  const { map } = w, { tiles, width: W, height: H } = map, place = w.geography?.placeId; let sign = W + Math.floor(townYears(w) / 10) * 4096;
  for (let i = 0; i < tiles.length; i++) { const t = tiles[i]; if (t.building || t.road) sign = Math.imul(sign ^ i, 16777619) + (t.building ? functioning(t) ? 4 : stands(t) ? 2 : 1 : 3) | 0; }
  if (known?.map === map && known.sign === sign) return known;
  const mask = townMask(map), at = (x, y) => x >= 0 && y >= 0 && x < W && y < H ? tiles[y * W + x] : null, by = new Map();
  for (const t of tiles) if (stands(t)) { const v = visualFor(t.building.type, defs); if (!by.has(v)) by.set(v, []); by.get(v).push(t); }
  const heart = by.get('forum')?.[0] ?? [...by.values()].flat()[0] ?? tiles[(H >> 1) * W + (W >> 1)], far = t => Math.hypot(t.x - heart.x, t.y - heart.y), nearest = list => list.reduce((a, b) => !a || far(b) < far(a) ? b : a, null);
  const role = Object.fromEntries(Object.entries(ROLES).map(([k, kinds]) => [k, nearest(by.get(kinds.find(v => by.has(v))) ?? []) ?? null]));
  const gates = wallPieces(map, defencesOf(w)).filter(p => p.kind === 'gate').map(p => tiles[Math.min(H - 1, Math.max(0, Math.floor(p.y))) * W + Math.min(W - 1, Math.max(0, Math.floor(p.x)))]);
  // An open town has no gate: its people are met where the road leaves the last houses.
  const verge = tiles.filter(t => t.road && !mask[t.id] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, y]) => mask[(t.y + y) * W + t.x + x])), wet = t => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, y]) => at(t.x + x, t.y + y)?.terrain === 'water');
  const banks = tiles.filter(t => t.terrain !== 'water' && !t.building && !t.road && wet(t)), sea = banks.filter(t => t.ground === 'shore' || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, y]) => at(t.x + x, t.y + y)?.ground === 'sea'));
  // The lots of the square with market counters on them are taken, and so are those of the traders (scene-architecture.js, scene-exchange.js).
  const forum = by.get('forum')?.[0], traders = exchangePlan(w, forum), gardens = gardensOf(w, defs);
  const apron = forumApron(map, forum);
  const square = kind => t => !!forum && !apron(t) && t.id % 3 === kind && Math.max(Math.abs(t.x - forum.x), Math.abs(t.y - forum.y)) <= 1, counters = square(1), benched = t => square(0)(t) || square(2)(t);
  const open = t => !!t && !t.building && !t.road && t.terrain === 'grass' && t.ground !== 'marsh' && !counters(t) && !traders.has(t.id);
  // What goes on at a house goes on before its door, so there has to be room there.
  const door = doorsOf(w, defs), homes = (by.get('housing') ?? []).filter(t => { const { x, z, turn } = door(t), yard = at(Math.floor(x + Math.sin(turn)), Math.floor(z + Math.cos(turn))); return yard && !yard.building && yard.terrain !== 'water'; });
  const fields = tiles.filter(t => t.terrain === 'field' && !t.building && !t.road), gate = nearest(gates) ?? nearest(verge) ?? heart, abroad = list => nearest(list.filter(t => !mask[t.id])) ?? gate, acre = abroad(fields);
  // Where three streets meet and the fourth side is closed: there the Lares of the crossroads have their altar.
  const ways = t => [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([x, y]) => at(t.x + x, t.y + y)?.road), crossing = nearest(tiles.filter(t => t.road && mask[t.id] && ways(t).filter(Boolean).length === 3));
  return known = { map, sign, mask, at, heart, far, role, homes, open, benched, gardens, door, gate, field: nearest(fields), bank: nearest(banks), shore: nearest(sea) ?? nearest(banks), rooms: new Map(),
    // What a scene outside the walls stands near, and looks at.
    outside: { gate, country: gate, acre, meadow: role.pasture && !mask[role.pasture.id] ? role.pasture : acre, waterside: abroad(banks) }, crossing: crossing && { tile: crossing, closed: ways(crossing).findIndex(r => !r) } };
}
/** The nearest free piece of open ground `wide` by `deep` to a parcel, one without a tree or a bench rather than with one, and for the town one within the walls and not right under them: from two tables of sums, so that each trial costs eight sums. */
function room(p, from, wide, deep, ground, taken, clear = 0) {
  const { width: W, height: H, tiles } = p.map, outside = ground === 'country';
  if (!p.rooms.has(ground)) {
    const sums = new Int32Array((W + 1) * (H + 1)), trees = new Int32Array((W + 1) * (H + 1));
    for (let y = 0; y < H; y++) for (let x = 0, row = 0, wild = 0; x < W; x++) { const t = tiles[y * W + x], i = (y + 1) * (W + 1) + x + 1; if (p.open(t) && (outside ? !p.mask[t.id] : ground === 'gardens' || !p.gardens.has(t.id))) row++; if (noise(t.id, 71) > (p.mask[t.id] ? WILD.town : WILD.country) || p.benched(t)) wild++; if (!outside) wild += !p.mask[t.id] ? 2 : +[1, -1, W, -W].some(n => !p.mask[t.id + n]); sums[i] = sums[i - W - 1] + row; trees[i] = trees[i - W - 1] + wild; }
    p.rooms.set(ground, [sums, trees]);
  }
  const [sums, trees] = p.rooms.get(ground), limit = outside ? 60 : 9, count = (s, x, y, w, d) => s[(y + d) * (W + 1) + x + w] - s[y * (W + 1) + x + w] - s[(y + d) * (W + 1) + x] + s[y * (W + 1) + x]; let best = null, least = Infinity;
  // Outside, a thing stands a little way off; and a long one lies along the walls rather than end on to them.
  for (const [w, d] of wide === deep ? [[wide, deep]] : [[wide, deep], [deep, wide]]) for (let y = 1; y + d < H; y++) for (let x = 1; x + w < W; x++) {
    const cx = x + w / 2, cy = y + d / 2, off = Math.hypot(cx - from.x - .5, cy - from.y - .5) - Math.min(w, d) / 2, far = clear ? Math.abs(off - clear) + (w === d ? 0 : .6 * Math.abs(w > d ? cx - from.x : cy - from.y)) : off; if (far >= limit || far >= least || count(sums, x, y, w, d) !== w * d) continue;
    const cost = far + 1.5 * count(trees, x, y, w, d); if (cost >= least) continue;
    if (taken.some(b => x < b[2] && x + w > b[0] && y < b[3] && y + d > b[1])) continue;
    best = [x, y, x + w, y + d]; least = cost;
  }
  return best;
}
/** The middle of a work as it is drawn, turned so that +z runs out of its door, as a function of its parcel. */
export const doorsOf = (w, defs) => {
  const stand = stances(w.map, w.geography?.placeId);
  return t => { const type = t.building?.type, large = defs?.[type]?.footprint === 2, half = large ? 1 : .5, { turn, shift } = stand(t, visualFor(type, defs), large); return { x: t.x + half + shift[0], z: t.y + half + shift[1], turn }; };
};
/** Where a scene stands, and which way: -z of its own frame looks at the house it is about. */
function stand(p, scene, where, seed, taken, ways = null, at = null) {
  const [wide, deep] = SPREAD[scene] ?? [1, 1], abroad = p.outside[where], outside = !!abroad;
  const look = (x, z, t, sideways = false) => { let turn = Math.round(Math.atan2(-(t.x + .5 - x), -(t.y + .5 - z)) / (Math.PI / 2)) * Math.PI / 2; if (sideways && wide > deep !== Math.abs(Math.cos(turn)) > .5) turn += Math.PI / 2; return { x, z, turn }; };
  if (Number.isInteger(at)) { const t = p.map.tiles[at]; return { ...p.door(t), tile: t.id }; }
  if (where === 'home') { const t = p.homes.length ? p.homes[Math.floor(noise(seed, 961) * p.homes.length)] : p.heart; return { ...p.door(t), tile: t.id }; }
  if (['field', 'bank', 'shore', 'water', 'pasture'].includes(where)) {
    const t = where === 'water' ? p.role.quay ?? p.shore : where === 'pasture' ? p.role.pasture ?? p.field : p[where]; if (!t) return null;
    // The side the water lies on is where a wreck or a ship is to be looked for.
    const sea = [[0, -1], [1, 0], [0, 1], [-1, 0]].findIndex(([x, y]) => p.at(t.x + x, t.y + y)?.terrain === 'water'); return { x: t.x + .5, z: t.y + .5, turn: sea < 0 ? 0 : [0, -Math.PI / 2, Math.PI, Math.PI / 2][sea], tile: t.id };
  }
  if (where === 'crossing' && p.crossing) { const { tile, closed } = p.crossing; return { x: tile.x + .5, z: tile.y + .5, turn: [0, -Math.PI / 2, Math.PI, Math.PI / 2][closed], tile: tile.id }; }
  // Far off, over the edge of the map, on the side the thing lies.
  if (where === 'horizon') {
    const [dx, dy] = ways[0], { width: W, height: H } = p.map, reach = Math.min(W / 2 / Math.max(1e-6, Math.abs(dx)), H / 2 / Math.max(1e-6, Math.abs(dy))) - 1.5, x = W / 2 + dx * reach, z = H / 2 + dy * reach;
    return { x, z, turn: 0, tile: p.at(Math.floor(x), Math.floor(z)).id };
  }
  const t = abroad ?? p.role[where] ?? (where === 'quay' ? p.role.granary : p.heart) ?? p.heart;
  // What the whole town comes to is held before the hall of the forum, on the side where most ground lies open.
  if (where === 'forum' && wide > 1) {
    const [dx, dy] = forumFront(p.map, t);
    const x = t.x + .5 + dx * 1.5, z = t.y + .5 + dy * 1.5; taken.push([x - 1 - Math.abs(dy) * .5, z - 1 - Math.abs(dx) * .5, x + 1 + Math.abs(dy) * .5, z + 1 + Math.abs(dx) * .5]); return { x, z, turn: Math.atan2(dx, dy), tile: t.id, wide: 3, deep: 2 };
  }
  // Smaller matters take a lot on the front of the forum, where the square is seen from; and an altar stands before the doors of its temple.
  const door = where === 'temple' && t === p.role.temple ? p.door(t) : null, [fx, fy] = where === 'forum' && t === p.role.forum ? forumFront(p.map, t) : door ? [(door.x - t.x - .5) / 1.4 + Math.sin(door.turn), (door.z - t.y - .5) / 1.4 + Math.cos(door.turn)] : [0, 0], from = { x: t.x + fx * 1.4, y: t.y + fy * 1.4 };
  // In the town on waste ground, and in somebody's garden only where there is no other.
  let box = null; for (const ground of outside ? ['country'] : ['town', 'gardens']) for (let k = 0; !box && k < 4; k++) box = room(p, from, Math.max(1, wide - (wide > 6 ? k * 3 : k)), Math.max(1, deep - k), ground, taken, where === 'country' ? scene === 'watchers' ? 14 : 5 : 0);
  if (!box) return { x: t.x + .5, z: t.y + 1.45, turn: 0, tile: t.id };
  taken.push(box); const across = box[2] - box[0], down = box[3] - box[1]; return { ...look((box[0] + box[2]) / 2, (box[1] + box[3]) / 2, t, wide !== deep), tile: t.id, wide: Math.max(across, down), deep: Math.min(across, down) };
}

// ── What is going on ──
let visited = null, last = null;
/** Puts the people of a matter where it lies, for as long as somebody is there to see it: `{id, where, tile, title, people}`, or null to let them go home. Shown and never recorded. */
export function meetAt(v) { visited = v; last = null; }
/** A matter may name one lot of the plan (`tile:ID`): its people stand before it as others do before a house. Null for any other kind of place. */
export const lotAt = where => typeof where === 'string' && where.startsWith('tile:') ? Number(where.slice(5)) : null;
function gather(w) {
  const found = [], add = (scene, where, from, until, title, text, more) => { if (until > w.day) found.push({ scene, where, from, until, title, text, weight: WEIGHT[scene] ?? 2, ...more }); };
  const waiting = new Map((w.decisions ?? []).map(d => [d.title, d])), answered = new Map();
  for (const ev of w.events ?? []) {
    if (w.day - ev.day > 90) break;
    const said = answerOf(ev); if (said) { if (!answered.has(said.title)) answered.set(said.title, { ...said, day: ev.day }); continue; }
    const rule = ruleOf(ev.title), pending = waiting.get(ev.title), answer = pending ? null : answered.get(ev.title);
    // The opening page of a campaign is read once; nobody stands in the forum and says it again.
    if (!rule) { if (ev.day > openingDay(w) && (ev.severity === 'urgent' || ev.severity === 'significant')) add('crier', 'forum', ev.day, ev.day + 3, ev.title, ev.text, { weight: ev.severity === 'urgent' ? 1 : 0, event: ev.id }); continue; }
    const [, scene, where, days, after, then = scene, there = where] = rule;
    if (answer && answer.day >= ev.day) { if (!REFUSED.test(answer.choice)) add(then, there, answer.day, answer.day + after, ev.title, `${answer.by}: ${answer.choice}`, { event: ev.id }); }
    else add(scene, where, ev.day, pending ? Math.max(pending.expires, w.day + 1) : ev.day + days, ev.title, ev.text, { event: ev.id, petition: pending?.id, weight: (WEIGHT[scene] ?? 2) + (pending ? 1 : 0) });
  }
  const show = w.journal && lastGames(w), given = show && lastPlay(w), speech = w.journal && lastSpeech(w);
  if (show) show.command.show === 'circus' ? add('circus', 'country', show.day, show.day + 12, 'The games', 'The course is laid out in the field, with benches on either side.') : add('play', 'forum', show.day, show.day + 5, given ? given.play.english : 'The play', given ? `They are giving ${given.play.english}, by ${given.play.author}. The boards and the painted front stay up for a few days.` : 'A stage of boards and a painted front, put up for the days of the play.');
  const feast = feastNow(w); if (feast?.scene) add(feast.scene, feast.where, feast.day, feast.day + feast.days, feast.title, feast.text, { weight: 3 });
  if (speech) add('assembly', 'forum', speech.day, speech.day + 2, 'A contio', 'The people are standing where they heard you, and talk it over.');
  const office = w.society?.offices?.find(o => o.id === w.society.primaryOffice), polled = office && w.society.elections?.filter(e => e.office === office.id).at(-1);
  if (office && office.nextElection - w.day <= 1 && office.nextElection >= w.day || polled && w.day - polled.day < 2) add('poll', 'forum', w.day - 1, w.day + 1, 'The vote', votingManner(w.startYearBCE - Math.floor(w.day / 360)) === 'voice' ? 'The groups go up one after another between the ropes, and each man says his choice aloud to the teller.' : 'The groups go up one after another between the ropes and drop their tablets in the basket.', { spoken: votingManner(w.startYearBCE - Math.floor(w.day / 360)) === 'voice' });
  const fed = w.cohorts?.length ? foodSummary(w) : 100, people = w.factions?.[0]?.support ?? 60, ill = w.settlement?.world?.epidemic;
  if (fed < 92) add('queue', 'granary', w.day, w.day + 30, 'Waiting for bread', `${100 - fed} of every hundred went short this month.`, { size: Math.min(3, 1 + (92 - fed) / 15) });
  if (people < 34) add('protest', 'forum', w.day, w.day + 30, 'Discontent', 'Men stand about the forum and do not greet the magistrate.', { size: Math.min(3, 1 + (34 - people) / 12) });
  if (ill) add('sick', 'home', w.day, w.day + 30, 'Sickness in the town', 'Cypress hangs at the doors. The dead are carried out at dusk.', { size: 3 });
  for (const { scene, where, from, until, title, text, ...more } of gateScenes(w)) add(scene, where, from, until, title, text, more);
  // One scene of a kind is enough, the weightiest and newest of them: but each keeps its own place.
  // Whoever you have gone to see stands there as long as you do.
  if (visited) add('meeting', visited.where, w.day, w.day + 1, visited.title, '', { weight: 99, people: visited.people, tag: visited.id, tile: visited.tile, prop: visited.prop, guests: visited.guests });
  const best = new Map(); for (const h of found) { const o = best.get(h.scene); if (!o || h.weight > o.weight || h.weight === o.weight && h.from > o.from) best.set(h.scene, h); }
  return [...best.values()].sort((a, b) => b.weight - a.weight || b.from - a.from || a.scene.localeCompare(b.scene)).slice(0, MOST);
}

/** The open side of the forum, where the town is called together: null where it has no forum. */
export function squareOf(w, defs) { const p = placesOf(w, defs); return p.role.forum ? stand(p, 'assembly', 'forum', 0, []) : null; }
/** A speaker at a public building and a walker inside must agree on which one. */
export const venueTile = (w, defs, where) => placesOf(w, defs).role[where]?.id ?? null;
/** The field outside the walls where the course is laid out for the games. */
export const courseOf = (w, defs) => stand(placesOf(w, defs), 'circus', 'country', 0, []);

/** The scenes to be drawn now, weightiest first: `{scene, x, z, turn, tile, from, until, title, text, size, seed, wide, deep}` in parcels. */
export function happenings(w, defs = null) {
  if (!w?.map?.tiles?.length || !w.events) return [];
  const places = placesOf(w, defs), key = `${w.day}/${w.events[0]?.id}/${w.decisions?.length}/${w.journal?.length}/${places.sign}`;
  if (last?.world === w && last.key === key) return last.list;
  const taken = [], list = [];
  // Those that need most ground choose first, so that a play is not crowded out of the forum by a money-changer.
  for (const h of gather(w).sort((a, b) => (SPREAD[b.scene]?.[0] ?? 1) - (SPREAD[a.scene]?.[0] ?? 1))) {
    const seed = Math.floor(noise(h.event ?? h.from, h.scene.length * 31 + h.scene.charCodeAt(0)) * 8191);
    const at = h.scene === 'meeting' && visited?.fixed ? visited.fixed : stand(places, h.scene, h.where, seed, taken, h.ways, h.tile);
    if (at) list.push({ size: 1, ...h, ...at, seed, id: `${h.scene}/${h.tag ?? h.event ?? h.from}` });
  }
  last = { world: w, key, list }; return list;
}
/** What the drawing depends on: a change in it is a change in the street. */
export const happeningsKey = (w, defs) => happenings(w, defs).map(h => `${h.id}:${h.x}:${h.z}:${Math.round(h.size)}`).join() + '/' + bustle(w);
/** The parcel a report is about, for the news and its pin: null where there is no town to speak of. */
export function eventPlace(w, defs, ev) {
  const burning = /^(The fire spreads|Fire!|A building burned)/.test(ev.title) && w.fires?.[0]; if (burning) return burning.tile;
  const shown = happenings(w, defs).find(h => h.event === ev.id); if (shown) return shown.tile;
  const p = placesOf(w, defs), rule = ruleOf(ev.title)?.[2];
  // Which house a report is about is not known: it is looked up at the forum, not at a house guessed for it.
  const at = stand(p, 'crier', rule && rule !== 'home' ? rule : HOME_OF[ev.category] ?? 'forum', ev.id, []);
  return at?.tile ?? null;
}
/** What is going on within a few paces of a spot. */
export function happeningNear(w, defs, x, z, reach = 1.6) {
  const away = h => Math.hypot(h.x - x, h.z - z) - ((h.deep ?? 1) - 1) / 2;
  return happenings(w, defs).filter(h => h.scene !== 'horizon' && away(h) < reach).sort((a, b) => away(a) - away(b))[0] ?? null;
}
/** How full the streets are, in tenths of an ordinary day: more people make more traffic, the sick stay in, the hungry have no errands. */
export function bustle(w) {
  const heads = w.population ?? 0; if (!heads) return 10;
  return Math.max(2, Math.min(16, Math.round(10 * Math.min(1.6, (heads / 500) ** .4) * Math.min(1, .35 + (w.cohorts?.length ? foodSummary(w) : 100) / 145) * Math.min(1, .3 + (w.health ?? 80) / 105) * (w.settlement?.world?.epidemic ? .55 : 1))));
}
