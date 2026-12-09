// The sound catalogue: the 0 A.D. score and the original score. Music only.
import {AUDIO_PACK} from './audio-pack-data.js';
import {CITY_MEDIA} from './city-media.js';
const CITY_SCORE={'salt-road':'The Salt Road','olive-courts':'Courts of Olive','lamps-on-the-tiber':'Lamps on the Tiber'};
/** Every piece by key: {title, bus, url}. */
export const SOUNDS=Object.freeze({...Object.fromEntries(Object.entries(AUDIO_PACK).filter(([,v])=>v.bus==='music')),...Object.fromEntries(Object.entries(CITY_SCORE).map(([key,title])=>[key,{title,bus:'music',get url(){return CITY_MEDIA[key];}}]))});
export const MUSIC=Object.freeze(Object.keys(SOUNDS));
