// The town supplies the same parcel frames used for walking and building.
// Rust turns nearby sites into a single mesh. No art is placed in the save.
import * as THREE from 'three';
import bytes from './wasm/street.js';
import {STREET_MEDIA} from './street-media.js';
import {frontage,streetPlan} from './town-streets.js';
import {isRoad,neighbors,noise,snowDepth,visualFor} from './scene-model.js';
import {hourTint} from './hour-tint.js';

let wasm;
export function streetCore(){
  if(!wasm){
    const data=Uint8Array.fromBase64?Uint8Array.fromBase64(bytes):Uint8Array.from(atob(bytes),c=>c.charCodeAt(0));
    wasm=new WebAssembly.Instance(new WebAssembly.Module(data)).exports;
  }
  return wasm;
}

// ABI in rust/ager-core/src/street.rs. Each row is kind, seed, xyz, cos, sin.
const HOUSE=1, SHOP=2, MARKET=3, TEMPLE=4, JARS=5, GRASS=6, REEDS=7, STONES=8, BENCH=9;
const TRADES=new Set(['smithy','workshop','tavern','bakery','pottery','weaver','winepress','oilpress','emporium','warehouse','granary','dyeworks']);
const CARDINALS=[[0,1],[1,0],[0,-1],[-1,0]];

export function streetSites(world,definitions,plan,ground,cx,cz,fine){
  const map=world.map, radius=fine?6:4, rows=[],snow=snowDepth(world);
  const at=(x,z)=>x<0||z<0||x>=map.width||z>=map.height?null:map.tiles[Math.floor(z)*map.width+Math.floor(x)];
  for(let j=cz-radius;j<=cz+radius;j++)for(let i=cx-radius;i<=cx+radius;i++){
    const t=at(i,j);
    if(!t||t.terrain==='water')continue;
    const dist=(i-cx)**2+(j-cz)**2;
    if(dist>radius**2)continue;
    const seed=(Math.imul(t.id+1,3313)^world.seed)&0xffffff;
    const add=(kind,k,x,z,turn=0,lift=0)=>{
      const tile=at(x,z);
      if(!tile||tile.terrain==='water')return;
      rows.push({dist,site:[kind,(seed+771*k)&0xffffff,x,ground(x,z)+lift,z,Math.cos(turn),Math.sin(turn)]});
    };
    const b=t.building,type=visualFor(b?.type,definitions);
    if(b&&type!=='road'){
      if((b.progress??100)<100||b.condition===0||definitions?.[b.type]?.footprint===2)continue;
      const {turn,shift}=frontage(map,t,plan),x=i+.5+shift[0],z=j+.5+shift[1];
      if(type==='housing'||TRADES.has(type)){
        const side=CARDINALS.findIndex(([u,v])=>{
          const tile=at(i+u,j+v);
          return isRoad(tile)||visualFor(tile?.building?.type,definitions)==='road';
        });
        // Housing follows the first street. Other works have fixed fronts.
        if(type==='housing'&&side<0&&noise(seed,9)<.6)continue;
        const angle=turn+(type==='housing'?Math.max(0,side)*Math.PI/2:0);
        const edgeX=x+.49*Math.sin(angle),edgeZ=z+.49*Math.cos(angle);
        if(at(edgeX,edgeZ)?.terrain!=='water')
          add(type==='housing'?HOUSE:SHOP,1,x,z,angle,ground(edgeX,edgeZ)-ground(x,z));
      }else if(type==='market'||type==='temple')add(type==='market'?MARKET:TEMPLE,1,x,z,turn);
      else if(type==='well'||type==='fountain'||type==='forum'){
        const square=type==='forum', u=square?-.29:.18,v=square?.479:.14;
        add(square?BENCH:JARS,1,x+Math.cos(turn)*u+Math.sin(turn)*v,z-Math.sin(turn)*u+Math.cos(turn)*v,turn,square?.002:0);
      }
      continue;
    }
    const adjacent=neighbors(t,map);
    if(isRoad(t)){
      const dir=plan.heading(t.id);
      if(!dir||adjacent.filter(isRoad).length>2)continue;
      const [x,z]=plan.point(t.id),[dx,dz]=dir;
      for(let k=0;k<(fine?12:7);k++){
        const along=noise(seed,k)-.5,edge=(k%2?1:-1)*(.22+.16*noise(seed,k+20));
        const u=x+dx*along-dz*edge,v=z+dz*along+dx*edge;
        if(!at(u,v)?.building||isRoad(at(u,v)))add(k%3&&snow<.4?GRASS:STONES,k,u,v);
      }
    }else if(snow<.4&&dist<=(fine?16:9)){
      const wet=adjacent.some(n=>n?.terrain==='water');
      for(let k=0;k<(fine?9:5);k++){
        const x=i+noise(seed,k+91),z=j+noise(seed,k+144);
        if(ground(x,z)>-.01)add(wet?REEDS:GRASS,k,x,z);
      }
    }
  }
  return rows.sort((a,b)=>a.dist-b.dist).map(r=>r.site);
}

export function streetMesh(rows,fine,season){
  const x=streetCore(),n=Math.min(rows.length,2048),ptr=x.sites(n);
  const input=new Float32Array(x.memory.buffer,ptr,n*7);
  for(let i=0;i<n;i++)input.set(rows[i],i*7);
  const start=x.build(+fine,season);
  // Only live until the next call. The renderer copies directly into its reusable buffers.
  return {vertices:new Float32Array(x.memory.buffer,start,x.vertices()*9),indices:new Uint16Array(x.memory.buffer,x.indices(),x.count())};
}

export function footingTexture(){
  const x=streetCore(),ptr=x.surface();
  const t=new THREE.DataTexture(new Uint8Array(x.memory.buffer,ptr,256*256*4).slice(),256,256);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;
  t.needsUpdate=true;
  return t;
}

export function createStreetDetail(host){
  const fine=host.budget==='high',capacity=fine?60000:24000;
  let disposed=false,landscape,plan,lastX,lastZ;
  const geometry=new THREE.BufferGeometry(),buffer=new THREE.InterleavedBuffer(new Float32Array(capacity*9),9);
  buffer.setUsage(THREE.DynamicDrawUsage);
  for(const [name,n,start] of [['position',3,0],['pigment',3,3],['uv',2,6],['wind',1,8]])
    geometry.setAttribute(name,new THREE.InterleavedBufferAttribute(buffer,n,start));
  const index=new THREE.BufferAttribute(new Uint16Array(capacity*6),1).setUsage(THREE.DynamicDrawUsage);
  geometry.setIndex(index);
  const uniforms={time:host.materialSet.time,hourTint,sun:{value:new THREE.Vector3()},sheet:{value:null},ready:{value:0}};
  const material=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms,
    vertexShader:`
      attribute vec3 pigment;attribute float wind;
      uniform float time;
      varying vec3 dye,point;varying vec2 tile;
      void main(){
        point=position;
        point.x+=wind*sin(2.2*time+position.x*5.+position.z*7.);
        tile=uv;dye=pigment;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
      }`,
    fragmentShader:`
      varying vec3 dye,point;varying vec2 tile;
      uniform sampler2D sheet;uniform vec3 sun,hourTint;uniform float ready;
      void main(){
        vec3 n=normalize(cross(dFdx(point),dFdy(point)));
        float key=max(0.,dot(n,sun));
        vec3 c=dye*(vec3(.48,.52,.56)+.19*n.y+key*vec3(.96,.82,.62));
        if(tile.x>=0.)c*=ready>.5?texture2D(sheet,tile).rgb:vec3(.54,.27,.12);
        gl_FragColor=vec4(c*hourTint,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const texture=new THREE.TextureLoader().load(STREET_MEDIA.emblems,()=>{
    if(!disposed){uniforms.sheet.value=texture;uniforms.ready.value=1;host.dirty=true;}
  });
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=4;
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name='Street goods and verges';mesh.castShadow=true;mesh.frustumCulled=false;
  host.scene.add(mesh);
  return {
    mesh,
    follow(x,z){
      uniforms.sun.value.subVectors(host.sun.position,host.sun.target.position).normalize();
      const cx=Math.floor(x),cz=Math.floor(z);
      if(landscape===host.landscape&&cx===lastX&&cz===lastZ)return;
      if(landscape!==host.landscape){landscape=host.landscape;plan=streetPlan(host.world.map);}
      lastX=cx;lastZ=cz;
      const rows=streetSites(host.world,host.definitions,plan,(a,b)=>host.ground(a,b),cx,cz,fine);
      const data=streetMesh(rows,fine,Math.floor((host.world.day??0)%360/90));
      geometry.setDrawRange(0,data.indices.length);
      mesh.visible=data.indices.length>0;
      if(!mesh.visible)return;
      for(const [target,source] of [[buffer,data.vertices],[index,data.indices]]){
        target.array.set(source);
        target.clearUpdateRanges();target.addUpdateRange(0,source.length);target.needsUpdate=true;
      }
    },
    dispose(){disposed=true;host.scene.remove(mesh);geometry.dispose();texture.dispose();material.dispose();}
  };
}
