// The map batches whole towns by material. Cull *within* those batches on
// foot, without splitting any draw or changing the map's picking geometry.
// Both camera and shadow passes use their own frustum, never each other's.
import * as THREE from 'three';

const RUN=96; // 32 consecutive triangles, in source order
const points=new THREE.Vector3(), sphere=new THREE.Sphere();

function boundsFor(mesh) {
  const g=mesh.geometry, p=g.attributes.position;
  if (!g.index || !p || g.isInstancedBufferGeometry || g.index.count<768 || g.groups.length ||
      g.drawRange.start || !mesh.matrixWorld.equals(identity)) return null;
  const count=Math.min(g.index.count,g.drawRange.count), index=g.index.array;
  const boxes=[], box=new THREE.Box3();
  // Batch vertices are in world space. Keep the full sway of plants,
  // the drop where the fine grass takes over and the ripples on water.
  const pad=mesh.name.startsWith('flora/')?.65:.08;
  for(let i=0;i<count;i+=RUN){
    box.makeEmpty();
    const end=Math.min(i+RUN,count);
    for(let j=i;j<end;j++)box.expandByPoint(points.fromBufferAttribute(p,index[j]));
    boxes.push(box.clone().expandByScalar(pad));
  }
  return {boxes,index:index.slice(0,count),count,version:p.isInterleavedBufferAttribute?p.data.version:p.version};
}
const identity=new THREE.Matrix4();

function upload(attribute,n=0){
  attribute.clearUpdateRanges();
  if(n)attribute.addUpdateRange(0,n);
  attribute.needsUpdate=true;
}

export function streetVisibility(){
  const view=new THREE.Frustum(), projection=new THREE.Matrix4();
  const batches=new WeakMap(), short=[], shortened=[], ground=[];
  function indexed(mesh){
    const g=mesh.geometry,p=g.attributes.position;
    if(!g.index||g.index.count<768||!p||g.isInstancedBufferGeometry||g.attributes.offset)return;
    const version=p.isInterleavedBufferAttribute?p.data.version:p.version;
    let data=batches.get(g);
    if(!data||data.version!==version){
      data=boundsFor(mesh);
      if(!data)return;
      batches.set(g,data);
    }
    const {index,count,boxes}=data;
    let n=0;
    for(let k=0;k<boxes.length;k++){
      if(!view.intersectsBox(boxes[k]))continue;
      const i=k*RUN, end=Math.min(i+RUN,count);
      if(n!==i)g.index.array.set(index.subarray(i,end),n);
      n+=end-i;
    }
    if(n===count)return;
    shortened.push({mesh,data,range:g.drawRange.count});
    if(!n){mesh.visible=false;return;}
    g.setDrawRange(0,n);
    upload(g.index,n);
  }
  function instances(mesh){
    const g=mesh.geometry, total=mesh.count;
    // Skinned figures have extra per-instance bones and wardrobe attributes.
    if(!total || mesh.customDepthMaterial || mesh.morphTexture || g.attributes.row ||
        total<4 && (g.index?.count??g.attributes.position.count)*total<1024)return;
    if(!g.boundingSphere)g.computeBoundingSphere();
    const a=mesh.instanceMatrix,c=mesh.instanceColor,m=a.array;
    const local=g.boundingSphere, x=local.center.x,y=local.center.y,z=local.center.z;
    let data=batches.get(mesh),n=0,first=-1;
    for(let i=0;i<total;i++){
      const j=i*16;
      sphere.center.set(m[j+12]+x*m[j]+y*m[j+4]+z*m[j+8],
        m[j+13]+x*m[j+1]+y*m[j+5]+z*m[j+9],
        m[j+14]+x*m[j+2]+y*m[j+6]+z*m[j+10]);
      const xx=m[j]**2+m[j+1]**2+m[j+2]**2,yy=m[j+4]**2+m[j+5]**2+m[j+6]**2,zz=m[j+8]**2+m[j+9]**2+m[j+10]**2;
      sphere.radius=(local.radius+.02*(Math.abs(y)+local.radius))*Math.sqrt(Math.max(xx,yy,zz))+.002;
      if(!view.intersectsSphere(sphere))continue;
      if(n!==i){
        if(first<0)first=n;
        if(!data){
          data={matrices:new Float32Array(m.length),colors:c&&new Float32Array(c.array.length)};
          batches.set(mesh,data);
        }
        // Only back up the slots we actually overwrite.
        for(let l=0;l<16;l++){data.matrices[n*16+l]=m[n*16+l];m[n*16+l]=m[j+l];}
        if(c)for(let l=0;l<3;l++){data.colors[n*3+l]=c.array[n*3+l];c.array[n*3+l]=c.array[i*3+l];}
      }
      n++;
    }
    if(n===total)return;
    // If visible instances formed a prefix, the arrays are already correct.
    short.push({mesh,total,first,data});
    if(first>=0){upload(a,n*16);if(c)upload(c,n*3);}
    mesh.count=n;
    if(!n)mesh.visible=false;
  }
  function draw(camera,groups,render){
    view.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    try{
      for(const group of groups){
        if(group?.mesh){if(group.mesh.visible&&group.mesh.layers.test(camera.layers))indexed(group.mesh);continue;}
        if(!group?.visible)continue;
        for(const m of group.children){
          if(!m.visible||!m.isMesh||!m.layers.test(camera.layers)||!m.matrixWorld.equals(identity))continue;
          // Let opaque structures write depth before the costly ground shader.
          if(camera.isPerspectiveCamera && /^terrain\/(grass|wheat|sand|rock)$/.test(m.name) && !m.renderOrder){
            ground.push(m);
            m.renderOrder=1;
          }
          if(m.isInstancedMesh)instances(m);
          else indexed(m);
        }
      }
      return render();
    }finally{
      for(const mesh of ground)mesh.renderOrder=0;
      ground.length=0;
      for(const {mesh,data,range} of shortened){
        const g=mesh.geometry;
        if(mesh.visible){
          g.index.array.set(data.index);
          upload(g.index,data.count);
          g.setDrawRange(0,range);
        }
        mesh.visible=true;
      }
      for(const {mesh,total,first,data} of short){
        if(first>=0){
          const a=mesh.instanceMatrix,c=mesh.instanceColor;
          a.array.set(data.matrices.subarray(first*16,mesh.count*16),first*16);
          // A tier change can grow the visible prefix before the next draw.
          // Leave restoration open-ended. A subsequent compact pass (or the
          // activity update) can still narrow it to its own current count.
          upload(a);
          if(c){c.array.set(data.colors.subarray(first*3,mesh.count*3),first*3);upload(c);}
        }
        mesh.visible=true;
        mesh.count=total;
      }
      short.length=shortened.length=0;
    }
  }
  return {draw};
}
