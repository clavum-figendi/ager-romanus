// node tools/audit-squares.mjs [seed] [--maps] > squares.json
// All the named openings, including later starts. Diagnostics only. A map
// row has one character per parcel, north up and west on the left.
import { startCampaign } from '../src/new-campaign.js';
import { getBuildings, validateWorld, stateHash, saveWorld, loadWorld } from '../src/sim.js';
import { SURVEYED } from '../src/surveyed-towns.js';
import { TOWNS } from '../src/towns.js';
import { forumFront, forumApron, fencesOf, gardensOf } from '../src/town-fabric.js';
import { exchangePlan } from '../src/scene-exchange.js';
import { squareOf, southStoa } from '../src/civic-place.js';
import { stances, wallPieces } from '../src/town-circuit.js';
import { defencesOf } from '../src/fortifications.js';
import { connectedRoads, hasRoadAccess } from '../src/transport-graph.js';
import { arrival, walkGround } from '../src/walk-path.js';

const seed = Number(process.argv.slice(2).find(x => /^\d+$/.test(x)) ?? 240);
const rows = [], maps = process.argv.includes('--maps');
const SYMBOLS = { forum:'F', market:'M', granary:'G', temple:'T', housing:'h', curia:'C', comitium:'A',
  landing:'L', harbor:'L', shipyard:'L', theatre:'P', annex:'a', wall:'W', tower:'W', farm:'f', pasture:'p',
  well:'w', cistern:'w', compitum:'s', road:'+' };
const symbol = t => t.building ? SYMBOLS[t.building.type] ?? 'b' : t.road ? '+' : t.owner === 'sacred' ? 'S' :
  t.ground === 'marsh' ? '%' : ({water:'~', forest:'*', hill:'^', field:'='}[t.terrain] ?? '.');
for (const scenario of SURVEYED) for (let era = 0; era <= (TOWNS[scenario]?.eras?.length ?? 0); era++) {
  const world = startCampaign(scenario, { seed, era }), defs = getBuildings(world);
  validateWorld(world);
  const hash = stateHash(world), { map } = world, { tiles, width } = map, place = world.geography.placeId;
  const works = tiles.filter(t => t.building), of = type => works.filter(t => t.building.type === type);
  const f = of('forum')[0], [dx, dz] = forumFront(map, f), apron = forumApron(map, f);
  const net = connectedRoads(map), reached = t => hasRoadAccess(map, t.id, net);
  const stalls = exchangePlan(world, f), policy = defencesOf(world), walls = wallPieces(map, policy);
  const stand = stances(map, place), {turn} = stand(f, 'forum');
  const ground = walkGround(map, defs, {world, ...policy, fences: [...fencesOf(gardensOf(world, defs)), ...stalls.values()]});
  const at = arrival(map, defs, ground);
  const conflict = [...stalls.keys()].filter(i => apron(tiles[i]) || tiles[i].building || tiles[i].road);
  const civic = ['temple','market','granary','curia','comitium','theatre','landing','harbor','shipyard'];
  const checks = {
    orientation: Math.abs(Math.sin(turn) - dx) + Math.abs(Math.cos(turn) - dz) < 1e-6,
    entry: !!at && !ground.blocked(at.x, at.z),
    threshold: [1,-1,width,-width].some(i => tiles[f.id+i]?.road),
    counters: !conflict.length && stalls.size === (of('market').length ? 4 : 1),
    streets: works.filter(t => civic.includes(t.building.type)).every(reached),
    unchanged: stateHash(world) === hash,
    reload: stateHash(loadWorld(saveWorld(world))) === hash
  };
  const row = {scenario, era, place, year:world.startYearBCE, phase:world.constitution?.phase,
    forum:[f.x,f.y], front: dx ? dx > 0 ? 'E' : 'W' : dz > 0 ? 'S' : 'N', square:squareOf(world),
    wings:southStoa(world,f).length, stalls:stalls.size, houses:of('housing').length,
    frontages: of('housing').filter(reached).length, roads:tiles.filter(t=>t.road).length,
    wall:policy.visible ? policy.style.masonry : 'none', gates:walls.filter(p=>p.kind==='gate').length,
    works:works.filter(t => civic.includes(t.building.type)).map(t=>[t.building.type,t.x,t.y,reached(t)]),
    failures:Object.keys(checks).filter(k => !checks[k])};
  if (maps) {
    row.plan = Array.from({ length:map.height }, (_, y) => tiles.slice(y*width,(y+1)*width).map(symbol).join(''));
    row.circuit = walls.map(p => [p.kind[0],+p.x.toFixed(2),+p.y.toFixed(2),+p.turn.toFixed(2)]);
  }
  rows.push(row);
}
console.log(JSON.stringify({seed,rows},null,maps ? 0 : 2));
if (rows.some(t=>t.failures.length)) process.exitCode = 1;
