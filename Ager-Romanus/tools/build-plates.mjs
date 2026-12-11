// Merges assets/plates/<key>.webp (painted plates and town views) into src/plates.js, adding or replacing
// those keys and keeping every other plate as it is. Run after adding or changing a plate.
import {readdir,readFile,writeFile} from 'node:fs/promises';
import {resolve,basename} from 'node:path';
import {PLATES} from '../src/plates.js';
const root=resolve(import.meta.dirname,'..'),dir=resolve(root,'assets/plates'),out={...PLATES};
for(const name of (await readdir(dir)).filter(n=>n.endsWith('.webp')).sort())out[basename(name,'.webp')]=`data:image/webp;base64,${(await readFile(resolve(dir,name))).toString('base64')}`;
const source=await readFile(resolve(root,'src/plates.js'),'utf8'),start=source.indexOf('export const PLATES'),end=source.indexOf('\n',start);
await writeFile(resolve(root,'src/plates.js'),`${source.slice(0,start)}export const PLATES = Object.freeze({${Object.entries(out).map(([k,v])=>`${JSON.stringify(k)}:${JSON.stringify(v)}`).join(', ')}});${source.slice(end)}`);
console.log(Object.keys(out).length,'plates');
