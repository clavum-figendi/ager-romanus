// The sound catalogue: the 0 A.D. score and the original score, and the short clips heard when something happens.
import {AUDIO_PACK} from './audio-pack-data.js';
import {CITY_MEDIA} from './city-media.js';
import {TOWN_RECORDINGS} from './town-recordings.js';
const recording=key=>TOWN_RECORDINGS[key]??CITY_MEDIA[key];
const CITY_SCORE={
 'salt-road':'Salt and Laurel','olive-courts':'The Potter’s Garden','lamps-on-the-tiber':'Night Ferries','seikilos':'Song of Seikilos',
 'seikilos-sung':'Epitaph of Seikilos · Marcus Harvey','seikilos-midi':'Epitaph of Seikilos · Chinasaur','delphic-hymn':'First Delphic Hymn','carnyx':'Carnyx',
 'alba-longa':'Alba Longa Burns','etruscan-hills':'Travertine Steps','mountain-idyll':'Mountain Idyll'
};
/** Pieces that belong to one country: heard only in the towns named, and on the title screen. A piece not listed is heard everywhere. */
const GREEK_TOWNS=['paestum','brundisium','agyrium','corinth','sinope','puteoli'];
const GALLIC_TOWNS=['placentia','aquileia','narbo','lugdunum'];
export const MUSIC_PLACES=Object.freeze({
 celtica:GALLIC_TOWNS,carnyx:GALLIC_TOWNS,helen:GREEK_TOWNS,seikilos:GREEK_TOWNS,'seikilos-sung':GREEK_TOWNS,'seikilos-midi':GREEK_TOWNS,'delphic-hymn':GREEK_TOWNS,
 hellespont:['corinth','sinope'],atlas:['carthage','carteia','palma','tarraco'],
 'alba-longa':['ostia'],'etruscan-hills':['cosa'],'mountain-idyll':['fregellae','alba-fucens']
});
/** The pieces heard at a place (null or unknown: every piece). */
export function musicFor(place){return place?MUSIC.filter(key=>!MUSIC_PLACES[key]||MUSIC_PLACES[key].includes(place)):MUSIC;}
/** Every piece by key: {title, bus, url}. */
export const SOUNDS=Object.freeze({...Object.fromEntries(Object.entries(AUDIO_PACK).filter(([,v])=>v.bus==='music')),...Object.fromEntries(Object.entries(CITY_SCORE).map(([key,title])=>[key,{title,bus:'music',get url(){return recording(key);}}]))});
export const MUSIC=Object.freeze(Object.keys(SOUNDS));
const CITY_CLIPS=['alarm','alarm-recorded','assembly','assembly-recorded','carpenter','cartwheel','coins','cornu','courtyard','dirge','flock','fountain','hearth','latch','mallet','market','millstone','pottery','rain','rain-recorded','ratchet','sanctuary','shut','stylus','tablet','thunder','tympanum',
 'care-house','street-watch','clay-cutting','feast-drum','press-beam','loom','soaking-vats','salting-fish','census-herald','vote-crier'];
/** Long beds of country sound: one of each at a time. */
export const BEDS=Object.freeze(new Set(['waves','river','farmyard','trade','birds','leaves','port']));
/** Every short clip by key, as a function that returns its data URL (read on first use). */
export const CLIPS=Object.freeze({...Object.fromEntries(CITY_CLIPS.map(key=>[key,()=>recording(key)])),...Object.fromEntries(Object.entries(AUDIO_PACK).filter(([,v])=>v.bus!=='music').map(([key,v])=>[key,()=>v.url]))});
/** What is heard when something happens: [clip, level, seconds before it may sound again]. */
export const CUES=Object.freeze({
 order:['stylus',.5,.12],build:['mallet',.7,.2],coins:['coins',.5,.4],open:['latch',.4,.15],close:['shut',.32,.15],time:['ratchet',.4,.15],refuse:['shut',.6,.3],
 news:['tablet',.6,1.5],omen:['sanctuary',.5,8],finished:['carpenter',.55,5],feast:['feast-drum',.6,10],vote:['vote-crier',.55,10],census:['census-herald',.5,10],alarm:['alarm-recorded',.6,10],levy:['cornu',.5,12],death:['dirge',.6,10],harvest:['cartwheel',.5,10],ruin:['collapse',.55,10],sail:['ship',.5,10],gate:['gate',.5,10]
});
/** The cue for a chronicle entry, or null: what kind of news it is decides what is heard. First match wins. */
const EVENT_CUES=[
 [/collapses?\b|falls? (?:in|down)|in ruins|flood carries/i,'ruin'],
 [/^(Raiders|Brigands raid|War bands? (?:strike|fall)|Pirates strike|Foragers|The raiders take|Fire\b|.*\bis burning|.*\bburns?\b)/i,'alarm'],
 [/^(Brigands in the hills|War bands on the border|Pirate ships off the coast|Enemy foragers|.* asks for help$)/,'alarm'],
 [/^(Office transferred|Second of the two magistrates|The auspices forbid the vote|Comitia called|Citizens set out for the comitia)/,'vote'],
 [/\bcensus\b/i,'census'],
 [/festival|feast|games\b|triumph/i,'feast'],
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
const DISTRICT=[[/macellum|emporium|warehouse|horrea/,'trade'],[/market|tavern|forum/,'market'],[/shipyard|navalia/,'ship'],[/farm|villa|vineyard|olive|orchard|field|threshing/,'farmyard'],[/well|fountain|cistern|aqueduct|baths/,'fountain'],[/landing|harbou?r|quay|shipyard|port|fishery|saltworks/,'port'],[/smithy|foundry|forge|mine/,'forge'],[/pottery|kiln|brick/,'pottery'],[/mill|bakery|granary/,'millstone'],[/pasture|stabulum|fold/,'flock'],[/forester|carpenter|sawyer|quarry/,'carpenter'],[/ludus|basilica|curia|porticus|theatre|amphitheatre/,'courtyard'],[/housing/,'hearth']];
const LOCAL_CLIPS=new Map(Object.entries({
 temple:'sanctuary',capitolium:'sanctuary',clinic:'care-house',firewatch:'street-watch',tower:'street-watch',barracks:'street-watch',
 armoury:'forge',claypit:'clay-cutting',winepress:'press-beam',oilpress:'press-beam',weaver:'loom',
 tannery:'soaking-vats',dyeworks:'soaking-vats',garum:'salting-fish',necropolis:'leaves',compitum:'sanctuary',shrine:'sanctuary',comitium:'assembly-recorded'
}));
export function districtClip(type,visual){
 const name=`${type??''} ${visual??''}`;
 return LOCAL_CLIPS.get(type)??LOCAL_CLIPS.get(visual)??DISTRICT.find(([test])=>test.test(name))?.[1]??null;
}
/** The bed a stretch of open country gives: sea or river by the water, leaves in a wood, birds over tilled land. */
export function countryClip(terrain,coastal){return terrain==='water'?(coastal?'waves':'river'):terrain==='forest'?'leaves':terrain==='field'?'birds':null;}
