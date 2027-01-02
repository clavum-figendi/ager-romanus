import * as THREE from 'three';
import {livingGrove} from './grove.js';
import {growFlora} from './landscape-engine.js';

/** How high the corn stands by the day of the year, as a share of a full crop: sown in November, green in spring, gold for the June harvest, stubble till the plough. */
export const CORN=`float cornHigh(float yearDay){float day=mod(yearDay+120.,360.);return step(18.,day)*(day<250.?.162+.838*smoothstep(20.,205.,day):.296);}
`;
/** One material for all that grows. Its dye is kept as a square root, for most leaves are dark. */
export function floraMaterial(time,season,yearDay,leafTone){
 return new THREE.ShaderMaterial({
  uniforms:{time,season,yearDay,leafTone,clearing:{value:new THREE.Vector3()}},side:THREE.DoubleSide,
  vertexShader:`${CORN}
   uniform float time,season,yearDay;
   uniform vec3 leafTone,clearing;
   attribute vec2 growth;
   attribute vec4 dye;
   varying vec3 pigment,localPoint;
   void main(){
    float sway=growth.x*.0625,green=growth.y*2.5,corn=green>1.5?cornHigh(yearDay):1.;
    vec3 color=dye.rgb*dye.rgb;
    vec3 p=position; localPoint=p;
    // The tip of a stalk sways by .13 of its height (rust/src/flora.rs).
    p.y-=(1.-corn)*sway/.13; sway*=corn;
    float wind=sin(time*1.7+p.z*3.+p.x)+.37*sin(3.7*time+7.*p.x);
    p.x+=sway*wind;
    vec3 tint=season<.5?vec3(1.):season<1.5?vec3(1.25,1.,.76):
     season<2.5?vec3(1.22,.92,.74):vec3(.86,.9,.94);
    // Grain greens up in spring and dries before the summer harvest.
    vec3 grain=season<.5?vec3(.49,.93,.43):season<1.5?vec3(1.):vec3(.61,.54,.56);
    pigment=color*(green>1.5?grain:mix(vec3(1.),leafTone*tint,min(green,1.)));
    // Mediterranean leaves are dull and leathery: less mint, more olive.
    if(green>0.&&green<=1.001)pigment=mix(vec3(dot(pigment,vec3(.3,.59,.11))),pigment,.82)*vec3(1.,.86,.66);
    // Round the eye finer grass and corn stand in the place of these tufts (turf.js).
    if(corn==0.||green>1.1&&distance(p.xz,clearing.xy)<clearing.z)p.y-=.6;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying vec3 pigment,localPoint;
   void main(){
    vec3 cell=floor(localPoint*vec3(94.,137.,94.)+sin(localPoint.zxy*71.)*1.3);
    vec3 h=fract(cell*vec3(.1031,.1030,.0973));
    h+=dot(h,h.yzx+33.33);
    float fleck=fract((h.x+h.y)*h.z);
    float fade=1.-smoothstep(.01,.04,length(fwidth(localPoint)));
    // Broken groups of leaves catch sunlight at a coarser scale than
    // the stipple. Filter both scales as the camera draws away.
    vec3 b=floor(localPoint*27.+sin(localPoint.zxy*38.)*.65);
    b=fract(b*vec3(.103,.107,.109));
    b+=dot(b,b.zxy+37.7);
    float dapple=fract((b.z+b.x)*b.y);
    float catchLight=smoothstep(.69,.94,.58*dapple+.42*fleck);
    vec3 c=pigment*(1.+fade*(fleck-.5)*.69+.44*(dapple-.5)*(1.-smoothstep(.02,.08,length(fwidth(localPoint)))));
    c+=vec3(.11,.098,.027)*catchLight*fade;
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
}

const SIDE=8,SHORE=1,GRASS=2,CROP=4,SALT=8;
/** The parcels and trees of a map by neighbourhoods of eight parcels a side. */
function neighbourhoods(trees,map){
 const all=new Map(),of=(x,z)=>{
  const i=Math.floor(x/SIDE)*SIDE,j=Math.floor(z/SIDE)*SIDE,key=i+'/'+j;
  if(!all.has(key))all.set(key,{key,x:i,z:j,trees:[],tiles:[]});
  return all.get(key);
 };
 for(const tree of trees)of(tree.x,tree.z).trees.push(tree);
 for(const tile of map.tiles)of(tile.x,tile.y).tiles.push(tile);
 return [...all.values()];
}
/** What grows in a neighbourhood as one mesh, with its trees or without them; null where the ground is bare. */
function plant(p,ground,material,crops,compact,salt,bare=false){
 const parcels=[];
 for(const t of p.tiles){
  if(t.road||t.building)continue;
  const field=t.terrain==='field',grown=t.ground==='shore'?0:field?['olives','grapes'].includes(crops.get(t.estateId))?0:CROP:t.terrain==='grass'?GRASS:0,kind=grown|(t.terrain==='water'?0:salt&&t.ground==='shore'?SHORE|SALT:SHORE);
  if(kind)parcels.push([t.id,t.x,t.y,kind]);
 }
 const w=SIDE,h=SIDE,heights=[];for(let j=0;j<=h;j++)for(let i=0;i<=w;i++)heights.push(ground(p.x+i,p.z+j));
 const grown=growFlora({x:p.x,z:p.z,w,h},heights,parcels,bare?[]:p.trees.map(t=>[t.x,t.z,t.height,t.species,t.seed]),compact);
 if(!grown)return null;
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.BufferAttribute(grown.position,3));
 geometry.setAttribute('dye',new THREE.BufferAttribute(grown.dye,4,true));
 geometry.setAttribute('growth',new THREE.BufferAttribute(grown.growth,2,true));
 geometry.setIndex(new THREE.BufferAttribute(grown.index,1));
 const mesh=new THREE.Mesh(geometry,material);
 mesh.name='flora/'+p.key;
 mesh.castShadow=true;
 return mesh;
}
export function plantLandscape(group,trees,map,ground,material,crops,compact,salt){
 for(const p of neighbourhoods(trees,map)){const mesh=plant(p,ground,material,crops,compact,salt);if(mesh)group.add(mesh);}
}

// Keep only the visible patches resident on provincial maps. The overview
// uses the painted atlas, while close views can orbit real branches.
export function streamFlora(group,trees,map,ground,material,crops,compact,salt,art){
 const grove=trees.length&&art&&typeof document!=='undefined'?livingGrove(group,trees,ground,art,compact):null;
 const frustum=new THREE.Frustum(),matrix=new THREE.Matrix4(),patches=neighbourhoods(trees,map);
 for(const p of patches){
  const top=p.tiles.reduce((y,t)=>Math.max(y,ground(t.x+.5,t.y+.5)+3),2);
  Object.assign(p,{bounds:new THREE.Box3(new THREE.Vector3(p.x-1,-1,p.z-1),new THREE.Vector3(p.x+SIDE+1,top,p.z+SIDE+1)),mesh:undefined});
 }
 const distant=group.children.filter(c=>['painted grove','grove shade','cone/crop'].includes(c.name));
 const clear=p=>{if(p.mesh){group.remove(p.mesh);p.mesh.geometry.dispose();}p.mesh=undefined;};
 // A patch contains the small plants as well as the trees. Draw trees separately when their branches are visible.
 const update=(camera,walker=null)=>{
  let changed=false;
  const close=!walker&&camera.top<11 && camera.right<23;
  const branches=!!grove&&close&&camera.top<(compact?5:7),bare=!!walker||branches;
  for(const mesh of distant)mesh.visible=walker?mesh.name!=='cone/crop':!close;
  if(!walker)frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const p of patches){
   const wanted=walker?Math.hypot((p.bounds.min.x+p.bounds.max.x)/2-walker.x,(p.bounds.min.z+p.bounds.max.z)/2-walker.z)<walker.reach:close&&frustum.intersectsBox(p.bounds);
   if(p.mesh!==undefined&&(!wanted||p.bare!==bare)){clear(p);changed=true;}
   if(wanted&&p.mesh===undefined){
    changed=true;
    p.mesh=plant(p,ground,material,crops,compact,salt,bare);p.bare=bare;
    if(p.mesh)group.add(p.mesh);
   }
  }
  grove?.(walker,branches,patches,changed);
 };
 /** Shows the painted groves everywhere for a picture of the whole country, and puts them back as they were. */
 const shown=[];
 update.overview=on=>{
  grove?.overview(on);
  for(let i=0;i<distant.length;i++){
   if(on)shown[i]=distant[i].visible;
   distant[i].visible=on||shown[i];
  }
  for(const p of patches)if(p.mesh)p.mesh.visible=!on;
 };
 return update;
}
