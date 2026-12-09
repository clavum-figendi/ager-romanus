// Presentation-only framing. Parcel coordinates and occupied footprints stay authoritative.
export function civicFrame(map,width,height,definitions=null){
 const occupied=map.tiles.filter(t=>t.building);
 const forum=occupied.find(t=>(definitions?.[t.building.type]?.role||t.building.type)==='forum');
 const center=forum?{x:forum.x+.5,z:forum.y+.5}:occupied.length?{x:occupied.reduce((s,t)=>s+t.x+.5,0)/occupied.length,z:occupied.reduce((s,t)=>s+t.y+.5,0)/occupied.length}:{x:map.width/2,z:map.height/2};
 // A narrow portrait viewport needs a taller span to retain all four civic
 // parcels in view; it is still far closer than the 64-parcel overview.
 return {center,span:width<600?16:12};
}
