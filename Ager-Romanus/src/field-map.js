import { translate } from './localization.js';
import {TERRITORY_LAND} from './atlas-data.js';
import {ANCIENT_SEA,ancientWater,inRing,marshAt} from './ancient-coast.js';
import {reliefImage,compassRose,agePaper,woodGlyph,fbm,engraveCoast,engraveSea,mapName} from './cartography.js';
import {noise} from './scene-model.js';
import {drawRuralBuilding} from './rural-architecture.js';
import {estateLane} from './hinterland-model.js';

function line(c,points,ink,width,dashes=[]){
 c.beginPath();
 points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
 c.strokeStyle=ink;c.lineWidth=width;c.setLineDash(dashes);c.stroke();c.setLineDash([]);
}

// Contour two triangles in each sampled DEM cell. Discard cells touching
// sea, where the sentinel is a mask rather than an observed elevation.
export function contours(c,raster,step){
 const {width:w,height:h,heights:z}=raster;
 c.save();c.beginPath();
 function triangle(a,b,d){
  const lo=Math.min(a[2],b[2],d[2]),hi=Math.max(a[2],b[2],d[2]);
  if(lo<0)return;
  for(let level=(Math.floor(lo/step)+1)*step;level<=hi;level+=step){
   let first=true;
   function cut(u,v){
    if((u[2]<level)===(v[2]<level))return;
    const t=(level-u[2])/(v[2]-u[2]),x=u[0]+t*(v[0]-u[0]),y=u[1]+t*(v[1]-u[1]);
    if(first)c.moveTo(x,y);else c.lineTo(x,y);
    first=false;
   }
   cut(a,b);cut(b,d);cut(d,a);
  }
 }
 const point=(x,y)=>[x+.5,y+.5,z[y*w+x]];
 for(let y=0;y<h-5;y+=5)for(let x=0;x<w-5;x+=5){
  const a=point(x,y),b=point(x+5,y),d=point(x+5,y+5),f=point(x,y+5);
  triangle(a,b,d);triangle(a,d,f);
 }
 c.strokeStyle='#69432150';c.lineWidth=.85;c.stroke();c.restore();
}

// Retain only the most recent sheet. The ink for the changing holdings is
// painted separately, so selecting a farm never rebuilds the terrain.
let ground;
function base(model){
 const {geo,extent:{width:W,height:H}}=model;
 if(geo&&ground?.geo===geo)return ground.paper;
 const paper=document.createElement('canvas');paper.width=W;paper.height=H;
 const c=paper.getContext('2d');
 c.fillStyle='#ddc796';c.fillRect(0,0,W,H);
 if(geo){
  const layer=reliefImage({bounds:geo.bounds,features:TERRITORY_LAND,width:900,
   elevation:geo.elevation,shade:geo.inDem?3:1.75,water:ancientWater,fade:false});
  if(geo.inDem)contours(layer.image.getContext('2d'),layer,geo.contourStep);
  const sea=c.createLinearGradient(0,0,W,H);
  sea.addColorStop(0,'#1c5560');sea.addColorStop(1,'#71b4aa');
  c.fillStyle=sea;c.fillRect(0,0,W,H);
  for(let i=0;i<1200;i++){
   const x=noise(i,99)*W,y=noise(i,3)*H;
   line(c,[[x,y],[x+10,y-2],[x+22,y]],'#d6f7df65',2);
  }
  engraveSea(c,W,H);
  const shore=new Path2D();
  for(const s of ANCIENT_SEA){
   const points=s.shore.map(p=>geo.project(...p));
   if(!points.some(([x,y])=>x>-100&&x<W+100&&y>-100&&y<H+100))continue;
   points.forEach(([x,y],i)=>i?shore.lineTo(x,y):shore.moveTo(x,y));
  }
  engraveCoast(c,shore,document.createElement('canvas'),1,5);
  c.drawImage(layer.image,0,0,W,H);
  c.strokeStyle='#efd696';c.lineWidth=7;c.stroke(shore);
  const marshNames=new Map();
  for(let y=8;y<H;y+=17)for(let x=4;x<W;x+=19){
   const u=x+noise(x,y)*16,v=y+noise(y,x)*14,p=geo.unproject(u,v);
   if(!geo.onLand(...p))continue;
   const marsh=marshAt(...p);
   if(marsh){
    const group=marshNames.get(marsh.name)??[0,0,0];
    group[0]+=u;group[1]+=v;group[2]++;marshNames.set(marsh.name,group);
    c.fillStyle='#45776240';c.fillRect(x,y,20,18);
    line(c,[[u-6,v-8],[u,v],[u+2,v-12]],'#506643ac',3);
    line(c,[[u-8,v+3],[u+11,v+3]],'#53807a',2);
   }else if(fbm(u*.004,v*.004,18,4)>.57)woodGlyph(c,u,v,6+noise(x,y)*6,x+y);
  }
  for(const r of geo.roads){line(c,r,'#6c4d2d',13);line(c,r,'#f3d9a5',7);}
  for(const t of geo.tracks)line(c,t,'#86613d',4,[12,6]);
  for(const r of geo.rivers){
   line(c,r,'#ecdfac',29);line(c,r,'#276377',23);line(c,r,'#76b5af',13);line(c,r,'#c3e3d8',2,[9,15]);
  }
  if(geo.place.id==='ostia'){
   mapName(c,'Mare Tyrrhenum',390,770,{size:56,spacing:9,angle:-.45,color:'#f9edc9',halo:'#204c4a',alpha:.93});
   mapName(c,'Tiberis',1300,447,{size:36,spacing:5,angle:-.49,color:'#104648',halo:'#ede4b8'});
  }
  for(const [name,[x,y,count]] of marshNames)if(count>250)
    mapName(c,name,x/count,y/count,{size:37,spacing:3,color:'#244c37',angle:-.16});
  ground={geo,paper};
 }
 agePaper(c,W,H);
 return paper;
}

export const palette=['#b76540','#e6b856','#7c9f64','#38857b'];
function fillFor(e,layer,work){
 if(layer==='moisture')return work;
 if(layer==='soil')return palette[e.soil<85?0:e.soil<90?1:e.soil<96?2:3];
 if(layer==='access')return palette[e.connected?3:0];
 if(layer==='work')return work==null?'#b8ab93':palette[work<70?0:work<90?1:work<100?2:3];
 return e.crop==='grain'?({'Growing':'#98ae54','Ripening':'#ebbc46','Stubble / recovery':'#c79960'}[e.production.stage]):'#4c8059';
}

export function paintSurvey(canvas,model,culture,layer,selected,work,jobs){
 const {width:W,height:H}=model.extent;
 canvas.width=W;canvas.height=H;
 const c=canvas.getContext('2d');
 c.drawImage(base(model),0,0);
 c.lineJoin='round';
 for(const e of model.estates){
  const road=estateLane(model,e);
  line(c,road,'#68553f',10);line(c,road,'#edd7a5',5);
 }
 for(const e of model.estates){
  const p=e.polygon,x=e.x,y=e.y;
  c.save();
  line(c,[...p,p[0]],'#715331',6);
  c.fillStyle=fillFor(e,layer,work[e.id]);c.fill();c.clip();
  c.translate(x,y);c.rotate((e.id%3-1)*.52);
  for(let u=-240;u<240;u+=10){
   line(c,[[u,-240],[u,240]],'#3a271b3d',3);
   line(c,[[u+3,-240],[u+3,240]],'#fff9cd4d',2);
   if(e.crop!=='grain'&&u%20===0)for(let v=-200;v<200;v+=22)woodGlyph(c,u,v,4,e.id+v);
  }
  c.restore();
  const edge=[...p,p[0]];
  if(layer==='crops'&&e.grove){
   for(let j=0;j<5;j++)if(inRing(x+j*20-40,y-45,p))woodGlyph(c,x+j*20-40,y-45,5,e.id+j);
  }
  if(e.id===selected){line(c,edge,'#7c2415',17);line(c,edge,'#fff1a3',8);}
  if(jobs.has(e.id))line(c,edge,'#fffbe6',6,[10,8]);
  drawRuralBuilding(c,x,y-27,{culture,rank:e.id%3,scale:.51});
  c.fillStyle=e.id===selected?'#872817':'#372a1ce6';c.strokeStyle='#ffe2a3';c.lineWidth=3;
  c.beginPath();c.roundRect(x-35,y-3,70,51,13);c.fill();c.stroke();
  c.fillStyle='#fff0c7';c.font='bold 39px Ager Serif, Palatino, Georgia';c.textAlign='center';c.fillText(String(e.id+1),x,y+35);
 }
 for(const h of model.hamlets)drawRuralBuilding(c,h.x,h.y,{culture,rank:0,scale:.46});
 const {x,y,name}=model.city;
 for(const [dx,dy] of [[-45,-30],[35,-24],[0,0]])drawRuralBuilding(c,x+dx,y+dy,{culture,rank:3,scale:.72});
 c.textAlign='center';c.font='bold 36px Ager Serif, Palatino, Georgia';c.lineWidth=9;c.strokeStyle='#f8ebc6';c.strokeText(translate(name),x,y+36);c.fillStyle='#512d1b';c.fillText(translate(name),x,y+36);
 if(model.geo){
  compassRose(c,86,118,66);
  c.fillStyle='#fff1ccdf';c.fillRect(25,H-100,346,75);
  c.font='bold 28px Ager Serif, Palatino, Georgia';c.fillStyle='#3c2616';c.fillText(translate('1 Roman mile · 1.48 km'),198,H-63);
  line(c,[[50,H-44],[346,H-44]],'#382717',7);
  for(const u of [50,198,346])line(c,[[u,H-55],[u,H-35]],'#382717',5);
 }
 c.strokeStyle='#4b3425';c.lineWidth=8;c.strokeRect(4,4,W-8,H-8);
 c.strokeStyle='#ffe0a2';c.lineWidth=3;c.strokeRect(10,10,W-20,H-20);
}
export function pointEstate(canvas,model,event){
 const box=canvas.getBoundingClientRect();
 const x=(event.clientX-box.left)*canvas.width/box.width,y=(event.clientY-box.top)*canvas.height/box.height;
 return model.estates.find(e=>inRing(x,y,e.polygon));
}
