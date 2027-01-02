// One sheet serves a textured house and its compact street model. The four
// studies occupy two metres each. Mirror *within* a cell, reserving a gutter
// and fading before the coarser mipmaps start carrying the neighbouring colour.
import * as THREE from 'three';

export const finishGLSL = /* glsl */`
uniform sampler2D finishSheet;
vec3 finishColour(vec2 p,int layer,float strength){
 vec2 st=p*5.;
 vec2 dx=dFdx(st),dy=dFdy(st),area=abs(dx)+abs(dy);
 float fade=1.-smoothstep(.014,.064,max(area.x,area.y));
 bool wood=layer==4,clay=layer==2||layer==15,rubble=layer==11||layer==18;
 bool wall=layer==0||layer==1||layer==3||layer==17||layer==20;
 if(textureSize(finishSheet,0).x<=2||fade<=0.||!(wall||wood||clay||rubble))return vec3(1.);
 vec2 corner=vec2(clay||rubble?.5:0.,wood||clay?0.:.5);
 // Offset the seams from one another without turning vertical oak fibres.
 if(!wood)st+=.095*sin(st.yx*vec2(2.1,1.9)+.38);
 vec2 fold=mod(st,2.)-1.,uv=corner+.012+.476*abs(fold),d=.476*sign(fold);
 vec3 texel=textureGrad(finishSheet,uv,d*dx,d*dy).rgb;
 // The detail modulates the parcel's own paint. Warm tones survive in raw
 // tuff and clay, while chalk beneath a painted dado supplies luminance only.
 vec3 mean=wood?vec3(.31,.16,.068):clay?vec3(.548,.185,.077):rubble?vec3(.62,.44,.274):vec3(.796,.669,.556);
 vec3 detail=clamp(texel/mean,.25,1.85);
 detail=mix(vec3(dot(detail,vec3(.30,.55,.15))),detail,wall?.08:.42);
 return mix(vec3(1.),detail,fade*strength*(layer==3?.47:1.));
}
`;

// The software path bakes each house into a shared mesh in world space. Save
// local coordinates before that transform so courses and planks still turn
// with each facade. Signed fixed point gives submillimetre precision.
export function finishCoordinates(position, normals, layers) {
  const uv = new Int16Array(position.count * 3), xyz = position.array;
  for (let i = 0; i < position.count; i++) {
    const j = i * 3, x = Math.abs(normals[j]), y = Math.abs(normals[j + 1]), z = Math.abs(normals[j + 2]);
    const top = y > x && y > z, across = layers.getY(i) & 1;
    const u = xyz[j + (!top && x > z ? 2 : 0)], v = top ? -xyz[j + 2] : xyz[j + 1];
    uv[j] = Math.round((across ? v : u) * 16384);
    uv[j + 1] = Math.round((across ? u : v) * 16384);
    uv[j + 2] = layers.getX(i) + 1;
  }
  return new THREE.BufferAttribute(uv, 3);
}
