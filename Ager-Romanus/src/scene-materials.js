import {marketWare} from './market-ware.js';
import {hourTint} from './hour-tint.js';
import { faceMap, shieldMap, sampleMap } from './portrait-mesh.js';
import { headGeometry } from './stage/face-mesh.js';
import {figureMaterial} from './scene-figures.js';
import * as THREE from 'three';
import {noise} from './scene-model.js';
import {PALETTE,weathered} from './art-palette.js';
import {forgeSurfaces,paintSurfaces,squared,wearSurface} from './forge.js';
import {Tiers} from './tiers.js';
import {complete} from './scene-preparation.js';
/** Materials that weather with a building's age: `name~stage` variants for stages 0, 2, 3 and 4. */
export const AGEING=Object.freeze({plaster:'plaster',ochre:'plaster',stone:'stone',roof:'roof',roofDark:'roof',timber:'wood',wood:'wood',door:'wood'});
export const agedMaterial=(name,stage)=>stage===1||!Object.hasOwn(AGEING,name)?name:`${name}~${stage}`;

// All textures are original, deterministic, seamless procedural canvases.
// Dense, hand-tuned surface detail: imbrex/tegula roofing, weathered stucco,
// ashlar coursing, planked timber, woven linen. Seamless by wrapping every
// mark that crosses an edge.
const SPECKLES=new Map();
function* speckle(S,wood){
 const key=S*2+wood;let canvas=SPECKLES.get(key);if(canvas)return canvas;
 canvas=document.createElement('canvas');canvas.width=canvas.height=S;const c=canvas.getContext('2d'),k=S/256;
 for(let i=0;i<22000*k*k;i++){
  if(i&&!(i%2048))yield;
  const x=noise(i,11)*S,y=noise(i,12)*S,a=.02+noise(i,13)*.11;
  // Keep the two inks constant. Parsing a fresh CSS colour for every fleck can stall the title screen.
  c.fillStyle=i%3?'#fff4cd':'#282216';c.globalAlpha=a;
  c.fillRect(x,y,wood?1:(.8+noise(i,14)*2.2)*k,wood?7*k:(.8+noise(i,15)*2.2)*k);
 }
 SPECKLES.set(key,canvas);return canvas;
}
export function* paintGrain(quality){
 const size=quality==='economy'?512:1024;
 yield* speckle(size,false);
 // On the full renderer the forge paints the timber.
 if(quality==='economy')yield* speckle(size,true);
}
function texture(kind,size=512){
 const S=size,canvas=document.createElement('canvas');canvas.width=canvas.height=S;const c=canvas.getContext('2d'),k=S/256;
 const base={grass:'#8d995e',earth:'#b6a27a',stone:'#bcae8f',plaster:'#e6d7b4',roof:'#b06b54',wood:'#8a6946',wheat:'#c9ad62',water:'#3a817e',linen:'#d8cba7',hewn:'#cdc1a4'};
 c.fillStyle=base[kind]||base.earth;c.fillRect(0,0,S,S);
 const wrap=(fn)=>{for(const dx of [-S,0,S])for(const dy of [-S,0,S]){c.save();c.translate(dx,dy);fn();c.restore();}};
 const blot=(x,y,r,color)=>wrap(()=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);});
 // soft large-scale tonal variation first
 for(let i=0;i<(kind==='plaster'?26:14);i++)blot(noise(i,41)*S,noise(i,42)*S,(30+noise(i,43)*70)*k,i%2?'rgba(255,246,214,.16)':'rgba(70,52,30,.12)');
 // fine speckle: kind-independent apart from wood grain, so drawn once per size and composited
 // (source-over is associative, so one layer equals the 22 000·k² individual marks)
 c.drawImage(complete(speckle(S,kind==='wood')),0,0);
 if(kind==='roof'){
  // tegulae courses with rounded imbrices; each tile slightly different fired colour
  const rows=8,cols=16,h=S/rows,w=S/cols;
  for(let r=0;r<rows;r++)for(let q=0;q<cols;q++){
   const n=noise(r*31+q,7),x=q*w,y=r*h,hue=n<.33?'rgba(150,74,52,.3)':n<.66?'rgba(192,116,88,.28)':'rgba(124,64,48,.26)';
   c.fillStyle=hue;c.fillRect(x,y,w,h);
   const g=c.createLinearGradient(x,0,x+w,0);g.addColorStop(0,'rgba(60,26,16,.32)');g.addColorStop(.35,'rgba(255,200,160,.3)');g.addColorStop(.6,'rgba(230,150,110,.12)');g.addColorStop(1,'rgba(50,22,14,.36)');
   c.fillStyle=g;c.fillRect(x+w*.18,y,w*.64,h);
   c.fillStyle='rgba(50,20,12,.42)';c.fillRect(x,y+h-2*k,w,2*k);
   if(noise(r,q+90)>.86){c.fillStyle='rgba(150,150,96,.28)';c.beginPath();c.arc(x+w*.5,y+h*(.3+noise(q,r)*.4),(2+noise(q,r+3)*3)*k,0,7);c.fill();}
  }
 }else if(kind==='stone'){
  const rows=8,h=S/rows;
  for(let r=0;r<rows;r++){let x=r%2?-S/12:0;while(x<S){const w=(S/6)*(.7+noise(r,Math.round(x))*.7),t=noise(r*13,Math.round(x)+5);
   c.fillStyle=t<.5?`rgba(255,248,226,${.05+t*.18})`:`rgba(60,50,36,${(t-.5)*.24})`;c.fillRect(x+1.5*k,r*h+1.5*k,w-3*k,h-3*k);
   c.fillStyle='rgba(255,250,232,.18)';c.fillRect(x+1.5*k,r*h+1.5*k,w-3*k,1.3*k);
   c.fillStyle='rgba(58,48,34,.42)';c.fillRect(x,r*h,1.6*k,h);x+=w;}
   c.fillStyle='rgba(58,48,34,.45)';c.fillRect(0,r*h,S,1.8*k);}
 }else if(kind==='hewn'){
  // One dressed block or drum: pits and pale tooling, with no courses to read as planks on a small piece.
  for(let i=0;i<500*k;i++){const x=noise(i,141)*S,y=noise(i,142)*S,r=(.4+noise(i,143)**2*1.8)*k;c.fillStyle=i%3?'rgba(84,72,52,.3)':'rgba(255,250,234,.4)';c.beginPath();c.ellipse(x,y,r*1.4,r,noise(i,144)*3,0,7);c.fill();}
 }else if(kind==='wood'){
  const planks=8,w=S/planks;
  for(let q=0;q<planks;q++){const t=noise(q,61);c.fillStyle=t<.5?`rgba(255,222,170,${t*.2})`:`rgba(40,24,12,${(t-.5)*.3})`;c.fillRect(q*w,0,w,S);
   c.strokeStyle='rgba(50,30,15,.25)';c.lineWidth=.8*k;for(let l=0;l<5;l++){c.beginPath();for(let y=0;y<=S;y+=8*k)c.lineTo(q*w+w*(.15+l*.17)+Math.sin(y/(18*k)+l+q)*2*k,y);c.stroke();}
   if(noise(q,62)>.5){const ky=noise(q,63)*S;c.fillStyle='rgba(50,28,12,.5)';c.beginPath();c.ellipse(q*w+w*.5,ky,3*k,5*k,0,0,7);c.fill();}
   c.fillStyle='rgba(30,18,8,.55)';c.fillRect(q*w,0,1.8*k,S);c.fillStyle='rgba(230,196,140,.2)';c.fillRect(q*w+2*k,0,1*k,S);}
 }else if(kind==='wheat'){
  for(let x=0;x<S;x+=12*k){c.fillStyle='rgba(81,65,34,.28)';c.fillRect(x,0,3*k,S);c.fillStyle='rgba(255,226,140,.32)';c.fillRect(x+5*k,0,3*k,S);}
  for(let i=0;i<3000*k;i++){const x=noise(i,81)*S,y=noise(i,82)*S;c.fillStyle=i%2?'rgba(255,233,160,.4)':'rgba(120,92,40,.3)';c.fillRect(x,y,1*k,3*k);}
 }else if(kind==='grass'){
  for(let i=0;i<2600*k;i++){const x=noise(i,22)*S,y=noise(i,23)*S;c.strokeStyle=i%3?'#a2a96e':i%2?'#768a50':'#c0b77a';c.lineWidth=.8*k;c.beginPath();c.moveTo(x,y);c.lineTo(x+(noise(i,25)-.5)*4*k,y-(3+noise(i,24)*5)*k);c.stroke();}
 }else if(kind==='plaster'){
  for(let i=0;i<40;i++){const x=noise(i,51)*S,y=noise(i,52)*S;c.strokeStyle='rgba(90,70,45,.12)';c.lineWidth=.7*k;c.beginPath();c.moveTo(x,y);for(let j=0;j<4;j++)c.lineTo(x+(noise(i,j+53)-.5)*30*k,y+(noise(i,j+57)-.3)*30*k);c.stroke();}
  // A chipped lime coat reveals the sandy render below, with a bright lip on its lower edge.
  for(let i=0;i<34;i++){
   const x=noise(i,121)*S,y=noise(i,122)*S,r=(2+noise(i,123)**3*15)*k;
   wrap(()=>{
    for(const dy of [k,0]){
     c.fillStyle=dy?'rgba(255,244,204,.42)':'rgba(112,67,33,.22)';
     c.beginPath();
     for(let j=0;j<16;j++){
      const a=j*Math.PI/8,t=r*(.42+.58*noise(i,j+124));
      c.lineTo(x+t*Math.cos(a),y+dy+t*Math.sin(a)*.72);
     }
     c.closePath();c.fill();
    }
   });
  }
 }else if(kind==='linen'){
  for(let y=0;y<S;y+=3*k){c.fillStyle='rgba(90,70,40,.1)';c.fillRect(0,y,S,1*k);}for(let x=0;x<S;x+=3*k){c.fillStyle='rgba(255,250,230,.1)';c.fillRect(x,0,1*k,S);}
 }else if(kind==='earth'){
  for(let i=0;i<900*k;i++){const x=noise(i,71)*S,y=noise(i,72)*S,r=(1+noise(i,73)*2.6)*k;c.fillStyle=i%2?'rgba(240,226,196,.35)':'rgba(80,64,42,.3)';c.beginPath();c.ellipse(x,y,r,r*.7,noise(i,74)*3,0,7);c.fill();}
 }else if(kind==='water'){
  for(let i=0;i<240;i++){const x=noise(i,91)*S,y=noise(i,92)*S;c.strokeStyle='rgba(220,250,245,.16)';c.lineWidth=1*k;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+8*k,y-3*k,x+16*k,y);c.stroke();}
 }
 const t=new THREE.CanvasTexture(canvas);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
}
/** What each material is made of, where that differs from the picture the simpler renderer paints on it. */
const FORGED={rock:'karst',crag:'karst',wheat:'tilth',door:'wood',trunk:'bark',marble:'marble',pot:'clay',bank:'earth',sand:'earth',marsh:'grass',wool:'linen',crop:null,reed:null,water:null,sea:null};
// A wheel-thrown vessel unrolls onto one strip. The bands go round the
// belly without floating free of its curve. The last rows darken the throat.
function slipware(){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
 const c=canvas.getContext('2d');
 c.fillStyle='#be774e';c.fillRect(0,0,512,256);
 for(const [y,h,ink]of [[0,18,'#623a2a'],[25,3,'#e1a563'],[102,4,'#653222'],[111,43,'#542c22'],[160,3,'#733525'],[177,5,'#693823'],[190,9,'#562e21'],[207,49,'#38241c']]){
  c.fillStyle=ink;c.fillRect(0,y,512,h);
 }
 c.fillStyle=c.strokeStyle='#e2b275';c.lineWidth=3;
 c.beginPath();
 for(let i=0;i<16;i++){
  const x=i*32;
  c.moveTo(x,143);c.lineTo(x+16,121);c.lineTo(x+32,143);
  c.fillRect(x+14,136,4,4);
 }
 c.stroke();
 for(let i=0;i<4200;i++){
  c.fillStyle=i%2?'rgba(75,35,16,.09)':'rgba(255,217,161,.08)';
  c.fillRect(noise(i,1)*512,noise(i,2)*256,noise(i,3)*18,1);
 }
 const t=new THREE.CanvasTexture(canvas);t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
export function createMaterials(quality,renderer=null){
 const maps={},materials={},time={value:0};
 // Small touch screens hold half the detail in a quarter of the memory.
 const forge=quality!=='economy'&&renderer?forgeSurfaces(renderer,globalThis.matchMedia?.('(pointer:coarse)').matches?512:1024):null,forged={value:forge?.texture??null};
 if(typeof Image!=='undefined'){
  maps.plaster=sampleMap(3);
  maps.stone=sampleMap(5);
  maps.oak=sampleMap(4);
  maps.hammered=sampleMap(2);
  maps.weave=sampleMap(0);
  maps.leather=sampleMap(1);
  maps.faces=faceMap();
  maps.shields=shieldMap();
  materials.shieldPaint=new THREE.MeshStandardMaterial({map:maps.shields,roughness:.82});
  materials.portrait=new THREE.MeshStandardMaterial({map:maps.faces,roughness:.93});
  materials.armour=new THREE.MeshStandardMaterial({map:maps.hammered,roughness:.48,metalness:.28});
  materials.baldric=new THREE.MeshStandardMaterial({map:maps.leather,roughness:.85});
 }
 const economyVertex=`uniform vec3 sunDirection;uniform float presentationTime; uniform float effect; varying vec2 vUV; varying float vLight; varying vec3 vLeaf,vDye; varying float vFace;
 void main(){vec3 p=position;vUV=uv;float e=effect;
  if(e>1.5)p.y+=sin(p.x*8.+presentationTime*.9)*.009+cos(p.z*9.-presentationTime*.6)*.009;
  else if(e>.5)p.x+=sin(presentationTime*1.2+p.y*3.)*.018*max(p.y,0.);
  vec3 n=normal;vec4 point=vec4(p,1.);
  #ifdef USE_INSTANCING_COLOR
   vDye=instanceColor;
  #elif defined(USE_COLOR)
   vDye=color;
  #else
   vDye=vec3(1.);
  #endif
  #ifdef USE_INSTANCING
   mat3 im=mat3(instanceMatrix);n/=vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2]));n=im*n;point=instanceMatrix*point;
  #endif
  n=normalize(mat3(modelMatrix)*n);vLight=.7+.65*max(0.,dot(n,sunDirection));
  vec4 mv=modelViewMatrix*point;gl_Position=projectionMatrix*mv;
  #ifdef LEAFY
   vLeaf=point.xyz;vFace=dot(normalize(mat3(viewMatrix)*n),normalize(-mv.xyz));vLight*=.72+.34*n.y;
  #endif
 }`;
 const economyFragment=`uniform sampler2D surfaceMap;uniform vec3 tint;uniform float opacity;varying vec2 vUV;varying float vLight;varying vec3 vLeaf,vDye;varying float vFace;
 void main(){vec2 uv=vUV;vec3 color=tint*vDye;
  #ifdef LEAFY
   // Leaves, and weathered stone: small patches of light and dark, and an outline that breaks up instead of a disc.
   vec3 at=floor(vLeaf*46.);float leaf=fract(sin(dot(at,vec3(12.9898,78.233,37.719)))*43758.5453);
   #if LEAFY==1
    if(vFace<.16+leaf*.42)discard;color*=.62+leaf*.62;
   #else
    if(vFace<.1+leaf*.16)discard;color*=.46+leaf*.3;
   #endif
  #endif
  vec4 texel=texture2D(surfaceMap,uv);vec3 c=texel.rgb*color*vLight;
  gl_FragColor=vec4(c,opacity*texel.a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
 const ROUGH={leaf:1,leafLight:1,olive:1,shrub:1,ivy:1,rock:2};
 const make=(name,color,kind,extra={})=>{
  const base=name.split('~')[0],surface=base in FORGED?FORGED[base]:kind;
  // The forged tile and timber carry their own colour: a tint over them only ages or varies them.
  if(forge&&(surface==='roof'||surface==='wood')){const stage=Number(name.split('~')[1]??1);color=new THREE.Color(surface==='roof'?weathered('#ffffff',stage,true):'#ffffff').lerp(new THREE.Color(color),surface==='roof'?(base==='roofDark'?.2:.06):.3).multiplyScalar(surface==='wood'?1.15:1);}
  else if(forge&&surface==='stone')color=new THREE.Color(color).lerp(new THREE.Color('#efe9da'),.55);
  if(forge&&surface)return materials[name]=wearSurface(new THREE.MeshStandardMaterial({color,roughness:surface==='marble'?.62:surface==='clay'?.74:.93,metalness:0,...extra}),surface,forged);
  if(maps.oak && kind==='wood' && (name.startsWith('timber')||name.startsWith('wood')))kind='oak';
  const map=kind?(maps[kind]??=texture(kind,quality==='economy'?512:1024)):null;
  // The oak photograph is brown already: a brown tint over it turns every post to mahogany.
  if(kind==='oak'){const tint=new THREE.Color(color),{r,g,b}=tint;color=tint.lerp(new THREE.Color(.74,1.02,1.1).multiplyScalar(.2126*r+.7152*g+.0722*b),.8).multiplyScalar(1.9);}
  if(quality==='economy'){
   if(map)map.anisotropy=2;
   if(!maps.white){maps.white=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);maps.white.needsUpdate=true;}
   return materials[name]=new THREE.ShaderMaterial({uniforms:{sunDirection:{value:new THREE.Vector3(-.93,1.25,.32).normalize()},surfaceMap:{value:map||maps.white},tint:{value:new THREE.Color(color)},opacity:{value:extra.opacity??1},presentationTime:time,effect:{value:name==='water'?2:['leaf','leafLight','cypress','crop','reed','olive','shrub'].includes(name)?1:0}},vertexShader:economyVertex,fragmentShader:economyFragment,transparent:!!extra.transparent,...(ROUGH[name]&&{defines:{LEAFY:ROUGH[name]}})});
  }
  return materials[name]=new THREE.MeshStandardMaterial({color,map,bumpMap:map,bumpScale:kind==='roof'?.028:kind==='stone'?.022:.012,roughness:.91,metalness:0,...extra});
 };
 make('grass','#d0d5a1','grass');make('earth','#ddc8a1','earth');make('wheat','#e6d18f','wheat');make('rock','#d4c7a6','stone');make('crag','#efe6d2','stone');make('hewn','#e6dcc4','hewn');make('bank','#d0bc8e','earth');make('marsh','#8e9b62','grass');make('sand','#e4d4a6','earth');
 for(const [name,kind]of Object.entries(AGEING)){make(name,PALETTE[name],kind);for(const stage of [0,2,3,4])make(agedMaterial(name,stage),weathered(PALETTE[name],stage,kind==='roof'),kind);}
 make('ivy','#4f6b34');make('dark','#343b30');make('ash','#8b8174','earth');
 make('leaf','#5b7638');make('leafLight','#86a05a');make('cypress','#2f4d34');make('olive','#8e9d72');make('shrub','#55703a');make('flowerR','#c8553f');make('flowerY','#e3c457');make('flowerW','#efe9d8');make('trunk','#756047','wood');make('crop','#dbc47c');make('reed','#7f8c4b');
 make('linen','#f4e7c4','linen');make('red','#a9553c','linen');make('purple','#765170','linen');make('sage','#6c8b7b','linen');make('skin','#bb9069');make('hair','#2b2018');make('hairBrown','#5d3d24');make('hairGrey','#9b958a');make('toga','#f3eee0','linen');make('tunicBlue','#557693','linen');make('leather','#5c3b22');make('bronze','#b08544',null,{roughness:.45,metalness:.55});make('marble','#efe9dc','plaster');make('gold','#d9b25a',null,{roughness:.35,metalness:.7});make('wool','#eee3c9');make('cattle','#81593b');make('pot','#bd7953');make('iron','#53605a',null,{roughness:.7});
 maps.slipware=slipware();
 materials.slipware=new THREE.MeshStandardMaterial({map:maps.slipware,roughness:.72});
 const water=make('water','#5faeb0','water',{roughness:.18,metalness:.3,transparent:true,opacity:.93});
 const sea=make('sea','#3f879c','water',{roughness:.18,metalness:.3,transparent:true,opacity:.95});
 if(quality!=='economy')water.onBeforeCompile=shader=>{
  shader.uniforms.presentationTime=time;
  shader.vertexShader='uniform float presentationTime; varying vec3 vWaterWorld;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWaterWorld = position; transformed.y += sin(position.x*8.0+presentationTime*.9)*.009 + cos(position.z*9.0-presentationTime*.6)*.009;');
  shader.fragmentShader='uniform float presentationTime; varying vec3 vWaterWorld;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat ripple=sin(vWaterWorld.x*35.0+vWaterWorld.z*22.0+presentationTime*1.5)*sin(vWaterWorld.z*42.0-presentationTime);diffuseColor.rgb += vec3(.065,.11,.10)*smoothstep(.55,1.,ripple);');
 };
 if(quality!=='economy')sea.onBeforeCompile=water.onBeforeCompile;
 // Wind is a shader-only presentation effect; no per-tree matrix writes.
 if(quality!=='economy')for(const key of ['leaf','leafLight','cypress','crop','reed','olive','shrub']){
  const m=materials[key];m.onBeforeCompile=s=>{s.uniforms.presentationTime=time;s.vertexShader='uniform float presentationTime;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x += sin(presentationTime*1.2+position.y*3.0)*.018*max(position.y,0.0);');};
 }

 if(forge)for(const key of ['leaf','leafLight','olive','shrub','ivy'])materials[key].side=THREE.DoubleSide;

 materials.figure=figureMaterial();
 materials.figure.side=THREE.DoubleSide;
 // Awnings are single sheets of cloth, and the walker stands under them.
 for(const name of ['linen','red','sage','ochre','purple','tunicBlue'])materials[name].side=THREE.DoubleSide;
 materials.cloth=figureMaterial();
 materials.cloth.defines={CLOTH:1};
 materials.cloth.uniforms.weave={value:maps.weave};
 // Hearth smoke: a haze that is thin at the rim of every billow, or the billows show as discs.
 materials.smoke=new THREE.MeshLambertMaterial({color:'#d9d2c4',transparent:true,opacity:.2,depthWrite:false,fog:false});
 materials.smoke.onBeforeCompile=s=>{s.uniforms.hourTint=hourTint;s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=pow(abs(dot(normalize(vNormal),normalize(vViewPosition))),2.6);\n#include <opaque_fragment>').replace('uniform vec3 diffuse;','uniform vec3 diffuse,hourTint;').replace('#include <tonemapping_fragment>','gl_FragColor.rgb*=hourTint;\n#include <tonemapping_fragment>');};
 // Smoke of burning farms, seen from miles off: dark, and thin at the edge of every billow.
 materials.plume=new THREE.MeshLambertMaterial({color:'#46474a',transparent:true,opacity:.5,depthWrite:false,fog:false});
 materials.plume.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=pow(abs(dot(normalize(vNormal),isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition))),1.7);\n#include <opaque_fragment>');};
 materials.flame=new THREE.MeshBasicMaterial({color:'#ff9a2e',transparent:true,opacity:.85,depthWrite:false});materials.ember=new THREE.MeshBasicMaterial({color:'#ffd36b',transparent:true,opacity:.9,depthWrite:false});materials.soot=new THREE.MeshBasicMaterial({color:'#4a423c',transparent:true,opacity:.2,depthWrite:false});
 materials.ghost=new THREE.MeshBasicMaterial({color:'#b8e4b8',transparent:true,opacity:.28,depthWrite:false});

 return {materials,time,forge:forged,restore(){if(forge)paintSurfaces(renderer,forge);},dispose(){forge?.dispose();for(const m of Object.values(materials))m.dispose();for(const t of Object.values(maps))t.dispose();}};
}
// 'high' adds facets for rounder figures, trees and columns; instancing keeps the cost low.
/** A tunic as a lathe with folds at the hem. */
function drapedTunic(detailed){
 const profile=[[.97,-.5],[1,-.45],[.73,-.09],[.64,.05],[.72,.25],[.81,.39],[.64,.47],[.34,.50]];
 const mesh=new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),detailed?24:6),pos=mesh.attributes.position;
 for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),fold=1+.055*Math.cos(8*Math.atan2(x,z))*Math.max(0,.5-y);pos.setXYZ(i,x*fold,y,z*fold);}
 mesh.computeVertexNormals();return mesh;
}

/** A stuccoed column with its base, twenty channels, the swell of the shaft and a cushion capital; unit height and radius. */
function turnedColumn(){
 const profile=[[0,-.5],[1.3,-.5],[1.36,-.485],[1.36,-.468],[1.24,-.452],[1.08,-.446],[1.02,-.43],[1.0,-.2],[.96,.08],[.87,.36],[.85,.405],[.93,.412],[.93,.424],[.88,.43],[1.0,.442],[1.26,.466],[1.32,.48],[1.32,.5],[0,.5]];
 const mesh=new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),40),pos=mesh.attributes.position,rows=profile.length;
 for(let i=0;i<pos.count;i++){
  const row=i%rows,turn=Math.floor(i/rows);
  if(row>5&&row<11&&turn%2)pos.setXYZ(i,pos.getX(i)*.925,pos.getY(i),pos.getZ(i)*.925);
 }
 mesh.computeVertexNormals();return mesh;
}
// The long oval scutum curves around the bearer. Local +X is the outer face.
function scutum(hi) {
 const face=new THREE.SphereGeometry(1,hi?24:12,hi?12:6);
 const v=face.attributes.position;
 for(let i=0;i<v.count;i++) {
  const x=v.getX(i),z=v.getZ(i);
  v.setX(i,x*.12-z*z);
 }
 face.computeVertexNormals();
 return face;
}

/** A bush: leaves set all round an egg, each turned to the light on its own side. A few facets stand for it far off. */
function leafyBush(plain){
 const position=[],normal=[],uv=[],leaves=340,v=new THREE.Vector3(),out=new THREE.Vector3(),side=new THREE.Vector3(),up=new THREE.Vector3(),heart=new THREE.Vector3();
 for(let i=0;i<leaves;i++){
  // Five sprays round one stem, each a ball of its own, so the outline is broken as a shrub's is.
  const spray=i%5,turn=spray*2.51,k=Math.floor(i/5)+.5,y=1-2*k*5/leaves,a=k*2.399963,r=Math.sqrt(1-y*y),deep=.5*(.55+.5*noise(i,5)),far=spray?.44+.12*noise(spray,8):0;
  heart.set(Math.cos(turn)*far,spray?-.12+.3*noise(spray,4):.32,Math.sin(turn)*far);
  out.set(Math.cos(a)*r,y,Math.sin(a)*r);side.set(noise(i,1)-.5,noise(i,2)-.5,noise(i,3)-.5).cross(out).normalize();up.crossVectors(out,side).addScaledVector(out,.8).normalize();
  const w=.045+.03*noise(i,6),h=.12+.07*noise(i,7),corners=[[0,-h],[w,0],[0,h],[-w,0]];
  for(const c of [0,1,2,0,2,3]){v.copy(heart).addScaledVector(out,deep).addScaledVector(side,corners[c][0]).addScaledVector(up,corners[c][1]);position.push(v.x,v.y,v.z);normal.push(out.x+heart.x,out.y+heart.y+.25,out.z+heart.z);uv.push(.5,.5);}
 }
 const bush=new THREE.BufferGeometry();for(const [name,data,size] of [['position',position,3],['normal',normal,3],['uv',uv,2]])bush.setAttribute(name,new THREE.Float32BufferAttribute(data,size));
 bush.normalizeNormals();bush.userData.plain=plain;return bush;
}
/** A tussock: narrow blades leaning out of one root, a unit high and centred on its middle like the cone it replaces. */
function tussock(plain,blades){
 const position=[],normal=[],uv=[];
 for(let i=0;i<blades;i++){
  const a=i*2.399963,dx=Math.cos(a),dz=Math.sin(a),root=.9*Math.sqrt(i/blades),h=.62+.38*noise(i,2),lean=(.9+1.5*noise(i,3))*h,w=.17+.08*noise(i,4),x=dx*root,z=dz*root;
  const low=[[x-dz*w,-.5,z+dx*w],[x+dz*w,-.5,z-dx*w]],mid=[[x+dx*lean*.35-dz*w*.7,-.5+h*.62,z+dz*lean*.35+dx*w*.7],[x+dx*lean*.35+dz*w*.7,-.5+h*.62,z+dz*lean*.35-dx*w*.7]],tip=[x+dx*lean,-.5+h,z+dz*lean];
  for(const p of [low[0],low[1],mid[0],low[1],mid[1],mid[0],mid[0],mid[1],tip]){position.push(...p);normal.push(dx*.4,.9,dz*.4);uv.push(.5,.5);}
 }
 const tuft=new THREE.BufferGeometry();for(const [name,data,size] of [['position',position,3],['normal',normal,3],['uv',uv,2]])tuft.setAttribute(name,new THREE.Float32BufferAttribute(data,size));
 tuft.normalizeNormals();tuft.userData.plain=plain;return tuft;
}
/** A weathered block: a ball split along a few joints, its beds eaten back by rain, its arrises worn. */
function fieldstone(){
 const planes=Array.from({length:9},(_,j)=>{const a=j*2.4,y=1-2*(j+.5)/9,r=Math.sqrt(1-y*y);return [Math.cos(a)*r,y,Math.sin(a)*r,.66+.22*noise(j,9)];});
 const wave=(x,y,z)=>Math.sin(x*3.1+1.3*Math.sin(z*2.3+.6))*Math.sin(y*3.7+1.1*Math.sin(x*2.9))*Math.sin(z*3.3+1.2*Math.sin(y*3.1+1.7));
 const reach=(x,y,z)=>{let k=1;for(const [a,b,c,d] of planes)k=Math.min(k,d/Math.max(.01,x*a+y*b+z*c));
  const bed=(y+.22*x+.1*wave(x,y,z))*6.5,ledge=Math.abs(bed-Math.floor(bed)-.5);return k*(1+.07*wave(x,y,z)+.03*wave(x*2.7,y*2.7,z*2.7)+.014*wave(x*7.1,y*7.1,z*7.1))-.05*Math.max(0,1-ledge*7);};
 const cut=detail=>{const stone=new THREE.IcosahedronGeometry(1,detail),p=stone.attributes.position,n=stone.attributes.normal,v=new THREE.Vector3(),s=new THREE.Vector3(),t=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),e=detail>2?.03:.2;
  // IcosahedronGeometry repeats each corner. Share identical corners,
  // including their UVs so the texture seam stays split. Cut each once.
  const seen=new Map(),index=[],uv=stone.attributes.uv;
  for(let i=0;i<p.count;i++){
   const key=[p.getX(i),p.getY(i),p.getZ(i),uv.getX(i),uv.getY(i)].join('/');
   if(seen.has(key)){index.push(seen.get(key));continue;}
   const j=seen.size;
   seen.set(key,j);index.push(j);uv.copyAt(j,uv,i);
   v.fromBufferAttribute(p,i).normalize();s.set(...(Math.abs(v.y)>.999?[1,0,0]:[-v.z,0,v.x])).normalize();t.crossVectors(v,s);const at=(q,u,w)=>{q.copy(v).addScaledVector(s,u).addScaledVector(t,w).normalize();return q.multiplyScalar(reach(q.x,q.y,q.z));};
   // The slope is read from the shape itself, so beds and arrises stay crisp however few the faces.
   at(a,e,0).sub(at(b,-e,0));const along=a.clone();at(a,0,e).sub(at(b,0,-e));along.cross(a).normalize();if(along.dot(v)<0)along.negate();
   n.setXYZ(j,along.x,along.y,along.z);v.multiplyScalar(reach(v.x,v.y,v.z));p.setXYZ(j,v.x,v.y,v.z);
  }
  for(const [name,attr] of Object.entries(stone.attributes)){
   stone.setAttribute(name,new THREE.BufferAttribute(attr.array.slice(0,seen.size*attr.itemSize),attr.itemSize));
  }
  stone.setIndex(index);
  return stone;};
 const stone=cut(8);stone.userData.plain=cut(1);return stone;
}
export function createGeometries(detail='economy'){
 const hi=detail==='high';
 const sphere=new THREE.IcosahedronGeometry(1,hi?2:0),cone=new THREE.ConeGeometry(1,1,hi?14:5,1,true),cylinder=new THREE.CylinderGeometry(1,1,1,hi?20:4,1,!hi);
 const ring=new THREE.TorusGeometry(.25,.055,4,hi?10:8);ring.rotateX(Math.PI/2);
 // Repeated scatter keeps the town's geometry budget. Reserve a turned
 // lip and recessed throat for the vessels in front of the walker.
 const scatter = hi
   ? [[.02,0],[.07,.035],[.09,.12],[.065,.18],[.035,.2],[.035,.24]]
   : [[.02,0],[.09,.12],[.035,.24]];
 const pot=new THREE.LatheGeometry(scatter.map(([r,y])=>new THREE.Vector2(r,y)),hi?24:4);
 // One intermediate silhouette for the foreground on software. Reserve
 // the fine lathe for individual vessels or the high-detail path.
 const fieldJar=new THREE.LatheGeometry([[.049,0],[.088,.135],[.045,.198],[.046,.24]].map(([r,y])=>new THREE.Vector2(r,y)),8);
 // The same jar turned finer, for scenes with the imported art, where the walker passes close to it.
 const jar=new THREE.LatheGeometry((hi?[[.0,.004],[.02,0],[.026,.008],[.05,.03],[.074,.062],[.087,.1],[.088,.13],[.078,.158],[.054,.183],[.036,.198],[.033,.216],[.037,.23],[.046,.236],[.046,.243],[.036,.243],[.03,.226],[.03,.2]]:[[.02,0],[.074,.055],[.088,.13],[.034,.2],[.045,.24]]).map(([r,y])=>new THREE.Vector2(r,y)),hi?26:10);
 const profilePot = hi
   ? [[.02,0],[.04,.008],[.07,.035],[.09,.12],[.088,.14],[.065,.18],[.035,.2],[.035,.223],[.042,.23],[.042,.24],[.028,.24],[.028,.20],[0,.185]]
   : [[.02,0],[.073,.055],[.09,.12],[.076,.166],[.034,.201],[.035,.223],[.042,.23],[.042,.24],[.028,.24],[.028,.20],[0,.185]];
 const forumPot=new THREE.LatheGeometry(profilePot.map(([r,y])=>new THREE.Vector2(r,y)),hi?32:20);
 // Triangular prism with its ridge along x: pediments and gables.
 const prism=new THREE.CylinderGeometry(1,1,1,3,1,false);prism.rotateZ(Math.PI/2);prism.rotateX(-Math.PI/2);prism.translate(0,.5,0);prism.scale(1,1/1.5,1/1.7320508);prism.computeVertexNormals();
 const column=hi?turnedColumn():new THREE.CylinderGeometry(1,1,1,8,1,false);
 // Twelve-triangle scatter/crown mesh; keep the same axial envelope as the
 // economy icosahedron so LOD does not shrink trees or ground cover.
 const foliage=new THREE.SphereGeometry(1,6,2);foliage.scale(.8506508,.8506508,.9822469);
 // A limb: unit height and radius like `cylinder`, tapering to rounded ends (a plain tube on the economy budget).
 const capsule=hi?new THREE.CapsuleGeometry(1,2,3,8):cylinder;if(hi){capsule.scale(1,.25,1);capsule.computeVertexNormals();}
 const sail=new THREE.PlaneGeometry(1,1,12,10);
 const vertices=sail.attributes.position;
 for(let i=0;i<vertices.count;i++){
  const x=vertices.getX(i),y=vertices.getY(i);
  vertices.setZ(i,(1-4*y*y)*(.9-x*x+.04*Math.cos(44*x)));
 }
 sail.computeVertexNormals();
 // A canvas strip between the raised back rail and the front cord.
 // The turned-down edge is integral to the strip and shadows its counter.
 const canvas=(rows,cols)=>{
  const sheet=new THREE.PlaneGeometry(1,1,cols,rows),cloth=sheet.attributes.position;
  for(let i=0;i<cloth.count;i++){
   const x=cloth.getX(i),v=.5-cloth.getY(i),u=Math.min(1,v*1.2);
   const fold=Math.cos(x*6.283)*.011;
   const droop=Math.max(0,v-5/6);
   cloth.setXYZ(i,x,.1-.14*u-.081*Math.sin(Math.PI*u)-droop*(.66+fold*4)-fold,u-.5);
  }
  sheet.computeVertexNormals();
  return sheet;
 };
 // Only four public stalls stand at eye level in the square. Give them
 // curved valances without multiplying the cost across every workshop.
 const awning=hi?canvas(24,8):canvas(6,2),stallCloth=hi?awning:canvas(12,6);
 // An open transport jar with a rolled lip and recessed throat.
 const profile=[[.009,0],[.012,.014],[.029,.061],[.03,.074],[.026,.084],
  [.011,.094],[.011,.108],[.014,.11],[.014,.114],[.008,.114],[.008,.091],[0,.089]];
 const amphora=new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),hi?32:16);
 // One UV scale for both vessel profiles, including the recessed lip.
 for(const [shape,points,height] of [[forumPot,profilePot,.24],[amphora,profile,.114]]){
  const {uv}=shape.attributes;
  for(let i=0;i<uv.count;i++){
   const j=i%points.length;
   uv.setY(i,j>=points.length-3?.81+(j-points.length+3)*.094:.79*points[j][1]/height);
  }
 }
 const handle=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
  new THREE.Vector3(.009,.105,0),new THREE.Vector3(.022,.103,0),
  new THREE.Vector3(.025,.095,0),new THREE.Vector3(.021,.083,0)
 ]),hi?12:6,.003,hi?7:4,false);
 const heads={};
 if(typeof Image!=='undefined'){
  for(let i=0;i<6;i++)heads['head'+i]=headGeometry(i);
  // The facing follows the curvature of the backing, with a narrow metal rim.
  for(let i=0;i<3;i++){
   const cover=new THREE.RingGeometry(0,1,hi?40:24,hi?10:6);
   const v=cover.attributes.position;
   for(let j=0;j<v.count;j++){
    const y=v.getX(j),z=v.getY(j);
    v.setXYZ(j,.12-z*z,y,z);
    cover.attributes.uv.setXY(j,(i+.5-.49*z)/3,.5+.49*y);
   }
   cover.computeVertexNormals();
   heads['cover'+i]=cover;
  }
  // A bronze bowl with a flared neck guard, brim and crest knob.
  heads.helmet=new THREE.LatheGeometry([[.034,0],[.035,.002],[.031,.004],[.031,.008],[.029,.017],[.024,.024],[.015,.029],[.006,.031],[0,.032]].map(v=>new THREE.Vector2(...v)),24);
 }
 if(hi){
  // Beyond a street's length the plain twins stand in for the turned and leafy shapes (tiers.js).
  sphere.userData.plain=new THREE.IcosahedronGeometry(1,1);column.userData.plain=new THREE.CylinderGeometry(1,1,1,8,1,false);jar.userData.plain=new THREE.LatheGeometry([[.02,0],[.074,.055],[.088,.13],[.034,.2],[.045,.24]].map(([r,y])=>new THREE.Vector2(r,y)),7);
 }
 return {...heads,...marketWare(hi),fieldJar,bush:hi?leafyBush(foliage):foliage,boulder:hi?fieldstone():sphere,tuft:tussock(tussock(null,4),13),forumPot,jar,effigy:headGeometry(1),amphora,handle,awning,stallCloth,sail,scutum:scutum(hi),round:new THREE.SphereGeometry(1,9,6),solid:new THREE.CylinderGeometry(1,1,1,10),robe:drapedTunic(true),box:squared(new THREE.BoxGeometry(1,1,1)),drum:new THREE.CylinderGeometry(1,1,1,hi?28:8),sphere,foliage,cone,cylinder,capsule,ring,pot,prism,column,tunic:drapedTunic(hi)};
}
/** The shapes of figures seen from high up, where a man is a dozen dots tall: rounded still, with a fifth of the faces. */
export function farGeometries(){
 const plain=createGeometries('economy');
 return {...plain,sphere:new THREE.IcosahedronGeometry(1,1),capsule:new THREE.CylinderGeometry(1,1,1,5,1,false)};
}
export class Batches{
 constructor(geometries,materials){this.geometries=geometries;this.materials=materials;this.entries=new Map();this.dummy=new THREE.Object3D();this.frame=null;this.tiers=new Tiers();}
 /** Runs `draw` with everything it adds turned by `turn` about the vertical through (x, z) and moved by (dx, dz). */
 framed(x,z,turn,dx,dz,draw){
  if(!turn&&!dx&&!dz)return draw();
  const outer=this.frame,frame=new THREE.Matrix4().makeTranslation(x+dx,0,z+dz).multiply(new THREE.Matrix4().makeRotationY(turn)).multiply(new THREE.Matrix4().makeTranslation(-x,0,-z));
  this.frame=outer?outer.clone().multiply(frame):frame;
  try{return draw();}finally{this.frame=outer;}
 }
 add(shape,material,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,color=null){
  const key=`${shape}/${material}`;if(!this.entries.has(key))this.entries.set(key,[]);
  this.dummy.position.set(x,y,z);this.dummy.scale.set(sx,sy,sz);this.dummy.rotation.set(rx,ry,rz);this.dummy.updateMatrix();
  // A frame turns and moves everything added while it is set: a building square to an oblique street, a tower to its wall.
  this.entries.get(key).push({matrix:this.frame?this.frame.clone().multiply(this.dummy.matrix):this.dummy.matrix.clone(),color});
 }
 build(parent){

  const meshes=[];for(const [key,list]of this.entries){const [shape,material]=key.split('/');const mesh=new THREE.InstancedMesh(this.geometries[shape],this.materials[material],list.length);mesh.name=key;list.forEach((e,i)=>{mesh.setMatrixAt(i,e.matrix);if(e.color)mesh.setColorAt(i,new THREE.Color(e.color));});mesh.castShadow=!['grass','wheat','reed','crop','smoke'].includes(material);mesh.receiveShadow=true;mesh.computeBoundingSphere();parent.add(mesh);meshes.push(mesh);const {plain}=this.geometries[shape].userData;if(plain){const far=this.tiers.add(mesh,plain);parent.add(far);meshes.push(far);}}return meshes;
 }
}
