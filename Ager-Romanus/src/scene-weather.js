import {localDay} from './local-weather.js';
import {skyOf} from './scene-model.js';

/** The chronicler names the wind *from* a point of the compass. A
 * northerly drives smoke south (+Z), an easterly to the west (-X). */
export function weatherVector({sky, wind, breeze, snow, rain}) {
  const angle = wind * Math.PI / 4, reach = .25 + .37 * breeze;
  const amount = rain ? Math.min(1, .42 + rain / 50) : 0;
  return {sky, x: -Math.sin(angle) * reach, z: Math.cos(angle) * reach,
    snow: snow ? amount : 0, wet: snow ? 0 : amount};
}

export function weatherAt(world) {
  if (world.options?.settlementRevision === 'settlement-v6') return weatherVector(localDay(world));
  const sky = skyOf(world);
  return weatherVector({sky, wind: 2, breeze: sky === 'storm' ? 3 : 1, rain: sky === 'storm' ? 30 : sky === 'rain' ? 12 : 0});
}

// Fall to the same side as the hearth smoke as the camera turns.
export function setWeather(uniforms, camera, air, drift) {
  const view = camera.matrixWorldInverse.elements;
  const {x = 0, z = 0, wet = 0, snow = 0} = air ?? {};
  uniforms.wet.value = wet;
  uniforms.snow.value = snow;
  uniforms.crosswind.value = view[0] * x + view[8] * z;
  if (drift) uniforms.drift.value.copy(drift);
}

// Shared by the street and the orthographic map. A change of wind changes
// the speed of a bank of cloud without jumping it to another part of the sky.
export const airShader = `
uniform vec2 drift;
float hash2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float valueNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash2(i),hash2(i+vec2(1.,0.)),f.x),mix(hash2(i+vec2(0.,1.)),hash2(i+vec2(1.,1.)),f.x),f.y);}
float cloudShadow(vec3 p){
 vec2 q=p.xz*.052-drift;
 float n=valueNoise(q)*.56+valueNoise(q*2.13+7.3)*.29+valueNoise(q*4.7+2.1)*.15;
 return smoothstep(.49,.72,n);
}
`;

// Terrain stores a road mask in the otherwise spare part of its alpha
// channel. Rain changes the light on the cached road immediately.
export const wetShader = `
uniform float wet, snow, crosswind;
// One streak or flake per moving cell. Two depths of air give the shower
// a foreground even on large maps, with no new geometry or draw calls.
float shower(vec2 view,float t,float scale){
 bool cold=snow>0.;
 float tilt=crosswind*(cold?.49:.27);
 vec2 p=vec2(view.x+view.y*tilt,view.y)*scale;
 p.y+=t*(cold?51.:559.);
 float width=cold?37.:23.;
 vec2 size=vec2(width,61.);
 vec2 cell=floor(p/size);
 float seed=hash2(cell);
 vec2 at=mod(p,size)-size*.5;
 at.x+=(seed-.5)*width*.72;
 at.y+=(hash2(cell+11.)-.5)*39.;
 if(cold){
  at.x+=3.5*sin(t*.91+seed*9.);
  return (1.-smoothstep(.42,2.1,length(at)))*(.4+.6*seed);
 }
 return (1.-smoothstep(.18,1.,abs(at.x)))*(1.-smoothstep(.3,7.5,abs(at.y)))*seed;
}
vec3 precipitation(vec3 c,vec2 point,float aspect,float t,float darkness,float distanceFade){
 float amount=wet+snow;
 if(amount<=0.)return c;
 vec2 view=point*vec2(aspect,1.)*720.;
 float drops=shower(view,t,1.)*distanceFade+shower(view,t*.8,1.66)*.51;
 c*=mix(vec3(1.),vec3(.69,.78,.85),wet);
 return c+vec3(.8,.92,1.)*drops*amount*(snow>0.?.72:.35)*(1.-.84*darkness);
}

vec2 rainRoad(float alpha) {
 float street=clamp((1.-alpha)/.45,0.,1.);
 float pool=smoothstep(.63-.19*wet,1.03-.11*wet,street);
 return vec2(smoothstep(.0,.32,street)*wet,pool*wet);
}
// Concentric rings spread from staggered impacts. World coordinates keep
// each splash fixed on the ground as the walker turns.
float raindrop(vec2 pt,float t) {
 vec2 cell=floor(pt);
 float seed=hash2(cell);
 float age=fract(t*1.6+seed*3.);
 float wave=length(fract(pt)-.5+.17*(vec2(seed,hash2(cell+17.))-.5))-.405*age;
 return sin(90.*wave)*(1.-smoothstep(.0,.085,abs(wave)))*(1.-age);
}
`;
