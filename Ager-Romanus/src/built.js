// Parcels that carry a building, in parcel order. While a world advances, the list is kept per map and
// dropped whenever a building is placed or cleared; at any other time every call scans the map afresh.
const live = new WeakMap();
export const trackBuilt = (w, on) => { if (on) live.set(w.map, null); else live.delete(w.map); };
export const touchBuilt = w => { if (live.has(w.map)) live.set(w.map, null); };
export function builtTiles(w,roles=null) {
  let list = live.get(w.map)?.list;
  if (!list) {
    list = [];
    const tiles = w.map.tiles;
    const housing=roles?[]:null, projects=roles?[]:null;
    let roads = 0;
    for (let i=0; i<tiles.length; i++) {
      const tile = tiles[i];
      const b=tile.building;
      if (b) {
        list.push(tile);
        if(roles){
          if(roles.get(b.type)==='housing')housing.push(tile);
          if(b.progress<100)projects.push(tile);
        }
      }
      if (tile.road) roads += tile.id + 1;
    }
    if (live.has(w.map)) live.set(w.map, { list, roads, housing, projects, capacity:undefined });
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
// Only valid while advancing. Structural edits drop the whole index.
// Damage, repairs, completion and level changes invalidate just this total.
export const buildingIndex = w => live.get(w.map);
export function touchHousing(w){
  const index=live.get(w.map);
  if(index)index.capacity=undefined;
}
// A normal tick starts by asking for houses. Collect work sites in the
// same walk. Outside a tick compute just the requested list from live data.
export function housingSites(w,roles){
  if(!live.has(w.map))return builtTiles(w).filter(t=>roles.get(t.building.type)==='housing');
  const all=builtTiles(w,roles),index=live.get(w.map);
  return index.housing??=all.filter(t=>roles.get(t.building.type)==='housing');
}
export function unfinished(w){
  const all=builtTiles(w),index=live.get(w.map);
  // Existing projects can finish. New starts invalidate the entire index.
  if(index?.projects)return !index.projects.length?index.projects:index.projects.filter(t=>t.building.progress<100);
  const projects=all.filter(t=>t.building.progress<100);
  if(index)index.projects=projects;
  return projects;
}
/** A finished building in fair repair. */
export const functioning = t => t?.building?.progress === 100 && (t.building.condition ?? 100) >= 25;
