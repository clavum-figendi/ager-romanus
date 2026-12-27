// A tick has one ordered parcel index. Outside a tick the editor, tests and
// commands may replace individual tile records, so always consult the map.
const live=new WeakMap(),retained=new WeakMap(),owned=new WeakSet();
// Only a private campaign driver can guarantee that all intervening edits
// go through commands. Public advance() and the editor still see raw edits.
export function withOwnedParcels(w,run){
  const map=w.map;
  if(!map||owned.has(map))return run();
  owned.add(map);
  try{return run();}
  catch(error){retained.delete(map);throw error;}
  finally{owned.delete(map);}
}
export function trackBuilt(w,on){
  const map=w.map;
  if(on){
    const previous=retained.get(map);
    retained.delete(map);
    live.set(map,owned.has(map)&&previous?.tiles===map.tiles?previous:null);
  }else{
    const index=live.get(map);
    live.delete(map);
    if(index&&owned.has(map)){
      // Only parcel membership and roads survive across frames.
      index.capacity=undefined;
      index.housing=index.projects=null;
      retained.set(map,index);
    }
  }
}
export function touchBuilt(w){
  retained.delete(w.map);
  if(live.has(w.map))live.set(w.map,null);
}
export function buildingIndex(w){return live.get(w.map);}
export const occupiedOrAll=map=>live.get(map)?.list??map.tiles;

// Keep this scan small. Only read the properties of occupied parcels in the
// second pass. In particular, do not visit every road to count houses.
function collect(tiles){
  const list=[];
  for(let i=0;i<tiles.length;i++)if(tiles[i].building)list.push(tiles[i]);
  return list;
}
export function builtTiles(w){
  const map=w.map,index=live.get(map);
  if(index)return index.list;
  const list=collect(map.tiles);
  if(index===null)live.set(map,{list,tiles:map.tiles,roads:undefined,capacity:undefined,housing:null,projects:null});
  return list;
}
export function roadStamp(w){
  const index=live.get(w.map);
  if(index?.roads!==undefined)return index.roads;
  const tiles=w.map.tiles;
  let roads=0;
  for(let i=0;i<tiles.length;i++)if(tiles[i].road)roads+=tiles[i].id+1;
  if(index)index.roads=roads;
  return roads;
}
export function touchHousing(w){
  const index=live.get(w.map);
  if(index)index.capacity=undefined;
}
export function housingSites(w,roles){
  const all=builtTiles(w),index=live.get(w.map);
  if(index?.housing)return index.housing;
  const housing=[],projects=[];
  for(let i=0;i<all.length;i++){
    const t=all[i],b=t.building;
    if(roles.get(b.type)==='housing')housing.push(t);
    if(b.progress<100)projects.push(t);
  }
  if(index){index.housing=housing;index.projects=projects;}
  return housing;
}
export function unfinished(w){
  const all=builtTiles(w),index=live.get(w.map);
  if(index?.projects)return !index.projects.length?index.projects:index.projects.filter(t=>t.building.progress<100);
  const projects=all.filter(t=>t.building.progress<100);
  if(index)index.projects=projects;
  return projects;
}
export const functioning=t=>t?.building?.progress===100&&(t.building.condition??100)>=25;
