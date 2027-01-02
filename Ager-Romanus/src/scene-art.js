// MIT renderer code. Independently implemented shaders; art data CC BY-SA 3.0.
import {vessel} from './market-ware.js';
import {sunDirection,underHour} from './hour-tint.js';
import * as THREE from 'three';
import {models,numbers,textures as encodedTextures} from './art-models.js';
import {sampleMap} from './portrait-mesh.js';
import {weathered} from './art-palette.js';
import {TERRAIN} from './terrain-media.js';
import {CITY_MEDIA} from './city-media.js';
import {createCityArt,townGroundMap} from './city-art.js';
import {forgeGround,houseColours,setBedrock} from './forge.js';
import {hasDesign,houseShape,houseOf,compactHouse,houseSurface,madeOf,wallBlock} from './domus.js';
import {STREET_MEDIA} from './street-media.js';
import {workShape,compactWork} from './works.js';
import {waysideDraw} from './wayside.js';
import {thingShape,plainWork} from './scene-happenings.js';
import {colourHouses,waysOf} from './building-ways.js';
import {textureImage} from './texture-image.js';
import {snowLine} from './scene-model.js';
import {inTurns} from './scene-preparation.js';

// Original actor shells fit .88 parcels. Keep roofs inside .96 after scaling;
// height distinguishes the public storehouse without inventing occupied land.
export function artScaleFor(visual){return {x:1.08,y:visual==='granary'?1.42:1.06,z:1.08};}
const REGIONAL_MODELS={
 // The converted B actor is a roof and trim without its wall mesh.
 hellenic:{housing:['hele_house_a'],granary:'hele_storehouse',workshop:'hele_workshop'},
 punic:{housing:['kart_house_01','kart_house_02'],granary:'kart_storehouse',workshop:'kart_workshop'},
 gallic:{housing:['gaul_house_a','gaul_house_b'],granary:'gaul_storehouse_a',workshop:'gaul_workshop'},
 iberian:{housing:['iber_house_1','iber_house_2'],granary:'iber_storehouse',workshop:'iber_siege_workshop_struct1'}
};
const ROMAN_HOUSES=['roman_house_a','roman_house_b','roman_house_c','roman_house_d'];
export function artModelFor(visual,id=0,culture='italic'){
 const local=REGIONAL_MODELS[culture];
 if(visual==='housing'){const houses=local?.housing??ROMAN_HOUSES;return houses[Math.abs(id|0)%houses.length];}
 if(local&&visual==='smithy')return local.workshop;
 if(local?.[visual])return local[visual];
 // The Roman storehouse of the set is a builder's yard, with a treadwheel crane, cut stone and timber: the granary is built of its own parts.
 switch(visual){case 'farm':return 'rome_fc';case 'workshop':case 'smithy':return 'rome_workshop';default:return null;}
}
const vertex=`uniform vec3 sunDirection;varying vec2 atlasUV;varying vec2 contactUV;varying vec3 worldPoint;varying float daylight;
attribute vec2 uv1;
void main(){atlasUV=uv;contactUV=uv1;vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
 mat3 im=mat3(instanceMatrix);n/=vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2]));n=im*n;p=instanceMatrix*p;
#endif
n=normalize(mat3(modelMatrix)*n);daylight=.72+.5*max(0.,dot(n,sunDirection));worldPoint=(modelMatrix*p).xyz;gl_Position=projectionMatrix*modelViewMatrix*p;}`;
// The large atlas establishes the colour of the walls, doors and roof. A second
// layer carries pits and tool marks close up. Fade it before the mip levels blur.
const relief=`
uniform sampler2D lime;
uniform sampler2D oak;
vec3 patina(vec3 pigment,vec2 coord){
 vec2 uv=coord*24.;
 float coverage=1.-smoothstep(.006,.055,length(fwidth(uv)));
 float dark=1.-smoothstep(.045,.23,dot(pigment,vec3(.3,.58,.12)));
 float stone=texture2D(lime,uv).g;
 float timber=texture2D(oak,uv*.5).r;
 float relief=mix((stone-.57)*.79,(timber-.26)*.82,dark);
 return pigment*(1.+coverage*clamp(relief,-.32,.29));
}`;
const fragment=relief+`uniform vec3 roofTint,wallTint;uniform sampler2D atlasMap;uniform sampler2D aoMap;uniform vec3 tint;varying vec2 atlasUV;varying vec2 contactUV;varying float daylight;
void main(){vec3 color=texture2D(atlasMap,atlasUV).rgb*tint;float tile=smoothstep(.2,.4,(color.r-color.b)/max(.001,color.r));
 color=patina(color,atlasUV)*mix(wallTint,roofTint,tile);
 float ao=texture2D(aoMap,contactUV).r;gl_FragColor=vec4(color*daylight*mix(.28,1.,ao),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
let chance=null;
/** 256 by 256 numbers drawn once, for the noise of every kind of ground. */
function chanceMap(){
 if(chance)return chance;const data=new Uint8Array(65536);let n=2463534242;for(let i=0;i<data.length;i++){n^=n<<13;n^=n>>>17;n^=n<<5;data[i]=n>>>24;}
 chance=new THREE.DataTexture(data,256,256,THREE.RedFormat);chance.wrapS=chance.wrapT=THREE.RepeatWrapping;chance.magFilter=chance.minFilter=THREE.LinearFilter;chance.needsUpdate=true;return chance;
}
// Reuse the decoded image when a different town or a preview needs it.
// The GPU textures and the live uniforms remain private to each renderer.
// Weak references let the browser reclaim the atlas after the last user.
const decoded=new Map();
const quietLoader={load(url,done,_,failed,key){
 const cached=decoded.get(key)?.deref();
 if(cached){done(cached);return;}
 textureImage(url,'low').then(pixels=>{decoded.set(key,new WeakRef(pixels));done(pixels);},failed);
}};
export function createArtResources(quality,{onChange=()=>{},loadTextures=true,loader=null,culture='italic',ground=null,forge=null}={}){
 const geometries={},materials={},maps={},aoTextures={},errors=[];let disposed=false,loaded=0,pending=0;const jobs=[];
 const imageLoader=loader||(loadTextures?quietLoader:null),starts=[];
 // ImageLoader, rather than TextureLoader.load, keeps late completion from ever
 // mutating a disposed texture. No callback captures a world or a landscape.
 // A placeholder may already be uploaded when an image decodes. WebGL2 uses
 // immutable storage: dispose that GPU allocation BEFORE replacing dimensions.
 // Materials retain the same Texture object; the next dirty draw re-uploads it.
 // One texture per image and sampling: later requests (the city art's gravel court) share it.
 const textures=new Map();
 const load=(key,colorSpace=THREE.NoColorSpace,repeat=false)=>{
  const id=`${key}|${colorSpace}|${repeat}`;if(textures.has(id))return textures.get(id);
  const t=new THREE.Texture();textures.set(id,t);if(typeof document!=='undefined'){const c=document.createElement('canvas');c.width=c.height=2;const ctx=c.getContext('2d');ctx.fillStyle=key==='atlas'?'#cbb59a':key.startsWith('rome_')?'#ffffff':key==='common-land'?'#8d9166':'#b6a27b';ctx.fillRect(0,0,2,2);t.image=c;t.needsUpdate=true;}t.colorSpace=colorSpace;t.wrapS=t.wrapT=repeat?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;t.anisotropy=quality==='economy'?4:12;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;maps[key]=t;
  if(loadTextures){
   pending++;
   jobs.push(new Promise(resolve=>{
    const finish=(image,error)=>{
     pending--;
     if(disposed){resolve(false);return;}
     if(error)errors.push(key);else{t.dispose();t.image=image;t.needsUpdate=true;loaded++;}
     onChange();resolve(!error);
    };
    const start=()=>{
     if(disposed){finish(null,true);return;}
     try{imageLoader.load(TERRAIN[key]??CITY_MEDIA[key]??STREET_MEDIA[key]??encodedTextures[key],image=>finish(image,false),undefined,()=>finish(null,true),key);}
     catch{finish(null,true);}
    };
    if(imageLoader===quietLoader)starts.push(start);else start();
   }));
  }
  return t;
 };
 const lime=sampleMap(3),oak=sampleMap(4);
 textures.set('lime',lime); textures.set('oak',oak);
 const houseTints={lime:{value:lime},oak:{value:oak},wallTint:{value:new THREE.Vector3(1,1,1)},roofTint:{value:new THREE.Vector3(1,1,1)}};
 const localModels=Object.values(REGIONAL_MODELS[culture]??{}).flat();
 const availableModels=Object.keys(models).filter(name=>!models[name].atlas||localModels.includes(name));
 // Forged houses share one surface; their shapes are made when a parcel first asks for one.
 const colours=forge?.value?houseColours():null;
 const finish=loadTextures?{finishSheet:{value:load('masonry',THREE.SRGBColorSpace)}}:null;
 if(colours){materials.edifice=houseSurface(forge,colours,finish);geometries.wallblock=wallBlock();}else materials.edifice=plainWork(finish);
 for(const name of availableModels){
  if(colours&&hasDesign(name)){geometries[name]=houseShape(name);materials[name]=materials.edifice;continue;}
  const data=models[name],g=new THREE.BufferGeometry();for(const [key,text]of Object.entries(data.attributes))g.setAttribute(key,new THREE.BufferAttribute(numbers(text,Float32Array),key==='position'||key==='normal'?3:2));g.setIndex(new THREE.BufferAttribute(numbers(data.index,Uint16Array),1));g.computeBoundingBox();g.computeBoundingSphere();geometries[name]=g;
  const atlas=load(data.atlas??'atlas',THREE.SRGBColorSpace);
  const aoKey=name.replace('roman_','rome_'),ao=load(aoKey);ao.channel=1;aoTextures[aoKey]=ao;
  // The same weathering curve as the procedural buildings: `name~stage` shells for stages 0, 2, 3 and 4.
  for(const stage of [1,0,2,3,4]){const key=stage===1?name:`${name}~${stage}`,tint=weathered('#ffffff',stage,true);
   materials[key]=quality==='economy'?new THREE.ShaderMaterial({uniforms:{...houseTints,sunDirection,atlasMap:{value:atlas},aoMap:{value:ao},tint:{value:new THREE.Color(tint)}},vertexShader:vertex,fragmentShader:fragment,transparent:false})
    :new THREE.MeshStandardMaterial({map:atlas,aoMap:ao,aoMapIntensity:.9,roughness:.94,metalness:0,color:tint,transparent:false});
   // A place's building stone and roof clay: fired tile is picked out by its redness, the rest is wall.
   if(quality!=='economy'){materials[key].onBeforeCompile=shader=>{Object.assign(shader.uniforms,houseTints);shader.fragmentShader=relief+'uniform vec3 wallTint;uniform vec3 roofTint;\n'+shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n{float tile=smoothstep(.2,.4,(diffuseColor.r-diffuseColor.b)/max(diffuseColor.r,.001));diffuseColor.rgb=patina(diffuseColor.rgb,vMapUv)*mix(wallTint,roofTint,tile);}');};materials[key].customProgramCacheKey=()=>'ager-house';}}
 }
 const dirt=load('dirt',THREE.SRGBColorSpace,true),grass=load('common-land',THREE.SRGBColorSpace,true),farmland=load('farmland',THREE.SRGBColorSpace,true),gravel=load('glarea',THREE.SRGBColorSpace,true),setts=load('paving',THREE.SRGBColorSpace,true);
 const meadow=load('meadow',THREE.SRGBColorSpace,true),limestone=load('limestone',THREE.SRGBColorSpace,true);
 // Mirroring keeps out unrelated edge pixels in the mip chain. The sample locations are warped below.
 for(const t of [meadow,limestone,setts])t.wrapS=t.wrapT=THREE.MirroredRepeatWrapping;
 const regionalGrass=ground?load(ground,THREE.SRGBColorSpace,true):grass;
 // Ground map (city-art townGroundMap): red = building shade, green = trampled earth; redrawn per landscape.
 const shadeCanvas=typeof document!=='undefined'?document.createElement('canvas'):null,groundShade=new THREE.Texture(shadeCanvas);if(shadeCanvas){shadeCanvas.width=shadeCanvas.height=1;}groundShade.flipY=false;maps.groundShade=groundShade;
 const groundUniforms={meadow:{value:meadow},limestone:{value:limestone},chance:{value:chanceMap()},roadMap:{value:setts},gravelMap:{value:gravel},paved:{value:0},sunDirection,townShade:{value:groundShade},townSize:{value:new THREE.Vector2(1,1)},landTint:{value:new THREE.Vector3(1,1,1)},earthTone:{value:new THREE.Vector3(.57,.49,.375)},rockTone:{value:new THREE.Vector3(.8,.77,.69)},arid:{value:0},altRock:{value:new THREE.Vector2(50,60)},heightOf:{value:new THREE.Vector4(48,48,28,0)},snowline:{value:9000}};let latitude=42;
 // Terrain transitions use semantic neighbour boundaries, never random parcel
 // colours. The source bitmap is sampled in world space across tile edges.
 const terrainVertex=vertex.replace('attribute vec2 uv1;','attribute vec2 uv1;attribute vec4 edges;varying vec4 edgeMask;varying float slope;').replace('atlasUV=uv;','slope=1.-normal.y;edgeMask=edges;atlasUV=uv;');
 // Painterly Mediterranean ground: the 0 A.D. bitmap supplies grain detail only;
 // colour comes from seasonal palettes broken up by low-frequency value noise,
 // bare-earth patches and (in spring) scattered flowers. Presentation only.
 const season={value:0},snow={value:0},yearDay={value:0};
 const terrainGLSL=`vec4 tMix=vec4(0.);uniform sampler2D townShade;uniform vec2 townSize;uniform sampler2D surfaceMap;uniform sampler2D grassMap;uniform sampler2D regionalGrass;uniform float regionalBlend;
#ifdef LAND
float field=0.;varying vec2 vCover;
#else
uniform float field;
#endif
uniform float yearDay;varying float slope;
#ifdef LAND
float yearDay_=0.;
#else
#define yearDay_ yearDay
#endif
uniform float season;uniform float snow;uniform vec3 landTint;uniform vec3 earthTone;uniform vec3 rockTone;uniform float arid;uniform vec2 altRock;uniform vec4 heightOf;uniform float snowline;
uniform sampler2D roadMap,gravelMap,meadow,limestone;uniform float paved;float tPaving=0.;
float tAlt=0.,tHollow=0.,tRelief=0.;
float tHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
// One look into a square of chance numbers does the work of four; the ground asks some forty times for every dot.
uniform sampler2D chance;
float tNoise(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(chance,(i+f+.5)/256.,0.).r;}
float tFbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*tNoise(p);p=p*2.03+17.1;a*=.5;}return v;}
// Snow lies as high as it does in this latitude and month (snowline, in metres), within the map and beyond it; the height is that of the real mountain.
vec3 snowed(vec3 c,vec2 p,float open){
 vec2 off=p-heightOf.xy;float metres=heightOf.w+tAlt*heightOf.z*(1.+dot(off,off)/108900.);if(metres<snowline-420.)return c;
 float cold=smoothstep(-160.,260.,metres-snowline+520.*(tNoise(p*.09)-.5));
 return mix(c,vec3(.82,.86,.93)*(.75+.3*tNoise(p*.9)),cold*open*(1.-.6*smoothstep(.3,.7,slope*2.)));
}
vec3 terrainColor(vec2 p,vec4 edgeMask){
 vec2 f=fract(p+vec2(.0001));float border=min(min(mix(1.,f.x,edgeMask.x),mix(1.,1.-f.x,edgeMask.y)),min(mix(1.,f.y,edgeMask.z),mix(1.,1.-f.y,edgeMask.w)));float a=smoothstep(0.,.2,border);
 // Painted Mediterranean meadow, sampled twice (one copy rotated) to hide repetition, tinted by season;
 // trampled earth gathers round streets and yards, building shade from the ground map.
 vec3 turf=texture2D(grassMap,p*.30).rgb,echo=texture2D(grassMap,vec2(-p.y,p.x)*.17+.37).rgb;
 if(regionalBlend>0.)turf=mix(turf,texture2D(regionalGrass,p*.26).rgb,regionalBlend);
 float lum=dot(turf,vec3(.30,.59,.11));
 float macro=smoothstep(.15,.82,tFbm(p*.13)),micro=tFbm(p*1.25);
 // The Mediterranean year: the grass is green from the autumn rains to May, and straw from June until they come again.
 float parched=smoothstep(72.,128.,yearDay)*(1.-smoothstep(212.,262.,yearDay));
 vec3 tint=mix(mix(vec3(.73,1.01,.92),vec3(.84,.98,.98),smoothstep(262.,320.,yearDay)),vec3(1.24,1.06,.72),parched*(.62+.38*arid));
 vec3 ground=pow(max(vec3(.0001),mix(turf,echo,.19)),vec3(1./2.1))*tint*landTint*(.74+.40*macro);
 // Broad patches of cool clover among the sunlit grasses.
 float clover=smoothstep(.3,.69,micro*.38+tFbm(p*.46)*.62);
 ground*=mix(vec3(1.1,1.04,.97),vec3(.64,.83,.91),clover*(1.-arid));
 // Dry country shows its soil between the turf; the soil has the colour of the place.
 if(arid>0.)ground=mix(ground,earthTone*(.86+.5*pow(lum,.42)),arid*smoothstep(.38,.74,tFbm(p*.21+3.1)));
 vec4 local=texture2D(townShade,p/townSize);
#ifdef LAND
 local=vec4(0.);
#endif
 ground=mix(ground,earthTone*(.79+.67*pow(lum,.42)),local.g*(.64+.32*micro));
 // Derive exposed beds from actual steepness and elevation, so stone
 // bands cross parcel boundaries even at the edge of a plateau.
 float cliff=smoothstep(.035,.23,slope+.095*(tFbm(p*1.6)-.5));
 // Even the highest octave sum is below 1. No exposed high rock below this height.
 float high=0.;
 if(tAlt+.425>altRock.x)high=smoothstep(altRock.x,altRock.y,tAlt+.85*(tFbm(p*.37+5.3)-.5));
 float stone=max(high,cliff*(1.-local.g));
 float strata=tAlt*4.+.32*p.x+.21*p.y+1.5*tNoise(p*1.8)+.15*tNoise(p*12.);
 float cracks=1.-smoothstep(.015,.103+fwidth(strata),abs(fract(strata)-.5));
 float flank=.69+.35*micro+.21*tNoise(p*6.)-.135*cracks;
 ground=mix(ground,rockTone*flank,stone*.94);
 ground*=.96+.09*tNoise(p*28.);
 vec2 cell=floor(p*9.);float fl=tHash(cell);
 // Fine blades retain the colour of the local pasture, with individual straw and chlorophyll variation.
 // One parcel is about ten metres here. Fade on screen footprint to avoid a repeated pattern from a roof.
 float footprint=length(fwidth(p))*9.;
 float fineCover=1.-smoothstep(.001,.024,footprint/9.);
 vec2 warp=vec2(micro,macro)-.5;
 vec3 turfGrain=texture2D(meadow,p*3.97+.33*warp).rgb;
 float fibre=clamp(dot(turfGrain,vec3(.3,.6,.1))/.16,.16,2.7);
 float green=fineCover*(1.-stone)*(1.-local.g)*(1.-arid*.76);
 ground*=mix(vec3(1.),vec3(.66+.32*fibre)+.33*(turfGrain-vec3(.17,.165,.057)),green);
 // Expose rock on steep ground. Sample along the strata, including height so cliffs never stretch vertically.
 // At distance broader outcrops give the survey relief the same sedimentary structure.
 vec2 bed=vec2(dot(p,vec2(.784,-.62)),tAlt+dot(p,vec2(.19,.23)));
 vec3 chipsOfRock=texture2D(limestone,bed*1.8+warp*.2).rgb;
 vec3 ledges=texture2D(limestone,bed*.088+warp*.06).rgb;
 float strataLight=dot(mix(ledges,chipsOfRock,fineCover*.85),vec3(.88,1.58,.52));
 float rockGrain=clamp(strataLight,.28,1.65);
 ground*=mix(1.,.4+.6*rockGrain,stone);
 tRelief=(fibre-1.)*.00034*green+(rockGrain-1.)*.0025*stone;
 // Spring flowers cluster on undisturbed ground. A distant bloom is a dab of
 // colour, close up it has scalloped petals, a dark heart and a cast shadow.
 if(season<.5 && fl>.963 && footprint<.58){
  vec2 bud=fract(p*9.)-.5+.29*(vec2(tHash(cell+7.),tHash(cell+11.))-.5);
  // Near the eye a flower has its true size; the painted meadow shows it larger.
  bud*=mix(2.8,1.,smoothstep(.08,.25,footprint));float r=length(bud);
  float petals=fl>.989?5.:fl>.977?9.:4.;
  float edge=.19+.042*cos(petals*atan(bud.y,bud.x+.00001)+fl*147.);
  float aa=.018+footprint*.42;
  float bloom=(1.-smoothstep(.15,.58,footprint))*(1.-local.g)*(1.-stone);
  ground*=1.-.33*bloom*(1.-smoothstep(.06,.31,length(bud+vec2(.07,.08))));
  vec3 flower=fl>.989?vec3(.99,.81,.21):fl>.977?vec3(.99,.98,.89):vec3(.92,.24,.14);
  vec3 heart=fl>.977?vec3(.91,.55,.09):vec3(.21,.08,.04);
  ground=mix(ground,mix(heart,flower,smoothstep(.056-aa,.056+aa,r)),bloom*(1.-smoothstep(edge-aa,edge+aa,r)));
 }
 // Below the meadow, a broken band of dark silt and dry gravel.
 float waterline=tAlt+.026*(tNoise(p*8.)-.5)+.018*(micro-.5);
 vec3 bank=mix(vec3(.27,.233,.155),earthTone*1.25,smoothstep(-.015,.026,waterline));
 ground=mix(bank*(.74+.45*micro+.24*lum),ground,smoothstep(.021,.061,waterline));
 // Marsh: sedge and rushes over black mud, and water standing where the ground dips.
 float wet=clamp(edgeMask.x-2.,0.,1.);
 if(wet>0.){
  float reed=.35*tNoise(p*vec2(9.,4.))+.65*tNoise(p*vec2(47.,19.)),pool=smoothstep(.53,.6,tFbm(p*.8+11.)+.2*(wet-.8));
  vec3 sedge=mix(vec3(.27,.33,.17),vec3(.5,.51,.27),reed)*(.8+.4*micro)*mix(vec3(1.),vec3(1.22,1.06,.8),parched*.6);
  ground=mix(ground,mix(sedge,vec3(.2,.27,.29),pool),smoothstep(.2,.65,wet+.45*(micro-.5)));
 }
 // Thin damp fringe and mineral fragments at the high-water mark.
 float strand=(1.-smoothstep(.006,.028,abs(waterline-.018)))*(1.-local.g);
 ground*=mix(vec3(1.),vec3(.73,.8,.83),strand);
 float chips=GRAIN*smoothstep(.69,.91,fl)*(1.-smoothstep(.12,.33,length(fract(p*9.)-.5)));
 ground=mix(ground,rockTone,(1.-wet)*strand*chips*(1.-smoothstep(.15,.6,fwidth(p.x)*9.)));
 // Winter snow on a mountain town, lying in drifts and thinning on trodden ground.
 ground=mix(ground,vec3(.93,.94,.96)*(.92+.1*micro),snow*(1.-cliff*.7)*smoothstep(.25,.6,macro+.35*micro)*(1.-.75*local.g));
 // Only sand and tilled plots use a second surface. field is uniform per draw.
 vec3 base=pow(ground,vec3(2.1)), bare=base;
 if(field>0.){
 vec3 c=pow(texture2D(surfaceMap,p*.48).rgb,vec3(1./2.1))*vec3(1.02,.94,.8)*(.86+.28*macro);
 // Rows of stubble over tilled soil. Fade the grooves at distance.
 float row=p.x*8.+.19*tNoise(p*2.);
 float furrow=pow(abs(cos(3.14159*row)),6.);
 if(field>.5&&field<1.5){
  // The cereal year on the ground itself (day 0 is the first of March): winter wheat and emmer stand green
  // through spring, ripen to gold for the June harvest, lie as pale stubble through the summer, are ploughed
  // and sown in October and November, and show thin green over dark earth in winter (Varro 1.29-34; Columella 2.8).
  // Neighbouring strips run a few days apart, as different hands and soils did.
  float d=mod(yearDay_+13.*(tNoise(floor(p*.5)*1.7+2.3)-.5)+360.,360.);
  vec3 shoots=vec3(.57,.695,.44),green=vec3(.56,.74,.44),ripe=vec3(.97,.865,.66),stubble=vec3(1.03,.96,.78),plough=vec3(.61,.585,.52);
  vec3 tone=mix(shoots,green,smoothstep(0.,34.,d));
  tone=mix(tone,ripe,smoothstep(72.,108.,d));
  tone=mix(tone,stubble,smoothstep(122.,146.,d));
  tone=mix(tone,plough,smoothstep(204.,232.,d));
  tone=mix(tone,shoots,smoothstep(268.,330.,d));
  // Furrows read strongly on ploughed and stubble ground and are hidden under a standing crop.
  float standing=smoothstep(10.,40.,d)*(1.-smoothstep(118.,132.,d));
  // Each strip takes up moisture differently. Soil shows through where the shoots are thin.
  float seedbed=smoothstep(.18,.82,.36*macro+.64*micro);
  vec3 roots=mix(earthTone*vec3(.74,.72,.65),c*tone,.48+.49*seedbed);
  c=mix(roots,c*tone,standing*.71)*(1.-mix(.25,.085,standing)*furrow*(1.-smoothstep(.12,.48,fwidth(row))));
 }
 // palettes are authored as display colours; convert to linear light
 base=pow(mix(ground,c,min(field,1.)*a),vec3(2.1));
 }
 float dist=1.-local.b;
 float gravel=tNoise(p*57.);
 float wear=dist+.25*(micro-.5)+.21*(gravel-.5);
 float tracks=1.-smoothstep(.014,.078+fwidth(dist),abs(dist+.1*(gravel-.5)+.095*(micro-.5)-.32));
 float lane=1.-smoothstep(.52,.86,wear);
 // The road runs through the gate without changing width. The cross
 // section in local.b also describes where cart wheels have polished it.
 tPaving=paved*smoothstep(.58,.94,local.a+.09*(gravel-.5));
 vec3 road=texture2D(gravelMap,p).rgb;
 {
  road=mix(road,pow(earthTone,vec3(2.1)),.36);
  road*=vec3(1.,.93,.84)*(.77+.3*gravel+.18*micro-(.12+.14*micro)*tracks-.15*dist);
  // Rounded gravel accumulates outside the cart ruts. One offset stone per cell.
  vec2 grid=p*18.,id=floor(grid);
  float seed=tHash(id+32.);
  vec2 pebble=fract(grid)-.5+.4*(vec2(seed,tHash(id+41.))-.5);
  pebble.y*=1.35;
  float radius=.07+.14*seed;
  float amount=GRAIN*(1.-smoothstep(.12,.52,footprint*2.))*smoothstep(.43,.88,seed)*(1.-tracks);
  road*=1.-.42*amount*(1.-smoothstep(.06,.32,length(pebble+vec2(.06,.07))));
  vec3 chip=mix(road*.75,mix(road*1.45,rockTone*rockTone,.4),smoothstep(-radius,radius,pebble.y+.4*pebble.x));
  road=mix(road,chip,amount*(1.-smoothstep(radius-.04,radius+.04+footprint,length(pebble))));
 }
 if(paved>.5){
  // Fitted blocks darken between the crowns. Keep the ruts and local stone tint.
  vec3 blocks=texture2D(roadMap,p*3.04+.135*warp).rgb;
  vec3 slabs=blocks*vec3(1.44,1.67,2.02);
  float joint=smoothstep(.016,.096,dot(blocks,vec3(.3,.59,.11)));
  tRelief=mix(tRelief,.0024*joint+.00085*blocks.r,lane*tPaving);
  float dust=.06+.25*smoothstep(.31,.78,dist+.16*(micro-.5));
  slabs*=mix(vec3(1.),rockTone*1.28,.38)*(.85+.16*micro+.11*gravel-.085*tracks);
  road=mix(road,mix(slabs,earthTone*earthTone,dust),tPaving);
 }
 // Close ground grain in world coordinates. Fade before the projected
 // grain falls below a pixel, keeping distant roads free of shimmer.
 float nearGround=GRAIN*(1.-smoothstep(.08,.55,footprint*5.));
 float grit=tNoise(p*143.)-.5;
 float rake=tNoise(vec2(p.x+p.y,p.y-p.x)*68.)-.5;
 // Rain gathers in the wheel tracks and shallow patches, draining off
 // steep ground. Water uses alpha .15–.46. Leave that range clear.
 float worn=max(lane,smoothstep(.38,.75,local.g)*.85);
 float hollow=.8*micro+.13*gravel+.07*grit+.13*tracks;
 tHollow=worn*(.27+.73*smoothstep(.32,.68,hollow))*(1.-smoothstep(.003,.03,slope));
 tRelief*=(1.-snow)*(1.-lane*(1.-tPaving));
 tMix=vec4(lane,local.g,stone,min(field,1.)*a*step(field,1.5));
 vec3 whole=mix(mix(bare,base,smoothstep(.016,.067,waterline)),road,lane);
#ifndef LAND
 whole=snowed(whole,p,1.-.75*max(lane,local.g));
#endif
 return whole*(1.-local.r*.48)*(1.+nearGround*(.43*grit+.24*rake));
}
`;

// The country beyond the map: the plots of the surveyors' grid on level ground, vines and olives in their rows, and woods.
 const landGLSL=`uniform vec3 leafTone;
vec3 countryColor(vec2 p,float distance){
 // Twenty actus to a side: the centuria, bounded by its roads (limites), and within it strips of ploughland (Hyginus Gromaticus).
 vec2 square=floor(p/14.),within=fract(p/14.);float own=tHash(square+3.7);if(own>.5)within=within.yx;
 vec2 grid=within*vec2(5.,2.),plot=floor(grid),inside=fract(grid);float crop=tHash(plot+square*7.3+own),shade=tHash(plot*3.1+square*5.7);
 vec2 rim=min(inside,1.-inside)*vec2(2.8,7.);float line=min(rim.x,rim.y),aa=fwidth(p.x)+fwidth(p.y),bound=1.-smoothstep(.05,.12+aa,line);
 vec2 side=min(fract(p/14.),1.-fract(p/14.))*14.;// A road narrower than a pixel only tints it.
 float lane=(1.-smoothstep(.07,.2+aa,min(side.x,side.y)))*min(1.,.42/max(aa,.01));
 float ragged=tFbm(p*.55),worked=smoothstep(.42,.6,vCover.x+.3*(ragged-.5));
 field=crop<.56?worked:0.;
 float keep=yearDay;yearDay_=mod(yearDay+22.*(shade-.5)+360.,360.);
 vec3 c=terrainColor(p,vec4(0.));
 float summer=smoothstep(20.,60.,keep)*(1.-smoothstep(225.,262.,keep)),fine=1.-smoothstep(.12,.5,aa);
 vec3 soil=pow(earthTone*vec3(.98,1.,.98),vec3(2.1)),leaf=vec3(.075,.13,.035)*leafTone;
 if(crop>=.56&&crop<.72){ // Vines in rows, green from April to October
  float row=.5+.5*cos((own>.5?p.x:p.y)*17.);vec3 vines=mix(soil,mix(soil*.8,leaf*1.5,summer),mix(.45,smoothstep(.35,.75,row),fine));c=mix(c,vines,worked);
 }else if(crop>=.72&&crop<.86&&arid<.95){ // Olives set in a square, grey-green all the year over pale ground
  vec2 o=fract(p*1.15)-.5;float r=length(o),tree=1.-smoothstep(.2,.3+aa,r),fall=1.-smoothstep(.2,.32+aa,length(o-vec2(.12,.08)));
  vec3 grove=mix(mix(c,soil*1.15,.6),vec3(.03,.04,.02),fall*.5*fine);grove=mix(grove,vec3(.13,.155,.085)*leafTone,mix(.34,tree,fine));c=mix(c,grove,worked);
 }else if(crop<.56)c*=mix(1.,.86+.28*shade,worked);
 c=mix(c,leaf*.62,bound*worked*.62*min(1.,.8/max(aa,.01)));c=mix(c,mix(pow(earthTone*1.12,vec3(2.1)),leaf,.18),lane*worked*.62);
 // Woods, and the maquis of slopes: crowns packed together, darker in their gaps, turning in autumn where they are not evergreen.
 float crowns=tNoise(p*1.7)*.55+tNoise(p*4.1)*.45,wooded=smoothstep(.34,.62,vCover.y+.45*(tFbm(p*.31+4.)-.5));
 vec3 autumn=mix(vec3(1.),vec3(1.75,1.12,.62),smoothstep(205.,240.,keep)*(1.-smoothstep(285.,320.,keep))*.6*tNoise(p*.5+9.));
 vec3 canopy=mix(vec3(.022,.042,.014),vec3(.095,.14,.05),crowns)*leafTone*autumn*mix(1.,.82,season>2.5?1.:0.);
 c=mix(c,canopy,wooded*mix(.82,.94,smoothstep(30.,140.,distance)));
 return snowed(c,p,1.);
}
`;
 const terrainFragment=`#define GRAIN 1.
varying vec3 worldPoint;varying float daylight;varying vec4 edgeMask;
${terrainGLSL}void main(){tAlt=worldPoint.y;vec2 terrainAt=worldPoint.xz;{vec2 e=min(terrainAt,townSize-terrainAt);if(min(e.x,e.y)<2.7*tNoise(terrainAt*1.9)-.1&&tAlt>-.02)discard;}gl_FragColor=vec4(terrainColor(worldPoint.xz,edgeMask)*daylight,1.);gl_FragColor.a=1.-.45*tHollow;
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
 const surfaces=[['grass',grass],['wheat',farmland],['rock',dirt]];
 if(ground==='savanna')surfaces.push(['sand',load('savanna-sand',THREE.SRGBColorSpace,true)]);
 for(const [key,map]of surfaces){
  const uniforms={...groundUniforms,surfaceMap:{value:map},grassMap:{value:grass},regionalGrass:{value:regionalGrass},regionalBlend:{value:ground ? .67 : 0},field:{value:key==='wheat'?1:key==='sand'?2:0},season,snow,yearDay};
  if(quality==='economy'){materials[key]=new THREE.ShaderMaterial({uniforms,vertexShader:terrainVertex,fragmentShader:terrainFragment});continue;}
  // Full detail: physically lit and shadow-receiving, so buildings and trees
  // ground themselves with contact shadows.
  const m=new THREE.MeshStandardMaterial({roughness:.97,metalness:0,color:'#ffffff'});
  m.onBeforeCompile=shader=>{Object.assign(shader.uniforms,uniforms);
   const near=forge?.value?forgeGround:null;if(near)Object.assign(shader.uniforms,{forge,...near.uniforms});
   shader.vertexShader='attribute vec4 edges;varying vec4 edgeMask;varying float slope;varying vec3 terrainWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nslope=1.-normal.y;edgeMask=edges;terrainWorld=(modelMatrix*vec4(position,1.)).xyz;');
   shader.fragmentShader=`#define GRAIN ${near?'0.':'1.'}\nvarying vec4 edgeMask;varying vec3 terrainWorld;\n`+terrainGLSL+(near?.head??'')+shader.fragmentShader.replace('#include <map_fragment>','tAlt=terrainWorld.y;vec2 terrainAt=terrainWorld.xz;{vec2 e=min(terrainAt,townSize-terrainAt);if(min(e.x,e.y)<2.7*tNoise(terrainAt*1.9)-.1&&tAlt>-.02)discard;}diffuseColor.rgb=terrainColor(terrainWorld.xz,edgeMask);'+(near?.color??'')).replace('#include <normal_fragment_maps>',near?.normal??'')
    .replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.a=1.-.45*tHollow;');};
  m.customProgramCacheKey=()=>'ager-terrain'+(forge?.value?'/forged':'');
  materials[key]=m;
 }
 const plane=new THREE.PlaneGeometry(1,1);plane.rotateX(-Math.PI/2);plane.setAttribute('uv1',plane.attributes.uv.clone());geometries.artFoundation=plane;
 const decal=(map,road=false,paved=false)=>underHour(new THREE.ShaderMaterial({
  uniforms:{...groundUniforms,surfaceMap:{value:map},dirtMap:{value:dirt}},
  defines:{ROAD:Number(road),PAVED:Number(paved)},vertexShader:vertex,
  fragmentShader:`uniform sampler2D townShade,surfaceMap,dirtMap;
   uniform vec2 townSize;
   varying vec2 atlasUV;
   varying vec3 worldPoint;
   varying float daylight;
   void main(){
    vec2 p=worldPoint.xz;
    vec2 edge=min(atlasUV,1.-atlasUV);
    float d=min(edge.x,edge.y);
    vec3 soil=texture2D(dirtMap,p*.67).rgb;
    float grain=texture2D(dirtMap,p*3.4).g;
    float a=smoothstep(.01,.19,d+.115*(grain-.42));
    vec3 c;
    #if ROAD == 1
     c=texture2D(surfaceMap,p*.89).rgb;
     #if PAVED == 0
      // Compacted wheel tracks and shoulders of loose gravel.
      float across=abs(atlasUV.x-.5);
      float rut=abs(across-.196+.011*sin(p.x*3.+p.y*2.)+.02*(grain-.4));
      float track=1.-smoothstep(.009,.048+fwidth(across),rut);
      float verge=smoothstep(.245,.42,across);
      c=mix(c,soil,.24+.42*verge)*vec3(.97,.87,.77);
      c*=.91+.27*grain-.16*track-.19*verge;
     #endif
    #else
     c=soil*mix(.9,.68,smoothstep(0.,.3,d));
    #endif
    float closeGrain=texture2D(dirtMap,vec2(-p.y,p.x)*6.5).g;
    c*=1.+(1.-smoothstep(.002,.013,length(fwidth(p))))*clamp((closeGrain-grain)*1.3,-.34,.34);
    float contact=texture2D(townShade,p/townSize).r;
    gl_FragColor=vec4(c*daylight*(1.-.37*contact),a*.96);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
   // Ordinary colour blending, preserving the terrain's wet-ground mask.
   blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
   blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor}));
 materials.artFoundation=decal(dirt);
 materials.artRoad=decal(gravel,true);
 materials.artRoadPaved=decal(setts,true,true);
 const cityArt=createCityArt(materials,geometries,load,quality,season,yearDay,forge?.value&&forge);

 {
  const uniforms={...groundUniforms,surfaceMap:{value:farmland},grassMap:{value:grass},regionalGrass:{value:regionalGrass},regionalBlend:{value:ground?.67:0},season,snow,yearDay,leafTone:materials.paintedTrees?.uniforms.leafTone??{value:new THREE.Vector3(1,1,1)}};
  const m=new THREE.MeshStandardMaterial({roughness:.97,metalness:0,color:'#ffffff'});m.defines={LAND:''};
  m.onBeforeCompile=shader=>{Object.assign(shader.uniforms,uniforms);
   shader.vertexShader='attribute vec2 cover;varying vec2 vCover;varying float slope;varying vec3 terrainWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nslope=1.-normal.y;vCover=cover;terrainWorld=(modelMatrix*vec4(position,1.)).xyz;');
   shader.fragmentShader='#define GRAIN 0.\nvarying vec3 terrainWorld;\n'+terrainGLSL+landGLSL+shader.fragmentShader.replace('#include <map_fragment>','tAlt=terrainWorld.y;diffuseColor.rgb=countryColor(terrainWorld.xz,length(vViewPosition));');};
  m.customProgramCacheKey=()=>'ager-country';materials.land=m;
 }
 cityArt.updateGround=(map,definitions,batches,ground,paved=false)=>{
  groundUniforms.paved.value=Number(paved);
  if(!shadeCanvas)return;groundUniforms.townSize.value.set(map.width,map.height);const {width,height}=shadeCanvas;townGroundMap(shadeCanvas,map,definitions,batches,ground);// A resized canvas cannot be uploaded into the old allocation.
  if(shadeCanvas.width!==width||shadeCanvas.height!==height)groundShade.dispose();groundShade.needsUpdate=true;};
 // Assigning a multi-megabyte data URL itself costs time in offline builds.
 // Share that work over turns, without waiting to construct the landscape.
 function* requestImages(){for(const start of starts){start();yield;}}
 if(starts.length)jobs.push(inTurns(requestImages(),()=>true));
 const ready=Promise.all(jobs).then(()=>!disposed&&!errors.length);
 const api={cityArt,forge,ground:{...groundUniforms,season,snow,yearDay},geometries,materials,maps,aoTextures,ready,season,culture,country:ground,
  /** The colours of the place (place-look.js): soil, rock, water and leaf. */
  /** The shape of a house dealt by building-ways.js, made once. */
  house:colours?({key,kind,style,seed})=>geometries[key]??=houseOf(kind,style,seed):null,
  compactHouse:colours?null:made=>geometries[made.key]??=compactHouse(made),
  compactWork:colours?null:made=>geometries[made.key]??=compactWork(made),
  jar(make){
   const key='jar-'+make;
   if(!geometries[key]){const g=vessel(make,true);g.userData.plain=vessel(make,false);geometries[key]=g;}
   return geometries[key];
  },
  work:({key,name,style})=>geometries[key]??=workShape(name,style),
  wayside:(name,seed,style)=>geometries[`${name}#${seed}`]??=madeOf(waysideDraw(name),style,seed),
  /** A thing put up for an occasion (scene-happenings.js), in full or as its plain twin. */
  thing:(name,seed,style)=>{const made=geometries[`${name}#${seed}#${JSON.stringify(style)}`]??=thingShape(name,style,seed);return colours?made:made.userData.plain;},
  setLook(look,geography=null){if(colours){const ways=waysOf(geography);colourHouses(colours,ways,look);setBedrock(ways.rock);}groundUniforms.landTint.value.set(...look.land);groundUniforms.earthTone.value.set(...look.earth);groundUniforms.rockTone.value.set(...look.rock);groundUniforms.arid.value=look.arid;groundUniforms.altRock.value.set(look.altRock[0]*2.6+1.4,look.altRock[1]*2.6+3);{const u=materials.sea?.uniforms;if(u?.silt){u.tone.value.set(...look.sea);u.freshTone.value.set(...look.fresh);u.silt.value.set(...look.silt);}}materials.paintedTrees?.uniforms?.leafTone?.value.set(...look.leaf);houseTints.wallTint.value.set(...look.tints.plaster);houseTints.roofTint.value.set(...look.tints.roof);},
  /** Where the country lies and how high: `land` of landform.js. */
  setLand(land,north){groundUniforms.heightOf.value.set(land.centre.x,land.centre.z,land.scale/1.75,land.level);latitude=north;},
  setSeason(day,depth=0){yearDay.value=((Number(day)||0)%360+360)%360;season.value=Math.floor(yearDay.value/90);groundUniforms.snowline.value=snowLine(latitude,yearDay.value);snow.value=depth;},diagnostics:()=>({ready:!disposed&&pending===0&&errors.length===0,loaded,pending,errors:[...errors],models:availableModels.length,disposed}),dispose(){if(disposed)return;disposed=true;for(const m of new Set(Object.values(materials)))m.dispose();for(const g of Object.values(geometries)){g.userData.plain?.dispose();g.dispose();}for(const t of textures.values())t.dispose();groundShade.dispose();}};
 return api;
}
