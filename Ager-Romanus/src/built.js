// Parcels that carry a building, in parcel order. While a world advances, the list is kept per map and
// dropped whenever a building is placed or cleared; at any other time every call scans the map afresh.
const live = new WeakMap();
export const trackBuilt = (w, on) => { if (on) live.set(w.map, null); else live.delete(w.map); };
export const touchBuilt = w => { if (live.has(w.map)) live.set(w.map, null); };
// Keep the full-map loop free of road and building-type lookups. Most
// rural parcels are empty. Only inspect the occupied list for roles.
export function builtTiles(w) {
  const map=w.map,index=live.get(map);
  if(index)return index.list;
  const list=[],tiles=map.tiles;
  for(let i=0;i<tiles.length;i++){
    const t=tiles[i];
    if(t.building)list.push(t);
  }
  if(index===null)live.set(map,{list,roads:undefined,capacity:undefined,housing:null,projects:null});
  return list;
}
// Only reuse an existing tick index. Editors can change any parcel directly.
export const occupiedOrAll=map=>live.get(map)?.list??map.tiles;
export function roadStamp(w){
  const index=live.get(w.map);
  if(index?.roads!==undefined)return index.roads;
  let roads=0;
  const tiles=w.map.tiles;
  for(let i=0;i<tiles.length;i++)if(tiles[i].road)roads+=tiles[i].id+1;
  if(index)index.roads=roads;
  return roads;
}
// Only valid while advancing. Structural edits drop the whole index.
// Damage, repairs, completion and level changes invalidate just this total.
export const buildingIndex = w => live.get(w.map);
export function touchHousing(w){
  const index=live.get(w.map);
  if(index)index.capacity=undefined;
}
export function housingSites(w,roles){
  const all=builtTiles(w),index=live.get(w.map);
  if(index?.housing)return index.housing;
  const housing=[],projects=[];
  for(const t of all){
    const b=t.building;
    if(roles.get(b.type)==='housing')housing.push(t);
    if(b.progress<100)projects.push(t);
  }
  if(index){index.housing=housing;index.projects=projects;}
  return housing;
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
