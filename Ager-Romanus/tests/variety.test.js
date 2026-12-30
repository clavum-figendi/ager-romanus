// The variety of 2.2: each place builds, dresses, ploughs and buries after its own manner; the same parcel always gives the
// same thing; and every design is a sound solid with a plain twin.
import test from 'node:test';
import assert from 'node:assert/strict';
import {SURFACES} from '../src/forge.js';
import {houseOf,madeOf} from '../src/domus.js';
import {workShape} from '../src/works.js';
import {BUILDING_WAYS,waysOf,dwelling,premises,temple,lesser,life} from '../src/building-ways.js';
import {WAYSIDE,gravesOf,waysideDraw,strew} from '../src/wayside.js';
import {WAYSIDE as TOLD,parcelFacts} from '../src/parcel-info.js';
import {createWorld} from '../src/sim.js';
import {mannersOf,bodyFor,weathered,dressFor,vehicleFor,beastFor,JARS,CLOTHS} from '../src/local-life.js';
import {localDay,wearWeather} from '../src/local-weather.js';
import {startCampaign} from '../tools/start-campaign.mjs';
import {PLACE_LOOK} from '../src/place-look.js';
import {person} from '../src/stage/creatures.js';
import * as furnishings from '../src/stage/furnishings.js';
import {landscapeOf,anyField} from '../src/stage/landscape.js';
const LAYERS=Object.keys(SURFACES).length,faces=g=>(g.index?.count??g.attributes.position.count)/3;
const sound=(g,name)=>{
 for(const key of ['position','normal'])for(const v of g.attributes[key].array)if(!Number.isFinite(v))assert.fail(`${name}: ${key}`);
 g.computeBoundingBox();const b=g.boundingBox;assert.ok(b.max.x>b.min.x&&b.max.y>b.min.y&&b.max.z>b.min.z,name);return b;
};
const twin=(g,name)=>{sound(g,name);sound(g.userData.plain,name+' plain');assert.ok(faces(g.userData.plain)<=faces(g),name);for(let i=0,s=g.attributes.skin;i<s.count;i++)if(s.getX(i)>=LAYERS)assert.fail(`${name}: no such surface`);};
const places=Object.keys(PLACE_LOOK),worldAt=(placeId,startYearBCE=200)=>({geography:{placeId},startYearBCE,day:0,options:{scenario:placeId}});

test('every town has a way of building of its own, and its streets do not repeat one house',()=>{
 assert.deepEqual(Object.keys(BUILDING_WAYS).sort(),places.toSorted());
 const seen=new Map();
 for(const place of places){
  const ways=BUILDING_WAYS[place],deal=Array.from({length:200},(_,id)=>dwelling(ways,id,id%4,null));
  for(const name of [ways.core,ways.rock])assert.ok(Object.hasOwn(SURFACES,name),`${place}: ${name}`);
  assert.ok(new Set(deal.map(d=>d.key)).size>=9,`${place}: ${new Set(deal.map(d=>d.key)).size} houses`);
  assert.deepEqual(dwelling(ways,17,2,null),dwelling(ways,17,2,null));
  for(const d of [...deal,...['workshop','granary','farm'].map(t=>premises(ways,t,5)),lesser(ways,'cabin',3,.6,.5,.3)])if(!seen.has(JSON.stringify(d)))seen.set(JSON.stringify(d),d);
 }
 // One form of each kind under each roof is enough to try every builder.
 const tried=new Set();
 for(const d of seen.values()){const key=[d.kind,d.style.cover,d.style.flat,d.style.stuff].join();if(tried.has(key))continue;tried.add(key);twin(houseOf(d.kind,d.style,d.seed),key);}
 assert.ok(tried.size>40,`${tried.size}`);
});
test('the ways differ as the evidence does: thatch and timber on the Rhône, flat roofs in Africa, tile at Corinth',()=>{
 const roofs=place=>{const n={tile:0,thatch:0,shingle:0,flat:0};for(let i=0;i<400;i++){const {style}=dwelling(BUILDING_WAYS[place],i,i%4,null);n[style.flat?'flat':style.cover]++;}return n;};
 assert.ok(roofs('lugdunum').thatch>150);assert.ok(roofs('carthage').flat>300);assert.ok(roofs('corinth').tile>380);assert.ok(roofs('alba-fucens').shingle>60);
 assert.equal(waysOf({atlasId:'ostia-castrum'}),BUILDING_WAYS.ostia);assert.equal(waysOf(null).core,'rubble');
 for(const culture of ['italic','hellenic','punic','iberian','gallic'])for(let i=0;i<12;i++){const t=temple(waysOf(null),culture,i);twin(workShape(t.name,t.style),t.key);}
});
test('a house wears with its age, its neglect and the means of its people',()=>{
 for(let id=0;id<60;id++){
  assert.ok(life(id,0).r<life(id,4).r);assert.ok(life(id,2,20).r>life(id,2,100).r);assert.ok(life(id,2,100,1).r<=life(id,2,100,0).r);
  for(const c of life(id,4,0,0).toArray())assert.ok(c>=0&&c<=1);
 }
});
test('what stands by the roads belongs to the place, on free ground only, the same each time',()=>{
 for(const name of WAYSIDE)twin(madeOf(waysideDraw(name),{core:'rubble'},7),name);
 // Whatever stands there says on its card what it is. The theatre is a building with a card of its own.
 assert.deepEqual(Object.keys(TOLD).sort(),WAYSIDE.filter(name=>name!=='cavea').sort());
 const w=createWorld(240),open=w.map.tiles.find(t=>t.terrain==='grass'&&!t.building&&!t.road&&!t.ground);
 assert.equal(parcelFacts(w,open.id,gravesOf('cosa')).lead,TOLD.tombs);assert.equal(gravesOf('paestum'),'stelai');assert.equal(gravesOf('copia'),'tombs');assert.equal(gravesOf(undefined),'tombs');
 const size=60,map={width:size,height:size,tiles:Array.from({length:size*size},(_,id)=>({id,x:id%size,y:Math.floor(id/size),terrain:id%5?'grass':'hill',road:Math.floor(id/size)===30,building:null}))};
 const found=place=>{const list=[];strew(map,place,t=>!t.road&&t.x>5,(...a)=>list.push(a));return list;};
 for(const place of ['ostia','carthage','palma','lugdunum','tarraco']){
  const list=found(place);assert.ok(list.length>4,`${place}: ${list.length}`);assert.deepEqual(found(place),list);
  assert.ok(list.every(([name,,,,,id])=>WAYSIDE.includes(name)&&!map.tiles[id].road&&map.tiles[id].x>5),place);
 }
 const kinds=place=>new Set(found(place).map(a=>a[0]));assert.ok(kinds('palma').has('talayot'));assert.ok(!kinds('ostia').has('talayot')&&!kinds('ostia').has('tophet'));
});
test('people, arms, beasts and carts follow the country and the year',()=>{
 const bodies=new Set();
 for(const place of places)for(const year of [240,120,50]){
  const m=mannersOf(worldAt(place,year));assert.ok(CLOTHS[m.culture].length&&m.jars.every(j=>['storage','water'].includes(j)||Object.hasOwn(JARS,j)),place);
  for(let s=0;s<40;s++){
   for(const role of ['man','woman','citizen','child','soldier'])bodies.add(bodyFor(m,role,s));
   const wear=dressFor(m,bodyFor(m,'man',s),s);assert.equal(wear.length,4);assert.deepEqual(wear,dressFor(m,bodyFor(m,'man',s),s));
   for(const kind of ['sheep','cattle','ass','mule'])assert.ok(beastFor(m,kind,s).size>.4);
  }
  for(let s=0;s<6;s++)for(const a of [{kind:'boat',seed:s,traffic:'moored'},{kind:'boat',seed:s,traffic:'fishing'},{kind:'cart',seed:s,loaded:true}]){const v=vehicleFor(m,a);assert.ok(['cart','coaster','barge','smack'].includes(v.name));if(year===120)twin(workShape(v.name,v.style),`${place} ${v.name}`);}
 }
 assert.equal(bodyFor(mannersOf(worldAt('ostia',90)),'soldier',1),'legionary');assert.notEqual(bodyFor(mannersOf(worldAt('ostia',240)),'soldier',1),'legionary');
 for(const foe of ['gaul','iberian','pirate','italic'])bodies.add(bodyFor(mannersOf(worldAt('ostia')),'warrior',1,foe));
 for(const kind of bodies)sound(person(kind,.09,false),kind);
});
test('rain and cold bring out cloaks, the sun of summer brings out hats, and nobody but the grown changes',()=>{
 const share=(place,v,sky,kinds)=>{const m=mannersOf(worldAt(place,200));let n=0;for(let s=0;s<600;s++)n+=kinds.includes(weathered(m,bodyFor(m,v,s),v,s,sky));return n/600;};
 for(const [place,wrap] of [['cosa','paenula'],['tarraco','sagatus'],['corinth','himation'],['narbo','paenula'],['carthage','paenula']]){
  const [fair,cold,rain]=[null,'cold','rain'].map(sky=>share(place,'man',sky,[wrap]));assert.ok(fair<cold&&cold<rain,place);assert.equal(share(place,'man','hot',['paenula']),0,place);
  assert.ok(share(place,'woman',null,['palla'])<share(place,'woman','rain',['palla']),place);for(const sky of ['rain','cold','hot'])assert.equal(share(place,'child',sky,['tunica']),1,place);
 }
 assert.ok(share('cosa','man','hot',['rusticus'])>share('cosa','man',null,['rusticus']));for(const sky of ['rain','cold','hot',null])assert.equal(share('cosa','citizen',sky,['toga']),1);
 const w=startCampaign('cosa-218'),seen=new Set();for(let d=0;d<720;d++){w.day=d;const wear=wearWeather(w);seen.add(wear);if(localDay(w).rain)assert.equal(wear,'rain');}assert.deepEqual([...seen].map(String).sort(),['cold','hot','null','rain']);
});
test('the circus and the forum are furnished with sound things, and each town has its own field',()=>{
 const {meta,counter,altar,pillar,pedestal,benches,tribunal,awning,booth,portico,curia,platform,puteal,album,front}=furnishings,cloth=CLOTHS.italic[0];
 for(const [name,draw] of Object.entries({meta,counter,altar,pillar:pillar(4),pedestal,benches:benches(40,6,cloth),tribunal:tribunal(cloth),awning:awning(13,7,5,cloth),booth:booth(cloth,1),curia,platform:platform(1.45,true),puteal,album,front:front(1.45,cloth)}))twin(madeOf(draw),name);
 for(const shafts of ['tuscan','doric','pier','post'])twin(madeOf(portico,{shafts,flat:shafts==='pier'}),shafts);
 const corinth=landscapeOf(worldAt('corinth',44)),fregellae=landscapeOf(worldAt('fregellae'));
 assert.ok(corinth.sea&&!fregellae.sea);assert.equal(corinth.manner.culture,'hellenic');
 for(let i=0;i<20;i++)assert.ok(Object.hasOwn(PLACE_LOOK,anyField(i/20).geography.placeId));
});
