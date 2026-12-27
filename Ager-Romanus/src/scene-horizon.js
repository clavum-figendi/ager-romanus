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
/** How far each stretch of each side is open water, 0–1: a side is read in CUTS stretches, and a stretch is sea when
 *  at least four of its edge parcels in five are water. A bay that takes half a side is sea along that half only. */
const CUTS=12;
export function seaCuts(map){
 const {width:w,height:h,tiles}=map,edge={n:i=>tiles[i],s:i=>tiles[(h-1)*w+w-1-i],w:i=>tiles[(h-1-i)*w],e:i=>tiles[i*w+w-1]},out={};
 for(const side of ['n','e','s','w']){
  const n=side==='n'||side==='s'?w:h;
  out[side]=Array.from({length:CUTS},(_,c)=>{const from=Math.floor(c*n/CUTS),to=Math.max(from+1,Math.floor((c+1)*n/CUTS));let wet=0;for(let i=from;i<to;i++)wet+=edge[side](i)?.terrain==='water';return wet/(to-from)>=.8?1:0;});
 }
 return out;
}
/** Haze: the land dissolves into it at the map's edge; over the sea it only gathers far out. Between a stretch of
 *  land and a stretch of sea the one shades into the other, so a coast runs out into open water and not into a wall
 *  of fog, and the sea beyond the edge is lost in haze before it can end in a line. */
const NEXT={n:'e',e:'s',s:'w',w:'n'},BEFORE={n:'w',e:'n',s:'e',w:'s'},RINGS=[-2,0,.8,6,14,26,46,REACH],landHaze=d=>d<=-2?0:d<=0?.85*(d+2)/2:d<.8?.85+.15*d/.8:1,seaHaze=d=>d<=0?0:d<=14?.3*d/14:d<=46?.3+.7*(d-14)/32:1;
function mist(w,h,cuts){
 const positions=[],colors=[];
 for(const side of ['n','e','s','w']){
  // How much of the sea each cut line sees: the mean of the stretches either side of it. At a corner the
  // neighbour is the first or last stretch of the side that meets it there.
  const f=frame(side,w,h),c=cuts[side],seen=Array.from({length:CUTS+1},(_,i)=>((c[i-1]??cuts[BEFORE[side]][CUTS-1])+(c[i]??cuts[NEXT[side]][0]))/2);
  for(let r=0;r<RINGS.length-1;r++)for(let k=0;k<CUTS;k++){
   const corners=[[k,RINGS[r]],[k+1,RINGS[r]],[k,RINGS[r+1]],[k+1,RINGS[r+1]]];
   for(const i of [0,2,1,1,2,3]){const [cut,d]=corners[i],u=cut/CUTS,[x,z]=f.at(f.fan(u,d),d);positions.push(x,.1,z);colors.push(1,1,1,landHaze(d)*(1-seen[cut])+seaHaze(d)*seen[cut]);}
  }
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
 const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthTest:false,depthWrite:false,fog:false,toneMapped:false,side:THREE.DoubleSide}));
 mesh.name='mist';mesh.renderOrder=5;mesh.frustumCulled=false;return mesh;
}
/** The sea running on past the map's edge wherever the edge is sea, in the same water as the map's own. It fans out
 *  with the haze over it, so its far side is never seen. */
function seaApron(map,cuts,material){
 const {width:w,height:h}=map,shore=coastGrid(map),positions=[],uvs=[],depths=[];
 for(const side of ['n','e','s','w']){
  const f=frame(side,w,h),n=Math.round(f.length),rings=[0,6,SEAWARD];
  for(let i=0;i<n;i++){
   if(!cuts[side][Math.min(CUTS-1,Math.floor(i*CUTS/n))])continue;
   for(let r=0;r<rings.length-1;r++){
    const corners=[[i/n,rings[r]],[(i+1)/n,rings[r]],[i/n,rings[r+1]],[(i+1)/n,rings[r+1]]];
    // Wound to face the sky: the sea's material draws one face only.
    for(const k of [0,1,2,2,1,3]){const [u,d]=corners[k],[x,z]=f.at(f.fan(u,d),d),[ex,ez]=f.at(u,0);positions.push(x,-.035,z);uvs.push(x*2,z*2);depths.push(Math.min(8,Math.max(0,shore(Math.round(ex),Math.round(ez)))+d));}
   }
  }
 }
 if(!positions.length)return null;
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setAttribute('uv1',new THREE.Float32BufferAttribute(uvs,2));
 geometry.setAttribute('bankHeight',new THREE.BufferAttribute(new Float32Array(depths.length),1));geometry.setAttribute('salt',new THREE.BufferAttribute(new Float32Array(depths.length).fill(1),1));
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
 const {width:w,height:h}=map,positions=[],colors=[],STEPS=168,ROWS=[0,.1,.22,.36,.5,.64,.78,.9,1];
 list.forEach((range,index)=>{
  const f=frame(range.side,w,h),seed=40+index*13+range.side.charCodeAt(0),haze=clamp(range.dist/200,.02,.38),depth=range.height*(range.kind==='cone'?1.9:range.kind==='rock'?.75:1.7);
  const vertex=(t,row,back)=>{
   const u=range.from+(range.to-range.from)*t,top=range.height*profile(range,t,seed)*(1+.1*(wave(t*(range.peaks??4)*5.3,seed+31)-.5)+.05*(wave(t*61,seed+32)-.5)),y=top*ROWS[row],crest=range.dist+(range.kind==='range'?(wave(t*7,seed+3)-.5)*depth*.5:0);
   // Spurs run down from the crest with gullies between them: one side of each takes the light. Woods hold the foot, bare rock the head.
   const field=(k,down,n)=>wave(t*k+wave(ROWS[row]*down,seed+n)*1.6,seed+n+1+Math.round(ROWS[row]*down*1.7)),run=(range.peaks??4)*4,ribs=clamp(.5*Math.abs(wave(t*run+ROWS[row]*1.1,seed+5)*2-1)+.35*field(run*2.3,5,11)+.3*field(run*5,8,15)-.05,0,1),slant=(wave((t+.005)*run+ROWS[row]*1.1,seed+5)-wave((t-.005)*run+ROWS[row]*1.1,seed+5));
   const [x,z]=f.at(u,crest+(back?1:-1)*depth*Math.pow(1-ROWS[row],1.3)*(top/range.height+.2)*(.82+.36*ribs*(1-ROWS[row])));
   const high=y/range.height,shade=(back?.62:1.04)*(.7+.36*ROWS[row])*(.66+.5*ribs+clamp(slant*3,-.2,.2))*(.95+.1*noise(Math.round(t*STEPS)+row*7,seed)),snowy=range.snow!==undefined?smooth((y-range.snow+(ribs-.5)*range.height*.12)/(range.height*.07)):0,wood=smooth((.52-high+.3*(wave(t*23+row,seed+21)-.5))*4)*(range.kind==='rock'?.35:.6);
   const colour=range.tone.map((c,i)=>{const lit=(c*(1-wood)+[.2,.27,.13][i]*wood)*shade*(1-snowy)+SNOW[i]*snowy*(back?.8:1);return lit*(1-haze)+FAIR[i]*haze;});
   return [x,y+.05,z,...colour,row?1:0];
  };
  // Neighbouring facets share corners. Keep the two columns at the current
  // step so the same ridge and colour are sampled once per vertex.
  for(const back of [false,true]){
   let left=ROWS.map((_,row)=>vertex(0,row,back));
   for(let s=0;s<STEPS;s++){
    const right=ROWS.map((_,row)=>vertex((s+1)/STEPS,row,back));
    for(let row=0;row<ROWS.length-1;row++){
     for(const v of [left[row],left[row+1],right[row],right[row],left[row+1],right[row+1]]){
      positions.push(v[0],v[1],v[2]);colors.push(v[3],v[4],v[5],v[6]);
     }
    }
    left=right;
   }
  }
 });
 if(!positions.length)return null;
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
 const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,fog:false,toneMapped:false,side:THREE.DoubleSide}));
 mesh.name='horizon';mesh.renderOrder=6;mesh.frustumCulled=false;return mesh;
}
/** Everything beyond the map for one place. `setMist` follows the weather; `dispose` frees what was made here. */
export function buildHorizon(map,look,seaMaterial){
 const group=new THREE.Group(),sea=seaSides(map),cuts=seaCuts(map),haze=mist(map.width,map.height,cuts),apron=seaMaterial?seaApron(map,cuts,seaMaterial):null,far=ranges(map,look.ranges??[]);
 group.name='horizon';for(const mesh of [apron,haze,far])if(mesh)group.add(mesh);
 return {group,sea,features:(look.ranges??[]).length,
  setMist(colour){haze.material.color.set(colour);if(far){const c=new THREE.Color(colour);far.material.color.setRGB(c.r/FAIR_MIST.r,c.g/FAIR_MIST.g,c.b/FAIR_MIST.b);}},
  dispose(){for(const mesh of [apron,haze,far])mesh?.geometry.dispose();haze.material.dispose();far?.material.dispose();}};
}
