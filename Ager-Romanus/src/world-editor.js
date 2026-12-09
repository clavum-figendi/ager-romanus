import {createWorld,getContent,validateWorld} from './sim.js';
import {validateContent,deepFreeze} from './content.js';
import {canonicalHash} from './kernel.js';
const settingsKeys=['name','startYearBCE','geography','office','climate','treasury','grain','timber','stone','iron','ore','tools','taxRate'];
function compile(draft){
 const db=structuredClone(draft.base),scenario=structuredClone(draft.scenario);db.scenarios[draft.id]=scenario;
 db.packs.push({id:draft.packId,version:'1.0.0',dependencies:Object.fromEntries(db.packs.map(p=>[p.id,p.version])),contentHash:canonicalHash({scenarios:{[draft.id]:scenario}})});
 delete db.hash;db.hash=canonicalHash(db);validateContent(db);deepFreeze(db);
 const preview=createWorld(draft.seed,{content:db,scenario:draft.id,historyMode:draft.historyMode,...(draft.rules?{rules:draft.rules}:{}),...(Object.hasOwn(draft,'contractRevision')?{contractRevision:draft.contractRevision}:{}),...(Object.hasOwn(draft,'evidenceProfile')?{evidenceProfile:draft.evidenceProfile}:{})});validateWorld(preview);return{...draft,preview};
}
export function createDraft(world){const base=getContent(world);let id='local-authored',packId='local.authoring',i=0;while(base.scenarios[id]||base.packs.some(p=>p.id===packId)){i++;id='local-authored-'+i;packId='local.authoring-'+i;}const scenario=structuredClone(base.scenarios[world.options.scenario||'colony']);scenario.id=id;scenario.name='Authored '+scenario.name;scenario.name=scenario.name.slice(0,100);return compile({base,seed:world.seed,historyMode:world.options.historyMode,...(world.options.rules?{rules:world.options.rules}:{}),...(Object.hasOwn(world.options,'contractRevision')?{contractRevision:world.options.contractRevision}:{}),...(Object.hasOwn(world.options,'evidenceProfile')?{evidenceProfile:world.options.evidenceProfile}:{}),id,packId,scenario});}
export function updateDraft(draft,change){
 if(!change||typeof change!=='object'||Array.isArray(change)||Object.keys(change).length!==1||!['settings','parcel'].includes(Object.keys(change)[0]))throw new Error('Choose one authoring edit');
 const next={...draft,scenario:structuredClone(draft.scenario)};
 if(change.settings){for(const[k,v]of Object.entries(change.settings)){if(!settingsKeys.includes(k))throw new Error('Unsupported authoring setting');if(['name','startYearBCE','geography','office','climate'].includes(k))next.scenario[k]=v;else next.scenario.initial[k]=v;}}
 else{const p=change.parcel,parcels=next.scenario.initial.parcels??=[];const index=parcels.findIndex(t=>t.tile===p.tile);if(index<0)parcels.push(structuredClone(p));else parcels[index]=structuredClone(p);parcels.sort((a,b)=>a.tile-b.tile);}
 return compile(next);
}
