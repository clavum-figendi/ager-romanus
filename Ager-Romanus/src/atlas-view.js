import {pixelDensity} from './scene-scale.js';
import {ATLAS_GEOGRAPHY,ATLAS_NEIGHBOR_LINKS,atlasPlace,visiblePlaces} from './atlas-data.js';
import {atlasCargoMarkers} from './atlas-cargo.js';

export function atlasBounds(level){return ATLAS_GEOGRAPHY[level==='world'?'world':'latium'].bounds;}
function atlasProject(lon,lat,bounds,width,height,camera={zoom:1,x:0,y:0}){
 const [west,south,east,north]=bounds,ratio=(east-west)*Math.cos((north+south)*Math.PI/360)/(north-south);
 const availableW=Math.max(100,width-160),availableH=Math.max(100,height-260),w=Math.min(availableW,availableH*ratio)*camera.zoom,h=w/ratio;
 return {x:width/2+camera.x+((lon-west)/(east-west)-.5)*w,y:height/2+camera.y+(.5-(lat-south)/(north-south))*h};
}
export class AtlasView{
 constructor(canvas,{onPlace=()=>{},onEnter=()=>{}}={}){
  this.canvas=canvas;this.ctx=canvas.getContext('2d');this.onPlace=onPlace;this.onEnter=onEnter;this.level='hinterland';this.world=null;this.visible=false;this.reducedMotion=false;this.selected=null;
  this.cameras={hinterland:{zoom:1,x:0,y:0},world:{zoom:1,x:0,y:0}};this.listeners=[];this.markers=[];this.dirty=true;this.base=null;this.width=1;this.height=1;
  const listen=(type,fn,options)=>{canvas.addEventListener(type,fn,options);this.listeners.push([type,fn,options]);};
  const point=e=>{const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};};
  listen('pointerdown',e=>{if(e.button!==0)return;this.pointer={id:e.pointerId,start:point(e),last:point(e),dragged:false};canvas.setPointerCapture?.(e.pointerId);});
  listen('pointermove',e=>{const p=point(e),a=this.pointer;if(a&&a.id===e.pointerId){if(Math.hypot(p.x-a.start.x,p.y-a.start.y)>5)a.dragged=true;if(a.dragged){this.camera.x+=p.x-a.last.x;this.camera.y+=p.y-a.last.y;this.invalidate();}a.last=p;}else{const m=this.hit(p);canvas.style.cursor=m?'pointer':'grab';canvas.title=m?.place.name||'';}});
  const finish=e=>{const a=this.pointer;if(!a||a.id!==e.pointerId)return;if(!this.photoMode&&!a.dragged&&e.type==='pointerup'){const m=this.hit(point(e));if(m){this.selected=m.place.id;this.dirty=true;this.onPlace(m.place);}else{this.selected=null;this.dirty=true;}}if(canvas.hasPointerCapture?.(e.pointerId))canvas.releasePointerCapture(e.pointerId);this.pointer=null;};
  listen('pointerup',finish);listen('pointercancel',finish);
  listen('dblclick',e=>{if(this.photoMode)return;const m=this.hit(point(e));if(m)this.onEnter(m.place);});
  listen('wheel',e=>{e.preventDefault();this.zoomBy(Math.exp(-Math.max(-120,Math.min(120,e.deltaY))*.002));},{passive:false});
  listen('keydown',e=>{if(e.target!==canvas)return;const key=e.key;if(key==='+'||key==='=')this.zoomBy(1.2);else if(key==='-')this.zoomBy(1/1.2);else if(key==='Home')this.resetCamera();else if(key==='Enter'&&!this.photoMode&&this.selected)this.onEnter(atlasPlace(this.selected));else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(key)){this.camera.x+=key==='ArrowLeft'?60:key==='ArrowRight'?-60:0;this.camera.y+=key==='ArrowUp'?60:key==='ArrowDown'?-60:0;this.invalidate();}else return;e.preventDefault();});
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(canvas);this.resize();
  const frame=t=>{if(this.destroyed)return;this.raf=requestAnimationFrame(frame);if(!this.visible||document.hidden)return;if(this.dirty||(!this.reducedMotion&&t-(this.lastDraw||0)>100&&this.world?.shipments?.some(s=>s.status==='transit')))this.draw(t);};this.raf=requestAnimationFrame(frame);
 }
 get camera(){return this.cameras[this.level];}
 get data(){return ATLAS_GEOGRAPHY[this.level==='world'?'world':'latium'];}
 project(lon,lat){return atlasProject(lon,lat,this.data.bounds,this.width,this.height,this.camera);}
 resize(){const r=this.canvas.getBoundingClientRect();if(!r.width||!r.height)return;this.width=r.width;this.height=r.height;this.dpr=pixelDensity(this.width,this.height,globalThis.devicePixelRatio,'map');this.canvas.width=Math.round(this.width*this.dpr);this.canvas.height=Math.round(this.height*this.dpr);this.invalidate();}
 invalidate(){this.base=null;this.dirty=true;}
 setWorld(world){this.world=world;this.dirty=true;}
 setLevel(level){if(!['hinterland','world'].includes(level))throw new Error('Unknown atlas level');this.level=level;this.invalidate();}
 setVisible(value){this.visible=!!value;this.canvas.hidden=!value;if(value){this.resize();this.dirty=true;}}
 setReducedMotion(value){this.reducedMotion=!!value;this.dirty=true;}
 zoomBy(factor){if(!Number.isFinite(factor)||factor<=0)return;this.camera.zoom=Math.max(.6,Math.min(6,this.camera.zoom*factor));this.invalidate();}
 resetCamera(){Object.assign(this.camera,{zoom:1,x:0,y:0});this.invalidate();}
 screenForPlace(id){const place=atlasPlace(id);return place?this.project(place.lon,place.lat):null;}
 focusPlace(id){const place=atlasPlace(id);if(!place)return false;this.camera.zoom=Math.max(this.camera.zoom,2);const p=this.project(place.lon,place.lat);this.camera.x+=this.width*.48-p.x;this.camera.y+=this.height*.5-p.y;this.selected=id;this.invalidate();return true;}
 places(){const year=(this.world?.startYearBCE||240)-Math.floor((this.world?.day||0)/360);const [w,s,e,n]=this.data.bounds;return visiblePlaces(year).filter(p=>p.lon>=w&&p.lon<=e&&p.lat>=s&&p.lat<=n);}
 hit(p){return [...this.markers].reverse().find(m=>Math.hypot(m.x-p.x,m.y-p.y)<20||p.x>=m.x+9&&p.x<=m.x+9+m.labelWidth&&Math.abs(p.y-m.y)<12);}
 paths(ctx,geometry){
  const ring=coords=>{coords.forEach(([lon,lat],i)=>{const p=this.project(lon,lat);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);});};
  if(geometry.type==='Polygon')for(const r of geometry.coordinates){ring(r);ctx.closePath();}
  else if(geometry.type==='MultiPolygon')for(const polygon of geometry.coordinates)for(const r of polygon){ring(r);ctx.closePath();}
  else if(geometry.type==='LineString')ring(geometry.coordinates);
  else if(geometry.type==='MultiLineString')for(const r of geometry.coordinates)ring(r);
 }
 background(){
  const image=document.createElement('canvas');image.width=this.canvas.width;image.height=this.canvas.height;const c=image.getContext('2d');c.scale(this.dpr,this.dpr);
  const sea=c.createLinearGradient(0,0,0,this.height);sea.addColorStop(0,'#244a58');sea.addColorStop(1,'#527f83');c.fillStyle=sea;c.fillRect(0,0,this.width,this.height);
  c.strokeStyle='#b9d4c21b';c.lineWidth=.6;for(let y=0;y<this.height;y+=18){c.beginPath();for(let x=0;x<=this.width;x+=12){const yy=y+Math.sin(x*.014+y)*2;x?c.lineTo(x,yy):c.moveTo(x,yy);}c.stroke();}
  c.beginPath();for(const f of this.data.land.features)this.paths(c,f.geometry);
  c.shadowColor='#122c39aa';c.shadowBlur=18;c.shadowOffsetY=9;c.fillStyle='#b8bc87';c.fill('evenodd');c.shadowColor='transparent';
  const land=c.createLinearGradient(0,0,this.width,this.height);land.addColorStop(0,'#b5b886');land.addColorStop(.5,'#d8cc9e');land.addColorStop(1,'#99ac80');c.fillStyle=land;c.fill('evenodd');c.strokeStyle='#eee3b9';c.lineWidth=2;c.stroke();
  c.save();c.clip('evenodd');c.globalAlpha=.09;c.fillStyle='#4e5b30';for(let i=0;i<12000;i++){const x=(i*7919%10007)/10007*this.width,y=(i*3571%10009)/10009*this.height;c.fillRect(x,y,i%4?1:2,1);}c.restore();
  for(const f of this.data.rivers.features){c.beginPath();this.paths(c,f.geometry);c.strokeStyle='#e6dec0';c.lineWidth=this.level==='world'?2:6;c.stroke();c.strokeStyle='#578e99';c.lineWidth=this.level==='world'?1:3;c.stroke();}
  this.base=image;
 }
 draw(time=0){
  if(!this.base)this.background();const c=this.ctx;c.setTransform(1,0,0,1,0,0);c.drawImage(this.base,0,0);c.setTransform(this.dpr,0,0,this.dpr,0,0);
  const city=atlasPlace(this.world?.geography?.placeId||'ostia'),origin=this.project(city.lon,city.lat),roma=atlasPlace('roma'),junction=this.project(roma.lon,roma.lat);
  if(this.level==='hinterland'&&this.world?.geography?.atlasId==='ostia-castrum'){
   for(const link of ATLAS_NEIGHBOR_LINKS){const place=atlasPlace(link.placeId),p=this.project(place.lon,place.lat),route=this.world?.routes?.find(r=>r.from===link.neighborId&&r.type==='road');c.beginPath();c.moveTo(origin.x,origin.y);if(link.placeId!=='roma')c.lineTo(junction.x,junction.y);c.lineTo(p.x,p.y);c.strokeStyle=route?.closedUntil>(this.world?.day||0)?'#a85743':'#8d633d';c.lineWidth=2;c.setLineDash([4,4]);c.stroke();c.setLineDash([]);}
   for(const shipment of atlasCargoMarkers(this.world)){const p=this.project(shipment.lon,shipment.lat);if(shipment.mode==='ship')this.vessel(c,p.x,p.y,shipment.held?0:time);else this.cart(c,p.x,p.y);}
  }
  this.markers=[];const occupied=[];
  for(const place of this.places().sort((a,b)=>Number(b.id==='ostia'||b.id==='roma')-Number(a.id==='ostia'||a.id==='roma'))){
   const p=this.project(place.lon,place.lat);if(p.x<5||p.y<80||p.x>this.width-5||p.y>this.height-95)continue;const selected=this.selected===place.id,home=!!this.world?.geography&&place.id===city.id;
   c.save();c.translate(p.x,p.y);c.shadowColor='#1a302a77';c.shadowBlur=5;c.shadowOffsetY=3;c.fillStyle=home?'#a04732':'#f3e5b7';c.strokeStyle='#665035';c.lineWidth=1;c.beginPath();c.arc(0,0,selected?11:home?9:6,0,Math.PI*2);c.fill();c.stroke();c.shadowColor='transparent';c.fillStyle=home?'#fff0bc':'#6f573a';c.fillRect(-4,-5,3,8);c.fillRect(1,-7,3,10);c.restore();
   c.font=(home||selected?'bold ':'')+'14px Palatino Linotype, Palatino, Book Antiqua, Georgia';const labelWidth=c.measureText(place.name).width,box={x:p.x+12,y:p.y-10,w:labelWidth+6,h:20};const overlap=occupied.some(b=>box.x<b.x+b.w&&box.x+box.w>b.x&&box.y<b.y+b.h&&box.y+box.h>b.y);
   if(!overlap||home||selected){c.strokeStyle='#ede6cb';c.lineWidth=4;c.lineJoin='round';c.strokeText(place.name,p.x+12,p.y+5);c.fillStyle='#283b30';c.fillText(place.name,p.x+12,p.y+5);occupied.push(box);}
   this.markers.push({...p,place,labelWidth:overlap&&!home&&!selected?0:labelWidth});
  }
  const x=this.width-55,y=this.height-175;c.save();c.translate(x,y);c.fillStyle='#f5e6be';c.strokeStyle='#223f43';c.beginPath();c.moveTo(0,-24);c.lineTo(7,12);c.lineTo(0,5);c.lineTo(-7,12);c.closePath();c.fill();c.stroke();c.font='13px Palatino Linotype, Palatino, Book Antiqua, Georgia';c.textAlign='center';c.fillText('N',0,-32);c.restore();
  c.font='11px Palatino Linotype, Palatino, Book Antiqua, Georgia';c.fillStyle='#f7efd7';c.textAlign='left';c.fillText('Pleiades · Natural Earth · © OpenStreetMap contributors',this.width<600?12:100,this.height-(this.width<600?78:28));this.dirty=false;this.lastDraw=time;
 }
 vessel(c,x,y,t){c.save();c.translate(x,y+(this.reducedMotion?0:Math.sin(t/800)*1.5));c.fillStyle='#69452e';c.beginPath();c.moveTo(-8,2);c.lineTo(8,2);c.lineTo(4,7);c.lineTo(-4,7);c.closePath();c.fill();c.fillStyle='#f0dfad';c.beginPath();c.moveTo(0,-11);c.lineTo(0,1);c.lineTo(9,0);c.closePath();c.fill();c.restore();}
 cart(c,x,y){c.save();c.translate(x,y);c.fillStyle='#805b36';c.fillRect(-7,-4,14,8);c.fillStyle='#dfbd75';c.fillRect(-5,-7,10,6);c.fillStyle='#423c2e';for(const dx of [-5,5]){c.beginPath();c.arc(dx,5,2.5,0,Math.PI*2);c.fill();}c.restore();}
 destroy(){if(this.destroyed)return;this.destroyed=true;cancelAnimationFrame(this.raf);this.observer.disconnect();for(const [type,fn,options]of this.listeners)this.canvas.removeEventListener(type,fn,options);this.base=null;}
}
