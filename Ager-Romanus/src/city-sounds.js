// The sound catalogue: the 0 A.D. score and the original score, and the short clips heard when something happens.
import {AUDIO_PACK} from './audio-pack-data.js';
import {CITY_MEDIA} from './city-media.js';
const CITY_SCORE={'salt-road':'The Salt Road','olive-courts':'Courts of Olive','lamps-on-the-tiber':'Lamps on the Tiber'};
/** Every piece by key: {title, bus, url}. */
export const SOUNDS=Object.freeze({...Object.fromEntries(Object.entries(AUDIO_PACK).filter(([,v])=>v.bus==='music')),...Object.fromEntries(Object.entries(CITY_SCORE).map(([key,title])=>[key,{title,bus:'music',get url(){return CITY_MEDIA[key];}}]))});
export const MUSIC=Object.freeze(Object.keys(SOUNDS));
const CITY_CLIPS=['alarm','assembly','carpenter','cartwheel','coins','cornu','courtyard','dirge','flock','fountain','hearth','latch','mallet','market','millstone','pottery','rain','ratchet','sanctuary','shut','stylus','tablet','thunder','tympanum'];
/** Every short clip by key, as a function that returns its data URL (read on first use). */
export const CLIPS=Object.freeze({...Object.fromEntries(CITY_CLIPS.map(key=>[key,()=>CITY_MEDIA[key]])),...Object.fromEntries(Object.entries(AUDIO_PACK).filter(([,v])=>v.bus!=='music').map(([key,v])=>[key,()=>v.url]))});
/** What is heard when something happens: [clip, level, seconds before it may sound again]. */
export const CUES=Object.freeze({
 order:['stylus',.5,.12],build:['mallet',.7,.2],coins:['coins',.5,.4],open:['latch',.4,.15],close:['shut',.32,.15],time:['ratchet',.4,.15],refuse:['shut',.6,.3],
 news:['tablet',.6,1.5],omen:['sanctuary',.5,8],finished:['carpenter',.55,5],feast:['tympanum',.6,10],vote:['assembly',.55,10],alarm:['alarm',.6,10],levy:['cornu',.5,12],death:['dirge',.6,10],harvest:['cartwheel',.5,10]
});
/** The cue for a chronicle entry, or null: what kind of news it is decides what is heard. First match wins. */
const EVENT_CUES=[
 [/^(Raiders|Brigands raid|War bands? (?:strike|fall)|Pirates strike|Foragers|The raiders take|Fire\b|.*\bis burning|.*\bburns?\b)/i,'alarm'],
 [/^(Brigands in the hills|War bands on the border|Pirate ships off the coast|Enemy foragers|.* asks for help$)/,'alarm'],
 [/^(Office transferred|Second of the two magistrates|The auspices forbid the vote|Comitia called|Citizens set out for the comitia)/,'vote'],
 [/festival|feast|games\b|triumph/i,'feast'],
 [/^(A recruitment demand|Rome calls for|The legions need|An army will winter|A column on the road|War (?:with|is declared|at)\b|Veterans come home)/,'levy'],
 [/passes$|recover/i,'news'],
 [/pestilence|has died$|dies out$|murdered|killed|Catastrophe|Defeat at|famine|hunger/i,'death'],
 [/auspices|\bvow|prodigy|supplicatio|holy day|co-opted|shrine|temple|earth shakes|earthquake/i,'omen'],
 [/^Harvest gathered/,'harvest'],
 [/cargo|foreign ship|market|caravan|voyage|tributum|dues|coin/i,'coins']
];
export function eventCue(event){
 if(!event||typeof event.title!=='string')return null;
 if(event.category==='construction'&&event.title.endsWith(' completed'))return 'finished';
 const listed=EVENT_CUES.find(([test])=>test.test(event.title));
 return listed?listed[1]:event.severity==='urgent'||event.severity==='significant'?'news':null;
}
/** The clip a building gives the street when the camera is near: by its type or the look it borrows. */
const DISTRICT=[[/market|macellum|emporium|tavern|forum/,'market'],[/well|fountain|cistern|aqueduct|baths/,'fountain'],[/landing|harbou?r|quay|shipyard|port|fishery|saltworks/,'port'],[/smithy|foundry|forge|mine/,'forge'],[/pottery|kiln|brick/,'pottery'],[/mill|bakery|granary/,'millstone'],[/pasture|stabulum|fold/,'flock'],[/forester|carpenter|sawyer|quarry/,'carpenter'],[/ludus|basilica|curia|porticus|theatre|amphitheatre/,'courtyard'],[/housing/,'hearth']];
export function districtClip(type,visual){const name=`${type??''} ${visual??''}`;return DISTRICT.find(([test])=>test.test(name))?.[1]??null;}
