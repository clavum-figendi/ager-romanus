// One picture of the world, from the horizon down to the doorstep: shadow, contact shade, air, sky, stars, rain and lamps, for
// whatever camera looks at it. The map and the walk are the same place seen from two heights, so they share this.
//
// The town that stands still is drawn once, share by share, and kept with its depth; only what moves is drawn into each
// picture. A view that was dragged, zoomed or turned is laid out of the kept picture through that depth, so that near and far
// move as they should, until the town has been drawn anew for it. Never read or copy the canvas itself in a loop: Firefox
// stops the page until the chip is done.
import * as THREE from 'three';
import { latitudeOf } from './scene-scale.js';
import { skyAt, phaseOfHourAngle, opening, AFTERNOON } from './roman-day.js';
import { moonOf } from './moon.js';
import { starField, skyMatrix, siderealTime, campaignYear, galacticPole } from './night-sky.js';
import { skyOf, clamp, isNarrow } from './scene-model.js';
import { airShader, wetShader, setWeather, cloudSheet } from './scene-weather.js';
import { footingTexture } from './street-detail.js';
import { hourTint } from './hour-tint.js';

/** Everything of the town that stands still is on this layer of the scene; what moves, water and marks are on the first. */
export const STILL = 1;
/** The layers from here on hold one share each of the still town, so that it can be drawn a share at a time. */
const SHARES = 2, MOST_SHARES = 27, NOTHING = 31;
/** What of the landscape is drawn anew into every picture: the water, which has its own motion, and what lives in the country. */
const MOVING = /^(terrain|country)\/(water|sea|river|life)$/, GROUND = /^terrain\/|^country\/(land|roads)$/;
/** Milliseconds: how long a view must rest before the town is drawn anew for it, how long its shadow map may serve while it is moved,
 * and how long its last picture is good for: in that time the clouds drift by a dot or two. */
const SETTLE = 140, SERVES = 2500, FRESH = 350;
/** Side of the shadow map of what moves where a level has none for the map: on foot everybody casts a shadow. */
const MOVERS = 1024;
/** The rim of the picture through the seasons, spring first, and none on a photograph: colour as it is shown, and strength. */
const RIM = [[.102, .071, .043, .33], [.102, .071, .043, .33], [.165, .086, .035, .33], [.114, .165, .2, .33], [0, 0, 0, 0]];
/** The tint a day's weather gives the whole picture: colour as it is shown, and strength. */
const VEILS = { rain: [.27, .32, .36, .18], storm: [.21, .25, .3, .3], dry: [.95, .78, .5, .09], fair: [0, 0, 0, 0] };
/** How far the kept picture reaches beyond the view on every side, as a share of the view; the longer side and the breadth of the picture of the whole neighbourhood. */
const MARGIN = .12, WIDE = 1536, BROAD = 2.6;
/** The alphas of the kept town and of the neighbourhood in little: more than any paint has, and changed by all that is drawn over them. */
const UNTOUCHED = 2, LITTLE = 3;
/** Dots of the kept picture between two corners of the net it is laid out on. */
const MESH = 8;
/** How far a view may swing round its middle, in radians, before the town is drawn anew for it, and before the kept one is of no use; and how many times too large its dots may stand there. */
const SWUNG = .2, SPUN = .65, TILES = 5;
/** Depths from here on are open sky. */
const SKY = .999995;

// Cloud is shared by the sky, the ground it shades and the stars it hides: a layer seen from below, thinning to the horizon.
const cloudGLSL = `
uniform float cloudCover, time;
${airShader}
// A billowing base and a finer, faster layer of torn vapour. All three sky passes
// look through the same layers, so the moon and stars disappear behind a cloud.
vec2 cloudUV(vec3 d){return (d.xz/(d.y+.12)*1.15-drift*.29)*.125;}
float condensed(vec2 p){
 vec2 deck=texture2D(cloudMap,p).rg;
 float billow=texture2D(cloudMap,mat2(2.8,1.9,-1.9,2.8)*p+deck.r*.068-drift*.017).g;
 return smoothstep(.965-cloudCover*.78,1.095-cloudCover*.6,deck.g+.18+.36*(billow-.5));
}
float cloudAt(vec3 d){
 if(d.y<=.005||cloudCover<=0.)return 0.;
 return condensed(cloudUV(d))*smoothstep(.005,.11,d.y);
}`;

const compositeShader = `
varying vec2 st;
uniform sampler2D imageMap, depthMap, sunMap, moverMap, litMap, stillDepth, shownMap, footingMap;
uniform float kept, shown, stretched, moverTexel, moverBias, mirror;
uniform mat4 toWorld, toSun, toClip, toKept;
uniform vec3 eye, sunDir, moonDir, zenith, horizon, glow, cloudLit, cloudShade, grade, discColor, galaxy, outland, share;
uniform vec2 pixel, wind;
uniform vec3 fires[6], thin, mist, relit, relitLittle;
uniform vec4 rim, veil;
uniform float texel, bias, sunlight, night, warmth, haze, low, moonGlow, shadowReach, groundClouds, open, afoot, wide, ground, blocks, forged, close;
${cloudGLSL}
${wetShader}
/** The colour of a dot under the light of this moment: what was kept has that of the moment when it was drawn. Its alpha tells how much of the dot that is: smoke that lies over it takes some away. */
vec3 present(vec4 c){
#ifdef DEEP
 return c.rgb*mix(vec3(1.),c.a>${((UNTOUCHED + LITTLE) / 2).toFixed(1)}?relitLittle:relit,clamp(c.a-1.,0.,1.));
#else
 return c.rgb*relit;
#endif
}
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
/** The two dear measurements: how much is hidden from the sky by what stands round it, and from the sun. In the street the corners are looked into more closely. */
vec2 measure(vec3 p,vec3 n,float distance){
 float occlusion=0.,turn=hash2(gl_FragCoord.xy)*6.2832,inner=mix(.2,.056,afoot),outer=mix(.6,.32,afoot);
 for(int i=0;i<6;i++){
  float reach=max(mix(.05+.05*float(i),.012+.029*float(i),afoot),distance*.0032*float(i+1)),a=float(i)*2.4+turn,r=reach/max(distance,mix(.3,.2,afoot))*.9*wide;
  vec2 uv=st+vec2(cos(a),sin(a)*pixel.y/pixel.x)*r*.55;
  vec3 v=worldAt(uv,texture2D(depthMap,uv).r)-p;
  float l=length(v);
  occlusion+=max(0.,dot(n,v)/(l+1e-4)-.12)*(1.-smoothstep(max(inner,reach),max(outer,reach*2.6),l));
 }
 return vec2(exp(-mix(.2,.27,afoot)*occlusion),distance<shadowReach&&sunlight>0.?shadow(p+n*max(.012,distance*.0007)):0.);
}
// The sky in a direction: a wash from horizon to zenith, the glow round the sun and the moon, the sun's disc, cloud.
vec3 sky(vec3 d){
 float h=max(d.y,0.);
 vec3 c=mix(horizon,zenith,pow(h,.46));
 // The band of pink opposite sunset, just above the rising shadow of the Earth.
 float dusk=low*(1.-night)*sunlight;
 c+=vec3(.26,.065,.091)*dusk*max(0.,-dot(d,sunDir))*exp(-380.*(h-.102)*(h-.102));
 float toward=max(dot(normalize(vec3(d.x,0.,d.z)+1e-5),normalize(vec3(sunDir.x,0.,sunDir.z)+1e-5)),0.);
 // A low sun fires the horizon on its own side.
 c=mix(c,glow,low*pow(toward,3.)*pow(1.-h,5.)*.85);
 float s=max(dot(d,sunDir),0.);
 c+=glow*(pow(s,48.)*.35+pow(s,900.)*1.4)*(1.-night)*sunlight;
 c+=discColor*smoothstep(.99990,.99996,s)*(1.-night)*step(-.02,sunDir.y)*(.25+.75*sunlight);
 if(moonGlow>0.){float m=max(dot(d,moonDir),0.);c+=vec3(.5,.6,.85)*(pow(m,900.)*.16+pow(m,120.)*.05)*moonGlow;}
 // The Milky Way: a pale, broken band along the galactic equator, seen only in full dark.
 if(night>.6){float b=dot(d,galaxy);c+=vec3(.55,.62,.8)*exp(-b*b*26.)*(.35+.65*valueNoise(d.xz*7.+d.y*5.))*.03*(night-.6)*2.5*smoothstep(0.,.25,d.y)*(1.-moonGlow*.7);}
 if(h>.028&&cloudCover>.05&&night<.98){
  vec2 streak=d.xz/(h+.08)*vec2(.09,.38)-drift*.016;
  float plume=texture2D(cloudMap,streak).g+.31*texture2D(cloudMap,streak*4.7+.035).g;
  c=mix(c,cloudLit,smoothstep(.68,.98,plume)*smoothstep(.028,.15,h)*.27*(1.-night));
 }
 float k=cloudAt(d);
 if(k>0.){
  // Probe optical depth toward the sun. Rims facing it are bright, while
  // a second bank in front of the sun throws a long, cooler shadow.
  vec2 uv=cloudUV(d), offset=(sunDir.xz-d.xz*sunDir.y)*.014;
  float shadowDepth=condensed(uv+offset)*.68+condensed(uv+offset*2.9)*.32;
  float thinEdge=max(0.,k-shadowDepth), light=.78-.36*k+.18*pow(s,6.);
  float lit=clamp(light+sunlight*(thinEdge*.62-.35*shadowDepth),0.,1.);
  vec3 cloud=mix(cloudShade,cloudLit,lit);
  cloud+=cloudLit*thinEdge*.28*sunlight*(1.-night);
  // Sunlit fringes and blue-grey bellies, subdued under a full overcast.
  float edge=k*(1.-k)*4.*pow(s,8.)*sunlight*(1.-night);
  cloud+=glow*edge*.68;
  cloud=mix(cloud,glow,low*pow(toward,2.)*.5);
  c=mix(c,cloud,k*.94);
 }
 // Smoke over burning country: columns that lean with the wind and spread as they climb, red at the foot by night.
 for(int i=0;i<6;i++){
  vec3 f=fires[i];if(f.z<=0.)break;
  float ahead=dot(d.xz,f.xy);if(ahead<=.1)continue;
  float up=d.y/ahead,side=(d.x*f.y-d.z*f.x)/ahead;if(up<-.01||up>.42)continue;
  float lean=.55+.8*dot(wind,vec2(f.y,-f.x)),broad=(.017+.26*up)*f.z,curl=valueNoise(vec2(side*46.,up*30.-time*.12)+f.xy*40.)*.6+valueNoise(vec2(side*120.,up*84.-time*.2)+f.xy*90.)*.4,off=(side-lean*up*(.6+up)+(curl-.5)*.09*up)/broad;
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
  if(d<q.z&&d<${SKY}){vec3 hit=worldAt(q.xy,d);if(length(hit-at)<along*.7+.12){vec4 c=texture2D(imageMap,q.xy);if(c.a>.95){float fade=(1.-smoothstep(.9,1.,q.y))*smoothstep(0.,.08,q.x)*(1.-smoothstep(.92,1.,q.x))*(1.-float(i)/14.);return mix(water,present(c)*share*vec3(.62,.74,.8),fade*(.28+.5*pow(1.-r.y,3.)));}break;}}
  along*=1.55;
 }
 return water;
}
/** How much of a street a dot of the ground is, as its paint has marked it: hollows and wheel tracks where rain gathers. */
float streetOf(float mark){return mark>.5&&mark<.99?clamp((1.-mark)/.45,0.,1.):0.;}
/** The air between the eye and a place. It takes the red out of what is far and puts in the blue of the sky; mist lies in the low ground. */
vec3 through(vec3 c,vec3 p,vec3 ray,float distance){
 // Looking down from a height the ray leaves the thick air near the ground at once.
 float air=distance*mix(1.,.3,smoothstep(8.,150.,eye.y)*smoothstep(.02,.45,-ray.y));
 vec3 left=exp(-air*(thin+haze)),far=mix(horizon,zenith,.3)*.92;
 if(low>.01||distance>90.)far=mix(far,sky(normalize(vec3(ray.x,.03,ray.z))),.3*low+.12);
 c=c*left+far*(1.-left);
 if(mist.x>0.){
  // The whole of the mist between the eye and the place, reckoned at once: it thins by half for every so much height.
  float here=exp(-max(0.,eye.y-mist.z)/mist.y),there=exp(-max(-.2,p.y-mist.z)/mist.y),run=abs(ray.y)<.004?distance*here:mist.y*(there-here)/-ray.y;
  float bank=mist.x*max(0.,run)*(.49+.89*valueNoise(p.xz*.05-drift)+.25*valueNoise(p.xz*.27-drift*2.8));
  c=mix(c,mix(horizon*1.04,glow,low*.32),1.-exp(-min(bank,3.)));
 }
 return c;
}
/** Rain or snow in front of everything, over the finished colours. */
vec3 finished(vec3 c,float d){return precipitation(c,st,pixel.y/pixel.x,time,night,mix(close,smoothstep(.1,.45,length(worldAt(st,d)-eye)),afoot));}
void main(){
 float d=texture2D(depthMap,st).r;
#ifdef MEASURE
 vec3 p=worldAt(st,d),ray=normalize(p-eye);
 if(d>=${SKY}){gl_FragColor=vec4(1.,0.,0.,1.);return;}
 vec3 n=normalize(cross(dFdx(p),dFdy(p)));if(dot(n,ray)>0.)n=-n;
 gl_FragColor=vec4(measure(p,n,length(p-eye)),streetOf(texture2D(imageMap,st).a),1.);
#else
 vec4 painted=texture2D(imageMap,st);
 // The kept town is marked with an alpha that nothing drawn over it leaves as it was, smoke and flames included.
 bool untouched=abs(painted.a-${UNTOUCHED.toFixed(1)})<.002;
 vec3 p=worldAt(st,d),ray=normalize(p-eye),c;
 if(shown>0.&&untouched&&(moverBias<=0.||d>=${SKY}||moving(p)<=0.)){gl_FragColor=vec4(finished(texture2D(shownMap,st).rgb,d),1.);return;}
 if(d>=${SKY}){
  c=ray.y>=0.?sky(ray):mix(horizon,horizon*.82,smoothstep(0.,.25,-ray.y));
  // Where a moved view shows ground that has not been drawn yet, it is given the colour of open country in the same air.
  if(kept>0.&&ray.y<-.02&&eye.y/-ray.y<900.){float away=eye.y/-ray.y;c=through(outland,vec3(eye+ray*away),ray,away);}
 }else{
  c=present(painted)*share;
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
#ifndef NARROW
   if(footing>0.){
    vec2 sunward=normalize(sunDir.xz+1e-4)*.0022;
    vec4 underfoot=texture2D(footingMap,q*1.2);
    vec3 channel=mix(mix(vec3(1.,0.,0.),blocks>.5?vec3(0.,0.,1.):vec3(0.,1.,0.),stony),vec3(1.,0.,0.),green);
    float here=dot(underfoot.rgb,channel),lee=dot(texture2D(footingMap,(q+sunward)*1.2).rgb,channel);
    float relief=clamp((here-lee)*mix(5.5,3.2,green),-.55,.6),fine=1.-smoothstep(.5,2.6,distance);
    c*=1.+(relief*mix(.4,.85,fine)+(here-.5)*mix(.42,.26,green))*footing*near;
    // Tufts go from straw to deep green; stones differ from one another.
    c=mix(c,c*mix(vec3(1.24,1.06,.62),vec3(.72,1.02,.66),valueNoise(q*7.)),green*footing*near*.7);
    c=mix(c,c*(.84+.34*underfoot.a),stony*footing*near);
   }else
#endif
   {
    vec2 w=abs(n.y)>.6?q:vec2(abs(n.x)>abs(n.z)?p.z:p.x,p.y);
    float grain=valueNoise(w*62.)*.5+valueNoise(w*vec2(150.,190.))*.32+valueNoise(w*21.)*.35-.58;
    c*=1.+grain*.24*near;
   }
  }
  // Where nothing has come in front of the kept town, its own measurements hold: a place finds them where it lay in the kept picture.
  vec3 lit;bool held=false;
  if(kept>0.){
   vec4 k=toKept*vec4(p,1.);vec3 there=k.xyz/k.w*.5+.5;
   if(k.w>0.&&all(greaterThan(there.xy,vec2(0.)))&&all(lessThan(there.xy,vec2(1.)))){
    held=untouched||!water&&abs(texture2D(stillDepth,there.xy).r-there.z)<(1.-there.z)*.004+2e-7;
    if(held)lit=texture2D(litMap,there.xy).rgb;
   }else{
    // Beyond the kept picture there is a rough one of the neighbourhood: its corners are not worth looking into.
    held=true;lit=vec3(water?1.:.9,distance<shadowReach?shadow(p+n*max(.012,distance*.0007)):0.,0.);
   }
  }
  if(!held)lit=water?vec3(1.,distance<shadowReach?shadow(p+n*.012):0.,0.):vec3(measure(p,n,distance),streetOf(painted.a));
  if(moverBias>0.)lit.y=max(lit.y,moving(p+n*.012));
  float shade=lit.y*sunlight;
  shade*=1.-smoothstep(shadowReach*.7,shadowReach,distance);
  if(groundClouds>0.)shade=1.-(1.-shade)*(1.-cloudShadow(p)*groundClouds);
  float amber=low*sunlight*warmth;
  c*=mix(vec3(1.12,1.046,.935)+amber*vec3(.2,.01,-.16),mix(vec3(.37,.455,.59),vec3(.36,.457,.59),afoot),shade);
  // In a recess the cool skylight is lost first. Warm bounce remains near a sunlit wall.
  c*=mix(vec3(lit.x),pow(vec3(lit.x),vec3(.81,1.,1.22)),sunlight*(1.-night));
  c+=vec3(.006,.009,.015)*(1.+shade);
  if(night>0.)c=mix(c,vec3(dot(c,vec3(.3,.59,.11))),night*.32);
  c*=grade*open;
  // A wet street darkens, and what stands in its hollows gives back the sky and the houses.
  if(wet>0.&&lit.z>0.){
   vec2 rain=rainRoad(lit.z);c*=1.-rain.x*.37;
   if(rain.y>0.&&distance<mirror*1.4){
    float ripple=raindrop(p.xz*7.5,time)*(1.-smoothstep(1.8,mix(12.,4.,afoot),distance));
    vec3 r=reflect(ray,vec3(0.,1.,0.));vec3 gleam=mix(horizon,zenith,pow(clamp(r.y+ripple*.06,0.,1.),.52));
    gleam=reflection(gleam,p,ray,distance,ripple)*(.78+ripple*.4);
    c=mix(c,gleam,(.15+.58*pow(max(0.,1.+ray.y),3.))*rain.y*(1.-smoothstep(mirror,mirror*1.4,distance)));
   }
  }
  c=through(c,p,ray,distance);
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
 // A clear southern light: shade leans to the sky and light to the sun, and colours keep their strength between them.
 float body=dot(c,vec3(.27,.6,.13));
 c=max(vec3(0.),mix(vec3(body),c,1.13-.1*night))*mix(mix(vec3(.97,.995,1.05),vec3(1.05,1.015,.965),smoothstep(.03,.5,body)),vec3(1.),night);
 c*=mix(1.,.88+.24*smoothstep(.0,.42,body),1.-night)*(1.-.3*dot(st-.5,st-.5))*gloom();
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 // The darker rim of the picture, in the colour of the season. A sheet of the page for it would be blended over every picture.
 gl_FragColor.rgb=mix(mix(gl_FragColor.rgb,veil.rgb,veil.a),rim.rgb,rim.a*clamp((length((st-vec2(.5,.48))/vec2(.75,.7))-.55)*2.2,0.,1.));
 if(shown>=0.)gl_FragColor.rgb=finished(gl_FragColor.rgb,d);
#endif
}`;

// Lays the kept town under a view that has been moved since: a net of its dots, each corner put where its depth says it now
// lies, so that people still walk behind its houses. What was open sky stays open.
const layVertex = `
uniform sampler2D keptDepth;uniform mat4 toHere;
varying vec2 st;
void main(){
 st=position.xy;float d=texture2D(keptDepth,st).r;vec4 at=toHere*vec4(st*2.-1.,d*2.-1.,1.);
 if(d>=${SKY})at.z=at.w*.9999999;gl_Position=at;
}`;
const layFragment = `
uniform sampler2D keptImage, keptDepth;uniform mat4 toHere, toBetter;uniform bool rough;uniform vec2 pixel, grain;
varying vec2 st;
void main(){
 vec2 dot=st;float d=texture2D(keptDepth,dot).r;vec4 at=toHere*vec4(dot*2.-1.,d*2.-1.,1.);
 // Where the net is stretched between something near and what has come out from behind it, that which lay behind goes on.
 if(length((at.xy/at.w-gl_FragCoord.xy*pixel*2.+1.)/pixel)>5.){
  for(int i=0;i<8;i++){float a=float(i)*.7854;vec2 o=st+vec2(cos(a),sin(a))*grain*${MESH.toFixed(1)};float e=texture2D(keptDepth,o).r;if(e>d){d=e;dot=o;}}
  at=toHere*vec4(dot*2.-1.,d*2.-1.,1.);
 }
 // The neighbourhood in little serves only where the kept picture does not reach.
 if(rough){vec4 k=toBetter*vec4(dot*2.-1.,d*2.-1.,1.);if(k.w>0.&&max(abs(k.x),abs(k.y))<k.w*.995)discard;}
 gl_FragColor=texture2D(keptImage,dot);gl_FragDepth=d>=${SKY}?1.:clamp(at.z/at.w*.5+.5,0.,.99999);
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
 vec3 c=face*(lit+.035*(1.-lit))*strength*(1.-smoothstep(.92,1.,r));
 gl_FragColor=vec4(c*(1.-cloudAt(normalize(moonDir))*.9),1.);
}`;

const mix = (a, b, t) => a + (b - a) * t, mix3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** What the weather makes of the sky: cloud cover, how grey it turns the blue, how thick the air is, what is left of the sun, and the mist that stays all day. */
const CLEAR = .00022, WEATHER = { fair: { cover: .46, grey: 0, haze: CLEAR, sun: 1, mist: 0 }, dry: { cover: .2, grey: 0, haze: .0006, sun: 1, mist: 0 }, rain: { cover: 1.05, grey: .85, haze: .0075, sun: .25, mist: .012 }, storm: { cover: 1.25, grey: 1, haze: .013, sun: .12, mist: .016 } };
/** The colours of the sky for an hour (roman-day.js skyAt) and a weather: linear light, before the tone curve. */
export function skyColours(hour, weather = 'fair') {
  const w = WEATHER[weather] ?? WEATHER.fair, night = hour.night, low = hour.low, moonlight = hour.moonlight ?? 1;
  let zenith = mix3([.074, .211, .553], [.1, .17, .42], low), horizon = mix3([.515, .681, .888], [.72, .6, .5], low);
  const grey = [.5, .54, .58];
  zenith = mix3(zenith, grey.map(v => v * .82), w.grey); horizon = mix3(horizon, grey.map(v => v * 1.12), w.grey);
  const dark = mix(.55, 1, moonlight);
  zenith = mix3(zenith, [.011 * dark, .018 * dark, .046 * dark], night); horizon = mix3(horizon, [.03 * dark, .044 * dark, .085 * dark], night);
  const glow = hour.dawn ? [1.25, .62, .5] : [1.35, .6, .22];
  const cloudLit = mix3(mix3([1.02, 1, .97], hour.dawn ? [1.1, .78, .7] : [1.15, .74, .5], low), [.05, .065, .1].map(v => v * dark), night).map(v => v * mix(1, .62, w.grey));
  const cloudShade = mix3(mix3([.445, .525, .638], [.4, .36, .42], low), [.014, .02, .034].map(v => v * dark), night).map(v => v * mix(1, .7, w.grey));
  // Mist rises from water and low ground before sunrise and is gone by the third hour.
  const mist = w.mist + (hour.dawn ? .02 * hour.low * (1 - w.grey) : 0) + .006 * night;
  return { zenith, horizon, glow, cloudLit, cloudShade, cover: w.cover * (w.grey ? 1 : mix(1, .62, night)), haze: w.haze * mix(1, 1.5, night), sunlight: w.sun, mist, discColor: mix3([7, 6.6, 5.6], [5, 2.6, 1], low) };
}
/** What water, leaves and distant land need to know of the sky. One set of numbers, shared by every material that asks. */
export const airLight = { seaWind: { value: new THREE.Vector3(1, 0, 0) }, airSun: { value: new THREE.Vector3(0, 1, 0) }, airZenith: { value: new THREE.Vector3(.1, .3, .7) }, airHorizon: { value: new THREE.Vector3(.5, .7, .9) }, airBeam: { value: new THREE.Vector3(1, 1, 1) } };

const target = (size, options = {}) => new THREE.WebGLRenderTarget(size, size, { ...options, depthTexture: new THREE.DepthTexture(size, size, THREE.UnsignedIntType) });
const flat = () => new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const vector = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) }), number = (value = 0) => ({ value }), matrix = () => ({ value: new THREE.Matrix4() });
const sum = (a, b) => Object.fromEntries(Object.keys(b).map(k => [k, (a?.[k] ?? 0) + b[k]]));
const bands = (height, n) => Array.from({ length: n }, (_, i) => [Math.floor(height * i / n), Math.floor(height * (i + 1) / n)]);
/** A view that a picture was drawn for: its camera, what takes the world into that picture and back, the size of the picture and where in it the view itself lies. */
const stand = () => ({ camera: new THREE.PerspectiveCamera(), base: new THREE.Matrix4(), to: new THREE.Matrix4(), back: new THREE.Matrix4(), focus: new THREE.Vector3(), afoot: false, w: 0, h: 0, left: 0, low: 0 });
/** Has `view` look as `camera` does through a window so much larger that the camera's own takes the shares `sx` and `sy` of it. */
function widen(view, camera, sx = 1, sy = 1) {
  const eye = view.camera, p = eye.projectionMatrix.copy(camera.projectionMatrix).elements; for (let i = 0; i < 16; i += 4) { p[i] *= sx; p[i + 1] *= sy; }
  eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert(); camera.matrixWorld.decompose(eye.position, eye.quaternion, eye.scale); eye.updateMatrixWorld();
  Object.assign(eye, { near: camera.near, far: camera.far, top: (camera.top ?? 0) / sy, right: (camera.right ?? 0) / sx });
  view.base.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); view.to.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse); view.back.copy(view.to).invert();
  return view;
}
/** Where in a dot the sample lies that gives a smoothed picture its depth, in dots from the middle: chips agree on this pattern. */
const DEPTH_SAMPLE = { 2: [.25, .25], 4: [-.125, -.375] };
/**
 * Has `eye` draw a picture of `w` × `h` dots so that this sample falls on the middle of each. What moves, the water too, is drawn without
 * smoothing over the kept depths; and from afar a dot covers so much ground that the bed of the sea, taken a little nearer, stood before
 * the water. The way back from the picture into the world stays as it was: it starts from the middles.
 */
function centred(eye, samples, w, h) {
  const [x, y] = DEPTH_SAMPLE[samples] ?? [0, 0], p = eye.projectionMatrix.elements; for (let i = 0; i < 16; i += 4) { p[i] += 2 * x / w * p[i + 3]; p[i + 1] += 2 * y / h * p[i + 3]; }
  return eye;
}
/** What falls on open ground under a light (Renderer.lightNow): the sun by its height, and the sky. Painted surfaces of the economy budget know only the height. */
export const falling = ({ sun, power, toward, sky, fill }, painted = false) => { const up = Math.max(0, toward.y / toward.length()); return ['r', 'g', 'b'].map(k => painted ? .72 + .5 * up : sun[k] * power * up + sky[k] * fill); };
/** How far two eyes look apart, in radians. */
const swung = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a.quaternion.dot(b.quaternion))));

/**
 * Makes the pictures of a town. The still town is kept: drawn share by share between pictures (`begin`), measured once, and
 * put on the screen with whatever moves drawn over it. On foot, where nearly every picture is of another view, it is drawn as
 * a whole and kept when the walker stands.
 */
export function createAir(renderer) {
  // A few chips cannot draw into half floats. Bytes know no alpha above 1, so that no dot of theirs can be told for a kept one: all of such a picture has the light of the kept town, and is given the present one as a whole.
  const deep = ['EXT_color_buffer_float', 'EXT_color_buffer_half_float'].some(name => renderer.extensions.has(name)), type = deep ? THREE.HalfFloatType : THREE.UnsignedByteType, sunView = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 400);
  // `frame` is where a whole scene, or the still town share by share, is drawn; `still` the last such town complete, `lit` its
  // measurements and `wide` the neighbourhood in little; `live` one picture with everything that moves, `coarse` one of a
  // view that is swung round too fast to be laid out of the kept one.
  const sun = target(1), movers = target(1), frame = target(1, { type }), still = target(1, { type }), wide = target(1, { type }), live = target(1, { type }), coarse = target(1, { type });
  // The canvas has no alpha, and WebGL copies it only into a picture that has none either.
  const screenMap = (w, h) => Object.assign(new THREE.FramebufferTexture(w, h), { format: THREE.RGBFormat, internalFormat: 'RGB8' });
  let lit = flat(), nextLit = flat(), shownMap = screenMap(1, 1);
  /**
   * Gives a target its size and its storage at once. A depth texture that a shader reads before its target exists gets storage
   * of its own, of the old size, and the target is then never complete: the town is missing from the picture.
   */
  const sized = (t, w, h) => { if (t.width !== w || t.height !== h) t.setSize(w, h); renderer.initRenderTarget(t); };
  for (const t of [frame, still, wide, live, coarse, sun, movers]) sized(t, 1, 1);
  const depth = new THREE.MeshDepthMaterial({ colorWrite: false, side: THREE.DoubleSide });
  const uniforms = {
    imageMap: { value: frame.texture }, depthMap: { value: frame.depthTexture }, sunMap: { value: sun.depthTexture }, moverMap: { value: movers.depthTexture }, litMap: { value: lit.texture }, stillDepth: { value: still.depthTexture }, shownMap: { value: shownMap }, footingMap: { value: footingTexture() }, cloudMap: { value: cloudSheet() },
    kept: number(), shown: number(), stretched: number(), moverTexel: number(), moverBias: number(), mirror: number(30), toWorld: matrix(), toSun: matrix(), toClip: matrix(), toKept: matrix(), pixel: { value: new THREE.Vector2() },
    eye: vector(), sunDir: vector(0, 1, 0), moonDir: vector(0, -1, 0), zenith: vector(), horizon: vector(), glow: vector(), cloudLit: vector(), cloudShade: vector(), grade: vector(1, 1, 1), discColor: vector(), galaxy: vector(0, 1, 0), outland: vector(), share: vector(1, 1, 1), thin: vector(.0004, .00062, .00112), mist: vector(0, 1, 0), relit: vector(1, 1, 1), relitLittle: vector(1, 1, 1),
    fires: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) }, texel: number(), bias: number(), sunlight: number(1), night: number(), warmth: number(1), haze: number(.0006), low: number(), moonGlow: number(), shadowReach: number(26), groundClouds: number(), open: number(1), afoot: number(), wide: number(1), close: number(),
    cloudCover: number(.4), time: number(), ground: number(), forged: number(), blocks: number(), rim: { value: new THREE.Vector4() }, veil: { value: new THREE.Vector4() }, wind: { value: new THREE.Vector2() }, drift: { value: new THREE.Vector2() }, wet: number(), snow: number(), crosswind: number()
  };
  const vertexShader = 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}';
  // The nine pictures of the last pass are one too many for a narrow browser: there the ground before a walker's feet has a plain grain.
  const pass = defines => new THREE.ShaderMaterial({ uniforms, defines: { ...defines, ...(deep && { DEEP: 1 }), ...(isNarrow(renderer.capabilities) && { NARROW: 1 }) }, depthTest: false, depthWrite: false, vertexShader, fragmentShader: compositeShader });
  const material = pass({}), measuring = pass({ MEASURE: 1 }), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material); quad.frustumCulled = false;
  // WebGL may discard the canvas between presentations. When the clock is stopped, retain the graded view
  // in the same storage used for moving light. The next presentation still draws the sky lights and lamps.
  const reshow = new THREE.ShaderMaterial({ uniforms: { shownMap: uniforms.shownMap }, vertexShader,
    depthTest: false, depthWrite: false, fragmentShader: `
      varying vec2 st; uniform sampler2D shownMap;
      void main(){gl_FragColor=vec4(texture2D(shownMap,st).rgb,1.);}` });
  let frozen = null;
  function fitScreen(w, h) {
    if (shownMap.image.width !== w || shownMap.image.height !== h) { shownMap.dispose(); shownMap = screenMap(w, h); uniforms.shownMap.value = shownMap; }
  }
  const laying = new THREE.ShaderMaterial({ uniforms: { keptImage: { value: null }, keptDepth: { value: null }, toHere: matrix(), toBetter: matrix(), rough: { value: false }, pixel: { value: new THREE.Vector2() }, grain: { value: new THREE.Vector2() } }, vertexShader: layVertex, fragmentShader: layFragment, side: THREE.DoubleSide }), sheet = new THREE.Mesh(quad.geometry, laying), nets = new Map(); sheet.frustumCulled = false;

  // Stars and moon are drawn over the finished picture, wherever the scene left the sky open.
  const heavens = new THREE.Scene(), { depthMap, pixel, eye, cloudCover, cloudMap, drift, time } = uniforms, shared = { depthMap, pixel, eye, cloudCover, cloudMap, drift, time };
  const starUniforms = { ...shared, toSky: { value: new THREE.Matrix3() }, size: number(2), strength: number() }, overSky = { blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, toneMapped: false };
  const starMaterial = new THREE.ShaderMaterial({ uniforms: starUniforms, vertexShader: starVertex, fragmentShader: starFragment, ...overSky });
  const moonUniforms = { ...shared, moonDir: uniforms.moonDir, sunDir: uniforms.sunDir, radius: number(.02), strength: number(1) };
  const moonMaterial = new THREE.ShaderMaterial({ uniforms: moonUniforms, vertexShader: moonVertex, fragmentShader: moonFragment, side: THREE.DoubleSide, ...overSky });
  const moon = new THREE.Mesh(quad.geometry, moonMaterial); moon.frustumCulled = false; heavens.add(moon);
  let stars = null, starYear = null;
  function setStars(year, many) {
    if (starYear === year) return; starYear = year; if (stars) { heavens.remove(stars); stars.geometry.dispose(); }
    const field = starField(year, many ? 1500 : 700), position = new Float32Array(field.length * 3), tone = new Float32Array(field.length * 3), spark = new Float32Array(field.length);
    field.forEach((s, i) => { position.set(s.direction, i * 3); tone.set(s.tint.map(c => c * Math.pow(s.brightness, .72)), i * 3); spark[i] = (i * .6180339887) % 1; });
    const geometry = new THREE.BufferGeometry(); for (const [name, data, size] of [['position', position, 3], ['tone', tone, 3], ['spark', spark, 1]]) geometry.setAttribute(name, new THREE.BufferAttribute(data, size));
    stars = new THREE.Points(geometry, starMaterial); stars.frustumCulled = false; heavens.add(stars);
  }

  const dimensions = new THREE.Vector2(), direction = new THREE.Vector3(), look = new THREE.Vector3(), aim = new THREE.Vector3(), region = new THREE.Box2(), corner = new THREE.Vector2(), here = new THREE.Matrix4(), seen = new THREE.Matrix4();
  let level = null, movedAt = -Infinity, keptAt = 0, valid = false, drawn = false, towns = 0, stats = null, sky = null, skyKey = null, job = null, turn = false, wideReady = false, wideAt = -Infinity, shownAt = -Infinity;
  /** Draws what `camera` can see, by way of whatever the walker uses to leave out what he cannot. */
  const plainly = (camera, run) => run(); let through = plainly, lens = 1, present = () => {};
  let kept = stand(), next = stand(); const broad = stand();
  // A chip smooths with the next higher number of samples that it knows.
  const { RENDERBUFFER, DEPTH_COMPONENT24, SAMPLES } = renderer.getContext(), known = [...renderer.getContext().getInternalformatParameter(RENDERBUFFER, DEPTH_COMPONENT24, SAMPLES) ?? []].sort((a, b) => a - b), samplesOf = asked => asked && (known.find(n => n >= asked) ?? asked);
  /** The shadow map as it is: how it was cast, and when. */
  const cast = { focus: new THREE.Vector3(), direction: new THREE.Vector3(), radius: 0, at: -Infinity };
  /** The depth of everything on `layer` that casts a shadow, as the light sees it, into `into`. */
  function shadows(scene, into, layer) {
    const hidden = [], posed = [], { background } = scene;
    scene.traverseVisible(o => {
      if (o.material && (!o.castShadow || o.material.transparent)) { o.visible = false; hidden.push(o); }
      // Posed figures need their bone matrices but no colour or lighting in this pass.
      else if (o.customDepthMaterial && o.material?.allowOverride === false) { posed.push([o, o.material]); o.material = Object.assign(o.customDepthMaterial, { allowOverride: false, colorWrite: false }); }
    });
    if (layer === undefined) sunView.layers.enableAll(); else sunView.layers.set(layer);
    try { scene.background = null; scene.overrideMaterial = depth; renderer.setRenderTarget(into); through(sunView, () => renderer.render(scene, sunView)); }
    finally { scene.overrideMaterial = null; scene.background = background; for (const [o, skin] of posed) o.material = skin; for (const o of hidden) o.visible = true; renderer.setRenderTarget(null); }
  }
  /**
   * Draws the shadow map over `radius` parcels round `focus`. One not older than `lag` ms is left as it is while it still
   * covers the place under the same sun; `spare` widens it, so that a view may be moved some way over it.
   */
  function castShadows(scene, light, focus, radius, { lag = 0, spare = 1, layer } = {}) {
    const now = performance.now(); direction.subVectors(light.position, light.target.position).normalize();
    if (now - cast.at < lag && cast.layer === layer && cast.radius >= radius + cast.focus.distanceTo(focus) && cast.radius < radius * spare * 1.8 && cast.direction.dot(direction) > .9995) return;
    Object.assign(cast, { at: now, layer, radius: radius * spare }); cast.focus.copy(focus); cast.direction.copy(direction);
    sunView.position.copy(direction).setLength(180).add(focus); sunView.lookAt(focus); sunView.left = sunView.bottom = -cast.radius; sunView.right = sunView.top = cast.radius; sunView.updateProjectionMatrix(); sunView.updateMatrixWorld();
    shadows(scene, sun, layer); uniforms.bias.value = cast.radius * 3.2 / (sun.width * sunView.far); uniforms.toSun.value.multiplyMatrices(sunView.projectionMatrix, sunView.matrixWorldInverse);
  }
  /**
   * Draws one layer of the scene, or with null all of them, into `into`. `first` clears it; until the `last` of several the
   * smoothed target is not resolved, which would cost as much as a share; `band` is a strip [from, to) of its height.
   */
  function layer({ scene, materialSet }, camera, into, which, { first = false, last = true, band = null } = {}) {
    const { mask } = camera.layers, { autoClear } = renderer, { samples } = into, clock = materialSet.time.value;
    if (which === null) camera.layers.enableAll(); else camera.layers.set(which); renderer.autoClear = first;
    // The wind is still in a kept picture: leaves that jumped with each new one would show where it ends.
    if (which) materialSet.time.value = 0;
    into.scissorTest = !!band; if (band) into.scissor.set(0, band[0], into.width, band[1] - band[0]);
    try { renderer.setRenderTarget(into); if (!last) into.samples = 0; through(camera, () => renderer.render(scene, camera)); }
    finally { into.samples = samples; into.scissorTest = false; camera.layers.mask = mask; renderer.autoClear = autoClear; materialSet.time.value = clock; renderer.setRenderTarget(null); }
    return { ...renderer.info.render };
  }
  function fullScreen(shader, camera, into = null, band = null) {
    quad.material = shader; if (band) { into.scissorTest = true; into.scissor.set(0, band[0], into.width, band[1] - band[0]); }
    const { autoClear } = renderer; renderer.autoClear = !band; renderer.setRenderTarget(into); renderer.render(quad, camera); renderer.setRenderTarget(null); renderer.autoClear = autoClear; if (band) into.scissorTest = false;
  }
  /** Marks every dot of a kept picture as untouched. */
  function mark(into, alpha = UNTOUCHED) {
    const gl = renderer.getContext(); renderer.setRenderTarget(into); renderer.state.buffers.color.setClear(0, 0, 0, alpha);
    gl.colorMask(false, false, false, true); gl.clear(gl.COLOR_BUFFER_BIT); gl.colorMask(true, true, true, true); renderer.setRenderTarget(null);
  }
  const copy = (from, to, ...place) => { renderer.copyTextureToTexture(from.texture, to.texture, ...place); renderer.copyTextureToTexture(from.depthTexture, to.depthTexture, ...place); };
  /** A net of corners over a picture, each MESH dots from the next. */
  function net(w, h) {
    const cols = Math.ceil(w / MESH), rows = Math.ceil(h / MESH), key = `${cols}/${rows}`; let geometry = nets.get(key); if (geometry) return geometry;
    if (nets.size > 3) { const [old] = nets.keys(); nets.get(old).dispose(); nets.delete(old); }
    const position = new Float32Array((cols + 1) * (rows + 1) * 3), index = new Uint32Array(cols * rows * 6); let at = 0;
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++, at += 3) { position[at] = i / cols; position[at + 1] = j / rows; }
    at = 0; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++, at += 6) { const a = j * (cols + 1) + i, b = a + cols + 1; index.set([a, a + 1, b, b, a + 1, b + 1], at); }
    geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.BufferAttribute(position, 3)); geometry.setIndex(new THREE.BufferAttribute(index, 1)); nets.set(key, geometry); return geometry;
  }
  /** Lays the picture `from`, drawn for `view`, into `live` as the present view has it; a `rough` one only where the kept town does not reach. */
  function lay(view, from, camera, rough = false) {
    const u = laying.uniforms, { autoClear } = renderer; u.keptImage.value = from.texture; u.keptDepth.value = from.depthTexture; u.rough.value = rough; if (rough) u.toBetter.value.multiplyMatrices(kept.to, view.back); u.pixel.value.set(1 / live.width, 1 / live.height); u.grain.value.set(1 / from.width, 1 / from.height); u.toHere.value.multiplyMatrices(here, view.back); sheet.geometry = net(from.width, from.height);
    renderer.autoClear = false; renderer.setRenderTarget(live); renderer.render(sheet, camera); renderer.setRenderTarget(null); renderer.autoClear = autoClear;
  }
  /** Puts the still town on its layer and shares it out over `count` more: the ground last, for most of it is hidden by then. */
  function tag({ landscape, country }, count = 1) {
    const solid = [], ground = [];
    for (const part of [landscape, country]) for (const child of part?.group.children ?? []) child.traverse(o => { if (MOVING.test(o.name)) { o.layers.set(0); return; } o.layers.set(STILL); if (o.isMesh || o.isLine) (GROUND.test(o.name) || o.material.transparent ? ground : solid).push(o); });
    const weight = o => 2500 + (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1), shares = Array.from({ length: Math.min(MOST_SHARES, Math.max(1, count)) }, () => 0);
    for (const [w, o] of solid.map(o => [weight(o), o]).sort((a, b) => b[0] - a[0])) { let k = 0; for (let i = 1; i < shares.length; i++) if (shares[i] < shares[k]) k = i; shares[k] += w; o.layers.enable(SHARES + k); }
    for (const o of ground) o.layers.enable(SHARES + shares.length);
    return shares.length;
  }
  /** Has a picture that will be kept remember the light it is drawn under. */
  const lightFor = (view, host) => { view.light = host.lightNow(); view.falls = falling(view.light, host.budget === 'economy'); };
  /** The still town for a view, as a list of shares to be drawn one after another into `frame`, and then taken over. */
  function begin(host, camera, { focus, radius }, w, h, change, slices) {
    const left = Math.ceil(w * MARGIN), low = Math.ceil(h * MARGIN), W = w + 2 * left, H = h + 2 * low, view = Object.assign(widen(next, camera, w / W, h / H), { afoot: false, w, h, left, low }); view.focus.copy(focus); lightFor(view, host);
    sized(frame, W, H); sized(nextLit, W, H); host.prepareView(view.camera); centred(view.camera, samplesOf(frame.samples), W, H);
    const groups = tag(host, Math.max(1, Math.round(slices * .5))), strips = Math.max(1, Math.round(slices * .32)), measures = Math.max(1, Math.round(slices * .18)), steps = []; let cost = null; const add = c => { cost = sum(cost, c); };
    steps.push(() => castShadows(host.scene, host.sun, view.focus, radius, { lag: change === 0 ? SERVES : 0, spare: 1.3, layer: STILL }));
    for (let g = 0; g < groups; g++) steps.push(() => add(layer(host, view.camera, frame, SHARES + g, { first: !g, last: false })));
    bands(H, strips).forEach((band, i) => steps.push(() => {
      const ground = layer(host, view.camera, frame, SHARES + groups, { last: strips < 2, band: strips > 1 ? band : null }); if (!i) add(ground);
      // A strip limits the smoothing of the whole as well: the last is followed by an empty share without one.
      if (strips > 1 && i === strips - 1) layer(host, view.camera, frame, NOTHING);
    }));
    bands(H, measures).forEach(band => steps.push(() => { from(view.camera, frame, w / W); fullScreen(measuring, view.camera, nextLit, measures > 1 ? band : null); }));
    return { view, steps, at: 0, finish() { take(W, H); stats = cost; } };
  }
  /** Takes over the town just drawn into `frame`, with its measurements, as the kept one. */
  function take(W, H) {
    sized(still, W, H); copy(frame, still); mark(still); [lit, nextLit] = [nextLit, lit]; uniforms.litMap.value = lit.texture; [kept, next] = [next, kept]; keptAt = performance.now(); valid = true; towns++;
  }
  /** All round the view in little, for the edges of one that is moved faster than the town can be drawn. */
  function beginWide(host, camera, slices) {
    const aspect = camera.aspect || 1.6, W = aspect > 1 ? WIDE : Math.round(WIDE * aspect), H = Math.round(W / aspect); lightFor(widen(broad, camera, 1 / BROAD, 1 / BROAD), host); sized(wide, W, H); wideReady = false;
    const groups = tag(host, Math.max(1, Math.round(slices * .6))), whole = run => { host.landscape?.overview?.(true); try { run(); } finally { host.landscape?.overview?.(false); } };
    return { wide: true, view: broad, at: 0, steps: [...Array.from({ length: groups }, (_, g) => () => whole(() => layer(host, broad.camera, wide, SHARES + g, { first: !g, last: false }))), () => whole(() => layer(host, broad.camera, wide, SHARES + groups))], finish() { mark(wide, LITTLE); wideReady = true; wideAt = performance.now(); } };
  }
  /** How well the kept picture serves the present view: the share of it that it covers, and how much coarser its dots are now. */
  function serves(camera, focus) {
    let covered = 0; const n = 4, eyes = camera.position;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      aim.set(i / n * 2 - 1, j / n * 2 - 1, .5).unproject(camera).sub(eyes); const down = eyes.y - focus.y, far = aim.y < -1e-4 && down > 0 ? Math.min(900, down / -aim.y * aim.length()) : 900;
      aim.normalize().multiplyScalar(far).add(eyes).applyMatrix4(kept.to); if (Math.abs(aim.x) <= 1 && Math.abs(aim.y) <= 1 && aim.z < 1) covered++;
    }
    return { covered: covered / (n + 1) ** 2, scale: kept.camera.position.distanceTo(focus) / Math.max(1e-3, eyes.distanceTo(focus)) };
  }
  /** What the last pass, and the measuring one, need to know of the camera a picture was drawn with; `share`: how much of its breadth is the view's own. */
  function from(camera, picture, share = 1) {
    uniforms.eye.value.copy(camera.position); uniforms.wide.value = .62 * lens * share; uniforms.toWorld.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); uniforms.toClip.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    uniforms.imageMap.value = picture.texture; uniforms.depthMap.value = picture.depthTexture; uniforms.pixel.value.set(1 / picture.width, 1 / picture.height);
  }
  /** The sky of the hour, the date and the weather, as numbers for every shader that asks. */
  function setSky(host) {
    const { world } = host, latitude = latitudeOf(world), phase = host.lightPhase() ?? phaseOfHourAngle(latitude, world.day, AFTERNOON), weather = skyOf(world), light = host.hourLight, key = `${latitude}/${world.day}/${Math.round(phase * 4800)}/${weather}/${light.beam.toFixed(3)}`;
    if (key !== skyKey) {
      skyKey = key; const hour = skyAt(latitude, world.day, phase, moonOf(world)), colours = skyColours(hour, weather); sky = { hour, colours };
      uniforms.sunDir.value.set(...hour.sun).normalize(); uniforms.moonDir.value.set(...(hour.moon?.direction ?? [0, -1, 0])).normalize();
      for (const name of ['zenith', 'horizon', 'glow', 'cloudLit', 'cloudShade', 'discColor']) uniforms[name].value.set(...colours[name]);
      uniforms.discColor.value.multiplyScalar(colours.sunlight); uniforms.grade.value.set(...light.grade); uniforms.share.value.set(...light.share);
      uniforms.night.value = hour.night; uniforms.warmth.value = 1 - hour.night; uniforms.low.value = hour.low; uniforms.sunlight.value = light.beam; uniforms.cloudCover.value = colours.cover;
      uniforms.groundClouds.value = light.cloudiness; uniforms.moonGlow.value = hour.night * (hour.moon && hour.moon.elevation > -1 ? hour.moon.illumination : 0);
      // The sky of the year, turned to the hour: the same rotation places the stars and the Milky Way.
      const toSky = skyMatrix(campaignYear(world), latitude, siderealTime(world.day, hour.hourAngle)), pole = galacticPole();
      uniforms.galaxy.value.set(toSky[0] * pole[0] + toSky[1] * pole[1] + toSky[2] * pole[2], toSky[3] * pole[0] + toSky[4] * pole[1] + toSky[5] * pole[2], toSky[6] * pole[0] + toSky[7] * pole[1] + toSky[8] * pole[2]);
      starUniforms.toSky.value.fromArray(toSky).transpose(); starUniforms.strength.value = hour.night * (1 - .2 * (hour.moon && hour.moon.elevation > 0 ? hour.moon.illumination : 0));
      moon.visible = !!hour.moon && hour.moon.elevation > -1.5; moonUniforms.strength.value = mix(.4, .72, hour.night);
    }
    // Water is finished with the rest of the ground, so what it mirrors is given to it that much brighter.
    const open = uniforms.open.value = opening(light.strength, host.walk ? 0 : host.span, !!host.walk) * (host.brightness ?? 1), given = look.copy(uniforms.grade.value).multiply(uniforms.share.value).multiplyScalar(open).toArray(), undone = given.map(g => 1 / g);
    uniforms.outland.value.set(.13 * given[0] * hourTint.value.r, .145 * given[1] * hourTint.value.g, .062 * given[2] * hourTint.value.b);
    for (const [to, name] of [[airLight.airZenith, 'zenith'], [airLight.airHorizon, 'horizon']]) to.value.copy(uniforms[name].value).multiply(look.fromArray(undone));
    airLight.airSun.value.copy(sky.hour.night > .5 ? uniforms.moonDir.value : uniforms.sunDir.value);
    airLight.airBeam.value.set(...(sky.hour.night > .5 ? [.5, .62, 1] : mix3([1.5, 1.42, 1.25], [2.3, 1.25, .55], sky.hour.low))).multiplyScalar((sky.hour.night > .5 ? .35 * uniforms.moonGlow.value : sky.colours.sunlight));
    return sky;
  }
  /** Everything of a picture that does not depend on how it is put together: hour and weather, the air between, the season's rim. */
  function setAir(host, camera, focus, reach) {
    const { hour, colours } = setSky(host), { world, photoMode = false } = host, afoot = !!host.walk;
    lens = 1 / Math.tan(camera.fov * Math.PI / 360); uniforms.afoot.value = afoot ? 1 : 0; uniforms.time.value = host.animationTime ?? 0; uniforms.shadowReach.value = reach; uniforms.close.value = 1 - smooth(10, 28, host.span ?? 1);
    uniforms.ground.value = host.ground(camera.position.x, camera.position.z); uniforms.forged.value = host.materialSet.forge?.value ? 1 : 0;
    // Livy 41.27: in 174 BCE the censors first had streets laid with fitted stone in the city, and with gravel outside it.
    uniforms.blocks.value = campaignYear(world) >= -174 ? 1 : 0;
    // In the street wet air closes the view; from above one looks down through less of it the higher one stands.
    uniforms.haze.value = CLEAR + (colours.haze - CLEAR) * (afoot ? 1 : Math.min(1, 24 / Math.max(1, camera.position.distanceTo(focus))));
    uniforms.mist.value.set(colours.mist * (afoot ? 1 : .55), 1.3 + .5 * hour.low, 0);
    uniforms.fires.value.forEach((f, i) => { const s = host.smokes?.[i]; f.set(...(s ?? [0, 0]), s ? 1 - .12 * i : 0); });
    uniforms.rim.value.fromArray(RIM[photoMode ? 4 : Math.floor((world.day % 360 + 360) % 360 / 90)]); uniforms.veil.value.fromArray(VEILS[photoMode ? 'fair' : skyOf(world)] ?? VEILS.fair);
    setWeather(uniforms, camera, host.air, host.drift);
    const breeze = uniforms.wind.value;
    airLight.seaWind.value.set(breeze.x,breeze.y,uniforms.wet.value);
  }
  /** What was kept is shown under the light of this moment, until it is drawn anew. */
  function relight(host) {
    const now = falling(host.lightNow(), host.budget === 'economy');
    for (const [to, { falls }] of [[uniforms.relit, kept], [uniforms.relitLittle, broad]]) if (falls) to.value.fromArray(now.map((v, i) => deep || uniforms.kept.value ? v / Math.max(1e-3, falls[i]) : 1));
  }
  /** Finishes `picture`, drawn through `camera`, onto the canvas: light and air, then stars, moon and lamps. */
  function finish(host, camera, picture, w, h, keep = false, reuse = false) {
    present(); from(camera, picture); uniforms.stretched.value = picture.width < w ? 1 : 0; fullScreen(reuse ? reshow : material, camera);
    if (keep) { fitScreen(w, h); renderer.copyFramebufferToTexture(shownMap); }
    uniforms.pixel.value.set(1 / w, 1 / h);
    const { autoClear } = renderer, { lamps = null, hourLight = null } = host; renderer.autoClear = false;
    try {
      camera.getWorldDirection(look);
      if (Math.asin(clamp(look.y, -1, 1)) + camera.fov * Math.PI / 360 > -.02) { setStars(campaignYear(host.world), host.budget !== 'economy'); starUniforms.size.value = Math.max(1.8, h / 430); if (starUniforms.strength.value > .02 || moon.visible) renderer.render(heavens, camera); }
      if (lamps?.count && hourLight?.lamps > .01) { lamps.uniforms.strength.value = hourLight.lamps * (host.walk ? 1.25 : 1); lamps.uniforms.time.value = uniforms.time.value; lamps.uniforms.depthMap.value = picture.depthTexture; lamps.uniforms.pixel.value.set(1 / w, 1 / h); lamps.uniforms.bias.value = 2e-6; renderer.render(lamps.scene, camera); }
    } finally { renderer.autoClear = autoClear; }
  }
  /** The shadows of all that moves, under the sun of the last `castShadows`, where the level has them and the sun is out. */
  function castMovers(scene, afoot) {
    const on = (afoot || level.movers > 0) && uniforms.sunlight.value > .2; if (on) shadows(scene, movers, 0); uniforms.moverBias.value = on ? cast.radius * 3.2 / (movers.width * sunView.far) : 0;
  }
  /** Draws what moves into `picture` and finishes it. */
  function moving(host, camera, picture, w, h, afoot, keep = false) {
    castMovers(host.scene, afoot); const draw = () => layer(host, camera, picture, 0), cost = deep || !uniforms.kept.value ? draw() : host.underLight(kept.light, draw); uniforms.toKept.value.copy(kept.to); relight(host); finish(host, camera, picture, w, h, keep); return sum(stats, cost);
  }
  return {
    sunView, uniforms, get sky() { return sky; },
    /** How often the whole town has been drawn, and whether it is being drawn now. */
    get towns() { return towns; }, get busy() { return !!job; },
    /** Forgets the kept town: another place is to be shown, and nothing of this one may be seen in it. */
    forget() { frozen = null; valid = wideReady = false; job = null; shownAt = -Infinity; cast.at = -Infinity; drawn = false; },
    /** After the chip was taken away and given back: the targets come into being again, empty, and nothing in them is taken for a picture. */
    restore() { for (const t of [frame, still, wide, live, coarse, lit, nextLit, sun, movers]) sized(t, t.width, t.height); this.forget(); },
    /** Sets the lighting to a level of pace.js; `smoothing` is its number of samples for the view in hand. The kept town is shown until the new one is there. */
    tune(to, smoothing) {
      if (frame.samples !== smoothing) { frame.dispose(); frame.samples = smoothing; renderer.initRenderTarget(frame); job = null; }
      if (level === to) return; const both = !!level?.kept && to.kept; valid &&= both; wideReady &&= both; level = to; job = null; cast.at = -Infinity;
      sized(sun, to.sun, to.sun); sized(movers, to.movers || MOVERS, to.movers || MOVERS); uniforms.texel.value = 1 / to.sun; uniforms.moverTexel.value = 1 / movers.width; uniforms.mirror.value = to.mirror * 1.9;
      if (!to.kept) for (const t of [still, wide, live, coarse, lit, nextLit]) sized(t, 1, 1);
    },
    /** Links the passes that every picture needs, while nothing waits for them. */
    prime(camera) {
      const before = renderer.getRenderTarget(), jobs = [], link = (into, object, eye = camera) => { renderer.setRenderTarget(into); jobs.push(renderer.compileAsync(object, eye)); };
      try {
        quad.material = material; link(null, quad); link(null, heavens); link(null, new THREE.Points(quad.geometry, starMaterial));
        if (level.kept) { link(lit, new THREE.Mesh(quad.geometry, measuring)); link(live, sheet); }
        const plain = new THREE.Mesh(quad.geometry, depth); plain.add(new THREE.InstancedMesh(quad.geometry, depth, 1)); link(sun, plain, sunView);
      } finally { renderer.setRenderTarget(before); }
      return Promise.all(jobs);
    },
    /** Links what `objects` are drawn with, for the target that the town is drawn into. */
    compile(objects, scene, camera) {
      const before = renderer.getRenderTarget(); try { renderer.setRenderTarget(frame); return renderer.compileAsync(objects, camera, scene); } finally { renderer.setRenderTarget(before); }
    },
    /**
     * One picture. `focus` and `radius` say where shadows are wanted, `reach` how far they are followed. `change`: 2 when the
     * town is no longer as it was drawn, 1 when only its light or season has moved on, 0 when nothing but the figures did.
     * `whole` draws everything there is, for a picture to keep; `paced` lets the town be drawn share by share, over several
     * pictures; `visible(eye, run)` leaves out what an eye cannot see; `size` is what the canvas will have, and `ready` is called
     * when it is about to be drawn on. Answers with `stats`, its cost; its `kind`: a 'picture'
     * of what moves, with a 'share' of the town (`slice` of them, `done` if the last), a 'whole' town, or an 'other' that says
     * nothing of the chip; `shown`, whether there is a new picture; `taken`, whether the change is being seen to; `owed`,
     * whether another must follow.
     */
    draw(host, camera, { focus, radius, reach = radius * 1.7, change = 2, whole = false, paced = false, visible = plainly, size = null, ready = () => {} }) {
      const { scene, sun: light, pace, lively = false } = host, afoot = !!host.walk, now = performance.now(), view = { focus, radius }; through = visible; present = ready;
      const { x: w, y: h } = size ? dimensions.set(size.w, size.h) : renderer.getDrawingBufferSize(dimensions); setAir(host, camera, focus, reach); uniforms.kept.value = uniforms.shown.value = 0;
      here.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); const moved = !here.equals(seen); seen.copy(here); if (moved && drawn) movedAt = now; drawn = true; const resting = now - movedAt >= SETTLE;
      const previous = frozen;
      frozen = null;
      if (!level.kept || whole) {
        if (!afoot) host.prepareView(camera); tag(host); job = null; sized(frame, w, h); uniforms.moverBias.value = 0;
        castShadows(scene, light, focus, radius); stats = layer(host, camera, frame, null, { first: true }); finish(host, camera, frame, w, h); towns++;
        return { stats, kind: whole ? 'other' : 'whole', shown: true, taken: true, owed: false };
      }
      sized(live, w, h); const same = valid && kept.afoot === afoot && kept.w === w && kept.h === h && kept.base.equals(here), late = change === 1 && now - keptAt > pace.lag;
      if (afoot) {
        const fresh = change === 2 || !same || late; job = null; if (fresh) { tag(host); castShadows(scene, light, focus, radius, { lag: change === 2 && !moved ? 0 : SERVES, spare: 1.3, layer: STILL }); }
        // A view that goes with the walker is of no use a moment later: it is drawn and not kept.
        if (fresh && !resting) stats = layer(host, camera, live, STILL, { first: true });
        else {
          if (fresh) {
            Object.assign(widen(next, camera), { afoot, w, h, left: 0, low: 0 }).focus.copy(focus); lightFor(next, host); sized(frame, w, h); sized(nextLit, w, h);
            stats = layer(host, centred(next.camera, samplesOf(frame.samples), w, h), frame, STILL, { first: true }); from(camera, frame); fullScreen(measuring, camera, nextLit); take(w, h);
          }
          copy(still, live); uniforms.kept.value = 1;
        }
        return { stats: moving(host, camera, live, w, h, true), kind: 'picture', shown: true, taken: true, owed: !resting };
      }
      const swing = valid ? swung(kept.camera, camera) : Infinity, { covered, scale } = valid && !same ? serves(camera, focus) : { covered: 1, scale: 1 };
      // The kept picture is of no use to a view swung far round, gone somewhere else, or come so near at one leap that its dots would stand there as tiles: that one is drawn at once, coarsely, until it comes to rest.
      const useless = !valid || kept.afoot || swing > SPUN || covered < .3 || scale > TILES, turning = useless && !resting && paced;
      // Whether the town must be drawn again: it has changed, or this view of it is a poor one and at rest, or a very poor one.
      const stale = change === 2 || useless || !same && (resting || covered < .8 || scale > 1.7 || scale < .45 || swing > SWUNG) || late;
      if (wideReady && swung(broad.camera, camera) > SPUN) wideReady = false;
      if (job && (turning || (job.wide ? stale : change === 2 || swung(job.view.camera, camera) > SPUN))) job = null;
      const taken = stale && !job && !turning;
      if (taken) job = begin(host, camera, view, w, h, change === 2 || useless ? 2 : change, paced ? pace.slices : 1);
      else if (!job && paced && !wideReady && resting && valid && now - Math.max(keptAt, wideAt) > 400) job = beginWide(host, camera, Math.max(2, Math.ceil(pace.slices * .6)));
      let slice = 0, done = false, served = same;
      if (job) {
        // Nothing to show yet, or nothing else to do: the shares follow each other more quickly.
        turn = !turn; let turns = !paced ? job.steps.length : !resting && !useless && turn ? 0 : useless ? Math.max(1, Math.ceil(job.steps.length / 6)) : 1;
        const first = job.at, town = !job.wide; host.underLight(job.view.light, () => { while (turns-- > 0 && job.at < job.steps.length) job.steps[job.at++](); });
        slice = job.at === first ? 0 : town ? job.at - first : -1; if (job.at >= job.steps.length) { job.finish(); done = town; job = null; if (done) served = kept.base.equals(here); }
      }
      const kind = !paced || turning || slice < 0 ? 'other' : slice ? 'share' : 'picture';
      if (!turning && (useless && !done || job && !moved && !lively)) return { stats, kind, slice, done, shown: false, taken, owed: true };
      if (turning) {
        host.prepareView(camera); tag(host); sized(coarse, Math.ceil(w * level.glide), Math.ceil(h * level.glide)); castShadows(scene, light, focus, radius, { lag: SERVES, spare: 1.3, layer: STILL });
        stats = layer(host, camera, coarse, STILL, { first: true }); return { stats: moving(host, camera, coarse, w, h, false), kind, shown: true, taken: true, owed: true };
      }
      // A dirty map includes even a hover, a moving figure, an overlay change or a newly decoded image.
      // Keep only settled views. Moving the eye, changing the light, resizing or leaving the map invalidates it.
      // Animation frames are already scheduled only for dirty pictures. Avoid the copy there and during a siege.
      const fixed = !paced && served && !lively && (host.paused || host.reducedMotion) && resting &&
        !job && !host.feedbackUntil && !host.battlefield?.live;
      if (fixed && !host.dirty && !change && !moved && !done && previous?.sky === skyKey && previous.time === host.animationTime &&
          previous.photo === host.photoMode && previous.level === level && previous.air === host.air) {
        frozen = previous;
        finish(host, camera, live, w, h, false, true);
        return { stats: previous.stats, kind, slice, done, shown: true, taken, owed: false };
      }
      // Dot for dot where nothing has moved; else laid out as the present view has it, over the neighbourhood in little.
      if (served) { region.min.set(kept.left, kept.low); region.max.set(kept.left + w, kept.low + h); copy(still, live, region, corner); }
      else { renderer.setRenderTarget(live); renderer.clear(); renderer.setRenderTarget(null); lay(kept, still, camera); if (wideReady) lay(broad, wide, camera, true); }
      uniforms.kept.value = 1;
      // While nothing but figures moves, the finished town is kept as well, with the colours the eye sees; clouds drift by a dot or two before it is made anew.
      const calm = deep && paced && resting && served && lively && !(uniforms.wet.value > 0 && host.span < 30); if (!calm || done) shownAt = -Infinity;
      if (calm) {
        if (now - shownAt > FRESH) {
          fitScreen(w, h);
          uniforms.moverBias.value = 0; uniforms.shown.value = -1; uniforms.toKept.value.copy(kept.to); relight(host); present(); from(camera, live); uniforms.stretched.value = 0; fullScreen(material, camera); renderer.copyFramebufferToTexture(shownMap); shownAt = now;
        }
        uniforms.shown.value = 1;
      }
      const cost = moving(host, camera, live, w, h, false, fixed);
      if (fixed) frozen = { sky: skyKey, time: host.animationTime, photo: host.photoMode, level, air: host.air, stats: cost };
      return { stats: cost, kind, slice, done, shown: true, taken, owed: !!job || !resting || !wideReady && paced };
    },
    dispose() {
      for (const t of [frame, still, wide, live, coarse, lit, nextLit, sun, movers, shownMap, uniforms.cloudMap.value, uniforms.footingMap.value, depth, material, reshow, measuring, laying, quad.geometry, starMaterial, moonMaterial, ...nets.values()]) t.dispose(); stars?.geometry.dispose();
    }
  };
}
