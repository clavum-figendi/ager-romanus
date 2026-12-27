// Parcels that carry a building, in parcel order. While a world advances, the list is kept per map and
// dropped whenever a building is placed or cleared; at any other time every call scans the map afresh.
const live = new WeakMap();
export const trackBuilt = (w, on) => { if (on) live.set(w.map, null); else live.delete(w.map); };
export const touchBuilt = w => { if (live.has(w.map)) live.set(w.map, null); };
export function builtTiles(w) {
  let list = live.get(w.map)?.list;
  if (!list) {
    list = [];
    const tiles = w.map.tiles;
    let roads = 0;
    for (let i=0; i<tiles.length; i++) {
      const tile = tiles[i];
      if (tile.building) list.push(tile);
      if (tile.road) roads += tile.id + 1;
    }
    if (live.has(w.map)) live.set(w.map, { list, roads });
  }
  return list;
}
// During a tick, road construction and demolition call touchBuilt too.
// Outside a tick editors and tests can change the map directly.
export function roadStamp(w) {
  if (live.has(w.map)) {
    builtTiles(w);
    return live.get(w.map).roads;
  }
  let roads = 0;
  for (const t of w.map.tiles) if (t.road) roads += t.id + 1;
  return roads;
}
// Cache membership only within advancement. Levels, condition and progress
// can all change between refreshes, so callers still read the live record.
export function housingSites(w,roles){
  const all=builtTiles(w),index=live.get(w.map);
  if(index?.housing)return index.housing;
  const houses=all.filter(t=>roles[t.building.type]?.role==='housing');
  if(index)index.housing=houses;
  return houses;
}
export function unfinished(w){
  const all=builtTiles(w),index=live.get(w.map);
  // Existing projects can finish. New starts invalidate the entire index.
  if(index?.projects)return index.projects.filter(t=>t.building.progress<100);
  const projects=all.filter(t=>t.building.progress<100);
  if(index)index.projects=projects;
  return projects;
}
/** A finished building in fair repair. */
export const functioning = t => t?.building?.progress === 100 && (t.building.condition ?? 100) >= 25;
