import * as THREE from 'three';
import {noise} from './scene-model.js';
import {lookFor} from './place-look.js';
import {patchBuilder} from './landscape-engine.js';

const tones={hill:['#c9bb91','#8c8564'],forest:['#495c38','#a49a66'],grass:['#c5b77b','#6d8350']};
const eligible=t=>!t.road&&!t.building&&!t.ground&&Object.hasOwn(tones,t.terrain);
function paintPatches(map,geography,include,emit){
 const {land}=lookFor(geography),build=patchBuilder();
 const palette={};
 for(const [kind,pair] of Object.entries(tones)){
  palette[kind]=pair.map(base=>'#'+[1,3,5].map((at,i)=>{
   const tint=parseInt(base.slice(at,at+2),16)*(.7+.3*land[i]);
   return Math.max(0,Math.min(255,Math.round(tint))).toString(16).padStart(2,'0');
  }).join(''));
 }
 for(const t of map.tiles){
  if(!eligible(t)||!include(t))continue;
  const angle=noise(Math.floor(t.x/4),Math.floor(t.y/4))*Math.PI;
  const coords=build(t,angle);
  const colors=palette[t.terrain];
  emit(t.id,colors[0],coords,16);
  emit(t.id,colors[1],coords,32);
 }
}
export function naturalPatches(map,geography={}){
 const patches=[];
 paintPatches(map,geography,()=>true,(tile,color,p,start)=>{
  const points=[];
  for(let i=start;i<start+16;i+=2)points.push([p[i],p[i+1]]);
  patches.push({tile,points,color});
 });
 return patches;
}

export function naturalGroundMesh(map,geography,ground,{compact=false}={}){
 const include=t=>!compact||t.id%6===0;
 let count=0;
 for(const t of map.tiles)if(eligible(t)&&include(t))count+=36;
 const positions=new Float32Array(count*3),colors=new Float32Array(count*3);
 const y=new Float64Array(8),palette=new Map();
 let offset=0;
 paintPatches(map,geography,include,(_,hex,p,start)=>{
  if(!palette.has(hex))palette.set(hex,new THREE.Color(hex));
  const color=palette.get(hex);
  for(let j=0;j<8;j++)y[j]=ground(p[start+2*j],p[start+2*j+1])+.008;
  for(let i=1;i<=6;i++)for(let j=0;j<3;j++){
   const index=j===0?0:i+j-1,k=start+2*index;
   positions[offset]=p[k];colors[offset++]=color.r;
   positions[offset]=y[index];colors[offset++]=color.g;
   positions[offset]=p[k+1];colors[offset++]=color.b;
  }
 });
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
 geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
 geometry.computeBoundingSphere();
 const material=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.32,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const mesh=new THREE.Mesh(geometry,material);mesh.name='natural-ground';mesh.renderOrder=1;return mesh;
}

export function paintNaturalGround(ctx,map,geography,project,near){
 ctx.save();ctx.globalAlpha=.32;
 paintPatches(map,geography,t=>near(map.tiles[t.id]),(_,color,coords,start)=>{
  ctx.beginPath();
  for(let i=start;i<start+16;i+=2){
   const p=project(coords[i],coords[i+1]);
   if(i===start)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);
  }
  ctx.closePath();ctx.fillStyle=color;ctx.fill();
 });
 ctx.restore();
}
