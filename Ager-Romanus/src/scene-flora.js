import * as THREE from 'three';
import {TREE} from './city-sprites.js';
import {noise} from './scene-model.js';
import {airLight} from './scene-air.js';

// A single indexed mesh per patch. Each ring has an independent radius and
// centre, allowing crooked trunks, spreading boughs and irregular crowns.
export function floraMaterial(time,season,leafTone){
 return new THREE.ShaderMaterial({
  uniforms:{time,season,leafTone,clearing:{value:new THREE.Vector3()},airBeam:airLight.airBeam},side:THREE.DoubleSide,vertexColors:true,
  vertexShader:`
   uniform float time,season;
   uniform vec3 leafTone,clearing,airBeam;
   attribute vec2 growth;
   varying vec3 pigment,localPoint;
   void main(){
    vec3 p=position; localPoint=p;
    float wind=sin(time*1.7+p.z*3.+p.x)+.37*sin(3.7*time+7.*p.x);
    p.x+=growth.x*wind;
    vec3 tint=season<.5?vec3(1.):season<1.5?vec3(1.25,1.,.76):
     season<2.5?vec3(1.22,.92,.74):vec3(.86,.9,.94);
    // Grain greens up in spring and dries before the summer harvest.
    vec3 grain=season<.5?vec3(.49,.93,.43):season<1.5?vec3(1.):vec3(.61,.54,.56);
    pigment=color*(growth.y>1.5?grain:mix(vec3(1.),leafTone*tint,min(growth.y,1.)));
    // Mediterranean leaves are dull and leathery: less mint, more olive; and no brighter than the sun of the hour makes them.
    if(growth.y>0.&&growth.y<=1.)pigment=mix(vec3(dot(pigment,vec3(.3,.59,.11))),pigment,.82)*vec3(1.,.86,.66);
    pigment*=mix(vec3(.5),vec3(1.),clamp(airBeam/1.35,0.,1.));
    // Round the eye finer grass and corn stand in the place of these tufts (turf.js).
    if(growth.y>1.1&&distance(p.xz,clearing.xy)<clearing.z)p.y-=.6;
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

export function plantLandscape(group,trees,map,ground,material,crops,compact){
 const palette=new Map(),patches=new Map();
 let patch;
 function start(x,z){
  const key=Math.floor(x/8)+'/'+Math.floor(z/8);
  if(!patches.has(key))patches.set(key,{position:[],color:[],growth:[],index:[]});
  patch=patches.get(key);
 }
 function point(x,y,z,color,light,sway=0,season=0){
  if(!palette.has(color))palette.set(color,new THREE.Color(color));
  const c=palette.get(color);
  patch.color.push(c.r*light,c.g*light,c.b*light);
  patch.growth.push(sway,season);
  return patch.position.push(x,y,z)/3-1;
 }
 function branch(a,b,r,color,green=0,n=5){
  const base=patch.position.length/3;
  for(let j=0;j<2;j++){
   const [x,y,z]=j?b:a;
   for(let i=0;i<n;i++){
    const angle=6.283185*i/n,dx=Math.cos(angle),dz=Math.sin(angle);
    const width=r*(j?.54:1);
    point(x+dx*width,y,z+dz*width,color,.67-.27*dx+.09*dz,j*green*.006,green);
    if(j){
     const k=base+i,l=base+(i+1)%n;
     patch.index.push(k,l,k+n,l,l+n,k+n);
    }
   }
  }
 }
 function crown(x,y,z,w,h,color,seed,green){
  const n=compact?6:9;
  const bottom=point(x,y-h,z,color,.28,.004,green);
  for(let row=0;row<2;row++)for(let i=0;i<n;i++){
   const a=i*Math.PI*2/n+row*.32+seed;
   const f=noise(seed,i+row*n),r=w*(.64+.45*f)*(row?.78:1);
   point(x+Math.cos(a)*r,y+h*(row-.53+.36*(f-.5)),z+Math.sin(a)*r,
    color,(.45+row*.56+.27*f)*(1-.28*Math.cos(a)),.007+row*.004,green);
  }
  // Folded sprays at the sunlit margins of each branch.
  for(let i=0;i<n*(compact?3:5);i++){
   const a=i*2.4+seed,dx=Math.cos(a),dz=Math.sin(a);
   const t=noise(seed,i+79)-.43,r=w*(.78+.33*noise(seed,i+46)-t*t*.43);
   const v=y+h*t,light=(.77+.47*noise(seed,i+63)+t*.57)*(1-.23*dx);
   const u=x+r*dx,q=z+r*dz,b=.105*w;
   const k=point(u-.23*w*dx,v-.19*h,q-.23*w*dz,color,light*.58,.008,green);
   point(u-b*dz,v,q+b*dx,color,light,.011,green);
   point(u+b*dz,v,q-b*dx,color,light*.87,.011,green);
   point(u+.19*w*dx,v+h*(noise(i,seed)*.39-.13),q+.19*w*dz,color,light+.26,.014,green);
   patch.index.push(k,k+1,k+2,k+1,k+2,k+3);
  }
  const top=point(x,y+h,z,color,1.57,.014,green);
  for(let i=0;i<n;i++){
   const k=bottom+1+i,l=bottom+1+(i+1)%n;
   patch.index.push(bottom,k,l,k,l,k+n,l,l+n,k+n,k+n,l+n,top);
  }
 }
 for(const {x,z,height:h,species,seed} of trees){
  start(x,z);
  const y=ground(x,z),id=Math.floor(seed*1e6);
  const pine=species===TREE.pine,palm=species===TREE.palm,olive=species===TREE.olive;
  const stem=palm?.72:pine?.63:olive?.31:.42;
  const tx=x+(seed-.5)*.13*h,ty=y+h*stem;
  branch([x,y-.04,z],[tx,ty,z],h*(olive?.054:.031),0x71503a);
  if(palm){
   for(let i=0;i<15;i++){
    const a=i*2.4,dx=h*Math.cos(a),dz=h*Math.sin(a),rise=.13+.15*noise(i,id);
    for(let j=1;j<10;j++)for(const side of [-1,1]){
     const t=j/10,r=.42*t,f=.085*Math.sin(t*Math.PI);
     const v=ty+h*(4*t*(1-t)*(rise-.055)+t*(rise-.22));
     const k=point(tx+r*dx,v,z+r*dz,0x405436,.9,.005+t*.019,.22);
     point(tx+(r+.046)*dx,v-.011*h,z+(r+.046)*dz,0x758e44,1,.005+t*.019,.22);
     point(tx+(r+.071)*dx+side*f*dz,v-.064*h,z+(r+.071)*dz-side*f*dx,0x95a44c,.9,.022,.22);
     patch.index.push(k,k+1,k+2);
    }
    const root=point(tx,ty,z,0x57713b,.64,.005,.35);
    for(const side of [-1,1])point(tx+.21*dx+side*.021*dz,ty+h*rise,z+.21*dz-side*.021*dx,0x759542,1.2,.012,.35);
    const tip=point(tx+.42*dx,ty+h*(rise-.22),z+.42*dz,0x506638,.82,.024,.35);
    patch.index.push(root,root+1,root+2,root+1,tip,root+2);
   }
  }else if(species===TREE.cypress||species===TREE.fir){
   const fir=species===TREE.fir;
   for(let j=0;j<4;j++)crown(tx,y+h*(.33+.17*j),z,h*(fir?.32:.132)*(1-j*.18),h*.24,
    [0x244737,0x315736,0x43693c,0x547441][j],id+j,.14);
  }else{
   const colors=olive?[0x65784a,0x86955a,0x9eac76]:pine?[0x345631,0x557331,0x708d3b]:[0x3d5a2e,0x607e39,0x85984a];
   const count=compact?6:10;
   for(let i=0;i<count;i++){
    const a=i*2.4+seed*6,r=h*.29*Math.sqrt(i/count);
    const bx=tx+Math.cos(a)*r,bz=z+Math.sin(a)*r;
    const by=ty+h*(.25-.19*i/count+noise(i,id)*.098);
    if(i%2===0)branch([tx,ty-.06*h,z],[bx,by,bz],h*.025,0x66432b,0,3);
    crown(bx,by,bz,h*(.145+.084*noise(id,i)),h*(pine?.079:.163),colors[i%3],id+i,pine?.26:olive?.42:1);
   }
  }
 }
 // Staggered grain rows and clumps of wild grasses with bright tips.
 for(const t of map.tiles){
  if(t.road||t.building)continue;
  if(t.terrain!=='water' && ground(t.x+.5,t.y+.5)<.065){
   start(t.x,t.y);
   for(let j=0;j<32;j++){
    const seed=t.id*71+j,x=t.x+noise(seed,33),z=t.y+noise(seed,44),y=ground(x,z);
    if(y<-.024||y>.031)continue;
    if(noise(seed,52)>.68){
     for(let i=0;i<7;i++){
      const u=x+.09*(noise(seed,i)-.5),v=z+.09*(noise(seed,15+i)-.5);
      const k=point(u-.008,y-.03,v,0x445023,.55);
      point(u+.008,y-.03,v+.014,0x596729,.87);
      point(u+.05*Math.sin(i),y+.05+.18*noise(seed,24+i),v+.05*Math.cos(i),0xb5b459,1,.016,.6);
      patch.index.push(k,k+1,k+2);
     }
    }else{
     const r=.015+.048*noise(seed,37);
     const k=point(x,y+r*.54,z,0xb7a886,1.04);
     for(let i=0;i<6;i++){
      const a=i*1.0472;
      point(x+Math.cos(a)*r,y-.012,z+Math.sin(a)*r*.76,0x857660,.72-.25*Math.cos(a));
      patch.index.push(k,k+1+i,k+1+(i+1)%6);
     }
    }
   }
  }
  if(t.ground==='shore')continue;
  const field=t.terrain==='field';
  if(field?['olives','grapes'].includes(crops.get(t.estateId)):t.terrain!=='grass')continue;
  start(t.x,t.y);
  const rows=compact?6:9;
  for(let j=0;j<(field?rows*rows:compact?7:13);j++){
   const seed=t.id*127+j;
   const x=t.x+(field?(j%rows+.3+noise(seed,1)*.4)/rows:noise(seed,1));
   const z=t.y+(field?(Math.floor(j/rows)+noise(seed,2))/rows:noise(seed,2));
   const y=ground(x,z),h=(field?.105:.031)*(.65+noise(seed,3)*.73);
   if(y<0)continue;
   for(let k=0;k<3;k++){
    const a=seed+k*2.1,dx=Math.sin(a)*.009,dz=Math.cos(a)*.009;
    const i=point(x-dz,y-.009,z+dx,field?0x946022:0x415022,.76,0,field?2:1.2);
    point(x+dz,y-.009,z-dx,field?0xb68b2c:0x516320,.87,0,field?2:1.2);
    point(x+dx*1.7,y+h*(1-.19*k),z+dz*1.7,field?0xffda78:0x9daa55,1.18,h*.13,field?2:1.2);
    patch.index.push(i,i+1,i+2);
   }
  }
 }
 for(const [key,data] of patches){
  if(!data.index.length)continue;
  const geometry=new THREE.BufferGeometry();
  for(const name of ['position','color','growth'])geometry.setAttribute(name,new THREE.Float32BufferAttribute(data[name],name==='growth'?2:3));
  geometry.setIndex(data.index);
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name='flora/'+key;
  mesh.castShadow=true;
  group.add(mesh);
 }
}

// Keep only the visible patches resident on provincial maps. The overview
// uses the painted atlas, while close views can orbit real branches.
export function streamFlora(group,trees,map,ground,material,crops,compact){
 const patches=new Map(),frustum=new THREE.Frustum(),matrix=new THREE.Matrix4();
 function patch(x,z){
  const i=Math.floor(x/8)*8,j=Math.floor(z/8)*8,key=i+'/'+j;
  if(!patches.has(key))patches.set(key,{
   bounds:new THREE.Box3(new THREE.Vector3(i-1,-1,j-1),new THREE.Vector3(i+9,2,j+9)),
   trees:[],tiles:[],meshes:null
  });
  return patches.get(key);
 }
 for(const tree of trees)patch(tree.x,tree.z).trees.push(tree);
 for(const tile of map.tiles){
  const p=patch(tile.x,tile.y);
  p.tiles.push(tile);
  p.bounds.max.y=Math.max(p.bounds.max.y,ground(tile.x+.5,tile.y+.5)+3);
 }
 const distant=group.children.filter(c=>['painted grove','grove shade','cone/crop'].includes(c.name));
 const clear=p=>{for(const m of p.meshes){group.remove(m);m.geometry.dispose();}p.meshes=null;};
 // On foot (`walker` is {x,z,reach}) the painted groves stand to the horizon and only the crops and grasses of the
 // patches round the walker are planted, so a tree is never drawn twice and a wood is never missing far off.
 const update=(camera,walker=null)=>{
  const close=!walker&&camera.top<11 && camera.right<23;
  for(const mesh of distant)mesh.visible=walker?mesh.name!=='cone/crop':!close;
  if(!walker)frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const p of patches.values()){
   const wanted=walker?Math.hypot((p.bounds.min.x+p.bounds.max.x)/2-walker.x,(p.bounds.min.z+p.bounds.max.z)/2-walker.z)<walker.reach:close&&frustum.intersectsBox(p.bounds);
   if(p.meshes&&(!wanted||p.afoot!==!!walker))clear(p);
   if(wanted&&!p.meshes){
    const first=group.children.length;
    plantLandscape(group,walker?[]:p.trees,p,ground,material,crops,compact);
    p.meshes=group.children.slice(first);p.afoot=!!walker;
   }
  }
 };
 /** Shows the painted groves everywhere for a picture of the whole country, and puts them back as they were. */
 let shown=null;update.overview=on=>{if(on)shown=distant.map(m=>m.visible);distant.forEach((m,i)=>{m.visible=on||shown[i];});};
 return update;
}
