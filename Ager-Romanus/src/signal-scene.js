import { POST_TOP } from './fortifications.js';
import { stances } from './town-circuit.js';
import * as THREE from 'three';
import {signals,network} from './signals.js';

// Shared scene geometry belongs to the renderer. The two emissive colours
// and per-station instance buffers live only as long as this activity.
export function buildSignals(world,group,ground,geo,mat){
 if(!signals(world).length)return null;
 const n=network(world),batches=new Map(),flames=[];
 const gold=new THREE.MeshBasicMaterial({color:0xffe682}),ember=new THREE.MeshBasicMaterial({color:0xf05612});
 const dummy=new THREE.Object3D(),stand=stances(world.map,world.geography?.placeId);
 for(const t of n.posts){
  if(t.building&&t.building.type!=='tower')continue;
  const tower=!!t.building,shift=tower?stand(t,'tower').shift:[0,0];
  const x=t.x+(t.road&&!tower?.8:.5)+shift[0],z=t.y+(t.road&&!tower?.8:.5)+shift[1],y=ground(x,z);
  const piece=(material,u,h,v,a,b,c,rot=0,tilt=0)=>{
   dummy.position.set(x+u,y+h,z+v);dummy.scale.set(a,b,c);dummy.rotation.set(0,rot,tilt);dummy.updateMatrix();
   if(!batches.has(material))batches.set(material,[]);
   batches.get(material).push(dummy.matrix.clone());
  };
  const top=tower?POST_TOP+.017:.657;
  if(!tower){
   for(const i of [-1,1])for(const j of [-1,1])piece(mat.wood,i*.16,.33,j*.16,.04,.74,.04);
   for(const i of [-1,1]){
    piece(mat.timber,0,.32,i*.16,.026,.64,.027,0,i*.53);
    piece(mat.wood,i*.17,.32,0,.026,.64,.027,1.57,i*.53);
    piece(mat.wood,i*.07,.3,-.23,.019,.68,.019);
   }
   for(let i=0;i<6;i++)piece(mat.timber,0,.07+i*.095,-.23,.16,.014,.02);
   for(let i=-2;i<=2;i++)piece(mat.wood,i*.083,.62,0,.08,.04,.42);
  }
  for(let i=0;i<3;i++)for(const j of [-1,1])piece(mat.timber,i%2?j*.061:0,top+i*.033,i%2?0:j*.061,.27,.034,.033,i%2?1.57:0);
  if(!n.live.includes(t))continue;
  for(let i=0;i<5;i++){
   const flame=new THREE.Mesh(geo.cone,i%2?gold:ember);
   flame.position.set(x+Math.cos(i*2.5)*.065,y+top+.18,z+Math.sin(i*2.5)*.065);
   flame.scale.set(.074,.21,.074);group.add(flame);flames.push(flame);
  }
 }
 const meshes=[];
 for(const [m,points] of batches){
  const mesh=new THREE.InstancedMesh(geo.box,m,points.length);
  points.forEach((v,i)=>mesh.setMatrixAt(i,v));mesh.castShadow=true;group.add(mesh);meshes.push(mesh);
 }
 return {
  update(time){flames.forEach((f,i)=>{f.scale.y=.25+.09*Math.sin(time*8+i*7);f.rotation.z=.21*Math.cos(time*6+i);});},
  dispose(){for(const mesh of meshes)mesh.dispose();gold.dispose();ember.dispose();}
 };
}
