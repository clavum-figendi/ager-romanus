import { translate } from './localization.js';
import {TERRITORY_LAND} from './atlas-data.js';
import {measuredRelief} from './colony-relief.js';
import wayfarers from './wayfarers.js';
import {MapPainter} from './map-painter.js';
import {miniature,drawMiniature} from './map-studio.js';
import {localCulture,lookFor} from './place-look.js';
import {AtlasView} from './atlas-view.js';
import {ATLAS_GEOGRAPHY,ATLAS_CREDITS,placeForWorld} from './atlas-data.js';
import {REGIONAL_BOUNDS,terrainElevation} from './regional-geography.js';
import {ROADS,roadNear,roadLines,romanRoads} from './roman-roads.js';
import {meander,roughRing} from './landscape-edges.js';
import {refineCoastRing,regionalCargoObservation,regionalProject,terrainColor,settlementLayout} from './regional-rendering.js';
import {buildingPreview} from './building-previews.js';
import {FRONTIER_REGIONS} from './frontier-region.js';
import {noise} from './scene-model.js';
import {strategicMarkers} from './settlement-world.js';
import {stateOf} from './peers.js';
import {PLACE_COORDINATES} from './settlement-catalog.js';
import {landBetween,landGrid} from './hinterland-geo.js';
import {marketOf,passage} from './realm.js';
import {seaRoute} from './sea-lanes.js';
import {townOf} from './towns.js';
import {travellers} from './travellers.js';
import {ANCIENT_SEA,ANCIENT_RIVERS,MARSHES,ancientSeaRing,ancientWater} from './ancient-coast.js';
import {controlBoxes,overlaps,railEnd} from './map-chrome.js';
import {LYING,PHONE} from './mobile-hud.js';
import {POWER_STYLE,politicalEra} from './political-map.js';
import {reliefImage,profileElevation,worldElevation,engraveCoast,engraveSea,agePaper,woodGlyph,mapName,compassRose,scaleBar,cartouche,cartoucheBox,fbm,WORLD_SEAS,WORLD_RIVERS} from './cartography.js';

const reliefs=new Map();
const relief=(key,make)=>{if(!reliefs.has(key))reliefs.set(key,make());return reliefs.get(key);};

// Enrich the continental outline with the finer, same-source Latium coast.
// This keeps continuous land outside the DEM without adding clipped-box shores.
const detail=ATLAS_GEOGRAPHY.latium.land.features[0].geometry.coordinates[0];
const refine=coordinates=>typeof coordinates[0]?.[0]==='number'?refineCoastRing(coordinates,detail):coordinates.map(refine);
const LAND=TERRITORY_LAND.map(f=>({...f,geometry:{...f.geometry,coordinates:refine(f.geometry.coordinates)}}));

// The room that the bars of the page leave the furniture of the sheet: the height of the compass rose, the scale bar from the
// left and from below, and the credits [from the left, from below, side, width].
const DESK={rose:()=>205,scale:[172,58],credits:w=>[w-306,12,'right',w-420]},TABLET={...DESK,credits:w=>[w-418,12,'right',w-504]},
 UPRIGHT={rose:()=>205,scale:[96,162],credits:w=>[12,128,'left',w-24]},SIDEWAYS={rose:h=>h-122,scale:[102,58],credits:w=>[86,8,'left',w-452]};
/** Observational Canvas map. Miniatures are symbols, never simulated city stock. */
export function travelPoint(points,fraction){
 const legs=points.slice(1).map((p,i)=>Math.hypot(points[i].x-p.x,points[i].y-p.y));
 let left=fraction*legs.reduce((n,l)=>n+l,0);
 for(const [i,len] of legs.entries()){
  if(left<=len){
   const f=left/(len||1),a=points[i],b=points[i+1];
   return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f};
  }
  left-=len;
 }
 return points.at(-1);
}
import {labelSpot,traceCourse} from './landscape-engine.js';
export {labelSpot};
// A hand-drawn river course that stops short of the shore is carried on to it when the sea lies within a few miles.
function toSea(course){
 const [ax,ay]=course.at(-2),[bx,by]=course.at(-1),length=Math.hypot(bx-ax,by-ay)||1,land=landBetween(by-.2,by+.2);
 if(!land(bx,by))return course;
 for(let i=1;i<=15;i++){const x=bx+(bx-ax)/length*.008*i,y=by+(by-ay)/length*.008*i;if(!land(x,y))return [...course,[x,y]];}
 return course;
}
// The course of a route over a grid of the map window: the cheapest chain of cells of its element (open water for a
// sea lane; dry land clear of lakes for a road, lakes being [name, lon, lat, rx, ry]) from any such cell near one town
// to any near the other. Returns [lon, lat] points from town to town, or null when the element does not join them.
// The grid reaches as far as the farther town, or a lane would leave the water where the sheet ends.
function gridCourse(from,to,{lakes,sea,bounds,relief}){
 const [x,y]=to,[w,s,e,n]=x<bounds[0]||x>bounds[2]||y<bounds[1]||y>bounds[3]?[Math.min(bounds[0],x-.3),Math.min(bounds[1],y-.3),Math.max(bounds[2],x+.3),Math.max(bounds[3],y+.3)]:bounds,cols=150,cell=(e-w)/cols,rows=Math.ceil((n-s)/cell),N=cols*rows;
 const at=i=>[w+(i%cols+.5)*cell,n-(Math.floor(i/cols)+.5)*cell],index=([x,y])=>Math.min(rows-1,Math.max(0,Math.floor((n-y)/cell)))*cols+Math.min(cols-1,Math.max(0,Math.floor((x-w)/cell)));
 const inLake=([x,y])=>lakes.some(([,lon,lat,rx,ry])=>Math.hypot((x-lon)/rx,(y-lat)/ry)<1.1);
 const ok=landGrid(w,n,cell,cols,rows);for(let i=0;i<N;i++)ok[i]=sea?1-ok[i]:ok[i]&&!inLake(at(i));
 // Cells of the element within a few miles of a town (the walk down to its harbour).
 const near=p=>{const out=[],c=index(p),r=Math.ceil((sea?.14:.03)/cell);for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const x=c%cols+dx,y=Math.floor(c/cols)+dy;if(x>=0&&y>=0&&x<cols&&y<rows&&ok[y*cols+x]&&dx*dx+dy*dy<=r*r)out.push(y*cols+x);}return out;};
 const starts=near(from),goals=new Set(near(to));if(!starts.length||!goals.size)return null;
 // Prefer valleys and gentle passes when sketching overland corridors.
 // The costs here only shape the ink. Carrier tariffs are authoritative.
 const height=!sea&&relief?Float32Array.from(ok,(valid,i)=>valid?relief.sample(...at(i)):0):null;
 const km=cell*111.32,cos=Math.cos((s+n)*Math.PI/360);
 const path=traceCourse(ok,cols,goals,starts,at,from,cell,km,cos,height);
 if(path)path.push(to);
 return path;
}
/** The hills of a sheet without measured heights, as a road finds them: a dozen kilometres from any shore. */
const drawnRelief=profile=>{const height=profileElevation(profile);return {sample:(lon,lat)=>height(lon,lat,12)};};
/** A way by river between two towns: along the river that passes nearest to both, in its own bends. Null when none leads there. */
function riverCourse(rivers,from,to){
 const nearest=(line,[x,y])=>line.reduce((best,[u,v],i)=>{const d=Math.hypot(u-x,v-y);return d<best.d?{i,d}:best;},{i:0,d:Infinity});
 let best=null,least=.7*Math.hypot(to[0]-from[0],to[1]-from[1]);
 for(const {geometry:{coordinates:line}} of rivers){const a=nearest(line,from),b=nearest(line,to);if(a.i!==b.i&&a.d+b.d<least){least=a.d+b.d;best=a.i<b.i?line.slice(a.i,b.i+1):line.slice(b.i,a.i+1).reverse();}}
 return best&&[from,...best,to];
}
export class RegionalView extends AtlasView{
 constructor(canvas,options={}){
  super(canvas,options);
  this.level='region';this.cameras.region={zoom:1.65,x:0,y:0};this.cameras.world.zoom=1.25;
  this.images={};this.imagesReady=false;this.terrain=null;this.terrainBuilds=0;
  this.sprites=new Map();this.credits=ATLAS_CREDITS;
  this.assetErrors=[];
  this.resize();this.invalidate();
 }
 /** The small pictures of the sheet, fetched when a campaign first needs them. */
 loadSprites(){
  if(this.asked)return;this.asked=true;
  // Image handlers never access incomplete state, or resurrect a disposed view.
  const keys=['housing','granary','temple','wayfarers'];let pending=keys.length;
  for(const key of keys){
   const image=new Image();this.images[key]=image;
   const finish=()=>{if(this.destroyed)return;if(!image.naturalWidth)this.assetErrors.push(key);if(--pending===0){this.imagesReady=true;this.sprites.clear();this.invalidate();}};
   image.onload=finish;image.onerror=finish;image.src=key==='wayfarers'?wayfarers:buildingPreview(key);
  }
 }
 // Towns beyond the Latium relief raster get their own window, rivers and peaks.
 get profile(){const id=placeForWorld(this.world)?.id;return id&&Object.hasOwn(FRONTIER_REGIONS,id)?FRONTIER_REGIONS[id]:null;}
 get data(){if(this.level==='world')return ATLAS_GEOGRAPHY.world;const p=this.profile;return p?{bounds:p.bounds,land:ATLAS_GEOGRAPHY.world.land,rivers:(this.courses??=new Map()).get(p)??this.courses.set(p,{features:p.rivers.map(c=>({geometry:{type:'LineString',coordinates:(w=>meander(meander(toSea(toSea(c).toReversed()).toReversed(),w/16,w/55),w/70,w/240))(p.bounds[2]-p.bounds[0])}}))}).get(p)}:ATLAS_GEOGRAPHY.latium;}
 get camera(){return this.cameras[this.level]||this.cameras.hinterland;}
 project(lon,lat){
  const point=this.flat(lon,lat);
  // Over the painted relief a place stands as high on the sheet as its hill does.
  if(this.raised)point.y-=this.raised.lift*this.raised.at(lon,lat);
  return point;
 }
 /** The place of a point at sea level. */
 flat(lon,lat){
  const point=regionalProject(lon,lat,this.data.bounds,this.width,this.height,this.camera);
  if(this.level==='world')point.y+=Math.min(92,this.height*.11);
  return point;
 }
 /** Runs `draw` with every point at sea level: outlines and washes lie on the sheet, not on the hills. */
 atSeaLevel(draw){const raised=this.raised;this.raised=null;try{return draw();}finally{this.raised=raised;}}
 /** Paints relief on the graphics card (map-painter.js) or, where there is none, draws the sheet by hand. */
 setPainted(on){
  if(!!this.painter===!!on)return;
  if(on)this.painter=new MapPainter(()=>{if(!this.destroyed)this.invalidate();});else{this.painter.dispose();this.painter=null;this.raised=null;}
  this.sprites.clear();this.backgroundKey=null;this.invalidate();
 }
 invalidate(){this.dirty=true;}
 // The world sheet always fills the window: past the surveyed bounds (and the ink along them) open sea would lie over Gaul and the Sahara.
 hold(){
  if(this.level!=='world'||!this.width||!this.height)return;
  const {camera,width,height}=this,[w,s,e,n]=this.data.bounds.map((edge,i)=>edge+(i<2?.15:-.15)),span=()=>{const a=this.flat(w,n),b=this.flat(e,s);return[a.x,a.y,b.x-a.x,b.y-a.y];};
  let [x,y,wide,high]=span();
  const fill=Math.max(width/wide,height/high);
  if(fill>1+1e-9){camera.zoom*=fill;[x,y,wide,high]=span();}
  // A sheet already in place is left alone: rounding must not creep into a camera at rest.
  const dx=Math.min(0,Math.max(width-wide,x))-x,dy=Math.min(0,Math.max(height-high,y))-y;
  if(Math.abs(dx)>1e-6)camera.x+=dx;
  if(Math.abs(dy)>1e-6)camera.y+=dy;
 }
 setLevel(level){if(!['region','world'].includes(level))throw new Error('Unknown regional level');this.level=level;this.pointer=null;this.hold();this.invalidate();}
 setWorld(world){
  this.world=world;this.loadSprites();
  const home=placeForWorld(world)?.id;if(this.level==='region'&&this.width&&this.framed!==home){this.framed=home;this.resetCamera();}
  this.invalidate();
 }
 setReducedMotion(value){this.reducedMotion=!!value;this.invalidate();}
 resetCamera(){
  const {camera,width,height}=this,region=this.level==='region',home=region&&placeForWorld(this.world);
  Object.assign(camera,{zoom:region?1.65:1.25,x:0,y:0});
  // The town of the campaign may lie in a corner of its region: it is brought out from under the buttons along the edges.
  if(home&&width&&height){const at=this.flat(home.lon,home.lat),into=(v,size,low,high)=>Math.max(size*low,Math.min(size*high,v))-v;camera.x+=into(at.x,width,.25,.75);camera.y+=into(at.y,height,.32,.72);}
  this.hold();this.invalidate();
 }
 zoomBy(factor){if(!Number.isFinite(factor)||factor<=0)return;this.camera.zoom=Math.max(.65,Math.min(8,this.camera.zoom*factor));this.hold();this.invalidate();}
 getViewContext(){
  return {level:this.level,camera:{...this.camera},bounds:[...this.data.bounds],placeId:this.selected,
   provenance:{credits:this.credits,sourceDocuments:['docs/licenses/regional-geography.txt','docs/licenses/geography.txt','docs/licenses/0ad-art.txt'],terrain:'assets/geography/terrain-intake.json',roads:this.roads().map(r=>({id:r.id,label:r.name,surveyed:r.surveyed,evidence:ROADS[r.id][2]})),settlements:'Cartographic building miniatures at Pleiades representative coordinates.',cargo:regionalCargoObservation(this.world)}};
 }
 // Sampling is performed once, independent of pan, zoom, DPR and viewport size.
 buildTerrain(){
  const image=document.createElement('canvas');image.width=1024;image.height=1024;
  const ctx=image.getContext('2d'),pixels=ctx.createImageData(1024,1024),[w,s,e,n]=REGIONAL_BOUNDS;
  for(let y=0;y<1024;y++)for(let x=0;x<1024;x++){
   const u=x/1023,v=y/1023,lon=w+u*(e-w),lat=n-v*(n-s),h=terrainElevation(lon,lat);
   const dx=((terrainElevation(Math.min(e,lon+.003),lat)??h)-(terrainElevation(Math.max(w,lon-.003),lat)??h))/500;
   const dy=((terrainElevation(lon,Math.max(s,lat-.003))??h)-(terrainElevation(lon,Math.min(n,lat+.003))??h))/665;
   const color=terrainColor(h,dx,dy,lon,lat),i=(y*1024+x)*4;
   pixels.data.set(color,i);pixels.data[i+3]=Math.round(255*Math.min(1,Math.min(u,1-u,v,1-v)/.065));
  }
  ctx.putImageData(pixels,0,0);this.terrain=image;this.terrainBuilds++;
 }
 // Sheet order: sea, shallows and engraved ripples, land, relief, woods, coast ink, rivers, roads, names, paper.
 landscape(c){
  if(this.painter){this.paintedLandscape(c);return;}
  const world=this.level==='world',profile=!world&&this.profile,coast=new Path2D();for(const f of LAND)this.paths(coast,f.geometry);
  const sea=c.createLinearGradient(0,0,this.width,this.height);sea.addColorStop(0,'#46737a');sea.addColorStop(1,'#1f4656');c.fillStyle=sea;c.fillRect(0,0,this.width,this.height);
  engraveSea(c,this.width,this.height);
  this.rippleLayer??=document.createElement('canvas');engraveCoast(c,coast,this.rippleLayer,this.dpr,world?.5:1);
  c.fillStyle='#99a36f';c.fill(coast,'evenodd');c.save();c.clip(coast,'evenodd');
  const raster=world?relief('world',()=>reliefImage({bounds:[-11,27,40,49],features:LAND,width:1400,elevation:worldElevation(),shade:1.1})):profile?relief(placeForWorld(this.world).id,()=>{const [w,s,e,n]=profile.bounds,dw=(e-w)*.5,dh=(n-s)*.5;return reliefImage({bounds:[w-dw,s-dh,e+dw,n+dh],features:LAND,width:1250,elevation:measuredRelief(placeForWorld(this.world).id,true)?.sample??profileElevation(profile),shade:1.5,fade:false});}):null;
  if(raster){const [w,s,e,n]=raster.bounds,a=this.project(w,n),b=this.project(e,s);c.imageSmoothingEnabled=true;c.drawImage(raster.image,a.x,a.y,b.x-a.x,b.y-a.y);}
  else{if(!this.terrain)this.buildTerrain();const [w,s,e,n]=REGIONAL_BOUNDS,a=this.project(w,n),b=this.project(e,s);c.imageSmoothingEnabled=true;c.drawImage(this.terrain,a.x,a.y,b.x-a.x,b.y-a.y);}
  if(!world){const elevation=raster?(lon,lat)=>raster.sample(lon,lat):terrainElevation;this.fields(c,elevation);this.woods(c,elevation);}
  this.towns=this.layoutTowns(c);this.taken=[...this.towns.boxes];
  if(profile)this.peaks(c);
  if(!world)this.ancientWaters(c);
  if(profile?.lakes)this.lakes(c);
  if(world)this.politics(c);
  c.restore();
  if(profile)this.peakNames(c);
  c.save();c.lineJoin='round';c.strokeStyle='#efe2b4aa';c.lineWidth=2.4;c.stroke(coast);c.strokeStyle='#3d3a26';c.lineWidth=world?.8:1.1;c.stroke(coast);c.restore();
  const rivers=world?[...this.data.rivers.features,...WORLD_RIVERS.map(([,course])=>({geometry:{type:'LineString',coordinates:course}}))]:this.data.rivers.features;
  c.lineCap='round';c.lineJoin='round';
  for(const f of rivers){c.beginPath();this.paths(c,f.geometry);c.strokeStyle='#e6dfb98f';c.lineWidth=world?2.6:5;c.stroke();c.strokeStyle='#3f7486';c.lineWidth=world?1.1:2.2;c.stroke();}
  if(!world){
   for(const {lines} of this.roads()){c.beginPath();this.paths(c,{type:'MultiLineString',coordinates:lines});c.strokeStyle='#f3e4c0bb';c.lineWidth=4.6;c.stroke();c.strokeStyle='#7a5638';c.lineWidth=1.8;c.setLineDash([7,3]);c.stroke();c.setLineDash([]);}
   this.roadNames(c,'#5a3e26');
  }
  this.landNames=this.taken.slice(this.towns.boxes.length);
  agePaper(c,this.width,this.height);
 }
 /** The name of a great road, beside the middle of its course. */
 roadName(c,text,pts,look){
  const k=pts.length>>1,[p,q]=[pts[k-1],pts[k]],slope=Math.atan2(q.y-p.y,q.x-p.x),angle=Math.abs(slope)>Math.PI/2?slope+Math.PI:slope;
  mapName(c,text,(p.x+q.x)/2+10*Math.sin(angle),(p.y+q.y)/2-10*Math.cos(angle),{size:12,spacing:1.2,angle,...look});
 }
 /** The window's measured relief, sampled once for each place. */
 reliefSheet(){
  const world=this.level==='world',id=placeForWorld(this.world)?.id,profile=!world&&this.profile,trace=(ctx,to)=>{this.project=to;try{for(const f of LAND)this.paths(ctx,f.geometry);}finally{delete this.project;}};
  if(world)return this.painter.sheet('world',{bounds:[-14,25,43,50],trace,elevation:()=>null});
  if(!profile)return this.painter.sheet('latium',{bounds:[10.6,40.7,14.1,43],trace,water:ancientWater,elevation:(lon,lat)=>terrainElevation(lon,lat)});
  const [w,s,e,n]=profile.bounds,dw=(e-w)*.5,dh=(n-s)*.5,measured=measuredRelief(id,true),drawn=measured?null:profileElevation(profile);
  return this.painter.sheet(id,{bounds:[w-dw,s-dh,e+dw,n+dh],trace,elevation:measured?(lon,lat)=>measured.sample(lon,lat):drawn});
 }
 // The painted sheet: the shader lays land, water, wood and field; names, frontiers and roads go over it in ink.
 paintedLandscape(c){
  const world=this.level==='world',profile=!world&&this.profile,home=placeForWorld(this.world),{bounds}=this.data,anchor=[(bounds[0]+bounds[2])/2,(bounds[1]+bounds[3])/2];
  this.raised=null;const sheet=this.reliefSheet(),origin=this.flat(...anchor),step=this.flat(anchor[0]+1,anchor[1]+1),perDeg={x:step.x-origin.x,y:origin.y-step.y},season=Math.floor((((this.world?.day??0)%360)+360)%360/90),look=lookFor(world?null:this.world?.geography);
  // Hills stand up from the sheet by a few times their true height, the more the closer one looks.
  const lift=(world?8.5:22)*Math.min(3,Math.sqrt(perDeg.y/(world?46:760))),blend=(a,b)=>a.map((v,i)=>v*b[i]);
  const river=(m,line,width)=>{m.beginPath();this.paths(m,line);for(const [grow,ink] of [[2.1,'#003c00'],[1.25,'#00a000'],[.72,'#00ff00']]){m.strokeStyle=ink;m.lineWidth=width*grow;m.stroke();}};
  this.painter.paint(c,{width:this.width,height:this.height,dpr:this.dpr,sheet,origin,anchor,perDeg,lift,world,season,look:{low:blend([.485,.545,.300],look.land),dry:blend([.640,.600,.375],look.land),rock:look.rock.map(v=>v*.82),sea:look.sea.map(v=>.75+.25*v)},draw:m=>{
   m.lineCap=m.lineJoin='round';m.beginPath();for(const f of LAND)this.paths(m,f.geometry);m.fillStyle='#a00000';m.fill('evenodd');
   m.globalCompositeOperation='lighter';
   const farm=(lon,lat,r,power)=>{const p=this.flat(lon,lat),R=r*perDeg.y,g=m.createRadialGradient(p.x,p.y,0,p.x,p.y,R);g.addColorStop(0,`rgba(0,0,255,${power})`);g.addColorStop(.45,`rgba(0,0,255,${power*.72})`);g.addColorStop(1,'rgba(0,0,255,0)');m.fillStyle=g;m.fillRect(p.x-R,p.y-R,2*R,2*R);};
   for(const p of this.places())farm(p.lon,p.lat,world?(p.id==='roma'?.75:.42):(p.id==='roma'?.17:.095),world?.62:.8);
   if(home&&!world)farm(home.lon,home.lat,.15,.95);if(!world&&this.world?.neighbors)for(const n of this.world.neighbors){const at=PLACE_COORDINATES[n.name];if(at)farm(at[0],at[1],.1,.75);}
   if(world)farm(31.0,30.6,1.25,.95);
   m.globalCompositeOperation='lighten';const zoom=Math.sqrt(perDeg.y/(world?46:760));
   if(!world){
    const ring=(r,ink)=>{m.beginPath();r.forEach(([lon,lat],i)=>{const p=this.flat(lon,lat);i?m.lineTo(p.x,p.y):m.moveTo(p.x,p.y);});m.closePath();m.fillStyle=ink;m.fill();};
    for(const area of MARSHES)ring(roughRing(area.ring,.012,.0035),'#006400');
    m.globalCompositeOperation='source-over';for(const s of ANCIENT_SEA)ring(ancientSeaRing(s),'#000000');m.globalCompositeOperation='lighten';
    for(const [,lon,lat,rx,ry] of profile?.lakes??[])ring(Array.from({length:49},(_,i)=>{const a=Math.PI*2*i/48,k=1+.09*Math.sin(3*a+lon*7)+.06*Math.sin(5*a+lat*11)+.04*Math.sin(9*a);return [lon+Math.cos(a)*rx*k,lat+Math.sin(a)*ry*k];}),'#00ff00');
    for(const r of ANCIENT_RIVERS)river(m,{type:'LineString',coordinates:r.line},4.6*zoom);
   }
   const rivers=world?[...this.data.rivers.features,...WORLD_RIVERS.map(([,course])=>({geometry:{type:'LineString',coordinates:meander(course,.12,.03)}}))]:this.data.rivers.features;
   for(const f of rivers)river(m,f.geometry,(world?1.7:4.2)*zoom);
   // A road is laid on the land only, and passes over streams on its bridges.
   if(!world)for(const {lines} of this.roads()){m.beginPath();this.paths(m,{type:'MultiLineString',coordinates:lines});m.globalCompositeOperation='multiply';m.strokeStyle='#ff00ff';m.lineWidth=3.2*zoom;m.stroke();m.globalCompositeOperation='lighten';m.strokeStyle='#ff0000';m.lineWidth=2.6*zoom;m.stroke();}
   m.globalCompositeOperation='source-over';
  }});
  this.raised={at:sheet.at,lift};
  this.towns=this.layoutTowns(c);this.taken=[...this.towns.boxes];
  if(world)this.atSeaLevel(()=>{c.save();c.beginPath();for(const f of LAND)this.paths(c,f.geometry);c.clip('evenodd');this.politics(c);c.restore();});
  if(!world)for(const m of MARSHES){const b=m.ring.map(([lon,lat])=>this.flat(lon,lat)),x0=Math.min(...b.map(p=>p.x)),x1=Math.max(...b.map(p=>p.x));if(x1-x0>60)mapName(c,m.name,(x0+x1)/2,b.reduce((n,p)=>n+p.y/b.length,0),{size:11,spacing:1,color:'#1f3a30',alpha:.9});}
  if(profile){
   for(const [name,lon,lat,rx] of profile.lakes??[]){const p=this.project(lon,lat),span=Math.abs(this.flat(lon+rx,lat).x-this.flat(lon,lat).x);if(span>40)this.name(c,name,p.x,p.y,{size:Math.min(18,8+span/14),spacing:2,color:'#eef3ea',halo:'#2f5a63',alpha:.9},[[0,0]],true);}
   this.peakNames(c);
  }
  if(!world)this.roadNames(c,'#4a3220');
  this.landNames=this.taken.slice(this.towns.boxes.length);
 }
 // Waters of c. 200 BCE on today's land: the sea over the later Tiber delta, lagoons and marshes.
 ancientWaters(c){
  const ring=r=>{c.beginPath();r.forEach(([lon,lat],i)=>{const p=this.project(lon,lat);i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y);});c.closePath();};
  for(const s of ANCIENT_SEA){ring(ancientSeaRing(s));c.fillStyle='#3f6c74';c.fill();}
  for(const r of ANCIENT_RIVERS){c.beginPath();r.line.forEach(([lon,lat],i)=>{const p=this.project(lon,lat);i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y);});c.strokeStyle='#3f7486';c.lineWidth=2.2;c.stroke();}
  for(const m of MARSHES){ring(m.ring);c.fillStyle='#6f907fb0';c.fill();c.save();c.clip();c.strokeStyle='#4f6b4a';c.lineWidth=1;const b=m.ring.map(([lon,lat])=>this.project(lon,lat)),x0=Math.min(...b.map(p=>p.x)),x1=Math.max(...b.map(p=>p.x)),y0=Math.min(...b.map(p=>p.y)),y1=Math.max(...b.map(p=>p.y));
   for(let y=y0;y<y1;y+=6)for(let x=x0+(y%12?3:0);x<x1;x+=8){c.beginPath();c.moveTo(x,y);c.lineTo(x-1,y-4);c.moveTo(x+2,y);c.lineTo(x+2.5,y-3.5);c.stroke();}c.restore();
   if(x1-x0>60)mapName(c,m.name,(x0+x1)/2,(y0+y1)/2,{size:11,spacing:1,color:'#24453a',alpha:.9});}
  for(const s of ANCIENT_SEA){c.beginPath();s.shore.forEach(([lon,lat],i)=>{const p=this.project(lon,lat);i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y);});c.strokeStyle='#3d3a26';c.lineWidth=1.1;c.stroke();c.setLineDash([4,4]);c.strokeStyle='#efe2b4aa';c.lineWidth=1;c.stroke();c.setLineDash([]);}
 }
 // Named lakes of a frontier window (the Fucine Lake, Avernus): open water with a shore line and its name.
 lakes(c){
  for(const [name,lon,lat,rx,ry] of this.profile.lakes){
   // An irregular shore from a few stable harmonics, so no lake reads as a drawn oval.
   c.beginPath();for(let i=0;i<=48;i++){const a=Math.PI*2*i/48,k=1+.09*Math.sin(3*a+lon*7)+.06*Math.sin(5*a+lat*11)+.04*Math.sin(9*a),p=this.project(lon+Math.cos(a)*rx*k,lat+Math.sin(a)*ry*k);i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y);}c.closePath();
   c.fillStyle='#3f6c74';c.fill();c.strokeStyle='#efe2b4aa';c.lineWidth=2.4;c.stroke();c.strokeStyle='#3d3a26';c.lineWidth=1.1;c.stroke();
   const p=this.project(lon,lat),span=Math.abs(this.project(lon+rx,lat).x-p.x);
   if(span>40)this.name(c,name,p.x,p.y,{size:Math.min(18,8+span/14),spacing:2,color:'#eef3ea',halo:'#2f5a63',alpha:.9},[[0,0]],true);
  }
 }
 // The town's neighbours and the routes that reach them: roads, rivers and sea lanes, with travel days;
 // a closed route is drawn red. Only for frontier windows, whose neighbours the atlas does not list.
 neighbourRoutes(c,atlasNames){
  const w=this.world,home=placeForWorld(w);if(!home||!w?.routes)return;
  const from=this.project(home.lon,home.lat),drawn=new Set(),lakes=this.profile.lakes??[],times=[];
  for(const r of w.routes){
   // A neighbour reached by ship is drawn with its sea lane only: the schematic road would run across open water.
   const n=w.neighbors[r.from],at=n&&PLACE_COORDINATES[n.name];if(!at||drawn.has(r.from+r.type)||(r.type==='road'&&w.routes.some(o=>o.from===r.from&&o.type==='sea')))continue;drawn.add(r.from+r.type);
   const to=this.project(at[0],at[1]),closed=!r.open||r.closedUntil>w.day,sea=r.type==='sea',river=r.type==='river';
   // Sea lanes bow out to sea in one sweep; roads and rivers wind across the country between the two towns.
   const mx=(from.x+to.x)/2,my=(from.y+to.y)/2,dx=to.x-from.x,dy=to.y-from.y,len=Math.hypot(dx,dy)||1,bow=(sea?.22:river?.08:.05)*len*(r.from%2?1:-1),cx=mx-dy/len*bow,cy=my+dx/len*bow;
   c.save();c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(from.x,from.y);
   const key=`${home.id}/${r.from}/${r.type}`,town=[home.lon,home.lat],course=river?riverCourse(this.data.rivers.features,town,at):(this.courses2??=new Map()).get(key)??this.courses2.set(key,gridCourse(town,at,{lakes,sea,bounds:this.profile.bounds,relief:measuredRelief(home.id,true)??drawnRelief(this.profile)})).get(key);
   const routeKey=r.from+'/'+r.type;
   if(course)this.routesDrawn.set(routeKey,course.map(([lon,lat])=>this.project(lon,lat)));
   else if(sea)this.routesDrawn.set(routeKey,Array.from({length:25},(_,i)=>{
    const f=i/24,k=1-f;return {x:from.x*k*k+cx*2*k*f+to.x*f*f,y:from.y*k*k+cy*2*k*f+to.y*f*f};
   }));
   if(course){const p=this.routesDrawn.get(routeKey);for(let i=1;i<p.length-1;i++)c.quadraticCurveTo(p[i].x,p[i].y,(p[i].x+p[i+1].x)/2,(p[i].y+p[i+1].y)/2);c.lineTo(to.x,to.y);}
   else if(sea)c.quadraticCurveTo(cx,cy,to.x,to.y);
   else{const gx=at[0]-home.lon,gy=at[1]-home.lat,g=(river?.08:.05)*(r.from%2?1:-1),span=Math.hypot(gx,gy),curve=Array.from({length:9},(_,i)=>{const t=i/8,k=2*t*(1-t)*g;return [home.lon+gx*t+gy*k,home.lat+gy*t-gx*k];});
    const bends=meander(curve,span/(river?16:10),span/(river?30:45)).map(([lon,lat])=>this.project(lon,lat));
    this.routesDrawn.set(routeKey,bends);
    for(let i=1;i<bends.length-1;i++)c.quadraticCurveTo(bends[i].x,bends[i].y,(bends[i].x+bends[i+1].x)/2,(bends[i].y+bends[i+1].y)/2);c.lineTo(to.x,to.y);}
   c.strokeStyle=sea?'#e9f0ef99':'#f3e4c0bb';c.lineWidth=sea?2.4:4.4;c.setLineDash(sea?[2,6]:[]);c.stroke();
   c.strokeStyle=closed?'#a3362a':sea?'#2d5866':river?'#3f7486':'#7a5638';c.lineWidth=sea?1.4:1.8;c.setLineDash(sea?[2,6]:river?[10,4]:[7,3]);c.stroke();c.setLineDash([]);
   const label=translate(`${closed?'✕ ':''}${r.travelDays} d`);c.font='bold 11px Ager Serif, Palatino, Georgia';const tw=c.measureText(label).width+10;
   // The travel time stands half way, or as near to it as leaves every name readable.
   const way=this.routesDrawn.get(routeKey),taken=[...this.landNames??[],...this.towns.boxes,...this.routeLabels],box=({x,y})=>[x-tw/2,y-8,x+tw/2,y+8];
   const spots=[.5,.42,.58,.34,.66,.26,.74].map(f=>travelPoint(way,f)),spot=spots.find(s=>!taken.some(b=>overlaps(b,box(s))))??spots[0];this.routeLabels.push(box(spot));times.push([label,closed,spot.x,spot.y,tw]);c.restore();
   if(to.x>-40&&to.x<this.width+40&&to.y>-40&&to.y<this.height+40&&!atlasNames.has(n.name)){
    c.save();c.fillStyle='#40503a33';c.beginPath();c.ellipse(to.x,to.y+6,16,7,0,0,Math.PI*2);c.fill();
    if(this.painter)drawMiniature(c,miniature('city1',this.cultureAt(n.name)),to.x,to.y+4,46/62);
    else for(const [ox,oy] of [[-7,0],[2,-4],[7,2],[-1,4]]){c.fillStyle='#e2d3ad';c.fillRect(to.x+ox-4,to.y+oy-4,8,6);c.fillStyle='#a6604a';c.beginPath();c.moveTo(to.x+ox-5,to.y+oy-4);c.lineTo(to.x+ox,to.y+oy-8);c.lineTo(to.x+ox+5,to.y+oy-4);c.closePath();c.fill();}
    c.restore();this.townNames.push(n.name);
   }
  }
  // Over all the lines, so that no road runs through a figure.
  c.save();c.font='bold 11px Ager Serif, Palatino, Georgia';c.textAlign='center';c.textBaseline='middle';c.lineWidth=1;
  for(const [label,closed,x,y,tw] of times){c.fillStyle=closed?'#a3362a':'#efe4c4';c.strokeStyle='#5d4b2f';c.beginPath();c.roundRect?.(x-tw/2,y-8,tw,16,8);c.fill();c.stroke();c.fillStyle=closed?'#fff6e6':'#3a2a1d';c.fillText(label,x,y+.5);}
  c.restore();
 }
 // Woods on moderate ground, in clusters from a stable, world-anchored noise field.
 woods(c,elevation){
  const o=this.project(0,40),pxLon=this.project(1,40).x-o.x,pxLat=o.y-this.project(0,41).y,step=.004*2**Math.max(0,Math.ceil(Math.log2(15/pxLat/.004)));
  const home=placeForWorld(this.world),west=-o.x/pxLon,east=(this.width-o.x)/pxLon,north=40+o.y/pxLat,south=40-(this.height-o.y)/pxLat,r=Math.max(1.8,Math.min(4.5,step*pxLat*.16));
  for(let lat=Math.floor(south/step)*step;lat<=north;lat+=step)for(let lon=Math.floor(west/step)*step;lon<=east;lon+=step){
   const i=Math.round(lon/step),j=Math.round(lat/step),x=lon+(noise(i,j)-.5)*step*.8,y=lat+(noise(j,i+5000)-.5)*step*.8,h=elevation(x,y);
   if(h===null||h<70||h>1300||fbm(x*9,y*9,41,4)<(y<38.5?.63:.5)||home&&Math.hypot((x-home.lon)/.154,(y-home.lat)/.132)<1)continue;const p=this.project(x,y);c.fillStyle='#46613a26';c.beginPath();c.ellipse(p.x,p.y,step*pxLon*.9,step*pxLat*.75,0,0,Math.PI*2);c.fill();woodGlyph(c,p.x,p.y,r,i*7919+j);
  }
 }
 // The town's ploughland: a patchwork of plots on the low ground around it.
 fields(c,elevation){
  const home=placeForWorld(this.world);if(!home)return;const cell=.011,tones=['#d4bf7aa8','#a9b56c99','#e0c98aa8','#97a76399','#c6ab68a0','#b9b77c99'];
  c.lineWidth=.7;c.strokeStyle='#6f5d3c66';
  for(let j=-12;j<=12;j++)for(let i=-14;i<=14;i++){
   const lon=home.lon+i*cell,lat=home.lat+j*cell,d=Math.hypot(i/14,j/12),h=elevation(lon+cell/2,lat+cell/2);
   if(d>1||h===null||h<2||h>260||noise(i+500,j+500)<.18+d*.45)continue;
   const a=this.project(lon+cell*.06,lat+cell*.94),b=this.project(lon+cell*.94,lat+cell*.06);c.fillStyle=tones[Math.floor(noise(i,j+900)*tones.length)];c.fillRect(a.x,a.y,b.x-a.x,b.y-a.y);c.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y);
  }
 }
 // Where the names of the home town and its neighbours go. The home town keeps the spot under its marker; a neighbour
 // takes the first free spot below, above, right or left of its own, nearer first. `boxes` are [x0,y0,x1,y1] on screen.
 layoutTowns(c){
  const out={boxes:[],at:new Map()},w=this.world,home=placeForWorld(w);
  if(this.level!=='region'||!this.profile||!home||!w?.neighbors)return out;
  const scale=Math.max(.73,Math.min(1.45,Math.sqrt(this.camera.zoom/1.65))),h=this.project(home.lon,home.lat),atlas=new Set(this.places().map(p=>p.name));
  c.save();c.font='bold 15px Ager Serif, Palatino, Georgia';const hw=c.measureText(home.name).width/2+6;out.boxes.push([h.x-hw,h.y+23*scale,h.x+hw,h.y+23*scale+23],[h.x-46*scale,h.y-34*scale,h.x+46*scale,h.y+23*scale]);
  c.font='italic 13px Ager Serif, Palatino, Georgia, "Times New Roman", serif';
  // The little pictures of all the towns first: no name is laid over one, its own or another's.
  const shown=w.neighbors.filter((n,i)=>PLACE_COORDINATES[n.name]&&!atlas.has(n.name)&&w.neighbors.findIndex(m=>m.name===n.name)===i);
  for(const n of shown){const p=this.project(...PLACE_COORDINATES[n.name]);out.boxes.push([p.x-17,p.y-16,p.x+17,p.y+13]);}
  out.boxes.push(...controlBoxes());
  for(const p of this.places().filter(p=>p.id!==home.id).map(p=>this.project(p.lon,p.lat)))out.boxes.push([p.x-36*scale,p.y-29*scale,p.x+36*scale,p.y+29*scale]);
  for(const n of shown){
   const at=PLACE_COORDINATES[n.name];
   const p=this.project(at[0],at[1]),half=(c.measureText(n.name).width+n.name.length)/2+5;
   const spots=[[0,24],[0,-27],[half+20,0],[-half-20,0],[half+60,2],[-half-60,2],[0,48],[0,-54]].map(([dx,dy])=>[p.x+dx,p.y+dy]),box=([x,y])=>[x-half,y-9,x+half,y+9];
   const spot=spots.find(s=>!out.boxes.some(b=>overlaps(b,box(s))))??spots[0];out.at.set(n.name,spot);out.boxes.push(box(spot));
  }
  c.restore();return out;
 }
 // Writes a name at the first free spot around its anchor (on it, below, above, right, left) and claims the spot; a name
 // with nowhere to go is left out unless it must be written.
 name(c,text,x,y,options,shifts=[[0,0],[0,1],[0,-1],[1,0],[-1,0]],always=false){
  c.save();c.font=`italic ${options.size}px Ager Serif, Palatino, Georgia, "Times New Roman", serif`;const long=(c.measureText(translate(text)).width+options.spacing*text.length)/2+4,high=options.size*.7,[cos,sin]=[Math.abs(Math.cos(options.angle??0)),Math.abs(Math.sin(options.angle??0))],half=long*cos+high*sin,tall=long*sin+high*cos;c.restore();
  const spots=shifts.map(([sx,sy])=>[x+sx*(half+12),y+sy*tall*2.2]),box=([px,py])=>[px-half,py-tall,px+half,py+tall];
  const spot=spots.find(s=>!this.taken.some(b=>overlaps(b,box(s))))??(always?spots[0]:null);if(!spot)return;
  this.taken.push(box(spot));mapName(c,text,...spot,options);
 }
 // Named landmark peaks of a frontier window: a drawn summit over the shaded relief.
 peaks(c){
  for(const [name,lon,lat,size] of this.profile.peaks){
   const p=this.project(lon,lat),k=(9+size*7)*Math.sqrt(this.camera.zoom);
   if(name==='Vesuvius'){
    // Strabo 5.4.8 describes cultivated flanks below a broad, barren top.
    c.save();c.translate(p.x,p.y);c.scale(k,k);
    const line=[[-1.6,0],[-1.04,-.22],[-.66,-.5],[-.36,-.94],[-.08,-1.02],[.33,-.94],[.58,-.62],[.96,-.32],[1.54,0]];
    const slope=c.createLinearGradient(0,-1,0,.12);
    for(const [v,tint] of [[0,'#6b5540'],[.27,'#958460'],[.54,'#72794a'],[.88,'#66744399'],[1,'#6a794300']])slope.addColorStop(v,tint);
    c.beginPath();for(const pt of line)c.lineTo(...pt);c.fillStyle=slope;c.fill();
    for(let i=0;i<24;i++){
     const x=i/12-1;c.beginPath();c.moveTo(x*.31,-.89);c.quadraticCurveTo(x*.56,-.43,x*1.23,0);
     c.lineWidth=.02+.038*noise(1,i);c.strokeStyle=i%3?'#45362d42':'#ffd78169';c.stroke();
    }
    c.fillStyle='#524331';c.beginPath();c.ellipse(0,-.94,.34,.073,.035,0,7);c.fill();c.restore();continue;
   }
   c.fillStyle='#3b3a2a30';c.beginPath();c.ellipse(p.x+k*.3,p.y+2,k*1.2,k*.28,0,0,Math.PI*2);c.fill();
   c.beginPath();c.moveTo(p.x-k*1.15,p.y);c.quadraticCurveTo(p.x-k*.35,p.y-k*.95,p.x,p.y-k*1.2);c.quadraticCurveTo(p.x+k*.35,p.y-k*.95,p.x+k*1.15,p.y);c.closePath();
   const m=c.createLinearGradient(p.x-k,p.y,p.x+k,p.y);m.addColorStop(0,'#cfc6a2');m.addColorStop(.48,'#bdb38f');m.addColorStop(.52,'#8d8466');m.addColorStop(1,'#77705a');c.fillStyle=m;c.fill();c.strokeStyle='#4a4430';c.lineWidth=1;c.stroke();
   c.strokeStyle='#4a443088';c.lineWidth=.8;for(let i=1;i<6;i++){const t=i/6;c.beginPath();c.moveTo(p.x+k*.06,p.y-k*1.15*(1-t*.2));c.lineTo(p.x+k*(.2+t*.9),p.y-k*.1*(1-t));c.stroke();}
  }
 }
 /** The named roads of the sheet's year that cross it. */
 roads(){
  const year=(this.world?.startYearBCE||240)-Math.floor((this.world?.day||0)/360),[w,s,e,n]=this.data.bounds;
  return romanRoads(year).filter(r=>r.lines.some(line=>line.some(([lon,lat],i)=>{const [u,v]=line[i-1]??[lon,lat];return Math.max(lon,u)>=w&&Math.min(lon,u)<=e&&Math.max(lat,v)>=s&&Math.min(lat,v)<=n;})));
 }
 /** Writes a name along the longest straight of each road that shows, where the sheet has room, and keeps the lines for the pointer (roadAt). */
 roadNames(c,color){
  this.roadsDrawn=this.roads().map(road=>({road,runs:road.lines.map(line=>line.map(([lon,lat])=>{const p=this.project(lon,lat);return [p.x,p.y];}))}));
  const seen=(x,y)=>x>60&&x<this.width-60&&y>90&&y<this.height-60,named=new Map();
  for(const {road,runs} of this.roadsDrawn)for(const run of runs)for(let i=0;i<run.length-1;i++){
   // A surveyed line is many short steps: take the chord of about a name's length.
   let j=i+1;while(j<run.length-1&&Math.hypot(run[j][0]-run[i][0],run[j][1]-run[i][1])<110)j++;
   const [[ax,ay],[bx,by]]=[run[i],run[j]],long=Math.min(260,Math.hypot(bx-ax,by-ay)),x=(ax+bx)/2,y=(ay+by)/2;
   if(long<74||!seen(x,y)||long<=(named.get(road.name)?.long??0))continue;
   const angle=Math.atan2(by-ay,bx-ax);named.set(road.name,{long,x,y,angle:Math.abs(angle)>Math.PI/2?angle+Math.PI:angle});
  }
  for(const [text,{x,y,angle}] of [...named].sort((a,b)=>b[1].long-a[1].long))this.name(c,text,x+Math.sin(angle)*10,y-Math.cos(angle)*10,{size:12,spacing:1.2,angle,color,alpha:.95},[[0,0]]);
 }
 /** What is known of the named road under a point of the canvas, a line each, or null. */
 roadAt(x,y,reach=9){const road=this.level==='region'&&!this.hit({x,y})?roadNear(this.roadsDrawn??[],x,y,reach):null;return road&&roadLines(road);}
 // Their names, written over land and sea alike; a peak that carries a town leaves the name to the town.
 peakNames(c){
  for(const [name,lon,lat] of this.profile.peaks){const p=this.project(lon,lat);if(!this.towns.at.has(name))this.name(c,name,p.x,p.y+14,{size:12,spacing:1,color:'#433b26',alpha:.9});}
 }
 /** Which people's houses a town of this name is drawn with. */
 cultureAt(name){const id=String(name).toLowerCase();return localCulture({placeId:id});}
 sprite(id){
  if(this.sprites.has(id))return this.sprites.get(id);
  const image=document.createElement('canvas');image.width=180;image.height=132;const c=image.getContext('2d');
  c.translate(90,65);const major=id==='roma',fort=id==='ostia';
  c.fillStyle='#40503a33';c.beginPath();c.ellipse(0,9,major?56:fort?31:35,major?27:17,0,0,Math.PI*2);c.fill();
  if(fort){
   // Early compact castrum: no Imperial harbor, theatre or outer city wall.
   c.fillStyle='#d6cbac';c.strokeStyle='#77775a';c.lineWidth=3;c.beginPath();c.moveTo(-29,-13);c.lineTo(19,-19);c.lineTo(33,12);c.lineTo(-18,21);c.closePath();c.fill();c.stroke();
  }
  for(const b of settlementLayout(id)){
   const picture=this.images[b.key];
   if(picture?.naturalWidth){c.drawImage(picture,b.x-b.size/2,b.y-b.size*.72,b.size,b.size);}
  }
  if(fort){c.strokeStyle='#d3c8a5';c.lineWidth=4;c.beginPath();c.moveTo(-18,21);c.lineTo(33,12);c.stroke();for(const [x,y]of[[-29,-13],[19,-19],[33,12],[-18,21]]){c.fillStyle='#e4d6b7';c.fillRect(x-3,y-7,6,8);c.fillStyle='#929075';c.fillRect(x-3,y-1,6,3);}}
  this.sprites.set(id,image);return image;
 }
 hit(p){
  return [...this.markers].reverse().find(m=>Math.abs(p.x-m.x)<Math.max(22,m.hitWidth/2)&&Math.abs(p.y-m.y)<Math.max(22,m.hitHeight/2)||m.labelBox&&p.x>=m.labelBox.x&&p.x<=m.labelBox.x+m.labelBox.w&&p.y>=m.labelBox.y&&p.y<=m.labelBox.y+m.labelBox.h);
 }
 draw(time=0){
  if(this.destroyed)return;
  const cargo=this.level==='region'?regionalCargoObservation(this.world):{ships:[],unmapped:[]};
  if(!this.dirty&&(this.reducedMotion||!cargo.ships.some(s=>!s.held)))return;
  this.hold();
  const c=this.ctx,key=JSON.stringify([this.level,placeForWorld(this.world)?.id,this.camera,this.width,this.height,this.dpr,(this.world?.startYearBCE||240)-Math.floor((this.world?.day||0)/360)]);
  if(!this.base||this.backgroundKey!==key){
   const image=document.createElement('canvas');image.width=this.canvas.width;image.height=this.canvas.height;
   const background=image.getContext('2d');background.setTransform(this.dpr,0,0,this.dpr,0,0);this.landscape(background);this.base=image;this.backgroundKey=key;
  }
  c.setTransform(1,0,0,1,0,0);c.drawImage(this.base,0,0);c.setTransform(this.dpr,0,0,this.dpr,0,0);
  this.markers=[];const home=placeForWorld(this.world),world=this.level==='world';
  const scale=world ? .48 : Math.max(.73,Math.min(1.45,Math.sqrt(this.camera.zoom/1.65)));
  // Important places paint last, with labels reserved first below.
  const places=this.places().sort((a,b)=>Number(a.id==='roma')-Number(b.id==='roma'));
  this.towns=this.layoutTowns(c);
  this.routesDrawn=new Map();this.routeLabels=[];this.townNames=[];
  if(this.level==='region'&&this.profile)this.neighbourRoutes(c,new Set(places.map(p=>p.name)));
  for(const place of places){
   const p=this.project(place.lon,place.lat);if(p.x<-70||p.x>this.width+70||p.y<-50||p.y>this.height+50)continue;
   const selected=this.selected===place.id,isHome=home?.id===place.id;
   const marker={...p,place,hitWidth:(place.id==='roma'?112:72)*scale,hitHeight:58*scale};
   if(selected||isHome){c.save();c.strokeStyle=selected?'#fff0b6':'#862e23';c.lineWidth=selected?2:1.5;c.beginPath();c.ellipse(p.x,p.y+9*scale,marker.hitWidth/2+5,marker.hitHeight/2,0,0,Math.PI*2);c.stroke();c.restore();}
   if(this.painter){const size=place.id==='roma'||place.id==='carthage'?3:place.id==='ostia'?1:world?1:2;drawMiniature(c,miniature('city'+size,this.cultureAt(place.id)),p.x,p.y+7*scale,(size===3?124:size===2?88:76)*scale*(world?1.4:1)*(this.width<600?.74:1)/[0,62,82,116][size]);}
   else if(this.imagesReady)c.drawImage(this.sprite(place.id),p.x-90*scale,p.y-65*scale,180*scale,132*scale);
   this.markers.push(marker);
  }
  for(const name of this.townNames)mapName(c,name,...this.towns.at.get(name),{size:13,spacing:1,color:'#303c2a',alpha:.95});
  // One collision table for towns, armies, territorial names and seas.
  const score=m=>(m.place.id===this.selected?16:0)+(m.place.id===home?.id?8:0)+(m.place.id==='roma'?4:m.place.id==='ostia'?3:0);
  this.taken=[...this.routeLabels,...(this.landNames??[]),...this.towns.boxes.slice(2)];
  // Read the responsive HUD at draw time. At small widths the picker can
  // cover most of the north coast, even with all settlement names separated.
  const controls=controlBoxes(),plate=cartoucheBox(c,railEnd()+22,96,...this.sheetTitle());this.taken.push(...controls);
  // Where the map switch or the place picker would lie over it, the sheet goes without its title: the picker names it already.
  const clear=box=>!controls.some(b=>overlaps(b,box))&&!!this.taken.push(box);this.plate=clear(plate)?plate:null;
  const media=q=>!!globalThis.matchMedia?.(q).matches;this.room=media(PHONE)?UPRIGHT:media(LYING)?SIDEWAYS:media('(max-width:1000px)')?TABLET:DESK;
  const rose=this.room.rose(this.height);this.rose=clear([this.width-97,rose-44,this.width-30,rose+34])?rose:0;
  for(const m of this.markers)this.taken.push([m.x-m.hitWidth/2,m.y-m.hitHeight/2,m.x+m.hitWidth/2,m.y+m.hitHeight/2]);
  for(const m of [...this.markers].sort((a,b)=>score(b)-score(a))){
   c.font=`${score(m)?'bold ':''}${world?12:m.place.id==='roma'?19:15}px Ager Serif, Palatino, Georgia`;
   const box=labelSpot(m,c.measureText(m.place.name).width+12,this.taken,this.width,this.height,!!score(m));
   if(!box)continue;
   const cx=box.x+box.w/2;
   if(Math.hypot(cx-m.x,box.y+11-m.y)>m.hitHeight/2+22){
    c.beginPath();c.moveTo(m.x,m.y);c.lineTo(cx,box.y+11);
    c.strokeStyle='#f5deb8cc';c.lineWidth=3;c.stroke();c.strokeStyle='#493b2e';c.lineWidth=1;c.stroke();
   }
   c.textAlign='center';c.lineJoin='round';c.strokeStyle='#eee5c9';c.lineWidth=4;c.strokeText(m.place.name,cx,box.y+16);c.fillStyle='#303c2a';c.fillText(m.place.name,cx,box.y+16);m.labelBox=box;
  }
  this.shownCargo=new Set(cargo.ships.map(s=>'grain-'+s.id));
  for(const shipment of cargo.ships){const p=this.project(shipment.lon,shipment.lat);this.vessel(c,p.x,p.y,shipment.held?0:time);
   const s=this.world.shipments.find(s=>s.id===shipment.id);
   this.name(c,s.quantity+' grain · '+(shipment.held?'held':Math.max(0,s.arrival-this.world.day)+' d'),p.x,p.y+22,{size:12,spacing:.3,color:'#273f53',alpha:1});
  }
  this.ventures(c,home);this.roadTravellers(c,home);
  this.troubles(c);this.strategic(c);
  this.furniture(c);this.dirty=false;this.lastDraw=time;
 }
 vessel(c,x,y,time){
  const bob=this.reducedMotion?0:Math.sin(time/800)*1.5;
  if(!this.miniature(c,'ship',x,y+bob,false))super.vessel(c,x,y,time);
 }
 // A single illustrated plate supplies four silhouettes. Keep the compact
 // marks when zoomed out so large movements do not bury place names.
 miniature(c,kind,x,y,left){
  if(this.painter){
   const [name,metres]={cargo:['wagon',9],caravan:['pack',8],ship:['merchantman',27],fleet:['fleet',42],soldiers:['legion',10],army:['legion',10],envoy:['rider',4],voters:['walkers',9]}[kind]??[];
   if(!name)return false;
   drawMiniature(c,miniature(name),x,y+4,Math.min(74,30+this.camera.zoom*9)*(kind==='envoy'?.6:1)/metres,left);return true;
  }
  const sheet=this.images.wayfarers;
  const cell={cargo:0,caravan:0,ship:1,fleet:1,soldiers:2,army:2,envoy:3}[kind];
  if(!sheet?.naturalWidth||cell===undefined||this.camera.zoom<1.5)return false;
  const width=Math.min(78,24+this.camera.zoom*10);
  c.save();
  c.translate(x,y);
  c.scale(left?-1:1,1);
  c.shadowBlur=3;c.shadowColor='#fff7da';
  c.drawImage(sheet,cell%2*400,cell>=2?400:0,400,400,-width/2,-width*.59,width,width);
  c.restore();
  return true;
 }
 // Armies, fleets and threats of the year (Towns & trades v4): a pennant, a sail or a warning mark.
 strategic(c){
  for(const m of strategicMarkers(this.world)){
   let p=this.project(m.lon,m.lat);
   if(m.kind==='threat'&&this.world.options.information!=='strict'){
    const threat=this.world.settlement.world.threats[0],home=placeForWorld(this.world);
    if(threat&&home){
     const days=threat.arrives-this.world.day;
     const route=this.routesDrawn.get(threat.from+'/road')??[this.project(home.lon,home.lat),p];
     p=travelPoint(route,Math.min(1,Math.max(0,days-(this.dayFraction||0))/30));
     m.label+=' · '+days+' d';
     m.kind=threat.from==='sea'?'fleet':'army';
    }
   }
   if(p.x<-40||p.x>this.width+40||p.y<-40||p.y>this.height+40)continue;
   c.save();c.translate(p.x,p.y);c.lineWidth=1.5;c.strokeStyle='#2b1d14';
   if(this.miniature(c,m.kind,0,-6,false)){
    c.translate(0,5);
   }else if(m.kind==='army'){c.fillStyle='#8e2a1e';c.beginPath();c.moveTo(0,8);c.lineTo(0,-16);c.stroke();c.beginPath();c.moveTo(0,-16);c.lineTo(14,-11);c.lineTo(0,-6);c.closePath();c.fill();c.stroke();}
   else if(m.kind==='fleet'){c.fillStyle='#3b2a20';c.beginPath();c.moveTo(-11,2);c.lineTo(11,2);c.lineTo(7,7);c.lineTo(-7,7);c.closePath();c.fill();c.fillStyle='#b8402c';c.beginPath();c.moveTo(0,0);c.lineTo(0,-15);c.lineTo(9,-3);c.closePath();c.fill();c.stroke();}
   else{c.fillStyle='#c4462f';c.beginPath();c.moveTo(0,-14);c.lineTo(12,7);c.lineTo(-12,7);c.closePath();c.fill();c.stroke();c.fillStyle='#fff3dc';c.fillRect(-1.2,-7,2.4,8);c.fillRect(-1.2,3,2.4,2.4);}
   c.restore();
   this.name(c,m.label,p.x,p.y+22,{size:12,spacing:.3,color:'#5a1f15',alpha:1});

  }
 }
 /** Neighbours in trouble: smoke over a town besieged or taken, and the word for it under its name. */
 troubles(c){
  for(const [i,n] of (this.world.peers?this.world.neighbors:[]).entries()){
   const state=stateOf(this.world,i),at=PLACE_COORDINATES[n.name];if(!at||!['siege','taken','hungry'].includes(state))continue;
   const p=this.project(...at);if(p.x<-40||p.x>this.width+40||p.y<-40||p.y>this.height+40)continue;
   if(state!=='hungry')for(let k=0;k<7;k++){c.beginPath();c.arc(p.x+3+k*3.2,p.y-9-k*6,3+k*1.7,0,7);c.fillStyle=`rgba(58,50,46,${.62-k*.075})`;c.fill();}
   this.name(c,{siege:'besieged',taken:'in enemy hands',hungry:'hungry'}[state],p.x,p.y+45,{size:12,spacing:.3,color:'#8e2a1e',alpha:1});
  }
 }
 era(){return politicalEra((this.world?.startYearBCE||240)-Math.floor((this.world?.day||0)/360));}
 /** The powers of the era, washed over the land (each realm replaces what lies beneath it) with dashed frontiers. Runs inside the land clip. */
 politics(c){
  const era=this.era(),layer=document.createElement('canvas');layer.width=Math.round(this.width*this.dpr);layer.height=Math.round(this.height*this.dpr);const p=layer.getContext('2d');p.scale(this.dpr,this.dpr);
  // Frontiers follow ridges and rivers, not rulers: each traced edge is broken into a wandering line, the same for both neighbours.
  const rough=(this.frontiers??=new Map()).get(era)??this.frontiers.set(era,new Map(era.realms.map(r=>[r,r.polys.map(poly=>roughRing(poly,.3,.11))]))).get(era);
  const shape=(ctx,r)=>{ctx.beginPath();for(const poly of rough.get(r))this.paths(ctx,{type:'Polygon',coordinates:[poly]});};
  for(const r of era.realms){shape(p,r);p.globalCompositeOperation='destination-out';p.fill();p.globalCompositeOperation='source-over';p.fillStyle=POWER_STYLE[r.kind].fill;p.fill();}
  c.save();c.globalAlpha=this.painter?.25:.44;c.drawImage(layer,0,0,this.width,this.height);c.globalAlpha=.8;c.setLineDash([6,3]);c.lineWidth=1.2;
  for(const r of era.realms){shape(c,r);c.strokeStyle=POWER_STYLE[r.kind].ink;c.stroke();}
  c.restore();
 }
 /** The town's ventures under way: a dashed track to the market and a marker where the carrier is now, outbound or homeward. */
 ventures(c,home){
  const w=this.world,r=w?.settlement?.realm;if(!r||!home)return;
  for(const v of r.voyages){
   const m=marketOf(w,v.market),at=PLACE_COORDINATES[m.name]??m.at;if(!at)continue;
   // A voyage follows the sea lanes round capes and through straits; a caravan or a coasting trip is drawn straight.
   const harbour=townOf(w.options.scenario)?.harbour,course=(m.distant&&harbour?seaRoute(harbour,m):[[home.lon,home.lat],at]).map(([lon,lat])=>this.project(lon,lat)),a=course[0],b=course.at(-1);
   if(Math.hypot(b.x-a.x,b.y-a.y)<24)continue;
   const legs=course.slice(1).map((p,i)=>Math.hypot(p.x-course[i].x,p.y-course[i].y)),whole=legs.reduce((n,d)=>n+d,0);
   const days=2*(passage(w,v.market,v.mode)??10)+2,left=Math.max(0,v.returns-w.day),f=1-(left-(this.dayFraction||0))/days,k=f<.5?f*2:(1-f)*2,label=`${f<.5?'→':'←'} ${m.name} · ${left} d`;
   let run=k*whole,i=0;while(i<legs.length-1&&run>legs[i])run-=legs[i++];
   const x=course[i].x+(course[i+1].x-course[i].x)*run/(legs[i]||1),y=course[i].y+(course[i+1].y-course[i].y)*run/(legs[i]||1);
   c.save();c.setLineDash([6,5]);c.strokeStyle='#6e1f16cc';c.lineWidth=1.6;c.lineJoin='round';c.beginPath();course.forEach((p,j)=>j?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.stroke();c.setLineDash([]);
   if(this.miniature(c,v.mode==='road'?'caravan':'ship',x,y,(b.x<a.x)===(f<.5)))c.translate(0,21);
   else {c.fillStyle=v.mode==='road'?'#e9d29a':'#f3e7c6';c.strokeStyle='#6e1f16';c.lineWidth=2;c.beginPath();c.arc(x,y,7,0,7);c.fill();c.stroke();}
   c.restore();this.name(c,label,x,y+24,{size:12,spacing:.3,color:'#3c2d1c',alpha:1});
  }
 }
 /** Messengers, voters, the levy and carts of grain on the roads: a figure on the line to where they are bound, nearer as their days say. */
 roadTravellers(c,home){
  const w=this.world;if(!w||!home)return;
  const from=this.project(home.lon,home.lat);
  for(const t of travellers(w)){
   if(t.id.startsWith('voyage-')||this.shownCargo.has(t.id))continue;
   const at=t.to.rome?PLACE_COORDINATES.Roma:t.to.neighbor!==undefined?PLACE_COORDINATES[w.neighbors[t.to.neighbor]?.name]:null;if(!at)continue;
   const to=this.project(...at),course=this.routesDrawn.get(t.to.neighbor+'/'+t.mode);
   const k=Math.min(1,Math.max(0,t.k+(t.out?1:-1)*(this.dayFraction||0)/Math.max(1,t.span)));
   const {x,y}=travelPoint(course??[from,to],k),label=`${t.out?'→':'←'} ${t.label} · ${Math.max(0,t.left)} d`;
   if(Math.hypot(to.x-from.x,to.y-from.y)<24)continue;
   c.save();c.setLineDash([3,4]);c.strokeStyle='#3c2d1c99';c.lineWidth=1.4;if(!course){c.beginPath();c.moveTo(from.x,from.y);c.lineTo(x,y);c.stroke();}c.setLineDash([]);
   if(this.miniature(c,t.kind,x,y,(to.x<from.x)===t.out))c.translate(0,21);
   else {c.fillStyle=t.kind==='soldiers'?'#a5483a':t.kind==='voters'?'#efe9da':t.kind==='envoy'?'#d9b25a':'#e9d29a';c.strokeStyle='#3c2d1c';c.lineWidth=2;c.beginPath();c.moveTo(x,y-8);c.lineTo(x+7,y);c.lineTo(x,y+8);c.lineTo(x-7,y);c.closePath();c.fill();c.stroke();}
   c.restore();this.name(c,label,x,y+24,{size:12,spacing:.3,color:'#3c2d1c',alpha:1});
  }
 }
 /** What the sheet shows, and of what year. */
 sheetTitle(){
  const world=this.level==='world',year=(this.world?.startYearBCE||240)-Math.floor((this.world?.day||0)/360);
  return [world?this.era().label:`Territory of ${placeForWorld(this.world)?.name??'the town'}`,`${year} BCE · ${world?'powers and frontiers':'relief, woods, rivers and roads'}`];
 }
 furniture(c){
  const world=this.level==='world';
  const seas=world?WORLD_SEAS:this.profile?this.profile.seas.map(([name,lon,lat])=>[name,lon,lat,17,0]):[['Mare Tyrrhenum',11.96,41.59,17,0]];
  const z=world?Math.sqrt(this.camera.zoom/1.4):1;
  if(world)for(const r of this.era().realms){
   if(this.markers.some(m=>m.labelBox&&m.place.name===r.name))continue;
   const p=this.project(...r.at);
   if(p.x>40&&p.x<this.width-40&&p.y>60&&p.y<this.height-40)this.name(c,r.name,p.x,p.y,{size:Math.round(13*z),spacing:2.2*z,...(this.painter?{color:'#fff3d6',halo:'#241a10d9',alpha:1}:{color:POWER_STYLE[r.kind].ink,alpha:.92})});
  }
  for(const [name,lon,lat,size,angle] of seas){const p=this.project(lon,lat);if(p.x>90&&p.x<this.width-90&&p.y>80&&p.y<this.height-80)this.name(c,name,p.x,p.y,{size:Math.round(size*z),spacing:5*z,angle,color:'#e9f0e0',halo:'#2a4b5600',alpha:.72});}
  if(!world&&this.profile){for(const [name,lon,lat] of this.profile.riverNames){const p=this.project(lon,lat);this.name(c,name,p.x,p.y,{size:12,spacing:1.5,color:'#24566a',alpha:.95});}}
  if(this.plate)cartouche(c,this.plate[0],this.plate[1],...this.sheetTitle());
  if(this.rose)compassRose(c,this.width-64,this.rose,32);
  const a=this.project(12,42),b=this.project(12,42+10/111.32),{scale,credits}=this.room,[x,up,align,wide]=credits(this.width);scaleBar(c,scale[0],this.height-scale[1],Math.abs(a.y-b.y)/10);
  c.save();c.font='10px Ager Serif, Palatino, Georgia';c.fillStyle='#fff0cb';c.textAlign=align;c.fillText(world?'Pleiades · Natural Earth · NASA · Mapzen · © OpenStreetMap':'Pleiades · Natural Earth · © OSM · Mapzen / Copernicus · GeoNames · Itiner-e',x,this.height-up,wide);c.restore();
 }
 destroy(){
  if(this.destroyed)return;for(const image of Object.values(this.images||{})){image.onload=null;image.onerror=null;}
  super.destroy();this.sprites?.clear();this.terrain=null;this.images={};
 }
}
