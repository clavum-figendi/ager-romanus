// Optional authoring utility. Importing these archives never recompiles the game.
import {readFileSync,writeFileSync} from 'node:fs';
import {writeContentPack,readContentPack,resolveContent} from '../../src/packs.js';
const packs=[];
for(const name of ['clayworks','efficient-clayworks']){
 const source=JSON.parse(readFileSync(new URL(name+'.json',import.meta.url),'utf8'));
 const bytes=writeContentPack(source);packs.push(readContentPack(bytes));
 writeFileSync(new URL(name+'.rmod',import.meta.url),bytes);
 console.log(name+'.rmod: '+bytes.length+' bytes');
}
console.log('Resolved content hash: '+resolveContent(packs).hash);
