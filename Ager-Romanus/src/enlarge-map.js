import plans from './map-plans.js';
import { roll } from './kernel.js';
const land = { g: 'grass', f: 'field', h: 'hill', t: 'forest', w: 'water', r: 'grass' };
const work = type => ({ type, progress: 100, level: 1, condition: 100 });
/**
 * Sets a 64×64 site map in the middle of a larger square one. The country round it continues the terrain at the
 * site's edge with a wobble, so coasts, woods and hills run on without straight seams; where an atlas plan exists
 * it draws the nearer eight tiles and their outlying works. Beyond that, hamlets, farms, pastures and wayside
 * shrines are scattered by seed.
 */
export function enlargeMap(w, atlas, size) {
  const old = w.map.tiles, pad = (size - 64) / 2, off = pad - 8, cells = size / 4, tiles = [], clamp = v => Math.max(0, Math.min(63, v));
  const plan = plans[atlas === 'ostia-castrum' ? ({ harbor: 'ostia-harbour', 'wartime-218': 'ostia-levy' }[w.options.scenario] ?? atlas) : atlas];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const id = y * size + x, ix = x - pad, iy = y - pad, source = old[clamp(iy) * 64 + clamp(ix)];
    let t;
    if (ix >= 0 && ix < 64 && iy >= 0 && iy < 64) t = { ...source, id, x, y };
    else {
      const cell = Math.floor(y / 4) * cells + Math.floor(x / 4), near = old[clamp(iy + roll(w, 'belt-y', cell, 7) - 3) * 64 + clamp(ix + roll(w, 'belt-x', cell, 7) - 3)];
      const patch = roll(w, 'belt-patch', cell, 10), speck = roll(w, 'belt-speck', id, 100), road = source.road && near.terrain !== 'water' && ((ix >= 0 && ix < 64) || (iy >= 0 && iy < 64));
      const terrain = road ? 'grass' : near.terrain === 'water' ? 'water' : speck < 5 ? 'grass' : near.terrain === 'grass' && patch < 3 ? 'field' : near.terrain === 'grass' && patch === 3 ? 'forest' : near.terrain === 'field' && patch > 6 ? 'grass' : near.terrain;
      t = { id, x, y, terrain, owner: 'public', road, building: null, fertility: 75 + roll(w, 'soil', id, 25) };
    }
    const ch = plan?.rows[y - off]?.[x - off];
    if (ch && ch !== '.') { t.terrain = land[ch]; t.road = ch === 'r'; t.owner = 'public'; }
    tiles.push(t);
  }
  const place = (t, type) => {
    if (!t || t.building || t.road || !['grass', 'field'].includes(t.terrain) || !Object.hasOwn(w.content.buildings, type)) return;
    t.building = work(type); t.owner = type === 'housing' || type === 'farm' ? 'private' : type === 'temple' ? 'sacred' : 'public'; t.terrain = 'grass';
  };
  for (const [id, type] of plan?.works ?? []) {
    if (!Object.hasOwn(w.content.buildings, type)) continue;
    const t = tiles[(Math.floor(id / 80) + off) * size + id % 80 + off];
    t.building = work(type); t.owner = type === 'housing' ? 'private' : type === 'temple' ? 'sacred' : 'public'; t.terrain = 'grass'; t.road = false;
  }
  // Scattered settlement in the country the plan does not draw.
  const planned = v => plan && v >= off && v < off + 80;
  for (let by = 0; by < size / 8; by++) for (let bx = 0; bx < size / 8; bx++) {
    const block = by * (size / 8) + bx, x = bx * 8 + 2 + roll(w, 'belt-wx', block, 4), y = by * 8 + 2 + roll(w, 'belt-wy', block, 4), kind = roll(w, 'belt-work', block, 8);
    if ((planned(x) && planned(y)) || (x >= pad && x < pad + 64 && y >= pad && y < pad + 64) || kind > 4) continue;
    const at = (dx, dy) => tiles[(y + dy) * size + x + dx];
    if (kind < 2) { place(at(0, 0), 'housing'); place(at(1, 0), 'housing'); place(at(0, 1), 'farm'); }
    else place(at(0, 0), kind === 2 ? 'farm' : kind === 3 ? 'pasture' : 'compitum');
  }
  w.map = { width: size, height: size, tiles };
}
