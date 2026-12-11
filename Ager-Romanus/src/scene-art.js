// MIT renderer code. Independently implemented shaders; art data CC BY-SA 3.0.
import * as THREE from 'three';
import {models,textures as encodedTextures} from '../assets/0ad/converted/pack.js';
import {weathered} from './art-palette.js';
import {CITY_MEDIA} from './city-media.js';
import {createCityArt,townGroundMap} from './city-art.js';

// Original actor shells fit .88 parcels. Keep roofs inside .96 after scaling;
// height distinguishes the public storehouse without inventing occupied land.
export function artScaleFor(visual){return {x:1.08,y:visual==='granary'?1.42:1.06,z:1.08};}
const REGIONAL_MODELS={
 hellenic:{housing:['hele_house_a','hele_house_b'],granary:'hele_storehouse',workshop:'hele_workshop'},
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
 switch(visual){case 'farm':return 'rome_fc';case 'workshop':case 'smithy':return 'rome_workshop';case 'granary':return 'rome_storehouse';default:return null;}
}
function decode(text,Type){const raw=atob(text),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);return new Type(bytes.buffer);}
const vertex=`varying vec2 atlasUV;varying vec2 contactUV;varying vec3 worldPoint;varying float daylight;
attribute vec2 uv1;
void main(){atlasUV=uv;contactUV=uv1;vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
 mat3 im=mat3(instanceMatrix);n/=vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2]));n=im*n;p=instanceMatrix*p;
#endif
n=normalize(mat3(modelMatrix)*n);daylight=.72+.5*max(0.,dot(n,normalize(vec3(-.4,1.25,-.6))));worldPoint=(modelMatrix*p).xyz;gl_Position=projectionMatrix*modelViewMatrix*p;}`;
const fragment=`uniform sampler2D atlasMap;uniform sampler2D aoMap;uniform vec3 tint;varying vec2 atlasUV;varying vec2 contactUV;varying float daylight;
void main(){vec3 color=texture2D(atlasMap,atlasUV).rgb*tint;float ao=texture2D(aoMap,contactUV).r;gl_FragColor=vec4(color*daylight*mix(.28,1.,ao),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export function createArtResources(quality,{onChange=()=>{},loadTextures=true,loader=null,culture='italic',ground=null}={}){
 const geometries={},materials={},maps={},aoTextures={},errors=[];let disposed=false,loaded=0,pending=0;const jobs=[];
 const imageLoader=loader||(loadTextures?new THREE.ImageLoader():null);
 // ImageLoader, rather than TextureLoader.load, keeps late completion from ever
 // mutating a disposed texture. No callback captures a world or a landscape.
 // A placeholder may already be uploaded when an image decodes. WebGL2 uses
 // immutable storage: dispose that GPU allocation BEFORE replacing dimensions.
 // Materials retain the same Texture object; the next dirty draw re-uploads it.
 // One texture per image and sampling: later requests (the city art's gravel court) share it.
 const textures=new Map();
 const load=(key,colorSpace=THREE.NoColorSpace,repeat=false)=>{
  const id=`${key}|${colorSpace}|${repeat}`;if(textures.has(id))return textures.get(id);
  const t=new THREE.Texture();textures.set(id,t);if(typeof document!=='undefined'){const c=document.createElement('canvas');c.width=c.height=2;const ctx=c.getContext('2d');ctx.fillStyle=key==='atlas'?'#cbb59a':key.startsWith('rome_')?'#ffffff':key==='common-land'?'#8d9166':'#b6a27b';ctx.fillRect(0,0,2,2);t.image=c;t.needsUpdate=true;}t.colorSpace=colorSpace;t.wrapS=t.wrapT=repeat?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;t.anisotropy=quality==='economy'?1:4;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;maps[key]=t;
  if(loadTextures){pending++;jobs.push(new Promise(resolve=>{const finish=(image,error)=>{pending--;if(disposed){resolve(false);return;}if(error)errors.push(key);else{t.dispose();t.image=image;t.needsUpdate=true;loaded++;}onChange();resolve(!error);};try{imageLoader.load(CITY_MEDIA[key]??encodedTextures[key],image=>finish(image,false),undefined,()=>finish(null,true));}catch{finish(null,true);}}));}
  return t;
 };
 const houseTints={wallTint:{value:new THREE.Vector3(1,1,1)},roofTint:{value:new THREE.Vector3(1,1,1)}};
 const localModels=Object.values(REGIONAL_MODELS[culture]??{}).flat();
 const availableModels=Object.keys(models).filter(name=>!models[name].atlas||localModels.includes(name));
 for(const name of availableModels){
  const data=models[name],g=new THREE.BufferGeometry();for(const [key,text]of Object.entries(data.attributes))g.setAttribute(key,new THREE.BufferAttribute(decode(text,Float32Array),key==='position'||key==='normal'?3:2));g.setIndex(new THREE.BufferAttribute(decode(data.index,Uint16Array),1));g.computeBoundingBox();g.computeBoundingSphere();geometries[name]=g;
  const atlas=load(data.atlas??'atlas',THREE.SRGBColorSpace);
  const aoKey=name.replace('roman_','rome_'),ao=load(aoKey);ao.channel=1;aoTextures[aoKey]=ao;
  // The same weathering curve as the procedural buildings: `name~stage` shells for stages 0, 2, 3 and 4.
  for(const stage of [1,0,2,3,4]){const key=stage===1?name:`${name}~${stage}`,tint=weathered('#ffffff',stage,true);
   materials[key]=quality==='economy'?new THREE.ShaderMaterial({uniforms:{atlasMap:{value:atlas},aoMap:{value:ao},tint:{value:new THREE.Color(tint)}},vertexShader:vertex,fragmentShader:fragment,transparent:false})
    :new THREE.MeshStandardMaterial({map:atlas,aoMap:ao,aoMapIntensity:.9,roughness:.94,metalness:0,color:tint,transparent:false});
   // A place's building stone and roof clay: fired tile is picked out by its redness, the rest is wall.
   if(quality!=='economy'){materials[key].onBeforeCompile=shader=>{Object.assign(shader.uniforms,houseTints);shader.fragmentShader='uniform vec3 wallTint;uniform vec3 roofTint;\n'+shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n{float tile=smoothstep(.2,.4,(diffuseColor.r-diffuseColor.b)/max(diffuseColor.r,.001));diffuseColor.rgb*=mix(wallTint,roofTint,tile);}');};materials[key].customProgramCacheKey=()=>'ager-house';}}
 }
 const dirt=load('dirt',THREE.SRGBColorSpace,true),grass=load('common-land',THREE.SRGBColorSpace,true),farmland=load('farmland',THREE.SRGBColorSpace,true),gravel=load('glarea',THREE.SRGBColorSpace,true),setts=load('basalt-setts',THREE.SRGBColorSpace,true);
 const regionalGrass=ground?load(ground,THREE.SRGBColorSpace,true):grass;
 // Ground map (city-art townGroundMap): red = building shade, green = trampled earth; redrawn per landscape.
 const shadeCanvas=typeof document!=='undefined'?document.createElement('canvas'):null,groundShade=new THREE.Texture(shadeCanvas);if(shadeCanvas){shadeCanvas.width=shadeCanvas.height=1;}groundShade.flipY=false;maps.groundShade=groundShade;
 const groundUniforms={townShade:{value:groundShade},townSize:{value:new THREE.Vector2(1,1)},landTint:{value:new THREE.Vector3(1,1,1)},earthTone:{value:new THREE.Vector3(.57,.49,.375)},rockTone:{value:new THREE.Vector3(.8,.77,.69)},arid:{value:0},altRock:{value:new THREE.Vector2(50,60)}};
 // Terrain transitions use semantic neighbour boundaries, never random parcel
 // colours. The source bitmap is sampled in world space across tile edges.
 const terrainVertex=vertex.replace('attribute vec2 uv1;','attribute vec2 uv1;attribute vec4 edges;varying vec4 edgeMask;').replace('atlasUV=uv;','edgeMask=edges;atlasUV=uv;');
 // Painterly Mediterranean ground: the 0 A.D. bitmap supplies grain detail only;
 // colour comes from seasonal palettes broken up by low-frequency value noise,
 // bare-earth patches and (in spring) scattered flowers. Presentation only.
 const season={value:0},snow={value:0};
 const terrainGLSL=`uniform sampler2D townShade;uniform vec2 townSize;uniform sampler2D surfaceMap;uniform sampler2D grassMap;uniform sampler2D regionalGrass;uniform float regionalBlend;uniform float field;uniform float rock;uniform float season;uniform float snow;uniform vec3 landTint;uniform vec3 earthTone;uniform vec3 rockTone;uniform float arid;uniform vec2 altRock;
float tAlt=0.;
float tHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float tNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(tHash(i),tHash(i+vec2(1.,0.)),f.x),mix(tHash(i+vec2(0.,1.)),tHash(i+vec2(1.,1.)),f.x),f.y);}
float tFbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*tNoise(p);p=p*2.03+17.1;a*=.5;}return v;}
vec3 terrainColor(vec2 p,vec4 edgeMask){
 vec2 f=fract(p+vec2(.0001));float border=min(min(mix(1.,f.x,edgeMask.x),mix(1.,1.-f.x,edgeMask.y)),min(mix(1.,f.y,edgeMask.z),mix(1.,1.-f.y,edgeMask.w)));float a=smoothstep(0.,.2,border);
 // Painted Mediterranean meadow, sampled twice (one copy rotated) to hide repetition, tinted by season;
 // trampled earth gathers round streets and yards, building shade from the ground map.
 vec3 turf=texture2D(grassMap,p*.30).rgb,echo=texture2D(grassMap,vec2(-p.y,p.x)*.17+.37).rgb;
 if(regionalBlend>0.)turf=mix(turf,texture2D(regionalGrass,p*.26).rgb,regionalBlend);
 float lum=dot(turf,vec3(.30,.59,.11));
 float macro=smoothstep(.15,.82,tFbm(p*.13)),micro=tFbm(p*1.25);
 vec3 tint=season<.5?vec3(.86,1.08,.84):season<1.5?vec3(1.13,1.03,.83):season<2.5?vec3(1.09,.96,.83):vec3(.90,.98,1.);
 vec3 ground=pow(max(vec3(.0001),mix(turf,echo,.19)),vec3(1./2.1))*tint*landTint*(.82+.31*macro);
 // Dry country shows its soil between the turf; the soil has the colour of the place.
 ground=mix(ground,earthTone*(.86+.5*pow(lum,.42)),arid*smoothstep(.38,.74,tFbm(p*.21+3.1)));
 vec2 local=texture2D(townShade,p/townSize).rg;
 ground=mix(ground,earthTone*(.79+.67*pow(lum,.42)),local.g*(.64+.32*micro));
 // Hills: sun-dried macchia over limestone, with pale outcrops breaking through.
 float outcrop=smoothstep(.52,.72,tFbm(p*.62+9.7))*rock;
 ground=mix(ground,ground*vec3(1.08,.98,.8),rock*.55);
 ground=mix(ground,rockTone*(.62+.6*lum),outcrop*.8);
 // High ground is bare: turf thins to the place's rock toward the tops.
 ground=mix(ground,rockTone*(.58+.6*lum)*(.9+.2*micro),.85*smoothstep(altRock.x,altRock.y,tAlt+.9*(tFbm(p*.37+5.3)-.5)));
 vec2 cell=floor(p*9.);float fl=tHash(cell);
 if(season<.5&&fl>.982)ground=mix(ground,fl>.992?vec3(.97,.86,.36):fl>.987?vec3(.93,.92,.86):vec3(.82,.30,.27),.8*smoothstep(.22,.0,length(fract(p*9.)-.5)));
 // Winter snow on a mountain town, lying in drifts and thinning on trodden ground.
 ground=mix(ground,vec3(.93,.94,.96)*(.92+.1*micro),snow*smoothstep(.25,.6,macro+.35*micro)*(1.-.75*local.g));
 vec3 c=pow(texture2D(surfaceMap,p*.48).rgb,vec3(1./2.1))*vec3(1.02,.94,.8)*(.86+.28*macro);
 // palettes are authored as display colours; convert to linear light
 return pow(mix(ground,c,field*a),vec3(2.1))*(1.-local.r*.53);
}
`;
 const terrainFragment=`varying vec3 worldPoint;varying float daylight;varying vec4 edgeMask;
${terrainGLSL}void main(){tAlt=worldPoint.y;gl_FragColor=vec4(terrainColor(worldPoint.xz,edgeMask)*daylight,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
 const surfaces=[['grass',grass],['wheat',farmland],['rock',dirt]];
 if(ground==='savanna')surfaces.push(['sand',load('savanna-sand',THREE.SRGBColorSpace,true)]);
 for(const [key,map]of surfaces){
  const uniforms={...groundUniforms,surfaceMap:{value:map},grassMap:{value:grass},regionalGrass:{value:regionalGrass},regionalBlend:{value:ground ? .67 : 0},field:{value:key==='wheat'||key==='sand'?1:0},rock:{value:key==='rock'?1:0},season,snow};
  if(quality==='economy'){materials[key]=new THREE.ShaderMaterial({uniforms,vertexShader:terrainVertex,fragmentShader:terrainFragment});continue;}
  // Full detail: physically lit and shadow-receiving, so buildings and trees
  // ground themselves with contact shadows.
  const m=new THREE.MeshStandardMaterial({roughness:.97,metalness:0,color:'#ffffff'});
  m.onBeforeCompile=shader=>{Object.assign(shader.uniforms,uniforms);
   shader.vertexShader='attribute vec4 edges;varying vec4 edgeMask;varying vec3 terrainWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nedgeMask=edges;terrainWorld=(modelMatrix*vec4(position,1.)).xyz;');
   shader.fragmentShader='varying vec4 edgeMask;varying vec3 terrainWorld;\n'+terrainGLSL+shader.fragmentShader.replace('#include <map_fragment>','tAlt=terrainWorld.y;diffuseColor.rgb=terrainColor(terrainWorld.xz,edgeMask);');};
  m.customProgramCacheKey=()=>'ager-terrain';
  materials[key]=m;
 }
 const plane=new THREE.PlaneGeometry(1,1);plane.rotateX(-Math.PI/2);plane.setAttribute('uv1',plane.attributes.uv.clone());geometries.artFoundation=plane;
 const decal=(map,isRoad)=>new THREE.ShaderMaterial({uniforms:{...groundUniforms,surfaceMap:{value:map},dirtMap:{value:dirt}},vertexShader:vertex,fragmentShader:`uniform sampler2D townShade;uniform vec2 townSize;uniform sampler2D surfaceMap;uniform sampler2D dirtMap;varying vec2 atlasUV;varying vec3 worldPoint;varying float daylight;
void main(){vec2 f=atlasUV;float border=min(min(f.x,1.-f.x),min(f.y,1.-f.y));float a=smoothstep(0.,${isRoad?'.22':'.24'},border);vec3 c=texture2D(surfaceMap,worldPoint.xz*${isRoad?'.98':'.65'}).rgb;${isRoad?'c=mix(c,texture2D(dirtMap,worldPoint.xz*.65).rgb,.14)*vec3(.96,.94,.91);':'c*=mix(.9,.68,smoothstep(0.,.3,border));'}gl_FragColor=vec4(c*daylight*(1.-.48*texture2D(townShade,worldPoint.xz/townSize).r),a*${isRoad?'.95':'.9'});
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 materials.artFoundation=decal(dirt,false);materials.artRoad=decal(gravel,true);materials.artRoadPaved=decal(setts,true);
 const cityArt=createCityArt(materials,geometries,load,quality,season);
 cityArt.updateGround=(map,definitions,batches,ground)=>{if(!shadeCanvas)return;groundUniforms.townSize.value.set(map.width,map.height);const {width,height}=shadeCanvas;townGroundMap(shadeCanvas,map,definitions,batches,ground);// A resized canvas cannot be uploaded into the old allocation.
  if(shadeCanvas.width!==width||shadeCanvas.height!==height)groundShade.dispose();groundShade.needsUpdate=true;};
 const ready=Promise.all(jobs).then(()=>!disposed&&!errors.length);
 const api={cityArt,geometries,materials,maps,aoTextures,ready,season,culture,ground,
  /** The colours of the place (place-look.js): soil, rock, water and leaf. */
  setLook(look){groundUniforms.landTint.value.set(...look.land);groundUniforms.earthTone.value.set(...look.earth);groundUniforms.rockTone.value.set(...look.rock);groundUniforms.arid.value=look.arid;groundUniforms.altRock.value.set(...look.altRock);materials.sea?.uniforms?.tone?.value.set(...look.sea);materials.water?.uniforms?.tone?.value.set(...look.fresh);materials.paintedTrees?.uniforms?.leafTone?.value.set(...look.leaf);houseTints.wallTint.value.set(...look.tints.plaster);houseTints.roofTint.value.set(...look.tints.roof);},
  setSeason(day,depth=0){season.value=Math.floor(((Number(day)||0)%360+360)%360/90);snow.value=depth;},diagnostics:()=>({ready:!disposed&&pending===0&&errors.length===0,loaded,pending,errors:[...errors],models:availableModels.length,disposed}),dispose(){if(disposed)return;disposed=true;for(const m of Object.values(materials))m.dispose();for(const g of Object.values(geometries))g.dispose();for(const t of textures.values())t.dispose();groundShade.dispose();}};
 return api;
}
