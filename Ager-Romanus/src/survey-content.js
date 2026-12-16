import {canonicalHash} from './kernel.js';
import {deepFreeze,validateContent} from './content.js';
import {GENERATED_SCENARIO} from './settlement-catalog.js';
import {landscapes} from './survey.js';
// Keep the scenario (and its households and founding rules); bind only the
// new atlas and travel modes in the campaign's immutable embedded catalogue.
export function surveyContent(base,layout){
 if(layout==='classic')return base;
 if(!Object.hasOwn(landscapes,layout))throw new Error('Unknown landscape');
 const db=structuredClone(base);
 const sc=db.scenarios[GENERATED_SCENARIO.id]??=structuredClone(GENERATED_SCENARIO);
 if(sc.initial.atlasId!=='generated')throw new Error('Custom foundation: use the original survey.');
 sc.geography=landscapes[layout]+' · fictional foundation';
 sc.initial.atlasId='survey-'+layout;
 const mode=layout==='headland'?'sea':layout==='vale'?'river':'road';
 sc.initial.routes=Array.from({length:4},(_,i)=>({id:i+4,type:mode,capacity:mode==='road'?450:1600-150*i,travelDays:mode==='road'?9+i*3:4+i*2,closedUntil:0}));
 delete db.hash;db.hash=canonicalHash(db);validateContent(db);return deepFreeze(db);
}
