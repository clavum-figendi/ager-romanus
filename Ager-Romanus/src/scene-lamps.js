import * as THREE from 'three';
import {noise,heightAt,visualFor} from './scene-model.js';

// Lights of the Roman night. A Republican town had no street lighting: the streets were dark and people
// carried torches or lanterns. Light came from oil lamps (lucernae) behind shutters and doorways, hearths,
// the fires of kilns, forges and bakers' ovens, which worked through the night, altar fires and braziers at
// sanctuaries, and the torches of the watch. Each is a small additive glow drawn after the lighting pass
// and tested against the scene's depth, so a house hides the lamp behind it.
const LAMP=[1,.62,.27],FIRE=[1,.4,.13],TORCH=[1,.52,.2],ALTAR=[1,.56,.24];
/** How many lights a kind of building shows, their colour and reach, and the share of such buildings that are lit. */
const LIGHTS={
 housing:{n:1,color:LAMP,reach:.7,share:.72},farm:{n:1,color:LAMP,reach:.6,share:.6},tavern:{n:2,color:LAMP,reach:.85,share:1},
 bakery:{n:1,color:FIRE,reach:.8,share:1},pottery:{n:1,color:FIRE,reach:.9,share:.8},smithy:{n:1,color:FIRE,reach:.85,share:.7},
 baths:{n:1,color:FIRE,reach:.8,share:1},temple:{n:2,color:ALTAR,reach:.95,share:1},shrine:{n:1,color:ALTAR,reach:.5,share:.8},
 forum:{n:2,color:TORCH,reach:1,share:1},curia:{n:1,color:TORCH,reach:.8,share:1},basilica:{n:2,color:TORCH,reach:.8,share:1},
 firewatch:{n:2,color:TORCH,reach:1,share:1},landing:{n:1,color:TORCH,reach:.8,share:1},harbor:{n:2,color:TORCH,reach:.9,share:1},
 emporium:{n:1,color:TORCH,reach:.8,share:1},stabulum:{n:1,color:LAMP,reach:.7,share:1},clinic:{n:1,color:LAMP,reach:.6,share:1},
 armoury:{n:1,color:FIRE,reach:.7,share:.6},garum:{n:1,color:FIRE,reach:.6,share:.5},theatre:{n:0},wall:{n:0}
};
/** Where the lights of a world stand: one record per lamp. Pure, so it can be tested without a GPU. */
export function lampSites(world,definitions,heights){
 const map=world?.map,out=[];if(!map)return out;
 for(const t of map.tiles){
  const b=t.building;if(!b||b.type==='road'||(b.progress??100)<100||b.burned||b.ruined)continue;
  const kind=visualFor(b.type,definitions),spec=LIGHTS[kind]??LIGHTS[definitions?.[b.type]?.role];if(!spec?.n)continue;
  if(noise(t.id*7+3,world.seed|0)>spec.share)continue;
  for(let i=0;i<spec.n;i++){
   const a=noise(t.id*13+i,91)*Math.PI*2,r=.2+.16*noise(t.id*5+i,17),x=t.x+.5+Math.cos(a)*r,z=t.y+.5+Math.sin(a)*r;
   out.push({x,y:heightAt(x,z,map,heights)+.12,z,color:spec.color,reach:spec.reach*(.85+.3*noise(t.id,i+5)),phase:noise(t.id*3+i,7)});
  }
 }
 return out;
}
const vertexShader=`
attribute vec3 center,tone,shape;
attribute vec2 corner;
uniform float time,strength;
varying vec2 at;varying vec3 glow;varying float tested;
void main(){
 at=corner;tested=shape.y;
 float flicker=.84+.16*sin(time*(4.+shape.z*5.)+shape.z*40.)*sin(time*2.3+shape.z*17.);
 glow=tone*strength*flicker;
 if(shape.y>.5){
  gl_Position=projectionMatrix*modelViewMatrix*vec4(center+vec3(corner.x,0.,corner.y)*shape.x,1.);
 }else{
  vec4 p=modelViewMatrix*vec4(center,1.);p.xy+=corner*shape.x;gl_Position=projectionMatrix*p;
 }
}`;
const fragmentShader=`
uniform sampler2D depthMap;uniform vec2 pixel;uniform float bias;
varying vec2 at;varying vec3 glow;varying float tested;
void main(){
 float r=length(at);if(r>=1.)discard;
 if(tested>.25&&gl_FragCoord.z>texture2D(depthMap,gl_FragCoord.xy*pixel).r+bias*(tested>.75?1.:6.))discard;
 float a=1.-r;a*=a;
 gl_FragColor=vec4(glow*a,1.);
}`;
/** The lamp pass of a town. `sites` come from lampSites; the pass draws nothing until strength is above zero. */
export function createLamps(sites){
 const scene=new THREE.Scene(),n=sites.length*3,center=new Float32Array(n*12),tone=new Float32Array(n*12),shape=new Float32Array(n*12),corner=new Float32Array(n*8),index=new Uint32Array(n*6);
 const quad=[[-1,-1],[1,-1],[1,1],[-1,1]];let q=0;
 const add=(s,size,mode,gain)=>{
  for(let v=0;v<4;v++){const o=(q*4+v)*3;center.set([s.x,s.y+(mode===1?-.09:0),s.z],o);tone.set(s.color.map(c=>c*gain),o);shape.set([size,mode,s.phase],o);corner.set(quad[v],(q*4+v)*2);}
  index.set([q*4,q*4+1,q*4+2,q*4,q*4+2,q*4+3],q*6);q++;
 };
 // A pool of light on the ground, a soft halo in the air, and the bright point of the flame itself.
 for(const s of sites){add(s,s.reach*1.15,1,.62);add(s,s.reach*.6,0,.2);add(s,.08,.5,1.6);}
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.BufferAttribute(center.slice(),3));
 for(const [name,data,size] of [['center',center,3],['tone',tone,3],['shape',shape,3],['corner',corner,2]])geometry.setAttribute(name,new THREE.BufferAttribute(data,size));
 geometry.setIndex(new THREE.BufferAttribute(index,1));
 const uniforms={time:{value:0},strength:{value:0},depthMap:{value:null},pixel:{value:new THREE.Vector2(1,1)},bias:{value:.0005}};
 const material=new THREE.ShaderMaterial({uniforms,vertexShader,fragmentShader,transparent:true,blending:THREE.AdditiveBlending,depthTest:false,depthWrite:false,side:THREE.DoubleSide});
 const mesh=new THREE.Mesh(geometry,material);mesh.frustumCulled=false;scene.add(mesh);
 return {scene,uniforms,count:sites.length,dispose(){geometry.dispose();material.dispose();}};
}
