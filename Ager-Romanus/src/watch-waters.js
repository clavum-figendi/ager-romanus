import {surveyOf,SURVEYED} from './surveyed-towns.js';

// Label guide points refer to the compressed 96-parcel plans only. Require
// the actual water mask, including in saves created before surveyed plans.
const waters={
 ostia:[['Tiberis',69,14,-.38],['Stagnum Ostiense',80,53,0],['Mare Tyrrhenum',7,57,-1.57]],
 agyrium:[['Chrysas',46,79,-.16],['Cyamosorus',78,18,.64]],
 cosa:[['Mare Tyrrhenum',48,80,0],['Coastal lagoon',72,56,0]],
 tarracina:[['Mare Tyrrhenum',48,78,0],['Pontine marshes',11,28,-.3]],
 // The older saved sheet has its tributary above the town. The new
 // foundation survey draws the junction downstream of the plateau.
 'fregellae-328':[['Liris',55,75,.68],['Trerus',12,56,.28]],
 fregellae:[['Liris',55,76,.69],['Trerus',14,24,.13]],
 'alba-fucens':[['Lacus Fucinus',81,85,-.37]],
 paestum:[['Silarus',55,9,0],['Salso',42,59,-.13],['Mare Tyrrhenum',6,52,-1.57]],
 placentia:[['Padus',67,15,-.13],['Trebia',13,64,1.43]],
 brundisium:[['Mare Hadriaticum',88,44,1.57],['Outer harbour',70,46,0]],
 aquileia:[['Natiso',63,16,1.52],['Mare Hadriaticum',39,91,0]],
 tarraco:[['Tulcis',30,21,1.41],['Mare Internum',64,78,-.2]],
 puteoli:[['Avernus',18,49,0],['Sinus Puteolanus',52,81,0]],
 carteia:[['Bay of Gibraltar',50,80,0],['Guadarranque',28,23,1.46]],
 narbo:[['Atax',36,15,.53],['Lacus Rubresus',50,85,0]],
 corinth:[['Corinthian Gulf',42,6,0],['Saronic Gulf',92,62,1.57]],
 carthage:[['Lake of Tunis',22,82,0],['Gulf of Tunis',85,45,1.57]],
 palma:[['Bay of Palma',36,77,.05]],
 sinope:[['Pontus Euxinus',45,16,0],['South harbour',62,66,-.13]],
 lugdunum:[['Arar',46,21,1.19],['Rhodanus',72,39,-1.19]],
 luna:[['Macra',27,27,1.36],['Mare Ligusticum',58,84,0]],
 copia:[['Crathis',28,74,-.44],['Sybaris',28,22,.23],['Sinus Tarentinus',90,44,1.57]],
 turris:[['Gulf of Asinara',50,9,0],['Coastal lagoon',78,24,0]],
 buthrotum:[['Pelodes',58,20,0],['Strait of Corcyra',8,62,1.57]],
 aleria:[['Rhotanus',18,20,.1],['Portus Dianae',77,17,1.57],['Mare Tyrrhenum',92,68,1.57]],
 equestris:[['Lacus Lemannus',72,58,-.72]],
 muranum:[['Sybaris',78,74,.74]]
};
const cache=new WeakMap();
export function waterNames(w){
 const {map,options:{scenario}}=w;
 if(map.width!==96||map.height!==96||!SURVEYED.includes(scenario))return [];
 if(cache.has(map))return cache.get(map);
 const reference=surveyOf(scenario,{}).parcels;
 const matches=map.tiles.every(t=>(t.terrain==='water')===(reference[t.id].terrain==='water'));
 const names=matches?waters[scenario]??waters[w.geography?.placeId]??[]:[];
 cache.set(map,names);
 return names;
}
