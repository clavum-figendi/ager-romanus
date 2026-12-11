// What lies beyond the edge of the town map: haze over the land, open water where the map ends in sea, and the
// mountains, cones and rocks that stand on each place's horizon (place-look.js). Presentation only.
import * as THREE from 'three';
import {noise,clamp} from './scene-model.js';
import {coastGrid} from './city-art.js';

const REACH=400,SEAWARD=90,FAIR_MIST=new THREE.Color('#cfd5c4'),FAIR=FAIR_MIST.toArray(),SNOW=[.97,.98,1];
const smooth=v=>{const t=clamp(v,0,1);return t*t*(3-2*t);};
const wave=(x,seed)=>{const i=Math.floor(x),f=x-i,a=f*f*(3-2*f);return noise(i,seed)*(1-a)+noise(i+1,seed)*a;};
/** A side of the map as a frame: a point `u` along it (0–1) and `d` parcels beyond it. */
function frame(side,w,h){
 const [ax,az,bx,bz,ox,oz]={n:[0,0,w,0,0,-1],s:[w,h,0,h,0,1],w:[0,h,0,0,-1,0],e:[w,0,w,h,1,0]}[side],length=Math.hypot(bx-ax,bz-az);
 return {length,at:(u,d)=>[ax+(bx-ax)*u+ox*d,az+(bz-az)*u+oz*d],fan:(u,d,spread=2)=>(u-.5)*(1+spread*d/length)+.5};
}
/** The sides of the map that end in open water: at least four edge parcels in five. */
export function seaSides(map){
 const {width:w,height:h,tiles}=map,wet=(pick,n)=>{let count=0;for(let i=0;i<n;i++)count+=pick(i)?.terrain==='water';return count/n>=.8;};
 return {n:wet(i=>tiles[i],w),s:wet(i=>tiles[(h-1)*w+i],w),w:wet(i=>tiles[i*w],h),e:wet(i=>tiles[i*w+w-1],h)};
}
/** Haze: the land dissolves into it at the map's edge; over the sea it only gathers far out. Where a land side meets
 *  a sea side the haze thins toward the corner, so the coast runs out into open water, not into a wall of fog. */
const NEXT={n:'e',e:'s',s:'w',w:'n'},BEFORE={n:'w',e:'n',s:'e',w:'s'},CUTS=12;
function mist(w,h,sea){
 const positions=[],colors=[];
 for(const side of ['n','e','s','w']){
  const f=frame(side,w,h),rings=sea[side]?[[-2,0],[0,0],[14,.3],[46,1],[REACH,1]]:[[-2,0],[0,.85],[.8,1],[REACH,1]];
  // Along a land side, 0 at a corner shared with a sea side and 1 a third of the way in.
  const thin=u=>sea[side]?1:Math.min(sea[BEFORE[side]]?smooth(u/.3):1,sea[NEXT[side]]?smooth((1-u)/.3):1);
  for(let r=0;r<rings.length-1;r++)for(let c=0;c<CUTS;c++){
   const [d0,a0]=rings[r],[d1,a1]=rings[r+1],u0=c/CUTS,u1=(c+1)/CUTS,corners=[[u0,d0,a0],[u1,d0,a0],[u0,d1,a1],[u1,d1,a1]];
   for(const i of [0,2,1,1,2,3]){const [u,d,a]=corners[i],[x,z]=f.at(f.fan(u,d),d);positions.push(x,.1,z);colors.push(1,1,1,a*(d>0?thin(u):Math.max(thin(u),.35)));}
  }
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
 const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthTest:false,depthWrite:false,fog:false,toneMapped:false,side:THREE.DoubleSide}));
 mesh.name='mist';mesh.renderOrder=5;mesh.frustumCulled=false;return mesh;
}
/** The sea running on past the map's edge, in the same water as the map's own. */
function seaApron(map,sea,material){
 const {width:w,height:h}=map,shore=coastGrid(map),positions=[],uvs=[],depths=[];
 for(const side of ['n','e','s','w']){
  if(!sea[side])continue;const f=frame(side,w,h),n=Math.round(f.length),rings=[0,6,SEAWARD];
  for(let i=0;i<n;i++)for(let r=0;r<rings.length-1;r++){
   const corners=[[i/n,rings[r]],[(i+1)/n,rings[r]],[i/n,rings[r+1]],[(i+1)/n,rings[r+1]]];
   for(const k of [0,2,1,1,2,3]){const [u,d]=corners[k],[x,z]=f.at(f.fan(u,d,5),d),[ex,ez]=f.at(u,0);positions.push(x,-.035,z);uvs.push(x*2,z*2);depths.push(Math.min(8,Math.max(0,shore(Math.round(ex),Math.round(ez)))+d));}
  }
 }
 if(!positions.length)return null;
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setAttribute('uv1',new THREE.Float32BufferAttribute(uvs,2));
 geometry.setAttribute('shore',new THREE.Float32BufferAttribute(depths,1));geometry.setAttribute('edges',new THREE.Float32BufferAttribute(new Float32Array(positions.length/3*4),4));geometry.computeVertexNormals();
 const mesh=new THREE.Mesh(geometry,material);mesh.name='sea beyond the map';mesh.frustumCulled=false;return mesh;
}
/** The height of a horizon feature along its length (t from 0 to 1). */
function profile(range,t,seed){
 if(range.kind==='cone')return Math.pow(Math.max(0,1-Math.abs(2*t-1)),1.25)*(1-.1*smooth(1-Math.abs(2*t-1)*9))+.03*wave(t*9,seed);
 if(range.kind==='rock')return smooth(t*4.5)*smooth((1-t)*2.6)*(.8+.2*wave(t*5,seed));
 const peaks=range.peaks??4;return Math.pow(Math.sin(Math.PI*t),.4)*(.42+.4*wave(t*peaks,seed)+.18*wave(t*peaks*3.1,seed+7));
}
/** Mountains, cones and rocks beyond the map, paler the farther off they stand. Each is a ridge with a lit and a
 *  shaded flank, broad enough at the foot to read as a massif from above. */
function ranges(map,list){
 const {width:w,height:h}=map,positions=[],colors=[],STEPS=64,ROWS=[0,.18,.5,.8,1];
 list.forEach((range,index)=>{
  const f=frame(range.side,w,h),seed=40+index*13+range.side.charCodeAt(0),haze=clamp(range.dist/150,.04,.46),depth=range.height*(range.kind==='cone'?1.9:range.kind==='rock'?.75:1.7);
  const vertex=(t,row,back)=>{
   const u=range.from+(range.to-range.from)*t,top=range.height*profile(range,t,seed),y=top*ROWS[row],crest=range.dist+(range.kind==='range'?(wave(t*7,seed+3)-.5)*depth*.5:0);
   const [x,z]=f.at(u,crest+(back?1:-1)*depth*Math.pow(1-ROWS[row],1.3)*(top/range.height+.2));
   const shade=(back?.62:1.04)*(.7+.36*ROWS[row])*(.9+.2*noise(Math.round(t*STEPS)+row*7,seed)),snowy=range.snow!==undefined?smooth((y-range.snow)/(range.height*.07)):0;
   const colour=range.tone.map((c,i)=>{const lit=c*shade*(1-snowy)+SNOW[i]*snowy*(back?.8:1);return lit*(1-haze)+FAIR[i]*haze;});
   return [x,y+.05,z,...colour,row?1:0];
  };
  for(const back of [false,true])for(let s=0;s<STEPS;s++)for(let row=0;row<ROWS.length-1;row++){
   const quad=[vertex(s/STEPS,row,back),vertex((s+1)/STEPS,row,back),vertex(s/STEPS,row+1,back),vertex((s+1)/STEPS,row+1,back)];
   for(const k of [0,2,1,1,2,3]){positions.push(...quad[k].slice(0,3));colors.push(...quad[k].slice(3));}
  }
 });
 if(!positions.length)return null;
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
 const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,fog:false,toneMapped:false,side:THREE.DoubleSide}));
 mesh.name='horizon';mesh.renderOrder=6;mesh.frustumCulled=false;return mesh;
}
/** Everything beyond the map for one place. `setMist` follows the weather; `dispose` frees what was made here. */
export function buildHorizon(map,look,seaMaterial){
 const group=new THREE.Group(),sea=seaSides(map),haze=mist(map.width,map.height,sea),apron=seaMaterial?seaApron(map,sea,seaMaterial):null,far=ranges(map,look.ranges??[]);
 group.name='horizon';for(const mesh of [apron,haze,far])if(mesh)group.add(mesh);
 return {group,sea,features:(look.ranges??[]).length,
  setMist(colour){haze.material.color.set(colour);if(far){const c=new THREE.Color(colour);far.material.color.setRGB(c.r/FAIR_MIST.r,c.g/FAIR_MIST.g,c.b/FAIR_MIST.b);}},
  dispose(){for(const mesh of [apron,haze,far])mesh?.geometry.dispose();haze.material.dispose();far?.material.dispose();}};
}
