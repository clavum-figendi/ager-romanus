// Both approaches use streets already drawn on the map. The intervening
// miles (or a passage by ship) are the journey paid for by visit.go.
import { getBuildings } from './content.js';
import { neighbors, visualFor } from './scene-model.js';
import { streetPlan } from './town-streets.js';
import { fencesOf, gardensOf } from './town-fabric.js';
import { walkGround } from './walk-path.js';

const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const QUAYS = ['landing', 'harbor', 'shipyard', 'fishery'];

/** Rank the connected exits by bearing, using the two atlas points.
 * Neither a straight line on a survey nor an exact ancient itinerary
 * follows from this. X increases to the east, Z to the south. */
function bearing({ origin, lat, lon }, inbound) {
  if (!origin) return () => 0;
  const east = (lon - origin.lon) * Math.cos((lat + origin.lat) * Math.PI / 360);
  const south = origin.lat - lat, length = Math.hypot(east, south) || 1;
  return (dx, dz) => (inbound ? -1 : 1) * (east * dx + south * dz) / length / (Math.hypot(dx, dz) || 1);
}

// The smoothed street can brush a pier, garden fence or market stall.
// Repair only local obstructions using the same pathfinder as a click.
function walkable(line, ground) {
  const path = [], stops = line.map(p => ground.nearest(...p));
  if (stops.some((s, i) => !s || distance(s, line[i]) > .85)) return null;
  for (let i = 0; i < stops.length; i++) {
    const spot = stops[i];
    const last = path.at(-1);
    if (last && distance(last, spot) < .02) continue;
    if (!last || ground.clear(last, spot)) path.push(spot);
    else {
      const around = ground.route(last, spot, 1200);
      if (around) path.push(...around.slice(1));
      else {
        // A road oblique to the wall can brush its outside long before
        // reaching the actual gate. Leave and rejoin the street farther
        // back so the walker needn't double back along the wall twice.
        const a = Math.max(0, path.length - 11);
        i = Math.min(stops.length - 1, i + 10);
        const gate = ground.route(path[a], stops[i], 20000);
        if (!gate) return null;
        path.splice(a + 1, path.length, ...gate.slice(1));
      }
    }
  }
  // A thin obstacle can lie between two pathfinder samples. Reject any
  // segment the walker's actual stride cannot cover in this direction.
  for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1], [u, v] = path[i];
    if (distance(ground.step(x, z, u - x, v - z), path[i]) > 1e-6) return null;
  }
  return path.length >= 2 ? path : null;
}

/** Outbound goes from home square to road end or quay. Inbound starts
 * there on the destination map and walks up to its own square. Supply
 * the live walk.ground when available so even temporary stalls count. */
export function visitRoad(world, target, { inbound = false, definitions = getBuildings(world), ground } = {}) {
  if (!target || !['road', 'river', 'sea'].includes(target.mode)) return null;
  const { map } = world, plan = streetPlan(map), water = target.mode !== 'road';
  const visual = t => visualFor(t.building?.type, definitions);
  const forum = map.tiles.find(t => visual(t) === 'forum');
  if (!forum) return null;
  ground ??= walkGround(map, definitions, { world, fences: fencesOf(gardensOf(world, definitions)) });
  const road = t => plan.isStreet(t.id) || visual(t) === 'bridge';
  const near = t => Math.hypot(t.x - forum.x, t.y - forum.y);
  const start = map.tiles.filter(road).sort((a, b) => near(a) - near(b))[0];
  if (!start) return null;

  const from = new Map([[start, null]]), queue = [start], exits = [], towards = bearing(target, inbound);
  for (let i = 0; i < queue.length; i++) {
    const t = queue[i], adjacent = neighbors(t, map);
    for (const n of adjacent) if (road(n) && !from.has(n)) { from.set(n, t); queue.push(n); }
    if (t.terrain === 'water') continue;
    const score = towards(t.x - forum.x, t.y - forum.y);
    if (!water && adjacent.length < 4) exits.push({ t, score });
    if (water) for (const q of adjacent) {
      const rank = QUAYS.indexOf(visual(q));
      if (rank < 0 || q.building.progress !== 100 || q.building.condition < 25) continue;
      if (neighbors(q, map).some(n => n.terrain === 'water')) exits.push({ t, score: score - rank * 3 });
    }
  }
  for (const exit of exits.sort((a, b) => b.score - a.score)) {
    const line = [];
    for (let t = exit.t; t; t = from.get(t)) line.push(plan.point(t.id));
    const points = walkable(inbound ? line : line.reverse(), ground);
    if (!points) continue;
    const [[x, z], [u, v]] = points, [ex, ez] = points.at(-1);
    return { mode: target.mode, points, spawn: { x, z, heading: Math.atan2(u - x, v - z) }, end: { x: ex, z: ez } };
  }
  return null;
}

/** Join the existing country track to the town street. Outer roads merge
 * neighbouring exit tiles, so a street may end one paving width to the
 * side of the painted track. Water and an unrelated exit always stop us. */
export function countryLane(road, roads, land, inbound) {
  if (road?.mode!=='road' || !land || !roads?.length) return null;
  const edge=inbound?road.points[0]:road.points.at(-1);
  const track=roads.reduce((a,b)=>distance(edge,a[0])<distance(edge,b[0])?a:b);
  if (distance(edge,track[0])>1.7) return null;
  const points=[track[0]];
  for(const b of track.slice(1,10)) {
    const a=points.at(-1);
    let dry=true;
    for(let k=1;k<=12;k++) {
      const x=a[0]+(b[0]-a[0])*k/12, z=a[1]+(b[1]-a[1])*k/12;
      if(land.at(x,z)<=.03 || land.riverAt(x,z)<.42) {dry=false;break;}
    }
    if(!dry)break;
    points.push(b);
  }
  return points.length>1 ? points : null;
}

/** The same collision checks cover the short join and the long lane.
 * A new player building can block a join. Keep the town approach then. */
export function joinLane(road,lane,ground,inbound) {
  const edge=inbound?road.points[0]:road.points.at(-1);
  const link=walkable(inbound?[...lane].reverse().concat([edge]):[edge,...lane],ground);
  if(!link)return road;
  const points=inbound ? [...link,...road.points.slice(1)] : [...road.points.slice(0,-1),...link];
  const [[x,z],[u,v]]=points, [ex,ez]=points.at(-1);
  return {...road,points,spawn:{x,z,heading:Math.atan2(u-x,v-z)},end:{x:ex,z:ez}};
}
