import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {validateContent} from './validate.mjs';
import {leanMedia,mediaBlocks} from './lean-media.mjs';
import {creditsMarkdown} from '../src/credits.js';
export function assembleHTML(html,css,js,media=''){
 html=html.replace(/<script\s+type="importmap">[\s\S]*?<\/script>/g,'');
 return html.replace('<link rel="stylesheet" href="styles.css">',()=>`<style>${css}</style>`).replace('<script type="module" src="src/main.js"></script>',()=>`${media}<script>${js.replace(/<\/script/gi,'<\\/script')}</script>`);
}
export async function buildGame({full=process.argv.includes('--full-media')||process.env.AGER_FULL_MEDIA==='1'}={}){
 await validateContent();
 const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),lean=leanMedia({root,full});
 const result=await build({entryPoints:[resolve(root,'src/main.js')],bundle:true,format:'iife',target:'es2022',write:false,minify:true,legalComments:'inline',plugins:[lean.plugin]});
 const [html,css]=await Promise.all(['index.html','styles.css'].map(p=>readFile(resolve(root,p),'utf8')));
 const licenses=[creditsMarkdown(),...await Promise.all(['LICENSE','docs/licenses/fflate.txt','docs/licenses/three.txt','docs/licenses/geography.txt','docs/licenses/regional-geography.txt','docs/licenses/0ad-audio.txt','docs/licenses/0ad-art.txt','docs/licenses/frontier-art.txt','docs/licenses/hinterland-art.md'].map(p=>readFile(resolve(root,p),'utf8')))];
 const wasm=resolve(root,'src/wasm/ager_core.wasm'),core=existsSync(wasm)?`<script type="application/octet-stream" id="ager-wasm-core">${(await readFile(wasm)).toString('base64')}</script>`:'';
 const output=assembleHTML(html,css,result.outputFiles[0].text,mediaBlocks(lean.media)+core)+'\n<!-- Credits and licences of everything in this file\n'+licenses.join('\n\n').replaceAll('-->','-- >')+'\n-->\n';
 await mkdir(resolve(root,'dist'),{recursive:true});
 const dest=resolve(root,'dist/Ager Romanus.html');await writeFile(dest,output);
 const serverBuild=await build({entryPoints:[resolve(root,'src/server.js')],bundle:true,platform:'node',format:'esm',target:'node22',write:false,legalComments:'inline'});
 const serverOutput=serverBuild.outputFiles[0].text,serverDest=resolve(root,'dist/Ager-Romanus-server.mjs');await writeFile(serverDest,serverOutput);
 const hash=createHash('sha256').update(output).digest('hex');
 const serverHash=createHash('sha256').update(serverOutput).digest('hex');
 await writeFile(resolve(root,'dist/SHA256SUMS.txt'),`${hash}  Ager Romanus.html\n${serverHash}  Ager-Romanus-server.mjs\n`);
 console.log(`Offline game built: ${dest}\n${Buffer.byteLength(output)} bytes (${full?'full':'lean'} media, script ${Buffer.byteLength(result.outputFiles[0].text)} bytes)\nSHA256 ${hash}`);
 return dest;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href) await buildGame();
