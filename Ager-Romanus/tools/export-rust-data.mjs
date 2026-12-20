import {CIVIC_COSTS} from '../src/civic-costs.js';
// Exports the declarative tables the Rust core needs (rust/ager-core/data/core-data.json), so
// catalogues, chronicles and evidence registers keep a single JS source of truth.
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {DEFAULT_CONTENT} from '../src/content.js';
import {bundledContent} from '../src/bundled-content.js';
import {frontierContent} from '../src/frontier-cities.js';
import {expandedContent} from '../src/expansion.js';
import {HISTORICAL_TIMELINE} from '../src/chronology.js';
import {MEDITERRANEAN_CALENDAR} from '../src/crop-calendars.js';
import {HISTORY} from '../src/history.js';
import {CHRONICLE,LOCAL_CHRONICLE,HONOURS,DEEDS} from '../src/living.js';
import {chronicleClaim} from '../src/chronicle-evidence.js';
import * as catalog from '../src/settlement-catalog.js';
import * as story from '../src/settlement-story.js';
import * as world from '../src/settlement-world.js';
import {TOWNS,SCENARIO_HOUSES} from '../src/towns.js';
import {FASTI} from '../src/fasti.js';
import * as realm from '../src/realm.js';
// Petitions keep their static wording, costs and effects-as-data; dynamic titles, texts and special
// effects are ported by hand (a zero-argument title or text is a constant string).
const petitions=table=>Object.fromEntries(Object.entries(table).map(([k,p])=>[k,{title:p.title.length?null:p.title(),text:p.text.length?null:p.text(),choices:p.choices.map(({effect,issue,...c})=>c)}]));
export function rustCoreData(){
 const {hash,...base}=DEFAULT_CONTENT;
 const anchors=[...CHRONICLE,...LOCAL_CHRONICLE].filter(e=>{try{chronicleClaim(e);return true;}catch{return false;}}).map(e=>e.id);
 return {CIVIC_COSTS,FASTI,DEFAULT_CONTENT,BASE_CONTENT:{...base,packs:[]},CAMPAIGN_CONTENT:expandedContent(frontierContent(bundledContent())),HISTORICAL_TIMELINE,MEDITERRANEAN_CALENDAR,HISTORY,CHRONICLE,LOCAL_CHRONICLE,HONOURS,DEEDS,CHRONICLE_ANCHOR_IDS:[...new Set(anchors)],TOWNS,SCENARIO_HOUSES,REALM:{VESSELS:realm.VESSELS,CARGO:realm.CARGO,IMPORTS:realm.IMPORTS,EMPORIA:realm.EMPORIA,SPECIALTIES:realm.SPECIALTIES,GODS:realm.GODS,GREEK_GODS:realm.GREEK_GODS,TENANT_FAMILIES:realm.TENANT_FAMILIES,ROMANS:realm.ROMANS,REQUESTS:realm.REQUESTS,PEOPLE_ACTS:realm.PEOPLE_ACTS,STANCES:realm.STANCES,PETITIONS:realm.REALM_PETITIONS},
  SETTLEMENT:{...catalog},STORY:{ROLES:story.ROLES,AGENDAS:story.AGENDAS,PATRONS:story.PATRONS,PATRON_LINES:story.PATRON_LINES,ARCS:story.ARCS,RANKS:story.RANKS,PETITIONS:petitions(story.PETITIONS)},
  WORLD:{DIFFICULTIES:world.DIFFICULTIES,PESTILENCES:world.PESTILENCES,CAPTIVES:world.CAPTIVES,HERDS:world.HERDS,LIVESTOCK_CAPS:world.LIVESTOCK_CAPS,MULE_PRICE:world.MULE_PRICE,MAX_MULES:world.MAX_MULES,PETITIONS:petitions(world.WORLD_PETITIONS)}};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const out=fileURLToPath(new URL('../rust/ager-core/data/core-data.json',import.meta.url));
 writeFileSync(out,JSON.stringify(rustCoreData())+'\n');console.log(out);
}
