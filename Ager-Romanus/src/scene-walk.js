// The town on foot. The map view looks down on the town as a surveyor's model; this stands the player in its
// streets at the height of a person's eyes, under the sky of the hour: the sun where it stands for the town's
// latitude and the date, the moon in its true phase (moon.js), and at night the stars in the places they held
// in the campaign's year (night-sky.js). It draws the same scene as the map view with a perspective camera and
// composes it with its own lighting pass, since the map's pass (scene-lighting.js) relies on an orthographic
// camera's linear depth. Presentation only: it reads the world and never changes it.
import * as THREE from 'three';
import { ADULT_HEIGHT, latitudeOf } from './scene-scale.js';
import { skyAt, phaseOfHourAngle, AFTERNOON } from './roman-day.js';
import { moonOf } from './moon.js';
import { starField, skyMatrix, siderealTime, campaignYear, galacticPole } from './night-sky.js';
import { fencesOf } from './town-fabric.js';
import { walkGround, arrival, standingAt } from './walk-path.js';
import { skyOf, clamp } from './scene-model.js';
import { STILL } from './scene-lighting.js';

/** Eye height of a standing adult, and the highest vantage the view can be raised to (about a tower's top). */
export const EYE = ADULT_HEIGHT * .93, VANTAGE = 3.2;
/** Parcels a second at a walk and at a run. A parcel is about ten paces, so the walk is brisk. */
const WALK = .5, RUN = 1.35, TURN = 1.7;
const REACH = 26, FLORA = 20, FAR = 950, HILLS = new THREE.Color(.44, .47, .47);

// Cloud is shared by the sky and by the stars it hides: a layer seen from below, thinning to the horizon.
const cloudGLSL = `
uniform float cloudCover, time;
float hash2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float valueNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash2(i),hash2(i+vec2(1.,0.)),f.x),mix(hash2(i+vec2(0.,1.)),hash2(i+vec2(1.,1.)),f.x),f.y);}
float cloudAt(vec3 d){
 if(d.y<=.005||cloudCover<=0.)return 0.;
 vec2 q=d.xz/(d.y+.12)*1.15+vec2(time*.006,time*.0023);
 float n=valueNoise(q)*.5+valueNoise(q*2.07+3.1)*.26+valueNoise(q*4.3+9.7)*.15+valueNoise(q*9.1+1.3)*.09;
 return smoothstep(1.-cloudCover*.78,1.12-cloudCover*.6,n+.18)*smoothstep(.005,.11,d.y);
}`;

const compositeShader = `
varying vec2 st;
uniform sampler2D imageMap, depthMap, sunMap, moverMap;
uniform float moverTexel, moverBias;
uniform mat4 toWorld, toSun;
uniform vec3 eye, sunDir, moonDir, zenith, horizon, glow, cloudLit, cloudShade, grade, discColor, galaxy;
uniform vec2 pixel;
uniform vec3 fires[6];
uniform float texel, bias, sunlight, night, warmth, haze, low, moonGlow, shadowReach, groundClouds, nightGround;
${cloudGLSL}
float cloudShadow(vec3 p){
 vec2 q=p.xz*.043+vec2(time*.021,time*.008);
 float n=valueNoise(q)*.56+valueNoise(q*2.13+7.3)*.29+valueNoise(q*4.7+2.1)*.15;
 return smoothstep(.55,.74,n);
}
uniform float ground, blocks, forged;
// The nearest and next nearest of scattered points: pebbles, or the joints of polygonal paving.
vec3 cells(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),o=vec2(hash2(i+g),hash2(i+g+19.7))*.8+.1;float d=length(g+o-f);if(d<a){b=a;a=d;id=hash2(i+g+5.3);}else if(d<b)b=d;}
 return vec3(a,b,id);}
float footingHeight(vec2 q,float green,float stony){
 float blades=valueNoise(q*vec2(210.,95.)+valueNoise(q*18.)*6.)*.6+valueNoise(q*vec2(120.,260.))*.4;
 vec3 k=cells(q*(blocks>.5?13.:46.));
 float stones=blocks>.5?smoothstep(.02,.16,k.y-k.x)*.85+.15*valueNoise(q*90.):smoothstep(.62,.12,k.x)*.8+.2*valueNoise(q*120.);
 float earth=valueNoise(q*31.)*.45+valueNoise(q*88.)*.35+smoothstep(.34,.1,cells(q*38.).x)*.3;
 return mix(mix(earth,stones,stony),blades,green);
}
float stoneTone(vec2 q){return cells(q*(blocks>.5?13.:46.)).z;}
vec3 worldAt(vec2 uv,float d){vec4 w=toWorld*vec4(uv*2.-1.,d*2.-1.,1.);return w.xyz/w.w;}
float shadow(vec3 p){
 vec3 q=(toSun*vec4(p,1.)).xyz*.5+.5;
 vec2 edge=min(q.xy,1.-q.xy);
 float inside=smoothstep(0.,.06,min(edge.x,edge.y));
 if(inside<=0.||q.z<0.||q.z>1.)return 0.;
 float s=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  float d=texture2D(sunMap,q.xy+vec2(float(i),float(j))*texel*1.4).r;
  s+=smoothstep(bias,bias*2.2,q.z-d);
 }
 s/=9.;
 // Where the town's shadows are kept, those of people and carts come from a map of their own.
 if(moverBias>0.){
  float m=0.;
  for(int i=0;i<2;i++)for(int j=0;j<2;j++)m+=smoothstep(moverBias,moverBias*2.2,q.z-texture2D(moverMap,q.xy+(vec2(float(i),float(j))-.5)*moverTexel).r);
  s=max(s,m*.25);
 }
 return s*inside;
}
// The sky in a direction: a wash from horizon to zenith, the glow round the sun and the moon, the sun's disc, cloud.
vec3 sky(vec3 d){
 float h=max(d.y,0.);
 vec3 c=mix(horizon,zenith,pow(h,.42));
 float toward=max(dot(normalize(vec3(d.x,0.,d.z)+1e-5),normalize(vec3(sunDir.x,0.,sunDir.z)+1e-5)),0.);
 // A low sun fires the horizon on its own side.
 c=mix(c,glow,low*pow(toward,3.)*pow(1.-h,5.)*.85);
 float s=max(dot(d,sunDir),0.);
 c+=glow*(pow(s,48.)*.35+pow(s,900.)*1.4)*(1.-night)*sunlight;
 c+=discColor*smoothstep(.99990,.99996,s)*(1.-night)*step(-.02,sunDir.y)*(.25+.75*sunlight);
 float m=max(dot(d,moonDir),0.);
 c+=vec3(.5,.6,.85)*(pow(m,900.)*.16+pow(m,120.)*.05)*moonGlow;
 // The Milky Way: a pale, broken band along the galactic equator, seen only in full dark.
 if(night>.6){float b=dot(d,galaxy);c+=vec3(.55,.62,.8)*exp(-b*b*26.)*(.35+.65*valueNoise(d.xz*7.+d.y*5.))*.03*(night-.6)*2.5*smoothstep(0.,.25,d.y)*(1.-moonGlow*.7);}
 float k=cloudAt(d);
 if(k>0.){
  float lit=.5+.5*pow(s,6.);
  vec3 cloud=mix(cloudShade,cloudLit,clamp(lit*(1.-k*.55)+valueNoise(d.xz/(d.y+.12)*3.+4.)*.25,0.,1.));
  // Sunlit fringes and blue-grey bellies, subdued under a full overcast.
  float rim=k*(1.-k)*4.*pow(s,8.)*sunlight*(1.-night);
  cloud+=glow*rim*.68;
  cloud=mix(cloud,glow,low*pow(toward,2.)*.5);
  c=mix(c,cloud,k*.94);
 }
 // Smoke over burning country: columns that lean with the wind and spread as they climb, red at the foot by night.
 for(int i=0;i<6;i++){
  vec3 f=fires[i];if(f.z<=0.)break;
  float ahead=dot(d.xz,f.xy);if(ahead<=.1)continue;
  float up=d.y/ahead,side=(d.x*f.y-d.z*f.x)/ahead;if(up<-.01||up>.42)continue;
  float wide=(.017+.26*up)*f.z,curl=valueNoise(vec2(side*46.,up*30.-time*.12)+f.xy*40.)*.6+valueNoise(vec2(side*120.,up*84.-time*.2)+f.xy*90.)*.4,off=(side-.55*up*(.6+up)+(curl-.5)*.09*up)/wide;
  float thick=exp(-off*off*1.6)*(.6+.9*curl)*(1.-smoothstep(.2,.42,up))*f.z;
  vec3 smoke=mix(mix(vec3(.17,.16,.155),horizon*.62,smoothstep(.02,.42,up)),vec3(.5,.13,.03),night*exp(-up*26.));
  c=mix(c,smoke,clamp(thick,0.,.9));
 }
 return c;
}
void main(){
 float d=texture2D(depthMap,st).r;
 vec3 p=worldAt(st,d),ray=normalize(p-eye);
 vec3 c;
 if(d>=.999995){
  c=sky(ray);
  if(ray.y<0.)c=mix(horizon,horizon*.82,smoothstep(0.,.25,-ray.y));
 }else{
  c=texture2D(imageMap,st).rgb;
  float distance=length(p-eye);
  // Contact shade from the depth of the neighbourhood, measured in parcels so it holds at any distance.
  vec3 n=normalize(cross(dFdx(p),dFdy(p)));
  if(dot(n,ray)>0.)n=-n;
  float occlusion=0.,turn=hash2(gl_FragCoord.xy)*6.2832;
  for(int i=0;i<6;i++){
   float a=float(i)*2.4+turn,r=(.05+.05*float(i))/max(distance,.3)*.9;
   vec2 uv=st+vec2(cos(a),sin(a)*pixel.y/pixel.x)*r*.55;
   vec3 v=worldAt(uv,texture2D(depthMap,uv).r)-p;
   float l=length(v);
   occlusion+=max(0.,dot(n,v)/(l+1e-4)-.12)*(1.-smoothstep(.2,.6,l));
  }
  // The ground textures are made to be seen from a rooftop. Near the walker the ground is given what a foot would find there:
  // grass in tufts, gravel or fitted blocks on the streets, grit and clods on bare earth, a grain on plaster and stone.
  float near=(1.-smoothstep(1.2,5.5,distance))*(1.-forged);
  if(near>0.){
   float footing=smoothstep(.9,.985,n.y)*(1.-smoothstep(.02,.05,p.y-ground));
   float green=smoothstep(1.02,1.16,c.g/max(c.r,.001)),stony=smoothstep(.62,.8,c.b/max(c.r,.001))*(1.-green);
   vec2 q=p.xz;
   if(footing>0.){
    vec2 sunward=normalize(sunDir.xz+1e-4)*.0022;
    float here=footingHeight(q,green,stony),lee=footingHeight(q+sunward,green,stony);
    float relief=clamp((here-lee)*mix(5.5,3.2,green),-.55,.6),fine=1.-smoothstep(.5,2.6,distance);
    c*=1.+(relief*mix(.4,.85,fine)+(here-.5)*mix(.42,.26,green))*footing*near;
    // Tufts go from straw to deep green; stones differ from one another.
    c=mix(c,c*mix(vec3(1.24,1.06,.62),vec3(.72,1.02,.66),valueNoise(q*7.)),green*footing*near*.7);
    c=mix(c,c*(.8+.42*stoneTone(q)),stony*footing*near);
   }else{
    vec2 w=abs(n.y)>.6?q:vec2(abs(n.x)>abs(n.z)?p.z:p.x,p.y);
    float grain=valueNoise(w*62.)*.5+valueNoise(w*vec2(150.,190.))*.32+valueNoise(w*21.)*.35-.58;
    c*=1.+grain*.24*near;
   }
  }
  float shade=shadow(p+n*.012)*sunlight;
  shade*=1.-smoothstep(shadowReach*.7,shadowReach,distance);
  if(groundClouds>0.)shade=1.-(1.-shade)*(1.-cloudShadow(p)*groundClouds);
  float amber=low*sunlight*warmth;
  c*=mix(vec3(1.12,1.046,.935)+amber*vec3(.2,.01,-.16),vec3(.325,.424,.575),shade);
  c*=exp(-.2*occlusion);
  c+=vec3(.006,.009,.015)*(1.+shade);
  if(night>0.)c=mix(c,vec3(dot(c,vec3(.3,.59,.11))),night*.32);
  // From above, the night is kept light enough to read the town; from the street it may be as dark as the moon leaves it.
  c*=grade*mix(1.,nightGround,night);
  // The air between: distance pales towards the colour of the horizon.
  float air=1.-exp(-distance*haze);
  // Far ground and far hills take the blue of the air, a little deeper than the bright rim of the sky behind them.
  vec3 far=mix(mix(horizon,zenith,.3)*.92,sky(normalize(vec3(ray.x,.03,ray.z))),.3*low);
  c=mix(c,far,air);
  // Dust catches raking sun only along the illuminated sections of the view ray.
  // Jitter a short march through the existing light-space depth map.
  float scatter=low*sunlight*(1.-night)*smoothstep(.15,.98,dot(ray,sunDir));
  if(scatter>.01){
   float reach=min(distance,min(7.,shadowReach*.7));
   float exposed=0.;
   for(int i=0;i<8;i++){
    vec3 at=eye+ray*reach*(float(i)+turn/6.2832)/8.;
    vec3 uvz=(toSun*vec4(at,1.)).xyz*.5+.5;
    exposed+=step(uvz.z,texture2D(sunMap,uvz.xy).r);
   }
   c+=glow*scatter*reach*exposed*.0028;
  }
 }
 c*=1.-.3*dot(st-.5,st-.5);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

const starVertex = `
attribute vec3 tone;
attribute float spark;
uniform mat3 toSky;
uniform vec3 eye;
uniform float size, strength, time;
varying vec3 colour;
varying vec3 direction;
void main(){
 vec3 d=toSky*position;direction=d;
 // The brightest stars come out first at dusk; the faint ones wait for full dark. Near the horizon the air dims them.
 float bright=max(tone.r,max(tone.g,tone.b));
 float seen=clamp((strength-(.82-bright*1.6))*3.,0.,1.)*smoothstep(-.01,.16,d.y);
 float twinkle=.86+.14*sin(time*(2.+spark*5.)+spark*90.)*(1.-.6*smoothstep(.2,.7,d.y));
 colour=tone*seen*twinkle*3.6;
 vec4 at=projectionMatrix*viewMatrix*vec4(eye+d*600.,1.);
 gl_Position=seen>0.?vec4(at.xy,at.w*.99999,at.w):vec4(2.,2.,2.,1.);
 gl_PointSize=size*(1.3+3.*sqrt(bright));
}`;
const starFragment = `
uniform sampler2D depthMap;uniform vec2 pixel;
varying vec3 colour;varying vec3 direction;
${cloudGLSL}
void main(){
 if(texture2D(depthMap,gl_FragCoord.xy*pixel).r<.999995)discard;
 float r=length(gl_PointCoord-.5)*2.;if(r>=1.)discard;
 float a=(1.-r);a*=a;
 gl_FragColor=vec4(colour*a*(1.-cloudAt(normalize(direction))),1.);
}`;
// The moon as a lit ball: the sun's direction decides which limb is bright, so the horns always point away from the sun.
// It is drawn about four times its true size, as painters have always drawn it, so that its phase can be read.
const moonVertex = `
uniform vec3 eye, moonDir;uniform float radius;
varying vec2 at;
void main(){
 at=position.xy;
 vec3 right=normalize(cross(vec3(0.,1.,0.),moonDir)),up=cross(moonDir,right);
 vec4 p=projectionMatrix*viewMatrix*vec4(eye+(moonDir+(right*position.x+up*position.y)*radius)*600.,1.);
 gl_Position=vec4(p.xy,p.w*.99998,p.w);
}`;
const moonFragment = `
uniform sampler2D depthMap;uniform vec2 pixel;
uniform vec3 moonDir, sunDir;uniform float strength;
varying vec2 at;
${cloudGLSL}
void main(){
 if(texture2D(depthMap,gl_FragCoord.xy*pixel).r<.999995)discard;
 float r=length(at);if(r>=1.)discard;
 vec3 right=normalize(cross(vec3(0.,1.,0.),moonDir)),up=cross(moonDir,right);
 vec3 n=normalize(right*at.x+up*at.y-moonDir*sqrt(max(0.,1.-r*r)));
 float lit=smoothstep(-.04,.1,dot(n,sunDir));
 float seas=valueNoise(at*2.6+11.)*.6+valueNoise(at*6.+3.)*.4;
 vec3 face=vec3(1.,.97,.88)*(.7+.3*smoothstep(.3,.72,seas))*(.8+.2*sqrt(max(0.,1.-r*r)));
 vec3 c=face*(lit+.035*(1.-lit))*strength*smoothstep(1.,.92,r);
 gl_FragColor=vec4(c*(1.-cloudAt(normalize(moonDir))*.9),1.);
}`;

const mix = (a, b, t) => a + (b - a) * t, mix3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** What the weather makes of the sky: cloud cover, how grey it turns the blue, the thickness of the air. */
const WEATHER = { fair: { cover: .46, grey: 0, haze: .0042, sun: 1 }, dry: { cover: .2, grey: 0, haze: .0056, sun: 1 }, rain: { cover: 1.05, grey: .85, haze: .016, sun: .25 }, storm: { cover: 1.25, grey: 1, haze: .024, sun: .12 } };
/** The colours of the sky for an hour (roman-day.js skyAt) and a weather: linear light, before the tone curve. */
export function skyColours(hour, weather = 'fair') {
  const w = WEATHER[weather] ?? WEATHER.fair, night = hour.night, low = hour.low, moonlight = hour.moonlight ?? 1;
  let zenith = mix3([.13, .3, .72], [.1, .17, .42], low), horizon = mix3([.56, .7, .9], [.72, .6, .5], low);
  const grey = [.5, .54, .58];
  zenith = mix3(zenith, grey.map(v => v * .82), w.grey); horizon = mix3(horizon, grey.map(v => v * 1.12), w.grey);
  const dark = mix(.55, 1, moonlight);
  zenith = mix3(zenith, [.011 * dark, .018 * dark, .046 * dark], night); horizon = mix3(horizon, [.03 * dark, .044 * dark, .085 * dark], night);
  const glow = hour.dawn ? [1.25, .62, .5] : [1.35, .6, .22];
  const cloudLit = mix3(mix3([1.02, 1, .97], hour.dawn ? [1.1, .78, .7] : [1.15, .74, .5], low), [.05, .065, .1].map(v => v * dark), night).map(v => v * mix(1, .62, w.grey));
  const cloudShade = mix3(mix3([.62, .67, .74], [.4, .36, .42], low), [.014, .02, .034].map(v => v * dark), night).map(v => v * mix(1, .7, w.grey));
  return { zenith, horizon, glow, cloudLit, cloudShade, cover: w.cover * (w.grey ? 1 : mix(1, .62, night)), haze: w.haze * mix(1, 1.5, night), sunlight: w.sun, discColor: mix3([7, 6.6, 5.6], [5, 2.6, 1], low) };
}

/** Eight winds for a heading: 0 looks south (+Z), as the scene has north at -Z. */
export function facing(heading) {
  const names = ['south', 'south-east', 'east', 'north-east', 'north', 'north-west', 'west', 'south-west'];
  return names[((Math.round(heading / (Math.PI / 4)) % 8) + 8) % 8];
}

/**
 * The street view of a town renderer (scene-renderer.js). `host` lends its scene, lights, lamps and shadow
 * map; everything made here is released by `dispose`.
 */
export function createWalk(host) {
  const webgl = host.webgl, lighting = host.lighting;
  const camera = new THREE.PerspectiveCamera(64, 1, .02, FAR); camera.rotation.order = 'YXZ'; camera.layers.enable(STILL);
  // Looking straight down on the walker: decides which figures are alive (scene-activity.js culls by an orthographic view).
  const survey = new THREE.OrthographicCamera(-44, 44, 44, -44, .1, 400); survey.rotation.set(-Math.PI / 2, 0, 0);
  const uniforms = {
    imageMap: { value: lighting.frame.texture }, depthMap: { value: lighting.frame.depthTexture }, sunMap: { value: lighting.sunMap }, moverMap: { value: lighting.moverMap }, moverTexel: { value: 0 }, moverBias: { value: 0 },
    toWorld: { value: new THREE.Matrix4() }, toSun: { value: new THREE.Matrix4() }, eye: { value: new THREE.Vector3() }, pixel: { value: new THREE.Vector2() },
    sunDir: { value: new THREE.Vector3(0, 1, 0) }, moonDir: { value: new THREE.Vector3(0, -1, 0) }, zenith: { value: new THREE.Vector3() }, horizon: { value: new THREE.Vector3() }, glow: { value: new THREE.Vector3() },
    cloudLit: { value: new THREE.Vector3() }, cloudShade: { value: new THREE.Vector3() }, grade: { value: new THREE.Vector3(1, 1, 1) }, discColor: { value: new THREE.Vector3() }, galaxy: { value: new THREE.Vector3(0, 1, 0) },
    texel: { value: 0 }, bias: { value: 0 }, sunlight: { value: 1 }, night: { value: 0 }, warmth: { value: 1 }, haze: { value: .004 }, fires: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) }, low: { value: 0 }, moonGlow: { value: 0 }, shadowReach: { value: REACH }, groundClouds: { value: 0 }, nightGround: { value: .5 },
    cloudCover: { value: .4 }, time: { value: 0 }, ground: { value: 0 }, forged: { value: 0 }, blocks: { value: 0 }
  };
  const material = new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: compositeShader });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material); quad.frustumCulled = false;

  // Stars and moon are drawn over the finished picture, wherever the scene left the sky open.
  const heavens = new THREE.Scene(), shared = { depthMap: uniforms.depthMap, pixel: uniforms.pixel, eye: uniforms.eye, cloudCover: uniforms.cloudCover, time: uniforms.time };
  const starUniforms = { ...shared, toSky: { value: new THREE.Matrix3() }, size: { value: 2 }, strength: { value: 0 } };
  const starMaterial = new THREE.ShaderMaterial({ uniforms: starUniforms, vertexShader: starVertex, fragmentShader: starFragment, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, toneMapped: false });
  let stars = null, starYear = null;
  const moonUniforms = { ...shared, moonDir: uniforms.moonDir, sunDir: uniforms.sunDir, radius: { value: .02 }, strength: { value: 1 } };
  const moonMaterial = new THREE.ShaderMaterial({ uniforms: moonUniforms, vertexShader: moonVertex, fragmentShader: moonFragment, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, toneMapped: false });
  const moon = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), moonMaterial); moon.frustumCulled = false; heavens.add(moon);
  function setStars(year) {
    if (starYear === year) return; starYear = year;
    if (stars) { heavens.remove(stars); stars.geometry.dispose(); }
    const field = starField(year, host.budget === 'economy' ? 700 : 1500), position = new Float32Array(field.length * 3), tone = new Float32Array(field.length * 3), spark = new Float32Array(field.length);
    field.forEach((s, i) => { position.set(s.direction, i * 3); tone.set(s.tint.map(c => c * Math.pow(s.brightness, .72)), i * 3); spark[i] = (i * .6180339887) % 1; });
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.BufferAttribute(position, 3)); geometry.setAttribute('tone', new THREE.BufferAttribute(tone, 3)); geometry.setAttribute('spark', new THREE.BufferAttribute(spark, 1));
    stars = new THREE.Points(geometry, starMaterial); stars.frustumCulled = false; heavens.add(stars);
  }

  // The country beyond the edge of the map: the map view lets it dissolve into haze from above; on foot it must
  // run on to the horizon, as land or as open sea, and the air does the rest.
  let outland = null;
  function buildOutland() {
    disposeOutland(); const map = host.world?.map; if (!map) return;
    const { width: w, height: h } = map, sea = host.horizon?.sea ?? {}, R = 700, positions = [], colors = [];
    const tint = host.materials.grass?.uniforms?.tint?.value ?? new THREE.Color('#d0d5a1'), water = host.art?.materials.sea?.uniforms?.tint?.value ?? host.materials.sea?.uniforms?.tint?.value ?? host.materials.sea?.color ?? new THREE.Color('#2f6f86');
    const land = [tint.r * .3, tint.g * .34, tint.b * .2], deep = [water.r * .16, water.g * .3, water.b * .38];
    const sides = { n: [[0, 0], [w, 0], [w + R, -R], [-R, -R]], e: [[w, 0], [w, h], [w + R, h + R], [w + R, -R]], s: [[w, h], [0, h], [-R, h + R], [w + R, h + R]], w: [[0, h], [0, 0], [-R, -R], [-R, h + R]] };
    for (const [side, q] of Object.entries(sides)) { const c = sea[side] ? deep : land, y = sea[side] ? -.05 : -.02; for (const i of [0, 3, 1, 1, 3, 2]) { positions.push(q[i][0], y, q[i][1]); colors.push(...c); } }
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); geometry.computeVertexNormals();
    outland = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })); outland.name = 'country beyond the map'; outland.frustumCulled = false; host.scene.add(outland);
  }
  function disposeOutland() { if (!outland) return; host.scene.remove(outland); outland.geometry.dispose(); outland.material.dispose(); outland = null; }

  const state = { x: 0, z: 0, heading: 0, pitch: 0, height: EYE, stride: 0, path: null, moving: false, film: null };
  const keys = new Set(); let ground = null, groundKey = null, fog = null, hidden = [], active = false;
  const dimensions = new THREE.Vector2(), focus = new THREE.Vector3(), forward = new THREE.Vector3(), raycaster = new THREE.Raycaster();
  // The terrain is on the static render layer, just as it is for the map picker.
  raycaster.layers.enable(STILL);
  function footing() {
    const key = host.signature + '/' + (host.world?.map.tiles.length ?? 0) + '/' + host.rebuilds;
    if (key !== groundKey || !ground) { groundKey = key; const w = host.world, castrum = w.geography?.placeId === 'ostia' && (w.startYearBCE ?? 240) - Math.floor((w.day ?? 0) / 360) > 63; ground = walkGround(w.map, host.definitions, { towers: !castrum,place:w.geography?.placeId,fences:fencesOf(host.landscape?.lots??[]) }); buildOutland(); }
    return ground;
  }
  function place() {
    const y = host.ground(state.x, state.z) + state.height + (state.height < EYE * 1.5 ? Math.sin(state.stride * 2) * .0035 : 0);
    camera.position.set(state.x, y, state.z); camera.rotation.set(state.pitch, state.heading + Math.PI, 0); camera.updateMatrixWorld();
    survey.position.set(state.x, 120, state.z); survey.updateMatrixWorld();
    host.dirty = true;
  }
  function resize() {
    const film = state.film; camera.aspect = host.width / host.height; camera.fov = film ? camera.aspect > 1 ? 50 : 74 : camera.aspect < 1 ? 78 : 64;
    if (film?.shift) camera.setViewOffset(host.width, host.height, 0, host.height * film.shift, host.width, host.height); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }

  // Street sky, moon and stars are a separate display pass. Issue the
  // links at street entry so keys and route following need not wait for
  // the first frame to compile the entire sky synchronously.
  let preparing, started = false;
  function prepareStreet() {
    if (started) return;
    started = true;
    setStars(campaignYear(host.world));
    const previous = webgl.getRenderTarget();
    try {
      webgl.setRenderTarget(null);
      const ready = preparing = Promise.all([webgl.compileAsync(quad, camera),
        webgl.compileAsync(heavens, camera), host.linked()]);
      const done = () => {
        if (preparing === ready) preparing = null;
        if (active && !host.destroyed) host.dirty = true;
      };
      ready.then(done, done);
    } finally { webgl.setRenderTarget(previous); }
  }
  const api = {
    camera, survey,
    get preparing() { return !!preparing; },
    get active() { return active; },
    /** Sets the walker down: at a point of the map if one is given and can be stood on, else in the street by the forum. */
    enter(at = null) {
      if (!host.world?.map) return false;
      const g = footing(); let spot = at && Number.isFinite(at.x) ? g.nearest(at.x, at.z) : null, heading = at?.heading;
      if (!spot) { const a = arrival(host.world.map, host.definitions, g); if (!a) { disposeOutland(); return false; } spot = [a.x, a.z]; heading ??= a.heading; }
      // Set down beside a parcel, the walker faces it.
      else if (heading === undefined && Math.hypot(at.x - spot[0], at.z - spot[1]) > .05) heading = Math.atan2(at.x - spot[0], at.z - spot[1]);
      Object.assign(state, { x: spot[0], z: spot[1], heading: heading ?? 0, pitch: at?.pitch ?? 0, height: at?.height ?? EYE, path: null, stride: 0, clock: undefined }); keys.clear();
      active = true; fog = { near: host.scene.fog.near, far: host.scene.fog.far }; host.scene.fog.near = 1e5; host.scene.fog.far = 2e5;
      hidden = (host.horizon?.group.children ?? []).filter(c => c.name === 'mist'); for (const c of hidden) c.visible = false;
      buildOutland(); resize(); place(); prepareStreet(); return true;
    },
    leave() {
      if (!active) return; active = false; keys.clear(); state.path = null;
      if (fog) { host.scene.fog.near = fog.near; host.scene.fog.far = fog.far; fog = null; }
      for (const c of hidden) c.visible = true; hidden = []; disposeOutland(); host.dirty = true;
    },
    resize,
    /** Lends the walker's eyes to a scene played in the town: `eye` and `aim` in parcels, `shift` the share of the picture left to a panel. Null gives them back. */
    film(to) {
      if (!to) { state.film = null; resize(); place(); return; }
      const film = state.film ??= { shift: 0 }; if (to.shift !== undefined || !film.eye) { film.shift = to.shift ?? film.shift; resize(); }
      if (to.eye) { film.eye = true; camera.position.copy(to.eye); camera.up.set(0, 1, 0); camera.lookAt(to.aim); camera.updateMatrixWorld(); state.x = to.eye.x; state.z = to.eye.z; survey.position.set(state.x, 120, state.z); survey.updateMatrixWorld(); host.dirty = true; }
    },
    /** A drag turns the head. */
    look(dx, dy) { if (state.film) return; state.heading += dx * .0042; state.pitch = clamp(state.pitch + dy * .0034, -.75, 1.25); place(); },
    /** The wheel raises the viewpoint from the street to a tower's height and back. */
    raise(factor) { state.height = clamp(state.height * factor, EYE, VANTAGE); if (state.height < EYE * 1.06) state.height = EYE; place(); },
    key(name, down) { if (down) { keys.add(name); if (/^(forward|back|left|right)$/.test(name)) { state.path = null; if (host.unit) host.selectUnit(null); } } else keys.delete(name); host.dirty = true; },
    /** Walks to the place under a point of the canvas, round whatever stands in the way. */
    walkTo(p) {
      raycaster.setFromCamera(new THREE.Vector2(p.x / host.width * 2 - 1, 1 - p.y / host.height * 2), camera);
      const hit = raycaster.intersectObjects(host.terrainMeshes ?? [], false)[0]; if (!hit) return false;
      return api.routeTo(hit.point.x, hit.point.z);
    },
    /** A local guide uses the same ground as a click. A movement key or a fresh click takes over. */
    routeTo(x, z, guided = false) {
      const path = footing().route([state.x, state.z], [x, z]); if (!path || path.length < 2) return false;
      state.path = path.slice(1); state.guided = guided; state.hurry = false; state.clock = performance.now(); host.dirty = true; return true;
    },
    get guided() { return !!(state.path && state.guided); },
    get ground() { return footing(); },
    hurry(on) { state.hurry = on; },
    get remaining() {
      if (!state.path) return 0;
      let x = state.x, z = state.z, distance = 0;
      for (const [u, v] of state.path) { distance += Math.hypot(u - x, v - z); x = u; z = v; }
      return distance;
    },
    stopGuide() { if (state.guided) state.path = null; },
    /** Moves the walker for a frame of `dt` seconds; true while there is motion to draw. */
    update() {
      if (!active || !host.world?.map || state.film) return false;
      // The walker keeps to the wall clock: a slow frame must not slow the stride.
      const now = performance.now(), dt = Math.min(.25, Math.max(0, (now - (state.clock ?? now)) / 1000)); state.clock = now;
      const g = footing(), turn = (keys.has('turn-right') ? 1 : 0) - (keys.has('turn-left') ? 1 : 0);
      let moved = false;
      if (turn) { state.heading -= turn * TURN * dt; moved = true; }
      const ahead = (keys.has('forward') ? 1 : 0) - (keys.has('back') ? 1 : 0), aside = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0), pace = (keys.has('run') ? RUN : WALK) * (1 + (state.height - EYE) * 1.2);
      let dx = 0, dz = 0;
      if (ahead || aside) {
        const s = Math.sin(state.heading), c = Math.cos(state.heading), k = pace * dt / Math.hypot(ahead, aside);
        dx = (s * ahead - c * aside) * k; dz = (c * ahead + s * aside) * k;
      } else if (host.unit) {
        // Walking with someone: keep a few paces behind a cart, a herd or a building gang, and watch a boat from the bank.
        const quarry = host.unit, e = quarry.matrix?.elements;
        if (!e || quarry.visible === false) host.selectUnit(null);
        else {
          const tx = e[12], tz = e[14], d = Math.hypot(tx - state.x, tz - state.z), keep = quarry.kind === 'boat' ? 2.4 : .7;
          if (d > keep + .05) { const stride = Math.min(d - keep, RUN * 1.6 * dt); dx = (tx - state.x) / d * stride; dz = (tz - state.z) / d * stride; }
          const want = Math.atan2(tx - state.x, tz - state.z), delta = Math.atan2(Math.sin(want - state.heading), Math.cos(want - state.heading));
          if (Math.abs(delta) > .01) { state.heading += clamp(delta, -TURN * 1.6 * dt, TURN * 1.6 * dt); moved = true; }
          state.path = null;
        }
      } else if (state.path?.length) {
        if (state.guided && state.height > EYE) {
          state.height = Math.max(EYE, state.height - 3 * dt);
          moved = true;
        }
        // The faster view follows every bend, with the same collision checks.
        // A short cap keeps even a slow machine from skipping over a street.
        const [tx, tz] = state.path[0], d = Math.hypot(tx - state.x, tz - state.z);
        const stepLength = state.guided ? Math.min(.38, (state.hurry ? 3.8 : Math.max(.95, keys.has('run') ? RUN : 0)) * dt) : pace * dt;
        if (d <= stepLength) {
          dx = tx - state.x; dz = tz - state.z;
          if (!state.guided || state.path.length > 1 || state.height === EYE) state.path.shift();
          if (!state.path.length) state.path = null;
        }
        else { dx = (tx - state.x) / d * stepLength; dz = (tz - state.z) / d * stepLength; }
        // The head comes round to the way being walked.
        const want = Math.atan2(tx - state.x, tz - state.z), delta = Math.atan2(Math.sin(want - state.heading), Math.cos(want - state.heading));
        if (d > .2) state.heading += clamp(delta, -TURN * 1.3 * dt, TURN * 1.3 * dt);
      }
      if (dx || dz) {
        const [x, z] = g.step(state.x, state.z, dx, dz), gone = Math.hypot(x - state.x, z - state.z);
        if (gone < 1e-5 && state.path && dt > 0) state.path = null;
        state.x = x; state.z = z; state.stride += gone * 22; moved = true;
      }
      // If the town was rebuilt under the walker (a new house on the spot), step out of it.
      if (g.blocked(state.x, state.z, 0)) { const out = g.nearest(state.x, state.z); if (out) { state.x = out[0]; state.z = out[1]; moved = true; } }
      state.moving = moved; if (moved) place();
      return moved || !!state.path || !!host.unit;
    },
    /** Sets the walker's place and gaze directly (any of x, z, heading, pitch, height), for tours and tests. */
    pose(to = {}) {
      if (!active) return null; const g = footing();
      if (Number.isFinite(to.x) && Number.isFinite(to.z)) { const spot = g.nearest(to.x, to.z); if (spot) { state.x = spot[0]; state.z = spot[1]; state.path = null; } }
      if (Number.isFinite(to.heading)) state.heading = to.heading; if (Number.isFinite(to.pitch)) state.pitch = clamp(to.pitch, -.75, 1.25); if (Number.isFinite(to.height)) state.height = clamp(to.height, EYE, VANTAGE);
      place(); return api.info();
    },
    /** What of the town's people is in sight, out to `reach` parcels. */
    sight(reach) { return { x: state.x, z: state.z, dx: Math.sin(state.heading), dz: Math.cos(state.heading), reach }; },
    /** Where the walker stands, for the header, the sound and anything that wants to follow. */
    info() {
      return { x: state.x, z: state.z, heading: state.heading, pitch: state.pitch, height: state.height, raised: state.height > EYE * 1.5, facing: facing(state.heading), place: host.world ? standingAt(host.world, host.definitions, state.x, state.z) : '', walking: state.moving };
    },
    /** One frame: shadows, the scene through the walker's eyes, the lighting and sky, then stars, moon and lamps. */
    draw() {
      const world = host.world, light = host.sun; webgl.getDrawingBufferSize(dimensions); const { x: w, y: h } = dimensions;
      lighting.frame.setSize(w, h); uniforms.pixel.value.set(1 / w, 1 / h);
      // The hour: the turning day if it is on, else the fixed afternoon of the map view.
      const latitude = latitudeOf(world), phase = host.lightPhase() ?? phaseOfHourAngle(latitude, world.day, AFTERNOON), luna = moonOf(world), hour = skyAt(latitude, world.day, phase, luna), weather = skyOf(world), colours = skyColours(hour, weather);
      // Shadows are kept round the ground in front of the walker.
      camera.getWorldDirection(forward); forward.y = 0; forward.normalize();
      focus.set(state.x + forward.x * REACH * .45, host.ground(state.x, state.z), state.z + forward.z * REACH * .45);
      lighting.castShadows(host.scene, light, focus, REACH, host.pace.at.kept ? { lag: host.pace.lag, spare: 1.12, layer: STILL } : {});
      uniforms.moverBias.value = host.pace.at.kept ? lighting.castMovers(host.scene) : 0; uniforms.moverTexel.value = lighting.moverTexel;
      uniforms.texel.value = 1 / lighting.size; uniforms.bias.value = lighting.sunView.right * 3.2 / (lighting.size * lighting.sunView.far);
      uniforms.toSun.value.multiplyMatrices(lighting.sunView.projectionMatrix, lighting.sunView.matrixWorldInverse);
      uniforms.toWorld.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
      uniforms.eye.value.copy(camera.position); uniforms.ground.value = host.ground(state.x, state.z);
      // Livy 41.27: in 174 BCE the censors first had streets laid with fitted stone in the city, and with gravel outside it.
      uniforms.forged.value = host.materialSet.forge?.value ? 1 : 0; uniforms.blocks.value = campaignYear(world) >= -174 ? 1 : 0;
      uniforms.sunDir.value.set(...hour.sun).normalize(); uniforms.moonDir.value.set(...(hour.moon?.direction ?? [0, -1, 0])).normalize();
      for (const name of ['zenith', 'horizon', 'glow', 'cloudLit', 'cloudShade', 'discColor']) uniforms[name].value.set(...colours[name]);
      uniforms.discColor.value.multiplyScalar(colours.sunlight);
      uniforms.fires.value.forEach((f, i) => { const s = host.smokes?.[i]; f.set(...(s ?? [0, 0]), s ? 1 - .12 * i : 0); });
      const lit = host.hourLight;
      uniforms.grade.value.set(...(lit?.grade ?? [1, 1, 1])); uniforms.night.value = hour.night; uniforms.warmth.value = 1 - hour.night; uniforms.low.value = hour.low;
      uniforms.sunlight.value = Math.min(1, light.intensity / 3.2); uniforms.haze.value = colours.haze; uniforms.cloudCover.value = colours.cover; uniforms.time.value = host.animationTime;
      // The sky of the year, turned to the hour: the same rotation places the stars and the Milky Way.
      const toSky = skyMatrix(campaignYear(world), latitude, siderealTime(world.day, hour.hourAngle)), pole = galacticPole();
      uniforms.galaxy.value.set(toSky[0] * pole[0] + toSky[1] * pole[1] + toSky[2] * pole[2], toSky[3] * pole[0] + toSky[4] * pole[1] + toSky[5] * pole[2], toSky[6] * pole[0] + toSky[7] * pole[1] + toSky[8] * pole[2]);
      uniforms.groundClouds.value = lit?.cloudiness ?? 0; uniforms.nightGround.value = mix(.3, .58, hour.moonlight ?? 1);
      uniforms.moonGlow.value = hour.night * (hour.moon && hour.moon.elevation > -1 ? hour.moon.illumination : 0);
      // A rebuilt town brings a new haze skirt: keep it out of the walker's sight.
      for (const c of host.horizon?.group.children ?? []) if (c.name === 'mist' && c.visible) { c.visible = false; hidden.push(c); }
      host.landscape?.updateView?.(survey, { x: state.x, z: state.z, reach: FLORA }, host.pace.at); host.standGrass(state.x + forward.x * 1.1, state.z + forward.z * 1.1);
      // The hills beyond the map are painted already paled by distance for the view from above. On foot the air is
      // laid over them by the lighting pass, so they go into the picture in a deeper tone.
      const hills = host.horizon?.group.children.find(c => c.name === 'horizon'), paled = hills?.material.color.clone();
      hills?.material.color.multiply(HILLS);
      try { webgl.setRenderTarget(lighting.frame); webgl.render(host.scene, camera); } finally { if (hills) hills.material.color.copy(paled); }
      const stats = { ...webgl.info.render };
      webgl.setRenderTarget(null); webgl.render(quad, camera);
      const clear = webgl.autoClear; webgl.autoClear = false;
      try {
        setStars(campaignYear(world));
        starUniforms.toSky.value.fromArray(toSky).transpose();
        starUniforms.strength.value = hour.night * (1 - .2 * (hour.moon && hour.moon.elevation > 0 ? hour.moon.illumination : 0)); starUniforms.size.value = Math.max(1.8, h / 430);
        moon.visible = !!hour.moon && hour.moon.elevation > -1.5; moonUniforms.strength.value = mix(.4, .72, hour.night);
        if (starUniforms.strength.value > .02 || moon.visible) webgl.render(heavens, camera);
        const lamps = host.lamps;
        if (lamps && lit?.lamps > .01 && lamps.count) {
          lamps.uniforms.strength.value = lit.lamps * 1.25; lamps.uniforms.time.value = host.animationTime; lamps.uniforms.depthMap.value = lighting.frame.depthTexture; lamps.uniforms.pixel.value.set(1 / w, 1 / h); lamps.uniforms.bias.value = 2e-6;
          webgl.render(lamps.scene, camera);
        }
      } finally { webgl.autoClear = clear; }
      return stats;
    },
    dispose() { api.leave(); disposeOutland(); if (stars) stars.geometry.dispose(); starMaterial.dispose(); moonMaterial.dispose(); moon.geometry.dispose(); material.dispose(); quad.geometry.dispose(); }
  };
  return api;
}
