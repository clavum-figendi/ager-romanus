// The sound catalogue: the 0 A.D. score and the original score, and the short clips heard when something happens.
import {AUDIO_PACK} from './audio-pack-data.js';
import {CITY_MEDIA} from './city-media.js';
import {TOWN_RECORDINGS} from './town-recordings.js';
import {STREET_MEDIA} from './street-media.js';
import {FOLEY_MEDIA} from './foley-media.js';
import {FIELD_RECORDINGS} from './field-recordings.js';
import {SITUATION_CLIPS} from './sound-routing.js';
import {CALL_CLIPS,fieldCalls} from './street-calls.js';
const recording=key=>TOWN_RECORDINGS[key]??CITY_MEDIA[key];
const CITY_SCORE={
 'salt-road':'Salt and Laurel','olive-courts':'The Potter’s Garden','lamps-on-the-tiber':'Night Ferries','seikilos':'Song of Seikilos · 1st–2nd c. CE',
 'seikilos-sung':'Epitaph of Seikilos · Marcus Harvey · 1st–2nd c. CE','seikilos-midi':'Epitaph of Seikilos · Chinasaur · 1st–2nd c. CE',
 'delphic-hymn':'First Delphic Hymn · c. 128 BCE','lyre-at-dusk':'Lyre at Dusk','carnyx':'Carnyx',
 'alba-longa':'Alba Longa Burns','etruscan-hills':'Travertine Steps','mountain-idyll':'Mountain Idyll',
 atrium:'The Open Court',via:'Stepping Stones',rostra:'The Speaker’s Step',ara:'Incense',caupona:'Dice and Must',ager:'Furrow and Fallow',mare:'The Coasting Ship',
 'five-beat-paean':'Paean in Fives','three-pipes':'Three Pipes','two-horns':'Two Horns',macra:'Mist on the Macra',pelodes:'Pelodes at Dusk'
};
/** Every piece by key: {title, bus, url}. */
export const SOUNDS=Object.freeze({...Object.fromEntries(Object.entries(AUDIO_PACK).filter(([,v])=>v.bus==='music')),...Object.fromEntries(Object.entries(CITY_SCORE).map(([key,title])=>[key,{title,bus:'music',get url(){return recording(key);}}]))});
export const MUSIC=Object.freeze(Object.keys(SOUNDS));
// Each getter opens its own media block only when the mixer requests that sound.
const civic=['alarm-recorded','assembly-recorded','rain-recorded'];
const field=Object.fromEntries([FIELD_RECORDINGS,FOLEY_MEDIA].flatMap(bank=>Object.keys(bank).map(key=>[key,()=>bank[key]])));
const imported=Object.fromEntries(Object.entries(AUDIO_PACK).filter(([,v])=>v.bus!=='music').map(([key,v])=>[key,()=>v.url]));
const stageClips = ['spectators', 'cheer', 'wheels', 'hoof', 'wreck', 'counter', 'clay', 'shield'];
export const BEDS=Object.freeze(new Set(['colonnade','waves','river','farmyard','trade','birds','leaves','port','songbirds','field-calls','summer-insects']));
export const CLIPS=Object.freeze({
 colonnade:()=>CITY_MEDIA.colonnade,
 'street-cart':()=>STREET_MEDIA.cart,'street-doves':()=>STREET_MEDIA.doves,'street-clay':()=>STREET_MEDIA.ceramic,
 ...field,...imported,...SITUATION_CLIPS,...CALL_CLIPS,...Object.fromEntries(civic.map(key=>[key,()=>CITY_MEDIA[key]])),
 ...Object.fromEntries(stageClips.map(key=>['foley-'+key,()=>CITY_MEDIA['foley-'+key]])),
 'vote-crier':()=>CITY_MEDIA['foley-vote'], market:SITUATION_CLIPS['ar-detail-market'],
 courtyard:()=>CITY_MEDIA['foley-court'], alarm:()=>CITY_MEDIA['alarm-recorded']
});
/** What is heard when something happens: [clip, level, seconds before it may sound again]. */
export const CUES=Object.freeze({
 order:['stylus',.5,.12],build:['mallet',.7,.2],coins:['coins',.5,.4],open:['latch',.4,.15],close:['shut',.32,.15],time:['ratchet',.4,.15],refuse:['shut',.6,.3],
 news:['tablet',.6,1.5],omen:['sanctuary',.5,8],finished:['carpenter',.55,5],feast:['feast-drum',.6,10],vote:['vote-crier',.55,10],census:['census-herald',.5,10],alarm:['alarm-recorded',.6,10],levy:['cornu',.5,12],death:['dirge',.6,10],harvest:['cartwheel',.5,10],ruin:['collapse',.55,10],sail:['ship',.5,10],gate:['gate',.5,10]
});
/** The cue for a chronicle entry, or null: what kind of news it is decides what is heard. First match wins. */
const EVENT_CUES=[
 [/collapses?\b|falls? (?:in|down)|in ruins|flood carries/i,'ruin'],
 [/^(Raiders|Brigands raid|War bands? (?:strike|fall)|Pirates strike|Enemy ships strike|Foragers|The raiders take|Fire\b|.*\bis burning|.*\bburns?\b)/i,'alarm'],
 [/^(Brigands in the hills|War bands on the border|(?:Pirate|Enemy) ships off the coast|Enemy foragers|.* asks for help$)/,'alarm'],
 [/^(Office transferred|Second of the two magistrates|The auspices forbid the vote|Comitia called|Citizens set out for the comitia|They set out to vote)/,'vote'],
 [/\bcensus\b/i,'census'],
 [/festival|feast|days of holiday|games\b|triumph/i,'feast'],
 [/^(A recruitment demand|Rome calls for|The legions need|An army will winter|A column on the road|War (?:with|is declared|at)\b|Veterans come home)/,'levy'],
 [/passes$|recover/i,'news'],
 [/pestilence|has died$|dies out$|murdered|killed|Catastrophe|Defeat at|famine|hunger/i,'death'],
 [/auspices|\bvow|prodigy|supplicatio|holy day|co-opted|shrine|temple|earth shakes|earthquake/i,'omen'],
 [/^Harvest gathered/,'harvest'],
 [/^(A ship|Ships?|The fleet|A convoy)\b.*\b(sails?|puts? in|arrives?|lands?)\b|colonists land|sets? sail/i,'sail'],
 [/gates? (?:are )?(?:shut|closed|opened)|walls? (?:finished|completed)/i,'gate'],
 [/cargo|foreign ship|market|caravan|voyage|tributum|dues|coin/i,'coins']
];
export function eventCue(event){
 if(!event||typeof event.title!=='string')return null;
 if(event.category==='construction'&&event.title.endsWith(' completed'))return 'finished';
 const listed=EVENT_CUES.find(([test])=>test.test(event.title));
 return listed?listed[1]:event.severity==='urgent'||event.severity==='significant'?'news':null;
}
/** The clip a building gives the street when the camera is near: by its type or the look it borrows. */
const DISTRICT=[[/macellum|emporium|warehouse|horrea/,'trade'],[/market|tavern|forum/,'market'],[/shipyard|navalia/,'ship'],[/farm|villa|vineyard|olive|orchard|field|threshing/,'farmyard'],[/well|fountain|cistern|aqueduct|baths/,'fountain'],[/landing|harbou?r|quay|shipyard|\bport\b|fishery|saltworks/,'port'],[/smithy|foundry|forge|mine/,'forge'],[/pottery|kiln|brick/,'pottery'],[/mill|bakery|granary/,'millstone'],[/pasture|stabulum|fold/,'flock'],[/forester|carpenter|sawyer|quarry/,'carpenter'],[/ludus|basilica|curia|theatre|amphitheatre/,'courtyard'],[/housing/,'hearth']];
const LOCAL_CLIPS=new Map(Object.entries({
 porticus:'colonnade',temple:'sanctuary',capitolium:'sanctuary',clinic:'care-house',firewatch:'street-watch',tower:'street-watch',barracks:'street-watch',
 armoury:'forge',claypit:'clay-cutting',winepress:'press-beam',oilpress:'press-beam',weaver:'loom',
 tannery:'soaking-vats',dyeworks:'soaking-vats',garum:'salting-fish',necropolis:'leaves',compitum:'sanctuary',shrine:'sanctuary',comitium:'assembly-recorded'
}));
export function districtClip(type,visual){
 const name=`${type??''} ${visual??''}`;
 return LOCAL_CLIPS.get(type)??LOCAL_CLIPS.get(visual)??DISTRICT.find(([test])=>test.test(name))?.[1]??null;
}
/** The bed a stretch of open country gives: sea or river by the water, leaves in a wood, birds over tilled land. */
export function countryClip(terrain,coastal){return terrain==='water'?(coastal?'waves':'river'):terrain==='forest'?'leaves':terrain==='field'?'birds':null;}

/** Project existing field centres through the very same camera as the painter.
 * Do not turn a remote herd, a cattle pasture or an empty field into a flock. */
export function ruralSounds(view){
 const {model,width,height}=view;
 if(!model||!(width>0&&height>0))return [];
 const heard=new Map();
 const air=({Spring:'songbirds',Summer:'summer-insects',Autumn:'field-calls',Winter:'leaves'})[model.region?.season]??'field-calls';
 function offer(site,clip,strength){
  const {x,y}=view.project(site.x,site.y);
  if(!(x>=0&&x<=width&&y>=0&&y<=height))return;
  const pan=2*x/width-1,dy=2*y/height-1;
  const near=strength*(1-.59*Math.min(1,Math.hypot(pan,dy)));
  if(!heard.has(clip)||near>heard.get(clip).near)heard.set(clip,{clip,near,pan});
 }
 for(const field of model.estates){
  offer(field,air,.89);
  if(field.grazing?.some(h=>h.species==='sheep'&&h.count>0))offer(field,'flock',.77);
  for(const [clip,strength] of fieldCalls(field,model.region?.season))offer(field,clip,strength);
  if(field.labor>0)offer(field,'footfall',.54);
 }
 for(const yard of model.hamlets){offer(yard,'hearth',.54);offer(yard,'hens',.46);}
 return [...heard.values()].sort((a,b)=>b.near-a.near);
}
