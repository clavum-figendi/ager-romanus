import { localSurvey } from './survey-economy.js';
import {economy} from './economy-engine.js';
// The seasonal weights are comparative game assumptions, not modern station
// records. The farming year begins in March. Wind names describe the source.
const place=(region,wet,heat,wind,land)=>({region,wet,heat,wind,land});
export const climates={
 ostia:place('Lower Tiber',[22,7,28,30],2,5,'Sea breezes reach the river mouth. Low fields hold water after autumn rain.'),
 agyrium:place('Sicilian uplands',[20,4,23,29],3,6,'In the Sicilian interior the summer drought comes early. Rain drains away from the ridges above the Chrysas.'),
 cosa:place('Argentario coast',[21,6,29,25],2,5,'A limestone headland rises sharply over the lagoon. The low fields and the slopes dry at different rates.'),
 fregellae:place('Liris valley',[27,10,31,34],2,5,'The river terraces sit below the Apennines. Rain can linger in hollows beneath the plateau.'),
 'alba-fucens':place('Fucine basin',[30,17,29,34],0,0,'Cold air collects in the basin below Alba. On the high ground, winter precipitation can fall as snow.'),
 paestum:place('Sele plain',[24,7,31,36],2,5,'The coastal plain lies below the Cilento hills. Autumn rain can leave the lower ground sodden.'),
 placentia:place('Po plain',[29,17,30,22],1,2,'Spring rain and summer thunderstorms cross the Po plain. Cool-season mist gathers beside the rivers.'),
 brundisium:place('Salentine coast',[17,6,24,28],3,0,'The low peninsula faces the Adriatic. Northerly winds sweep the fields between the inlets.'),
 aquileia:place('Upper Adriatic',[32,25,34,26],1,1,'Moist air meets the Alps beyond the spring belt. Even summer can bring frequent showers.'),
 tarraco:place('Catalan coast',[19,9,24,15],2,6,'The hills shelter the coast. Short, heavy autumn rains can rush down the Tulcis valley.'),
 puteoli:place('Phlegraean shore',[23,8,30,34],2,5,'The volcanic hills catch rain off the Tyrrhenian Sea. Summer brings long stretches of clear weather.'),
 carteia:place('Strait of Gibraltar',[22,2,24,33],3,2,'Easterly and westerly winds funnel through the Strait. Rain is concentrated in the cooler months.'),
 narbo:place('Lower Atax',[20,10,23,20],2,7,'Dry winds descend the valley from the northwest. Autumn storms can soak the lagoon plain.'),
 corinth:place('Corinthian isthmus',[15,3,18,26],3,0,'The isthmus sits in the lee of higher ground. Spring moisture is precious before the dry summer.'),
 carthage:place('Gulf of Tunis',[18,2,21,30],3,7,'Most rain falls between autumn and spring. Summer sun quickly dries the soil behind the gulf.'),
 palma:place('Bay of Palma',[16,4,24,20],3,4,'The mountains shelter the bay from the northwest. The first autumn rains break the long summer dry spell.'),
 sinope:place('Pontic coast',[29,19,33,38],1,0,'The Black Sea moderates the seasons. Rain remains possible through summer and increases towards winter.'),
 lugdunum:place('Rhône and Saône',[32,24,31,26],1,0,'The river corridors channel winds from north and south. Summer showers reach the hills above the confluence.')
};
const fallback=place('Local countryside',[22,10,25,28],2,6,'Low ground retains rain longer than exposed ridges.');
export const profile=w=>climates[w?.geography?.placeId]??localSurvey(w)?.climate??fallback;
export const windNames=['N','NE','E','SE','S','SW','W','NW'];
const skyNames=['fair','dry','rain','storm'];
const seasons=p=>p.wet[0]|p.wet[1]<<8|p.wet[2]<<16|p.wet[3]<<24;
const outlook=w=>w.weather==='dry'?1:w.weather==='rain'?2:w.weather==='storm'?3:0;
export function localDay(w,day=w.day){
 const p=profile(w);
 const value=economy.local_day(w.seed,day,seasons(p),p.heat,p.wind,outlook(w));
 const sky=skyNames[value&3],frost=!!(value&4),rain=value>>>16;
 return {sky,snow:!!rain&&frost,frost,wind:(value>>3)&7,breeze:(value>>6)&3,loss:(value>>8)&255,rain};
}
export function riverSky(w){
 const p=profile(w);
 return skyNames[economy.river(w.seed,w.day,seasons(p),p.heat,p.wind,outlook(w))];
}
export function fieldMoisture(w,band){
 const p=profile(w);
 return economy.moisture(w.seed,w.day,seasons(p),p.heat,p.wind,outlook(w),band);
}
