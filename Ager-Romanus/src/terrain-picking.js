import {Matrix4,Mesh,Ray} from 'three';
import bytes from './wasm/picking.js';

// Each visited mesh owns a hierarchy. Disposal frees its slot immediately,
// and unreachable previews are collectible even without explicit disposal.
let engine;
const cleanup=new FinalizationRegistry(id=>engine.release(id));
function core(){
 if(!engine){
  const data=Uint8Array.fromBase64?Uint8Array.fromBase64(bytes):Uint8Array.from(atob(bytes),c=>c.charCodeAt(0));
  engine=new WebAssembly.Instance(new WebAssembly.Module(data)).exports;
 }
 return engine;
}
function indexTerrain(x,positions,indices,count){
 const id=x.new_tree(count),chunk=x.chunk_size(),ptr=x.points_buffer();
 try{
  for(let start=0;start<count;start+=chunk){
   const n=Math.min(count-start,chunk);
   const input=new Float32Array(x.memory.buffer,ptr,n*3);
   if(!indices)input.set(positions.subarray(start*3,(start+n)*3));
   else for(let i=0,j=0;i<n;i++){
    const k=indices[start+i]*3;
    input[j++]=positions[k];input[j++]=positions[k+1];input[j++]=positions[k+2];
   }
   x.append(id,n,start+n===count);
  }
  return id;
 }catch(error){x.release(id);throw error;}
}
export function accelerateTerrain(mesh){
 const g=mesh.geometry,p=g.attributes.position,index=g.index,count=index?.count??p.count;
 if(count<=384||p.itemSize!==3||p.normalized||!(p.array instanceof Float32Array)||p.isInterleavedBufferAttribute)return;
 const ray=new Ray(),inverse=new Matrix4();
 let id=null;
 const release=()=>{
  if(id===null)return;
  cleanup.unregister(release);engine.release(id);id=null;
 };
 g.addEventListener('dispose',release);
 mesh.raycast=function(caster,hits){
  const {start,count:length}=g.drawRange;
  if(start%3!==0)return Mesh.prototype.raycast.call(this,caster,hits);
  const x=core();
  if(id===null){
   id=indexTerrain(x,p.array,index?.array,count);
   cleanup.register(this,id,release);
  }
  ray.copy(caster.ray).applyMatrix4(inverse.copy(this.matrixWorld).invert());
  const o=ray.origin,d=ray.direction;
  const n=x.query(id,o.x,o.y,o.z,d.x,d.y,d.z);
  if(!n)return;
  const ranges=new Uint32Array(x.memory.buffer,x.ranges(),n);
  try{
   for(let i=0;i<n;i+=2){
    const first=Math.max(start,ranges[i]),end=Math.min(start+length,ranges[i+1],count);
    if(end<=first)continue;
    g.setDrawRange(first,end-first);
    Mesh.prototype.raycast.call(this,caster,hits);
   }
  }finally{g.setDrawRange(start,length);}
 };
}
