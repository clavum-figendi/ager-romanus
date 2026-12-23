// The guided first year: eight chapters that bring in one part of the town at a time and end at the first vote.
// Read-only. The simulation knows nothing of the guide: every step is judged from the world and its journal, so a
// guided campaign has the same hash, save and replay as an unguided one with the same orders. What the player has
// finished is kept beside the save (progress.guides in lessons-ui.js).
import { hasGames, gamesIssue } from './games.js';
import { speechIssue } from './contio.js';
import { command, getBuildings } from './sim.js';
import { functioning } from './built.js';
import { connectedRoads, hasRoadAccess } from './transport-graph.js';
import { isolatedHomes, siteCheck } from './works-impact.js';
import { enceinte } from './town-circuit.js';
import { RADIUS } from './settlement-catalog.js';
import { appointed } from './civic-year.js';
import { fiscalOutlook } from './civic-costs.js';
import { canTend } from './furrows.js';
import { settlerConditions, daysToSettlers } from './town-feedback.js';
import { canPost, crews } from './quarter.js';
import { electionForecast } from './society.js';
import { familyOf, seatOf, votePrognosis } from './view.js';

const orders = (w, ...types) => w.journal.filter(j => types.includes(j.command?.type));
const builds = (w, ...roles) => { const defs = getBuildings(w); return orders(w, 'build').filter(j => roles.includes(defs[j.command.building]?.role)).map(j => w.map.tiles[j.command.tile]); };
const works = (w, ...roles) => { const defs = getBuildings(w); return builds(w, ...roles).filter(t => roles.includes(defs[t.building?.type]?.role)); };
const finished = t => t.building.progress === 100;
const plural = (n, one, many = `${one}s`) => `${n.toLocaleString('en')} ${n === 1 ? one : many}`;

// ── Sites the guide marks on the map ─────────────────────────────────────────
/** For every parcel, how many of `homes` lie within `r` parcels (Chebyshev). Linear in parcels plus homes. */
function reachCounts({ width, height }, homes, r) {
  const stride = width + 1, sum = new Int32Array(stride * (height + 1));
  for (const { x, y } of homes) {
    const x0 = Math.max(0, x - r), x1 = Math.min(width, x + r + 1), y0 = Math.max(0, y - r), y1 = Math.min(height, y + r + 1);
    sum[y0 * stride + x0]++; sum[y0 * stride + x1]--; sum[y1 * stride + x0]--; sum[y1 * stride + x1]++;
  }
  for (let y = 0; y <= height; y++) for (let x = 0; x <= width; x++) {
    const i = y * stride + x;
    sum[i] += (x ? sum[i - 1] : 0) + (y ? sum[i - stride] : 0) - (x && y ? sum[i - stride - 1] : 0);
  }
  return (x, y) => sum[y * stride + x];
}
const SITE_SPREAD = 2, SITE_SHARE = .75, FORUM_CLEAR = 2;
/** The parcel from which a work would newly serve the most homes, and the good parcels around it. */
function serviceSites(w, key, radius, rivals) {
  const defs = getBuildings(w), tiles = w.map.tiles, homes = [], served = [], forum = tiles.find(t => defs[t.building?.type]?.role === 'forum');
  // Within the walls and a parcel back from them, where houses are; and not on the open ground of the forum, which is
  // for market and assembly.
  const { width } = w.map, inside = enceinte(w.map), walled = inside.length > 0 && (id => [id, id - 1, id + 1, id - width, id + width].every(i => inside[i]));
  const clear = t => (!forum || Math.max(Math.abs(t.x - forum.x), Math.abs(t.y - forum.y)) > FORUM_CLEAR) && (!walled || walled(t.id));
  for (const t of tiles) if (functioning(t)) {
    const role = defs[t.building.type]?.role;
    if (role === 'housing') homes.push(t); else if (rivals.includes(role)) served.push(t);
  }
  const covered = reachCounts(w.map, served, radius), count = reachCounts(w.map, homes.filter(h => !covered(h.x, h.y)), radius);
  // The most homes first; only the few leading parcels need the full rules.
  const ranked = tiles.filter(t => t.owner === 'public' && !t.road && !t.building && t.terrain !== 'water' && clear(t) && count(t.x, t.y)).sort((a, b) => count(b.x, b.y) - count(a.x, a.y) || a.id - b.id);
  const best = ranked.find(t => siteCheck(w, key, t.id).ok);
  if (!best) return null;
  const homesServed = count(best.x, best.y);
  const cells = tiles.filter(t => Math.max(Math.abs(t.x - best.x), Math.abs(t.y - best.y)) <= SITE_SPREAD && clear(t) && count(t.x, t.y) >= homesServed * SITE_SHARE && siteCheck(w, key, t.id).ok).map(t => t.id);
  return { tile: best.id, cells, homes: homesServed };
}

const STREET_LIMIT = 14, STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/** Ground a street may be laid on: open, dry and public. A magistrate has no right of way over private fields. */
const openGround = t => t.owner === 'public' && t.terrain !== 'water' && t.ground !== 'marsh' && !t.building && !t.road;
/** The parcels of a drag from one parcel to another, as planRoad lays them: along first, then across. */
function dragged({ tiles, width }, a, b) {
  const out = [a]; let { x, y } = a;
  while (x !== b.x) { x += Math.sign(b.x - x); out.push(tiles[y * width + x]); }
  while (y !== b.y) { y += Math.sign(b.y - y); out.push(tiles[y * width + x]); }
  return out;
}
/**
 * The street worth laying first: one drag that joins a cut-off house, or an estate without a cart track, to the forum's
 * streets. { from, to, cells, target, kind }, or null where the town has nothing cut off within reach.
 */
export function streetTarget(w) {
  const { tiles, width, height } = w.map, defs = getBuildings(w), forum = tiles.find(t => defs[t.building?.type]?.role === 'forum');
  if (!forum) return null;
  const reached = connectedRoads(w.map), around = t => STEPS.flatMap(([dx, dy]) => { const x = t.x + dx, y = t.y + dy; return x >= 0 && y >= 0 && x < width && y < height ? [tiles[y * width + x]] : []; });
  // Parcels of new street from the forum's network to every open parcel.
  const far = new Map([...reached].map(id => [id, 0])), queue = [...reached];
  for (let i = 0; i < queue.length; i++) { const d = far.get(queue[i]); if (d < STREET_LIMIT) for (const t of around(tiles[queue[i]])) if (!far.has(t.id) && openGround(t)) { far.set(t.id, d + 1); queue.push(t.id); } }
  const cutOff = isolatedHomes(w).map(id => ({ kind: 'house', t: tiles[id] }));
  if (!cutOff.length) for (const t of tiles) if (t.estateId !== undefined && !hasRoadAccess(w.map, t.id, reached)) cutOff.push({ kind: 'estate', t });
  // A street of a few parcels near the forum teaches more than one stone laid at the edge of the map.
  const ends = cutOff.flatMap(({ kind, t }) => around(t).filter(e => far.get(e.id) > 0).map(e => ({ kind, t, e, score: far.get(e.id) + Math.hypot(t.x - forum.x, t.y - forum.y) * .1 + (far.get(e.id) === 1 ? 8 : 0) }))).sort((a, b) => a.score - b.score || a.e.id - b.e.id);
  for (const { kind, t, e } of ends) {
    let best = null;
    for (let y = Math.max(0, e.y - STREET_LIMIT); y <= Math.min(height - 1, e.y + STREET_LIMIT); y++) for (let x = Math.max(0, e.x - STREET_LIMIT); x <= Math.min(width - 1, e.x + STREET_LIMIT); x++) {
      const length = Math.abs(x - e.x) + Math.abs(y - e.y);
      if (length > STREET_LIMIT || best && length >= best.length || !reached.has(y * width + x)) continue;
      const cells = dragged(w.map, tiles[y * width + x], e);
      if (cells.every(c => c.road || openGround(c))) best = { length, cells };
    }
    if (best) return { from: best.cells[0].id, to: e.id, cells: best.cells.map(c => c.id), target: t.id, kind };
  }
  return null;
}
const plot = { well: w => serviceSites(w, 'well', RADIUS.water, ['well', 'cistern']), firewatch: w => serviceSites(w, 'firewatch', 6, ['firewatch']) };

// ── The chapters ─────────────────────────────────────────────────────────────
/** The mark left when a register or a view is opened during a chapter: a look given earlier, unprompted, is not the lesson. */
export const sight = (chapter, kind, key) => `${chapter}/${kind}:${key}`;
// A step is an order to give, a register to look at, or time to let pass. While an order or a look of the first four
// chapters is open the calendar waits (`holds`): no petition can fall due while the player is still finding the map.
// A `live` order comes back if its work is cancelled before it is built; a step that `follows` an order goes with it when that is skipped.
const look = (chapter, kind, key, text, label) => ({ id: `look-${key}`, kind: 'look', [kind]: key, label, text: () => text, done: (w, seen) => seen.has(sight(chapter, kind, key)) });
const building = (w, name, sites) => { const t = sites.find(t => t.building && !finished(t)); return t ? `${name} is ${t.building.progress}% built. The crew needs time, not orders.` : `The crew is at work.`; };
export const CHAPTERS = Object.freeze([
  {
    id: 'water', title: 'Water', icon: 'well', flow: [['well', 'Well'], ['housing', 'Houses within 4 parcels'], ['health', 'Better houses, better health']],
    lesson: 'A well serves the houses within four parcels. With a market also in reach, owners can rebuild to make room for more people. A town with no working well at all sickens.',
    source: 'Vitruvius, On Architecture 8.6, on wells and cisterns. The distance and the numbers are rules of the game.',
    opens: { tools: ['well'] },
    steps: [
      { id: 'well', kind: 'order', live: true, tool: 'well', label: 'Show me where', site: plot.well, text: (w, site) => site ? `Place a public well on the marked ground. From there it reaches ${plural(site.homes, 'house')} that no well serves today.` : 'Place a public well on open public land near houses.', done: w => works(w, 'well').length > 0 },
      { id: 'well-built', kind: 'time', follows: true, text: w => building(w, 'The well', works(w, 'well')), done: w => works(w, 'well').some(finished) },
    ],
  },
  {
    id: 'streets', title: 'Streets', icon: 'road', flow: [['forum', 'Forum'], ['road', 'Street'], ['cart', 'Carts, carriers and watchmen']],
    lesson: 'Everything that rolls or walks for the town follows streets that lead to the forum. Quarries and woodcutters can only send home what a street reaches; the water carriers and night watch you may hire later walk faster on them. A street crosses public ground only.',
    source: 'The charters of Tarentum (lines 39–42) and of Urso (ch. 77) let a magistrate lay roads and drains inside the boundary if no private person is harmed. Both are later than most campaigns.',
    opens: { tools: ['road', 'bridge'], lenses: ['access', 'ownership'] },
    steps: [
      { id: 'street', kind: 'order', live: true, tool: 'road', label: 'Show me where', street: true, text: (w, s) => !s ? 'Drag a street from the forum’s network over open public ground.' : `Drag a street from ① to ②, or press ✓ below to build the one laid out. ${s.kind === 'estate' ? 'The estate at its end has no track to the forum: with one, its harvest comes in by cart.' : 'It joins a house that no street links to the forum.'}`, done: w => builds(w, 'road').some(t => t.road || t.building) },
      { id: 'street-built', kind: 'time', follows: true, text: w => building(w, 'The street', works(w, 'road')), done: w => builds(w, 'road').some(t => t.road) },
    ],
  },
  {
    id: 'council', title: 'The council', icon: 'council', flow: [['petition', 'Petition'], ['council', 'Your answer'], ['laurel', 'Votes']],
    lesson: 'Common households, landowners and priests judge you separately, and their goodwill becomes votes. Every answer pleases one and costs another, or costs coin. An unanswered petition always costs goodwill. A feast is one such answer: 100 coins and 120 grain. On foot you can hear the petitioners in your own house; the rest of the street view is for looking.',
    source: 'Charter of Urso ch. 98: public work went by decree of the town council. The petitions here are typical cases, not recorded ones.',
    opens: { panels: ['council'], tools: ['temple', 'compitum'], walk: true },
    steps: [
      { id: 'petitions', kind: 'time', text: () => 'Let time run until the council meets. Petitions can arrive throughout the first season.', done: w => w.decisions.length > 0 || orders(w, 'decide').length > 0 || w.day >= 90 },
      { id: 'answer', kind: 'order', panel: 'council', label: 'Hear the petitions', text: w => `${plural(w.decisions.length, 'petition waits', 'petitions wait')}. Each choice shows what it moves. Answer one.`, done: w => orders(w, 'decide').length > 0 || !w.decisions.length },
    ],
  },
  {
    id: 'grain', title: 'Grain', icon: 'grain', flow: [['farm', 'Estates'], ['market', 'Market'], ['bread', 'Households'], ['granary', 'Public reserve']],
    lesson: 'There are three stores. The estates own the harvest. The market sells it, and households pay. The public granary gets only the tithe and what you buy: it is the reserve you open when households cannot pay. Carts need a road from the farms, and homes a market within reach: cut either and bread runs short within the month.',
    source: 'Cato, On Agriculture 1.3 and 135, on access to transport and the cost of carting. Prices and tithe are rules of the game.',
    opens: { panels: ['economy', 'region', 'resources', 'people', 'advisors'], tools: ['granary', 'market'], lenses: ['food'], views: ['world'] },
    steps: [
      look('grain', 'panel', 'economy', 'Open the accounts: what comes in, what the public works cost each month, and the public grain.', 'Open the accounts'),
      { id: 'buy', kind: 'order', panel: 'region', label: 'Choose a neighbour', skip: w => !w.authority.trade, text: () => 'Buy grain from a neighbouring town: 100 is enough to see how it works. The bill and the day of arrival are shown before you agree.', done: w => orders(w, 'import', 'convoy').length > 0 },
      { id: 'arrival', kind: 'time', follows: true, skip: w => !w.authority.trade, text: w => { const s = w.shipments.filter(s => s.to === 'city' && s.status === 'transit').sort((a, b) => a.arrival - b.arrival)[0]; return s ? `${s.quantity} grain is on the road, due in ${plural(Math.max(1, s.arrival - w.day), 'day')}.` : 'Your grain is on the road.'; }, done: w => w.stats.imported > 0 },
      { id: 'ration', kind: 'order', panel: 'economy', label: 'Open the accounts', skip: w => !w.authority.spend, text: () => 'In the accounts, turn on the standing public ration. It gives grain only to households that the market has left short.', done: w => w.ration || orders(w, 'release').length > 0 },
    ],
  },
  {
    id: 'safety', title: 'Fire and sickness', icon: 'firewatch', flow: [['fire', 'Fire or raid'], ['firewatch', 'Watch'], ['housing', 'Homes saved']],
    lesson: 'Fire jumps between close-built houses, most of all in dry weather. A watch house or a hired patrol keeps it small. Raiders are announced days ahead: pay them, meet them or bring the country people inside.',
    source: 'Livy 39.14 on night watches against fire at Rome in 186 BCE.',
    opens: { panels: ['quarter', 'realm:arms', 'signals'], tools: ['firewatch', 'clinic', 'cistern', 'tower', 'barracks', 'wall', 'armoury'], lenses: ['risk', 'signals'] },
    steps: [{ id: 'watch', kind: 'order', tool: 'firewatch', label: 'Show me where', site: plot.firewatch, text: (w, site) => site ? `Build a watch house on the marked ground, among ${plural(site.homes, 'house')}, or hire a night watch in the Council.` : 'Hire a night watch in the Council, or build a watch house among the houses.', done: w => works(w, 'firewatch').length > 0 || (canPost(w, 'fire') && crews(w).length > 0) }],
  },
  {
    id: 'fields', title: 'Fields and sky', icon: 'farm', flow: [['rain', 'Weather'], ['farm', 'Fields'], ['people', 'Reapers'], ['grain', 'Harvest']],
    lesson: 'The estates lie outside the town map and work by themselves. Weather decides how well, and the harvest needs hands: every building crew and every levy takes some of them. You can hire hands, clear ditches or spread straw where it helps.',
    source: 'Cato, On Agriculture 155, on clearing ditches; Varro, On Agriculture 1.17, on hired hands.',
    opens: { views: ['hinterland'], panels: ['weather', 'almanac', 'fields', 'tenants', 'provisions'], tools: ['pasture', 'forester', 'quarry', 'mine', 'smithy', 'claypit', 'pottery'], lenses: ['resources', 'ground', 'wetness'] },
    steps: [
      look('fields', 'view', 'hinterland', 'Look at the country beyond the walls. Click an estate to see its fields, its hands and its road.', 'Go to the country'),
      { ...look('fields', 'panel', 'weather', 'Open the weather and see how wet each estate is over the next eight days.', 'Open the weather'), skip: w => !canTend(w) },
      { id: 'harvest', kind: 'time', text: w => { const h = w.options.information !== 'strict' && w.queue.find(q => q.type === 'harvest'); return h ? `The grain harvest is ${plural(h.day - w.day, 'day')} away. Keep hands free for it.` : 'Let the season run to the harvest, and keep hands free for it.'; }, done: w => w.stats.harvestHistory.length > 0 },
    ],
  },
  {
    id: 'settlers', title: 'Settlers', icon: 'housing', flow: [['housing', 'Room'], ['bread', 'Bread'], ['laurel', 'Good name'], ['people', 'Settlers']],
    lesson: 'Neither you nor the town places settlers. Families come once a season if five conditions hold: free room, enough to eat, health, half a year’s grain in store and a good last harvest. Then goodwill decides how many. That is why nobody came before the harvest was in.',
    source: 'Livy 32.2 and 33.24: Cosa asked Rome for more colonists in 199 BCE and was allowed a thousand in 197. The conditions are rules of the game.',
    opens: { tools: ['bakery', 'baths', 'tavern', 'fountain', 'macellum'], lenses: ['comfort', 'density'] },
    steps: [
      look('settlers', 'panel', 'people', 'See who lives here, and which of the five conditions still keeps new families away.', 'Open the households'),
      { id: 'party', kind: 'time', text: w => w.living && settlerConditions(w).every(c => c.met) ? `All five conditions hold. The next party can come in ${plural(daysToSettlers(w), 'day')}.` : `The next quarter day is ${plural(daysToSettlers(w), 'day')} away. Until then you can still mend what keeps families out.`, done: w => !w.living || w.living.tally.arrivals > 0 || w.day >= 190 },
    ],
  },
  {
    id: 'public', title: 'In the public eye', icon: 'rostra', flow: [['quadriga', 'Games'], ['rostra', 'Speech'], ['people', 'Goodwill']],
    lesson: 'Twice a year the whole town looks at one man. The games are owed to Jupiter, Juno and Minerva, and part of the cost is yours: for the races you may take the reins yourself. In the forum you give an account of the year. Say what the tallies bear out, begin quietly, and mind what you promise.',
    source: 'Charter of Urso ch. 70 and 71 on the games each magistrate owes; Rhetorica ad Herennium 1.4 and 3.19–27 on the parts of a speech and the use of the voice.',
    opens: { panels: ['stage'] },
    steps: [
      { id: 'games', kind: 'order', panel: 'stage', label: 'Plan the games', skip: w => !hasGames(w) || appointed(w) || !orders(w, 'games.open').length && ['circus', 'comedy'].every(show => gamesIssue(w, { show, purse: 0, grant: false, bread: false })), text: () => 'Under Forum & games, choose a show. The least the law asks is enough. Win the race and the households will remember it.', done: w => orders(w, 'games.open').length > 0 },
      { id: 'speech', kind: 'order', panel: 'stage', label: 'Go to the forum', skip: w => !hasGames(w) || !w.authority.spend || !!speechIssue(w) && !orders(w, 'civic.speech').length, text: () => 'Call the people together and speak. Hold while the crowd is quiet, let go when it swells.', done: w => orders(w, 'civic.speech').length > 0 },
    ],
  },
  {
    id: 'vote', title: 'The reckoning', icon: 'laurel', flow: [['council', 'Three groups'], ['society', 'Votes'], ['laurel', 'Another year']],
    lesson: 'Your year ends in a judgement on you. Goodwill counts most; a platform and patronage move the rest. Lose and you keep your house, estates and clients, but the winner spends the public money until you win the seat back.',
    source: 'At Rome a rule of 342 BCE asked for ten years between two terms in the same office (Livy 7.42), and it was often waived. How strictly the towns kept to it is not recorded; later, Marcus Holconius Rufus was duovir at Pompeii five times. Standing again every year is a rule of the game.',
    opens: { panels: ['society', 'realm:house', 'realm:gods', 'realm:rome'], tools: ['comitium', 'necropolis', 'curia', 'basilica'] },
    steps: [
      look('vote', 'panel', 'society', 'Open the civic registers: who stands against you, and what each group thinks of you.', 'Open the registers'),
      { id: 'platform', kind: 'order', panel: 'society', label: 'Choose a platform', skip: w => appointed(w) || judged(w), text: () => 'In the registers, say publicly what you stand for. A platform wins one group and costs you something with another.', done: w => orders(w, 'society.platform').length > 0 },
      { id: 'poll', kind: 'time', text: w => { const s = stakes(w); return s ? `${s.appointed ? 'The commander reviews your service' : 'The town votes'} in ${plural(s.days, 'day')}. Today: ${s.outlook}.` : 'Let the year run out.'; }, done: w => judged(w) },
    ],
  },
]);
const HOLDING = 4;
/** Whether the first judgement of the player's office has been given. */
const judged = w => { const seat = seatOf(w); return !seat || w.society.elections.some(p => p.office === seat.id) || seat.termStart > 0 || w.day >= 366; };

const GROUP_ICONS = ['people', 'estate', 'temple'];
/** What the player stands to lose, for the card, the briefing and the Goals page; null without an office. */
export function stakes(w) {
  const seat = seatOf(w); if (!seat) return null;
  const player = w.society.actors.find(a => a.id === w.society.player), strict = w.options.information === 'strict', forecast = electionForecast(w), rival = forecast?.rival && w.society.actors.find(a => a.id === forecast.rival.actor);
  return { name: player?.name ?? '', office: seat.name, appointed: appointed(w), days: Math.max(0, seat.nextElection - w.day), outlook: strict ? 'your friends cannot say' : votePrognosis(w, forecast), rival: rival?.name ?? null, groups: w.factions.map((f, i) => ({ name: f.name, support: f.support, icon: GROUP_ICONS[i] })), purse: familyOf(w)?.wealth ?? 0 };
}

// ── Where the player stands ──────────────────────────────────────────────────
/** A new guide: nothing finished, the card open. */
export const newGuide = () => ({ done: [], skipped: [], folded: false, ended: false, judged: false });
/** Reads a stored guide, tolerating damage. */
export const readGuide = g => g && Array.isArray(g.done) ? { ...Object.fromEntries(['done', 'skipped'].map(k => [k, (Array.isArray(g[k]) ? g[k] : []).filter(x => typeof x === 'string')])), folded: !!g.folded, ended: !!g.ended, judged: !!g.judged } : null;

const keyOf = (chapter, i) => `${chapter.id}/${chapter.steps[i]?.id}`;
function settled(w, guide, seen, chapter, i) {
  const s = chapter.steps[i], skipped = at => guide.skipped.includes(keyOf(chapter, at));
  if (skipped(i) || s.follows && skipped(i - 1) || s.skip?.(w)) return true;
  if (s.live && !guide.done.includes(keyOf(chapter, i + 1))) return s.done(w, seen);
  return guide.done.includes(keyOf(chapter, i)) || s.done(w, seen);
}
/** The chapter and step now open, as { chapter, index, step, at }; null when the year is through. */
export function currentStep(w, guide, seen) {
  for (const [index, chapter] of CHAPTERS.entries()) {
    const at = chapter.steps.findIndex((_, i) => !settled(w, guide, seen, chapter, i));
    if (at >= 0) return { chapter, index, step: chapter.steps[at], at };
  }
  return null;
}
/** Records what is finished, up to the open step, so that a step once done stays done. Returns the newly finished keys. */
export function recordSteps(w, guide, seen) {
  const now = currentStep(w, guide, seen), fresh = [];
  for (const [i, c] of CHAPTERS.entries()) for (const j of c.steps.keys()) {
    if (now && (i > now.index || i === now.index && j >= now.at)) return fresh;
    const key = keyOf(c, j); if (!guide.done.includes(key)) { guide.done.push(key); fresh.push(key); }
  }
  return fresh;
}
/** Whether the calendar waits for the player: an order or a look of the opening chapters that can be carried out today. */
export const holds = (w, now) => !!now && now.index < HOLDING && now.step.kind !== 'time' && !(now.step.tool && w.labor < 12);

const sites = new WeakMap();
/** What the open step marks on the map: { tile, cells, homes } or a street. Kept for the day, since the search reads the whole map. */
export function markedGround(w, step) {
  const find = step.site ?? (step.street ? streetTarget : null); if (!find) return null;
  const key = `${step.id}/${w.day}/${w.journal.length}`, kept = sites.get(w);
  if (kept?.key === key) return kept.value;
  const value = find(w); sites.set(w, { key, value }); return value;
}

// ── What is open ─────────────────────────────────────────────────────────────
const ALWAYS = new Set(['goals', 'settings', 'menu', 'howto', 'history', 'credits', 'advanced', 'chronicle', 'timeline', 'dispatch', 'year', 'comitia', 'content', 'extensions', 'multiplayer', 'editor']);
const NEEDS = { tool: new Map(), panel: new Map(), view: new Map([['city', 0]]), lens: new Map([['none', 0]]), walk: new Map() };
for (const [i, { opens }] of CHAPTERS.entries()) {
  for (const [kind, list] of [['tool', opens.tools], ['panel', opens.panels], ['view', opens.views], ['lens', opens.lenses]]) for (const key of list ?? []) NEEDS[kind].set(key, i);
  if (opens.walk) NEEDS.walk.set('walk', i);
}
/** Events do not wait for lessons: what answers a danger at the gate opens at once. */
const URGENT = {
  'tool:firewatch': w => w.fires?.length > 0, 'panel:quarter': w => w.fires?.length > 0,
  'panel:realm:arms': w => !!w.settlement?.world?.threats?.length,
  'panel:council': w => w.levyDue > 0 || w.decisions.some(d => d.expires - w.day <= 20),
  'panel:society': w => (seatOf(w)?.nextElection ?? Infinity) - w.day <= 45,
  'panel:people': w => w.cohorts.some(c => c.food < 60), 'panel:economy': w => w.treasury < 200 || w.cohorts.some(c => c.food < 60), 'panel:region': w => w.cohorts.some(c => c.food < 60),
};
/** The chapter that opens a tool, panel, view or lens; past the last chapter for what waits until the year is over. */
export const chapterFor = (kind, key) => kind === 'panel' && ALWAYS.has(key) ? 0 : NEEDS[kind].get(key) ?? CHAPTERS.length;
export const isOpen = (w, index, kind, key) => chapterFor(kind, key) <= index || !!URGENT[`${kind}:${key}`]?.(w);
/** When something locked will open, in words for its tooltip. */
export const opensWith = (kind, key) => { const c = CHAPTERS[chapterFor(kind, key)]; return c ? `Opens with the chapter “${c.title}”` : 'Opens after your first year'; };

// ── Money set aside ──────────────────────────────────────────────────────────
const RESERVED_WORKS = { well: 'water/well', firewatch: 'safety/watch' };
const STREET_PARCELS = 8, GRAIN_PURSE = 150, UPKEEP_MONTHS = 2;
/** The coin, timber and stone that the rest of the guided year still needs, with two months of upkeep. */
export function setAside(w, guide) {
  const defs = getBuildings(w), need = { treasury: UPKEEP_MONTHS * fiscalOutlook(w).upkeep, timber: 0, stone: 0 }, add = (d, n = 1) => { need.treasury += d.cost * n; need.timber += d.timber * n; need.stone += d.stone * n; };
  const open = key => !guide.done.includes(key) && !guide.skipped.includes(key);
  for (const [key, step] of Object.entries(RESERVED_WORKS)) if (open(step) && !works(w, defs[key].role).length) add(defs[key]);
  if (open('streets/street')) add(defs.road, STREET_PARCELS);
  if (open('grain/buy') && w.authority.trade) need.treasury += GRAIN_PURSE;
  return need;
}
const EMERGENCY = new Set(['fire.fight', 'release', 'ration', 'settlement.sally', 'construction.cancel']);
/** Why an order should wait, when it would eat into what is set aside; null when it may go ahead. */
export function overspend(w, guide, step, cmd) {
  if (EMERGENCY.has(cmd.type) || cmd.type === 'build' && step?.tool && getBuildings(w)[cmd.building]?.role === getBuildings(w)[step.tool].role) return null;
  const after = structuredClone(w); after.content = w.content;
  if (!command(after, cmd).ok) return null;
  const need = setAside(w, guide), short = Object.keys(need).find(k => after[k] < w[k] && after[k] < need[k]);
  return short ? { left: after[short], need: need[short], what: short === 'treasury' ? 'coins' : short } : null;
}
