// Standing grass round the eye: a square of tufts that goes with the walker, each planted at its own spot of ground, so
// that the meadow stays where it is while only the near part of it is drawn. Trodden yards, streets and tilth stay bare.
import * as THREE from 'three';
import {streetCore} from './street-detail.js';

const CELL = .031;
function tuft() {
  const position = [], normal = [], tip = [], index = [];
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4, r = .3 + .7 * (i * 37 % 10) / 10, x = Math.sin(a) * r * .5, z = Math.cos(a) * r * .5, lean = .25 + (i * 53 % 10) / 22, tall = .6 + (i * 71 % 10) / 22, sx = Math.cos(a), sz = -Math.sin(a), base = position.length / 3;
    for (const [t, w] of [[0, .05], [.5, .042], [1, 0]]) for (const s of w ? [-1, 1] : [0]) { position.push(x + Math.sin(a) * lean * t * t + sx * w * s, tall * t * (1 - .12 * t), z + Math.cos(a) * lean * t * t + sz * w * s); normal.push(Math.sin(a) * .3, 1, Math.cos(a) * .3); tip.push(t, i); }
    index.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute('tip', new THREE.Float32BufferAttribute(tip, 2)); g.setIndex(index);
  return g;
}

/** `ground` holds the shared uniforms of the terrain (scene-art.js); `reach` in parcels. */
export function createTurf(map, heights, ground, { time, reach = 1.9, crops = new Map() }) {
  const side = Math.ceil(reach / CELL) * 2, geometry = tuft(); geometry.instanceCount = side * side;
  const slots=new THREE.InstancedBufferAttribute(new Float32Array(side*side*2),2).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('slot',slots);
  const relief = new THREE.DataTexture(heights, map.width + 1, map.height + 1, THREE.RedFormat, THREE.FloatType), cover = new Uint8Array(map.width * map.height * 2);
  // Red: how thickly wild grass stands on a parcel. Green: corn, which fills its parcel to the balk.
  map.tiles.forEach((t, i) => { cover[i * 2] = t.terrain === 'water' || t.terrain === 'field' || t.road || t.building ? 0 : t.ground ? 90 : t.terrain === 'hill' ? 150 : 255; cover[i * 2 + 1] = t.terrain === 'field' && !t.building && !t.road && !['olives', 'grapes'].includes(crops.get(t.estateId)) ? 255 : 0; });
  const sward = new THREE.DataTexture(cover, map.width, map.height, THREE.RGFormat); sward.magFilter = sward.minFilter = THREE.LinearFilter; relief.needsUpdate = sward.needsUpdate = true;
  const uniforms = { ...ground, relief: { value: relief }, sward: { value: sward }, focus: { value: new THREE.Vector2() }, turfReach: { value: reach }, windTime: time };
  const frustum=new THREE.Frustum(), projection=new THREE.Matrix4(), stride=Math.ceil(reach+CELL)*2+5;
  function select(x,z,camera){
    const cx=Math.floor(x/CELL),cz=Math.floor(z/CELL);
    const ox=Math.floor(x)-(stride>>1),oz=Math.floor(z)-(stride>>1);
    const wasm=streetCore(), ptr=wasm.meadow_input(stride);
    const data=new Float32Array(wasm.memory.buffer,ptr,24+stride*stride*4);
    if(camera){
      frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      for(let i=0;i<6;i++){
        const p=frustum.planes[i];
        p.normal.toArray(data,i*4); data[i*4+3]=p.constant;
      }
    }else data.fill(0,0,24);
    // A compact window keeps this independent of province size. Outside
    // the map repeat the edge texels, as the GPU's ClampToEdge does.
    let at=24;
    for(let j=oz;j<oz+stride;j++)for(let i=ox;i<ox+stride;i++){
      const u=Math.max(0,Math.min(map.width-1,i)),v=Math.max(0,Math.min(map.height-1,j));
      const k=v*map.width+u,a=k+v,b=a+map.width+1;
      data[at++]=cover[2*k];data[at++]=cover[2*k+1];
      data[at++]=Math.min(heights[a],heights[a+1],heights[b],heights[b+1]);
      data[at++]=Math.max(heights[a],heights[a+1],heights[b],heights[b+1]);
    }
    const start=wasm.meadow_select(cx,cz,side,CELL,reach,ox,oz,stride);
    geometry.instanceCount=wasm.meadow_count();
    const n=2*geometry.instanceCount;
    if(n){
      slots.array.set(new Float32Array(wasm.memory.buffer,start,n));
      slots.clearUpdateRanges();slots.addUpdateRange(0,n);slots.needsUpdate=true;
    }
  }
  const material = new THREE.MeshStandardMaterial({ roughness: .95, side: THREE.DoubleSide });
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `attribute vec2 tip,slot;uniform sampler2D relief,sward,townShade;uniform vec2 focus,townSize;uniform float turfReach,windTime,season,snow,arid,yearDay;uniform vec3 landTint;varying vec3 blade;
float gH(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float gN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gH(i),gH(i+vec2(1,0)),f.x),mix(gH(i+vec2(0,1)),gH(i+vec2(1,1)),f.x),f.y);}
float lie(vec2 p){ivec2 i=ivec2(floor(p));vec2 f=p-vec2(i);return mix(mix(texelFetch(relief,i,0).r,texelFetch(relief,i+ivec2(1,0),0).r,f.x),mix(texelFetch(relief,i+ivec2(0,1),0).r,texelFetch(relief,i+1,0).r,f.x),f.y);}
${shader.vertexShader.replace('#include <begin_vertex>', `
 float own=gH(slot),kin=gH(slot+31.7);vec2 at=(slot+vec2(own,kin))*${CELL};
 vec2 uv0=at/townSize;ivec2 plot=clamp(ivec2(at),ivec2(0),ivec2(townSize)-1);float corn=texelFetch(sward,plot,0).g;
 // Corn is drilled along the furrows of the ground beneath it.
 if(corn>.5)at.x=(floor(at.x*8.)+.5+.34*(own-.5))/8.;vec3 yard=texture2D(townShade,uv0).rgb;float grown=texture2D(sward,uv0).r*(1.-smoothstep(.18,.5,yard.g))*(1.-smoothstep(.02,.2,yard.b));
 float patchy=gN(at*2.3)*.6+gN(at*9.)*.4,keep=step(1.-grown*(.30+.75*patchy)*(1.-.55*arid),kin);
 float far=distance(at,focus)/turfReach,h=lie(clamp(at,vec2(0.),townSize-.001));
 float size=.017*(.55+.9*own)*(.7+.7*patchy)*keep*(1.-smoothstep(.62,1.,far))*step(.045,h)*(1.-snow)*(season>1.5?.75:1.);
 // Sown in autumn, green in spring, gold for the June harvest, stubble till the plough.
 float day=mod(yearDay+120.,360.),high=day<250.?smoothstep(20.,205.,day):.16,gold=smoothstep(190.,228.,day);
 if(corn>.5)size=(.012+.062*high)*(.8+.4*kin)*(1.-smoothstep(.62,1.,far))*(1.-snow)*step(.0,h)*step(18.,day)*(1.-smoothstep(.0,.03,-h));
 float turn=own*6.283,c=cos(turn),s=sin(turn);float slim=corn>.5?.34:1.;vec3 transformed=vec3((position.x*c-position.z*s)*slim,position.y*(.8+.7*kin),(position.x*s+position.z*c)*slim)*size;
 float sway=(sin(windTime*1.6+at.x*3.+at.y*2.)+.5*sin(windTime*3.1+at.x*11.))*.12*tip.x*tip.x*size;transformed.x+=sway;transformed.z+=sway*.6;
 transformed+=vec3(at.x,h,at.y);
 vec3 fresh=season<.5?vec3(.20,.29,.075):season<1.5?vec3(.34,.33,.115):season<2.5?vec3(.31,.29,.105):vec3(.19,.24,.085);
 fresh=mix(fresh,vec3(.52,.44,.21),.55*arid+.3*step(.8,gH(slot+tip.y)));
 blade=fresh*landTint*landTint*mix(.42,1.45,tip.x)*(.75+.5*kin);
 if(corn>.5){vec3 stalk=mix(vec3(.21,.33,.075),vec3(.62,.44,.15),gold);blade=stalk*mix(.38,1.25,tip.x)*(.8+.4*kin);blade=mix(blade,mix(vec3(.33,.40,.12),vec3(.82,.58,.21),gold),smoothstep(.72,.8,tip.x)*high);}
 else if(season<.5&&kin*own>.86&&tip.y>4.5)blade=mix(blade,own>.96?vec3(.75,.09,.05):kin>.95?vec3(.85,.62,.08):vec3(.86,.85,.78),smoothstep(.7,.9,tip.x));
`)}`;
    shader.fragmentShader = `varying vec3 blade;\n${shader.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb=blade;').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal),nonPerturbedNormal=normal;')}`;
  };
  material.customProgramCacheKey = () => 'turf';
  const mesh = new THREE.Mesh(geometry, material); mesh.name = 'turf'; mesh.frustumCulled = false; mesh.receiveShadow = true;
  return {
    mesh, reach,
    /** Moves the square to the eye; nothing is drawn when `x` is null. */
    follow(x,z,camera) {
      mesh.visible=x!==null;
      if(!mesh.visible)return;
      uniforms.focus.value.set(x,z);
      select(x,z,camera);
      mesh.visible=geometry.instanceCount>0;
    },
    dispose() { geometry.dispose(); material.dispose(); relief.dispose(); sward.dispose(); }
  };
}
