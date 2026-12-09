import {atlasCargoMarkers} from './atlas-cargo.js';

// Keep actual shipment IDs/quantities/held state. Road legs have no honest
// projection onto the newly curved corridors yet and are reported, not drawn.
export function regionalCargoObservation(world){
 const markers=atlasCargoMarkers(world),ships=markers.filter(m=>m.mode==='ship');
 const shown=new Set(ships.map(m=>m.id));
 const unmapped=world?.geography?.atlasId==='ostia-castrum'?(world.shipments||[]).filter(s=>s.status==='transit'&&!shown.has(s.id)).map(s=>({id:s.id,reason:'No curated road-corridor projection for this cargo leg'})):[];
 return {ships,unmapped};
}

// Insert only vertices between exactly matching source endpoints. Never add a
// clipped regional bounding rectangle to the surrounding continental outline.
export function refineCoastRing(ring,detail){
 const indexes=new Map(detail.map((p,i)=>[p.join(','),i]));
 // A ring's closing duplicate must resolve to its first occurrence.
 indexes.set(detail[0].join(','),0);
 return ring.flatMap((p,i)=>{
  const a=indexes.get(p.join(',')),b=indexes.get(ring[i+1]?.join(','));
  return a!==undefined&&b!==undefined&&b>a&&b-a<30?detail.slice(a,b):[p];
 });
}

// Presentation only: local equirectangular projection, with geographic aspect.
export function regionalProject(lon,lat,bounds,width,height,camera={zoom:1,x:0,y:0}){
 const [w,s,e,n]=bounds,cos=Math.cos((s+n)*Math.PI/360);
 const scale=Math.min(width*.96/((e-w)*cos),height*.92/(n-s))*camera.zoom;
 return {x:width/2+camera.x+(lon-(w+e)/2)*cos*scale,y:height/2+camera.y+((s+n)/2-lat)*scale};
}

// Modern relief is colored as land here. Coast masking is independently sourced.
export function terrainColor(elevation,dx,dy,lon,lat){
 const h=Math.max(0,elevation);
 const grain=(Math.sin(lon*2467+lat*1739)+Math.sin(lon*813-lat*1521))*.9;
 const fields=(Math.sin(lon*119+Math.sin(lat*67))*Math.cos(lat*131)) * (h<180?4:1);
 const shade=Math.max(.50,Math.min(1.35,1.03-dx*.70-dy*.74));
 const low=[153,163,111],wood=[119,143,105],high=[174,163,140];
 const blend=Math.min(1,h/520),rock=Math.max(0,Math.min(1,(h-850)/900));
 return low.map((v,i)=>Math.round(Math.max(0,Math.min(255,((v*(1-blend)+wood[i]*blend)*(1-rock)+high[i]*rock+grain+fields)*shade))));
}

// Cartographic miniatures, NOT surveyed urban plans or authoritative buildings.
export function settlementLayout(id){
 const major=id==='roma',fort=id==='ostia',count=major?37:fort?9:13;
 const out=[];
 for(let i=0;i<count;i++){
  const row=Math.floor(i/(major?7:fort?3:4)),col=i%(major?7:fort?3:4);
  out.push({x:(col-(major?3:fort?1:1.5))*12+(row%2)*5,y:(row-(major?2.5:1))*8,size:major?29:fort?25:24,key:i===Math.floor(count/2)?'temple':i%9===3?'granary':'housing'});
 }
 return out.sort((a,b)=>a.y-b.y);
}
