import {forumFront} from './civic-place.js';
import {stockExchange, merchantInfo} from './scene-exchange.js';
import {calledIn,identity,testimony,minor,tongueAt} from './residents.js';
import {placeKind,remark,talkToday} from './street-talk.js';
import {greeting} from './street-calls.js';
import {skyOf} from './scene-model.js';
import {weatherAt} from './scene-weather.js';
import {buildSignals} from './signal-scene.js';
import {battleScene} from './encounter.js';
import {roadFraction} from './town-feedback.js';
import {actorScale,ADULT_HEIGHT,humanScale} from './scene-scale.js';
import {bustle,doorsOf,happenings} from './happenings.js';
import {stageHappening} from './scene-happenings.js';
import {mannersOf,CLOTHS} from './local-life.js';
import {stances,townMask} from './town-circuit.js';
import {dressFigure,quadruped} from './scene-figures.js';
import {dateLabel,dayLabel,whereabouts} from './view.js';
import * as THREE from 'three';
import {noise,heightAt,visualFor} from './scene-model.js';
import {patrol,canvasser} from './street-business.js';
import {townJourneys,breadJourney,watchJourney,waterTraffic,sampleJourney,localCargo,roadOut,pathPosition} from './town-journeys.js';
import {NUNDINAE} from './sim.js';
import {nearTown,placeName} from './travellers.js';

const nameOf=(type,definitions)=>definitions?.[type]?.name??String(type??'').replace(/^./,c=>c.toUpperCase());
/** Days after setting out, and before coming home, that a messenger is seen on the road out of town. */
const ERRAND_SHOWN=2;
/** Hands in a field gang. */
const GANG=4;
const PICK_RADIUS={merchant:17,seller:9,customer:8,petitioner:10,candidate:10,citizen:6,shopper:6,worker:7,cart:9,patrol:9,distribution:14,builder:12,voters:14,envoy:14,caravan:16,levy:14,funeral:14,wedding:14,sortie:16,boat:22,cargo:16,sheep:12,cattle:14,guard:12,drill:16,band:18,raidship:24,fighter:18,looter:16,column:14,trophy:14,bystander:9,porter:9,racer:16};
/** What somebody in the street says when he is stopped, and the voice he says it in. `a.asked` counts how often he has been; his words to each asking are kept, and he does not repeat himself. */
function speech(a,world,id,tongue='latin'){
 const asked=a.asked??0,words=a.words??=[];
 if(!words[asked]){
  const to=a.journey&&(a.journeyState==='return'?a.journey.origin:a.journey.destination),b=a.kind==='worker'?{progress:0}:world.map.tiles[to]?.building,talk=talkToday(world,{sky:skyOf(world)});
  for(let nth=asked;nth<asked+400;nth+=40){words[asked]=remark(world,talk,{id,woman:!!a.woman,at:placeKind(b),tongue,nth});if(!words.slice(0,asked).some(w=>w?.text===words[asked].text))break;}
 }
 return {said:words[asked],voice:greeting(tongue,a.woman?'f':'m')};
}
const OWNERS={public:'The town (public account)',private:'A landed family',trade:'Merchants trading with the town'};
/** Plain-language facts for a selectable figure on the town map. */
function unitInfo(a,world,definitions,picture){
 const f=a.facts,commodity=k=>world.content?.commodities?.[k]?.name??k;
 const j=a.journey;
 const work=id=>nameOf(world.map.tiles[id]?.building?.type,definitions)||'the street';
 const toward=id=>{const name=work(id);return name.startsWith('the ')?name:'the '+name[0].toLowerCase()+name.slice(1);};
 if(a.happening&&a.kind!=='smoke'){
  const h=a.happening,left=h.until-world.day;
  return {kind:'happening',icon:'people',title:h.title,text:h.text,tile:h.tile,rows:[['Since',dayLabel(world,h.from),'clepsydra'],...(h.petition?[['Before the council',left+(left===1?' day':' days')+' left','council']]:[])],audience:h.petition?'council':undefined};
 }
 if(a.kind==='petitioner'){
  const d=world.decisions?.[a.slot];
  return d?{kind:a.kind,icon:'council',title:d.title,text:testimony(world,d)+' '+d.text,rows:[],audience:'council'}:null;
 }
 if(a.kind==='candidate'){
  const rival=canvasser(world);
  return rival?{kind:a.kind,icon:'council',title:rival.name,text:'Asking for votes in the forum.',rows:[['Poll in',(world.society.offices[0].nextElection-world.day)+' days','clepsydra']],audience:'society'}:null;
 }
 if(a.kind==='patrol')return {kind:a.kind,icon:'firewatch',title:'Fire patrol',rows:[],text:`Watching the houses from the street ${whereabouts(world.map,world.map.tiles[j.path[0]])} to the one ${whereabouts(world.map,world.map.tiles[j.path.at(-1)])}.`};
 if(a.kind==='cart'){
  if(!j.grain)return {kind:'cart',icon:'route',title:'Mule cart',text:work(j.origin)+' to '+work(j.destination)+' · local traffic',rows:[]};
  const step=a.journeyState==='weighing'?'Weighing grain at the granary':a.journeyState==='return'?'Returning empty':a.journeyState==='working'?'Unloading at the oven':a.progress*(j.path.length-1)<j.via?'Taking grain to storage':'Taking grain for milling and baking';
  const place=id=>whereabouts(world.map,world.map.tiles[id]);
  return {kind:'cart',grain:true,icon:'grain',title:step,progress:a.progress,text:'The stores change when the load is delivered.',
   rows:[['1',j.source+(j.origin===undefined?' · town approach':' · '+place(j.origin)),'farm'],['2','Granary · '+place(j.store),'grain'],['3',j.oven+' · '+place(j.destination),'housing']]};
 }
 const roll=world.civic?.roll;
 if(roll&&['citizen','shopper','worker','customer','seller'].includes(a.kind)){
  const entries=roll.homes.flatMap(h=>h.people.filter(p=>!minor(world,p)&&!(p[0]%2)===a.woman).map(p=>({p,h})));
  const ref=entries.find(x=>x.p[0]===a.resident)??entries[a.seed%entries.length];
  if(ref){
   const {p,h}=ref;
   a.resident=p[0];
   const person=identity(world,p),g=world.society.groups.find(g=>g.id===h.group);
   const m=roll.market.find(m=>m.id===h.id),plea=roll.pleas.findLast(q=>q.home===h.id);
   const errand=a.kind==='seller'?'Selling '+a.goods:a.kind==='customer'?'Shopping for '+a.goods:j?'Walking to '+toward(a.journeyState==='return'?j.origin:j.destination):a.kind==='worker'?'At the building site':'Buying provisions';
   const concern=m?.why|| (m?.loan?'We borrowed to eat.':g?.health<80?'There is illness at home.':'We have enough for now.');
   return {kind:a.kind,icon:'people',title:calledIn(world,p,h),text:errand+'. '+concern,house:h.id,...speech(a,world,p[0],tongueAt(world,h)),
    rows:[['House '+h.id,g?.name??'Residents','housing'],['In town since',dateLabel(person.since,world.startYearBCE),'clepsydra'],
     ...(m?[['Grain',m.fed+' / '+m.need+' · '+dayLabel(world,m.day),'grain']]:[]),...(plea?[['Council',plea.answer,'council']]:[])]};
  }
 }
 if(['citizen','shopper','worker'].includes(a.kind)){
  const groups=world.society?.groups.filter(g=>g.count>0)??[],g=groups[a.seed%groups.length];
  const names=a.woman?['Tertia','Prima','Secunda','Fausta','Thais','Daphne']:['Felix','Dama','Agatho','Dion','Primus','Rufus'];
  const errand=j?'Walking to '+toward(a.journeyState==='return'?j.origin:j.destination):a.kind==='worker'?'Working on a building site':'Buying provisions';
  const concern=g?.food<98?'There is too little to eat.':g?.debt?'We owe money.':g?.health<80?'Illness is keeping us from work.':world.decisions?.[0]?.title??'No pressing complaint.';
  return {kind:a.kind,icon:'people',title:names[a.seed%names.length],text:errand+'. '+concern,...speech(a,world,a.seed),
    rows:[['Household',g?.name??'Town residents','housing']]};
 }
 if(a.kind==='distribution'&&a.order)return {kind:'cart',icon:'grain',title:'Public distribution',tile:a.order.source,rows:[],text:a.order.text+' The households have their shares.'};
 if(a.kind==='builder'){
  const site=world.map.tiles[a.to.id],b=site?.building;
  if(!b||b.progress===100)return null;
  return {kind:'builder',icon:'construction',title:nameOf(b.type,definitions),tile:site.id,progress:b.progress/100,
   text:'The crew carries supplies from the forum to the work site.',rows:[['Built',b.progress+'%','tools'],['Work remaining',String(b.required-b.work)+' labour days','clepsydra']]};
 }
 if(a.kind==='boat'&&f?.vessel&&a.traffic==='cargo')return {kind:'boat',icon:'landing',title:`${f.vessel} · ${f.quantity} ${commodity(f.commodity)}`,progress:f.progress,
  rows:[['From',f.from,'route'],['To',f.to,'landing'],[f.incoming?'Docks in':'Reaches its port in',f.days?`${f.days} day${f.days>1?'s':''}`:'today','clepsydra'],['Cargo owner',OWNERS[f.owner]??f.owner,'coin']],
  text:f.incoming?(f.commodity==='grain'?(f.owner==='private'?'Grain a landed family bought from a neighbour. It goes to their own stores when it docks.':'Grain bought for the public granary. It is added to the reserve when it docks.'):'Goods for the town’s stores, unloaded at the quay on arrival.'):'Goods sold out of town by export merchants. The town was paid when they left.'};
 if(a.kind==='boat'&&a.traffic==='moored')return {kind:'boat',icon:'landing',title:'Moored boat',tile:f.tile,rows:[['Tied up at',nameOf(f.building,definitions),'landing']],text:'Waiting at the quay. While this landing works, grain and goods can come by water, which carries far larger loads than carts.'};
 if(a.kind==='boat'&&a.traffic==='fishing')return {kind:'boat',icon:'fishery',title:'Fishing boat',tile:f.tile,rows:[['Works for',nameOf(world.map.tiles[f.tile]?.building?.type,definitions),'fishery']],text:'Its catch is salted and sold in town; each working fish-salting house earns the treasury 24 coins a month.'};
 if(a.kind==='cargo'&&a.cargo)return {kind:'cart',icon:'cattle',title:`Ox cart · ${a.cargo.quantity} ${commodity(a.cargo.commodity)}`,progress:a.cargo.progress,rows:[['Going to','The town stores at the forum','forum']],text:'A real haul from an estate or deposit. The load joins public stores when the cart arrives.'};
 if(a.kind==='sheep'||a.kind==='cattle'){const h=(world.herds||[]).find(h=>h.species===a.kind),g=world.logistics?.grazing?.find(g=>world.herds?.[g.herd]?.species===a.kind);
  return {kind:'herd',icon:'pasture',title:a.kind==='sheep'?'Flock of sheep':'Herd of cattle',rows:[['Animals in the herd',h?String(h.count):'—','pasture'],['Pasture grass',g?`${g.grass}%`:'—','farm'],['Disease',g?.disease?'Present':'None','health']],text:a.kind==='sheep'?'Privately owned sheep give wool and meat to their owners’ estates.':'Plough oxen and cattle. Twenty or more healthy beasts make ploughing faster at harvest.'};}
 if(a.kind==='yard'||a.kind==='hen')return {kind:'herd',icon:'pasture',...YARD_FOLK[a.keeps??'hen']};
 if(a.trav){const t=a.trav,place=placeName(world,t.to);return {kind:'traveller',icon:t.kind==='envoy'?'letter':t.kind==='soldiers'?'military':'caravan',title:t.label,
  rows:[[t.out?'Bound for':'Coming home from',place,'route'],[t.out?'Back in':'Home in',`${Math.max(0,t.left)} day${t.left===1?'':'s'}`,'clepsydra'],...(t.good?[['Carrying',`${t.quantity} ${commodity(t.good)}`,'coin']]:[])],
  text:t.kind==='voters'?'Citizens travel to Rome to vote in the assembly.':t.kind==='funeral'?'The house carries its dead out to the tombs along the road beyond the walls, the masks of the ancestors worn by men walking before the bier.':t.kind==='wedding'?'Torches, flute players and the bride’s friends lead her through the streets to her new house.':t.kind==='envoy'?'The town’s messengers ride with letters and gifts. What they bring back is read out in the council.':t.kind==='soldiers'?'Men of the town called to serve with Rome’s legions. Their fields wait for them and their families do the work.':'Pack mules with the town’s goods. The price is settled at the market and the return cargo comes back with them.'};}
 const m=a.military?picture:null,days=n=>n?`${n} day${n>1?'s':''}`:'today';
 if(m&&a.kind==='guard')return {kind:'soldier',icon:'military',title:'Sentry',tile:a.tile,rows:[['Garrison',`${m.garrison} men`,'people'],['Rations',`${Math.ceil(m.garrison/2)} grain a month`,'grain']],text:m.garrison?'A man of the garrison on watch. Soldiers under arms do no farm work and eat from the public granary.':'A watchman of the town militia, who stands his turn and goes home to his field.'};
 if(m&&a.kind==='drill')return {kind:'soldier',icon:'tumultus',title:'The dilectus at drill',rows:[['Called out','Half the working men','people'],['Adds to defence','60','tower']],text:'A tumultus: every man who can carry a spear drills in the forum until the danger passes. The fields wait.'};
 if(m&&a.kind==='column')return {kind:'soldier',icon:'military',title:'The column on the road',rows:[['Men under arms',String(m.garrison),'people']],text:'The town’s own raid: men of the garrison on the road to or from the hills.'};
 if(m?.band&&(a.kind==='band'||a.kind==='raidship'||a.kind==='fighter')){const b=m.band;return {kind:'enemy',icon:'arms',title:a.kind==='fighter'?'Skirmish outside the town':b.name,progress:b.progress,
  rows:[['Their strength',String(b.strength),'people'],['The town’s defence',String(b.defence),'tower'],[b.phase==='fight'?'Decided in':'Reach the town in',days(b.days),'clepsydra']],
  text:b.phase==='camp'?'Scouts report them camped at the edge of the territory. There is still time to muster, pay them off or call for help.':b.phase==='march'?'They are on the move towards the farms. What stands ready when they arrive decides the day.':b.phase==='parley'?'Paid their price, they wait for it to be counted out.':b.defenders?'Each figure stands for a share of the line. Spent groups withdraw; only the final report counts lives lost.':b.prepared==='shelter'?'The gates are shut. Families and herds are inside; the empty farms are theirs to burn.':'Nobody stands in their way.'};}
 if(m?.aftermath&&(a.kind==='looter'||a.kind==='trophy'||a.kind==='fighter')){const f=m.aftermath;return {kind:'enemy',icon:'arms',title:f.title,rows:[['Seen for',days(f.days),'clepsydra']],text:f.outcome==='repelled'?'The enemy found the town ready and turned away. A trophy of captured arms marks the place.':'The raiders carry off what they can. Farms burn and animals are driven away.'};}
 return null;
}
/** What is said of the animals about the yards. */
const YARD_FOLK=Object.freeze({
 hen:{title:'Hens',rows:[],text:'They scratch where people live. Cato says how hens and geese are fattened, shut up and fed on balls of barley meal (On Agriculture 89).'},
 goose:{title:'Geese',rows:[],text:'They wake sooner than a dog. On the Capitol at Rome it was the geese of Juno that gave the alarm when the Gauls were climbing up (Livy 5.47).'},
 pig:{title:'A pig',rows:[],text:'People say that nature gave the pig to be feasted on, and gave it a soul instead of salt, to keep the meat (Varro, On Agriculture 2.4.10).'},
});
/** The least size in parcels of what casts a shadow among figures seen from high up. */
const SHADE=.03;
/** `near`: the figures are looked at from close by or on foot, and every part of them counts. */
export function createActivity(world,definitions,heights,geometries,materials,quality,military=null,detailed=quality!=='low',art=null,held=null,near=true,stalls=new Map()){
 const group=new THREE.Group(),map=world.map,actors=[],parts=new Map(),meshes=new Map(),dummy=new THREE.Object3D(),result=new THREE.Matrix4();

 const ground=(x,z)=>heightAt(x,z,map,heights);
 const beacons=buildSignals(world,group,ground,geometries,materials);
 const actor=(kind,x,z,extra={})=>{const a={kind,x,z,seed:actors.length,parts:[],...extra};actors.push(a);return a;};
 const part=(a,shape,m,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,limb=0)=>{
  const colored=detailed && !['portrait','armour','baldric','shieldPaint'].includes(m) && materials.figure && !materials[m].transparent && !['wood','timber','door'].includes(m);
  if(colored&&shape==='sphere')shape='round';
  if(colored&&shape==='cylinder')shape='solid';
  if(colored&&shape==='tunic')shape='robe';
  const surface=colored?(shape==='robe'?'cloth':'figure'):m;
  const key=`${shape}/${surface}`;if(!parts.has(key))parts.set(key,[]);const list=parts.get(key),p={x,y,z,sx,sy,sz,rx,ry,rz,limb};list.push({a,p,m});a.parts.push(p);return p;
 };
 // Townsfolk: tunic and belt, long stola and palla for women, togas for a few
 // citizens on business, children, hair and hats; some carry amphorae or baskets.
 // In wartime a few soldiers in bronze helmets cross the town.
 const HAIR=['hair','hairBrown','hair','hairGrey'];
 // A figure some six and a half heads tall. Limbs are tapered capsules hung from the hip and shoulder, so a stride
 // swings from the joint; hands, sandalled feet, a neck, a nose to show which way the head faces, and hair.
 // Townspeople and drivers are also listed by dress and place, for the bodies shown near a walker (street-company.js).
 const person=(a,color,role=null)=>{
  const from=a.parts.length,v=figure(a,color,role);
  // The replacement has its own loads tied to its skeleton. Retire the map figure's jar as well.
  for(const p of a.parts.slice(from))p.body=true;
  (a.bodies??=[]).push({v,color,from,x:0,y:0,z:0});
 };
 const figure=(a,color,role)=>{
  a.human=true;
  const v=role||(world.living?.war&&a.seed%9===3?'soldier':['man','woman','man','child','woman','citizen','man'][a.seed%7]);
  const k=(v==='child'?.7:1)*(.955+.09*noise(a.seed,53)),woman=v==='woman',soldier=v==='soldier',dress=soldier?'red':v==='citizen'?'toga':color;
  const hung=(shape,m,x,y,z,sx,sy,sz,side,joint,rz=0)=>{const p=part(a,shape,m,x*k,y*k,z*k,sx*k,sy*k,sz*k,0,0,rz,side);p.joint=joint*k;return p;};
  for(const s of [-1,1]){hung('capsule','skin',s*.021,.088,0,.0125,.172,.0125,-s,.086);hung('box',soldier?'leather':'door',s*.021,.007,.011,.017,.012,.043,-s,.167);}
  // Draped tunic to the knee (a stola to the ankle for women), belt, shoulders and neck.
  const hem=woman?.03:.125;part(a,'tunic',dress,0,(.3+hem)/2*k,0,(woman?.07:.058)*k,(.3-hem)*k,.046*k);
  part(a,'cylinder',soldier?'bronze':'leather',0,.212*k,0,.043*k,.008*k,.034*k);part(a,'sphere',dress,0,.283*k,0,.052*k,.024*k,.03*k);part(a,'cylinder','skin',0,.312*k,0,.011*k,.02*k,.011*k);
  // A palla or the folded wool of a toga drawn over the shoulder.
  a.woman=woman;
  const mantle=woman?(a.seed%2?'red':'sage'):v==='citizen'?'toga':null;
  if(mantle){part(a,'sphere',mantle,0,.27*k,-.008*k,.055*k,.036*k,.038*k);part(a,'box',mantle,.011*k,.235*k,.03*k,.02*k,.115*k,.01*k,0,0,-.53);}
  for(const s of [-1,1]){
   const swing=soldier?0:s;
   hung('sphere',dress,s*.047,.281,0,.019,.024,.022,swing,.008,s*.2);
   if(detailed){
    hung('cylinder',dress,s*.053,.263,.001,.017,.038,.019,swing,.026,s*.17);
    hung('sphere','skin',s*.021,.079,-.002,.014,.032,.016,-s,.095);
    hung('sphere','skin',s*.021,.113,.002,.014,.021,.015,-s,.061);
    hung('sphere','skin',s*.064,.211,.005,.012,.023,.013,swing,.078);
   }
   hung('capsule','skin',s*.06,.236,.003,.0108,.1,.0108,swing,.05,s*.14);
   hung('sphere','skin',s*.067,.185,.005,.011,.014,.011,swing,.105);
  }
  const portrait=detailed && v!=='child' && geometries.head0 && materials.portrait;
  if(portrait){
   const index=(woman?3:0)+a.seed%3;
   part(a,'head'+index,'portrait',0,.316*k,0,.261*k,.266*k,.261*k);
   part(a,'sphere',dress,0,.296*k,0,.037*k,.009*k,.024*k);
   for(const side of [-1,1]){
    part(a,'sphere','skin',side*.019*k,.338*k,0,.003*k,.006*k,.004*k);
    if(woman)part(a,'sphere','gold',side*.019*k,.33*k,0,.002*k,.003*k,.002*k);
    hung('cylinder','baldric',side*.021,.031,0,.014,.009,.014,-side,.143);
    if(soldier){
      hung('sphere','baldric',side*.021,.013,.01,.014,.013,.027,-side,.161);
      for(let j=0;j<3;j++)hung('cylinder','baldric',side*.021,.045+j*.012,0,.013,.004,.013,-side,.129-j*.012);
    }
   }
   part(a,'box','baldric',0,.212*k,.036*k,.078*k,.011*k,.004*k);
   part(a,'box','armour',0,.212*k,.04*k,.016*k,.012*k,.004*k);
  }else{
   part(a,'sphere','skin',0,.346*k,0,.027*k,.032*k,.029*k);part(a,'foliage','skin',0,.342*k,.027*k,.005*k,.007*k,.006*k);
   if(detailed)dressFigure(a,part,k,woman,soldier,HAIR[a.seed%4]);
  }
  if(soldier){
   // Polybius 6.23: convex shield, metal boss and reinforced edges, bronze helmet.
   // Painted devices are illustrative. No uniform legionary device is assumed.
   const add=(shape,m,x,y,z,w,h,d)=>part(a,shape,m,x*k,y*k,z*k,w*k,h*k,d*k);
   if(portrait){
    add('helmet','armour',0,.352,0,.79,.87,.94);
    add('box','armour',0,.352,-.027,.043,.005,.024);
    // Recessed shoulder straps connect to the backplate.
    add('box','baldric',0,.256,-.038,.052,.059,.006);
    for(const side of [-1,1]){
     add('box','baldric',side*.019,.28,-.034,.009,.048,.009);
     add('box','baldric',side*.019,.302,0,.009,.006,.068);
     add('sphere','armour',side*.018,.274,-.042,.003,.003,.003);
    }
    // Sword, leather suspension strap and metal chape on the right hip.
    part(a,'box','baldric',.002*k,.247*k,.047*k,.011*k,.145*k,.004*k,0,0,-.68);
    part(a,'box','baldric',-.06*k,.147*k,.011*k,.018*k,.143*k,.012*k,-.27);
    add('box','armour',-.06,.079,.03,.021,.012,.014);
    add('box','armour',-.06,.218,-.008,.03,.006,.014);
    add('cylinder','baldric',-.06,.236,-.008,.005,.033,.005);
    add('sphere','armour',-.06,.253,-.008,.009,.008,.009);
   }else add('sphere','bronze',0,.357,0,.033,.027,.035);
   if(!portrait)add('cylinder','bronze',0,.355,0,.035,.005,.037);
   add('sphere',portrait?'armour':'bronze',0,portrait?.381:.385,0,.007,.008,.007);
   if(portrait){
    // Occasional upright crests, inspired by Polybius' three feathers.
    if(a.seed%3===0)for(let i=-1;i<2;i++)
      part(a,'sphere',a.seed%2?'hair':'wool',i*.012*k,.406*k,0,.006*k,.026*k,.004*k,0,0,-i*.38);
    for(const side of [-1,1]){
      add('sphere','gold',side*.026,.349,.01,.0025,.0025,.003);
      add('box','baldric',side*.017,.326,.008,.004,.014,.006);
    }
   }
   for(const side of [-1,1])add('sphere',portrait?'armour':'bronze',side*(portrait?.021:.026),.341,.009,.005,.015,.011);
   // The bearer faces +Z. The grip bridges the short gap to the left hand.
   add('cylinder','leather',.07,.188,.007,.008,.046,.008);
   add('box','leather',.081,.188,.007,.026,.008,.01);
   add('scutum',portrait?'baldric':'iron',.095,.188,.018,.023,.128,.071);
   if(portrait){
    add('cover'+(a.seed%3),'shieldPaint',.0965,.188,.018,.021,.123,.068);
    for(const side of [-1,1])for(const offset of [-.087,-.032,.032,.087])
      add('sphere','armour',.1,.188+offset,.018+side*.009,.0028,.0028,.0028);
   }else add('scutum',a.seed%3?'red':'ochre',.097,.188,.018,.021,.123,.068);
   add('box',portrait?'armour':'bronze',.101,.188,.018,.006,.222,.011);
   add('sphere','iron',.104,.188,.018,.015,.023,.023);
   add('sphere','bronze',.117,.188,.018,.005,.011,.011);
   add('cylinder','timber',-.068,.26,.011,.003,.48,.003);
   add('cone','iron',-.068,.52,.011,.008,.046,.008);
   if(detailed){
    add('box',portrait?'armour':'bronze',0,.256,.043,.047,.05,.006);
    for(const side of [-1,1])for(const y of [.237,.275])add('sphere','gold',side*.018,y,.047,.0025,.0025,.002);
    for(const side of [-1,1]) add('box','leather',side*.018,.287,.034,.007,.035,.006);
   }
   return v;
  }
  if(!portrait)part(a,'sphere',HAIR[a.seed%4],0,.358*k,-.006*k,.029*k,.022*k,.031*k);
  if(v==='warrior'){
   // Arms by people (military-picture.js): shield on the left arm, weapon in the right hand.
   const spear=()=>{part(a,'cylinder','timber',.068,.28,0,.005,.38,.005);part(a,'cone','iron',.068,.49,0,.01,.045,.01);},blade=(length)=>{part(a,'box','iron',.068,.2+length/2,.03,.012,length,.006);part(a,'box','bronze',.068,.2,.03,.03,.008,.012);};
   const shield=(wide,tall,m)=>{part(a,'cylinder',m,-.074,.22,.02,tall,.012,wide,0,0,Math.PI/2);part(a,'sphere','iron',-.084,.22,.02,.016,.016,.016);};
   if(a.culture==='gaul'){shield(.062,.115,a.seed%2?'red':'ochre');blade(.17);part(a,'box','sage',0,.085,0,.062,.12,.046);}
   else if(a.culture==='iberian'){shield(.048,.048,'wood');blade(.11);part(a,'box','red',0,.165,0,.078,.014,.055);}
   else if(a.culture==='pirate'){blade(.12);part(a,'sphere','red',0,.36,-.004,.031,.018,.032);}
   else if(a.culture==='libyan'){shield(.05,.05,'wood');spear();}
   else if(a.culture==='brigand'||a.culture==='rustic')part(a,'cylinder','trunk',.068,.24,0,.012,.2,.012);
   else{shield(.055,.1,'wood');spear();part(a,'sphere','bronze',0,.357,0,.032,.025,.033);part(a,'box','red',0,.386,0,.007,.026,.042);}
   return v;
  }
  if(woman){part(a,'sphere',HAIR[a.seed%4],0,.348*k,-.028*k,.014*k,.014*k,.014*k);if(a.seed%3===0)part(a,'sphere',a.seed%2?'red':'linen',0,.362,-.005,.033,.02,.034);}
  else if(a.seed%5===0)part(a,'cylinder','crop',0,.379*k,0,.056*k,.008,.056*k);
  if(!a.carriesJar&&v!=='child'&&a.seed%6===2)part(a,'pot','pot',.046,.3,-.012,.34,.34,.34,0,0,.5);
  else if(!a.carriesJar&&woman&&a.seed%4===1)part(a,'pot','crop',0,.384,0,.4,.16,.4);
  return v;
 };
 // Cattle and sheep, and the mules and oxen that work: a barrel, a head carried low, four legs, ears, muzzle and tail.
 const beast=(a,kind,ox=0,oz=0)=>{
  (a.beasts??=[]).push({kind,x:ox,z:oz});const start=a.parts.length;
  if(kind==='hen'||kind==='goose'){
   const hen=kind==='hen',s=hen?1:1.7,m=!hen||a.seed%2?'linen':'hairBrown';part(a,'sphere',m,ox,.04*s,oz,.032*s,.03*s,.045*s);part(a,'sphere',m,ox,(hen?.07:.085)*s,oz+.04*s,.014*s,(hen?.02:.032)*s,.016*s);
   if(hen)part(a,'cone','red',ox,.095,oz+.04,.006,.012,.012);if(detailed){part(a,'cone','ochre',ox,(hen?.075:.108)*s,oz+.062*s,.008*s,.016*s,.008*s,Math.PI/2);for(const x of [-.012,.012])part(a,'cylinder','ochre',ox+x*s,.01*s,oz,.003*s,.03*s,.003*s);}
   for(const p of a.parts.slice(start))p.body=true;return;
  }
  if(detailed){quadruped(a,kind,part,ox,oz);for(const p of a.parts.slice(start))p.body=true;return;}
  const cow=kind==='cattle'||kind==='ox',mule=kind==='mule'||kind==='ass',pig=kind==='pig';
  const s=cow?1.4:mule?1.25:pig?.82:1,hide=cow?'cattle':mule||pig?'leather':'wool',face=hide==='wool'?'dark':hide;
  part(a,'sphere',hide,0,.17*s,0,(mule?.085:.105)*s,.09*s,.16*s);part(a,'sphere',face,0,(mule?.27:.22)*s,.17*s,.05*s,.06*s,.065*s);
  for(const x of [-.06,.06])for(const z of [-.1,.1])hungLeg(a,x*s,.065*s,z*s,.013*s,.13*s,x>0?1:-1);
  for(const side of [-1,1])part(a,'sphere',face,side*.046*s,(mule?.33:.245)*s,.17*s,(mule?.012:.028)*s,(mule?.035:.01)*s,.017*s,0,0,side*.25);
  part(a,'sphere',cow?'leather':pig?'skin':'dark',0,(mule?.25:.205)*s,.213*s,.035*s,.024*s,.031*s);part(a,'sphere',cow||pig?'hairBrown':mule?'hair':'wool',0,.155*s,-.151*s,.02*s,.036*s,.021*s);
  if(cow)for(const sign of [-1,1])part(a,'cone','linen',sign*.05*s,.28*s,.17*s,.013,.07,.013,0,0,-sign*.7);
  for(const p of a.parts.slice(start)){p.x+=ox;p.z+=oz;p.body=true;}
 };
 const hungLeg=(a,x,y,z,r,len,side)=>{part(a,'capsule','door',x,y,z,r,len,r,0,0,0,side).joint=len/2;};
 const cart=a=>{
  a.stock='cart';const made=a.parts.length;
   part(a,'box','wood',0,.15,0,.27,.05,.34);for(const s of [-1,1]){part(a,'box','wood',s*.13,.24,0,.025,.18,.34);if(detailed){
     part(a,'ring','door',s*.17,.11,0,.36,.36,.36,0,0,Math.PI/2);
     for(let j=0;j<5;j++)part(a,'box','wood',s*.17,.11,0,.018,.19,.013,j*Math.PI/5).wheel=true;
    }else part(a,'cylinder','door',s*.17,.11,0,.105,.025,.105,0,0,Math.PI/2);part(a,'cylinder','wood',s*.184,.11,0,.035,.029,.035,0,0,Math.PI/2);part(a,'box','wood',s*.1,.14,.29,.02,.025,.32);}
   for(let j=0;j<3;j++)part(a,'sphere','linen',(j-1)*.07,.23,0,.055,.07,.09).load=true;
   if(detailed){
    beast(a,'mule',0,.42);
    part(a,'box','leather',0,.28,.42,.16,.025,.041);
   }else{const mule=a.parts.length;part(a,'sphere','cattle',0,.2,0,.07,.075,.15);part(a,'sphere','cattle',0,.27,.15,.035,.04,.06,.5);for(const x of [-.04,.04])for(const z of [-.09,.09])part(a,'cylinder','door',x,.075,z,.011,.14,.011,0,0,0,x>0?1:-1);part(a,'box','leather',0,.27,.0,.12,.02,.04);for(const p of a.parts.slice(mule))p.z+=.4;}
  const start=a.parts.length;person(a,'ochre','man');for(const p of a.parts.slice(start)){p.z+=.62;p.x+=.12;}
  for(const p of a.parts.slice(made))p.craft=true;
 };
 const journeys=townJourneys(world,definitions,Math.round((quality==='low'?3.6:9)*bustle(world))),bread=breadJourney(world,definitions),route=patrol(world);
 if(bread)journeys[0]=bread;
 if(route.length)journeys.push(watchJourney(map,route));
 for(const journey of journeys){
  if(journey.kind==='patrol'){person(actor('patrol',0,0,{journey}),'red','soldier');continue;}
  const first=journey.points[0],a=actor(journey.kind,first.x,first.z,{journey,loaded:false,moving:false});
  if(a.kind==='citizen')person(a,['linen','red','sage','ochre','tunicBlue','wool'][a.seed%6]);else cart(a);
 }
 // Fixed, hidden instance slots avoid allocating meshes when a real shipment departs.
 const distribution=actor('distribution',0,0,{visible:false,moving:true,loaded:true});
 cart(distribution);
 const cargoActors=Array.from({length:quality==='low'?4:8},()=>{const a=actor('cargo',0,0,{visible:false,moving:false});cart(a);return a;});
 function setCargo(next){const loads=localCargo(next,definitions,cargoActors.length);for(let i=0;i<cargoActors.length;i++){const a=cargoActors[i];a.cargo=loads[i]??null;a.visible=!!a.cargo;a.loaded=a.visible;a.moving=a.visible;}}
 setCargo(world);
 const grazing=map.tiles.filter(t=>!t.road&&((!t.building&&t.terrain==='grass')||visualFor(t.building?.type,definitions)==='pasture'));
 for(const herd of (world.herds||[{species:'sheep',count:12},{species:'cattle',count:6}])){
  const n=Math.min(quality==='low'?8:22,Math.ceil((herd.count||0)/4));
  for(let i=0;i<n&&grazing.length;i++){
   const t=grazing[Math.floor(noise(i,herd.species==='sheep'?87:88)*grazing.length)],cow=herd.species==='cattle';
   beast(actor(cow?'cattle':'sheep',t.x+.5,t.y+.5),herd.species);
  }
 }
 // Pigs root about the farms and the gardens, and geese keep to the water.
 const beside=(t,test)=>[-1,1,-map.width,map.width].some(d=>test(map.tiles[t.id+d])),dwelt=n=>!!n?.building&&visualFor(n.building.type,definitions)==='housing',farmed=n=>!!n?.building&&['farm','pasture'].includes(visualFor(n.building.type,definitions));
 const yards=map.tiles.filter(t=>t.terrain==='grass'&&!t.building&&!t.road&&beside(t,n=>dwelt(n)||farmed(n)));
 for(let i=0,n=yards.length?quality==='low'?2:10:0;i<n;i++){
  const t=yards[Math.floor(noise(i,921)*yards.length)],keeps=beside(t,n=>n?.terrain==='water')||noise(i,922)>(beside(t,farmed)?.8:.55)?'goose':'pig',u=t.x+.5+(noise(i,923)-.5)*.5,v=t.y+.5+(noise(i,924)-.5)*.5;
  for(let k=0,flock=keeps==='pig'?1+Math.floor(noise(i,925)*2):2+Math.floor(noise(i,925)*4);k<flock;k++)beast(actor('yard',u+(noise(i*9+k,926)-.5)*.32,v+(noise(i*9+k,927)-.5)*.32,{keeps,scale:keeps==='pig'?.33:.5,face:noise(i*9+k,928)*6.28}),keeps);
 }
 // The country at work, by the season: most of an ancient town's people are in its fields, not its streets.
 // Spring and winter, hoeing and weeding; summer, reaping with the sickle; autumn, ox teams at the plough and sowers behind them.
 // They work in gangs, in the fields nearest the town first.
 const season=Math.floor((world.day||0)/90)%4,centre=map.tiles.find(t=>visualFor(t.building?.type,definitions)==='forum')??map.tiles[(map.height>>1)*map.width+(map.width>>1)];
 const plough=map.tiles.filter(t=>t.terrain==='field'&&!t.building&&!t.road).sort((a,b)=>Math.hypot(a.x-centre.x,a.y-centre.y)-Math.hypot(b.x-centre.x,b.y-centre.y)||a.id-b.id).slice(0,360);
 for(let i=0,n=plough.length?(quality==='low'?2:18)*GANG:0;i<n;i++){
  const gang=Math.floor(i/GANG),t=plough[Math.floor(noise(gang,330)*plough.length)],team=season===2&&i%GANG===0,face=noise(gang,333)<.5?0:Math.PI/2,along=(i%GANG-(GANG-1)/2)*.42;
  const a=actor(team?'ploughteam':'fieldhand',t.x+.5+Math.cos(face)*along+(noise(i,331)-.5)*.2,t.y+.5-Math.sin(face)*along+(noise(i,332)-.5)*.2,{face});
  const from=a.parts.length;person(a,['ochre','wool','linen','sage'][i%4],!team&&i%4===3?'woman':'man');
  if(team){
   // An ard drawn by a yoke of oxen: beam, share and stilt, the ploughman walking behind.
   for(const p of a.parts.slice(from))p.z-=.22;
   beast(a,'ox',-.09,.3);beast(a,'ox',.09,.3);part(a,'box','timber',0,.3,.42,.26,.018,.03);part(a,'cylinder','timber',0,.17,.08,.009,.56,.009,1.2);part(a,'box','iron',0,.03,-.14,.02,.02,.09,.5);part(a,'cylinder','timber',0,.16,-.19,.008,.24,.008,-.3);
  }
  else if(season===1){part(a,'box','iron',.07,.2,.055,.006,.006,.05);part(a,'cylinder','timber',.068,.19,.02,.006,.04,.006,1.57);part(a,'sphere','crop',-.06,.2,.03,.03,.05,.03);}
  else if(season===2)part(a,'pot','crop',-.055,.2,.035,.5,.24,.5);
  else{part(a,'cylinder','timber',.068,.2,.07,.005,.3,.005,.9);part(a,'box','iron',.068,.085,.185,.032,.008,.02);}
 }
 // Men and mules going to a site with timber and stone, as long as it is building.
 const forumTile=map.tiles.find(t=>t.building?.progress===100&&visualFor(t.building.type,definitions)==='forum'),sites=forumTile?map.tiles.filter(t=>t.building&&t.building.progress<100&&visualFor(t.building.type,definitions)!=='annex').slice(0,quality==='low'?3:8):[];
 for(const t of sites)for(let i=0;i<3;i++){
  const a=actor('builder',forumTile.x+.5,forumTile.y+.5,{from:forumTile,to:t,slot:i,carriesJar:i===0});
  if(i===1){beast(a,'mule');for(const s of [-1,1])part(a,'box','timber',s*.1,.26,0,.04,.04,.3);const from=a.parts.length;person(a,'ochre','man');for(const p of a.parts.slice(from)){p.z+=.3;p.x+=.1;}}
  else{
   person(a,i?'wool':'ochre','man');
   if(i)part(a,'box','timber',.045,.3,0,.03,.03,.34);
   else part(a,'pot','pot',.045,.3,0,.55,.55,.55,0,0,.5).body=true;
  }
 }
 // Travellers on the road out of town as they leave and come home: messengers riding, caravans of pack mules, men of the
 // levy marching in file; and a delegation waiting at the forum. Fixed hidden slots keep the instance budget flat.
 const rider=a=>{beast(a,'mule');const from=a.parts.length;person(a,'red','man');for(const p of a.parts.slice(from)){p.y+=.13;if(p.limb)p.limb=0;}};
 const train=a=>{beast(a,'mule');for(const s of [-1,1])part(a,'box','linen',s*.09,.27,0,.05,.07,.18);const from=a.parts.length;person(a,'ochre','man');for(const p of a.parts.slice(from))p.z+=.3;beast(a,'mule',0,-.42);part(a,'box','linen',0,.3,-.42,.16,.06,.16);};
 const roadSlots=[['envoy',quality==='low'?1:2,rider],['caravan',quality==='low'?1:2,train],['voters',quality==='low'?2:6,a=>person(a,'linen','citizen')],['levy',quality==='low'?2:8,a=>person(a,'red','soldier')],['funeral',quality==='low'?2:8,(a,i)=>person(a,i%4===0?'linen':'dark',i%4===0?'citizen':null)],['wedding',quality==='low'?2:8,(a,i)=>person(a,i===1?'ochre':i%3?'linen':'sage',i===1?'woman':null)]].flatMap(([kind,n,make])=>Array.from({length:n},(_,i)=>{const a=actor(kind,0,0,{visible:false,slot:i,moving:true});make(a,i);return a;}));
 const [fx,fz]=forumTile?forumFront(map,forumTile):[0,1],turnOut=Math.atan2(fx,fz);
 const beforeForum=(u,v)=>[forumTile.x+.5+u*fz+v*fx,forumTile.y+.5-u*fx+v*fz];
 const delegation=forumTile?[0,1,2].map(i=>{const a=actor('delegate',...beforeForum((i-1)*.16,.62),{visible:false,face:turnOut+Math.PI,moving:false});if(i===1){beast(a,'mule');}else person(a,i?'sage':'red','citizen');return a;}):[];
 function setErrands(next){
  const near=nearTown(next,ERRAND_SHOWN).filter(t=>t.mode==='road'),of=kinds=>near.filter(t=>kinds.includes(t.kind)),pools={envoy:of(['envoy']),caravan:of(['caravan','cargo']),voters:of(['voters']),levy:of(['soldiers']),funeral:of(['funeral']),wedding:of(['wedding'])};
  for(const a of roadSlots){const file=['voters','levy','funeral','wedding'].includes(a.kind),t=file?pools[a.kind][0]:pools[a.kind][a.slot];a.trav=t??null;a.visible=!!t&&road.length>1&&(!file||a.slot<Math.min(8,Math.max(1,Math.ceil(t.count/6))));a.inbound=!!t&&!t.out;}
  const waiting=!!next.settlement?.realm?.event&&(next.settlement.realm.event.neighbor!==null||next.settlement.realm.event.people!==null);
  for(const a of delegation)a.visible=waiting;
 }
 // Boats: fixed hidden slots filled from the real water traffic (cargo legs, moorings, fisheries).
 const hull=a=>{
  a.stock='boat';const made=a.parts.length;
  part(a,'sphere','door',0,.035,0,.17,.1,.42);part(a,'box','wood',0,.09,0,.27,.025,.64);part(a,'box','wood',0,.1,.33,.1,.04,.08,.3,0,0);part(a,'box','wood',0,.1,-.33,.12,.05,.06,-.25,0,0);
  for(const s of [-1,1]){part(a,'box','wood',s*.145,.13,0,.026,.11,.55);part(a,'cylinder','timber',s*.17,.12,-.12,.008,.3,.008,.9,0,s*.4,s);}
  part(a,'cylinder','timber',0,.5,0,.015,.9,.015);
  if(detailed){
   part(a,'sail','linen',0,.62,.015,.58,.45,.14).sail=true;
   part(a,'box','timber',0,.85,0,.66,.017,.017);
   for(const s of [-1,1]){
    part(a,'cylinder','linen',s*.15,.516,0,.004,.73,.004,0,0,s*.426);
    part(a,'box','red',s*.15,.159,0,.024,.024,.54);
    for(const end of [-1,1])part(a,'box','wood',s*.106,.156,end*.314,.024,.063,.16,0,-s*end*.6);
   }
  }else{
   part(a,'box','linen',.16,.62,0,.3,.43,.013,0,.25,0).sail=true;
   part(a,'box','timber',.15,.85,0,.4,.017,.017);
  }
  part(a,'box','red',0,.97,0,.06,.04,.004);for(let j=0;j<3;j++)part(a,'pot','pot',0,.11,(j-1)*.15,.55,.55,.55).load=true;
  part(a,'box','timber',0,.12,-.38,.012,.16,.05,.4,0,0);const start=a.parts.length;person(a,'ochre','man');for(const p of a.parts.slice(start)){const k=ADULT_HEIGHT/.38;for(const key of ['x','y','z','sx','sy','sz','joint'])if(p[key])p[key]*=k;p.z-=.245;p.y+=.105;}
  for(const p of a.parts.slice(made))p.craft=true;
 };
 const boatActors=Array.from({length:quality==='low'?4:8},()=>{const a=actor('boat',0,0,{visible:false,heading:0});hull(a);return a;});
 let current=world;
 function setBoats(next){const traffic=waterTraffic(next,definitions,boatActors.length);for(let i=0;i<boatActors.length;i++){const a=boatActors[i],b=traffic[i];a.visible=!!b;a.tripId=b?.id;a.traffic=b?.kind??null;a.moving=a.traffic==='cargo'||a.traffic==='fishing';a.facts=b?.facts??null;a.loaded=b?.kind==='cargo'?b.facts.incoming:false;if(b){a.x=b.x;a.z=b.z;a.heading=b.heading;}}}
 setBoats(world);
 const work=map.tiles.filter(t=>t.building&&(['smithy','workshop','housing','forester'].includes(visualFor(t.building.type,definitions))||t.building.progress<100));
 for(const t of work.slice(0,quality==='low'?12:32)){
  if(t.building.progress<100){const a=actor('worker',t.x+.86,t.y+.8);person(a,'ochre','man');part(a,'box','iron',.09,.23,.05,.03,.03,.16);}
  else if(t.id%3===0||visualFor(t.building.type,definitions)==='smithy'){
   const a=actor('smoke',t.x+.69,t.y+.35,{base:visualFor(t.building.type,definitions)==='smithy'?1.02:.78});for(let i=0;i<4;i++)part(a,'sphere','smoke',0,i*.13,0,.06,.05,.06);
  }
 }
 // Natural life: rooks wheel over fields, gulls over water, fish leap, hens peck
 // about the house yards. Presentation only; sized to the map.
 if(quality!=='low'){
  const water=map.tiles.filter(t=>t.terrain==='water'),open=map.tiles.filter(t=>!t.building&&(t.terrain==='field'||t.terrain==='grass'));
  for(let f=0;f<Math.min(6,2+Math.floor(map.width/20));f++){
   const gull=f%2===1&&water.length>0,src=gull?water:open;if(!src.length)continue;
   const c=src[Math.floor(noise(f,201)*src.length)],m=gull?'marble':'dark',dir=f%3?1:-1;
   for(let i=0;i<(gull?4:7);i++){
    const a=actor('bird',c.x+.5,c.y+.5,{cx:c.x+.5,cz:c.y+.5,r:1+noise(f,i+210)*2.6,h:(gull?1.5:2.3)+noise(f,i+220)*1.1,speed:(.22+noise(f,i+230)*.18)*dir});
    part(a,'sphere',m,0,0,0,.028,.024,.075);part(a,'sphere',m,0,.008,.06,.018,.018,.022);
    for(const sgn of [-1,1])part(a,'box',m,sgn*.075,0,0,.14,.006,.045,0,0,0,sgn);
   }
  }
  for(let i=0;i<Math.min(12,Math.floor(water.length/30));i++){const t=water[Math.floor(noise(i,240)*water.length)],a=actor('fish',t.x+.5,t.y+.5);part(a,'sphere','iron',0,0,0,.028,.02,.07);part(a,'cone','iron',0,0,-.07,.02,.04,.006,Math.PI/2,0,0);}
  const homes=map.tiles.filter(t=>visualFor(t.building?.type,definitions)==='housing');
  for(let i=0;i<Math.min(16,homes.length);i++){const t=homes[Math.floor(noise(i,250)*homes.length)];for(let j=0;j<2;j++)beast(actor('hen',t.x+.18+noise(i,j+260)*.64,t.y+.86),'hen');}
 }
 // Burning parcels: licking flames, sparks and a dark smoke column; a bucket
 // chain of neighbours runs from the nearest street.
 for(const f of world.fires||[]){
  const t=map.tiles[f.tile];if(!t)continue;
  for(let i=0;i<4+f.intensity*2;i++){const a=actor('flame',t.x+.18+noise(f.tile,i)*.64,t.y+.18+noise(f.tile,i+40)*.64,{base:.38+noise(f.tile,i+80)*.2,heat:f.intensity});part(a,'cone','flame',0,.2,0,.11,.42,.11);part(a,'cone','ember',0,.12,0,.06,.22,.06);}
  for(let i=0;i<6;i++){const a=actor('spark',t.x+.3+noise(f.tile,i+120)*.4,t.y+.3+noise(f.tile,i+140)*.4,{base:.6});part(a,'sphere','ember',0,0,0,.012,.012,.012);}
  const plume=actor('plume',t.x+.5,t.y+.5,{base:.75,heat:f.intensity});for(let i=0;i<8;i++)part(plume,'sphere','soot',0,i*.12,0,.1,.09,.1);
  for(let i=0;i<4;i++){const a=actor('bucket',t.x+.5+(i-1.5)*.22,t.y+1.15,{});person(a,['linen','ochre','sage','red'][i]);part(a,'cylinder','wood',.06,.24,.04,.03,.04,.03).load=false;}
 }
 // Wildlife: roe deer and wild boar keep to the woods.
 if(quality!=='low'){
  const woods=map.tiles.filter(t=>t.terrain==='forest');
  for(let i=0;i<Math.min(10,Math.floor(woods.length/25));i++){
   const t=woods[Math.floor(noise(i,300)*woods.length)],boar=i%3===0,m=boar?'hairBrown':'leather',a=actor(boar?'boar':'deer',t.x+.5,t.y+.5);
   part(a,'sphere',m,0,boar?.1:.16,0,boar?.07:.05,boar?.07:.06,boar?.13:.12);part(a,'sphere',m,0,boar?.1:.22,boar?.13:.12,boar?.04:.03,boar?.045:.035,boar?.06:.05);
   for(const x of [-.03,.03])for(const z of [-.07,.07])part(a,'cylinder',boar?'hair':'leather',x,boar?.04:.07,z,.01,boar?.08:.14,.01);
   if(!boar)for(const s of [-1,1])part(a,'cylinder','trunk',s*.015,.28,.13,.004,.05,.004,0,0,s*.4);
  }
 }
 // A festival dresses the sanctuary and forum: garlands, banners, incense and a crowd.
 if((world.festivalUntil??0)>(world.day??0)){
  for(const t of map.tiles.filter(t=>['temple','forum'].includes(visualFor(t.building?.type,definitions)))){
   const [cx,cz]=t===forumTile?beforeForum(0,1.38):[t.x+.5,t.y+.5],r=t===forumTile?.7:.85;
   for(let i=0;i<8;i++){const ang=i/8*Math.PI*2,a=actor('reveller',cx+Math.cos(ang)*r,cz+Math.sin(ang)*r,{cx,cz,r,phase:ang});person(a,['linen','red','sage','toga','tunicBlue','ochre'][i%6]);}
   for(const [dx,dz] of [[-.48,-.48],[.48,-.48],[-.48,.48],[.48,.48]]){const a=actor('banner',t.x+.5+dx,t.y+.5+dz);part(a,'cylinder','timber',0,.35,0,.01,.7,.01);part(a,'box',(dx>0)===(dz>0)?'red':'gold',.06,.6,0,.12,.16,.008);part(a,'sphere','leaf',0,.72,0,.05,.03,.05);}
   const incense=actor('smoke',t.x+.5,t.y+.5,{base:.4});for(let i=0;i<4;i++)part(incense,'sphere','smoke',0,i*.13,0,.05,.04,.05);
  }
 }
 // What is going on (happenings.js): the things put up for it, one batch for each shape, and those who have come.
 const things=new Map(),scenes=happenings(world,definitions).filter(h=>held===null||h.tile!==held);
 if(scenes.length){
  const hues=CLOTHS[mannersOf(world).culture].slice(0,2).flat(),mask=townMask(map),dwellings=map.tiles.filter(t=>t.building?.progress===100&&visualFor(t.building.type,definitions)==='housing');
  const town={actor,person,beast,part,ground,hues,day:world.day,economy:quality==='low',figure:humanScale,
   tile:(x,z)=>x>=0&&z>=0&&x<map.width&&z<map.height?map.tiles[Math.floor(z)*map.width+Math.floor(x)]:null,
   homes:(n,seed)=>[...new Set(Array.from({length:n},(_,i)=>dwellings[Math.floor(noise(seed+i,971)*dwellings.length)]))].filter(Boolean),
   away:()=>map.tiles.find((t,i)=>!mask[t.id]&&t.terrain==='grass'&&!t.building&&!t.road&&t.ground!=='marsh'&&[-1,1,-map.width,map.width].some(d=>map.tiles[i+d]?.road&&!mask[i+d])),
   map,door:doorsOf(world,definitions),put(name,style,seed,x,y,z,turn,own,size=1){if(!art)return;const key=name+seed+JSON.stringify(style);if(!things.has(key))things.set(key,{shape:art.thing(name,seed,style),places:[]});dummy.position.set(x,y,z);dummy.rotation.set(0,turn,0);dummy.scale.set(size,1,size);dummy.updateMatrix();things.get(key).places.push([dummy.matrix.clone(),own]);}};
  for(const h of scenes)stageHappening(h,town);
  for(const [key,{shape,places}] of things){const mesh=new THREE.InstancedMesh(shape,art.materials.edifice,places.length);places.forEach(([m,own],i)=>{mesh.setMatrixAt(i,m);if(art.house)mesh.setColorAt(i,own);});mesh.name='happening/'+key;mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);meshes.set('happening/'+key,mesh);}
 }
 const road=roadOut(world,definitions);
 setErrands(world);
 // Soldiers and enemies (see military-picture.js). Figures stand in formation round an anchor that follows the record.
 let picture=military;const soldiers=[],anchorOf=a=>a.side==='town'?picture.band?.meet??picture.aftermath?.meet:a.shore?picture.band?.to:picture.band?bandAt(picture.band):picture.aftermath?.to;
 const bandAt=b=>({x:b.from.x+(b.to.x-b.from.x)*b.progress,z:b.from.z+(b.to.z-b.from.z)*b.progress});
 const rank=(i,n,dir,sign)=>{const wide=Math.ceil(n/2),back=sign*(Math.floor(i/wide)*.26+.02+noise(i,570+n)*.08),col=i%wide-(wide-1)/2+(noise(i,580+n)-.5)*.3;return {ox:-dir.z*col*.27+dir.x*back,oz:dir.x*col*.27+dir.z*back};};
 const DRESS={gaul:['skin','skin','sage','skin'],iberian:['linen','linen','wool','linen'],pirate:['sage','ochre','leather','red'],brigand:['leather','wool','leather','ochre'],rustic:['leather','wool','leather','ochre'],libyan:['linen','linen','wool','ochre'],roman:['linen','wool','linen','wool'],italic:['leather','ochre','sage','wool']},foe=()=>picture.band?.culture??picture.aftermath?.culture??'italic';
 const fighter=(kind,side,i,n,dir,role,extra={})=>{const sign=side==='town'?-1:1,culture=role==='warrior'?foe():undefined,a=actor(kind,0,0,{military:true,scale:1.35,unitIndex:i,side,dir,culture,face:Math.atan2(-dir.x*sign,-dir.z*sign),...rank(i,n,dir,sign),...extra});person(a,role==='warrior'?DRESS[culture][i%4]:'red',role);soldiers.push(a);return a;};
 const prop=(x,z,build,extra={})=>{const a=actor('prop',x,z,extra);build(a);return a;};
 const blaze=(tile,heat)=>{const t=map.tiles[tile];for(let i=0;i<5;i++){const a=actor('flame',t.x+.2+noise(tile,i+500)*.6,t.y+.2+noise(tile,i+520)*.6,{base:.3+noise(tile,i+540)*.2,heat});part(a,'cone','flame',0,.2,0,.11,.42,.11);part(a,'cone','ember',0,.12,0,.06,.22,.06);}const plume=actor('plume',t.x+.5,t.y+.5,{base:.7,heat});for(let i=0;i<8;i++)part(plume,'sphere','soot',0,i*.12,0,.1,.09,.1);};
 if(picture){
  for(const g of picture.guards){const a=actor('guard',g.x,g.z,{military:true,tile:g.tile,ax:g.ax,az:g.az});person(a,'red','soldier');}
  if(picture.drill)for(let i=0;i<12;i++){const a=actor('drill',picture.drill.x+(i%4-1.5)*.17,picture.drill.z+(Math.floor(i/4)-1)*.17,{military:true});person(a,'red','soldier');}
  if(picture.drill)prop(picture.drill.x-.42,picture.drill.z,a=>{part(a,'cylinder','timber',0,.3,0,.008,.6,.008);part(a,'box','red',0,.52,0,.12,.12,.006);part(a,'sphere','bronze',0,.62,0,.02,.02,.02);});
  const b=picture.band,f=picture.aftermath;
  if(b&&!b.muster){
   if(b.sea)for(let i=0;i<Math.min(3,Math.ceil(b.count/8));i++){const a=actor('raidship',0,0,{military:true,side:'foe',dir:b.dir,face:Math.atan2(-b.dir.x,-b.dir.z),ox:-b.dir.z*(i-1)*.9,oz:b.dir.x*(i-1)*.9});hull(a);for(let j=0;j<4;j++)part(a,'sphere',j%2?'red':'bronze',.16,.16,(j-1.5)*.13,.012,.05,.05);part(a,'box','dark',0,.97,0,.07,.05,.005);soldiers.push(a);}
   else for(let i=0;i<b.count-b.fallen.foe;i++)fighter(b.phase==='fight'&&b.defenders?'fighter':'band','foe',i,b.count,b.dir,'warrior',{still:b.phase==='camp'||b.phase==='parley'});
   // Pirates who have beached their boats fight on the shore.
   if(b.sea&&b.phase==='fight')for(let i=0;i<b.count-b.fallen.foe;i++)fighter('fighter','foe',i,12,b.dir,'warrior',{shore:true});
   // The men sent out string along from the forum while the band comes on, then stand in line where they will meet it.
   for(let i=0;i<b.defenders-b.fallen.town;i++)b.sortie&&b.sortie.progress<1?fighter('sortie','town',i,b.defenders,b.dir,'soldier',{lag:i*.04}):fighter('fighter','town',i,b.defenders,b.dir,'soldier');
   // Men down where the lines met.
   const down=(n,side,at,seed)=>{for(let i=0;i<n;i++){const a=actor('prop',at.x+(noise(i,seed)-.5)*.9,at.z+(noise(i,seed+1)-.5)*.9,{tilt:Math.PI/2,face:noise(i,seed+2)*6,culture:foe(),military:true,scale:1.35});person(a,side==='town'?'red':DRESS[foe()][i%4],side==='town'?'soldier':'warrior');}};
   down(b.fallen.foe,'foe',b.sea?b.to:{x:(b.meet.x+b.to.x)/2,z:(b.meet.z+b.to.z)/2},600+b.id);down(b.fallen.town,'town',b.meet,640+b.id);
   if(b.phase==='camp'&&!b.sea){for(let i=0;i<3;i++)prop(b.from.x-b.dir.z*(i-1)*.7-b.dir.x*.6,b.from.z+b.dir.x*(i-1)*.7-b.dir.z*.6,a=>{part(a,'cone','linen',0,.14,0,.22,.28,.22);part(a,'box','dark',0,.07,.2,.07,.12,.01);});const fire=actor('flame',b.from.x-b.dir.x*1.1,b.from.z-b.dir.z*1.1,{base:.02,heat:0});part(fire,'cone','flame',0,.08,0,.05,.16,.05);const smoke=actor('smoke',fire.x,fire.z,{base:.15});for(let i=0;i<4;i++)part(smoke,'sphere','smoke',0,i*.13,0,.05,.04,.05);}
   if(b.phase==='fight'&&b.defenders&&!b.sea){const dust=actor('smoke',(b.to.x+b.meet.x)/2,(b.to.z+b.meet.z)/2,{base:.03});for(let i=0;i<4;i++)part(dust,'sphere','smoke',0,i*.13,0,.09,.05,.09);}
  }
  if(f){
   for(const tile of f.burning)blaze(tile,2);
   if(f.outcome==='plundered'&&!f.sea)f.burning.forEach((tile,k)=>{const t=map.tiles[tile];for(let i=0;i<4;i++){const ang=i/4*Math.PI*2+k,a=actor('looter',0,0,{military:true,culture:foe(),cx:t.x+.5,cz:t.y+.5,r:.8,phase:ang});person(a,DRESS[foe()][i],'warrior');}});
   if(f.outcome==='repelled'&&!f.sea){
    prop(f.to.x,f.to.z,a=>{part(a,'cylinder','trunk',0,.25,0,.02,.5,.02);part(a,'box','trunk',0,.38,0,.26,.02,.02);part(a,'sphere','bronze',0,.53,0,.045,.04,.045);part(a,'cylinder','wood',-.1,.34,.02,.08,.012,.08,Math.PI/2,0,0);part(a,'box','leather',0,.3,0,.09,.14,.04);},{kind:'trophy',military:true});
    for(let i=0;i<8;i++)fighter('fighter','town',i,8,f.dir,'soldier',{cheer:true});
    for(let i=0;i<3;i++){const a=actor('prop',f.to.x+(noise(i,560)-.5)*1.2,f.to.z+(noise(i,561)-.5)*1.2,{tilt:Math.PI/2,face:noise(i,562)*6,culture:foe()});person(a,DRESS[foe()][i],'warrior');}
   }
  }
  if(picture.column&&road.length>1)for(let i=0;i<8;i++){const a=actor('column',0,0,{military:true,slot:i});person(a,'red','soldier');}
 }
 // Market-day crowds and voters travelling to Rome have separate instance pools.
 const marketDay=w=>(w.day??0)%NUNDINAE===0;
 const crowdMode=w=>marketDay(w)?'market':null;
 const shoppers=[],streets=world.civic?.roll?stances(map,world.geography?.placeId):null;
 // Fixed slots at the first three markets keep the instance budget flat however many are built.
 for(const t of map.tiles.filter(t=>t.building?.progress===100&&visualFor(t.building.type,definitions)==='market').slice(0,quality==='low'?1:3)){
  if(streets){
   const {turn,shift}=streets(t,'market'),c=Math.cos(turn),s=Math.sin(turn);
   for(const [i,goods] of ['fruit','olives','grain'].entries()){
    const local=(kind,offset,role,color)=>{
     const u=(i-1)*.31,v=(i===1?.13:-.16)+offset;
     const a=actor(kind,t.x+.5+shift[0]+u*c+v*s,t.y+.5+shift[1]+v*c-u*s,{goods,turn,moving:false});
     person(a,color,role);
    };
    local('seller',-.096,i===1?'woman':'man',['linen','sage','ochre'][i]);
    local('customer',.18,i===1?'man':'woman',['tunicBlue','red','linen'][i]);
   }
  }
  for(let i=0;i<(quality==='low'?6:12);i++){const ang=noise(t.id,i+400)*Math.PI*2,r=.62+noise(t.id,i+420)*.38,a=actor('shopper',t.x+.5+Math.cos(ang)*r,t.y+.5+Math.sin(ang)*r,{heading:Math.PI/2-ang+Math.PI,slot:shoppers.length,mode:crowdMode(world),visible:!!crowdMode(world)});person(a,['linen','wool','sage','ochre','tunicBlue','red'][i%6],i%5===4?'citizen':null);shoppers.push(a);}
 }
 let air=weatherAt(world);
 if(forumTile&&world.civic){
  // One for each petition that waits, up to five.
  for(let i=0;i<(quality==='low'?1:5);i++)person(actor('petitioner',...beforeForum(-.32-i*.11,.58+(i%2)*.1),{moving:false,face:turnOut+.3+i*.12,slot:i}),['sage','ochre','linen','red','wool'][i],i%2?'man':'woman');
  person(actor('candidate',...beforeForum(.32,.58),{moving:false,face:turnOut-.3}),'linen','citizen');
 }
 const changeOffers=stockExchange(stalls,world,actor,person,part);
 // A quote finds the route across the town. Compute it once on first
 // inspection, then invalidate it along with the rest of the market.
 const merchants=actors.filter(a=>a.kind==='merchant'),quotes=[];
 const describe=a=>a.fairSlot!==undefined?(quotes[a.fairSlot]??=merchantInfo(current,a.fairSlot)):unitInfo(a,current,definitions,picture);
 // A body stands where the feet of its figure were put, on the ground, in a saddle or behind a team.
 for(const a of actors)for(const b of a.bodies??[]){const left=a.parts[b.from],right=a.parts[b.from+2];b.x=(left.x+right.x)/2;b.z=left.z;b.y=left.y-left.sy*.512;}
 // Room at the edge of the picture for sails, yokes and shadows: a low sun throws one some three times as long as its man.
 for(const list of parts.values())for(const {a,p}of list)a.room=Math.min(3,Math.max(a.room??.3,3.5*actorScale(a)*(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))+Math.max(p.sx,p.sy,p.sz))));
 for(const [key,list]of parts){const [shape,m]=key.split('/');const mesh=new THREE.InstancedMesh(geometries[shape],materials[m],list.length);if(m==='figure'||m==='cloth'){
   mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(list.length*3),3);
   mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  }
  mesh.name=`activity/${key}`;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);// A buckle casts no shadow that the shadow map could hold.
  mesh.castShadow=m!=='smoke'&&m!=='plume'&&(near||list.some(({a,p})=>Math.max(p.sx,p.sy,p.sz)*actorScale(a)>SHADE));mesh.frustumCulled=false;group.add(mesh);meshes.set(key,mesh);}
 const projected=new THREE.Vector3();
 const ABED=new Set(['merchant','seller','customer','candidate','petitioner','citizen','cart','shopper','builder','worker','fieldhand','ploughteam','bird','hen','cargo','distribution','drill','delegate','reveller','bystander','porter','racer']);
 function update(time,camera=null){
  beacons?.update(time);
  const dark=(activity.night??0)>.7;
  const clash=battleScene(picture?.band,activity.dayFraction);
  activity.clash=clash;
  for(const a of actors){
   let x=a.x,z=a.z,y=ground(x,z),heading=0,bob=0;
   if(a.kind==='petitioner')a.visible=(current.decisions?.length??0)>a.slot;
   if(a.kind==='candidate')a.visible=!!canvasser(current);
   if(a===distribution){
    a.visible=!!a.order;
    if(a.order){x=a.order.x;z=a.order.z;heading=a.order.heading;y=ground(x,z);}
   }
   else if(a.journey){const p=sampleJourney(a.journey,time);x=p.x;z=p.z;heading=p.heading;a.moving=p.moving;a.loaded=p.loaded;a.progress=p.progress;a.journeyState=p.state;y=ground(x,z);}
   else if(a.cargo){x=a.cargo.x;z=a.cargo.z;heading=a.cargo.heading;y=ground(x,z);}

   if(a.kind==='boat'){if(a.traffic==='fishing'){const t=time*.18+a.seed;x+=Math.cos(t)*.32;z+=Math.sin(t)*.32;heading=-t;}else if(a.traffic==='moored')heading=a.heading+Math.sin(time*.4+a.seed)*.08;else heading=a.heading;y=.01+Math.sin(time+a.seed)*.015;}
   else if(a.kind==='citizen'&&a.moving)bob=Math.sin(time*8+a.seed)*.007;
   else if(a.kind==='yard'){heading=a.face+Math.sin(time*.23+a.seed)*1.4;x+=Math.sin(time*.11+a.seed)*.045;z+=Math.cos(time*.13+a.seed)*.045;y=ground(x,z);}
   else if(a.kind==='sheep'||a.kind==='cattle'){heading=Math.sin(time*.13+a.seed)*.7;x+=Math.sin(time*.15+a.seed)*.14;z+=Math.cos(time*.17+a.seed)*.13;y=ground(x,z);}
   else if(a.kind==='smoke')y+=a.base;
   else if(a.kind==='worker')heading=Math.sin(time*2)*.15;
   else if(a.kind==='fieldhand'){
    // Working down the row: a step, a stoop to the ground, and up again.
    const row=Math.sin(time*.06+a.seed)*.3;x+=Math.sin(a.face)*row;z+=Math.cos(a.face)*row;heading=a.face+(Math.cos(time*.06+a.seed)<0?Math.PI:0);a.tilt=.3+Math.sin(time*2.4+a.seed)*.28;a.moving=false;y=ground(x,z);
   }
   else if(a.kind==='ploughteam'){const row=Math.sin(time*.05+a.seed)*.42;x+=Math.sin(a.face)*row;z+=Math.cos(a.face)*row;heading=a.face+(Math.cos(time*.05+a.seed)<0?Math.PI:0);a.moving=true;y=ground(x,z);}
   else if(a.kind==='builder'){
    // Out along the street grid to the site and back: east–west first, then north–south.
    const f=((time*.022+a.slot*.31+a.seed*.07)%2+2)%2,k=f<=1?f:2-f,dx=a.to.x-a.from.x,dz=a.to.y-a.from.y,total=Math.abs(dx)+Math.abs(dz)||1,d=k*total,onX=d<Math.abs(dx);
    x=a.from.x+.5+(onX?Math.sign(dx)*d:dx);z=a.from.y+.5+(onX?0:Math.sign(dz)*(d-Math.abs(dx)));heading=Math.atan2(onX?Math.sign(dx)*(f<=1?1:-1):0,onX?0:Math.sign(dz)*(f<=1?1:-1));a.moving=true;bob=Math.sin(time*8+a.seed)*.006;y=ground(x,z);
   }
   else if(a.trav){
    const k=roadFraction(a.trav,activity.dayFraction),lag=a.slot*.018;
    const p=pathPosition(road,Math.min(1,Math.max(0,k+(a.inbound?lag:-lag))));
    x=p.x;z=p.z;heading=p.heading+(a.inbound?Math.PI:0);bob=Math.abs(Math.sin(time*9+a.seed))*.012;y=ground(x,z);
   }
   else if(a.kind==='bird'){const t=time*a.speed+a.seed,sg=Math.sign(a.speed);x=a.cx+Math.cos(t)*a.r;z=a.cz+Math.sin(t)*a.r;y=ground(a.cx,a.cz)+a.h+Math.sin(time*.7+a.seed)*.12;heading=Math.atan2(-Math.sin(t)*sg,Math.cos(t)*sg);}
   else if(a.kind==='fish'){const ph=(time*.45+a.seed*.37)%4;a.visible=ph<.7;const k=ph/.7;y=-.03+Math.sin(Math.min(1,k)*Math.PI)*.22;x+=(k-.5)*.3;heading=a.seed;}
   else if(a.kind==='flame'){y=ground(x,z)+a.base;}
   else if(a.kind==='spark'){const f=(time*.6+a.seed*.37)%1;y=ground(x,z)+a.base+f*1.1;x+=Math.sin(time*2+a.seed)*.08*f;}
   else if(a.kind==='plume'){y=ground(x,z)+a.base;}
   else if(a.kind==='bucket'){x+=Math.sin(time*3+a.seed)*.05;heading=Math.PI+Math.sin(time*3+a.seed)*.4;bob=Math.abs(Math.sin(time*6+a.seed))*.01;}
   else if(a.kind==='deer'||a.kind==='boar'){const k=a.kind==='deer'?.21:.13;x+=Math.sin(time*k+a.seed)*.32;z+=Math.cos(time*k*.8+a.seed*1.3)*.28;heading=Math.atan2(Math.cos(time*k+a.seed),-Math.sin(time*k*.8+a.seed*1.3)*.8);y=ground(x,z);}
   else if(a.kind==='reveller'){const ang=a.phase+time*.25;x=a.cx+Math.cos(ang)*a.r;z=a.cz+Math.sin(ang)*a.r;heading=-ang;bob=Math.abs(Math.sin(time*6+a.seed))*.025;y=ground(x,z);}
   else if(a.kind==='merchant')heading=a.turn;
   else if(a.kind==='seller'){
    heading=a.turn+.24*Math.sin(time*1.8+a.seed);
    y=ground(x,z)+.027;
   }
   else if(a.kind==='customer'){
    const phase=(time*.14+a.seed*.37)%1,travel=Math.max(0,Math.sin(phase*Math.PI*2));
    const step=travel*(a.fairSlot!==undefined?.147:.34);
    x+=Math.sin(a.turn)*step;z+=Math.cos(a.turn)*step;
    a.moving=travel>0;heading=a.turn+(phase<.25?0:Math.PI);
    bob=travel*Math.abs(Math.sin(time*7))*.005;y=ground(x,z)+.022;
   }
   else if(a.kind==='shopper'){x+=Math.sin(time*.3+a.seed)*.06;z+=Math.cos(time*.27+a.seed)*.06;heading=a.heading+Math.sin(time*.5+a.seed)*.5;y=ground(x,z);}
   else if(a.kind==='guard'||a.kind==='porter'){const k=Math.sin(time*.22+a.seed)*.5+.5;x=a.x+(a.ax-a.x)*k;z=a.z+(a.az-a.z)*k;heading=Math.atan2((a.ax-a.x)*Math.cos(time*.22+a.seed),(a.az-a.z)*Math.cos(time*.22+a.seed));a.moving=true;y=ground(x,z)+(a.lift??0)*.1;
    // Over a fire or a greased hide with a leap: `leaps` says at which parts of the way.
    for(const at of a.leaps??[])y+=Math.max(0,1-((k-at)/.06)**2)*.05;}
   else if(a.kind==='bystander'){heading=a.face+Math.sin(time*.35+a.seed)*.1;y=ground(x,z)+(a.lift??0)*.1;}
   else if(a.kind==='racer'){const t=time*a.pace+a.start;[x,z]=a.lane(t);heading=a.bend(t);a.moving=true;y=ground(x,z)+.01;}
   else if(a.kind==='drill'){const k=Math.sin(time*.5);x+=k*.3;heading=Math.cos(time*.5)>0?Math.PI/2:-Math.PI/2;a.moving=true;bob=Math.abs(Math.sin(time*7))*.006;y=ground(x,z);}
   else if(a.kind==='sortie'){const b=picture.band,k=Math.max(0,(b?.sortie?.progress??1)-a.lag),from=b?.sortie?.from??b?.meet??a,to=b?.meet??a;x=from.x+(to.x-from.x)*k+a.ox*.4;z=from.z+(to.z-from.z)*k+a.oz*.4;heading=Math.atan2(to.x-from.x,to.z-from.z);a.moving=true;y=ground(x,z);}
   else if(clash&&a.kind==='fighter'){
    const u=clash.units.find(u=>u.side===a.side&&u.i===a.unitIndex);
    if(u){x=u.x;z=u.z;y=ground(x,z);heading=a.face+(u.power&&!u.retreat?u.press*.32:Math.PI);a.moving=u.retreat||!!u.power;bob=u.power?u.press*.035:0;a.power=u.power;}
   }
   else if(a.kind==='band'||a.kind==='fighter'||a.kind==='raidship'){const at=anchorOf(a)??a,beat=time*2.6+a.seed*1.9,lunge=a.kind==='fighter'&&!a.cheer?Math.max(0,Math.sin(beat))*.13*(a.side==='town'?1:-1):0,side=a.kind==='fighter'&&!a.cheer?Math.sin(time*1.3+a.seed*2.7)*.05:0;
    x=at.x+a.ox+a.dir.x*lunge-a.dir.z*side;z=at.z+a.oz+a.dir.z*lunge+a.dir.x*side;heading=a.face+(a.still?Math.sin(time*.4+a.seed)*.8:0);a.moving=!a.still&&!a.cheer;
    if(a.kind==='raidship')y=.01+Math.sin(time+a.seed)*.015;else{y=ground(x,z);bob=a.cheer?Math.abs(Math.sin(time*5+a.seed))*.05:0;}}
   else if(a.kind==='looter'){const ang=a.phase+time*.5;x=a.cx+Math.cos(ang)*a.r;z=a.cz+Math.sin(ang)*a.r;heading=-ang;a.moving=true;y=ground(x,z);}
   else if(a.kind==='column'){const p=pathPosition(road,((time*.015+a.slot*.012)%1+1)%1);x=p.x+(a.slot%2-.5)*.14;z=p.z+(a.slot%2-.5)*.14;heading=p.heading;a.moving=true;y=ground(x,z);}
   else if(a.face!==undefined)heading=a.face;
   else if(a.kind==='hen'){x+=Math.sin(time*.5+a.seed)*.09;z+=Math.cos(time*.43+a.seed)*.05;heading=Math.sin(time*.6+a.seed)*2;bob=-Math.max(0,Math.sin(time*3.1+a.seed))*.012;}
   if(a.journey||a===distribution||a.kind==='shopper'||a.kind==='cargo'){
    const tile=map.tiles[Math.floor(z)*map.width+Math.floor(x)];
    if(tile?.road&&tile.terrain==='water')y+=.273;
    else if(tile?.building&&tile.building.type!=='road')y+=.035;
   }
   a.culled=false;
   if(camera){
    projected.set(x,y,z).applyMatrix4(camera.matrixWorldInverse);
    // Through a lens the picture widens with distance; beyond some thirty score paces nobody is made out at all.
    const lens=camera.isPerspectiveCamera,widen=lens?-projected.z*camera.projectionMatrixInverse.elements[5]:camera.top;
    a.culled=!a.plume&&(Math.abs(projected.x)>widen*(camera.aspect??camera.right/camera.top)+a.room || Math.abs(projected.y)>widen+a.room || lens&&-projected.z>150);
   }
   // On foot nobody is made out beyond the reach of sight, nor behind the walker, save those whose shadow falls past him.
   const eye=activity.sight;
   if(eye&&!a.plume&&!a.culled){const dx=x-eye.x,dz=z-eye.z;const d2=dx*dx+dz*dz;
    // A walker can meet a moving traveller, including right at a spawn.
    // Withdraw the mount and rider together while they straddle the lens.
    const personal=a.beasts?.length ? .19 : a.stock ? .24 : .079;
    a.culled=d2>eye.reach*eye.reach||dx*eye.dx+dz*eye.dz<-3||
      (eye.height<.38 && (a.bodies||a.beasts||a.stock) && d2<personal*personal);}
   // After dark the streets and fields empty: people are indoors, carts are stabled, hens roost. The watch, fires and ships remain.
   a.asleep=dark&&ABED.has(a.kind)&&!a.wakes;
   const from=activity.afoot;
   a.near=!!from&&!!(a.bodies||a.beasts)&&(a.kind!=='boat'&&a.kind!=='raidship'||!!activity.crafts)&&!a.culled&&!a.asleep&&a.visible!==false&&Math.hypot(x-from.x,z-from.z)<from.reach;
   a.facing=heading;
   dummy.position.set(x,y+bob,z);dummy.rotation.set(a.kind==='boat'||a.kind==='raidship'?Math.sin(time+a.seed)*.02:a.tilt??0,heading,0);dummy.scale.setScalar(a.visible===false?0:actorScale(a));dummy.updateMatrix();a.matrix??=new THREE.Matrix4();a.matrix.copy(dummy.matrix);
  }
  for(const [key,list]of parts){const mesh=meshes.get(key);let count=0;
   for(const {a,p,m}of list){
   if(a.culled||a.asleep||a.visible===false||p.goods&&!p.goods.includes(a.goods)||p.load&&!a.loaded||p.body&&a.near||p.craft&&a.near&&activity.crafts)continue;
   if(mesh.instanceColor){
    const surface=materials[m];
    mesh.setColorAt(count,surface.color??surface.uniforms.tint.value);
   }
   let px=p.x,py=p.y,pz=p.z,s=1;
   if(a.kind==='smoke'){const big=a.plume??0,f=(time*(big?.05:.16)+p.y+a.seed*.1)%1;const trail=f*f*(big?7*big:.49),curl=Math.sin(f*9+time*.6+a.seed)*.033*f;
    px+=air.x*trail+air.z*curl;pz+=air.z*trail-air.x*curl;py=f*(big?13*big:.7);s=big?.45+f*2.6:.7+f*2;}
   else if(a.kind==='flame'){const f=Math.sin(time*11+a.seed*3.1+p.y*20);s=(.75+.25*f)*(.7+a.heat*.15);py=p.y*s;}
   else if(a.kind==='plume'){const f=(time*.22+p.y*.8+a.seed*.1)%1;px+=air.x*f*.5;pz+=air.z*f*.5;py=f*(1+a.heat*.25);s=.8+f*(2+a.heat*.3);}
   else if(a.kind==='banner'&&p.sx>.1){dummy.rotation.y=Math.sin(time*2+a.seed)*.3;}

   if(p.sail&&a.traffic==='moored'){s=.35;py+=.14;}
   dummy.position.set(px,py,pz);if(a.kind==='bird')dummy.rotation.set(p.rx,p.ry,p.rz+(p.limb?Math.sin(time*9+a.seed)*.55*p.limb:0));
   else if(a.kind==='fish')dummy.rotation.set(p.rx+(((time*.45+a.seed*.37)%4)/.7-.5)*1.4,p.ry,p.rz);
   else{
    // A limb swings about its joint (hip, shoulder), `joint` above the part's centre, not about its own middle.
    const grazing=a.kind==='sheep'||a.kind==='cattle';
    const swing=a.kind==='seller'&&p.limb===1&&p.y>.17&&p.joint?-.65-.55*Math.sin(time*2+a.seed):p.limb&&a.moving!==false?Math.sin(time*(grazing?2.1:7)+a.seed)*(grazing?.075:.33)*p.limb:0;
    if(swing&&p.joint)dummy.position.set(px,py+p.joint*(1-Math.cos(swing)),pz-p.joint*Math.sin(swing));
    let pitch=p.rx+swing;
    if(p.wheel&&a.moving)pitch+=time*3;
    if(p.graze){
     const angle=.66+.64*Math.sin(time*1.15+a.seed);
     const dy=py-p.graze.y,dz=pz-p.graze.z;
     dummy.position.set(px,p.graze.y+dy*Math.cos(angle)-dz*Math.sin(angle),p.graze.z+dz*Math.cos(angle)+dy*Math.sin(angle));
     pitch+=angle;
    }
    dummy.rotation.set(pitch,p.ry,p.rz);
   }
   dummy.scale.set(p.sx*s,p.sy*s,p.sz*s);dummy.updateMatrix();result.multiplyMatrices(a.matrix,dummy.matrix);mesh.setMatrixAt(count++,result);
  }
   mesh.count=count;
   // Only what is in use is sent to the chip: most figures of a town are out of view at any time.
   for(const sent of [mesh.instanceMatrix,mesh.instanceColor]){if(!sent||!count)continue;sent.clearUpdateRanges();sent.addUpdateRange(0,count*sent.itemSize);sent.needsUpdate=true;}}
 }
 function setWorld(next,nextPicture=picture){current=next;picture=nextPicture;quotes.length=0;changeOffers(next);setCargo(next);setBoats(next);setErrands(next);const mode=crowdMode(next);for(const a of shoppers){a.mode=mode;a.visible=!!mode;}air=weatherAt(next);}
 /** The selectable figure nearest a screen point, with its facts. */
 function pick(point,project){
  let best=null,gap=Infinity;
  for(const a of actors){
   const reach=PICK_RADIUS[a.kind];if(a.visible===false||a.asleep||!a.matrix||!reach)continue;
   const p=project(a.matrix.elements[12],a.matrix.elements[13]+(a.kind==='merchant'?.30:a.kind==='boat'?.15:ADULT_HEIGHT/2),a.matrix.elements[14]),d=Math.hypot(p.x-point.x,p.y-point.y);
   if(d<reach&&d<gap){const info=describe(a);if(info){gap=d;best={actor:a,info};}}
  }
  return best;
 }
 const activity={group,actors,distribution,trafficActors:[...roadSlots,...boatActors,...actors.filter(a=>a.kind==='builder'&&a.slot===1)],update,setWorld,pick,merchants,describe,get counts(){return actors.reduce((r,a)=>(r[a.kind]=(r[a.kind]||0)+(a.visible===false?0:1),r),{});},dispose(){beacons?.dispose();for(const mesh of meshes.values())mesh.dispose();}};
 update(0);
 return activity;
}