import { translate } from './localization.js';
// Hand-drawn cartographic dressing for the region and world maps: shaded relief
// for places without a surveyed elevation raster, engraved coasts, woods, names,
// compass rose, scale bar and cartouche. Presentation only. Mountain chains and
// river courses are generalised schematic lines (degrees, WGS84), not surveys,
// and nothing here is read by the simulation.
import {noise} from './scene-model.js';
import {coastDistances,shadeRaster} from './relief-kernel.js';

const smooth=t=>t*t*(3-2*t),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
/** Smoothly interpolated lattice noise in [0,1). */
export function valueNoise(x,y,seed=0){
 const ix=Math.floor(x),iy=Math.floor(y),fx=smooth(x-ix),fy=smooth(y-iy),h=(a,b)=>noise(a+seed*1013,b);
 const a=h(ix,iy),b=h(ix+1,iy),c=h(ix,iy+1),d=h(ix+1,iy+1);return a+(b-a)*fx+(c-a)*fy+(a-b-c+d)*fx*fy;
}
export function fbm(x,y,seed=0,octaves=5){let sum=0,amp=.5,norm=0;for(let o=0;o<octaves;o++){sum+=valueNoise(x,y,seed+o*31)*amp;norm+=amp;amp*=.5;x*=2.03;y*=2.03;}return sum/norm;}

/** Trace GeoJSON (Multi)Polygon / (Multi)LineString geometry through a projection. */
function tracePath(ctx,geometry,project){
 const ring=(coords,close)=>{coords.forEach(([lon,lat],i)=>{const [x,y]=project(lon,lat);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});if(close)ctx.closePath();};
 const {type,coordinates:c}=geometry;
 if(type==='Polygon')for(const r of c)ring(r,true);
 else if(type==='MultiPolygon')for(const p of c)for(const r of p)ring(r,true);
 else if(type==='LineString')ring(c,false);
 else if(type==='MultiLineString')for(const r of c)ring(r,false);
}

// Principal chains of the Mediterranean, as [relief metres, half-width degrees, course].
const RANGES=Object.freeze([
 [2900,.42,[[5.8,44.0],[6.8,45.0],[7.4,45.9],[8.6,46.3],[10.2,46.5],[11.8,46.6],[13.7,46.4],[15.6,47.2]]],
 [1500,.32,[[8.4,44.4],[9.8,44.25],[11.3,43.95],[12.6,43.2],[13.4,42.45],[14.2,41.85],[15.1,41.0],[15.9,40.1],[16.2,39.1],[16.1,38.3]]],
 [2300,.34,[[-1.8,43.1],[-.3,42.85],[1.2,42.6],[2.8,42.45]]],
 [1700,.4,[[-6.8,43.0],[-5.0,43.05],[-3.2,43.0]]],
 [1500,.32,[[-6.6,40.2],[-5.0,40.3],[-3.6,40.8]]],
 [2300,.36,[[-5.4,36.7],[-3.6,37.05],[-2.2,37.4],[-1.0,38.2]]],
 [2800,.55,[[-9.4,30.6],[-7.6,31.2],[-5.6,32.2],[-4.0,32.9],[-2.0,33.4]]],
 [1700,.42,[[-2.0,34.8],[.6,35.4],[3.2,36.0],[5.4,36.2],[7.4,36.0],[9.0,35.6]]],
 [1600,.42,[[14.0,45.8],[15.6,44.6],[17.4,43.6],[19.0,42.6],[20.2,41.6]]],
 [1800,.36,[[20.4,40.9],[21.1,40.0],[21.7,39.1],[22.0,38.4]]],
 [1600,.36,[[22.4,43.6],[24.0,42.9],[25.6,42.75],[27.2,42.75]]],
 [1800,.4,[[22.6,41.9],[24.2,41.6],[25.6,41.5]]],
 [2100,.5,[[28.8,37.0],[30.6,37.1],[32.6,36.8],[34.4,37.2],[36.0,37.8],[37.6,38.2]]],
 [1700,.3,[[8.9,40.6],[9.3,40.0],[9.4,39.4]]],
 [1400,.24,[[9.0,42.6],[9.2,42.1],[9.3,41.7]]],
 [1300,.26,[[13.4,37.9],[14.3,37.9],[15.0,37.75]]],
 [1600,.3,[[35.7,34.1],[36.3,35.2],[36.6,36.0]]],
]);
// Rivers absent from the Natural Earth layer, as generalised courses.
export const WORLD_RIVERS=Object.freeze([
 ['Padus',[[7.6,44.9],[9.0,45.1],[10.5,45.0],[11.8,45.0],[12.4,44.95]]],
 ['Rhodanus',[[6.2,46.2],[5.0,45.8],[4.8,45.0],[4.7,44.0],[4.6,43.4]]],
 ['Iberus',[[-4.0,43.0],[-2.5,42.5],[-1.0,41.8],[.5,41.0],[.85,40.7]]],
 ['Baetis',[[-3.0,37.9],[-4.8,37.9],[-6.0,37.4],[-6.35,36.8]]],
 ['Tagus',[[-2.0,40.4],[-4.0,39.9],[-6.0,39.7],[-8.4,39.2],[-9.2,38.7]]],
 ['Danuvius',[[18.7,46.0],[20.3,45.3],[22.5,44.6],[24.5,43.7],[26.5,44.1],[28.0,44.6],[29.6,45.2]]],
 ['Nilus',[[31.2,29.0],[31.2,30.1],[30.6,30.9],[30.4,31.4]]],
 ['',[[31.2,30.1],[31.5,30.8],[31.8,31.5]]],
 ['Halys',[[36.8,39.7],[34.6,39.2],[34.0,40.6],[35.9,41.7]]],
 ['Arnus',[[11.7,43.8],[11.25,43.77],[10.3,43.68]]],
]);
export const WORLD_SEAS=Object.freeze([
 ['Mare Tyrrhenum',12.4,39.5,16,0],['Mare Adriaticum',15.9,42.7,15,-.6],['Mare Ionium',18.6,37.3,16,0],['Mare Aegaeum',25.0,38.7,14,-1.15],
 ['Mare Libycum',23.0,33.5,16,0],['Mare Balearicum',3.6,39.1,15,0],['Mare Ligusticum',8.2,43.4,12,0],['Pontus Euxinus',33.4,43.4,16,0],
 ['Mare Aegyptium',29.0,33.0,14,0],['Oceanus Atlanticus',-7.0,36.1,14,-1.2],['Mare Siculum',14.8,35.2,13,0],
]);

/**
 * Shaded relief raster for a bounded window. `elevation(lon,lat,coastKm)` gives
 * metres for land; land is masked from the GeoJSON features. Distances use a
 * two-pass chamfer transform, so the cost is linear in raster size.
 */
export function reliefImage({bounds,features,width,elevation,shade=1,water=null,fade=true}){
 const [w,s,e,n]=bounds,cos=Math.cos((s+n)*Math.PI/360),W=width,H=Math.round(width*(n-s)/((e-w)*cos));
 const lonPx=(e-w)/W,latPx=(n-s)/H,kmPx=lonPx*111.32*cos;
 const mask=document.createElement('canvas');mask.width=W;mask.height=H;const m=mask.getContext('2d',{willReadFrequently:true});
 m.beginPath();for(const f of features)tracePath(m,f.geometry,(lon,lat)=>[(lon-w)/lonPx,(n-lat)/latPx]);m.fill('evenodd');
 const alpha=m.getImageData(0,0,W,H).data,dist=new Float32Array(W*H);
 for(let i=0;i<W*H;i++)dist[i]=alpha[i*4+3]>127&&!(water&&water(w+(i%W+.5)*lonPx,n-(Math.floor(i/W)+.5)*latPx))?1e9:0;
 coastDistances(dist,W,H);
 const heights=new Float32Array(W*H);
 for(let y=0;y<H;y++){const lat=n-(y+.5)*latPx;for(let x=0;x<W;x++){const i=y*W+x;heights[i]=dist[i]?Math.max(0,elevation(w+(x+.5)*lonPx,lat,dist[i]*kmPx)):-1;}}
 const out=m.createImageData(W,H);
 shadeRaster(out.data,heights,W,H,w,n,lonPx,latPx,shade,fade);
 m.putImageData(out,0,0);
 return {image:mask,bounds,heights,width:W,height:H,sample(lon,lat){const x=Math.floor((lon-w)/lonPx),y=Math.floor((n-lat)/latPx);return x<0||y<0||x>=W||y>=H?null:heights[y*W+x];}};
}

/** The pieces of a course, measured once: every pixel of a map asks how far it is from them. */
const pieces=(course,cos)=>course.slice(1).map(([bx,by],i)=>{const [ax,ay]=course[i],dx=(bx-ax)*cos,dy=by-ay;return {ax:ax*cos,ay,dx,dy,per:1/(dx*dx+dy*dy||1)};});
/** Distance from a point, its longitude shortened by the cosine, to the nearest piece. */
const distanceTo=(list,px,py)=>{
 let least=Infinity;
 for(let i=0;i<list.length;i++){const s=list[i],x=px-s.ax,y=py-s.ay,t=clamp((x*s.dx+y*s.dy)*s.per,0,1),u=x-t*s.dx,v=y-t*s.dy,d=u*u+v*v;if(d<least)least=d;}
 return Math.sqrt(least);
};
/** Elevation for a frontier window: coastal rise, rolling noise, named peaks and river valleys. */
export function profileElevation(profile){
 const [,s,,n]=profile.bounds,cos=Math.cos((s+n)*Math.PI/360),rivers=profile.rivers.flatMap(r=>pieces(r,cos));
 return (lon,lat,coastKm)=>{
  const coast=Math.min(1,coastKm/9),ridge=1-Math.abs(fbm(lon*9,lat*9,19)*2-1);
  let h=coast*(50+520*fbm(lon*4.5,lat*4.5,7)**1.7+300*ridge*ridge*fbm(lon*2.5,lat*2.5,3));
  for(const [,plon,plat,size] of profile.peaks){const d=Math.hypot((lon-plon)*cos,lat-plat),sig=.04+.035*size;h+=size*640*Math.exp(-(((d/sig))**2))*(.7+.6*ridge);}
  const river=distanceTo(rivers,lon*cos,lat);
  return h*(1-.72*Math.exp(-(((river/.028))**2)));
 };
}
/** Elevation for the Mediterranean overview: chains as ridges over rolling lowland. */
export function worldElevation(){
 const cos=Math.cos(37.5*Math.PI/180),// A range is felt within three times its width: most pixels lie outside the frame of most ranges.
  chains=RANGES.map(([height,width,course])=>{const xs=course.map(p=>p[0]*cos),ys=course.map(p=>p[1]),reach=width*3;return {height,width,list:pieces(course,cos),w:Math.min(...xs)-reach,e:Math.max(...xs)+reach,s:Math.min(...ys)-reach,n:Math.max(...ys)+reach};});
 return (lon,lat,coastKm)=>{
  let h=Math.min(1,coastKm/45)*(60+380*fbm(lon*.7,lat*.7,5)**1.5);
  const px=lon*cos;
  for(const c of chains){if(px<c.w||px>c.e||lat<c.s||lat>c.n)continue;const d=distanceTo(c.list,px,lat);if(d<c.width*3){const ridge=1-Math.abs(fbm(lon*5,lat*5,13)*2-1);h=Math.max(h,c.height*Math.exp(-(((d/c.width))**2))*(.25+.75*fbm(lon*2.6,lat*2.6,11))*(.45+.7*ridge));}}
  return h;
 };
}

/** Pale shallows and engraved ripple lines on the sea side of a coast path. */
export function engraveCoast(c,coast,layer,dpr,scale=1){
 c.save();c.lineJoin='round';
 for(const [w,color] of [[46,'#7aa7a018'],[26,'#8db7ab2a'],[12,'#a8cbb54a']]){c.strokeStyle=color;c.lineWidth=w*scale;c.stroke(coast);}
 c.restore();
 if(layer.width!==c.canvas.width||layer.height!==c.canvas.height){layer.width=c.canvas.width;layer.height=c.canvas.height;}
 const l=layer.getContext('2d');l.setTransform(1,0,0,1,0,0);l.clearRect(0,0,layer.width,layer.height);l.setTransform(dpr,0,0,dpr,0,0);l.lineJoin='round';
 for(const [outer,inner] of [[38,35.6],[27,24.8],[17,15],[8.5,6.8]]){l.globalCompositeOperation='source-over';l.strokeStyle='#e8efe0';l.lineWidth=outer*scale;l.stroke(coast);l.globalCompositeOperation='destination-out';l.lineWidth=outer*scale-(outer-inner);l.stroke(coast);}
 l.globalCompositeOperation='source-over';
 c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=.26;c.drawImage(layer,0,0);c.restore();
}

/** Fine horizontal engraving across open water. */
export function engraveSea(c,width,height){
 c.save();c.strokeStyle='#d8e6dc';c.globalAlpha=.06;c.lineWidth=.7;
 for(let y=3;y<height;y+=6){c.beginPath();for(let x=0;x<=width;x+=16){const yy=y+Math.sin(x*.011+y*.7)*1.1;x?c.lineTo(x,yy):c.moveTo(x,yy);}c.stroke();}
 c.restore();
}

let paper=null;
/** Laid-paper grain and a soft vignette over the whole sheet. */
export function agePaper(c,width,height){
 if(!paper&&typeof document!=='undefined'){paper=document.createElement('canvas');paper.width=paper.height=256;const p=paper.getContext('2d'),img=p.createImageData(256,256);
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){const v=fbm(x/22,y/22,77,4)*.7+noise(x,y+9000)*.3,i=(y*256+x)*4;img.data[i]=img.data[i+1]=img.data[i+2]=Math.round(150+v*105);img.data[i+3]=255;}p.putImageData(img,0,0);}
 c.save();
 if(paper){c.globalCompositeOperation='multiply';c.globalAlpha=.22;c.fillStyle=c.createPattern(paper,'repeat');c.fillRect(0,0,width,height);}
 c.globalCompositeOperation='source-over';c.globalAlpha=1;
 const v=c.createRadialGradient(width/2,height/2,Math.min(width,height)*.35,width/2,height/2,Math.hypot(width,height)*.62);v.addColorStop(0,'#2a1c0e00');v.addColorStop(1,'#2a1c0e66');c.fillStyle=v;c.fillRect(0,0,width,height);
 c.restore();
}

/** Clustered tree glyphs, lit from the north-west. */
export function woodGlyph(c,x,y,r,seed){
 for(let k=0;k<3;k++){const ox=x+(noise(seed,k)-.5)*r*3.2,oy=y+(noise(seed,k+7)-.5)*r*2.2,rr=r*(.75+noise(seed,k+3)*.5);
  c.fillStyle='#2f3a2240';c.beginPath();c.ellipse(ox+rr*.45,oy+rr*.55,rr,rr*.5,0,0,Math.PI*2);c.fill();
  c.fillStyle='#4f6a3e';c.beginPath();c.arc(ox,oy,rr,0,Math.PI*2);c.fill();
  c.fillStyle='#7f9a5e';c.beginPath();c.arc(ox-rr*.3,oy-rr*.32,rr*.5,0,Math.PI*2);c.fill();}
}

/** Letter-spaced italic name with a paper halo. */
export function mapName(c,text,x,y,{size=14,color='#5d4b2f',halo='#efe4c4',spacing=3,angle=0,alpha=.8}={}){
 text=translate(text);
 c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha=alpha;c.font=`italic ${size}px Ager Serif, Palatino, Georgia, "Times New Roman", serif`;c.textAlign='center';c.textBaseline='middle';
 if('letterSpacing' in c)c.letterSpacing=`${spacing}px`;
 c.lineJoin='round';c.strokeStyle=halo;c.lineWidth=3;c.strokeText(text,0,0);c.fillStyle=color;c.fillText(text,0,0);c.restore();
}

/** The eight winds of Vitruvius (1.6) and Pliny (2.119), clockwise from the north. */
const WINDS=['SEPT.','AQU.','SOL.','EUR.','AUS.','AFR.','FAV.','COR.'];
/** A wind plate in place of the sea chart's compass rose, which is a thing of the thirteenth century: a ring cut by
 * eight spokes, a pointer to Septentrio, and from a legible size up the other seven winds by their Latin names. */
export function compassRose(c,x,y,r){
 const ring=r*.72,face='Ager Serif, Palatino, Georgia';
 c.save();c.translate(x,y);c.lineJoin='round';
 c.strokeStyle='#3b2f1f';c.lineWidth=1;c.fillStyle='#f3e6c2d9';c.beginPath();c.arc(0,0,ring,0,Math.PI*2);c.fill();c.stroke();
 c.globalAlpha=.55;for(let i=0;i<8;i++){const a=i*Math.PI/4;c.beginPath();c.moveTo(Math.sin(a)*r*.14,-Math.cos(a)*r*.14);c.lineTo(Math.sin(a)*ring,-Math.cos(a)*ring);c.stroke();}c.globalAlpha=1;
 c.beginPath();c.moveTo(0,-r);c.lineTo(r*.11,-r*.1);c.lineTo(-r*.11,-r*.1);c.closePath();c.fillStyle='#3b2f1f';c.fill();
 c.fillStyle='#b4873f';c.beginPath();c.arc(0,0,r*.08,0,Math.PI*2);c.fill();c.stroke();
 c.textAlign='center';c.strokeStyle='#f3e6c2';c.lineWidth=3;c.fillStyle='#3b2f1f';
 const name=(text,px,py)=>{c.strokeText(text,px,py);c.fillText(text,px,py);};
 c.font=`bold ${Math.max(9,Math.round(r*.24))}px ${face}`;c.textBaseline='bottom';name(WINDS[0],0,-r-2);
 if(r>=56){c.font=`${Math.round(r*.15)}px ${face}`;c.textBaseline='middle';for(let i=1;i<8;i++){const a=i*Math.PI/4;name(WINDS[i],Math.sin(a)*ring*.66,-Math.cos(a)*ring*.66);}}
 c.restore();
}

const MILE_KM=1.48;
/** Scale bar in Roman miles (mille passus), with the kilometre equivalent. */
export function scaleBar(c,x,y,pxPerKm){
 const miles=[1,2,5,10,20,50,100,200,500].find(m=>m*MILE_KM*pxPerKm>=70)??500,len=miles*MILE_KM*pxPerKm;if(len>260||!Number.isFinite(len))return;
 const plate=Math.max(len+16,118);
 c.save();c.fillStyle='#f3e6c2cc';c.beginPath();c.roundRect(x+(len-plate)/2,y-24,plate,44,6);c.fill();
 c.strokeStyle='#3b2f1f';c.lineWidth=1;for(let i=0;i<4;i++){c.fillStyle=i%2?'#f6ecd0':'#3b2f1f';c.fillRect(x+i*len/4,y,len/4,5);}c.strokeRect(x,y,len,5);
 c.font='11px Ager Serif, Palatino, Georgia';c.fillStyle='#3b2f1f';c.textAlign='center';for(const [k,t] of [[0,'0'],[.5,String(miles/2)],[1,String(miles)]])c.fillText(t,x+k*len,y-5);
 c.font='italic 11px Ager Serif, Palatino, Georgia';c.fillText(`${translate('Roman miles')} · ${Math.round(miles*MILE_KM)} km`,x+len/2,y+16);c.restore();
}

const TITLE='italic 19px Ager Serif, Palatino, Georgia',UNDER='12px Ager Serif, Palatino, Georgia';
/** The room a title cartouche takes, [left, top, right, bottom]. */
export function cartoucheBox(c,x,y,title,subtitle){
 c.save();c.font=TITLE;const wide=c.measureText(translate(title)).width;c.font=UNDER;const w=Math.max(wide,c.measureText(translate(subtitle)).width)+44;c.restore();
 return [x,y,x+w,y+54];
}
/** Title cartouche with a double rule and scrolled ends. */
export function cartouche(c,x,y,title,subtitle){
 const [,,right,bottom]=cartoucheBox(c,x,y,title,subtitle),w=right-x,h=bottom-y;
 title=translate(title);subtitle=translate(subtitle);c.save();
 c.shadowColor='#1b120a66';c.shadowBlur=10;c.shadowOffsetY=3;c.fillStyle='#f1e3bd';c.beginPath();c.roundRect(x,y,w,h,4);c.fill();c.shadowColor='transparent';
 c.strokeStyle='#5b4528';c.lineWidth=1.5;c.strokeRect(x+3.5,y+3.5,w-7,h-7);c.lineWidth=.6;c.strokeRect(x+6.5,y+6.5,w-13,h-13);
 for(const sx of [x,x+w]){c.fillStyle='#d9c393';c.beginPath();c.ellipse(sx,y+h/2,7,h/2-4,0,0,Math.PI*2);c.fill();c.stroke();c.beginPath();c.arc(sx,y+h/2,3,0,Math.PI*2);c.stroke();}
 c.textAlign='center';c.fillStyle='#2f2416';c.font=TITLE;c.fillText(title,x+w/2,y+26);c.font=UNDER;c.fillStyle='#6a5435';c.fillText(subtitle,x+w/2,y+43);
 c.restore();
}
