// Parcels that carry a building, in parcel order. While a world advances, the list is kept per map and
// dropped whenever a building is placed or cleared; at any other time every call scans the map afresh.
const live = new WeakMap();
export const trackBuilt = (w, on) => { if (on) live.set(w.map, null); else live.delete(w.map); };
export const touchBuilt = w => { if (live.has(w.map)) live.set(w.map, null); };
export function builtTiles(w) {
  let list = live.get(w.map);
  if (!list) {
    list = [];
    const tiles = w.map.tiles;
    for (let i=0; i<tiles.length; i++) if (tiles[i].building) list.push(tiles[i]);
    if (live.has(w.map)) live.set(w.map, list);
  }
  return list;
}
/** A finished building in fair repair. */
export const functioning = t => t?.building?.progress === 100 && (t.building.condition ?? 100) >= 25;
