import {logisticsGraph} from './logistics.js';
import {atlasPlace,ATLAS_NEIGHBOR_LINKS,ATLAS_GEOGRAPHY} from './atlas-data.js';
// Presentation coordinates for actual cargo legs; no inferred foreign inventories.
export function atlasCargoMarkers(world){
 if(world?.geography?.atlasId!=='ostia-castrum')return [];
 if(!world.shipments.some(s=>s.status==='transit'))return [];
 const city=atlasPlace('ostia'),roma=atlasPlace('roma'),graph=logisticsGraph(world),edges=new Map(graph.edges.map(e=>[e.id,e]));
 const tiber=ATLAS_GEOGRAPHY.latium.rivers.features.find(f=>f.id==='tiber')?.geometry.coordinates||[];
 const riverPoint=place=>tiber.reduce((best,p)=>!best||(p[0]-place.lon)**2+(p[1]-place.lat)**2<(best[0]-place.lon)**2+(best[1]-place.lat)**2?p:best,null)||[place.lon,place.lat];
 const riverPosition=(from,to,progress)=>{if(!tiber.length)return from;const nearest=p=>tiber.indexOf(riverPoint({lon:p[0],lat:p[1]})),a=nearest(from),b=nearest(to),path=tiber.slice(Math.min(a,b),Math.max(a,b)+1);if(a>b)path.reverse();if(path.length<2)return path[0]||from;const lengths=path.slice(1).map((p,i)=>Math.hypot((p[0]-path[i][0])*.75,p[1]-path[i][1]));let remaining=lengths.reduce((s,n)=>s+n,0)*progress;for(let i=0;i<lengths.length;i++){if(remaining<=lengths[i]||i===lengths.length-1){const t=lengths[i]?remaining/lengths[i]:0;return [path[i][0]+(path[i+1][0]-path[i][0])*t,path[i][1]+(path[i+1][1]-path[i][1])*t];}remaining-=lengths[i];}return to;};
 const coordinate=id=>{if(id==='city')return [city.lon,city.lat];const match=/^(n|port)([0-3])$/.exec(id||'');if(!match)return null;const link=ATLAS_NEIGHBOR_LINKS.find(l=>l.neighborId===Number(match[2])),place=atlasPlace(link.placeId);if(match[1]==='n')return [place.lon,place.lat];if(match[2]==='3')return riverPoint(roma);return [(place.lon+roma.lon)/2,(place.lat+roma.lat)/2];};
 const out=[];
 for(const shipment of world.shipments){if(shipment.status!=='transit')continue;const route=world.logistics.legacy[String(shipment.id)];if(!route)continue;const edge=edges.get(route.edge),from=coordinate(edge?.from||route.node),to=coordinate(edge?.to||route.node);if(!from||!to)continue;const moving=route.status==='transit'&&edge,progress=moving?Math.max(0,Math.min(1,1-(route.due-world.day)/edge.days)):0;
  const mode=edge?.type==='river'||edge?.type==='sea'?'ship':'cart',point=mode==='ship'?riverPosition(from,to,progress):[from[0]+(to[0]-from[0])*progress,from[1]+(to[1]-from[1])*progress];
  out.push({id:shipment.id,commodity:shipment.commodity,quantity:shipment.quantity,mode,held:!moving,from:edge?.from||route.node,to:edge?.to||route.node,lon:point[0],lat:point[1]});
 }
 return out;
}
