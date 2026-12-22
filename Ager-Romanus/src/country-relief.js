// A metric height field under the same estate polygons and street plan as
// the other two views. Farm buildings and trees are illustrative at this scale.
import * as T from 'three';
import {noise,masonryOf} from './scene-model.js';
import {townMask,wallPieces} from './town-circuit.js';
import {estateLane,localFreight} from './hinterland-model.js';
import {RURAL_WIDTH as W,RURAL_HEIGHT as H} from './hinterland-geo.js';

const tilt=.72,cos=Math.sqrt(1-tilt*tilt),nx=180,nz=136;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function countrySurface(geo){
 const grid=new Float32Array((nx+1)*(nz+1));
 const {town}=geo;
 // Keep the town platform above high water, even at the delta.
 for(let i=0;i<grid.length;i++){
  const x=i%(nx+1)*W/nx,z=Math.floor(i/(nx+1))*H/nz,p=geo.unproject(x,z);
  const dx=Math.abs(x-town.x),dz=Math.abs(z-town.y);
  const coast=geo.cell*(.88+.09*Math.sin(x*.044)+.06*Math.cos(z*.072));
  const apron=clamp((coast-Math.max(dx*.84,dz*1.29))/42+.42,0,1);
  const h=geo.onLand(...p)?Math.max(3,geo.elevation(...p)*.23): -5;
  grid[i]=h*(1-apron)+Math.max(5,town.elevation*.23)*apron;
 }
 // Smooth the binary land mask at the strand, keeping the measured hills.
 for(let pass=0;pass<4;pass++){
  const source=grid.slice();
  for(let i=0;i<grid.length;i++){
   if(source[i]>12)continue;
   const neighbors=[i-1,i+1,i-nx-1,i+nx+1].map(j=>source[j]??source[i]);
   grid[i]=(2*source[i]+neighbors.reduce((n,h)=>n+Math.min(h,12),0))/6;
  }
 }
 const at=(x,z)=>{
  const u=clamp(x*nx/W,0,nx-.001),v=clamp(z*nz/H,0,nz-.001);
  const i=Math.floor(u)+Math.floor(v)*(nx+1),a=u%1,b=v%1;
  return (grid[i]*(1-a)+grid[i+1]*a)*(1-b)+(grid[i+nx+1]*(1-a)+grid[i+nx+2]*a)*b;
 };
 return {grid,at};
}
function terrainArt(model,build){
 const sheet=document.createElement('canvas');sheet.width=W*2;sheet.height=H*2;
 const c=sheet.getContext('2d'),geo=model.geo;c.scale(2,2);
 c.fillStyle=model.region.palette.land;c.fillRect(0,0,W,H);
 const line=(p,ink,width,closed=false)=>{
  if(!p.length)return;
  c.beginPath();for(const [x,z] of p)c.lineTo(x,z);
  if(closed)c.closePath();
  c.strokeStyle=ink;c.lineWidth=width;c.stroke();
 };
 for(let i=0;i<15000;i++){
  const x=W*noise(i,8),y=H*noise(i,9),s=5+noise(i,10)*28;
  c.fillStyle=i%3?'#26452016':'#f1d68024';c.beginPath();c.ellipse(x,y,s,s*.45,noise(i,6),0,7);c.fill();
 }
 for(const e of model.estates){
  const orchard=/olive|fruit|grape/.test(e.crop),season=model.region.season;
  line(e.polygon,'#69683a',4,true);c.fillStyle=orchard?'#808f49':(season==='Spring'?['#bfc06a','#9ca75d','#91aa55','#c1ae6a']:season==='Summer'?['#ccab62','#b99558','#d4bf69','#c79e66']:['#9b805a','#997a54','#9f904d','#b7996a'])[e.id%4];c.fill();
  c.save();c.clip();c.translate(e.x,e.y);c.rotate(e.id%2?.32:1.65);
  for(let i=-150;i<=150;i+=5){
   c.fillStyle=i%3?'#79562655':'#ffe0a464';c.fillRect(i,-150,2,300);
  }
  c.restore();
 }
 for(const r of geo.rivers){line(r,'#6d8a66',25);line(r,'#56898b',18);}
 for(const r of geo.tracks)line(r,'#e4c794',3);
 for(const r of geo.roads){line(r,'#83735a',8);line(r,'#dfce97',5);}
 for(const e of model.estates)line(estateLane(model,e),e.connected?'#ead7a6':'#a88e64',e.connected?5:2);
 build(c);
 for(let i=0;i<105000;i++){
  c.fillStyle=i%2?'#211b0a18':'#f9e9a733';c.fillRect(W*noise(i,31),H*noise(i,32),2.5,1.2);
 }
 const texture=new T.CanvasTexture(sheet);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;return texture;
}
export function townCoordinates(model,world){
 const geo=model.geo,town=geo.town,map=world.map,mask=townMask(map);
 const core=map.tiles.filter(t=>mask[t.id]),extent=axis=>[Math.min(...core.map(t=>t[axis])),Math.max(...core.map(t=>t[axis]))];
 const [l,r]=extent('x'),[u,d]=extent('y'),cell=geo.cell*2.05/(Math.max(r-l,d-u)+3);
 const X=i=>town.x+(i-(l+r+1)/2)*cell,Z=i=>town.y+(i-(u+d+1)/2)*cell*.86;
 return {cell,X,Z,core,toTown:(x,y)=>({x:(x-town.x)/cell+(l+r+1)/2,z:(y-town.y)/(cell*.86)+(u+d+1)/2})};
}
function buildings(c,scene,model,world,at){
 const geo=model.geo,town=geo.town,map=world.map,mask=townMask(map);
 const {core,X,Z,cell}=townCoordinates(model,world);
 const chunks={box:[],tree:[],roof:[]};
 function add(shape,color,x,y,z,w,h,depth,angle=0){chunks[shape].push({color,x,y,z,w,h,depth,angle});}
 function shadow(x,z,w,h){
  c.fillStyle='#322e1b52';c.beginPath();c.ellipse(x+w*.3,z+h*.2,w*.8,h*.68,.3,0,7);c.fill();
 }
 function house(x,z,w,h,sacred=false){
  const y=at(x,z);if(y<0&&w>13)return;
  shadow(x,z,w,w*.72);
  add('box',sacred?0xfff1d4:0xe7ce9f,x,y+h*.4,z,w,h*1.2,w*.67);
  add('roof',sacred?0x923926:noise(x,z)>.45?0xbd6344:0x9f4c37,x,y+h,z,w*1.13,w*.26,w*.81);
  if(w>8){
   add('box',0x4e3726,x,y+h*.35,z+w*.34,w*.15,h*.7,1);
   for(const a of [-1,1])add('box',0x503829,x+a*w*.31,y+h*.58,z+w*.34,w*.1,h*.24,1);
  }
 }
 function tree(x,z,size,tall=false){
  const y=at(x,z);if(y<2)return;
  shadow(x,z,size,1.5*size);
  add('box',0x6c5137,x,y+size*.46,z,size*.15,size,size*.15);
  add('tree',tall?0x32553a:noise(x,z)>.5?0x637738:0x476837,x,y+size*1.26,z,size*(tall?.41:1),size*(tall?1.56:.73),size*.78);
 }
 for(let i=0;i<3100;i++){
  const x=W*noise(i,123),z=H*noise(i,124);
  if(Math.hypot(x-town.x,z-town.y)<geo.cell*1.25||model.estates.some(e=>Math.hypot(x-e.x,z-e.y)<100))continue;
  if(Math.sin(x*.035)+Math.sin(z*.048)+noise(i,125)>.74)tree(x,z,3+noise(i,126)*6,i%8===0);
 }
 for(const e of model.estates){
  const {x,y:z,id}=e;
  const orchard=/olive|grape|fruit/.test(e.crop);
  if(orchard)for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)if(Math.abs(i)+Math.abs(j)>2)tree(x+i*14,z+j*14,3.7);
  house(x,z,15+id%4*3,9+id%3);
  if(id%4===0){
   house(x+9,z-14,16,7);house(x-9,z-14,16,7);
  }
  if(id%3===1)for(let i=0;i<5;i++)tree(x+34,z-22+i*12,6,false);
  if(id%3!==1)house(x-19,z+12,13,7);
  if(e.area>10||id%3===0)house(x+17,z+10,12,6);
  for(let j=0;j<=id%4;j++)tree(x-23+j*10,z-16,8,true);
 }
 for(const h of model.hamlets)for(let i=0;i<6;i++)house(h.x+26*Math.sin(i*1.047),h.y+21*Math.cos(i*1.047),14+i%3*2,8);
 for(const t of core){
  const x=X(t.x+.5),z=Z(t.y+.5),type=t.building?.type;
  c.fillStyle=t.road?'#f4dfaa':'#bdab84';c.fillRect(x-cell*.51,z-cell*.44,cell*1.02,cell*.89);
  if(!type||type==='annex'||t.building.condition===0)continue;
  const civic=['temple','forum','basilica'].includes(type);
  house(x,z,cell*(civic?1.2:.81),cell*(t.building.progress<100?.22:civic?1:.59),civic);
 }
 const timber=masonryOf(world)==='rampart';
 const fort=world.geography.placeId==='ostia'&&world.startYearBCE-Math.floor(world.day/360)>63;
 if(world.options.scenario!=='sicily-agyrium')for(const p of wallPieces(map,{towers:!fort&&!timber,place:world.geography.placeId})){
  if(p.kind==='gate')continue;
  const x=X(p.x),z=Z(p.y),tower=p.kind==='tower',h=cell*(tower?.8:.48);
  add('box',timber?0x805237:0xceba96,x,at(x,z)+h*.35,z,cell*(tower?.5:.23),h*1.3,cell*(tower?.5:1.06),p.turn);
 }
 for(const [kind,group] of Object.entries(chunks)){
  if(!group.length)continue;
  let shape;
  if(kind==='roof'){
   const g=new T.Shape();g.moveTo(-.5,0);g.lineTo(0,1);g.lineTo(.5,0);g.closePath();
   shape=new T.ExtrudeGeometry(g,{depth:1,bevelEnabled:false}).translate(0,0,-.5).rotateY(Math.PI/2);
  }else shape=kind==='tree'?new T.IcosahedronGeometry(1,0):new T.BoxGeometry();
  const mesh=new T.InstancedMesh(shape,new T.MeshLambertMaterial({flatShading:true}),group.length),obj=new T.Object3D();
  group.forEach(({x,y,z,w,h,depth,angle,color},i)=>{
   obj.position.set(x,y,z);obj.rotation.y=angle;obj.scale.set(w,h,depth);obj.updateMatrix();
   mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,new T.Color(color));
  });
  scene.add(mesh);
 }
}
export class CountryRelief{
 constructor(){
  this.renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  this.camera=new T.OrthographicCamera(-1,1,1,-1,1,12000);
 }
 clear(){
  this.scene?.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose();});
  this.scene=null;
 }
 dispose(){this.clear();this.renderer.dispose();this.renderer.forceContextLoss();}
 build(v){
  this.clear();
  const scene=this.scene=new T.Scene(),geo=v.model.geo;
  const {grid,at}=countrySurface(geo);this.at=at;
  scene.background=new T.Color(0x648e95);
  const sun=new T.DirectionalLight(0xffefd3,2.35);sun.position.set(-4,7,3);
  scene.add(sun,new T.HemisphereLight(0xfffaed,0x93856f,1.66));
  const land=new T.PlaneGeometry(W,H,nx,nz).rotateX(-Math.PI/2).translate(W/2,0,H/2);
  grid.forEach((h,i)=>land.attributes.position.setY(i,h));land.computeVertexNormals();
  const map=terrainArt(v.model,c=>buildings(c,scene,v.model,v.world,at));
  scene.add(new T.Mesh(land,new T.MeshLambertMaterial({map})));
  const water=new T.PlaneGeometry(W,H,nx,nz).rotateX(-Math.PI/2).translate(W/2,0,H/2);
  const colors=new Float32Array(grid.length*3);
  grid.forEach((h,i)=>{
   const c=new T.Color(0x396f80).lerp(new T.Color(0x64a8a0),clamp(1+h/5,0,1))
    .lerp(new T.Color(0xe0dfbd),clamp(.6+h*.35,0,.8)).multiplyScalar(.94+.1*noise(i,91));
   c.toArray(colors,i*3);
  });
  water.setAttribute('color',new T.BufferAttribute(colors,3));
  scene.add(new T.Mesh(water,new T.MeshBasicMaterial({vertexColors:true})));
 }
 draw(v,c){
  const {width:w,height:h,originY:oy,scale:s,center:{x,y},model,world}=v;
  const key=[model.geo.place.id,model.region.season,world.options.scenario,model.geo.roads.length,...model.estates.map(e=>e.crop+e.connected),...world.map.tiles.filter(t=>t.road||t.building).map(t=>t.id+(t.building?.type??'street')+(t.building?.progress===100))].join('/');
  if(key!==this.key){this.build(v);this.key=key;this.frame=null;}
  const frame=[x,y,s,w,h,v.dpr].join('/');
  if(frame!==this.frame){
   const camera=this.camera;
   Object.assign(camera,{left:-w/(2*s),right:w/(2*s),top:oy/s,bottom:(oy-h)/s});
   camera.position.set(x,tilt*5000,y+cos*5000);camera.lookAt(x,0,y);camera.updateProjectionMatrix();
   const gl=this.renderer;
   if(gl.domElement.width!==v.canvas.width||gl.domElement.height!==v.canvas.height)gl.setSize(v.canvas.width,v.canvas.height,false);
   gl.render(this.scene,camera);this.frame=frame;
  }
  c.drawImage(this.renderer.domElement,0,0,w,h);
  if(v.photoMode)return;
  const labels=[];
  c.save();c.font='bold 15px Ager Serif, Palatino, Georgia';c.textAlign='center';c.lineJoin='round';
  for(const e of [model.geo.town,...model.hamlets,...model.estates]){
   const active=[v.selection,v.hover].some(a=>a&&a.kind===e.kind&&a.id===e.id);
   if(e.kind==='estate'){
    c.beginPath();for(const [x,z] of e.polygon){const p=v.project(x,z);c.lineTo(p.x,p.y);}c.closePath();
    c.strokeStyle=active?'#ffe996':e.connected?'#31572799':'#933d28bb';c.lineWidth=active?3:1;c.stroke();
    if(!active&&s<1.25)continue;
   }
   const p=v.project(e.x,e.y),a=c.measureText(e.name).width/2+4;
   if(!active&&labels.some(([x,y,r])=>Math.abs(x-p.x)<r+a&&Math.abs(y-p.y)<20))continue;
   labels.push([p.x,p.y,a]);c.lineWidth=4;c.strokeStyle='#392d1f';c.fillStyle=active?'#ffe79a':'#ffefd2';
   c.strokeText(e.name,p.x,p.y+20);c.fillText(e.name,p.x,p.y+20);
  }
  for(const f of localFreight(model,v.presentationDay)){
   const p=v.project(f.x,f.y);c.fillStyle='#522719';c.fillRect(p.x-8,p.y-8,16,10);
   c.fillStyle='#efd68f';c.fillRect(p.x-6,p.y-11,12,8);
  }
  c.restore();
 }
}
