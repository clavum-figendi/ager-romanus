import { localSurvey } from './survey-economy.js';
import {economy} from './economy-engine.js';
import {openingDay} from './towns.js';
// The seasonal weights are comparative game assumptions, not modern station
// records. The farming year begins in March. Wind names describe the source.
const place=(region,wet,heat,wind,land)=>({region,wet,heat,wind,land});
export const climates={
 ostia:place('Lower Tiber',[22,7,28,30],2,5,'Sea breezes reach the river mouth. Low fields hold water after autumn rain.'),
 agyrium:place('Sicilian uplands',[20,4,23,29],3,6,'In the Sicilian interior the summer drought comes early. Rain drains away from the ridges above the Chrysas.'),
 cosa:place('Argentario coast',[21,6,29,25],2,5,'A limestone headland rises sharply over the lagoon. The low fields and the slopes dry at different rates.'),
 tarracina:place('Pontine shore',[23,6,31,32],2,5,'The ridge shelters the strand from the north. Wet ground lies west among the reeds, open to storms off the Tyrrhenian Sea.'),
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
 lugdunum:place('Rhône and Saône',[32,24,31,26],1,0,'The river corridors channel winds from north and south. Summer showers reach the hills above the confluence.'),
 luna:place('Lower Macra',[34,12,40,38],2,5,'Clouds off the sea break on the Apuan mountains. The coast below is among the wettest in Italy, and the rivers rise fast.'),
 copia:place('Plain of the Crathis',[15,4,22,28],3,3,'The mountains to the west take most of the rain. Summers are long and dry, and the rivers bring down in winter what the plain missed.'),
 turris:place('Gulf of north-west Sardinia',[15,2,22,26],3,7,'The north-west wind blows here in every season. Rain comes from autumn to spring, and the summer is nearly dry.'),
 buthrotum:place('Coast of Chaonia',[22,5,34,42],2,5,'The mountains behind the coast wring heavy rain from the south-west wind in winter. From June to August there is hardly any.'),
 aleria:place('Plain of Aleria',[18,5,28,23],2,3,'Autumn storms come in from the south-east and break on the mountains behind, and both rivers rise in a night. From June to September the plain is hot and still.'),
 equestris:place('Lake Lemannus',[30,26,30,28],1,1,'In winter a dry wind out of the north-east can blow down the whole length of the lake for days. In summer storms come over the mountain in the afternoon with little warning.'),
 muranum:place('Basin of the upper Sybaris',[26,9,29,36],1,1,'The rain comes off the Tyrrhenian Sea and falls on the mountains behind the village, most of it between October and March. In winter the pass can close with snow while it rains on the rock.')
};
const fallback=place('Local countryside',[22,10,25,28],2,6,'Low ground retains rain longer than exposed ridges.');
export const profile=w=>climates[w?.geography?.placeId]??localSurvey(w)?.climate??fallback;
export const windNames=['N','NE','E','SE','S','SW','W','NW'];
const skyNames=['fair','dry','rain','storm'];
const seasons=p=>p.wet[0]|p.wet[1]<<8|p.wet[2]<<16|p.wet[3]<<24;
const outlook=w=>w.weather==='dry'?1:w.weather==='rain'?2:w.weather==='storm'?3:0;
/** The weather of a day. A campaign never opens in the rain, for whoever arrives should see the town: its first day has the sky of the next dry one. */
export function localDay(w,day=w.day){
 const p=profile(w),on=day=>economy.local_day(w.seed,day,seasons(p),p.heat,p.wind,outlook(w));
 let value=on(day);if(day===openingDay(w))for(let later=day;(value&3)>1;)value=on(++later);
 const sky=skyNames[value&3],frost=!!(value&4),rain=value>>>16;
 return {sky,snow:!!rain&&frost,frost,wind:(value>>3)&7,breeze:(value>>6)&3,loss:(value>>8)&255,rain};
}
/** What the weather makes people wear: something against the 'rain', against the 'cold' of the three winter months, or against the sun when it is 'hot'. */
export function wearWeather(w){
 const {rain,frost}=localDay(w),month=Math.floor(w.day%360/30);
 return rain?'rain':frost||month>8?'cold':month>2&&month<6?'hot':null;
}
export function riverSky(w){
 const p=profile(w);
 return skyNames[economy.river(w.seed,w.day,seasons(p),p.heat,p.wind,outlook(w))];
}
export function fieldMoisture(w,band){
 const p=profile(w);
 return economy.moisture(w.seed,w.day,seasons(p),p.heat,p.wind,outlook(w),band);
}
