// Where the hamlets lie on the map of the town, and which district of the books each of them is. The books know a district by its
// name; the map knows where the twenty estates stand. Five estates that lie together make a hamlet, and it bears the name that fits
// its ground: the lakeside meadows lie by the lake, the farms across the channel beyond the channel. No rule asks for any of this.
import { seaParcels } from './water-bodies.js';

const FIVE = 5, FAR = 60, ASIDE = 24;
/** What a name says of its ground, the more telling word first. Whatever says nothing of the kind lies in the open. */
const GROUND = [[/across|between the rivers|beyond/i, 'over'], [/marsh/i, 'marsh'], [/lagoon|lake|salt/i, 'lake'], [/river|meadow|Crathis|Sybaris|Macra|Natiso|Trebia|Arar/i, 'river'], [/shore|coast|bay|harbour/i, 'sea'], [/hill|slope|terrace|crater|mountain|pass\b|plateau|garrigue|tower/i, 'hill'], [/wood|forest|pine/i, 'wood'], [/inland/i, 'inland']];
/** The side of the town on which places with a name of their own lie, east and south counted positive. */
const SIDE = [[/Crathis|Laurentum|Amisus|Inland/, 0, 1], [/Sybaris|near valley|Peninsula/, 0, -1], [/Trebia|Macra|of the isthmus|Iberian/, -1, 0], [/Utica/, -1, -1], [/Natiso|Lakeside meadows/, 1, 0], [/Val d’Oro|Isthmus farms/, 1, -1], [/Lakeside farms|Genava/, -1, 1], [/Harbour farms/, -1, -1]];
const mean = list => list.reduce((n, x) => n + x, 0) / list.length;

/** The estates in groups of five that lie together: cut by their direction from the town, then two are exchanged as long as that draws the groups closer. North comes first. */
function grouped(spots, town) {
  const turn = p => Math.atan2(p.y - town.y, p.x - town.x), order = spots.map((_, i) => i).sort((a, b) => turn(spots[a]) - turn(spots[b]) || a - b), n = order.length;
  const loose = g => { const x = mean(g.map(i => spots[i].x)), y = mean(g.map(i => spots[i].y)); return g.reduce((sum, i) => sum + (spots[i].x - x) ** 2 + (spots[i].y - y) ** 2, 0); };
  let best, least = Infinity;
  for (let from = 0; from < FIVE; from++) {
    const groups = Array.from({ length: n / FIVE }, (_, g) => Array.from({ length: FIVE }, (_, j) => order[(from + g * FIVE + j) % n])), all = groups.reduce((sum, g) => sum + loose(g), 0);
    if (all < least) { least = all; best = groups; }
  }
  for (let moved = true; moved;) {
    moved = false;
    for (let a = 0; a < best.length; a++) for (let b = a + 1; b < best.length; b++) for (let i = 0; i < FIVE; i++) for (let j = 0; j < FIVE; j++) {
      const p = best[a].with(i, best[b][j]), q = best[b].with(j, best[a][i]);
      if (loose(p) + loose(q) < loose(best[a]) + loose(best[b]) - 1e-6) { best[a] = p; best[b] = q; moved = true; }
    }
  }
  return best.map(g => g.sort((a, b) => a - b)).sort((a, b) => mean(a.map(i => spots[i].y)) - mean(b.map(i => spots[i].y)));
}

/** How far it is from anywhere on the map to the nearest parcel of each kind of ground, by steps. */
function distances({ tiles, width: W, height: H }) {
  const sea = seaParcels({ tiles, width: W, height: H }), kind = new Array(tiles.length), wet = (x, y) => x < 0 || y < 0 || x >= W || y >= H || tiles[y * W + x].terrain === 'water';
  // Water that is no sea is a lake where it is broad or shut in, else a river: a river runs to the sea or off the map.
  for (const start of tiles) if (start.terrain === 'water' && !sea.has(start.id) && !kind[start.id]) {
    const body = [start]; kind[start.id] = 'river'; let broad = 0, open = false;
    for (let i = 0; i < body.length; i++) { const { x, y } = body[i]; let n = 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) n += wet(x + u, y + v); broad += n >= 7; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const t = x + u >= 0 && y + v >= 0 && x + u < W && y + v < H ? tiles[(y + v) * W + x + u] : null; open ||= !t || sea.has(t.id); if (t?.terrain === 'water' && !sea.has(t.id) && !kind[t.id]) { kind[t.id] = 'river'; body.push(t); } } }
    if (!open || broad * 3 >= body.length) for (const t of body) kind[t.id] = 'lake';
  }
  const of = { sea: t => sea.has(t.id), lake: t => kind[t.id] === 'lake', river: t => kind[t.id] === 'river', marsh: t => t.ground === 'marsh', hill: t => t.terrain === 'hill', wood: t => t.terrain === 'forest' };
  return Object.fromEntries(Object.entries(of).map(([name, test]) => {
    const far = new Uint8Array(tiles.length).fill(255), queue = []; for (const t of tiles) if (test(t)) { far[t.id] = 0; queue.push(t.id); }
    for (let i = 0; i < queue.length; i++) { const id = queue[i], x = id % W, d = far[id] + 1; if (d > FAR) break; for (const [n, ok] of [[id + 1, x + 1 < W], [id - 1, x > 0], [id + W, id + W < tiles.length], [id - W, id >= W]]) if (ok && far[n] > d) { far[n] = d; queue.push(n); } }
    return [name, id => Math.min(FAR, far[id])];
  }));
}

const plans = new Map(), KEPT = 6;
/**
 * The hamlets of a town with a surveyed map: `{ of, spots, order }`. `of[i]` is the hamlet of estate `i`, `spots` where each hamlet
 * stands, and `order[h]` which of `names` it bears. Null where the estates have no places on the map.
 */
export function hamletPlan(w, names) {
  const key = `${w.contentHash}/${w.seed}/${w.options.scenario}/${w.startYearBCE}/${names}`, kept = plans.get(key); if (kept !== undefined) return kept;
  const { tiles, width: W } = w.map, at = []; for (const t of tiles) if (Number.isInteger(t.estateId)) at[t.estateId] = t;
  const spots = w.estates.map(e => at[e.id]); let plan = null;
  if (spots.length && spots.length % FIVE === 0 && spots.every(Boolean) && names.length === spots.length / FIVE) {
    const forum = tiles.find(t => w.content.buildings[t.building?.type]?.role === 'forum') ?? { x: W / 2, y: w.map.height / 2 }, groups = grouped(spots, forum), far = distances(w.map);
    // A hamlet stands at the farm that lies in the middle of its five.
    const middles = groups.map(g => { const x = mean(g.map(i => spots[i].x)), y = mean(g.map(i => spots[i].y)); return spots[g.reduce((a, b) => Math.hypot(spots[a].x - x, spots[a].y - y) <= Math.hypot(spots[b].x - x, spots[b].y - y) ? a : b)]; });
    const crossed = t => { let wet = 0; const n = Math.max(Math.abs(t.x - forum.x), Math.abs(t.y - forum.y)); for (let i = 1; i < n; i++) wet += tiles[Math.round(forum.y + (t.y - forum.y) * i / n) * W + Math.round(forum.x + (t.x - forum.x) * i / n)].terrain === 'water'; return wet > 1; };
    const misfit = (t, name) => {
      const wants = GROUND.find(([word]) => word.test(name))?.[1], side = SIDE.find(([word]) => word.test(name)), d = k => far[k](t.id);
      const ground = wants === 'over' ? crossed(t) ? 0 : FAR : wants === 'inland' ? FAR - d('sea') : wants === 'marsh' ? Math.min(d('marsh'), d('river')) : ['lake', 'river'].includes(wants) ? Math.min(d(wants), d('sea') + FIVE) : wants ? d(wants) : Math.max(0, FAR / 3 - Math.min(d('hill'), d('sea'), d('lake'), d('river')));
      return ground + (side ? ASIDE * (1 - ((t.x - forum.x) * side[1] + (t.y - forum.y) * side[2]) / (Math.hypot(t.x - forum.x, t.y - forum.y) * Math.hypot(side[1], side[2]) || 1)) : 0);
    };
    const cost = middles.map(t => names.map(name => misfit(t, name))); let order, least = Infinity;
    (function match(ids, sum) { if (sum >= least) return; if (ids.length === cost.length) { least = sum; order = ids; return; } names.forEach((_, i) => { if (!ids.includes(i)) match([...ids, i], sum + cost[ids.length][i]); }); })([], 0);
    const of = []; groups.forEach((g, h) => g.forEach(i => { of[i] = h; }));
    plan = { of, order, spots: middles.map(t => ({ x: t.x + .5, z: t.y + .5 })) };
  }
  if (plans.size >= KEPT) plans.delete(plans.keys().next().value);
  plans.set(key, plan); return plan;
}
