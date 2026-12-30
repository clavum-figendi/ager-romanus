import {sicilian} from './founding.js';
import {landscapes} from './survey.js';
import {logisticsGraph} from './logistics.js';
import {connectedRoads,hasRoadAccess} from './transport-graph.js';
import {ROAD_LIMIT} from './construction-planner.js';
import {getBuildings} from './content.js';
import {calendarHarvestDay} from './crop-calendars.js';
import {frontierLandscape} from './frontier-art.js';
import {settlementLevel} from './settlement.js';
import {ruralGeography,RURAL_WIDTH,RURAL_HEIGHT} from './hinterland-geo.js';
import {hamletPlan} from './hamlet-plan.js';
function ruralRegion(w){
 const sicily=w.options?.scenario==='sicily-agyrium',day=(w.day-1+360)%360+1,seasonName=['Spring','Summer','Autumn','Winter'][Math.floor((((w.day%360)+360)%360)/90)],frontier=frontierLandscape(w.options?.scenario);
 const id=w.geography?.atlasId,site=id?.startsWith('survey-')?id.slice(7):null;
 if(Object.hasOwn(landscapes,site))return {id,name:landscapes[site]+' · fictional countryside',season:seasonName,day,sanctuary:sicilian(w)?'Shrine of Demeter and Kore':'Rural shrine',palette:{land:({ridge:'#999268',vale:'#8caa76',headland:'#a4a675',plain:'#b5ac72'})[site],roof:'#ab664a',water:'#548c95'}};
 if(frontier)return {...frontier,season:seasonName,day};
 return {id:sicily?'sicily':'latium',name:sicily?'Agyrium · Sicilian interior':'Latium · lowland countryside',season:seasonName,day,sanctuary:sicily?'Shrine of Demeter and Kore':'Rural shrine',palette:sicily?{land:'#b8ad77',roof:'#ad674b',water:'#749c9c'}:{land:'#93a077',roof:'#a75f47',water:'#648f92'}};
}
function production(w,crop){
 const definition=w.content?.crops?.[crop]??{},harvestDay=calendarHarvestDay(w,definition,crop)??definition.harvestDay??120,day=(w.day-1+360)%360+1;
 return {harvestDay,daysUntil:(harvestDay-day+360)%360,commodity:definition.commodity??'grain',destination:(definition.commodity??'grain')==='grain'?'Private estate reserve; civic tax share':'Owner cohort inventory',baseYield:definition.yield??0,stage:(harvestDay-day+360)%360<35?'Ripening':(harvestDay-day+360)%360>290?'Stubble / recovery':'Growing'};
}

/** Where a hamlet stands on the map of the town, and how many of its farms are there; null when none is. */
export function hamletSpot(w,model,hamlet){
 const {width}=w.map,own=model.estates.filter(e=>e.hamlet===hamlet.id&&Number.isInteger(e.tile)),mean=f=>own.reduce((n,e)=>n+f(e.tile),0)/own.length+.5;
 return !own.length?null:{...hamlet.spot??{x:mean(t=>t%width),z:mean(t=>Math.floor(t/width))},farms:own.length};
}
// A deliberately authored local rural composition, NOT georeferenced parcels.
// IDs/membership are presentation only; every store, title and person stays in core.
export function hinterlandModel(w){
 const source=w.estates??[],tiles=w.map?.tiles??[],db=getBuildings(w),groups=w.society?.groups??[],region=ruralRegion(w);
 const names=region.clusters??(w.options?.scenario==='sicily-agyrium'?['Upland terraces','East grainlands','Valley farms','Lower orchards']:['Upper farms','East farms','Meadow end','Lower farms']);
 // Where the town keeps books of its country (polity/country.js), a hamlet is one of their districts: the one whose name fits its ground.
 const districts=Array.from({length:Math.ceil(source.length/5)},(_,i)=>w.country?.find(d=>d.name===names[i])??w.country?.[i]),plan=w.country&&districts.every(Boolean)?hamletPlan(w,districts.map(d=>d.name)):null;
 const hamlets=districts.map((_,i)=>{const own=districts[plan?plan.order[i]:i];return {kind:'hamlet',id:'rural-'+i,name:own?.name??names[i]??`Farm cluster ${i+1}`,district:own?.id??null,x:240+(i%2)*650,y:240+Math.floor(i/2)*420,...(plan?{spot:plan.spots[i]}:{}),members:source.filter((_,j)=>(plan?plan.of[j]:Math.floor(j/5))===i).map(e=>e.id)};});
 const graph=w.logistics?logisticsGraph(w):{edges:[]};
 const estates=source.map((e,i)=>{
  const h=hamlets[plan?plan.of[i]:Math.floor(i/5)],angle=[-2.55,-1.3,-.08,1.13,2.4][h.members.indexOf(e.id)],x=h.x+Math.cos(angle)*168,y=h.y+Math.sin(angle)*145;
  const polygon=[];
  const tile=tiles.find(t=>t.estateId===e.id),tenure=w.society?.tenures.find(t=>t.estate===e.id),crop=w.logistics?.crops.find(c=>c.estate===e.id),edge=graph.edges.find(a=>a.id===`estate${e.id}:haul`);
  const grazing=(w.logistics?.grazing??[]).filter(g=>g.estate===e.id).map(g=>({...g,...w.herds.find(h=>h.id===g.herd)}));
  return {kind:'estate',id:e.id,name:e.name.replace(/ \(schematic\)$/,''),hamlet:h.id,x,y,polygon,tile:tile?.id,area:e.area,grain:e.grain,soil:e.soil,labor:e.labor,owner:tenure?.owner??`cohort-${e.owner}`,ownerName:groups.find(g=>g.id===tenure?.owner)?.name??w.cohorts?.find(c=>c.id===e.owner)?.name??'Private holding',tenure:tenure?{...tenure}:null,crop:crop?.crop??'grain',grove:w.settlement?.groves?.find(g=>g.estate===e.id)?.crop??null,production:production(w,crop?.crop??'grain'),products:{...w.logistics?.productStores.find(s=>s.estate===e.id)?.goods},grazing,connected:edge?.open??false,haul:edge?{...edge}:null,sites:[],shipments:(w.logistics?.shipments??[]).filter(s=>s.node===`estate${e.id}`||s.path?.includes(`estate${e.id}:haul`)).map(s=>({...s,path:[...s.path]}))};
 });
 // Towns & trades v2: colonial land is surveyed into centuriae (squares bounded by limites), five
 // allotments to a row and one hamlet per row. Greek Agyrium keeps its irregular fields.
 const geo=ruralGeography(w);
 const grid=geo?(geo.irregular?null:{cols:14,rows:10,x0:geo.town.x+geo.gridShift[0]-geo.cell*7,y0:geo.town.y+geo.gridShift[1]-geo.cell*5,cw:geo.cell,ch:geo.cell}):settlementLevel(w)>=2&&w.options?.scenario!=='sicily-agyrium'?{cols:5,rows:Math.ceil(estates.length/5),x0:60,y0:150,cw:216,ch:180}:null;
 // Georeferenced towns: allotments on the real land around the town, hamlets among their fields.
 // Keep each hamlet's five titles together. Fit the groups to their town
 // access parcels first, then fit each holding within its own group.
 // The town map itself is drawn as a square window round the town, its estate parcels marked at their places.
 if(geo){
  const mw=w.map?.width??64,mh=w.map?.height??64,side=geo.cell*2.1,k=side/Math.max(mw,mh),bearing=(x,y)=>Math.atan2(y,x);
  for(const e of estates){const t=tiles[e.tile];e.farmstead=t?{x:geo.town.x+(t.x+.5-mw/2)*k,y:geo.town.y+(t.y+.5-mh/2)*k}:{x:geo.town.x,y:geo.town.y};}
  const angle=p=>bearing(p.x-geo.town.x,p.y-geo.town.y);
  const blocks=geo.anchors.map((anchor,i)=>({anchor,plots:geo.cells.slice(i*5,i*5+5).sort((a,b)=>angle(a)-angle(b))}));
  const fits=hamlets.map(h=>{
   const members=estates.filter(e=>e.hamlet===h.id).sort((a,b)=>angle(a.farmstead)-angle(b.farmstead)||a.id-b.id);
   return blocks.map(({anchor,plots})=>{
    if(members.length!==plots.length)return null;
    let best=null;
    for(let s=0;s<plots.length;s++){
     const cells=members.map((e,j)=>plots[(j+s)%plots.length]);
     const error=members.reduce((sum,e,j)=>{const d=Math.abs(angle(e.farmstead)-angle(cells[j]));return sum+Math.min(d,2*Math.PI-d);},0);
     if(!best||error<best.error)best={error,anchor,members,cells};
    }
    return best;
   });
  });
  // Four blocks: at most 24 matchings, deterministic ties in survey order.
  let best=Infinity,plan;
  function match(ids,error){
   if(error>=best)return;
   if(ids.length===fits.length){plan=ids;best=error;return;}
   fits[ids.length].forEach((fit,j)=>{if(fit&&!ids.includes(j))match([...ids,j],error+fit.error);});
  }
  match([],0);
  plan.forEach((j,i)=>{
   const {anchor,members,cells}=fits[i][j];
   Object.assign(hamlets[i],anchor);
   members.forEach((e,k)=>Object.assign(e,cells[k]));
  });
  geo.window={x:geo.town.x-mw*k/2,y:geo.town.y-mh*k/2,w:mw*k,h:mh*k};

 }
 else if(grid){
  for(const [r,h] of hamlets.entries())for(const [c,id] of h.members.entries()){const e=estates.find(e=>e.id===id),x=grid.x0+c*grid.cw,y=grid.y0+r*grid.ch,g=12;e.x=x+grid.cw/2;e.y=y+grid.ch/2;e.polygon=[[x+g,y+g],[x+grid.cw-g,y+g],[x+grid.cw-g,y+grid.ch-g],[x+g,y+grid.ch-g]];}
  for(const [i,h] of hamlets.entries()){h.x=grid.x0-28;h.y=grid.y0+i*grid.ch+grid.ch/2;}
 }
 // Adjacent irregular domains fill one local rural envelope. Boundaries are
 // authored visualization, not inferred cadastral records or authoritative land.
 if(!geo&&!grid)for(const e of estates){
  let polygon=[[22,100],[380,70],[770,86],[1168,115],[1150,520],[1168,850],[900,890],[470,875],[22,840],[40,450]];
  for(const other of estates){if(other===e)continue;
   const nx=other.x-e.x,ny=other.y-e.y,k=(other.x**2+other.y**2-e.x**2-e.y**2)/2,next=[];
   for(let i=0;i<polygon.length;i++){const a=polygon[i],b=polygon[(i+1)%polygon.length],da=a[0]*nx+a[1]*ny-k,db=b[0]*nx+b[1]*ny-k;if(da<=0)next.push(a);if((da<=0)!==(db<=0)){const t=da/(da-db);next.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}}
   polygon=next;
  }e.polygon=polygon;
 }
 // Attach existing extraction parcels to the nearest estate anchor, never duplicate.
 for(const t of tiles.filter(t=>['quarry','mine','forester'].includes(db[t.building?.type]?.role))){
  const nearest=estates.filter(e=>e.tile!==undefined).sort((a,b)=>{const p=tiles[a.tile],q=tiles[b.tile];return Math.hypot(p.x-t.x,p.y-t.y)-Math.hypot(q.x-t.x,q.y-t.y)||a.id-b.id;})[0];
  nearest?.sites.push({tile:t.id,role:db[t.building.type].role,name:db[t.building.type].name,owner:t.owner,workers:w.logistics?.workers[t.id]??8,goods:{...w.logistics?.stores.find(s=>s.tile===t.id)?.goods},buffers:(w.logistics?.stores??[]).filter(s=>s.tile===t.id||(db[t.building.type].role==='forester'&&Math.abs(tiles[s.tile].x-t.x)+Math.abs(tiles[s.tile].y-t.y)===1)).map(s=>({tile:s.tile,goods:{...s.goods},haul:{...graph.edges.find(e=>e.id===s.node+':haul')}})),remaining:(w.logistics?.deposits??[]).filter(d=>d.tile===t.id).map(d=>({...d}))});
 }
 if(geo)return {estates,hamlets,centuriation:grid,region:ruralRegion(w),geo,city:{x:geo.town.x,y:geo.town.y,name:geo.town.name},sanctuary:geo.sanctuary,extent:{width:RURAL_WIDTH,height:RURAL_HEIGHT},provenance:{historicalParcels:false,georeferenced:true,text:`A 9 × 7 km window around ${geo.town.name}: coast, ancient waters, relief, rivers and roads come from the atlas data. Allotments sit on open, low land on a 710 m centuriation grid${geo.irregular?' (irregular Greek fields here)':''}; their shapes and the hamlets are illustrative.`}};
 // The fictional district is an inland-facing diagram. Its shipping channel
 // leaves the quay along the north edge, beyond the surveyed holdings.
 const mode=region.id==='survey-vale'?'river':region.id==='survey-headland'?'sea':null;
 const waterway=mode?{mode,route:Array.from({length:25},(_,i)=>[657+25*i,42+Math.sin(i*.27)*16-i*1.1])}:null;
 return {estates,hamlets,centuriation:grid,region,waterway,city:{x:570,y:45,name:'Town connection'},extent:{width:1200,height:930},provenance:{historicalParcels:false,georeferenced:false,text:'Authored local countryside: field shapes, farmsteads, fruit-tree gardens and dependent settlement clusters are illustrative. Gardens create no crop stocks. Cluster membership groups existing estates only. Access status comes from actual town roads; drawn lanes are illustrative and carry no traffic of their own.'}};
}

// Positions are illustrative fractions of a real leg's remaining duration, never
// fabricated regional travel. No wall-clock animation, so pause/replay stays true.
export function estateLane(model,e){
 const h=model.hamlets.find(h=>h.id===e.hamlet),town=model.city;
 if(!h)return [[e.x,e.y],[town.x,town.y]];
 const farm=[[e.x,e.y],[e.x-16,e.y+20],[e.x-35,e.y+36],[h.x,h.y]];
 return model.geo?[...farm,[(h.x+town.x)/2+(h.y-town.y)*.08,(h.y+town.y)/2-(h.x-town.x)*.08],[town.x,town.y]]:[...farm,[h.x+(h.x<500?70:-70),h.y-8],[h.y<400?560:550,h.y],[550,130],[town.x,town.y]];
}
export function localFreight(model,day){
 const out=[];
 for(const e of model.estates){
  for(const cargo of e.shipments){if(cargo.status==='arrived'||cargo.edge!==`estate${e.id}:haul`)continue;
   // The final day of a longer estate haul belongs to the city access parcel.
   // A one-day haul stays rural throughout; never draw the same cargo twice.
   if(Number.isFinite(cargo.depart)&&cargo.due-cargo.depart>1&&cargo.due-day<=1)continue;
   const route=estateLane(model,e);
   const progress=Math.max(0,Math.min(1,1-(cargo.due-day)/Math.max(1,e.haul?.days??1))),lengths=route.slice(1).map((p,i)=>Math.hypot(p[0]-route[i][0],p[1]-route[i][1]));let remaining=progress*lengths.reduce((n,l)=>n+l,0),point=route.at(-1);
   for(let i=0;i<lengths.length;i++){if(remaining<=lengths[i]){const f=remaining/Math.max(1,lengths[i]);point=[route[i][0]+f*(route[i+1][0]-route[i][0]),route[i][1]+f*(route[i+1][1]-route[i][1])];break}remaining-=lengths[i]}
   out.push({...cargo,path:[...(cargo.path??[])],route,x:point[0],y:point[1],remaining:Math.max(0,cargo.due-day)});
  }
 }return out;
}

/**
 * Shortest farm track from an estate to the town's connected streets, over open
 * public land. Returns the new road parcels in building order, or null when the
 * estate already has access or no track within the planning limit exists.
 */
export function farmTrack(w,estateId){
 const map=w.map,reached=connectedRoads(map),tile=map.tiles.find(t=>t.estateId===estateId);
 if(!tile||hasRoadAccess(map,tile.id,reached))return null;
 const near=t=>[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>{const x=t.x+dx,y=t.y+dy;return x>=0&&y>=0&&x<map.width&&y<map.height?map.tiles[y*map.width+x]:null;}).filter(Boolean);
 const open=t=>t.owner==='public'&&t.terrain!=='water'&&!t.building&&!t.road;
 const prev=new Map(),queue=[];
 for(const n of near(tile))if(open(n)){prev.set(n.id,-1);queue.push(n.id);}
 for(let i=0;i<queue.length;i++){
  const id=queue[i];
  if(hasRoadAccess(map,id,reached)){const path=[];for(let at=id;at!==-1;at=prev.get(at))path.push(at);return path.length<=ROAD_LIMIT?path:null;}
  for(const n of near(map.tiles[id]))if(open(n)&&!prev.has(n.id)){prev.set(n.id,id);queue.push(n.id);}
 }
 return null;
}