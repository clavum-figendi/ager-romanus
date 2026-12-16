import * as THREE from 'three';
import {noise} from './scene-model.js';
import {lookFor} from './place-look.js';

// Presentation-only ground mosaics: broad lichen, leaf litter and dry meadow
// drifts. Shared coordinates keep the painted plan and 3D country consistent.
export function naturalPatches(map,geography={}){
 const patches=[],look=lookFor(geography),tones={hill:['#c9bb91','#8c8564'],forest:['#495c38','#a49a66'],grass:['#c5b77b','#6d8350']};
 for(const t of map.tiles){
  if(t.road||t.building||t.ground||!tones[t.terrain])continue;
  for(let k=0;k<2;k++){
   const cx=t.x+.3+noise(t.id,830+k)*.4,cz=t.y+.3+noise(t.id,840+k)*.4;
   const angle=noise(Math.floor(t.x/4),Math.floor(t.y/4))*Math.PI;
   const points=Array.from({length:8},(_,j)=>{const a=j*Math.PI/4,r=.78+.22*noise(t.id,j+850+k*8),u=Math.cos(a)*(.2+.07*k)*r,v=Math.sin(a)*.12*r;return [cx+u*Math.cos(angle)-v*Math.sin(angle),cz+u*Math.sin(angle)+v*Math.cos(angle)];});
   // Local soil pigment is a gentle modulation, not a second climate system.
   const base=tones[t.terrain][k],rgb=[1,3,5].map((at,i)=>Math.max(0,Math.min(255,Math.round(parseInt(base.slice(at,at+2),16)*(.7+.3*look.land[i])))).toString(16).padStart(2,'0'));
   patches.push({tile:t.id,points,color:'#'+rgb.join('')});
  }
 }
 return patches;
}

export function naturalGroundMesh(map,geography,ground,{compact=false}={}){
 const positions=[],colors=[];
 for(const patch of naturalPatches(map,geography)){
  if(compact&&patch.tile%6!==0)continue;
  const color=new THREE.Color(patch.color),p=patch.points;
  for(let i=1;i<p.length-1;i++)for(const [x,z]of [p[0],p[i],p[i+1]]){
   positions.push(x,ground(x,z)+.008,z);colors.push(color.r,color.g,color.b);
  }
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 geometry.computeBoundingSphere();
 const material=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.32,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const mesh=new THREE.Mesh(geometry,material);mesh.name='natural-ground';mesh.renderOrder=1;return mesh;
}

export function paintNaturalGround(ctx,map,geography,project,near){
 ctx.save();ctx.globalAlpha=.32;
 for(const patch of naturalPatches(map,geography)){
  if(!near(map.tiles[patch.tile]))continue;
  ctx.beginPath();patch.points.forEach(([x,z],i)=>{const p=project(x,z);if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);});
  ctx.closePath();ctx.fillStyle=patch.color;ctx.fill();
 }
 ctx.restore();
}
