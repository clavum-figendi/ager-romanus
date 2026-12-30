import {townOf} from './towns.js';
import {exchangePlan, raiseCounter} from './scene-exchange.js';
import {streetMarks} from './street-business.js';
import {naturalGroundMesh} from './natural-terrain.js';
import {annexe,waysOf,dwelling,premises,temple,lesser,life} from './building-ways.js';
import {fabricOf,gardensOf} from './town-fabric.js';
import {gravesOf,strew} from './wayside.js';
import {JARS,CLOTHS,mannersOf} from './local-life.js';
import {forumCourt,forumPlan,tower,gate,doricTemple} from './scene-civic.js';
import {plantLandscape,streamFlora} from './scene-flora.js';
import * as THREE from 'three';
import {value} from './landform.js';
import {localTrees,lookFor,treeFor} from './place-look.js';
import {stances,townMask,townWalls,wallPieces,withinWalls} from './town-circuit.js';
import {seaParcels} from './water-bodies.js';
import {scaffoldStage,houseTradition,noise,heightAt,visualFor,roadSegments,wearStage,townYears,pavedStreets,housingStanding,houseLevel,greekTemples,templeOrder,masonryOf,reliefTower,WILD} from './scene-model.js';
import {coastGrid,addTuscanTemple,furnishYard} from './city-art.js';
import {TREE} from './city-sprites.js';
import {Batches,agedMaterial} from './scene-materials.js';
import {artModelFor,artScaleFor} from './scene-art.js';
import {LEVELS} from './pace.js';
import {complete} from './scene-preparation.js';

// The crops of a stall: the plain material that stands for each on machines without a graphics chip, and the two tints of its fruit.
const CROPS=Object.freeze({
 apples:['red','#a2402c','#bd8a40'],quinces:['flowerY','#d9ab3f','#c3b35a'],cabbages:['sage','#86a05a','#a9b87c'],
 figs:['purple','#5d3a48','#7f5a52'],onions:['linen','#dccaa4','#b98f63'],olives:['dark','#59643a','#3f3a2c'],
});

// SwiftShader pays disproportionately for many tiny instanced primitives. Bake
// only static landscape transforms on that backend: same triangles/materials,
// indexed UV0/AO1 data and normals; no authored shell or foliage is removed.
// Moving actors remain instanced. Generated buffers are landscape-owned.
export function bakeStaticBatches(group){
 return complete(bakeSteps(group));
}
function* bakeSteps(group){
 const ownedMaterials=[],windMaterials=new Map(),matrix=new THREE.Matrix4(),turned=new THREE.Matrix3();
 for(const mesh of [...group.children]){
  if(!mesh.isInstancedMesh)continue;
  yield;
  const source=mesh.geometry,{position,normal}=source.attributes,count=position.count,g=new THREE.BufferGeometry();
  const out=Object.fromEntries(Object.entries(source.attributes).map(([key,a])=>[key,new a.array.constructor(a.array.length*mesh.count)]));
  const p=position.array,v=normal?.array,at=out.position,nt=out.normal,rest=Object.entries(source.attributes).filter(([key])=>key!=='position'&&key!=='normal').map(([key,a])=>[out[key],a.array]);
  const index=source.index?.array,perIndex=index?.length??count,indices=count*mesh.count<65536?new Uint16Array(perIndex*mesh.count):new Uint32Array(perIndex*mesh.count);
  const wind=mesh.material.uniforms?.effect?.value===1?new Float32Array(count*mesh.count*4):null;
  // Written straight into the joined arrays: a copy of the shape for each of some thousand instances stood the town still.
  for(let i=0;i<mesh.count;i++){
   if(i&&i%256===0)yield;
   mesh.getMatrixAt(i,matrix);const m=matrix.elements,first=i*count,w=m[15]||1;
   for(let j=0,k=first*3;j<p.length;j+=3,k+=3){
    const x=p[j],y=p[j+1],z=p[j+2];
    at[k]=(m[0]*x+m[4]*y+m[8]*z+m[12])/w;at[k+1]=(m[1]*x+m[5]*y+m[9]*z+m[13])/w;at[k+2]=(m[2]*x+m[6]*y+m[10]*z+m[14])/w;
   }
   if(v){
    const n=turned.getNormalMatrix(matrix).elements;
    for(let j=0,k=first*3;j<v.length;j+=3,k+=3){
     const x=v[j],y=v[j+1],z=v[j+2],a=n[0]*x+n[3]*y+n[6]*z,b=n[1]*x+n[4]*y+n[7]*z,c=n[2]*x+n[5]*y+n[8]*z,l=Math.sqrt(a*a+b*b+c*c)||1;
     nt[k]=a/l;nt[k+1]=b/l;nt[k+2]=c/l;
    }
   }
   for(const [to,from]of rest)to.set(from,i*from.length);
   for(let j=0,k=i*perIndex;j<perIndex;j++,k++)indices[k]=first+(index?index[j]:j);
   if(wind)for(let j=0,k=first*4;j<count;j++,k+=4){const y=p[j*3+1],amount=.018*Math.max(y,0);wind[k]=m[0]*amount;wind[k+1]=m[1]*amount;wind[k+2]=m[2]*amount;wind[k+3]=y*3;}
  }
  for(const [key,a]of Object.entries(source.attributes))g.setAttribute(key,new THREE.BufferAttribute(out[key],a.itemSize,a.normalized));
  g.setIndex(new THREE.BufferAttribute(indices,1));let material=mesh.material;
  if(wind){
   g.setAttribute('batchWind',new THREE.BufferAttribute(wind,4));
   if(!windMaterials.has(material)){
    const m=material.clone();m.uniforms=material.uniforms; // Keep the live presentation clock, not a cloned value.
    m.vertexShader='attribute vec4 batchWind;\n'+m.vertexShader.replace('else if(e>.5)p.x+=sin(presentationTime*1.2+p.y*3.)*.018*max(p.y,0.);','else if(e>.5)p+=sin(presentationTime*1.2+batchWind.w)*batchWind.xyz;');
    windMaterials.set(material,m);ownedMaterials.push(m);
   }
   material=windMaterials.get(material);
  }
  g.computeBoundingBox();g.computeBoundingSphere();const replacement=new THREE.Mesh(g,material);
  replacement.name=mesh.name;replacement.castShadow=mesh.castShadow;replacement.receiveShadow=mesh.receiveShadow;replacement.renderOrder=mesh.renderOrder;
  group.remove(mesh);group.add(replacement);mesh.dispose();
 }
 return ownedMaterials;
}

export function buildLandscape(...args){return complete(landscapeSteps(...args));}
export function* landscapeSteps(world,definitions,heights,geometries,materials,quality,art=null,{softwareBatching=false,bake=softwareBatching}={}){
 const greek=greekTemples(world),marks=streetMarks(world);
 const junonia=world.geography?.placeId==='carthage'&&world.startYearBCE===122;
 const camp=(junonia||world.geography?.placeId==='carthage'&&world.startYearBCE===44)&&world.day<3600;
 const stand=stances(world.map,world.geography?.placeId);
 yield;
 const map=world.map,group=new THREE.Group(),b=new Batches({...geometries,...art?.geometries},{...materials,...art?.materials}),visualCounts={},artCounts={},large=map.width*map.height>1600;
 // Software LOD is independent of requested quality: auto retains 'high' for
 // the hardware path while selecting economy shaders on SwiftShader.
 const economy=softwareBatching||quality==='low'||quality==='economy';
 const botanical=art?.materials.flora && !large && quality!=='low';
 const ground=(x,z)=>heightAt(x,z,map,heights),landmarkBounds=[];
 // Weathering stage of the building being drawn (1 = settled: the base materials).
 let wear=1;const W=m=>agedMaterial(m,wear);
 // Painted city art: billboard trees are collected here and batched once; `put` weathers like box().
 const look=lookFor(world.geography),extraTrees=localTrees(world.geography),cityArt=art?.cityArt,trees=[],put=(shape,m,...rest)=>b.add(shape,W(m),...rest),grove=(x,z,height,species)=>trees.push({x,z,height:height*(art?.house?.72+.62*noise(Math.round(x*41),Math.round(z*59))**1.3:1),species,seed:noise(Math.round(x*37),Math.round(z*53))});
 // The four designs of house are dealt out by lot, so that a street of even-numbered parcels is not all of one kind.
 const regionalModel=(type,id)=>art&&artModelFor(type,type==='housing'?Math.floor(noise(id,29)*4096):id,art.culture);
 // Where the finer houses are drawn, what stands on a lot follows the place, the household's means and the lot's own draw.
 const ways=art?.house?waysOf(world.geography):null;
 const manners=ways?mannersOf(world):null;
 if(ways){
  // Jars are of the makes that reached the place, in the clays they were thrown from.
  const add=b.add,clay=manners.clays.map(c=>{const k=new THREE.Color(c),base=b.materials.pot.color;return k.setRGB(k.r/base.r,k.g/base.g,k.b/base.b);});
  b.add=function(shape,m,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,color=null){
   if(shape!=='jar'||m!=='pot')return add.call(b,shape,m,x,y,z,sx,sy,sz,rx,ry,rz,color);
   const n=k=>noise(Math.round(x*97),Math.round(z*89)+k),make=manners.jars[Math.floor(n(1)*n(2)*manners.jars.length*1.6)%manners.jars.length],squat=make==='storage'||make==='water',size=.24*(squat?.95:1.18)*(.86+.28*n(3)),wide=size*(squat?1:.82);
   b.geometries[`jar-${make}`]??=art.jar(make,JARS[make]);
   return add.call(b,`jar-${make}`,m,x,y,z,sx*wide,sy*size,sz*wide,rx,ry+n(4)*6,rz,clay[Math.floor(n(5)*clay.length)]);
  };
 }
 const lodge=(t,type,level,rank)=>{const made=type==='housing'?dwelling(ways,t.id,level,rank):premises(ways,type,t.id);b.geometries[made.key]??=art.house(made);return made.key;};
 // The parcel being drawn: the walls and roofs of its lesser buildings share one coat of paint and one age.
 let seat=0,coat=null;const raise=(made,...rest)=>{b.geometries[made.key]??=art.house(made);b.add(made.key,'edifice',...rest,coat);};
 const box=(m,x,y,z,w,h,d,ry=0)=>coat&&(m==='plaster'||m==='ochre')&&h>.1&&w>.14&&d>.05?b.add('wallblock','edifice',x,y-h/2,z,w,h,d,0,ry,0,coat):b.add('box',W(m),x,y,z,w,h,d,0,ry);
 const post=(x,y,z,h=.5,r=.025,m='timber')=>b.add('cylinder',W(m),x,y+h/2,z,r,h,r);
 const scatterMaterials=new Set(['ivy','leaf','leafLight','shrub','olive','cypress','rock','flowerR','flowerW','flowerY']);
 const sphere=(m,x,y,z,w,h=w,d=w)=>b.add(!scatterMaterials.has(m)?'sphere':economy||m.startsWith('flower')?'foliage':m==='rock'?'boulder':'bush',!economy&&m==='rock'?'crag':m,x,y,z,w,h,d);
 const beam=(m,a,c,r=.02)=>{const d=new THREE.Vector3(...c).sub(new THREE.Vector3(...a)),mid=new THREE.Vector3(...a).add(new THREE.Vector3(...c)).multiplyScalar(.5),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize()),e=new THREE.Euler().setFromQuaternion(q);b.add('cylinder',W(m),...mid.toArray(),r,d.length(),r,e.x,e.y,e.z);};
 const roof=(x,z,y,w,d,h=.22,m='roof')=>{
  if(coat){raise(lesser(ways,'gable',seat,w,d,h),x,y,z,1,1,1,0,0,0);return;}
  const angle=Math.atan2(h,d/2),slope=Math.hypot(d/2,h);
  b.add('box',W(m),x,y+h/2,z-d/4,w+.08,.045,slope+.035,-angle,0,0);
  b.add('box',W(m),x,y+h/2,z+d/4,w+.08,.045,slope+.035,angle,0,0);
  b.add('cylinder',W(m),x,y+h+.015,z,.035,w+.1,.035,0,0,Math.PI/2);
  if(cityArt&&quality!=='low'&&d>.26){
   const ribs=Math.ceil(w/.071);
   for(let i=0;i<=ribs;i++)for(const sign of [-1,1])
    put('cylinder','roofDark',x-w/2+i*w/ribs,y+h/2+.023,z+sign*d/4,.008,slope+.04,.008,Math.PI/2+sign*angle);
  }
  // Timber triangular gable faces, visible at either end.
  for(const s of [-1,1]){beam('timber',[x+s*w/2,y,z-d/2],[x+s*w/2,y+h,z],.018);beam('timber',[x+s*w/2,y+h,z],[x+s*w/2,y,z+d/2],.018);}
 };
 // The walker passes close to the finer jar; the software-drawn scene keeps the plain one.
 const JAR=economy?'pot':'jar';
 // The prominent single vessels get a rounded shoulder, even with economy scatter.
 const vessel=economy&&quality!=='low'?'fieldJar':JAR;
 const pot=(x,z,y=ground(x,z),s=1)=>b.add(vessel,'pot',x,y,z,s,s,s);
 // A tree of the place: `kind` is a species (pine, cypress, oak, olive), true for a planted cypress, or left out for
 // the old mix of oak and pine.
 const tree=(x,z,s=1,kind=false)=>{
  const cypress=kind===true||kind==='cypress';
  if(kind==='olive'){olive(x,z,s*1.25);return;}
  if(cityArt){const species=cypress?TREE.cypress:TREE[kind]??(noise(Math.round(x*37),Math.round(z*53))>.45?TREE.oak:TREE.pine);grove(x,z,s*([TREE.cypress,TREE.palm,TREE.fir].includes(species)?1.42:1.14),species);return;}
  const y=ground(x,z);post(x,y,z,.48*s,.045*s,'trunk');
  if(cypress){b.add('cone','cypress',x,y+.85*s,z,.19*s,1.2*s,.19*s);b.add('cone','shrub',x+.03*s,y+.7*s,z+.02*s,.16*s,.9*s,.16*s);b.add('sphere','cypress',x,y+.44*s,z,.17*s,.29*s,.17*s);b.add('sphere','shrub',x-.04*s,y+.62*s,z-.03*s,.12*s,.22*s,.12*s);}
  else if(economy){
   // Overlapping broad lobes retain a rounded, two-tone crown and its height;
   // interior branches are hidden at the software render target's resolution.
   sphere('leaf',x-.12*s,y+.59*s,z-.05*s,.27*s,.21*s,.27*s);
   sphere('shrub',x+.12*s,y+.59*s,z+.05*s,.27*s,.21*s,.27*s);
   sphere('leafLight',x,y+.72*s,z,.22*s,.17*s,.21*s);
  }else{
   beam('trunk',[x,y+.22*s,z],[x-.17*s,y+.6*s,z+.04*s],.03*s);beam('trunk',[x,y+.3*s,z],[x+.14*s,y+.56*s,z-.06*s],.024*s);
   // Layered crown: five outer clumps and a lighter crown top, tones varied per tree.
   const tone=noise(Math.round(x*7),Math.round(z*7));
   for(let i=0;i<6;i++){const a=i*1.26+tone*3,r=(i<5?.17:0)*s,m=i===5?'leafLight':(i+Math.floor(tone*3))%3===0?'leafLight':(i%2?'leaf':'shrub');sphere(m,x+Math.cos(a)*r,y+(i<5?.54+noise(i,35)*.12:.72)*s,z+Math.sin(a)*r,(i<5?.2:.22)*s,(i<5?.16:.17)*s,(i<5?.19:.21)*s);}
  }
 };
 // Olive: short gnarled trunk, wide silvery crown. Purely decorative scatter.
 const olive=(x,z,s=1)=>{if(cityArt){grove(x,z,s*.94,TREE.olive);return;}const y=ground(x,z);beam('trunk',[x,y,z],[x+.05*s,y+.28*s,z-.03*s],.035*s);if(!economy)beam('trunk',[x+.05*s,y+.24*s,z-.03*s],[x-.08*s,y+.36*s,z+.04*s],.022*s);
  if(economy){sphere('olive',x-.09*s,y+.41*s,z,.26*s,.15*s,.27*s);sphere('leafLight',x+.09*s,y+.42*s,z,.26*s,.15*s,.27*s);}
  else for(let i=0;i<4;i++){const a=i*1.7+s;sphere(i%2?'olive':'leafLight',x+Math.cos(a)*.13*s,y+(.38+noise(i,77)*.08)*s,z+Math.sin(a)*.13*s,.2*s,.13*s,.18*s);}};
 // Umbrella (stone) pine: a tall leaning trunk under a flat, layered parasol crown.
 const pine=(x,z,s=1)=>{if(cityArt){grove(x,z,s*1.38,TREE.pine);return;}const y=ground(x,z),lean=(noise(Math.round(x*9),Math.round(z*9))-.5)*.24*s;beam('trunk',[x,y,z],[x+lean,y+.9*s,z+lean*.4],.04*s);
  sphere('cypress',x+lean,y+.96*s,z+lean*.4,.42*s,.11*s,.38*s);sphere('leaf',x+lean-.05*s,y+1.03*s,z+lean*.4-.04*s,.32*s,.08*s,.3*s);if(!economy)sphere('leafLight',x+lean-.09*s,y+1.08*s,z+lean*.4-.07*s,.18*s,.05*s,.17*s);};
 // Meadow scatter: shrubs, grass tufts and, in spring, a few wildflowers.
 const spring=Math.floor(((world.day||0)%360)/90)===0,summer=Math.floor(((world.day||0)%360)/90)===1;
 const meadow=t=>{const n=softwareBatching?1:3;for(let i=0;i<n;i++){const q=noise(t.id,100+i),xx=t.x+.1+noise(t.id,110+i)*.8,zz=t.y+.1+noise(t.id,120+i)*.8,yy=ground(xx,zz);
  if(q>.84)sphere(q>.93?'olive':'shrub',xx,yy+.04,zz,.08+noise(t.id,130+i)*.07,.065,.09);
  else if(q>.6)b.add('tuft',summer?'crop':'reed',xx,yy+.035,zz,.016,.08,.016,0,0,(noise(t.id,140+i)-.5)*.5);
  else if(spring&&q>.5)sphere(q>.57?'flowerY':q>.535?'flowerW':'flowerR',xx,yy+.02,zz,.022,.018,.022);}};
 const house=(x,z,y,w=.72,d=.65,h=.49,variant=0)=>{
  if(coat){raise(lesser(ways,'cabin',seat+variant%3,w,d,h),x,y,z,1,1,1,0,0,0);return;}
  box('stone',x,y+.045,z,w+.025,.09,d+.025);
  box(variant%3?'plaster':'ochre',x,y+h/2+.04,z,w,h,d);
  box('timber',x,y+h*.7,z+d/2+.008,w,.025,.018);
  box('door',x,y+.19,z+d/2+.012,.14,.3,.02);box('stone',x,y+.03,z+d/2+.06,.23,.06,.14);
  for(const xx of [-.27,.27])if(Math.abs(xx)<w/2-.03){box('dark',x+xx,y+.36,z+d/2+.012,.075,.095,.015);box('wood',x+xx-.035,y+.36,z+d/2+.028,.02,.11,.025);}
  box('dark',x+w/2+.01,y+.34,z,.016,.1,.12);
  box('red',x,y+.1,z+d/2+.006,w,.11,.012);
  roof(x,z,y+h+.04,w,d,.11,variant%2?'roof':'roofDark');
  for(const s of [-1,1])box('wood',x+s*w*.42,y+h*.5,z+d/2+.018,.022,h,.022);
 };
 const richStalls=!economy||map.tiles.filter(t=>t.building?.type==='market').length<=6;
 // Market furniture is compressed vertically, so restore the jars' aspect ratio.
 const jar=(x,y,z,size)=>{
  const h=size/.52;
  b.add('amphora','slipware',x,y,z,size,h,size);
  for(const side of [0,Math.PI])b.add('handle','pot',x,y,z,size,h,size,0,side);
 };
 // Fruit and greens lie in a low heap, each piece of a size with the hand that takes it.
 const heap=(crop,x,y,z,r,pieces)=>{
  const [plain,...tints]=CROPS[crop],n=economy?7:pieces,size=r/Math.sqrt(n);
  for(let i=0;i<n;i++){
   const out=Math.sqrt((i+.5)/n);
   b.add('round',economy?plain:'flowerW',x+r*out*Math.cos(i*2.4),y+size*.6+r*.45*(1-out*out),z+r*out*Math.sin(i*2.4),size,size*.9,size,0,0,0,economy?null:tints[noise(i,Math.round(x*50))>.68?1:0]);
  }
 };
 // A market counter and what is sold over it: loaves, greens and fruit, or cloth. The goods follow the lot, not the stores.
 const counter=(x,z,y,seed)=>{
  box('wood',x,y+.108,z,.27,.014,.13);
  for(const side of [-1,1])box('wood',x+side*.115,y+.05,z,.014,.1,.11);
  const goods=seed%3;
  if(goods===0)for(let i=0;i<6;i++)b.add('round','ochre',x-.1+(i%3)*.082,y+.122,z-.03+(i>2?.058:0),.03,.013,.024);
  else if(goods===1)for(let i=0;i<3;i++){
   b.add('cylinder','wood',x-.085+i*.085,y+.127,z,.03,.022,.03);
   heap(['cabbages','apples','olives'][i],x-.085+i*.085,y+.136,z,.027,14);
  }
  else for(let i=0;i<4;i++)box(['red','linen',economy?'sage':'tunicBlue','sage'][i],x-.09+i*.06,y+.13,z,.048,.03+noise(seed,i)*.024,.092);
 };
 const awning=(x,z,y,w=.6,d=.35,red=true)=>{
  const dye=ways?CLOTHS[manners.culture][Math.floor(noise(Math.round(x*31),Math.round(z*37))*CLOTHS[manners.culture].length)]:null;
  for(let i=0;i<6;i++)
   if(dye)b.add('awning','linen',x-w/2+(i+.5)*w/6,y,z,w/6,d,d,0,0,0,dye[i%dye.length]);
   else b.add('awning',i%2?'linen':red?'red':'sage',x-w/2+(i+.5)*w/6,y,z,w/6,d,d);
  for(const side of [-1,1]){
   post(x+side*w*.46,y-.54,z+d*.46,.54,.008);
   if(richStalls)post(x+side*w*.46,y-.54,z-d*.46,.54+d*.11,.008);
  }
  if(richStalls)for(const sign of [-1,1])
   box('wood',x,y+(sign<0?.085:-.062)*d,z+sign*d*.46,w+.013,.014,.012);
 };
 const fence=(x,z,y)=>{for(const a of [-.44,.44]){for(let i=0;i<5;i++)post(x-.44+i*.22,y,z+a,.22,.017);for(const yy of [.09,.18])box('wood',x,y+yy,z+a,.9,.018,.018);}for(const a of [-.44,.44])for(const yy of [.09,.18])box('wood',x+a,y+yy,z,.018,.018,.9);};
 const age=townYears(world),homeAt=(x,z)=>{const n=x>=0&&z>=0&&x<map.width&&z<map.height?map.tiles[z*map.width+x]:null;return n?.building?.progress===100&&n.building.condition>0&&visualFor(n.building.type,definitions)==='housing'?frontOf(n):null;};
 const inside=ways||cityArt&&world.civic?townMask(map):null,standing=housingStanding(map,definitions),forumTile=map.tiles.find(t=>t.building?.progress===100&&visualFor(t.building.type,definitions)==='forum');
 const stalls=exchangePlan(world,forumTile);
 // Of the gardens in the town those that are drawn: the walker is told of their fences.
 const gardens=inside?gardensOf(world,definitions):new Map(),lots=new Map(),kept=t=>{const lot=gardens.get(t.id);if(lot)lots.set(t.id,lot);return !!lot;};
 // On smaller devices keep the kitchen plots close to the centre. Rails and
 // gaps use the same positions as the walker's barriers (town-fabric.js).
 const garden=(t,x,y,z,turn)=>{
  b.framed(x,z,turn,0,0,()=>{
   for(const side of [-1,1]){
    for(const v of [-.46,0,.46])box('timber',x+.46*side,y+.068,z+v,.022,.15,.022);
    box('wood',x+.46*side,y+.081,z,.018,.065,.92);
    box('wood',x+.29*side,y+.081,z+.46,.34,.065,.018);
    box('timber',x+.12*side,y+.068,z+.46,.022,.15,.022);
    for(let i=0;i<2;i++){
     const u=x+side*(.14+i*.165);
     box('earth',u,y+.018,z+.08,.135,.036,.56);
     for(let j=0;j<4;j++)sphere(i?'leaf':'leafLight',u,y+.053,z-.13+j*.14,.06,.025+.03*noise(t.id,i+j),.065);
    }
   }
   box('wood',x,y+.081,z-.46,.92,.065,.018);
   pot(x+.26,z-.31,y,.68);pot(x+.36,z-.31,y,.51);
  });
  const a=turn+Math.PI*.25;
  tree(x-.41*Math.sin(a),z-.41*Math.cos(a),.44+.23*noise(t.id,906),treeFor(look,noise(t.id,907),extraTrees));
 };
 // A country hut (casa): a low wattle-and-daub room under a steep thatch, a fenced plot, a jar and a woodpile.
 const hut=(t,x,z,y)=>{
  const turn=noise(t.id,840)<.5,w=turn?.4:.5,d=turn?.5:.4,hx=x-.08,hz=z+.1;
  box('stone',hx,y+.02,hz,w+.03,.04,d+.03);box('ochre',hx,y+.13,hz,w,.2,d);box('door',hx,y+.11,hz+d/2+.006,.1,.17,.014);
  b.add('cone','crop',hx,y+.36,hz,w*.82,.3,d*.82,0,Math.PI/4);b.add('cone','reed',hx,y+.5,hz,w*.2,.05,d*.2);
  for(let i=0;i<4;i++)post(x-.4+i*.26,y,z-.36,.16,.014);box('wood',x-.01,y+.12,z-.36,.8,.014,.014);
  pot(x+.32,z+.3,y,.45);for(let i=0;i<3;i++)b.add('cylinder','trunk',x+.3,y+.03+i*.035,z-.05+i*.02,.02,.26,.02,Math.PI/2,i*.2);
  if(!economy)for(let i=0;i<3;i++)sphere('shrub',x-.3+i*.2,y+.035,z-.2+noise(t.id,841+i)*.1,.06,.04,.06);
 };
 const drawBuilding=(t,type)=>{
  const x=t.x+.5,z=t.y+.5,y=ground(x,z),p=scaffoldStage(t.building.progress);visualCounts[type]=(visualCounts[type]||0)+1;
  if(type==='road')return;
  // Burned out: ragged stubs of the four walls, charred beams and fallen tiles in the ash until it is rebuilt.
  if(p===100&&t.building.condition===0&&type!=='well'){
   box('earth',x,y+.012,z,.86,.024,.86);box('ash',x,y+.02,z,.64,.026,.64);
   for(let i=0;i<16;i++){
    // The doorway is open to the south.
    if(i===5||i===6)continue;
    const u=(i%4-1.5)*.16,h=.06+noise(t.id,30+i)**2*.3,long=i<8,at=i>>2&1?.3:-.3;
    box('stone',x+(long?u:at),y+h/2,z+(long?at:u),long?.16:.06,h,long?.06:.16);
   }
   for(let i=0;i<4;i++)b.add('cylinder','dark',x-.2+i*.13,y+.05+i*.014,z+(noise(t.id,i)-.5)*.3,.02,.42,.02,0,noise(t.id,i+5)*3,Math.PI/2);
   for(let i=0;i<7;i++)box('roofDark',x+(noise(t.id,50+i)-.5)*.5,y+.042,z+(noise(t.id,60+i)-.5)*.46,.05+noise(t.id,70+i)*.05,.016,.09);
   return;
  }
  if(p<100){
   box('earth',x,y+.015,z,.9,.03,.9);box('stone',x,y+.12*p/100,z,.68,.24*p/100,.68);
   for(const dx of [-.4,.4])for(const dz of [-.4,.4])post(x+dx,y,z+dz,.84,.02);
   for(const yy of [.3,.62])for(const dz of [-.4,.4]){box('timber',x,y+yy,z+dz,.85,.025,.025);beam('timber',[x-.4,y+yy-.25,z+dz],[x+.4,y+yy,z+dz],.013);}
   box('wood',x,y+.56,z+.4,.92,.03,.17);
   for(let i=0;i<4;i++)box('stone',x-.3+i*.16,y+.055,z+.49,.13,.11,.08);
   return;
  }
  const rank=type==='housing'?standing.get(t.id):null,level=type==='housing'?houseLevel(t,rank):1;
  const local=type==='housing'?houseTradition(world.geography,t,level):null;
  // Junonia's households live in new shelters among salvaged masonry.
  // Only opening houses still at the first comfort step are temporary.
  if(camp&&type==='housing'&&p===100&&!t.building.started&&t.building.level===1){
   for(let i=0;i<5;i++){
    box('stone',x-.32+i*.162,y+.047,z-.39,.153,.094,.11);
    if(noise(t.id,i+77)>.47)box('stone',x-.32+i*.162,y+.133,z-.39,.147,.078,.1);
   }
   if(t.id%3===0)hut(t,x,z,y);
   else{
    box('earth',x,y+.02,z,.86,.04,.63);
    for(const side of [-1,1]){
     post(x,y,z+side*.29,.43,.014);
     put('box','linen',x+side*.171,y+.233,z,.539,.018,.63,0,0,-side*.86);
     box('wood',x+side*.34,y+.044,z,.028,.037,.66);
    }
    box('wood',x,y+.44,z,.028,.03,.68);
    pot(x-.31,z+.36,y,.54);
   }
   return;
  }
  if(!ways&&(rank==='hut'&&level===1||local==='timber')&&p===100){hut(t,x,z,y);return;}
  if(!ways&&local==='terrace'){
   const h=level===2?.54:.37;
   box('stone',x,y+.025,z,.9,.05,.9);
   box('plaster',x,y+h/2,z-.12,.76,h,.52);
   for(const side of [-1,1])box('plaster',x+side*.36,y+h+.035,z-.12,.04,.07,.52);
   box('plaster',x,y+h+.035,z-.36,.76,.07,.04);
   box('door',x,y+.14,z+.15,.14,.25,.025);
   for(const dx of [-.23,.23])post(x+dx,y,z+.35,.28,.014);
   box('linen',x,y+.28,z+.25,.5,.018,.23);
   pot(x+.33,z+.32,y+.05,.55);
   return;
  }
  // Two-wing courtyard houses. A roofed gallery fronts the open work yard.
  if(!ways&&world.civic?.roll&&type==='housing'&&p===100&&level<=2&&noise(t.id,921)<.29){
   const upland=['alba-fucens','agyrium','cosa','lugdunum','equestris','muranum'].includes(world.geography?.placeId);
   const wall=upland?'stone':t.id%2?'ochre':'plaster',h=level===2?.41:.31;
   box('earth',x,y+.023,z,.88,.045,.86);
   box(wall,x,y+h/2,z-.208,.84,h,.39);
   roof(x,z-.208,y+h,.87,.43,.09,t.id%3?'roof':'roofDark');
   for(const d of [-.24,0,.24]){
    box('door',x+d,y+.142,z-.008,.108,.226,.019);
    post(x+d,y,z+.145,h-.025,.013,upland?'timber':'plaster');
   }
   put('box','roofDark',x,y+h-.016,z+.074,.83,.026,.205,.18,0,0);
   const side=t.id%2?-1:1;
   box(wall,x+side*.302,y+.14,z+.258,.236,.28,.33);
   roof(x+side*.302,z+.258,y+.28,.273,.374,.067);
   box('stone',x-side*.405,y+.094,z+.19,.042,.17,.42);
   box('stone',x-side*.265,y+.094,z+.397,.29,.17,.046);
   pot(x-side*.246,z+.228,y+.047,.63);
   if(upland)for(let i=0;i<6;i++)box('stone',x-.367+i*.147,y+.027,z+.45,.145,.071+noise(t.id,i)*.036,.068);
   return;
  }
  if(!ways&&local==='stoneBase')box('stone',x,y+.06,z,.88,.12,.8);
  if(!ways&&local==='portico'){
   for(const dx of [-.33,-.11,.11,.33])post(x+dx,y,z+.45,.32,.019,'plaster');
   box('stone',x,y+.33,z+.42,.8,.04,.13);
  }
  const model=regionalModel(type,t.id);
  if(model){
   // Cardinal deterministic variation preserves the validated one-parcel bounds.
   // The shell is the actual actor mesh, not a newly invented geometric stand-in.
   const home=type==='housing',turn=home?frontOf(t)*Math.PI/2:(Math.floor(t.id/4)%2)*Math.PI/2;
   const scale=artScaleFor(type);
   if(!ways)b.add('artFoundation','artFoundation',x,y+.023,z,.96,1,.96);
   if(cityArt&&type==='housing'&&quality!=='low'&&noise(t.id,719)>(ways?.8:.47)){
    const side=t.id%2===0?1:-1;
    const kind=extraTrees?.palm&&noise(t.id,911)<.64?'palm':look.trees.cypress?'cypress':treeFor(look,noise(t.id,912),extraTrees);
    tree(x+side*.417,z-.36,.38+noise(t.id,97)*.28,kind);
   }
   if(cityArt&&!ways)furnishYard(put,t,type,x,y,z,type==='housing'&&level>=2&&streetFront(t),!economy);
   // A richer house is a larger house, never a stretched one: Roman houses grew outward round their courts.
   const grow=home?[.9,.9,.96,1,1.04][level]*(rank==='family'?1.06:1):1;
   artCounts[model]=(artCounts[model]||0)+1;
   if(ways){
    // Nobody measured twice: each house is a little longer, lower or more askew than its neighbour of the same form.
    const n=k=>noise(t.id,k)-.5,means=home?Math.min(1,(level-1)/3+(rank==='family'||rank==='stately'?.35:0)):.6,size=home?[.9,.9,.96,1,1.03][level]:1;
    b.add(lodge(t,type,level,rank),'edifice',x+n(981)*.03,y+.018+n(982)*.01,z+n(983)*.03,scale.x*size*(1+n(984)*.05),scale.x*size*(home?1+n(985)*.16:1.12+n(985)*.1),scale.z*size*(1+n(986)*.05),0,turn+n(987)*.035,0,life(t.id,wear,t.building.condition,means));
    // What has been built between this house and the next, behind it and before it.
    if(home&&quality!=='low'&&rank!=='hut'&&rank!=='family')for(const [kind,id,along,out]of fabricOf(t,frontOf(t),homeAt,age)){
     const made=annexe(ways,kind,id),c=Math.cos(turn),s=Math.sin(turn);b.geometries[made.key]??=art.house(made);
     b.add(made.key,'edifice',x+along*c+out*s,y+.016,z-along*s+out*c,1,1+n(988)*.12,1,0,turn,0,life(id,wear,t.building.condition,means*.6));
    }
   }else b.add(model,wear===1?model:`${model}~${wear}`,x,y+.025,z,scale.x*grow,scale.y*grow,scale.z*grow,0,turn);
   if(type==='housing'&&level>=3&&!ways){tree(x+.4,z+.4,.38*growth,extraTrees?.palm?'palm':treeFor(look,noise(t.id,914),extraTrees));if(level>=4)sphere('bronze',x-.4,y+.1,z+.42,.035,.06,.035);}
   if(type==='farm'){pot(x+.36,z+.34,y,.5);}
   return;
  }
  if(type==='farm'){house(x-.2,z-.21,y,.37,.36,.3,t.id);pot(x+.2,z+.25,y,.65);return;}
  if(type==='pasture'){fence(x,z,y);house(x-.23,z-.24,y,.32,.3,.24,1);return;}
  box(type==='forum'?'hewn':'earth',x,y+.014,z,.95,.028,.95);
  if(type==='well'){
   b.add('drum','stone',x,y+.16,z,.23,.32,.23);b.add('cylinder','dark',x,y+.327,z,.16,.008,.16);b.add('ring','stone',x,y+.34,z,.8,.8,.8);
   for(const dx of [-.28,.28])post(x+dx,y,z,.72,.025);box('wood',x,y+.7,z,.65,.04,.04);b.add('cylinder','wood',x,y+.66,z,.04,.3,.04,0,0,Math.PI/2);roof(x,z,y+.75,.67,.46,.12);
   beam('linen',[x,y+.66,z],[x+.05,y+.45,z],.006);b.add('pot','dark',x+.05,y+.36,z,.45,.4,.45);
   box('stone',x-.3,y+.05,z+.32,.3,.1,.12);box('dark',x-.3,y+.101,z+.32,.24,.004,.07);pot(x+.34,z+.25,y,.65);pot(x+.26,z+.36,y,.5);return;
  }
  if(type==='temple'&&t.building.type==='capitolium'){
   // Three cellae share a frontal porch and one high podium.
   box('stone',x,y+.12,z,.84,.24,.88);
   for(let i=0;i<5;i++)box('stone',x,y+.022+i*.047,z+.455-i*.025,.58,.048,.06);
   for(const dx of [-.245,0,.245]){
    box('plaster',x+dx,y+.46,z-.177,.225,.43,.40);
    box('bronze',x+dx,y+.40,z+.026,.115,.29,.02);
   }
   for(const dx of [-.35,-.21,-.07,.07,.21,.35]){
    b.add('column','marble',x+dx,y+.46,z+.295,.032,.44,.032);
    box('marble',x+dx,y+.253,z+.295,.075,.027,.075);
   }
   box('red',x,y+.685,z-.02,.82,.065,.84);
   roof(x,z-.02,y+.735,.83,.89,.19,'roofDark');
   for(const dx of [-.35,0,.35])sphere('gold',x+dx,y+(dx ? .77 : .95),z+.42,.024,.038,.024);
   return;
  }
  if(type==='temple'&&greek.has(t.id)){
   if(cityArt){
    doricTemple(put,x,y,z,...templeOrder(world,t));
    return;
   }
   // A Doric peripteral temple of the Greek city: three steps, six columns by nine, entablature and a low gable.
   for(let i=0;i<3;i++)box('stone',x,y+.03+i*.05,z,.94-i*.06,.05,.94-i*.06);
   box('ochre',x,y+.38,z,.4,.46,.62);
   for(let i=0;i<6;i++)for(const dz of [-.37,.37])b.add('column','marble',x-.35+i*.14,y+.42,z+dz,.03,.44,.03);
   for(let j=1;j<8;j++)for(const dx of [-.35,.35])b.add('column','marble',x+dx,y+.42,z-.37+j*.0925,.03,.44,.03);
   box('marble',x,y+.665,z,.82,.05,.86);box('ochre',x,y+.705,z,.84,.03,.88);
   roof(x,z,y+.72,.84,.9,.16,'roofDark');return;
  }
  if(type==='temple'&&ways){
   const made=temple(ways,art.culture,t.id);b.geometries[made.key]??=art.work(made);
   b.add(made.key,'edifice',x,y,z-.03,.9,.9,.9,0,0,0,coat);return;
  }
  if(type==='temple'){
   if(cityArt){addTuscanTemple(put,x,y,z,!!botanical||!economy);return;}
   // Italic (Tuscan) temple after Vitruvius 4.7: high podium, frontal stair, deep porch,
   // wide timber eaves and painted terracotta revetments; not an imperial marble monument.
   box('stone',x,y+.11,z-.05,.8,.22,.82);box('stone',x,y+.228,z-.05,.84,.03,.86);box('stone',x,y+.012,z-.05,.84,.024,.86);
   for(let i=0;i<5;i++)box('stone',x,y+.022+i*.045,z+.445-i*.028,.34,.045,.05);
   box('ochre',x,y+.46,z-.21,.6,.44,.38);box('door',x,y+.39,z-.015,.15,.28,.02);box('red',x,y+.62,z-.015,.6,.03,.012);
   for(const dx of [-.3,-.1,.1,.3]){b.add('column','marble',x+dx,y+.45,z+.29,.028,.41,.028);box('stone',x+dx,y+.255,z+.29,.07,.024,.07);box('marble',x+dx,y+.665,z+.29,.07,.024,.07);}
   for(const dx of [-.3,.3]){b.add('column','marble',x+dx,y+.45,z+.08,.028,.41,.028);box('marble',x+dx,y+.665,z+.08,.07,.024,.07);}
   box('timber',x,y+.7,z-.02,.74,.05,.82);box('red',x,y+.735,z-.02,.76,.022,.84);
   for(let i=0;i<7;i++)box('ochre',x-.36+i*.12,y+.735,z+.405,.05,.04,.012);
   roof(x,z-.02,y+.75,.8,.88,.24,'roofDark');
   b.add('prism','red',x,y+.752,z+.39,.03,.225,.74,0,Math.PI/2,0);b.add('prism','ochre',x,y+.78,z+.4,.026,.16,.52,0,Math.PI/2,0);
   sphere('gold',x,y+1.01,z+.4,.03,.05,.03);for(const s2 of [-1,1])sphere('gold',x+s2*.4,y+.77,z+.4,.024,.04,.024);
   box('marble',x+.32,y+.05,z+.42,.12,.1,.08);sphere('red',x+.32,y+.11,z+.42,.025,.012,.02);pot(x-.34,z+.43,y,.6);return;
  }
  if(type==='forum'&&cityArt){
   forumCourt(put,x,y,z,!pavedStreets(world),world.geography?.placeId,camp,forumPlan(world.geography?.placeId,{camp,years:Math.floor((world.day??0)/360),phase:world.constitution?.phase}));
   return;
  }
  if(type==='forum'){
   // Tabernae behind a timber-roofed colonnade, a speakers' platform and an honorific statue,
   // round a court of beaten gravel (a mosaic floor in an open forum would be centuries early).
   if(cityArt)box('forum-court',x,y+.033,z+.10,.86,.014,.67);
   house(x,z-.33,y,.9,.26,.4,1);
   for(let i=0;i<6;i++){b.add('column','marble',x-.4+i*.16,y+.2,z-.13,.02,.4,.02);box('stone',x-.4+i*.16,y+.405,z-.13,.05,.018,.05);}
   box('timber',x,y+.425,z-.13,.92,.03,.05);roof(x,z-.17,y+.44,.88,.2,.06);
   box('stone',x-.2,y+.06,z+.22,.32,.12,.2);box('marble',x-.2,y+.123,z+.22,.34,.012,.22);for(const dx of [-.12,0,.12])box('bronze',x-.2+dx,y+.07,z+.325,.035,.05,.01);
   box('marble',x+.2,y+.09,z+.2,.12,.18,.12);box('stone',x+.2,y+.185,z+.2,.14,.015,.14);
   b.add('cylinder','bronze',x+.2,y+.27,z+.2,.026,.15,.022);sphere('bronze',x+.2,y+.37,z+.2,.028,.032,.028);b.add('cylinder','bronze',x+.235,y+.31,z+.2,.008,.09,.008,0,0,-.5);
   for(let i=0;i<4;i++)box('stone',x-.42+i*.28,y+.03,z+.44,.03,.06,.03);pot(x+.4,z+.35,y,.7);pot(x+.36,z+.42,y,.55);return;
  }
  if(type==='market'){
   for(let i=0;i<3;i++){const xx=x-.31+i*.31,zz=z+(i%2?.13:-.16);box('wood',xx,y+.094,zz+.035,.24,.155,.12);box('linen',xx,y+.175,zz+.035,.25,.01,.135);awning(xx,zz,y+.54,.28,.4,i!==1);
    if(richStalls){
     // Shallow trays with raised rims, each piled with a single crop.
     for(let tray=0;tray<2;tray++){
      const u=xx-.068+tray*.102,v=zz+.043;
      for(const sign of [-1,1]){
       box('wood',u+sign*.046,y+.202,v,.008,.044,.096);
       box('wood',u,y+.202,v+sign*.046,.091,.044,.008);
      }
      heap(['apples','quinces','cabbages','figs','onions','olives'][i*2+tray],u,y+.208,v,.041,26);
     }
    }else for(let j=0;j<4;j++)sphere(['crop','leafLight','red','flowerY'][(i+j)%4],xx-.09+j*.06,y+.2,zz+(j%2?.05:.026),.023,.032,.023);
    b.add('pot','linen',xx+.09,y+.18,zz-.004,.2,.29,.2);
    if(richStalls)jar(xx-.043,y+.024,zz+.259,.83);
    else pot(xx,zz+.27,y,.5);
   }
   if(richStalls){
    for(const side of [-1,1]){
     box('timber',x+.31,y+.049,z+.34+.042*side,.267,.062,.013);
     box('timber',x+.31+.13*side,y+.049,z+.34,.014,.062,.094);
    }
    for(let i=0;i<4;i++)jar(x+.216+i*.063,y+.025,z+.34,.91+.04*(i%2));
   }else for(let k=0;k<3;k++)pot(x+.24+k*.08,z+.36,y,.43);
   box('wood',x-.36,y+.06,z+.4,.14,.12,.08);for(let j=0;j<3;j++)sphere('wool',x-.4+j*.04,y+.14,z+.4,.03,.03,.03);return;
  }
  // Waterfront and military works. The quay side faces the nearest water parcel.
  if(['harbor','shipyard','fishery'].includes(type)){
   const n=[[1,0],[-1,0],[0,1],[0,-1]].find(([dx,dz])=>map.tiles[(t.y+dz)*map.width+t.x+dx]?.terrain==='water')||[0,1],[wx,wz]=n,ry=Math.atan2(wx,wz),at=(u,v)=>[x+u*Math.cos(ry)+v*Math.sin(ry),z-u*Math.sin(ry)+v*Math.cos(ry)];
   const blk=(m,u,yy,v,w,h,d)=>{const [px,pz]=at(u,v);box(m,px,y+yy,pz,w,h,d,ry);};
   if(type==='harbor'){
    // Concrete mole running out over the water, bollards, a treadwheel crane and amphorae.
    blk('stone',0,.06,.05,.92,.13,.9);blk('stone',0,.02,.62,.5,.1,.5);for(let i=0;i<6;i++)blk('rock',-.4+i*.16,.14,.46,.08,.04,.08);
    for(const u of [-.3,.3]){const [px,pz]=at(u,.78);b.add('cylinder','dark',px,y+.15,pz,.035,.12,.035);}
    const [cx,cz]=at(-.25,-.2);post(cx,y+.12,cz,.75,.03);const [tx,tz]=at(-.25,.35);beam('timber',[cx,y+.85,cz],[tx,y+.7,tz],.022);beam('linen',[tx,y+.7,tz],[tx,y+.3,tz],.005);b.add('cylinder','wood',cx,y+.32,cz,.17,.06,.17,Math.PI/2,ry,0);
    for(let i=0;i<7;i++){const [px,pz]=at(.12+(i%4)*.09,-.25+Math.floor(i/4)*.12);b.add(JAR,'pot',px,y+.12+Math.floor(i/4)*.03,pz,.6,.65,.6);}
    const [sx,sz]=at(.2,.95);b.add('box','wood',sx,-.02,sz,.22,.08,.6,0,ry);post(sx,-.02,sz,.55,.015);b.add('box','linen',sx,.32,sz,.02,.3,.32,0,ry);
    return;
   }
   if(type==='shipyard'){
    // A slipway with a hull on the stocks under an open ship-shed.
    blk('earth',0,.01,.1,.9,.02,.95);for(let i=0;i<5;i++)blk('wood',0,.03,-.35+i*.2,.6,.03,.05);
    for(let i=0;i<7;i++){const v=-.3+i*.1,w=.42-Math.abs(i-3)*.07;blk('wood',0,.12,v,w,.14,.09);}
    blk('wood',0,.2,-.35,.06,.2,.06);blk('timber',0,.36,-.36,.04,.18,.04);
    for(const u of [-.42,.42])for(const v of [-.35,.05,.42]){const [px,pz]=at(u,v);post(px,y,pz,.62,.025);}
    {const [rx,rz]=at(0,.03);roof(rx,rz,y+.6,.9,.9,.22,'roofDark');}
    for(let i=0;i<3;i++){const [px,pz]=at(-.32+i*.06,-.46);b.add('cylinder','trunk',px,y+.05+i*.04,pz,.04,.5,.04,0,ry,Math.PI/2);}
    return;
   }
   // Fish-salting works: plastered vats, drying racks and nets.
   for(let i=0;i<3;i++)for(let j=0;j<2;j++){blk('plaster',-.28+i*.28,.07,-.18+j*.3,.24,.14,.24);blk('water',-.28+i*.28,.145,-.18+j*.3,.18,.01,.18);}
   for(const u of [-.38,.38]){const [px,pz]=at(u,.4);post(px,y,pz,.42,.018);}
   {const [ax,az]=at(-.38,.4),[bx,bz]=at(.38,.4);beam('timber',[ax,y+.4,az],[bx,y+.4,bz],.012);for(let i=0;i<6;i++){const [px,pz]=at(-.3+i*.12,.4);b.add('cone','iron',px,y+.33,pz,.025,.11,.012,Math.PI,0,0);}}
   {const [nx,nz]=at(.3,-.42);b.add('box','linen',nx,y+.02,nz,.3,.02,.2,0,ry+.3);}
   return;
  }
  if(type==='tower'){
   // Square stone tower with a crenellated top, timber hoarding and a standard.
   box('stone',x,y+.5,z,.48,1,.48);box('rock',x,y+.04,z,.6,.08,.6);
   box('stone',x,y+.986,z,.53,.04,.53);
   for(const side of [-1,1]){
    for(const u of [-.21,-.07,.07,.21])box('stone',x+u,y+1.057,z+side*.222,.081,.106,.06);
    for(const u of [-.07,.07])box('stone',x+side*.222,y+1.057,z+u,.06,.106,.081);
   }
   for(const dz of [-.12,.12])box('dark',x+.245,y+.62,z+dz,.01,.14,.05);box('dark',x,y+.12,z+.245,.14,.22,.01);
   post(x,y+1,z,.55,.012,'timber');box('red',x+.11,y+1.43,z,.2,.13,.01);
   return;
  }
  if(type==='barracks'){
   // Colonnaded block round a drill yard, with a weapons rack and a standard.
   house(x,z-.3,y,.84,.26,.36,t.id);house(x-.33,z+.08,y,.2,.48,.32,t.id+1);
   box('earth',x+.08,y+.012,z+.15,.6,.02,.5);
   for(let i=0;i<4;i++)post(x-.2+i*.15,y,z-.14,.32,.018,'plaster');
   for(let i=0;i<3;i++){b.add('cylinder','timber',x+.2+i*.05,y+.2,z+.33,.008,.4,.008,0,0,.12);b.add('cone','iron',x+.2+i*.05+.025,y+.42,z+.33,.012,.05,.012);}
   for(let i=0;i<3;i++)b.add('cylinder','red',x-.05+i*.1,y+.11,z+.38,.05,.02,.07,Math.PI/2,0,0);
   post(x+.32,y,z+.05,.6,.012,'timber');box('gold',x+.32,y+.62,z+.05,.08,.08,.01);box('red',x+.32,y+.5,z+.05,.1,.12,.01);
   return;
  }
  // Towns & trades works.
  if(type==='cistern'){
   box('stone',x,y+.08,z,.74,.16,.74);box('water',x,y+.165,z,.58,.01,.58);for(const dx of [-.3,.3])for(const dz of [-.3,.3])b.add('column','stone',x+dx,y+.3,z+dz,.035,.3,.035);
   roof(x,z,y+.46,.72,.72,.12,'roofDark');pot(x+.38,z+.4,y,.6);return;
  }
  if(type==='bakery'){
   house(x-.14,z-.12,y,.56,.56,.42,t.id);b.add('sphere','plaster',x+.28,y+.12,z+.22,.2,.17,.2);box('dark',x+.28,y+.08,z+.41,.1,.08,.02);box('stone',x+.28,y+.32,z+.18,.06,.2,.06);
   for(const dz of [-.3,.02]){b.add('cone','stone',x+.3,y+.12,z+dz,.1,.2,.1);b.add('cone','stone',x+.3,y+.3,z+dz,.1,.18,.1,Math.PI,0,0);}pot(x-.34,z+.38,y,.55);return;
  }
  if(type==='tavern'){
   house(x,z-.12,y,.8,.5,.44,t.id);box('stone',x,y+.1,z+.27,.6,.2,.14);box('marble',x,y+.205,z+.27,.62,.01,.16);
   for(let i=0;i<3;i++)b.add('cylinder','dark',x-.18+i*.18,y+.2,z+.27,.05,.012,.05);awning(x,z+.3,y+.5,.78,.3,true);
   for(let i=0;i<4;i++)b.add(JAR,'pot',x-.36+i*.08,y,z+.42,.5,.55,.5);return;
  }
  if(type==='school'){
   house(x,z-.14,y,.7,.46,.42,t.id);awning(x,z+.2,y+.44,.72,.36,false);
   for(const dz of [.14,.28])box('wood',x-.06,y+.06,z+dz,.4,.04,.05);box('wood',x+.28,y+.1,z+.2,.08,.2,.08);return;
  }
  if(type==='stabulum'){
   house(x-.2,z,y,.5,.84,.62,t.id);box('earth',x+.27,y+.01,z,.36,.02,.8);
   for(const dz of [-.4,.4])box('wood',x+.27,y+.07,z+dz,.36,.12,.02);box('wood',x+.45,y+.07,z,.02,.12,.8);
   box('stone',x+.27,y+.05,z-.26,.24,.1,.08);b.add('sphere','wheat',x+.3,y+.06,z+.2,.12,.1,.12);return;
  }
  if(type==='baths'){
   box('plaster',x,y+.2,z-.08,.88,.4,.66);box('stone',x,y+.03,z-.08,.92,.06,.7);b.add('sphere','plaster',x+.18,y+.42,z-.1,.26,.18,.26);
   roof(x-.22,z-.1,y+.42,.44,.6,.14,'roof');box('stone',x-.32,y+.55,z-.32,.08,.3,.08);box('water',x,y+.025,z+.36,.66,.01,.18);
   for(let i=0;i<4;i++)b.add('column','marble',x-.3+i*.2,y+.17,z+.27,.02,.3,.02);return;
  }
  if(type==='theatre'){
   // Buthrotum’s is Greek, and lies in the hill. The model has its true size, which is more than two parcels.
   if(ways&&world.geography?.placeId==='buthrotum'){b.geometries['cavea#1']??=art.wayside('cavea',1,{core:ways.core});b.add('cavea#1','edifice',x,y,z+.14,.205,.23,.205,0,0,0,life(t.id,wear,t.building.condition??100,.3));return;}
   for(let k=0;k<5;k++){const rad=.46-k*.065,n=9;for(let i=0;i<n;i++){const a=Math.PI*(i+.5)/n,xx=x+Math.cos(a)*rad,zz=z+.2-Math.sin(a)*rad;box(k%2?'stone':'plaster',xx,y+.03+k*.06,zz,.13,.06+k*.12,.08,a-Math.PI/2);}}
   box('stone',x,y+.03,z+.28,.8,.06,.18);box('plaster',x,y+.22,z+.4,.84,.38,.06);for(let i=0;i<5;i++)b.add('column','marble',x-.36+i*.18,y+.25,z+.34,.018,.38,.018);
   box('red',x,y+.42,z+.37,.84,.025,.02);return;
  }
  if(type==='warehouse'){
   box('plaster',x,y+.24,z,.9,.48,.74);box('stone',x,y+.03,z,.94,.06,.78);roof(x,z,y+.5,.9,.74,.2,'roofDark');
   for(let i=0;i<3;i++)box('door',x-.28+i*.28,y+.16,z+.375,.14,.24,.02);for(let i=0;i<3;i++)b.add(JAR,'pot',x+.36,y,z+.42-i*.07,.5,.55,.5);return;
  }
  if(type==='bridge'){
   for(const dx of [-.26,.24])box('stone',x+dx,y+.1,z,.14,.36,.3);
   box('timber',x,y+.3,z,1.04,.03,.5);for(const dz of [-.24,.24]){box('timber',x,y+.4,z+dz,1.04,.02,.03);for(let i=0;i<6;i++)post(x-.5+i*.2,y+.3,z+dz,.11,.012);}return;
  }
  if(type==='aqueduct'){
   // Three arches carry the covered channel to a distribution tower; a spout fills the street basin below.
   for(const dx of [-.42,-.14,.14])box('stone',x+dx,y+.3,z,.09,.6,.16);
   for(const dx of [-.28,0]){box('stone',x+dx,y+.56,z,.19,.08,.16);for(const s of [-1,1])b.add('box',W('stone'),x+dx+s*.06,y+.5,z,.1,.05,.16,0,0,s*.7);}
   box('plaster',x-.12,y+.66,z,.74,.1,.2);box('water',x-.12,y+.712,z,.7,.006,.09);
   box('plaster',x+.33,y+.4,z,.24,.8,.3);box('stone',x+.33,y+.03,z,.28,.06,.34);roof(x+.33,z,y+.8,.26,.32,.07,'roof');
   box('stone',x+.33,y+.06,z+.3,.26,.12,.2);box('water',x+.33,y+.123,z+.3,.2,.006,.14);b.add('cylinder','water',x+.33,y+.26,z+.2,.012,.3,.012,.35);return;
  }
  if(type==='porticus'){
   // A back wall with shop doors, a row of columns to the street and a lean-to tile roof between them.
   box('stone',x,y+.02,z,.94,.04,.7);box('plaster',x,y+.24,z-.3,.92,.44,.08);box('red',x,y+.1,z-.255,.92,.12,.012);
   for(const dx of [-.3,0,.3])box('dark',x+dx,y+.17,z-.252,.13,.24,.014);
   for(let i=0;i<6;i++)b.add('column','marble',x-.42+i*.168,y+.2,z+.28,.03,.36,.03);
   box('marble',x,y+.4,z+.28,.92,.04,.07);b.add('box',W('roof'),x,y+.47,z-.01,.98,.035,.68,-.2,0,0);return;
  }
  if(type==='amphitheatre'){
   box('earth',x,y+.012,z,.5,.02,.34);
   for(let k=0;k<4;k++){const rx=.24+k*.06,rz=.16+k*.06,n=16+k*2;for(let i=0;i<n;i++){const a=Math.PI*2*(i+.5)/n;box(k%2?'plaster':'stone',x+Math.cos(a)*rx,y+.04+k*.045,z+Math.sin(a)*rz,.12+k*.012,.08+k*.09,.07,Math.atan2(-Math.cos(a)*rz,Math.sin(a)*rx)+Math.PI/2);}}
   for(const side of [-1,1]){box('dark',x+side*.46,y+.1,z,.03,.18,.1);box('red',x,y+.4,z+side*.37,.2,.02,.02);}return;
  }
  if(type==='fountain'){
   box('stone',x,y+.05,z,.4,.1,.3);box('water',x,y+.103,z,.32,.008,.22);box('marble',x,y+.16,z-.17,.1,.32,.06);sphere('bronze',x,y+.24,z-.13,.035);
   box('stone',x,y+.01,z+.26,.6,.02,.2);pot(x+.3,z+.2,y,.5);return;
  }
  if(type==='arch'){
   for(const dx of [-.26,.26]){box('marble',x+dx,y+.26,z,.16,.52,.22);box('stone',x+dx,y+.03,z,.2,.06,.26);}
   box('marble',x,y+.57,z,.72,.12,.24);box('stone',x,y+.645,z,.76,.03,.28);box('marble',x,y+.72,z,.6,.12,.2);
   for(const dx of [-.18,0,.18]){b.add('cylinder','bronze',x+dx,y+.86,z,.03,.16,.03);sphere('bronze',x+dx,y+.96,z,.03);}return;
  }
  if(type==='monument'){
   box('stone',x,y+.04,z,.5,.08,.5);box('marble',x,y+.22,z,.24,.3,.24);box('stone',x,y+.38,z,.28,.03,.28);
   b.add('cylinder','bronze',x,y+.55,z,.05,.3,.04);sphere('bronze',x,y+.74,z,.045,.05,.045);b.add('cylinder','bronze',x+.06,y+.62,z,.012,.16,.012,0,0,-.6);
   for(const [dx,dz] of [[-.36,.36],[.36,-.36]])tree(x+dx,z+dz,.45,true);return;
  }
  // Civic works (settlement-v5).
  if(type==='shrine'){
   // A compitum: a painted aedicula of the crossroads Lares with an altar before it.
   box('stone',x,y+.04,z,.46,.08,.46);box('plaster',x,y+.25,z-.1,.32,.34,.08);box('red',x,y+.25,z-.055,.24,.24,.01);
   for(const dx of [-.13,.13])b.add('column','marble',x+dx,y+.24,z+.07,.022,.32,.022);roof(x,z-.02,y+.42,.38,.3,.09,'roof');
   box('stone',x,y+.11,z+.22,.14,.14,.11);box('marble',x,y+.185,z+.22,.17,.015,.14);pot(x+.3,z+.32,y,.45);tree(x-.34,z+.34,.42,true);return;
  }
  if(type==='comitium'){
   // Round stepped assembly place (Cosa, Paestum, Fregellae) with the curia behind.
   for(let k=0;k<4;k++){const rad=.38-k*.075,n=14;for(let i=0;i<n;i++){const a=Math.PI*2*(i+.5)/n,xx=x+Math.cos(a)*rad,zz=z+.08+Math.sin(a)*rad;box(k%2?'stone':'plaster',xx,y+.11-k*.025,zz,.17-k*.02,.22-k*.05,.08,-a);}}
   box('earth',x,y+.012,z+.08,.16,.02,.16);box('plaster',x,y+.2,z-.4,.56,.4,.16);roof(x,z-.4,y+.4,.6,.2,.1,'roof');box('door',x,y+.13,z-.317,.12,.22,.01);return;
  }
  if(type==='basilica'){
   // A long roofed hall with a clerestory and a colonnade on the forum side.
   box('stone',x,y+.03,z,.94,.06,.7);box('plaster',x,y+.24,z,.86,.36,.62);box('plaster',x,y+.5,z,.6,.16,.4);
   roof(x,z,y+.42,.9,.66,.08,'roofDark');roof(x,z,y+.58,.64,.44,.12,'roof');
   for(let i=0;i<7;i++)b.add('column','marble',x-.39+i*.13,y+.22,z+.345,.022,.34,.022);box('marble',x,y+.4,z+.345,.86,.02,.04);
   for(let i=0;i<4;i++)box('dark',x-.3+i*.2,y+.53,z+.201,.06,.08,.01);return;
  }
  if(type==='macellum'){
   // Stalls round a court with a round pavilion (tholos) and its fountain at the centre.
   box('stone',x,y+.02,z,.9,.04,.9);
   for(const [dx,dz,w,d] of [[0,-.38,.86,.12],[0,.38,.86,.12],[-.38,0,.12,.62],[.38,0,.12,.62]]){box('plaster',x+dx,y+.14,z+dz,w,.24,d);box('roofDark',x+dx,y+.27,z+dz,w+.04,.02,d+.04);}
   b.add('cylinder','marble',x,y+.16,z,.14,.24,.14);b.add('cone','roof',x,y+.36,z,.18,.14,.18);box('water',x,y+.045,z,.2,.01,.2);
   for(let i=0;i<6;i++){const a=Math.PI*i/3;b.add('column','marble',x+Math.cos(a)*.16,y+.16,z+Math.sin(a)*.16,.016,.24,.016);}
   awning(x-.2,z+.3,y+.26,.3,.14,true);awning(x+.2,z-.3,y+.26,.3,.14,false);return;
  }
  // Industry and works of the realm (settlement-v6).
  if(type==='tannery'&&t.building.type==='dyeworks'){
   house(x-.26,z-.20,y,.43,.41,.32,t.id);
   for(let i=0;i<3;i++){
    const dx=x+.10+i*.132;
    b.add('cylinder','stone',dx,y+.075,z-.14,.057,.15,.057);
    b.add('cylinder',['red','purple','ochre'][i],dx,y+.152,z-.14,.048,.008,.048);
   }
   for(const dx of [-.35,.35])post(x+dx,y,z+.33,.39,.017);
   box('wood',x,y+.38,z+.33,.72,.018,.025);
   for(const [i,m] of ['red','purple','ochre','linen'].entries())box(m,x-.23+i*.156,y+.255,z+.33,.108,.23,.015);
   return;
  }
  if(type==='tannery'){
   // A drying shed, rows of soaking pits and hides stretched on frames, downwind by the water.
   house(x-.2,z-.2,y,.5,.44,.34,t.id);
   for(let i=0;i<3;i++)for(let j=0;j<2;j++){box('stone',x+.1+i*.14,y+.03,z+.12+j*.18,.12,.06,.14);box('earth',x+.1+i*.14,y+.062,z+.12+j*.18,.09,.004,.11);}
   for(const dz of [-.34,-.16]){post(x+.24,y,z+dz,.3,.012);post(x+.42,y,z+dz,.3,.012);box('wood',x+.33,y+.2,z+dz,.17,.16,.012);}return;
  }
  if(type==='armoury'&&t.building.type==='foundry'){
   for(const dx of [-.39,.39])for(const dz of [-.23,.19])post(x+dx,y,z+dz,.52,.026);
   roof(x,z-.035,y+.52,.78,.5,.13,'roofDark');
   b.add('cylinder','stone',x-.20,y+.19,z-.08,.17,.38,.17);
   b.add('cylinder','dark',x-.20,y+.38,z-.08,.11,.016,.11);
   b.add('cylinder','red',x-.20,y+.393,z-.08,.077,.012,.077);
   box('earth',x+.205,y+.035,z+.27,.32,.07,.22);
   for(const dx of [.10,.21,.32])box('bronze',x+dx,y+.081,z+.27,.065,.018,.13);
   pot(x-.31,z+.29,y,.72);
   return;
  }
  if(type==='armoury'){
   // Forge and workshop: a raised hearth in the open, a rack of spears and shields laid out to dry.
   house(x-.1,z-.18,y,.66,.5,.4,t.id);box('stone',x+.34,y+.1,z-.24,.2,.2,.24);box('dark',x+.34,y+.205,z-.24,.14,.014,.17);box('red',x+.34,y+.216,z-.24,.08,.012,.1);
   for(let i=0;i<5;i++)b.add('cylinder','wood',x-.32+i*.07,y+.2,z+.3,.008,.4,.008);box('wood',x-.18,y+.3,z+.3,.34,.015,.02);
   for(let i=0;i<3;i++)b.add('cylinder','red',x+.12+i*.12,y+.1,z+.34,.05,.012,.05,Math.PI/2,0,0);return;
  }
  if(type==='garum'){
   // Plastered salting vats in rows, amphorae waiting at the end.
   box('stone',x,y+.02,z,.9,.04,.9);
   for(let i=0;i<3;i++)for(let j=0;j<3;j++){box('plaster',x-.28+i*.28,y+.08,z-.3+j*.24,.24,.12,.2);box('red',x-.28+i*.28,y+.141,z-.3+j*.24,.2,.004,.16);}
   for(let i=0;i<5;i++)b.add(JAR,'pot',x-.34+i*.17,y,z+.4,.5,.55,.5);return;
  }
  if(type==='curia'){
   // The council house: a tall plain hall on a podium, steps to a bronze door.
   box('stone',x,y+.04,z+.05,.7,.08,.76);box('stone',x,y+.06,z+.4,.5,.04,.12);
   box('plaster',x,y+.32,z,.6,.5,.6);roof(x,z,y+.57,.66,.66,.16,'roof');box('bronze',x,y+.2,z+.302,.16,.3,.01);
   for(const dx of [-.18,.18])box('dark',x+dx,y+.45,z+.302,.08,.1,.01);return;
  }
  if(type==='wall'){
   // A stretch of polygonal circuit with a crenellated gate and two flanking bastions.
   for(const dx of [-.3,.3]){box('stone',x+dx,y+.22,z,.28,.44,.22);for(let i=0;i<3;i++)box('stone',x+dx-.09+i*.09,y+.47,z,.05,.06,.22);}
   box('stone',x,y+.42,z,.34,.12,.22);box('dark',x,y+.17,z+.012,.18,.32,.2);
   for(const dx of [-.46,.46])box('stone',x+dx,y+.3,z,.1,.6,.3);return;
  }
  if(type==='emporium'){
   // A long store behind a portico, amphorae stacked on the quay and a loading crane.
   box('stone',x,y+.02,z,.94,.04,.9);box('plaster',x,y+.2,z-.18,.88,.36,.46);roof(x,z-.18,y+.38,.92,.5,.12,'roofDark');
   for(let i=0;i<7;i++)b.add('column','marble',x-.39+i*.13,y+.16,z+.08,.02,.28,.02);box('roof',x,y+.31,z+.13,.9,.02,.14);
   for(let i=0;i<8;i++)b.add(JAR,'pot',x-.36+(i%4)*.11,y+(i<4?0:.1),z+.34,.5,.55,.5);
   post(x+.36,y,z+.3,.5,.015);beam('timber',[x+.36,y+.5,z+.3],[x+.2,y+.42,z+.4],.01);return;
  }
  if(type==='necropolis'){
   // Tombs along the road out of town: altar tombs, a small tower tomb and cypresses.
   box('earth',x,y+.01,z,.9,.02,.9);
   for(const [dx,dz,w,h] of [[-.3,-.25,.18,.16],[0,-.28,.14,.22],[.28,-.24,.2,.14],[-.28,.18,.16,.2],[.25,.2,.18,.18]]){box('stone',x+dx,y+h/2,z+dz,w,h,w);box('marble',x+dx,y+h+.01,z+dz,w+.03,.02,w+.03);}
   box('plaster',x,y+.2,z+.08,.16,.4,.16);b.add('cone','stone',x,y+.48,z+.08,.12,.16,.12);
   tree(x-.38,z+.4,.5,true);tree(x+.4,z-.42,.45,true);return;
  }
  if(type==='claypit'){
   box('earth',x,y+.01,z,.9,.02,.9);b.add('box','dark',x-.08,y+.015,z-.05,.5,.012,.46);for(let i=0;i<4;i++)sphere('earth',x-.3+i*.2,y+.06,z+.36,.12,.08,.1);
   post(x+.32,y,z-.3,.4,.02);beam('timber',[x+.32,y+.4,z-.3],[x+.05,y+.32,z-.1],.012);b.add('cylinder','wood',x+.36,y+.05,z+.1,.07,.1,.07);return;
  }
  if(type==='pottery'){
   house(x-.18,z-.16,y,.5,.5,.38,t.id);b.add('sphere','earth',x+.26,y+.16,z-.08,.24,.22,.24);box('dark',x+.26,y+.08,z+.13,.1,.1,.02);box('stone',x+.26,y+.38,z-.1,.05,.12,.05);
   for(let i=0;i<8;i++)b.add(JAR,'pot',x-.36+(i%4)*.11,y+(i<4?0:.1),z+.36+(i<4?0:-.02),.55,.62,.55);return;
  }
  if(type==='winepress'||type==='oilpress'){
   house(x-.12,z-.16,y,.62,.5,.4,t.id);post(x+.36,y,z-.3,.5,.03);beam('timber',[x+.36,y+.42,z-.3],[x+.32,y+.2,z+.32],.03);
   box('stone',x+.3,y+.06,z+.22,.26,.12,.26);b.add('cylinder',type==='winepress'?'red':'olive',x+.3,y+.125,z+.22,.09,.008,.09);
   if(type==='oilpress'){b.add('cylinder','stone',x-.28,y+.07,z+.32,.16,.14,.16);b.add('cylinder','stone',x-.28,y+.12,z+.32,.07,.08,.07,Math.PI/2,0,0);olive(x+.38,z+.4,.5);}
   else for(let i=0;i<4;i++)b.add(JAR,'pot',x-.36+i*.1,y,z+.38,.55,.6,.55);return;
  }
  if(type==='weaver'){
   house(x-.1,z-.12,y,.66,.56,.44,t.id);awning(x-.1,z+.24,y+.42,.66,.3,false);
   for(const [dz,m] of [[-.2,'linen'],[.05,'red'],[.3,'wool']]){post(x+.36,y,z+dz,.42,.012);box(m,x+.36,y+.24,z+dz+.06,.012,.3,.11);}return;
  }
  if(type==='saltworks'){
   box('earth',x,y+.01,z,.92,.02,.92);for(let i=0;i<3;i++)for(let j=0;j<3;j++){box('stone',x-.29+i*.29,y+.025,z-.29+j*.29,.26,.03,.26);box((i+j)%2?'water':'linen',x-.29+i*.29,y+.042,z-.29+j*.29,.21,.006,.21);}
   for(const dx of [-.15,.18])b.add('cone','linen',x+dx,y+.12,z+.4,.08,.16,.08);return;
  }
  if(type==='landing'){
   for(let i=0;i<10;i++)box('wood',x-.42+i*.093,y+.07,z,.084,.1,.9);
   for(const dx of [-.4,.4])for(const dz of [-.4,.4])post(x+dx,y-.1,z+dz,.39,.035);
   for(let i=0;i<4;i++)pot(x-.25+i*.15,z-.16,y+.12,.7);
   // A simple lifting crane and sacks of grain waiting for carts.
   post(x+.3,y+.12,z+.25,.6,.025);beam('timber',[x+.3,y+.7,z+.25],[x-.05,y+.55,z+.25],.018);beam('linen',[x-.05,y+.55,z+.25],[x-.05,y+.25,z+.25],.004);b.add(JAR,'pot',x-.05,y+.17,z+.25,.5,.5,.5);
   for(let i=0;i<3;i++)sphere('linen',x-.3+i*.09,y+.17,z+.3,.05,.055,.04);for(const dz of [-.3,0,.3])b.add('cylinder','wood',x+.43,y+.16,z+dz,.025,.1,.025);return;
  }
  if(type==='quarry'||type==='mine'){
   for(let i=0;i<4;i++)box('stone',x-.1+i*.07,y+.06+i*.07,z-.25+i*.17,.72-i*.09,.12,.17);
   if(type==='mine'){box('dark',x,y+.2,z+.26,.32,.38,.1);for(const dx of [-.18,.18])post(x+dx,y,z+.32,.46,.03);box('wood',x,y+.45,z+.32,.44,.05,.06);}
   else{post(x+.32,y,z-.3,.77,.035);beam('timber',[x+.32,y+.74,z-.3],[x-.12,y+.63,z-.3],.025);beam('linen',[x-.12,y+.63,z-.3],[x-.12,y+.15,z-.3],.005);}
   for(let i=0;i<6;i++)box('rock',x-.4+noise(t.id,i)*.8,y+.05,z+.35+noise(t.id,i+10)*.13,.09,.1,.08,noise(i)*3);return;
  }
  if(['firewatch','watch','watchtower'].includes(type)){
   house(x,z,y,.4,.4,.72,1);for(const dx of [-.25,.25])for(const dz of [-.25,.25])post(x+dx,y+.7,z+dz,.39,.025);box('wood',x,y+.77,z,.6,.06,.6);roof(x,z,y+1.1,.64,.64,.18);post(x+.22,y+1.2,z,.4,.012);box('red',x+.34,y+1.5,z,.22,.12,.012);return;
  }
  if(type==='granary'){
   // A horreum: the floor stands on stone piers clear of the damp and the mice, the walls are buttressed against the
   // weight of the corn and pierced with slits for air, and a ramp leads up to the one door.
   const w=.78,d=.56,floor=.17,h=.46,cz=z-.1,front=cz+d/2;
   box('dark',x,y+.08,cz,w-.06,.14,d-.06);
   for(const dx of [-.36,-.12,.12,.36])for(const dz of [-d/2+.03,d/2-.03])box('stone',x+dx,y+floor/2,cz+dz,.1,floor,.1);
   box('timber',x,y+floor+.015,cz,w+.05,.035,d+.05);
   box('plaster',x,y+floor+h/2,cz,w,h,d);box('stone',x,y+floor+.06,cz,w+.012,.08,d+.012);
   for(const dx of [-.36,-.19,.19,.36])box('stone',x+dx,y+floor+h*.42,front+.02,.05,h*.84,.05);
   for(const s of [-1,1])for(const dz of [-.17,.17])box('stone',x+s*(w/2+.02),y+floor+h*.42,cz+dz,.05,h*.84,.05);
   for(const dx of [-.275,.275])for(const up of [.16,.33])box('dark',x+dx,y+floor+up,front+.006,.07,.028,.014);
   for(const s of [-1,1])box('dark',x+s*(w/2+.006),y+floor+.31,cz,.014,.03,.12);
   box('door',x,y+floor+.17,front+.01,.2,.3,.02);for(const s of [-1,1])box('timber',x+s*.115,y+floor+.17,front+.018,.025,.34,.03);box('timber',x,y+floor+.345,front+.018,.27,.03,.035);
   roof(x,cz,y+floor+h,w+.06,d+.06,.17,'roof');
   beam('wood',[x,y+floor+.01,front+.02],[x,y+.02,front+.3],.022);for(const s of [-1,1])beam('wood',[x+s*.07,y+floor+.01,front+.02],[x+s*.07,y+.02,front+.3],.022);
   for(let i=1;i<5;i++)box('timber',x,y+floor+.03-i*.036,front+.02+i*.056,.18,.014,.02);
   for(const [dx,dy,dz] of [[-.35,.055,.31],[-.23,.055,.33],[-.29,.055,.41],[-.29,.14,.35]])sphere('linen',x+dx,y+dy,z+dz,.075,.055,.055);
   pot(x+.23,z+.31,y,.62);pot(x+.35,z+.3,y,.7);pot(x+.3,z+.41,y,.55);return;
  }
  if(type==='housing'&&t.id%3===0){house(x,z-.2,y,.73,.32,.45,t.id);house(x-.23,z+.19,y,.27,.42,.35,t.id+1);box('stone',x+.16,y+.025,z+.21,.4,.025,.38);pot(x+.2,z+.25,y,.6);tree(x+.35,z+.35,.37);return;}
  house(x-.04,z-.06,y,type==='forester'?.56:.69,.61,type==='smithy'?.43:type==='housing'?.5+.08*((t.building.level??1)-1):.5,t.id);
  if(['workshop','smithy','clinic','forester'].includes(type))awning(x-.04,z+.33,y+.4,.67,.3,type!=='clinic');
  if(type==='smithy'){box('stone',x+.2,y+.58,z-.15,.14,.96,.15);box('iron',x+.32,y+.14,z+.36,.18,.08,.1);sphere('red',x+.19,y+.08,z+.37,.05,.025,.045);}
  if(type==='forester')for(let i=0;i<3;i++)b.add('cylinder','wood',x+.22,y+.05+i*.07,z+.35,.04,.42,.04,0,0,Math.PI/2);
  pot(x+.34,z+.26,y,.65);pot(x+.29,z+.42,y,.5);
 };
 // Every building ages: materials weather by stage; old ones gather ivy and patched tiles, the
 // newest still have spare stone and timber stacked by the door. Houses vary by parcel and rank.
 const growth=Math.min(1,.55+townYears(world)/60);
 const building=(t,type)=>{
  const done=(t.building.progress??100)===100&&t.building.condition!==0;wear=done?wearStage(world,t,type):1;
  if(ways){seat=t.id;coat=life(t.id,wear,t.building.condition??100,.6);}
  drawBuilding(t,type);
  if(done&&type!=='road'&&type!=='well'){
   const x=t.x+.5,z=t.y+.5,y=ground(x,z),side=noise(t.id,811)<.5?-1:1,wallX=regionalModel(type,t.id)?x+side*.47:x-.04+side*.357;
   if(wear===0&&!economy){for(let i=0;i<3;i++)box('stone',x+side*.33+i*.07*side,y+.025,z+.43,.06,.05,.05);b.add('cylinder','wood',x-side*.3,y+.03,z+.44,.025,.3,.025,0,0,Math.PI/2);}
   if(type==='housing'){
    // Ivy climbs the side wall of old houses; a weed takes root at the foot of the most ancient.
    if(wear>=3){for(let i=0;i<2*wear-4;i++)sphere('ivy',wallX,y+.07+i*.07,z+.16-i*.07+noise(t.id,812+i)*.04,.022,.07+noise(t.id,815+i)*.04,.06);
     if(wear===4&&!economy)sphere('shrub',x-side*.3,y+.04,z-.43,.07,.05,.06);}
    if(!(cityArt&&regionalModel(type,t.id)))houseLife(t,x,z,y,side);
   }
   // Honorific statues accumulate in the forum, one a generation.
   if(type==='forum')for(let i=0;i<Math.min(3,Math.floor(townYears(world)/25));i++){const sx=x-.42+i*.12;box('marble',sx,y+.07,z+.08,.07,.14,.07);b.add('cylinder','bronze',sx,y+.2,z+.08,.016,.12,.014);sphere('bronze',sx,y+.28,z+.08,.018,.02,.018);}
  }
  wear=1;coat=null;
 };
 // Tabernae open on streets; pergolas, amphora stacks and walled gardens set households apart.
 // Quarter turns from south to the first side with a street: houses face the road they stand on.
 const isStreet=o=>!!o&&(o.road||visualFor(o.building?.type,definitions)==='road');
 const frontOf=t=>{const k=[[0,1],[1,0],[0,-1],[-1,0]].findIndex(([dx,dz])=>t.x+dx>=0&&t.x+dx<map.width&&isStreet(map.tiles[(t.y+dz)*map.width+t.x+dx]));return k<0?0:k;};
 const streetFront=t=>{const front=map.tiles[(t.y+1)*map.width+t.x];return !!front&&front.y===t.y+1&&(front.road||visualFor(front.building?.type,definitions)==='road');};
 const houseLife=(t,x,z,y,side)=>{
  const level=t.building.level??1,r=noise(t.id,820);
  if(streetFront(t)&&level>=2&&r<.5)awning(x,z+.46,y+.3,.5,.16,r<.25);
  else if(r>.72&&!economy){for(const dx of [-.12,.12])post(x+side*.36+dx,y,z+.36,.34,.012);box('timber',x+side*.36,y+.34,z+.36,.3,.014,.18);sphere('leaf',x+side*.36,y+.36,z+.36,.17,.04,.11);}
  if(noise(t.id,821)>.7&&!economy)for(let k=0;k<3;k++)b.add(JAR,'pot',x-side*.4,y+(k<2?0:.1),z-.32+k%2*.08,.5,.5,.5,k<2?0:Math.PI/2,0,0);
  if(level>=2&&noise(t.id,822)>.62&&!economy){box('stone',x-side*.46,y+.07,z,.03,.14,.6);tree(x-side*.38,z-.18,.32*growth);}
 };
 // Size follows standing. Every primitive of a design is scaled about its parcel: large works (Towns & trades v2)
 // fill a 2×2 block; temples, council houses and towers stand taller than the houses round them; shrines, wells and
 // stalls are small; houses differ lot by lot and grow a storey with each level.
 const STATURE={temple:[1,1.09],curia:[1,1.18],basilica:[1,1.12],granary:[1,1.12],tower:[.94,1.3],forum:[1,.88],comitium:[1,1.05],emporium:[1,1.1],harbor:[1,1.08],barracks:[1,1.06],
  shrine:[.78,.82],well:[.53,.39],fountain:[.9,.9],tavern:[.92,.94],bakery:[.94,.96],market:[1,.52],macellum:[1,1.06],necropolis:[.94,.9]};
 const stature=(t,visual)=>visual==='housing'?[1,.97+noise(t.id,831)*.06]:STATURE[visual]??[.94+noise(t.id,832)*.06,.92+noise(t.id,833)*.16];
 const scaled=(t,visual,cx,cz,wide,tall)=>{
  const ox=t.x+.5,oz=t.y+.5,gy=ground(ox,oz),cy=ground(cx,cz),add=b.add;
  // A tilted piece (a roof slope, a pediment) keeps its proportions: stretching its own height would push it sideways out of the parcel.
  b.add=(shape,m,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,color=null)=>add.call(b,shape,m,cx+(x-ox)*wide,cy+(y-gy)*tall,cz+(z-oz)*wide,sx*wide,sy*(rx||rz?wide:tall),sz*wide,rx,ry,rz,color);
  try{building(t,visual);}finally{b.add=add;}
 };
 const largeWork=(t,visual)=>scaled(t,visual,t.x+1,t.y+1,2,2);
 const sizedWork=(t,visual)=>{const [wide,tall]=stature(t,visual);scaled(t,visual,t.x+.5,t.y+.5,wide,tall);};
 // Separate terrain meshes by material, not parcel. UVs remain world-space.
 const surfaces=new Map(),shoreAt=cityArt?coastGrid(map):null;
 // Parcels are square in the survey, not on the ground: the corners of open land are nudged off the grid, and a parcel
 // that juts into another kind of ground on two sides gives up that corner, so fields, rock and marsh meet along
 // wandering diagonals, not stairs. Built parcels, streets and shores keep their lines. Texture coordinates stay on the grid.
 const tileAt=(x,z)=>x>=0&&z>=0&&x<map.width&&z<map.height?map.tiles[z*map.width+x]:null;
 const cropOf=new Map((world.logistics?.crops??[]).map(c=>[c.estate,c.crop]));
 const seaSet=seaParcels(map),cover=t=>seaSet.has(t.id)?'sea':t.terrain==='water'?'water':t.ground==='marsh'?cityArt?'grass':'marsh':t.ground==='shore'?'sand':t.terrain==='field'||visualFor(t.building?.type,definitions)==='farm'?'wheat':t.terrain==='hill'?'rock':'grass';
 const loose=t=>!!t&&!t.building&&!t.road&&t.terrain!=='water';
 const corner=(x,z)=>loose(tileAt(x-1,z-1))&&loose(tileAt(x,z-1))&&loose(tileAt(x-1,z))&&loose(tileAt(x,z))?[x+(noise(z*map.width+x,840)-.5)*.42,z+(noise(z*map.width+x,841)-.5)*.42]:[x,z];
 const QUADS=[[[0,0],[0,1],[1,0]],[[1,0],[0,1],[1,1]],[[0,0],[1,1],[1,0]],[[0,0],[0,1],[1,1]]];
 // A level sheet over a gently rounded bank. Sample the same height on
 // both sides of every coastal edge, including submerged beach parcels.
 const coast=t=>t&&seaSet.has(t.id);
 const beach=t=>!t.road&&!t.building&&[-1,0,1].some(dz=>[-1,0,1].some(dx=>{
  const other=tileAt(t.x+dx,t.y+dz);
  return other&&coast(t)!==coast(other);
 }));
 // Only surfaces with analytical normals can share vertices across triangle boundaries.
 // Keep field borders and smoothed beach samples separate, even at matching UVs.
 const smoothSurface=name=>['rock','grass','wheat','sand'].includes(name);
 // The meadow carries, corner by corner, how much of the ground about it is marsh: 2 for none, 3 for all.
 const wetAt=(x,z)=>{let n=0;for(const dz of [-.5,.5])for(const dx of [-.5,.5])n+=tileAt(Math.floor(x+dx),Math.floor(z+dz))?.ground==='marsh';return 2+n/4;};
 const stride=map.width*4+1;
 const surface=(name,t,level,cut=-1,whole=true)=>{if(!surfaces.has(name))surfaces.set(name,{positions:[],uvs:[],edges:[],vertices:smoothSurface(name)?new Map():null,indices:[]});const a=surfaces.get(name),{x,y:z}=t;const same=(xx,zz)=>{const n=tileAt(xx,zz);return !!n&&(n.terrain==='field'||visualFor(n.building?.type,definitions)==='farm');};const edges=cut<0?[same(x-1,z)?0:1,same(x+1,z)?0:1,same(x,z-1)?0:1,same(x,z+1)?0:1]:[0,0,0,0];
  const meadow=cityArt&&name==='grass',mask=meadow?15:edges[0]+2*edges[1]+4*edges[2]+8*edges[3];
  const reuse=(u,v,coastal=false)=>{
   if(!a.vertices)return false;
   const key=(v*4*stride+u*4)*32+mask+(coastal?16:0);
   const id=a.vertices.get(key);
   if(id!==undefined){a.indices.push(id);return true;}
   const next=a.positions.length/3;
   a.vertices.set(key,next);a.indices.push(next);return false;
  };
  const points=cut<0?[...QUADS[0],...QUADS[1]]:whole?QUADS[cut]:QUADS[cut^1];
  // Split steep ground at its surveyed centre without adding edge vertices.
  // Both sides of a parcel boundary still share the same segment.
  if(name==='rock'&&cut<0&&loose(t)){
   points.length=0;
   for(const [a,b] of [[[0,0],[0,1]],[[0,1],[1,1]],[[1,1],[1,0]],[[1,0],[0,0]]])
    points.push(a,b,[.5,.5]);
  }
  if(level===undefined&&cut<0&&beach(t)){
   const steps=economy?2:4,nw=corner(x,z),ne=corner(x+1,z),sw=corner(x,z+1),se=corner(x+1,z+1);
   for(let v=0;v<steps;v++)for(let u=0;u<steps;u++)for(const [i,j] of [...QUADS[0],...QUADS[1]]){
    const dx=(u+i)/steps,dz=(v+j)/steps,px=x+dx,pz=z+dz;
    if(reuse(px,pz,true))continue;
    const [sx,sz]=[0,1].map(k=>(1-dz)*((1-dx)*nw[k]+dx*ne[k])+dz*((1-dx)*sw[k]+dx*se[k]));
    const bed=ground(sx,sz);
    // Smoothing fades to zero on high ground and deep water.
    const smooth=(ground(sx-.42,sz)+ground(sx+.42,sz)+ground(sx,sz-.42)+ground(sx,sz+.42))*.25;
    const weight=Math.max(0,1-Math.abs(bed+.01)/.045);
    a.positions.push(sx,bed+weight*(smooth-bed),sz);
    a.uvs.push(px*(name==='wheat'?1:2),pz*(name==='wheat'?1:2));if(meadow)a.edges.push(wetAt(px,pz),1,1,1);else a.edges.push(...edges);
   }
   return;
  }
  for(const [dx,dz]of points){
   if(reuse(x+dx,z+dz))continue;
   const [px,pz]=level===undefined&&dx!==.5?corner(x+dx,z+dz):[x+dx,z+dz];a.positions.push(px,level??(name==='water'?-.012:ground(px,pz)),pz);a.uvs.push((x+dx)*(name==='wheat'?1:2),(z+dz)*(name==='wheat'?1:2));if(meadow)a.edges.push(wetAt(x+dx,z+dz),1,1,1);else a.edges.push(...edges);}};
 // The corner a parcel yields, as an index into QUADS (0 north-west, 1 south-east, 2 north-east, 3 south-west), and the ground that takes it.
 const yielded=t=>{if(!loose(t))return null;const own=cover(t),at=(dx,dz)=>{const n=tileAt(t.x+dx,t.y+dz);return n&&n.terrain!=='water'?cover(n):null;},w=at(-1,0),e=at(1,0),n=at(0,-1),s=at(0,1);
  for(const [a,b,c,d,index]of[[w,n,e,s,0],[e,s,w,n,1],[e,n,w,s,2],[w,s,e,n,3]])if(a&&a===b&&a!==own&&c===own&&d===own)return {index,name:a};return null;};
 // What the country people have put up by the roads and on the hills (wayside.js).
 const strewn=new Map(),lie=(t,r)=>{const y=[-r,r].flatMap(a=>[-r,r].map(c=>ground(t.x+.5+a,t.y+.5+c)));return Math.max(...y)-Math.min(...y);};
 const wayside=(name,seed,x,z,turn,id)=>{
  const key=`${name}#${seed}`;b.geometries[key]??=art.wayside(name,seed,{core:ways.core});strewn.set(id,name);
  b.add(key,'edifice',x,Math.min(ground(x,z),...[-.35,.35].flatMap(u=>[-.35,.35].map(v=>ground(x+u,z+v)+.045)))-.005,z,1,.9+noise(id,888)*.25,1,0,turn,0,life(id,2+id%3));
 };
 if(ways&&quality!=='low'){
  const walled=withinWalls(map,world.geography?.placeId);
  strew(map,world.geography?.placeId,t=>!stalls.has(t.id)&&!t.building&&!t.road&&!walled[t.id]&&t.terrain!=='water'&&t.terrain!=='field'&&lie(t,.45)<(t.terrain==='hill'?.2:.14)&&!(forumTile&&Math.hypot(t.x-forumTile.x,t.y-forumTile.y)<4),wayside);
 }
 for(const t of map.tiles){
  if(!(t.id%64)||t.building)yield;
  {const edge=beach(t),lost=edge?null:yielded(t);
   if(coast(t)){surface('sea',t,-.012);if(edge)surface('grass',t);}
   // At the mouth of a river the sheet runs on over the bed until the sea takes it up.
   else if(edge){if(t.terrain==='water')surface('water',t,-.012);surface(t.terrain==='field'?'wheat':'grass',t);}
   else if(lost){surface(lost.name,t,undefined,lost.index);surface(cover(t),t,undefined,lost.index,false);}else surface(cover(t),t);}
  // Shore parcels carry a water sheet too, so the coast follows the sloping bank, not the parcel grid.
  if(t.terrain!=='water'){let wet=null;for(let dz=-1;dz<=1&&!wet;dz++)for(let dx=-1;dx<=1;dx++){const n=t.x+dx>=0&&t.x+dx<map.width?map.tiles[(t.y+dz)*map.width+t.x+dx]:null;if(n?.terrain==='water'){wet=n;break;}}if(wet)surface(coast(wet)?'sea':'water',t,-.012);}
  const x=t.x+.5,z=t.y+.5,y=ground(x,z),r=noise(t.id,71);
  if(t.building){const visual=visualFor(t.building.type,definitions),civic=['forum','temple','granary','market','landing'].includes(visual),starts=civic?new Map([...b.entries].map(([k,v])=>[k,v.length])):null;if(visual==='annex')continue;{const large=definitions?.[t.building.type]?.footprint===2,{turn,shift}=stand(t,visual,large),half=large?1:.5;b.framed(t.x+half,t.y+half,turn,shift[0],shift[1],()=>{if(large)largeWork(t,visual);else if(t.building.progress===100&&t.building.condition!==0&&!['farm','pasture','road','wall','landing','fishery','shipyard'].includes(visual))sizedWork(t,visual);else building(t,visual);});}if(civic){const bounds=new THREE.Box3();for(const [key,entries]of b.entries){const g=b.geometries[key.split('/')[0]];if(!g.boundingBox)g.computeBoundingBox();for(const entry of entries.slice(starts.get(key)||0))bounds.union(g.boundingBox.clone().applyMatrix4(entry.matrix));}landmarkBounds.push({id:t.id,visual,bounds});}continue;}
  if(t.road||strewn.has(t.id))continue;
  const stall=stalls.get(t.id);
  if(stall){
   if(art)b.add('artFoundation',pavedStreets(world)?'artRoadPaved':'artRoad',x,y+.012,z,1,1,1);
   raiseCounter(b,stall,y+.012,economy);
   continue;
  }
  if(t.ground==='marsh'){for(let i=0;i<(economy?2:5);i++)b.add('tuft','reed',t.x+.1+noise(t.id,i+50)*.8,y+.1,t.y+.1+noise(t.id,i+60)*.8,.035,.24,.035,0,0,(noise(t.id,i+70)-.5)*.4);continue;}
  if(t.terrain==='forest'){const count=quality==='low'||(large&&softwareBatching)?1:2;for(let i=0;i<count;i++){const px=t.x+.16+noise(t.id,i+2)*.65,pz=t.y+.16+noise(t.id,i+9)*.65,k=noise(t.id,i+4);const kind=treeFor(look,k,extraTrees);kind==='pine'&&!economy&&!cityArt?pine(px,pz,.8+noise(t.id,i+10)*.3):tree(px,pz,.67+noise(t.id,i+10)*.4,kind);}if(!economy)for(let i=0;i<2;i++)sphere('shrub',t.x+.15+noise(t.id,i+40)*.7,y+.05,t.y+.15+noise(t.id,i+41)*.7,.09+noise(t.id,i+42)*.06,.07,.1);}
  else if(t.terrain==='hill'){
   // The bones of the hill come through in places, many together, and the slope between them is grown over.
   for(let i=0,n=Math.round(Math.min(1,Math.max(0,(value(t.x*.17+9.3,t.y*.17)-.56)*6))*(economy?2:4));i<n;i++){
    const xx=t.x+noise(t.id,i),zz=t.y+noise(t.id,i+8),s=.04+.2*noise(t.id,i+17)**2.4;
    sphere('rock',xx,ground(xx,zz)-s*.2,zz,s,s*.62,s*.8);
   }
   // Macchia: broom, lentisk and the odd olive on the slopes.
   if(!t.building&&!economy&&quality!=='low'){for(let i=0;i<3;i++){const u=t.x+.12+noise(t.id,i+30)*.76,v=t.y+.12+noise(t.id,i+33)*.76,k=.6+noise(t.id,i+39);sphere(i||!look.scrubOlive?'shrub':'olive',u,ground(u,v)+.05*k,v,(.08+noise(t.id,i+36)*.07)*k,.07*k,.09*k);}if(r>.82&&look.scrubOlive)olive(x+(noise(t.id,5)-.5)*.4,z+(noise(t.id,6)-.5)*.4,.5+noise(t.id,7)*.3);}
  }
  else if(t.terrain==='field'&&quality!=='low'){
   // Vines stand in staked rows and olives as a grove; cereals and pulses keep the standing-crop cones.
   const crop=cropOf.get(t.estateId);
   if(crop==='grapes'){for(let i=0;i<(large?4:9);i++){const n=large?2:3,xx=t.x+.5+((i%n)-(n-1)/2)*.6/n*1.4,zz=t.y+.5+(Math.floor(i/n)-(n-1)/2)*.6/n*1.4;post(xx,y,zz,.16,.008);sphere(i%2?'leaf':'leafLight',xx,y+.13,zz,.09,.06,.07);}}
   else if(crop==='olives'){for(const [ox,oz] of large?[[-.2,-.18],[.22,.2]]:[[-.24,-.24],[.24,-.2],[-.2,.24],[.24,.24]])olive(x+ox,z+oz,.34+noise(t.id,ox>0?41:42)*.1);}
   else if(!botanical&&!cityArt)for(let i=0;i<(large?1:6);i++){const xx=t.x+.1+(i%4)*.24,zz=t.y+.1+Math.floor(i/4)*.33;b.add('cone','crop',xx,y+.11,zz,.025,.23,.025,0,0,.08);}
  }else if(t.terrain==='grass'&&forumTile&&Math.max(Math.abs(t.x-forumTile.x),Math.abs(t.y-forumTile.y))<=1){
   // The open lots on the forum are its square: benches, and awnings on market day.
   if(art)b.add('artFoundation',pavedStreets(world)?'artRoadPaved':'artRoad',x,y+.012,z,1,1,1);else box('stone',x,y+.01,z,1,.02,1);
   if(t.id%3===0){
    for(const side of [-1,1]){
     for(const offset of [-.021,.021])box('wood',x,y+.068,z+.26*side+offset,.41,.017,.038);
     box('timber',x,y+.042,z+.26*side,.36,.02,.02);
     for(const offset of [-.165,.165])box('hewn',x+offset,y+.039,z+.26*side,.037,.052,.052);
    }
   }
   else if(t.id%3===1){counter(x-.18,z,y,t.id);counter(x+.22,z+.1,y,t.id+1);awning(x-.18,z,y+.36,.34,.28,true);awning(x+.22,z+.1,y+.36,.34,.28,false);pot(x-.33,z+.19,y,.42);pot(x+.37,z+.26,y,.36);}
   else box('hewn',x,y+.05,z+.3,.6,.07,.1);
  }else if(ways&&quality!=='low'&&kept(t)){
   const turn=lots.get(t.id).front*Math.PI/2,made=annexe(ways,'plot',t.id);b.geometries[made.key]??=art.house(made);
   b.add(made.key,'edifice',x,y+.012,z,1,1,1,0,turn,0,life(t.id,1+Math.floor(noise(t.id,976)*3),100,.3));
  }else if(forumTile&&Math.hypot(t.x-forumTile.x,t.y-forumTile.y)<5&&t.estateId===undefined&&kept(t)){
   garden(t,x,y,z,lots.get(t.id).front*Math.PI/2);
  }else if(t.terrain==='grass'){
   if(inside?.[t.id]&&r>WILD.town&&r<=WILD.country)tree(x,z,.58+.23*noise(t.id,15),treeFor(look,noise(t.id,16),extraTrees));
   if(r>WILD.tall){const kind=treeFor(look,noise(t.id,12),extraTrees);kind==='pine'?pine(x+(noise(t.id,8)-.5)*.3,z+(noise(t.id,9)-.5)*.3,.75+noise(t.id,10)*.35):tree(x,z,.7,kind);}
   else if(r>WILD.country&&(look.scrubOlive||look.trees.olive>0))olive(x+(noise(t.id,5)-.5)*.4,z+(noise(t.id,6)-.5)*.4,.55+noise(t.id,7)*.35);
   if(quality!=='low')meadow(t);
   // Private kitchen gardens behind houses: beds of greens inside a wattle fence.
   if(quality!=='low'&&!economy&&t.owner==='private'&&r<.6&&[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>visualFor(map.tiles[(t.y+dz)*map.width+t.x+dx]?.building?.type,definitions)==='housing'&&Math.abs(dx)+Math.abs(dz)===1&&t.x+dx>=0&&t.x+dx<map.width)){
    box('earth',x,y+.012,z,.62,.024,.5);for(let i=0;i<3;i++)for(let j=0;j<4;j++)sphere(i===1?'leafLight':'leaf',x-.2+j*.13,y+.045,z-.15+i*.15,.045,.035,.045);
    for(let i=0;i<7;i++){post(x-.33+i*.11,y,z-.28,.12,.01);post(x-.33+i*.11,y,z+.28,.12,.01);}box('timber',x,y+.09,z-.28,.68,.012,.012);box('timber',x,y+.09,z+.28,.68,.012,.012);
   }
  }
  // Broken shingle along exposed coasts, rushes only in sheltered fresh water.
  if(t.terrain==='water'&&!economy&&quality!=='low'){
   const salt=seaSet.has(t.id);
   for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const bank=tileAt(t.x+dx,t.y+dz);
    if(!loose(bank))continue;
    const seed=t.id*4+2*dx+dz;
    if(noise(seed,80)>.43)continue;
    const centre=(noise(seed,81)-.5)*.54;
    for(let j=0;j<(salt?4:6);j++){
     const along=centre+(noise(seed,82+j)-.5)*.32;
     const inset=.49+noise(seed,90+j)*.13;
     const px=x+dx*inset-dz*along,pz=z+dz*inset+dx*along;
     const bed=ground(px,pz),size=.025+.064*noise(seed,100+j);
     if(salt||j===0)sphere(j%3?'rock':'stone',px,bed,pz,size,size*.58,size*.83);
     else{
      const h=.085+size*2;
      b.add('cone',j%3?'reed':'leafLight',px,bed+h*.43,pz,.018,h,.018,0,0,(noise(seed,110+j)-.35)*.48);
     }
    }
   }
  }
 }
 // A temple or forum's own court is the visible paving where streets cross its parcel.
 const streetMaterial=pavedStreets(world)?'artRoadPaved':'artRoad';
 yield;
 for(const seg of roadSegments(map)){
  if(cityArt&&seg.tile.building?.progress===100&&['temple','forum'].includes(visualFor(seg.tile.building.type,definitions)))continue;
  const {x,z,dx,dz}=seg,y=ground(x,z)+.03,len=Math.hypot(dx,dz),ry=Math.atan2(dx,dz);
  if(seg.tile.terrain==='water'){
   // A bridge: stone piers with cutwaters, a deck of planks on beams and a parapet either side.
   const mx=x+dx/2,mz=z+dz/2,side=(o)=>[mx+Math.cos(ry)*o,mz-Math.sin(ry)*o];
   box('stone',mx,y+.02,mz,.3,.34,.2,ry);box('stone',mx,y+.2,mz,.62,.05,len+.12,ry);box('timber',mx,y+.232,mz,.5,.016,len+.12,ry);
   for(const o of [-.29,.29]){const [px,pz]=side(o);box('stone',px,y+.29,pz,.05,.1,len+.12,ry);box('plaster',px,y+.345,pz,.07,.016,len+.12,ry);}
   continue;
  }
  // On uneven terrain the ground shader carries the road. Marsh and
  // sand have separate materials and retain the short gravel overlay.
  if(cityArt&&['grass','rock','wheat'].includes(cover(seg.tile)))continue;
  if(art)b.add('artFoundation',streetMaterial,x+dx/2,y+.006,z+dz/2,.55,1,len+.32,0,ry);
  else{box('earth',x+dx/2,y,z+dz/2,.39,.027,len+.13,ry);for(const offset of [-.11,.11])box('bank',x+dx/2+Math.cos(ry)*offset,y+.016,z+dz/2-Math.sin(ry)*offset,.025,.004,len+.08,ry);}
 }
 // Town walls. Latin colonies were walled towns: Cosa's polygonal limestone circuit with square towers (c. 273 BCE)
 // along the brow of its hill, Fregellae on its plateau, the Ostia castrum. The trace follows the edge of the built town
 // (townWalls), runs out to a landing close by and stops at the shore; a gate stands wherever a street passes through.
 const scenario=world.options?.scenario;
 if(scenario&&scenario!=='sicily-agyrium'){
  // Junonia had only its boundary stones. Wolves were said to have pulled them up (Appian, Civil Wars 1.24).
  if(world.geography?.placeId==='carthage')for(const {points} of townWalls(map))for(const [i,[px,pz]] of points.entries()){
   const y=ground(px,pz),lean=(noise(i,91)-.5)*.5;
   put('box','stone',px,y+.13,pz,.13,.3,.09,noise(i,17)*3,lean,lean*.6);
  }
  const masonry=masonryOf(world);
  const blocks=cityArt?(masonry==='polygonal'?'polygonal':'ashlar'):'stone';
  const wallPut=(g,m,...args)=>put(g,m==='stone'?blocks:m,...args);
  if(cityArt)for(const key of ['polygonal','ashlar']){
   const tint=art.materials[key].uniforms?.stoneTint.value??art.materials[key].color;
   tint.set(key==='polygonal'?'#c4bda5':world.geography?.placeId==='ostia'?'#aa9572':'#cbb996');
   tint.multiply(new THREE.Color(...look.tints.stone));
  }
  let relief=reliefTower(world);
  // The Ostia castrum had four gates and, as far as its excavated circuit shows, no towers.
  const castrum=world.geography?.placeId==='ostia'&&(world.startYearBCE??240)-Math.floor((world.day??0)/360)>63;
  yield;
  for(const p of wallPieces(map,{towers:!castrum&&masonry!=='rampart',place:world.geography?.placeId})){
   yield;
   const y=ground(p.x,p.y);
   if(masonry==='rampart'){
    b.framed(p.x,p.y,p.turn,0,0,()=>{
     if(p.kind==='gate'){
      for(const side of [-1,1])box('timber',p.x,y+.205,p.y+side*.37,.1,.41,.105);
      box('wood',p.x,y+.41,p.y,.105,.06,.92);
      return;
     }
     const length=Math.hypot(p.b[0]-p.a[0],p.b[1]-p.a[1]);
     box('earth',p.x,y+.052,p.y,.29,.19,length+.012);
     box('timber',p.x,y+.19,p.y,.055,.16,length+.012);
     const n=Math.ceil(length/.06);
     for(let j=0;j<n;j++)post(p.x,y+.2,p.y+length*((j+.5)/n-.5),.135+.038*noise(j,912),.029);
    });
    continue;
   }
   if(p.kind==='gate'){
    if(marks.barred)for(const d of [-.31,.31]){
     const xx=p.x+Math.cos(p.turn)*d,zz=p.y-Math.sin(p.turn)*d;
     box('wood',xx,y+.72,zz,.019,1.44,.019);
     box('red',xx,y+1.31,zz,.16,.19,.018,p.turn);
     box('bronze',xx,y+1.22,zz,.17,.02,.02,p.turn);
    }
    b.framed(p.x,p.y,p.turn,0,0,()=>gate(wallPut,p.x,y,p.y));continue;}
   // Tarraco's lower courses of great rough blocks show as a darker, broader footing.
   if(masonry==='cyclopean')b.framed(p.x,p.y,p.turn,0,0,()=>box(cityArt?'polygonal':'earth',p.x,y+.1,p.y,p.kind==='tower'?.4:.2,.2,p.kind==='tower'?.4:Math.hypot(p.b[0]-p.a[0],p.b[1]-p.a[1])+.02));
   if(p.kind==='tower'){
    b.framed(p.x,p.y,p.turn,0,0,()=>{
     if(relief){relief=false;box('marble',p.x+.186,y+.42,p.y,.01,.18,.14);}
     if(cityArt&&quality!=='low')tower(wallPut,p.x,y,p.y);
     else{box('stone',p.x,y+.3,p.y,.34,.62,.34);box('stone',p.x,y+.625,p.y,.38,.04,.38);for(const [ox,oz] of [[-.14,-.14],[.14,-.14],[-.14,.14],[.14,.14]])box('stone',p.x+ox,y+.675,p.y+oz,.06,.06,.06);}
    });
    continue;
   }
   // The curtain: squared blocks with a wall walk behind a parapet of small merlons on the outer face (local +x).
   const seg=Math.hypot(p.b[0]-p.a[0],p.b[1]-p.a[1])+.02;
   b.framed(p.x,p.y,p.turn,0,0,()=>{
    box(blocks,p.x,y+.17,p.y,.17,.52,seg);box('stone',p.x,y+.44,p.y,.2,.025,seg);
    box('stone',p.x+.07,y+.475,p.y,.045,.045,seg);
    if(quality!=='low')for(const w of [-.25,.25])box('stone',p.x+.07,y+.525,p.y+w*seg,.045,.055,seg*.26);
   });
  }
 }
 // Exposed earth cut around the edge; the city rests on land, not a floating grid.
 // Small changes at street level, on the same grade as the walking camera.
 if(world.civic){
  const walled=withinWalls(map,world.geography?.placeId),edges=[],wet=[];
  for(const t of map.tiles){
   const x=t.x+.5,z=t.y+.5,y=ground(x,z),v=t.building?.type;
   if(t.terrain==='water')continue;
   if(marks.flood&&t.road&&(t.elevation??0)<=1)wet.push({x,y,z});
   if(!v&&!t.road&&t.terrain==='grass'&&map.width===96){
    // Low divisions and brine beds on the western margin of the Stagnum.
    if(world.geography?.placeId==='ostia'&&t.x>=67&&t.x<=70&&t.y>=48&&t.y<=54){
     for(const d of [-.227,.227]){
      box('earth',x+d,y+.023,z,.462,.043,.926);
      box((t.id+d*10)%3<1?'linen':'sage',x+d,y+.048,z,.409,.009,.852);
      for(let i=0;i<3;i++)sphere('linen',x+d-.12+i*.087,y+.054,z+.31,.065,.038,.048);
     }
    }
    // Spolia at the abandoned harbours, outside the new allotments.
    if(world.geography?.placeId==='carthage'&&Math.hypot(x-65,z-60)<5.6&&t.id%2){
     for(let i=0;i<5;i++)box('stone',x-.33+i*.164,y+.05,z-.21,.154,.07+.09*noise(i,t.id),.19,.1*noise(t.id,i));
     put('cylinder','stone',x,y+.087,z+.18,.086,.38,.086,1.57,.56,0);
    }
   }
   if(v==='housing'&&t.building.private&&t.building.progress===100&&!walled[t.id]){
    // Fenced kitchen plots mark new private building on the outgoing roads.
    for(let i=-3;i<=3;i++)box('wood',x+i*.125,y+.09,z-.46,.023,.18,.024);
    for(const h of [.065,.14])box('timber',x,y+h,z-.46,.86,.016,.015);
    for(const d of [-.28,0,.28])sphere('leaf',x+d,y+.07,z-.39,.1,.066,.07);
   }
   if(!v&&!t.road&&!walled[t.id]&&t.terrain==='grass'&&!strewn.has(t.id)&&noise(t.id,71)<=.9&&lie(t,.45)<.14&&[-1,1,-map.width,map.width].some(d=>map.tiles[t.id+d]?.road&&Math.abs(map.tiles[t.id+d].x-t.x)<=1))edges.push(t);
   if(t.building?.progress!==100||v==='annex')continue;
   if(v==='housing'&&t.id%7===2){
    for(const d of [-.32,.32])box('timber',x+d,y+.2,z+.43,.015,.4,.015);
    box('wood',x,y+.39,z+.43,.67,.008,.008);
    for(let i=-1;i<=1;i++)put('box',i?'linen':'sage',x+i*.17,y+.31,z+.433,.135,.16,.009,.1*i,0,.06*i);
   }
   if(v==='market'||v==='workshop'||v==='pottery'){
    box('timber',x-.38,y+.29,z+.43,.022,.58,.022);
    box('wood',x-.27,y+.56,z+.43,.25,.019,.025);
    box('red',x-.23,y+.46,z+.43,.17,.136,.017);
    put('sphere','linen',x-.23,y+.46,z+.439,.04,.04,.006);
    for(let i=0;i<3;i++)box('wood',x+.25,y+.04+i*.05,z+.42,.24,.043,.146);
    for(const d of [.16,.34])box('timber',x+d,y+.09,z+.42,.019,.17,.158);
    pot(x+.25,z+.42,y+.17,.5);
   }
   if(t.building.condition>0&&t.building.condition<70&&!t.road){
    for(const d of [-.29,.29])put('box','timber',x+d,y+.24,z+.41,.023,.51,.026,-.28);
    for(const h of [.22,.42])box('wood',x,y+h,z+.4,.72,.024,.06);
   }
   if(marks.bins&&v==='granary')for(const d of [-.25,0,.25]){
    put('cylinder','wood',x+d,y+.12,z+.44,.095,.2,.095);
    box('linen',x+d,y+.23,z+.44,.2,.015,.2);box('red',x+d,y+.24,z+.44,.035,.01,.2);
   }
  }
  for(const {x,y,z} of wet.sort((a,b)=>a.y-b.y).slice(0,16))put('sphere','water',x,y+.037,z,.37,.008,.32);
  const center=forumTile??{x:map.width/2,y:map.height/2};
  const dist=t=>Math.hypot(t.x-center.x,t.y-center.y);
  edges.sort((a,b)=>dist(a)-dist(b));
  const camps=marks.camp?4:0,stakes=marks.survey?3:0;
  for(const [i,t] of edges.slice(0,camps+stakes+Math.min(8,Math.floor(world.day/360))).entries()){
   const x=t.x+.5,z=t.y+.5,y=ground(x,z);
   if(i<camps){
    for(const d of [-1,1])put('box','linen',x+d*.147,y+.217,z,.53,.025,.7,0,0,-d*.96);
    box('wood',x,y+.225,z+.33,.023,.45,.023);pot(x-.29,z+.35,y,.66);
   }else if(i<camps+stakes){
    for(const d of [-.3,.3]){box('timber',x+d,y+.21,z,.041,.42,.04);box('red',x+d,y+.38,z,.044,.052,.044);}
    box('linen',x,y+.26,z,.64,.008,.008);
   }else if(ways&&quality!=='low')wayside(gravesOf(world.geography?.placeId),1+i%3,x,z,[[0,1],[1,0],[0,-1],[-1,0]].findIndex(([dx,dz])=>tileAt(t.x+dx,t.y+dz)?.road)*Math.PI/2,t.id);
   else{
    strewn.set(t.id,'tombs');
    box('stone',x,y+.025,z,.2,.05,.17);box('plaster',x,y+.12,z,.15,.14,.12);box('stone',x,y+.2,z,.18,.03,.15);
   }
  }
 }
 // Base slab: it closes the ground from below, so deep under the sea sheet that no rounding of depths brings it before the water.
 box('earth',map.width/2,-.815,map.height/2,map.width,.43,map.height);
 // Where a river meets the sea its water mixes over some forty metres. A broad river is still a river, whatever the rules call it.
 const saltAt=(x,z)=>{let salt=0,wet=0;for(let j=-2;j<2;j++)for(let i=-2;i<2;i++){const t=tileAt(Math.round(x)+i,Math.round(z)+j);if(t?.terrain!=='water')continue;wet++;salt+=look.silt[3]?t.ground==='sea':seaSet.has(t.id);}return wet?salt/wet:1;};
 for(const [name,data]of surfaces){
  yield;
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(data.positions,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(data.uvs,2));
  geo.setAttribute('uv1',geo.attributes.uv);
  geo.setAttribute('edges',new THREE.Float32BufferAttribute(data.edges,4));
  if(cityArt&&(name==='water'||name==='sea')){
   const depths=new Float32Array(data.positions.length/3),bank=new Float32Array(depths.length),salt=new Float32Array(depths.length);
   for(let j=0;j<depths.length;j++){
    if(!(j%4096))yield;
    const x=data.positions[j*3],z=data.positions[j*3+2];
    depths[j]=shoreAt(x,z);
    bank[j]=ground(x,z)+.035;salt[j]=saltAt(x,z);
   }
   geo.setAttribute('shore',new THREE.BufferAttribute(depths,1));
   geo.setAttribute('bankHeight',new THREE.BufferAttribute(bank,1));
   geo.setAttribute('salt',new THREE.BufferAttribute(salt,1));
  }
  // Central differences give adjacent parcels the same lighting at a
  // shared vertex, including where the land cover changes.
  if(data.vertices){
   geo.setIndex(data.indices);
   geo.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(data.positions.length),3));
   const n=geo.attributes.normal,v=new THREE.Vector3();
   for(let i=0;i<n.count;i++){
    const x=data.positions[3*i],z=data.positions[3*i+2];
    v.set(ground(x-.47,z)-ground(x+.47,z),.94,ground(x,z-.47)-ground(x,z+.47)).normalize();
    n.setXYZ(i,v.x,v.y,v.z);
   }
  }else geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,art?.materials[name]||materials[name]);
  mesh.name=`terrain/${name}`;
  mesh.receiveShadow=true;
  group.add(mesh);
 }
 // The forged ground shows its own soil, litter and stones; the painted one has drifts laid over it.
 const drifts=cityArt||art?.forge?.value?null:naturalGroundMesh(map,world.geography,ground,{compact:economy||large});if(drifts)group.add(drifts);
 yield;
 cityArt?.updateGround(map,definitions,b,ground,pavedStreets(world));
 yield;
 const instances=b.build(group),ownedMaterials=bake?yield* bakeSteps(group):[];
 yield;
 if(drifts)ownedMaterials.push(drifts.material);
 const salt=townOf(world.options?.scenario)?.coastal!==false;
 if(botanical)plantLandscape(group,trees,map,ground,art.materials.flora,cropOf,economy||large,salt);
 else cityArt?.batchTrees(group,trees,ground);
 const flora=large&&cityArt&&quality!=='low'?streamFlora(group,trees,map,ground,art.materials.flora,cropOf,economy,salt):null;
 // Do not retain the construction matrices and colours through the view callback.
 const tiers=b.tiers;
 b.entries.clear();
 const updateView=(camera,walker=null,at=LEVELS[0])=>{flora?.(camera,walker);tiers.view(camera,walker,at);};
 return {group,lots,stalls,wayside:strewn,updateView,overview:flora?.overview,visualCounts,artCounts,landmarkBounds,instances:bake?[]:instances,dispose(){group.traverse(o=>{if(o.isInstancedMesh)o.dispose();else if(o.isMesh)o.geometry.dispose();});for(const m of ownedMaterials)m.dispose();}};
}
