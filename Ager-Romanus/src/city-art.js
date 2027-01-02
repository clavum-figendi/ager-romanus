import {hourTint,sunDirection,underHour} from './hour-tint.js';
import {townMask} from './town-circuit.js';
import {streetPlan} from './town-streets.js';
import {roadSegments} from './scene-model.js';
import {wallSurface,doricShaft} from './scene-masonry.js';
import {floraMaterial} from './scene-flora.js';
// Painted city art: Tuscan temple, painted tree atlas, Tiber water, furnished yards,
// fired-clay roofs and a ground map of building shade and trampled earth.
// The circuit separates urban paving from gravel roads (Livy 41.27).
import * as THREE from 'three';
import {TREE,TREE_ATLAS_COLUMNS} from './city-sprites.js';
import {AGEING,agedMaterial} from './scene-materials.js';
import {weathered} from './art-palette.js';
import {wearSurface} from './forge.js';
import {airLight} from './scene-air.js';


const daylitVertex=`uniform vec3 sunDirection;varying vec2 surfaceUV;varying float daylight;
void main(){surfaceUV=uv;vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
 mat3 im=mat3(instanceMatrix);n=im*(n/max(vec3(.00001),vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2]))));p=instanceMatrix*p;
#endif
daylight=.74+.39*max(0.,dot(normalize(mat3(modelMatrix)*n),sunDirection));gl_Position=projectionMatrix*modelViewMatrix*p;}`;
const surfaceMaterial=(budget,map,tint='#ffffff')=>budget==='economy'
 ?new THREE.ShaderMaterial({uniforms:{sunDirection,surface:{value:map},tint:{value:new THREE.Color(tint)}},vertexShader:daylitVertex,fragmentShader:`varying vec2 surfaceUV;varying float daylight;uniform sampler2D surface;uniform vec3 tint;
void main(){gl_FragColor=vec4(texture2D(surface,surfaceUV).rgb*tint*daylight,1.);
#include <colorspace_fragment>
}`})
 :new THREE.MeshStandardMaterial({map,roughness:.88,color:tint});

/** Adds the painted materials and geometries to an art resource set. `load(key,colorSpace,repeat)` returns a texture. */
export function createCityArt(materials,geometries,load,budget,season,yearDay,forge=null){
 const time={value:0},srgb=THREE.SRGBColorSpace;
 materials['painted-palmettes']=surfaceMaterial(budget,load('painted-palmettes',srgb,true));
 // Fired-clay tegulae and imbrices on every roof, weathering with the building.
 const imbrex=forge?null:load('imbrex-roof',srgb,true);
 if(!forge)for(const [name,kind]of Object.entries(AGEING))if(kind==='roof')for(const stage of [0,1,2,3,4])
  // The painted tiles already carry weather: age them at half strength.
  materials[agedMaterial(name,stage)]=surfaceMaterial(budget,imbrex,new THREE.Color(name==='roofDark'?'#e6dcd4':'#ffffff').lerp(new THREE.Color(weathered('#ffffff',stage,true)),.5));
 const glarea=load('glarea',srgb,true);
 materials['forum-court']=surfaceMaterial(budget,glarea,'#f2ece0');
 for(const [name,surface] of [['ashlar','stone'],['polygonal','polygon']])materials[name]=forge?wearSurface(new THREE.MeshStandardMaterial({roughness:.93}),surface,forge):wallSurface(name==='polygonal');
 geometries.doric=doricShaft();
 const shaft=[[.051,0],[.052,.026],[.040,.038],[.045,.054],[.035,.070],[.033,.17],[.028,.64],[.031,.67],[.039,.684],[.045,.705],[.046,.72]];
 geometries.tuscanColumn=new THREE.LatheGeometry(shaft.map(([r,y])=>new THREE.Vector2(r,y)),budget==='economy'?6:22);
 const front=[[-.5,0,.5],[.5,0,.5],[0,1,.5]],back=front.map(([x,y])=>[x,y,-.5]),triangles=[...front,back[2],back[1],back[0]];
 for(let k=0;k<3;k++){const j=(k+1)%3;triangles.push(front[k],back[k],back[j],front[k],back[j],front[j]);}
 const pediment=new THREE.BufferGeometry();
 pediment.setAttribute('position',new THREE.Float32BufferAttribute(triangles.flat(),3));
 pediment.setAttribute('uv',new THREE.Float32BufferAttribute(triangles.flatMap(([x,y])=>[x+.5,y]),2));
 pediment.computeVertexNormals();geometries.pediment=pediment;
 // Billboard trees are batched; their feet stay on the terrain as the camera turns.
 materials.paintedTrees=underHour(new THREE.ShaderMaterial({uniforms:{grove:{value:load('grove',srgb)},clearing:{value:new THREE.Vector3()},time,season,leafTone:{value:new THREE.Vector3(1,1,1)}},side:THREE.DoubleSide,
  vertexShader:`attribute vec2 offset;attribute vec2 variation;varying vec2 treeUV;varying float shade;uniform float time;
uniform vec3 clearing;
void main(){
 if(abs(variation.y)>1.5&&distance(position.xz,clearing.xy)<clearing.z){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec4 p=modelViewMatrix*vec4(position,1.);float sway=sin(time*1.1+variation.x*17.)*.009*offset.y*offset.y;
p.xy+=vec2(offset.x*sign(variation.y)+sway,offset.y);treeUV=uv;shade=.89+.17*variation.x;gl_Position=projectionMatrix*p;}`,
  fragmentShader:`uniform sampler2D grove;uniform float season;uniform vec3 leafTone;varying vec2 treeUV;varying float shade;
void main(){vec4 leaf=texture2D(grove,treeUV);// Minification loses narrow trunks before the crown. Keep a tapered
// stem on centre at distance even on low density phone displays.
vec2 cell=fract(treeUV*vec2(4.,2.));
float projected=fwidth(treeUV.x)*4.;
float trunk=.01+.009*(1.-cell.y)+min(.019,projected*.33);
if(leaf.a<.38){
 if(projected<.025||cell.y>.35||abs(cell.x-.5)>trunk)discard;
 leaf.rgb=vec3(.106,.064,.035);
}
// The painter's evening gold is taken out of the crowns: the sun of the hour puts its own colour back.
float tone=dot(leaf.rgb,vec3(.32,.56,.12)),crown=smoothstep(.2,.42,fract(treeUV.y*2.))*smoothstep(-.02,.05,leaf.g-leaf.r*.62);leaf.rgb=mix(leaf.rgb,vec3(.8,1.06,.4)*tone*1.05,.72*crown);
vec3 seasonal=season>2.5?vec3(.91,.95,.97):season>1.5?vec3(1.06,.98,.89):vec3(1.);gl_FragColor=vec4(leaf.rgb*shade*seasonal*leafTone,1.);
#include <colorspace_fragment>
}`}));
 materials.treeShade=new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,side:THREE.DoubleSide,
  vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 st;void main(){vec2 p=st*2.-1.;gl_FragColor=vec4(.071,.082,.032,.24*(1.-smoothstep(.05,1.,dot(p,p))));
#include <colorspace_fragment>
}`});
 materials.flora=underHour(floraMaterial(time,season,yearDay,materials.paintedTrees.uniforms.leafTone));
 // River and sea: depth from the shore grid deepens the colour, foam and caustics lie along the bank, and the surface mirrors
 // the sky of the hour the more the flatter it is looked over. One water: `salt` runs from the river's (0) to the sea's (1),
 // and a river carries the soil of its country (`silt`, and how much).
 const waters={time,tone:{value:new THREE.Vector3(1,1,1)},freshTone:{value:new THREE.Vector3(1,1,1)},silt:{value:new THREE.Vector4()},hourTint,...airLight};
 for(const kind of ['water','sea'])materials[kind]=new THREE.ShaderMaterial({uniforms:waters,
  vertexShader:'attribute float shore,bankHeight,salt;varying float depth,bed,sea;varying vec3 place;void main(){depth=shore;bed=bankHeight;sea=salt;place=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying float depth,bed,sea;varying vec3 place;uniform float time;uniform vec3 tone,freshTone,hourTint,seaWind,airSun,airZenith,airHorizon,airBeam;uniform vec4 silt;
float hash(vec2 v){v=fract(v*vec2(.1031,.1030));v+=dot(v,v.yx+33.33);return fract((v.x+v.y)*v.x);}
float flowNoise(vec2 p){vec2 c=floor(p),v=fract(p);v=v*v*(3.-2.*v);return mix(mix(hash(c),hash(c+vec2(1.,0.)),v.x),mix(hash(c+vec2(0.,1.)),hash(c+1.),v.x),v.y);}
// Height and slope of the ripples: noise and its gradient, so that the mirror breaks where the light does.
vec3 swell(vec2 p){vec2 c=floor(p),v=fract(p),u=v*v*(3.-2.*v),du=6.*v*(1.-v);float a=hash(c),b=hash(c+vec2(1.,0.)),d=hash(c+vec2(0.,1.)),e=hash(c+1.);
 return vec3(mix(mix(a,b,u.x),mix(d,e,u.x),u.y),du.x*mix(b-a,e-d,u.y),du.y*mix(d-a,e-b,u.x));}
void main(){
 vec2 p=place.xz;vec3 toEye=cameraPosition-place;float distance=length(toEye);toEye/=distance;
 float t=time*.28,grain=length(fwidth(p));
 float pool=flowNoise(p*.86+vec2(.02*t,0.)),gust=flowNoise(p*2.9-vec2(0.,t*.17)),wide=flowNoise(p*.071+vec2(t*.06,-t*.04));
 vec2 q=p+vec2(pool,gust)*.115;
 float lod=1.-smoothstep(.015,.07,grain),middle=1.-smoothstep(.06,.4,grain),large=1.-smoothstep(.5,3.4,grain);
 vec3 s1=swell(q*vec2(9.,21.)+vec2(-t*.73,t*1.4)),s2=swell(q*vec2(22.,51.)+vec2(t*.7,t*2.3)),s3=swell(p*vec2(1.6,3.1)+vec2(t*.5,-t*.9)),s4=swell(p*vec2(.33,.62)-vec2(t*.21,t*.34));
 float chop=mix(.5,s1.x,middle),ripple=mix(.5,s2.x,lod);
 // Rivers are smoother than the open sea; the wind roughens both in patches.
 float rough=mix(.35,1.,sea)*(.55+.9*wide)*smoothstep(-.1,1.2,depth+.4);
 vec2 slope=(s1.yz*.05*middle+s2.yz*.045*lod+s3.yz*vec2(.055,.05)*large+s4.yz*vec2(.05,.045))*rough;
 // Oblique swells arrive in trains. Their gradients bend both the sun path and the reflected sky.
 float breeze=length(seaWind.xy);
 vec2 wind=seaWind.xy/max(.01,breeze),across=vec2(-wind.y,wind.x);
 vec2 seaAt=vec2(dot(p,wind),dot(p,across));
 float travel=t*(.72+.42*breeze);
 vec3 phase=vec3(3.1*seaAt.x,6.2*seaAt.x+1.7*seaAt.y,11.3*seaAt.x-3.6*seaAt.y)
            -travel*vec3(2.8,4.05,5.6)+pool*1.5;
 vec3 waves=cos(phase)*vec3(.046*large,.035*middle,.024*middle);
 slope+=rough*breeze*(wind*dot(waves,vec3(1.))+across*(waves.y*.27-waves.z*.32));
 if(seaWind.z>.0&&lod>0.){
  vec2 drops=p*9.,cell=floor(drops);
  float age=fract(hash(cell)+time*1.7);
  vec2 at=fract(drops)-.5;
  float radius=length(at),ring=radius-.46*age;
  slope+=seaWind.z*lod*.15*at/max(.01,radius)*sin(ring*74.)*exp(-180.*ring*ring)*(1.-age);
 }
 vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
 float light=.52*mix(.5,s3.x,large)+.31*chop+.17*ripple;
 float shore=depth+.16*(gust-.5)+.07*(chop-.5);
 float channel=smoothstep(-.09,mix(.38,1.9,sea),shore),abyss=smoothstep(1.4,9.,shore)*sea;
 vec3 edge=mix(vec3(.076,.203,.184),vec3(.085,.36,.34),sea);
 vec3 deep=mix(mix(vec3(.017,.102,.137),vec3(.012,.1,.165),sea),vec3(.006,.036,.094),abyss);
 vec3 c=mix(edge,deep,channel)*mix(freshTone,tone,sea)*(.76+.3*pool+.2*light);c=mix(c,silt.rgb*mix(1.25,.8,channel)*(.7+.42*pool+.3*light),silt.a*.7*(1.-sea));
 // Refracted patches of shingle and dark seagrass in the shallows, hidden by river sediment.
 float clearBed=(1.-channel)*mix(1.-silt.a,1.,sea)*middle;
 if(clearBed>.01){
  vec2 bedAt=p+slope*(.16+.21*channel);
  float grass=smoothstep(.48,.72,flowNoise(bedAt*4.4)*.72+flowNoise(bedAt*19.)*.28);
  float gravel=flowNoise(bedAt*98.);
  c=mix(c,mix(vec3(.14,.32,.25)*(.62+.82*gravel),vec3(.028,.14,.115),grass)*mix(freshTone,tone,sea),clearBed*.53);
 }
 // Intersect refracted ridges on the bed. Fade in deep water and at distance.
 vec2 rays=q*19.+vec2(chop,ripple)*1.9;
 float lens=abs(sin(rays.x+t*.7)+cos(rays.y-.4*t)+sin(dot(rays,vec2(.61,.76))-t));
 c+=vec3(.094,.122,.082)*(1.-smoothstep(.01,.19+fwidth(lens),lens))*lod*(1.-channel);
 // The mirror: little of the sky from above, nearly all of it along the water. Far waves face the eye, so the horizon stays a line.
 float face=max(dot(n,toEye),0.),fresnel=.02+.98*pow(1.-clamp(face+.055*rough*smoothstep(20.,300.,distance),0.,1.),5.);
 vec3 r=reflect(-toEye,n);r.y=abs(r.y)+.02;
 vec3 sky=mix(airHorizon,airZenith,pow(clamp(r.y,0.,1.),.42));
 c=mix(c*hourTint,sky,clamp(fresnel,0.,.94));
 float beam=max(dot(normalize(r),airSun),0.),sparkle=pow(beam,mix(420.,90.,smoothstep(5.,220.,distance)))*smoothstep(.0,.08,airSun.y+.05);
 c+=airBeam*(sparkle*mix(2.6,1.15,smoothstep(5.,220.,distance))+.05*pow(beam,14.))*smoothstep(-.05,.35,shore);
 // Long ribbons of foam break only over shoals, then subside in the troughs.
 float shoal=sea*middle*(1.-smoothstep(.04,.85,shore))*smoothstep(-.07,.035,shore);
 float runup=sin(shore*19.+travel*3.6+pool*3.+gust*.58);
 float froth=shoal*smoothstep(.46,.93,runup+.36*(ripple-.5))*smoothstep(.21,.88,chop+.25*gust);
 c=mix(c,vec3(.62,.75,.72)*hourTint,froth*.67);
 float crest=smoothstep(.66,.84,s2.x)*smoothstep(.6,.8,s1.x)*lod*smoothstep(.5,.8,wide+.3*gust);
 c+=vec3(.3,.32,.29)*crest*mix(.25,1.,sea)*airBeam.g*.6;
 float wash=shore+.037*sin(3.*t+pool*14.)+.051*(ripple-.5);
 float rim=1.-smoothstep(.006,.077+grain,abs(wash+.018)),lace=1.-smoothstep(.002,.022+grain,abs(wash-.073)),breaker=(1.-smoothstep(.02,.16+grain,abs(wash-.32-.12*sin(t*1.7+wide*18.))))*smoothstep(.45,.7,gust);
 c+=vec3(.37,.45,.42)*mix(.27,1.,sea)*(rim+.39*lace+.3*breaker*sea)*smoothstep(.28,.78,chop)*(.35+.65*clamp(airBeam.g,0.,1.));
 // Blend to the same silt as the dry bank just before the two surfaces meet.
 float shallows=smoothstep(.003,.023,bed+.016*(chop-.5)+.018*(gust-.5));
 c=mix(c,vec3(.068,.046,.021)*(.66+.76*ripple),shallows);
 gl_FragColor=vec4(max(c,vec3(.001)),.3+.27*(light-.5));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
 function batchTrees(group,trees,ground){
  if(!trees.length)return;
  const points=[],offsets=[],uvs=[],variation=[],shadows=[],shadowUV=[],corners=[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]];
  for(const {x,z,height,species,seed}of trees){
   const y=ground(x,z),size=height*(species===TREE.cypress?.25:.49);
   for(const [u,v]of corners){
    const root=species>=TREE.palm?.062:.033;
    points.push(x,y-.008-height*root,z);offsets.push((u-.5)*height,v*height*(1+root));variation.push(seed,seed>.5?-2:2);
    uvs.push(((species%TREE_ATLAS_COLUMNS)+u)/TREE_ATLAS_COLUMNS,1-(Math.floor(species/TREE_ATLAS_COLUMNS)+1-v)/2);
    const sx=x+(u-.5)*size*2+.18*height,sz=z+(v-.5)*size*1.35+.14*height;shadows.push(sx,ground(sx,sz)+.016,sz);shadowUV.push(u,v);
   }
  }
  const tree=new THREE.BufferGeometry();
  for(const [name,values,size]of [['position',points,3],['offset',offsets,2],['variation',variation,2],['uv',uvs,2]])tree.setAttribute(name,new THREE.Float32BufferAttribute(values,size));
  const mesh=new THREE.Mesh(tree,materials.paintedTrees);mesh.name='painted grove';mesh.frustumCulled=false;group.add(mesh);
  const shadow=new THREE.BufferGeometry();shadow.setAttribute('position',new THREE.Float32BufferAttribute(shadows,3));shadow.setAttribute('uv',new THREE.Float32BufferAttribute(shadowUV,2));
  const shade=new THREE.Mesh(shadow,materials.treeShade);shade.name='grove shade';shade.renderOrder=1;group.add(shade);
 }
 return {batchTrees,time};
}

/** Distance from shore, interpolated at parcel corners, for the water shader. */
export function coastGrid(map){
 const {width,height,tiles}=map,distance=new Uint8Array(width*height).fill(8);
 for(let i=0;i<tiles.length;i++){if(tiles[i].terrain!=='water'){distance[i]=0;continue;}if(i%width)distance[i]=Math.min(distance[i],distance[i-1]+1);if(i>=width)distance[i]=Math.min(distance[i],distance[i-width]+1);}
 for(let i=tiles.length-1;i>=0;i--){if(i%width<width-1)distance[i]=Math.min(distance[i],distance[i+1]+1);if(i+width<tiles.length)distance[i]=Math.min(distance[i],distance[i+width]+1);}
 const cell=(a,b)=>distance[Math.max(0,Math.min(height-1,b))*width+Math.max(0,Math.min(width-1,a))];
 return (x,z)=>(cell(x,z)+cell(x-1,z)+cell(x,z-1)+cell(x-1,z-1))/4-.45;
}

/** An Etrusco-Italic (Tuscan) temple: high podium, deep porch, stuccoed columns, painted terracotta
 * frieze and antefixes under a tiled roof (Vitruvius 4.7). `put` is the batch's add, weathered by the caller. */
export function addTuscanTemple(put,x,ground,z,detailed=true){
 const at=(shape,material,dx,y,dz,w,h,d,rx=0,ry=0,rz=0)=>put(shape,material,x+dx,ground+y,z+dz,w,h,d,rx,ry,rz),box=(m,dx,y,dz,w,h,d)=>at('box',m,dx,y,dz,w,h,d);
 box('stone',0,.082,-.055,.78,.164,.78);box('marble',0,.168,-.055,.81,.025,.81);box('ochre',0,.405,-.19,.55,.45,.43);box('red',0,.214,-.19,.557,.064,.434);
 box('door',0,.35,.033,.172,.32,.022);box('bronze',0,.497,.049,.19,.018,.025);
 for(const side of [-1,1]){box('bronze',side*.089,.348,.049,.013,.315,.019);at('sphere','gold',side*.023,.355,.055,.009,.009,.008);}
 for(let step=0;step<5;step++)box('stone',0,.017*(step+1),.475-step*.032,.39,.034*(step+1),.043);
 for(const dz of [.242,.07,-.35])for(const dx of [-.30,-.10,.10,.30]){if(dz!==.242&&Math.abs(dx)<.2)continue;box('marble',dx,.193,dz,.081,.025,.081);if(detailed)at('tuscanColumn','marble',dx,.204,dz,.86,.61,.86);else at('column','marble',dx,.204+.22,dz,.034,.44,.034);box('marble',dx,.649,dz,.091,.02,.091);}
 box('timber',0,.669,-.049,.79,.036,.81);box('painted-palmettes',0,.710,-.049,.8,.057,.82);box('marble',0,.748,-.049,.834,.018,.85);at('pediment','ochre',0,.754,-.049,.84,.164,.852);
 for(const end of [-1,1]){const face=-.049+end*.43;at('pediment','red',0,.764,face,.708,.123,.013);at('sphere','gold',0,.812,face+end*.01,.037,.038,.009);
  for(const sign of [-1,1]){at('box','marble',sign*.213,.838,face,.457,.018,.035,0,0,-sign*.373);at('box','gold',sign*.114,.805,face+end*.011,.084,.01,.01,0,0,-sign*.29);}}
 for(const sign of [-1,1]){at('box','roof',sign*.215,.849,-.049,.472,.034,.90,0,0,-sign*.373);if(detailed)for(let i=0;i<12;i++)at('sphere','pot',sign*.432,.782,-.468+i*.077,.014,.022,.015);at(detailed?'jar':'pot','pot',sign*.405,.765,.387,.29,.49,.29);}
 at('cylinder','roofDark',0,.947,-.049,.023,.90,.023,Math.PI/2);
 if(detailed){
  // Paired timber doors, bronze strap hinges, a recessed coffered porch and
  // terracotta cover tiles above the tegulae. Dimensions are in town parcels.
  for(const side of [-1,1]){
   for(let leaf=0;leaf<3;leaf++) box('wood',side*(.015+leaf*.027),.348,.046,.025,.296,.006);
   for(const h of [.236,.462]){
    box('bronze',side*.054,h,.051,.072,.012,.008);
    for(const d of [.03,.069])at('sphere','gold',side*d,h,.057,.0035,.0035,.003);
   }
   for(let i=0;i<5;i++){
    box('timber',side*(.035+i*.073),.642,.174,.017,.024,.33);
    box('red',side*(.035+i*.073),.642,.346,.023,.027,.02);
   }
   for(let i=0;i<13;i++){
    const dz=-.467+i*.07;
    at('cylinder','roofDark',side*.217,.875,dz,.009,.463,.009,0,0,side*1.193);
   }
  }
  for(const dz of [.106,.185,.266])box('ochre',0,.636,dz,.71,.011,.014);
  for(let i=0;i<9;i++){
   const a=Math.PI*i/8;
   at('sphere','gold',.053*Math.cos(a),.807+.053*Math.sin(a),.394,.006,.006,.004);
  }
 }
 box('stone',.30,.056,.39,.13,.112,.104);box('marble',.30,.117,.39,.147,.014,.118);at(detailed?'forumPot':'fieldJar','bronze',.30,.124,.39,.46,.34,.46);
}

/** Yard furniture by role: a taberna's awning and counter on a street front, otherwise a walled garden bed;
 * amphorae, timber stacks, vegetable rows. */
export function furnishYard(put,tile,role,x,y,z,shopfront=false,detailed=true){
 // The software path keeps one jar per yard to hold its triangle budget.
 let jars=0;const id=tile.id,at=(shape,m,dx,h,dz,w,sy,d,rx=0,ry=0,rz=0)=>put(shape,m,x+dx,y+h,z+dz,w,sy,d,rx,ry,rz),jar=(dx,dz,s)=>{
  if(!detailed&&jars++)return;
  // The yard's foundation is a translucent dirt decal, not a solid floor.
  // A low paving stone reaches through it into the slope under each jar.
  at('box','stone',dx,-.036,dz,.16*s,.12,.16*s);
  at(detailed?'jar':role==='housing'?'fieldJar':'pot','pot',dx,.024,dz,s,s,s);
 };
 if(role==='housing'){
  const side=id%2===0?1:-1;
  if(shopfront){for(const dx of [-.16,.16])for(const dz of [.38,.46])at('cylinder','timber',dx,.159,dz,.011,.27,.011);
   for(let strip=0;strip<7;strip++)at('box',strip%3?'linen':id%2?'sage':'red',(strip-3)*.052,.303,.409,.053,.016,.17,-.09);
   at('box','wood',0,.092,.425,.23,.08,.10);
   for(const dx of [-.085,.085])at('box','wood',dx,.018,.425,.025,.08,.085);
   jar(-.24,.445,.49);}
  else{at('box','stone',side*.43,.076,.10,.047,.12,.60);at('box','stone',side*.31,.078,.402,.29,.12,.045);for(let i=0;i<4;i++)at('sphere',i%2?'olive':'leaf',side*.35,.105,-.12+i*.13,.043,.06,.047);
   at('box','wood',-.16,.089,.415,.23,.026,.06);for(const dx of [-.23,-.09])at('box','stone',dx,.056,.415,.031,.055,.046);}
  jar(side*.345,-.44,.62);jar(side*.24,-.44,.45);
  if(detailed&&shopfront){
   // Folded cloth and small wares underneath the street awning.
   for(let i=0;i<3;i++)at('box',['linen','red','sage'][i],-.063,.139+i*.011,.425,.072,.011,.077);
   for(const dx of [.025,.077]){
    at('amphora','pot',dx,.133,.425,.63,.63,.63);
    for(const side of [-1,1])at('handle','pot',dx,.133,.425,.63,.63,.63,0,side<0?Math.PI:0);
   }
   for(const dx of [-.165,.165])at('cylinder','bronze',dx,.261,.45,.014,.017,.014);
  }
 }else if(role==='granary'||role==='workshop'||role==='smithy'){
  for(let i=0;i<5;i++)jar(-.37+i%3*.082,.31+Math.floor(i/3)*.08,.54+(i%2)*.12);
  for(let i=0;i<3;i++)at('cylinder','timber',.32,.07+i*.047,.35,.031,.24,.031,0,0,Math.PI/2);
 }else if(role==='farm')for(let i=0;i<3;i++){at('box','earth',-.28+i*.095,.033,.34,.081,.026,.21);for(let j=0;j<3;j++)at(detailed?'sphere':'foliage','shrub',-.28+i*.095,.07,.25+j*.072,.031,.044,.029);}
}

// Red stores building shade, green trampled earth. One map shades grass, fields and streets, so a
// gate's shadow crosses the edge of the road continuously.
const SHADOW_SHAPES=/^(roman_house_|rome_|box$|pediment$|tuscanColumn$|column$)/,NO_SHADOW=/^(earth|artRoad|artRoadPaved|forum-court|flame|ghost)$/;
/** Pixels for each parcel of the ground's shading: at 2048 across nobody could tell it from 4096. */
export const groundPixels=map=>Math.min(24,2048/Math.max(map.width,map.height));
export function townGroundMap(canvas,map,definitions,batches,ground){
 const pixels=groundPixels(map);
 canvas.width=Math.ceil(map.width*pixels);canvas.height=Math.ceil(map.height*pixels);
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 ctx.fillStyle='#000';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.scale(pixels,pixels);ctx.globalCompositeOperation='lighter';
 const yard=(x,z,w,d)=>{ctx.save();ctx.translate(x,z);ctx.scale(w,d);const wash=ctx.createRadialGradient(0,0,.27,0,0,1);wash.addColorStop(0,'rgba(0,235,0,1)');wash.addColorStop(.61,'rgba(0,162,0,.77)');wash.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=wash;ctx.fillRect(-1,-1,2,2);ctx.restore();};
 const streets=streetPlan(map);
 for(const t of map.tiles){const b=t.building;if(t.road){const [sx,sz]=streets.point(t.id);yard(sx,sz,.77,.77);}if(!b||b.type==='annex'||b.type==='road')continue;const size=definitions?.[b.type]?.footprint===2?2:1;yard(t.x+size*.5,t.y+size*.5,size*.96,size*1.05);}
 // Bake local contact underneath the footprints; imported houses keep their own orientation and roof heights.
 ctx.globalCompositeOperation='lighten';ctx.fillStyle='rgb(160,0,0)';ctx.shadowColor='#7b0000';ctx.shadowBlur=1.7;
 const corners=(lo,hi)=>[lo.x,hi.x].flatMap(x=>[lo.y,hi.y].flatMap(y=>[lo.z,hi.z].map(z=>[x,y,z]))),cache=new Map(),silhouette=new Path2D();
 for(const [key,instances]of batches.entries){
  const [shape,material]=key.split('/');if(!SHADOW_SHAPES.test(shape)||NO_SHADOW.test(material))continue;
  if(!cache.has(shape)){const geometry=batches.geometries[shape];geometry.computeBoundingBox();const bounds=geometry.boundingBox;
   if(shape==='box'||shape==='column'||shape==='tuscanColumn')cache.set(shape,corners(bounds.min,bounds.max));
   else{const pts=geometry.attributes.position,vertices=[],stride=Math.max(1,Math.floor(pts.count/240));for(let i=0;i<pts.count;i+=stride)vertices.push([pts.getX(i),pts.getY(i),pts.getZ(i)]);cache.set(shape,vertices);}}
  for(const {matrix}of instances){
   const m=matrix.elements,base=ground(m[12],m[14]);
   const pts=cache.get(shape).map(([x,y,z])=>{const h=Math.max(0,m[1]*x+m[5]*y+m[9]*z+m[13]-base);return [m[0]*x+m[4]*y+m[8]*z+m[12]+h*.045,m[2]*x+m[6]*y+m[10]*z+m[14]+h*.015];}).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
   if(pts.at(-1)[0]-pts[0][0]<.09)continue;
   // Monotone-chain convex hull of the projected silhouette.
   const hull=[];for(const half of [pts,pts.slice().reverse()]){const lower=[];for(const p of half){while(lower.length>1){const a=lower.at(-2),b=lower.at(-1);if((b[0]-a[0])*(p[1]-a[1])>(b[1]-a[1])*(p[0]-a[0]))break;lower.pop();}lower.push(p);}hull.push(...lower.slice(0,-1));}
   hull.forEach(([x,z],i)=>i?silhouette.lineTo(x,z):silhouette.moveTo(x,z));silhouette.closePath();
  }
 }
 ctx.fill(silhouette);
 // Blue is a continuous street cross section. Taking the maximum across
 // strokes joins bends and junctions without a seam or stacked decals.
 ctx.shadowColor='transparent';
 ctx.lineCap='round';
 ctx.beginPath();
 for(const {tile,x,z,dx,dz} of roadSegments(map)){
  if(tile.terrain==='water')continue;
  ctx.moveTo(x,z);ctx.lineTo(x+dx,z+dz);
 }
 for(let i=0;i<12;i++){
  ctx.lineWidth=.61-i*.05;
  ctx.strokeStyle='rgb(0,0,'+Math.round(255*(i+1)/12)+')';
  ctx.stroke();
 }
 // Keep the RGB cross-sections. Outside the town store half alpha
 // (not zero, as canvas would lose the colour of transparent pixels).
 const inside=townMask(map);
 ctx.globalCompositeOperation='destination-out';ctx.fillStyle='rgba(0,0,0,.5)';ctx.beginPath();
 for(let z=0;z<map.height;z++){
  let start=0;
  for(let x=0;x<=map.width;x++)if(x===map.width||inside[z*map.width+x]){
   if(x>start)ctx.rect(start,z,x-start,1);
   start=x+1;
  }
 }
 ctx.fill();
}
