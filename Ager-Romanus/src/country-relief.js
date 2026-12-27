// A metric height field under the same estate polygons and street plan as
// the other two views, and the scene (country-scene.js) that stands on it.
import * as T from 'three';
import {mapStudio,miniature,drawMiniature} from './map-studio.js';
import {buildCountry} from './country-scene.js';
import {getBuildings} from './content.js';
import {fbm} from './cartography.js';
import {townExtent,townMask} from './town-circuit.js';
import {localFreight} from './hinterland-model.js';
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
export function townCoordinates(model,world){
 const geo=model.geo,town=geo.town,map=world.map,mask=townMask(map);
 const core=map.tiles.filter(t=>mask[t.id]),[l,u,r,d]=townExtent(map,world.geography?.placeId),cell=geo.cell*2.05/(Math.max(r-l,d-u)+3);
 const X=i=>town.x+(i-(l+r+1)/2)*cell,Z=i=>town.y+(i-(u+d+1)/2)*cell*.86;
 return {cell,X,Z,core,toTown:(x,y)=>({x:(x-town.x)/cell+(l+r+1)/2,z:(y-town.y)/(cell*.86)+(u+d+1)/2})};
}
/** Rolling ground for a countryside drawn for its campaign rather than surveyed: low swells, and the sea where its channel runs out to it. */
function drawnSurface(model){
 const sea=model.waterway?.mode==='sea',shore=model.waterway?.route;
 return (x,z)=>{
  if(sea&&x>600&&z<120){const i=clamp((x-657)/25,0,shore.length-1.001),k=Math.floor(i),y=shore[k][1]+(shore[k+1][1]-shore[k][1])*(i-k);if(z<y+30)return clamp((z-y-14)*.35,-5,5);}
  return 7+46*Math.max(0,fbm(x*.0042,z*.0042,17,4)-.36);
 };
}
/** The measured or drawn land of a model, its cells rounded into one another, with the town's place on it. */
function surfaceOf(model,world){
 const raw=model.geo?countrySurface(model.geo).at:drawnSurface(model);
 const town=model.geo?townCoordinates(model,world):null,rolling=(x,z)=>(raw(x,z)*4+raw(x-6,z)+raw(x+6,z)+raw(x,z-6)+raw(x,z+6))/8;
 if(!town)return {at:rolling,town};
 // Every walled parcel stands dry: the shore gives way round the town as it was laid out.
 const xs=town.core.map(t=>town.X(t.x+.5)),zs=town.core.map(t=>town.Z(t.y+.5)),[x0,x1,z0,z1]=[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)],firm=town.cell*1.5;
 return {at:(x,z)=>{const h=rolling(x,z);if(h>=5)return h;const off=Math.hypot(Math.max(x0-x,0,x-x1),Math.max(z0-z,0,z-z1)),k=clamp((firm*2-off)/firm,0,1);return h+(5-h)*k*k*(3-2*k);},town};
}
export class CountryRelief{
 constructor(){
  Object.assign(this,mapStudio());
  this.camera=new T.OrthographicCamera(-1,1,1,-1,1,12000);
 }
 get sheet(){return this.renderer.domElement;}
 dispose(){this.sheet.remove();this.country?.dispose();this.country=null;}
 /**
  * Lays the relief under the view's own canvas, or takes it away. It is never copied into that canvas: a browser that keeps
  * WebGL in a process of its own (Firefox) would hold the whole page until the graphics chip had finished each picture.
  */
 show(v){
  const {sheet}=this;sheet.className='map-sheet';sheet.hidden=!v.visible;
  if(v.visible&&sheet.nextSibling!==v.canvas){v.canvas.before(sheet);this.frame=null;}
 }
 /** Whether the chip is done with the last picture; the first to find it so notes how long it took. */
 ready(){
  if(!this.fence)return true;
  const gl=this.renderer.getContext();if(gl.clientWaitSync(this.fence,0,0)===gl.TIMEOUT_EXPIRED)return false;
  gl.deleteSync(this.fence);this.fence=null;this.took=performance.now()-this.drawn;return true;
 }
 /** Little pictures made while the view was drawn borrowed the sheet: puts the country back on it. */
 restore(v){if(this.minted!==this.minis.size){this.minted=this.minis.size;this.frame=null;this.scene(v);}}
 build(v){
  this.country?.dispose();
  const surface=surfaceOf(v.model,v.world);this.at=surface.at;
  this.country=buildCountry(v.model,v.world,surface,{forge:this.forge,fine:this.fine&&!v.plain?.(),definitions:getBuildings(v.world)});
  this.fresh=true;
 }
 draw(v,c){
  const {scale:s,model,world}=v;
  const key=[model.geo?.place.id??model.region.id,model.region.season,world.options.scenario,model.geo?.roads.length,...model.estates.map(e=>e.crop+e.connected+e.grove+e.grazing.length),...world.map.tiles.filter(t=>t.road||t.building).map(t=>t.id+(t.building?.type??'street')+(t.building?.progress===100))].join('/');
  if(key!==this.key){this.build(v);this.key=key;this.frame=null;}
  // Little pictures borrow the renderer: ask for them before the scene is drawn.
  const wagon=miniature('wagon');
  this.show(v);this.minted=this.minis.size;this.scene(v);
  this.annotate(v,c,{s,model,wagon});
 }
 /** The landscape itself. The water moves a dozen times a second where that costs the chip little; everything else waits for the view to move. */
 scene(v){
  const {width:w,height:h,originY:oy,scale:s,center:{x,y}}=v,frame=[x,y,s,w,h,v.dpr].join('/'),now=performance.now();
  if(frame!==this.frame||!v.reducedMotion&&!v.paused&&now-this.drawn>Math.max(80,8*(this.took??0))){
   const camera=this.camera;
   Object.assign(camera,{left:-w/(2*s),right:w/(2*s),top:oy/s,bottom:(oy-h)/s});
   camera.position.set(x,tilt*5000,y+cos*5000);camera.lookAt(x,0,y);camera.updateProjectionMatrix();
   const gl=this.renderer;
   if(gl.domElement.width!==v.canvas.width||gl.domElement.height!==v.canvas.height)gl.setSize(v.canvas.width,v.canvas.height,false);
   this.country.time.value=v.reducedMotion?0:now/1000;this.renderer.shadowMap.needsUpdate||=this.fresh;this.fresh=false;gl.render(this.country.scene,camera);this.frame=frame;this.drawn=now;
   const context=gl.getContext();if(this.fence)context.deleteSync(this.fence);this.fence=context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE,0);context.flush();
  }
 }
 /** Boundaries, names and carts, on the view's own canvas over the landscape. */
 annotate(v,c,{s,model,wagon}){
  if(v.photoMode)return;
  const labels=[];
  c.save();c.font='bold 15px Ager Serif, Palatino, Georgia';c.textAlign='center';c.lineJoin='round';
  for(const e of [model.geo?.town??model.city,...model.hamlets,...model.estates]){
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
   const p=v.project(f.x,f.y);drawMiniature(c,wagon,p.x,p.y,Math.max(4.2,3*s),Math.cos(f.heading??0)<0);
  }
  c.restore();
 }
}
