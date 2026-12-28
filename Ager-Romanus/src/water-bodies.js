// What a water parcel is, for names and pictures (no rule depends on it). The rules call the open water that reaches the
// map edge "sea" (settlement-geography.js); harbour arms, lagoons and inlets joined to it are narrower and miss that test,
// as at Brundisium, whose two harbour arms run deep into the town. Water joined to the sea counts as sea when it is broad:
// at least a third of its parcels have seven or more of their nine neighbours in water; and so does a cove of a few
// parcels. Narrow channels stay rivers.
const cache = new WeakMap(), COVE = 6;
export function seaParcels(map) {
  if (cache.has(map)) return cache.get(map);
  const { width: W, height: H, tiles } = map, water = (x, y) => x < 0 || y < 0 || x >= W || y >= H || tiles[y * W + x].terrain === 'water';
  const sea = new Set(tiles.filter(t => t.ground === 'sea').map(t => t.id)), seen = new Set();
  for (const start of tiles) {
    if (start.terrain !== 'water' || sea.has(start.id) || seen.has(start.id)) continue;
    const body = [start]; seen.add(start.id); let touches = false, broad = 0;
    for (let i = 0; i < body.length; i++) {
      const t = body[i]; let n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) n += water(t.x + dx, t.y + dy) ? 1 : 0;
      broad += n >= 7 ? 1 : 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = t.x + dx, y = t.y + dy; if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const o = tiles[y * W + x]; if (o.terrain !== 'water') continue;
        if (sea.has(o.id)) touches = true; else if (!seen.has(o.id)) { seen.add(o.id); body.push(o); }
      }
    }
    if (touches && (body.length <= COVE || broad * 3 >= body.length)) for (const t of body) sea.add(t.id);
  }
  cache.set(map, sea); return sea;
}
