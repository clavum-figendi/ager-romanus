// A site on the country map represents a community, not a particular known
// excavation. The layouts reserve a continuous lane between road and square.
// Coordinates are parcels in the scene. Positive local Z points out the gate.
import { cultureOf } from './place-look.js';
import { noise } from './scene-model.js';
import { VILLAGE } from './border-villages.js';

const TAU = 2 * Math.PI;
export const HOME_COUNT = 14;
export const GATE_RADIUS = 4;
export const SECTIONS = 28;

// The primary materials are shared across borders. No one roof stands for
// an ethnic identity. All types have the same local front, facing +Z.
export function villageTradition(def) {
  const c = cultureOf(def);
  const dress = ['italic', 'hellenic', 'gallic', 'iberian', 'punic'].includes(c) ? c : 'italic';
  const way = (plan, homes, fence, craft) => ({ plan, homes, fence, dress, craft });
  if (def.party) return way('camp', ['tent', 'tent', 'shelter'], 'stakes', 'camp');
  if (def.name === 'Privernates') return way('yards', ['timber', 'tile', 'shelter'], 'stakes', 'flock');
  if (def.name === 'Antiates') return way('street', ['tile', 'timber', 'tile'], null, 'loom');
  if (/^Numid|^Gaetuli/.test(def.name)) return way('yards', ['keel', 'keel', 'shelter'], null, 'flock');
  if (/Baliares/.test(def.name)) return way('yards', ['stone', 'round', 'stone'], 'stones', 'flock');
  if (/Volcae|Atacini/.test(def.name)) return way('street', ['block', 'hall', 'block'], 'stones', 'loom');
  if (/Veneti of the lagoons/.test(def.name)) return way('street', ['hall', 'hall', 'tile'], 'stakes', 'loom');
  if (c === 'gallic') return way('yards', ['hall', 'hall', 'timber'], 'stakes', 'loom');
  if (c === 'ligurian' || !c) return way('yards', ['timber', 'stone', 'hall'], 'stones', 'flock');
  if (c === 'sardinian' || c === 'corsican') return way('yards', ['round', 'stone', 'round'], 'stones', 'flock');
  if (c === 'iberian') return way('street', ['block', 'stone', 'block'], 'stones', 'loom');
  if (c === 'punic') return way('street', ['pier', 'block', 'pier'], null, 'potter');
  if (c === 'hellenic') return way('court', ['porch', 'tile', 'porch'], null, 'loom');
  return way('court', ['tile', 'tile', 'timber'], null, 'potter');
}

// Half-width and half-depth of the solid footprint, including the low
// overhangs of the shelters. The high eaves are passable at street height.
export const HALF = {
  hall:[.325,.465], timber:[.33,.41], stone:[.34,.407], round:[.36,.36],
  tile:[.34,.392], porch:[.34,.445], block:[.35,.395], pier:[.35,.395],
  tent:[.34,.39], shelter:[.32,.36], keel:[.425,.31],
  stakes:[.453,.05], stones:[.453,.085],
  loom:[.117,.062], pots:[.136,.083], camp:[.125,.065], flock:[.127,.078],
  kiln:[.094,.09], grain:[.215,.168], canopy:[.126,.11], stonebench:[.102,.054]
};

function stairway(o,ground) {
  if(['keel','tent','shelter'].includes(o.kind))return;
  const s=o.size;
  const across=(o.kind==='round'?0:[-1.04,.59,0][o.variant])*s;
  const out=o.d*10+(o.kind==='porch'?-2.24:.06)*s;
  // Steps are measured in the building's metres. Keep the portion in
  // front of the door solid when the threshold projects over a bank.
  const steps=[];
  for(let i=1;i<=8;i++) {
    const t=out+(.281+i*.318)*s,h=(.13-i*.189)*s;
    const base=ground(o.x+.1*(o.c*across+o.s*t),o.z+.1*(-o.s*across+o.c*t));
    if(o.y+.1*h<base-.002)break;
    steps.push({across,t,h,width:(1.56+i*.02)*s});
  }
  if(!steps.length)return;
  o.steps=steps;
  const end=steps.at(-1), front=.1*(end.t+.169*s);
  o.stair={x:across*.1,end:front,w:end.width*.05};
  o.extent=Math.max(o.extent,Math.hypot(front,Math.abs(across*.1)+end.width*.05));
}

function nearSolid(o, x, z, r) {
  const dx = x - o.x, dz = z - o.z;
  if (Math.abs(dx) > o.extent + r || Math.abs(dz) > o.extent + r) return false;
  if (o.stair) {
    const u=dx*o.c-dz*o.s,v=dx*o.s+dz*o.c;
    if(v>o.d-.03 && v<o.stair.end+r && Math.abs(u-o.stair.x)<o.stair.w+r)return true;
  }
  if (o.kind === 'round') return dx * dx + dz * dz < (o.w + r) ** 2;
  const du = Math.max(0, Math.abs(dx * o.c - dz * o.s) - o.w);
  const dv = Math.max(0, Math.abs(dx * o.s + dz * o.c) - o.d);
  return du * du + dv * dv <= r * r;
}

// Use the same elevation for stairs, footprints and camera. The dirt rises
// only a few centimetres above the drawn triangles. The road edge fades out.
export const villageFloor = (base, x, z) => (u, v) =>
  base(u, v) + .007 * Math.min(1, Math.max(0, VILLAGE - Math.hypot(u - x, v - z)) * 2);

export function planVillage(seat, home, base, seed) {
  const { x, y: z, def } = seat, local = villageTradition(def);
  const C = Math.cos(home), S = Math.sin(home);
  const place = (u, v) => ({ x: x + C * u + S * v, z: z - S * u + C * v });
  const ground = villageFloor(base, x, z);
  const lots = [], activity = [], draw = k => noise(seed + seat.id * 137, 9000 + k);
  function add(kind, u, v, angle, size = 1, need = 0, variant = 0) {
    const { x, z } = place(u, v), turn = home + angle, c = Math.cos(turn), s = Math.sin(turn);
    const [a, b] = HALF[kind], w = size * a, d = size * b;
    const foot = (i, j) => ground(x + c * i * w + s * j * d, z - s * i * w + c * j * d);
    const high = Math.max(foot(1,1), foot(1,-1), foot(-1,1), foot(-1,-1));
    // Temporary shelters and fences follow the fall of the ground.
    // Set permanent houses into the bank, raising the front sill only
    // where a steep slope would bury the wall on the uphill side.
    const flex=['keel','tent','shelter','stakes','stones'].includes(kind);
    const pitch=flex ? (foot(0,1)-foot(0,-1))/(2*d) : 0;
    const roll=flex ? (foot(1,0)-foot(-1,0))/(2*w) : 0;
    const y=need<0 || flex || kind==='grain' ? ground(x,z) : Math.max(foot(0,1), high-.16, ground(x,z)-.087);
    lots.push({ kind, variant, pitch, roll, x, y, z, turn, c, s, w, d, size, need: Math.max(0, need),
      extent:Math.hypot(w,d), shade:.87 + draw(lots.length + 170) * .22 });
  }
  const mode = local.plan;
  // The order of occupation alternates sides so a weak people still has
  // neighbours on the opposite side of the lane. A party camps in files.
  const slots = mode === 'camp'
    ? [[.95,.43],[.95,-.84],[.95,1.7],[.95,-2.11],[2.27,.43],[2.27,-.84],[2.27,1.7]]
    : mode === 'yards'
      ? [[1.32,.06],[1.24,-1.51],[1.32,1.58],[2.72,-.85],[2.63,.91],[.83,-2.82],[.85,2.82]]
      : mode === 'court'
        ? [[1.24,.83],[1.23,-.63],[1.14,-2.08],[1.06,2.35],[2.56,.02],[2.52,-1.53],[2.47,1.51]]
        : [[1.23,.04],[1.23,-1.11],[1.23,1.19],[1.23,-2.26],[1.23,2.34],[2.56,-.87],[2.56,.77]];
  for (let i = 0; i < HOME_COUNT; i++) {
    const n = i >> 1, side = i % 2 ? -1 : 1, [ux, vz] = slots[n];
    const f = mode === 'yards' ? .18 : mode === 'camp' ? 0 : .06;
    const u = side * ux + (draw(i)-.5)*f, v = vz + (draw(i+18)-.5)*f;
    const turn = mode === 'camp' ? 0 : (mode === 'yards' ? Math.atan2(-u, -v * .65) : -side * Math.PI / 2) + (draw(36+i)-.5)*f*1.4;
    const kind = local.homes[(i + Math.floor(draw(163) * 3)) % local.homes.length];
    add(kind, u, v, turn, mode === 'camp' ? .94 : .9 + .11 * draw(56+i), i, i % 3);
    stairway(lots.at(-1),ground);
  }
  if (local.fence) for (let i = 1; i < SECTIONS; i++) {
    const a = i / SECTIONS * TAU;
    add(local.fence, Math.sin(a) * GATE_RADIUS, Math.cos(a) * GATE_RADIUS, a, 1, -1, i % 3);
  }
  // Change the side occupied by the workshops across settlements,
  // moving their workers and visitors with them as a group.
  const craft = local.craft;
  const yardSeed=seed+seat.id*13+Math.round(x*71+z*113);
  const side=noise(yardSeed,366)<.5 ? -1:1;
  const workshop=(kind,u,v,turn,...rest)=>add(kind,u*side,v,turn*side,...rest);
  workshop(craft === 'potter' ? 'pots' : craft, -.527, .48, Math.PI / 2, 1, -1);
  workshop(craft === 'camp' ? 'stonebench' : 'pots', .51, .86, -Math.PI / 2, .94, -1, 1);
  workshop('kiln', .47, -.45, 0, 1, -1);
  workshop('canopy', -.53, -1.41, 0, .9, -1);
  if (mode !== 'camp') {
    workshop('grain', 2.08, -2.55, -.21);
    workshop('stonebench', -.54, -2.16, .22, 1, -1);
  } else workshop('camp', 1.53, -1.43, -.5, 1, -1, 1);
  // People also face +Z in local coordinates. Keep all work and conversation
  // outside the track used by trading parties on their way to town.
  const person = (u, v, turn, role, action) => {
    const { x, z } = place(u*side, v);
    activity.push({ x, z, y:ground(x,z), turn:home+turn*side, role, action, seed:yardSeed+activity.length*89 });
  };
  person(craft==='loom'?-.464:-.439,.47, -1.48, mode === 'camp' ? 'worker' : 'woman', craft === 'loom' ? 'weave' : 'trade');
  person(.384,.777, -.78, 'worker', 'sermo');
  person(.265,.95, 2.47, mode === 'camp' ? 'man' : 'woman', 'listen');
  person(-.428,-.46, 1.03, 'elder', 'sermo');
  person(-.273,-.315, -2.31, 'worker', 'listen');
  person(.46,-.812, .25, 'woman', 'stand');
  person(.356,-1.83,-1.11,'man','stand');
  const entry = { ...place(-.04*side,1.58), heading:home+Math.PI-.03*side };
  const blocked = (u,v,r=.035) => !!seat.active && (lots.some(o => o.need < seat.count && nearSolid(o,u,v,r))
    || activity.some(o => (o.x-u)**2 + (o.z-v)**2 < (.034+r)**2));
  Object.assign(seat, { lots, activity, tradition:local, ground, home, entry, blocked, radius:VILLAGE, gate:place(0,GATE_RADIUS) });
}
