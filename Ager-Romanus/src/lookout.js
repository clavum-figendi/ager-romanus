import {measuredRelief} from './colony-relief.js';
import {terrainElevation} from './regional-geography.js';
import {loadCanvasArt,drawIllustratedTree,TREE,drawCivicSprite} from './city-sprites.js';
import {lookFor,localTrees,treeFor} from './place-look.js';
import wayfarers from './wayfarers.js';
import {ruralGeography} from './hinterland-geo.js';
import {PLACE_COORDINATES} from './settlement-catalog.js';
import {TERRITORY_LAND} from './atlas-data.js';
import {ancientWater,marshAt} from './ancient-coast.js';
import {reliefImage,fbm,agePaper} from './cartography.js';
import {noise} from './scene-model.js';
import {drawRuralBuilding} from './rural-architecture.js';
import {ruralCulture} from './hinterland-detail.js';

// Distances are great-circle separations. The near view uses a local tangent
// plane in metres, centred at the gazetteer point, with north along -Y.
export function sightline(place,other){
 const rad=Math.PI/180,lat=place.lat*rad,b=other[1]*rad,d=(other[0]-place.lon)*rad;
 const h=Math.sin((b-lat)/2)**2+Math.cos(lat)*Math.cos(b)*Math.sin(d/2)**2;
 const angle=Math.atan2(Math.sin(d)*Math.cos(b),Math.cos(lat)*Math.sin(b)-Math.sin(lat)*Math.cos(b)*Math.cos(d));
 return {km:12742*Math.asin(Math.sqrt(h)),bearing:(Math.round(angle/rad)+360)%360,angle};
}

let last;
function ground(geo,season){
 if(last?.geo===geo&&last.season===season)return last;
 const sheet=reliefImage({bounds:geo.bounds,features:TERRITORY_LAND,width:900,elevation:geo.elevation,shade:3,water:ancientWater,fade:false});
 const {width:W,height:H,heights:z}=sheet,c=sheet.image.getContext('2d',{willReadFrequently:true});
 const trees=[],houses=[];
 c.save();c.scale(.5,.5);
 c.globalCompositeOperation='source-atop';
 for(const farm of geo.cells){
  c.save();c.beginPath();farm.polygon.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();
  const colors=season===1?['#dbb35e','#eaca72','#b2a448']:['#7c9340','#adb55c','#bc8847'];
  for(let i=0;i<10;i++){
   c.fillStyle=colors[Math.floor(noise(i,farm.x)*3)]+'b0';
   c.fillRect(farm.x-120,farm.y-120+i*24,240,23);
  }
  c.restore();houses.push([farm.x,farm.y]);
 }
 for(const [paths,color,l] of [[geo.tracks,'#e1c48a',6],[geo.roads,'#e6d19e',10],[geo.rivers,'#d7c88e',28],[geo.rivers,'#397b86',22]]){
  c.lineWidth=l;c.strokeStyle=color;c.lineJoin='round';
  for(const path of paths){c.beginPath();path.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();}
 }
 for(let y=5;y<1360;y+=12)for(let x=6;x<1800;x+=12){
  const u=x+noise(x,y)*10,v=y+noise(y,x)*10;
  if(z[(v>>1)*W+(u>>1)]<0)continue;
  if(marshAt(...geo.unproject(u,v))){c.fillStyle='#38727680';c.fillRect(x,y,16,12);continue;}
  if(fbm(x/180,y/180,42,4)>.52&&!geo.cells.some(f=>Math.abs(f.x-u)<70&&Math.abs(f.y-v)<70))trees.push([u,v]);
 }
 c.restore();
 // Patchwork of grazing, stubble and scrub. Keep the texture locked to
 // the ground when the observer turns.
 c.globalCompositeOperation='source-atop';
 for(let y=0;y<H;y+=2)for(let x=0;x<W;x+=2){
  const n=fbm(x/26,y/21,27,4);
  c.fillStyle=n>.48?'#364923':'#ffce60';
  c.globalAlpha=Math.min(.7,Math.abs(n-.48)*1.6);c.fillRect(x,y,2,2);
 }
 const pixels=c.getImageData(0,0,W,H).data;
 last={geo,season,z,pixels,W,H,trees,houses,frames:new Map()};
 return last;
}

// Keep decoded art shared with the city renderer, including on WebGL campaigns.
let caravan;
export function panorama(canvas,w,id){
 if(!caravan){caravan=new Image();caravan.src=wayfarers;}
 loadCanvasArt(()=>caravan.decode().catch(()=>{}).then(()=>{
  if(canvas.isConnected)paint(canvas,w,id);
 }));
}

// Project depth strips back to front and record visible depths so that
// groves and hamlets behind closer ridges are hidden.
function paint(canvas,w,id){
 const geo=ruralGeography(w),at=PLACE_COORDINATES[w.neighbors[id].name];
 if(!geo||!at)return;
 const {angle}=sightline(geo.place,at),a=Math.sin(angle),b=Math.cos(angle);
 const {z,pixels,W,H,trees,houses,frames}=ground(geo,Math.floor(w.day%360/90));
 const c=canvas.getContext('2d'),key=angle+'/'+w.weather;
 if(frames.has(key)){c.drawImage(frames.get(key),0,0);return;}
 const width=canvas.width,height=canvas.height,sky=c.createLinearGradient(0,0,0,205);
 const rain=['storm','rain'].includes(w.weather);
 sky.addColorStop(0,rain?'#3e5364':'#42748c');sky.addColorStop(.68,rain?'#a1adb1':'#f3d9ac');sky.addColorStop(1,'#eed2a1');
 c.fillStyle=sky;c.fillRect(0,0,width,height);
 const seed=Math.round(geo.place.lon*1000+angle*150);
 const sunX=110+noise(seed,12)*780;
 const sun=c.createRadialGradient(sunX,58,9,sunX,58,180);
 sun.addColorStop(0,'#fff6cf');sun.addColorStop(.08,'#ffe7a7aa');sun.addColorStop(1,'#ffd59500');
 if(!rain){c.fillStyle=sun;c.fillRect(0,0,width,250);}
 const clouds=c.getImageData(0,0,width,180);
 for(let y=0;y<180;y++)for(let x=0;x<width;x++){
  const k=4*(y*width+x),n=fbm(x/130,y/37,seed,6);
  const alpha=Math.max(0,Math.min(.84,(n-.4)*2.8));
  for(let t=0;t<3;t++)clouds.data[k+t]=clouds.data[k+t]*(1-alpha)+alpha*((rain?160:263)-t*12-85*(n-.46));
 }
 c.putImageData(clouds,0,0);
 const eye=geo.town.elevation+172,focal=640,horizon=104;
 // Extend the skyline beyond the local sheet using the coarser regional
 // DEM. The atmospheric wash hides the change in sampling resolution.
 const sample=measuredRelief(geo.place.id,true)?.sample??terrainElevation;
 const cosine=Math.cos(geo.place.lat*Math.PI/180);
 for(let d=42000;d>2580;d*=.965){
  const fog=Math.min(.92,.35+d/58000);
  const wash=c.createLinearGradient(0,horizon-42,0,horizon+Math.max(32,eye*focal/2580));
  wash.addColorStop(0,`rgb(${69+fog*163},${92+fog*121},${99+fog*87})`);
  wash.addColorStop(.58,`rgb(${133+fog*98},${151+fog*54},${154+fog*23})`);
  wash.addColorStop(1,'#e0cba8');
  c.fillStyle=wash;
  c.beginPath();c.moveTo(0,height);
  for(let x=0;x<=width;x+=4){
   const side=(x-width/2)*d/focal;
   const h=sample(geo.place.lon+(d*a+side*b)/(111320*cosine),geo.place.lat+(d*b-side*a)/111320);
   c.lineTo(x,horizon+(eye-Math.max(0,h))*focal/d+noise(x,d)*.9);
  }
  c.lineTo(width,height);c.fill();
 }
 const props=[];
 for(const [kind,points] of [['tree',trees],['house',houses]])for(const [x,y] of points){
  const dx=(x-900)*5,dy=(y-680)*5,d=dx*a-dy*b;
  if(d<280||d>2580)continue;
  const u=width/2+(dx*b+dy*a)*focal/d;
  if(u<0||u>=width)continue;
  const h=z[(y>>1)*W+(x>>1)];
  if(h>=0)props.push({kind,d,u,v:horizon+(eye-h)*focal/d});
 }
 props.sort((p,q)=>p.d-q.d);
 const culture=ruralCulture(w),prev=new Float32Array(width).fill(0);
 const depth=new Uint16Array(width*height);
 const buffer=c.getImageData(0,0,width,height),data=buffer.data;

 for(let d=2580;d>=130;d-=6){
  const fog=Math.min(.91,(d/2680)**2*(rain?1.18:.96));
  for(let x=0;x<width;x++){
   const side=(x-width/2)*d/focal;
   const i=Math.floor(W/2+(d*a+side*b)/10),j=Math.floor(H/2+(-d*b+side*a)/10);
   if(i<0||i>=W||j<0||j>=H)continue;
   const q=j*W+i,h=z[q],v=Math.floor(horizon+(eye-Math.max(0,h))*focal/d);
   const top=prev[x]||v;prev[x]=v;
   const grain=noise(x,d)*17-6,foam=noise(x>>3,d)> .87?30:0;
   const r=h<0?37+foam:pixels[4*q],g=h<0?112+foam:pixels[4*q+1],blue=h<0?128+foam:pixels[4*q+2];
   for(let y=Math.max(0,Math.min(v,top));y<=Math.min(height-1,Math.max(v,top));y++){
    const k=4*(y*width+x);
    depth[y*width+x]=d;data[k]=r*(1-fog)+fog*231+grain;data[k+1]=g*(1-fog)+fog*206+grain;data[k+2]=blue*(1-fog)+fog*170+grain;data[k+3]=255;
   }
  }
 }
 c.putImageData(buffer,0,0);
 const look=lookFor(w.geography),extra=localTrees(w.geography);
 for(const {kind,d,u,v} of props.reverse()){
  if(v>height+40||v<0||(depth[Math.floor(v)*width+Math.floor(u)]||d)<d-65)continue;
  c.globalAlpha=1-.78*(d/2580)**2;
  if(kind==='tree'){
   const species=treeFor(look,noise(u,d),extra);
   drawIllustratedTree(c,{x:u,y:v},TREE[species]??TREE.oak,(15500+noise(d,u)*13800)/d);
  }
  else drawRuralBuilding(c,u,v,{culture,rank:2,scale:490/d});
 }
 c.globalAlpha=1;
 // The foreground is the symbolic town edge, below the elevated observer.
 for(let i=0;i<24;i++){
  const x=i*46-26,kind=treeFor(look,noise(seed,i),extra);
  drawIllustratedTree(c,{x,y:485+noise(i,seed)*46},TREE[kind]??TREE.oak,90+noise(seed,i+39)*114);
 }
 if(culture==='italic'){
  c.save();c.translate(130,470);c.scale(3.2,3.2);drawCivicSprite(c,'temple',{x:0,y:0},0);c.restore();
 }else drawRuralBuilding(c,170,445,{culture,rank:3,scale:1.9});
 c.save();c.translate(824,459);c.scale(3.6,3.6);drawCivicSprite(c,'market',{x:0,y:0},0);c.restore();
 if(caravan.naturalWidth)c.drawImage(caravan,0,0,400,400,350+noise(seed,5)*90,288,230,230);
 for(let i=0;i<8;i++)drawIllustratedTree(c,{x:i%2?1000-i*15:i*15,y:531},TREE[treeFor(look,noise(seed,91+i),extra)]??TREE.pine,160+noise(i,seed)*154);
 agePaper(c,width,height);
 const copy=document.createElement('canvas');copy.width=width;copy.height=height;copy.getContext('2d').drawImage(canvas,0,0);
 if(frames.size>=4)frames.clear();frames.set(key,copy);
}
