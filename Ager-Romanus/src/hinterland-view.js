import { translate } from './localization.js';
import {CountryRelief} from './country-relief.js';
import {miniature,drawMiniature} from './map-studio.js';
import {TERRITORY_LAND} from './atlas-data.js';
import {pixelDensity} from './scene-scale.js';
import {upper} from './kernel.js';
import {foeOf} from './settlement-world.js';
import {peoplesOf} from './towns.js';

import {cityEncounter} from './encounter.js';
import {ruralAsset} from './hinterland-art.js';
import {hinterlandModel,estateLane} from './hinterland-model.js';
import {hinterlandActions} from './hinterland-ui.js';
import {noise} from './scene-model.js';
import {reliefImage,fbm} from './cartography.js';
import {ANCIENT_SEA,MARSHES,ancientWater,marshAt,inRing} from './ancient-coast.js';
import {RURAL_WIDTH,RURAL_HEIGHT} from './hinterland-geo.js';
import {roughRing} from './landscape-edges.js';
import {controlBoxes,railEnd} from './map-chrome.js';
import {townExtent,townMask,townWalls,wallPieces} from './town-circuit.js';
import {estateScene,hamletSummary,ruralCulture} from './hinterland-detail.js';
import {drawRuralBuilding} from './rural-architecture.js';
import {drawRuralWorkers,drawRuralCart,upright,FORESHORTENED} from './rural-life.js';
import {roadLines,roadNear} from './roman-roads.js';
import {ruralTravellers,ruralFreight,ruralRoadRoute,ruralRoutePoint} from './rural-journeys.js';
// The ground is drawn foreshortened. What stands on it, and every name, is drawn upright at its own foot.
const lettering=(c,method,text,x,y)=>upright(c,x,y,()=>c[method](translate(text),0,0));
const standing=(c,draw)=>(x,y,...rest)=>upright(c,x,y,()=>draw(0,0,...rest));
const ORCHARD=/olive|fruit|vine|grape/;

const wealth=e=>Number(String(e.owner).replace(/\D/g,''))%4||0;
const inside=(x,y,p)=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;};
export class HinterlandView{
 constructor(canvas,{onSelect=()=>{},onCommand=()=>{}}={}){
  this.canvas=canvas;this.ctx=canvas.getContext('2d');this.onSelect=onSelect;this.onCommand=onCommand;this.visible=true;this.zoom=1;this.center={x:590,y:450};this.selection=null;this.events={};this.destroyed=false;
  const listen=(k,f)=>{this.events[k]=f;canvas.addEventListener(k,f);};
  listen('pointerdown',e=>{this.down={x:e.clientX,y:e.clientY,cx:this.center.x,cy:this.center.y};canvas.setPointerCapture?.(e.pointerId);});
  listen('pointermove',e=>{if(!this.down){const r=canvas.getBoundingClientRect(),p=this.unproject(e.clientX-r.left,e.clientY-r.top);this.hover=this.hitEntity(p);if(canvas.style)canvas.style.cursor=this.hover?'pointer':'grab';this.draw();return;}this.center.x=this.down.cx-(e.clientX-this.down.x)/this.scale;this.center.y=this.down.cy-(e.clientY-this.down.y)/(.72*this.scale);if(canvas.style)canvas.style.cursor='grabbing';this.draw();});
  listen('pointerup',e=>{if(!this.down)return;const moved=Math.hypot(e.clientX-this.down.x,e.clientY-this.down.y);this.down=null;if(this.photoMode||moved>6)return;const r=canvas.getBoundingClientRect(),p=this.unproject(e.clientX-r.left,e.clientY-r.top),h=this.model?.hamlets.find(h=>Math.hypot(p.x-h.x,(p.y-h.y)*.72)<30/this.scale),estate=this.model?.estates.find(a=>inside(p.x,p.y,a.polygon));const village=this.villages?.find(v=>Math.hypot(p.x-v.x,(p.y-v.y)*.72)<48/this.scale);if(village){this.onSelect({kind:'people',id:village.people});return;}const s=h?{kind:'hamlet',id:h.id}:estate?{kind:'estate',id:estate.id}:null;if(s){this.selection=s;this.onSelect({...s});this.draw();}});
  listen('pointercancel',()=>this.down=null);
  listen('wheel',e=>{e.preventDefault();this.zoomBy(e.deltaY>0?.9:1.1);});
  canvas.tabIndex=0;canvas.setAttribute?.('aria-label','Countryside. Arrow keys explore holdings; H explores hamlets; plus and minus zoom; Home resets the map.');
  listen('pointerleave',()=>{this.hover=null;this.draw();});
  listen('keydown',e=>{if(this.photoMode||!this.model)return;const key=e.key;if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','h','H'].includes(key)){e.preventDefault();const kind=key.toLowerCase()==='h'?'hamlet':this.selection?.kind==='hamlet'?'hamlet':'estate',list=kind==='hamlet'?this.model.hamlets:this.model.estates;if(!list.length)return;const index=list.findIndex(a=>a.id===this.selection?.id),step=key==='ArrowLeft'||key==='ArrowUp'?-1:1,entity=list[(index+step+list.length)%list.length],selection={kind,id:entity.id};this.focusEntity(selection);this.onSelect({...selection});}else if(['+','=','-','Home'].includes(key)){e.preventDefault();key==='Home'?this.resetCamera():this.zoomBy(key==='-'?.9:1.1);}});
  this.images={};
  canvas.style&&(canvas.style.touchAction='none');this.resize();
 }
 loadArt(region){if(typeof Image==='undefined'||this.artRegion===region)return;this.artRegion=region;for(const key of ['estate','cottage','villa','hamlet','sanctuary','cart']){const image=new Image();this.images[key]=image;image.onload=()=>{if(!this.destroyed)this.draw();};image.src=ruralAsset(key,region);}}
 setWorld(w){if(this.destroyed)return;if(this.clockDay!==w.day){this.dayFraction=0;this.clockDay=w.day;}this.world=w;this.model=hinterlandModel(w);this.loadArt(this.model.region.id);const key=this.model.geo?.place.id??null;if(key!==this.cameraKey){this.cameraKey=key;this.resetCamera();}else this.draw();}
 setVisible(v){this.visible=!!v;this.relief?.show(this);if(v)this.draw();}
 setReducedMotion(v){this.reducedMotion=!!v;this.draw();}
 // The host supplies its simulation-day budget. No wall clock or private RAF.
 setPresentationTime({dayFraction=0,paused=false,reducedMotion=this.reducedMotion}={}){
  const old=this.presentationDay;this.paused=!!paused;this.reducedMotion=!!reducedMotion;
  if(!this.paused&&!this.reducedMotion)this.dayFraction=Number.isFinite(dayFraction)?Math.max(0,Math.min(.999999,dayFraction)):0;
  if(this.presentationDay!==old)this.draw(true);
 }
 get presentationDay(){return (this.world?.day??0)+(this.reducedMotion?0:this.dayFraction??0);}
 /** What is known of the named road under a point of the canvas, a line each, or null. */
 roadAt(x,y){const p=this.unproject(x,y),road=roadNear(this.model?.geo?.named??[],p.x,p.y,11/this.scale,.72);return road&&roadLines(road);}
 hitEntity(p){const h=this.model?.hamlets.find(h=>Math.hypot(p.x-h.x,(p.y-h.y)*.72)<36/this.scale);if(h)return {kind:'hamlet',id:h.id};const e=this.model?.estates.find(e=>inside(p.x,p.y,e.polygon));return e?{kind:'estate',id:e.id}:null;}
 resize(width=this.canvas.clientWidth||1100,height=this.canvas.clientHeight||760){if(this.destroyed)return;this.width=Math.max(1,width);this.height=Math.max(1,height);const dpr=pixelDensity(this.width,this.height,globalThis.devicePixelRatio,this.density?.()??'map');this.dpr=dpr;this.canvas.width=Math.round(width*dpr);this.canvas.height=Math.round(height*dpr);this.draw();}
 get originY(){return this.width<600?this.height*.38:this.height/2+65;}
 // A tall screen shows the sheet from edge to edge of its height, not a strip of it with nothing above and below.
 get tall(){return this.height>this.width;}
 get scale(){return Math.max(.08,Math.min(this.width/1100,Math.max(180,this.height-170)/590),this.tall?this.height/(.72*RURAL_HEIGHT):0)*this.zoom;}
 /** Keeps the edges of the sheet outside a tall screen. */
 hold(){
  const {width,height}=this.model.geo?{width:RURAL_WIDTH,height:RURAL_HEIGHT}:this.model.extent;
  const s=this.scale,x=this.width/2/s,up=this.originY/(.72*s),down=(this.height-this.originY)/(.72*s),between=(v,a,b)=>a>b?(a+b)/2:Math.max(a,Math.min(b,v));
  this.center={x:between(this.center.x,x,width-x),y:between(this.center.y,up,height-down)};
 }
 reliefHeight(x,y){return this.relief?.at&&this.model?this.relief.at(x,y)*Math.sqrt(1-.72*.72):0;}
 project(x,y){return {x:(x-this.center.x)*this.scale+this.width/2,y:((y-this.center.y)*.72-this.reliefHeight(x,y))*this.scale+this.originY};}
 unproject(x,y){
  const u=(x-this.width/2)/this.scale+this.center.x,z=(y-this.originY)/(.72*this.scale)+this.center.y;
  let v=z;
  if(this.relief)for(let i=0;i<6;i++)v=z+this.reliefHeight(u,v)/.72;
  return {x:u,y:v};
 }
 toggleRelief(){
  if(this.relief){this.relief.dispose();this.relief=null;}
  else if(this.model)this.relief=new CountryRelief();
  this.draw();
  return !!this.relief;
 }
 zoomBy(f){if(f>1&&this.zoom>=4&&this.crossScale?.())return;this.zoom=Math.max(this.tall?1:.6,Math.min(4,this.zoom*f));this.draw();}
 resetCamera(){const town=this.model?.geo?.town;this.zoom=this.tall&&town?1.15:this.width<600?2.5:town?.95:1.15;this.center=town?{x:town.x,y:town.y-40}:this.width<600?{x:240,y:270}:{x:590,y:450};this.draw();}
 screenForEntity(selection,id){if(typeof selection==='string')selection={kind:selection,id};const e=(selection?.kind==='hamlet'?this.model?.hamlets:this.model?.estates)?.find(e=>e.id===selection?.id);return e?this.project(e.x,e.y):null;}
 focusTraveller(id){const point=this.partyPositions?.get(id);if(!point)return false;this.center={...point};this.zoom=Math.max(this.zoom,1.35);this.draw();return true;}
 focusThreat(id){const point=this.threatPositions?.get(id);if(!point)return false;this.center={x:point.x,y:point.y};this.zoom=Math.max(this.zoom,this.width<600?2.5:1.6);this.draw();return true;}
 focusEntity(selection,id){if(typeof selection==='string')selection={kind:selection,id};const e=(selection?.kind==='hamlet'?this.model?.hamlets:this.model?.estates)?.find(e=>e.id===selection?.id);if(!e)return false;this.center={x:e.x,y:e.y};this.zoom=Math.max(this.zoom,this.width<600?3:selection.kind==='estate'?2:1.6);this.selection={...selection};this.draw();return true;}
 getViewContext(){return {kind:'hinterland',renderer:this.relief?'webgl':'canvas2d',zoom:this.zoom,center:{...this.center},selection:this.selection?{...this.selection}:null,estateCount:this.model?.estates.length??0,hamletCount:this.model?.hamlets.length??0,georeferenced:!!this.model?.geo,visible:this.visible,architectureCulture:ruralCulture(this.world),workerCount:this.workerCount??0,presentationDay:this.presentationDay,paused:!!this.paused,reducedMotion:!!this.reducedMotion};}
 dispatchAction(id){const a=hinterlandActions(this.world,this.selection).find(a=>a.id===id);if(!a?.enabled)return false;for(const command of a.commands??[a.command])this.onCommand({...command});return true;}
 destroy(){this.relief?.dispose();for(const [k,f]of Object.entries(this.events))this.canvas.removeEventListener(k,f);this.events={};this.world=null;this.model=null;this.destroyed=true;}
 // A holding's drawn boundary: surveyed allotments keep their square with balks that wander a little; unsurveyed land wanders more.
 outlineOf(e,surveyed){const key=`${surveyed}/${e.polygon}`,held=(this.outlines??=new Map()).get(e.id);if(held?.key===key)return held.ring;const ring=roughRing(e.polygon,18,surveyed?2.6:7);this.outlines.set(e.id,{key,ring});return ring;}
 // The real land around the town: sea, relief, ancient waters, rivers, roads and woods.
 drawGeography(c,geo,{tree,pine,cypress,line}){
  const key=geo.place.id;
  if(this.geoKey!==key){
   this.geoKey=key;
   this.geoRelief=reliefImage({bounds:geo.bounds,features:TERRITORY_LAND,width:900,elevation:geo.elevation,shade:geo.inDem?2.4:1.6,water:ancientWater,fade:false});
   const {unproject,cell,town}=geo,inside=(x,y,p)=>p&&inRing(x,y,p);
   this.geoWoods=[];
   for(let y=30;y<RURAL_HEIGHT;y+=24)for(let x=20;x<RURAL_WIDTH;x+=24){
    const jx=x+(noise(x,y)-.5)*18,jy=y+(noise(y,x)-.5)*18,[lon,lat]=unproject(jx,jy);
    if(Math.hypot(jx-town.x,jy-town.y)<cell*1.25||geo.cells.some(c=>Math.abs(c.x-jx)<cell*(.5+noise(y,x+7)*.2)&&Math.abs(c.y-jy)<cell*(.5+noise(x,y+3)*.2)||inside(jx,jy,c.polygon))||!geo.onLand(lon,lat)||marshAt(lon,lat))continue;
    const h=geo.elevation(lon,lat),wooded=fbm(lon*160,lat*160,23,4)+Math.min(.25,h/1600);
    if(wooded>.6)this.geoWoods.push([jx,jy,noise(Math.round(jx),Math.round(jy))]);
   }
   this.geoWoods.sort((a,b)=>a[1]-b[1]);
  }
  const sea=c.createLinearGradient(0,0,0,RURAL_HEIGHT);sea.addColorStop(0,'#5f8c8c');sea.addColorStop(1,'#3d6b72');c.fillStyle=sea;c.fillRect(-400,-300,RURAL_WIDTH+800,RURAL_HEIGHT+600);
  c.save();c.strokeStyle='#d8e6dc22';c.lineWidth=1.2;for(let y=-300;y<RURAL_HEIGHT+300;y+=9){c.beginPath();c.moveTo(-400,y);for(let x=-400;x<=RURAL_WIDTH+400;x+=40)c.lineTo(x,y+Math.sin(x*.02+y)*2);c.stroke();}c.restore();
  c.imageSmoothingEnabled=true;c.drawImage(this.geoRelief.image,0,0,RURAL_WIDTH,RURAL_HEIGHT);
  for(const m of MARSHES){const ring=m.ring.map(([lon,lat])=>geo.project(lon,lat));if(!ring.some(([x,y])=>x>-200&&x<RURAL_WIDTH+200&&y>-200&&y<RURAL_HEIGHT+200))continue;
   c.beginPath();ring.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle='#6f907fcc';c.fill();c.save();c.clip();c.strokeStyle='#4f6b4a';c.lineWidth=1.6;
   for(let y=-200;y<RURAL_HEIGHT+200;y+=13)for(let x=-200+(y%26?6:0);x<RURAL_WIDTH+200;x+=17){c.beginPath();c.moveTo(x,y);c.lineTo(x-2,y-8);c.moveTo(x+3,y);c.lineTo(x+4,y-7);c.stroke();}
   c.restore();const [mx,my]=ring.reduce(([a,b],[x,y])=>[a+x/ring.length,b+y/ring.length],[0,0]);c.font='italic 15px Ager Serif, Palatino, Georgia';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#e9f0dfcc';lettering(c,'strokeText',m.name,mx,my);c.fillStyle='#24453a';lettering(c,'fillText',m.name,mx,my);}
  for(const r of geo.rivers){line(r,'#4b7f87',20);line(r,'#6aa2a6',12);}
  for(const r of geo.roads){line(r,'#6d6450',13);line(r,'#b8ab8c',8);line(r,'#8d826a',1.4,[3,9]);}
  for(const t of geo.tracks){line(t,'#7b7056',9);line(t,'#cdb88c',5);}
  for(const [x,y,k] of this.geoWoods)k<.16?pine(x,y,10+k*18):k<.26?cypress(x,y,7+k*9):tree(x,y,8+k*6);
  for(const s of ANCIENT_SEA){const p=s.shore.map(([lon,lat])=>geo.project(lon,lat)),mid=p[Math.floor(p.length/2)];if(mid[0]<0||mid[0]>RURAL_WIDTH||mid[1]<0||mid[1]>RURAL_HEIGHT)continue;line(p,'#f1e6c4aa',2,[8,6]);c.font='italic 14px Ager Serif, Palatino, Georgia';c.textAlign='left';c.fillStyle='#f1e6c4';lettering(c,'fillText','shore c. 200 BCE',mid[0]+12,mid[1]+30);}
 }
 // The town itself: wall circuit with towers, roofs and its name.
 drawTown(c,town,cell,house){
  const r=cell*.95,ring=Array.from({length:18},(_,k)=>{const a=k/18*Math.PI*2;return [town.x+Math.cos(a)*r*(1+.06*Math.sin(k*1.7)),town.y+Math.sin(a)*r*.86];});
  c.beginPath();ring.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle='#d2c29a';c.fill();c.strokeStyle='#8d7d5d';c.lineWidth=9;c.stroke();c.strokeStyle='#c9b78f';c.lineWidth=4;c.stroke();
  for(const [x,y] of ring.filter((_,k)=>k%3===0)){c.fillStyle='#a89772';c.fillRect(x-8,y-14,16,18);c.fillStyle='#d8c9a1';c.fillRect(x-8,y-18,16,5);}
  for(const [dx,dy,k] of [[-40,-24,.75],[2,-38,.85],[44,-20,.7],[-55,12,.7],[-12,4,1],[36,18,.75],[-28,40,.7],[18,44,.65]])house(town.x+dx,town.y+dy,k);
  c.font=`bold ${Math.min(22,28/this.scale)}px Ager Serif, Palatino, Georgia`;c.textAlign='center';c.lineWidth=5;c.strokeStyle='#f3e8c8';lettering(c,'strokeText',town.name,town.x,town.y-r*.86-16);c.fillStyle='#2f2416';lettering(c,'fillText',town.name,town.x,town.y-r*.86-16);
 }
 // The town as it stands, drawn at the size of the town's place on this map: the ground inside the circuit, its
 // streets, a roof for every house and a pale block for every public work, and the walls with their towers, all from
 // the town map, so the country shows the same plan and circuit as the city view.
 drawTownPlan(c,town,cell){
  const map=this.world?.map;if(!map)return false;
  const W=map.width,mask=townMask(map),extent=townExtent(map,this.world.geography?.placeId);if(!extent)return false;
  const [x0,y0,x1,y1]=extent;
  const span=Math.max(x1-x0,y1-y0)+3,k=cell*2.1/span,cx=(x0+x1+1)/2,cy=(y0+y1+1)/2,X=x=>town.x+(x-cx)*k,Y=y=>town.y+(y-cy)*k*.86;
  const inside=t=>t.x>=x0-1&&t.x<=x1+1&&t.y>=y0-1&&t.y<=y1+1;
  // The ground the town stands on, so a coastal town sits on its headland and never on the water.
  const rx=(x1-x0+4)*k*.56,ry=(y1-y0+4)*k*.5,ground=roughRing(Array.from({length:16},(_,i)=>[town.x+Math.cos(i*Math.PI/8)*rx,town.y+Math.sin(i*Math.PI/8)*ry]),24,5);
  c.beginPath();ground.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle='#a3a96e';c.fill();c.strokeStyle='#d9d2a6';c.lineWidth=4;c.stroke();
  c.fillStyle='#dccca3';for(let i=0;i<mask.length;i++)if(mask[i]){const x=i%W,y=(i-x)/W;c.fillRect(X(x)-.5,Y(y)-.5,k+1,k*.86+1);}
  for(const t of map.tiles){
   if(!inside(t)||t.terrain==='water')continue;
   const b=t.building,x=X(t.x),y=Y(t.y),h=k*.86;
   if(t.road&&mask[t.id]){c.fillStyle='#c4ad85';c.fillRect(x,y,k,h);}
   if(!b||b.progress<100||!mask[t.id])continue;
   const civic=['forum','temple','market','granary','basilica','capitolium','curia','baths','theatre'].includes(b.type),house=b.type==='housing';
   if(house||civic){
    // Pitched clay tiles, a lit front and a shaded return. Roof height follows the parcel.
    const lift=civic?.31:.18+Math.min(4,b.level??1)*.025;
    c.save();c.translate(x,y);c.scale(k,h);
    const face=(ink,...pts)=>{c.fillStyle=ink;c.beginPath();for(const [i,[u,v]] of pts.entries())i?c.lineTo(u,v):c.moveTo(u,v);c.closePath();c.fill()};
    face('#42311d44',[.12,.84],[.86,.97],[1.2,.69],[.67,.34]);
    c.fillStyle=civic?'#ffedbc':'#e5c28d';c.fillRect(.1,.8-lift,.62,lift);
    face('#8b6242',[.72,.8-lift],[.94,.57-lift],[.94,.57],[.72,.8]);
    face(civic?'#bf714a':'#94402e',[.04,.8-lift],[.76,.8-lift],[.99,.53-lift],[.28,.53-lift]);
    face(civic?'#f2cd88':'#dc8454',[.04,.8-lift],[.28,.53-lift],[.99,.53-lift],[.77,.68-lift],[.22,.68-lift]);
    c.fillStyle='#6b4836';for(const u of civic?[.2,.37,.54]:[.34])c.fillRect(u,.82-lift,.09,lift*.92);
    c.restore();continue;
   }
   c.fillStyle='#2f2a1c40';c.fillRect(x+k*.2,y+h*.25,k*.8,h*.8);
   c.fillStyle=house?'#b45a40':civic?'#f1e7cc':'#a39271';c.fillRect(x+k*.1,y+h*.1,k*.8,h*.8);
   c.fillStyle=house?'#d07a5a':civic?'#fff8e4':'#bcae8c';c.fillRect(x+k*.1,y+h*.1,k*.8,h*.32);
   c.strokeStyle=house?'#7d3a28':'#6f6044';c.lineWidth=1;c.strokeRect(x+k*.1,y+h*.1,k*.8,h*.8);
  }
  for(const {points,closed} of townWalls(map,this.world.geography?.placeId)){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(X(x),Y(y)):c.moveTo(X(x),Y(y)));if(closed)c.closePath();c.lineJoin='round';c.strokeStyle='#76654a';c.lineWidth=Math.max(4,k*.5);c.stroke();c.strokeStyle='#d3c196';c.lineWidth=Math.max(1.5,k*.2);c.stroke();}
  for(const p of wallPieces(map,{place:this.world.geography?.placeId}))if(p.kind==='tower'&&p.x>=x0-2&&p.x<=x1+3&&p.y>=y0-2&&p.y<=y1+3){const r=Math.max(3,k*.42);c.fillStyle='#7d6c4c';c.fillRect(X(p.x)-r,Y(p.y)-r*1.3,r*2,r*2.2);c.fillStyle='#dccb9f';c.fillRect(X(p.x)-r,Y(p.y)-r*1.3,r*2,r*.7);}
  const ty=Y(y0)-16;c.font=`bold ${Math.min(22,28/this.scale)}px Ager Serif, Palatino, Georgia`;c.textAlign='center';c.lineWidth=5;c.strokeStyle='#f3e8c8';lettering(c,'strokeText',town.name,town.x,ty);c.fillStyle='#2f2416';lettering(c,'fillText',town.name,town.x,ty);
  return true;
 }
 // Names share the sheet: a name takes the first of its spots (x, y, in map units) that no earlier name covers and
 // claims it; with nowhere free it keeps its first spot, or is left out when it can be spared.
 spot(c,text,spots,pad=10,spare=false){
  const half=c.measureText(translate(text)).width/2+pad,box=([x,y])=>[x-half,y-12,x+half,y+12],free=spots.find(s=>!this.inked.some(b=>b[0]<box(s)[2]&&b[2]>box(s)[0]&&b[1]<box(s)[3]&&b[3]>box(s)[1]))??(spare?null:spots[0]);
  if(free)this.inked.push(box(free));return free;
 }
 /**
  * Who is on the roads of the territory today: the town's messengers and caravans going out and coming home, a war band or
  * brigands closing in from the side they come by, a Roman column in a year of war, and the villages of the peoples who
  * live under the town's hand. Each is placed along the bearing of the neighbour it travels by, as far out as its days say.
  */
 drawTraffic(c,town){
  const w=this.world,geo=this.model.geo,reach=geo?geo.cell*4.6:430,bearing=i=>geo?.bearings?.[i]??i*Math.PI/2+Math.PI/4,at=(a,k)=>[town.x+Math.cos(a)*reach*k,town.y+Math.sin(a)*reach*k];
  const tag=(x,y,text,fill='#f3e7c6',ink='#3c2d1c')=>{c.font='600 13px "Ager Serif", Palatino, Georgia, serif';c.textAlign='center';const tw=c.measureText(translate(text)).width+16;[x,y]=this.spot(c,text,[0,28,-34,56,84,-62,112,-90].map(dy=>[x,y+21+dy]));y-=21;c.fillStyle=fill;c.strokeStyle='#6b5a3a';c.lineWidth=1.2;c.beginPath();c.roundRect(x-tw/2,y+7,tw,28,11);c.fill();c.stroke();c.fillStyle=ink;lettering(c,'fillText',text,x,y+26);};
  // Over the landscape everybody is one of the maps' little pictures, at the height of the ground he stands on.
  let turned=false;const up=(x,y)=>this.relief?y-this.reliefHeight(x,y)/FORESHORTENED:y;
  const mini=(name,metre)=>(x,y)=>upright(c,x,y,()=>drawMiniature(c,miniature(name,name==='village'?ruralCulture(w):undefined),0,0,metre*Math.max(1.35,1.25/this.scale),turned));
  const kit=this.relief?{rider:mini('rider',7),pack:mini('pack',6.4),legion:mini('legion',5.4),warband:mini('warband',5.4),pirates:mini('pirates',5.4),walkers:mini('walkers',5.6),merchantman:mini('merchantman',3),fleet:mini('fleet',2.1),village:mini('village',1.75),camp:mini('camp',3.6)}:null;
  const rider=kit?.rider??standing(c,(x,y,cloak)=>{c.fillStyle='#2f2a1c44';c.beginPath();c.ellipse(x+5,y+3,17,5,0,0,7);c.fill();c.fillStyle='#8f7355';c.beginPath();c.ellipse(x,y-9,14,7,0,0,7);c.fill();c.beginPath();c.ellipse(x+15,y-15,6,5,-.5,0,7);c.fill();c.fillRect(x+13,y-23,2,5);c.fillRect(x+17,y-23,2,5);for(const u of [-9,-4,6,10])c.fillRect(x+u,y-5,2.4,9);c.fillStyle=cloak;c.fillRect(x-4,y-25,8,14);c.fillStyle='#b9946b';c.beginPath();c.arc(x,y-29,4.2,0,7);c.fill();c.fillStyle='#4a3a2a';c.beginPath();c.arc(x,y-30.5,4.2,Math.PI,0);c.fill();});
  const pack=kit?.pack??standing(c,(x,y)=>{c.fillStyle='#2f2a1c44';c.beginPath();c.ellipse(x+5,y+3,17,5,0,0,7);c.fill();c.fillStyle='#a08663';c.beginPath();c.ellipse(x,y-9,13,6.5,0,0,7);c.fill();c.beginPath();c.ellipse(x+14,y-14,5.5,4.5,-.5,0,7);c.fill();for(const u of [-9,-4,6,10])c.fillRect(x+u,y-5,2.4,9);c.fillStyle='#d9c898';c.beginPath();c.ellipse(x-1,y-16,9,5,0,0,7);c.fill();c.strokeStyle='#6f5236';c.lineWidth=1;c.beginPath();c.moveTo(x-1,y-21);c.lineTo(x-1,y-4);c.stroke();});
  const spearmen=kit?(x,y,n,tunic)=>(tunic==='#a5483a'?kit.legion:tunic==='#6a5a4a'?kit.pirates:kit.warband)(x,y):standing(c,(x,y,n,tunic,shield)=>{for(let i=0;i<n;i++){const u=x+(i%4-1.5)*11+(Math.floor(i/4)%2)*5,v=y+Math.floor(i/4)*9;c.fillStyle='#2f2a1c33';c.beginPath();c.ellipse(u+3,v+2,6,2,0,0,7);c.fill();c.fillStyle=tunic;c.fillRect(u-3,v-13,6,10);c.fillStyle='#b9946b';c.beginPath();c.arc(u,v-16,3,0,7);c.fill();c.fillStyle=shield;c.beginPath();c.ellipse(u-4,v-8,3,5,0,0,7);c.fill();c.strokeStyle='#5c5040';c.lineWidth=1;c.beginPath();c.moveTo(u+4,v-2);c.lineTo(u+4,v-24);c.stroke();}});
  // Villages of subject and allied peoples, and the camps of armies, out along the road they live by, on the first dry ground to either side of it.
  const realm=w.settlement?.realm,peoples=peoplesOf(w.options);
  this.villages=[];
  for(const [i,p] of peoples.entries()){
   if(!realm?.peoples[i]?.strength||!p.subject&&p.from==='sea')continue;
   const distance=p.subject?.72:.94,[px,py]=p.at&&geo?geo.project(...p.at):[],side=p.at&&geo?Math.atan2(py-town.y,px-town.x):bearing(p.from);
   const site=[.22,-.22,.5,-.5,.8,-.8].map(turn=>at(side+turn,distance)).find(([px,py])=>{if(!geo)return true;const [lon,lat]=geo.unproject(px,py);return geo.onLand(lon,lat)&&!marshAt(lon,lat);});
   if(!site&&!p.subject)continue;
   const [x,plain]=site??at(side+.22,distance),y=up(x,plain),stance=realm.peoples[i].stance,angry=stance==='hostile';
   const culture=ruralCulture(w);
   if(kit)(p.party?kit.camp:kit.village)(x,y);else if(p.party)spearmen(x,y,8,'#6a5a4a','#8a3a2a');else for(const [dx,dy,k] of [[-26,4,.5],[4,-10,.6],[30,8,.45]])upright(c,x+dx,y+dy,()=>drawRuralBuilding(c,0,0,{culture,rank:0,scale:k}));
   if(angry){c.fillStyle='#8a2f22';c.beginPath();c.moveTo(x+44,y-34);c.lineTo(x+62,y-28);c.lineTo(x+44,y-22);c.closePath();c.fill();c.fillRect(x+43,y-34,2,30);}
   const temper=realm.peoples[i].temper;
   const standing=p.subject?(angry?'risen':temper>=70?'loyal':temper<30?'sullen':'quiet'):({hostile:'at war',ally:'allied',tributary:'pays tribute',friendly:'at peace',truce:p.party?'keeping quiet':'truce'})[stance];
   tag(x,y+18,`${upper(p.name)} · ${standing}${realm.peoples[i].client?' · your guest-friends':''}`,angry?'#e9c8b8':p.subject&&temper<30?'#ecdcc0':'#e6ecd2');this.villages.push({people:i,x,y:plain,name:p.name});
  }
  // Everyone the town has sent out: messengers, caravans and ships, grain on its way in, voters walking to Rome and men
  // marching to the legions, each on the bearing of the place they travel to, as far out as their days say.
  const rome=Math.max(0,w.neighbors.findIndex(n=>n.name==='Roma')),aim=to=>to.rome?bearing(rome):to.people!==undefined?(typeof peoples[to.people]?.from==='number'?bearing(peoples[to.people].from)+.08:Math.PI/2):to.sea?seaward:bearing(to.neighbor);
  const water=(x,y)=>{if(!geo)return false;const [lon,lat]=geo.unproject(x,y);return !geo.onLand(lon,lat);};
  const shore=a=>{for(let k=.1;k<=1;k+=.05)if(water(...at(a,k)))return k;return null;};
  // The bearing to the nearest open sea, found once for each map.
  if(this.seaGeo!==geo){this.seaGeo=geo;this.seaward=geo?Array.from({length:32},(_,i)=>i*Math.PI/16).map(a=>[a,shore(a)]).filter(([,k])=>k!==null).sort((p,q)=>p[1]-q[1])[0]?.[0]??Math.PI/2:Math.PI/2;}
  const seaward=this.seaward;
  const boat=kit?.merchantman??standing(c,(x,y,sail='#efe4c8')=>{c.fillStyle='#2f2a1c33';c.beginPath();c.ellipse(x+3,y+4,24,5,0,0,7);c.fill();c.fillStyle='#6a4a30';c.beginPath();c.moveTo(x-24,y-5);c.lineTo(x+24,y-5);c.lineTo(x+16,y+4);c.lineTo(x-18,y+4);c.closePath();c.fill();c.strokeStyle='#4a3424';c.lineWidth=1.6;c.beginPath();c.moveTo(x,y-5);c.lineTo(x,y-38);c.stroke();c.fillStyle=sail;c.beginPath();c.moveTo(x-13,y-34);c.lineTo(x+13,y-34);c.lineTo(x+11,y-12);c.lineTo(x-11,y-12);c.closePath();c.fill();c.strokeStyle='#8a7350';c.lineWidth=1;c.stroke();});
  const walkers=kit?.walkers??standing(c,(x,y,n,dress)=>{for(let i=0;i<n;i++){const u=x+(i%5-2)*9+(Math.floor(i/5)%2)*4,v=y+Math.floor(i/5)*8;c.fillStyle='#2f2a1c33';c.beginPath();c.ellipse(u+3,v+2,5,2,0,0,7);c.fill();c.fillStyle=dress;c.beginPath();c.moveTo(u-3.5,v);c.lineTo(u+3.5,v);c.lineTo(u+2.5,v-12);c.lineTo(u-2.5,v-12);c.closePath();c.fill();c.fillStyle='#b9946b';c.beginPath();c.arc(u,v-15,2.8,0,7);c.fill();}});
  const lanes=new Map();
  this.partyPositions=new Map();
  for(const t of ruralTravellers(w,this.presentationDay)){
   if(t.to.local||t.k>=.999&&(t.kind==='soldiers'||t.kind==='voters'))continue;
   const a=aim(t.to),lane=lanes.get(a)??0,ship=t.kind==='ship';lanes.set(a,lane+1);
   const k0=ship&&t.mode==='sea'?shore(a)??.3:0,k=k0+(1-k0)*(t.k*.9+.06),side=a+(lane%2?1:-1)*.05*Math.ceil(lane/2);
   // Those on foot keep to dry land: a straight bearing that would cross a bay bends round it.
   if(this.roadRouteGeo!==geo){this.roadRouteGeo=geo;this.roadRoutes=new Map();}
   const routeKey=`${town.x}/${town.y}/${reach}/${side}`;this.roadRoutes??=new Map();
   if(!ship&&!this.roadRoutes.has(routeKey))this.roadRoutes.set(routeKey,ruralRoadRoute(town,reach,side,water));
   const channel=ship&&this.model.waterway;
   // A ship keeps to the water: where the straight bearing lies over land it follows the coast at the same distance.
   const course=ship&&geo&&!channel?[0,...Array.from({length:52},(_,i)=>(i%2?-1:1)*.06*((i>>1)+1))].map(turn=>side+turn).find(a=>[a-.07,a,a+.07].every(a=>water(...at(a,k))))??side:side;
   const point=channel?ruralRoutePoint(channel.route,t.k):ship?null:ruralRoutePoint(this.roadRoutes.get(routeKey),t.k),[x,plain]=point?[point.x,point.y]:at(course,k),y=up(x,plain);
   turned=(Math.cos(side)<0)===t.out;
   this.partyPositions.set(t.id,{x,y:plain});
   if(t.kind==='envoy')rider(x,y,'#a5483a');
   else if(ship)boat(x,y,t.out?'#efe4c8':'#e7d3a4');
   else if(t.kind==='caravan'||t.kind==='cargo'){pack(x-(kit?0:16),y);if(!kit)pack(x+14,y+4);}
   else if(t.kind==='voters')walkers(x,y,Math.min(15,4+Math.floor(t.count/12)),'#efe9da');
   else spearmen(x,y,Math.min(12,3+Math.floor(t.count/8)),'#a5483a','#b8893a');
   tag(x,y+4,`${t.out?'→':'←'} ${t.label} · ${Math.max(0,t.left)} d`,t.kind==='soldiers'?'#f0d9a0':undefined);
  }
  // Raiders coming by a neighbour's road (or off the sea), nearer each day, towards the estate, village or town they mean
  // to strike; the men sent out against them march from the town to meet them there, and in the last days the two close.
  this.threatPositions=new Map();
  for(const t of w.settlement?.world?.threats??[]){
   if(cityEncounter(t,w.day))continue;
   const left=Math.max(0,t.arrives-w.day),k=Math.min(1,Math.max(0,t.arrives-this.presentationDay)/45),start=t.from==='sea'?[town.x-reach*.2,town.y+reach]:at(bearing(t.from)-.1,1);
   const estate=t.target==='estate'?this.model.estates.find(e=>e.id===t.site):null,village=t.target==='village'?this.villages.find(v=>v.people===t.site):null;
   const goal=estate?[estate.x,estate.y]:village?[village.x,village.y]:[town.x+(start[0]-town.x)*.16,town.y+(start[1]-town.y)*.16];
   const sea=t.from==='sea'&&this.model.waterway?.mode==='sea'?this.model.waterway.route:null;
   const landing=sea&&left>4?ruralRoutePoint(sea,(t.arrives-this.presentationDay-4)/41):null;
   const land=sea?sea[0]:start,f=sea?Math.max(0,Math.min(1,(t.arrives-this.presentationDay)/4)):k;
   const [x,plain]=landing?[landing.x,landing.y]:[goal[0]+(land[0]-goal[0])*f,goal[1]+(land[1]-goal[1])*f],y=up(x,plain),held=w.civic?.watch.formation!=='withdraw'&&(t.sally||t.prepared==='muster'),fight=left<=4&&held;
   this.threatPositions.set(t.id,{x,y:plain});turned=goal[0]<x;
   // Pirates come in their light galleys until they beach them in the last days.
   if(t.from==='sea'&&left>4&&kit)kit.fleet(x,y);
   else if(t.from==='sea'&&left>4)for(let i=0;i<Math.min(3,Math.ceil(t.strength/14));i++){const bx=x+(i-1)*44,by=y+(i%2)*14;c.fillStyle='#2f2a1c44';c.beginPath();c.ellipse(bx+4,by+4,30,6,0,0,7);c.fill();c.fillStyle='#4a3526';c.beginPath();c.moveTo(bx-30,by-4);c.lineTo(bx+30,by-4);c.lineTo(bx+22,by+5);c.lineTo(bx-22,by+5);c.closePath();c.fill();c.strokeStyle='#3b2a1e';c.lineWidth=1.4;for(let k=-3;k<=3;k++){c.beginPath();c.moveTo(bx+k*7,by+1);c.lineTo(bx+k*7-4,by+11);c.stroke();}c.fillStyle='#3b332c';c.beginPath();c.moveTo(bx-2,by-6);c.lineTo(bx+16,by-16);c.lineTo(bx-2,by-34);c.closePath();c.fill();}
   else spearmen(x,y,Math.min(12,3+Math.floor(t.strength/8)),t.kind==='raiders'?'#7a8a5c':'#6a5a4a',t.kind==='pirates'?'#3f5a6a':'#8a3a2a');
   if(held){const m=Math.min(1,Math.max(0,(30-left)/26)),meet=[goal[0]+(start[0]-goal[0])*.08,goal[1]+(start[1]-goal[1])*.08],sx=town.x+(meet[0]-town.x)*m,sy=up(sx,town.y+(meet[1]-town.y)*m);turned=meet[0]<town.x;
    spearmen(sx,sy,Math.min(12,3+Math.floor((t.sally||25)/6)),'#a5483a','#b8893a');tag(sx,sy+12,`${t.sally?`${t.sally} of your men`:'The militia'} ${m<1?'marching out':'in line'}`,'#f0d9a0');}
   if(fight){c.save();c.strokeStyle='#5a1f16';c.lineWidth=3;for(const s of [-1,1]){c.beginPath();c.moveTo(x-12*s,y-46);c.lineTo(x+12*s,y-22);c.stroke();}c.restore();}
   tag(x,y+12,`${upper(foeOf(w,t))} · ${t.strength} strong · ${fight?'fighting':`${left} d`}${estate||village?` · for ${estate?estate.name:village.name}`:''}`,'#e9c8b8','#5a1f16');
  }
  // An army in quarters: a ditched camp of leather tents outside the walls, the standard before the commander's tent.
  if(realm?.quartered>w.day){
   const [x,plain]=at(bearing(0)+.3,.24),y=up(x,plain);if(kit)kit.camp(x,y);else{c.strokeStyle='#6d5a3a';c.lineWidth=3;c.setLineDash?.([7,4]);c.strokeRect(x-58,y-34,116,62);c.setLineDash?.([]);
   for(let r=0;r<3;r++)for(let k=0;k<6;k++){const u=x-46+k*18+(r%2)*5,v=y-18+r*18;c.fillStyle='#2f2a1c33';c.beginPath();c.ellipse(u+2,v+3,8,2.5,0,0,7);c.fill();c.fillStyle=k===2&&r===1?'#b8893a':'#a08a66';c.beginPath();c.moveTo(u-7,v+2);c.lineTo(u,v-9);c.lineTo(u+7,v+2);c.closePath();c.fill();c.strokeStyle='#5c4a30';c.lineWidth=1;c.stroke();}
   c.fillStyle='#a5483a';c.fillRect(x-12,y-30,2,24);c.fillRect(x-10,y-30,12,8);spearmen(x+78,y+6,4,'#a5483a','#b8893a');}
   tag(x,y+40,`Army in quarters · ${realm.quartered-w.day} d`,'#f0d9a0');
  }
  // In a year of war in this country a Roman column is on the road past the town.
  else if(w.living?.war){const [x,plain]=at(bearing(0)+.3,.5),y=up(x,plain);turned=false;spearmen(x,y,12,'#a5483a','#b8893a');if(!kit){c.fillStyle='#a5483a';c.fillRect(x-24,y-40,2,30);c.fillRect(x-22,y-40,14,9);}tag(x,y+12,'A Roman column on the march','#f0d9a0');}
 }
 /**
  * Asks for the country to be drawn. Under a host that calls `present` (`paced`) it waits for the next turn, so that ten
  * movements of a hand make one picture; by itself the view draws at once. `clock`: nothing but the time has moved on.
  */
 draw(clock=false){if(!this.paced){this.paint();return;}if(!clock)this.asked=true;this.due=true;}
 /** The host's turn, at `time` ms: thirty pictures a second for a hand, twelve for the clock, and none while the chip is still at the last. */
 present(time){
  if(!this.due||!this.visible||time-(this.presented??-1e3)<(this.asked?30:80)||this.relief&&!this.relief.ready())return;
  this.presented=time;this.due=this.asked=false;this.paint();
 }
 /** The whole view on one canvas, for a picture to keep: the relief lies under the drawing on a sheet of its own. */
 picture(){
  if(!this.relief)return this.canvas;
  const sheet=document.createElement('canvas');sheet.width=this.canvas.width;sheet.height=this.canvas.height;
  const c=sheet.getContext('2d');for(const layer of [this.relief.sheet,this.canvas])c.drawImage(layer,0,0,sheet.width,sheet.height);
  return sheet;
 }
 paint(){
  if(this.destroyed||!this.visible||!this.ctx)return;if(this.model&&(this.relief||this.tall&&this.model.geo))this.hold();const c=this.ctx,s=this.scale;c.setTransform(this.dpr,0,0,this.dpr,0,0);
  if(this.model&&this.relief){
   c.clearRect(0,0,this.width,this.height);
   this.relief.draw(this,c);
   if(this.photoMode)return;
   // Whoever is on the roads goes over the landscape on the same slant as over the drawn sheet.
   this.inked=[];c.save();c.translate(this.width/2-this.center.x*s,this.originY-this.center.y*s*.72);c.scale(s,s*.72);
   this.drawTraffic(c,this.model.city);c.restore();this.relief.restore(this);return;
  }
  const sky=c.createLinearGradient?.(0,0,0,this.height);if(sky?.addColorStop){sky.addColorStop(0,'#c3d4bd');sky.addColorStop(.22,'#a7b78b');sky.addColorStop(1,'#6b8152');c.fillStyle=sky;}else c.fillStyle='#96aa79';c.fillRect(0,0,this.width,this.height);
  if(!this.model)return;
  c.fillStyle=this.model.region.palette.land;c.fillRect(0,0,this.width,this.height);
  c.save();c.translate(this.width/2-this.center.x*s,this.originY-this.center.y*s*.72);c.scale(s,s*.72);
  const poly=(p,fill,stroke='#536546',line=2)=>{c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.lineWidth=line;c.stroke();};
  const line=(p,color,width,dash=[])=>{c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.stroke();c.setLineDash([]);};
  const tree=standing(c,(x,y,r=9)=>{c.fillStyle='#716348';c.fillRect(x-2,y-2,4,17);c.beginPath();c.ellipse(x,y-8,r,r*1.2,0,0,Math.PI*2);c.fillStyle='#405f41';c.fill();c.beginPath();c.ellipse(x-2,y-12,r*.7,r*.65,0,0,Math.PI*2);c.fillStyle='#6f8650';c.fill();});
  const pine=standing(c,(x,y,r)=>{c.fillStyle='#2f3b2630';c.beginPath();c.ellipse(x+r*.5,y+4,r*1.3,r*.35,0,0,Math.PI*2);c.fill();c.strokeStyle='#6b5a42';c.lineWidth=3;c.beginPath();c.moveTo(x,y+4);c.quadraticCurveTo(x+2,y-r,x-1,y-r*1.6);c.stroke();c.beginPath();c.ellipse(x,y-r*1.8,r*1.35,r*.55,0,0,Math.PI*2);c.fillStyle='#3e5a3a';c.fill();c.beginPath();c.ellipse(x-r*.3,y-r*1.98,r*.9,r*.32,0,0,Math.PI*2);c.fillStyle='#62804f';c.fill();});
  const cypress=standing(c,(x,y,r)=>{c.fillStyle='#2f3b2630';c.beginPath();c.ellipse(x+r*.4,y+3,r*.9,r*.28,0,0,Math.PI*2);c.fill();c.beginPath();c.moveTo(x,y-r*3.4);c.quadraticCurveTo(x+r*.75,y-r*1.3,x+r*.32,y+2);c.lineTo(x-r*.32,y+2);c.quadraticCurveTo(x-r*.75,y-r*1.3,x,y-r*3.4);c.fillStyle='#2c4630';c.fill();c.beginPath();c.moveTo(x-r*.1,y-r*3);c.quadraticCurveTo(x-r*.55,y-r*1.4,x-r*.2,y);c.strokeStyle='#4f6d47';c.lineWidth=2;c.stroke();});
  const sprite=(key,x,y,size)=>{const image=this.images?.[key];if(!image?.complete||!image.naturalWidth)return false;c.drawImage(image,x-size/2,y-size*.69,size,size*.98);return true;};
  const house=(x,y,k=1,key='housing')=>{const image=this.images?.[key];if(image?.complete&&image.naturalWidth){const size=118*k;c.drawImage(image,x-size/2,y-size/.72+24*k,size,size/.72);return;}c.fillStyle='#3c4b3540';c.beginPath();c.ellipse(x+12*k,y+10*k,29*k,10*k,0,0,Math.PI*2);c.fill();poly([[x-16*k,y],[x+16*k,y],[x+16*k,y+21*k],[x-16*k,y+21*k]],'#dfc795','#ad956b',1);poly([[x+16*k,y],[x+26*k,y-9*k],[x+26*k,y+12*k],[x+16*k,y+21*k]],'#bca271','#9b845d',1);poly([[x-22*k,y],[x,y-22*k],[x+36*k,y-10*k],[x+16*k,y]],'#a75f3f','#774d35',2);c.fillStyle='#514939';c.fillRect(x-4*k,y+8*k,8*k,13*k);};
  // Unmeasured folds, hedgerows and copses give countryside, not city tiles.
  const geo=this.model.geo;
  if(geo)this.drawGeography(c,geo,{tree,pine,cypress,line});
  else{
  for(let i=0;i<70;i++){const x=-200+noise(i,3)*1640,y=-120+noise(i,5)*1180;c.beginPath();c.ellipse(x,y,90+noise(i,7)*170,40+noise(i,9)*70,noise(i,11)-.5,0,Math.PI*2);c.fillStyle=['#8a9a69','#98a874','#a1a877','#7f9363','#a9a97a'][i%5];c.globalAlpha=.55;c.fill();}c.globalAlpha=1;
  // Woodland belts beyond the surveyed land: oak, umbrella pine and cypress, back to front.
  const belt=[];for(let i=0;i<260;i++){const x=-260+noise(i,13)*1760,y=-160+noise(i,17)*1260;if(y<70||x<20||x>1190||y>880)belt.push([x,y,i]);}
  belt.sort((a,b)=>a[1]-b[1]);for(const [x,y,i] of belt){const k=noise(i,19);k<.18?pine(x,y,11+k*20):k<.3?cypress(x,y,8+k*10):tree(x,y,9+k*7);}
  }
  // Names keep clear of the bars and buttons that lie over the map.
  const town=this.model.city;this.inked=controlBoxes().map(([l,t,r,b])=>[(l-this.width/2)/s+this.center.x,(t-this.originY)/(FORESHORTENED*s)+this.center.y,(r-this.width/2)/s+this.center.x,(b-this.originY)/(FORESHORTENED*s)+this.center.y]);
  if(this.model.waterway){
   const {route,mode}=this.model.waterway;
   if(mode==='sea')poly([...route,[1650,-25],[1650,-600],[630,-600],[615,-50]],'#477d88','#649596');
   line(route,'#e1cc91',65);line(route,'#7eb1ac',55);line(route,'#457f8c',40);
   line(route,'#d7e8d480',2,[20,35]);line([[600,57],[652,48]],'#795740',15);
   for(let x=612;x<=652;x+=7)line([[x,48-(x-612)*.18],[x+2,61-(x-612)*.18]],'#cbab78',5);
  }
  // Limites: the surveyed balks and tracks between centuriae, drawn under the fields.
  const grid=this.model.centuriation;if(geo){for(const e of this.model.estates){const [[x0,y0],,[x1,y1]]=e.polygon.length===4?e.polygon:[[e.x-geo.cell/2,e.y-geo.cell/2],0,[e.x+geo.cell/2,e.y+geo.cell/2]];if(!geo.irregular){c.fillStyle='#cdb98a';c.fillRect(x0-6,y0-6,x1-x0+12,y1-y0+12);}}}else if(grid){c.strokeStyle='#cdb98a';c.lineWidth=10;c.beginPath();for(let i=0;i<=grid.cols;i++){c.moveTo(grid.x0+i*grid.cw,grid.y0-20);c.lineTo(grid.x0+i*grid.cw,grid.y0+grid.rows*grid.ch+20);}for(let j=0;j<=grid.rows;j++){c.moveTo(grid.x0-20,grid.y0+j*grid.ch);c.lineTo(grid.x0+grid.cols*grid.cw+20,grid.y0+j*grid.ch);}c.stroke();}
  for(const e of this.model.estates){const selected=this.selection?.kind==='estate'&&this.selection.id===e.id,vines=/grape|vine/.test(e.crop)||e.grove==='grapes',orchard=ORCHARD.test(e.crop),pasture=e.grazing.length>0;
   const ripe=e.production.stage==='Ripening',stubble=e.production.stage==='Stubble / recovery';
   const outline=this.outlineOf(e,geo?!geo.irregular:!!grid);
   poly(outline,orchard?'#829260':stubble?'#ac9872':ripe?['#d2b66f','#c9ac63','#debf7b','#c3aa69'][e.id%4]:['#91a66d','#a3ae78','#829c68','#a6b17b'][e.id%4],selected?'#fff2b5':'#77825b',selected?5:2);
   c.save();c.beginPath();outline.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();
   // Keep the mottling fixed in world coordinates through pans and zooms.
   if(typeof document!=='undefined'&&c.createPattern){
    if(!this.soil){
     const tile=document.createElement('canvas');tile.width=tile.height=256;
     const g=tile.getContext('2d'),im=g.createImageData(256,256);
     for(let i=0;i<65536;i++){
      const x=i%256,y=i>>8,v=noise(i,821)-.5+.25*Math.sin((x+y*2)*Math.PI/64)+.16*Math.sin((x*4-y)*Math.PI/32);
      im.data.set(v>0?[255,231,168,v*57]:[41,42,18,-v*72],i*4);
     }
     g.putImageData(im,0,0);this.soil=c.createPattern(tile,'repeat');
    }
    c.fillStyle=this.soil;c.fillRect(e.x-250,e.y-250,500,500);
   }
   // Strip cultivation, earthen balks and shallow drainage define worked land.
   const detail=estateScene(e,this.world.day);for(const [i,field] of detail.fields.entries()){poly(field,['#d5bb791a','#4e71321c','#e4d5a91c'][i],'#e1cf9b66',2);line([field[0],field[1]],'#7b825455',3);}
   if(orchard){for(let y=e.y-180;y<e.y+210;y+=30)for(let x=e.x-180;x<e.x+210;x+=35){if(/grape|vine/.test(e.crop)){line([[x-10,y+5],[x+12,y-5]],'#675d45',2);c.fillStyle='#5d754c';c.fillRect(x-9,y-8,18,9);c.fillStyle='#6b4e60';c.fillRect(x,y-3,4,5);}else tree(x,y,8);}}else{const dy=[200,-160,110,-60][e.id%4];for(let k=-22;k<=22;k++)line([[e.x-350,e.y+k*12-dy/2],[e.x+350,e.y+k*12+dy/2]],k%2?'#dec78b88':'#6f805c77',1.6);if(s>.8)for(let i=0;i<150;i++){const x=e.x-195+(i*37)%390,y=e.y-170+(i*53)%340;if(Math.abs(x-e.x)<66&&Math.abs(y-e.y)<60)continue;c.strokeStyle=ripe?'#efdaa1':'#607d4f';c.lineWidth=1.2;c.beginPath();c.moveTo(x,y+5);c.lineTo(x+2,y-5);c.lineTo(x-2,y-3);c.moveTo(x+2,y-5);c.lineTo(x+6,y-2);c.stroke();}}
   if(!orchard&&!pasture&&s>1&&Math.abs(e.x-this.center.x)*s<this.width/2+200&&Math.abs(e.y-this.center.y)*s*.72<this.height/2+200){
    // Batch the stems into three paths, bending with the breeze only on
    // unpaused sub-day frames. A cropped field keeps the short straw.
    for(let band=0;band<3;band++){
     c.beginPath();
     for(let i=0;i<140;i++){
      const x=e.x-100+(i*37+band*14)%200,y=e.y-96+(i*73+band*29)%192;
      if(Math.abs(x-e.x)<43&&Math.abs(y-e.y)<34)continue;
      const h=stubble?3:(ripe?11:7)+i%4,wind=this.reducedMotion?1:1+Math.sin(x*.025+y*.013+this.presentationDay*2);
      c.moveTo(x,y);c.lineTo(x+wind,y-h);
      if(!stubble){c.moveTo(x+wind/2,y-h/2);c.lineTo(x-3,y-h*.78);c.moveTo(x+wind,y-h*.68);c.lineTo(x+wind+3,y-h);}
     }
     c.strokeStyle=(ripe?['#e7bd60','#ffdf8a','#a87626']:stubble?['#b1935f','#dec799','#9b7f4e']:['#7c9642','#aec370','#657735'])[band];
     c.lineWidth=1.3;c.stroke();
    }
   }
   // Vines or olives set among the corn (the estate's grove): rows of them down one side of the allotment, as planted.
   if(e.grove&&!orchard)for(let r=0;r<3;r++)for(let k=0;k<9;k++){const x=e.x-170+k*24,y=e.y-150+r*26;if(vines){line([[x-8,y+4],[x+9,y-4]],'#675d45',2);c.fillStyle='#5d754c';c.fillRect(x-7,y-7,14,8);c.fillStyle='#6b4e60';c.fillRect(x,y-3,3,4);}else tree(x,y,7);}
   if(pasture){poly([[e.x-95,e.y-45],[e.x+100,e.y-45],[e.x+105,e.y+7],[e.x-95,e.y+16]],'#91a862','#718a52',2);for(let i=0;i<Math.min(14,e.grazing.reduce((n,g)=>n+g.count,0));i++){const x=e.x-72+(i*31)%155,y=e.y-33+(i*23)%35;c.fillStyle='#e2d9b6';c.beginPath();c.ellipse(x,y,5,3,0,0,Math.PI*2);c.fill();c.fillStyle='#625d45';c.fillRect(x+3,y-1,3,3);}}
   c.restore();
   // Field boundaries: hedgerows on the larger holdings, dry-stone walls on the rest.
   const wealthy=wealth(e)>=2;for(let i=0;i<outline.length;i++){const [ax,ay]=outline[i],[bx,by]=outline[(i+1)%outline.length],len=Math.hypot(bx-ax,by-ay);
    if(wealthy)for(let t=0;t<len;t+=15){const n=noise(e.id*97+i,t),x=ax+(bx-ax)*t/len+(n-.5)*4,y=ay+(by-ay)*t/len+(noise(t,e.id)-.5)*4,r=3.5+n*3;c.fillStyle='#4d6a3f';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.fillStyle='#6f8b55';c.beginPath();c.arc(x-1.5,y-2,r*.55,0,Math.PI*2);c.fill();}
    else{line([[ax,ay],[bx,by]],'#8b8670',5);line([[ax,ay],[bx,by]],'#cfc6a6',2.5,[6,3]);}}
  }
  if(geo)for(const h of this.model.hamlets){const mid=[(h.x+town.x)/2+(h.y-town.y)*.08,(h.y+town.y)/2-(h.x-town.x)*.08];line([[h.x,h.y],mid,[town.x,town.y]],'#65704b',12);line([[h.x,h.y],mid,[town.x,town.y]],'#c9b383',7);}
  else{
  const trunk=[[town.x,town.y],[550,130],[570,350],[540,550],[565,760]];
  line(trunk,'#65704b',22);line(trunk,'#c3ad7b',14);
  for(const h of this.model.hamlets){const route=[[h.y<400?560:550,h.y],[h.x+(h.x<500?70:-70),h.y-8],[h.x,h.y]];line(route,'#65704b',18);line(route,'#c3ad7b',11);}
  }
  for(const e of this.model.estates){const lane=estateLane(this.model,e);line(lane.slice(0,4),'#716a4b',8,e.connected?[]:[5,5]);line(lane.slice(0,4),e.connected?'#ddc99a':'#aaa078',4,e.connected?[]:[5,5]);if(e.connected)line(lane.slice(0,4),'#8f805c55',1,[2,7]);}
  // The town first, so the holdings and their labels around it are drawn over its ground. Civic endpoint is a connection, not another controllable urban simulation.
  if(geo){if(!this.drawTownPlan(c,town,geo.cell))this.drawTown(c,town,geo.cell,house);
   // The town map's window: the city view shows this square; each holding lies out in the direction of its parcel there.
   const win=geo.window,frame=roughRing([[win.x,win.y],[win.x+win.w,win.y],[win.x+win.w,win.y+win.h],[win.x,win.y+win.h]],22,3);c.setLineDash([2,9]);c.lineCap='round';c.strokeStyle='#3c2f1caa';c.lineWidth=3;c.beginPath();frame.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.stroke();c.setLineDash([]);c.lineCap='butt';
   c.font='italic 13px Ager Serif, Palatino, Georgia';c.textAlign='left';c.fillStyle='#2f2416';lettering(c,'fillText','Town map',win.x+6,win.y+win.h-8);}
  else{for(const [dx,dy,k]of [[-35,3,1.1],[0,-15,1.7],[40,4,1],[-6,28,.8]])house(town.x+dx,town.y+dy,k);
  c.fillStyle='#344a32';c.font='bold 21px Ager Serif, Palatino, Georgia';c.textAlign='center';lettering(c,'fillText','TO TOWN',town.x,town.y-58);}
  this.workerCount=0;
  const contracts=new Map((this.world.queue??[]).filter(j=>j.type==='field').map(j=>[j.data.estate,j.data.task]));
  // The name and plaque of the chosen holding wait until every roof is drawn.
  const titles=[];
  for(const e of this.model.estates){const rank=wealth(e),selected=this.selection?.kind==='estate'&&this.selection.id===e.id;
   const detail=estateScene(e,this.world.day),yard=detail.yard;
   c.beginPath();c.ellipse(yard.x,yard.y,yard.rx,yard.ry,0,0,Math.PI*2);c.fillStyle='#cbb88c';c.fill();c.strokeStyle='#e2d2ac';c.lineWidth=2;c.stroke();
   // A kitchen plot and its wattle fence are scenery, not another food store.
   poly([[e.x-62,e.y-5],[e.x-35,e.y-5],[e.x-35,e.y+19],[e.x-62,e.y+19]],'#637a48','#85734e',2);for(let k=0;k<4;k++)line([[e.x-59,e.y+k*5],[e.x-38,e.y+k*5]],'#9bae66',2);
   line([[e.x-27,e.y+40],[e.x+27,e.y+40]],'#806948',2);for(let dx=-27;dx<=27;dx+=9)line([[e.x+dx,e.y+44],[e.x+dx,e.y+34]],'#9f895e',2);
   if(!/olive|fruit|vine|grape/.test(e.crop)&&!e.grazing.length){const x=e.x+62,y=e.y+22;c.fillStyle='#3a3a2a30';c.beginPath();c.ellipse(x+3,y+3,21,9,0,0,Math.PI*2);c.fill();c.fillStyle='#dcc68d';c.strokeStyle='#a39673';c.lineWidth=3;c.beginPath();c.ellipse(x,y,20,8.5,0,0,Math.PI*2);c.fill();c.stroke();
    if(e.production.stage!=='Growing')for(const [dx,dy] of [[-14,-16],[12,-19]]){c.fillStyle='#d6b25c';c.beginPath();c.moveTo(x+dx-9,y+dy+6);c.quadraticCurveTo(x+dx-9,y+dy-14,x+dx,y+dy-16);c.quadraticCurveTo(x+dx+9,y+dy-14,x+dx+9,y+dy+6);c.closePath();c.fill();c.strokeStyle='#a3823f';c.lineWidth=1.5;c.stroke();}}
   c.save();
   upright(c,e.x,e.y+10,()=>drawRuralBuilding(c,0,0,{culture:ruralCulture(this.world),rank,scale:geo?.8:1}));
   c.restore();
   this.workerCount+=drawRuralWorkers(c,e,this.presentationDay,{reducedMotion:this.reducedMotion}).length;
   if(contracts.get(e.id)==='hands')this.workerCount+=drawRuralWorkers(c,e,this.presentationDay,{reducedMotion:this.reducedMotion,contract:true}).length;
   if(contracts.get(e.id)==='manure')drawRuralCart(c,{x:e.x-34,y:e.y+38,heading:Math.PI,commodity:'manure',quantity:1},0,{reducedMotion:true});
   if(selected){c.fillStyle='#fff1ba';c.beginPath();c.ellipse(e.x,e.y-42,8,8/FORESHORTENED,0,0,Math.PI*2);c.fill();}
   if(selected||this.hover?.kind==='estate'&&this.hover.id===e.id){this.inked.push([e.x-90,e.y-86,e.x+90,e.y-60]);titles.push(()=>{c.textAlign='center';c.font=`bold ${Math.min(15,22/s)}px Ager Serif, Palatino, Georgia`;c.lineWidth=4;c.strokeStyle='#f7edcf';lettering(c,'strokeText',e.name,e.x,e.y-68);c.fillStyle='#342b1e';lettering(c,'fillText',e.name,e.x,e.y-68);c.font='12px Ager Serif, Palatino, Georgia';lettering(c,'strokeText',detail.activity,e.x,e.y+78);lettering(c,'fillText',detail.activity,e.x,e.y+78);});}
   if(!selected&&s>(geo?1.3:.5)&&!this.world.settlement?.world?.threats.length){const sx=e.x+46,y=e.y+49;c.fillStyle='#f4e9cdee';c.strokeStyle='#6b5332aa';c.lineWidth=1;upright(c,sx,y,()=>{c.beginPath();c.arc(0,0,10,0,7);c.fill();c.stroke();});c.strokeStyle=e.connected?'#2f6f4a':'#b0402a';c.lineWidth=2.6;c.lineCap='round';c.beginPath();if(e.connected){c.moveTo(sx-4.5,y);c.lineTo(sx-1,y+3.5);c.lineTo(sx+5,y-4);}else{c.moveTo(sx-4,y-4);c.lineTo(sx+4,y+4);c.moveTo(sx+4,y-4);c.lineTo(sx-4,y+4);}c.stroke();}
   if(selected||this.hover?.kind==='estate'&&this.hover.id===e.id){this.inked.push([e.x-80,e.y+34,e.x+80,e.y+88]);titles.push(()=>{
    // Estate plaque: crop name on a parchment pill and a road-access seal (green = joined to the road network).
    const label=String(this.world?.content?.crops?.[e.crop]?.name??e.crop)+(e.grove&&!ORCHARD.test(e.crop)?e.grove==='grapes'?' & vines':' & olives':''),y=e.y+49;c.font='600 13px "Ager Serif", Palatino, Georgia, serif';c.textAlign='center';c.textBaseline='middle';
    const w2=c.measureText(translate(label)).width+34;c.fillStyle='#f4e9cdee';c.strokeStyle='#6b5332aa';c.lineWidth=1;c.beginPath();c.roundRect(e.x-w2/2,y-14,w2,28,10);c.fill();c.stroke();
    c.fillStyle='#2b2118';lettering(c,'fillText',label,e.x-8,y+1);const sx=e.x+w2/2-12;c.fillStyle=e.connected?'#5b9a5a':'#c0503a';c.beginPath();c.ellipse(sx,y,7,7/FORESHORTENED,0,0,7);c.fill();c.strokeStyle='#fff';c.lineWidth=1.8;c.beginPath();
    if(e.connected){c.moveTo(sx-3.2,y);c.lineTo(sx-.8,y+2.6);c.lineTo(sx+3.4,y-2.6);}else{c.moveTo(sx-2.6,y-2.6);c.lineTo(sx+2.6,y+2.6);c.moveTo(sx+2.6,y-2.6);c.lineTo(sx-2.6,y+2.6);}c.stroke();c.textBaseline='alphabetic';
   });}
   for(const site of e.sites){const x=e.x-48,y=e.y+22;house(x,y,.7);c.font='italic 13px Ager Serif, Palatino, Georgia';c.textAlign='center';const at=this.spot(c,site.name,[[x,y+40]],6,true);if(at){c.lineWidth=3;c.strokeStyle='#efe4c6';lettering(c,'strokeText',site.name,...at);c.fillStyle='#3a2a1d';lettering(c,'fillText',site.name,...at);}}
  }
  for(const h of this.model.hamlets){const selected=this.selection?.kind==='hamlet'&&this.selection.id===h.id;
   c.beginPath();c.ellipse(h.x,h.y+12,geo?57:77,geo?30:40,0,0,Math.PI*2);c.fillStyle=selected?'#e1ce97':'#c5b28a';c.fill();c.strokeStyle=selected?'#fff0b0':'#a49470';c.lineWidth=selected?4:2;c.stroke();
   for(const [dx,dy,k]of [[-29,-13,.55],[14,-25,.64],[33,11,.5],[-13,21,.58]])upright(c,h.x+dx,h.y+dy,()=>drawRuralBuilding(c,0,0,{culture:ruralCulture(this.world),rank:0,scale:k*(geo?.85:1)}));
   // Communal well: an architectural feature, not a simulated water service.
   c.beginPath();c.ellipse(h.x+38,h.y+28,7,4,0,0,7);c.fillStyle='#c7c0a1';c.fill();c.strokeStyle='#6b6852';c.lineWidth=2;c.stroke();c.fillStyle='#536b68';c.beginPath();c.ellipse(h.x+38,h.y+27,4,2,0,0,7);c.fill();
   }
  const shrine=this.model.sanctuary??{x:575,y:480};sprite('sanctuary',shrine.x,shrine.y,155);c.fillStyle='#293d2e';c.font='italic 13px Ager Serif, Palatino, Georgia';c.textAlign='center';lettering(c,'fillText',this.model.region.id==='sicily'?'Shrine of Demeter and Kore':'Wayside shrine',shrine.x,shrine.y+55);
  // Only a real, active estate haul edge may position freight in this local view.
  for(const cargo of ruralFreight(this.model,this.world.day,this.presentationDay)){const {x,y}=cargo;drawRuralCart(c,cargo,this.presentationDay,{reducedMotion:this.reducedMotion});if(s>.8){c.font='12px "Ager Sans", sans-serif';c.fillStyle='#fff0c6';c.strokeStyle='#354b3b';c.lineWidth=3;const label=`${cargo.quantity} ${cargo.commodity} · ${cargo.remaining}d`;lettering(c,'strokeText',label,x,y+27);lettering(c,'fillText',label,x,y+27);}}
  this.drawTraffic(c,town);
  for(const title of titles)title();
  // Hamlet names last, over every house and cart.
  for(const h of this.model.hamlets){c.textAlign='center';const f=Math.min(Math.max(18,14/s),24/s);c.font=`bold ${f}px Ager Serif, Palatino, Georgia`;const summary=hamletSummary(this.model,h),status=`${summary.holdings} holdings · ${summary.connected} on a farm track`,at=this.spot(c,h.name,[[0,65],[0,105],[0,-58],[-95,30],[95,30],[0,145],[0,-98],[-95,-30],[95,-30],[0,185],[0,-138],[-190,30],[190,30]].map(([dx,dy])=>[h.x+dx,h.y+dy])),font=Math.min(Math.max(12,11/s),14/s),expanded=[this.hover,this.selection].some(q=>q?.kind==='hamlet'&&q.id===h.id),w=Math.max(c.measureText(translate(h.name)).width,expanded?c.measureText(status).width:0)+20;c.fillStyle='#25382ce8';c.beginPath();c.roundRect(at[0]-w/2,at[1]-f*1.44,w,f*(expanded?3.5:2),f*.44);c.fill();c.fillStyle='#fff0c6';lettering(c,'fillText',h.name,...at);c.font=`${font}px Ager Serif, Palatino, Georgia`;c.fillStyle='#d5d9bb';if(expanded)lettering(c,'fillText',status,at[0],at[1]+f*1.4);}
  c.restore();
  c.textAlign='left';if(this.width>850&&!this.world.settlement?.world?.threats.length){c.font='600 19px "Ager Serif", Palatino, Georgia, serif';const left=railEnd()+18,room=this.width/2-190-left-28,full=`${this.model.region.name} · ${this.model.region.season}`,t=c.measureText(translate(full)).width<=room?full:this.model.region.name;const tw=c.measureText(translate(t)).width;if(tw<=room){c.fillStyle='#1f1813cc';c.beginPath();c.roundRect(left,96,tw+28,34,17);c.fill();c.fillStyle='#f0d38c';c.fillText(t,left+14,119);}}
 }
}
export default HinterlandView;