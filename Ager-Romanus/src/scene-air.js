// One picture of the world, from the horizon down to the doorstep: shadow, contact shade, air, sky, stars and lamps, for
// whatever camera looks at it. The map and the walk are the same place seen from two heights, so they share this.
//
// The town that stands still can be drawn once and kept (level.kept in pace.js); then only what moves is drawn into each
// picture, for as long as the camera rests. Never read or copy the canvas itself: Firefox stops the page until the chip is done.
import * as THREE from 'three';
import { latitudeOf } from './scene-scale.js';
import { skyAt, phaseOfHourAngle, AFTERNOON } from './roman-day.js';
import { moonOf } from './moon.js';
import { starField, skyMatrix, siderealTime, campaignYear, galacticPole } from './night-sky.js';
import { skyOf, clamp } from './scene-model.js';

/** Everything of the town that stands still is on this layer of the scene; what moves, water and marks are on the first. */
export const STILL = 1;
/** Milliseconds: how long the view must rest before the town is drawn finely again, and how long its shadow map may serve while it is moved. */
const SETTLE = 140, SERVES = 2500;
/** Side of the shadow map of what moves where a level has none for the map: on foot everybody casts a shadow. */
const MOVERS = 1024;
const SKY = .999995;

// Cloud is shared by the sky, the ground it shades and the stars it hides: a layer seen from below, thinning to the horizon.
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
uniform sampler2D imageMap, depthMap, sunMap, moverMap, litMap, stillDepth;
uniform float kept, moverTexel, moverBias, mirror;
uniform mat4 toWorld, toSun, toClip;
uniform vec3 eye, sunDir, moonDir, zenith, horizon, glow, cloudLit, cloudShade, grade, discColor, galaxy;
uniform vec2 pixel;
uniform vec3 fires[6], thin, mist;
uniform float stretched, texel, bias, sunlight, night, warmth, haze, low, moonGlow, shadowReach, groundClouds, nightGround, afoot, wide;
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
/** Where moving figures stand between a point and the sun: four looks into their own, coarser map. */
float moving(vec3 p){
 vec3 q=(toSun*vec4(p,1.)).xyz*.5+.5;
 if(any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(1.))))return 0.;
 float m=0.;
 for(int i=0;i<2;i++)for(int j=0;j<2;j++)m+=smoothstep(moverBias,moverBias*2.2,q.z-texture2D(moverMap,q.xy+(vec2(float(i),float(j))-.5)*moverTexel).r);
 return m*.25;
}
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
 return s/9.*inside;
}
/** The two dear measurements: how much is hidden from the sky by what stands round it, and from the sun. */
vec2 measure(vec3 p,vec3 n,float distance){
 float occlusion=0.,turn=hash2(gl_FragCoord.xy)*6.2832;
 for(int i=0;i<6;i++){
  float reach=max(.05+.05*float(i),distance*.0032*float(i+1)),a=float(i)*2.4+turn,r=reach/max(distance,.3)*.9*wide;
  vec2 uv=st+vec2(cos(a),sin(a)*pixel.y/pixel.x)*r*.55;
  vec3 v=worldAt(uv,texture2D(depthMap,uv).r)-p;
  float l=length(v);
  occlusion+=max(0.,dot(n,v)/(l+1e-4)-.12)*(1.-smoothstep(max(.2,reach),max(.6,reach*2.6),l));
 }
 return vec2(exp(-.2*occlusion),shadow(p+n*max(.012,distance*.0007)));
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
  float broad=(.017+.26*up)*f.z,curl=valueNoise(vec2(side*46.,up*30.-time*.12)+f.xy*40.)*.6+valueNoise(vec2(side*120.,up*84.-time*.2)+f.xy*90.)*.4,off=(side-.55*up*(.6+up)+(curl-.5)*.09*up)/broad;
  float thick=exp(-off*off*1.6)*(.6+.9*curl)*(1.-smoothstep(.2,.42,up))*f.z;
  vec3 smoke=mix(mix(vec3(.17,.16,.155),horizon*.62,smoothstep(.02,.42,up)),vec3(.5,.13,.03),night*exp(-up*26.));
  c=mix(c,smoke,clamp(thick,0.,.9));
 }
 return c;
}
/** What stands mirrored in water: the reflected ray is followed through the picture itself. */
vec3 reflection(vec3 water,vec3 p,vec3 ray,float distance,float wave){
 vec3 r=normalize(vec3(ray.x+wave*.5,max(.02,-ray.y),ray.z+wave*.3));float along=.03+distance*.002;
 for(int i=0;i<12;i++){
  vec3 at=p+r*along;vec4 clip=toClip*vec4(at,1.);vec3 q=clip.xyz/clip.w*.5+.5;
  if(q.x<0.||q.x>1.||q.y>1.||q.y<0.)break;
  float d=texture2D(depthMap,q.xy).r;
  if(d<q.z&&d<${SKY}){vec3 hit=worldAt(q.xy,d);if(length(hit-at)<along*.7+.12){vec4 c=texture2D(imageMap,q.xy);if(c.a>.95){float fade=smoothstep(1.,.9,q.y)*smoothstep(0.,.08,q.x)*smoothstep(1.,.92,q.x)*(1.-float(i)/14.);return mix(water,c.rgb*vec3(.62,.74,.8),fade*(.28+.5*pow(1.-r.y,3.)));}break;}}
  along*=1.55;
 }
 return water;
}
void main(){
 float d=texture2D(depthMap,st).r;
 vec3 p=worldAt(st,d),ray=normalize(p-eye);
#ifdef MEASURE
 if(d>=${SKY}){gl_FragColor=vec4(1.,0.,0.,1.);return;}
 vec3 n=normalize(cross(dFdx(p),dFdy(p)));if(dot(n,ray)>0.)n=-n;
 gl_FragColor=vec4(measure(p,n,length(p-eye)),0.,1.);
#else
 vec3 c;
 if(d>=${SKY}){
  c=sky(ray);
  if(ray.y<0.)c=mix(horizon,horizon*.82,smoothstep(0.,.25,-ray.y));
 }else{
  vec4 painted=texture2D(imageMap,st);c=painted.rgb;
  float distance=length(p-eye);bool water=painted.a>.15&&painted.a<.46;
  // Contact shade from the depth of the neighbourhood, measured in parcels so it holds at any distance.
  vec3 n=normalize(cross(dFdx(p),dFdy(p)));
  // A coarse picture drawn out over a finer one repeats its depths: the slope is then taken between its own dots.
  if(stretched>0.){vec2 o=(floor(st/pixel)+.5)*pixel,e=o+vec2(pixel.x,0.),u=o+vec2(0.,pixel.y);vec3 at=worldAt(o,d);n=normalize(cross(worldAt(e,texture2D(depthMap,e).r)-at,worldAt(u,texture2D(depthMap,u).r)-at));}
  if(dot(n,ray)>0.)n=-n;
  if(water&&distance<mirror)c=reflection(c,p,ray,distance,(painted.a-.3)*2.);
  // The ground textures are made to be seen from a rooftop. Near the walker the ground is given what a foot would find there:
  // grass in tufts, gravel or fitted blocks on the streets, grit and clods on bare earth, a grain on plaster and stone.
  float near=(1.-smoothstep(1.2,5.5,distance))*(1.-forged)*afoot;
  if(near>0.&&!water){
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
  // Where nothing has come in front of the kept town, its own measurements hold.
  vec2 lit=kept>0.&&texture2D(stillDepth,st).r==d?texture2D(litMap,st).rg:measure(p,n,distance);
  if(water)lit.x=1.;
  if(moverBias>0.)lit.y=max(lit.y,moving(p+n*.012));
  float shade=lit.y*sunlight;
  shade*=1.-smoothstep(shadowReach*.7,shadowReach,distance);
  if(groundClouds>0.)shade=1.-(1.-shade)*(1.-cloudShadow(p)*groundClouds);
  float amber=low*sunlight*warmth;
  c*=mix(vec3(1.12,1.046,.935)+amber*vec3(.2,.01,-.16),vec3(.325,.424,.575),shade);
  c*=lit.x;
  c+=vec3(.006,.009,.015)*(1.+shade);
  if(night>0.)c=mix(c,vec3(dot(c,vec3(.3,.59,.11))),night*.32);
  // From above, the night is kept light enough to read the town; from the street it may be as dark as the moon leaves it.
  c*=grade*mix(1.,nightGround,night);
  // The air between. It takes the red out of what is far and puts in the blue of the sky; mist lies in the low ground.
  // Looking down from a height the ray leaves the thick air near the ground at once.
 float air=distance*mix(1.,.3,smoothstep(8.,150.,eye.y)*smoothstep(.02,.45,-ray.y));
  vec3 through=exp(-air*(thin+haze));
  vec3 far=mix(mix(horizon,zenith,.3)*.92,sky(normalize(vec3(ray.x,.03,ray.z))),.3*low+.12);
  c=c*through+far*(1.-through);
  if(mist.x>0.){
   // The whole of the mist between the eye and the place, reckoned at once: it thins by half for every so much height.
   float here=exp(-max(0.,eye.y-mist.z)/mist.y),there=exp(-max(-.2,p.y-mist.z)/mist.y),run=abs(ray.y)<.004?distance*here:mist.y*(there-here)/-ray.y;
   float bank=mist.x*max(0.,run)*(.55+.9*valueNoise(p.xz*.05+time*.01));
   c=mix(c,mix(horizon*1.04,glow,low*.32),1.-exp(-min(bank,3.)));
  }
  // Dust catches raking sun only along the illuminated sections of the view ray.
  // Jitter a short march through the existing light-space depth map.
  float scatter=low*sunlight*(1.-night)*smoothstep(.15,.98,dot(ray,sunDir));
  if(scatter>.01){
   float reach=min(distance,min(mix(26.,7.,afoot),shadowReach*.7)),exposed=0.,turn=hash2(gl_FragCoord.xy);
   for(int i=0;i<8;i++){
    vec3 uvz=(toSun*vec4(eye+ray*(distance-reach*(1.-(float(i)+turn)/8.)),1.)).xyz*.5+.5;
    exposed+=step(uvz.z,texture2D(sunMap,uvz.xy).r);
   }
   c+=glow*scatter*reach*exposed*mix(.0009,.0028,afoot);
  }
 }
 // A clear southern light: a little more colour and a firmer shade than the plain sum of the paints.
 float body=dot(c,vec3(.27,.6,.13));c=max(vec3(0.),mix(vec3(body),c,1.13-.1*night));c*=mix(1.,.88+.24*smoothstep(.0,.42,body),1.-night);
 c*=1.-.3*dot(st-.5,st-.5);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
#endif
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
 colour=tone*seen*twinkle*5.2;
 vec4 at=projectionMatrix*viewMatrix*vec4(eye+d*600.,1.);
 gl_Position=seen>0.?vec4(at.xy,at.w*.99999,at.w):vec4(2.,2.,2.,1.);
 gl_PointSize=size*(1.3+3.*sqrt(bright));
}`;
const starFragment = `
uniform sampler2D depthMap;uniform vec2 pixel;
varying vec3 colour;varying vec3 direction;
${cloudGLSL}
void main(){
 if(texture2D(depthMap,gl_FragCoord.xy*pixel).r<${SKY})discard;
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
 if(texture2D(depthMap,gl_FragCoord.xy*pixel).r<${SKY})discard;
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
/** What the weather makes of the sky: cloud cover, how grey it turns the blue, how thick the air is, what is left of the sun, and the mist that stays all day. */
const CLEAR = .00022, WEATHER = { fair: { cover: .46, grey: 0, haze: CLEAR, sun: 1, mist: 0 }, dry: { cover: .2, grey: 0, haze: .0006, sun: 1, mist: 0 }, rain: { cover: 1.05, grey: .85, haze: .0075, sun: .25, mist: .012 }, storm: { cover: 1.25, grey: 1, haze: .013, sun: .12, mist: .016 } };
/** The colours of the sky for an hour (roman-day.js skyAt) and a weather: linear light, before the tone curve. */
export function skyColours(hour, weather = 'fair') {
  const w = WEATHER[weather] ?? WEATHER.fair, night = hour.night, low = hour.low, moonlight = hour.moonlight ?? 1;
  let zenith = mix3([.115, .27, .68], [.1, .17, .42], low), horizon = mix3([.56, .7, .9], [.72, .6, .5], low);
  const grey = [.5, .54, .58];
  zenith = mix3(zenith, grey.map(v => v * .82), w.grey); horizon = mix3(horizon, grey.map(v => v * 1.12), w.grey);
  const dark = mix(.55, 1, moonlight);
  zenith = mix3(zenith, [.011 * dark, .018 * dark, .046 * dark], night); horizon = mix3(horizon, [.03 * dark, .044 * dark, .085 * dark], night);
  const glow = hour.dawn ? [1.25, .62, .5] : [1.35, .6, .22];
  const cloudLit = mix3(mix3([1.02, 1, .97], hour.dawn ? [1.1, .78, .7] : [1.15, .74, .5], low), [.05, .065, .1].map(v => v * dark), night).map(v => v * mix(1, .62, w.grey));
  const cloudShade = mix3(mix3([.62, .67, .74], [.4, .36, .42], low), [.014, .02, .034].map(v => v * dark), night).map(v => v * mix(1, .7, w.grey));
  // Mist rises from water and low ground before sunrise and is gone by the third hour.
  const mist = w.mist + (hour.dawn ? .02 * hour.low * (1 - w.grey) : 0) + .006 * night;
  return { zenith, horizon, glow, cloudLit, cloudShade, cover: w.cover * (w.grey ? 1 : mix(1, .62, night)), haze: w.haze * mix(1, 1.5, night), sunlight: w.sun, mist, discColor: mix3([7, 6.6, 5.6], [5, 2.6, 1], low) };
}
/** What water, leaves and distant land need to know of the sky. One set of numbers, shared by every material that asks. */
export const airLight = { airSun: { value: new THREE.Vector3(0, 1, 0) }, airZenith: { value: new THREE.Vector3(.1, .3, .7) }, airHorizon: { value: new THREE.Vector3(.5, .7, .9) }, airBeam: { value: new THREE.Vector3(1, 1, 1) } };

const target = (size, options = {}) => new THREE.WebGLRenderTarget(size, size, { ...options, depthTexture: new THREE.DepthTexture(size, size, THREE.UnsignedIntType) });

export function createAir(renderer) {
  const sunView = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 400), type = renderer.extensions.has('EXT_color_buffer_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
  // `frame` holds the whole scene, or the still town alone; `live` that town again with everything that moves, and
  // `coarse` both while the view is on the move; `lit` are the measurements of the still town.
  const sun = target(1), movers = target(1), frame = target(1, { type }), live = target(1, { type }), coarse = target(1, { type }), lit = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  /**
   * Gives a target its size and its storage at once. A depth texture that a shader reads before its target exists gets storage
   * of its own, of the old size, and the target is then never complete: the town is missing from the picture.
   */
  const sized = (t, w, h) => { if (t.width !== w || t.height !== h) t.setSize(w, h); renderer.initRenderTarget(t); };
  for (const t of [frame, live, coarse, sun, movers]) sized(t, 1, 1);
  const depth = new THREE.MeshDepthMaterial({ colorWrite: false, side: THREE.DoubleSide });
  const vector = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) }), number = (value = 0) => ({ value }), matrix = () => ({ value: new THREE.Matrix4() });
  const uniforms = {
    imageMap: { value: frame.texture }, depthMap: { value: frame.depthTexture }, sunMap: { value: sun.depthTexture }, moverMap: { value: movers.depthTexture }, litMap: { value: lit.texture }, stillDepth: { value: frame.depthTexture },
    kept: number(), stretched: number(), moverTexel: number(), moverBias: number(), mirror: number(30), toWorld: matrix(), toSun: matrix(), toClip: matrix(), pixel: { value: new THREE.Vector2() },
    eye: vector(), sunDir: vector(0, 1, 0), moonDir: vector(0, -1, 0), zenith: vector(), horizon: vector(), glow: vector(), cloudLit: vector(), cloudShade: vector(), grade: vector(1, 1, 1), discColor: vector(), galaxy: vector(0, 1, 0), thin: vector(.0004, .00062, .00112), mist: vector(0, 1, 0),
    fires: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) }, texel: number(), bias: number(), sunlight: number(1), night: number(), warmth: number(1), haze: number(.0006), low: number(), moonGlow: number(), shadowReach: number(26), groundClouds: number(), nightGround: number(.5), afoot: number(), wide: number(1),
    cloudCover: number(.4), time: number(), ground: number(), forged: number(), blocks: number()
  };
  const pass = defines => new THREE.ShaderMaterial({ uniforms, defines, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: compositeShader });
  const material = pass({}), measuring = pass({ MEASURE: 1 }), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material); quad.frustumCulled = false;

  // Stars and moon are drawn over the finished picture, wherever the scene left the sky open.
  const heavens = new THREE.Scene(), shared = { depthMap: uniforms.depthMap, pixel: uniforms.pixel, eye: uniforms.eye, cloudCover: uniforms.cloudCover, time: uniforms.time };
  const starUniforms = { ...shared, toSky: { value: new THREE.Matrix3() }, size: number(2), strength: number() };
  const starMaterial = new THREE.ShaderMaterial({ uniforms: starUniforms, vertexShader: starVertex, fragmentShader: starFragment, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, toneMapped: false });
  const moonUniforms = { ...shared, moonDir: uniforms.moonDir, sunDir: uniforms.sunDir, radius: number(.02), strength: number(1) };
  const moonMaterial = new THREE.ShaderMaterial({ uniforms: moonUniforms, vertexShader: moonVertex, fragmentShader: moonFragment, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, toneMapped: false });
  const moon = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), moonMaterial); moon.frustumCulled = false; heavens.add(moon);
  let stars = null, starYear = null;
  function setStars(year, many) {
    if (starYear === year) return; starYear = year; if (stars) { heavens.remove(stars); stars.geometry.dispose(); }
    const field = starField(year, many ? 1500 : 700), position = new Float32Array(field.length * 3), tone = new Float32Array(field.length * 3), spark = new Float32Array(field.length);
    field.forEach((s, i) => { position.set(s.direction, i * 3); tone.set(s.tint.map(c => c * Math.pow(s.brightness, .72)), i * 3); spark[i] = (i * .6180339887) % 1; });
    const geometry = new THREE.BufferGeometry(); for (const [name, data, size] of [['position', position, 3], ['tone', tone, 3], ['spark', spark, 1]]) geometry.setAttribute(name, new THREE.BufferAttribute(data, size));
    stars = new THREE.Points(geometry, starMaterial); stars.frustumCulled = false; heavens.add(stars);
  }

  const dimensions = new THREE.Vector2(), direction = new THREE.Vector3(), look = new THREE.Vector3(), seen = new THREE.Matrix4(), view = new THREE.Matrix4();
  let level = null, movedAt = -Infinity, keptAt = 0, valid = false, drawn = false, towns = 0, stats = null, sky = null, skyKey = null;
  /** The shadow map as it is: how it was cast, and when. */
  const cast = { focus: new THREE.Vector3(), direction: new THREE.Vector3(), radius: 0, at: -Infinity };
  /** The depth of everything on `layer` that casts a shadow, as the light sees it, into `into`. */
  function shadows(scene, into, layer) {
    const hidden = [], background = scene.background;
    scene.traverseVisible(o => { if (o.material && (!o.castShadow || o.material.transparent)) { o.visible = false; hidden.push(o); } });
    if (layer === undefined) sunView.layers.enableAll(); else sunView.layers.set(layer);
    try { scene.background = null; scene.overrideMaterial = depth; renderer.setRenderTarget(into); renderer.render(scene, sunView); }
    finally { scene.overrideMaterial = null; scene.background = background; for (const o of hidden) o.visible = true; renderer.setRenderTarget(null); }
  }
  /**
   * Draws the shadow map over `radius` parcels round `focus`. One not older than `lag` ms is left as it is while it still
   * covers the place under the same sun; `spare` widens it, so that a view may be moved some way over it.
   */
  function castShadows(scene, light, focus, radius, { lag = 0, spare = 1, layer } = {}) {
    const now = performance.now(); direction.subVectors(light.position, light.target.position).normalize();
    if (now - cast.at < lag && cast.layer === layer && cast.radius >= radius + cast.focus.distanceTo(focus) && cast.radius < radius * spare * 1.8 && cast.direction.dot(direction) > .9995) return false;
    Object.assign(cast, { at: now, layer, radius: radius * spare }); cast.focus.copy(focus); cast.direction.copy(direction);
    sunView.position.copy(direction).setLength(180).add(focus); sunView.lookAt(focus); sunView.left = sunView.bottom = -cast.radius; sunView.right = sunView.top = cast.radius; sunView.updateProjectionMatrix(); sunView.updateMatrixWorld();
    shadows(scene, sun, layer); return true;
  }
  /** Draws one layer of the scene into `into`; the town, which comes first, clears it. */
  function layer({ scene, materialSet }, camera, into, which) {
    const mask = camera.layers.mask, clear = renderer.autoClear, time = materialSet.time.value; if (which === null) camera.layers.enableAll(); else camera.layers.set(which); renderer.autoClear = which !== 0;
    // The wind is still in a kept picture: leaves that jumped with each new one would show where it ends.
    if (which === STILL) materialSet.time.value = 0;
    try { renderer.setRenderTarget(into); renderer.render(scene, camera); } finally { camera.layers.mask = mask; renderer.autoClear = clear; materialSet.time.value = time; renderer.setRenderTarget(null); }
    return { ...renderer.info.render };
  }
  function fullScreen(shader, camera, into = null) { quad.material = shader; renderer.setRenderTarget(into); renderer.render(quad, camera); renderer.setRenderTarget(null); }
  const sum = (a, b) => Object.fromEntries(Object.keys(b).map(k => [k, (a?.[k] ?? 0) + b[k]]));
  /** The sky of the hour, the date and the weather, as numbers for every shader that asks. */
  function setSky(host) {
    const { world } = host, latitude = latitudeOf(world), phase = host.lightPhase() ?? phaseOfHourAngle(latitude, world.day, AFTERNOON), weather = skyOf(world), light = host.hourLight, key = `${latitude}/${world.day}/${Math.round(phase * 4800)}/${weather}/${host.sun.intensity.toFixed(2)}`;
    if (key !== skyKey) {
      skyKey = key; const hour = skyAt(latitude, world.day, phase, moonOf(world)), colours = skyColours(hour, weather); sky = { hour, colours };
      uniforms.sunDir.value.set(...hour.sun).normalize(); uniforms.moonDir.value.set(...(hour.moon?.direction ?? [0, -1, 0])).normalize();
      for (const name of ['zenith', 'horizon', 'glow', 'cloudLit', 'cloudShade', 'discColor']) uniforms[name].value.set(...colours[name]);
      uniforms.discColor.value.multiplyScalar(colours.sunlight); uniforms.grade.value.set(...(light?.grade ?? [1, 1, 1]));
      uniforms.night.value = hour.night; uniforms.warmth.value = 1 - hour.night; uniforms.low.value = hour.low; uniforms.sunlight.value = Math.min(1, host.sun.intensity / 3.2); uniforms.cloudCover.value = colours.cover;
      uniforms.groundClouds.value = light?.cloudiness ?? 0; uniforms.moonGlow.value = hour.night * (hour.moon && hour.moon.elevation > -1 ? hour.moon.illumination : 0);
      // The sky of the year, turned to the hour: the same rotation places the stars and the Milky Way.
      const toSky = skyMatrix(campaignYear(world), latitude, siderealTime(world.day, hour.hourAngle)), pole = galacticPole();
      uniforms.galaxy.value.set(toSky[0] * pole[0] + toSky[1] * pole[1] + toSky[2] * pole[2], toSky[3] * pole[0] + toSky[4] * pole[1] + toSky[5] * pole[2], toSky[6] * pole[0] + toSky[7] * pole[1] + toSky[8] * pole[2]);
      starUniforms.toSky.value.fromArray(toSky).transpose(); starUniforms.strength.value = hour.night * (1 - .2 * (hour.moon && hour.moon.elevation > 0 ? hour.moon.illumination : 0));
      moon.visible = !!hour.moon && hour.moon.elevation > -1.5; moonUniforms.strength.value = mix(.4, .72, hour.night);
    }
    const dim = mix(1, mix(.3, .58, sky.hour.moonlight ?? 1), sky.hour.night), afoot = !!host.walk;
    uniforms.nightGround.value = afoot ? mix(.3, .58, sky.hour.moonlight ?? 1) : 1.55;
    // Water is darkened with the rest of the ground when the picture is graded, so what it mirrors is given to it that much brighter.
    const undone = uniforms.grade.value.toArray().map(g => 1 / (g * (afoot ? dim : mix(1, 1.55, sky.hour.night))));
    for (const [to, from] of [[airLight.airZenith, 'zenith'], [airLight.airHorizon, 'horizon']]) to.value.copy(uniforms[from].value).multiply(look.fromArray(undone));
    airLight.airSun.value.copy(sky.hour.night > .5 ? uniforms.moonDir.value : uniforms.sunDir.value);
    airLight.airBeam.value.set(...(sky.hour.night > .5 ? [.5, .62, 1] : mix3([1.5, 1.42, 1.25], [2.3, 1.25, .55], sky.hour.low))).multiplyScalar((sky.hour.night > .5 ? .35 * uniforms.moonGlow.value : sky.colours.sunlight));
    return sky;
  }
  return {
    get size() { return sun.width; }, sunView, frame, uniforms, get sky() { return sky; },
    /** Whether the next picture will need the town drawn again for the view. */
    stale(camera) { return !valid || !view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).equals(seen); },
    /** How often the whole town has been drawn. */
    get towns() { return towns; },
    /** Sets the lighting to a level of pace.js; `smooth` is its number of samples for the view in hand. */
    tune(to, smooth) {
      if (frame.samples !== smooth) { frame.dispose(); frame.samples = smooth; renderer.initRenderTarget(frame); valid = false; }
      if (level === to) return; level = to; valid = false; cast.at = -Infinity;
      sized(sun, to.sun, to.sun); sized(movers, to.movers || MOVERS, to.movers || MOVERS); uniforms.texel.value = 1 / to.sun; uniforms.moverTexel.value = 1 / movers.width; uniforms.mirror.value = to.mirror * 1.9;
      if (!to.kept) for (const t of [live, coarse, lit]) sized(t, 1, 1);
    },
    /**
     * One picture. `focus` and `radius` say where shadows are wanted. `change`: 2 when the town is no longer as it was drawn,
     * 1 when only its light or season has moved on, 0 when nothing but the figures did. Answers with its cost, whether the
     * whole town was drawn, and whether another picture is owed, since the view was on the move and this one is a coarse one.
     */
    draw(host, camera, { focus, radius, reach = radius * 1.7, change = 2, whole = false }) {
      const { scene, sun: light, hourLight = null, lamps = null, animationTime = 0, pace, world } = host, afoot = !!host.walk;
      renderer.getDrawingBufferSize(dimensions); const { x: w, y: h } = dimensions, now = performance.now(), kept = level.kept && !whole;
      const { hour, colours } = setSky(host); let resized = frame.width !== w || frame.height !== h; sized(frame, w, h);
      if (kept && (live.width !== w || live.height !== h)) { resized = true; sized(live, w, h); sized(lit, w, h); }
      const tan = Math.tan(camera.fov * Math.PI / 360);
      uniforms.wide.value = .62 / tan; uniforms.eye.value.copy(camera.position); uniforms.afoot.value = afoot ? 1 : 0; uniforms.time.value = animationTime; uniforms.shadowReach.value = reach;
      uniforms.ground.value = host.ground(camera.position.x, camera.position.z); uniforms.forged.value = host.materialSet.forge?.value ? 1 : 0;
      // Livy 41.27: in 174 BCE the censors first had streets laid with fitted stone in the city, and with gravel outside it.
      uniforms.blocks.value = campaignYear(world) >= -174 ? 1 : 0;
      // In the street wet air closes the view; from above one looks down through less of it the higher one stands.
      uniforms.haze.value = CLEAR + (colours.haze - CLEAR) * (afoot ? 1 : Math.min(1, 24 / Math.max(1, camera.position.distanceTo(focus))));
      uniforms.mist.value.set(colours.mist * (afoot ? 1 : .55), 1.3 + .5 * hour.low, 0);
      uniforms.fires.value.forEach((f, i) => { const s = host.smokes?.[i]; f.set(...(s ?? [0, 0]), s ? 1 - .12 * i : 0); });
      uniforms.toWorld.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); uniforms.toClip.value.copy(view);
      const moved = !view.equals(seen); seen.copy(view); if (moved && drawn) movedAt = now; drawn = true;
      const gliding = kept && now - movedAt < SETTLE, town = !kept || gliding || resized || moved || change === 2 || !valid || (change === 1 && now - keptAt > pace.lag);
      if (town) { towns++; castShadows(scene, light, focus, radius, kept ? { lag: change === 2 && !moved ? 0 : SERVES, spare: 1.3, layer: STILL } : {}); }
      uniforms.bias.value = cast.radius * 3.2 / (sun.width * sunView.far); uniforms.toSun.value.multiplyMatrices(sunView.projectionMatrix, sunView.matrixWorldInverse);
      uniforms.pixel.value.set(1 / w, 1 / h); uniforms.kept.value = kept && !gliding ? 1 : 0; uniforms.stretched.value = 0;
      let from = frame;
      if (!kept) { uniforms.moverBias.value = 0; uniforms.imageMap.value = frame.texture; uniforms.depthMap.value = frame.depthTexture; stats = layer(host, camera, frame, null); if (whole) { valid = false; cast.at = -Infinity; } }
      else {
        const figures = (afoot || level.movers > 0) && uniforms.sunlight.value > .2; let ground;
        if (figures) { shadows(scene, movers, 0); uniforms.moverBias.value = cast.radius * 3.2 / (movers.width * sunView.far); } else uniforms.moverBias.value = 0;
        from = gliding ? coarse : live;
        if (gliding) { const share = afoot ? 1 : level.glide; sized(coarse, Math.ceil(w * share), Math.ceil(h * share)); ground = layer(host, camera, coarse, STILL); valid = false; }
        else {
          if (town) { ground = layer(host, camera, frame, STILL); keptAt = now; valid = true; uniforms.depthMap.value = frame.depthTexture; fullScreen(measuring, camera, lit); }
          renderer.copyTextureToTexture(frame.texture, live.texture); renderer.copyTextureToTexture(frame.depthTexture, live.depthTexture);
        }
        const moving = layer(host, camera, from, 0); if (ground) stats = ground; stats = { ...stats, moving };
        uniforms.imageMap.value = from.texture; uniforms.depthMap.value = from.depthTexture; uniforms.pixel.value.set(1 / from.width, 1 / from.height); uniforms.stretched.value = from.width < w ? 1 : 0;
      }
      fullScreen(material, camera); uniforms.pixel.value.set(1 / w, 1 / h);
      const clear = renderer.autoClear; renderer.autoClear = false;
      try {
        camera.getWorldDirection(look);
        if (Math.asin(clamp(look.y, -1, 1)) + camera.fov * Math.PI / 360 > -.02) { setStars(campaignYear(world), host.budget !== 'economy'); starUniforms.size.value = Math.max(1.8, h / 430); if (starUniforms.strength.value > .02 || moon.visible) renderer.render(heavens, camera); }
        if (lamps?.count && hourLight?.lamps > .01) { Object.assign(lamps.uniforms.strength, { value: hourLight.lamps * (afoot ? 1.25 : 1) }); lamps.uniforms.time.value = animationTime; lamps.uniforms.depthMap.value = from.depthTexture; lamps.uniforms.pixel.value.set(1 / w, 1 / h); lamps.uniforms.bias.value = 2e-6; renderer.render(lamps.scene, camera); }
      } finally { renderer.autoClear = clear; }
      const { moving, ...still } = stats; return { stats: moving ? sum(still, moving) : still, town, owed: gliding };
    },
    dispose() { for (const t of [frame, live, coarse, lit, sun, movers]) t.dispose(); depth.dispose(); material.dispose(); measuring.dispose(); quad.geometry.dispose(); stars?.geometry.dispose(); starMaterial.dispose(); moonMaterial.dispose(); moon.geometry.dispose(); }
  };
}
